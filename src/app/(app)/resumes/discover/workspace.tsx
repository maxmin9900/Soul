"use client";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Users,
  Scale,
  Sparkles,
  BookmarkPlus,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { useLocale } from "@/i18n/client";
import { ascii } from "@/lib/cv";
import {
  categories,
  distinct,
  empty,
  interpret,
  split,
  type Criteria,
  type Match,
  type Job,
  type Pool,
} from "@/lib/discovery";
import { DateField } from "@/components/ui/date-field";
import "./discover.css";

type Opening = Job & { english: string };
type Query = {
  job: string;
  scope: string;
  tag: string;
  filters: Criteria;
  page: number;
  unused: boolean;
};
type Result = {
  jobs: Opening[];
  rows: Match[];
  total: number;
  more: boolean;
  today: string;
};
async function call<T>(body: object): Promise<T> {
  const res = await fetch("/api/discover", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-soul-discover": "1" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
export default function Discover({
  initialJobs,
  initialJob,
  pool,
  catalog,
}: {
  initialJobs: Opening[];
  initialJob: string;
  pool: boolean;
  catalog: string[];
}) {
  const { pick: t, num, locale } = useLocale();
  const [query, setQuery] = useState<Query>({
    job: initialJob,
    scope: pool ? "active" : "all",
    tag: "",
    unused: pool,
    page: 0,
    filters: empty,
  });
  const [sentence, write] = useState(""),
    [draft, change] = useState(empty),
    [tag, tagged] = useState("");
  const [data, setData] = useState<Result>(),
    [error, fail] = useState(""),
    [loading, wait] = useState(true);
  const [selected, select] = useState<Match[]>([]),
    [compare, show] = useState(false),
    [person, edit] = useState<Match>();
  const [extra, recommend] = useState<{ terms: string[]; source: string }>(),
    [asking, ask] = useState(false),
    [saving, save] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    table = useRef<HTMLDialogElement>(null);
  const jobs = data?.jobs || initialJobs;
  const current = jobs.find((j) => j.id === query.job);
  const labels: Record<string, string> = {
    all: t("بانک رزومه", "Resume bank"),
    active: t("بانک استعدادها", "Talent pool"),
    due: t("موعد پیگیری", "Due for follow-up"),
    available: t("آماده همکاری", "Available"),
    future: t("فرصت‌های آینده", "Future opportunities"),
    other: t("مناسب نقش دیگر", "Another role"),
    revisit: t("بررسی مجدد", "Revisit"),
    archived: t("بایگانی", "Archived"),
  };
  const unknown = t("نامشخص", "Unknown");
  const fmt = (n: number) =>
    n.toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
  const date = (v: string) =>
    new Date(v.length === 10 ? v + "T12:00:00Z" : v).toLocaleDateString(
      locale === "fa" ? "fa-IR" : "en-US",
      { timeZone: "Asia/Tehran" },
    );
  const msg = (e: unknown) =>
    e instanceof Error && e.message === "409"
      ? t(
          "پرونده تغییر کرده است. صفحه را تازه کنید.",
          "Record changed. Refresh first.",
        )
      : e instanceof Error && e.message === "410"
        ? t(
            "این شغل دیگر در مرحله غربال نیست. انتخاب را پاک کنید.",
            "Job no longer open. Clear the selection.",
          )
        : t(
            "درخواست انجام نشد. ورودی و اتصال را بررسی کنید.",
            "Check input or connection and retry.",
          );
  useEffect(() => {
    let live = true;
    wait(true);
    fail("");
    call<Result>({ action: "search", ...query })
      .then((x) => {
        if (live) setData(x);
      })
      .catch((e) => {
        if (live) fail(msg(e));
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [query]);
  function run(patch: Partial<Query> = {}) {
    if (patch.page === undefined) {
      select([]);
      recommend(undefined);
    }
    setQuery({ ...query, page: 0, ...patch });
  }
  function apply(f: Criteria) {
    change(f);
    run({ filters: f, tag });
  }
  function toggle(row: Match) {
    select((prev) =>
      prev.some((x) => x.person === row.person)
        ? prev.filter((x) => x.person !== row.person)
        : prev.length < 4
          ? [...prev, row]
          : prev,
    );
  }
  function openPool(row: Match) {
    fail("");
    edit(row);
    dialog.current?.showModal();
  }
  async function update(p: Pool) {
    if (!person || saving) return;
    save(true);
    fail("");
    try {
      await call({ action: "pool", person: person.person, pool: p });
      dialog.current?.close();
      select((x) => x.filter((v) => v.person !== person.person));
      run({ page: query.page });
    } catch (e) {
      fail(msg(e));
    } finally {
      save(false);
    }
  }
  async function suggest() {
    ask(true);
    fail("");
    try {
      recommend(
        await call<{ terms: string[]; source: string }>({
          action: "suggest",
          job: query.job,
        }),
      );
    } catch (e) {
      fail(msg(e));
    } finally {
      ask(false);
    }
  }
  function evidence(row: Match) {
    return (
      <div className="dsproof">
        {row.hits.map((h) => (
          <div key={h.skill}>
            <b dir="auto">{h.skill}</b>
            <p dir="auto">{h.snippet}</p>
          </div>
        ))}
        {row.missing.length > 0 && (
          <p>
            {t("در متن پیدا نشد", "Not mentioned")} · {row.missing.join("، ")}
          </p>
        )}
      </div>
    );
  }
  function facts(row: Match) {
    return (
      <dl>
        {[
          [t("شهر", "City"), row.city || unknown],
          [
            t("سابقه ذکرشده", "Stated experience"),
            row.years === null ? unknown : num(row.years) + t(" سال", " years"),
          ],
          [
            t("حقوق پیشنهادی فرد (تومان)", "Expected pay (toman)"),
            row.salary ? fmt(row.salary) : unknown,
          ],
        ].map(([label, v]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    );
  }
  const link = (r: Match) => (
    <a
      href={
        "/resumes?cv=" +
        encodeURIComponent(r.id) +
        (current ? "&job=" + encodeURIComponent(current.id) : "")
      }
    >
      {r.applied
        ? t("مشاهده رزومه", "Open resume")
        : current
          ? t("بازبینی و ارسال", "Review and apply")
          : t("مشاهده رزومه", "Open resume")}{" "}
      <ArrowUpRight size={14} />
    </a>
  );
  const coverage = (r: Match) =>
    r.score === null
      ? t("بدون معیار مهارتی", "No skill criteria")
      : t("پوشش مهارت‌ها ", "Skill coverage ") + num(r.score) + "%";
  return (
    <main className="ds">
      <a href="/resumes">← {t("بازگشت به بانک رزومه‌ها", "Resume bank")}</a>
      <div className="dsline">
        <h1>{t("جست‌وجو و مقایسه استعدادها", "Talent discovery")}</h1>
        <button onClick={() => run({})}>{t("به‌روزرسانی", "Refresh")}</button>
      </div>
      <section className="dsbox">
        <div className="dsline">
          <label>
            {t("محدوده", "Scope")}
            <select
              value={query.scope}
              onChange={(e) => run({ scope: e.target.value })}
            >
              {Object.keys(labels).map((k) => (
                <option key={k} value={k}>
                  {labels[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("تطبیق با موقعیت", "Compare with opening")}
            <select
              disabled={asking}
              value={query.job}
              onChange={(e) => run({ job: e.target.value })}
            >
              <option value="">
                {t("بدون انتخاب شغل", "No job selected")}
              </option>
              {query.job && !current && (
                <option value={query.job}>{t("موقعیت بسته", "Closed")}</option>
              )}
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.code} · {t(j.title, j.english)}
                </option>
              ))}
            </select>
          </label>
          {current && (
            <label>
              <input
                type="checkbox"
                checked={query.unused}
                onChange={(e) => run({ unused: e.target.checked })}
              />{" "}
              {t(
                "فقط افراد بدون درخواست برای این شغل",
                "Exclude existing applications",
              )}
            </label>
          )}
        </div>
        {current && (
          <aside>
            <div className="dsline">
              <b>
                {t("نیازمندی شغل", "Job criteria")} ·{" "}
                {[
                  current.city,
                  current.years ? num(current.years) + t(" سال", " years") : "",
                  current.skills.join(" · "),
                ]
                  .filter(Boolean)
                  .join(" / ") || unknown}
              </b>
              {current.skills.length > 0 && (
                <button disabled={asking} onClick={suggest}>
                  <Sparkles size={16} />
                  {asking
                    ? "…"
                    : t("پیشنهاد مهارت مرتبط", "Suggest related skills")}
                </button>
              )}
            </div>
            <small>
              {t(
                "درصد فقط از مهارت‌های شغل و شواهد متنی محاسبه می‌شود. برای پیشنهاد ابری فقط نام مهارت‌های شغل ارسال می‌شود.",
                "Coverage counts job skills mentioned in text. Only job skill names go to cloud suggestions.",
              )}
            </small>
            {extra && (
              <div className="dsline">
                {extra.source === "local"
                  ? t("فهرست محلی", "Local catalog")
                  : t("پیشنهاد مدل", "Model suggestions")}
                {extra.terms.map((k) => (
                  <button
                    key={k}
                    onClick={() =>
                      change({
                        ...draft,
                        skills: distinct([...split(draft.skills), k]).join(
                          ", ",
                        ),
                      })
                    }
                  >
                    + {k}
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}
        <form
          className="dsline"
          onSubmit={(e) => {
            e.preventDefault();
            apply(
              interpret(sentence, [...catalog, ...(current?.skills || [])]),
            );
          }}
        >
          <label>
            {t("جست‌وجو با یک جمله", "Search by sentence")}
            <input
              dir="auto"
              value={sentence}
              maxLength={240}
              onChange={(e) => write(e.target.value)}
              placeholder={t(
                "React و Next.js در تهران با حداقل سه سال سابقه و حقوق زیر ۷۰ میلیون",
                "React and Next.js in Tehran, 3 years, salary under 70 million",
              )}
            />
          </label>
          <button className="accent" type="submit">
            <Search size={16} />
            {t("تبدیل جمله و جست‌وجو", "Interpret and search")}
          </button>
        </form>
        <small>
          {t(
            "فیلترهای تشخیص داده‌شده را در فرم زیر بررسی کنید. عبارت دقیق را در « » بگذارید. سابقه کل فرد لزوماً سابقه همان مهارت نیست.",
            "Check the interpreted filters below. Put exact phrases in quotes. Experience is not necessarily skill-specific.",
          )}
        </small>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply(draft);
          }}
        >
          <div className="dsfilters">
            {(Object.keys(empty) as (keyof Criteria)[]).map((k) => (
              <label key={k}>
                {
                  {
                    skills: t(
                      "همه مهارت‌ها، با ویرگول",
                      "All skills, comma-separated",
                    ),
                    keyword: t("عبارت دقیق یا نام", "Exact phrase or name"),
                    city: t("شهر", "City"),
                    years: t("حداقل سال سابقه", "Min. years"),
                    salary: t("سقف حقوق به تومان", "Pay ceiling in toman"),
                  }[k]
                }
                <input
                  name={k}
                  dir="auto"
                  value={
                    k === "salary" && draft[k]
                      ? fmt(Number(draft[k]))
                      : draft[k]
                  }
                  onChange={(e) =>
                    change({
                      ...draft,
                      [k]:
                        k === "salary" || k === "years"
                          ? ascii(e.target.value)
                              .replace(/\D/g, "")
                              .slice(0, k === "years" ? 2 : 12)
                          : e.target.value,
                    })
                  }
                />
              </label>
            ))}
            <label>
              {t("برچسب", "Tag")}
              <input
                value={tag}
                onChange={(e) => tagged(e.target.value)}
                maxLength={120}
              />
            </label>
          </div>
          <div className="dsline">
            <button type="submit" className="accent">
              {t("اعمال فیلترها", "Apply filters")}
            </button>
            <button
              type="button"
              onClick={() => {
                write("");
                tagged("");
                change(empty);
                run({
                  tag: "",
                  scope: "all",
                  filters: empty,
                  unused: false,
                  job: "",
                });
              }}
            >
              {t("پاک کردن همه", "Clear all")}
            </button>
          </div>
        </form>
      </section>
      {!person && error && <p role="alert">{error}</p>}
      <div className="dsline dstools">
        <b>
          <Users size={16} /> {loading ? "…" : fmt(data?.total || 0)}{" "}
          {t("نفر", "profiles")}
        </b>
        {selected.length > 0 && (
          <button onClick={() => select([])}>
            {t("لغو انتخاب", "Clear selection")}
          </button>
        )}
        <button
          disabled={selected.length < 2}
          onClick={() => {
            show(true);
            table.current?.showModal();
          }}
          className="accent"
        >
          <Scale size={17} />
          {t("مقایسه", "Compare")} {num(selected.length)} / {num(4)}
        </button>
      </div>
      <p>
        {t(
          "آخرین نسخه تأییدشده هر فرد • ذکر یک مهارت به معنی تسلط نیست. اطلاعات نامشخص از فیلتر عددی عبور نمی‌کنند.",
          "Latest reviewed version per person. Mentions are not verification. Unknown values do not pass numeric filters.",
        )}
      </p>
      {!loading && !error && data && (
        <>
          {!data.rows.length && (
            <div className="dsbox">
              {t(
                "نتیجه‌ای نیست. فیلترها یا محدوده را تغییر دهید.",
                "No matches. Change filters or scope.",
              )}
            </div>
          )}
          <div className="dslist">
            {data.rows.map((r) => {
              const checked = selected.some((x) => x.person === r.person);
              return (
                <article className="dsbox" key={r.person}>
                  <div className="dsline">
                    <label>
                      <input
                        type="checkbox"
                        disabled={!checked && selected.length >= 4}
                        checked={checked}
                        onChange={() => toggle(r)}
                      />{" "}
                      <strong>{r.name}</strong>
                    </label>
                    <span>{coverage(r)}</span>
                  </div>
                  <small>
                    {date(r.created)}{" "}
                    {r.applied && t(" · قبلاً ارسال شده", " · Already applied")}
                  </small>
                  {r.pool && (
                    <aside>
                      {labels[r.pool.category]} · {r.pool.tags}{" "}
                      {r.pool.due && (
                        <b>
                          {" "}
                          ·{" "}
                          {r.pool.due <= data.today
                            ? t("پیگیری امروز یا عقب‌افتاده", "Due")
                            : ""}{" "}
                          {date(r.pool.due)}
                        </b>
                      )}
                    </aside>
                  )}
                  {facts(r)}
                  <p dir="auto">{r.skillText || unknown}</p>
                  <details>
                    <summary>
                      {t("شواهد و موارد نیازمند بررسی", "Evidence and gaps")} ·{" "}
                      {num(r.hits.length)}
                    </summary>
                    {evidence(r)}
                    <p dir="auto">{r.experience}</p>
                    <p dir="auto">{r.education}</p>
                  </details>
                  <div className="dsline">
                    {link(r)}
                    <button onClick={() => openPool(r)}>
                      <BookmarkPlus size={16} />
                      {r.pool
                        ? t("ویرایش پیگیری", "Edit follow-up")
                        : t("ذخیره در استعدادها", "Save to pool")}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="dsline">
            <button
              disabled={!query.page}
              onClick={() => run({ page: query.page - 1 })}
            >
              {t("قبلی", "Previous")}
            </button>
            {num(query.page + 1)}
            <button
              disabled={!data.more}
              onClick={() => run({ page: query.page + 1 })}
            >
              {t("بعدی", "Next")}
            </button>
          </div>
        </>
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
        onClose={() => {
          edit(undefined);
          fail("");
        }}
      >
        {person && (
          <form
            key={person.person}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void update({
                category: String(d.get("category")),
                tags: String(d.get("tags")),
                note: String(d.get("note")),
                due: String(d.get("due") || ""),
                revision: person.pool?.revision || "",
              });
            }}
          >
            <h2>{person.name}</h2>
            <label>
              {t("گروه استعداد", "Pool category")}
              <select
                name="category"
                defaultValue={person.pool?.category || "future"}
              >
                {categories.map((k) => (
                  <option key={k} value={k}>
                    {labels[k]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("برچسب‌ها با ویرگول", "Tags separated by commas")}
              <input
                name="tags"
                maxLength={240}
                defaultValue={person.pool?.tags}
              />
            </label>
            <label>
              {t("تاریخ پیگیری", "Follow-up date")}
              <DateField name="due" defaultValue={person.pool?.due || ""} />
            </label>
            <label>
              {t("یادداشت داخلی منابع انسانی", "Internal HR note")}
              <textarea
                rows={4}
                name="note"
                maxLength={1200}
                defaultValue={person.pool?.note}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="dsline">
              <button className="accent" disabled={saving}>
                <Check size={16} />
                {t("ذخیره", "Save")}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => dialog.current?.close()}
              >
                {t("بستن", "Close")}
              </button>
            </div>
          </form>
        )}
      </dialog>
      <dialog ref={table} onClose={() => show(false)} className="dscompare">
        <div className="dsline">
          <h2>{t("مقایسه رزومه‌ها", "Compare resumes")}</h2>
          <button onClick={() => table.current?.close()}>
            {t("بستن", "Close")}
          </button>
        </div>
        {compare && (
          <div className="dsscroll">
            <table>
              <thead>
                <tr>
                  {selected.map((r) => (
                    <th key={r.person}>
                      {r.name}
                      <br />
                      {coverage(r)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {selected.map((r) => (
                    <td key={r.person}>
                      {facts(r)}
                      <p dir="auto">{r.education || unknown}</p>
                      <p dir="auto">{r.experience || unknown}</p>
                      <p dir="auto">{r.skillText}</p>
                    </td>
                  ))}
                </tr>
                {distinct([
                  ...selected[0].hits.map((h) => h.skill),
                  ...selected[0].missing,
                ]).map((skill) => (
                  <tr key={skill}>
                    {selected.map((r) => (
                      <td key={r.person}>
                        <b>{skill}</b>
                        <p dir="auto">
                          {r.hits.find((h) => h.skill === skill)?.snippet ||
                            t("در متن پیدا نشد", "Not mentioned")}
                        </p>
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  {selected.map((r) => (
                    <td key={r.person}>{link(r)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </dialog>
    </main>
  );
}
