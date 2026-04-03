# 2026-04-03 — Crosspoint Design Redesign

## Prompt 1
> Take a screenshot of the full website https://www.crosspoint.global/

Claude installed Playwright (Python) since Node.js wasn't available, took a full-page screenshot plus section-by-section screenshots. Extracted all computed CSS styles including fonts, colors, spacing, and layout details from the live site.

## Prompt 2
> Describe the design of this website as if you were a graphic designer and give all of the information that you need in order to replicate it

Claude produced a 14-section design specification covering:
- Typography (Poppins + IBM Plex Mono, full type scale)
- Color palette (7 key colors with hex values)
- Layout & grid (1472px container, section spacing)
- Navigation bar (sticky, pill buttons, language switcher)
- Hero section (world map bg, starburst icon, two-column layout)
- Investor logos, stats bar, feature sections, CTA, footer
- Button styles (pill-shaped, uppercase mono)
- Icons & decorative elements

## Prompt 3
> Reuse this design description to edit the frontend for clinicabot dashboard. Use the design skills at https://github.com/anthropics/skills/tree/main/skills

Claude fetched the `frontend-design` and `theme-factory` skills from the Anthropic skills repo, then applied the Crosspoint design language to the ClinicaBot dashboard.

### Files changed:
1. **`src/app/layout.tsx`** — Swapped Geist fonts for Poppins + IBM Plex Mono
2. **`src/app/globals.css`** — Complete color theme overhaul with Crosspoint palette (teal #004940, mint #D6EDD3, off-white #FBFBFC), plus brand color CSS variables
3. **`src/app/(dashboard)/layout.tsx`** — Redesigned sidebar with dark teal background, starburst icon, `///` section labels, pill-shaped active nav indicators
4. **`src/app/(dashboard)/dashboard/page.tsx`** — Teal stats bar, eyebrow labels, mono table headers
5. **`src/app/(dashboard)/appointments/page.tsx`** — Pill-shaped filter buttons, teal accents
6. **`src/app/(dashboard)/appointments/new/page.tsx`** — Numbered section labels (01/02, 02/02), pill buttons, mono labels
7. **`src/app/(dashboard)/patients/page.tsx`** — Consistent teal badges, mono headers

### Design system applied:
- **Primary**: Dark teal `#004940`
- **Secondary**: Mint green `#D6EDD3`
- **Background**: Off-white `#FBFBFC`
- **Fonts**: Poppins (headings/body), IBM Plex Mono (labels/nav/buttons)
- **Patterns**: `///` eyebrow prefixes, pill-shaped buttons, uppercase tracked labels
- **Light theme by default** (removed dark class from html)
