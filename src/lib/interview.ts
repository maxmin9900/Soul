import { validDate, validHttpUrl } from "./validation";
export type Slot = {
  requestId: string;
  candidateId: string;
  stageName: string;
  type: "PHONE" | "ONLINE" | "IN_PERSON";
  interviewer: string;
  date: string;
  startTime: string;
  endTime?: string;
  location?: string;
  meetingLink?: string;
  replaceId?: string;
};
export type Evaluation = {
  interviewId: string;
  result: "PASS" | "FAIL";
  score: number;
  strengths?: string;
  weaknesses?: string;
  notes?: string;
};
export type Change = "CANCEL" | "ABSENT" | "DROP" | "PROMOTE" | "REOPEN";
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const instant = (date: string, time: string) =>
  Date.parse(date.slice(0, 10) + "T" + time + ":00+03:30");
export function slotError(s: Slot, now = Date.now()) {
  if (
    !["ONLINE", "PHONE", "IN_PERSON"].includes(s.type) ||
    !s.stageName?.trim() ||
    s.stageName.length > 100 ||
    !s.interviewer ||
    !validDate(s.date) ||
    !clock.test(s.startTime) ||
    !s.endTime ||
    !clock.test(s.endTime) ||
    s.endTime <= s.startTime
  )
    return "BAD_SLOT";
  if (instant(s.date, s.startTime) <= now) return "PAST_SLOT";
  if (
    s.type === "ONLINE" &&
    (!s.meetingLink ||
      s.meetingLink.length > 1000 ||
      !validHttpUrl(s.meetingLink))
  )
    return "MEETING_LINK_REQUIRED";
  if (
    s.type === "IN_PERSON" &&
    (!s.location?.trim() || s.location.length > 500)
  )
    return "LOCATION_REQUIRED";
}
export const overlaps = (
  start: string,
  end: string,
  otherStart: string,
  otherEnd: string | null,
) => start < (otherEnd || "24:00") && otherStart < end;
export function ready(
  rounds: {
    updatedAt?: Date | string;
    status: string;
    result: string | null;
  }[],
  tasks: { done: boolean }[],
) {
  return (
    rounds
      .filter((i) => i.status === "COMPLETED")
      .sort(
        (a, b) => +new Date(b.updatedAt ?? 0) - +new Date(a.updatedAt ?? 0),
      )[0]?.result === "PASS" &&
    !rounds.some((i) => i.status === "SCHEDULED") &&
    tasks.every((t) => t.done)
  );
}
export function calendar(i: {
  id: string;
  date: string;
  startTime: string;
  endTime: string | null;
  stageName: string;
  location: string | null;
  meetingLink: string | null;
}) {
  const stamp = (n: number) =>
    new Date(n)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");
  const escape = (s: string) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/[\r\n]+/g, "\\n")
      .replace(/[,;]/g, "\\$&");
  const start = instant(i.date, i.startTime);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Soul//ATS//EN",
    "BEGIN:VEVENT",
    "UID:" + escape(i.id) + "@soul",
    "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(i.endTime ? instant(i.date, i.endTime) : start + 3600000),
    "SUMMARY:" + escape(i.stageName),
    "LOCATION:" + escape(i.meetingLink || i.location || ""),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
