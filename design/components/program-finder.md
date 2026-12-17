---
id: program-finder
version: 0.1.0
lifecycle: interim
---

# Program finder (/program-finder, dynamic feature f-program-finder, client-only): checkbox

## 1. Requirements

## 2. Rules and reasons

filter groups beside the programs table; the rows are filtered in the page by their location,
level and category tags. Rows, classified by content (never by index):
- key rows `reset | label`, `submit | label` (the filter buttons, in order), `caption | text`,
  `header | Program | Offered`;
- a filter group: a heading | the option list (its first option selects the whole group);
- a program: its name link (a concentration: the link in a list) | online link | campus link |
  locations | levels | categories (the group options it matches, comma-separated; the first tag
  cell matches the first group, and so on).
Authored nodes are moved into the form and the table, never rebuilt.
@ew-exempt the key cells (reset, submit, caption, header) and the tag cells are configuration:
  read for the filter, not displayed
@param {Element} block
