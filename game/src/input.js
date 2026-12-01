// Keyboard, mouse and touch, turned into the one shape the world reads:
// { dir, targetX, dash } plus edge-triggered actions the loop consumes once.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DASH = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas, toField) {
  const keys = new Set();
  let actions = 0;
  let pointerClient = null;

  function press(action) {
    actions |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      press(ACTION_CONFIRM | ACTION_DASH);
    } else if (event.code === 'KeyP' || event.code === 'Escape') press(ACTION_PAUSE);
    else if (event.code === 'KeyM') press(ACTION_MUTE);
    else if (event.code === 'KeyR') press(ACTION_RESTART);
    else if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') event.preventDefault();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointer(event) {
    pointerClient = { x: event.clientX, y: event.clientY };
  }

  function onPointerDown(event) {
    onPointer(event);
    press(ACTION_CONFIRM | ACTION_DASH);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerleave', () => {
    pointerClient = null;
  });

  return {
    /** -1, 0 or 1 from the arrow / A-D keys. */
    direction() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Field x the pointer steers toward, or null when it never pointed. */
    pointerTarget() {
      if (!pointerClient) return null;
      return toField(pointerClient.x, pointerClient.y).x;
    },
    /** The actions since the last call, then cleared. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
