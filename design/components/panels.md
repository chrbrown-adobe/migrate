---
id: panels
version: 0.1.0
lifecycle: interim
---

# Panels

## 1. Requirements

Classic template, static archetype: the source's `card-deck` of `card--color-block gray` panels (steps with icons; figures), lifted from classic.css (.deck frame) and admission-online.css (.panel); encoded by stardust/scripts/local/eds-static.mjs.

## 2. Rules and reasons

- A new block, not a deck variant: deck is edited concurrently by the listing cluster unit; panels share only the deck frame.
- The first heading-only row is the title; each other row is one panel; a heading holding a picture (the source's h3 > svg + text, the icon inside the heading) makes the panel a step (smaller heading); an icon-only paragraph is accepted too.
- The figure (source span.h4) is authored as a bold run alone in its paragraph (no class survives DA).
