

export interface ResumeAnalysis {
  summary: string;
  summaryEn: string;
  score: number; // 0..100 overall fit
  match: number; // 0..100 skill match against the JD
  skills: string[];
  strengths: string[];
  risks: string[];
  experience: string;
  education: string;
}

export interface JDContext {
  jobTitle: string;
  department: string;
  description?: string | null;
  skills?: string[];
  experienceYears?: number | null;
  minDegree?: string | null;
}

// Evidence stays inside Soul. Synonyms must be curated, never inferred from an applicant's identity.
export const synonyms=[
  ["javascript","js","جاوا اسکریپت","جاوااسکریپت"],["typescript","ts","تایپ اسکریپت"],
  ["react","reactjs","react.js","ری اکت","ریکت"],["postgres","postgresql"],
  ["node.js","nodejs","نود جی اس"],["python","پایتون"],["sql","اس کیو ال"],
  ["teamwork","کار تیمی","همکاری تیمی"],["problem solving","حل مسئله","حل مساله"],
  ["communication","ارتباط موثر","ارتباط مؤثر"],["project management","مدیریت پروژه"]
];
function normalize(s:string){
  return s.normalize("NFKC").toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\u200c\s-]+/g," ").trim();
}
export function matchSkills(resume:string,skills:string[]){
  const text=normalize(resume);
  const hits:string[]=[], missing:string[]=[];
  const seen=new Set<string>();
  for(const label of skills){
    if(typeof label!=="string"||label.length>80) continue;
    const key=normalize(label);
    const names=synonyms.find(group=>group.includes(key))??[key];
    if(!key||seen.has(names[0])) continue;
    seen.add(names[0]);
    const found=names.some(n=>{
      const expr=n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
      const evidence = n==="js"||n==="ts" ? text.replace(/([\p{L}\p{N}])\.(js|ts)\b/gu,"$1") : text;
      return new RegExp("(^|[^\\p{L}\\p{N}])"+expr+"(?=$|[^\\p{L}\\p{N}+#])","u").test(evidence);
    });
    (found?hits:missing).push(label.trim());
    if(seen.size>=80) break;
  }
  return {hits,missing,total:seen.size};
}
export async function analyzeResume(resumeText:string,jd:JDContext):Promise<ResumeAnalysis>{
  const {hits,missing,total}=matchSkills(resumeText,Array.isArray(jd.skills)?jd.skills:[]);
  const match=total?Math.round(100*hits.length/total):0;
  return {
    summary:total?`برای ${hits.length} مورد از ${total} مهارت شغلی در رزومه شاهد متنی یافت شد. در مصاحبه بررسی شود.`:"معیار مهارتی تعریف نشده است. بررسی انسانی لازم است.",
    summaryEn:total?`Text mentions ${hits.length} of ${total} job skills. Verify in an interview.`:"No skill criteria defined. Human review required.",
    score:match,match,skills:hits,
    strengths:hits.length?["ذکر شده در رزومه · "+hits.join("، ")]:[],
    risks:missing.length?["نیازمند بررسی در مصاحبه · "+missing.join("، ")]:[],
    experience:"—",education:"—"
  };
}
