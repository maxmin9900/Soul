import test from "node:test";
import assert from "node:assert/strict";
import {
  overlaps,
  ready,
  slotError,
  instant,
  calendar,
  type Slot,
} from "../src/lib/interview";
const s: Slot = {
  date: "2031-02-01",
  startTime: "10:00",
  endTime: "11:00",
  interviewer: "abc",
  requestId: "req",
  candidateId: "cv",
  type: "PHONE",
  stageName: "HR",
};
test("slots require a valid future interval and a channel", () => {
  assert.equal(slotError(s, 0), undefined);
  assert.equal(slotError(s, instant(s.date, s.startTime)), "PAST_SLOT");
  assert.equal(slotError({ ...s, date: "2031-02-29" }, 0), "BAD_SLOT");
  assert.equal(slotError({ ...s, endTime: "10:00" }, 0), "BAD_SLOT");
  assert.equal(
    slotError({ ...s, type: "ONLINE", meetingLink: "javascript:noop" }, 0),
    "MEETING_LINK_REQUIRED",
  );
  assert.equal(slotError({ ...s, type: "IN_PERSON" }, 0), "LOCATION_REQUIRED");
});
test("adjacent sessions allowed, overlaps blocked", () => {
  assert.equal(overlaps("10:00", "10:30", "10:30", "11:30"), false);
  assert.ok(overlaps("10:00", "10:30", "09:00", "10:01"));
  assert.ok(overlaps("10:00", "11:00", "10:20", "10:40"));
});
test("offer requires a pass and no remaining actions", () => {
  const pass = { result: "PASS", status: "COMPLETED" };
  assert.ok(!ready([], []));
  assert.ok(!ready([pass, { result: null, status: "SCHEDULED" }], []));
  assert.ok(!ready([pass], [{ done: false }]));
  assert.ok(ready([pass], [{ done: true }]));
});
test("calendar encodes Tehran and escapes injected lines", () => {
  const data = calendar({
    ...s,
    id: "i",
    endTime: "11:00",
    location: null,
    meetingLink: null,
    stageName: "HR\nATTENDEE:test",
  });
  assert.match(data, /DTSTART:20310201T063000Z/);
  assert.ok(!data.includes("\nATTENDEE:"));
});
