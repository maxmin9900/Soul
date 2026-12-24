TASK — GLOBAL DROPDOWN / SELECT SYSTEM + LANGUAGE DISPLAY FIX

You are working on the existing Soul product.

IMPORTANT:
Do NOT redesign the entire product.
Do NOT create a new design system.
Do NOT change the existing visual language.

Your task is specifically to fix and standardize the DROPDOWN / SELECT / COMBOBOX components across the entire existing product, while fixing the bilingual language rendering bug.

==================================================
1. USE THE EXISTING SOUL DESIGN SYSTEM
==================================================

The existing Soul product already has an established visual language and design system.

The Dropdown / Select redesign MUST be based on the existing Soul design system.

DO NOT invent a new visual style.

Reuse and inherit the existing:

- Typography
- Font family
- Font sizes
- Font weights
- Color palette
- Primary color
- Background colors
- Surface colors
- Border styles
- Border radius
- Shadow system
- Glass / translucent surfaces where already used
- Spacing system
- Icon style
- Input field style
- Button style
- Focus states
- Hover behavior
- Overall visual hierarchy

The Dropdown component should look like it naturally belongs to the existing Soul interface.

It should feel like an extension of the existing Input / Form / Button design system.

DO NOT introduce unrelated:
- Colors
- Gradients
- Typography
- Radius styles
- Shadows
- Component styles

The existing Soul design system is the source of truth.

==================================================
2. SCOPE — DROPDOWN SYSTEM ONLY
==================================================

Apply the changes to ALL existing:

- Dropdowns
- Select fields
- Comboboxes
- Filter dropdowns
- Form selects
- Status selectors
- Sort selectors
- Settings selectors
- Searchable selects

across the entire Soul product.

Do NOT redesign other components.

Do NOT redesign dashboards.

Do NOT redesign workspaces.

Do NOT redesign cards.

Do NOT redesign navigation.

Only update the Dropdown / Select component system and the language behavior related to these components.

==================================================
3. LANGUAGE BUG — CRITICAL
==================================================

Soul supports:

- English
- Persian

The UI must NEVER display English and Persian versions of the same option simultaneously.

If English is active:

Employment Type

Full Time
Part Time
Contract

If Persian is active:

نوع همکاری

تمام وقت
پاره وقت
قراردادی

NEVER:

FULL_TIME / تمام وقت
PART_TIME / پاره وقت
CONTRACT / قراردادی

in the same dropdown.

==================================================
4. INTERNAL VALUES VS DISPLAY LABELS
==================================================

Keep internal values language-neutral.

Example:

FULL_TIME
PART_TIME
CONTRACT

These are internal values only.

Display localized human-readable labels.

English:

FULL_TIME → Full Time
PART_TIME → Part Time
CONTRACT → Contract

Persian:

FULL_TIME → تمام وقت
PART_TIME → پاره وقت
CONTRACT → قراردادی

Never expose raw enum values such as:

FULL_TIME
PART_TIME

when a proper localized display label exists.

==================================================
5. DROPDOWN VISUAL DESIGN
==================================================

Redesign the visual behavior of the Dropdown / Select component based on the EXISTING Soul DESIGN SYSTEM.

The dropdown should feel like the same family as existing Soul inputs.

Use the existing Soul:

- Input height
- Input radius
- Input border
- Input typography
- Surface color
- Shadow language
- Focus treatment
- Spacing scale
- Icon treatment

The opened dropdown menu should visually connect to the input field.

It should feel like one unified component:

SELECT FIELD
+
DROPDOWN MENU

rather than two unrelated UI elements.

==================================================
6. OPTION LIST DESIGN
==================================================

Fix the current poor contrast and inconsistent colors.

Every option must be clearly readable.

Normal option:

- Existing Soul surface color
- Existing Soul text color
- Comfortable vertical padding
- Clear row height

Hover:

- Use a subtle variation of the existing Soul interaction color
- Do not use an aggressive full-blue background

Selected:

- Clearly distinguish the selected option
- Use the existing Soul primary/accent color
- Maintain strong text contrast
- Add a check icon if consistent with the existing icon system

Disabled:

- Use the existing disabled color treatment
- Only use disabled styling when the option is actually disabled

==================================================
7. IMPORTANT — DO NOT USE RANDOM BLUE
==================================================

The current dropdown has an overly strong blue selected state and very pale text in other options.

Fix this.

Do NOT make every option blue.

Do NOT use blue text with insufficient contrast.

Do NOT use extremely pale text.

Do NOT make normal options look disabled.

Use the existing Soul color system and interaction states.

Primary Soul blue:

#2563EB

Use this only where it is appropriate within the existing design system.

==================================================
8. DROPDOWN STATES
==================================================

The reusable Dropdown / Select component must support:

1. Default
2. Hover
3. Focus
4. Open
5. Selected
6. Disabled
7. Error
8. Searchable
9. Loading
10. Empty state

All states must follow the EXISTING Soul design system.

==================================================
9. RTL / LTR
==================================================

English:

LTR

Persian:

RTL

The Dropdown component must automatically adapt.

English:

Label → Select field → Chevron

Persian:

Chevron → Select field → Label

Text alignment, option alignment, icons and directional elements must correctly follow the active language direction.

==================================================
10. LANGUAGE SWITCHER
==================================================

Remove the language selector from the main workspace interface.

Do NOT show language selection inside:

- Workspace header
- Dashboard header
- Forms
- Dropdowns
- Main navigation
- Content areas

Move language selection to:

Settings → General / Preferences → Language

Example:

Language

○ English
○ فارسی

Changing this setting changes the language globally.

==================================================
11. GLOBAL COMPONENT CONSISTENCY
==================================================

Create ONE reusable Soul Dropdown / Select component.

All existing Dropdowns and Selects should use this same component system.

Do not manually redesign individual dropdowns.

The component should inherit the existing Soul design tokens and remain visually consistent with:

- Inputs
- Buttons
- Cards
- Modals
- Filters
- Forms

The goal is NOT to make Dropdowns visually special.

The goal is to make them feel like a natural part of the existing Soul design system.

==================================================
12. DO NOT CHANGE THE EXISTING PRODUCT
==================================================

Preserve:

- Product architecture
- Workspace structure
- Information architecture
- Existing navigation
- Existing features
- Existing content
- Existing business logic
- Existing design system
- Existing visual identity

Only change:

1. Dropdown / Select component behavior
2. Dropdown / Select visual consistency
3. Language rendering inside these components
4. RTL / LTR behavior
5. Global location of the language setting

==================================================
FINAL DESIGN PRINCIPLE
==================================================

The result should NOT look like a newly designed dropdown system.

It should look like the ORIGINAL Soul design system has been properly extended into a polished, consistent Dropdown / Select component.

The existing Soul Design System is the source of truth.
The Dropdown system must adapt to it — NOT the other way around.