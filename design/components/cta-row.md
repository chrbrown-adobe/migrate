---
id: cta-row
version: 0.1.0
lifecycle: interim
---

# CTA row

## 1. Requirements

Classic template, static archetype: the source's button row under the page intro (`.cta-row`, stardust/prototypes/admission-online.css); encoded by stardust/scripts/local/eds-static.mjs.

## 2. Rules and reasons

- Default content stacks button paragraphs one per line; the source sets them in one row, so the row is a block.
- The paragraphs are moved into one body, never rebuilt; buttons are decorated by scripts.js from the authored marks.
