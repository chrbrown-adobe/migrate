let instance = 0;

/**
 * Transfer-credit calculator (program template): a title row, then one row per step
 * (credits | savings | what it means), then an optional one-cell note. A step's credits cell may
 * carry a second paragraph — the unit, read to screen readers only. The steps are a radio rail;
 * choosing one shows its savings and its text (the source's estimator, static figures).
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .calculator-steps')) return;
  instance += 1;
  const title = document.createElement('div');
  title.className = 'calculator-title';
  const amounts = document.createElement('div');
  amounts.className = 'calculator-amounts';
  const steps = document.createElement('fieldset');
  steps.className = 'calculator-steps';
  const descs = document.createElement('div');
  descs.className = 'calculator-descs';
  const note = document.createElement('div');
  note.className = 'calculator-note';
  const panes = [];
  let n = 0;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 3) {
      (n === 0 ? title : note).append(...cells[0].childNodes);
      return;
    }
    const i = n;
    const id = `calculator-${instance}-${i}`;
    const amount = document.createElement('div');
    amount.className = 'calculator-amount';
    amount.append(...cells[1].childNodes);
    const desc = document.createElement('div');
    desc.className = 'calculator-desc';
    desc.append(...cells[2].childNodes);
    const step = document.createElement('div');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = `calculator-${instance}`;
    input.id = id;
    input.checked = i === 0;
    const label = document.createElement('label');
    label.htmlFor = id;
    const [shown, ...unit] = [...cells[0].children];
    if (shown) label.append(shown);
    else label.append(...cells[0].childNodes);
    if (unit.length) {
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.append(...unit);
      label.append(sr);
    }
    step.append(input, label);
    steps.append(step);
    amounts.append(amount);
    descs.append(desc);
    panes.push([amount, desc]);
    input.addEventListener('change', () => {
      panes.forEach((els, k) => els.forEach((el) => { el.hidden = k !== i; }));
    });
    if (i > 0) {
      amount.hidden = true;
      desc.hidden = true;
    }
    n += 1;
  });
  const heading = title.querySelector('h2, h3, h4') || title;
  const legend = document.createElement('legend');
  legend.className = 'sr-only';
  heading.childNodes.forEach((node) => legend.append(node.cloneNode(true)));
  legend.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((a) => {
      if (a.name.startsWith('data-')) el.removeAttribute(a.name);
    });
  });
  steps.prepend(legend);
  block.replaceChildren(title, amounts, steps, descs, ...(note.childNodes.length ? [note] : []));
}
