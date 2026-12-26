import test from "node:test";
import assert from "node:assert/strict";
import {gap,level,skillKey,suggestions,transition} from "../src/lib/competencies";

test("unassessed is distinct from zero and surplus never becomes a negative gap",()=>{
  assert.equal(gap(4,null),null);
  assert.equal(gap(undefined,2),null);
  assert.equal(gap(4,0),4);
  assert.equal(gap(3,5),0);
});
test("normalize imported suggestions without assigning a score",()=>{
  assert.deepEqual(suggestions('["SQL"," sql ",null,1,"تحليل","تحلیل"]'),["SQL","تحليل"]);
  assert.deepEqual(suggestions("broken"),[]);
  assert.equal(skillKey("  كار تیمی "),skillKey("کار تیمی"));
});
test("proficiency requires an integer on the scale",()=>{
  for(const n of [null,"2",NaN,-1,6,2.5]) assert.equal(level(n),false);
  assert.equal(level(0),true);assert.equal(level(0,1),false);assert.equal(level(5),true);
});
test("learning plans separate submission, review, revision and closure",()=>{
  assert.equal(transition("OPEN","submit",true,false),"SUBMITTED");
  assert.equal(transition("OPEN","submit",false,true),null);
  assert.equal(transition("SUBMITTED","complete",true,false),null);
  assert.equal(transition("SUBMITTED","return",false,true),"OPEN");
  assert.equal(transition("SUBMITTED","complete",false,true),"DONE");
  assert.equal(transition("DONE","return",false,true),null);
});
