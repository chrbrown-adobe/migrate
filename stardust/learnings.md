# Learnings — www.snhu.edu replica run (2026-12-16)

### Folder-index archetype rows verified at a trailing-slash URL
- failure class: path-safety
- evidence: verify.mjs reported HTTP 404 for the 6 non-home archetypes: coverage `source.migratedHtml` was `stardust/migrated/<path>/index.html`, so `publicUrl` requested `/<path>/` while deploy delivered the leaf document `content/<path>.html` (served at `/<path>`; gate-all had passed on the leaf). Fixed by moving the value to `source.migratedTreeHtml` under the coverage lock.
- proposed change: rollout lib.mjs `publicUrl` — derive the served form from the delivered content file (content/<path>.html vs content/<path>/index.html), not from the migrated tree's shape.
- status: pending

### Answer fragments outside coverage failed their host pages' link check
- failure class: silent-render
- evidence: 4 pages linking 15 published `/fragments/…` documents read `failed` (broken internal links) because only captured pages had coverage rows; registered with `update-coverage --new --template fragment`, after which optimize raised 15 `single-h1` P1s on the fragments themselves (accepted: the host pages carry one h1).
- proposed change: rollout C-deliver cluster brief — register every fragment a cluster publishes as a `fragment` row at PUT time; optimize — skip the single-h1 rule for verify's fragment kind.
- status: pending

### Header search posted to a page that did not exist
- failure class: dynamic-gap
- evidence: `/search` answered 404 on aem.live after C-deliver; the search row stayed `pending` through the whole wave. Built in D2 (helix-query.yaml + search block); a widget link (`/widgets/search/search.html`) in the page body then failed verify as a broken internal link, so it became a block.
- proposed change: dynamics patterns.md § search-index-backed — author the results page as a block, not a widget link; rollout Phase C — a `self` search row blocks the foundation unit until /search answers 200.
- status: pending

### Search parity against a hosted engine over a larger corpus
- failure class: api-dependency
- evidence: the source search (SiteSearch360) covers the whole site plus PDFs; count parity was only meaningful for terms whose source results were read from its API and restricted to the roster (hazing 2, clery 2).
- proposed change: dynamics detect — record `expectCount` as source ∩ roster, with the full source count beside it.
- status: pending

### Replay checks that misread correct pages
- failure class: dynamic-gap
- evidence: dynamics-check `click-dialog` treats a `[role=dialog]` inside a hidden ancestor (the VA root `#webchat`, source markup) as an open dialog after Escape; `video-plays` clicks a YouTube iframe before the player loads (0 playback requests; a 2.5 s wait gives videoplayback 200).
- proposed change: dynamics-check.mjs — the DIALOG selector should require visibility (`checkVisibility()`); video-plays should scroll the iframe into view and wait for the player before the click.
- status: pending
