import { startFluid } from './fluid';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function start() {
  const canvas = document.getElementById('fluid') as HTMLCanvasElement;
  const ok = startFluid(
    canvas,
    (ctx, w, h) => {
      const narrow = w / h < 0.9;
      ctx.fillStyle = '#fff';
      ctx.textBaseline = 'alphabetic';
      const pad = w * 0.045;
      let size = narrow ? w * 0.27 : Math.min(w * 0.205, h * 0.42);
      ctx.font = `800 ${size}px "Syne Variable", "Syne", sans-serif`;
      // Fit "Zeraiki" to the width
      const zw = ctx.measureText('Zeraiki').width;
      const max = w - pad * 2;
      if (zw > max) {
        size *= max / zw;
        ctx.font = `800 ${size}px "Syne Variable", "Syne", sans-serif`;
      }
      const y2 = narrow ? h * 0.56 : h * 0.72;
      ctx.fillText('Adam', pad, y2 - size * 0.86);
      ctx.fillText('Zeraiki', pad, y2);
    },
    { bg: hex('#1d33f5'), ink: hex('#f6f3ec'), accent: hex('#ffe38f') },
  );
  if (!ok) document.documentElement.classList.add('no-fluid');

  // Horizontal gallery driven by vertical scroll
  const track = document.querySelector<HTMLElement>('.htrack');
  const hsec = document.querySelector<HTMLElement>('.hscroll');
  function gallery() {
    if (!track || !hsec) return;
    if (innerWidth < 760) {
      track.style.transform = '';
      return;
    }
    const r = hsec.getBoundingClientRect();
    const dist = track.scrollWidth - innerWidth;
    hsec.style.height = `${dist + innerHeight}px`;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    const bar = document.querySelector<HTMLElement>('.hprog i');
    if (bar) bar.style.transform = `scaleX(${p})`;
  }

  // Counters
  const counters = [...document.querySelectorAll<HTMLElement>('[data-count]')];
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target as HTMLElement;
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      if (reduced) {
        el.textContent = target.toLocaleString('en-GB') + suffix;
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / 1400);
        const e = 1 - Math.pow(1 - k, 4);
        el.textContent = Math.round(target * e).toLocaleString('en-GB') + suffix;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  counters.forEach((c) => io.observe(c));

  // Hover reveal on the events list
  const float = document.getElementById('float') as HTMLImageElement | null;
  let fx = 0, fy = 0, tx = 0, ty = 0, on = false;
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((row) => {
    row.addEventListener('pointerenter', () => {
      if (!float || matchMedia('(pointer: coarse)').matches) return;
      float.src = row.dataset.reveal!;
      on = true;
      float.classList.add('on');
    });
    row.addEventListener('pointerleave', () => {
      on = false;
      float?.classList.remove('on');
    });
  });
  addEventListener('pointermove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
  }, { passive: true });

  function frame() {
    gallery();
    if (float && on) {
      fx += (tx - fx) * (reduced ? 1 : 0.16);
      fy += (ty - fy) * (reduced ? 1 : 0.16);
      float.style.transform = `translate3d(${fx - 140}px, ${fy - 140}px, 0) rotate(${(tx - fx) * 0.04}deg)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  addEventListener('resize', gallery);
}
