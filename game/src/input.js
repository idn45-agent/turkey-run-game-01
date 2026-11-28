// Keyboard and mouse input. Each frame main.js calls read(), which returns the edges
// pressed since the last call (jump, confirm, pause, mute, restart, click) plus the
// held states (jumpHeld, duck). Edges are cleared on read so one press fires once.
// Ducking beside a haystack hides the turkey — the world reads the same held Down key.
export const ACTION_JUMP_KEYS = ['Space', 'ArrowUp', 'KeyW'];
export const ACTION_DUCK_KEYS = ['ArrowDown', 'KeyS'];
export const ACTION_CONFIRM_KEYS = ['Enter', 'Space'];
export const ACTION_PAUSE_KEYS = ['KeyP', 'Escape'];
export const ACTION_MUTE_KEYS = ['KeyM'];
export const ACTION_RESTART_KEYS = ['KeyR'];

export function createInput(canvas) {
  const held = new Set();
  const edges = { jump: false, confirm: false, pause: false, mute: false, restart: false, click: false };
  let clickX = 0;
  let clickY = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (ACTION_JUMP_KEYS.includes(event.code)) edges.jump = true;
    if (ACTION_CONFIRM_KEYS.includes(event.code)) edges.confirm = true;
    if (ACTION_PAUSE_KEYS.includes(event.code)) edges.pause = true;
    if (ACTION_MUTE_KEYS.includes(event.code)) edges.mute = true;
    if (ACTION_RESTART_KEYS.includes(event.code)) edges.restart = true;
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    edges.click = true;
    edges.jump = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function read() {
    const snapshot = {
      jump: edges.jump,
      confirm: edges.confirm,
      pause: edges.pause,
      mute: edges.mute,
      restart: edges.restart,
      click: edges.click,
      clickX,
      clickY,
      jumpHeld: ACTION_JUMP_KEYS.some((code) => held.has(code)),
      duck: ACTION_DUCK_KEYS.some((code) => held.has(code)),
    };
    edges.jump = false;
    edges.confirm = false;
    edges.pause = false;
    edges.mute = false;
    edges.restart = false;
    edges.click = false;
    return snapshot;
  }

  return { read };
}
