# Dynamic features — www.snhu.edu (first page: home)

Curated from `stardust/first-page/dynamics/dynamic-features.generated-plan.md` (38 detected rows, home only).
Hands-off: the owner asked to keep analytics, tags and consent — carried over through the martech
contract with every part disabled; turning a part on stays with the owner (named assumption A1).

## Listings contract
none on the home page (the news rail is three authored cards, not an index-fed listing).

## Features
| # | id | feature | class | reach | disposition | target | reproducibility | status | pattern | decision / owner | evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | t-tags | GTM, Google Analytics/Ads, ad/retargeting pixels (DoubleClick, TikTok, Snapchat, Pinterest, Facebook, tvsquared, w55c, tapad, Amazon ads), VWO, Akamai mPulse | T | 1/1 | embed-passthrough | embed | needs-business-decision | interim (martech contract, disabled) | consent-gated-tags | owner turns routes on (A1) | rows 1–12, 16–33 of the draft |
| 2 | a-cms-app-settings-object-datalayer | dataLayer settings object | A | 1/1 | embed-passthrough | embed | needs-business-decision | interim (martech contract) | read-settings | owner tagging plan | draft row 13 |
| 3 | m-header-menu | header mega-menu / mobile menu (aria-haspopup) | M | 1/1 | rebuild-native | runtime | self | pending | chrome-interaction | none (the header contract is the spec) | draft row 14 |
| 4 | s-site-search-form-search | header site search → /search | S | 1/1 | index-backed | widget | self | pending | search-index-backed | none (corpus = migrated pages) | draft row 15 |
| 5 | v-video-youtube | YouTube embed jUTfclVc0J0 | V | 1/1 | embed-passthrough | content | self | pending | media | none | draft row |
| 6 | v-iframe-runtime | runtime-injected 0×0 iframe (tag residue) | V | 1/1 | embed-passthrough | embed | needs-business-decision | interim (martech) | embed-runtime | with row 1 | draft row |
| 7 | t-virtual-assistant | "Virtual Assistant" chat (cdn.botframework.com) | T | 1/1 | embed-passthrough | embed | needs-business-decision | interim (button kept, bot script off) | consent-gated-tags | owner enables the bot (A2) | botframework host |
| 8 | x-sign-in-account-links | my.SNHU login / account links | X | 1/1 | rebuild-native | content | self | pending | link | links kept to the source app | draft row |
| 9 | x-commerce-signals | price strings on program cards (14) | X | 1/1 | static-snapshot | content | self | pending | — | prices are authored copy, no cart | draft row |
| 10 | schemaapp | Schema App JSON-LD (cdn/data.schemaapp.com) | A | 1/1 | static-snapshot | content | self | pending | — | JSON-LD carried as page metadata where captured | draft rows 5, 9 |

## Decision batch
- A1 Tags/analytics/consent: which tag-manager properties and pixels run on the new host; property ids; CMP id. Interim: contract present, all parts disabled.
- A2 Virtual Assistant bot: enable the botframework chat on the new host. Interim: button rendered, bot not loaded.

## Register (decided-out)
| feature | reason | production statement |
|---|---|---|
| none | — | — |
