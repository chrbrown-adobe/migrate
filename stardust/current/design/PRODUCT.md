<!-- stardust:provenance
  writtenBy:        stardust:extract
  writtenAt:        2026-12-15T16:54:21Z
  readArtifacts:
    - stardust/current/_brand-extraction.json
    - stardust/current/pages/ (100 live Playwright records)
  synthesizedInputs: []
  stardustVersion:  0.10.0
-->

# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

_provenance: inferred. Basis: captured navigation, CTAs and copy across 100 pages._

Prospective adult and online learners comparing degree programs and costs, transfer students and military learners, campus applicants, and current students looking for policies, calendars and catalogs.

## Product Purpose

Recruit and convert prospective students. The site explains ~200 online and campus programs, tuition and financial aid, transfer credit, and admission, and routes visitors to Request Info and Apply Now. It also hosts the required consumer information and policy disclosures.

## Positioning

"Flexible and affordable, SNHU offers over 200 career-focused programs to more than 200,000 learners online and on our 300-acre NH campus." It leads on affordability, career focus, transfer-friendliness (up to 90 credits) and flexibility.

## Capabilities and Constraints

- Program finder (client-side filtering), request-information form (Sitecore Forms API), course and degree detail pages with tuition tables and curriculum tabs.
- Academic catalog is a separate hash-routed app (/admission/academic-catalogs#/home).
- Third-party embeds: YouTube (privacy placeholders), an AI virtual assistant widget.

## Brand Commitments

- Register: **brand** (marketing and recruitment site).
- Observed personality: supportive, optimistic, practical, outcome-focused.
- Observed anti-references: nothing playful or edgy; no dark-mode aesthetic; no dense, data-heavy dashboards.

## Evidence on Hand

- stardust/current/pages/*.json and *.html: 100 live page records with rendered DOM
- stardust/current/assets/screenshots/: full-page captures and thumbnails
- stardust/current/_computed-styles.json: computed-style census of 100 pages at 1440px
- stardust/current/_brand-extraction.json, assets/logo.svg, assets/favicon.ico
- stardust/migration.json: page types and 26 module candidates

## Product Principles

_provenance: inferred. Basis: CTA frequency and page structure._

- Every page leads to Request Info or Apply.
- Cost and credit transparency come before persuasion.
- Real students carry the imagery.

## Accessibility & Inclusion

The site ships skip links, an accessibility services page and breadcrumbs. Content-free link labels and alt-text quality are tracked in stardust/current/brand-review.html § Tensions.
