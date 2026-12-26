import {test} from "node:test";
import assert from "node:assert/strict";
import {defaults,intent,policy,sensitive,usage} from "../src/lib/ai-core";
import {matchSkills,analyzeResume} from "../src/server/ai/resume";

test("rates require both prices and never silently price unknown usage",()=>{
  assert.equal(usage({},1,1),null);
  assert.equal(usage({prompt_tokens:500,completion_tokens:100},2,5)?.estimatedCost,0.0015);
  assert.equal(usage({prompt_tokens:1,completion_tokens:1},null,null)?.estimatedCost,null);
  assert.ok(policy(defaults));
  assert.equal(policy({...defaults,outputRate:4}),null);
  assert.equal(policy({...defaults,model:"untrusted\nmodel"}),null);
  assert.equal(policy({...defaults,dailyCalls:0}),null);
});
test("separate live queries, help questions and sensitive input",()=>{
  assert.equal(intent("تعداد کارکنان فعال"),"headcount");
  assert.equal(intent("team skill gaps"),"gaps");
  assert.equal(intent("شکاف مهارتی من"),"gaps");
  assert.equal(intent("how many open hiring requests?"),"hiring");
  assert.equal(intent("my learning plans"),"plans");
  assert.equal(intent("چطور برنامه یادگیری بسازم؟"),null);
  assert.equal(intent("salary report for employees"),null);
  for(const s of ["test@example.org","۰۹۱۲ ۳۴۵ ۶۷۸۹","password=foo"]) assert.ok(sensitive.test(s));
});
test("resume evidence handles Unicode, aliases and technical boundaries",async()=>{
  const r=matchSkills("JavaScript, PostgreSQL، پایتون، C++",["Java","JS","JavaScript","SQL","python","C","C++"]);
  assert.deepEqual(r.hits,["JS","python","C++"]);
  assert.deepEqual(r.missing,["Java","SQL","C"]);
  const a=await analyzeResume("No job data",{department:"A",jobTitle:"Analyst",skills:[]});
  assert.equal(a.score,0);
  assert.equal(a.skills.length,0);
});
test("guard model field and zero-priced accounting",()=>{
  assert.equal(policy({...defaults,model:"sk-example"}),null);
  assert.equal(usage({prompt_tokens:1,completion_tokens:1},0,0)?.estimatedCost,0);
  assert.equal(intent("تعداد درخواست جذب نیرو"),"hiring");
  assert.equal(intent("آمار ورود نیروی جدید"),"onboarding");
});
import {planText} from "../src/lib/ai-core";
test("AvalAI exercises remain editable for text and weekly structured results",()=>{
  assert.equal(planText(["practice","review"]),"practice\nreview");
  assert.equal(planText([{week:1,activity:"first"}]),"1 · first");
  assert.equal(planText({}),"");
});
