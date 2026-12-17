# Prototype gate — every crafted prototype, 360px

2026-12-15T21:35:33.124Z · **7 PASS / 0 FAIL / 0 error of 7**

Verdict: pixel criterion (aligned % ≤ 10 AND total offset ≤ the bound; alignment not used: unaligned % ≤ 10) AND |Δh| ≤ 5% of origin height AND clipped ≤ 0 (+ documented allowance)

Calibration — pixel-only verdict (criteria 1+2): **7 PASS**; full verdict (1–4): **7 PASS**. Failing by criterion: pixel 0, height 0, clip 0, content 0; fonts dead on the source — reported, not failing: 3 (Inter-fallback [origin], OpenSansFallback [origin], OswaldFallback [origin]); content n/a (origin not probed) 0; **units not declared 1 of 7** (no repeated-unit family applies: the check did not run on them); pixel criterion met only thanks to alignment (unaligned % over the threshold): 0.
| page | template | tier | origin | browser | pixel % aligned (unaligned) [text] | offsets | Δh px | clipped | content | units | verdict | reasons |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/online-degrees-bachelors-proposed.html` | - | - | stitch-live | chrome | 0 | - | 1 | 0 | n/a | off 0 hidden 0 missing 0 (7 families checked) | PASS | (reported) font-dead-on-source:OpenSansFallback; (reported) font-dead-on-source:OswaldFallback |
| `/admission-request-information-proposed.html` | - | - | stitch-live | chrome | 0 | - | 0 | 0 | n/a | off 0 hidden 0 missing 0 (2 families checked) | PASS | - |
| `/admission-online-proposed.html` | - | - | stitch-live | chrome | 0 | - | 1 | 0 | n/a | off 0 hidden 0 missing 0 (2 families checked) | PASS | - |
| `/admission-academic-catalogs-proposed.html` | - | - | stitch-live | chrome | 0 | - | 0 | 0 | n/a | not declared | PASS | (reported) units: no family declared for this page — the repeated-unit check did not run |
| `/consumer-information-withdrawal-policy-proposed.html` | - | - | stitch-live | chrome | 0 | - | 0 | 0 | n/a | off 0 hidden 0 missing 0 (1 family checked) | PASS | - |
| `/index-proposed.html` | - | - | stitch-live | chrome | 0.1 | - | 0 | 0 | n/a | off 0 hidden 0 missing 0 (5 families checked) | PASS | (reported) font-dead-on-source:Inter-fallback |
| `/online-degrees-bachelors-bs-in-business-administration-proposed.html` | - | - | stitch-live | chrome | 1.94 | - | 1 | 0 | n/a | off 0 hidden 0 missing 0 (4 families checked) | PASS | (reported) font-dead-on-source:Inter-fallback |
