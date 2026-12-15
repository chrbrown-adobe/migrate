export default function decorate(block) {
  // Create the wrapper div and paragraph
  const wrapper = document.createElement('div');
  const p = document.createElement('p');
  p.textContent = 'Mandatory Content';
  wrapper.append(p);

  // Insert as the first div in the block
  block.prepend(wrapper);
}