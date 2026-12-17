---
id: term-start
version: 0.1.0
lifecycle: interim
---

# Term start

## 1. Requirements

Classic template, static archetype (admission/online): the source's `alert alert-bordered termStart` row, lifted from stardust/prototypes/admission-online.css (`.term-start`); encoded by stardust/scripts/local/eds-static.mjs.

## 2. Rules and reasons

- A cell holding only a picture is the icon; every paragraph of the other cell becomes one date item (moved, never rebuilt).
- The source separates the two inline items with a space; the block inserts one text node between items (decoration, not content).
- Carries the scoped classic h4 size (1.625rem) until the foundation request lands (stardust/rollout/foundation-requests.md).
