// Comet Catcher — keyboard and mouse input.
// One object owns every control: arrow keys / A-D slide the net, the mouse
// drags it to the pointer, and clicks / Space / R are the menu actions.
// The game loop reads this, never the DOM events directly.
export class InputPad {
  constructor(canvas) {
    this.canvas = canvas;
    this.leftHeld = false;
    this.rightHeld = false;
    this.mouseX = null;
    this.mouseActive = false;
    // Edge-triggered actions, consumed by the game loop each frame.
    this.pressedStart = false;
    this.pressedRestart = false;
    this.pressedMute = false;

    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
    canvas.addEventListener('mousemove', (event) => this.onMouseMove(event));
    canvas.addEventListener('mousedown', (event) => this.onMouseDown(event));
    canvas.addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: false });
    canvas.addEventListener('touchstart', (event) => this.onTouchMove(event), { passive: false });
  }

  onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.leftHeld = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.rightHeld = true;
        event.preventDefault();
        break;
      case 'Space':
      case 'Enter':
        this.pressedStart = true;
        event.preventDefault();
        break;
      case 'KeyR':
        this.pressedRestart = true;
        break;
      case 'KeyM':
        this.pressedMute = true;
        break;
      default:
        break;
    }
  }

  onKeyUp(event) {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.leftHeld = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.rightHeld = false;
        break;
      default:
        break;
    }
  }

  /** Convert a client X into canvas coordinates (the canvas is scaled by CSS). */
  canvasX(clientX) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0) return null;
    return ((clientX - rect.left) / rect.width) * this.canvas.width;
  }

  onMouseMove(event) {
    const x = this.canvasX(event.clientX);
    if (x !== null) {
      this.mouseX = x;
      this.mouseActive = true;
    }
  }

  onMouseDown(event) {
    const x = this.canvasX(event.clientX);
    if (x !== null) {
      this.mouseX = x;
      this.mouseActive = true;
    }
    this.pressedStart = true;
  }

  onTouchMove(event) {
    event.preventDefault();
    const touch = event.touches[0];
    if (!touch) return;
    const x = this.canvasX(touch.clientX);
    if (x !== null) {
      this.mouseX = x;
      this.mouseActive = true;
    }
    this.pressedStart = true;
  }

  /** -1, 0 or +1 from the held keys; the mouse overrides when it moved. */
  steerDirection() {
    if (this.rightHeld && !this.leftHeld) return 1;
    if (this.leftHeld && !this.rightHeld) return -1;
    return 0;
  }

  /** Take and clear the edge-triggered actions for this frame. */
  takeActions() {
    const actions = {
      start: this.pressedStart,
      restart: this.pressedRestart,
      mute: this.pressedMute,
    };
    this.pressedStart = false;
    this.pressedRestart = false;
    this.pressedMute = false;
    return actions;
  }
}
