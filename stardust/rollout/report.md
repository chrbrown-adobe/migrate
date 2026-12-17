# Rollout report — www.snhu.edu → AEM Edge Delivery (2026-12-16)

```
rollout — https://www.snhu.edu/ → aem-eds (https://main--e6d01cfb--aemcoder.aem.live)
Pages       116 total · 116 verified · 0 deployed · 0 pending · 0 content-pending · 0 stale  (100 roster pages + /search + 15 answer fragments)
Templates   14 coverage templates, all delivered (7 page types: landing 1, program 26, listing 25, article 24, static 21, form 2, unique 1; + search 1, fragment 15)
Blocks      43 project blocks shipped (9 tracked in coverage/blocks.json, all verified)
Quality     health 21/100 · open P1 0 / P2 107 / P3 14 (21 P2 source-parity; JSON-LD = owner decision A1)
Pixel table prototypes 7/7 PASS at 1440 and 360 · deployed 100/100 PASS at 1440 (91 + 9 documented overrides), 100/100 at 360 (90 + 10 documented overrides) — gates/{prototypes,all}-{1440,360}/summary.md
Wide        2560 px report: 0 over threshold of 67 measured (33 reference-unstable)
Design      drift: advisory only, not run as a gate
To deliver  none
Content     0 pages awaiting a content track
```

Scope: 100 of 1615 discovered source pages (the site plan); the other 1515 stay on the source and
1,846 links to them point at www.snhu.edu (direction.md § E2 link audit).

## Dynamic parity

`stardust/qa/dynamics-report.md` (dynamics-check on aem.live): 11 checks, 10 PASS. Site search
(/search over /query-index.json) matches the source's results restricted to the roster (hazing 2,
clery 2). The one FAIL is the YouTube replay clicking before the player loads; playback was verified by
probe (videoplayback 200).

## Owner actions

- A1 — tags, analytics and consent: choose which containers (GTM-TPV7WCR, GTM-TPB3F85G), pixels, DataGrail
  consent and Schema App JSON-LD run on the new host; switch the parts on in `stardust/martech-contract.json`
  (see `stardust/martech-handoff.md`). Everything ships disabled.
- A2 — Virtual Assistant: enable the Salesforce/botframework chat; the launcher renders, the bot is not loaded.
- A3 — Request-information form: provide the lead submit endpoint and consent copy; the form UI is live,
  submission is held.
- Go-live: point the production domain at the aem.live origin (DNS/CDN) when ready.
