import test from "node:test";
import assert from "node:assert/strict";
import {nextStep,checklistDefaults} from "../src/lib/handoff";
test("no shortcut past profile, account or handover, even for an existing goal",()=>{
  for(const profile of [true,false]) for(const account of [null,false,true])
    for(const checklist of [false,true]) for(const goal of [true,false]){
      const stage=nextStep({profile,account,checklist,goal});
      assert.equal(stage==="done",!!(profile && account && checklist && goal));
      if(!profile) assert.equal(stage,"profile");
      if(profile && !account) assert.equal(stage,"account");
    }
});
test("fallback tasks require no invented equipment or signatures",()=>{
  assert.deepEqual(checklistDefaults().map(i=>i.type),["DOCUMENT","SYSTEM"]);
});
