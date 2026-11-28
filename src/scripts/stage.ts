// One renderer, many views. Every [data-view] element on the page gets its own scene,
// drawn into that element's on-screen rectangle with a scissor test. A single fixed canvas
// sits above the content (pointer-events: none) so hero objects can float over the type.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { build, labels, type ObjectId } from './objects';

interface Item {
  id: ObjectId;
  root: THREE.Group;
  animate?: (t: number, g: THREE.Group) => void;
  base: THREE.Vector3;
  baseRot: THREE.Euler;
  scale: number;
  phase: number;
  spinAt: number;
  delay: number;
  depth: number;
}
interface View {
  el: HTMLElement;
  kind: 'hero' | 'well';
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  items: Item[];
  rect: DOMRect;
  visible: boolean;
  visW: number;
  visH: number;
}

type Slot = { id: ObjectId; x: number; y: number; s: number; ry?: number; rx?: number; mobile?: [number, number, number] | null };
// x, y: position as a fraction of the hero (0..1). s: size as a fraction of hero height.
// mobile: [x, y, s] override for narrow screens, or null to hide there.
const HERO: Slot[] = [
  { id: 'knight', x: 0.1, y: 0.2, s: 0.21, ry: 0.5, mobile: [0.14, 0.2, 0.13] },
  { id: 'f1', x: 0.34, y: 0.19, s: 0.24, ry: 0.55, rx: 0.32, mobile: [0.43, 0.15, 0.13] },
  { id: 'laptop', x: 0.57, y: 0.23, s: 0.22, ry: -0.35, rx: 0.3, mobile: null },
  { id: 'trophy', x: 0.8, y: 0.2, s: 0.22, ry: -0.3, mobile: [0.87, 0.2, 0.13] },
  { id: 'dna', x: 0.93, y: 0.5, s: 0.3, mobile: [0.9, 0.4, 0.14] },
  { id: 'robot', x: 0.76, y: 0.55, s: 0.18, ry: -0.4, mobile: [0.66, 0.21, 0.1] },
  { id: 'chat', x: 0.645, y: 0.43, s: 0.11, ry: 0.35, mobile: null },
];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;

export function startStage() {
  const canvas = document.getElementById('stage') as HTMLCanvasElement | null;
  if (!canvas) return;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.autoClear = false;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const shadowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(22,35,58,.28)');
    g.addColorStop(1, 'rgba(22,35,58,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();

  function makeScene() {
    const scene = new THREE.Scene();
    scene.environment = env;
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 5, 4);
    scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd9e1ee, 0.7));
    return scene;
  }

  function place(id: ObjectId, size: number): Pick<Item, 'root' | 'animate'> {
    const built = build(id);
    const pivot = new THREE.Group();
    const inner = built.group;
    const box = new THREE.Box3().setFromObject(inner);
    const c = box.getCenter(new THREE.Vector3());
    const dim = box.getSize(new THREE.Vector3());
    inner.position.sub(c);
    const holder = new THREE.Group();
    holder.add(inner);
    holder.scale.setScalar(size / Math.max(dim.x, dim.y, dim.z));
    pivot.add(holder);
    return { root: pivot, animate: built.animate ? (t) => built.animate!(t, inner) : undefined };
  }

  const views: View[] = [];
  const isNarrow = () => innerWidth < 720;

  // Hero
  const heroEl = document.querySelector<HTMLElement>('[data-view="hero"]');
  if (heroEl) {
    const scene = makeScene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    views.push({ el: heroEl, kind: 'hero', scene, camera, items: [], rect: heroEl.getBoundingClientRect(), visible: true, visW: 1, visH: 1 });
  }

  // Wells
  document.querySelectorAll<HTMLElement>('[data-view="well"]').forEach((el) => {
    const id = el.dataset.object as ObjectId;
    const scene = makeScene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.55, 4.6);
    camera.lookAt(0, -0.05, 0);
    const p = place(id, Number(el.dataset.size || 1.7));
    const item: Item = {
      id,
      ...p,
      base: new THREE.Vector3(0, 0.05, 0),
      baseRot: new THREE.Euler(Number(el.dataset.rx || 0.1), Number(el.dataset.ry || -0.45), 0),
      scale: 1,
      phase: Math.random() * 10,
      spinAt: -10,
      delay: 0,
      depth: 1,
    };
    scene.add(item.root);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.0;
    scene.add(shadow);
    views.push({ el, kind: 'well', scene, camera, items: [item], rect: el.getBoundingClientRect(), visible: false, visW: 1, visH: 1 });
  });

  function layoutHero() {
    const v = views.find((x) => x.kind === 'hero');
    if (!v) return;
    v.rect = v.el.getBoundingClientRect();
    v.camera.aspect = v.rect.width / v.rect.height;
    v.camera.updateProjectionMatrix();
    v.visH = 2 * v.camera.position.z * Math.tan(THREE.MathUtils.degToRad(v.camera.fov / 2));
    v.visW = v.visH * v.camera.aspect;
    v.items.forEach((it) => v.scene.remove(it.root));
    v.items = [];
    const narrow = isNarrow();
    HERO.forEach((slot, i) => {
      let { x, y, s } = slot;
      if (narrow) {
        if (slot.mobile === null) return;
        if (slot.mobile) [x, y, s] = slot.mobile;
      }
      const vh = Math.min(innerHeight, v.rect.height) / v.rect.height;
      const size = s * vh * v.visH * (narrow ? 1 : Math.min(1, v.camera.aspect / 1.6));
      const p = place(slot.id, size);
      const it: Item = {
        id: slot.id,
        ...p,
        base: new THREE.Vector3((x - 0.5) * v.visW, (0.5 - y * vh) * v.visH, 0),
        baseRot: new THREE.Euler(slot.rx ?? 0.15, slot.ry ?? 0, 0),
        scale: 1,
        phase: i * 1.7,
        spinAt: -10,
        delay: 0.15 + i * 0.09,
        depth: 0.6 + (i % 3) * 0.3,
      };
      v.scene.add(it.root);
      v.items.push(it);
    });
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth, innerHeight, false);
    canvas!.style.width = innerWidth + 'px';
    canvas!.style.height = innerHeight + 'px';
    layoutHero();
  }
  let lastW = innerWidth;
  addEventListener('resize', () => {
    // Mobile browsers fire resize when the URL bar moves; only rebuild on width changes.
    if (Math.abs(innerWidth - lastW) > 2 || !coarse) {
      lastW = innerWidth;
      resize();
    } else {
      renderer.setSize(innerWidth, innerHeight, false);
      canvas!.style.height = innerHeight + 'px';
    }
  });
  resize();

  // Pointer
  const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: false, inside: false };
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.moved = true;
    pointer.inside = true;
  }, { passive: true });
  document.addEventListener('pointerleave', () => (pointer.inside = false));

  const ray = new THREE.Raycaster();
  function hitAt(cx: number, cy: number): { view: View; item: Item } | null {
    for (const v of views) {
      if (!v.visible) continue;
      const r = v.rect;
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) continue;
      const ndc = new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, v.camera);
      for (const it of v.items) {
        if (ray.intersectObject(it.root, true).length) return { view: v, item: it };
      }
    }
    return null;
  }

  const tip = document.getElementById('tip');
  let tipTimer = 0;
  function showTip(view: View, item: Item) {
    if (!tip) return;
    const p = item.root.position.clone().project(view.camera);
    const x = view.rect.left + ((p.x + 1) / 2) * view.rect.width;
    const y = view.rect.top + ((1 - p.y) / 2) * view.rect.height;
    tip.textContent = labels[item.id];
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -140%)`;
    tip.classList.add('on');
    clearTimeout(tipTimer);
    tipTimer = window.setTimeout(() => tip.classList.remove('on'), 1800);
  }

  addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    const hit = hitAt(e.clientX, e.clientY);
    if (!hit) return;
    hit.item.spinAt = elapsed();
    if (hit.view.kind === 'hero') showTip(hit.view, hit.item);
  });

  // Loop
  const t0 = performance.now();
  const elapsed = () => (performance.now() - t0) / 1000;
  const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
  const backOut = (x: number) => {
    const c1 = 1.5;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  function frame() {
    const now = elapsed();
    const t = reduced ? 0 : now;
    const W = innerWidth;
    const H = innerHeight;

    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    if (pointer.moved && !coarse) {
      pointer.moved = false;
      document.body.style.cursor = hitAt(pointer.x, pointer.y) ? 'pointer' : '';
    }

    for (const v of views) {
      v.rect = v.el.getBoundingClientRect();
      const r = v.rect;
      v.visible = r.bottom > 0 && r.top < H && r.right > 0 && r.left < W && r.width > 0;
      if (!v.visible) continue;

      if (v.kind === 'well') {
        const aspect = r.width / r.height;
        if (Math.abs(v.camera.aspect - aspect) > 1e-3) {
          v.camera.aspect = aspect;
          v.camera.updateProjectionMatrix();
        }
      }

      const local = {
        x: Math.max(-1, Math.min(1, ((pointer.x - r.left) / r.width) * 2 - 1)),
        y: Math.max(-1, Math.min(1, ((pointer.y - r.top) / r.height) * 2 - 1)),
      };
      const lean = !coarse && pointer.inside && (v.kind === 'hero' || (pointer.x > r.left && pointer.x < r.right && pointer.y > r.top && pointer.y < r.bottom));
      const scrollOut = v.kind === 'hero' ? Math.max(0, -r.top / Math.max(r.height, 1)) : 0;

      for (const it of v.items) {
        const intro = reduced || v.kind === 'well' ? 1 : Math.min(1, Math.max(0, (now - it.delay) / 0.9));
        const pop = reduced || v.kind === 'well' ? 1 : backOut(intro);
        const spinK = Math.min(1, (now - it.spinAt) / 1.1);
        const spin = reduced ? 0 : spinK < 1 ? easeOut(spinK) * Math.PI * 2 : 0;
        const idle = reduced ? 0 : Math.sin(t * 0.6 + it.phase) * 0.28;
        const tx = lean ? local.y * 0.25 : 0;
        const ty = lean ? local.x * 0.55 : 0;
        it.root.rotation.x += (it.baseRot.x + tx + (v.kind === 'hero' ? Math.sin(t * 0.4 + it.phase) * 0.08 : 0) - it.root.rotation.x) * 0.08;
        const targetY = it.baseRot.y + idle + ty;
        it.root.userData.ry = (it.root.userData.ry ?? targetY) + (targetY - (it.root.userData.ry ?? targetY)) * 0.08;
        it.root.rotation.y = it.root.userData.ry + spin;
        const bob = reduced ? 0 : Math.sin(t * 1.1 + it.phase) * (v.kind === 'hero' ? 0.08 : 0.05);
        it.root.position.set(
          it.base.x,
          it.base.y + bob + scrollOut * it.depth * v.visH * 0.35,
          it.base.z - (1 - easeOut(intro)) * 4,
        );
        it.root.scale.setScalar(Math.max(0.0001, pop));
        it.animate?.(t);
      }

      const left = Math.round(r.left);
      const bottom = Math.round(H - r.bottom);
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      renderer.setViewport(left, bottom, w, h);
      renderer.setScissor(left, bottom, w, h);
      renderer.render(v.scene, v.camera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('webgl-ready');
}
