export const defaults={id:1,enabled:true,model:"",dailyCalls:100,dailyTokens:150000,inputRate:null,outputRate:null};
export function policy(raw:Record<string,unknown>){
  const {enabled,model,dailyCalls,dailyTokens,inputRate,outputRate}=raw;
  const integer=(v:unknown,max:number):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=1&&v<=max;
  const rate=(v:unknown):v is number|null=>v===null||(typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1e7);
  if(typeof enabled!=="boolean"||typeof model!=="string"||/^(?:aa-|sk-|bearer)/i.test(model)||!/^[-a-zA-Z0-9._/:]{0,100}$/.test(model)||
     !integer(dailyCalls,100000)||!integer(dailyTokens,100000000)||!rate(inputRate)||!rate(outputRate)||
     (inputRate===null)!==(outputRate===null)) return null;
  return {enabled,model,dailyCalls,dailyTokens,inputRate,outputRate};
}
export const sensitive=/(?:[۰-۹٠-٩0-9][ .()\-]?){9,}|(?:aa-|sk-|bearer\s+)[a-zA-Z0-9_-]{8,}|\S+@\S+\.\S+|password\s*[=:]|رمز\s*(?:عبور)?\s*[:=]/i;
export function usage(value:unknown,inputRate:number|null,outputRate:number|null){
  const u=value as {prompt_tokens?:number,completion_tokens?:number}|null;
  const valid=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=10000000;
  if(!valid(u?.prompt_tokens)||!valid(u?.completion_tokens)) return null;
  const inputTokens=u.prompt_tokens,outputTokens=u.completion_tokens;
  return {inputTokens,outputTokens,estimatedCost:inputRate===null||outputRate===null?null:
    (inputTokens*inputRate+outputTokens*outputRate)/1000000};
}

export function intent(q:string){
  const s=q.normalize("NFKC").replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").toLowerCase();
  if(/(?:password|salary|salaries|bank|iban|خالص|حقوق|شبا|شماره حساب|رمز)/.test(s)) return null;
  if(/how (do|can|to)|چطور|چگونه/.test(s)) return null;
  if(/(?:تعداد|چند|آمار|headcount|count|how many|report|گزارش|summary)/.test(s)){
    if(/(?:ورود نیروی|onboarding|آنبوردینگ)/.test(s)) return "onboarding";
    if(/(?:کارکنان|کارمند|نفر|نیرو|پرسنل|employee|headcount|staff|people)/.test(s)&&!/(جذب|hiring|مصاحبه)/.test(s)) return "headcount";
    if(/(?:درخواست جذب|درخواست استخدام|hiring request|requisition)/.test(s)) return "hiring";
  }
  if(/(?:شکاف|فاصله مهارت|کمبود مهارت|skill gaps?|missing skills)/.test(s)) return "gaps";
  if(/(?:برنامه.*(?:یادگیری|توسعه|آموزشی)|learning plans?|development plans?|overdue)/.test(s)) return "plans";
  if(/(?:ارزیابی من|وضعیت ارزیابی|my review|review status)/.test(s)) return "review";
  return null;
}

// Some providers encode each week's activity as a separate string or record.
export function planText(value:unknown):string{
  if(typeof value==="string") return value.trim();
  if(Array.isArray(value)&&value.length<=8) return value.map(item=>{
    if(typeof item==="string") return item.trim();
    if(!item||typeof item!=="object"||Array.isArray(item)) return "";
    return Object.values(item).filter(v=>typeof v==="string"||typeof v==="number").join(" · ");
  }).filter(Boolean).join("\n");
  return "";
}
