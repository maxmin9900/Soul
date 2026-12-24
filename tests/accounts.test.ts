import {test} from "node:test";
import assert from "node:assert/strict";
import {canManage,strong,seal,matches} from "../src/lib/accounts";
test("account permissions default deny",()=>{
  assert.equal(canManage("EMPLOYEE","EMPLOYEE"),false);
  assert.equal(canManage("HR_MANAGER","CEO"),false);
  assert.equal(canManage("HR_MANAGER","HR_MANAGER"),false);
  assert.equal(canManage("HR_MANAGER","EMPLOYEE"),true);
  assert.equal(canManage("CEO","CEO"),false);
});
test("password policy accepts Persian letters and digits",()=>{
  assert.ok(strong("یک رمز بلند ۱۲۳"));
  assert.ok(!strong("short123"));
  assert.ok(!strong("123456789012345"));
});
test("codes are salted and bound to both request and phone",()=>{
  process.env.SESSION_SECRET="unit-test";
  const hash=seal("one","0912","000012");
  assert.notEqual(hash,seal("one","0912","000012"));
  assert.ok(matches("one","0912","000012",hash));
  assert.ok(!matches("two","0912","000012",hash));
  assert.ok(!matches("one","0913","000012",hash));
  assert.ok(!matches("one","0912","123456",hash));
  assert.ok(!matches("one","0912","123456","123456"));
});
