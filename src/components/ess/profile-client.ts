import type { ScanSlot, ScanVerdict } from "@/lib/document-scan";
import type * as actions from "@/server/actions/ess";

type Fields = Record<string, string | File | undefined>;

async function post(action: string, fields: Fields) {
  const body = new FormData();
  body.set("action",action);
  for (const [key,value] of Object.entries(fields)) if (value !== undefined) body.set(key,value);
  const response = await fetch("/api/profile", {
    method:"POST", headers:{"X-Soul-Profile":"1"}, body,
    credentials:"same-origin", redirect:"error", signal:AbortSignal.timeout?.(action === "scan" ? 90000 : 30000),
  });
  if (response.status === 413) return {ok:false,error:"TOO_LARGE"};
  const result = await response.json();
  if (!response.ok && !result?.error) throw new Error("PROFILE_REQUEST_FAILED");
  return result;
}

export const requestOtp = (token: string | undefined, phone: string) => post("request",{token,phone});
export const verifyOtp = (token: string | undefined, code: string, phone: string) => post("verify",{token,code,phone});
export const saveBasicIdentity: typeof actions.saveBasicIdentity = input => post("basic",input);
export const saveBankingDetails: typeof actions.saveBankingDetails = input => post("bank",input);
export const saveIdentityDocuments: typeof actions.saveIdentityDocuments = ({receipts,...data}) =>
  post("documents",{...data,...receipts});
export const referIdentity=(token?:string)=>post("refer",{token});
let scanQueue=Promise.resolve();
export async function scanIdentityPhoto(input: {file:File; slot:ScanSlot; cloud:boolean; rotation?:number; row?:number; token?:string}): Promise<ScanVerdict> {
  const request=scanQueue.then(()=>post("scan",{...input,row:String(input.row??26),rotation:String(input.rotation??0),cloud:String(input.cloud)}));
  scanQueue=request.then(()=>{},()=>{});
  const result=await request;
  if(result?.error==="TOO_LARGE") return {kind:"oversize"};
  return result?.kind ? result : {kind:"unavailable"};
}
