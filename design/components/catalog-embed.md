---
id: catalog-embed
version: 0.1.0
lifecycle: interim
---

# Catalog embed

## 1. Requirements

Classic template, unique archetype (admission/academic-catalogs): the source's own Kuali catalog app,
passed through (dynamic-features row 14, embed-passthrough); encoded by
stardust/scripts/local/eds-unique.mjs.

## 2. Rules and reasons

- Two config rows (`subdomain`, `catalog`) become `window.subdomain` / `window.catalogId`; the
  Kuali stylesheet and `catalog.js` load from that origin (https://*.kuali.co only).
- Nothing restyles the app except the one bootstrap reboot `label` rule the live page lays over it.
