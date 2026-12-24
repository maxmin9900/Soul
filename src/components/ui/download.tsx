"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/i18n/client";

export function DownloadFile({ kind, id, name }: {
  kind: "document" | "announcement" | "report" | "employee"; id: string; name?: string | null;
}) {
  const { locale } = useLocale();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!name) return null;
  return <span className="block my-1 min-w-0">
    <a className="inline-flex max-w-full items-center gap-1.5 text-xs underline underline-offset-4 py-1.5"
      style={{ color: "var(--soul-primary-hover)" }}
      href={`/api/files/${kind}/${encodeURIComponent(id)}`} download={name}
      onClick={async e => {
        e.preventDefault(); e.stopPropagation();
        if (busy) return;
        setBusy(true); setFailed(false);
        try {
          const res = await fetch(e.currentTarget.href, { cache: "no-store" });
          if (!res.ok) throw new Error();
          const url = URL.createObjectURL(await res.blob());
          const a = document.createElement("a");
          a.download = name; a.href = url; a.click();
          setTimeout(() => URL.revokeObjectURL(url), 30000);
        } catch { setFailed(true); } finally { setBusy(false); }
      }}>
      <Download size={15} className="shrink-0" />
      {busy ? "…" : locale === "fa" ? "دانلود" : "Download"} <bdi className="break-all">{name}</bdi>
    </a>
    {failed && <span role="alert" className="soul-field-error">{locale === "fa" ? "فایل در دسترس نیست. اگر قبلاً فقط نام آن ثبت شده، بارگذاری مجدد لازم است." : "File unavailable. Older records with only a filename need a new upload."}</span>}
  </span>;
}
