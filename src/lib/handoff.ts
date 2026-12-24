export type Progress = {
  profile:boolean; account:boolean|null; checklist:boolean; goal:boolean;
};
export function nextStep(p:Progress):keyof Progress|"done"{
  if(!p.profile) return "profile";
  if(!p.account) return "account";
  if(!p.checklist) return "checklist";
  return p.goal ? "done" : "goal";
}
export function checklistDefaults(){
  return [
    {type:"DOCUMENT",label:"تحویل نسخه قرارداد به کارمند",labelEn:"Give the employee a copy of the contract"},
    {type:"SYSTEM",label:"بررسی دسترسی‌های لازم با مدیر مستقیم",labelEn:"Review required access with the line manager"}
  ];
}
