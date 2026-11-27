// Keyboard and mouse input, reduced to one frame of intent: which way the turkey
// leans, whether it should jump, slide or hide, and one-shot actions (confirm,
// pause, mute, difficulty) the screens consume. Clicks on the canvas count as jump
// during play and as confirm on the menus, so the whole game works with a mouse.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_DIFFICULTY = 8;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(canvas, hooks) {
  const held = new Set();
  let jumpBuffered = false;
  let jumpBufferTime = 0;
  let actions = 0;
  let clickPoint = null;

  function keyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) {
      jumpBuffered = true;
      jumpBufferTime = 0.12;
    }
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
    if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      actions |= ACTION_DIFFICULTY;
      hooks.onDifficulty(Number(event.code.slice(-1)) - 1);
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function pointerDown(event) {
    clickPoint = hooks.toField(event.clientX, event.clientY);
    jumpBuffered = true;
    jumpBufferTime = 0.12;
    actions |= ACTION_CONFIRM;
  }

  function blur() {
    held.clear();
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointerdown', pointerDown);

  return {
    /** -1 slow, 0 cruise, 1 fast; the turkey never runs backwards. */
    lean() {
      const left = [...LEFT_KEYS].some((code) => held.has(code));
      const right = [...RIGHT_KEYS].some((code) => held.has(code));
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    down() {
      return [...DOWN_KEYS].some((code) => held.has(code));
    },
    takeJump(dt) {
      if (jumpBufferTime > 0) jumpBufferTime -= dt;
      else jumpBuffered = false;
      if (!jumpBuffered) return false;
      jumpBuffered = false;
      return true;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      if (!clickPoint) return null;
      const point = clickPoint;
      clickPoint = null;
      return point;
    },
  };
}
