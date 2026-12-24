import test from "node:test";
import assert from "node:assert/strict";
import {manual,retrieve} from "../src/lib/help.ts";

test("Persian questions retrieve the right section of the manual", ()=>{
  for(const [query,title] of [
    ["شبا با ir","شبا را"],["دانلود PDF","چطور فایل"],["رد شدن عکس کارت ملی","چرا عکس"],
    ["مرحله سوم جذب","چرا جذب"],["چطور گزارش کار ثبت کنم؟","چطور گزارش"],["نام دارنده کارت","شماره حساب"]
  ]) assert.ok(retrieve(query,manual)[0].title.startsWith(title),query);
  assert.deepEqual(retrieve("کهکشان راه شیری",manual),[]);
});
