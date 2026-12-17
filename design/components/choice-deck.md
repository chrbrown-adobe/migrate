---
id: choice-deck
version: 0.1.0
lifecycle: interim
---

# Choice deck

## 1. Requirements

Classic template, form sibling (admission/apply-now): the source's `.card-group.card-group-gray` of
colour-block cards under a centred title bar; encoded by stardust/scripts/local/eds-form.mjs.

## 2. Rules and reasons

- Its own block, not a deck variant: deck is edited concurrently by other clusters, and this group's
  gray title bar + gray body differ from every deck look.
- Values measured on the live page at 1440 and 360 (measure.mjs); nodes moved, never rebuilt.
