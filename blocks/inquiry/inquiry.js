/**
 * Inquiry (classic sidebar lead form, dynamic feature f-request-info — UI only, the endpoint is
 * pending: nothing is sent). Rows, classified by content: a heading alone is the title; `label |
 * type` a text, tel or email field; `label | select | option list` a select; `question | radio |
 * option list` a radio group; `label | submit` the submit control; a paragraph alone the consent
 * note. Labels, questions, options of radio groups and the note are moved, never rebuilt.
 * @ew-exempt the type cells are configuration; select option lists become the select's options
 *   (a form control cannot host authored nodes); a field's label also shows as its placeholder
 * @param {Element} block
 */
const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function decorate(block) {
  if (block.querySelector(':scope > .inquiry-body')) return;
  const head = document.createElement('div');
  head.className = 'inquiry-head';
  const body = document.createElement('div');
  body.className = 'inquiry-body';
  const form = document.createElement('form');
  form.className = 'inquiry-form';
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', (e) => e.preventDefault());
  body.append(form);
  [...block.children].forEach((row, r) => {
    const cells = [...row.children];
    const type = textOf(cells[1]).toLowerCase();
    const field = document.createElement('div');
    field.className = 'inquiry-field';
    if (cells.length === 1) {
      const kids = [...cells[0].children];
      if (kids.length && kids.every((el) => /^H[1-6]$/.test(el.tagName)) && !form.children.length) {
        head.append(...kids);
        return;
      }
      field.classList.add('inquiry-note');
      field.append(...kids);
      form.append(field);
      return;
    }
    const label = cells[0].querySelector('p') || cells[0];
    const id = `inquiry-${slug(textOf(label)) || r}`;
    if (['text', 'tel', 'email'].includes(type)) {
      label.id = `${id}-label`;
      label.classList.add('inquiry-label');
      const input = document.createElement('input');
      input.type = type;
      input.id = id;
      input.name = id;
      input.required = true;
      input.placeholder = textOf(label);
      input.setAttribute('aria-labelledby', label.id);
      field.append(label, input);
    } else if (type === 'select') {
      label.id = `${id}-label`;
      label.classList.add('inquiry-label');
      const select = document.createElement('select');
      select.id = id;
      select.name = id;
      select.required = true;
      select.setAttribute('aria-labelledby', label.id);
      cells[2]?.querySelectorAll('li').forEach((li, i) => {
        const opt = document.createElement('option');
        opt.textContent = textOf(li);
        opt.value = i === 0 ? '' : textOf(li);
        select.append(opt);
      });
      field.append(label, select);
    } else if (type === 'radio' || type === 'checkbox') {
      const set = document.createElement('fieldset');
      const legend = document.createElement('div');
      legend.className = 'inquiry-legend';
      legend.id = `${id}-legend`;
      legend.append(label);
      set.setAttribute('aria-labelledby', legend.id);
      set.append(legend);
      const list = cells[2]?.querySelector('ul, ol');
      list?.querySelectorAll(':scope > li').forEach((li, i) => {
        const input = document.createElement('input');
        input.type = type;
        input.name = id;
        input.id = `${id}-${i}`;
        input.value = textOf(li);
        const lab = document.createElement('label');
        lab.htmlFor = input.id;
        lab.append(...li.childNodes);
        li.append(input, lab);
      });
      if (list) set.append(list);
      field.append(set);
    } else if (type === 'submit') {
      const btn = document.createElement('div');
      btn.className = 'inquiry-submit';
      btn.setAttribute('role', 'button');
      btn.tabIndex = 0;
      btn.append(label);
      field.append(btn);
    } else {
      field.append(...cells[0].childNodes);
    }
    form.append(field);
  });
  block.replaceChildren(...(head.children.length ? [head] : []), body);
}
