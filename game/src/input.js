// Keyboard and pointer input. Held state (the cast/reel button, aim keys)
// is polled every step; one-shot presses queue as bit flags so a tap
// between frames is never lost and never counted twice.

export const ACT = {
  PRESS: 1, // Space / Enter / pointer down — strike, confirm, start
  RELEASE: 2, // cast button let go — launch the cast
  PAUSE: 4,
  SHOP: 8,
  LOG: 16,
  MUTE: 32,
  RESTART: 64,
  BUY1: 128, BUY2: 256, BUY3: 512, BUY4: 1024,
  CLOSE: 2048,
};

const PRESS_KEYS = new Set(['Space', 'Enter']);
const ONE_SHOT = new Map([
  ['KeyP', ACT.PAUSE], ['KeyS', ACT.SHOP], ['KeyB', ACT.SHOP], ['KeyL', ACT.LOG], ['KeyM', ACT.MUTE],
  ['KeyR', ACT.RESTART], ['Digit1', ACT.BUY1], ['Digit2', ACT.BUY2],
  ['Digit3', ACT.BUY3], ['Digit4', ACT.BUY4], ['Escape', ACT.CLOSE],
]);

export function createInput(target, toLogical) {
  let held = false;
  let left = false;
  let right = false;
  let actions = 0;
  let pointer = null; // logical {x, y} once the mouse has moved

  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = true;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = true;
    else if (PRESS_KEYS.has(event.code)) {
      if (!event.repeat) { held = true; actions |= ACT.PRESS; }
    } else if (ONE_SHOT.has(event.code)) {
      if (!event.repeat) actions |= ONE_SHOT.get(event.code);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = false;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = false;
    else if (PRESS_KEYS.has(event.code)) {
      if (held) actions |= ACT.RELEASE;
      held = false;
    }
  });
  target.addEventListener('pointerdown', (event) => {
    pointer = toLogical(event);
    if (!held) actions |= ACT.PRESS;
    held = true;
  });
  target.addEventListener('pointermove', (event) => { pointer = toLogical(event); });
  window.addEventListener('pointerup', () => {
    if (held) actions |= ACT.RELEASE;
    held = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => { held = false; left = false; right = false; });

  return {
    held: () => held,
    aimDirection: () => (right ? 1 : 0) - (left ? 1 : 0),
    pointer: () => pointer,
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
