let instance = 0;

/**
 * Accordion: an optional title row (a heading alone), then one row per item (question | answer).
 * The authored question stays a paragraph inside the trigger (EW7: no <button> hosts authored
 * text); the trigger is a keyboard-operable role="button" wrapper. Panels open with a grid-rows
 * transition, as on the source.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .accordion-items')) return;
  instance += 1;
  const title = document.createElement('div');
  title.className = 'accordion-title';
  const items = document.createElement('div');
  items.className = 'accordion-items';
  let n = 0;
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    if (cells.length < 2) {
      if (!title.children.length && cells[0]) title.append(...cells[0].children);
      return;
    }
    const id = `accordion-${instance}-${n}`;
    const trigger = document.createElement('div');
    trigger.className = 'accordion-trigger';
    trigger.id = `${id}-t`;
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('tabindex', '0');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id);
    // a question authored as a heading stays that heading (the source's h3 > button): its text
    // moves into a button-role label inside it, and the heading into the trigger
    const kids = [...cells[0].children];
    const heading = kids.length === 1 && /^H[1-6]$/.test(kids[0].tagName) ? kids[0] : null;
    if (heading) {
      const label = document.createElement('span');
      label.className = 'accordion-label';
      label.id = `${id}-t`;
      label.setAttribute('role', 'button');
      label.setAttribute('tabindex', '0');
      label.setAttribute('aria-expanded', 'false');
      label.setAttribute('aria-controls', id);
      label.append(...heading.childNodes);
      heading.append(label);
      ['id', 'role', 'tabindex', 'aria-controls'].forEach((a) => trigger.removeAttribute(a));
    }
    trigger.append(...kids);
    const panel = document.createElement('div');
    panel.className = 'accordion-panel';
    panel.id = id;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-labelledby', `${id}-t`);
    const inner = document.createElement('div');
    inner.className = 'accordion-inner';
    const content = document.createElement('div');
    content.className = 'accordion-content';
    content.append(...cells[1].children);
    inner.append(content);
    panel.append(inner);
    items.append(trigger, panel);
    n += 1;
  });
  // a title with a kicker (em): the title line is its own span, as on the source
  title.querySelectorAll('h2, h3').forEach((h) => {
    const kicker = h.querySelector(':scope > em');
    if (!kicker || h.querySelector(':scope > .accordion-title-line')) return;
    const line = document.createElement('span');
    line.className = 'accordion-title-line';
    line.append(...[...h.childNodes].filter((node) => node !== kicker && node.nodeName !== 'BR'));
    h.append(line);
  });
  const toggle = (trigger) => {
    const open = String(trigger.getAttribute('aria-expanded') !== 'true');
    trigger.setAttribute('aria-expanded', open);
    trigger.querySelector('.accordion-label')?.setAttribute('aria-expanded', open);
  };
  items.addEventListener('click', (e) => {
    const trigger = e.target.closest('.accordion-trigger');
    if (trigger && !e.target.closest('a')) toggle(trigger);
  });
  items.addEventListener('keydown', (e) => {
    const trigger = e.target.closest('.accordion-trigger');
    if (trigger && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      toggle(trigger);
    }
  });
  // `accordion (open)`: the source serves its first item expanded
  if (block.classList.contains('open') && items.firstElementChild) toggle(items.firstElementChild);
  block.replaceChildren(...(title.children.length ? [title] : []), items);
}
