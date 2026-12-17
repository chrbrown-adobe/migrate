<!-- stardust provenance: skill=stardust:dynamics · phase=plan draft · 2026-12-15T21:37:21.241Z · input stardust/current/_dynamics.json (7 pages, 74 findings) · target probe https://main--e6d01cfb--aemcoder.aem.page · reconciled against stardust/migrated -->
# Dynamic features — draft inventory (curate into `stardust/dynamic-features.md`)

One row per detected finding. Merge duplicates, drop noise, keep every axis honest. Columns: disposition = what we do · target = the delivery form (widget where no authored rows remain) · reproducibility = what it needs · status = where it stands (reference/triage.md).

| # | id | class | feature | pages | disposition | target | reproducibility | status | pattern | decision needed | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | a-unknown-third-party-host-dev-visualwebsiteoptimizer-com | A | unknown third-party host dev.visualwebsiteoptimizer.com | 7/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 2 | a-unknown-third-party-host-www-google-com | A | unknown third-party host www.google.com | 7/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 3 | a-unknown-third-party-host-c-amazon-adsystem-com | A | unknown third-party host c.amazon-adsystem.com | 7/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 4 | a-unknown-third-party-host-s-amazon-adsystem-com | A | unknown third-party host s.amazon-adsystem.com | 7/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 5 | a-cms-app-settings-object-datalayer | A | CMS / app settings object dataLayer | 7/7 | static-snapshot | content | self | pending | read-settings | — (keys name endpoints, ids, vendors) |  |
| 6 | a-unknown-third-party-host-cdn-schemaapp-com | A | unknown third-party host cdn.schemaapp.com | 6/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 7 | a-unknown-third-party-host-data-schemaapp-com | A | unknown third-party host data.schemaapp.com | 6/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 8 | a-unknown-third-party-host-trial-eum-clientnsv4-s-akamaihd-n | A | unknown third-party host trial-eum-clientnsv4-s.akamaihd.net | 4/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 9 | a-unknown-third-party-host-trial-eum-clienttons-s-akamaihd-n | A | unknown third-party host trial-eum-clienttons-s.akamaihd.net | 4/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 10 | a-unknown-third-party-host-jnn-pa-googleapis-com | A | unknown third-party host jnn-pa.googleapis.com | 4/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 11 | a-unknown-third-party-host-api-schemaapp-com | A | unknown third-party host api.schemaapp.com | 4/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 12 | a-unknown-third-party-host-www-gstatic-com | A | unknown third-party host www.gstatic.com | 3/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 13 | a-unknown-third-party-host-unify-snhu-my-site-com | A | unknown third-party host unify-snhu.my.site.com | 3/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 14 | a-unknown-third-party-host-unify-snhu-my-salesforce-scrt-com | A | unknown third-party host unify-snhu.my.salesforce-scrt.com | 3/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 15 | a-unknown-third-party-host-api-consentjs-datagrail-io | A | unknown third-party host api.consentjs.datagrail.io | 3/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 16 | a-unknown-third-party-host-dchdgwbax97gd-cloudfront-net | A | unknown third-party host dchdgwbax97gd.cloudfront.net | 2/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 17 | a-unknown-third-party-host-r2-visualwebsiteoptimizer-com | A | unknown third-party host r2.visualwebsiteoptimizer.com | 2/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 18 | a-unknown-third-party-host-naoj2zqximqvq2zbolvq-p7zeut-b8835 | A | unknown third-party host naoj2zqximqvq2zbolvq-p7zeut-b88359b17-clientnsv4-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 19 | a-unknown-third-party-host-fie3vrldrmjemjqacqdc4aaamjvsc4xl- | A | unknown third-party host fie3vrldrmjemjqacqdc4aaamjvsc4xl-p7zeut-448c7f1ea-clienttons-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 20 | a-unknown-third-party-host-fie3vrldryjemjqacqdc4aaamjvsc4ye- | A | unknown third-party host fie3vrldryjemjqacqdc4aaamjvsc4ye-pph165-f1fee61c8-clienttons-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 21 | a-unknown-third-party-host-naoj2zqximqvq2zbomca-pph165-ab967 | A | unknown third-party host naoj2zqximqvq2zbomca-pph165-ab9674dc2-clientnsv4-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 22 | a-unknown-third-party-host-fie3vrldrqjemjqacqdc4aaamjvsc4yq- | A | unknown third-party host fie3vrldrqjemjqacqdc4aaamjvsc4yq-pzqt1r-466218d1f-clienttons-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 23 | a-unknown-third-party-host-naoj2zqximqvq2zbomia-pzqt1r-99ddf | A | unknown third-party host naoj2zqximqvq2zbomia-pzqt1r-99ddfe7ac-clientnsv4-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 24 | a-unknown-third-party-host-r3-visualwebsiteoptimizer-com | A | unknown third-party host r3.visualwebsiteoptimizer.com | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 25 | a-unknown-third-party-host-fie3vrldrijemjqacqdc4aaamjvsc4zj- | A | unknown third-party host fie3vrldrijemjqacqdc4aaamjvsc4zj-p92z5i-3b9a661a4-clienttons-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 26 | a-unknown-third-party-host-naoj2zqximqvq2zbomuq-p92z5i-c07e8 | A | unknown third-party host naoj2zqximqvq2zbomuq-p92z5i-c07e82dae-clientnsv4-s.akamaihd.net | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 27 | a-unknown-third-party-host-r1-visualwebsiteoptimizer-com | A | unknown third-party host r1.visualwebsiteoptimizer.com | 1/7 | static-snapshot | — | needs-human-capture | pending | inspect | inspect the XHR, add a vendor row |  |
| 28 | a-first-party-api-post-sec-verify | A | first-party API POST /_sec/verify | 1/7 | data-fed | block | needs-business-decision | pending | off-origin-data | which tier for the target host; consumer on the migrated pages? | **dead on target (404)** |
| 29 | a-first-party-api-get-api-session | A | first-party API GET /api/session | 1/7 | data-fed | — | needs-backend | pending | decided-out | none (session-bound off-origin) | **dead on target (404)** |
| 30 | a-first-party-api-post-events | A | first-party API POST /events | 1/7 | data-fed | block | needs-business-decision | pending | off-origin-data | which tier for the target host; consumer on the migrated pages? | **dead on target (404)** |
| 31 | a-first-party-api-post-api-session-1797354285440-xzr1as-pt | A | first-party API POST /api/session/1797354285440.XZR1AS.PT | 1/7 | data-fed | — | needs-backend | pending | decided-out | none (session-bound off-origin) | **dead on target (404)** |
| 32 | a-unknown-third-party-host-snhu-kuali-co | A | unknown third-party host snhu.kuali.co | 1/7 | static-snapshot | — | needs-human-capture | delivered-by-capture | inspect | inspect the XHR, add a vendor row | output already carries "snhu.kuali.co" |
| 33 | f-form-pf-widget-no-action-js-wired-2-fields | F | form "pf-widget" → no action (JS-wired) (2 fields) | 2/7 | rebuild-native | block | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 34 | f-form-less-control-group-in-div-pb-spacing-4-5-controls | F | form-less control group in div.pb-spacing-4 (5 controls) | 1/7 | rebuild-native | widget | needs-backend | pending | forms | production endpoint; interim capture ships now |  |
| 35 | i18n-locale-variants-en-us | I18N | locale variants en-us | 1/7 | rebuild-native | runtime | needs-business-decision | delivered-by-capture | locale-tree | scope of the locale trees | output already carries "https://www.microsoft.com/en-us/educatio" |
| 36 | l-listing-candidate-div-16-cards | L | listing candidate div (16 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 37 | l-listing-candidate-card-deck-body-row-3-cards | L | listing candidate card-deck-body row (3 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 38 | l-listing-candidate-accordion-7-cards | L | listing candidate accordion (7 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 39 | l-listing-candidate-ul-9-cards | L | listing candidate ul (9 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 40 | l-listing-candidate-ul-12-cards | L | listing candidate ul (12 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 41 | l-listing-candidate-ul-10-cards | L | listing candidate ul (10 cards) | 1/7 | index-backed | block | needs-business-decision | pending | listing-index-backed | index-driven or editorially curated? |  |
| 42 | m-modal-trigger-aria-haspopup-chrome-only-div-form | M | modal trigger aria-haspopup (chrome only) → div:form | 3/7 | rebuild-native | runtime | self | pending | chrome-interaction | none (the header contract is the spec) |  |
| 43 | m-modal-trigger-aria-haspopup-div-form-button-content | M | modal trigger aria-haspopup → div:form/button:content | 3/7 | rebuild-native | runtime | self | pending | modal-loader | none |  |
| 44 | s-site-search-form-search | S | site search form → /search | 6/7 | index-backed | widget | self | pending | search-index-backed | none (corpus = the migrated pages; second corpora stay out) |  |
| 45 | s-site-search-form-api-forms-submit-7ba9b205c7-4cd8-40b1-88a | S | site search form → /api/Forms/Submit/%7BA9B205C7-4CD8-40B1-88A8-FA2A4F01B5A1%7D | 1/7 | index-backed | widget | self | pending | search-index-backed | none (corpus = the migrated pages; second corpora stay out) |  |
| 46 | t-rum-akamai-mpulse | T | RUM: Akamai mPulse | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 47 | t-tag-manager-google-tag-manager | T | tag manager: Google Tag Manager | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 48 | t-marketing-ad-retargeting-pixel | T | marketing: ad / retargeting pixel | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 49 | t-unknown-third-party-host-sc-static-net | T | unknown third-party host sc-static.net | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 50 | t-unknown-third-party-host-s-pinimg-com | T | unknown third-party host s.pinimg.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 51 | t-unknown-third-party-host-cti-w55c-net | T | unknown third-party host cti.w55c.net | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 52 | t-unknown-third-party-host-collector-4113-tvsquared-com | T | unknown third-party host collector-4113.tvsquared.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 53 | t-unknown-third-party-host-tags-w55c-net | T | unknown third-party host tags.w55c.net | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 54 | t-analytics-google-analytics-ads | T | analytics: Google Analytics / Ads | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 55 | t-unknown-third-party-host-tr-snapchat-com | T | unknown third-party host tr.snapchat.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 56 | t-unknown-third-party-host-pixel-tapad-com | T | unknown third-party host pixel.tapad.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 57 | t-unknown-third-party-host-www-facebook-com | T | unknown third-party host www.facebook.com | 7/7 | embed-passthrough | embed | needs-business-decision | delivered-by-capture | consent-gated-tags | which tags run on the new host; property ids | output already carries "www.facebook.com" |
| 58 | t-unknown-third-party-host-analytics-ipv6-tiktokw-us | T | unknown third-party host analytics-ipv6.tiktokw.us | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 59 | t-unknown-third-party-host-tr6-snapchat-com | T | unknown third-party host tr6.snapchat.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 60 | t-unknown-third-party-host-adservice-google-com | T | unknown third-party host adservice.google.com | 7/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 61 | t-unknown-third-party-host-cdn-botframework-com | T | unknown third-party host cdn.botframework.com | 6/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 62 | t-unknown-third-party-host-dchdgwbax97gd-cloudfront-net | T | unknown third-party host dchdgwbax97gd.cloudfront.net | 5/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 63 | t-unknown-third-party-host-yt3-ggpht-com | T | unknown third-party host yt3.ggpht.com | 3/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 64 | t-unknown-third-party-host-ace8a770-akstat-io | T | unknown third-party host ace8a770.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 65 | t-unknown-third-party-host-ace99d4f-akstat-io | T | unknown third-party host ace99d4f.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 66 | t-unknown-third-party-host-aceaf9ac-akstat-io | T | unknown third-party host aceaf9ac.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 67 | t-unknown-third-party-host-aceaf976-akstat-io | T | unknown third-party host aceaf976.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 68 | t-unknown-third-party-host-ace99d76-akstat-io | T | unknown third-party host ace99d76.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 69 | t-unknown-third-party-host-ace99a1e-akstat-io | T | unknown third-party host ace99a1e.akstat.io | 1/7 | embed-passthrough | embed | needs-business-decision | pending | consent-gated-tags | which tags run on the new host; property ids |  |
| 70 | v-iframe-without-src-runtime-injected-embed | V | iframe without src (runtime-injected embed) | 7/7 | embed-passthrough | embed | needs-human-capture | pending | embed-passthrough | resolve the runtime src from a rendered capture |  |
| 71 | v-video-youtube | V | video: YouTube | 4/7 | embed-passthrough | content | self | delivered-by-capture | media-as-url | none (player ids are public) | output already carries "www.youtube.com" |
| 72 | x-sign-in-account-links | X | sign-in / account links | 6/7 | decided-out | — | needs-backend | delivered-by-capture | decided-out | auth / commerce on the new host? | output already carries "https://www.snhu.edu/online-degrees/asso" |
| 73 | x-commerce-signals-cart-false-prices-14 | X | commerce signals (cart: false, prices: 14) | 1/7 | decided-out | — | needs-backend | pending | decided-out | auth / commerce on the new host? |  |
| 74 | x-commerce-signals-cart-false-prices-16 | X | commerce signals (cart: false, prices: 16) | 1/7 | decided-out | — | needs-backend | pending | decided-out | auth / commerce on the new host? |  |

## Triage

- **Ships autonomously (reproducibility `self`):** 5 row(s) — read-settings, chrome-interaction, modal-loader, search-index-backed.
- **One owner decision batch:** 62 row(s) — inspect the XHR, add a vendor row · which tier for the target host; consumer on the migrated pages? · none (session-bound off-origin) · production endpoint; interim capture ships now · index-driven or editorially curated? · which tags run on the new host; property ids.
- **Already delivered by the capture pipeline:** 5 row(s) — no work.
- **Host-bound on the target:** 4 of 4 probed API paths — the off-origin data work.
- **Martech:** no CMP · 0/2 route(s) enabled by the owner — `stardust/martech-handoff.md`.

## Phases

- **detect** — 28
- **tags** — 24
- **listings** — 6
- **register** — 5
- **off-origin data** — 2
- **forms** — 2
- **interactive** — 2
- **search** — 2
- **locale wave** — 1
- **embeds** — 1
- **media** — 1
