import { MAX_DOCUMENT_BYTES } from "@/lib/validation";
import { slots } from "@/lib/document-scan";
import {
  referIdentity, requestOtp, verifyOtp, saveBasicIdentity, scanIdentityPhoto,
  saveIdentityDocuments, saveBankingDetails,
} from "@/server/actions/ess";

const respond = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
const invalid = () => respond({ ok: false, error: "INVALID_INPUT" }, 400);

// A normal form POST cannot supply this header. Do not enable CORS here.
// Non-standard public ports may be stripped from Host by the reverse proxy.
export async function POST(request: Request) {
  const headers = request.headers;
  const site = headers.get("sec-fetch-site");
  const origin = headers.get("origin");
  const host = headers.get("host");
  if (headers.get("x-soul-profile") !== "1" || (site && site !== "same-origin") ||
      !origin || !URL.canParse(origin) || !host ||
      ![new URL(origin).host, new URL(origin).hostname].includes(host)) {
    return respond({ ok: false, error: "ORIGIN" }, 403);
  }
  const size = Number(headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0 || !headers.get("content-type")?.startsWith("multipart/form-data;")) return invalid();
  if (size > MAX_DOCUMENT_BYTES + 65536) return respond({ok:false,error:"TOO_LARGE"},413);
  const form = await request.formData().catch(() => null);
  if (!form) return invalid();
  const field = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  const token = field("token") || undefined;
  if (form.has("token") && (!token || token.length > 200)) return invalid();
  const action = field("action");
  if (action !== "scan" && size > 65536) return invalid();
  try {
    // Identity always comes from the session or the onboarding link, never a submitted employee ID.
    switch (action) {
      case "request":
        return respond(await requestOtp(token, field("phone")));
      case "verify":
        return respond(await verifyOtp(token, field("code"), field("phone")));
      case "basic":
        return respond(await saveBasicIdentity({
          token, firstName:field("firstName"), lastName:field("lastName"),
          nameEn:field("nameEn"), email:field("email"), photoName:field("photoName"),
        }));
      case "refer": return respond(await referIdentity(token));
      case "scan": {
        const file = form.get("file");
        const slot = slots.find(s => s === field("slot"));
        if (!slot || !(file instanceof File) || file.size > MAX_DOCUMENT_BYTES) return invalid();
        return respond(await scanIdentityPhoto({token, file, name:file.name, slot, row:Number(field("row") || 26), rotation:Number(field("rotation")), cloud:field("cloud")==="true"}));
      }
      case "documents":
        return respond(await saveIdentityDocuments({
          token, nationalId:field("nationalId"), birthDate:field("birthDate"),
          receipts:Object.fromEntries(slots.map(slot => [slot,field(slot)])),
        }));
      case "bank":
        return respond(await saveBankingDetails({
          token, bankAccount:field("bankAccount"), sheba:field("sheba"), cardHolder:field("cardHolder"),
        }));
      default: return invalid();
    }
  } catch (error) {
    // Keep uploaded material, links, input values and ORM messages out of logs.
    const code = error instanceof Error && "code" in error && typeof error.code === "string" &&
      /^P\d{4}$/.test(error.code) ? error.code : "SERVER";
    console.error("[soul-profile]",action,code);
    return respond({ok:false,error:code==="P2002" && action==="basic" ? "EMAIL_TAKEN" : "SAVE_FAILED"},500);
  }
}
