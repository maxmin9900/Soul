# Soul HCM — Workspace 2: Talent Acquisition
## Product Requirements Document (Expanded)
**Version:** 2.0 — Production-Ready  
**Status:** Draft for Review  
**Author:** Expanded from original Canva PRD (v1, Amir Hossein)  
**Last Updated:** 2026-07-15

---

## Table of Contents
1. [Product Vision & Overview](#1-product-vision--overview)
2. [Goals & Success Metrics](#2-goals--success-metrics)
3. [User Roles & Permissions](#3-user-roles--permissions)
4. [Core Concepts & Data Model](#4-core-concepts--data-model)
5. [Workspace Architecture](#5-workspace-architecture)
6. [Functional Requirements](#6-functional-requirements)
   - 6.1 Hiring Request Management
   - 6.2 Open Positions Board
   - 6.3 Candidate Pipeline
   - 6.4 Interview Management
   - 6.5 Offer Management
   - 6.6 Pre-Onboarding
   - 6.7 KPI Dashboard
   - 6.8 Analytics & Reporting
   - 6.9 AI-Assisted Recruiting
   - 6.10 Administration
7. [User Stories](#7-user-stories)
8. [User Flows](#8-user-flows)
9. [Business Rules](#9-business-rules)
10. [Edge Cases & Error Handling](#10-edge-cases--error-handling)
11. [Non-Functional Requirements](#11-non-functional-requirements)
12. [Notifications & Automation](#12-notifications--automation)
13. [Integration Requirements](#13-integration-requirements)
14. [Design & UX Requirements](#14-design--ux-requirements)
15. [Epic & Story Breakdown](#15-epic--story-breakdown)
16. [Acceptance Criteria](#16-acceptance-criteria)
17. [Open Questions & Decisions](#17-open-questions--decisions)

---

## 1. Product Vision & Overview

### 1.1 Soul Platform Context
Soul is an intelligent, workspace-based HCM (Human Capital Management) platform designed for organizations of all sizes. Its architecture is built around the **Position** as the central entity — not the employee or candidate. Every HR process revolves around organizational positions, their lifecycle, and the people who fill them.

Unlike traditional HRM/ATS tools, Soul does not operate as a collection of separate SaaS products. All modules share a single data layer, a unified design system, and a coherent workspace-based UX. Users do not context-switch between tools; they navigate between workspaces within one living system.

### 1.2 Workspace 2 — Talent Acquisition
The **Talent Acquisition Workspace** is the full-lifecycle recruiting engine within Soul. It activates the moment a position is marked as **Hiring** in the Organization Workspace and remains active until the hired employee completes pre-onboarding and transitions to **Filled**.

It replaces fragmented tooling (ATS, spreadsheets, email chains, calendar apps) with a single, intelligent, beautifully designed recruiting operating system.

### 1.3 Mission Statement
> Enable talent teams to attract, evaluate, and hire the right people — faster, more fairly, and with full organizational visibility — without ever leaving Soul.

### 1.4 Scope (v1)
**In scope:**
- Hiring request creation and approval workflows
- Open positions board with multi-view support
- Full candidate pipeline (Kanban + list)
- Structured interview scheduling and evaluation
- Offer creation, negotiation, and e-signature
- Pre-onboarding task assignment
- KPI dashboard and recruiting analytics
- AI-assisted screening, scoring, and drafting
- Role-based access control within the workspace

**Out of scope (v1, planned for v2):**
- Public career portal / job board embedding
- Video interview infrastructure (integration only)
- Payroll integration
- Background check provider integration
- Mobile native app (responsive web only in v1)

---

## 2. Goals & Success Metrics

### 2.1 Business Goals
| # | Goal | Description |
|---|------|-------------|
| BG-01 | Reduce time-to-hire | Target: ≤ 30 days median from position open to offer accepted |
| BG-02 | Increase quality of hire | Measured by 90-day performance review scores of hired candidates |
| BG-03 | Eliminate context switching | 100% of recruiting workflow completable without leaving Soul |
| BG-04 | Pipeline visibility | Any stakeholder can see real-time hiring status in < 60 seconds |
| BG-05 | Data-driven decisions | All hiring decisions backed by structured evaluation data |
| BG-06 | Compliance & auditability | Full audit trail for every hiring decision |
| BG-07 | Reduce vacancy cost | Every vacant position triggers an automated cost-impact estimate |

### 2.2 Key Performance Indicators (KPIs)
| KPI | Measurement | Target (v1) |
|-----|-------------|-------------|
| Time-to-hire | Days from position → Hiring to offer accepted | ≤ 30 days |
| Time-to-fill | Days from position → Hiring to employee start date | ≤ 45 days |
| Candidate conversion rate | Applicants → Pipeline stages → Offer | Tracked per stage |
| Offer acceptance rate | Offers sent vs. accepted | ≥ 85% |
| Interview-to-offer ratio | Interviews per position per hire | ≤ 4:1 |
| Pipeline velocity | Avg days per stage per position | Tracked |
| Hiring request approval time | Request submitted → Approved | ≤ 2 business days |
| Recruiter workload | Open requisitions per recruiter | ≤ 15 active |

### 2.3 User Experience Goals
- Any recruiter can onboard and run their first hiring process within **< 30 minutes**
- A hiring manager can review all candidates for their position without any training
- The pipeline board renders in **< 1.5 seconds** for up to 500 active candidates
- Zero data loss if a user closes the browser mid-form (auto-save every 30 seconds)

---

## 3. User Roles & Permissions

### 3.1 Role Definitions

| Role | Description | Scope |
|------|-------------|-------|
| **CEO** | Full read access across all workspaces; can approve headcount | Organization-wide |
| **HR Director** | Full read/write across all positions and pipelines | Organization-wide |
| **HR Manager** | Manages all hiring requests, pipelines, interviews, and offers | Organization-wide |
| **Recruiter** | Manages assigned requisitions and candidate pipelines | Assigned positions only |
| **Department Manager** | Initiates hiring requests, reviews candidates for own dept | Own department only |
| **Interviewer** | Views candidate profile, submits structured evaluations | Assigned interviews only |
| **Employee** | No access to Talent Acquisition workspace | — |
| **Admin** | Full system access including settings, roles, integrations | System-wide |

### 3.2 Permission Matrix

| Feature | CEO | HR Director | HR Manager | Recruiter | Dept Manager | Interviewer |
|---------|-----|-------------|------------|-----------|--------------|-------------|
| View all open positions | ✅ | ✅ | ✅ | Own | Own dept | — |
| Create hiring request | — | ✅ | ✅ | — | ✅ | — |
| Approve hiring request | ✅ | ✅ | ✅ | — | — | — |
| View candidate pipeline | ✅ | ✅ | ✅ | Own | Own dept | Assigned |
| Add candidate | — | ✅ | ✅ | Own | — | — |
| Move candidate in pipeline | — | ✅ | ✅ | Own | — | — |
| Reject candidate | — | ✅ | ✅ | Own | — | — |
| Schedule interview | — | ✅ | ✅ | Own | — | — |
| Submit evaluation | — | ✅ | ✅ | Own | ✅ (for own dept) | ✅ |
| Create offer | — | ✅ | ✅ | — | — | — |
| Approve offer | ✅ | ✅ | ✅ | — | — | — |
| View salary in offer | ✅ | ✅ | ✅ | — | — | — |
| Access analytics | ✅ | ✅ | ✅ | Own | Own dept | — |
| Configure pipeline stages | — | ✅ | ✅ | — | — | — |
| Manage integrations | — | — | — | — | — | — |
| System administration | — | — | — | — | — | — |

### 3.3 Role Assignment Rules
- A user can hold **one role per workspace** but different roles across workspaces (e.g., Department Manager in Org, Interviewer in Talent Acquisition)
- Recruiters are assigned to specific positions by the HR Manager
- Interviewers are assigned to specific interview panels by the Recruiter or HR Manager
- Role changes take effect immediately (no session restart required)

---

## 4. Core Concepts & Data Model

### 4.1 Position (Inherited from Organization Workspace)
The Position is the atomic unit of the entire HCM system. A position in the Talent Acquisition workspace can be in one of three states:

```
Vacant → Hiring → Filled
  ↑                  ↓
  └──────────────────┘ (re-open if employee leaves)
```

A **Hiring Request** is required to transition a position from `Vacant` → `Hiring`. No candidate pipeline exists without an active hiring request attached to a position.

### 4.2 Candidate
A Candidate is a **person** who has applied to or been sourced for a specific Position. Key properties:

```typescript
interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;                    // unique within a position
  phone?: string;
  linkedinUrl?: string;
  resumeUrl?: string;
  source: CandidateSource;          // Applied / Referred / Sourced / Agency / Internal
  positionId: string;               // always linked to exactly one position
  stage: PipelineStage;
  tags: string[];
  aiScore?: number;                 // 0–100, AI screening score
  aiSummary?: string;               // AI-generated profile summary
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;                // userId
  disqualifiedAt?: Date;
  disqualifiedReason?: string;
}
```

A candidate always belongs to **exactly one position**. If the same person applies to multiple positions, they are separate candidate records.

### 4.3 Pipeline Stages
Default pipeline stages (configurable per position or globally):

| Stage Key | Display Name | Description |
|-----------|-------------|-------------|
| `new` | New Application | Freshly submitted; awaiting review |
| `screening` | Screening | Initial review by recruiter |
| `phone_screen` | Phone Screen | Brief qualifying call |
| `interview_1` | First Interview | Structured first-round interview |
| `interview_2` | Second Interview | Technical or panel interview |
| `final_round` | Final Round | Decision-making interview |
| `offer` | Offer | Offer created and in negotiation |
| `hired` | Hired | Offer accepted; pre-onboarding begins |
| `disqualified` | Disqualified | Removed from pipeline (soft delete) |
| `withdrawn` | Withdrawn | Candidate withdrew themselves |

Custom stages can be inserted between any default stages. The `hired` and `disqualified` stages are always terminal.

### 4.4 Interview
```typescript
interface Interview {
  id: string;
  candidateId: string;
  positionId: string;
  type: "phone" | "video" | "onsite" | "technical" | "panel";
  scheduledAt: Date;
  duration: number;                 // minutes
  interviewers: string[];           // userIds
  location?: string;                // or meeting URL
  status: "scheduled" | "completed" | "cancelled" | "no_show";
  evaluations: Evaluation[];
  notes?: string;
}

interface Evaluation {
  interviewerId: string;
  submittedAt: Date;
  criteria: EvaluationCriterion[];
  overallRating: 1 | 2 | 3 | 4 | 5;
  recommendation: "strong_yes" | "yes" | "neutral" | "no" | "strong_no";
  notes: string;
}

interface EvaluationCriterion {
  name: string;                     // e.g. "Technical Skills", "Communication"
  rating: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}
```

### 4.5 Offer
```typescript
interface Offer {
  id: string;
  candidateId: string;
  positionId: string;
  status: "draft" | "pending_approval" | "sent" | "accepted" | "declined" | "expired" | "revoked";
  baseSalary: number;
  currency: string;
  salaryPeriod: "monthly" | "annual";
  startDate: Date;
  expiryDate: Date;
  benefits: string[];
  bonusStructure?: string;
  equityDetails?: string;
  offerLetterUrl?: string;
  signedOfferUrl?: string;
  approvedBy?: string;
  approvedAt?: Date;
  sentAt?: Date;
  candidateResponse?: "accepted" | "declined";
  candidateResponseAt?: Date;
  declineReason?: string;
  version: number;                  // increments on each revision
}
```

### 4.6 Hiring Request
```typescript
interface HiringRequest {
  id: string;
  positionId: string;
  requestedBy: string;              // userId (Department Manager or HR)
  status: "draft" | "pending_approval" | "approved" | "rejected" | "cancelled";
  justification: string;
  targetStartDate: Date;
  budgetRange?: { min: number; max: number; currency: string };
  approvalChain: ApprovalStep[];
  priority: "low" | "medium" | "high" | "critical";
  attachments?: string[];           // URLs to headcount justification docs
  createdAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  rejectionReason?: string;
}

interface ApprovalStep {
  order: number;
  approverId: string;
  status: "pending" | "approved" | "rejected";
  respondedAt?: Date;
  comment?: string;
}
```

---

## 5. Workspace Architecture

### 5.1 Workspace Overview
The Talent Acquisition workspace is organized into **six primary sections** accessible from the left navigation (context-sensitive, appearing when this workspace is active):

```
Talent Acquisition Workspace
├── 📋 Hiring Requests         — approval queue and headcount control
├── 📌 Open Positions          — board/list of all active requisitions
├── 🔀 Candidate Pipeline      — Kanban + list per position or cross-position
├── 🗓  Interview Center        — scheduling, panels, evaluations
├── 📄 Offers                  — offer management and e-signature
├── 🚀 Pre-Onboarding          — task assignment before day one
├── 📊 Analytics               — KPI dashboard and funnel reports
└── ⚙️  Settings               — pipeline config, templates, integrations
```

### 5.2 Entry Points from Organization Workspace
The Talent Acquisition workspace can be entered from:
- **Left Nav** → Talent Acquisition icon (always accessible to authorized roles)
- **Position node context menu** → "Start Hiring" action → creates a hiring request, lands in Open Positions
- **Position node context menu** → "View Pipeline" → lands directly in that position's Candidate Pipeline
- **KPI tiles** in the org header (e.g., "3 Hiring" tile → filtered pipeline view)

### 5.3 Connection to Organization Workspace
- When a hiring request is **approved**, the position status in the Org Workspace updates to `Hiring`
- When an offer is **accepted**, the position status updates to `Filled` and an Employee record is auto-created
- If a hire **falls through** (offer declined or revoked), position returns to `Hiring` (not `Vacant`) automatically
- Changes to position title, level, or department in the Org Workspace are reflected in active hiring requests in real time

---

## 6. Functional Requirements

### 6.1 Hiring Request Management

#### 6.1.1 Create Hiring Request
- **FR-HR-01:** Department Managers and HR Managers can create a hiring request for any position in `Vacant` state
- **FR-HR-02:** The request form must include: position (auto-filled if triggered from Org), justification (required, min 50 chars), target start date, budget range (optional), priority, and supporting attachments
- **FR-HR-03:** A draft can be saved at any point without submitting
- **FR-HR-04:** On submit, the request enters the approval chain configured in Administration settings
- **FR-HR-05:** Only one active hiring request per position is allowed at any time
- **FR-HR-06:** The requester receives an in-app notification and email when each approval step is completed

#### 6.1.2 Approval Workflow
- **FR-HR-07:** Approval chains are configurable: single approver, multi-step sequential, or any-one-of group
- **FR-HR-08:** Each approver can approve, reject (with required comment), or request more information
- **FR-HR-09:** If rejected, the requester is notified with the rejection reason and can revise and resubmit
- **FR-HR-10:** Requests automatically escalate if not responded to within the configured SLA (default 2 business days)
- **FR-HR-11:** CEO always has override-approve capability regardless of approval chain configuration

#### 6.1.3 Request Management
- **FR-HR-12:** All hiring requests are visible in a filterable, sortable list (by status, dept, priority, date)
- **FR-HR-13:** Requests can be cancelled by the requester or HR Manager at any stage, with a required reason
- **FR-HR-14:** Approved requests automatically trigger position status change in the Org Workspace
- **FR-HR-15:** A full history of all hiring requests (including rejected/cancelled) is retained and auditable

---

### 6.2 Open Positions Board

#### 6.2.1 Views
- **FR-OP-01:** The board supports three views: **Card** (Kanban by status), **List** (table), and **Timeline** (Gantt-style by target date)
- **FR-OP-02:** Users can switch views without losing their active filters
- **FR-OP-03:** The default view is Card view, rememberable per user

#### 6.2.2 Position Cards
- **FR-OP-04:** Each position card displays: title, department, team, hiring manager, candidate count, current pipeline stage distribution, days open, and priority
- **FR-OP-05:** Cards are color-coded by department color (consistent with Organization Workspace)
- **FR-OP-06:** Cards show a mini-progress bar indicating pipeline fill (candidates in late stages vs. early stages)
- **FR-OP-07:** Clicking a card opens the full position detail panel (slide-over, not a new page)
- **FR-OP-08:** Position cards show an urgency indicator if days-open exceeds the configured SLA

#### 6.2.3 Filtering & Search
- **FR-OP-09:** Filter by: department, team, priority, hiring manager, recruiter assigned, days open range, number of candidates
- **FR-OP-10:** Full-text search across position title, description, and department name
- **FR-OP-11:** Saved filter sets (personal and shared) for common views (e.g., "My positions", "Critical hires")

#### 6.2.4 Position Detail Panel
- **FR-OP-12:** Position detail includes: job description (editable), hiring team members, pipeline summary, timeline of key events, and linked hiring request
- **FR-OP-13:** From the detail panel, HR Manager can: assign/reassign recruiter, edit job description, add interview panel members, close position (mark as on hold)

---

### 6.3 Candidate Pipeline

#### 6.3.1 Pipeline Views
- **FR-CP-01:** Kanban view — columns represent pipeline stages; cards represent candidates
- **FR-CP-02:** List view — table with sortable columns (name, stage, source, AI score, last activity, days in stage)
- **FR-CP-03:** Cross-position view — all candidates across all positions visible in a unified pipeline (filtered by role/dept if applicable)
- **FR-CP-04:** Single-position view — default when entering from a position card

#### 6.3.2 Candidate Cards
- **FR-CP-05:** Candidate card displays: name, avatar/initials, source badge, AI score (if available), days in current stage, and quick-action buttons
- **FR-CP-06:** Source badges: Applied (blue), Referred (green), Sourced (purple), Agency (amber), Internal (cyan)
- **FR-CP-07:** Cards show evaluation status: 0/N evaluations submitted (shown as progress dots per interviewer)

#### 6.3.3 Adding Candidates
- **FR-CP-08:** Manual add — recruiter fills out a form with name, email, phone, LinkedIn, source, and uploads resume
- **FR-CP-09:** Bulk import — CSV upload with field mapping wizard; duplicate detection by email per position
- **FR-CP-10:** Email parsing — candidates can apply via a unique email address per position (e.g., apply+be-lead@soul.io); attachments and body auto-parse into a candidate record
- **FR-CP-11:** Referral flow — any Soul user with access can submit a referral from their profile page (name + email + relationship + note)

#### 6.3.4 Pipeline Stage Movement
- **FR-CP-12:** Drag-and-drop in Kanban view to move between stages
- **FR-CP-13:** Moving to `screening` or later requires a recruiter or HR Manager role
- **FR-CP-14:** Moving to `offer` requires an active offer record (cannot drag directly)
- **FR-CP-15:** Moving to `hired` is only possible after offer is marked accepted
- **FR-CP-16:** Every stage move is logged with timestamp and user in the candidate activity feed
- **FR-CP-17:** Bulk stage moves supported (multi-select + move action)

#### 6.3.5 Candidate Profile
- **FR-CP-18:** Full profile includes: personal info, resume viewer (inline PDF), AI summary, source history, all evaluations, all interviews (past and upcoming), offer history, activity timeline, internal notes
- **FR-CP-19:** Internal notes are private to the talent team (not visible to the candidate)
- **FR-CP-20:** Evaluations from different interviewers are aggregated into an average score per criterion
- **FR-CP-21:** The AI summary panel shows: top strengths, skill gaps vs. job requirements, recommended interview focus areas

#### 6.3.6 Disqualification
- **FR-CP-22:** Any recruiter or HR Manager can disqualify a candidate with a required reason (dropdown + optional notes)
- **FR-CP-23:** Disqualification reasons: "Not qualified", "Overqualified", "Culture fit", "Withdrew", "No response", "Position closed", "Other"
- **FR-CP-24:** A configurable rejection email template is sent automatically (opt-out per candidate possible)
- **FR-CP-25:** Disqualified candidates move to a separate "Disqualified" column (not deleted; remain searchable)
- **FR-CP-26:** A candidate can be reinstated from disqualified back to `screening` by an HR Manager with a note

---

### 6.4 Interview Management

#### 6.4.1 Scheduling
- **FR-IM-01:** Interviews are created from the candidate profile or the Interview Center
- **FR-IM-02:** Interview creation requires: type (phone/video/onsite/technical/panel), date/time, duration, interviewers (1–8), location or meeting link
- **FR-IM-03:** Available time slots from interviewers' Soul calendar are shown inline (requires calendar integration; gracefully degrades if not connected)
- **FR-IM-04:** All interviewers receive an invite notification (in-app + email) with candidate profile link
- **FR-IM-05:** Candidates receive a confirmation email with interview details (customizable template)
- **FR-IM-06:** Reschedule and cancellation are supported with automated notifications to all parties
- **FR-IM-07:** "No-show" can be marked by the recruiter; triggers a follow-up template and moves the candidate back one stage

#### 6.4.2 Interview Center
- **FR-IM-08:** A unified calendar view showing all interviews across all positions for the current user's scope
- **FR-IM-09:** Filter by: position, interviewer, type, status (scheduled / completed / cancelled / no-show)
- **FR-IM-10:** Day, week, and list views available
- **FR-IM-11:** Clicking an interview event opens the interview detail panel with candidate info, evaluation scorecard, and meeting link

#### 6.4.3 Structured Evaluations
- **FR-IM-12:** Each interview has a scorecard with configurable evaluation criteria (set per position or globally)
- **FR-IM-13:** Default criteria: Technical Skills, Communication, Problem-Solving, Culture Add, Leadership Potential, Role Fit
- **FR-IM-14:** Each criterion is rated 1–5 with an optional notes field
- **FR-IM-15:** Overall recommendation: Strong Yes / Yes / Neutral / No / Strong No
- **FR-IM-16:** Evaluations are hidden from other interviewers until they submit their own (blind evaluation to reduce anchoring bias)
- **FR-IM-17:** Once all evaluators have submitted, a consolidated summary is shown to the recruiter and HR Manager
- **FR-IM-18:** Interviewers receive a reminder 30 minutes before and 2 hours after a completed interview if the evaluation hasn't been submitted
- **FR-IM-19:** HR Manager can unlock and reveal individual evaluations before all are submitted (with audit log entry)

---

### 6.5 Offer Management

#### 6.5.1 Offer Creation
- **FR-OM-01:** Offers can only be created for candidates in the `final_round` or `offer` stage
- **FR-OM-02:** Offer form fields: base salary, currency, salary period (monthly/annual), start date, offer expiry date, benefits (checklist), bonus structure (text), equity details (optional), custom clauses (text blocks)
- **FR-OM-03:** A salary range is suggested based on the position's defined budget range and market data (if AI is enabled)
- **FR-OM-04:** Offer templates can be pre-configured by Admin/HR Director per job level or department
- **FR-OM-05:** Offers are created in `draft` status and can be edited freely until submitted for approval

#### 6.5.2 Approval & Delivery
- **FR-OM-06:** Offers above a configured salary threshold require additional approval (configurable in Administration)
- **FR-OM-07:** Approved offers generate a PDF offer letter from a configurable template
- **FR-OM-08:** The offer letter is delivered via:
  - **In-app link** — candidate receives a unique URL (no login required)
  - **Email** — sent from a configured domain address
- **FR-OM-09:** The candidate can view the offer letter, accept (digital signature), decline (with optional reason), or request a change (message back to recruiter)

#### 6.5.3 Negotiation
- **FR-OM-10:** If a candidate requests a change, the recruiter can create a revised offer (version 2, 3, etc.)
- **FR-OM-11:** All versions of the offer are retained in the candidate profile for audit
- **FR-OM-12:** The recruiter and HR Manager are notified in real time of any candidate action on the offer

#### 6.5.4 Offer Outcomes
- **FR-OM-13:** Accepted → candidate moves to `hired` stage; position status changes to `Filled` in Org Workspace; pre-onboarding tasks are auto-generated
- **FR-OM-14:** Declined → recruiter is notified; position remains `Hiring`; recruiter prompted to continue pipeline or re-open the role
- **FR-OM-15:** Expired → after expiry date, offer moves to `expired` status; recruiter is notified; candidate moves back to `final_round`
- **FR-OM-16:** Revoked → HR Manager can revoke an offer at any time before acceptance with a required reason; audit log updated

---

### 6.6 Pre-Onboarding

#### 6.6.1 Overview
Pre-Onboarding begins the moment an offer is accepted and ends on the employee's start date. It ensures the new hire has everything they need before Day 1.

#### 6.6.2 Task Templates
- **FR-PO-01:** Admin/HR Director can configure pre-onboarding task templates per department, team, or job level
- **FR-PO-02:** Default task categories: IT Setup, Legal & Compliance, Office & Logistics, People & Culture, Role-Specific
- **FR-PO-03:** Tasks can be assigned to: HR Manager, IT, Department Manager, or the New Hire themselves
- **FR-PO-04:** Each task has: title, description, due date (relative to start date, e.g., "7 days before"), assignee, and optional attachment

#### 6.6.3 New Hire Portal (Candidate-Facing)
- **FR-PO-05:** Accepted candidates receive access to a lightweight onboarding portal (no full Soul account required)
- **FR-PO-06:** Portal shows: welcome message, start date, their onboarding tasks, and documents to complete (e.g., tax forms, NDAs)
- **FR-PO-07:** New hire can upload signed documents directly to the portal
- **FR-PO-08:** Progress is visible to HR Manager in real time

#### 6.6.4 Internal Visibility
- **FR-PO-09:** HR Manager sees a pre-onboarding checklist per hire with completion status per task
- **FR-PO-10:** Overdue tasks trigger automatic notifications to the assignee and the HR Manager
- **FR-PO-11:** On the employee's start date, their Soul account is activated and they transition to the Employee Operations workspace

---

### 6.7 KPI Dashboard

- **FR-KPI-01:** Real-time metrics: total open positions, candidates by stage (funnel), avg time-to-hire, avg time-to-fill, offer acceptance rate, pipeline velocity
- **FR-KPI-02:** Time period filter: last 7 days, 30 days, 90 days, custom range
- **FR-KPI-03:** Departmental breakdown of all KPIs
- **FR-KPI-04:** Trend lines showing KPI change over time (sparklines per metric)
- **FR-KPI-05:** Color-coded status: green (on target), amber (at risk), red (off target) based on configured thresholds
- **FR-KPI-06:** Exportable as PDF or CSV
- **FR-KPI-07:** Executive summary view — single-page snapshot suitable for leadership meetings

---

### 6.8 Analytics & Reporting

- **FR-AN-01:** Candidate source analysis — which sources produce the most hires, best conversion rates, fastest time-to-hire
- **FR-AN-02:** Pipeline funnel report — drop-off rate per stage per position
- **FR-AN-03:** Recruiter performance report — positions filled, avg time-to-hire, offer acceptance rate per recruiter (visible to HR Director only)
- **FR-AN-04:** Diversity & inclusion metrics — anonymous demographic data collection at application stage (fully optional for candidates; aggregate reporting only)
- **FR-AN-05:** Interviewer calibration report — rating distributions per interviewer to identify outliers/bias patterns (visible to HR Director only)
- **FR-AN-06:** Cost-per-hire tracking — budget consumed vs. positions filled
- **FR-AN-07:** All reports support filtering by department, team, recruiter, date range, position level
- **FR-AN-08:** Charts are interactive (hover for detail, click to drill down to individual records)
- **FR-AN-09:** Scheduled report emails — any report can be set to auto-email to a list of recipients on a schedule (daily/weekly/monthly)

---

### 6.9 AI-Assisted Recruiting

- **FR-AI-01:** **Resume Screening** — uploaded resumes are parsed and scored (0–100) against the position's requirements automatically
- **FR-AI-02:** **AI Summary** — each candidate gets an AI-generated profile summary: strengths, potential concerns, comparison to job requirements
- **FR-AI-03:** **Interview Question Generator** — based on the job description and candidate's resume, the AI suggests tailored interview questions per criterion
- **FR-AI-04:** **Job Description Writer** — HR Manager can generate a first draft of a job description from a title and key requirements; editable before publishing
- **FR-AI-05:** **Offer Letter Drafting** — AI drafts the offer letter body from the structured offer data; recruiter reviews and edits before sending
- **FR-AI-06:** **Pipeline Recommendations** — AI highlights stalled candidates (high score, sitting in a stage > X days) and recommends action
- **FR-AI-07:** **Salary Benchmarking** — AI suggests salary range based on title, level, location, and internal compensation bands (requires Admin configuration)
- **FR-AI-08:** All AI suggestions are clearly labeled as AI-generated and are never applied automatically without user confirmation
- **FR-AI-09:** AI usage is logged per action for compliance and auditing purposes
- **FR-AI-10:** Users can rate AI suggestions (thumbs up/down) to improve future outputs

---

### 6.10 Administration

- **FR-AD-01:** **Pipeline Stage Configuration** — add, rename, reorder, or hide stages globally or per department
- **FR-AD-02:** **Approval Chain Configuration** — define approval chains for hiring requests and offers
- **FR-AD-03:** **Email Template Management** — customize all outgoing candidate-facing emails (with variable interpolation)
- **FR-AD-04:** **Evaluation Criteria Library** — global and per-position scorecard criteria
- **FR-AD-05:** **Pre-Onboarding Task Templates** — per department/level templates
- **FR-AD-06:** **Data Import** — bulk import of candidates, positions, historical hiring data (CSV with field mapping)
- **FR-AD-07:** **Data Export** — export all data in CSV or JSON format
- **FR-AD-08:** **Roles & Permissions** — assign roles to users per workspace
- **FR-AD-09:** **Notification Settings** — per-user and global notification preferences (in-app, email, frequency)
- **FR-AD-10:** **Integration Settings** — connect calendar, email, Slack/Teams, video conferencing (see Section 13)
- **FR-AD-11:** **Audit Log** — full, immutable log of every action taken in the workspace, exportable

---

## 7. User Stories

### 7.1 Department Manager

- **US-DM-01:** As a Department Manager, I want to request a hire for a vacant position so that my team's capacity is restored quickly.
- **US-DM-02:** As a Department Manager, I want to see the status of my hiring requests at a glance so that I don't have to chase HR for updates.
- **US-DM-03:** As a Department Manager, I want to review the final-round candidate profiles for my team so that I can provide input on the hiring decision.
- **US-DM-04:** As a Department Manager, I want to receive a notification when an offer is about to expire so that I can follow up with HR.
- **US-DM-05:** As a Department Manager, I want to see the pre-onboarding checklist for my incoming hire so that I can prepare my team for their arrival.

### 7.2 HR Manager / Recruiter

- **US-HR-01:** As an HR Manager, I want to see all open positions and their pipeline status from one screen so that I can prioritize my day.
- **US-HR-02:** As a Recruiter, I want to add candidates from multiple sources (manual, CSV, email referral) without leaving the platform.
- **US-HR-03:** As a Recruiter, I want to use AI-generated interview questions to run more structured and fair interviews.
- **US-HR-04:** As an HR Manager, I want to see which interviewers haven't submitted evaluations so that I can send them a reminder.
- **US-HR-05:** As an HR Manager, I want to create and send an offer directly from Soul without relying on Word documents and email.
- **US-HR-06:** As an HR Manager, I want to know the moment a candidate accepts or declines an offer so that I can take immediate action.
- **US-HR-07:** As a Recruiter, I want to see which pipeline stages are causing the most drop-off so that I can improve our process.
- **US-HR-08:** As an HR Manager, I want to configure the approval chain for hiring requests so that the right people are in the loop.
- **US-HR-09:** As an HR Manager, I want to bulk import candidates from a previous ATS migration so that historical data is preserved.
- **US-HR-10:** As a Recruiter, I want the AI to surface candidates who have been sitting in a stage too long so that no one falls through the cracks.

### 7.3 CEO / HR Director

- **US-EX-01:** As a CEO, I want to see a real-time summary of all open headcount, pipeline status, and time-to-hire across the organization so that I can understand talent velocity at a glance.
- **US-EX-02:** As an HR Director, I want to see recruiter performance metrics so that I can coach my team and optimize workload distribution.
- **US-EX-03:** As a CEO, I want to receive a weekly hiring digest summarizing progress across all open positions.
- **US-EX-04:** As an HR Director, I want to configure salary approval thresholds so that high-value offers require executive sign-off.
- **US-EX-05:** As an HR Director, I want to see diversity metrics across our hiring funnel so that I can identify and address bias.

### 7.4 Interviewer

- **US-IV-01:** As an Interviewer, I want to receive a notification with the candidate's profile and scheduled interview time so that I can prepare.
- **US-IV-02:** As an Interviewer, I want to submit my evaluation directly in Soul after the interview so that I don't have to fill out a separate form.
- **US-IV-03:** As an Interviewer, I want to see the AI-suggested focus areas for my interview so that I ask the most relevant questions.
- **US-IV-04:** As an Interviewer, I want my evaluation to remain private until all panelists have submitted so that I'm not anchored by others' ratings.

---

## 8. User Flows

### 8.1 End-to-End: Dept Manager → Hire Completed

```
1. Dept Manager sees "Vacant" badge on their team's position in Org Workspace
2. Right-clicks position node → "Request Hire"
3. Hiring Request form opens (pre-filled: position, dept)
4. Dept Manager fills in: justification, target start date, priority
5. Submits request → enters approval chain
6. HR Manager approves (receives notification)
7. CEO countersigns if configured
8. Position status → "Hiring" (visible in Org Workspace immediately)
9. Talent Acquisition Workspace shows position in "Open Positions"
10. HR Manager assigns a Recruiter to the position
11. Recruiter starts adding candidates (manual / import / referrals)
12. Candidates flow through pipeline stages
13. Recruiter schedules interviews → interviewers submit evaluations
14. Top candidate advances to "Final Round"
15. Recruiter creates offer → HR Manager approves
16. Offer sent to candidate via unique portal link
17. Candidate accepts → signs digitally
18. Position status → "Filled" in Org Workspace
19. Pre-onboarding tasks auto-generated and assigned
20. On start date → Employee record activated in Employee Operations Workspace
```

### 8.2 Flow: Rejected Offer → Re-Open Pipeline

```
1. Candidate declines offer
2. Recruiter notified immediately (in-app + email)
3. System prompt: "Would you like to continue with the next candidate or re-open the position?"
4. Option A: Continue pipeline — second candidate in final round advanced
5. Option B: Re-open — position remains "Hiring"; new sourcing begins
6. Position in Org Workspace stays "Hiring" throughout
7. A new offer can be created for a different candidate
```

### 8.3 Flow: Hiring Request Rejection

```
1. Dept Manager submits hiring request
2. HR Manager reviews → rejects with reason: "Headcount freeze until Q4"
3. Dept Manager notified with rejection reason
4. Dept Manager can revise and resubmit (counts as a new version)
5. Position remains "Vacant" in Org Workspace
```

### 8.4 Flow: Internal Candidate Applied

```
1. Employee in Employee Operations Workspace sees open positions
2. Submits internal referral or applies via internal posting
3. Recruiter sees "Internal" source badge on candidate card
4. Internal candidates are flagged for discreet handling
5. HR Manager notified before any rejection to ensure appropriate communication
6. If hired: employee's current position is flagged for backfill (new hiring request auto-suggested)
```

### 8.5 Flow: Interview No-Show

```
1. Scheduled interview time passes
2. Interviewer marks candidate as "No-Show" from Interview Center
3. Recruiter notified
4. Template email sent to candidate with rescheduling link
5. Candidate moved back one pipeline stage (automated, with override option)
6. If second no-show: candidate is auto-tagged "High Risk" and recruiter prompted to disqualify
```

---

## 9. Business Rules

### 9.1 Position Rules
- **BR-01:** A hiring request can only be created for a position in `Vacant` status
- **BR-02:** Only one active hiring request is allowed per position at any time
- **BR-03:** A position can only have one `Hired` candidate at any time
- **BR-04:** If a hire falls through (offer declined/revoked), the position automatically returns to `Hiring` (not `Vacant`)
- **BR-05:** A position cannot be deleted from the Org Workspace if it has an active hiring request or candidates in its pipeline

### 9.2 Candidate Rules
- **BR-06:** A candidate is uniquely identified by their email address **per position** (same person, different positions = separate records)
- **BR-07:** A candidate cannot be in more than one terminal stage (hired/disqualified/withdrawn) simultaneously
- **BR-08:** Moving a candidate to `offer` stage requires an offer record to exist first
- **BR-09:** Moving a candidate to `hired` stage requires the offer to be in `accepted` status
- **BR-10:** A disqualified candidate can only be reinstated by an HR Manager or HR Director, never by a Recruiter

### 9.3 Offer Rules
- **BR-11:** Offers above a configured salary threshold require approval before being sent
- **BR-12:** An offer letter cannot be sent without an approver's sign-off if approval is required
- **BR-13:** Only one active offer per candidate per position is allowed at any time
- **BR-14:** An offer in `sent` status can only be revoked by an HR Manager or HR Director
- **BR-15:** Offer salary and terms cannot be edited after the offer has been sent (a new revision must be created)

### 9.4 Access Rules
- **BR-16:** A Recruiter can only manage candidates for positions they are explicitly assigned to
- **BR-17:** A Department Manager can view (read-only) candidates in their department's pipeline but cannot create or move them
- **BR-18:** An Interviewer can only see the candidate profile and submit evaluations for candidates they are assigned to interview
- **BR-19:** Salary information in offers is only visible to HR Manager, HR Director, and CEO
- **BR-20:** Evaluation content is hidden from the Department Manager (only aggregate scores are shared)

### 9.5 Workflow Rules
- **BR-21:** Hiring requests escalate automatically to the next approver if not actioned within the configured SLA
- **BR-22:** An evaluation can only be submitted once per interviewer per interview (no re-submissions unless unlocked by HR Manager)
- **BR-23:** Bulk rejection of candidates requires a rejection reason (cannot be blank)
- **BR-24:** If a pipeline stage is deleted from configuration, all candidates currently in that stage are moved to the preceding stage
- **BR-25:** Pre-onboarding tasks cannot be deleted once the hire has started completing them (can be marked N/A with a reason)

---

## 10. Edge Cases & Error Handling

### 10.1 Candidate Data
| Scenario | System Behavior |
|----------|----------------|
| Duplicate candidate email for same position | Block with "A candidate with this email already exists for this position" |
| Resume upload > 10MB | Reject with size limit message; suggest compressing |
| CSV import with missing required fields | Show row-level validation errors; allow correcting and re-importing |
| Candidate applies via email with no resume | Create candidate record with "No resume" flag; recruiter notified |
| Candidate email bounces after offer sent | Flag in system; recruiter notified with bounce details |

### 10.2 Interview Scheduling
| Scenario | System Behavior |
|----------|----------------|
| Interviewer calendar unavailable (integration down) | Allow manual time entry with a warning; re-sync when integration restored |
| All interviewers decline the meeting | Notify recruiter; do not auto-cancel candidate |
| Interview created without a location or meeting link | Show a warning but allow saving; prompt again before sending invite |
| Candidate accepted offer but interview not yet marked complete | Auto-cancel pending interviews; notify interviewers |

### 10.3 Offer Management
| Scenario | System Behavior |
|----------|----------------|
| Offer signed but position already filled by another hire | Alert HR Manager; require manual resolution; do not auto-fill |
| Offer expiry date passes without response | Offer moves to `expired`; recruiter notified; candidate NOT automatically disqualified |
| Two recruiters try to create an offer simultaneously | Block second creation; show "An offer is already in progress" |
| Offer letter generation fails (template error) | Show error; allow downloading raw data to manually create |
| Hire has second thoughts after accepting but before start date | HR Manager can revoke accepted offer; triggers disqualification flow |

### 10.4 System & Integration Failures
| Scenario | System Behavior |
|----------|----------------|
| Calendar integration disconnects | Interviews still created manually; existing invites not affected |
| AI service unavailable | Disable AI features gracefully; UI shows "AI features temporarily unavailable" |
| Email delivery failure | Log failure; show in-app notification to recruiter; allow manual retry |
| Network loss during form submission | Auto-save draft on reconnect; no data lost |
| Organization Workspace position deleted while pipeline is active | Block deletion; show "Position has active candidates — archive instead" |

---

## 11. Non-Functional Requirements

### 11.1 Performance
- **NFR-P-01:** Pipeline board must render in < 1.5 seconds for up to 500 candidates
- **NFR-P-02:** Candidate search results must appear in < 500ms
- **NFR-P-03:** AI resume parsing must complete within 10 seconds per resume
- **NFR-P-04:** PDF offer letter generation must complete within 5 seconds
- **NFR-P-05:** The system must support 100 concurrent active users without degradation

### 11.2 Reliability
- **NFR-R-01:** System uptime SLA: 99.9% (excluding planned maintenance)
- **NFR-R-02:** All form inputs auto-save every 30 seconds to prevent data loss
- **NFR-R-03:** All file uploads are redundantly stored (3 copies across availability zones)
- **NFR-R-04:** Database is backed up every 6 hours with 30-day retention

### 11.3 Security
- **NFR-S-01:** All candidate data is encrypted at rest (AES-256) and in transit (TLS 1.3)
- **NFR-S-02:** Offer salary data is encrypted at the field level; only authorized roles can decrypt
- **NFR-S-03:** Candidate portal links are single-use or time-limited JWT tokens (expiry configurable, default 7 days)
- **NFR-S-04:** All API endpoints enforce role-based access at the server layer (not just UI)
- **NFR-S-05:** Admin actions (role changes, pipeline stage deletions, audit log exports) require re-authentication via 2FA
- **NFR-S-06:** Personal data retention: candidate records must be deletable in compliance with GDPR Article 17 (right to erasure); deletion cascades to all associated records

### 11.4 Accessibility
- **NFR-A-01:** All interactive elements are keyboard-navigable
- **NFR-A-02:** Screen reader support: ARIA labels on all form elements, drag-and-drop has keyboard alternatives
- **NFR-A-03:** Color is never the sole indicator of status (always paired with text or icon)
- **NFR-A-04:** Minimum contrast ratio: 4.5:1 for body text, 3:1 for large text (WCAG 2.1 AA)

### 11.5 Scalability
- **NFR-SC-01:** System must support organizations with up to 10,000 employees and 500 concurrent open positions
- **NFR-SC-02:** Pipeline should remain performant up to 10,000 candidates per position (pagination kicks in at 100)

---

## 12. Notifications & Automation

### 12.1 Notification Triggers

| Event | Notified Parties | Channel |
|-------|-----------------|---------|
| Hiring request submitted | Approvers | In-app + Email |
| Hiring request approved | Requester, HR Manager | In-app + Email |
| Hiring request rejected | Requester | In-app + Email |
| New candidate added | Recruiter (if not self) | In-app |
| Candidate moved to final round | HR Manager, Dept Manager | In-app |
| Interview scheduled | Interviewers, Candidate | In-app + Email + Calendar |
| Interview reminder (24h before) | Interviewers, Candidate | Email |
| Evaluation not submitted 2h after interview | Interviewer | In-app + Email |
| All evaluations submitted | Recruiter | In-app |
| Offer approval requested | Approvers | In-app + Email |
| Offer sent to candidate | Recruiter, HR Manager | In-app |
| Candidate viewed offer | Recruiter | In-app |
| Offer accepted | Recruiter, HR Manager, Dept Manager | In-app + Email |
| Offer declined | Recruiter, HR Manager | In-app + Email |
| Offer expiring in 48h | Recruiter | In-app + Email |
| Offer expired | Recruiter, HR Manager | In-app |
| Pre-onboarding task due | Task Assignee | In-app + Email |
| Pre-onboarding task overdue | Assignee, HR Manager | In-app + Email |
| New hire's start date is today | HR Manager, Dept Manager, IT | In-app + Email |

### 12.2 Notification Preferences
- Users can configure per-event preferences: in-app only, email only, both, or muted
- Global mute (e.g., during vacation) with optional handoff to another team member
- Digest mode: batch non-urgent notifications into a daily or weekly email

### 12.3 Automation Rules (Admin-configurable)
- Auto-advance candidates who haven't been acted on in X days (with notification to recruiter)
- Auto-send rejection email when moved to `disqualified`
- Auto-create pre-onboarding tasks when offer is accepted
- Auto-escalate hiring requests not actioned within SLA
- Auto-close positions after X days with no candidate activity (with confirmation prompt)

---

## 13. Integration Requirements

### 13.1 Calendar
- **INT-CAL-01:** Google Calendar and Microsoft Outlook 365 integration (OAuth 2.0)
- **INT-CAL-02:** View interviewer availability when scheduling
- **INT-CAL-03:** Create and manage interview events directly from Soul
- **INT-CAL-04:** Two-way sync (changes in calendar reflected in Soul and vice versa)

### 13.2 Video Conferencing
- **INT-VC-01:** Google Meet and Microsoft Teams: auto-generate meeting links when scheduling video interviews
- **INT-VC-02:** Zoom integration: create and manage Zoom meetings from Soul
- **INT-VC-03:** Meeting links embedded in interview invitations and candidate emails

### 13.3 Email
- **INT-EM-01:** SMTP / SendGrid / Mailgun for outbound candidate communications
- **INT-EM-02:** Inbound email parsing for application-by-email (unique per-position email address)
- **INT-EM-03:** Custom sender domain configuration (e.g., careers@company.com)

### 13.4 Slack / Microsoft Teams
- **INT-MS-01:** Optional notifications pushed to configured Slack channels (e.g., #hiring-updates)
- **INT-MS-02:** HR Manager can approve/reject hiring requests directly from Slack with a button click

### 13.5 Job Boards (v2)
- LinkedIn Jobs, Indeed, Glassdoor — post positions and receive applications directly (planned for v2)

### 13.6 Background Check (v2)
- Checkr or similar — trigger background checks from candidate profile (planned for v2)

### 13.7 Webhooks
- **INT-WH-01:** All major events (candidate hired, offer accepted, etc.) emit configurable webhooks
- **INT-WH-02:** Webhook delivery with retry logic and delivery log visible in Admin

---

## 14. Design & UX Requirements

### 14.1 Design System
All UI in the Talent Acquisition workspace follows the **Soul Design System** — the same tokens, components, and motion language as the Organization Workspace. Consistency across workspaces is a hard requirement.

**Key design tokens:**
- Background: `#0B0F17`
- Surface: `rgba(255,255,255,0.048)` with `backdropFilter: blur(28px)` (glassmorphism)
- Border: `rgba(255,255,255,0.08–0.12)`
- Primary: `#3B82F6` (actions), `#8B5CF6` (AI features)
- Status colors: Hired `#22C55E`, Hiring `#3B82F6`, Vacant `#F59E0B`, Disqualified `#EF4444`
- Border radius: 28px (modals), 22px (cards), 18px (inputs), 12px (badges)
- Font: Inter (all weights)

### 14.2 Motion & Animation
- **DMR-01:** All panel open/close transitions: 280ms ease-out with `scale: 0.95 → 1` + `opacity: 0 → 1`
- **DMR-02:** Kanban card drag: lift shadow, 4% scale increase while dragging, spring snap on drop
- **DMR-03:** Stage move animations: card slides smoothly between columns (300ms cubic-bezier)
- **DMR-04:** AI score appears with a count-up animation from 0 to final value (800ms)
- **DMR-05:** No animation on data refresh or background sync (non-user-initiated events are silent)

### 14.3 Glassmorphism & Layering
- **DMR-06:** All cards use translucent glass surfaces with layered shadows (not flat)
- **DMR-07:** Modals and panels use deeper blur (blur(44px)) and a scrim overlay (`rgba(0,0,0,0.48)`)
- **DMR-08:** Department-specific color accents used consistently on left borders and status indicators
- **DMR-09:** AI features use a distinctive purple (`#8B5CF6`) accent throughout to maintain visual identity

### 14.4 Empty States
- **DMR-10:** Each section has a designed empty state with an illustration, headline, and primary CTA
- **DMR-11:** Empty pipeline: "No candidates yet. Add your first candidate or share the position link."
- **DMR-12:** Empty positions board: "No active positions. Check your Organization Workspace for vacant roles."

### 14.5 Responsive Design
- **DMR-13:** Fully functional at 1280px and wider (primary target: large monitors and external displays)
- **DMR-14:** Gracefully usable (read-only for most actions) at 1024px
- **DMR-15:** Mobile (< 768px): notifications, evaluation submission, and offer view/sign are the only mobile-optimized flows

---

## 15. Epic & Story Breakdown

### Epic 1 — Hiring Request Lifecycle
**Goal:** Enable department managers to formally request headcount and HR to process approvals.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E1-S01 | Create hiring request from position in Org Workspace | Dept Manager | P0 |
| E1-S02 | Submit request through configurable approval chain | HR Manager | P0 |
| E1-S03 | Approve/reject request with comment | CEO / HR Director | P0 |
| E1-S04 | Revise and resubmit rejected request | Dept Manager | P1 |
| E1-S05 | View all hiring requests in filterable list | HR Manager | P0 |
| E1-S06 | Cancel a pending request | Dept Manager / HR Manager | P1 |
| E1-S07 | Escalation if not actioned within SLA | System | P1 |
| E1-S08 | Bulk approve multiple requests | CEO / HR Director | P2 |

### Epic 2 — Open Positions Board
**Goal:** Give recruiters and hiring managers full visibility into all active requisitions.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E2-S01 | View positions in Card, List, and Timeline views | All | P0 |
| E2-S02 | Filter and search positions | All | P0 |
| E2-S03 | Assign recruiter to position | HR Manager | P0 |
| E2-S04 | Edit job description from position panel | HR Manager | P0 |
| E2-S05 | Mark position as on-hold | HR Manager | P1 |
| E2-S06 | Save and share filter presets | All | P2 |
| E2-S07 | Urgency indicators for positions past SLA | System | P1 |

### Epic 3 — Candidate Pipeline
**Goal:** Manage the full candidate lifecycle from application to hire.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E3-S01 | Kanban pipeline view per position | Recruiter | P0 |
| E3-S02 | Add candidate manually | Recruiter | P0 |
| E3-S03 | Bulk import candidates via CSV | HR Manager | P0 |
| E3-S04 | Application-by-email inbound parsing | System | P1 |
| E3-S05 | Drag-and-drop stage movement | Recruiter | P0 |
| E3-S06 | Full candidate profile panel | Recruiter | P0 |
| E3-S07 | AI resume screening and scoring | System | P0 |
| E3-S08 | Disqualify candidate with reason | Recruiter | P0 |
| E3-S09 | Send rejection email | System | P0 |
| E3-S10 | Reinstate disqualified candidate | HR Manager | P1 |
| E3-S11 | Cross-position pipeline view | HR Manager | P1 |
| E3-S12 | Internal referral submission | Employee | P1 |
| E3-S13 | Internal candidate flag | System | P1 |

### Epic 4 — Interview Management
**Goal:** Streamline interview scheduling and ensure structured, unbiased evaluation.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E4-S01 | Schedule interview with calendar integration | Recruiter | P0 |
| E4-S02 | Send interview invites to interviewers and candidate | System | P0 |
| E4-S03 | Structured evaluation scorecard | Interviewer | P0 |
| E4-S04 | Blind evaluation mode (hidden until all submit) | System | P0 |
| E4-S05 | Interview Center calendar view | HR Manager | P0 |
| E4-S06 | Mark candidate as no-show | Recruiter | P0 |
| E4-S07 | Reschedule interview | Recruiter | P0 |
| E4-S08 | AI-suggested interview questions | Recruiter | P1 |
| E4-S09 | Aggregate evaluation report per candidate | HR Manager | P0 |
| E4-S10 | Evaluation reminder if not submitted 2h after interview | System | P1 |

### Epic 5 — Offer Management
**Goal:** Create, approve, send, and manage offers to completion, digitally.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E5-S01 | Create offer with all compensation fields | HR Manager | P0 |
| E5-S02 | Offer approval workflow | HR Director / CEO | P0 |
| E5-S03 | Generate PDF offer letter from template | System | P0 |
| E5-S04 | Send offer to candidate via unique portal link | System | P0 |
| E5-S05 | Candidate views and signs offer digitally | Candidate | P0 |
| E5-S06 | Candidate declines with optional reason | Candidate | P0 |
| E5-S07 | Offer revision (new version) | HR Manager | P0 |
| E5-S08 | Revoke offer | HR Manager | P0 |
| E5-S09 | Offer expiry handling | System | P0 |
| E5-S10 | Salary benchmarking suggestion (AI) | System | P2 |

### Epic 6 — Pre-Onboarding
**Goal:** Ensure a smooth transition from accepted offer to first day.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E6-S01 | Auto-generate pre-onboarding tasks on offer accepted | System | P0 |
| E6-S02 | Assign tasks to HR, IT, Dept Manager, or new hire | HR Manager | P0 |
| E6-S03 | New hire portal (lightweight, no login required) | New Hire | P0 |
| E6-S04 | New hire completes tasks and uploads documents | New Hire | P0 |
| E6-S05 | Real-time checklist visibility for HR Manager | HR Manager | P0 |
| E6-S06 | Overdue task notifications | System | P1 |
| E6-S07 | Activate Soul account on start date | System | P0 |

### Epic 7 — Analytics & KPI Dashboard
**Goal:** Surface data-driven insights to optimize the recruiting process.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E7-S01 | KPI dashboard with real-time metrics | HR Manager | P0 |
| E7-S02 | Pipeline funnel report | HR Manager | P0 |
| E7-S03 | Candidate source analysis | HR Manager | P0 |
| E7-S04 | Recruiter performance report | HR Director | P1 |
| E7-S05 | D&I metrics (optional, anonymous) | HR Director | P2 |
| E7-S06 | Scheduled report emails | HR Director | P2 |
| E7-S07 | Export reports to PDF/CSV | All | P1 |

### Epic 8 — Administration & Configuration
**Goal:** Give HR Admins full control over the workspace setup.

| Story ID | Title | Role | Priority |
|----------|-------|------|----------|
| E8-S01 | Configure pipeline stages per position/globally | Admin | P0 |
| E8-S02 | Configure approval chains | Admin | P0 |
| E8-S03 | Manage email templates | Admin | P0 |
| E8-S04 | Role and permission assignment | Admin | P0 |
| E8-S05 | Data import and export | Admin | P1 |
| E8-S06 | Audit log view and export | Admin | P0 |
| E8-S07 | Integration settings (calendar, email, Slack) | Admin | P1 |
| E8-S08 | Notification settings (global and per-user) | Admin / User | P1 |
| E8-S09 | Offer letter template editor | Admin | P1 |

---

## 16. Acceptance Criteria

### AC-01: Hiring Request Created and Approved
- Given a Department Manager with a vacant position
- When they submit a hiring request with all required fields
- Then the request enters the configured approval chain
- And the position status in Org Workspace does NOT change yet
- When all approvers have approved
- Then the position status changes to "Hiring" in real time
- And the position appears in the Talent Acquisition Open Positions board

### AC-02: Candidate Moved Through Full Pipeline
- Given an active position in "Hiring" status
- When a recruiter adds a candidate and moves them through screening → interview stages → offer → hired
- Then each stage move is logged with timestamp and user
- And when the candidate reaches "hired" status
- Then the position status changes to "Filled" in the Org Workspace
- And pre-onboarding tasks are auto-created

### AC-03: Blind Evaluation
- Given an interview panel of 3 interviewers
- When Interviewer A submits their evaluation
- Then Interviewers B and C cannot see A's evaluation until they have submitted their own
- When all 3 have submitted
- Then the HR Manager sees all three evaluations with aggregate scores

### AC-04: Offer Acceptance → Position Filled
- Given a candidate with an accepted offer
- When the candidate digitally signs the offer letter in the candidate portal
- Then the offer status updates to "accepted" immediately
- And the recruiter and HR Manager are notified within 30 seconds
- And the candidate moves to "hired" stage automatically
- And the position status in Org Workspace changes to "Filled"

### AC-05: Role-Based Data Access
- Given a Recruiter assigned to Position A
- When they navigate to the pipeline for Position B
- Then they receive a "You don't have access to this position" message
- And cannot view, add, or move candidates for Position B

### AC-06: GDPR Deletion
- Given a disqualified candidate who requests data deletion
- When an HR Manager triggers "Delete Candidate" from the profile
- Then all personal data (name, email, resume, evaluations) is permanently deleted
- And an anonymized record is retained for analytics (no PII)
- And the deletion is logged in the audit trail with timestamp and user

---

## 17. Open Questions & Decisions

| # | Question | Owner | Target Date | Status |
|---|----------|-------|-------------|--------|
| OQ-01 | Should v1 include a candidate-facing public job board, or is internal pipeline management sufficient? | Product | TBD | Open |
| OQ-02 | What is the maximum number of custom pipeline stages per position? | Product | TBD | Open |
| OQ-03 | Should evaluation criteria be locked per position at creation, or editable throughout? | HR Lead | TBD | Open |
| OQ-04 | How do we handle candidates who apply for multiple positions simultaneously within Soul? | Product | TBD | Open |
| OQ-05 | What e-signature provider will be used for offer letters (DocuSign, HelloSign, built-in)? | Engineering | TBD | Open |
| OQ-06 | Is AI screening opt-in per position or on by default (configurable by Admin)? | Product | TBD | Open |
| OQ-07 | Should the pre-onboarding portal require a password or is a time-limited link sufficient for v1? | Security | TBD | Open |
| OQ-08 | What is the data retention period for disqualified candidates before auto-purge? | Legal | TBD | Open |
| OQ-09 | Will salary ranges be synced from a compensation tool or manually entered in Soul? | HR Lead | TBD | Open |
| OQ-10 | Should Recruiters have the ability to create offer drafts, or only HR Managers? | HR Lead | TBD | Open |

---

*End of Document — Soul HCM Talent Acquisition PRD v2.0*
