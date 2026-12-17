---
name: "Southern New Hampshire University"
colors:
  background: "#ffffff"
  text-primary: "#000000b8"
  heading: "#0a3370"
  primary: "#fdb913"
  link: "#2066a2"
  ink: "#00244e"
  surface: "#efefef"
  surface-pale: "#e6f1fa"
  accent-blue: "#0b589f"
  footer-gray: "#727577"
  border: "#c3c6ca"
typography:
  h1:
    fontFamily: "Oswald, sans-serif"
    fontSize: "48.83px"
    fontWeight: 640
  h2:
    fontFamily: "Oswald, sans-serif"
    fontSize: "39.06px"
    fontWeight: 640
  h3:
    fontFamily: "Oswald, sans-serif"
    fontSize: "31.25px"
    fontWeight: 640
  h4:
    fontFamily: "Oswald, sans-serif"
    fontSize: "26px"
    fontWeight: 500
  h5:
    fontFamily: "Oswald, sans-serif"
    fontSize: "20px"
    fontWeight: 640
  body:
    fontFamily: "OpenSans, Inter, Inter-fallback, sans-serif"
    fontSize: "16px"
    fontWeight: 400
rounded:
  primary: "8px"
  secondary: "3px"
  pill: "100px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    rounded: "800px"
  button-secondary:
    textColor: "{colors.link}"
    rounded: "800px"
  button-overlay:
    backgroundColor: "#00244e99"
  card:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.primary}"
  input:
    rounded: "{rounded.secondary}"
---

<!-- stardust:provenance
  writtenBy:        stardust:extract
  writtenAt:        2026-12-15T16:54:21Z
  readArtifacts:
    - stardust/current/_brand-extraction.json
    - stardust/current/_computed-styles.json
    - stardust/current/pages/ (100 live Playwright records)
    - stardust/migration.json
  synthesizedInputs: []
  stardustVersion:  0.10.0
-->

# Southern New Hampshire University

## Overview

The current snhu.edu is a Bootstrap-derived Sitecore site with a confident, institutional-but-warm brand: deep ink and royal blues carry authority, a single golden yellow carries every primary action, and photography of real students and graduates fills the mastheads. Pages are built from stacked full-width bands that alternate white, light gray, gentle grey, pale blue and ink blue, each holding a 1140px content column. Section headings are set in condensed Oswald; reading text in Open Sans. Voice is supportive and outcome-led ("Get your degree, your way", "Apply for free in minutes"), with affordability, flexibility and transfer credit as recurring themes. Signature motifs: the pill-shaped golden "Apply Now" button, the masthead photo with an ink-blue text panel, card decks with soft 8px corners, and accordion FAQs.

## Colors

- **Ink blue `#00244e`** (`--inkblue`): dark bands, header utility bar, overlay buttons (at 60% alpha), text on yellow buttons.
- **Royal blue `#0a3370`** (`--blue`): heading and navigation text, masthead panels.
- **Golden yellow `#fdb913`** (`--goldenyellow`): the primary action colour (Apply Now, form submit); hover lightens to `#fdcb54`. Used as fill, never as text.
- **Bright blue `#2066a2`** (`--brightblue`, `--primary`): links and outline buttons; fills on hover.
- **Venice blue `#0b589f`**: active tab and accent rules.
- **Surfaces**: white `#ffffff`, gray `#efefef` (`--gray`), gentle grey `#f5f5f5`, pale blue `#e6f1fa` (`--paleblue`).
- **Text**: black at 72% (`#000000b8`) for body copy; footer band `#727577`; input borders `#c3c6ca`.

## Typography

- **Headings**: Oswald, weight ~640, on a 1.25 (major third) scale: h1 48.83px, h2 39.06px, h3 31.25px, h4 26px (500), h5 20px. Card and section titles also use Inter at 22–32px, off the scale.
- **Body**: Open Sans 16px / 400, with Inter as the declared system fallback stack (`--font-family-sans-serif: Inter, Inter-fallback, sans-serif`).
- Headings are sentence or title case; almost none are uppercase (0.4%).

## Layout

- Full-width bands (`.pb-spacing-4` / `.pt-spacing-4`) with a centred 1140px container (fluid shell).
- Content pages: a 9/3 column split, with main copy left and a right rail (`aside.col-lg-3`) holding the program finder, request-info form and related links.
- Program and course pages: a minimal masthead, a sticky in-page anchor navbar, then alternating coloured bands (overview, vertical curriculum tabs, tuition table, accreditation strip, apply band, related articles).
- Breakpoints follow Bootstrap 4: 576 / 768 / 992 / 1200.

## Elevation & Depth

Flat overall. Three shadow tokens: an inset hairline (`rgba(0,0,0,.07)` 1px inset) on tab and table cells, a card shadow (`0 2px 4px rgba(0,0,0,.12)`) and a raised two-layer shadow on overlay controls. A subtle vertical gradient (`#f5f5f5` to white) backs the header.

## Shapes

- Pill buttons (computed 800px / 100px radius).
- Cards and media at 8px; inputs and small controls at 3px; tab corners at `5px 5px 0 0`; circular check icons (50%).

## Components

- **System**: mega-menu header with a utility bar (Request Info, Apply Now, my.SNHU Login), breadcrumb (85 pages), right-rail sidebar (66), multi-column footer (96), floating Virtual Assistant button (98).
- **Module candidates** (26, see `stardust/migration.json` and `components/`): masthead, program masthead, program-info CTAs, inner anchor nav, vertical tabs, course-costs table, accreditation logos, related articles, FAQ accordion, card deck, card group, color-block card, related links, YouTube embed, program-finder widget, stacked link lists, apply CTA band, course value props, testimonials, sources/citations, rating band, contact band, career/curriculum split, what's-next pathways, breadcrumb, sidebar.
- **Buttons**: primary is a yellow fill with ink text and a pill shape; secondary is a bright-blue outline that fills on hover; overlay buttons are 60% ink that darkens to 80% with a 2px ring.

## Do's and Don'ts

- Do keep golden yellow reserved for the primary conversion action. Don't use it for text or decoration.
- Do alternate band backgrounds to pace long pages, keeping the 1140px column.
- Do keep Oswald for section headings and Open Sans for reading text.
- Don't flatten masthead photography; every masthead carries a real student or graduate photo.
- Do preserve the right-rail program finder and request-info form on content pages; they are the site's conversion path.
- Don't introduce new radii: pill, 8px and 3px cover the vocabulary.
