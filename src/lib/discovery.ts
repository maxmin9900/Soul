import { ascii } from "./cv";
import { synonyms } from "@/server/ai/resume";

export const categories = [
  "future",
  "available",
  "other",
  "revisit",
  "archived",
] as const;
export type Pool = {
  category: string;
  tags: string;
  note: string;
  due: string;
  revision: string;
};
export type Criteria = {
  skills: string;
  city: string;
  years: string;
  salary: string;
  keyword: string;
};
export const empty: Criteria = {
  skills: "",
  city: "",
  years: "",
  salary: "",
  keyword: "",
};
export type Source = {
  id: string;
  person: string;
  name: string;
  content: string;
  fields: Record<string, string>;
  pool: Pool | null;
  applied: boolean;
  created: string;
};
export type Job = {
  id: string;
  title: string;
  code: string;
  skills: string[];
  years: number | null;
  city: string;
};
export type Match = Omit<Source, "fields" | "content"> & {
  city: string;
  years: number | null;
  salary: number | null;
  experience: string;
  education: string;
  skillText: string;
  hits: { skill: string; snippet: string }[];
  missing: string[];
  score: number | null;
};
export const normalize = (s: string) =>
  ascii(s.normalize("NFKC"))
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\s-]+/g, " ")
    .trim();
const aliases = [
  ...synonyms,
  ["next.js", "nextjs", "نکست"],
  ["vue", "vue.js", "vuejs"],
  ["docker", "داکر"],
  ["figma", "فیگما"],
  ["sales", "فروش"],
  ["seo", "سئو"],
  ["excel", "اکسل"],
  ["marketing", "بازاریابی"],
  ["front end", "frontend", "فرانت اند", "فرانت"],
  ["backend", "back end", "بک اند"],
  ["power bi", "powerbi"],
  ["git", "گیت"],
  ["kubernetes", "k8s"],
  ["ui design", "طراحی رابط کاربری"],
  ["user research", "تحقیق کاربر"],
  ["django", "جنگو"],
  ["hr", "منابع انسانی"],
  ["recruitment", "جذب نیرو"],
];
const cities = [
  ["تهران", "tehran"],
  ["کرج", "karaj"],
  ["اصفهان", "isfahan", "esfahan"],
  ["شیراز", "shiraz"],
  ["مشهد", "mashhad"],
  ["تبریز", "tabriz"],
  ["رشت", "rasht"],
  ["قم", "qom"],
  ["یزد", "yazd"],
  ["remote", "دورکاری", "ریموت"],
];
const group = (key: string, groups = aliases) =>
  groups.find((g) => g.includes(normalize(key))) || [normalize(key)];
export function distinct(words: string[]) {
  const m = new Map<string, string>();
  for (const w of words)
    if (
      typeof w === "string" &&
      w.trim() &&
      w.length <= 80 &&
      !m.has(group(w)[0])
    )
      m.set(group(w)[0], w.trim());
  return [...m.values()];
}
export const split = (s: string) => distinct(s.split(/[,،;\n؛]+/));
function pattern(values: string[]) {
  const exp = values
    .map(
      (n) =>
        (n === "js" || n === "ts" ? "(?<!\\.)" : "") +
        normalize(n).replace(/[.*+?^$()|[\]\\]/g, "\\$&"),
    )
    .join("|");
  return new RegExp(
    "(?<![\\p{L}\\p{N}])(?:" + exp + ")(?![\\p{L}\\p{N}+#])",
    "u",
  );
}
const digits = (s: string) =>
  ascii(s)
    .replace(/[٬,](?=\d{3}(?:[٬,]|\D|$))/g, "")
    .replace(/٫/g, ".");
const amounts =
  /(\d+(?:\.\d+)?)\s*(میلیون|هزار|million|m\b)?\s*(تومان|تومن|ریال|tomans?|irr|rials?)?/i;
export function money(text: string) {
  const s = digits(text).toLowerCase();
  if (
    /[-−]\s*\d/.test(s) ||
    /usd|\$|یورو|دلار|yearly|annual|سالانه/.test(s) ||
    [...s.matchAll(/\d+(?:\.\d+)?/g)].length !== 1
  )
    return null;
  const a = s.match(amounts);
  if (!a) return null;
  const val =
    (Number(a[1]) * (a[2] === "هزار" ? 1000 : a[2] ? 1e6 : 1)) /
    (/ریال|irr|rial/.test(a[3] || "") ? 10 : 1);
  return val > 0 && Number.isSafeInteger(val) ? val : null;
}
function yearsText(s: string) {
  const numbers: Record<string, string> = {
    یک: "1",
    دو: "2",
    سه: "3",
    چهار: "4",
    پنج: "5",
    شش: "6",
    هفت: "7",
    هشت: "8",
    نه: "9",
    ده: "10",
    one: "1",
    two: "2",
    three: "3",
    four: "4",
    five: "5",
    six: "6",
    seven: "7",
    eight: "8",
    nine: "9",
    ten: "10",
  };
  return digits(s)
    .toLowerCase()
    .replace(
      /(^|[\s،])(\S+)(?= (?:سال|years?\b))/g,
      (_, p, w) => p + (numbers[w] || w),
    );
}
const yearsRE = /(?<!\d)(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:سال|years?\b|yrs?\b)/;
export function interpret(s: string, catalog: string[] = []) {
  const q = normalize(yearsText(s));
  const city = cities.flat().find((v) => pattern([v]).test(q)) || "";
  const skills = distinct([
    ...aliases.map((g) => g[0]),
    "Java",
    "C++",
    "C#",
    "Go",
    "PHP",
    "Laravel",
    "MongoDB",
    "AWS",
    "Azure",
    "Linux",
    "Rust",
    "Angular",
    "Figma",
    "Kotlin",
    "Swift",
    "Redis",
    "GraphQL",
    "WordPress",
    "Photoshop",
    "Figma",
    "SAP",
    ...catalog,
  ]).filter((k) => pattern(group(k)).test(q));
  const upperYears =
    /(?:حداکثر|زیر|کمتر از|under|below|up to|less than|max)\s*\d+(?:\.\d+)?\s*(?:سال|years?|yrs?)/;
  const years = upperYears.test(q) ? "" : q.match(yearsRE)?.[1] || "";
  const a = q
    .replace(upperYears, " ")
    .replace(yearsRE, " ")
    .match(
      /(?:حقوق(?: درخواستی)?|salary|زیر|کمتر از|حداکثر|under|below|up to|less than|max)[^\d]{0,28}(\d+(?:\.\d+)?\s*(?:میلیون|هزار|million|m\b)?\s*(?:تومان|تومن|ریال|tomans?|irr|rials?)?)/,
    );
  const ceiling = a ? money(a[1]) : null;
  const strict = /(?:زیر|کمتر از|under|below|less than)\s*\d/.test(
    a?.[0] || "",
  );
  const keyword =
    s.match(/["«]([^"»]+)["»]/)?.[1] ||
    (!skills.length && !city && !years && !ceiling ? s.trim() : "");
  return {
    skills: skills.join(", "),
    city,
    years,
    keyword,
    salary: ceiling ? String(ceiling - (strict ? 1 : 0)) : "",
  };
}
export function engine(filters: Criteria, required: string[]) {
  const skillFilters = split(filters.skills);
  const criteria = distinct(required.length ? required : skillFilters);
  const patterns = distinct([...criteria, ...skillFilters]).map((skill) => ({
    key: group(skill)[0],
    re: pattern(group(skill)),
  }));
  const targetCity = filters.city.trim()
    ? pattern(group(filters.city, cities))
    : null;
  return (row: Source): Match | null => {
    const { content, fields: f, ...base } = row;
    const city = (
      f.city ||
      content.match(
        /(?:^|\n)\s*(?:location|city|شهر|محل سکونت)\s*[:：]([^\n]+)/i,
      )?.[1] ||
      ""
    )
      .replace(/^[^:：]+[:：]/, "")
      .trim()
      .slice(0, 100);
    if (targetCity && !targetCity.test(normalize(city))) return null;
    const salary = money(
      f.salary ||
        content.match(
          /(?:حقوق درخواستی|expected salary)\s*[:：]?([^\n]+)/i,
        )?.[1] ||
        "",
    );
    if (filters.salary && (salary == null || salary > Number(filters.salary)))
      return null;
    const exp =
      f.experience && f.experience !== "—"
        ? f.experience
        : content
            .split("\n")
            .filter((x) => /تجربه|سابقه|experience/i.test(x))
            .join("\n");
    const statement = yearsText(exp)
      .split("\n")
      .find((x) => !/(?:years? old|ساله|سن\s*:)/.test(x) && yearsRE.test(x));
    const years = statement ? Number(statement.match(yearsRE)![1]) : null;
    if (filters.years && (years === null || years < Number(filters.years)))
      return null;
    const raw = [
      content,
      f.skills,
      f.projects,
      f.title,
      f.certificates,
      f.experience,
    ]
      .filter(Boolean)
      .join("\n");
    const corpus = normalize(raw);
    if (
      filters.keyword.trim() &&
      !normalize(row.name + " " + raw + " " + (f.education || "")).includes(
        normalize(filters.keyword),
      )
    )
      return null;
    const found = new Map<string, string>();
    for (const { key, re } of patterns) {
      const match = re.exec(corpus);
      if (match)
        found.set(
          key,
          corpus.slice(
            Math.max(0, match.index - 45),
            match.index + match[0].length + 55,
          ),
        );
    }
    if (!skillFilters.every((k) => found.has(group(k)[0]))) return null;
    const hits = criteria
      .filter((k) => found.has(group(k)[0]))
      .map((skill) => ({ skill, snippet: found.get(group(skill)[0])! }));
    return {
      ...base,
      city,
      years,
      salary,
      education: (f.education || "").slice(0, 240),
      experience: exp.slice(0, 300),
      skillText: (f.skills || "").slice(0, 300),
      hits,
      missing: criteria.filter((k) => !found.has(group(k)[0])),
      score: criteria.length
        ? Math.round((100 * hits.length) / criteria.length)
        : null,
    };
  };
}
