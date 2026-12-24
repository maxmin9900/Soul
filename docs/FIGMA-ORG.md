# Figma reference — Organization workspace

Transcribed from close-up screenshots of the client's Figma Make design (file `73M68FX8IB0P3uamM01MTO`,
`editorType: make` → the REST API exposes no document tree, so **this transcription is the spec**).
The Figma UI is English/LTR; **our build stays Persian/RTL** — mirror horizontally and translate labels,
but match the anatomy, geometry and colors below exactly.

Pixel values are measured at zoom 1. Treat them as targets, not suggestions.

---

## 1. Status semantics

| status | color | pill text |
|---|---|---|
| FILLED | green `#22C55E` | `● FILLED` |
| HIRING | **blue** `#3B82F6` | `● HIRING` |
| VACANT | **amber** `#F59E0B` | `● VACANT` |

The status "pill" is **NOT a chip with a background**. It is a bare 6px dot followed by uppercase,
letter-spaced (~0.06em), ~10px, semibold text in the status color, sitting directly on the card surface.

---

## 2. Overall material

Cards are **near-black solid surfaces**, not frosted glass: fill ≈ `#12161D`, a 1px hairline border at
`rgba(255,255,255,.06)`, and only a *very* restrained outer shadow. The dominant visual signal is the
**colored border edge**, not a glow. Do not add large colored glows around nodes — the design is restrained.

Corner radii: **department 14px · team 14px · position 10px · root 14px**. (Our current 18–20px is too round.)

---

## 3. Node anatomy — exact

### Position card  ~186 × 86, radius 10
- **A 2px colored border across the TOP edge**, full width, following the top corner radius.
  Color = the position's **status** color. *(Ours currently puts the accent on a side edge — wrong.)*
- Padding ~12px.
- **Row 1** — status marker at the leading end, seniority at the trailing end:
  - 6px dot + `FILLED` / `HIRING` / `VACANT`, uppercase, ~10px, semibold, letter-spacing .06em, status color, **no background chip**.
  - Seniority (`Junior` / `Mid` / `Senior` / `Lead` / `Director` / `VP` / `C-Level`), ~10px, plain grey.
- **Row 2** (≈10px below) — job title, ~14px semibold, white.
- **Row 3** (≈10px below) — holder:
  - filled → 22px circular avatar with initials on a **per-person deterministic color** (the design shows
    blue, purple, pink, teal, orange avatars — not one uniform grey), then the name ~12px light grey.
  - hiring → 22px dashed-outline circle containing `+`, then `Recruiting…` in *italic* grey.
  - vacant → same dashed `+` circle, then `Unassigned` in *italic* grey.
- **VACANT cards additionally carry an amber hairline border on all four sides** and a barely-there amber
  tint; FILLED and HIRING keep the neutral hairline and only the colored top edge.

### Department card  ~265 × 135, radius 14
- **A 3px colored border on the LEADING vertical edge** (left in the LTR design → **right** in our RTL build),
  running the full card height and following the corner radius. Department accent color.
  *(Ours currently draws a fading gradient line across the top — wrong.)*
- Padding ~14px.
- **Row 1** — 36px rounded-square (radius 10) icon chip tinted in the department color with an 18px icon in
  that color; then the department name ~15px semibold white, with the manager's name ~12px grey beneath.
- **Meta row** (≈12px below), ~12px grey, dot-separated with spaces:
  `1 team · 3 roles · 1 vacant` → «۱ تیم · ۳ نقش · ۱ خالی».
  Note the design says **roles**, not "positions". The `vacant` segment is amber + semibold and is
  **omitted entirely when zero** (see the `Finance` and `Customer Support` cards).
- **Progress line** (≈10px below) — a **2px hairline**, full content width: dark track
  `rgba(255,255,255,.08)` with the filled portion in the department color. Not a thick rounded bar.
- **Footer** — separated by a 1px hairline, ~32px tall, centered `⌄ Collapse` at ~11px grey.

### Team card  ~220 × 92, radius 14
- **No colored border** — plain neutral card.
- Row 1: a small ~14px people icon in grey + team name ~15px semibold white.
- Row 2: `Lisa Thompson · 1/3 filled` → «لیزا تامپسون · ۱/۳ پر شده», ~12px grey.
- Row 3: **8px dots with ~6px gaps — one per position**, each in that position's status color.

### Root (CEO) card  radius 14
Dark card with a purple→blue **gradient border** and a restrained purple glow. Contents: a ~40px circular
avatar with initials on a purple gradient, the name ~15px semibold white, the job title ~12px grey,
and `● Active` in green ~11px. A thin outlined shield icon sits at the trailing edge when a successor exists.
Every department edge originates from this card.

---

## 4. Edges
~1.5px smooth bezier curves leaving the parent's bottom-center and entering the child's top-center, fanning
out horizontally. Stroked in the **department's** accent color (the CEO fan-out reads as a rainbow).
Slightly translucent, no arrowheads.

---

## 5. Page chrome

**Left rail:** `N` logo in a purple rounded square at the top; icon buttons — building (Organization),
person-plus (Talent), briefcase (Operations), bar-chart (Analytics), sliders (Platform); a circular user
avatar at the bottom. The **active** item has a tinted background *and* a short vertical indicator bar on
its inner edge.

**Header row:** title `Organization` (~20px bold) with `9 departments · Soul HCM` beneath in small grey.
Then 4 **stat chips** — rounded rectangles (~10px radius), subtle fill, bold number + label:

| chip | color |
|---|---|
| `15 Headcount` | white number, grey label |
| `15 Filled` | green |
| `7 Hiring` | blue |
| `7 Vacant` | amber |

Far right: `Search people, roles...` input, a bell, a sparkle (AI) icon, the user avatar.

**Below the header:** pill `◇ Viewing as CEO` — shield icon, `Viewing as` grey, role in bold white.

**Canvas corner opposite that pill:** a small pill with the live zoom percentage.

**Action stack** — vertical column of rounded-square buttons at the canvas edge, **each individually colored**:
add = blue, expand-all = green, collapse-all = amber, filters = purple.

**Bottom summary — three SEPARATE cards**, each with a dotted colored uppercase label header and a colored edge accent:
1. `● VACANT` — big amber number, caption `of 29 positions`
2. `● SUCCESSION` — big purple number, caption `positions covered`
3. `● ORG HEALTH` — green label, then three inline stats: `15 headcount` (white), `7 hiring` (amber), `52% fill rate` (green)

**AI orb** in the bottom corner: purple circular sparkle button, with a small circular `?` button beneath.

---

## 6. Feel
Near-black surfaces, colored **borders** rather than colored glows, tight radii, a dotted ambient canvas
background, and generous empty space around the tree.
