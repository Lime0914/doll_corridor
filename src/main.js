import { Game } from "./game.js";
import { Input } from "./input.js";

const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const input = new Input(canvas);
const game = new Game(canvas, ctx, input);

let lastTime = 0;
let viewportSignature = "";
const DISPLAY_SCALE_KEY = "puppetCorridor.displayScale";

function getDisplayScale() {
  const stored = Number(window.localStorage.getItem(DISPLAY_SCALE_KEY));
  if (Number.isFinite(stored) && stored >= 1) return stored;

  const devicePixelRatio = window.devicePixelRatio || 1;
  const displayScale = devicePixelRatio >= 1.75 ? Math.round(devicePixelRatio) : 1;
  window.localStorage.setItem(DISPLAY_SCALE_KEY, String(displayScale));
  return displayScale;
}

const displayScale = getDisplayScale();

function getViewportMetrics() {
  const devicePixelRatio = window.devicePixelRatio || 1;
  const cssWidth = Math.max(1, window.innerWidth);
  const cssHeight = Math.max(1, window.innerHeight);
  const backingWidth = Math.max(1, Math.floor(cssWidth * devicePixelRatio));
  const backingHeight = Math.max(1, Math.floor(cssHeight * devicePixelRatio));
  const logicalWidth = backingWidth / displayScale;
  const logicalHeight = backingHeight / displayScale;

  return {
    cssWidth,
    cssHeight,
    backingWidth,
    backingHeight,
    logicalWidth,
    logicalHeight,
    renderScale: displayScale,
    inputScaleX: logicalWidth / cssWidth,
    inputScaleY: logicalHeight / cssHeight,
    signature: `${cssWidth}x${cssHeight}@${devicePixelRatio}`
  };
}

function resize() {
  const metrics = getViewportMetrics();
  viewportSignature = metrics.signature;

  canvas.width = metrics.backingWidth;
  canvas.height = metrics.backingHeight;
  canvas.style.width = `${metrics.cssWidth}px`;
  canvas.style.height = `${metrics.cssHeight}px`;

  ctx.setTransform(metrics.renderScale, 0, 0, metrics.renderScale, 0, 0);
  input.setCoordinateScale(metrics.inputScaleX, metrics.inputScaleY);
  game.resize(metrics.logicalWidth, metrics.logicalHeight);
}

function gameLoop(timestamp) {
  if (getViewportMetrics().signature !== viewportSignature) {
    resize();
  }

  const deltaTime = Math.min((timestamp - lastTime) / 1000, 0.033);
  lastTime = timestamp;

  game.update(deltaTime);
  game.draw();
  input.endFrame();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resize);
resize();
window.__puppetCorridorDebug = { game, getViewportMetrics };
requestAnimationFrame(gameLoop);
