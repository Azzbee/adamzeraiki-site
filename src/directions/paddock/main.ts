// Paddock: the page is one lap. Scroll drives the car round the circuit, the timing tower
// re-orders as each section takes the lead, and the speed trace plots your real scroll speed.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Closed Catmull-Rom through hand-placed points, as an SVG path.
const PTS: [number, number][] = [
  [200, 520], [450, 522], [700, 518], [800, 500], [860, 430], [830, 350], [870, 270], [905, 165],
  [860, 95], [780, 110], [740, 170], [650, 205], [530, 175], [420, 120], [300, 95], [190, 120],
  [140, 200], [205, 285], [160, 360], [115, 440], [140, 505],
];
function trackPath(): string {
  const p = PTS;
  const n = p.length;
  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d + ' Z';
}

export function start() {
  const d = trackPath();
  document.querySelectorAll<SVGPathElement>('[data-track]').forEach((el) => el.setAttribute('d', d));
  const lapPath = document.getElementById('lap') as unknown as SVGPathElement;
  const car = document.getElementById('car') as unknown as SVGGElement;
  const ghost = document.getElementById('ghost') as unknown as SVGGElement;
  const total = lapPath.getTotalLength();
  lapPath.style.strokeDasharray = `${total}`;

  // Sector marks at the start of each section
  const sections = [...document.querySelectorAll<HTMLElement>('[data-sector]')];
  const marks = document.getElementById('marks') as unknown as SVGGElement;
  const docH = () => document.documentElement.scrollHeight - innerHeight;
  function placeMarks() {
    marks.innerHTML = '';
    sections.forEach((s, i) => {
      const f = Math.min(0.97, s.offsetTop / Math.max(1, docH()));
      const pt = lapPath.getPointAtLength(f * total);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
      g.innerHTML = `<circle r="7" class="mk"/><text x="12" y="-10" class="mk-t">${i === sections.length - 1 ? "PIT" : "S" + (i + 1)}</text>`;
      marks.appendChild(g);
    });
  }
  placeMarks();
  addEventListener('resize', placeMarks);

  // Timing tower
  const tower = document.getElementById('tower')!;
  const rows = [...tower.querySelectorAll<HTMLElement>('[data-row]')];
  let leader = -1;
  function setLeader(k: number) {
    if (k === leader) return;
    leader = k;
    const order = [k, ...rows.map((_, i) => i).filter((i) => i !== k)];
    order.forEach((idx, pos) => {
      const r = rows[idx];
      r.style.transform = `translateY(${pos * 100}%)`;
      r.querySelector('.pos')!.textContent = String(pos + 1);
      r.classList.toggle('lead', pos === 0);
    });
  }

  // Clocks
  const sessionEl = document.getElementById('session')!;
  const parisEl = document.getElementById('paris')!;
  const lapEl = document.getElementById('lapn')!;
  const speedEl = document.getElementById('speed')!;
  const t0 = performance.now();
  const fmtParis = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });

  // Speed trace
  const trace = document.getElementById('trace') as HTMLCanvasElement;
  const tctx = trace.getContext('2d')!;
  const samples: number[] = new Array(240).fill(0);
  let lastY = scrollY;
  let lastT = performance.now();
  let speed = 0;

  // Hero map shrinks into the corner mini-map as you leave the hero
  const mapWrap = document.getElementById('mapwrap')!;
  const hero = document.getElementById('top')!;

  function frame(now: number) {
    const dt = Math.max(1, now - lastT);
    const v = Math.abs(scrollY - lastY) / (dt / 1000);
    lastY = scrollY;
    lastT = now;
    speed += (v - speed) * 0.15;
    samples.push(speed);
    samples.shift();

    const prog = Math.min(1, Math.max(0, scrollY / Math.max(1, docH())));
    const len = prog * total;
    lapPath.style.strokeDashoffset = `${total - len}`;
    const p = lapPath.getPointAtLength(len);
    const q = lapPath.getPointAtLength(Math.min(total, len + 2));
    const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
    car.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${ang})`);
    // Ghost: an idle reference car circulating on its own
    const gl = reduced ? 0 : ((now / 1000) * 0.045 * total) % total;
    const gp = lapPath.getPointAtLength(gl);
    ghost.setAttribute('transform', `translate(${gp.x} ${gp.y})`);

    let k = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < innerHeight * 0.45) k = i;
    });
    if (scrollY >= innerHeight * 0.4) setLeader(k);
    else if (leader !== -2) {
      leader = -2;
      rows.forEach((r, i) => {
        r.style.transform = `translateY(${i * 100}%)`;
        r.querySelector('.pos')!.textContent = String(i + 1);
        r.classList.remove('lead');
      });
    }

    const secs = (now - t0) / 1000;
    const m = Math.floor(secs / 60);
    sessionEl.textContent = `${String(m).padStart(2, '0')}:${(secs % 60).toFixed(1).padStart(4, '0')}`;
    parisEl.textContent = fmtParis.format(new Date());
    lapEl.textContent = `${Math.min(sections.length, k + (scrollY > innerHeight * 0.4 ? 1 : 0))}/${sections.length}`;
    speedEl.textContent = String(Math.round(speed * 0.36)).padStart(3, ' ');

    // Trace
    const W = trace.clientWidth;
    const H = trace.clientHeight;
    if (trace.width !== W * 2) {
      trace.width = W * 2;
      trace.height = H * 2;
    }
    tctx.setTransform(2, 0, 0, 2, 0, 0);
    tctx.clearRect(0, 0, W, H);
    tctx.strokeStyle = 'rgba(255,255,255,.08)';
    tctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      tctx.beginPath();
      tctx.moveTo(0, (H * i) / 4);
      tctx.lineTo(W, (H * i) / 4);
      tctx.stroke();
    }
    const max = Math.max(1600, ...samples);
    tctx.beginPath();
    samples.forEach((s, i) => {
      const x = (i / (samples.length - 1)) * W;
      const y = H - 4 - (s / max) * (H - 10);
      i ? tctx.lineTo(x, y) : tctx.moveTo(x, y);
    });
    tctx.strokeStyle = '#b388ff';
    tctx.lineWidth = 2;
    tctx.stroke();

    // Map position
    const hr = hero.getBoundingClientRect();
    const out = Math.min(1, Math.max(0, -hr.top / (hr.height * 0.6)));
    mapWrap.style.setProperty('--out', out.toFixed(3));
    document.body.classList.toggle('racing', out > 0.98);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  rows.forEach((r) =>
    r.addEventListener('click', () => {
      const id = r.dataset.row!;
      document.getElementById(id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }),
  );
}
