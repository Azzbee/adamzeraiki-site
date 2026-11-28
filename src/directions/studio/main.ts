// Studio: objects that burst out of the hero card, then a Cycles-rendered flythrough of the
// room scrubbed by scroll (blending neighbouring frames so it stays smooth).

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

export function start(seq: string[]) {
  const frameCount = seq.length;
  // Hero: pop-out objects
  const hero = document.querySelector<HTMLElement>('.hero');
  const pops = [...document.querySelectorAll<HTMLElement>('.pop')];
  requestAnimationFrame(() => document.documentElement.classList.add('loaded'));
  let mx = 0, my = 0, tx = 0, ty = 0;
  addEventListener('pointermove', (e) => {
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  // Flythrough
  const seqSec = document.querySelector<HTMLElement>('.seq');
  const canvas = document.getElementById('fly') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const frames: (HTMLImageElement | null)[] = new Array(frameCount).fill(null);
  const caps = [...document.querySelectorAll<HTMLElement>('.cap')];
  const bar = document.querySelector<HTMLElement>('.seq-bar i');
  const src = (i: number) => seq[i];
  // Load the first frame, then the rest in an order that fills gaps evenly
  const order: number[] = [];
  for (let step = 32; step >= 1; step = Math.floor(step / 2)) for (let i = 0; i < frameCount; i += step) if (!order.includes(i)) order.push(i);
  let loading = 0;
  function pump() {
    while (loading < 6 && order.length) {
      const i = order.shift()!;
      loading++;
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { frames[i] = im; loading--; pump(); };
      im.onerror = () => { loading--; pump(); };
      im.src = src(i);
    }
  }
  if (frameCount) pump();
  function nearest(i: number) {
    for (let d = 0; d < frameCount; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  }

  function sizeCanvas() {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
  }
  sizeCanvas();
  addEventListener('resize', sizeCanvas);

  function draw(im: HTMLImageElement, alpha: number) {
    const cw = canvas.width, ch = canvas.height;
    ctx.globalAlpha = alpha;
    if (ch > cw) {
      // Portrait: show the film large in the upper part, captions sit below it
      ctx.fillStyle = '#0d0b18';
      ctx.fillRect(0, 0, cw, ch);
      const h = ch * 0.5;
      const w = (im.naturalWidth / im.naturalHeight) * h;
      ctx.drawImage(im, (cw - w) / 2, ch * 0.08, w, h);
      return;
    }
    const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  let seqP = 0;
  let lastDrawn: HTMLImageElement | null = null;
  addEventListener('resize', () => (lastDrawn = null));
  function frame() {
    // Hero parallax and burst
    if (hero) {
      const r = hero.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      pops.forEach((el) => {
        const d = Number(el.dataset.depth || 1);
        const ox = Number(el.dataset.ox || 0);
        const oy = Number(el.dataset.oy || 0);
        const k = reduced ? 0 : 1;
        const x = (ox * p * 160 + (coarse ? 0 : mx * 30 * d)) * k;
        const y = (oy * p * 160 - p * 120 * d + (coarse ? 0 : my * 22 * d)) * k;
        el.style.setProperty('--tx', `${x.toFixed(1)}px`);
        el.style.setProperty('--ty', `${y.toFixed(1)}px`);
        el.style.setProperty('--rot', `${(mx * 6 * d * k).toFixed(2)}deg`);
      });
    }
    // Scrubbed sequence (skipped when the zoom-through mode drives this section)
    if (seqSec && frameCount) {
      const r = seqSec.getBoundingClientRect();
      const span = r.height - innerHeight;
      const target = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
      seqP += (target - seqP) * (reduced ? 1 : 0.12);
      const p = seqP;
      if (r.bottom > 0 && r.top < innerHeight) {
        const a = Math.round(p * (frameCount - 1));
        const A = frames[a] || nearest(a);
        if (A && A !== lastDrawn) {
          lastDrawn = A;
          draw(A, 1);
        }
        const segs = caps.length;
        caps.forEach((c, i) => {
          const c0 = i / segs, c1 = (i + 1) / segs;
          const local = (p - c0) / (c1 - c0);
          const vis = local > 0.08 && local < 0.92;
          c.classList.toggle('on', vis);
        });
        if (bar) bar.style.transform = `scaleX(${p})`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Zoom-through: photoreal stills joined by scroll-driven camera pushes.
// Each scene has a focus point (fx, fy as 0..1) the camera pushes towards before dissolving
// into the next scene, which settles from a slight overscale.
export type Scene = { src: string; fx: number; fy: number };
export function zoomThrough(scenes: Scene[]) {
  const sec = document.querySelector<HTMLElement>('.seq');
  const canvas = document.getElementById('fly') as HTMLCanvasElement;
  if (!sec || !canvas) return;
  const ctx = canvas.getContext('2d')!;
  const imgs: (HTMLImageElement | null)[] = scenes.map(() => null);
  scenes.forEach((s, i) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => (imgs[i] = im);
    im.src = s.src;
  });
  const caps = [...document.querySelectorAll<HTMLElement>('.cap')];
  const bar = document.querySelector<HTMLElement>('.seq-bar i');
  function size() {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
  }
  size();
  addEventListener('resize', size);
  const ease = (x: number) => x * x * (3 - 2 * x);
  // Draw an image covering the canvas, scaled by z around its focus point
  function draw(im: HTMLImageElement, z: number, fx: number, fy: number, a: number) {
    const cw = canvas.width, ch = canvas.height;
    const base = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const s = base * z;
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    // keep the focus point anchored where it sits at z = 1, clamped so edges never show
    const x0 = cw / 2 - (fx - 0.5) * im.naturalWidth * base * (z - 1) - w / 2;
    const y0 = ch / 2 - (fy - 0.5) * im.naturalHeight * base * (z - 1) - h / 2;
    const x = Math.min(0, Math.max(cw - w, x0));
    const y = Math.min(0, Math.max(ch - h, y0));
    ctx.globalAlpha = a;
    ctx.drawImage(im, x, y, w, h);
  }
  let p = 0;
  function frame() {
    const r = sec!.getBoundingClientRect();
    const span = r.height - innerHeight;
    const target = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
    p += (target - p) * (reduced ? 1 : 0.1);
    if (r.bottom > 0 && r.top < innerHeight) {
      const n = scenes.length;
      const f = p * (n - 1);
      const i = Math.min(n - 2, Math.floor(f));
      const t = f - i;
      const A = imgs[i], B = imgs[i + 1];
      const sa = scenes[i];
      // First 60% of each segment: push into A. Last 40%: dissolve into B settling from 1.18.
      const push = ease(Math.min(1, t / 0.75));
      const mix = ease(Math.min(1, Math.max(0, (t - 0.55) / 0.45)));
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0d0b18';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (A) draw(A, 1.04 + push * 0.6, sa.fx, sa.fy, 1);
      if (B && mix > 0) {
        const sb = scenes[i + 1];
        draw(B, 1.18 - mix * 0.14, sb.fx, sb.fy, mix);
      }
      ctx.globalAlpha = 1;
      caps.forEach((c, k) => {
        const c0 = (k + 0.78) / (n - 1), c1 = k === caps.length - 1 ? 1.01 : (k + 1.55) / (n - 1);
        c.classList.toggle('on', p > c0 && p < c1);
      });
      if (bar) bar.style.transform = `scaleX(${p})`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
