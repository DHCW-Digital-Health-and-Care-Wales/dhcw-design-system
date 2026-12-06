// Text helpers for markup tests, so they check what people get rather than how the
// markup is put together.
//
// spokenText: the text a screen reader gets from an element's content, as the
// accessible name of a button or link is built from it: everything except subtrees
// with aria-hidden="true" or the hidden attribute. (A simplified accessible name: no
// aria-label, aria-labelledby or CSS. Use the browser tests for the real one.)
//
// shownText: the text sighted users see: everything except visually hidden text and
// subtrees with the hidden attribute. The element itself is always read (a toggle is
// rendered with hidden until the script shows it).

function collect(node, skip, isRoot = false) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || (!isRoot && skip(node))) return '';
  return [...node.childNodes].map((child) => collect(child, skip)).join('');
}

const tidy = (text) => text.replace(/\s+/g, ' ').trim();

export function spokenText(element) {
  return tidy(collect(element, (el) => el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden'), true));
}

export function shownText(element) {
  return tidy(collect(element, (el) => el.classList.contains('nhsw-visually-hidden') || el.hasAttribute('hidden'), true));
}
