# Dynamic features — plan

1. **Static first** (every archetype): all features degrade to a working static page.
2. **Chrome** (foundation): header menus, drawer and search widget in the header block; search results over the migrated query index.
3. **Program finder** (client-only widget) on home/program-finder pages; selects navigate to captured URLs.
4. **Request-info form** (widget, interim): UI rebuilt, submit held until A3.
5. **Martech** (before deploy): `martech-scaffold.mjs` writes `scripts/martech.js` from the contract, all disabled; `dynamics-check.mjs` verifies no tag host is requested on `/`.
Verification: dynamics-check parity per archetype; owner decisions A1–A3 in `dynamic-features.md`.
