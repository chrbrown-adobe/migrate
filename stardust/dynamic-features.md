# Dynamic features — www.snhu.edu

Curated from `stardust/dynamics/dynamic-features.generated-plan.md` (74 rows, 7 archetypes) and
`stardust/first-page/dynamic-features.md`. Hands-off: decisions below are named assumptions, the
interim tier ships. The owner asked to keep analytics, tags and consent: everything carries over
through `stardust/martech-contract.json` with every part disabled (A1).

## Listings contract
none — every card rail on the roster (program cards, news rail, related degrees) is authored copy on
its page; no listing is fed from an index on the migrated pages. Pages emit title, description,
og:image and template metadata only.

## Features
| # | id | feature | class | reach | disposition | target | reproducibility | status | pattern | decision / owner | evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | t-tag-stack | GTM-TPV7WCR + GTM-TPB3F85G, GA/Ads, DoubleClick, TikTok, Snapchat, Pinterest, Facebook, tvsquared, w55c, tapad, Amazon ads, VWO, Akamai mPulse/akstat, Schema App | T | 7/7 | embed-passthrough | embed | needs-business-decision | interim (martech contract, all routes disabled) | consent-gated-tags | A1 | all `t-*` and third-party `a-*` host rows |
| 2 | t-consent-datagrail | DataGrail consent (api.consentjs.datagrail.io), injected by the tag manager | T | 3/7 | embed-passthrough | embed | needs-business-decision | interim (stays in the CMP/tag manager; consent.cmp null) | consent-gated-tags | A1 | a-unknown-third-party-host-api-consentjs-datagrail-io |
| 3 | a-datalayer | dataLayer pushes | A | 7/7 | embed-passthrough | embed | needs-business-decision | interim (martech) | read-settings | A1 — tagging plan | a-cms-app-settings-object-datalayer |
| 4 | a-first-party-session | /api/session, /events, /_sec/verify (Akamai bot manager + session beacons) | A | 1/7 | decided-out | — | self | done | — | platform beacons of the source CDN; no consumer on EDS | first-party rows (404 on target) |
| 5 | m-header-menu | header mega-menu, mobile drawer, Request Info / Apply Now | M | 7/7 | rebuild-native | runtime | self | done | chrome-interaction | none (header contract) | m-modal-* rows |
| 6 | s-site-search | header search → /search | S | 6/7 | index-backed | widget | self | done (/search widget over /query-index.json, 100 rows; parity hazing 2/2, clery 2/2 vs source ∩ roster) | search-index-backed | results over the migrated corpus (100 pages) — parity note | s-site-search-form-search |
| 7 | f-program-finder | program finder widget (2 selects, JS-wired) | F | 2/7 | client-only | widget | self | done | client-filter | none — navigates to captured program URLs | f-form-pf-widget |
| 8 | f-request-info | request-information lead form (5 controls) → /api/Forms/Submit/{A9B205C7…} | F | 1/7 | rebuild-native | widget | needs-backend | interim (UI rebuilt, submit posts nowhere until the owner wires the endpoint) | lead-form | A3 — lead endpoint (Salesforce/Sitecore forms) | f-form-less-control-group, s-site-search-form-api-forms-submit |
| 9 | v-youtube | YouTube embeds | V | 4/7 | embed-passthrough | content | self | done | media | none | v-video-youtube |
| 10 | t-virtual-assistant | Virtual Assistant chat (cdn.botframework.com, unify.snhu.my.site.com / salesforce-scrt) | T | 6/7 | embed-passthrough | embed | needs-business-decision | interim (button kept, bot not loaded) | consent-gated-tags | A2 | botframework, unify rows |
| 11 | v-runtime-iframe | 0×0 runtime iframes (tag residue) | V | 7/7 | embed-passthrough | embed | needs-business-decision | interim (with row 1) | embed-runtime | A1 | v-iframe-without-src |
| 12 | l-card-rails | card rails / accordions flagged as listing candidates (16, 12, 10, 9, 7, 3 cards) | L | 1/7 each | static-snapshot | content | self | done | — | authored cards; no index consumer — revisit if the owner wants feeds | l-listing-candidate-* |
| 13 | i18n-en-us | single locale en-us | I18N | 1/7 | static-snapshot | content | self | done | — | one locale; nothing to route | i18n-locale-variants-en-us |
| 14 | catalog-app | academic catalog app (snhu.kuali.co, hash route) | A | 1/7 | embed-passthrough | embed | self | done | embed-runtime | catalog stays on kuali; page links/embeds it | a-unknown-third-party-host-snhu-kuali-co |
| 15 | x-sign-in | my.SNHU / Brightspace login links | X | 6/7 | decided-out | — | needs-backend | done | link | session-bound app; links kept to the source app | x-sign-in-account-links |
| 16 | x-prices | tuition figures on program pages | X | 2/7 | static-snapshot | content | self | done | — | authored copy, no cart | x-commerce-signals-* |
| 17 | schemaapp | Schema App JSON-LD (cdn/data.schemaapp.com) | A | 1/7 | static-snapshot | content | self | interim (client-injected by the tag stack on the source; carried in the martech contract, disabled — A1) | — | JSON-LD carried as page metadata where captured (from the first page at reconcile) | first-page row 10 |

## Decision batch
- **A1 Tags, analytics, consent** — which tag-manager containers (GTM-TPV7WCR, GTM-TPB3F85G), pixels and RUM run on the new host; whether DataGrail keeps injecting through GTM; turn routes on in `stardust/martech-contract.json` (see `stardust/martech-handoff.md`). Interim: contract shipped, every part disabled.
- **A2 Virtual Assistant** — enable the Salesforce/botframework chat on the new host. Interim: launcher button rendered, bot not loaded.
- **A3 Request-information form endpoint** — the lead submit endpoint and its consent copy. Interim: form UI rebuilt, submission held.

## Register (decided-out)
| feature | reason | production statement |
|---|---|---|
| /api/session, /events, /_sec/verify | source CDN bot-manager and session beacons | not needed on aem.live; no page depends on them |
| sign-in / account | session-bound apps on other hosts | links point to the existing apps unchanged |
