import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Building2, Users, Briefcase, BarChart3, Settings2,
  Search, Bell, Sparkles, Plus, X,
  Edit2, UserPlus, RefreshCw, UserMinus, Eye,
  ArrowRight, Shield, Layers, Target, TrendingUp, Trash2, ChevronDown
} from "lucide-react";
import { Toaster, toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type PositionStatus = "Vacant" | "Hiring" | "Filled";
type UserRole = "CEO" | "HR Manager" | "Dept Manager";
type NodeType = "ceo" | "dept" | "team" | "pos";

interface Employee { id: string; name: string; initials: string; email: string; joinDate: string; }
interface Position { id: string; title: string; level: string; status: PositionStatus; teamId: string; employee?: Employee; }
interface Team { id: string; name: string; departmentId: string; managerName: string; positions: Position[]; }
interface Department { id: string; name: string; color: string; icon: React.ElementType; managerName: string; teams: Team[]; }
interface LayoutNode { id: string; x: number; y: number; w: number; h: number; type: NodeType; data: any; parentId?: string; deptColor: string; }
interface CtxMenuState { nodeId: string; nodeType: NodeType; x: number; y: number; }

// ─── CEO ──────────────────────────────────────────────────────────────────────

const CEO_DATA = { name: "James Davidson", title: "Chief Executive Officer", initials: "JD" };

// ─── Department Data ──────────────────────────────────────────────────────────

const INITIAL_DEPTS: Department[] = [
  {
    id: "d-hr", name: "Human Resources", color: "#22C55E", icon: Users, managerName: "Lisa Thompson",
    teams: [{ id: "t-hr", name: "HR Team", departmentId: "d-hr", managerName: "Lisa Thompson",
      positions: [
        { id: "p-hr1", title: "HR Manager", level: "Senior", status: "Filled", teamId: "t-hr", employee: { id: "e1", name: "Lisa Thompson", initials: "LT", email: "lisa@soul.io", joinDate: "Jan 2021" } },
        { id: "p-hr2", title: "HR Specialist", level: "Mid", status: "Hiring", teamId: "t-hr" },
        { id: "p-hr3", title: "HR Coordinator", level: "Junior", status: "Vacant", teamId: "t-hr" },
      ]
    }]
  },
  {
    id: "d-sales", name: "Sales", color: "#3B82F6", icon: TrendingUp, managerName: "Michael Ross",
    teams: [
      { id: "t-ent", name: "Enterprise", departmentId: "d-sales", managerName: "Michael Ross",
        positions: [
          { id: "p-s1", title: "Enterprise AE", level: "Senior", status: "Filled", teamId: "t-ent", employee: { id: "e2", name: "Michael Ross", initials: "MR", email: "michael@soul.io", joinDate: "Mar 2020" } },
          { id: "p-s2", title: "Sales Engineer", level: "Mid", status: "Hiring", teamId: "t-ent" },
        ]
      },
      { id: "t-smb", name: "SMB", departmentId: "d-sales", managerName: "Diana Chen",
        positions: [
          { id: "p-s3", title: "SMB Account Exec", level: "Mid", status: "Filled", teamId: "t-smb", employee: { id: "e3", name: "Diana Chen", initials: "DC", email: "diana@soul.io", joinDate: "Jul 2022" } },
          { id: "p-s4", title: "Sales Coordinator", level: "Junior", status: "Vacant", teamId: "t-smb" },
        ]
      }
    ]
  },
  {
    id: "d-mkt", name: "Marketing", color: "#F59E0B", icon: BarChart3, managerName: "Sarah Kim",
    teams: [{ id: "t-mkt", name: "Marketing", departmentId: "d-mkt", managerName: "Sarah Kim",
      positions: [
        { id: "p-m1", title: "Marketing Director", level: "Director", status: "Filled", teamId: "t-mkt", employee: { id: "e4", name: "Sarah Kim", initials: "SK", email: "sarah@soul.io", joinDate: "May 2021" } },
        { id: "p-m2", title: "Content Strategist", level: "Mid", status: "Vacant", teamId: "t-mkt" },
        { id: "p-m3", title: "Growth Analyst", level: "Junior", status: "Hiring", teamId: "t-mkt" },
      ]
    }]
  },
  {
    id: "d-fin", name: "Finance", color: "#8B5CF6", icon: Briefcase, managerName: "Robert Lee",
    teams: [{ id: "t-fin", name: "Finance Team", departmentId: "d-fin", managerName: "Robert Lee",
      positions: [
        { id: "p-f1", title: "CFO", level: "C-Level", status: "Filled", teamId: "t-fin", employee: { id: "e5", name: "Robert Lee", initials: "RL", email: "robert@soul.io", joinDate: "Feb 2019" } },
        { id: "p-f2", title: "Financial Analyst", level: "Mid", status: "Filled", teamId: "t-fin", employee: { id: "e6", name: "Amy Wong", initials: "AW", email: "amy@soul.io", joinDate: "Sep 2022" } },
      ]
    }]
  },
  {
    id: "d-legal", name: "Legal", color: "#EC4899", icon: Shield, managerName: "Christine Park",
    teams: [{ id: "t-legal", name: "Legal Team", departmentId: "d-legal", managerName: "Christine Park",
      positions: [
        { id: "p-l1", title: "General Counsel", level: "Director", status: "Filled", teamId: "t-legal", employee: { id: "e7", name: "Christine Park", initials: "CP", email: "christine@soul.io", joinDate: "Nov 2020" } },
        { id: "p-l2", title: "Legal Associate", level: "Mid", status: "Vacant", teamId: "t-legal" },
      ]
    }]
  },
  {
    id: "d-ops", name: "Operations", color: "#06B6D4", icon: Settings2, managerName: "Tom Bennett",
    teams: [{ id: "t-ops", name: "Operations", departmentId: "d-ops", managerName: "Tom Bennett",
      positions: [
        { id: "p-o1", title: "COO", level: "C-Level", status: "Filled", teamId: "t-ops", employee: { id: "e8", name: "Tom Bennett", initials: "TB", email: "tom@soul.io", joinDate: "Jan 2020" } },
        { id: "p-o2", title: "Ops Manager", level: "Senior", status: "Hiring", teamId: "t-ops" },
      ]
    }]
  },
  {
    id: "d-prod", name: "Product", color: "#A855F7", icon: Target, managerName: "Maria Garcia",
    teams: [{ id: "t-prod", name: "Product Team", departmentId: "d-prod", managerName: "Maria Garcia",
      positions: [
        { id: "p-p1", title: "VP Product", level: "VP", status: "Filled", teamId: "t-prod", employee: { id: "e9", name: "Maria Garcia", initials: "MG", email: "maria@soul.io", joinDate: "Jul 2021" } },
        { id: "p-p2", title: "Product Manager", level: "Senior", status: "Filled", teamId: "t-prod", employee: { id: "e10", name: "Tom Wilson", initials: "TW", email: "tom.w@soul.io", joinDate: "Apr 2022" } },
        { id: "p-p3", title: "Product Analyst", level: "Junior", status: "Vacant", teamId: "t-prod" },
      ]
    }]
  },
  {
    id: "d-eng", name: "Engineering", color: "#60A5FA", icon: Building2, managerName: "Alex Chen",
    teams: [
      { id: "t-fe", name: "Frontend", departmentId: "d-eng", managerName: "Sarah Johnson",
        positions: [
          { id: "p-fe1", title: "Frontend Lead", level: "Senior", status: "Filled", teamId: "t-fe", employee: { id: "e11", name: "Sarah Johnson", initials: "SJ", email: "sarah.j@soul.io", joinDate: "Mar 2022" } },
          { id: "p-fe2", title: "Frontend Dev", level: "Mid", status: "Hiring", teamId: "t-fe" },
          { id: "p-fe3", title: "Junior Dev", level: "Junior", status: "Vacant", teamId: "t-fe" },
        ]
      },
      { id: "t-be", name: "Backend", departmentId: "d-eng", managerName: "Alex Chen",
        positions: [
          { id: "p-be1", title: "Backend Lead", level: "Senior", status: "Filled", teamId: "t-be", employee: { id: "e12", name: "Alex Chen", initials: "AC", email: "alex@soul.io", joinDate: "Jun 2021" } },
          { id: "p-be2", title: "Backend Dev", level: "Mid", status: "Vacant", teamId: "t-be" },
        ]
      },
      { id: "t-do", name: "DevOps", departmentId: "d-eng", managerName: "Marcus Lee",
        positions: [
          { id: "p-do1", title: "DevOps Engineer", level: "Senior", status: "Filled", teamId: "t-do", employee: { id: "e13", name: "Marcus Lee", initials: "ML", email: "marcus@soul.io", joinDate: "Jan 2023" } },
          { id: "p-do2", title: "SRE Engineer", level: "Mid", status: "Hiring", teamId: "t-do" },
        ]
      }
    ]
  },
  {
    id: "d-cs", name: "Customer Support", color: "#F97316", icon: Users, managerName: "Emma Davis",
    teams: [{ id: "t-cs", name: "Support Team", departmentId: "d-cs", managerName: "Emma Davis",
      positions: [
        { id: "p-cs1", title: "Support Lead", level: "Senior", status: "Filled", teamId: "t-cs", employee: { id: "e14", name: "Emma Davis", initials: "ED", email: "emma@soul.io", joinDate: "Nov 2020" } },
        { id: "p-cs2", title: "Support Specialist", level: "Mid", status: "Filled", teamId: "t-cs", employee: { id: "e15", name: "Jake Wilson", initials: "JW", email: "jake@soul.io", joinDate: "Feb 2023" } },
        { id: "p-cs3", title: "Support Agent", level: "Junior", status: "Hiring", teamId: "t-cs" },
      ]
    }]
  },
];

// ─── Layout Constants ─────────────────────────────────────────────────────────

const CEO_W = 284; const CEO_H = 118;
const DEPT_W = 220; const DEPT_H = 110; // extra height for collapse strip
const TEAM_W = 178; const TEAM_H = 80;
const POS_W  = 160; const POS_H  = 88;

const GAP_PH    = 14;
const GAP_TH    = 26;
const GAP_DH    = 52;
const GAP_CEO_D = 82;
const GAP_DT    = 72;
const GAP_TP    = 60;

const CEO_Y  = 56;
const DEPT_Y = CEO_Y + CEO_H + GAP_CEO_D;
const TEAM_Y = DEPT_Y + DEPT_H + GAP_DT;
const POS_Y  = TEAM_Y + TEAM_H + GAP_TP;

// ─── Layout Builder ───────────────────────────────────────────────────────────
// When a department is in `collapsed`, its subtree width = DEPT_W only;
// team and position nodes are omitted so they exit via AnimatePresence.

function buildLayout(depts: Department[], role: UserRole, collapsed: Set<string>) {
  const visible = role === "Dept Manager" ? depts.filter(d => d.id === "d-eng") : depts;
  const nodes: LayoutNode[] = [];
  const edges: { from: string; to: string; color: string }[] = [];
  let gx = 0;

  for (const dept of visible) {
    const isCollapsed = collapsed.has(dept.id);

    if (isCollapsed) {
      // Dept occupies its own width only; children are hidden
      nodes.push({ id: dept.id, x: gx, y: DEPT_Y, w: DEPT_W, h: DEPT_H, type: "dept", data: dept, deptColor: dept.color });
      gx += DEPT_W + GAP_DH;
    } else {
      // Compute subtree width from children
      const teamSubWidths = dept.teams.map(team => {
        const pw = team.positions.length > 0
          ? team.positions.length * POS_W + (team.positions.length - 1) * GAP_PH
          : TEAM_W;
        return Math.max(TEAM_W, pw);
      });
      const deptSubW = Math.max(DEPT_W, teamSubWidths.reduce((a, b) => a + b, 0) + Math.max(0, dept.teams.length - 1) * GAP_TH);

      nodes.push({ id: dept.id, x: gx + deptSubW / 2 - DEPT_W / 2, y: DEPT_Y, w: DEPT_W, h: DEPT_H, type: "dept", data: dept, deptColor: dept.color });

      let tx = gx;
      dept.teams.forEach((team, ti) => {
        const tsw = teamSubWidths[ti];
        const posSubW = team.positions.length > 0 ? team.positions.length * POS_W + (team.positions.length - 1) * GAP_PH : 0;
        nodes.push({ id: team.id, x: tx + tsw / 2 - TEAM_W / 2, y: TEAM_Y, w: TEAM_W, h: TEAM_H, type: "team", data: team, parentId: dept.id, deptColor: dept.color });
        edges.push({ from: dept.id, to: team.id, color: dept.color });
        const psx = tx + tsw / 2 - posSubW / 2;
        team.positions.forEach((pos, pi) => {
          nodes.push({ id: pos.id, x: psx + pi * (POS_W + GAP_PH), y: POS_Y, w: POS_W, h: POS_H, type: "pos", data: pos, parentId: team.id, deptColor: dept.color });
          edges.push({ from: team.id, to: pos.id, color: dept.color });
        });
        tx += tsw + GAP_TH;
      });

      gx += deptSubW + GAP_DH;
    }
  }

  const totalW = Math.max(gx - GAP_DH, CEO_W);
  nodes.unshift({ id: "ceo", x: totalW / 2 - CEO_W / 2, y: CEO_Y, w: CEO_W, h: CEO_H, type: "ceo", data: CEO_DATA, deptColor: "#8B5CF6" });
  visible.forEach(dept => {
    if (nodes.find(n => n.id === dept.id)) edges.push({ from: "ceo", to: dept.id, color: dept.color });
  });

  return { nodes, edges };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const AVATAR_PALETTE = ["#3B82F6", "#8B5CF6", "#22C55E", "#F59E0B", "#EC4899", "#06B6D4", "#F97316", "#A855F7"];
const avatarColor = (s: string) => AVATAR_PALETTE[((s.charCodeAt(0) || 0) + (s.charCodeAt(1) || 0)) % AVATAR_PALETTE.length];

const STATUS_CFG = {
  Vacant: { color: "#F59E0B", label: "Vacant" },
  Hiring: { color: "#60A5FA", label: "Hiring" },
  Filled: { color: "#22C55E", label: "Filled" },
};

const WORKSPACES = [
  { id: "org",       icon: Building2, label: "Organization"       },
  { id: "talent",    icon: UserPlus,  label: "Talent Acquisition"  },
  { id: "ops",       icon: Briefcase, label: "Operations"          },
  { id: "analytics", icon: BarChart3, label: "Analytics"           },
  { id: "platform",  icon: Settings2, label: "Platform"            },
];

// ─── Talent Acquisition Workspace ─────────────────────────────────────────────

// ── TA Data Types ─────────────────────────────────────────────────────────────

interface TAHiringRequest {
  id: string; positionTitle: string; department: string; team: string;
  priority: "critical" | "high" | "medium" | "low";
  hiringReason: string; hiringManager: string; budget: string;
  approvalStatus: "pending" | "partial" | "approved" | "rejected";
  approvers: { name: string; status: "pending" | "approved" | "rejected" }[];
  createdAt: string; advanced?: boolean;
}
interface TAOpenPosition {
  id: string; requestId: string; positionTitle: string; department: string;
  employmentType: string; location: string; jdCompletion: number;
  publicationStatus: "draft" | "published" | "paused";
  channels: string[]; applicantsCount: number; advanced?: boolean;
}
interface TACandidate {
  id: string; name: string; initials: string; aiScore: number;
  resumeSummary: string; experience: string; skills: string[];
  strengths: string[]; risks: string[];
  stage: "applied" | "screening" | "interview" | "offer" | "rejected";
  advancedToInterview?: boolean;
}
interface TACandidatePipeline {
  id: string; positionId: string; positionTitle: string; department: string;
  candidates: TACandidate[];
}
interface TAInterview {
  id: string; candidateId: string; candidateName: string; positionTitle: string;
  round: number; type: "phone" | "video" | "onsite" | "technical" | "panel";
  date: string; time: string; interviewer: string; meetingLink: string;
  evaluationStatus: "pending" | "submitted" | "no_show"; advanced?: boolean;
}
interface TAOffer {
  id: string; candidateName: string; positionTitle: string; department: string;
  offerStatus: "draft" | "sent" | "accepted" | "signed"; salary: string;
  contractStatus: "pending" | "signed";
  documents: { name: string; done: boolean }[];
  accountsCreated: boolean; workspaceAccess: boolean;
  payrollSetup: boolean; onboardingProgress: number;
}

// ── TA Initial Data ───────────────────────────────────────────────────────────

const INIT_HIRING_REQUESTS: TAHiringRequest[] = [
  {
    id: "hr1", positionTitle: "Backend Lead", department: "Engineering", team: "Backend",
    priority: "critical", hiringReason: "Team expansion — backend at capacity",
    hiringManager: "Alex Chen", budget: "$120k – $150k / yr", approvalStatus: "partial",
    approvers: [{ name: "Alex Chen", status: "approved" }, { name: "Maria Garcia", status: "pending" }, { name: "James Davidson", status: "pending" }],
    createdAt: "2026-07-01",
  },
  {
    id: "hr2", positionTitle: "HR Specialist", department: "Human Resources", team: "HR Team",
    priority: "medium", hiringReason: "Backfill — previous employee resigned",
    hiringManager: "Lisa Thompson", budget: "$70k – $85k / yr", approvalStatus: "pending",
    approvers: [{ name: "Lisa Thompson", status: "pending" }, { name: "James Davidson", status: "pending" }],
    createdAt: "2026-07-10",
  },
  {
    id: "hr3", positionTitle: "Growth Analyst", department: "Marketing", team: "Marketing",
    priority: "low", hiringReason: "New role — analytics capability gap",
    hiringManager: "Sarah Kim", budget: "$65k – $80k / yr", approvalStatus: "rejected",
    approvers: [{ name: "Sarah Kim", status: "approved" }, { name: "Robert Lee", status: "rejected" }],
    createdAt: "2026-07-05",
  },
];

const INIT_OPEN_POSITIONS: TAOpenPosition[] = [
  { id: "op1", requestId: "req-old-1", positionTitle: "Frontend Developer", department: "Engineering", employmentType: "Full-time", location: "Remote", jdCompletion: 100, publicationStatus: "published", channels: ["LinkedIn", "Indeed", "Internal"], applicantsCount: 22 },
  { id: "op2", requestId: "req-old-2", positionTitle: "Sales AE (Enterprise)", department: "Sales", employmentType: "Full-time", location: "New York, NY", jdCompletion: 75, publicationStatus: "draft", channels: ["LinkedIn"], applicantsCount: 0 },
  { id: "op3", requestId: "req-old-3", positionTitle: "DevOps Engineer", department: "Engineering", employmentType: "Full-time", location: "Hybrid", jdCompletion: 100, publicationStatus: "published", channels: ["LinkedIn", "Internal"], applicantsCount: 9 },
];

const INIT_PIPELINES: TACandidatePipeline[] = [
  {
    id: "pl1", positionId: "op1", positionTitle: "Frontend Developer", department: "Engineering",
    candidates: [
      { id: "c1", name: "Jane Cooper", initials: "JC", aiScore: 92, resumeSummary: "5 years React/TypeScript, led frontend team at Stripe.", experience: "5 yrs", skills: ["React", "TypeScript", "CSS", "GraphQL"], strengths: ["Strong portfolio", "Leadership exp", "Great communicator"], risks: ["Salary expectations above budget"], stage: "interview" },
      { id: "c2", name: "Marcus Webb", initials: "MW", aiScore: 78, resumeSummary: "3 years Vue/React, strong open source contributions.", experience: "3 yrs", skills: ["Vue", "React", "Node.js"], strengths: ["Active OSS contributor", "Fast learner"], risks: ["No leadership exp", "Junior level"], stage: "screening" },
      { id: "c3", name: "Aisha Patel", initials: "AP", aiScore: 85, resumeSummary: "4 years fintech frontend, specializing in performance.", experience: "4 yrs", skills: ["React", "Performance", "WebGL", "Testing"], strengths: ["Domain expertise (fintech)", "Perf optimization"], risks: ["Limited design systems exp"], stage: "screening" },
    ],
  },
  {
    id: "pl2", positionId: "op3", positionTitle: "DevOps Engineer", department: "Engineering",
    candidates: [
      { id: "c4", name: "Tom Nguyen", initials: "TN", aiScore: 88, resumeSummary: "6 years DevOps/SRE, AWS certified, 50M+ user infra.", experience: "6 yrs", skills: ["Kubernetes", "AWS", "Terraform", "CI/CD"], strengths: ["Scale experience", "Certified", "SRE background"], risks: ["2-month notice period"], stage: "interview" },
    ],
  },
];

const INIT_INTERVIEWS: TAInterview[] = [
  { id: "iv1", candidateId: "c1", candidateName: "Jane Cooper", positionTitle: "Frontend Developer", round: 2, type: "technical", date: "2026-07-18", time: "14:00", interviewer: "Sarah Johnson", meetingLink: "meet.google.com/abc-def", evaluationStatus: "pending" },
  { id: "iv2", candidateId: "c4", candidateName: "Tom Nguyen", positionTitle: "DevOps Engineer", round: 1, type: "phone", date: "2026-07-16", time: "10:30", interviewer: "Marcus Lee", meetingLink: "zoom.us/j/123456", evaluationStatus: "submitted" },
];

const INIT_OFFERS: TAOffer[] = [
  {
    id: "of1", candidateName: "Diana Chen", positionTitle: "SMB Account Executive", department: "Sales",
    offerStatus: "accepted", salary: "$85,000 / year", contractStatus: "signed",
    documents: [{ name: "Offer Letter", done: true }, { name: "NDA", done: true }, { name: "Tax Forms", done: false }, { name: "Direct Deposit", done: false }],
    accountsCreated: true, workspaceAccess: false, payrollSetup: false, onboardingProgress: 45,
  },
];

const PRIORITY_CFG = {
  critical: { color: "#EF4444", label: "Critical" },
  high:     { color: "#F97316", label: "High"     },
  medium:   { color: "#F59E0B", label: "Medium"   },
  low:      { color: "#6B7280", label: "Low"       },
};

// ── TA Sub-components ─────────────────────────────────────────────────────────

function PipelineColumn({ title, subtitle, count, accent, onAdd, children }: { title: string; subtitle: string; count: number; accent: string; onAdd?: () => void; children: React.ReactNode }) {
  return (
    <div style={{ width: 312, flexShrink: 0, height: "100%", display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.018)", borderRight: "1px solid rgba(255,255,255,0.045)" }}>
      <div style={{ padding: "14px 14px 10px", borderBottom: "1px solid rgba(255,255,255,0.055)", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
          <div style={{ width: 8, height: 8, borderRadius: 2, background: accent, flexShrink: 0 }} />
          <span style={{ fontSize: 11.5, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.01em", flex: 1 }}>{title}</span>
          <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 6, background: `${accent}22`, color: accent }}>{count}</span>
        </div>
        <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.32)", paddingLeft: 16, marginBottom: onAdd ? 8 : 0 }}>{subtitle}</div>
        {onAdd && (
          <button onClick={onAdd} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "6px 0", borderRadius: 8, border: `1px dashed ${accent}40`, background: `${accent}0a`, cursor: "pointer", fontSize: 11, fontWeight: 600, color: accent, fontFamily: "inherit" }}>
            <Plus size={11} strokeWidth={2.5} /> Add
          </button>
        )}
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "10px 10px", display: "flex", flexDirection: "column", gap: 8 }}>
        {children}
      </div>
    </div>
  );
}

function TACard({ onClick, accentColor, children }: { onClick: () => void; accentColor: string; children: React.ReactNode }) {
  return (
    <div
      onClick={onClick}
      style={{ background: "rgba(255,255,255,0.042)", border: "1px solid rgba(255,255,255,0.07)", borderLeft: `3px solid ${accentColor}`, borderRadius: 12, padding: "12px 12px 10px", cursor: "pointer", transition: "background 0.14s, transform 0.14s" }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.072)"; el.style.transform = "translateY(-1px)"; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.042)"; el.style.transform = "translateY(0)"; }}
    >
      {children}
    </div>
  );
}

function ApprovalPips({ approvers }: { approvers: TAHiringRequest["approvers"] }) {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
      {approvers.map((a, i) => (
        <div key={i} title={`${a.name}: ${a.status}`} style={{ width: 18, height: 18, borderRadius: "50%", fontSize: 8, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", background: a.status === "approved" ? "#22C55E22" : a.status === "rejected" ? "#EF444422" : "rgba(255,255,255,0.08)", border: `1.5px solid ${a.status === "approved" ? "#22C55E" : a.status === "rejected" ? "#EF4444" : "rgba(255,255,255,0.2)"}`, color: a.status === "approved" ? "#22C55E" : a.status === "rejected" ? "#EF4444" : "rgba(255,255,255,0.36)" }}>
          {a.name.charAt(0)}
        </div>
      ))}
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 85 ? "#22C55E" : score >= 70 ? "#F59E0B" : "#EF4444";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ flex: 1, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.6s cubic-bezier(0.22,1,0.36,1)" }} />
      </div>
      <span style={{ fontSize: 11, fontWeight: 800, color, minWidth: 28, textAlign: "right" }}>{score}</span>
    </div>
  );
}

function OnboardingProgress({ pct }: { pct: number }) {
  const color = pct >= 80 ? "#22C55E" : pct >= 40 ? "#F59E0B" : "#3B82F6";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.4)" }}>Onboarding</span>
        <span style={{ fontSize: 10, fontWeight: 800, color }}>{pct}%</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: `linear-gradient(90deg, ${color}88, ${color})`, borderRadius: 3, transition: "width 0.6s cubic-bezier(0.22,1,0.36,1)" }} />
      </div>
    </div>
  );
}

function QuickAction({ label, color, onClick }: { label: string; color: string; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button onClick={e => { e.stopPropagation(); onClick(e); }} style={{ fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 6, border: `1px solid ${color}40`, background: `${color}14`, color, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
      {label}
    </button>
  );
}

// ── Detail Panel ──────────────────────────────────────────────────────────────

function TADetailPanel({ type, id, data, onClose, onAction }: { type: string; id: string; data: any; onClose: () => void; onAction: (action: string, id: string, sub?: string) => void }) {
  const headerColor = type === "request" ? "#8B5CF6" : type === "position" ? "#3B82F6" : type === "pipeline" ? "#06B6D4" : type === "interview" ? "#F59E0B" : "#22C55E";

  return (
    <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 480, background: "#0E1420", borderLeft: "1px solid rgba(255,255,255,0.08)", zIndex: 300, display: "flex", flexDirection: "column", boxShadow: "-12px 0 48px rgba(0,0,0,0.5)" }}>
      {/* Header */}
      <div style={{ padding: "16px 20px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", borderLeft: `4px solid ${headerColor}`, display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: headerColor, letterSpacing: "0.06em", marginBottom: 4, textTransform: "uppercase" }}>{type.replace("pipeline", "Candidate Pipeline")}</div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.02em" }}>{data?.positionTitle ?? data?.candidateName ?? data?.name ?? "Detail"}</div>
          {data?.department && <div style={{ fontSize: 11, color: "rgba(255,255,255,0.38)", marginTop: 2 }}>{data.department}</div>}
        </div>
        <button onClick={onClose} style={{ padding: 6, borderRadius: 8, border: "none", background: "rgba(255,255,255,0.06)", cursor: "pointer", color: "rgba(255,255,255,0.5)", display: "flex" }}>
          <X size={14} />
        </button>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── HIRING REQUEST DETAIL ── */}
        {type === "request" && data && (() => {
          const req = data as TAHiringRequest;
          const pc = PRIORITY_CFG[req.priority];
          return (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[["Priority", <span style={{ color: pc.color, fontWeight: 800 }}>{pc.label}</span>], ["Manager", req.hiringManager], ["Budget", req.budget], ["Created", req.createdAt], ["Team", req.team], ["Status", req.approvalStatus.toUpperCase()]].map(([label, val], i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 4 }}>{label as string}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#F8FAFC" }}>{val as React.ReactNode}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 6 }}>HIRING REASON</div>
                <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.82)", lineHeight: 1.55 }}>{req.hiringReason}</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 10 }}>APPROVAL CHAIN</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {req.approvers.map((a, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", background: a.status === "approved" ? "#22C55E22" : a.status === "rejected" ? "#EF444422" : "rgba(255,255,255,0.06)", border: `2px solid ${a.status === "approved" ? "#22C55E" : a.status === "rejected" ? "#EF4444" : "rgba(255,255,255,0.15)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: a.status === "approved" ? "#22C55E" : a.status === "rejected" ? "#EF4444" : "rgba(255,255,255,0.4)" }}>{a.name.charAt(0)}</div>
                      <span style={{ flex: 1, fontSize: 12, color: "#F8FAFC" }}>{a.name}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, color: a.status === "approved" ? "#22C55E" : a.status === "rejected" ? "#EF4444" : "rgba(255,255,255,0.36)", textTransform: "uppercase" }}>{a.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              {req.approvalStatus !== "approved" && req.approvalStatus !== "rejected" && (
                <button onClick={() => onAction("approve", req.id)} style={{ padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #22C55E, #16A34A)", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
                  Approve &amp; Push to Open Positions →
                </button>
              )}
            </>
          );
        })()}

        {/* ── OPEN POSITION DETAIL ── */}
        {type === "position" && data && (() => {
          const pos = data as TAOpenPosition;
          const pubColor = pos.publicationStatus === "published" ? "#22C55E" : pos.publicationStatus === "paused" ? "#F59E0B" : "#6B7280";
          return (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[["Employment", pos.employmentType], ["Location", pos.location], ["Applicants", String(pos.applicantsCount)], ["Status", pos.publicationStatus.toUpperCase()]].map(([label, val], i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#F8FAFC" }}>{val}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)" }}>JD COMPLETION</div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: pos.jdCompletion === 100 ? "#22C55E" : "#F59E0B" }}>{pos.jdCompletion}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,0.08)" }}>
                  <div style={{ width: `${pos.jdCompletion}%`, height: "100%", background: pos.jdCompletion === 100 ? "#22C55E" : "#F59E0B", borderRadius: 3 }} />
                </div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 8 }}>PUBLISHING CHANNELS</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {["LinkedIn", "Indeed", "Internal", "Glassdoor"].map(ch => (
                    <div key={ch} style={{ padding: "3px 10px", borderRadius: 6, border: `1px solid ${pos.channels.includes(ch) ? "#3B82F6" : "rgba(255,255,255,0.12)"}`, background: pos.channels.includes(ch) ? "rgba(59,130,246,0.12)" : "transparent", fontSize: 10.5, fontWeight: 600, color: pos.channels.includes(ch) ? "#3B82F6" : "rgba(255,255,255,0.32)" }}>{ch}</div>
                  ))}
                </div>
              </div>
              {pos.publicationStatus !== "published" && pos.jdCompletion === 100 && (
                <button onClick={() => onAction("publish", pos.id)} style={{ padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #3B82F6, #6366F1)", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
                  Publish &amp; Open Candidate Pipeline →
                </button>
              )}
            </>
          );
        })()}

        {/* ── CANDIDATE PIPELINE DETAIL ── */}
        {type === "pipeline" && data && (() => {
          const pl = data as TACandidatePipeline;
          return (
            <>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.36)", marginBottom: -6 }}>{pl.candidates.length} candidates — click to expand</div>
              {pl.candidates.map(c => (
                <div key={c.id} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: "12px 14px", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(6,182,212,0.18)", border: "2px solid rgba(6,182,212,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: "#06B6D4", flexShrink: 0 }}>{c.initials}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#F8FAFC" }}>{c.name}</div>
                      <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)" }}>{c.experience} · {c.stage}</div>
                    </div>
                  </div>
                  <ScoreBar score={c.aiScore} />
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.55)", marginTop: 8, lineHeight: 1.5 }}>{c.resumeSummary}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
                    {c.skills.map(s => <span key={s} style={{ fontSize: 9.5, padding: "2px 7px", borderRadius: 5, background: "rgba(6,182,212,0.1)", border: "1px solid rgba(6,182,212,0.2)", color: "#06B6D4" }}>{s}</span>)}
                  </div>
                  <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 9, color: "#22C55E", fontWeight: 700, marginBottom: 3 }}>STRENGTHS</div>
                      {c.strengths.map((s, i) => <div key={i} style={{ fontSize: 10.5, color: "rgba(255,255,255,0.6)", marginBottom: 2 }}>· {s}</div>)}
                    </div>
                    <div>
                      <div style={{ fontSize: 9, color: "#F59E0B", fontWeight: 700, marginBottom: 3 }}>RISKS</div>
                      {c.risks.map((r, i) => <div key={i} style={{ fontSize: 10.5, color: "rgba(255,255,255,0.6)", marginBottom: 2 }}>· {r}</div>)}
                    </div>
                  </div>
                  {!c.advancedToInterview && c.stage !== "rejected" && (
                    <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                      <button onClick={() => onAction("toInterview", pl.id, c.id)} style={{ flex: 1, padding: "7px", borderRadius: 8, border: "none", background: "linear-gradient(135deg, #06B6D4, #3B82F6)", color: "#fff", fontSize: 11, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>Schedule Interview →</button>
                      <button onClick={() => toast.info("Candidate rejected")} style={{ padding: "7px 12px", borderRadius: 8, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.1)", color: "#EF4444", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Reject</button>
                    </div>
                  )}
                  {c.advancedToInterview && <div style={{ marginTop: 8, fontSize: 10, fontWeight: 700, color: "#F59E0B", padding: "4px 8px", background: "rgba(245,158,11,0.1)", borderRadius: 6 }}>✓ Advanced to Interviews</div>}
                </div>
              ))}
            </>
          );
        })()}

        {/* ── INTERVIEW DETAIL ── */}
        {type === "interview" && data && (() => {
          const iv = data as TAInterview;
          const evalColor = iv.evaluationStatus === "submitted" ? "#22C55E" : iv.evaluationStatus === "no_show" ? "#EF4444" : "#F59E0B";
          const typeLabels: Record<string, string> = { phone: "Phone Screen", video: "Video Call", onsite: "On-site", technical: "Technical", panel: "Panel" };
          return (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[["Round", `Round ${iv.round}`], ["Type", typeLabels[iv.type] ?? iv.type], ["Date", iv.date], ["Time", iv.time], ["Interviewer", iv.interviewer], ["Evaluation", iv.evaluationStatus.toUpperCase()]].map(([label, val], i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: label === "Evaluation" ? evalColor : "#F8FAFC" }}>{val}</div>
                  </div>
                ))}
              </div>
              {iv.meetingLink && (
                <div style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "center", gap: 8 }}>
                  <Target size={13} color="#3B82F6" />
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", flex: 1 }}>{iv.meetingLink}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#3B82F6" }}>Join</span>
                </div>
              )}
              {!iv.advanced && iv.evaluationStatus === "submitted" && (
                <button onClick={() => onAction("toOffer", iv.id)} style={{ padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #22C55E, #16A34A)", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
                  Make Offer &amp; Move to Onboarding →
                </button>
              )}
              {iv.evaluationStatus === "pending" && (
                <button onClick={() => { onAction("submitEval", iv.id); }} style={{ padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #F59E0B, #D97706)", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
                  Submit Evaluation
                </button>
              )}
            </>
          );
        })()}

        {/* ── OFFER & ONBOARDING DETAIL ── */}
        {type === "offer" && data && (() => {
          const of = data as TAOffer;
          const offerColor = of.offerStatus === "signed" ? "#22C55E" : of.offerStatus === "accepted" ? "#3B82F6" : of.offerStatus === "sent" ? "#F59E0B" : "#6B7280";
          return (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[["Offer Status", of.offerStatus.toUpperCase()], ["Salary", of.salary], ["Contract", of.contractStatus.toUpperCase()], ["Department", of.department]].map(([label, val], i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 4 }}>{label}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: label === "Offer Status" ? offerColor : "#F8FAFC" }}>{val}</div>
                  </div>
                ))}
              </div>
              <OnboardingProgress pct={of.onboardingProgress} />
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 10 }}>DOCUMENTS</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {of.documents.map((doc, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${doc.done ? "#22C55E" : "rgba(255,255,255,0.2)"}`, background: doc.done ? "#22C55E22" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: doc.done ? "#22C55E" : "transparent", flexShrink: 0 }}>✓</div>
                      <span style={{ fontSize: 12, color: doc.done ? "#F8FAFC" : "rgba(255,255,255,0.45)" }}>{doc.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 10 }}>SYSTEM SETUP</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[["Accounts Created", of.accountsCreated], ["Workspace Access", of.workspaceAccess], ["Payroll Setup", of.payrollSetup]].map(([label, done], i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${done ? "#22C55E" : "rgba(255,255,255,0.2)"}`, background: done ? "#22C55E22" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: done ? "#22C55E" : "transparent", flexShrink: 0 }}>✓</div>
                      <span style={{ fontSize: 12, color: (done as boolean) ? "#F8FAFC" : "rgba(255,255,255,0.45)" }}>{label as string}</span>
                    </div>
                  ))}
                </div>
              </div>
              {of.onboardingProgress < 100 && (
                <button onClick={() => toast.success("Onboarding tasks updated")} style={{ padding: "10px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #A855F7, #6366F1)", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
                  Complete Onboarding Step
                </button>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}

function TalentAcquisitionWS({ depts, role }: { depts: Department[]; role: UserRole }) {
  const [hiringRequests, setHiringRequests] = useState<TAHiringRequest[]>(INIT_HIRING_REQUESTS);
  const [openPositions, setOpenPositions]   = useState<TAOpenPosition[]>(INIT_OPEN_POSITIONS);
  const [pipelines, setPipelines]           = useState<TACandidatePipeline[]>(INIT_PIPELINES);
  const [interviews, setInterviews]         = useState<TAInterview[]>(INIT_INTERVIEWS);
  const [offers, setOffers]                 = useState<TAOffer[]>(INIT_OFFERS);
  const [detail, setDetail]                 = useState<{ type: string; id: string } | null>(null);

  const handleAction = useCallback((action: string, id: string, subId?: string) => {
    if (action === "approve") {
      const req = hiringRequests.find(r => r.id === id);
      if (!req) return;
      const newPos: TAOpenPosition = {
        id: `op-${id}`, requestId: id, positionTitle: req.positionTitle,
        department: req.department, employmentType: "Full-time", location: "Remote",
        jdCompletion: 0, publicationStatus: "draft", channels: [], applicantsCount: 0,
      };
      setOpenPositions(prev => [...prev, newPos]);
      setHiringRequests(prev => prev.map(r => r.id === id ? { ...r, approvalStatus: "approved", advanced: true } : r));
      setDetail(null);
      toast.success(`${req.positionTitle} approved — pushed to Open Positions`);
    }
    else if (action === "publish") {
      const pos = openPositions.find(p => p.id === id);
      if (!pos) return;
      const newPl: TACandidatePipeline = {
        id: `pl-${id}`, positionId: id, positionTitle: pos.positionTitle, department: pos.department, candidates: [],
      };
      setPipelines(prev => [...prev, newPl]);
      setOpenPositions(prev => prev.map(p => p.id === id ? { ...p, publicationStatus: "published", advanced: true } : p));
      setDetail(null);
      toast.success(`${pos.positionTitle} published — Candidate Pipeline opened`);
    }
    else if (action === "toInterview" && subId) {
      const pl = pipelines.find(p => p.id === id);
      const candidate = pl?.candidates.find(c => c.id === subId);
      if (!pl || !candidate) return;
      const newIv: TAInterview = {
        id: `iv-${subId}`, candidateId: subId, candidateName: candidate.name,
        positionTitle: pl.positionTitle, round: 1, type: "phone",
        date: "TBD", time: "TBD", interviewer: "TBD", meetingLink: "", evaluationStatus: "pending",
      };
      setInterviews(prev => [...prev, newIv]);
      setPipelines(prev => prev.map(p => p.id === id ? { ...p, candidates: p.candidates.map(c => c.id === subId ? { ...c, stage: "interview" as const, advancedToInterview: true } : c) } : p));
      toast.success(`${candidate.name} moved to Interviews`);
    }
    else if (action === "submitEval") {
      setInterviews(prev => prev.map(i => i.id === id ? { ...i, evaluationStatus: "submitted" as const } : i));
      toast.success("Evaluation submitted");
    }
    else if (action === "toOffer") {
      const iv = interviews.find(i => i.id === id);
      if (!iv) return;
      const newOffer: TAOffer = {
        id: `of-${id}`, candidateName: iv.candidateName, positionTitle: iv.positionTitle, department: "",
        offerStatus: "draft", salary: "TBD", contractStatus: "pending",
        documents: [{ name: "Offer Letter", done: false }, { name: "NDA", done: false }, { name: "Tax Forms", done: false }],
        accountsCreated: false, workspaceAccess: false, payrollSetup: false, onboardingProgress: 0,
      };
      setOffers(prev => [...prev, newOffer]);
      setInterviews(prev => prev.map(i => i.id === id ? { ...i, advanced: true } : i));
      setDetail(null);
      toast.success(`${iv.candidateName} moved to Offer & Onboarding`);
    }
  }, [hiringRequests, openPositions, pipelines, interviews]);

  const getDetailData = () => {
    if (!detail) return null;
    if (detail.type === "request")   return hiringRequests.find(r => r.id === detail.id) ?? null;
    if (detail.type === "position")  return openPositions.find(p => p.id === detail.id) ?? null;
    if (detail.type === "pipeline")  return pipelines.find(p => p.id === detail.id) ?? null;
    if (detail.type === "interview") return interviews.find(i => i.id === detail.id) ?? null;
    if (detail.type === "offer")     return offers.find(o => o.id === detail.id) ?? null;
    return null;
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "#090D15" }}>

      {/* ── Pipeline header ────────────────────────────────────────────────── */}
      <div style={{ height: 50, borderBottom: "1px solid rgba(255,255,255,0.055)", background: "rgba(9,13,21,0.95)", backdropFilter: "blur(20px)", display: "flex", alignItems: "center", padding: "0 20px", gap: 12, flexShrink: 0, zIndex: 10 }}>
        <Layers size={15} color="#8B5CF6" strokeWidth={2} />
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.02em" }}>Talent Acquisition Pipeline</div>
          <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.32)" }}>Soul HCM · Workspace 2 · Hiring workflow</div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: 8, fontSize: 10, color: "rgba(255,255,255,0.38)" }}>
          {[["#8B5CF6", `${hiringRequests.length} Requests`], ["#3B82F6", `${openPositions.length} Open`], ["#06B6D4", `${pipelines.reduce((s, p) => s + p.candidates.length, 0)} Candidates`], ["#F59E0B", `${interviews.length} Interviews`], ["#22C55E", `${offers.length} Offers`]].map(([color, label]) => (
            <div key={label as string} style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 8px", borderRadius: 6, background: `${color}14`, border: `1px solid ${color}28` }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: color as string }} />
              <span style={{ color: color as string, fontWeight: 600 }}>{label as string}</span>
            </div>
          ))}
        </div>
        <button onClick={() => toast.success("New hiring request created")} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 9, border: "none", cursor: "pointer", background: "linear-gradient(135deg, #3B82F6, #6366F1)", color: "#fff", fontSize: 11.5, fontWeight: 700, fontFamily: "inherit" }}>
          <Plus size={12} strokeWidth={2.5} /> New Request
        </button>
      </div>

      {/* ── Kanban board ──────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: "flex", overflowX: "auto", overflowY: "hidden" }}>

        {/* COLUMN 01 — Hiring Requests */}
        <PipelineColumn title="01  Hiring Requests" subtitle="Entry: new headcount need · Exit: all approvals complete" count={hiringRequests.length} accent="#8B5CF6" onAdd={() => toast.info("New hiring request")}>
          {hiringRequests.map(req => {
            const pc = PRIORITY_CFG[req.priority];
            const approvedCount = req.approvers.filter(a => a.status === "approved").length;
            return (
              <TACard key={req.id} onClick={() => setDetail({ type: "request", id: req.id })} accentColor={req.approvalStatus === "rejected" ? "#EF4444" : req.approvalStatus === "approved" ? "#22C55E" : "#8B5CF6"}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 7, marginBottom: 8 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: pc.color, boxShadow: `0 0 6px ${pc.color}`, marginTop: 4, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F8FAFC", lineHeight: 1.3 }}>{req.positionTitle}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{req.department} · {req.team}</div>
                  </div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: `${pc.color}18`, color: pc.color, flexShrink: 0 }}>{pc.label}</div>
                </div>
                <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.5)", marginBottom: 10, lineHeight: 1.45 }}>{req.hiringReason}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)" }}>Approvals</span>
                  <span style={{ fontSize: 9.5, fontWeight: 700, color: req.approvalStatus === "rejected" ? "#EF4444" : req.approvalStatus === "approved" ? "#22C55E" : "#F8FAFC" }}>{approvedCount}/{req.approvers.length}</span>
                </div>
                <ApprovalPips approvers={req.approvers} />
                <div style={{ display: "flex", gap: 5, marginTop: 10, flexWrap: "wrap" }}>
                  <QuickAction label="Open Detail" color="#8B5CF6" onClick={() => setDetail({ type: "request", id: req.id })} />
                  {req.approvalStatus !== "approved" && req.approvalStatus !== "rejected" && <QuickAction label="Approve" color="#22C55E" onClick={() => handleAction("approve", req.id)} />}
                  <QuickAction label="Activity" color="rgba(255,255,255,0.35)" onClick={() => toast.info("Activity log")} />
                </div>
                {req.advanced && <div style={{ marginTop: 8, fontSize: 9.5, fontWeight: 700, color: "#22C55E", background: "rgba(34,197,94,0.08)", padding: "3px 7px", borderRadius: 5 }}>✓ Advanced to Open Positions</div>}
              </TACard>
            );
          })}
        </PipelineColumn>

        {/* COLUMN 02 — Open Positions */}
        <PipelineColumn title="02  Open Positions" subtitle="Entry: HR approved · Exit: JD complete + published" count={openPositions.length} accent="#3B82F6">
          {openPositions.map(pos => {
            const pubColor = pos.publicationStatus === "published" ? "#22C55E" : pos.publicationStatus === "paused" ? "#F59E0B" : "#6B7280";
            return (
              <TACard key={pos.id} onClick={() => setDetail({ type: "position", id: pos.id })} accentColor="#3B82F6">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F8FAFC" }}>{pos.positionTitle}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{pos.department} · {pos.employmentType}</div>
                  </div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: `${pubColor}14`, color: pubColor, flexShrink: 0, textTransform: "capitalize" }}>{pos.publicationStatus}</div>
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)", marginBottom: 8 }}>📍 {pos.location}</div>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)" }}>JD Completion</span>
                    <span style={{ fontSize: 9.5, fontWeight: 800, color: pos.jdCompletion === 100 ? "#22C55E" : "#F59E0B" }}>{pos.jdCompletion}%</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.08)" }}>
                    <div style={{ width: `${pos.jdCompletion}%`, height: "100%", background: pos.jdCompletion === 100 ? "#22C55E" : "#F59E0B", borderRadius: 2 }} />
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {pos.channels.map(ch => <span key={ch} style={{ fontSize: 9, padding: "1px 5px", borderRadius: 4, background: "rgba(59,130,246,0.12)", color: "#3B82F6", border: "1px solid rgba(59,130,246,0.2)" }}>{ch}</span>)}
                  </div>
                  {pos.applicantsCount > 0 && <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.55)" }}>{pos.applicantsCount} applicants</span>}
                </div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  <QuickAction label="Edit JD" color="#3B82F6" onClick={() => toast.info("Edit JD")} />
                  {pos.publicationStatus !== "published" && pos.jdCompletion === 100 && <QuickAction label="Publish" color="#22C55E" onClick={() => handleAction("publish", pos.id)} />}
                  {pos.publicationStatus === "published" && <QuickAction label="Pause" color="#F59E0B" onClick={() => toast.info("Position paused")} />}
                  <QuickAction label="View Detail" color="rgba(255,255,255,0.35)" onClick={() => setDetail({ type: "position", id: pos.id })} />
                </div>
                {pos.advanced && <div style={{ marginTop: 8, fontSize: 9.5, fontWeight: 700, color: "#22C55E", background: "rgba(34,197,94,0.08)", padding: "3px 7px", borderRadius: 5 }}>✓ Pipeline opened</div>}
              </TACard>
            );
          })}
        </PipelineColumn>

        {/* COLUMN 03 — Candidate Pipeline */}
        <PipelineColumn title="03  Candidate Pipeline" subtitle="Card = Position · Detail = candidate list with AI scores" count={pipelines.length} accent="#06B6D4">
          {pipelines.map(pl => {
            const stages = pl.candidates.reduce((acc, c) => { acc[c.stage] = (acc[c.stage] ?? 0) + 1; return acc; }, {} as Record<string, number>);
            const topScore = pl.candidates.length > 0 ? Math.max(...pl.candidates.map(c => c.aiScore)) : 0;
            return (
              <TACard key={pl.id} onClick={() => setDetail({ type: "pipeline", id: pl.id })} accentColor="#06B6D4">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F8FAFC" }}>{pl.positionTitle}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{pl.department}</div>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "#06B6D4", background: "rgba(6,182,212,0.12)", padding: "2px 8px", borderRadius: 6, flexShrink: 0 }}>{pl.candidates.length}</div>
                </div>

                {/* AI top score */}
                {pl.candidates.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)", marginBottom: 4 }}>Top AI Match Score</div>
                    <ScoreBar score={topScore} />
                  </div>
                )}

                {/* Stage distribution */}
                {pl.candidates.length > 0 && (
                  <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                    {Object.entries(stages).map(([stage, count]) => (
                      <div key={stage} style={{ fontSize: 9, padding: "2px 7px", borderRadius: 5, background: "rgba(6,182,212,0.1)", color: "#06B6D4", border: "1px solid rgba(6,182,212,0.2)", fontWeight: 700 }}>{stage} · {count}</div>
                    ))}
                  </div>
                )}

                {/* Candidate avatars */}
                {pl.candidates.length > 0 && (
                  <div style={{ display: "flex", marginBottom: 10 }}>
                    {pl.candidates.slice(0, 5).map((c, i) => (
                      <div key={c.id} style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(6,182,212,0.2)", border: "2px solid #090D15", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, color: "#06B6D4", marginLeft: i > 0 ? -8 : 0, zIndex: pl.candidates.length - i }}>{c.initials}</div>
                    ))}
                    {pl.candidates.length > 5 && <div style={{ width: 26, height: 26, borderRadius: "50%", background: "rgba(255,255,255,0.06)", border: "2px solid #090D15", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.4)", marginLeft: -8 }}>+{pl.candidates.length - 5}</div>}
                  </div>
                )}

                {pl.candidates.length === 0 && (
                  <div style={{ padding: "12px 0", textAlign: "center", fontSize: 10.5, color: "rgba(255,255,255,0.28)" }}>No candidates yet</div>
                )}

                <div style={{ display: "flex", gap: 5 }}>
                  <QuickAction label="View Candidates" color="#06B6D4" onClick={() => setDetail({ type: "pipeline", id: pl.id })} />
                  <QuickAction label="Add Candidate" color="rgba(255,255,255,0.35)" onClick={() => toast.info("Add candidate")} />
                </div>
              </TACard>
            );
          })}
        </PipelineColumn>

        {/* COLUMN 04 — Interviews */}
        <PipelineColumn title="04  Interviews" subtitle="Card = selected candidate · Entry: pipeline advance" count={interviews.length} accent="#F59E0B">
          {interviews.map(iv => {
            const typeIcon: Record<string, string> = { phone: "📞", video: "🎥", onsite: "🏢", technical: "💻", panel: "👥" };
            const evalColor = iv.evaluationStatus === "submitted" ? "#22C55E" : iv.evaluationStatus === "no_show" ? "#EF4444" : "#F59E0B";
            return (
              <TACard key={iv.id} onClick={() => setDetail({ type: "interview", id: iv.id })} accentColor="#F59E0B">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F8FAFC" }}>{iv.candidateName}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{iv.positionTitle}</div>
                  </div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: `${evalColor}14`, color: evalColor, flexShrink: 0, textTransform: "capitalize" }}>{iv.evaluationStatus.replace("_", " ")}</div>
                </div>
                <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "7px 10px" }}>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.36)", marginBottom: 2 }}>Round</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: "#F8FAFC" }}>Round {iv.round}</div>
                  </div>
                  <div style={{ flex: 1, background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "7px 10px" }}>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.36)", marginBottom: 2 }}>Type</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#F8FAFC" }}>{typeIcon[iv.type]} {iv.type}</div>
                  </div>
                </div>
                <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.5)", marginBottom: 4 }}>📅 {iv.date} at {iv.time}</div>
                <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.5)", marginBottom: 10 }}>👤 {iv.interviewer}</div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  <QuickAction label="Open Evaluation" color="#F59E0B" onClick={() => setDetail({ type: "interview", id: iv.id })} />
                  {iv.evaluationStatus === "submitted" && !iv.advanced && <QuickAction label="Make Offer" color="#22C55E" onClick={() => handleAction("toOffer", iv.id)} />}
                  <QuickAction label="Reschedule" color="rgba(255,255,255,0.35)" onClick={() => toast.info("Reschedule interview")} />
                </div>
                {iv.advanced && <div style={{ marginTop: 8, fontSize: 9.5, fontWeight: 700, color: "#22C55E", background: "rgba(34,197,94,0.08)", padding: "3px 7px", borderRadius: 5 }}>✓ Offer extended</div>}
              </TACard>
            );
          })}
        </PipelineColumn>

        {/* COLUMN 05 — Offer & Onboarding */}
        <PipelineColumn title="05  Offer & Onboarding" subtitle="Card = hired employee · Entry: offer accepted" count={offers.length} accent="#22C55E">
          {offers.map(of => {
            const offerColor = of.offerStatus === "signed" ? "#22C55E" : of.offerStatus === "accepted" ? "#3B82F6" : of.offerStatus === "sent" ? "#F59E0B" : "#6B7280";
            const systemDone = [of.accountsCreated, of.workspaceAccess, of.payrollSetup].filter(Boolean).length;
            const docsDone = of.documents.filter(d => d.done).length;
            return (
              <TACard key={of.id} onClick={() => setDetail({ type: "offer", id: of.id })} accentColor="#22C55E">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "#F8FAFC" }}>{of.candidateName}</div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{of.positionTitle}</div>
                  </div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, padding: "2px 7px", borderRadius: 5, background: `${offerColor}14`, color: offerColor, flexShrink: 0, textTransform: "capitalize" }}>{of.offerStatus}</div>
                </div>
                <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.5)", marginBottom: 10 }}>💰 {of.salary}</div>
                <OnboardingProgress pct={of.onboardingProgress} />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 10, marginBottom: 10 }}>
                  <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "7px 10px" }}>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.36)", marginBottom: 2 }}>Documents</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: docsDone === of.documents.length ? "#22C55E" : "#F8FAFC" }}>{docsDone}/{of.documents.length}</div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 8, padding: "7px 10px" }}>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.36)", marginBottom: 2 }}>System Setup</div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: systemDone === 3 ? "#22C55E" : "#F8FAFC" }}>{systemDone}/3</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  <QuickAction label="Open Profile" color="#22C55E" onClick={() => setDetail({ type: "offer", id: of.id })} />
                  <QuickAction label="Generate Account" color="#3B82F6" onClick={() => toast.success("Account generation initiated")} />
                  <QuickAction label="Assign Access" color="#A855F7" onClick={() => toast.success("Access assigned")} />
                </div>
              </TACard>
            );
          })}
        </PipelineColumn>
      </div>

      {/* ── Detail Panel ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {detail && (
          <motion.div key="detail" initial={{ x: 480, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 480, opacity: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} style={{ position: "fixed", right: 0, top: 0, bottom: 0, zIndex: 300 }}>
            <TADetailPanel type={detail.type} id={detail.id} data={getDetailData()} onClose={() => setDetail(null)} onAction={handleAction} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [depts, setDepts]             = useState<Department[]>(INITIAL_DEPTS);
  const [role, setRole]               = useState<UserRole>("CEO");
  const [collapsedDepts, setCollapsedDepts] = useState<Set<string>>(new Set());
  const [selectedId, setSelectedId]   = useState<string | null>(null);
  const [ctxMenu, setCtxMenu]         = useState<CtxMenuState | null>(null);
  const [activeWS, setActiveWS]       = useState("org");
  const [showRoles, setShowRoles]     = useState(false);
  const [showAI, setShowAI]           = useState(false);
  const [aiInput, setAiInput]         = useState("");
  const [scaleDisp, setScaleDisp]     = useState(75);
  const [grabbing, setGrabbing]       = useState(false);

  // Imperative canvas refs — never triggers re-renders during pan/zoom
  const wrapperRef  = useRef<HTMLDivElement>(null);
  const contentRef  = useRef<HTMLDivElement>(null);
  const offsetRef   = useRef({ x: 0, y: 0 });
  const scaleRef    = useRef(0.75);
  const velRef      = useRef({ x: 0, y: 0 });
  const animRef     = useRef(0);
  const panRef      = useRef(false);
  const lastMouse   = useRef({ x: 0, y: 0, t: 0 });
  const setCtxRef   = useRef(setCtxMenu);
  setCtxRef.current = setCtxMenu;

  const { nodes, edges } = useMemo(() => buildLayout(depts, role, collapsedDepts), [depts, role, collapsedDepts]);
  const canvasW = useMemo(() => Math.max(...nodes.map(n => n.x + n.w)) + 160, [nodes]);
  const canvasH = POS_Y + POS_H + 160;

  const allPos = useMemo(() => depts.flatMap(d => d.teams.flatMap(t => t.positions)), [depts]);
  const stats  = useMemo(() => ({
    headcount: allPos.filter(p => p.employee).length,
    filled:    allPos.filter(p => p.status === "Filled").length,
    hiring:    allPos.filter(p => p.status === "Hiring").length,
    vacant:    allPos.filter(p => p.status === "Vacant").length,
    total:     allPos.length,
  }), [allPos]);

  // ── Imperative transform ──────────────────────────────────────────────────
  const applyTransform = useCallback(() => {
    if (!contentRef.current || !wrapperRef.current) return;
    const { x, y } = offsetRef.current;
    const s = scaleRef.current;
    contentRef.current.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    const gs = Math.max(32 * s, 10);
    wrapperRef.current.style.backgroundSize = `${gs}px ${gs}px`;
    wrapperRef.current.style.backgroundPosition = `${x % gs}px ${y % gs}px`;
    setScaleDisp(Math.round(s * 100));
  }, []);

  // ── Center on CEO ─────────────────────────────────────────────────────────
  const centerView = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ceoNode = nodes.find(n => n.type === "ceo");
    if (!ceoNode) return;
    scaleRef.current = 0.75;
    offsetRef.current = { x: rect.width / 2 - (ceoNode.x + ceoNode.w / 2) * 0.75, y: 56 };
    applyTransform();
  }, [nodes, applyTransform]);

  useEffect(() => { const t = setTimeout(centerView, 80); return () => clearTimeout(t); }, [centerView]);

  // ── Wheel → zoom to cursor (always, no modifiers required) ──────────────
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(animRef.current);
      velRef.current = { x: 0, y: 0 };
      setCtxRef.current(null);
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      const newS = Math.min(Math.max(scaleRef.current * factor, 0.08), 3);
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      offsetRef.current = {
        x: mx - (mx - offsetRef.current.x) * (newS / scaleRef.current),
        y: my - (my - offsetRef.current.y) * (newS / scaleRef.current),
      };
      scaleRef.current = newS;
      applyTransform();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [applyTransform]);

  // ── Drag / inertia ────────────────────────────────────────────────────────
  const onDragDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(animRef.current);
    velRef.current = { x: 0, y: 0 };
    panRef.current = true;
    setGrabbing(true);
    setCtxMenu(null);
    lastMouse.current = { x: e.clientX, y: e.clientY, t: performance.now() };
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!panRef.current) return;
    const dx = e.clientX - lastMouse.current.x;
    const dy = e.clientY - lastMouse.current.y;
    const now = performance.now();
    const dt = now - lastMouse.current.t;
    if (dt > 0 && dt < 50) {
      const sm = 0.55;
      velRef.current.x = velRef.current.x * sm + (dx / dt * 16) * (1 - sm);
      velRef.current.y = velRef.current.y * sm + (dy / dt * 16) * (1 - sm);
    }
    lastMouse.current = { x: e.clientX, y: e.clientY, t: now };
    offsetRef.current = { x: offsetRef.current.x + dx, y: offsetRef.current.y + dy };
    applyTransform();
  }, [applyTransform]);

  const onMouseUp = useCallback(() => {
    if (!panRef.current) return;
    panRef.current = false;
    setGrabbing(false);
    const FRICTION = 0.924; const MIN_V = 0.18;
    const step = () => {
      velRef.current.x *= FRICTION; velRef.current.y *= FRICTION;
      if (Math.abs(velRef.current.x) < MIN_V && Math.abs(velRef.current.y) < MIN_V) return;
      offsetRef.current = { x: offsetRef.current.x + velRef.current.x, y: offsetRef.current.y + velRef.current.y };
      applyTransform();
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  }, [applyTransform]);

  const expandAll  = useCallback(() => { setCollapsedDepts(new Set()); setCtxMenu(null); }, []);
  const collapseAll = useCallback(() => { setCollapsedDepts(new Set(depts.map(d => d.id))); setCtxMenu(null); }, [depts]);

  // ── Node click → context menu ─────────────────────────────────────────────
  const handleNodeClick = useCallback((e: React.MouseEvent, node: LayoutNode) => {
    e.stopPropagation();
    if (selectedId === node.id) { setSelectedId(null); setCtxMenu(null); return; }
    setSelectedId(node.id);
    const wr = wrapperRef.current?.getBoundingClientRect();
    if (!wr) return;
    const sx = node.x * scaleRef.current + offsetRef.current.x + wr.left + (node.w * scaleRef.current / 2) - 112;
    const sy = (node.y + node.h) * scaleRef.current + offsetRef.current.y + wr.top + 10;
    setCtxMenu({ nodeId: node.id, nodeType: node.type, x: Math.min(sx, window.innerWidth - 244), y: Math.min(sy, window.innerHeight - 280) });
  }, [selectedId]);

  // ── Position mutation ─────────────────────────────────────────────────────
  const mutatePos = useCallback((posId: string, status: PositionStatus) => {
    setDepts(prev => prev.map(d => ({ ...d, teams: d.teams.map(t => ({ ...t, positions: t.positions.map(p => p.id === posId ? { ...p, status } : p) })) })));
    setCtxMenu(null); setSelectedId(null);
  }, []);

  // ── Collapse toggle ───────────────────────────────────────────────────────
  const toggleDept = useCallback((deptId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedDepts(prev => {
      const next = new Set(prev);
      if (next.has(deptId)) next.delete(deptId); else next.add(deptId);
      return next;
    });
    setCtxMenu(null);
    setSelectedId(null);
  }, []);

  // ── Context menu actions ──────────────────────────────────────────────────
  const getActions = (nodeId: string, nodeType: NodeType) => {
    if (nodeType === "ceo") return [{ label: "View Profile", icon: Eye, action: () => { toast.info("CEO Profile"); setCtxMenu(null); } }];
    if (nodeType === "dept") {
      const dept = nodes.find(n => n.id === nodeId)?.data as Department | undefined;
      return [
        { label: collapsedDepts.has(nodeId) ? "Expand Department" : "Collapse Department", icon: ChevronDown, action: () => { toggleDept(nodeId, { stopPropagation: () => {} } as React.MouseEvent); setCtxMenu(null); } },
        { label: "Add Team",        icon: Plus,     action: () => { toast.success("Add Team modal"); setCtxMenu(null); } },
        { label: "Edit Department", icon: Edit2,    action: () => { toast.info("Edit Department");   setCtxMenu(null); } },
        { label: "View Analytics",  icon: BarChart3,action: () => { toast.info("Analytics panel");   setCtxMenu(null); } },
        { label: "Delete",          icon: Trash2,   action: () => { toast.error("Remove all teams first"); setCtxMenu(null); }, danger: true },
      ];
    }
    if (nodeType === "team") return [
      { label: "Add Position", icon: Plus,  action: () => { toast.success("Add Position modal"); setCtxMenu(null); } },
      { label: "Edit Team",    icon: Edit2, action: () => { toast.info("Edit Team");             setCtxMenu(null); } },
      { label: "Delete Team",  icon: Trash2,action: () => { toast.error("Remove positions first"); setCtxMenu(null); }, danger: true },
    ];
    if (nodeType === "pos") {
      const pos = nodes.find(n => n.id === nodeId)?.data as Position | undefined;
      if (!pos) return [];
      const actions: any[] = [];
      if (pos.employee) actions.push({ label: "View Profile", icon: Eye, action: () => { toast.info(`${pos.employee!.name}`); setCtxMenu(null); } });
      if (pos.status === "Vacant") actions.push({ label: "Start Hiring", icon: UserPlus, action: () => { mutatePos(nodeId, "Hiring"); toast.success("Hiring started!"); } });
      if (pos.status === "Hiring") {
        actions.push({ label: "View Candidates", icon: Users, action: () => { toast.info("Opening pipeline…"); setCtxMenu(null); } });
        actions.push({ label: "Cancel Hiring",   icon: X,     action: () => { mutatePos(nodeId, "Vacant"); toast.info("Hiring cancelled"); } });
      }
      if (pos.status === "Filled") {
        actions.push({ label: "Hire Replacement", icon: RefreshCw,  action: () => { mutatePos(nodeId, "Hiring"); toast.success("Replacement hiring started"); } });
        if (role !== "Dept Manager") actions.push({ label: "Terminate", icon: UserMinus, action: () => { toast.error("Requires HR approval"); setCtxMenu(null); }, danger: true });
      }
      actions.push({ label: "Edit Position", icon: Edit2, action: () => { toast.info("Edit Position"); setCtxMenu(null); } });
      return actions;
    }
    return [];
  };

  // ─── SVG Edges ────────────────────────────────────────────────────────────
  // Edges auto-update: teams/positions removed when dept is collapsed,
  // so their connecting lines disappear naturally.
  const Edges = () => (
    <svg width={canvasW} height={canvasH} style={{ position: "absolute", top: 0, left: 0, pointerEvents: "none", overflow: "visible" }}>
      <defs>
        {edges.map(e => (
          <linearGradient key={`g-${e.from}-${e.to}`} id={`g-${e.from}-${e.to}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={e.color} stopOpacity="0.72" />
            <stop offset="100%" stopColor={e.color} stopOpacity="0.28" />
          </linearGradient>
        ))}
      </defs>
      {edges.map(edge => {
        const f = nodes.find(n => n.id === edge.from);
        const t = nodes.find(n => n.id === edge.to);
        if (!f || !t) return null;
        const fx = f.x + f.w / 2; const fy = f.y + f.h;
        const tx = t.x + t.w / 2; const ty = t.y;
        const cy = (fy + ty) / 2;
        const hi = selectedId === edge.from || selectedId === edge.to;
        return (
          <path key={`${edge.from}-${edge.to}`}
            d={`M ${fx} ${fy} C ${fx} ${cy} ${tx} ${cy} ${tx} ${ty}`}
            fill="none"
            stroke={hi ? edge.color : `url(#g-${edge.from}-${edge.to})`}
            strokeWidth={hi ? 2.5 : 1.8}
            strokeOpacity={hi ? 0.92 : 1}
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );

  // ─── Context Menu ─────────────────────────────────────────────────────────
  const CtxMenuEl = () => {
    if (!ctxMenu) return null;
    const actions = getActions(ctxMenu.nodeId, ctxMenu.nodeType);
    if (!actions.length) return null;
    return (
      <AnimatePresence>
        <motion.div key="ctx"
          initial={{ opacity: 0, scale: 0.88, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: -10 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          onClick={e => e.stopPropagation()}
          style={{ position: "fixed", left: ctxMenu.x, top: ctxMenu.y, zIndex: 600, width: 224, background: "rgba(9,13,21,0.97)", backdropFilter: "blur(44px)", WebkitBackdropFilter: "blur(44px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 18, padding: 6, boxShadow: "0 20px 60px rgba(0,0,0,0.58), 0 0 0 1px rgba(255,255,255,0.04)" }}
        >
          {actions.map((a, i) => {
            const AIcon = a.icon;
            return (
              <button key={i} onClick={a.action} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 11, border: "none", cursor: "pointer", background: "transparent", color: a.danger ? "#F87171" : "rgba(255,255,255,0.82)", fontSize: 12.5, fontWeight: 500, textAlign: "left", fontFamily: "inherit", transition: "background 0.1s" }}
                onMouseEnter={e => (e.currentTarget.style.background = a.danger ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.075)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <AIcon size={13} strokeWidth={1.75} />{a.label}
              </button>
            );
          })}
        </motion.div>
      </AnimatePresence>
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  // CEO/Dept: always in DOM, CSS `transition: left` for smooth reflow animation.
  // Team/Pos: wrapped in AnimatePresence → motion.div for enter/exit animations.

  const ceoAndDeptNodes = nodes.filter(n => n.type === "ceo" || n.type === "dept");
  const teamAndPosNodes = nodes.filter(n => n.type === "team" || n.type === "pos");

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#0B0F17", display: "flex", fontFamily: "'Inter', -apple-system, sans-serif", overflow: "hidden" }}
      onClick={() => { setCtxMenu(null); setSelectedId(null); setShowRoles(false); }}
    >
      <Toaster theme="dark" position="bottom-left" toastOptions={{ style: { background: "#111827", border: "1px solid rgba(255,255,255,0.08)", color: "#F8FAFC", fontFamily: "'Inter', sans-serif" } }} />

      {/* Left Nav */}
      <nav style={{ width: 64, height: "100%", background: "#0C1018", borderRight: "1px solid rgba(255,255,255,0.055)", display: "flex", flexDirection: "column", alignItems: "center", padding: "14px 0 16px", gap: 2, flexShrink: 0, zIndex: 100 }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ width: 38, height: 38, borderRadius: 11, background: "linear-gradient(135deg, #3B82F6, #8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, boxShadow: "0 4px 18px rgba(59,130,246,0.38)" }}>
          <span style={{ color: "#fff", fontWeight: 900, fontSize: 17 }}>N</span>
        </div>
        {WORKSPACES.map(ws => {
          const WIcon = ws.icon; const active = activeWS === ws.id;
          return (
            <button key={ws.id} title={ws.label}
              onClick={() => { if (ws.id === "org" || ws.id === "talent") setActiveWS(ws.id); else toast.info(`${ws.label} workspace`); }}
              style={{ width: 42, height: 42, borderRadius: 12, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", transition: "background 0.15s", background: active ? "rgba(59,130,246,0.16)" : "transparent", color: active ? "#60A5FA" : "rgba(255,255,255,0.32)" }}
            >
              <WIcon size={18} strokeWidth={active ? 2.1 : 1.75} />
              {active && <div style={{ position: "absolute", right: 0, top: "50%", transform: "translateY(-50%)", width: 3, height: 18, background: "#60A5FA", borderRadius: "2px 0 0 2px" }} />}
            </button>
          );
        })}
        <div style={{ flex: 1 }} />
        <div style={{ position: "relative" }}>
          <button onClick={e => { e.stopPropagation(); setShowRoles(!showRoles); }}
            style={{ width: 38, height: 38, borderRadius: "50%", border: "1.5px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.06)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 900, color: "#F8FAFC" }}>
            {role === "CEO" ? "CE" : role === "HR Manager" ? "HR" : "DM"}
          </button>
          <AnimatePresence>
            {showRoles && (
              <motion.div initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}
                style={{ position: "absolute", left: 50, bottom: 0, width: 184, background: "rgba(9,13,21,0.97)", backdropFilter: "blur(32px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 16, padding: 6, zIndex: 300 }}
                onClick={e => e.stopPropagation()}
              >
                <div style={{ fontSize: 9, fontWeight: 800, color: "rgba(255,255,255,0.28)", textTransform: "uppercase", letterSpacing: "0.09em", padding: "4px 10px 6px" }}>Switch Role</div>
                {(["CEO", "HR Manager", "Dept Manager"] as UserRole[]).map(r => (
                  <button key={r} onClick={() => { setRole(r); setShowRoles(false); setSelectedId(null); setCtxMenu(null); toast.success(`Viewing as ${r}`); }}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit", fontSize: 12.5, fontWeight: role === r ? 700 : 400, background: role === r ? "rgba(59,130,246,0.15)" : "transparent", color: role === r ? "#60A5FA" : "rgba(255,255,255,0.7)", transition: "background 0.1s" }}>
                    {r}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* ── Talent Acquisition Workspace ── */}
        {activeWS === "talent" && <TalentAcquisitionWS depts={depts} role={role} />}

        {/* ── Organization Workspace ── */}
        {activeWS !== "talent" && <>

        {/* Top Bar */}
        <header style={{ height: 54, borderBottom: "1px solid rgba(255,255,255,0.055)", background: "rgba(11,15,23,0.92)", backdropFilter: "blur(20px)", display: "flex", alignItems: "center", padding: "0 18px", gap: 10, flexShrink: 0, zIndex: 90 }}
          onClick={e => e.stopPropagation()}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.02em" }}>Organization</div>
            <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.36)" }}>{depts.length} departments · Soul HCM</div>
          </div>
          <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.07)", margin: "0 4px" }} />
          <div style={{ display: "flex", gap: 5 }}>
            {[
              { l: "Headcount", v: stats.headcount, c: "#F8FAFC" },
              { l: "Filled",    v: stats.filled,    c: "#22C55E" },
              { l: "Hiring",    v: stats.hiring,    c: "#60A5FA" },
              { l: "Vacant",    v: stats.vacant,    c: "#F59E0B" },
            ].map(s => (
              <div key={s.l} style={{ padding: "3px 9px", borderRadius: 8, background: "rgba(255,255,255,0.055)", border: "1px solid rgba(255,255,255,0.07)", fontSize: 11, display: "flex", gap: 5, alignItems: "center" }}>
                <span style={{ fontWeight: 800, color: s.c }}>{s.v}</span>
                <span style={{ color: "rgba(255,255,255,0.35)" }}>{s.l}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 7, background: "rgba(255,255,255,0.045)", border: "1px solid rgba(255,255,255,0.075)", borderRadius: 10, padding: "6px 12px", width: 192 }}>
            <Search size={12} color="rgba(255,255,255,0.32)" strokeWidth={2} />
            <span style={{ fontSize: 12, color: "rgba(255,255,255,0.28)" }}>Search people, roles…</span>
          </div>
          <button style={{ width: 34, height: 34, borderRadius: 9, border: "1px solid rgba(255,255,255,0.075)", background: "rgba(255,255,255,0.045)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            <Bell size={14} color="rgba(255,255,255,0.5)" strokeWidth={1.75} />
            <div style={{ position: "absolute", top: 7, right: 7, width: 6, height: 6, borderRadius: "50%", background: "#EF4444", border: "1.5px solid #0B0F17" }} />
          </button>
          <button onClick={() => setShowAI(!showAI)} style={{ width: 34, height: 34, borderRadius: 9, border: `1px solid ${showAI ? "rgba(139,92,246,0.45)" : "rgba(255,255,255,0.075)"}`, background: showAI ? "rgba(139,92,246,0.18)" : "rgba(255,255,255,0.045)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Sparkles size={14} color={showAI ? "#A78BFA" : "rgba(255,255,255,0.5)"} strokeWidth={1.75} />
          </button>
          <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg, #3B82F6, #8B5CF6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 900, color: "#fff", cursor: "pointer" }}>JD</div>
        </header>

        {/* Infinite Canvas */}
        <div ref={wrapperRef}
          style={{ flex: 1, position: "relative", overflow: "hidden", cursor: grabbing ? "grabbing" : "grab", backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.055) 1px, transparent 0)", backgroundSize: "28px 28px" }}
          onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          onClick={() => { setCtxMenu(null); setSelectedId(null); }}
        >
          {/* Ambient glow */}
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 65% 40% at 35% 0%, rgba(59,130,246,0.05) 0%, transparent 60%), radial-gradient(ellipse 45% 35% at 80% 80%, rgba(139,92,246,0.04) 0%, transparent 60%)" }} />

          {/* Pan layer — catches empty-area drags, sits behind nodes (z:1) */}
          <div style={{ position: "absolute", inset: 0, zIndex: 1, cursor: grabbing ? "grabbing" : "grab" }} onMouseDown={onDragDown} />

          {/* Canvas content — transform applied imperatively */}
          <div ref={contentRef} style={{ position: "absolute", left: 0, top: 0, width: canvasW, height: canvasH, transformOrigin: "0 0", zIndex: 2 }}>
            <Edges />

            {/* ── CEO & Dept nodes — always present, CSS transition for reflow ── */}
            {ceoAndDeptNodes.map(node => {
              const sel = node.id === selectedId;

              if (node.type === "ceo") {
                return (
                  <div key={node.id} style={{
                    position: "absolute", left: node.x, top: node.y, width: node.w, height: node.h,
                    zIndex: sel ? 6 : 4,
                    // Smooth horizontal reflow when depts collapse/expand
                    transition: "left 0.4s cubic-bezier(0.22,1,0.36,1)",
                  }}>
                    <div onClick={e => handleNodeClick(e, node)} style={{
                      width: "100%", height: "100%", borderRadius: 28, overflow: "hidden", cursor: "pointer",
                      background: "rgba(14,10,30,0.9)", backdropFilter: "blur(36px)", WebkitBackdropFilter: "blur(36px)",
                      border: `1.5px solid ${sel ? "rgba(139,92,246,0.55)" : "rgba(139,92,246,0.2)"}`,
                      boxShadow: sel ? "0 0 0 3px rgba(139,92,246,0.15), 0 24px 56px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)" : "0 14px 38px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)",
                      transition: "box-shadow 0.2s, border-color 0.2s, transform 0.18s",
                    }}
                      onMouseEnter={e => { if (!sel) (e.currentTarget as HTMLElement).style.transform = "scale(1.02)"; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = "scale(1)"; }}
                    >
                      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, borderRadius: "28px 28px 0 0", background: "linear-gradient(90deg, #8B5CF6, #3B82F6, #06B6D4)" }} />
                      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px" }}>
                        <div style={{ width: 54, height: 54, borderRadius: "50%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 900, color: "#fff", background: "linear-gradient(135deg, #8B5CF6, #3B82F6)", boxShadow: "0 0 24px rgba(139,92,246,0.55)" }}>JD</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 15.5, fontWeight: 800, color: "#F8FAFC", letterSpacing: "-0.022em" }}>James Davidson</div>
                          <div style={{ fontSize: 10.5, color: "rgba(255,255,255,0.42)", marginTop: 2 }}>Chief Executive Officer</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 7 }}>
                            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 8px rgba(34,197,94,0.7)" }} />
                            <span style={{ fontSize: 10, color: "#4ADE80", fontWeight: 700 }}>Active</span>
                          </div>
                        </div>
                        <Shield size={15} color="rgba(139,92,246,0.55)" strokeWidth={1.75} />
                      </div>
                    </div>
                  </div>
                );
              }

              // ── Dept node ────────────────────────────────────────────────
              const dept = node.data as Department;
              const DIcon = dept.icon;
              const allP = dept.teams.flatMap(t => t.positions);
              const filled = allP.filter(p => p.status === "Filled").length;
              const vacant = allP.filter(p => p.status === "Vacant").length;
              const pct = allP.length > 0 ? (filled / allP.length) * 100 : 0;
              const isCollapsed = collapsedDepts.has(dept.id);

              return (
                <div key={node.id} style={{
                  position: "absolute", left: node.x, top: node.y, width: node.w, height: node.h,
                  zIndex: sel ? 6 : 3,
                  transition: "left 0.4s cubic-bezier(0.22,1,0.36,1)",
                }}>
                  <div onClick={e => handleNodeClick(e, node)} style={{
                    width: "100%", height: "100%", borderRadius: 22, overflow: "hidden", cursor: "pointer",
                    position: "relative",
                    background: "rgba(255,255,255,0.048)", backdropFilter: "blur(28px)", WebkitBackdropFilter: "blur(28px)",
                    borderTop: sel ? `1.5px solid ${dept.color}50` : "1px solid rgba(255,255,255,0.09)",
                    borderRight: sel ? `1.5px solid ${dept.color}50` : "1px solid rgba(255,255,255,0.09)",
                    borderBottom: sel ? `1.5px solid ${dept.color}50` : "1px solid rgba(255,255,255,0.09)",
                    borderLeft: `3px solid ${dept.color}`,
                    boxShadow: sel ? `0 0 0 2px ${dept.color}20, 0 20px 52px rgba(0,0,0,0.38)` : "0 8px 24px rgba(0,0,0,0.28)",
                    transition: "background 0.18s, box-shadow 0.18s, transform 0.18s",
                  }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.078)"; el.style.transform = "scale(1.025)"; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.048)"; el.style.transform = "scale(1)"; }}
                  >
                    {/* Content */}
                    <div style={{ padding: "11px 14px 34px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                        <div style={{ width: 30, height: 30, borderRadius: 9, background: `${dept.color}1A`, border: `1px solid ${dept.color}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <DIcon size={14} color={dept.color} strokeWidth={1.8} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: "#F8FAFC", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{dept.name}</div>
                          <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.38)" }}>{dept.managerName}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, fontSize: 10, color: "rgba(255,255,255,0.42)", marginBottom: 7 }}>
                        <span>{dept.teams.length} {dept.teams.length === 1 ? "team" : "teams"}</span>
                        <span>·</span>
                        <span>{allP.length} roles</span>
                        {vacant > 0 && <><span>·</span><span style={{ color: "#F59E0B", fontWeight: 700 }}>{vacant} vacant</span></>}
                      </div>
                      <div style={{ height: 3, background: "rgba(255,255,255,0.06)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: dept.color, borderRadius: 2, transition: "width 0.6s" }} />
                      </div>
                    </div>

                    {/* Collapse / Expand strip */}
                    <div onClick={e => toggleDept(dept.id, e)} style={{
                      position: "absolute", bottom: 0, left: 0, right: 0, height: 28,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 5,
                      borderTop: "1px solid rgba(255,255,255,0.07)",
                      background: isCollapsed ? `${dept.color}0F` : "rgba(255,255,255,0.025)",
                      cursor: "pointer", transition: "background 0.18s",
                    }}
                      onMouseEnter={e => (e.currentTarget.style.background = `${dept.color}1A`)}
                      onMouseLeave={e => (e.currentTarget.style.background = isCollapsed ? `${dept.color}0F` : "rgba(255,255,255,0.025)")}
                    >
                      <ChevronDown size={11} color={isCollapsed ? dept.color : "rgba(255,255,255,0.36)"}
                        style={{ transform: `rotate(${isCollapsed ? "-90deg" : "0deg"})`, transition: "transform 0.34s cubic-bezier(0.22,1,0.36,1)" }} />
                      <span style={{ fontSize: 9, fontWeight: 700, color: isCollapsed ? dept.color : "rgba(255,255,255,0.3)" }}>
                        {isCollapsed ? `${dept.teams.length} team${dept.teams.length !== 1 ? "s" : ""} hidden` : "Collapse"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* ── Team & Position nodes — animated enter / exit ── */}
            <AnimatePresence>
              {teamAndPosNodes.map((node, i) => {
                const sel = node.id === selectedId;
                const sc = node.type === "pos" ? STATUS_CFG[(node.data as Position).status] : null;

                return (
                  <motion.div key={node.id}
                    initial={{ opacity: 0, scale: 0.84, y: -12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18, ease: "easeIn" } }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1], delay: i * 0.022 }}
                    style={{ position: "absolute", left: node.x, top: node.y, width: node.w, height: node.h, zIndex: sel ? 6 : 3 }}
                  >
                    {node.type === "team" ? (() => {
                      const team = node.data as Team;
                      const filled = team.positions.filter(p => p.status === "Filled").length;
                      return (
                        <div onClick={e => handleNodeClick(e, node)} style={{
                          width: "100%", height: "100%", borderRadius: 18, cursor: "pointer",
                          background: "rgba(255,255,255,0.042)", backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
                          border: sel ? `1.5px solid ${node.deptColor}40` : "1px solid rgba(255,255,255,0.075)",
                          boxShadow: sel ? `0 0 0 2px ${node.deptColor}18, 0 14px 36px rgba(0,0,0,0.34)` : "0 6px 20px rgba(0,0,0,0.24)",
                          transition: "background 0.18s, box-shadow 0.18s, transform 0.18s",
                        }}
                          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.07)"; el.style.transform = "scale(1.03)"; }}
                          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.042)"; el.style.transform = "scale(1)"; }}
                        >
                          <div style={{ padding: "11px 13px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                              <Users size={11} color={node.deptColor} strokeWidth={2} />
                              <span style={{ fontSize: 12.5, fontWeight: 800, color: "#F8FAFC" }}>{team.name}</span>
                            </div>
                            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.36)", marginBottom: 8 }}>
                              {team.managerName} · {filled}/{team.positions.length} filled
                            </div>
                            <div style={{ display: "flex", gap: 5 }}>
                              {team.positions.map(p => (
                                <div key={p.id} style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_CFG[p.status].color, boxShadow: p.status !== "Vacant" ? `0 0 5px ${STATUS_CFG[p.status].color}80` : undefined }} />
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })() : (() => {
                      const pos = node.data as Position;
                      const s = STATUS_CFG[pos.status];
                      const ac = pos.employee ? avatarColor(pos.employee.initials) : "#555";
                      return (
                        <div onClick={e => handleNodeClick(e, node)} style={{
                          width: "100%", height: "100%", borderRadius: 16, cursor: "pointer", overflow: "hidden",
                          background: "rgba(255,255,255,0.038)", backdropFilter: "blur(22px)", WebkitBackdropFilter: "blur(22px)",
                          border: sel ? `1.5px solid ${s.color}50` : "1px solid rgba(255,255,255,0.072)",
                          boxShadow: sel ? `0 0 0 2px ${s.color}18, 0 12px 32px rgba(0,0,0,0.34)` : pos.status === "Vacant" ? `0 0 14px rgba(245,158,11,0.09), 0 6px 16px rgba(0,0,0,0.22)` : "0 6px 16px rgba(0,0,0,0.22)",
                          transition: "background 0.18s, box-shadow 0.18s, transform 0.18s",
                        }}
                          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.07)"; el.style.transform = "scale(1.04)"; }}
                          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = "rgba(255,255,255,0.038)"; el.style.transform = "scale(1)"; }}
                        >
                          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: s.color, opacity: 0.55 }} />
                          <div style={{ padding: "12px 12px 10px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 9 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                {pos.status === "Vacant" ? (
                                  <motion.div animate={{ scale: [1, 1.6, 1], opacity: [0.85, 0.3, 0.85] }} transition={{ duration: 2.3, repeat: Infinity, ease: "easeInOut" }}
                                    style={{ width: 7, height: 7, borderRadius: "50%", background: s.color }} />
                                ) : (
                                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, boxShadow: `0 0 6px ${s.color}` }} />
                                )}
                                <span style={{ fontSize: 9, fontWeight: 800, color: s.color, letterSpacing: "0.05em" }}>{s.label.toUpperCase()}</span>
                              </div>
                              <span style={{ fontSize: 9, color: "rgba(255,255,255,0.28)" }}>{pos.level}</span>
                            </div>
                            <div style={{ fontSize: 11.5, fontWeight: 800, color: "#F8FAFC", lineHeight: 1.3, marginBottom: 9 }}>{pos.title}</div>
                            {pos.employee ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <div style={{ width: 22, height: 22, borderRadius: "50%", background: `${ac}22`, border: `1.5px solid ${ac}55`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 8, fontWeight: 900, color: ac, flexShrink: 0 }}>{pos.employee.initials}</div>
                                <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.52)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pos.employee.name}</span>
                              </div>
                            ) : (
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <div style={{ width: 22, height: 22, borderRadius: "50%", background: "rgba(255,255,255,0.04)", border: "1.5px dashed rgba(255,255,255,0.14)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                  <Plus size={9} color="rgba(255,255,255,0.28)" strokeWidth={2.5} />
                                </div>
                                <span style={{ fontSize: 9.5, color: "rgba(255,255,255,0.22)", fontStyle: "italic" }}>{pos.status === "Hiring" ? "Recruiting…" : "Unassigned"}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* ── Role badge (top-left) ── */}
          <div style={{ position: "absolute", top: 14, left: 14, zIndex: 50, background: "rgba(9,13,21,0.82)", backdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, padding: "5px 11px", display: "flex", alignItems: "center", gap: 6, pointerEvents: "none" }}>
            <Shield size={11} color="#60A5FA" strokeWidth={2} />
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.44)" }}>Viewing as</span>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#60A5FA" }}>{role}</span>
          </div>

          {/* ── Zoom level indicator (top-right, read-only) ── */}
          <div style={{ position: "absolute", top: 14, right: 14, zIndex: 50, background: "rgba(9,13,21,0.7)", backdropFilter: "blur(14px)", border: "1px solid rgba(255,255,255,0.065)", borderRadius: 10, padding: "5px 11px", pointerEvents: "none" }}>
            <span style={{ fontSize: 10.5, fontWeight: 700, color: "rgba(255,255,255,0.32)" }}>{scaleDisp}%</span>
          </div>

          {/* ── Right floating action panel ── */}
          <div style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)", zIndex: 50, display: "flex", flexDirection: "column", gap: 6 }}
            onClick={e => e.stopPropagation()}
          >
            {[
              { icon: Plus,       label: "Add Dept",    color: "#3B82F6", action: () => toast.success("Add Department — opens department creation form") },
              { icon: ChevronDown,label: "Expand All",  color: "#22C55E", action: expandAll  },
              { icon: ChevronDown,label: "Collapse All",color: "#F59E0B", action: collapseAll, rotate: true },
              { icon: Settings2,  label: "Org Settings",color: "#A855F7", action: () => toast.info("Organization Settings") },
            ].map(({ icon: Icon, label, color, action, rotate }) => (
              <div key={label} style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
                <div style={{ opacity: 0, pointerEvents: "none", fontSize: 10, fontWeight: 700, color, background: "rgba(9,13,21,0.9)", backdropFilter: "blur(12px)", padding: "3px 8px", borderRadius: 6, border: `1px solid ${color}30`, whiteSpace: "nowrap", transition: "opacity 0.15s" }}
                  className="fab-label">{label}</div>
                <button onClick={action} title={label}
                  style={{ width: 38, height: 38, borderRadius: 12, border: `1px solid ${color}35`, background: `${color}14`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 4px 14px rgba(0,0,0,0.3)`, transition: "background 0.15s, transform 0.15s, box-shadow 0.15s" }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = `${color}28`; el.style.transform = "scale(1.08)"; el.style.boxShadow = `0 6px 20px ${color}30`; const lbl = el.previousElementSibling as HTMLElement; if (lbl) lbl.style.opacity = "1"; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = `${color}14`; el.style.transform = "scale(1)"; el.style.boxShadow = "0 4px 14px rgba(0,0,0,0.3)"; const lbl = el.previousElementSibling as HTMLElement; if (lbl) lbl.style.opacity = "0"; }}
                >
                  <Icon size={15} color={color} strokeWidth={2} style={rotate ? { transform: "rotate(180deg)" } : undefined} />
                </button>
              </div>
            ))}
          </div>

          {/* ── Bottom pinned summary widgets ── */}
          <div style={{ position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)", zIndex: 50, display: "flex", gap: 10, alignItems: "flex-end" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Vacant Positions */}
            <div style={{ background: "rgba(9,13,21,0.88)", backdropFilter: "blur(28px)", border: "1px solid rgba(245,158,11,0.22)", borderRadius: 16, padding: "11px 16px", minWidth: 138, boxShadow: "0 8px 28px rgba(0,0,0,0.4)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#F59E0B", boxShadow: "0 0 6px #F59E0B" }} />
                <span style={{ fontSize: 9.5, fontWeight: 800, color: "rgba(255,255,255,0.38)", letterSpacing: "0.06em" }}>VACANT</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#F59E0B", lineHeight: 1, marginBottom: 2 }}>{stats.vacant}</div>
              <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.32)" }}>of {stats.total} positions</div>
            </div>

            {/* Succession Planning */}
            <div style={{ background: "rgba(9,13,21,0.88)", backdropFilter: "blur(28px)", border: "1px solid rgba(139,92,246,0.22)", borderRadius: 16, padding: "11px 16px", minWidth: 138, boxShadow: "0 8px 28px rgba(0,0,0,0.4)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#A855F7", boxShadow: "0 0 6px #A855F7" }} />
                <span style={{ fontSize: 9.5, fontWeight: 800, color: "rgba(255,255,255,0.38)", letterSpacing: "0.06em" }}>SUCCESSION</span>
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#A855F7", lineHeight: 1, marginBottom: 2 }}>{Math.floor(stats.filled * 0.4)}</div>
              <div style={{ fontSize: 9.5, color: "rgba(255,255,255,0.32)" }}>positions covered</div>
            </div>

            {/* Organization Insights */}
            <div style={{ background: "rgba(9,13,21,0.88)", backdropFilter: "blur(28px)", border: "1px solid rgba(34,197,94,0.22)", borderRadius: 16, padding: "11px 16px", minWidth: 158, boxShadow: "0 8px 28px rgba(0,0,0,0.4)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#22C55E", boxShadow: "0 0 6px #22C55E" }} />
                <span style={{ fontSize: 9.5, fontWeight: 800, color: "rgba(255,255,255,0.38)", letterSpacing: "0.06em" }}>ORG HEALTH</span>
              </div>
              <div style={{ display: "flex", gap: 14 }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#22C55E", lineHeight: 1 }}>{stats.headcount}</div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.32)" }}>headcount</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#60A5FA", lineHeight: 1 }}>{stats.hiring}</div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.32)" }}>hiring</div>
                </div>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: `${stats.filled > 0 ? "#22C55E" : "#F59E0B"}`, lineHeight: 1 }}>{stats.total > 0 ? Math.round((stats.filled / stats.total) * 100) : 0}%</div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.32)" }}>fill rate</div>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* Context Menu */}
      <CtxMenuEl />
      </>}
      </div>

      {/* AI Panel */}
      <AnimatePresence>
        {showAI && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.93 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.93 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            style={{ position: "fixed", bottom: 92, right: 24, zIndex: 300, width: 322, background: "rgba(9,13,21,0.97)", backdropFilter: "blur(44px)", border: "1px solid rgba(139,92,246,0.22)", borderRadius: 24, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 24px 72px rgba(0,0,0,0.58)", height: 400 }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: "13px 15px", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 30, height: 30, borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.92), rgba(59,130,246,0.85))", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 18px rgba(139,92,246,0.45)" }}>
                <Sparkles size={13} color="#fff" strokeWidth={1.75} />
              </div>
              <div><div style={{ fontSize: 13, fontWeight: 800, color: "#F8FAFC" }}>Soul AI</div><div style={{ fontSize: 9.5, color: "#A78BFA" }}>HR Intelligence</div></div>
              <button onClick={() => setShowAI(false)} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.32)", padding: 4 }}><X size={13} /></button>
            </div>
            <div style={{ flex: 1, padding: "12px 14px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
              {[
                { t: `Your org spans <b>${stats.headcount} people</b> across <b>${depts.length} departments</b>. Fill rate is <b>${stats.total > 0 ? Math.round((stats.filled / stats.total) * 100) : 0}%</b>.`, bc: "rgba(139,92,246,0.1)", br: "rgba(139,92,246,0.2)" },
                { t: `<b style="color:#F59E0B">⚠ ${stats.vacant} positions are vacant</b> with no active hiring. Starting recruitment now could reduce risk within 4–6 weeks.`, bc: "rgba(245,158,11,0.07)", br: "rgba(245,158,11,0.2)" },
                { t: `<b style="color:#60A5FA">${stats.hiring} roles are actively hiring.</b> Review pipelines in Talent Acquisition to keep momentum.`, bc: "rgba(59,130,246,0.07)", br: "rgba(96,165,250,0.18)" },
              ].map((m, i) => (
                <div key={i} style={{ background: m.bc, border: `1px solid ${m.br}`, borderRadius: 13, padding: "10px 12px" }}>
                  <p style={{ fontSize: 12, color: "rgba(255,255,255,0.78)", lineHeight: 1.65, margin: 0 }} dangerouslySetInnerHTML={{ __html: m.t }} />
                </div>
              ))}
            </div>
            <div style={{ padding: "10px 12px", borderTop: "1px solid rgba(255,255,255,0.055)" }}>
              <div style={{ display: "flex", gap: 7, background: "rgba(255,255,255,0.045)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 11, padding: "7px 11px", alignItems: "center" }}>
                <input value={aiInput} onChange={e => setAiInput(e.target.value)} placeholder="Ask about your org…"
                  onKeyDown={e => { if (e.key === "Enter" && aiInput.trim()) { toast.info("AI reasoning… (full build)"); setAiInput(""); } }}
                  style={{ flex: 1, background: "none", border: "none", outline: "none", fontSize: 12, color: "#F8FAFC", fontFamily: "inherit" }}
                  onClick={e => e.stopPropagation()} />
                <button onClick={() => { if (aiInput.trim()) { toast.info("AI reasoning…"); setAiInput(""); } }} style={{ background: "rgba(139,92,246,0.3)", border: "none", borderRadius: 7, padding: "4px 8px", cursor: "pointer", color: "#A78BFA" }}><ArrowRight size={11} /></button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Orb */}
      <motion.button
        onClick={e => { e.stopPropagation(); setShowAI(!showAI); }}
        style={{ position: "fixed", bottom: 28, right: 28, zIndex: 299, width: 52, height: 52, borderRadius: "50%", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 38% 38%, rgba(167,139,250,0.95), rgba(59,130,246,0.88))", boxShadow: "0 0 26px rgba(139,92,246,0.52), 0 0 60px rgba(139,92,246,0.18), 0 8px 28px rgba(0,0,0,0.35)" }}
        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.88 }}
      >
        <Sparkles size={21} color="#fff" strokeWidth={1.75} />
      </motion.button>
    </div>
  );
}
