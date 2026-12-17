// SNHU replica — listing siblings: the /program-finder tool, client-only (dynamic-features
// f-program-finder): checkbox groups filter the captured results table by the row's data-locs /
// data-levels / data-cats; "Select All" checks its group; Clear All Filters resets; every link
// navigates to its captured program URL. Filter group headings toggle their panel.
(() => {
  const form = document.querySelector('.pf-filters');
  if (!form) return;
  const GROUPS = { pfLocations: 'locs', pfDegrees: 'levels', pfCategories: 'cats' };
  const picked = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)]
    .map((i) => i.value).filter((v) => v !== 'All');
  const apply = () => {
    const sel = Object.entries(GROUPS).map(([name, key]) => [key, picked(name)]);
    document.querySelectorAll('.pf-results tbody').forEach((tb) => {
      let any = false;
      tb.querySelectorAll('tr').forEach((tr) => {
        const ok = sel.every(([key, vals]) => !vals.length
          || (tr.dataset[key] || '').split(' ').some((v) => vals.includes(v)));
        tr.hidden = !ok;
        any = any || ok;
      });
      tb.hidden = !any;
    });
  };
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.value === 'All') {
      form.querySelectorAll(`input[name="${t.name}"]`).forEach((i) => { i.checked = t.checked; });
    }
    apply();
  });
  form.querySelectorAll('.pf-filters__submit').forEach((b) => b.addEventListener('click', apply));
  form.querySelectorAll('.pf-filters__reset').forEach((b) => b.addEventListener('click', () => {
    form.querySelectorAll('input[type=checkbox]').forEach((i) => { i.checked = false; });
    apply();
  }));
  form.querySelectorAll('.pf-group__trigger').forEach((btn) => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (panel) panel.hidden = !open;
  }));
})();
