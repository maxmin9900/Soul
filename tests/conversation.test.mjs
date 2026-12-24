import {test} from "node:test";
import assert from "node:assert/strict";
import {chatLanguage,conversation,languageSwitch} from "../src/lib/conversation.ts";
import {manual,retrieve} from "../src/lib/help.ts";

test("Social messages are answered without retrieval in the user's language",()=>{
  for (const [q,lang] of [["سلام 👋","fa"],["درود","fa"],["سلام وقت بخیر","fa"],["Hi! Good morning!","en"],["سلام خوبی؟","fa"],["مرسی","fa"],["خداحافظ","fa"],
    ["Hi","en"],["Hello there!","en"],["How are you?","en"],["THANK YOU","en"],["Bye","en"],["what's your name?","en"]]) {
    assert.equal(chatLanguage(q,lang==="en"?"fa":"en"),lang,q);
    assert.match(conversation(q,lang).reply,lang==="fa"?/[ا-ی]/:/[a-z]/i,q);
  }
});
test("A greeting followed by a question keeps the actual request",()=>{
  for (const [q,lang,title] of [
    ["سلام، چطور گزارش کار ثبت کنم؟","fa","گزارش کار"],
    ["Hello! How do I enter an IBAN?","en","شبا را"],
    ["Hi, how do I upload my national ID?","en","کارت ملی"],
    ["سلام How do I edit my profile?","en","پروفایل"],
  ]) {
    const {query,prefix,reply}=conversation(q,lang);
    assert.equal(chatLanguage(q,"fa"),lang);
    assert.equal(reply,"");
    assert.ok(prefix);
    assert.ok(retrieve(query,manual)[0].title.includes(title),q);
  }
});
test("English references exist for each guide and common requests retrieve the right section",()=>{
  assert.ok(manual.every(p=>p.titleEn && p.bodyEn));
  for (const [q,title] of [
    ["How do I download a PDF?","PDF"],["How do I submit a work report?","work report"],
    ["Where is my salary?","payslip"],["How do I publish a JD?","JD"],["How do I change my phone number?","profile"],
    ["Why was my national ID photo rejected?","national ID"],
  ]) assert.ok(retrieve(q,manual)[0].titleEn.includes(title),q);
  assert.deepEqual(retrieve("What is the weather today?",manual),[]);
});
test("The user can change response language and keep a hiring code",()=>{
  for (const [q,lang] of [["In English please","en"],["به فارسی بگو","fa"],["English","en"],["Farsi","fa"]]){
    assert.ok(languageSwitch(q));
    assert.equal(chatLanguage(q,lang==="en"?"fa":"en"),lang);
  }
  assert.equal(chatLanguage("HR-024","fa"),"fa");
  assert.equal(chatLanguage("Status of HR-۰۲۴?","fa"),"en");
  assert.equal(chatLanguage("شبا را با IR بزنم؟","en"),"fa");
});
