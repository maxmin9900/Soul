# Soul — Product & Technical Spec (single source of truth for all agents)

Soul is a **Business Operating System** (not an ERP dashboard). This build covers two workspaces:
**Workspace 01 — Organization** and **Workspace 02 — Talent Acquisition**, plus **Epic 00 — Identity & Access (RBAC)**.
UI language: **Persian (fa-IR), RTL**. Entity/technical names stay English (Position, Pipeline, Hiring Request…).

Source docs (Persian PDFs, text-extracted): `docs/source/ta_py.txt`, `docs/source/ow_py.txt`.

---

## 1. Roles & Permissions (Epic 00)

| Role | Scope |
|---|---|
| `CEO` | Full org. Create/edit/delete Department, Team, Position. Define dept manager. Start Hiring / Replacement / Layoff. View all profiles, successors, vacancies. In TA: view-centric; can manage only requests they created. |
| `HR_MANAGER` | Full org view. Create/manage Teams & Positions. Start hiring/replacement/layoff. **Cannot** create/delete Departments or delete root structure. In TA: full access (pipeline, publish, resumes, interviews, offers, onboarding, automation, AI). |
| `DEPARTMENT_MANAGER` | Sees only own department. View teams/positions, create hiring & replacement requests, view team member profiles. In TA: only own-department requests; view pipeline, join interviews, add notes, approve/reject candidates. |
| `EMPLOYEE` | Own profile only. |
| `FINANCE_MANAGER` (approver only) | Approves budget in own workspace (out of scope UI → we expose a simple "approve budget" action in the request detail for demo). |

Rules: every user has ≥1 role; access by permission; sensitive ops → AuditLog; role change only by CEO/HR; deactivation kills sessions.
Auth stories: login, logout, forgot password (stub), role detection, show only allowed workspaces, block unauthorized, log security events.

## 2. Organization Workspace (Epics 01–06)

**Entities:** Department → Team → Position → Employee; SuccessionPlan (Position → successor Employee).
**Business rules:**
- Dept has many Teams; Team belongs to one Dept; Team has many Positions; Position belongs to one Team.
- Position has exactly one status at a time: `VACANT | HIRING | FILLED`.
- Employee has one active Position.
- Cannot delete Dept with active Teams; Team with active Positions; Position with assigned Employee.
- Hiring starts only from a Position → status `HIRING`. Hire complete → `FILLED`. Cancel → `VACANT`.
- Each Position may have one successor.
- All structural ops → AuditLog.

**Epic 01 Interactive Org Chart:** node-based canvas (mind-map feel), click node → info + context action menu (no page leave), position status on node, vacant positions visually distinct, successor indicator, drag/pan, zoom in/out, live update after change (no refresh), zoom-level-aware detail (semantic zoom), smooth animations, preserve viewport after ops. Mini map + zoom controller.
**Epic 02:** Department CRUD (CEO), Team CRUD (CEO/HR), view team members.
**Epic 03:** Position CRUD, status transitions, link to Team, assign employee on hire.
**Epic 04 Operations from Position node:** «شروع جذب» (Start Hiring), «جذب جایگزین» (Hire Replacement), «تعدیل نیرو» (Layoff) → creates Hiring Request → redirect user to Talent workspace.
**Epic 05:** Employee profile view, position info, define/view successor.
**Epic 06 Canvas nav:** free pan, zoom, smart nodes, animation, keep viewport.

## 3. Talent Acquisition Workspace (Epics 01–05)

**Mission:** turn a vacant Position into a filled one with minimum time & manual work. Position is the axis; **each card = one Position** that moves across a 5-column Kanban and keeps its identity.

### Board columns & exit criteria
1. **Hiring Requests** — show: title, dept, team, reason, priority, budget, approval status, owner, created. Actions: view, edit, cancel, view approval. Exit → all approvals done & status `APPROVED`.
2. **Open Positions** — show: title, JD status (`DRAFT|IN_PROGRESS|READY_TO_PUBLISH`), employment type, location, salary range, skills count, channels, applicants count. Actions: complete JD, edit, select channels (HR only), publish, pause. Exit → JD complete, ≥1 channel, published.
3. **Candidate Pipeline** — card shows aggregate: resumes count, AI match avg, shortlisted, rejected, pending. Opening card → **Candidate Hub** with per-candidate cards (avatar, name, AI match %, seniority, years exp, skill chips, 5-line AI summary, strengths, risks, stage) + quick actions (view resume, AI summary, select for interview, reject, next stage). Exit → ≥1 candidate selected for interview.
4. **Interview** — per candidate: stage, type (`PHONE|ONLINE|IN_PERSON`), date/time, interviewers, meeting status. Actions: schedule, send invite, reschedule, cancel, record result. Result: overall/technical/soft/communication scores, strengths, weaknesses, notes, recommendation (`HIRE|REJECT|NEXT_STAGE|RE_INTERVIEW|PENDING`). Stages e.g. اولیه تماس, آنلاین, HR, فنی, مدیر دپارتمان, مدیرعامل, نهایی. Each stage activates after previous completes; result mandatory; ≥1 interviewer. Exit → candidate with `HIRE`.
5. **Offer & Onboarding** — offer status, salary, benefits, start date, contract status, onboarding progress, document status, workspace access. Actions: send offer, record contract, create employee profile, grant access, complete onboarding. Completed when contract signed, personal info complete, employee profile created, access granted, Position → `FILLED` in Org workspace. Candidate archived; Employee `ACTIVE`.

### Hiring Request (Epic 01)
Created ONLY from Org workspace (Start Hiring / Replacement / New Position). Snapshot of Position data: dept, team, title, positionId, hiring manager, request owner; **Hiring Reason** `NEW_POSITION|REPLACEMENT|EXPANSION|TEMPORARY|INTERNSHIP|CONTRACT_RENEWAL`; **Priority** `LOW|MEDIUM|HIGH|URGENT`; **Employment Type** `FULL_TIME|PART_TIME|CONTRACT|INTERNSHIP|FREELANCE`; **Seniority** `JUNIOR|MID|SENIOR|LEAD|MANAGER`; budgetApprovalRequired, salaryRange, hiringBudget, costCenter; requestedStartDate, expectedHiringDate.
Status flow: `DRAFT → PENDING_APPROVAL → APPROVED → (OPEN_POSITION stage)` or `REJECTED → CLOSED` or `CANCELLED` (Position → VACANT).
**Approval matrix (Rule-11):** created by CEO → only Finance approves budget. Created by Dept Manager → HR approves first, then Finance approves budget. Only after all approvals → APPROVED → Open Position. One active request per Position. Position deleted → request cancelled. Full status history.

### Position Publishing (Epic 02)
JD fields: job title, dept, team, location, employment type, seniority, required experience, requirements, hard skills, soft skills, gender (optional), degree, salary range, benefits, description/responsibilities. Channels: JobVision, Jobinja, IranTalent, ای‌استخدام, LinkedIn, Career Page, Referral. Only HR selects channels & publishes. Publish → `PUBLISHED`; pause stops intake; close ends hiring. Applications auto-flow to that Position's pipeline.

### Candidate Pipeline (Epic 03) — AI core
Each resume → Candidate (one Position each). Every resume is AI-analyzed BEFORE human review: parsing (name, contact, skills, experience, education, languages, certifications, projects), JD match %, AI score, summary (experience summary, top skills, strengths, weaknesses, reason for recommendation), skill match vs JD. Sort by AI score, filter (score, experience, skill, city, expected salary, status), search, notes, shortlist, reject (rejected can't progress unless reactivated), select for interview. All stage changes logged.
Candidate stages: `NEW | AI_REVIEWED | HR_REVIEW | DEPT_REVIEW | SHORTLISTED | INTERVIEW | OFFER | HIRED | REJECTED | ARCHIVED`.

### Offer & Onboarding (Epic 05)
Offer: base salary, payment type, benefits, insurance, bonus, contract type, start date; accept/reject by candidate; one active offer per candidate. Personal form: name, family, national id, birth date, gender, mobile, email, address, IBAN, card, bank, account, emergency contact (name, relation, phone). Documents upload. Auto: create Employee, user account, assign org role (e.g. Finance Manager, Developer…), grant workspace access, payroll profile stub, update Org (Position FILLED), Onboarding checklist by dept/role (sign contract, laptop, email, Slack, Git, intro, meeting, training, docs, manager approval). All done → Employee ACTIVE.

### Future AI hooks (architect for, may be stubbed): AI Scheduler, AI Interviewer, AI Interview Insights, AI Call Center notifications (SMS/email/messenger/call).

## 3b. HR Operations Workspace (03) — `/operations`

**Mission:** run the employee lifecycle after hire: contracts, attendance, self-service requests, payroll, insurance and tax — on the same Employee/Position graph the other workspaces use. Persian work week is **Saturday–Wednesday**; Thursday/Friday are off.

Tabs (segmented control inside the workspace; deep-linkable via `?tab=`): `employees` · `attendance` · `requests` · `payroll` · `insurance` · `settings`.

- **کارکنان و قراردادها** — employee cards (dept filter, search) → drawer: profile, active **Contract** (type `PERMANENT|FIXED_TERM|PROBATION|FREELANCE|INTERNSHIP`, base salary, allowances overrides, child count, insurance flag, weekly hours), month attendance summary, personnel **documents** (HR verifies/rejects), payslip history. Contracts expiring ≤30 days surface as a KPI.
- **حضور و غیاب** — month heat-grid (employees × Jalali days). Statuses `PRESENT|REMOTE|ABSENT|LEAVE|SICK|UNPAID_LEAVE|MISSION|HOLIDAY`, check-in/out, overtime minutes. HR can edit any cell and bulk-mark today.
- **درخواست‌ها** — three columns: در انتظار مدیر (`PENDING`) → در انتظار HR (`MANAGER_APPROVED`) → نهایی‌شده. Approval chain: department manager first (own dept only), then HR/CEO final. Approved leave/mission is written to the attendance calendar automatically. Rule: nobody decides their own request.
- **حقوق و دستمزد** — `PayrollPeriod` per Jalali month: `DRAFT → CALCULATED → APPROVED → PAID`. HR calculates (from contracts + attendance), Finance/CEO approves (payslips become `ISSUED`, employees notified), Finance marks paid. Payslip drawer = printable فیش حقوق.
- **بیمه و مالیات** — SSO list (لیست بیمه) and salary-tax summary for a period, CSV export.
- **تنظیمات و اطلاعیه‌ها** — `PayrollSettings` per year (min wage, housing, food, child allowance, seniority, tax exemption, tax brackets, SSO rates/ceiling, overtime factor) + live payslip calculator; company announcements (notify everyone).

**Payroll engine (`src/lib/payroll.ts`, pure):** 30-day month; base + continuous allowances prorated by payable days (30 − absent − unpaid leave); seniority = daily rate × payable days for ≥1 year service; overtime hour = base ÷ 220 × 1.4; mission day = base ÷ 30; SSO employee 7 % / employer 23 % on insurable base (child allowance & mission exempt) capped at 7× min wage; tax: progressive monthly brackets on (gross − child − mission − 2/7 SSO employee share); approved loans repaid in 12 instalments. Seeded parameters follow the 1404 decree and are editable — they must be updated for the current year before real use.

**Permissions:** `hrops.*` in `permissions.ts`. CEO: view + contracts + final approvals + settings/announce. HR_MANAGER: everything except approving/paying payroll. FINANCE_MANAGER: payroll view/approve/pay. DEPARTMENT_MANAGER: own-dept employees/attendance/requests (manager step). EMPLOYEE: none here.

## 3c. Employee Workspace (04) — `/me`

Every employee has an account (seeded: `<first>.<last>@soul.ir` / `soul1234`; demo shortcut `emp@soul.ir`). Header card (position, team, manager, tenure) + **punch** card (live Tehran clock, ثبت ورود/خروج → `AttendanceRecord`, overtime = worked − weekly hours ÷ 5). KPI ring cards: leave balance (30 days/year, 2.5 per month for new hires), month attendance, last payslip, open requests / missing documents.

Tabs: `overview` (announcements, recent requests, AI hint) · `requests` (new request modal: LEAVE `ANNUAL|SICK|UNPAID`, MISSION `DOMESTIC|ABROAD`, LOAN, CERTIFICATE `EMPLOYMENT|SALARY`, OVERTIME; working-day count preview; balance validation) · `payslips` (issued/paid only) · `attendance` (month calendar) · `documents` (upload → HR review) · `profile` (team members; editable phone/address/IBAN/bank/emergency).

## 3d. Talent board layout (Figma Make export, Aug 2026)

The `/talent` board follows `FIGMAfRONTCODE/src/app/App.tsx` (`TalentAcquisitionWS`), mirrored for RTL: 50px pipeline header (Layers icon, title, per-column count chips, gradient «درخواست جدید»), five 312px columns with square-dot headers and dashed «افزودن», cards with a 3px accent edge, `QuickAction` chips, approval pips, AI score bar, onboarding progress. **Column 01–03 cards = one Position/request; column 04 cards = one candidate in interviews; column 05 cards = one candidate with an offer.** Detail = fixed side panel (start edge, 560px) with a 4px accent stripe, 2-column info boxes and a gradient CTA that runs `advanceStage` when `checkExit` passes. Font sizes are ~1px larger than the Figma values for Persian legibility.

## 4. Design System (Soul DS v1.0) — MUST follow

Philosophy: calm, fast, deep, spacious, high quality, simple, professional. Remove anything that clutters. Inspired by Apple Vision Pro, Arc, Linear, Raycast, Stripe, Notion, Figma.
Principles: Workspace-first (not pages) · Floating UI (no heavy boxes) · Glass layer on all panels · Motion-first · Less is more · Context-first.

**Colors:** bg primary `#0B0F17`, bg secondary `#111827`, glass surface `rgba(255,255,255,.05)`, glass hover `rgba(255,255,255,.09)`, border `rgba(255,255,255,.08)`, primary `#3B82F6` (info), success `#22C55E`, warning `#F59E0B` (in progress), danger `#EF4444`, **AI `#8B5CF6`** (purple = AI everywhere), text `#F8FAFC`, secondary text `rgba(255,255,255,.6)`, gray = disabled.
**Type:** Vazirmatn (fa) / SF Pro Display fallback. Display 48, H1 36, H2 28, H3 22, Title 18, Body 15, Caption 13.
**Radius:** card 28, button 18, input 16, avatar 100%, floating panel 32.
**Shadows:** very soft, no dark drop shadows — prefer blur/glow. Blur: card 24, drawer 32, modal 40, toolbar 18.
**Layout:** 12-col grid; spacing scale ONLY 8/16/24/32/48/64/96.
> ⚠️ **Spacing trap:** `globals.css` remaps Tailwind's numeric spacing tokens to the DS scale, so `p-1`=8px, `p-2`=16px, `p-3`=24px, `p-4`=32px, `p-6`=48px, `p-8`=64px, `p-12`=96px (values not listed, e.g. `p-2.5`, fall back to Tailwind's 4px base). Inside small fixed-height elements (inputs, buttons, chart/canvas nodes) always use explicit arbitrary values like `px-[12px]`, or the content gets crushed.
**Navigation:** Top nav = Search, Notifications, AI, Profile only. Left nav = workspaces only: Organization, Talent, Operations, Analytics, Platform (no submenus; submenus live inside workspace).
**Components:** Button (Primary = glass + blue glow; Secondary = glass; Danger = red; Ghost), Input (in glass, no heavy border, light placeholder, blue focus glow), Select, Checkbox, Radio, Switch, Badge, Avatar, Icon (Lucide, stroke 1.75, rounded), Tooltip, Divider; Soul: Glass Card, Glass Panel, Floating Toolbar, Workspace Header, AI Assistant, Timeline, Node, Pipeline, Kanban, Analytics Widget, Tree, Status Badge, Command Bar, Quick Action, Drawer, Side Panel, Floating Menu, Mini Map, Zoom Controller.
**Card philosophy:** everything lives in cards; NO table-centric pages.
**Motion:** hover scale 1.02, click 0.98, open fade+scale+blur, close fade+blur, drag elastic, drop soft bounce, nav slide+fade. Durations fast 120ms / normal 220ms / slow 350ms.
**AI:** always an **Orb** bottom-right → click → glass panel → conversation → actions → close. Never a separate page.
**Dashboard = overview, not work area.** Empty states need illustrations (SVG), not text only. Workspace backgrounds: ambient light gradient + blur + very subtle noise + depth.

## 5. Tech stack & conventions

- Next.js 15 App Router, TypeScript, Tailwind v4, `src/` dir, `@/*` alias.
- DB: Prisma + PostgreSQL (`prisma/schema.prisma`, `prisma/seed.ts`; local dev: `docker run … -p 5439:5432 postgres:16-alpine`, see `.env`). `api/prisma/schema.prisma` must stay identical (build check). Data access via **Server Actions** in `src/server/actions/*.ts` and typed queries in `src/server/queries/*.ts`. Never call Prisma from client components.
- Auth: cookie session (`src/server/auth.ts`), `getSession()` returns `{userId, role, departmentId?, employeeId?}`. Demo users seeded (password `soul1234`): `ceo@soul.ir`, `hr@soul.ir`, `dept@soul.ir`, `finance@soul.ir`, `emp@soul.ir`.
- RBAC helpers in `src/lib/permissions.ts` (`can(session, 'position.create', ctx)`), enforced in server actions AND used to hide UI.
- AI: `src/server/ai/*` using `@anthropic-ai/sdk`, model `claude-sonnet-5`; if `ANTHROPIC_API_KEY` missing → deterministic mock generator (same output shape) so demo always works.
- Design tokens in `src/app/globals.css` (CSS vars + Tailwind theme). Shared primitives in `src/components/ui/*`, Soul components in `src/components/soul/*`.
- Routes: `/login`, `/` (overview), `/me` (Employee workspace), `/org` (Organization workspace), `/talent` (board; `?open=<requestId>` deep-link), `/operations` (HR Operations; `?tab=`), `/analytics`, `/platform` (placeholder).
- Calendar: Jalali helpers in `src/lib/jalali.ts` (pure; used by seed, server and client). Payroll periods are keyed by Jalali `year`/`month`.
- Persian copy everywhere (`dir="rtl"`, `lang="fa"`), numbers may be Latin digits. Dates: show Jalali via `Intl.DateTimeFormat('fa-IR')`.
- Icons: `lucide-react`. Motion: `framer-motion`. Org chart: `@xyflow/react`. Kanban DnD: `@dnd-kit/core` + `@dnd-kit/sortable`.
- Lint/type clean: `npm run build` must pass.
