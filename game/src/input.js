// Keyboard and mouse state. Gameplay code reads intent, never raw DOM events.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 900, y: 360, down: false, pressed: false };
    this.pressed = new Set();
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
    canvas.addEventListener("pointermove", (event) => this.trackPointer(event));
    canvas.addEventListener("pointerdown", (event) => {
      this.trackPointer(event);
      this.mouse.down = true;
      this.mouse.pressed = true;
      canvas.setPointerCapture?.(event.pointerId);
    });
    window.addEventListener("pointerup", () => { this.mouse.down = false; });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  }
  trackPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.mouse.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
  }
  axis() {
    const left = this.keys.has("a") || this.keys.has("arrowleft");
    const right = this.keys.has("d") || this.keys.has("arrowright");
    const up = this.keys.has("w") || this.keys.has("arrowup");
    const down = this.keys.has("s") || this.keys.has("arrowdown");
    const x = Number(right) - Number(left);
    const y = Number(down) - Number(up);
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length, moving: x !== 0 || y !== 0 };
  }
  get sprint() { return this.keys.has("shift"); }
  get shootHeld() { return this.mouse.down || this.keys.has("k"); }
  wasPressed(key) { return this.pressed.has(key); }
  endFrame() {
    this.pressed.clear();
    this.mouse.pressed = false;
  }
}
