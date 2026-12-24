import {test} from "node:test";
import assert from "node:assert/strict";
import {invalidFields,validDay,isReviewer,localDay} from "../src/lib/growth";
const manager={role:"DEPARTMENT_MANAGER" as const,userId:"mgr",employeeId:"self",departmentId:"a",name:"",nameEn:"",email:""};
test("Manager cannot review self or another department",()=>{
 assert.ok(isReviewer(manager,"peer","a"));
 assert.ok(!isReviewer(manager,"self","a"));
 assert.ok(!isReviewer(manager,"other","b"));
 assert.ok(!isReviewer({...manager,departmentId:null},"other",null));
 assert.ok(!isReviewer({...manager,role:"HR_MANAGER"},"self","a"));
});
test("No invalid calendar dates, past dates or empty evidence",()=>{
 assert.ok(!validDay("2027-02-29","2027-02-01"));
 assert.ok(!validDay("2027-02-20","2027-02-21"));
 assert.equal(localDay(new Date("2026-03-20T22:00:00Z")),"2026-03-21");
 assert.deepEqual(invalidFields("REVIEW",{feedback:"     ",development:"practice",followUp:"2027-03-01"},"2027-03-01"),["feedback"]);
 assert.deepEqual(invalidFields("GOAL",{},"2027-01-01"),["goal","measure","due"]);
});
