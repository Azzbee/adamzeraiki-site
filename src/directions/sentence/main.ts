// "Sentence": one living object, drawn in glyphs, steered by a sentence.
// A small WebGL render (one pixel per character cell) is read back and every cell is
// replaced by a glyph whose ink density matches the pixel's brightness. The glyph set
// can be Latin, Arabic or Chinese: the three scripts Adam reads.
import * as THREE from 'three';
import { build, type ObjectId } from '../../scripts/objects';

export type Entry = {
  id: string;
  verb: string;
  crumb: string;
  object: ObjectId;
  line: string;
  body: string;
  link?: { href: string; text: string };
};
export type Data = {
  verbs: string[];
  entries: Entry[];
  email: string;
  links: { label: string; href: string; note: string }[];
};

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- glyph ramps, ordered by measured ink density ---------- */
const SCRIPTS = {
  latin: { label: 'Latin', font: '"Martian Mono", ui-monospace, monospace', set: ' .,:;-=+*#%@', fixed: true },
  arabic: { label: 'Arabic', font: '"Noto Naskh Arabic", "Geeza Pro", serif', set: ' ـءاأإآدذرزوؤةهيىبتثنجحخسشصضطظعغفقكلم' },
  hanzi: { label: 'Chinese', font: '"Noto Sans SC", "PingFang SC", sans-serif', set: ' 丶一二十丁人入大中天木日目田电国画' },
} as const;
type ScriptId = keyof typeof SCRIPTS;

async function rampFor(id: ScriptId, px: number): Promise<string[]> {
  const s = SCRIPTS[id] as { font: string; set: string; fixed?: boolean };
  if (s.fixed) { try { await document.fonts.load(`${px}px ${s.font}`); } catch {} return Array.from(s.set); }
  try { await document.fonts.load(`${px}px ${s.font}`, s.set); } catch {}
  const c = document.createElement('canvas');
  const size = 32; c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  const scored: [string, number][] = [];
  for (const ch of Array.from(new Set(Array.from(s.set)))) {
    x.clearRect(0, 0, size, size);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `${size * 0.8}px ${s.font}`;
    x.fillText(ch, size / 2, size / 2);
    const d = x.getImageData(0, 0, size, size).data;
    let ink = 0; for (let i = 3; i < d.length; i += 4) ink += d[i];
    scored.push([ch, ink]);
  }
  scored.sort((a, b) => a[1] - b[1]);
  // Keep a spread of ~16 steps so each step is visibly denser than the last.
  const out: string[] = [];
  const max = scored[scored.length - 1][1] || 1;
  const steps = 16;
  for (let k = 0; k < steps; k++) {
    const target = (k / (steps - 1)) * max;
    let best = scored[0];
    for (const sc of scored) if (Math.abs(sc[1] - target) < Math.abs(best[1] - target)) best = sc;
    out.push(best[0]);
  }
  out[0] = ' ';
  return out;
}

export async function init(data: Data) {
  const view = document.getElementById('glyphs') as HTMLCanvasElement;
  const ctx = view.getContext('2d')!;
  const live = document.getElementById('live')!;
  const cap = document.getElementById('cap')!;

  /* ---------- three.js, rendered tiny ---------- */
  const gl = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  // Brightness only: a key light, a soft fill, a fresnel rim and a vertical falloff, so
  // even flat faces carry a gradient the glyphs can follow.
  scene.overrideMaterial = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz);
      vY = (modelMatrix*vec4(position,1.0)).y; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
        vec3 L = normalize(vec3(-0.55,0.7,0.6));
        float key = max(dot(n,L),0.0);
        float fill = max(dot(n,normalize(vec3(0.7,-0.2,0.5))),0.0)*0.25;
        float rim = pow(1.0-max(dot(n,vV),0.0),2.2)*0.55;
        float spec = pow(max(dot(reflect(-L,n),vV),0.0),24.0)*0.35;
        float l = 0.08 + key*0.62 + fill + rim + spec;
        l *= 0.78 + 0.22*clamp(vY*0.6+0.5,0.0,1.0);
        gl_FragColor = vec4(vec3(clamp(l,0.0,1.0)),1.0); }`,
    side: THREE.DoubleSide,
  });
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.25, 4.2); camera.lookAt(0, 0, 0);
  const pivot = new THREE.Group(); scene.add(pivot);

  let cols = 0, rows = 0, cw = 0, ch = 0, dpr = 1;
  let pixels = new Uint8Array(0), prev = new Float32Array(0), cur = new Float32Array(0);
  let script: ScriptId = 'latin';
  let ramp: string[] = await rampFor('latin', 14);

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    const small = W < 700;
    const fontPx = small ? 9 : 12;
    cw = fontPx * 0.78; ch = fontPx * 1.18;
    cols = Math.min(240, Math.floor(W / cw));
    rows = Math.min(140, Math.floor(H / ch));
    view.width = Math.floor(W * dpr); view.height = Math.floor(H * dpr);
    view.style.width = W + 'px'; view.style.height = H + 'px';
    gl.setSize(cols, rows, false);
    camera.aspect = (cols * cw) / (rows * ch);
    // keep the object a similar size on narrow screens
    camera.position.z = camera.aspect < 0.8 ? 4.2 / Math.max(camera.aspect, 0.45) * 0.62 : 4.2;
    camera.updateProjectionMatrix();
    pixels = new Uint8Array(cols * rows * 4);
    cur = new Float32Array(cols * rows); prev = new Float32Array(cols * rows);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fontSize = fontPx;
  }
  let fontSize = 12;

  /* ---------- objects ---------- */
  const cache = new Map<string, { group: THREE.Group; animate?: (t: number, g: THREE.Group) => void }>();
  function objectFor(id: ObjectId) {
    if (!cache.has(id)) {
      const b = build(id);
      const box = new THREE.Box3().setFromObject(b.group);
      const size = box.getSize(new THREE.Vector3()).length() || 1;
      const centre = box.getCenter(new THREE.Vector3());
      b.group.position.sub(centre);
      const holder = new THREE.Group(); holder.add(b.group);
      holder.scale.setScalar(1.85 / size);
      cache.set(id, { group: holder, animate: b.animate ? (t) => b.animate!(t, b.group) : undefined });
    }
    return cache.get(id)!;
  }

  let index = 0;
  let current = objectFor(data.entries[0].object);
  pivot.add(current.group);
  let swapT = 1; // 0..1 progress of the glyph scramble between objects

  function show(i: number, announce = true) {
    index = (i + data.entries.length) % data.entries.length;
    const e = data.entries[index];
    const next = objectFor(e.object);
    if (next !== current) {
      prev.set(cur);
      pivot.remove(current.group); current = next; pivot.add(current.group);
      swapT = reduce ? 1 : 0;
    }
    renderCrumbs();
    cap.textContent = e.line;
    if (announce) live.textContent = `I ${e.verb} ${e.crumb}. ${e.line}`;
    try { history.replaceState(null, '', '#' + e.id); } catch {}
  }

  /* ---------- sentence (breadcrumb) ---------- */
  const verbBtn = document.getElementById('verb') as HTMLButtonElement;
  const thingBtn = document.getElementById('thing') as HTMLButtonElement;
  const menu = document.getElementById('menu')!;
  function renderCrumbs() {
    const e = data.entries[index];
    verbBtn.querySelector('span')!.textContent = e.verb;
    thingBtn.querySelector('span')!.textContent = e.crumb;
  }
  let menuFor: 'verb' | 'thing' | null = null;
  function openMenu(kind: 'verb' | 'thing') {
    if (menuFor === kind) return closeMenu();
    menuFor = kind;
    const e = data.entries[index];
    const opts = kind === 'verb'
      ? data.verbs.map((v) => ({ label: v, on: v === e.verb, go: () => show(data.entries.findIndex((x) => x.verb === v)) }))
      : data.entries.filter((x) => x.verb === e.verb).map((x) => ({ label: x.crumb, on: x.id === e.id, go: () => show(data.entries.indexOf(x)) }));
    menu.innerHTML = '';
    const head = document.createElement('p'); head.textContent = kind === 'verb' ? 'I…' : `I ${e.verb}…`; menu.appendChild(head);
    opts.forEach((o) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = o.label; b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(o.on));
      b.onclick = () => { o.go(); closeMenu(); (kind === 'verb' ? verbBtn : thingBtn).focus(); };
      menu.appendChild(b);
    });
    const anchor = kind === 'verb' ? verbBtn : thingBtn;
    const r = anchor.getBoundingClientRect();
    menu.style.left = Math.min(r.left, innerWidth - 260) + 'px';
    menu.style.top = r.bottom + 8 + 'px';
    menu.hidden = false;
    anchor.setAttribute('aria-expanded', 'true');
    (menu.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus();
  }
  function closeMenu() {
    menuFor = null; menu.hidden = true;
    verbBtn.setAttribute('aria-expanded', 'false'); thingBtn.setAttribute('aria-expanded', 'false');
  }
  verbBtn.onclick = () => openMenu('verb');
  thingBtn.onclick = () => openMenu('thing');
  menu.addEventListener('keydown', (ev) => {
    const items = Array.from(menu.querySelectorAll('button')) as HTMLButtonElement[];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    if (ev.key === 'ArrowDown') { items[(i + 1) % items.length].focus(); ev.preventDefault(); }
    if (ev.key === 'ArrowUp') { items[(i - 1 + items.length) % items.length].focus(); ev.preventDefault(); }
  });
  document.addEventListener('pointerdown', (ev) => {
    const t = ev.target as Node;
    if (!menu.hidden && !menu.contains(t) && t !== verbBtn && t !== thingBtn && !verbBtn.contains(t) && !thingBtn.contains(t)) closeMenu();
  });

  /* ---------- command palette ---------- */
  const pal = document.getElementById('palette')!;
  const q = document.getElementById('q') as HTMLInputElement;
  const list = document.getElementById('plist')!;
  const prevw = document.getElementById('preview')!;
  type Row = { group: string; label: string; note: string; run: () => void; entry?: Entry; href?: string };
  let rows_: Row[] = [];
  let sel = 0;
  function allRows(): Row[] {
    const r: Row[] = [];
    r.push({ group: 'Reach me', label: 'Copy email', note: data.email, run: () => { navigator.clipboard?.writeText(data.email).then(() => toast('Email copied')).catch(() => (location.href = 'mailto:' + data.email)); } });
    data.links.forEach((l) => r.push({ group: 'Reach me', label: l.label, note: l.note, href: l.href, run: () => window.open(l.href, '_blank', 'noopener') }));
    r.push({ group: 'Actions', label: playing ? 'Pause the object' : 'Spin the object', note: 'Space', run: () => togglePlay() });
    (Object.keys(SCRIPTS) as ScriptId[]).forEach((s) => r.push({ group: 'Actions', label: `Draw in ${SCRIPTS[s].label} letters`, note: s === script ? 'On' : '', run: () => setScript(s) }));
    r.push({ group: 'Actions', label: 'See every design direction', note: '/directions', href: '/directions', run: () => (location.href = '/directions') });
    data.verbs.forEach((v) => data.entries.filter((e) => e.verb === v).forEach((e) =>
      r.push({ group: `I ${v}`, label: e.crumb, note: e.link ? 'Link' : '', entry: e, run: () => show(data.entries.indexOf(e)) })));
    return r;
  }
  function renderPalette() {
    const term = q.value.trim().toLowerCase();
    rows_ = allRows().filter((r) => !term || (r.label + ' ' + r.group + ' ' + (r.entry?.body || '') + ' ' + r.note).toLowerCase().includes(term));
    sel = Math.min(sel, Math.max(0, rows_.length - 1));
    list.innerHTML = '';
    let last = '';
    rows_.forEach((r, i) => {
      if (r.group !== last) { const h = document.createElement('p'); h.className = 'grp'; h.textContent = r.group; list.appendChild(h); last = r.group; }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'row'; b.id = 'row' + i; b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', String(i === sel));
      b.innerHTML = `<span></span><small></small>`;
      b.querySelector('span')!.textContent = r.label;
      b.querySelector('small')!.textContent = r.note;
      b.onmouseenter = () => { sel = i; mark(); };
      b.onclick = () => activate(i);
      list.appendChild(b);
    });
    if (!rows_.length) { const p = document.createElement('p'); p.className = 'none'; p.textContent = 'Nothing matches. Try “agents”, “cells” or “hackathon”.'; list.appendChild(p); }
    mark();
  }
  function mark() {
    list.querySelectorAll('.row').forEach((b, i) => b.setAttribute('aria-selected', String(i === sel)));
    const r = rows_[sel];
    q.setAttribute('aria-activedescendant', r ? 'row' + sel : '');
    document.getElementById('row' + sel)?.scrollIntoView({ block: 'nearest' });
    prevw.innerHTML = '';
    if (r?.entry) {
      const e = r.entry;
      const h = document.createElement('h2'); h.textContent = e.crumb;
      const w = document.createElement('p'); w.className = 'when'; w.textContent = e.line;
      prevw.append(h, w);
      if (e.body && e.body !== e.line) { const bd = document.createElement('p'); bd.textContent = e.body; prevw.appendChild(bd); }
      if (e.link) { const a = document.createElement('a'); a.href = e.link.href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = e.link.text; prevw.appendChild(a); }
    } else if (r) {
      const h = document.createElement('h2'); h.textContent = r.label;
      const p = document.createElement('p'); p.className = 'when'; p.textContent = r.note;
      prevw.append(h, p);
    }
  }
  function activate(i: number) {
    const r = rows_[i]; if (!r) return;
    const keep = !!r.entry === false && r.group === 'Actions' && !r.href;
    r.run();
    if (r.entry || r.href || r.group === 'Reach me') closePalette();
    else if (keep) renderPalette();
  }
  let lastFocus: HTMLElement | null = null;
  function openPalette() {
    closeMenu();
    lastFocus = document.activeElement as HTMLElement;
    pal.hidden = false; document.body.classList.add('pal-open');
    q.value = ''; sel = rows_.length ? 0 : 0;
    // start on the current entry so the preview shows what's on screen
    renderPalette();
    const at = rows_.findIndex((r) => r.entry?.id === data.entries[index].id);
    if (at >= 0) { sel = at; mark(); }
    q.focus();
  }
  function closePalette() {
    pal.hidden = true; document.body.classList.remove('pal-open');
    lastFocus?.focus?.();
  }
  document.getElementById('kbtn')!.onclick = openPalette;
  pal.addEventListener('pointerdown', (ev) => { if (ev.target === pal) closePalette(); });
  q.addEventListener('input', () => { sel = 0; renderPalette(); });
  q.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') { sel = Math.min(rows_.length - 1, sel + 1); mark(); ev.preventDefault(); }
    if (ev.key === 'ArrowUp') { sel = Math.max(0, sel - 1); mark(); ev.preventDefault(); }
    if (ev.key === 'Enter') { activate(sel); ev.preventDefault(); }
  });
  pal.addEventListener('keydown', (ev) => {
    if (ev.key === 'Tab') { // keep focus inside the dialog
      const f = Array.from(pal.querySelectorAll('input,button,a')) as HTMLElement[];
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (ev.shiftKey && i <= 0) { f[f.length - 1].focus(); ev.preventDefault(); }
      else if (!ev.shiftKey && i === f.length - 1) { f[0].focus(); ev.preventDefault(); }
    }
  });

  const toastEl = document.getElementById('toast')!;
  let toastTimer = 0;
  function toast(msg: string) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastTimer); toastTimer = window.setTimeout(() => toastEl.classList.remove('on'), 1600);
  }

  /* ---------- scripts ---------- */
  const scriptBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-script]'));
  async function setScript(s: ScriptId) {
    script = s;
    ramp = await rampFor(s, fontSize);
    scriptBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.script === s)));
    if (!reduce) { prev.set(cur); swapT = 0; }
    toast(`Drawing in ${SCRIPTS[s].label} letters`);
  }
  scriptBtns.forEach((b) => (b.onclick = () => setScript(b.dataset.script as ScriptId)));

  /* ---------- motion + input ---------- */
  let playing = !reduce;
  let yaw = -0.6, pitch = 0.12, vyaw = 0;
  function togglePlay() { playing = !playing; toast(playing ? 'Spinning' : 'Paused'); }
  let drag: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null;
  view.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, yaw, pitch, moved: false }; view.setPointerCapture(ev.pointerId); });
  view.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    const ny = drag.yaw + dx * 0.008;
    vyaw = ny - yaw; yaw = ny;
    pitch = Math.max(-0.7, Math.min(0.7, drag.pitch + dy * 0.006));
  });
  view.addEventListener('pointerup', () => {
    if (drag && !drag.moved) show(index + 1); // a tap moves on to the next thing
    drag = null;
  });
  addEventListener('keydown', (ev) => {
    const typing = (ev.target as HTMLElement).tagName === 'INPUT';
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); pal.hidden ? openPalette() : closePalette(); return; }
    if (ev.key === 'Escape') { if (!pal.hidden) closePalette(); else closeMenu(); return; }
    if (typing || !pal.hidden) return;
    if (ev.key === ' ' && (ev.target === document.body || ev.target === view)) { ev.preventDefault(); togglePlay(); }
    if (ev.key === 'ArrowRight') show(index + 1);
    if (ev.key === 'ArrowLeft') show(index - 1);
  });

  /* ---------- draw ---------- */
  const NOISE = Array.from('#%&@*+=-:.');
  let t0 = performance.now(), last = t0;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    if (!drag) {
      if (playing) yaw += dt * 0.55;
      yaw += vyaw; vyaw *= 0.92;
    }
    pivot.rotation.set(pitch, yaw, 0);
    if (playing && current.animate) current.animate(t, current.group);
    gl.render(scene, camera);
    const g = gl.getContext();
    g.readPixels(0, 0, cols, rows, g.RGBA, g.UNSIGNED_BYTE, pixels);

    if (swapT < 1) swapT = Math.min(1, swapT + dt / 0.45);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.font = `${fontSize}px ${SCRIPTS[script].font}`;
    const n = ramp.length - 1;
    const buckets: [number, number, string][][] = [[], [], [], []];
    for (let y = 0; y < rows; y++) {
      const src = (rows - 1 - y) * cols; // WebGL rows start at the bottom
      for (let x = 0; x < cols; x++) {
        const p = (src + x) * 4;
        const l = (pixels[p] * 0.2126 + pixels[p + 1] * 0.7152 + pixels[p + 2] * 0.0722) / 255;
        const c = y * cols + x;
        cur[c] = l;
        let v = l, glyph = '';
        if (swapT < 1) {
          const o = prev[c];
          v = Math.random() < swapT ? l : o;
          if (v > 0.04 && Math.random() < 0.6 * (1 - Math.abs(swapT * 2 - 1))) glyph = NOISE[(Math.random() * NOISE.length) | 0];
        }
        if (v < 0.04) continue;
        const k = Math.min(n, Math.max(1, Math.round(Math.pow(v, 0.8) * n)));
        if (!glyph) glyph = ramp[k];
        const b = Math.min(3, (v * 4) | 0);
        buckets[b].push([x, y, glyph]);
      }
    }
    const alphas = [0.42, 0.62, 0.82, 1];
    for (let b = 0; b < 4; b++) {
      ctx.fillStyle = `rgba(236,234,228,${alphas[b]})`;
      for (const [x, y, s] of buckets[b]) ctx.fillText(s, x * cw + cw / 2, y * ch + ch / 2);
    }
    if (playing || drag || swapT < 1 || Math.abs(vyaw) > 1e-4) requestAnimationFrame(frame);
    else { idle = true; }
  }
  let idle = false;
  function wake() { if (idle) { idle = false; last = performance.now(); requestAnimationFrame(frame); } }
  ['pointerdown', 'pointermove', 'keydown', 'click'].forEach((e) => addEventListener(e, wake, { passive: true }));

  layout();
  addEventListener('resize', () => { layout(); wake(); });
  const start = data.entries.findIndex((e) => '#' + e.id === location.hash);
  show(start >= 0 ? start : 0, false);
  requestAnimationFrame(frame);
  document.body.classList.add('ready');

  // expose for the playwright checks
  (window as any).__sentence = { show, setScript, openPalette };
}
