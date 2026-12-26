export const categories=["technical","behavioral","leadership"] as const;
export function skillKey(label:string){
  return label.normalize("NFKC").toLowerCase().replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/[\s\u200c]+/g," ").trim();
}
export function suggestions(raw?:string|null){
  try{
    const list:unknown=JSON.parse(raw||"[]");
    if(!Array.isArray(list)) return [];
    const unique=new Map<string,string>();
    for(const item of list){
      if(typeof item!=="string") continue;
      const key=skillKey(item);
      if(key && item.length<=80 && !unique.has(key)) unique.set(key,item.trim());
    }
    return [...unique.values()].slice(0,60);
  }catch{return [];}
}
export function level(n:unknown,min=0):n is number{
  return typeof n==="number" && Number.isInteger(n) && n>=min && n<=5;
}
export function gap(required?:number,verified?:number|null){
  return required==null || verified==null ? null : Math.max(0,required-verified);
}
export function transition(status:string,action:string,owner:boolean,reviewer:boolean){
  if(status==="OPEN" && action==="submit" && owner) return "SUBMITTED";
  if(status==="SUBMITTED" && reviewer){
    if(action==="return") return "OPEN";
    if(action==="complete") return "DONE";
  }
  return null;
}
