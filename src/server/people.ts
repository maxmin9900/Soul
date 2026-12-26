import "server-only";
import {db} from "./db";
import {departmentScope,type SessionUser} from "@/lib/permissions";
import {localDay} from "@/lib/growth";
import {average,days,managers,periods,ratio,reasons,shift,signals,workforce,type Metric} from "@/lib/people";

export type Filters={from?:string;to?:string;dept?:string;team?:string};
export async function people(user:SessionUser,filters:Filters,fa:boolean){
  if(!managers(user.role)) return null;
  const t=(a:string,b:string)=>fa?a:b;
  const today=localDay();
  const {from=shift(today,-89),to=today,dept="",team=""}=filters;
  if([from,to,dept,team].some(v=>typeof v!=="string"||v.length>90))return null;
  const ranges=periods(from,to,today);
  const scope=departmentScope(user);
  if(!ranges||(scope&&dept&&scope!==dept))return null;
  const departments=await db.department.findMany({where:{id:scope??undefined},orderBy:{sortOrder:"asc"},
    select:{id:true,name:true,nameEn:true,teams:{select:{id:true,name:true,nameEn:true},orderBy:{sortOrder:"asc"}}}});
  const dep=scope||dept;
  const unit=departments.find(d=>d.id===dep);
  const group=unit?.teams.find(g=>g.id===team);
  if((dep&&!unit)||(team&&!group))return null;
  const position=team?{teamId:team}:dep?{OR:[{team:{departmentId:dep}},{teamId:null,departmentId:dep}]}:{};
  const [employees,requests]=await db.$transaction([
    db.employee.findMany({where:{OR:[
      {status:"ACTIVE",...(dep?{position:{is:position}}:{})},
      {status:"INACTIVE",offboardingRequest:{is:{exitDate:{not:null},exitDepartmentId:dep||undefined,exitTeamId:team||undefined}}}
    ]},select:{
      name:true,nameEn:true,status:true,contractType:true,startDate:true,
      position:{select:{teamId:true,team:{select:{departmentId:true}},departmentId:true,
        requirements:{select:{level:true,skillId:true,skill:{select:{label:true}}}}}},
      offboardingRequest:{select:{exitDate:true,exitReason:true,source:true,exitDepartmentId:true,exitTeamId:true}},
      firstReview:{select:{stage:true,due:true,createdAt:true,followUp:true}},
      onboardingRecord:{select:{startedAt:true,completedAt:true}},
      learningPlans:{select:{status:true,due:true,target:true,skill:{select:{label:true}}}},
      skillRatings:{select:{skillId:true,verified:true}},
    },orderBy:{id:"asc"}}),
    db.hiringRequest.findMany({where:{departmentId:dep||undefined,...(team?{position:{teamId:team}}:{})},
      select:{code:true,requestDate:true,candidates:{where:{createdAt:{gte:new Date(shift(ranges[1].from,-1)),lt:new Date(shift(to,1))}},
        select:{createdAt:true,status:true,interviews:{where:{status:"COMPLETED"},select:{id:true},take:1},offer:{select:{signedAt:true}}}}}})
  ],{isolationLevel:"RepeatableRead"});
  const display=(v:{name:string;nameEn:string})=>fa?v.name:v.nameEn||v.name;
  const units=new Map(departments.map(d=>[d.id,display(d)]));
  const teams=new Map(departments.flatMap(d=>d.teams.map(g=>[g.id,display(g)] as const)));
  const staff=employees.map(e=>{
    const leave=e.status==="INACTIVE"?e.offboardingRequest:null;
    const d=leave?leave.exitDepartmentId:e.position?.team?.departmentId??e.position?.departmentId;
    const g=leave?leave.exitTeamId:e.position?.teamId;
    const unitName=units.get(d??"")??t("واحد نامشخص","Unknown unit");
    const teamName=teams.get(g??"");
    return {...e,label:display(e)+" · "+unitName+(teamName?" / "+teamName:""),unitName,
      start:e.startDate?localDay(e.startDate):null,exit:leave?.exitDate?localDay(leave.exitDate):null};
  });
  const candidates=requests.flatMap(r=>r.candidates.map(c=>({
    date:localDay(c.createdAt),request:localDay(r.requestDate),code:r.code,
    interview:!!c.interviews.length,offer:!!c.offer,signed:c.offer?.signedAt?localDay(c.offer.signedAt):null
  })));
  function calculate(start:string,end:string){
    const inside=(date:string)=>date>=start&&date<=end;
    const data:Metric[]=[];
    const pct="%",duration=t("روز","days");
    const add=(key:string,label:string,rows:string[],value:number|null=rows.length,unit="",note="")=>{
      data.push({key,label,rows,value,unit,note});
    };
    const w=workforce(staff,start,end,today);
    const names=(p:typeof staff)=>p.map(e=>e.label);
    const dateNote=t("بر اساس تاریخ شروع و خروج ثبت‌شده","Based on recorded employment dates");
    const basis=t("ابتدا / پایان","Opening / closing")+" · "+w.opening.length+" / "+w.closing.length;
    add("headcount",t("نیرو در پایان دوره","Closing headcount"),names(w.closing),w.unknown&&end!==today?null:w.closing.length,"",dateNote);
    add("joins",t("ورودی‌ها","Starters"),w.joins.map(e=>e.label+" · "+e.start));
    add("growth",t("رشد تعداد نیرو","Headcount growth"),[...names(w.joins).map(n=>"+ "+n),...names(w.exits).map(n=>"− "+n)],w.growth,pct,basis);
    add("exits",t("خروج قطعی","Exits"),w.exits.map(e=>e.label+" · "+e.exit));
    add("turnover",t("نرخ خروج","Turnover"),names(w.exits),w.turnover,pct,basis+" · "+t("خروج تقسیم بر میانگین تعداد نیرو","Exits / mean headcount"));
    add("retention",t("ماندگاری","Retention"),names(w.retained),w.retention,pct,t("باقی‌مانده از ابتدای دوره","Retained from opening cohort")+" · "+w.retained.length+" / "+w.opening.length);
    const pool=candidates.filter(c=>inside(c.date));
    const signed=pool.filter(c=>c.signed);
    const hireRows=signed.filter(c=>c.signed!>=c.date);
    const fillRows=Array.from(new Map(signed.filter(c=>c.signed!>=c.request).map(c=>[c.code,c])).values());
    const rows=(list:typeof pool)=>list.map(c=>c.code+" · "+c.date+(c.signed?" → "+c.signed:""));
    add("applications",t("رزومه‌ها","Applications"),rows(pool));
    add("interviews",t("مصاحبه یا مراحل بعد","Interview or later"),rows(pool.filter(c=>c.interview||c.offer)));
    add("offers",t("پیشنهاد همکاری","Offers"),rows(pool.filter(c=>c.offer)));
    add("hires",t("قرارداد امضاشده","Signed"),rows(signed));
    add("conversion",t("تبدیل به استخدام","Hire conversion"),rows(signed),ratio(signed.length,pool.length),pct,signed.length+" / "+pool.length);
    add("timeHire",t("از رزومه تا امضا","Time to hire"),rows(hireRows),average(hireRows.map(c=>days(c.date,c.signed!))),duration);
    add("timeFill",t("از درخواست تا امضا","Time to fill"),fillRows.map(c=>c.code+" · "+c.request+" → "+c.signed),average(fillRows.map(c=>days(c.request,c.signed!))),duration);
    const onboarding=staff.flatMap(e=>e.onboardingRecord?[{label:e.label,start:localDay(e.onboardingRecord.startedAt),end:e.onboardingRecord.completedAt?localDay(e.onboardingRecord.completedAt):null}]:[]).filter(o=>inside(o.start));
    const finished=onboarding.filter(o=>o.end&&o.end>=o.start);
    add("onboarding",t("شروع ورود","Onboarding starts"),onboarding.map(o=>o.label+" · "+o.start));
    add("onboardRate",t("تکمیل ورود","Onboarding completion"),finished.map(o=>o.label),ratio(finished.length,onboarding.length),pct,finished.length+" / "+onboarding.length);
    add("onboardTime",t("زمان تکمیل ورود","Onboarding time"),finished.map(o=>o.label+" · "+o.start+" → "+o.end),average(finished.map(o=>days(o.start,o.end!))),duration);
    add("onboardLate",t("ورود باز بیش از ۱۴ روز","Open for over 14 days"),onboarding.filter(o=>!o.end&&days(o.start,today)>14).map(o=>o.label+" · "+o.start));
    const reviews=staff.flatMap(e=>e.firstReview?[{label:e.label,...e.firstReview}]:[]).filter(r=>inside(r.due.toISOString().slice(0,10)));
    const done=reviews.filter(r=>r.stage==="DONE");
    add("reviews",t("ارزیابی‌های سررسید دوره","Reviews due"),reviews.map(r=>r.label+" · "+r.stage));
    add("feedback",t("منتظر بازخورد مدیر","Awaiting manager feedback"),reviews.filter(r=>r.stage==="REVIEW").map(r=>r.label));
    add("practice",t("در حال تمرین","In practice"),reviews.filter(r=>r.stage==="PRACTICE").map(r=>r.label));
    add("reflection",t("منتظر خودارزیابی","Awaiting reflection"),reviews.filter(r=>r.stage==="REFLECT").map(r=>r.label));
    add("completedReviews",t("ارزیابی بسته‌شده","Closed reviews"),done.map(r=>r.label));
    add("reviewRate",t("اتمام چرخهٔ ارزیابی","Reviews completed"),done.map(r=>r.label),ratio(done.length,reviews.length),pct,done.length+" / "+reviews.length);
    add("reviewLate",t("ارزیابی عقب‌افتاده","Past due reviews"),reviews.filter(r=>r.stage!=="DONE"&&(r.followUp??r.due).toISOString().slice(0,10)<today).map(r=>r.label));
    const plans=staff.flatMap(e=>e.learningPlans.map(p=>({...p,label:e.label+" · "+p.skill.label+" → "+p.target}))).filter(p=>inside(p.due.toISOString().slice(0,10)));
    const passed=plans.filter(p=>p.status==="DONE");
    add("plans",t("برنامه‌های سررسید دوره","Learning plans due"),plans.map(p=>p.label));
    add("submitted",t("نتایج منتظر بررسی","Awaiting assessment"),plans.filter(p=>p.status==="SUBMITTED").map(p=>p.label));
    add("attained",t("اهداف محقق‌شده","Verified learning goals"),passed.map(p=>p.label));
    add("learningRate",t("تحقق هدف تأییدشده","Verified target attainment"),passed.map(p=>p.label),ratio(passed.length,plans.length),pct,passed.length+" / "+plans.length);
    add("overdue",t("تمرین عقب‌افتاده","Overdue exercises"),plans.filter(p=>p.status==="OPEN"&&p.due.toISOString().slice(0,10)<today).map(p=>p.label));
    return {data,w};
  }
  const current=calculate(from,to),previous=calculate(ranges[1].from,ranges[1].to);
  const {closing,exits}=current.w;
  function breakdown(list:typeof staff,key:(e:typeof staff[number])=>string){
    const groups=new Map<string,string[]>();
    for(const e of list){
      const label=key(e);
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label)!.push(e.label);
    }
    return Array.from(groups,([label,rows])=>({label,rows})).sort((a,b)=>b.rows.length-a.rows.length);
  }
  const skills=new Map<string,{label:string;groups:Record<string,string[]>}>();
  for(const e of staff.filter(e=>e.status==="ACTIVE")){
    for(const r of e.position?.requirements??[]){
      const score=e.skillRatings.find(s=>s.skillId===r.skillId)?.verified;
      const bucket=score==null?"unknown":score>=r.level?"met":score===r.level-1?"one":"many";
      if(!skills.has(r.skillId))skills.set(r.skillId,{label:r.skill.label,groups:{met:[],one:[],many:[],unknown:[]}});
      skills.get(r.skillId)!.groups[bucket].push(e.label+" · "+(score??"—")+" / "+r.level);
    }
  }
  const size=days(from,to)+1,count=Math.min(10,size);
  const timeline=Array.from({length:count},(_,i)=>{
    const begin=shift(from,Math.floor(i*size/count)),finish=shift(from,Math.floor((i+1)*size/count)-1);
    const joins=current.w.joins.filter(e=>e.start!>=begin&&e.start!<=finish);
    const leaves=current.w.exits.filter(e=>e.exit!>=begin&&e.exit!<=finish);
    return {begin,finish,joins:joins.length,exits:leaves.length,
      rows:[...joins.map(e=>"+ "+e.label+" · "+e.start),...leaves.map(e=>"− "+e.label+" · "+e.exit)]};
  });
  const warnings=signals(current.data,previous.data);
  return {timeline,departments,filters:{from,to,dept:dep,team},today,scope:!!scope,
    name:group?display(unit!)+" / "+display(group):unit?display(unit):t("کل سازمان","Organization"),
    ranges,metrics:current.data.map((m,i)=>({...m,before:previous.data[i].value,priorRows:previous.data[i].rows})),warnings,
    contracts:breakdown(closing,e=>({FULL_TIME:t("تمام‌وقت","Full-time"),PART_TIME:t("پاره‌وقت","Part-time"),CONTRACT:t("قراردادی","Contract")}[e.contractType]??e.contractType)),
    units:breakdown(closing,e=>e.unitName),
    reasons:breakdown(exits,e=>reasons.find(([code])=>code===e.offboardingRequest?.exitReason)?.[fa?1:2]??t("دلیل ثبت نشده","Unspecified")),
    sources:breakdown(exits,e=>e.offboardingRequest?.source==="RESIGNATION"?t("استعفا","Resignation"):t("درخواست سازمان","Employer initiated")),
    unknown:staff.filter(e=>!e.start).length,unassigned:exits.filter(e=>!e.offboardingRequest?.exitDepartmentId).length,
    heat:[...skills.values()].sort((a,b)=>b.groups.many.length-a.groups.many.length)};
}
export type PeopleBoard=NonNullable<Awaited<ReturnType<typeof people>>>;
