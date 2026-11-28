// Keyboard and pointer input. Held keys give the run direction and the hide
// crouch; one-shot presses (jump, gobble, start/restart, pause) are queued as
// bit flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice. Pointer: press left/right thirds to run, tap
// the middle (or anywhere on menus) to jump / confirm.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_GOBBLE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const GOBBLE = new Set(['KeyG', 'ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Enter', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let down = false;
  let pointerDir = 0;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (DOWN.has(event.code)) down = true;
    else if (JUMP.has(event.code)) {
      // Space is both jump (in play) and confirm (on the title/end screens):
      // queue both flags and let the loop use the one its screen needs.
      if (!event.repeat) {
        actions |= ACTION_JUMP;
        if (event.code === 'Space') actions |= ACTION_CONFIRM;
      }
    } else if (GOBBLE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_GOBBLE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (DOWN.has(event.code)) down = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    down = false;
    pointerDir = 0;
  });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width);
    actions |= ACTION_CONFIRM;
    if (x < 0.33) pointerDir = -1;
    else if (x > 0.66) pointerDir = 1;
    else actions |= ACTION_JUMP;
  });
  const releasePointer = () => {
    pointerDir = 0;
  };
  target.addEventListener('pointerup', releasePointer);
  target.addEventListener('pointercancel', releasePointer);
  target.addEventListener('pointerleave', releasePointer);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      const keys = (right ? 1 : 0) - (left ? 1 : 0);
      return keys !== 0 ? keys : pointerDir;
    },
    /** True while the hide/crouch key is held. */
    hiding() {
      return down;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
