// Keyboard, mouse and touch controls. Arrows/WASD fly, Shift/Ctrl work the
// throttle, the mouse steers like a stick, wheel trims power, drag flies on touch.
import { clamp } from "./config.js";

export function createInput(canvas, hooks) {
  const keys = new Set();
  const state = {
    bank: 0, pitch: 0, throttleDelta: 0,
    mouseActive: false, mouseBank: 0, mousePitch: 0,
    touchId: null, touchStart: null,
  };

  addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    keys.add(e.code);
    hooks.onFirstInput();
    if (e.code === "KeyG") hooks.onGear();
    if (e.code === "KeyF") hooks.onFlaps();
    if (e.code === "KeyP" || e.code === "Escape") hooks.onPause();
    if (e.code === "Enter" || e.code === "Space") hooks.onConfirm();
    if (e.code === "KeyM") hooks.onMute();
    if (e.code === "KeyC") hooks.onCamera();
  });
  addEventListener("keyup", (e) => keys.delete(e.code));

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width * 2 - 1;
    const ny = (e.clientY - rect.top) / rect.height * 2 - 1;
    // Dead zone around the centre so the plane flies straight hands-off.
    state.mouseBank = Math.abs(nx) < 0.10 ? 0 : clamp((nx - Math.sign(nx) * 0.10) * 1.5, -1, 1);
    state.mousePitch = Math.abs(ny) < 0.10 ? 0 : clamp((-ny - Math.sign(-ny) * 0.10) * 1.4, -1, 1);
    state.mouseActive = true;
  });
  canvas.addEventListener("mouseleave", () => { state.mouseActive = false; });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    hooks.onFirstInput();
    hooks.onThrottleWheel(-Math.sign(e.deltaY) * 0.08);
  }, { passive: false });
  canvas.addEventListener("mousedown", () => { hooks.onFirstInput(); hooks.onConfirm(); });

  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    hooks.onFirstInput();
    const t = e.changedTouches[0];
    state.touchId = t.identifier;
    state.touchStart = { x: t.clientX, y: t.clientY };
    hooks.onConfirm();
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== state.touchId || !state.touchStart) continue;
      state.mouseBank = clamp((t.clientX - state.touchStart.x) / 130, -1, 1);
      state.mousePitch = clamp(-(t.clientY - state.touchStart.y) / 130, -1, 1);
      state.mouseActive = true;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", (e) => {
    e.preventDefault();
    state.touchId = null;
    state.mouseActive = false;
  }, { passive: false });

  // Poll once per frame into the control axes the flight model consumes.
  state.poll = () => {
    let bank = 0, pitch = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) bank -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) bank += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) pitch += 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) pitch -= 1;
    if (bank === 0 && pitch === 0 && state.mouseActive) {
      bank = state.mouseBank;
      pitch = state.mousePitch;
    }
    let throttleDelta = 0;
    if (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("KeyR")) throttleDelta += 0.55;
    if (keys.has("ControlLeft") || keys.has("ControlRight") || keys.has("KeyX")) throttleDelta -= 0.55;
    state.bank = bank;
    state.pitch = pitch;
    state.throttleDelta = throttleDelta;
    return state;
  };
  return state;
}
