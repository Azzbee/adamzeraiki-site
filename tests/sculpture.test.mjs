import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/chatgpt-pro/assets/sculpture.js', import.meta.url), 'utf8');

// Execute the actual renderer. The drawing sink records coordinates and
// gradients; browser scheduling and input are controlled independently of it.
function harness({ width = 900, height = 760, reducedMotion = true, scale = 1.04 } = {}) {
  function eventTarget() {
    const listeners = new Map();
    return {
      addEventListener(type, callback) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(callback);
      },
      removeEventListener(type, callback) { listeners.get(type)?.delete(callback); },
      emit(type, event = {}) { for (const callback of [...(listeners.get(type) || [])]) callback(event); },
      listenerCount() { return [...listeners.values()].reduce((sum, callbacks) => sum + callbacks.size, 0); }
    };
  }
  let dimensions = { width, height, left: 0, top: 0 };
  let nextFrame = 0, frameCount = 0, path = [], sample = [];
  let draws = 0, finite = true;
  let bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const frames = new Map(), captures = new Set(), attributes = new Map();
  const observers = { resize: [], intersection: [] };
  let captureCalls = 0;

  function point(x, y) {
    finite &&= Number.isFinite(x) && Number.isFinite(y);
    bounds.left = Math.min(bounds.left, x); bounds.right = Math.max(bounds.right, x);
    bounds.top = Math.min(bounds.top, y); bounds.bottom = Math.max(bounds.bottom, y);
    path.push([x, y]);
  }
  const context = {
    setTransform(...values) { finite &&= values.every(Number.isFinite); },
    clearRect() {
      frameCount++; draws = 0; sample = [];
      bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    },
    beginPath() { path = []; },
    moveTo: point,
    lineTo: point,
    closePath() {},
    fill() { draws++; if (sample.length < 12) sample.push(...path); },
    stroke() {},
    createLinearGradient(...coordinates) {
      finite &&= coordinates.every(Number.isFinite);
      return {
        addColorStop(offset, color) {
          assert.ok(offset >= 0 && offset <= 1);
          assert.match(color, /^rgb\(\d+,\d+,\d+\)$/);
          assert.ok(color.match(/\d+/g).map(Number).every(channel => channel >= 0 && channel <= 255));
        }
      };
    }
  };
  const canvas = {
    ...eventTarget(), style: { touchAction: 'pan-y' }, isConnected: true,
    width: 0, height: 0,
    getContext: () => context,
    getBoundingClientRect: () => dimensions,
    getAttribute: name => attributes.get(name) ?? null,
    removeAttribute: name => attributes.delete(name),
    focus() {},
    setPointerCapture(id) { captureCalls++; captures.add(id); },
    hasPointerCapture: id => captures.has(id),
    releasePointerCapture: id => captures.delete(id)
  };
  Object.defineProperty(canvas, 'tabIndex', { set(value) { attributes.set('tabindex', String(value)); } });
  const media = { ...eventTarget(), matches: reducedMotion };
  const document = { ...eventTarget(), hidden: false };
  const window = {
    ...eventTarget(), devicePixelRatio: 3,
    matchMedia: () => media,
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); }
  };
  class ResizeObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.resize.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.disconnected = true; }
  }
  class IntersectionObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.intersection.push(this); }
    observe(target) { this.target = target; }
    disconnect() { this.disconnected = true; }
  }
  vm.runInNewContext(source, { window, document, ResizeObserver, IntersectionObserver });
  const sculpture = window.AtlasSculpture.mount(canvas, { scale });
  return {
    sculpture, canvas, window, document, media, observers,
    flush(stamp = 100) { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback(stamp)); },
    resize(nextWidth, nextHeight) {
      dimensions = { ...dimensions, width: nextWidth, height: nextHeight };
      observers.resize.filter(observer => !observer.disconnected).forEach(observer => observer.callback());
    },
    intersect(isIntersecting) {
      observers.intersection.filter(observer => !observer.disconnected).forEach(observer => observer.callback([{ isIntersecting, target: canvas }]));
    },
    get pendingFrames() { return frames.size; },
    get frameCount() { return frameCount; },
    get captureCalls() { return captureCalls; },
    get drawing() { return { draws, finite, bounds, sample }; }
  };
}

function assertInBounds(scene, width, height) {
  const { draws, finite, bounds } = scene.drawing;
  assert.ok(draws > 0, 'The actual renderer must draw visible faces.');
  assert.equal(finite, true, 'Coordinates, transformations and gradient endpoints must remain finite.');
  assert.ok(bounds.left >= 0 && bounds.right <= width, 'The sculpture fits the canvas width.');
  assert.ok(bounds.top >= 0 && bounds.bottom <= height, 'The sculpture fits the canvas height.');
}

test('desktop sculpture renders finite geometry and gradients within its canvas', () => {
  const scene = harness();
  scene.flush();
  assertInBounds(scene, 900, 760);
  for (const mode of ['research', 'run', 'play', 'build']) {
    scene.sculpture.setMode(mode);
    scene.flush();
    assert.equal(scene.sculpture.getState().mode, mode);
    assertInBounds(scene, 900, 760);
  }
  scene.sculpture.destroy();
});

test('mobile resizing preserves finite in-bounds rendering and bounded backing resolution', () => {
  const scene = harness();
  scene.flush();
  scene.resize(390, 360);
  scene.flush(200);
  assertInBounds(scene, 390, 360);
  assert.ok(scene.canvas.width <= 390 * 2 && scene.canvas.height <= 360 * 2);
  scene.resize(320, 360);
  scene.flush(300);
  assertInBounds(scene, 320, 360);
  scene.sculpture.destroy();
});

test('reduced motion renders a still frame without leaving an idle animation loop', () => {
  const scene = harness({ reducedMotion: true });
  assert.equal(scene.pendingFrames, 1);
  scene.flush();
  assert.equal(scene.pendingFrames, 0);
  assert.equal(scene.sculpture.getState().paused, true);
  const rendered = scene.frameCount;
  scene.flush(200);
  assert.equal(scene.frameCount, rendered);
  scene.sculpture.setPaused(false);
  scene.flush(300);
  assert.equal(scene.pendingFrames, 0, 'Unpausing must continue to respect the system preference.');
  scene.sculpture.destroy();
});

test('pause, document visibility and viewport visibility control animation scheduling', () => {
  const scene = harness({ reducedMotion: false });
  scene.flush();
  assert.equal(scene.pendingFrames, 1);
  scene.sculpture.setPaused(true);
  scene.flush(200);
  assert.equal(scene.pendingFrames, 0);
  scene.sculpture.setPaused(false);
  scene.flush(300);
  assert.equal(scene.pendingFrames, 1);

  scene.document.hidden = true;
  scene.document.emit('visibilitychange');
  assert.equal(scene.pendingFrames, 0);
  const hiddenFrames = scene.frameCount;
  scene.flush(400);
  assert.equal(scene.frameCount, hiddenFrames);
  scene.document.hidden = false;
  scene.document.emit('visibilitychange');
  scene.flush(500);
  assert.equal(scene.pendingFrames, 1);

  scene.intersect(false);
  assert.equal(scene.pendingFrames, 0);
  scene.intersect(true);
  scene.flush(600);
  assert.equal(scene.pendingFrames, 1);
  scene.sculpture.destroy();
});

test('changing the system motion preference stops and resumes an eligible animation', () => {
  const scene = harness({ reducedMotion: false });
  scene.flush();
  scene.media.matches = true;
  scene.media.emit('change');
  scene.flush(200);
  assert.equal(scene.pendingFrames, 0);
  assert.equal(scene.sculpture.getState().reducedMotion, true);
  scene.media.matches = false;
  scene.media.emit('change');
  scene.flush(300);
  assert.equal(scene.pendingFrames, 1);
  scene.sculpture.destroy();
});

test('touch gestures are neither prevented nor captured by the sculpture', () => {
  const scene = harness();
  scene.flush();
  let prevented = 0;
  const touch = { pointerType: 'touch', pointerId: 7, button: 0, clientX: 160, clientY: 200, preventDefault() { prevented++; } };
  scene.canvas.emit('pointerdown', touch);
  scene.canvas.emit('pointermove', { ...touch, clientY: 120 });
  scene.canvas.emit('pointerup', touch);
  assert.equal(prevented, 0);
  assert.equal(scene.captureCalls, 0);
  assert.equal(scene.pendingFrames, 0);
  assert.notEqual(scene.canvas.style.touchAction, 'none');
  scene.sculpture.destroy();
});

test('arrow keys rotate the still sculpture and Home restores its initial pose', () => {
  const scene = harness();
  scene.flush();
  const initial = scene.drawing.sample;
  let prevented = 0;
  scene.canvas.emit('keydown', { key: 'ArrowRight', preventDefault() { prevented++; } });
  scene.flush(200);
  assert.equal(prevented, 1);
  assert.notDeepEqual(scene.drawing.sample, initial);
  assertInBounds(scene, 900, 760);
  assert.equal(scene.pendingFrames, 0);
  scene.canvas.emit('keydown', { key: 'Home', preventDefault() {} });
  scene.flush(300);
  assert.deepEqual(scene.drawing.sample, initial);
  scene.sculpture.destroy();
});

test('a touch tap turns the still sculpture without preventing or capturing input', () => {
  const scene = harness();
  scene.flush();
  const initial = scene.drawing.sample;
  let prevented = 0;
  scene.canvas.emit('click', { pointerType: 'touch', preventDefault() { prevented++; } });
  scene.flush(200);
  assert.notDeepEqual(scene.drawing.sample, initial);
  assertInBounds(scene, 900, 760);
  assert.equal(prevented, 0);
  assert.equal(scene.captureCalls, 0);
  assert.equal(scene.pendingFrames, 0);
  scene.sculpture.destroy();
});

test('destroy cancels frames, disconnects observers and restores the canvas', () => {
  const scene = harness({ reducedMotion: false });
  scene.flush();
  assert.ok(scene.canvas.listenerCount() > 0);
  scene.sculpture.destroy();
  scene.sculpture.destroy();
  assert.equal(scene.pendingFrames, 0);
  for (const target of [scene.canvas, scene.window, scene.document, scene.media]) assert.equal(target.listenerCount(), 0);
  assert.ok([...scene.observers.resize, ...scene.observers.intersection].every(observer => observer.disconnected));
  assert.equal(scene.canvas.style.touchAction, 'pan-y');
  assert.equal(scene.canvas.getAttribute('tabindex'), null);
  assert.equal(scene.sculpture.getState().disposed, true);
});
