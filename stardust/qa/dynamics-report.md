# Dynamics parity check — https://main--e6d01cfb--aemcoder.aem.live — 2026-12-16T22:29:43.331Z

Replayed 10 checks over 10 features · pass 9 · fail 1. Flows, not presence.

| feature | class | status | check | result | detail | third-party requests |
|---|---|---|---|---|---|---|
| site search (header form → /search results) | S | done | search-query | PASS | 2 results (source 2) · first: hazing transparency reports · matches the source |  |
| site search (header form → /search results) | S | done | search-query | PASS | 2 results (source 2) · first: jeanne clery campus security report · matches the source |  |
| site search (header form → /search results) | S | done | fetch-json | PASS | 200 · 100 rows · keys columns,data,offset,limit,total,:type |  |
| header mega-menu, drawer, Apply Now dialog | M | done | dom-count | PASS | 1 × header #ModalCardDeck[role=dialog] (min 1) | www.youtube.com:200×24 fonts.gstatic.com:200×4 static.doubleclick.net:200×4 www.google.com:200×4 googleads.g.doubleclick.net:302×4 i.ytimg.com:200×4 googleads.g.doubleclick.net:200×4 www.youtube.com:204×4 jnn-pa.googleapis.com:200×4 |
| Find Your Program (2 selects → program finder) | F | done | dom-count | PASS | 2 × .finder select (min 2) |  |
| YouTube players | V | done | video-plays | FAIL | iframe/video: true · no <video> · playback requests 0 (none ok) · no playback request to googlevideo.com with status < 400 (0 seen) | www.youtube.com:200×30 fonts.gstatic.com:200×3 static.doubleclick.net:200×3 googleads.g.doubleclick.net:302×3 www.google.com:200×3 googleads.g.doubleclick.net:200×3 i.ytimg.com:200×3 m.youtube.com:200×2 www.youtube.com:204×4 jnn-pa.googleapis.com:200×3 www.gstatic.com:200×1 yt3.ggpht.com:200×1 |
| academic catalog (snhu.kuali.co) | A | done | dom-count | PASS | 88 × .catalog-embed * (min 1) | snhu.kuali.co:200×13 fonts.googleapis.com:200×2 fonts.gstatic.com:200×2 |
| request-information lead form | F | interim | dom-count | PASS | 33 × .lead-form input, .lead-form select (min 5) |  |
| archetype pages run without uncaught errors | X | done | no-page-errors | PASS | none on 8 page(s) |  |
| martech: consent + tag routing | T | scaffolded-off | martech | PASS | no tag host requested (1 gated · 1 cross-site host(s) blocked) |  |

## Features without checks

- Virtual Assistant chat (T) — scaffolded-awaiting-owner · owner: A2 — enable the Salesforce/botframework chat on the new host; the launcher renders, the bot is not loaded
- Schema App JSON-LD (A) — scaffolded-awaiting-owner · owner: A1 — injected client-side by the tag stack on the source (0 JSON-LD in the served HTML); carried with the martech contract, disabled
