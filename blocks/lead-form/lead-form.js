/**
 * Lead form (request-information; dynamic feature f-request-info, rebuild-native, interim —
 * decision A3): the form renders and validates like the source but posts nowhere until the
 * owner wires the lead endpoint (no action, data-endpoint="pending", the submit stops after
 * validation).
 *
 * Rows (one per control group, in order): cell 1 the authored text (label; legend + a list of the
 * choice labels; message, note, heading, consent, button text), cell 2 the configuration
 * `<kind> [<name>] [flags]`, cell 3 the validation messages (one paragraph each: required, then
 * pattern — `msg=pattern` when only a pattern message), cell 4 the initial value (selected option
 * text). Kinds: select, text, tel, email, number, radio, checkbox, message, note, heading, button,
 * submit, consent, config, data. Flags: required, disabled, hidden, inline, autofocus, row,
 * row-hidden, col=lg-6[,sm-3], autocomplete=, pattern=, inputmode=, values=a|b, checked=a.
 * The `data` row names the JSON with the select option lists (by control name) and the program
 * catalogue of the attend → degree level → area → program cascade.
 * @ew-exempt cells 2–4 are configuration (type, validation messages shown by the validator, the
 *   initial value); select option lists come from the data JSON (a form control cannot host
 *   authored nodes) and a select's label also shows as its placeholder option
 * @param {Element} block
 */
const FLAGS = ['required', 'disabled', 'hidden', 'inline', 'autofocus', 'row', 'row-hidden'];
const CONTROLS = ['select', 'text', 'tel', 'email', 'number', 'radio', 'checkbox'];
const textOf = (node) => (node?.textContent || '').replace(/\s+/g, ' ').trim();

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === true) e.setAttribute(k, '');
    else if (v !== false && v !== undefined && v !== null) e.setAttribute(k, v);
  });
  e.append(...kids);
  return e;
}

function parseConfig(text) {
  const tokens = textOf({ textContent: text }).split(' ').filter(Boolean);
  const conf = { kind: (tokens.shift() || '').toLowerCase(), flags: new Set(), attrs: {} };
  tokens.forEach((t) => {
    const i = t.indexOf('=');
    if (i > 0) conf.attrs[t.slice(0, i)] = t.slice(i + 1);
    else if (FLAGS.includes(t)) conf.flags.add(t);
    else if (!conf.name) conf.name = t;
  });
  return conf;
}

// the delivery unwraps a cell's only paragraph: bare inline content is moved into a paragraph
// again so every authored text sits in a <p>
function normalizeCell(cell) {
  if (!cell || [...cell.children].some((c) => /^(P|H[1-6]|UL|OL)$/.test(c.tagName))) return cell;
  if (!textOf(cell)) return cell;
  const para = document.createElement('p');
  para.append(...cell.childNodes);
  cell.append(para);
  return cell;
}

let rowCount = 0;
// a wrapper for an authored paragraph used as a control's visible or screen-reader label
function labelWrap(cell, id, cls) {
  const para = cell?.querySelector('p');
  const wrap = el('div', { class: cls });
  if (para) {
    para.id = `${id}-label`;
    wrap.append(para);
  }
  return wrap;
}

function errorSlot() {
  return el('span', { class: 'lead-form-error', 'aria-live': 'polite' });
}

// validation messages (cell 3): kept as hidden authored paragraphs; the validator reads them
function messagesOf(cell, conf, control) {
  if (!cell) return null;
  const paras = [...cell.querySelectorAll('p')];
  if (!paras.length) return null;
  const order = conf.attrs.msg === 'pattern' ? ['pattern'] : ['required', 'pattern'];
  paras.forEach((para, i) => {
    if (order[i]) para.dataset.message = order[i];
  });
  const wrap = el('div', { class: 'lead-form-messages', hidden: true });
  wrap.append(...paras);
  control.leadMessages = wrap;
  return wrap;
}

function buildSelect(cells, conf, data) {
  const id = conf.name;
  const label = labelWrap(cells[0], id, 'sr-only');
  const select = el('select', {
    class: 'lead-form-select',
    id,
    name: id,
    required: conf.flags.has('required'),
    disabled: conf.flags.has('disabled'),
    'aria-labelledby': `${id}-label`,
  });
  select.append(new Option(textOf(label), ''));
  (data.options?.[id] || []).forEach(([v, t]) => select.append(new Option(t, v)));
  const initial = textOf(cells[3]);
  if (initial) {
    const o = [...select.options].find((x) => x.value && x.text === initial);
    if (o) o.selected = true;
    select.dataset.initial = initial;
  }
  const group = el('div', { class: 'lead-form-group field' }, label, select);
  const msgs = messagesOf(cells[2], conf, select);
  group.append(errorSlot());
  if (msgs) group.append(msgs);
  return group;
}

function buildInput(cells, conf) {
  const id = conf.name;
  const { autocomplete, pattern, inputmode } = conf.attrs;
  const input = el('input', {
    class: 'lead-form-input',
    type: conf.kind,
    id,
    name: id,
    autocomplete,
    pattern,
    inputmode,
    required: conf.flags.has('required'),
    disabled: conf.flags.has('disabled'),
    'aria-labelledby': `${id}-label`,
  });
  if (conf.flags.has('autofocus')) input.dataset.autofocus = '';
  const label = labelWrap(cells[0], id, 'lead-form-float');
  label.addEventListener('click', () => input.focus());
  const group = el('div', { class: 'lead-form-group field' }, input, label, errorSlot());
  const msgs = messagesOf(cells[2], conf, input);
  if (msgs) group.append(msgs);
  return group;
}

function buildChoices(cells, conf) {
  const { name } = conf;
  const list = cells[0]?.querySelector('ul, ol');
  const legend = labelWrap(cells[0], name, 'lead-form-legend');
  const fieldset = el('fieldset', { class: 'lead-form-fieldset', 'aria-labelledby': `${name}-label` });
  if (!legend.children.length) fieldset.removeAttribute('aria-labelledby');
  else fieldset.append(legend);
  const values = conf.attrs.values ? conf.attrs.values.split('|') : null;
  const checked = (conf.attrs.checked || '').split('|').filter(Boolean);
  const inline = conf.flags.has('inline') ? ' inline' : '';
  const choices = el('div', { class: `lead-form-choices ${conf.kind}${inline}` });
  let first = null;
  if (list) {
    [...list.children].forEach((li, i) => {
      const value = values?.[i] ?? textOf(li);
      const id = `${name}-${value.replace(/[^A-Za-z0-9]+/g, '-')}`;
      const input = el('input', {
        class: 'lead-form-check',
        type: conf.kind,
        id,
        name,
        value,
        required: conf.flags.has('required'),
      });
      input.checked = checked.includes(value);
      first ||= input;
      const label = el('label', { for: id });
      label.append(...li.childNodes);
      li.append(input, label);
    });
    choices.append(list);
  }
  fieldset.append(choices);
  const group = el('div', { class: 'lead-form-group choices' }, fieldset, errorSlot());
  const msgs = first && messagesOf(cells[2], conf, first);
  if (msgs) group.append(msgs);
  return group;
}

// a text group (message, note, heading, consent, config): the authored nodes moved into a wrapper
function buildText(cells, kind) {
  const group = el('div', { class: `lead-form-group ${kind}` });
  group.append(...(cells[0]?.childNodes ? [...cells[0].childNodes] : []));
  return group;
}

// a button: the authored label stays a paragraph; a transparent native button covers it
function buildButton(cells, kind) {
  const id = `lead-form-${kind}-${rowCount += 1}`;
  const label = labelWrap(cells[0], id, 'lead-form-button-label');
  const button = el('button', {
    type: kind === 'submit' ? 'submit' : 'button',
    class: 'lead-form-button-control',
    'aria-labelledby': `${id}-label`,
  });
  const face = el('div', { class: `lead-form-button ${kind === 'submit' ? 'accent' : 'primary'}` }, label, button);
  return el('div', { class: `lead-form-group ${kind}` }, face);
}

// the cascade: attend → degree level → area of study → program, read from the catalogue
// (columns location, level, levelValue, area, areaValue, program, programValue)
const CHAIN = ['inqAppModality', 'inqAppProgramGroup', 'inqAppCategory', 'inqAppExpAchievement'];
const KEYS = [[0, null], [2, 1], [4, 3], [6, 5]];
function wireCascade(form, data) {
  const chain = CHAIN.map((id) => form.querySelector(`#${id}`));
  const rows = data.programs?.rows;
  if (!rows || !chain.every(Boolean)) return;
  const markValid = (sel) => sel.closest('.lead-form-group')
    ?.classList.toggle('is-valid', Boolean(sel.value));
  const optionsFor = (depth) => {
    let r = rows;
    for (let i = 0; i < depth; i += 1) {
      if (chain[i].value !== 'all') r = r.filter((row) => row[KEYS[i][0]] === chain[i].value);
    }
    const [vi, ti] = KEYS[depth];
    const m = new Map();
    r.forEach((row) => {
      if (!m.has(row[vi])) m.set(row[vi], row[ti]);
    });
    // alphabetical, as the source lists them; areas lead with "Undecided" and "All Subjects"
    const list = [...m].sort((a, b) => a[1].localeCompare(b[1], 'en'));
    if (depth !== 2) return list;
    return [...list.filter(([, t]) => t === 'Undecided'), ['all', 'All Subjects'],
      ...list.filter(([, t]) => t !== 'Undecided')];
  };
  const fill = (sel, opts, initial) => {
    sel.replaceChildren(sel.options[0], ...opts.map(([v, t]) => new Option(t, v)));
    sel.disabled = opts.length === 0;
    const pick = initial && [...sel.options].find((o) => o.value && o.text === initial);
    sel.value = pick ? pick.value : '';
    markValid(sel);
  };
  // initial state: each level filled for its parents (the authored initial values)
  for (let i = 1; i < chain.length; i += 1) {
    fill(chain[i], chain[i - 1].value ? optionsFor(i) : [], chain[i].dataset.initial);
  }
  chain.forEach((sel, i) => sel.addEventListener('change', () => {
    markValid(sel);
    if (i === chain.length - 1) return;
    fill(chain[i + 1], sel.value ? optionsFor(i + 1) : []);
    for (let j = i + 2; j < chain.length; j += 1) fill(chain[j], []);
  }));
}

// client validation as the source runs it: a control is checked when it loses focus — empty and
// required → its required message (else "<label> is required."), a pattern miss → its pattern
// message; red border, the message under the field; a valid one is marked valid
function wireValidation(form) {
  const messageOf = (c, kind) => {
    const para = c.leadMessages?.querySelector(`[data-message="${kind}"]`);
    return para ? textOf(para) : '';
  };
  const check = (c) => {
    if (c.disabled || c.type === 'radio' || c.type === 'checkbox') return true;
    const g = c.closest('.lead-form-group');
    const slot = g?.querySelector('.lead-form-error');
    let msg = '';
    if (c.required && !c.value) {
      const label = textOf(form.querySelector(`#${c.id}-label`));
      msg = messageOf(c, 'required') || `${label} is required.`;
    } else if (c.value && c.pattern && !new RegExp(`^(?:${c.pattern})$`).test(c.value)) {
      msg = messageOf(c, 'pattern');
    }
    c.classList.toggle('is-invalid', Boolean(msg));
    c.classList.toggle('is-valid', !msg && c.value !== '');
    if (c.tagName === 'SELECT') g?.classList.toggle('is-valid', !msg && c.value !== '');
    if (slot) slot.textContent = msg;
    return !msg;
  };
  form.querySelectorAll('.lead-form-select').forEach((sel) => {
    if (!CHAIN.includes(sel.id) && sel.required) {
      sel.addEventListener('change', () => sel.closest('.lead-form-group')
        ?.classList.toggle('is-valid', Boolean(sel.value)));
    }
  });
  // floating labels stay lifted once a field holds a value
  form.querySelectorAll('.lead-form-input').forEach((inp) => {
    const sync = () => inp.classList.toggle('is-filled', inp.value !== '');
    inp.addEventListener('input', sync);
    sync();
  });
  form.addEventListener('focusout', (e) => {
    if (e.target.matches('.lead-form-input, .lead-form-select')) check(e.target);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); // held: no endpoint until the owner wires it (A3)
    const bad = [...form.querySelectorAll('.lead-form-input, .lead-form-select')]
      .filter((c) => !c.closest('[hidden]')).map(check).includes(false);
    if (bad) form.querySelector('.is-invalid')?.focus();
  });
}

async function loadData(url) {
  if (!url) return {};
  try {
    const resp = await fetch(url);
    return resp.ok ? await resp.json() : {};
  } catch {
    return {};
  }
}

export default async function decorate(block) {
  if (block.querySelector(':scope > form')) return;
  const rows = [...block.children].map((row) => {
    const cells = [...row.children];
    [0, 2].forEach((i) => normalizeCell(cells[i]));
    return { row, cells, conf: parseConfig(cells[1]?.textContent || '') };
  });
  const dataRow = rows.find((r) => r.conf.kind === 'data');
  const data = await loadData(dataRow?.conf.name);
  const form = el('form', { class: 'lead-form-form', novalidate: true, 'data-endpoint': 'pending' });
  let current = form;
  rows.forEach(({ row, cells, conf }) => {
    const { kind } = conf;
    if (kind === 'data') {
      row.remove();
      return;
    }
    if (conf.flags.has('row') || conf.flags.has('row-hidden')) {
      current = el('div', { class: 'lead-form-row', hidden: conf.flags.has('row-hidden') });
      form.append(current);
    } else if (!conf.attrs.col) {
      current = form;
    }
    let group;
    if (kind === 'select') group = buildSelect(cells, conf, data);
    else if (CONTROLS.includes(kind) && ['radio', 'checkbox'].includes(kind)) {
      group = buildChoices(cells, conf);
    } else if (CONTROLS.includes(kind)) group = buildInput(cells, conf);
    else if (kind === 'submit' || kind === 'button') group = buildButton(cells, kind);
    else if (kind === 'config') {
      group = buildText(cells, 'config sr-only');
      group.setAttribute('aria-hidden', 'true');
      if (conf.name) form.dataset[conf.name.replace(/-([a-z])/g, (m, c) => c.toUpperCase())] = textOf(cells[0]);
    } else group = buildText(cells, kind || 'note');
    if (conf.flags.has('hidden')) group.hidden = true;
    if (conf.attrs.col) {
      group.classList.add('lead-form-col');
      conf.attrs.col.split(',').forEach((c) => group.classList.add(`col-${c}`));
    }
    if (group.matches('.field') && group.querySelector('select[required]')?.value) {
      group.classList.add('is-valid');
    }
    current.append(group);
    row.remove();
  });
  block.replaceChildren(form);
  wireCascade(form, data);
  wireValidation(form);
  // the source focuses the first name field once the program of interest is restored
  // (the section is shown only once loaded: wait for the field to render, at most ~2 s)
  const focus = form.querySelector('[data-autofocus]');
  let frames = 120;
  const tryFocus = () => {
    if (!focus || !focus.isConnected) return;
    if (focus.offsetParent) focus.focus({ preventScroll: true });
    else if (frames > 0) {
      frames -= 1;
      requestAnimationFrame(tryFocus);
    }
  };
  tryFocus();
}
