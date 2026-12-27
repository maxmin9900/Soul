import test from "node:test";
import assert from "node:assert/strict";
import {identifyDocument} from "../src/lib/document-scan";

test("OCR requires multiple document-specific markers",()=>{
  for (const text of ["یک تصویر معمولی","سازمان ثبت احوال کشور","فاکتور شماره ملی نام پدر نام خانوادگی","کارت ملی"])
    assert.equal(identifyDocument(text).kind,null);
  const front=identifyDocument("شماره ملی ۱۲۳۴۵۶۷۸۹۱ نام خانوادگی تاریخ تولد");
  assert.equal(front.kind,"cardFront");
  assert.equal(front.id,"1234567891");
  assert.equal(identifyDocument("شماره ملی ۱۱۱۱۱۱۱۱۱۱ نام خانوادگی تاریخ تولد").id,undefined);
  assert.equal(identifyDocument("وزارت کشور سازمان ثبت احوال کارت را به اداره پست تحویل دهید").kind,"cardBack");
  assert.equal(identifyDocument("شناسنامه نام پدر نام مادر محل تولد").kind,"birthCertificate");
});

import {documentDate,localEvidence,visionEvidence} from "../src/lib/document-scan";
test("Persian calendar, digits and invalid dates",()=>{
 assert.equal(documentDate("۱۳۷۹/۰۱/۰۱"),"2000-03-20");
 assert.equal(documentDate("۱۳۷۹/۱۲/۳۰"),"2001-03-20");
 assert.equal(documentDate("۱۳۸۰/۱۲/۳۰"),undefined);
 assert.equal(documentDate("1995-02-29"),undefined);
});
test("read only field values and keep the back free of personal data",()=>{
 const result=localEvidence("کارت هوشمند ملی\nنام: سارا\nنام خانوادگی: راد\nنام پدر: رضا\nتاریخ تولد: ۱۳۷۹/۰۱/۰۱\nشماره ملی: ۱۲۳۴۵۶۷۸۹۱");
 assert.equal(result.kind,"cardFront");
 assert.deepEqual(result.fields,{firstName:"سارا",lastName:"راد",birthDate:"2000-03-20",nationalId:"1234567891"});
 assert.deepEqual(visionEvidence({side:"cardBack",clear:true,labels:["سریال"],firstName:"سارا"}).fields,{});
});
test("incomplete or ambiguous cloud classifications cannot issue approval",()=>{
 for(const item of [{side:"other"},{side:"cardFront",clear:true,labels:["نام","نام","نام"]},{side:"birthCertificate",clear:false,labels:["نام","پدر","مادر"]}])
 assert.equal(visionEvidence(item).kind,null);
});

import {resolveEvidence} from "../src/lib/document-scan";
test("reject unresolved conflicts and accept a whole number supported by two passes",()=>{
 const reads=["1334567891","1234567891","1234567891"].map(id=>localEvidence("شماره ملی "+id+" نام پدر تاریخ تولد"));
 assert.equal(resolveEvidence(reads.slice(0,2)).kind,null);
 assert.equal(resolveEvidence(reads).fields.nationalId,"1234567891");
 assert.equal(resolveEvidence([...reads,localEvidence("شناسنامه نام پدر نام مادر")]).kind,null);
});

import {readIdToken} from "../src/lib/document-scan";
test("preserve leading zeroes, bidi marks and mixed digit scripts",()=>{
 assert.equal(readIdToken("شماره ملی ۰۰۱\u200f-٢٣۴ ۵۶۷۹"),"0012345679");
 assert.equal(readIdToken("0012345678"),undefined);
 assert.equal(readIdToken("00123\n45679"),undefined);
 assert.equal(readIdToken("0012345679 / 1234567891"),undefined);
 assert.equal(readIdToken("10012345679"),undefined);
});

import {bookletLabels} from "../src/lib/document-scan";
import {fromJalali,toJalali,jalaliMonthLength,iranianWeekday} from "../src/lib/jalali";
test("booklet headings and identity labels can come from separate page crops",()=>{
 assert.ok(bookletLabels("شناسنامه\nنام خانوادگی\nنام مادر"));
 assert.ok(bookletLabels("ثبت احوال\nتاریخ ولادت\nمحل تولد\nنام مادر"));
 for(const t of ["شناسنامه","نام مادر نام پدر","نام پدر شناسنامه نام پدر","فاکتور نام پدر نام مادر شناسنامه"])
  assert.equal(bookletLabels(t),false);
});
test("front classification does not require printed digits",()=>{
 const evidence=localEvidence("کارت هوشمند ملی نام خانوادگی تاریخ تولد");
 assert.equal(evidence.kind,"cardFront");
 assert.equal(evidence.fields.nationalId,undefined);
});
test("Persian dates preserve ISO dates around leap years and Nowruz",()=>{
 assert.equal(jalaliMonthLength(1403,12),30);
 assert.equal(jalaliMonthLength(1404,12),29);
 assert.equal(iranianWeekday(new Date("2025-03-22")),0);
 for(const day of ["2025-03-20","2025-03-21","2024-03-20","2006-08-17","1950-01-01"]){
   const {jy,jm,jd}=toJalali(new Date(day));
   assert.equal(fromJalali(jy,jm,jd).toISOString().slice(0,10),day);
 }
});
