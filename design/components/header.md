---
id: header
version: 0.1.0
lifecycle: interim
---

# Header

## 1. Requirements

## 2. Rules and reasons

- The nav document's sections, in order: brand (logos + home link), utility links, primary
  navigation (nested lists: top link → columns, a column's heading as its leading text), the Apply
  Now dialog (a title heading, then one heading + copy + CTA per card).
- Minimal variant: a nav document with brand + utility sections only (`/nav-minimal`, selected by
  page metadata `nav: /nav-minimal`) renders skip link, brand and utility links — no mega menu,
  search, dialog or Virtual Assistant. scripts.js sets body.header-minimal from the metadata so the
  reserved header height (styles.css `--nav-height`) matches before the block loads.
- Classic template (body.classic): the same markup re-themed (Oswald nav links and dropdown
  headings, bold utility links, the source's phone brand box).
