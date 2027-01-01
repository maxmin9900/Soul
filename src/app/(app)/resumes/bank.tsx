"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/i18n/client";
import { FileText, UploadCloud, Search, Layers3 } from "lucide-react";

import "./bank.css";

type Fields = Record<string, string>;
type Entry = {
  id: string;
  state: string;
  name: string;
  email: string;
  skills: string;
  filename: string;
  versions: number;
  created: string;
};
type Board = {
  rows: Entry[];
  jobs: {
    id: string;
    code: string;
    positionTitle: string;
    positionTitleEn: string;
  }[];
  counts: Record<string, number>;
  more: boolean;
};
type Info = {
  cv: Entry & { fields: Fields; content: string; target: string; ext: string };
  versions: Entry[];
  applications: {
    cv: string;
    id: string;
    code: string;
    title: string;
    english: string;
    status: string;
  }[];
};
type Hit = { id: string; name: string; phone: string; email: string };
const api = "/api/resumes";
async function get(params: Fields) {
  const res = await fetch(api + "?" + new URLSearchParams(params), {
    cache: "no-store",
  });
  if (!res.ok) throw Error();
  return res.json();
}
async function post(data: FormData | object) {
  const req: RequestInit =
    data instanceof FormData
      ? { body: data, headers: { "x-soul-cv": "1" } }
      : {
          body: JSON.stringify(data),
          headers: { "x-soul-cv": "1", "Content-Type": "application/json" },
        };
  const res = await fetch(api, { method: "POST", ...req });
  return (await res.json()) as { result: string; id?: string };
}
export default function Bank({ job, initialId }: { job: string; initialId?:string }) {
  const { pick: t, num, locale } = useLocale();
  const [target, setTarget] = useState(job),
    [state, setState] = useState("all"),
    [q, setQ] = useState(""),
    [page, setPage] = useState(0);
  const [data, setData] = useState<Board>(),
    [info, setInfo] = useState<Info>(),
    [error, setError] = useState("");
  const [fields, setFields] = useState<Fields>({}),
    [content, setContent] = useState(""),
    [chosen, choose] = useState(""),
    [hits, setHits] = useState<Hit[]>([]);
  const [batch, setBatch] = useState<Fields[]>([]),
    [busy, setBusy] = useState(false),
    [revision, bump] = useState(0);
  const top = useRef<HTMLDivElement>(null),
    seq = useRef(0);
  const cv = info?.cv,
    edit = cv?.state === "review",
    ready = cv?.state === "ready";
  const date = (v: string) =>
    new Date(v).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US");
  const status: Fields = {
    all: t("همه", "All"),
    pending: t("صف پردازش", "Processing"),
    queued: t("در صف", "Queued"),
    working: t("در حال استخراج", "Extracting"),
    review: t("نیازمند بازبینی", "Review"),
    failed: t("استخراج ناموفق", "Failed"),
    ready: t("تأییدشده", "Verified"),
  };
  const errors: Fields = {
    ok: t("انجام شد", "Done"),
    same: t("فایل تکراری • باز کردن", "Existing file • Open"),
    closed: t("شغل در مرحله پذیرش رزومه نیست", "Job is not screening"),
    limit: t("ظرفیت صف پر است، بعداً تلاش کنید", "Queue full, retry later"),
    invalid: t("نوع فایل یا مشخصات را بررسی کنید", "Check file type or fields"),
    size: t("فایل بزرگ است", "File too large"),
    duplicate: t(
      "ابتدا اتصال به پرونده مشابه را تعیین کنید",
      "Resolve matching records first",
    ),
    applied: t(
      "این فرد قبلاً برای این موقعیت ثبت شده است",
      "Already applied to this job",
    ),
    stale: t(
      "وضعیت تغییر کرد. پرونده را دوباره باز کنید",
      "Record changed. Reopen it.",
    ),
  };
  const fallback = t(
    "عملیات ناموفق بود. اتصال و دسترسی را بررسی کنید.",
    "Check access and connection.",
  );
  const labels: Fields = {
    name: t("نام کامل", "Name"),
    email: t("ایمیل", "Email"),
    phone: t("موبایل", "Mobile"),
    city: t("شهر", "City"),
    title: t("عنوان شغلی", "Job title"),
    languages: t("زبان‌ها", "Languages"),
    projects: t("پروژه‌ها", "Projects"),
    certificates: t("گواهی‌ها", "Certificates"),
    salary: t("حقوق درخواستی", "Expected salary"),
    skills: t("مهارت‌ها", "Skills"),
    experience: t("سوابق", "Experience"),
    education: t("تحصیلات", "Education"),
    links: t("پیوندها", "Links"),
  };
  useEffect(() => {
    let live = true,
      timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const next: Board = await get({ q, state, page: String(page) });
        if (live) {
          setData(next);
          timer = setTimeout(
            load,
            next.counts.queued || next.counts.working ? 2600 : 12000,
          );
        }
      } catch {
        if (live) setError(fallback);
      }
    }
    timer = setTimeout(load, 220);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [q, state, page, revision, fallback]);
  useEffect(() => {
    if (!edit) return;
    let live = true;
    const timer = setTimeout(
      () =>
        get({
          lookup: "1",
          email: fields.email || "",
          phone: fields.phone || "",
        })
          .then((x) => {
            if (live) setHits(x);
          })
          .catch(() => {
            if (live) setError(fallback);
          }),
      300,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [fields.email, fields.phone, edit, cv?.id, fallback]);
  useEffect(()=>{if(initialId)void open(initialId)},[initialId]);
  async function open(id: string) {
    const n = ++seq.current;
    setError("");
    try {
      const detail: Info = await get({ id });
      if (n !== seq.current) return;
      setInfo(detail);
      setContent(detail.cv.content);
      setFields(detail.cv.fields);
      choose("");
      setHits([]);
      setTarget(job || detail.cv.target || "");
      requestAnimationFrame(() =>
        top.current?.scrollIntoView({ block: "start" }),
      );
    } catch {
      setError(fallback);
    }
  }
  async function upload(files: File[]) {
    if (!files.length || busy) return;
    if (files.length > 50) {
      setError(t("حداکثر ۵۰ فایل در هر نوبت", "Up to 50 files at once"));
      return;
    }
    setBusy(true);
    setError("");
    setBatch([]);
    setInfo(undefined);
    seq.current++;
    for (const file of files) {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("target", target);
      try {
        const r =
          file.size > 5242880 ? { result: "size", id: "" } : await post(fd);
        setBatch((x) => [
          ...x,
          {
            name: file.name,
            id: r.id || "",
            status: errors[r.result] || fallback,
          },
        ]);
      } catch {
        setBatch((x) => [...x, { name: file.name, status: fallback, id: "" }]);
      }
    }
    setPage(0);
    setQ("");
    setState("all");
    bump((x) => x + 1);
    setBusy(false);
  }
  async function act(action: string) {
    if (!cv || busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await post({
        action,
        id: cv.id,
        fields,
        content,
        chosen,
        target,
      });
      if (r.result === "ok") {
        if (action === "retry") setInfo(undefined);
        else await open(cv.id);
        bump((x) => x + 1);
      }
      setError(errors[r.result] || fallback);
      top.current?.scrollIntoView({ block: "start" });
    } catch {
      setError(fallback);
    } finally {
      setBusy(false);
    }
  }
  const c = data?.counts || {};
  const applicable = data?.jobs.some((j) => j.id === target);
  const jobSelect = (
    <label>
      {t("مقصد رزومه", "Resume destination")}
      <select
        value={target}
        disabled={busy}
        onChange={(e) => setTarget(e.target.value)}
      >
        <option value="">{t("فقط بانک مرکزی", "Bank only")}</option>
        {target && !applicable && (
          <option value={target}>{errors.closed}</option>
        )}
        {data?.jobs.map((j) => (
          <option key={j.id} value={j.id}>
            {j.code} · {t(j.positionTitle, j.positionTitleEn)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="cvbank">
      <a href={job ? "/talent?request=" + encodeURIComponent(job) : "/talent"}>
        ← {t("جذب نیرو", "Hiring")}
      </a>
      <div className="cvrow">
        <h1>
          <Layers3 /> {t("بانک رزومه‌ها", "Resume bank")}
          <a style={{fontSize:14}} href={"/resumes/discover"+(target?"?job="+encodeURIComponent(target):"")}>{t("جست‌وجو، مقایسه و بانک استعدادها","Discover, compare and talent pool")}</a>
        </h1>
        <span>
          {num(c.people || 0)} {t("پرونده", "profiles")} · {num(c.ready || 0)}{" "}
          {t("نسخه ثبت‌شده", "versions")}
        </span>
      </div>
      <div className="cvgrid">
        <div className="cvpanel">
          {jobSelect}
          <label
            className="dropcv"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void upload(Array.from(e.dataTransfer.files));
            }}
          >
            <UploadCloud size={28} />
            <strong>
              {busy
                ? t("لطفاً صبر کنید…", "Working…")
                : t("فایل‌ها را بکشید یا انتخاب کنید", "Drop files or browse")}
            </strong>
            <small dir="ltr">PDF · DOCX · JPG · PNG · TXT / 50 × 5 MB</small>
            <input
              disabled={busy}
              type="file"
              className="sr-only"
              multiple
              accept=".txt,.pdf,.docx,.jpg,.jpeg,.png"
              onChange={(e) => {
                void upload(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
          </label>
          <small>
            {t(
              "استخراج محلی است. پیش از ارسال به شغل، اطلاعات را بررسی و تأیید کنید. حداکثر ۱۰ صفحه، اسکن ۵ صفحه اول و ۶۰ هزار نویسه.",
              "Local extraction. Review before applying. Up to 10 pages, first 5 scanned, 60k characters.",
            )}
          </small>
          {!info && error && <p role="alert">{error}</p>}
          {batch.length > 0 && (
            <details open>
              <summary>
                {t("نتیجه ارسال", "Uploads")} · {num(batch.length)}
              </summary>
              <div className="cvbatch">
                {batch.map((b, i) => (
                  <button
                    key={i}
                    disabled={!b.id || busy}
                    onClick={() => open(b.id)}
                  >
                    {b.name} · {b.status}
                  </button>
                ))}
              </div>
            </details>
          )}
          <div className="cvrow">
            <Search size={16} />
            <input
              type="search"
              value={q}
              placeholder={t(
                "نام، ایمیل، مهارت یا متن",
                "Name, email, skill or text",
              )}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="cvrow">
            {["all", "pending", "review", "ready", "failed"].map((k) => (
              <button
                key={k}
                aria-pressed={state === k}
                onClick={() => {
                  setState(k);
                  setPage(0);
                }}
              >
                {status[k]}{" "}
                {k !== "all" &&
                  num(
                    k === "pending"
                      ? (c.queued || 0) + (c.working || 0)
                      : c[k] || 0,
                  )}
              </button>
            ))}
          </div>
          {data?.rows.map((r) => (
            <button
              className="cvitem"
              key={r.id}
              disabled={busy || ["queued", "working"].includes(r.state)}
              aria-current={r.id === cv?.id}
              onClick={() => open(r.id)}
            >
              <span>
                <b>{r.name || r.filename}</b>
                <small>{r.email || date(r.created)}</small>
              </span>
              <span>
                {status[r.state]}
                {r.versions > 1 ? " × " + num(r.versions) : ""}
              </span>
            </button>
          ))}
          {data && !data.rows.length && (
            <p>{t("موردی پیدا نشد", "No results")}</p>
          )}
          <div className="cvrow">
            <button disabled={!page} onClick={() => setPage(page - 1)}>
              {t("قبلی", "Previous")}
            </button>
            {num(page + 1)}
            <button disabled={!data?.more} onClick={() => setPage(page + 1)}>
              {t("بعدی", "Next")}
            </button>
          </div>
        </div>
        <div ref={top} className="cvpanel cvdetail">
          {info && error && <div role="status">{error}</div>}
          {!cv ? (
            <div className="cvempty">
              <FileText size={42} />
              <h2>{t("یک رزومه را انتخاب کنید", "Choose a resume")}</h2>
              <p>
                {t(
                  "پرونده‌های قبلی جذب هم اینجا دیده می‌شوند. برای شروع، فایل جدید اضافه کنید یا پرونده‌ای را به یک شغل دیگر بفرستید.",
                  "Existing candidates are included. Import a file or apply a saved profile to another job.",
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="cvrow">
                <h2>
                  {cv.filename === "Manual"
                    ? t("رزومه متنی", "Text resume")
                    : cv.filename}
                </h2>
                {status[cv.state]} · {date(cv.created)}
                {ready && cv.filename !== "Manual" && (
                  <a href={api + "?download=1&id=" + cv.id}>
                    {t("دریافت فایل", "Download")}
                  </a>
                )}
              </div>
              {cv.state === "failed" ? (
                <>
                  <p>
                    {t(
                      "فایل قابل خواندن نبود. فایل سالم بدون رمز یا نسخه متنی را امتحان کنید.",
                      "Could not extract text. Try an unlocked document or plain text.",
                    )}
                  </p>
                  <button disabled={busy} onClick={() => act("retry")}>
                    {t("تلاش مجدد", "Retry")}
                  </button>
                </>
              ) : null}
              {["queued", "working"].includes(cv.state) && (
                <button onClick={() => open(cv.id)}>
                  {t("بررسی وضعیت", "Refresh status")}
                </button>
              )}
              {ready && info && (
                <>
                  <h3>{t("نسخه‌های رزومه", "Versions")}</h3>
                  <div className="cvrow">
                    {info.versions.map((v) => (
                      <button
                        disabled={busy}
                        aria-pressed={cv.id === v.id}
                        key={v.id}
                        onClick={() => open(v.id)}
                      >
                        {v.filename} · {date(v.created)}
                      </button>
                    ))}
                  </div>
                  <h3>{t("درخواست‌های این فرد", "Applications")}</h3>
                  {info.applications.map((a) => (
                    <a
                      key={a.id}
                      href={"/talent?request=" + encodeURIComponent(a.id)}
                    >
                      {a.code} · {t(a.title, a.english)} · {a.status}
                      {a.cv === cv.id ? " ✓" : ""}
                    </a>
                  ))}
                  {jobSelect}
                  <button
                    className="cvprimary"
                    disabled={
                      busy ||
                      !applicable ||
                      !content.trim() ||
                      info.applications.some((a) => a.id === target)
                    }
                    onClick={() => act("apply")}
                  >
                    {t(
                      "تطبیق و ارسال این نسخه به غربال",
                      "Match and apply this version",
                    )}
                  </button>
                </>
              )}
              {(edit || ready) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (edit) void act("confirm");
                  }}
                >
                  {edit && (
                    <p>
                      {t(
                        "اطلاعات پیشنهادی را با متن تطبیق دهید. نام و ایمیل برای ثبت ضروری‌اند.",
                        "Check suggestions against the text. Name and email are required.",
                      )}
                    </p>
                  )}
                  <label>
                    {t("متن رزومه", "Resume text")}
                    <textarea
                      dir="auto"
                      rows={8}
                      required
                      maxLength={60000}
                      readOnly={!edit}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                    />
                  </label>
                  <div className="cvfields">
                    {Object.keys(labels).map((k) => {
                      const props = {
                        value: fields[k] || "",
                        readOnly: !edit,
                        onChange: (
                          e: React.ChangeEvent<
                            HTMLInputElement | HTMLTextAreaElement
                          >,
                        ) => {
                          setFields({ ...fields, [k]: e.target.value });
                          if (k === "email" || k === "phone") {
                            choose("");
                            setHits([]);
                          }
                        },
                      };
                      return (
                        <label key={k}>
                          {labels[k]}
                          {["name", "email"].includes(k) ? " *" : ""}
                          {[
                            "projects",
                            "certificates",
                            "experience",
                            "skills",
                            "education",
                            "links",
                          ].includes(k) ? (
                            <textarea rows={3} dir="auto" {...props} />
                          ) : (
                            <input
                              dir="auto"
                              type={k === "email" ? "email" : "text"}
                              required={["name", "email"].includes(k)}
                              {...props}
                            />
                          )}
                        </label>
                      );
                    })}
                  </div>
                  {edit && hits.length > 0 && (
                    <fieldset>
                      <legend>
                        {t(
                          "پرونده مشابه • انتخاب شما لازم است",
                          "Matching profiles • confirm identity",
                        )}
                      </legend>
                      {hits.map((h) => (
                        <label key={h.id}>
                          <input
                            type="radio"
                            name="confirm"
                            required
                            disabled={
                              h.email !== fields.email?.trim().toLowerCase()
                            }
                            checked={chosen === h.id}
                            onChange={() => choose(h.id)}
                          />{" "}
                          {h.name} · {h.email} · {h.phone} ·{" "}
                          {t(
                            "افزودن نسخه و به‌روز کردن نام و شماره",
                            "Add version and update name and phone",
                          )}
                        </label>
                      ))}
                      {!hits.some(
                        (h) => h.email === fields.email?.trim().toLowerCase(),
                      ) && (
                        <>
                          <p>
                            {t(
                              "شماره مشابه است. اگر همان فرد است ایمیل اصلی را جایگزین کنید.",
                              "Similar mobile. Use the existing email for the same person.",
                            )}
                          </p>
                          <label>
                            <input
                              type="radio"
                              required
                              name="confirm"
                              checked={chosen === "separate"}
                              onChange={() => choose("separate")}
                            />
                            {t("فرد دیگری است", "Different person")}
                          </label>
                        </>
                      )}
                    </fieldset>
                  )}
                  {edit && (
                    <button disabled={busy} className="cvprimary">
                      {t("تأیید و ذخیره در بانک", "Confirm and save")}
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
