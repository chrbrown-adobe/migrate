---
id: table
version: 0.1.0
lifecycle: interim
---

# Table

## 1. Requirements

Article template (cluster-article): the source's body tables in long-form copy (state
authorizations, hazing reports, financial-aid terms) and in accordion answers (technical
requirements, CARES Act), lifted from stardust/prototypes/article-siblings.css (`.copy table`);
encoded by stardust/scripts/local/eds-article.mjs.

## 2. Rules and reasons

- One block row per table row, one cell per column; the first row is the header (th) unless the
  block carries `no-header` (the source row has no th).
- A table inside an accordion answer lives in the answer's fragment document as a top-level
  block (D2: no block nested in a block cell).
- A cell the source spans over several rows is authored once with empty cells below (D3: no
  spans in documents); the block draws no spans.
