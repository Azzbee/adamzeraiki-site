const recipes = {
  coral: { label: 'Coral', feed: .0525, kill: .0595, warmup: 320 },
  spots: { label: 'Spots', feed: .034, kill: .062, warmup: 390 },
  maze: { label: 'Maze', feed: .034, kill: .056, warmup: 380 },
};
const palette = [
  [0, 8, 19, 15],
  [.075, 12, 43, 32],
  [.15, 25, 79, 55],
  [.245, 59, 135, 84],
  [.32, 118, 186, 109],
  [.43, 206, 229, 142],
  [.69, 246, 242, 174],
];

function colors(stops) {
  const lookup = new Uint8ClampedArray(256 * 3);
  let stop = 0;
  for (let index = 0; index < 256; index++) {
    const strength = index / 255 * .69;
    while (strength > stops[stop + 1][0] && stop < stops.length - 2) stop++;
    const [start, ...low] = stops[stop];
    const [end, ...high] = stops[stop + 1];
    const amount = (strength - start) / (end - start);
    for (let channel = 0; channel < 3; channel++) {
      lookup[index * 3 + channel] = low[channel] + (high[channel] - low[channel]) * amount;
    }
  }
  return lookup;
}

const colorLookup = colors(palette);

// Gray–Scott reaction–diffusion on a periodic 2D grid.
class Field {
  constructor(width, height, context) {
    this.width = width;
    this.height = height;
    this.pixels = context.createImageData(width, height);
    const size = width * height;
    this.a = new Float32Array(size).fill(1);
    this.b = new Float32Array(size);
    this.nextA = new Float32Array(size);
    this.nextB = new Float32Array(size);
    this.grain = new Float32Array(size);
    this.left = Int32Array.from({ length: width }, (_, x) => x === 0 ? width - 1 : x - 1);
    this.right = Int32Array.from({ length: width }, (_, x) => x === width - 1 ? 0 : x + 1);
    let random = 129043;
    for (let index = 0; index < size; index++) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      this.grain[index] = random / 4294967296 - .5;
    }
  }

  seed(cx, cy, radius) {
    const { a, b, width, height, grain } = this;
    for (let y = Math.max(1, Math.floor(cy - radius)); y <= Math.min(height - 2, cy + radius); y++) {
      for (let x = Math.max(1, Math.floor(cx - radius)); x <= Math.min(width - 2, cx + radius); x++) {
        const index = y * width + x;
        const distance = ((x - cx) ** 2 + (y - cy) ** 2) / (radius ** 2);
        if (distance < .88 + .36 * grain[index]) {
          a[index] = .49 + grain[index] * .08;
          b[index] = .27 + grain[index] * .06;
        }
      }
    }
  }

  start(recipe) {
    const { width, height } = this;
    if (recipe === 'spots') {
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 8; column++) {
          const x = (column + .65 + Math.sin(row * 2 + column) * .26) / 8.3;
          const y = (row + .65 + Math.cos(column * 2 + row) * .23) / 4.3;
          this.seed(x * width, y * height, 3.6 + (column + row) % 3);
        }
      }
    } else {
      for (let index = 0; index < 18; index++) {
        const x = .06 + index * .052;
        const y = .51 + .235 * Math.sin(x * 8.4 - .9) + .055 * Math.cos(x * 31);
        this.seed(x * width, y * height, 5.6 + Math.sin(index * 1.66) * 1.6);
      }
      this.seed(width * .18, height * .20, 4.9);
      this.seed(width * .44, height * .83, 6.3);
      this.seed(width * .70, height * .26, 4.1);
      this.seed(width * .89, height * .78, 6.4);
    }
  }

  iterate({ feed, kill }, cycles) {
    const { width, height, left, right } = this;
    const removal = kill + feed;
    for (let cycle = 0; cycle < cycles; cycle++) {
      const { a, b, nextA, nextB } = this;
      for (let y = 0; y < height; y++) {
        const row = y * width;
        const above = y === 0 ? (height - 1) * width : row - width;
        const below = y === height - 1 ? 0 : row + width;
        for (let x = 0; x < width; x++) {
          const index = row + x;
          const lx = left[x];
          const rx = right[x];
          const centerA = a[index];
          const centerB = b[index];
          const lapA = -centerA
            + .2 * (a[row + lx] + a[row + rx] + a[above + x] + a[below + x])
            + .05 * (a[above + lx] + a[above + rx] + a[below + lx] + a[below + rx]);
          const lapB = -centerB
            + .2 * (b[row + lx] + b[row + rx] + b[above + x] + b[below + x])
            + .05 * (b[above + lx] + b[above + rx] + b[below + lx] + b[below + rx]);
          const reaction = centerA * centerB * centerB;
          nextA[index] = centerA + lapA - reaction + feed * (1 - centerA);
          nextB[index] = centerB + .5 * lapB + reaction - removal * centerB;
        }
      }
      this.a = nextA;
      this.b = nextB;
      this.nextA = a;
      this.nextB = b;
    }
  }

  paint(context) {
    const { b, grain, width, height, pixels } = this;
    const rgba = pixels.data;
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const index = row + x;
        const strength = Math.max(0, Math.min(255, Math.round(b[index] * 455)));
        const offset = strength * 3;
        const shadow = (b[row + this.left[x]] - b[row + this.right[x]]) * 96;
        const variation = grain[index] * (strength > 22 ? 18 : 8) + shadow;
        rgba[index * 4] = colorLookup[offset] + variation;
        rgba[index * 4 + 1] = colorLookup[offset + 1] + variation;
        rgba[index * 4 + 2] = colorLookup[offset + 2] + variation * .64;
        rgba[index * 4 + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
  }
}

const root = document.querySelector('[data-culture]');
const surface = root.querySelector('[data-field]');
const canvas = root.querySelector('[data-canvas]');
const context = canvas.getContext('2d', { alpha: false });
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const pause = root.querySelector('[data-pause]');
const status = root.querySelector('[data-field-status]');
const presetButtons = [...root.querySelectorAll('[data-recipe]')];
let field;
let recipe = 'coral';
let paused = motion.matches;
let visible = true;
let warming = 0;
let frame = 0;
let pointer = null;

function updatePause() {
  pause.textContent = paused ? 'Play' : 'Pause';
  root.dataset.paused = String(paused);
}

function schedule() {
  if (!frame && !document.hidden && visible && (warming > 0 || !paused)) {
    frame = requestAnimationFrame(tick);
  }
}

function tick() {
  frame = 0;
  if (!field || document.hidden || !visible) return;
  const steps = warming > 0 ? Math.min(42, warming) : 5;
  const shouldPaint = warming > 0 || !paused;
  warming = Math.max(0, warming - steps);
  if (shouldPaint) {
    field.iterate(recipes[recipe], steps);
    field.paint(context);
  }
  schedule();
}

function resetField(next, announce = false) {
  const bounds = surface.getBoundingClientRect();
  const ratio = bounds.width / Math.max(1, bounds.height);
  const width = Math.min(320, Math.max(159, Math.round(119 * ratio)));
  const height = Math.max(68, Math.round(width / Math.max(1, ratio)));
  canvas.width = width;
  canvas.height = height;
  recipe = next;
  field = new Field(width, height, context);
  field.start(recipe);
  field.iterate(recipes[recipe], paused ? recipes[recipe].warmup : 125);
  field.paint(context);
  warming = paused ? 0 : recipes[recipe].warmup - 125;
  presetButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.recipe === recipe)));
  if (announce) status.textContent = recipes[recipe].label + ' pattern. Tap or drag to add a seed.';
  schedule();
}

function seed(x, y, announce = false) {
  if (!field) return;
  field.seed(x * field.width, y * field.height, Math.max(5, field.width * .027));
  if (paused) {
    field.iterate(recipes[recipe], 14);
    field.paint(context);
  }
  if (announce) status.textContent = 'Seed added to the field.';
}

function paintAt(event, announce) {
  const bounds = surface.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  if (x > 0 && x < 1 && y > 0 && y < 1) seed(x, y, announce);
}

if (context) {
  resetField(recipe);
  updatePause();

  new ResizeObserver(() => {
    const ratio = surface.clientWidth / Math.max(1, surface.clientHeight);
    if (Math.abs(ratio - field.width / field.height) > .17) resetField(recipe);
  }).observe(surface);

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  }).observe(surface);

  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    paused = motion.matches;
    if (paused && warming > 0) {
      field.iterate(recipes[recipe], warming);
      field.paint(context);
      warming = 0;
    }
    updatePause();
    schedule();
  });

  presetButtons.forEach(button => button.addEventListener('click', () => resetField(button.dataset.recipe, true)));
  root.querySelector('[data-reset]').addEventListener('click', () => resetField(recipe, true));
  root.querySelector('[data-seed]').addEventListener('click', () => seed(.5, .5, true));
  pause.addEventListener('click', () => {
    paused = !paused;
    if (paused) warming = 0;
    updatePause();
    status.textContent = paused ? 'Simulation paused. You can still seed the field.' : 'Simulation running. Tap or drag to add a seed.';
    schedule();
  });

  surface.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId;
    surface.setPointerCapture(pointer);
    paintAt(event, true);
  });
  surface.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) paintAt(event, false);
  });
  surface.addEventListener('lostpointercapture', () => {
    pointer = null;
  });
} else {
  status.textContent = 'The simulation is unavailable in this browser.';
  root.querySelectorAll('button').forEach(button => { button.disabled = true; });
}
