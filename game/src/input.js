// FOOTFALL — input. One job: track which keys are held and which were just pressed.

const held = new Set();
const pressed = new Set();

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!held.has(e.key)) pressed.add(e.key);
    held.add(e.key);
  });
  window.addEventListener('keyup', (e) => held.delete(e.key));
  window.addEventListener('blur', () => held.clear());
}

export function isHeld(key) {
  return held.has(key);
}

/** True once per physical press; consumes the press. */
export function wasPressed(key) {
  if (!pressed.has(key)) return false;
  pressed.delete(key);
  return true;
}

/** The held walking direction, or null. Last-pressed wins among the four. */
const DIRS = [
  ['ArrowUp', 0, -1], ['w', 0, -1], ['W', 0, -1],
  ['ArrowDown', 0, 1], ['s', 0, 1], ['S', 0, 1],
  ['ArrowLeft', -1, 0], ['a', -1, 0], ['A', -1, 0],
  ['ArrowRight', 1, 0], ['d', 1, 0], ['D', 1, 0],
];
export function heldDirection() {
  let found = null;
  for (const [key, dx, dy] of DIRS) if (held.has(key)) found = { dx, dy };
  return found;
}
