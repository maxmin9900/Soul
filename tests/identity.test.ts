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
