---
id: finder
version: 0.1.0
lifecycle: interim
---

# Program finder

## 1. Requirements

Classic template (listing archetype, online-degrees/bachelors), lifted from stardust/prototypes/classic.css and online-degrees-bachelors.css; encoded by stardust/scripts/local/eds-listing.mjs.

## 2. Rules and reasons

- Each select row is label | option list; the first option is the placeholder (selected).
- dynamic-features f-program-finder: client-only — the CTA keeps its authored link to the program finder; the selects do not filter (as the gated prototype).
- @ew-exempt option labels: a native select cannot host authored nodes; the authored list stays in the DOM, hidden.
