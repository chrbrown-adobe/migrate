---
_provenance:
  writtenBy: stardust:replica
  writtenAt: 2026-12-15T18:51:58Z
  againstInput: https://www.snhu.edu/
  readArtifacts:
    - stardust/current/design/
---

# Direction — preserve mode (same-design migration)

Mode: PRESERVE. The target spec is the captured current state of https://www.snhu.edu/,
promoted verbatim (no direct invocation, no creative decisions).

Promoted: stardust/current/design/ → design/ (at 2026-12-15T18:51:58Z), on the full-prep branch at
RECONCILE; it replaces the first page's bounded spec. Kept from the code: design/tokens/
(lifted from styles/styles.css, the code is their origin) — front matter regenerated.

Roster: 100 pages of 1615 discovered (stardust/.labs/site-plan.json), 7 page types
(landing 1, program 26, listing 25, article 24, static 21, form 2, unique 1).

Permitted deltas: ONLY the entries of stardust/replica/inconsistency-register.md
(empty — pure replica).

Fidelity: ia verbatim · design verbatim · content verbatim.

## E2 link audit — decisions (2026-12-16)

- **Localized (D-E2-1).** `localize-links.mjs --source-host www.snhu.edu` over the whole
  tree (119 docs: 100 roster pages + 15 fragments + nav, nav-minimal, footer, search)
  rewrote 109 absolute `https://www.snhu.edu/<path>` links to root-relative
  extensionless URLs of delivered roster pages, in 37 documents. `--check` exits 0.
  `stardust/redirects.tsv` has 0 rows (every delivered path equals its source path).
- **Out-of-scope source targets kept absolute (D-E2-2, scope extension).** 460 distinct
  www.snhu.edu paths (1,846 links) are not in the 100-page roster, so they keep pointing
  at the source site, regardless of count. None of them is a roster page (cross-checked
  against `stardust/state.json` `pages[]`). The full list with counts is in
  `stardust/.work/rollout/e2-kept-source.txt`. The top targets are
  `/admission/apply-now/application` (105),
  `/online-degrees/masters/ms-in-information-technology` (45),
  `/online-degrees/bachelors/bs-in-information-technologies` (42),
  `/online-degrees/masters/mba-online` (38), `/about-us/leadership-and-history/history`
  (32) and `/admission/online/term-start-dates` (32). The other 332 links point to
  other snhu.edu subdomains (campus 207, bridge, alumni, jobs, my, learn and others) and
  are external to this site.
- **Broken generated link repointed (D-E2-3).** `program-finder` had 87 title links to
  `https://www.snhu.edu/undefined`. This came from the generator: the capture has no such
  href, and the URL is a 404 on the source. Each one now points to the campus program URL
  already given in the same row (all 87 go to `campus.snhu.edu/programs/...`). Only the
  hrefs changed; the text is untouched.
- **Audit.** 882 internal hrefs (114 distinct paths) were each fetched with GET from
  aem.live and every one returned 200. 0 were 404. The nav, nav-minimal, footer and
  search chrome documents also return 200. External links: 203 distinct URLs, with
  results 200×156, 403×32, 000/timeout×8, 301×2, 404×2, 429×2 and 999×1. These are
  third-party sites and were not fixed. A sample of 25 snhu.edu links returned
  200×11 and 403×14; the 403s are the source site's bot protection.
- **Redeploy.** 38 documents (the 37 localized ones plus program-finder) were
  redeployed and published live. `verify --all` reports 116 · 116 verified · 0 failed.
