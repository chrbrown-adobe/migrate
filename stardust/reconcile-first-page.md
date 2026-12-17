# Reconcile — first page (https://www.snhu.edu/, slug `index`) against the site scope

Promotion: full-prep branch. `stardust/current/design/` (DESIGN.md, PRODUCT.md, context.json, components/)
copied verbatim to `design/` (root links DESIGN.md, PRODUCT.md, both hlxignored); `design/tokens/` kept from the
code (lifted from styles/styles.css), front matter regenerated, `design-validate.mjs design` exit 0.

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Page type | confirmed | catalog `landing` (1 page), rep_url https://www.snhu.edu/ = Track A's page; archetype role matches |
| 2 | Blocks | confirmed | catalog modules on index map to the built blocks: card-deck → `cards (values)`, related-articles → `teasers (news)`, youtube-embed → `video` (auto-blocked), sources-citations → `accordion (references)`; faq-accordion (40 pages) and testimonials (41) are served by the `accordion` / `testimonials` blocks — siblings reuse them as variants, never forks |
| 3 | Chrome | deferred (form template) | header and footer text inventories of 6 archetypes match index (geometry only differs); the `form` archetype (admission/request-information) carries a MINIMAL header (skip link, phone, logo). Covered when the form archetype is recreated: a `nav` metadata variant (header.js already reads `getMetadata('nav')`) with its own nav document — not a fork of the header block |
| 4 | Dynamics | corrected (this commit) | first-page rows 1–9 are site rows 1, 3, 5, 6, 9, 11, 10, 15, 16; row 10 `schemaapp` (JSON-LD) was missing → added as site row 17 |
| 5 | Listings | confirmed | listings are static-snapshot (site row 12, no index consumer); index metadata carries title + description |
| 6 | Scope | corrected (this commit) | 19 root-relative links (index 14, nav 3, footer 2) pointed at pages outside the 100-page roster (newsroom articles, apply application, term-start-dates, …) and would 404 on the EDS origin; now absolute to https://www.snhu.edu (`stardust/scripts/local/out-of-roster-links.mjs`); index, nav, footer re-PUT, previewed and published (3/3 live); localize-links --check PASS; davids-model-lint 0 🔴. Links only — no block or chrome code changed, no gate re-run needed |
| 7 | Canon | confirmed | lifted tokens are the gated page's (§ 5: replica tokens are the lift's); captured-spec values not used on the home page (#0b589f, #727577 as token, #00244e99, #000000b8) enter as foundation requests when the archetype using them is recreated; breakpoints are the source's (992/768/576/900), no target set |

Recorded: `state.mjs advance index --to approved --by hands-off --prototype stardust/prototypes/index-proposed.html`.
Note for downstream: block contracts (design/components) for the built blocks are not written yet (validator
warnings block-without-contract) — written at rollout C0 per preserve-direction § 5.
