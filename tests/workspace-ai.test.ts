import {test} from "node:test";
import assert from "node:assert/strict";
import {workspace,workspaces} from "../src/lib/workspace-ai";
test("workspace guidance uses an exact allowlist and respects role boundaries",()=>{
  assert.equal(workspaces.length,12);
  for(const [path,fa,en] of workspaces){
    assert.equal(workspace(path,"CEO")?.[0],path);
    assert.ok(fa&&en);
  }
  for(const path of ["/hr","/onboarding","/talent","/org","/reports","/me?person=other","/api","__proto__",null])
    assert.equal(workspace(path,"EMPLOYEE"),undefined);
  assert.equal(workspace("/onboarding","DEPARTMENT_MANAGER"),undefined);
  assert.equal(workspace("/org","FINANCE_MANAGER"),undefined);
  assert.equal(workspace("/me","EMPLOYEE")?.[0],"/me");
});
