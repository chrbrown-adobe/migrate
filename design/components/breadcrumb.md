---
id: breadcrumb
version: 0.1.0
lifecycle: interim
---

# Breadcrumb

## 1. Requirements

## 2. Rules and reasons

the classic template's trail of parent links (one link per row or list item).
Contract: design/components/breadcrumb.json
@param {Element} block

- Classic template trail: every authored link (one per row or list item) becomes one crumb, moved
  into nav > ol > li; its text is also its accessible name, as on the source.
- Styles lifted verbatim from stardust/prototypes/classic.css (0.875rem, 1px underline, weight 400).
  The program template's breadcrumb (slash separators, 0.8rem) is a different look, not covered here.
