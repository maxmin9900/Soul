import { matchSkills } from "@/server/ai/resume";

export function validFile(ext: string, b: Uint8Array) {
  const starts = (...bytes: number[]) => bytes.every((x, i) => b[i] === x);
  if (!b.length || b.length > 5242880) return false;
  switch (ext) {
    case "txt":
      return !b.includes(0);
    case "pdf":
      return starts(37, 80, 68, 70, 45);
    case "docx":
      return starts(80, 75, 3, 4);
    case "png":
      return starts(137, 80, 78, 71, 13, 10, 26, 10);
    case "jpeg":
    case "jpg":
      return starts(255, 216, 255);
    default:
      return false;
  }
}
export const ascii = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16));
export const tel = (s: string) => ascii(s).replace(/\D/g, "").slice(-10);
export function suggest(text: string, custom: string[] = []) {
  const cleaned = ascii(text.normalize("NFKC"))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
  const lines = cleaned
    .split(/\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const email =
    cleaned.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0].toLowerCase() || "";
  const phone =
    cleaned
      .match(/(?:\+98|0098|0)9(?:[ -]?\d){9}(?!\d)/)?.[0]
      .replace(/[ -]/g, "") || "";
  const name =
    lines
      .slice(0, 6)
      .map((x) =>
        x.replace(/^(?:full name|name|نام و نام خانوادگی|نام)\s*[:：]\s*/i, ""),
      )
      .find(
        (x) =>
          /^[\p{L}\u200c'-]+(?: +[\p{L}\u200c'-]+){1,4}$/u.test(x) &&
          !/رزومه|مهندس|developer|engineer|curriculum|resume|programmer/i.test(
            x,
          ),
      ) || "";
  const skills = matchSkills(cleaned, [
    "React",
    "TypeScript",
    "JavaScript",
    "Next.js",
    "Node.js",
    "Vue",
    "Python",
    "SQL",
    "PostgreSQL",
    "Git",
    "Docker",
    "Java",
    "C++",
    "C#",
    "Figma",
    "Excel",
    "Sales",
    "SEO",
    "Photoshop",
    "Power BI",
    "Django",
    "Project Management",
    "Teamwork",
    ...custom,
  ]).hits;
  const evidence = (re: RegExp) =>
    lines
      .filter((x) => re.test(x))
      .slice(0, 7)
      .map((x) => x.slice(0, 200))
      .join("\n");
  return {
    title: evidence(/^(?:job title|position|عنوان شغلی|سمت)\s*[:：]/i),
    languages: evidence(/^(?:languages?|زبان(?:‌ها)?)\s*[:：]/i),
    certificates: evidence(/گواهی|مدرک حرفه|certificate|certification/i),
    projects: evidence(/پروژه|projects?/i),
    salary: evidence(/حقوق درخواستی|expected salary/i),
    name,
    email,
    phone,
    skills: skills.join(", "),
    experience: evidence(
      /years?|تجربه|سابقه|(?:19|20|13|14)\d\d\s*[-–/]|شرکت/i,
    ),
    education: evidence(
      /دانشگاه|کارشناسی|دکتری|دیپلم|university|degree|master|bachelor|phd/i,
    ),
    links:
      cleaned
        .match(/https?:\/\/[^\s<>]+/g)
        ?.slice(0, 6)
        .join("\n") || "",
    city:
      lines
        .find((x) => /^(شهر|city|location|محل سکونت)\s*[:：]/i.test(x))
        ?.slice(0, 100) || "",
  };
}
