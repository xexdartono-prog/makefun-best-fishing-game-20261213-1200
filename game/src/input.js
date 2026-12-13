// input.js — keyboard and mouse, translated into game actions.
// Space and the mouse button are the one big "hands" control: hold to
// charge and to reel, release to cast, tap to strike. Everything else
// is a single key. The main loop supplies the action handlers.

export function attachInput(canvas, handlers) {
  const input = { held: false };

  function press() {
    if (input.held) return;
    input.held = true;
    handlers.onPress();
  }
  function release() {
    if (!input.held) return;
    input.held = false;
    handlers.onRelease();
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') press();
    else handlers.onKey(key);
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') release();
  });
  canvas.addEventListener('mousedown', (event) => { event.preventDefault(); press(); });
  window.addEventListener('mouseup', release);
  canvas.addEventListener('touchstart', (event) => { event.preventDefault(); press(); }, { passive: false });
  window.addEventListener('touchend', release);
  window.addEventListener('blur', release);

  return input;
}
