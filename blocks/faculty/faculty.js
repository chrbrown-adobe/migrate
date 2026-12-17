/**
 * Faculty: an intro (h2 + copy) beside a list of people (photo, name, role, Q&A link).
 * Rows are classified by content: a row with an image is a person, the first row without one is
 * the intro.
 * @param {Element} block
 */
export default function decorate(block) {
  if (block.querySelector(':scope > .faculty-list')) return;
  const intro = document.createElement('div');
  intro.className = 'faculty-intro';
  const list = document.createElement('div');
  list.className = 'faculty-list';
  [...block.children].forEach((row) => {
    if (!row.querySelector('img')) {
      if (!intro.children.length) {
        [...row.children].forEach((cell) => intro.append(...cell.children));
      }
      return;
    }
    row.className = 'person';
    [...row.children].forEach((cell) => {
      cell.className = cell.querySelector('img') && !cell.textContent.trim() ? 'person-media' : 'person-text';
    });
    list.append(row);
  });
  block.replaceChildren(...(intro.children.length ? [intro] : []), list);
}
