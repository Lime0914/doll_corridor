export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressedKeys = new Set();
    this.coordinateScaleX = 1;
    this.coordinateScaleY = 1;
    this.mouse = {
      x: 0,
      y: 0,
      leftDown: false,
      rightDown: false,
      leftPressed: false,
      rightPressed: false
    };

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (!this.keys.has(key)) {
        this.pressedKeys.add(key);
      }
      this.keys.add(key);
    });

    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });

    canvas.addEventListener("mousemove", (event) => this.updateMousePosition(event));
    canvas.addEventListener("mousedown", (event) => {
      this.updateMousePosition(event);
      if (event.button === 0) {
        this.mouse.leftDown = true;
        this.mouse.leftPressed = true;
      }
      if (event.button === 2) {
        this.mouse.rightDown = true;
        this.mouse.rightPressed = true;
      }
    });
    window.addEventListener("mouseup", (event) => {
      if (event.button === 0) this.mouse.leftDown = false;
      if (event.button === 2) this.mouse.rightDown = false;
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  }

  updateMousePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = (event.clientX - rect.left) * this.coordinateScaleX;
    this.mouse.y = (event.clientY - rect.top) * this.coordinateScaleY;
  }

  setCoordinateScale(x, y) {
    this.coordinateScaleX = x;
    this.coordinateScaleY = y;
  }

  isDown(key) {
    return this.keys.has(key.toLowerCase());
  }

  wasPressed(key) {
    return this.pressedKeys.has(key.toLowerCase());
  }

  endFrame() {
    this.pressedKeys.clear();
    this.mouse.leftPressed = false;
    this.mouse.rightPressed = false;
  }
}
