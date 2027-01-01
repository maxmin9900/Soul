import test from "node:test";
import assert from "node:assert/strict";
import { validFile, suggest, tel } from "../src/lib/cv";
test("reject disguised uploads, large files and binary text", () => {
  assert.ok(validFile("pdf", Buffer.from("%PDF-1")));
  assert.ok(!validFile("pdf", Buffer.from("not pdf")));
  assert.ok(!validFile("txt", Buffer.from([1, 0])));
  assert.ok(!validFile("jpg", new Uint8Array(5242881)));
  assert.ok(!validFile("doc", Buffer.from("x")));
});
test("local extraction handles digits, contacts and aliases", () => {
  const f = suggest(
    "نام: رها آزمایشی\nRAHA@example.org\n۰۹۱۲۱۲۳۴۵۶۷\nReact.js ReactJS TypeScript\n۴ سال سابقه\nدانشگاه تهران",
  );
  assert.equal(f.name, "رها آزمایشی");
  assert.equal(f.email, "raha@example.org");
  assert.equal(tel(f.phone), tel("+98 912 1234567"));
  assert.equal(f.skills, "React, TypeScript");
  assert.match(f.experience, /4/);
  assert.match(f.education, /تهران/);
  assert.equal(suggest("Some text without contact info").email, "");
});
