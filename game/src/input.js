// Keyboard and pointer input for a three-lane runner. Lane changes and jumps are
// one-shot presses queued as flags, so a press between two frames is never lost and
// never counted twice; a click on the left or right third of the screen changes lane,
// a click in the middle jumps, and a click anywhere confirms (start / restart).

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_LEFT = 8;
export const ACTION_RIGHT = 16;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const JUMP = new Set(['ArrowUp', 'KeyW', 'Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let actions = 0;

  function queue(flag, event) {
    actions |= flag;
    if (event) event.preventDefault();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (LEFT.has(event.code)) queue(ACTION_LEFT, event);
    else if (RIGHT.has(event.code)) queue(ACTION_RIGHT, event);
    else if (JUMP.has(event.code)) queue(ACTION_JUMP, event);
    else if (CONFIRM.has(event.code)) queue(ACTION_CONFIRM, event);
    else if (PAUSE.has(event.code)) queue(ACTION_PAUSE, event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.33) actions |= ACTION_LEFT;
    else if (x > 0.67) actions |= ACTION_RIGHT;
    else actions |= ACTION_JUMP;
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
