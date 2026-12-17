# Site guide — www.snhu.edu → main--e6d01cfb--aemcoder.aem.live

> Generated 2026-12-16 by `stardust/scripts/rollout/site-index.mjs` from the run's records. Edits here are
> overwritten; re-run it after changing the site. Read this first, then the files it points to.

This site was produced by an automated, AI-driven stardust run — a same-design migration: the old site's design was kept and only the platform changed, 2026-12-15 to 2026-12-16. No person reviewed every detail; the decisions and checks are recorded in this folder and summarised below.

- **Pages:** 116 pages in `content/` (116 verified), plus 3 other documents (/footer, /nav-minimal, /nav).
- **Blocks:** 43 in `blocks/`.

These lists hold what the run recorded. They are a starting point, not a full audit: for a go-live or quality question,
check the code and `content/` too (stray files, hard-coded hosts, scripts that call into `stardust/`).

## Ask your agent

Open this repository with a coding agent; it reads this guide first. For example:

- "What is left before we can go live?"
- "Which pages use the `accordion` block, and what do I re-check if I change it?"
- "Build a new `article` page from `design/`, using only declared looks."
- "Where does this site deliberately differ from www.snhu.edu, and why?"
- "Add a block for a customer quote, with its contract in `design/components/`."
- "What did `/about-us/accessibility` contain on the old site?"

## Open before go-live

- A1 — tags, analytics and consent: choose which containers (GTM-TPV7WCR, GTM-TPB3F85G), pixels, DataGrail
- A2 — Virtual Assistant: enable the Salesforce/botframework chat; the launcher renders, the bot is not loaded.
- A3 — Request-information form: provide the lead submit endpoint and consent copy; the form UI is live,
- Go-live: point the production domain at the aem.live origin (DNS/CDN) when ready.

## Deliberate differences from the old site

Anything not listed here was meant to match the old site; a difference that is not listed is a defect.

- **Not rebuilt:** /api/session, /events, /_sec/verify (Akamai bot manager + session beacons) — platform beacons of the source CDN; no consumer on EDS
- **Not rebuilt:** my.SNHU / Brightspace login links — session-bound app; links kept to the source app
- **Decision:** E2 link audit — decisions (2026-12-16) (`stardust/direction.md`)

## Blocks as delivered

Counted from the delivered `content/` documents. Each block's contract is `design/components/<name>.json`
(parts, author fields, looks). A variant marked `*` is used in content but not declared there; one marked `†` is
migration debt: a one-off look reproduced from the old site on the pages `stardust/replica/design-debt.json` lists.
Which page uses what: `stardust/site-index.json`, or
`node stardust/scripts/rollout/site-index.mjs --pages-using <block>`.

| Block | What it is | Pages | Variants used |
|---|---|---|---|
| accordion |  | 65 | classic, faq, program, open, references |
| breadcrumb | Breadcrumb — the classic template's trail of parent links | 60 | wide* |
| calculator |  | 4 | aside |
| cards |  | 1 | values, badges |
| carousel | Video carousel (`carousel`, article template, media library) | 8 | video† |
| catalog-embed | Appends a stylesheet or script element to the head once | 1 | — |
| choice-deck |  | 1 | — |
| columns |  | 5 | lists |
| contact | Contact | 30 | groups |
| copy | Copy | 19 | right, left, gap |
| costs | presentational clones carry no Experience Workspace instrumentation | 25 | — |
| cta-row | CTA row | 2 | — |
| deck |  | 36 | cards*, minimal*, cols-3*, cols-2*, quotes, stories, gray*, cols-1*, byline, inline*, center*, video*, lead*, news*, cols-4*, linked*, … (+11) |
| explore |  | 1 | — |
| faculty | Faculty | 1 | — |
| feature | Feature | 22 | card*, boxed, teaser, gray*, bleed, right*, minimal*, linked*, header* |
| finder |  | 32 | panel* |
| grid | Groups runs inside a column | 25 | title-gap*, cols-4-4-4*, icon-cards*, cols-6-6, cols-8-4, cols-9-3, photo*, center-text*, cont*, flow, cols-3-9, links, nowrap* |
| hero | Hero | 38 | box, subtitle, kicker |
| inner-nav | In-page navigation | 25 | — |
| inquiry | Inquiry | 3 | — |
| lead-form | Lead form | 1 | — |
| link-card | Link card | 32 | — |
| masthead | Masthead | 34 | cover*, title*, small*, subtitle* |
| page-title | Page title | 25 | — |
| panels | Panels | 5 | cols-3*, cols-2*, finder*, stat |
| program-finder | Program finder | 1 | — |
| programs | Programs | 16 | — |
| related-links | Related links | 1 | — |
| search |  | 1 | — |
| stats | Statistics | 25 | aside |
| table | Table | 17 | inline, no-header |
| teasers |  | 26 | news, programs |
| term-start | Term start | 2 | — |
| terms | Terms | 1 | — |
| testimonials | Testimonials block | 22 | — |
| text-card | Text card | 12 | small, box, right* |
| vtabs |  | 25 | — |

In `blocks/` but used by no content document: video, widget.

No contract in `design/components/`: explore, search.

## Building something new

Build new pages and blocks from the design system in `design/`, not from the old site or another block's CSS.

- **Intent and rules:** `design/DESIGN.md` and `design/PRODUCT.md`.
- **Values:** the tokens in `design/tokens/`, used through `styles/tokens.css`. Never hard-code a value a token holds; after a token change, regenerate with `node stardust/scripts/stardust/design-tokens.mjs css`.
- **Blocks:** reuse a block and its declared looks before writing a new one; its contract lists the parts and the fields an author fills. Never put a `†` look on a new page.
- **A new block gets a contract:** `node stardust/scripts/stardust/design-seed.mjs blocks` drafts one for each block folder without it; complete it before the block ships.
- **Before shipping:** `node stardust/scripts/stardust/design-validate.mjs design --drift --content content` compares each contract with its block's CSS and flags debt looks on pages the register does not list; the `*` marks above add what authors put in content.

Page types (`design/context.json`):

| Page type | What it is | Built from |
|---|---|---|
| article | — | — |
| form | — | — |
| landing | — | — |
| listing | — | — |
| program | — | — |
| static | — | — |
| unique | — | — |

## Where to look

| Question | Read |
|---|---|
| What is left to do, and what was verified | `stardust/rollout/report.md` |
| Why the site is built the way it is | `stardust/direction.md`, `stardust/eds-conversion-log.md` |
| What happened, day by day | `stardust/journal.md` |
| How to build a new page or block | `design/`, § Building something new above |
| How a block is authored | `design/components/<name>.md` |
| Which pages use a block, which blocks a page uses | `stardust/site-index.json`, `content/` |
| Forms, search, listings, embeds | `stardust/dynamic-features.md`, `stardust/qa/dynamics-report.md` |
| Analytics, tags and consent | `stardust/martech-handoff.md` |
| Where an old URL went | `stardust/redirects.tsv` |
| What the old page contained | `stardust/current/pages` |
| How a page was compared with the old one | `stardust/replica/gates` |

When a record under `stardust/` and the code or `content/` disagree, the code and `content/` are what was delivered;
the records describe the plan and the checks at the time.

## Words the records use

| Term | Meaning |
|---|---|
| archetype | the one page per template that was rebuilt and checked first; the other pages of the template follow it |
| template | a group of source pages sharing one layout; also the `Template` page metadata |
| sibling | a page rendered from its template's archetype (Path A′) rather than rebuilt on its own |
| Path A / A′ / B | how a page was rendered: approved archetype / sibling of an archetype / one-off render |
| canon | the shared design decisions (chrome, buttons, cards, tokens) every page reuses |
| chrome | the header and footer, authored as the `nav` and `footer` documents |
| register | the inconsistency register: the only design changes a same-design migration was allowed to make |
| residual | a measured difference from the source that was accepted, with the reason recorded |
| gate | an automated comparison of the new page with the source (pixels, text, layout) that had to pass |
| round, iter | one gate attempt; `iter3` is the third |
| Δh | page height difference between source and new page, in pixels |
| unit | a repeated element (a card, a row) whose copies were checked one by one |
| interim | works now, with a simpler mechanism than the source (for example authored rows instead of a feed) |
| scaffolded-awaiting-owner | built and switched off until the owner supplies something (an endpoint, an id, a decision) |
| decided-out | deliberately not rebuilt (for example a signed-in area that stays on the old application) |
| content-pending | code delivered, page content not yet imported |
| EW1–EW10 | editability rules: block code moves authored elements instead of rebuilding them, so the editor keeps working |
| source parity | a quality finding the old site has too; recorded, not fixed by the migration |
| contract | a block's entry in `design/components/`: its parts, the fields an author fills, its looks |
| look | a declared visual variant of a block, set by a class on the block in content |
| migration debt | a one-off look reproduced from the old site on listed pages only; new content never uses it |

## What the repo still needs from `stardust/`

- `stardust/` is listed in `.hlxignore`: nothing in it is served or loaded by a page.
- `npm run lint:tokens` runs `node stardust/scripts/stardust/design-tokens.mjs check`: keep that file, or remove the script from `package.json`.
- `npm run lint:breakpoints` runs `node stardust/scripts/replica/breakpoint-lint.mjs`: keep that file, or remove the script from `package.json`.
- Everything else is records and evidence. Keep it while questions about the migration are likely: it is what an agent reads to answer them.
- To re-run the checks, install the stardust plugin (`adobe/skills`) and run its `qa` skill against the live site. The comparison gates measure against the old site, so they only work while it is still online.
- `stardust/learnings.md` holds notes for the tool's maintainers (5 pending), not open items for this site.
