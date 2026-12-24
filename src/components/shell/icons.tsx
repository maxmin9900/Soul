import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 18, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...rest,
  };
}

export const OrgIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="8" y="2" width="8" height="6" rx="1" />
    <rect x="1" y="16" width="6" height="6" rx="1" />
    <rect x="9" y="16" width="6" height="6" rx="1" />
    <rect x="17" y="16" width="6" height="6" rx="1" />
    <path d="M4 16v-3a1 1 0 011-1h14a1 1 0 011 1v3" />
    <path d="M12 8v4" />
  </svg>
);

export const TalentIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 00-3-3.87" />
    <path d="M16 3.13a4 4 0 010 7.75" />
  </svg>
);

export const HrIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M9 11l3 3L22 4" />
    <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
  </svg>
);

export const EssIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

export const ReportsIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <line x1="18" y1="20" x2="18" y2="10" />
    <line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

export const SettingsIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 019 4.6a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9c.14.35.4.63.73.79H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
);

export const BellIcon = (p: IconProps) => (
  <svg {...base({ size: 16, ...p })}>
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 01-3.46 0" />
  </svg>
);

export const SearchIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2, ...p })}>
    <circle cx="11" cy="11" r="8" />
    <path d="M21 21l-4.35-4.35" />
  </svg>
);

export const SunIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2, ...p })}>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
  </svg>
);

export const MoonIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2, ...p })}>
    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

export const GlobeIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2, ...p })}>
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
  </svg>
);

export const ChevronDown = (p: IconProps) => (
  <svg {...base({ size: 12, strokeWidth: 2.4, ...p })}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/** Points at the target: forward in LTR, flipped by the rtl variant in RTL. */
export const ArrowIcon = (p: IconProps) => (
  <svg {...base({ size: 13, strokeWidth: 2.2, ...p })} className="rtl:-scale-x-100">
    <path d="M5 12h13M13 6l6 6-6 6" />
  </svg>
);

export const PlusIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2.2, ...p })}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const CheckIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2.4, ...p })}>
    <path d="M20 6L9 17l-5-5" />
  </svg>
);

export const XIcon = (p: IconProps) => (
  <svg {...base({ size: 14, strokeWidth: 2.2, ...p })}>
    <path d="M18 6L6 18M6 6l12 12" />
  </svg>
);

export const EditIcon = (p: IconProps) => (
  <svg {...base({ size: 13, ...p })}>
    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
    <path d="M18.5 2.5a2.12 2.12 0 013 3L12 15l-4 1 1-4z" />
  </svg>
);

export const TrashIcon = (p: IconProps) => (
  <svg {...base({ size: 13, ...p })}>
    <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
  </svg>
);

export const MoreIcon = (p: IconProps) => (
  <svg {...base({ size: 13, strokeWidth: 2.4, ...p })}>
    <circle cx="12" cy="5" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="12" cy="19" r="1" />
  </svg>
);

export const LogoutIcon = (p: IconProps) => (
  <svg {...base({ size: 14, ...p })}>
    <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <path d="M16 17l5-5-5-5M21 12H9" />
  </svg>
);

export const DownloadIcon = (p: IconProps) => (
  <svg {...base({ size: 14, ...p })}>
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
    <path d="M7 10l5 5 5-5M12 15V3" />
  </svg>
);

export const SparkIcon = (p: IconProps) => (
  <svg {...base({ size: 14, ...p })}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
  </svg>
);
