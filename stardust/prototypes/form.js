// SNHU replica — form archetype: the lead form rebuilt native (stardust/dynamic-features.md row 8, f-request-info:
// rebuild-native, interim). The source's cascade — how you attend → degree level → area of study → program — reads
// the catalogue captured from the source (data-programs); a filled required select shows the valid tick; a control
// is validated when it loses focus, with the source's own messages. The submit is HELD: the form has no action and posts nowhere
// until the owner wires the lead endpoint (decision A3) — it validates in place and stops.
(() => {
  const form = document.querySelector('.lead-form');
  if (!form) return;
  const $ = (id) => form.querySelector(`#${id}`);
  const chain = ['inqAppModality', 'inqAppProgramGroup', 'inqAppCategory', 'inqAppExpAchievement'].map($);
  const markValid = (sel) => sel.closest('.lead-form__group')?.classList.toggle('is-valid', Boolean(sel.value));
  let rows = null;
  const load = () => rows || fetch(form.dataset.programs).then((r) => r.json()).then((d) => { rows = d.rows; return rows; });
  const fill = (sel, opts) => {
    const placeholder = sel.options[0];
    sel.replaceChildren(placeholder, ...opts.map(([v, t]) => new Option(t, v)));
    sel.disabled = opts.length === 0;
    sel.value = '';
    markValid(sel);
  };
  // columns: location, level, levelValue, area, areaValue, program, programValue
  const KEYS = [[0, null], [2, 1], [4, 3], [6, 5]];
  const optionsFor = (all, depth) => {
    let r = all;
    for (let i = 0; i < depth; i += 1) if (chain[i].value !== 'all') r = r.filter((row) => row[KEYS[i][0]] === chain[i].value);
    const [vi, ti] = KEYS[depth];
    const m = new Map();
    r.forEach((row) => { if (!m.has(row[vi])) m.set(row[vi], row[ti]); });
    // alphabetical, as the source lists them; areas lead with "Undecided" and "All Subjects" (every program)
    const list = [...m].sort((a, b) => a[1].localeCompare(b[1], 'en'));
    if (depth !== 2) return list;
    return [...list.filter(([, t]) => t === 'Undecided'), ['all', 'All Subjects'], ...list.filter(([, t]) => t !== 'Undecided')];
  };
  if (form.dataset.programs && chain.every(Boolean)) {
    chain.forEach((sel, i) => sel.addEventListener('change', async () => {
      markValid(sel);
      if (i === chain.length - 1) return;
      const all = await load();
      fill(chain[i + 1], sel.value ? optionsFor(all, i + 1) : []);
      for (let j = i + 2; j < chain.length; j += 1) fill(chain[j], []);
    }));
  }
  form.querySelectorAll('.lead-form__select').forEach((sel) => {
    if (!chain.includes(sel) && sel.required) sel.addEventListener('change', () => markValid(sel));
  });
  // floating labels stay lifted once a field holds a value (the source's validElement state)
  form.querySelectorAll('.lead-form__input').forEach((inp) => {
    const sync = () => inp.classList.toggle('is-filled', inp.value !== '');
    inp.addEventListener('input', sync);
    sync();
  });
  // client validation as the source runs it: a control is checked when it loses focus — empty and required → its
  // data-error-required message (else "<label> is required."), a pattern miss → data-error-pattern; red border, the
  // message under the field; a valid one is marked valid (selects show the tick, labels stay lifted)
  const labelOf = (c) => form.querySelector(`label[for="${c.id}"]`)?.textContent.trim() || c.name;
  const check = (c) => {
    if (c.disabled || c.type === 'radio' || c.type === 'checkbox') return true;
    const g = c.closest('.lead-form__group');
    const slot = g?.querySelector('.lead-form__error');
    let msg = '';
    if (c.required && !c.value) msg = c.dataset.errorRequired || `${labelOf(c)} is required.`;
    else if (c.value && c.pattern && !new RegExp(`^(?:${c.pattern})$`).test(c.value)) msg = c.dataset.errorPattern || '';
    c.classList.toggle('is-invalid', Boolean(msg));
    c.classList.toggle('is-valid', !msg && c.value !== '');
    if (c.tagName === 'SELECT') g?.classList.toggle('is-valid', !msg && c.value !== '');
    if (slot) slot.textContent = msg;
    return !msg;
  };
  form.addEventListener('focusout', (e) => { if (e.target.matches('.lead-form__input, .lead-form__select')) check(e.target); });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); // held: no endpoint until the owner wires it (A3)
    const bad = [...form.querySelectorAll('.lead-form__input, .lead-form__select')].filter((c) => !c.closest('[hidden]')).map(check).includes(false);
    if (bad) form.querySelector('.is-invalid')?.focus();
  });
})();
