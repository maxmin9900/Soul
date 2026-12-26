import {test} from "node:test";
import assert from "node:assert/strict";
import {adviceText,periods,workforce,average,ratio,signals,managers} from "../src/lib/people";
import {csv,excel} from "../src/lib/people-export";
test("equal inclusive date ranges and invalid or future dates",()=>{
  assert.deepEqual(periods("2024-03-01","2024-03-02","2024-03-02")?.[1],{from:"2024-02-28",to:"2024-02-29"});
  for(const [a,b] of [["2024-02-30","2024-03-01"],["2024-03-02","2024-03-01"],["2020-01-01","2024-02-01"],["2024-01-01","2024-05-02"]])
    assert.equal(periods(a,b,"2024-04-01"),null);
});
test("same-period join and exit is not an opening cohort loss",()=>{
 const people=[{start:"2023-01-01",exit:null},{start:"2023-02-01",exit:"2024-01-01"},
 {start:"2024-01-01",exit:"2024-01-31"},{start:"2024-01-31",exit:null}];
 const w=workforce(people,"2024-01-01","2024-01-31","2024-01-31");
 assert.deepEqual([w.opening.length,w.closing.length,w.retention,w.turnover,w.growth],[2,2,50,100,0]);
 assert.equal(workforce([{start:null,exit:null}],"2024-01-01","2024-01-31","2024-01-31").growth,null);
 assert.equal(ratio(1,0),null);assert.equal(average([]),null);
});
test("alerts compare percentage points, omit missing baselines",()=>{
 const m=(value:number|null)=>({key:"conversion",label:"",unit:"%",rows:[],note:"",value});
 assert.deepEqual(signals([m(10)],[m(15)]),["conversion"]);
 assert.deepEqual(signals([m(10)],[m(null)]),[]);
 assert.ok(!managers("EMPLOYEE")&&!managers("FINANCE_MANAGER")&&managers("DEPARTMENT_MANAGER"));
});
test("export handles Persian text, formula injection and numeric negatives",async()=>{
 const rows=[["=cmd","نام",-3,null]];
 assert.equal(csv(rows),'\ufeff"\'=cmd","نام",-3,""');
 const data=await excel(rows,true).arrayBuffer();
 assert.equal(new DataView(data).getUint32(0,true),0x04034b50);
});
test("model list numbering can be removed without accepting fabricated statistics",()=>{
 assert.match(adviceText('["۱. دلایل خروج را بررسی کنید","۲) با مدیران جلسه بگذارید"]'),/^• دلایل/);
 assert.throws(()=>adviceText('["نرخ ۲۳ درصد افزایش یافت","با مدیران جلسه بگذارید"]'));
 assert.throws(()=>adviceText('["Conduct an interview."]'));
});
