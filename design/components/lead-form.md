---
id: lead-form
version: 0.1.0
lifecycle: interim
---

# Lead form

## 1. Requirements

Classic template, form archetype: the request-information lead form (`.lead-form`,
stardust/prototypes/admission-request-information.css + form.js); encoded by
stardust/scripts/local/eds-form.mjs. Dynamic feature f-request-info (stardust/dynamic-features.md
row 8): rebuild-native, interim — the UI and the source's client validation are rebuilt, the submit
is held until the owner supplies the lead endpoint (decision A3).

## 2. Rules and reasons

- One row per control group, in source order; authored texts (labels, legends, option labels of
  choices, notes, messages, consent, button labels) are moved into the form, never rebuilt.
- Select option lists and the program catalogue are data (the source's Vue data blobs), read from
  the JSON the `data` row names; a form control cannot host authored nodes.
- The cascade (attend → degree level → area of study → program) refills the next select from the
  catalogue; areas lead with "Undecided" and "All Subjects" as on the source.
- Buttons keep the authored label as a paragraph under a transparent native button (no button hosts
  authored text).
- The first-name field takes focus on load (the source focuses it once the program is restored).
