// SNHU replica — static archetype interactions observed on the source: the requirements / FAQ accordions (the
// trigger toggles aria-expanded and its panel's hidden state, one item independent of the others), as on the listing.
(() => {
  // the source has every Oswald weight of its menu loaded at rest (the mega-menu headings render 600/700 when opened)
  if (document.fonts) ['600 1rem Oswald', '700 1rem Oswald'].forEach((f) => document.fonts.load(f));
  document.querySelectorAll('.faq__trigger').forEach((btn) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (panel) panel.hidden = !open;
  }));
})();
