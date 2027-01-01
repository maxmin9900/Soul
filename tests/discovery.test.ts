import test from "node:test";
import assert from "node:assert/strict";
import {
  engine,
  empty,
  interpret,
  money,
  type Source,
} from "../src/lib/discovery";
const row: Source = {
  id: "a",
  person: "b",
  name: "test",
  content: "Built a Next.js and ReactJS app",
  fields: { experience: "۴ سال", city: "تهران", salary: "۶۵ میلیون تومان" },
  pool: null,
  applied: false,
  created: "",
};
test("Persian and English discovery filters and strict ceilings", () => {
  for (const q of [
    "React و Next.js در تهران با حداقل سه سال سابقه و حقوق زیر ۷۰ میلیون",
    "React and Next.js in Tehran, 3 years, salary under 70 million",
  ]) {
    const f = interpret(q);
    assert.equal(f.salary, "69999999");
    assert.equal(f.years, "3");
    assert.equal(f.skills, "react, next.js");
    const find = engine(f, []);
    assert.equal(find(row)?.score, 100);
    const overrides: Record<string, string>[] = [
      { salary: "70 million" },
      { experience: "2 years" },
      { city: "کرج" },
      { salary: "" },
      { experience: "۳۰ ساله" },
    ];
    for (const fields of overrides)
      assert.equal(
        find({ ...row, fields: { ...row.fields, ...fields } }),
        null,
      );
  }
});
test("Coverage uses distinct job skills and exposes excerpts", () => {
  const r = engine(empty, ["React", "ریکت", "JS", "Java", "Next.js"])(row)!;
  assert.equal(r.score, 50);
  assert.deepEqual(r.missing, ["JS", "Java"]);
  assert.match(r.hits[0].snippet, /reactjs/);
  assert.equal(engine(empty, [])(row)?.score, null);
  assert.equal(engine(empty, ["SQL"])(row)?.score, 0);
});
test("Pay units, ranges and unknown", () => {
  assert.equal(money("۵۵۰٬۰۰۰٬۰۰۰ ریال"), 55000000);
  assert.equal(money("50.5 million toman"), 50500000);
  for (const a of [
    "negotiable",
    "50-70 million",
    "5000 USD",
    "سالانه ۴۰۰ میلیون",
    "-50 million",
  ])
    assert.equal(money(a), null);
});
test("Do not convert experience ceilings into pay filters", () => {
  assert.equal(interpret("under 5 years").salary, "");
  assert.equal(interpret("حداکثر ۴ سال").salary, "");
});
