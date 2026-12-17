/**
 * Term start (classic template, the source's `alert termStart`): a bordered row with the clock
 * icon beside the upcoming start dates. One row: icon cell | dates cell (one paragraph per date)
 * [| CTA cell: one button paragraph — the source's termStartCTA, the block gains `has-cta`].
 * The authored nodes are moved, never rebuilt.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .term-start-dates')) return;
  const icon = document.createElement('div');
  icon.className = 'term-start-icon';
  const dates = document.createElement('div');
  dates.className = 'term-start-dates';
  const cta = document.createElement('div');
  cta.className = 'term-start-cta';
  [...block.children].forEach((row) => {
    [...row.children].forEach((cell) => {
      const pic = cell.querySelector('picture, img');
      if (pic && !cell.textContent.trim()) {
        if (!icon.children.length) icon.append(pic);
        return;
      }
      const kids = [...cell.children];
      if (kids.length && kids.every((k) => k.classList.contains('button-wrapper'))) {
        cta.append(...kids);
        return;
      }
      [...cell.children].forEach((p) => {
        if (dates.children.length) dates.append(' '); // the source's inter-item space
        p.classList.add('term-start-item');
        dates.append(p);
      });
    });
  });
  if (cta.children.length) block.classList.add('has-cta');
  block.replaceChildren(
    ...(icon.children.length ? [icon] : []),
    dates,
    ...(cta.children.length ? [cta] : []),
  );
}
