// The room: an isometric diorama. Scroll moves an orthographic camera between stations,
// and the light goes from sunset to night. Objects are clickable and jump to their section.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { build, clay, type ObjectId } from '../../scripts/objects';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = {
  wallL: '#c9bde6', wallB: '#b9abdf', floor: '#d9a066', floorDark: '#c48d57', navy: '#24365A', butter: '#FFE38F',
  mint: '#95E0C4', peach: '#FFBFA3', sky: '#A6D3FF', lilac: '#B7A6FF', ivory: '#FBFAF7', wood: '#9a6a44', cork: '#c8a277',
};

type Station = { target: THREE.Vector3; zoom: number };
const STATIONS: Station[] = [
  { target: new THREE.Vector3(-0.4, 1.9, -0.6), zoom: 1.12 },
  { target: new THREE.Vector3(-3.9, 1.9, -0.2), zoom: 2.25 },
  { target: new THREE.Vector3(-4.6, 3.5, -0.2), zoom: 2.4 },
  { target: new THREE.Vector3(1.0, 3.2, -4.4), zoom: 2.15 },
  { target: new THREE.Vector3(2.5, 1.3, 2.1), zoom: 2.35 },
  { target: new THREE.Vector3(-2.9, 3.2, -4.6), zoom: 1.9 },
];

function box(w: number, h: number, d: number, color: string, r = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)), clay(color, { roughness: 0.75, clearcoat: 0.1 }));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function place(id: ObjectId, size: number) {
  const b = build(id);
  const inner = b.group;
  const bb = new THREE.Box3().setFromObject(inner);
  const c = bb.getCenter(new THREE.Vector3());
  const d = bb.getSize(new THREE.Vector3());
  inner.position.sub(c);
  inner.position.y += d.y / 2; // sit on its base
  const holder = new THREE.Group();
  holder.add(inner);
  holder.scale.setScalar(size / Math.max(d.x, d.y, d.z));
  holder.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return { g: holder, animate: b.animate ? (t: number) => b.animate!(t, inner) : undefined };
}

function skyline() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d')!;
  const lights = document.createElement('canvas');
  lights.width = 1024;
  lights.height = 512;
  const lx = lights.getContext('2d')!;
  let s = 3;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  x.fillStyle = '#1b2245';
  // Haussmann rooftops
  for (let i = 0; i < 26; i++) {
    const w = 40 + rnd() * 50;
    const h = 120 + rnd() * 120;
    const bx = i * 40 - 20;
    x.fillRect(bx, 512 - h, w, h);
    x.beginPath();
    x.moveTo(bx - 4, 512 - h);
    x.lineTo(bx + w / 2, 512 - h - 22);
    x.lineTo(bx + w + 4, 512 - h);
    x.fill();
    for (let wy = 512 - h + 16; wy < 500; wy += 22)
      for (let wx = bx + 6; wx < bx + w - 8; wx += 14)
        if (rnd() > 0.55) {
          lx.fillStyle = rnd() > 0.3 ? '#ffd38a' : '#ffe9b8';
          lx.fillRect(wx, wy, 6, 9);
        }
  }
  // A tapering lattice tower in the distance
  const tx = 700;
  x.beginPath();
  x.moveTo(tx - 60, 512);
  x.quadraticCurveTo(tx - 18, 330, tx - 4, 120);
  x.lineTo(tx, 70);
  x.lineTo(tx + 4, 120);
  x.quadraticCurveTo(tx + 18, 330, tx + 60, 512);
  x.closePath();
  x.fill();
  lx.fillStyle = '#ffd38a';
  for (let i = 0; i < 40; i++) {
    const t = i / 40;
    const yy = 512 - t * 430;
    const half = 60 * Math.pow(1 - t, 1.6) + 3;
    lx.fillRect(tx - half + rnd() * half * 2, yy, 3, 3);
  }
  const a = new THREE.CanvasTexture(c);
  const b = new THREE.CanvasTexture(lights);
  a.colorSpace = b.colorSpace = THREE.SRGBColorSpace;
  return { silhouette: a, lights: b };
}

export function start() {
  const canvas = document.getElementById('room') as HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const DIR = new THREE.Vector3(1, 0.82, 1).normalize();

  // Lights
  const hemi = new THREE.HemisphereLight('#ffe9d6', '#6b5a8a', 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb27a', 3.2);
  sun.position.set(-3.2, 6.5, -10);
  sun.target.position.set(0, 0, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#cfd9ff', 0.6);
  fill.position.set(8, 6, 6);
  scene.add(fill);

  // Room shell
  const floor = box(10, 0.3, 10, P.floor, 0.02);
  floor.position.set(0, -0.15, 0);
  scene.add(floor);
  for (let i = -4; i <= 4; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(10, 0.005, 0.02), clay(P.floorDark));
    plank.position.set(0, 0.003, i * 1.1);
    scene.add(plank);
  }
  const wallL = box(0.3, 6, 10, P.wallL, 0.02);
  wallL.position.set(-5.15, 3, 0);
  scene.add(wallL);
  // Back wall with a window hole: x in [-4.2, -1.6], y in [1.9, 4.7]
  const wb = (w: number, h: number, x: number, y: number) => {
    const m = box(w, h, 0.3, P.wallB, 0.02);
    m.position.set(x, y, -5.15);
    scene.add(m);
  };
  wb(0.8, 6, -4.7, 3);
  wb(6.6 + 0.0, 6, 1.7 + 0.0, 3);
  wb(2.6, 1.9, -2.9, 0.95);
  wb(2.6, 1.3, -2.9, 5.35);
  // Window frame and sill
  const frameM = P.ivory;
  [[-2.9, 4.72, 2.8, 0.1], [-2.9, 1.88, 2.8, 0.1]].forEach(([x, y, w, h]) => {
    const f = box(w, h, 0.36, frameM, 0.02);
    f.position.set(x, y, -5.05);
    scene.add(f);
  });
  [[-4.25, 3.3], [-1.55, 3.3], [-2.9, 3.3]].forEach(([x, y], i) => {
    const f = box(i === 2 ? 0.06 : 0.1, 2.9, 0.36, frameM, 0.02);
    f.position.set(x, y, -5.05);
    scene.add(f);
  });
  const sill = box(3.0, 0.1, 0.6, frameM, 0.02);
  sill.position.set(-2.9, 1.85, -4.75);
  scene.add(sill);
  // Sky and Paris outside
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uNight: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uNight;
      void main(){
        vec3 dayTop = vec3(.55,.62,.95), dayBot = vec3(1.,.66,.45);
        vec3 nTop = vec3(.04,.06,.18), nBot = vec3(.16,.14,.38);
        vec3 top = mix(dayTop, nTop, uNight), bot = mix(dayBot, nBot, uNight);
        vec3 c = mix(bot, top, smoothstep(.0, 1., vUv.y));
        float st = step(.996, fract(sin(dot(floor(vUv * 220.), vec2(12.9898, 78.233))) * 43758.5453)) * uNight * smoothstep(.4, .9, vUv.y);
        gl_FragColor = vec4(c + st, 1.);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), skyMat);
  sky.position.set(-2.9, 3.6, -7.2);
  scene.add(sky);
  const sl = skyline();
  const city = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({ map: sl.silhouette, transparent: true, toneMapped: false }));
  city.position.set(-2.9, 2.4, -7.0);
  scene.add(city);
  const cityLights = new THREE.MeshBasicMaterial({ map: sl.lights, transparent: true, toneMapped: false, opacity: 0, blending: THREE.AdditiveBlending });
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), cityLights);
  cl.position.set(-2.9, 2.4, -6.99);
  scene.add(cl);

  const anims: ((t: number) => void)[] = [];
  const clickable: { obj: THREE.Object3D; label: string; section: string }[] = [];
  function add(id: ObjectId, size: number, pos: [number, number, number], ry = 0, label?: string, section?: string, rx = 0) {
    const { g, animate } = place(id, size);
    g.position.set(...pos);
    g.rotation.set(rx, ry, 0);
    scene.add(g);
    if (animate) anims.push(animate);
    if (label && section) clickable.push({ obj: g, label, section });
    return g;
  }

  // Desk station
  const desk = box(1.8, 0.1, 4.2, P.wood, 0.03);
  desk.position.set(-4.05, 1.5, -0.3);
  scene.add(desk);
  [[-4.8, -2.2], [-3.3, -2.2], [-4.8, 1.6], [-3.3, 1.6]].forEach(([x, z]) => {
    const leg = box(0.1, 1.5, 0.1, P.navy, 0.02);
    leg.position.set(x, 0.75, z);
    scene.add(leg);
  });
  add('laptop', 1.35, [-4.15, 1.55, -0.7], Math.PI / 2, 'Things I’ve built', 'built');
  add('phone', 0.62, [-3.55, 1.56, 0.55], Math.PI / 2 + 0.35, 'Peakly', 'built', -Math.PI / 2 + 0.05);
  add('chat', 0.55, [-3.9, 2.75, -1.75], Math.PI / 2 - 0.4, 'Alfred', 'built');
  add('robot', 1.05, [-1.2, 0.0, 1.6], Math.PI / 4 + 0.3, 'AI agents', 'built');
  // Lamp
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 32), clay(P.navy));
  lampBase.position.set(-4.5, 1.58, -2.0);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 12), clay(P.navy));
  lampArm.position.set(-4.5, 2.08, -2.0);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.36, 32, 1, true), clay(P.butter, { side: THREE.DoubleSide }));
  shade.position.set(-4.3, 2.55, -1.9);
  shade.rotation.z = -0.6;
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), bulbMat);
  bulb.position.set(-4.24, 2.47, -1.88);
  [lampBase, lampArm, shade].forEach((m) => ((m.castShadow = true), scene.add(m)));
  scene.add(bulb);
  const lamp = new THREE.PointLight('#ffcf7a', 0, 9, 1.6);
  lamp.position.set(-4.0, 2.3, -1.7);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512);
  scene.add(lamp);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.26, 24), clay(P.mint));
  mug.position.set(-3.6, 1.68, -1.5);
  mug.castShadow = true;
  scene.add(mug);
  // Chair
  const seat = box(1.0, 0.1, 1.0, P.navy, 0.05);
  seat.position.set(-2.8, 0.95, 0.1);
  const back = box(0.1, 1.0, 1.0, P.navy, 0.05);
  back.position.set(-2.32, 1.5, 0.1);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), clay('#6b7a99'));
  stem.position.set(-2.8, 0.45, 0.1);
  [seat, back, stem].forEach((m) => scene.add(m));

  // Research board on the left wall
  const board = box(0.08, 1.9, 3.4, P.cork, 0.03);
  board.position.set(-4.95, 3.75, -0.3);
  scene.add(board);
  add('paper', 1.1, [-4.86, 3.15, -1.2], Math.PI / 2, 'Teaching-style paper', 'research', 0);
  add('sliders', 0.95, [-4.86, 3.3, 0.35], Math.PI / 2, 'Weight-editing agents', 'research');
  add('graph', 0.8, [-4.4, 4.75, 0.9], Math.PI / 2, 'Lattice', 'built');
  add('dna', 1.2, [-3.55, 1.55, 1.45], 0, 'AI x biology', 'research');
  add('cell', 0.5, [-4.5, 1.55, 1.0], 0, 'SkinPerturb', 'research');

  // Shelves on the back wall
  [2.55, 3.95].forEach((y) => {
    const s = box(4.2, 0.1, 0.9, P.wood, 0.03);
    s.position.set(1.3, y, -4.55);
    scene.add(s);
  });
  add('trophy', 1.0, [0.2, 2.6, -4.55], 0.25, 'Paris Builds', 'events');
  add('microphone', 0.95, [1.5, 2.6, -4.5], -0.3, 'Paper Club', 'events');
  add('f1', 1.5, [1.4, 4.0, -4.55], 0.5, 'Formula 1', 'elsewhere');
  add('badge', 1.2, [2.85, 2.6, -4.6], -0.2, 'HackEurope', 'events');
  add('scalpel', 0.9, [-0.2, 4.0, -4.55], 0.2, 'Surgical-tool recognition', 'built');

  // Side table with chess
  const table = box(1.9, 0.1, 1.9, P.ivory, 0.04);
  table.position.set(2.5, 1.0, 2.1);
  scene.add(table);
  const tleg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 1.0, 16), clay(P.navy));
  tleg.position.set(2.5, 0.5, 2.1);
  tleg.castShadow = true;
  scene.add(tleg);
  const cb = document.createElement('canvas');
  cb.width = cb.height = 256;
  const cx = cb.getContext('2d')!;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    cx.fillStyle = (i + j) % 2 ? '#24365A' : '#FBFAF7';
    cx.fillRect(i * 32, j * 32, 32, 32);
  }
  const cbt = new THREE.CanvasTexture(cb);
  cbt.colorSpace = THREE.SRGBColorSpace;
  const chessboard = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.4), [clay(P.wood), clay(P.wood), new THREE.MeshPhysicalMaterial({ map: cbt, roughness: 0.4, clearcoat: 0.6 }), clay(P.wood), clay(P.wood), clay(P.wood)]);
  chessboard.position.set(2.5, 1.08, 2.1);
  chessboard.receiveShadow = true;
  scene.add(chessboard);
  add('knight', 0.55, [2.3, 1.11, 1.95], 0.8, 'Chess', 'elsewhere');
  const pawnPts = [[0, 0], [0.12, 0], [0.12, 0.04], [0.06, 0.08], [0.05, 0.2], [0.09, 0.24], [0.04, 0.26], [0, 0.36]].map(([a, b]) => new THREE.Vector2(a, b));
  [[2.75, 2.35, P.ivory], [2.05, 2.45, P.navy], [2.85, 1.8, P.navy]].forEach(([x, z, c]) => {
    const pawn = new THREE.Mesh(new THREE.LatheGeometry(pawnPts, 24), clay(c as string, { clearcoat: 1 }));
    pawn.position.set(x as number, 1.11, z as number);
    pawn.castShadow = true;
    scene.add(pawn);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), clay(c as string, { clearcoat: 1 }));
    head.position.set(x as number, 1.11 + 0.36, z as number);
    head.castShadow = true;
    scene.add(head);
  });
  add('tile', 0.45, [3.25, 1.05, 2.75], -0.5, 'Learning Mandarin', 'elsewhere', -Math.PI / 2 + 0.2);
  add('globe', 0.95, [-4.4, 1.55, 0.25], 0, 'Paris, Dubai, London', 'elsewhere');
  add('pin', 0.5, [-2.3, 1.9, -4.75], 0.3, 'Noura', 'built');

  // Rug and plant
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.03, 64), clay(P.mint, { roughness: 0.95, clearcoat: 0 }));
  rug.position.set(0.4, 0.015, 0.8);
  rug.receiveShadow = true;
  scene.add(rug);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.28, 0.6, 24), clay(P.peach));
  pot.position.set(4.1, 0.3, -4.1);
  pot.castShadow = true;
  scene.add(pot);
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), clay('#5fae84'));
    leaf.scale.set(0.5, 1.4, 0.25);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(4.1 + Math.cos(a) * 0.25, 1.0 + (i % 3) * 0.2, -4.1 + Math.sin(a) * 0.25);
    leaf.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
    leaf.castShadow = true;
    scene.add(leaf);
  }

  (window as any).__room = { scene, cam };
  // Sizing
  let fw = 14;
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  resize();
  addEventListener('resize', resize);

  // Scroll stations
  const sections = [...document.querySelectorAll<HTMLElement>('[data-station]')];
  let stage = 0;
  const tgt = new THREE.Vector3().copy(STATIONS[0].target);
  let zoom = 1;
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const ease = (x: number) => x * x * (3 - 2 * x);

  function stageTarget() {
    let s = 0;
    for (const el of sections) {
      const r = el.getBoundingClientRect();
      s += Math.min(1, Math.max(0, (innerHeight * 0.8 - r.top) / (innerHeight * 0.7)));
    }
    return s;
  }

  // Hover and click
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  const tip = document.getElementById('tip')!;
  let hovered: (typeof clickable)[number] | null = null;
  addEventListener('pointermove', (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`;
  }, { passive: true });
  canvas.addEventListener('click', () => {
    if (hovered) document.getElementById(hovered.section)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });

  const t0 = performance.now();
  let lastNow = t0;
  function frame(now: number) {
    const t = reduced ? 0 : (now - t0) / 1000;
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    stage += (stageTarget() - stage) * (reduced ? 1 : 1 - Math.exp(-dt * 4.5));
    const i = Math.min(STATIONS.length - 2, Math.floor(stage));
    const f = ease(Math.min(1, Math.max(0, stage - i)));
    const A = STATIONS[i];
    const B = STATIONS[i + 1];
    tgt.lerpVectors(A.target, B.target, f);
    zoom = A.zoom + (B.zoom - A.zoom) * f;

    const aspect = innerWidth / innerHeight;
    const mobile = innerWidth < 760;
    fw = mobile ? 12.5 : Math.max(14, 11 * aspect);
    const w = fw / zoom;
    const h = w / aspect;
    cam.left = -w / 2;
    cam.right = w / 2;
    cam.top = h / 2;
    cam.bottom = -h / 2;
    cam.updateProjectionMatrix();

    const look = tgt.clone();
    cam.position.copy(look).addScaledVector(DIR, 30);
    cam.lookAt(look);
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    // Push the subject beside the text panel (right on desktop, top on phones)
    // In the hero the room sits right of the name (desktop) or above it (phones).
    if (mobile) look.addScaledVector(up, -h * (0.2 - 0.04 * Math.max(0, 1 - stage)));
    else look.addScaledVector(right, -w * (0.17 + 0.05 * Math.max(0, 1 - stage)));
    cam.position.copy(look).addScaledVector(DIR, 30);
    cam.lookAt(look);
    cam.updateMatrixWorld();

    // Sunset to night across the page
    const night = Math.min(1, Math.max(0, (stage - 1.5) / 3.5));
    skyMat.uniforms.uNight.value = night;
    sun.intensity = 3.2 * (1 - night) + 0.15;
    sun.color.setHSL(0.07, 0.9, 0.62 + night * 0.1);
    hemi.intensity = 1.1 - night * 0.55;
    hemi.color.set(night > 0.5 ? '#c8cdf5' : '#ffe9d6');
    lamp.intensity = 2 + night * 26;
    bulbMat.color.setHSL(0.13, 1, 0.75 + night * 0.2);
    cityLights.opacity = night;

    anims.forEach((a) => a(t));

    // Hover test
    if (!matchMedia('(pointer: coarse)').matches) {
      ray.setFromCamera(ndc, cam);
      let found: (typeof clickable)[number] | null = null;
      let best = Infinity;
      for (const c of clickable) {
        const hit = ray.intersectObject(c.obj, true)[0];
        if (hit && hit.distance < best) {
          best = hit.distance;
          found = c;
        }
      }
      if (found !== hovered) {
        hovered = found;
        tip.textContent = found ? found.label : '';
        tip.classList.toggle('on', !!found);
        canvas.style.cursor = found ? 'pointer' : '';
      }
    }

    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
