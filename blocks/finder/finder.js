let instance = 0;
const isCta = (el) => el.classList.contains('button-wrapper') || !!el.querySelector(':scope > a.button');

/**
 * Finder (classic template sidebar): "Find Your Program" — a title bar, one select per row
 * (label | list of options, the first option the placeholder) and the CTA row. The CTA keeps
 * its authored link (dynamic-features f-program-finder: client-only, navigates to the captured
 * program finder URL). The authored label paragraph names its select (aria-labelledby) and is
 * moved, visually hidden, as on the source.
 * @ew-exempt option labels: a native <select> cannot host authored nodes, so each option is
 * built from its list item; the authored list stays in the DOM (hidden) as the editable source
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .finder-body')) return;
  instance += 1;
  const head = document.createElement('div');
  head.className = 'finder-head';
  const body = document.createElement('div');
  body.className = 'finder-body';
  const form = document.createElement('div');
  form.className = 'finder-form';
  body.append(form);
  let n = 0;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    const kids = cells.flatMap((c) => [...c.children]);
    if (!kids.length) return;
    if (!form.children.length && !head.children.length
      && kids.every((el) => /^H[1-6]$/.test(el.tagName))) {
      head.append(...kids);
      return;
    }
    const field = document.createElement('div');
    field.className = 'finder-field';
    const list = kids.find((el) => el.tagName === 'UL' || el.tagName === 'OL');
    if (list) {
      n += 1;
      const id = `finder-${instance}-${n}`;
      const label = document.createElement('div');
      label.className = 'finder-label';
      label.id = `${id}-label`;
      label.append(...kids.filter((el) => el !== list));
      const select = document.createElement('select');
      select.className = 'finder-select';
      select.id = id;
      select.setAttribute('aria-labelledby', label.id);
      [...list.children].forEach((li, i) => {
        const o = document.createElement('option');
        o.textContent = li.textContent.trim();
        if (i === 0) {
          o.value = 'All';
          o.selected = true;
        }
        select.append(o);
      });
      const source = document.createElement('div');
      source.className = 'finder-options';
      source.hidden = true;
      source.append(list);
      field.append(label, select, source);
    } else {
      if (kids.some(isCta)) field.classList.add('finder-cta');
      field.append(...kids);
    }
    form.append(field);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), body);
}
