import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidIban, normalizeIban, isValidCardHolder, normalizeHolder, isValidAccountNumber, isValidEmail, isValidPhone, isValidBirthDate, validHttpUrl, validInt,
  missingJD, requiredJD, validSalaryRange, rawAmount, formatAmount, validDate,
} from "../src/lib/validation.ts";

test("money entry preserves the numeric amount when copied or edited", () => {
  for (const [value, display] of [["۹۰۰۰۰۰۰۱", "90,000,001"], ["۱۲٬۳۴۵", "12,345"], ["٣٥٠٠", "3,500"], ["0", "0"], ["", ""]]) {
    assert.equal(formatAmount(value), display);
    assert.equal(rawAmount(display), rawAmount(value));
  }
  assert.equal(formatAmount("۶۰۰۰۰ تا ۸۵۰۰۰ تومان"), "60,000 تا 85,000 تومان");
  assert.ok(validSalaryRange("۶۰ تا ۸۵ میلیون تومان"));
  assert.ok(validSalaryRange("۶۰٬۰۰۰٬۰۰۰ – ۸۵٬۰۰۰٬۰۰۰"));
  for (const value of ["-30", "1.5", "500 تا 200", "قیمت"]) assert.equal(validSalaryRange(value), false);
  for (const value of [-1, 0, NaN, 1.5, 2147483648]) assert.equal(validInt(value, 1), false);
});
test("Iranian mobile numbers and email addresses", () => {
  for (const phone of ["۰۹۱۲۱۲۳۴۵۶۷", "+98 912-123-4567", "٠٩١٢١٢٣٤٥٦٧"]) assert.ok(isValidPhone(phone));
  for (const phone of ["", "02112345678", "091111", "0912123456x"]) assert.equal(isValidPhone(phone), false);
  assert.ok(isValidEmail("hr+inbox@soul.ir"));
  for (const address of ["bad", "a@b", ".a@soul.ir", "a..b@soul.ir", "a@-soul.ir", "a@x..com"]) assert.equal(isValidEmail(address), false);
});
test("JD completion treats zero experience as filled and rejects whitespace", () => {
  const jd = Object.fromEntries(requiredJD.map(key => [key, "ok"]));
  jd.experienceYears = 0;
  assert.deepEqual(missingJD(jd), []);
  Object.assign(jd, { city: "   ", minDegree: "", workLevel: null });
  assert.deepEqual(missingJD(jd), ["city", "workLevel", "minDegree"]);
});
test("dates and meeting links", () => {
  assert.ok(validDate("2024-02-29"));
  assert.equal(validDate("2025-02-29"), false);
  assert.equal(isValidBirthDate("1994-02-30"), false);
  assert.ok(validHttpUrl("https://meet.soul.ir/room"));
  assert.equal(validHttpUrl("example.org"), false);
  assert.equal(validHttpUrl("file:///tmp/x"), false);
});
test("bank details work with local digits and optional IR", () => {
  const bban = "0123456789012345678901";
  const digits = String(98n - BigInt(bban+"182700")%97n).padStart(2,"0")+bban;
  const fa = digits.replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  for (const value of [digits, "IR"+digits,fa," ir "+fa.match(/.{4}/g).join("-")]) {
    assert.equal(normalizeIban(value),"IR"+digits);
    assert.ok(isValidIban(value));
  }
  for(const value of ["IR00"+bban,digits.slice(1),"IR"+"0".repeat(24),"IE"+digits]) assert.equal(isValidIban(value),false);
  assert.ok(isValidAccountNumber("۰۱۲۳-۴۵۶۷"));
  for (const value of ["123","00000","1.2.a.345","1".repeat(21)]) assert.equal(isValidAccountNumber(value),false);
  assert.equal(normalizeHolder("  علي   كريمي "),"علی کریمی");
  for (const value of ["علی‌رضا حسینی","Ana María O'Brien"]) assert.ok(isValidCardHolder(value));
  for (const value of ["","علی","12 حسین","کریم   123"]) assert.equal(isValidCardHolder(value),false);
});
