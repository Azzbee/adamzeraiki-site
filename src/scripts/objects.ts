// Procedural low-poly "clay" objects. Every object is built from primitives so the
// page ships no model files. Each factory returns a Group roughly centred on the origin;
// the stage normalises size afterwards.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = {
  ink: '#16233A',
  navy: '#24365A',
  lilac: '#B7A6FF',
  mint: '#95E0C4',
  peach: '#FFBFA3',
  sky: '#A6D3FF',
  butter: '#FFE38F',
  coral: '#FF9E8A',
  ivory: '#FBFAF7',
  silver: '#DCE1EA',
  rubber: '#2A3344',
};

type Animator = (t: number, g: THREE.Group) => void;
export interface Built {
  group: THREE.Group;
  animate?: Animator;
}

const matCache = new Map<string, THREE.Material>();
export function clay(color: string, opts: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(
      key,
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.42,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.3,
        ...opts,
      }),
    );
  }
  return matCache.get(key)!;
}
const metal = (color: string) => clay(color, { metalness: 0.55, roughness: 0.28, clearcoat: 0.2 });
const glow = (color: string) =>
  clay(color, { emissive: new THREE.Color(color), emissiveIntensity: 0.65, roughness: 0.3 });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function slab(w: number, h: number, d: number, r: number, mat: THREE.Material) {
  const bevel = Math.min(d * 0.35, 0.04);
  const geo = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, Math.max(r - bevel, 0.01)), {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.translate(0, 0, -(d - bevel * 2) / 2);
  return new THREE.Mesh(geo, mat);
}

// Draws onto a canvas and returns a plane showing it. Corners are cut with transparency.
function screen(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void, radius = 0.08) {
  const W = 512;
  const H = Math.round((512 * h) / w);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const r = (radius / w) * W;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, r);
  ctx.clip();
  draw(ctx, W, H);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

const FONT = '"Schibsted Grotesk Variable", "Schibsted Grotesk", system-ui, sans-serif';

/* ------------------------------------------------------------------ objects */

function trophy(): Built {
  const g = new THREE.Group();
  const gold = clay(C.butter, { roughness: 0.3, clearcoat: 0.9, sheen: 0.4 });
  const pts = [
    [0, 0.02], [0.1, 0.02], [0.09, 0.12], [0.16, 0.26], [0.32, 0.42], [0.44, 0.64], [0.5, 0.9], [0.52, 1.04],
    [0.47, 1.05], [0.44, 0.92], [0.38, 0.66], [0.2, 0.5], [0, 0.46],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = mesh(new THREE.LatheGeometry(pts, 48), gold, 0, -0.05, 0);
  g.add(cup);
  for (const s of [-1, 1]) {
    const h = mesh(new THREE.TorusGeometry(0.2, 0.045, 12, 32, Math.PI), gold, s * 0.5, 0.68, 0);
    h.rotation.z = s * -Math.PI / 2;
    g.add(h);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.34, 20), gold, 0, -0.18, 0));
  g.add(mesh(new RoundedBoxGeometry(0.46, 0.12, 0.46, 3, 0.04), gold, 0, -0.38, 0));
  g.add(mesh(new RoundedBoxGeometry(0.72, 0.22, 0.72, 3, 0.06), clay(C.navy), 0, -0.55, 0));
  const plate = mesh(new RoundedBoxGeometry(0.36, 0.08, 0.02, 2, 0.01), gold, 0, -0.55, 0.365);
  g.add(plate);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.055 : 0.13;
    i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  const st = mesh(starGeo, clay(C.coral), 0, 0.58, 0.43);
  st.rotation.x = -0.28;
  g.add(st);
  return { group: g };
}

function laptop(): Built {
  const g = new THREE.Group();
  const shell = metal(C.silver);
  g.add(mesh(new RoundedBoxGeometry(1.6, 0.07, 1.06, 3, 0.03), shell, 0, 0, 0));
  const keys = mesh(new RoundedBoxGeometry(1.36, 0.02, 0.5, 2, 0.008), clay('#C9CFDA'), 0, 0.04, -0.12);
  g.add(keys);
  g.add(mesh(new RoundedBoxGeometry(0.5, 0.012, 0.3, 2, 0.005), clay('#CDD3DE'), 0, 0.038, 0.3));
  const lid = new THREE.Group();
  lid.position.set(0, 0.035, -0.52);
  const lidMesh = mesh(new RoundedBoxGeometry(1.6, 1.04, 0.045, 3, 0.02), shell, 0, 0.52, 0);
  lid.add(lidMesh);
  const scr = screen(1.5, 0.94, (ctx, W, H) => {
    ctx.fillStyle = '#1C2A45';
    ctx.fillRect(0, 0, W, H);
    const cols = [C.lilac, C.mint, C.peach, C.sky, C.butter];
    let y = 34;
    let i = 0;
    while (y < H - 20) {
      let x = 30 + (i % 4 === 1 || i % 4 === 2 ? 34 : 0) + (i % 7 === 3 ? 34 : 0);
      const segs = 1 + ((i * 7) % 3);
      for (let s = 0; s < segs; s++) {
        const w = 30 + ((i * 37 + s * 53) % 120);
        ctx.fillStyle = cols[(i + s * 2) % cols.length];
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.roundRect(x, y, w, 12, 6);
        ctx.fill();
        x += w + 14;
      }
      y += 26;
      i++;
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.mint;
    ctx.fillRect(30, y - 12, 10, 18);
  });
  scr.position.set(0, 0.52, 0.025);
  lid.add(scr);
  lid.rotation.x = -0.22;
  g.add(lid);
  g.position.y = -0.3;
  return { group: g };
}

function badge(): Built {
  const g = new THREE.Group();
  g.add(slab(0.9, 1.22, 0.05, 0.08, clay(C.ivory)));
  const face = screen(0.84, 1.16, (ctx, W, H) => {
    ctx.fillStyle = C.ivory;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.lilac;
    ctx.fillRect(0, 0, W, H * 0.24);
    ctx.fillStyle = C.ink;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('Paris', 40, H * 0.42);
    ctx.fillText('Builds', 40, H * 0.42 + 66);
    ctx.font = `500 34px ${FONT}`;
    ctx.fillStyle = '#5B6577';
    ctx.fillText('Organiser', 40, H * 0.42 + 126);
    ctx.fillStyle = C.ink;
    ctx.font = `800 120px ${FONT}`;
    ctx.fillText('36h', 40, H - 52);
    ctx.fillStyle = C.ivory;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 50, 34, 100, 22, 11);
    ctx.fill();
  }, 0.06);
  face.position.z = 0.03;
  g.add(face);
  g.add(mesh(new RoundedBoxGeometry(0.22, 0.12, 0.08, 2, 0.03), metal(C.silver), 0, 0.66, 0));
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0.7, 0),
    new THREE.Vector3(-0.32, 1.1, -0.05),
    new THREE.Vector3(-0.4, 1.6, -0.2),
    new THREE.Vector3(0, 1.85, -0.3),
    new THREE.Vector3(0.4, 1.6, -0.2),
    new THREE.Vector3(0.32, 1.1, -0.05),
    new THREE.Vector3(0.05, 0.7, 0),
  ]);
  g.add(mesh(new THREE.TubeGeometry(curve, 64, 0.035, 8), clay(C.sky)));
  g.position.y = -0.45;
  return { group: g };
}

function dna(): Built {
  const g = new THREE.Group();
  const N = 22;
  const sphere = new THREE.SphereGeometry(0.075, 20, 14);
  const rungGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const y = (t - 0.5) * 2.3;
    const a = t * Math.PI * 3.2;
    const r = 0.42;
    const p1 = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    const p2 = new THREE.Vector3(-Math.cos(a) * r, y, -Math.sin(a) * r);
    g.add(mesh(sphere, clay(C.mint), p1.x, p1.y, p1.z));
    g.add(mesh(sphere, clay(C.lilac), p2.x, p2.y, p2.z));
    const rung = mesh(rungGeo, clay(i % 2 ? C.peach : C.butter));
    rung.position.copy(p1).add(p2).multiplyScalar(0.5);
    rung.scale.y = p1.distanceTo(p2) - 0.12;
    rung.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
    g.add(rung);
  }
  for (const [col, sign] of [[C.mint, 1], [C.lilac, -1]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80;
      const a = t * Math.PI * 3.2;
      pts.push(new THREE.Vector3(sign * Math.cos(a) * 0.42, (t - 0.5) * 2.3, sign * Math.sin(a) * 0.42));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.035, 8), clay(col)));
  }
  g.rotation.z = 0.35;
  const inner = new THREE.Group();
  inner.add(g);
  return { group: inner, animate: (t) => (g.rotation.y = t * 0.5) };
}

function cell(): Built {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.85, 64, 48);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = 1 + 0.06 * Math.sin(v.x * 4.1 + v.y * 2.3) + 0.04 * Math.sin(v.z * 5.3 - v.y * 3.1);
    v.multiplyScalar(n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const membrane = new THREE.Mesh(
    geo,
    clay(C.mint, { transparent: true, opacity: 0.42, depthWrite: false, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide }),
  );
  g.add(mesh(new THREE.SphereGeometry(0.34, 40, 30), clay(C.lilac), 0.12, 0.05, 0));
  g.add(mesh(new THREE.SphereGeometry(0.12, 24, 18), clay(C.navy), 0.2, 0.12, 0.2));
  const org = new THREE.CapsuleGeometry(0.05, 0.16, 6, 12);
  const spots: [number, number, number, string][] = [
    [-0.42, 0.28, 0.2, C.peach], [-0.3, -0.38, 0.3, C.butter], [0.38, -0.36, -0.2, C.peach],
    [-0.15, 0.48, -0.32, C.sky], [0.5, 0.3, 0.25, C.butter], [-0.5, -0.05, -0.3, C.sky],
  ];
  spots.forEach(([x, y, z, c], i) => {
    const m = mesh(org, clay(c), x, y, z);
    m.rotation.set(i, i * 2, i * 0.7);
    g.add(m);
  });
  g.add(membrane);
  return { group: g, animate: (t) => g.scale.setScalar(1 + Math.sin(t * 1.4) * 0.02) };
}

function knight(): Built {
  const g = new THREE.Group();
  const mat = clay(C.navy, { roughness: 0.25, clearcoat: 1 });
  const base = [
    [0, 0], [0.52, 0], [0.54, 0.08], [0.48, 0.14], [0.5, 0.2], [0.4, 0.26], [0.34, 0.34], [0.36, 0.4], [0, 0.4],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(base, 48), mat, 0, -0.9, 0));
  const s = new THREE.Shape();
  s.moveTo(-0.3, 0);
  s.bezierCurveTo(-0.42, 0.35, -0.44, 0.72, -0.22, 0.98);
  s.lineTo(-0.12, 1.2);
  s.lineTo(0.0, 1.03);
  s.bezierCurveTo(0.2, 1.02, 0.38, 0.86, 0.5, 0.66);
  s.bezierCurveTo(0.53, 0.58, 0.5, 0.5, 0.44, 0.5);
  s.bezierCurveTo(0.34, 0.48, 0.22, 0.52, 0.12, 0.56);
  s.bezierCurveTo(0.22, 0.38, 0.32, 0.2, 0.3, 0);
  s.lineTo(-0.3, 0);
  const depth = 0.3;
  const geo = new THREE.ExtrudeGeometry(s, {
    depth, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 32,
  });
  geo.translate(0, 0, -depth / 2);
  g.add(mesh(geo, mat, 0, -0.52, 0));
  for (const z of [-0.23, 0.23]) g.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), clay(C.ivory), 0.1, 0.32, z));
  const mane = new THREE.Shape();
  mane.moveTo(0, 0);
  for (let i = 0; i < 5; i++) mane.quadraticCurveTo(-0.1, i * 0.12 + 0.06, 0, (i + 1) * 0.12);
  mane.lineTo(0.04, 0.6);
  mane.lineTo(0.04, 0);
  const mg = new THREE.ExtrudeGeometry(mane, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  mg.translate(0, 0, -0.06);
  const m = mesh(mg, clay(C.lilac), -0.4, -0.18, 0);
  m.rotation.z = -0.32;
  g.add(m);
  return { group: g };
}

function f1(): Built {
  const g = new THREE.Group();
  const body = clay(C.peach, { roughness: 0.25, clearcoat: 1 });
  const dark = clay(C.navy);
  const rubber = clay(C.rubber, { roughness: 0.7, clearcoat: 0 });
  // Side profile extruded across the car's width.
  const p = new THREE.Shape();
  p.moveTo(-1.15, 0.05);
  p.lineTo(-1.15, 0.12);
  p.bezierCurveTo(-0.6, 0.14, -0.35, 0.24, -0.15, 0.27);
  p.lineTo(0.15, 0.3);
  p.bezierCurveTo(0.3, 0.46, 0.55, 0.44, 0.7, 0.32);
  p.lineTo(0.95, 0.26);
  p.lineTo(0.98, 0.05);
  p.lineTo(-1.15, 0.05);
  const bodyGeo = new THREE.ExtrudeGeometry(p, { depth: 0.3, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 });
  bodyGeo.translate(0, 0, -0.15);
  g.add(mesh(bodyGeo, body));
  // Sidepods
  for (const z of [-0.27, 0.27]) g.add(mesh(new RoundedBoxGeometry(0.75, 0.2, 0.22, 3, 0.08), body, 0.25, 0.16, z));
  // Cockpit and halo
  g.add(mesh(new RoundedBoxGeometry(0.34, 0.06, 0.22, 2, 0.03), dark, 0.02, 0.33, 0));
  const halo = mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 24, Math.PI), dark, 0.02, 0.36, 0);
  halo.rotation.y = Math.PI / 2;
  halo.rotation.z = 0;
  g.add(halo);
  g.add(mesh(new THREE.SphereGeometry(0.075, 20, 14), clay(C.butter), 0.02, 0.4, 0));
  // Front wing
  g.add(mesh(new RoundedBoxGeometry(0.3, 0.025, 1.0, 2, 0.01), dark, -1.08, 0.06, 0));
  for (const z of [-0.5, 0.5]) g.add(mesh(new RoundedBoxGeometry(0.3, 0.12, 0.025, 2, 0.01), body, -1.08, 0.1, z));
  // Rear wing
  for (const z of [-0.36, 0.36]) g.add(mesh(new RoundedBoxGeometry(0.28, 0.42, 0.03, 2, 0.012), dark, 1.0, 0.36, z));
  g.add(mesh(new RoundedBoxGeometry(0.26, 0.04, 0.74, 2, 0.015), body, 1.0, 0.54, 0));
  g.add(mesh(new RoundedBoxGeometry(0.2, 0.03, 0.74, 2, 0.012), body, 0.98, 0.44, 0));
  // Wheels
  const tyre = new THREE.CylinderGeometry(0.2, 0.2, 0.2, 32);
  const rim = new THREE.CylinderGeometry(0.11, 0.11, 0.205, 24);
  const wheels: THREE.Group[] = [];
  for (const [x, z] of [[-0.68, 0.52], [-0.68, -0.52], [0.7, 0.55], [0.7, -0.55]]) {
    const w = new THREE.Group();
    const ty = new THREE.Mesh(tyre, rubber);
    const ri = new THREE.Mesh(rim, clay(C.sky));
    ty.rotation.x = ri.rotation.x = Math.PI / 2;
    w.add(ty, ri);
    w.position.set(x, 0.2, z);
    g.add(w);
    wheels.push(w);
  }
  g.position.y = -0.25;
  return { group: g };
}

function robot(): Built {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(1.1, 0.86, 0.86, 5, 0.26), clay(C.ivory), 0, 0.15, 0));
  g.add(mesh(new RoundedBoxGeometry(0.86, 0.52, 0.1, 4, 0.05), clay(C.navy, { roughness: 0.2, clearcoat: 1 }), 0, 0.15, 0.42));
  const eyeGeo = new THREE.CapsuleGeometry(0.06, 0.12, 6, 12);
  const eyes: THREE.Mesh[] = [];
  for (const x of [-0.2, 0.2]) {
    const e = mesh(eyeGeo, glow(C.mint), x, 0.17, 0.48);
    g.add(e);
    eyes.push(e);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 10), clay(C.navy), 0, 0.7, 0));
  const bulb = mesh(new THREE.SphereGeometry(0.085, 20, 14), glow(C.peach), 0, 0.86, 0);
  g.add(bulb);
  for (const x of [-0.6, 0.6]) {
    const ear = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24), clay(C.lilac), x, 0.15, 0);
    ear.rotation.z = Math.PI / 2;
    g.add(ear);
  }
  g.add(mesh(new RoundedBoxGeometry(0.7, 0.4, 0.55, 4, 0.16), clay(C.sky), 0, -0.5, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 20), clay(C.silver), 0, -0.3, 0));
  return {
    group: g,
    animate: (t) => {
      const blink = Math.sin(t * 2.3) > 0.985 ? 0.15 : 1;
      eyes.forEach((e) => (e.scale.y = blink));
      bulb.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
    },
  };
}

function chat(): Built {
  const g = new THREE.Group();
  const s = roundedRect(1.4, 0.95, 0.38);
  const tail = new THREE.Shape();
  tail.moveTo(-0.45, -0.3);
  tail.lineTo(-0.62, -0.72);
  tail.lineTo(-0.12, -0.42);
  const opts = { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 24 };
  const m = clay(C.sky, { roughness: 0.3, clearcoat: 1 });
  const geoA = new THREE.ExtrudeGeometry(s, opts);
  const geoB = new THREE.ExtrudeGeometry(tail, opts);
  geoA.translate(0, 0, -0.09);
  geoB.translate(0, 0, -0.09);
  g.add(new THREE.Mesh(geoA, m), new THREE.Mesh(geoB, m));
  const dots: THREE.Mesh[] = [];
  [-0.34, 0, 0.34].forEach((x) => {
    const d = mesh(new THREE.SphereGeometry(0.1, 24, 16), clay(C.ivory), x, 0, 0.16);
    d.scale.z = 0.6;
    g.add(d);
    dots.push(d);
  });
  return { group: g, animate: (t) => dots.forEach((d, i) => (d.position.y = Math.max(0, Math.sin(t * 4 - i * 0.7)) * 0.09)) };
}

function phone(): Built {
  const g = new THREE.Group();
  g.add(slab(0.78, 1.56, 0.1, 0.14, clay(C.navy, { roughness: 0.2, clearcoat: 1 })));
  const scr = screen(0.7, 1.48, (ctx, W, H) => {
    ctx.fillStyle = '#F6F7FB';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.roundRect(W / 2 - 70, 22, 140, 36, 18);
    ctx.fill();
    ctx.font = `800 54px ${FONT}`;
    ctx.fillText('Today', 40, 150);
    const rings = [C.coral, C.mint, C.sky];
    rings.forEach((c, i) => {
      ctx.lineWidth = 30;
      ctx.lineCap = 'round';
      ctx.strokeStyle = c + '44';
      ctx.beginPath();
      ctx.arc(W / 2, 390, 150 - i * 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.arc(W / 2, 390, 150 - i * 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (0.82 - i * 0.18));
      ctx.stroke();
    });
    const tasks = [C.lilac, C.butter, C.mint, C.peach];
    tasks.forEach((c, i) => {
      const y = 620 + i * 96;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(36, y, W - 72, 76, 22);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(80, y + 38, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C9CFDA';
      ctx.beginPath();
      ctx.roundRect(116, y + 30, 160 + ((i * 70) % 150), 16, 8);
      ctx.fill();
    });
  }, 0.11);
  scr.position.z = 0.056;
  g.add(scr);
  return { group: g };
}

function pin(): Built {
  const g = new THREE.Group();
  const m = clay(C.coral, { roughness: 0.25, clearcoat: 1 });
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = -Math.PI / 2 + t * (Math.PI * 1.5) - Math.PI * 0.25;
    if (t < 0.25) {
      // straight flank down to the tip
      const k = t / 0.25;
      pts.push(new THREE.Vector2(0.001 + k * 0.38, -0.9 + k * 0.82));
    } else {
      const k = (t - 0.25) / 0.75;
      const ang = -0.95 + k * (Math.PI / 2 + 0.95);
      pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(ang) * 0.48), 0.2 + Math.sin(ang) * 0.48));
    }
    void a;
  }
  g.add(mesh(new THREE.LatheGeometry(pts, 48), m));
  const hole = mesh(new THREE.SphereGeometry(0.18, 24, 16), clay(C.ivory), 0, 0.22, 0.36);
  hole.scale.z = 0.5;
  g.add(hole);
  const ground = mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 48), clay(C.mint), 0, -0.92, 0);
  ground.rotation.x = Math.PI / 2;
  g.add(ground);
  return { group: g, animate: (t, root) => (root.children[0].position.y = Math.abs(Math.sin(t * 2)) * 0.06) };
}

function graph(): Built {
  const g = new THREE.Group();
  const nodes = [
    [0, 0, 0], [0.75, 0.35, 0.1], [-0.7, 0.42, -0.1], [0.3, -0.7, 0.3], [-0.45, -0.55, -0.35],
    [0.15, 0.8, -0.35], [0.8, -0.4, -0.3], [-0.85, -0.1, 0.4], [0.4, 0.15, 0.7],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const edges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 5], [2, 5], [1, 6], [3, 6], [2, 7], [4, 7], [0, 8], [1, 8], [3, 4]];
  const cols = [C.lilac, C.mint, C.peach, C.sky, C.butter];
  nodes.forEach((p, i) => g.add(mesh(new THREE.IcosahedronGeometry(i === 0 ? 0.2 : 0.13, 2), clay(cols[i % cols.length]), p.x, p.y, p.z)));
  const eg = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
  edges.forEach(([a, b]) => {
    const pa = nodes[a];
    const pb = nodes[b];
    const e = mesh(eg, clay(C.navy));
    e.position.copy(pa).add(pb).multiplyScalar(0.5);
    e.scale.y = pa.distanceTo(pb);
    e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pb.clone().sub(pa).normalize());
    g.add(e);
  });
  return { group: g };
}

function paper(): Built {
  const g = new THREE.Group();
  const sheet = new RoundedBoxGeometry(0.9, 1.18, 0.02, 2, 0.008);
  [[C.sky, -0.12, -0.06, 0.16], [C.ivory, 0.08, -0.03, -0.09]].forEach(([c, x, z, r]) => {
    const s = mesh(sheet, clay(c as string), x as number, 0.02, z as number);
    s.rotation.z = r as number;
    g.add(s);
  });
  const top = new THREE.Group();
  top.add(mesh(sheet, clay(C.ivory)));
  const face = screen(0.86, 1.14, (ctx, W, H) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.ink;
    [[40, 50, 380], [40, 86, 300]].forEach(([x, y, w]) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, 20, 10);
      ctx.fill();
    });
    ctx.fillStyle = '#C9CFDA';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.roundRect(40, 150 + i * 26, 430 - (i === 3 ? 160 : 0), 12, 6);
      ctx.fill();
    }
    const vals = [0.82, 0.55, 0.7, 0.38, 0.9, 0.62, 0.47];
    const cols = [C.lilac, C.mint, C.peach, C.sky, C.butter, C.coral, C.mint];
    vals.forEach((v, i) => {
      const bw = 46;
      const x = 46 + i * 62;
      const h = v * 250;
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.roundRect(x, 560 - h, bw, h, 10);
      ctx.fill();
    });
    ctx.fillStyle = '#C9CFDA';
    ctx.fillRect(40, 566, W - 80, 3);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.roundRect(40, 610 + i * 26, 430 - (i === 2 ? 200 : 0), 12, 6);
      ctx.fill();
    }
  }, 0.02);
  face.position.z = 0.012;
  top.add(face);
  top.position.z = 0.04;
  g.add(top);
  return { group: g };
}

function sliders(): Built {
  const g = new THREE.Group();
  g.add(slab(1.3, 1.0, 0.16, 0.18, clay(C.ivory)));
  const knobs: THREE.Mesh[] = [];
  [-0.38, 0, 0.38].forEach((x, i) => {
    g.add(mesh(new RoundedBoxGeometry(0.07, 0.72, 0.04, 2, 0.02), clay('#C9CFDA'), x, 0, 0.09));
    const k = mesh(new RoundedBoxGeometry(0.22, 0.13, 0.12, 3, 0.05), clay([C.lilac, C.mint, C.peach][i], { clearcoat: 1 }), x, 0, 0.14);
    g.add(k);
    knobs.push(k);
  });
  return { group: g, animate: (t) => knobs.forEach((k, i) => (k.position.y = Math.sin(t * 0.9 + i * 2.1) * 0.26)) };
}

function microphone(): Built {
  const g = new THREE.Group();
  const head = mesh(new THREE.SphereGeometry(0.34, 32, 24), metal(C.silver), 0, 0.5, 0);
  g.add(head);
  for (let i = -3; i <= 3; i++) {
    const ring = mesh(new THREE.TorusGeometry(Math.sqrt(0.345 ** 2 - (i * 0.08) ** 2), 0.008, 6, 48), clay(C.navy), 0, 0.5 + i * 0.08, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
  }
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 32), clay(C.lilac), 0, 0.2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.9, 24), clay(C.navy, { clearcoat: 1, roughness: 0.2 }), 0, -0.3, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 12), glow(C.mint), 0, -0.05, 0.1));
  return { group: g };
}

function tile(): Built {
  const g = new THREE.Group();
  g.add(slab(0.95, 1.2, 0.36, 0.14, clay(C.ivory)));
  const face = screen(0.8, 1.04, (ctx, W, H) => {
    ctx.fillStyle = C.ivory;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(W * 0.72)}px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`;
    ctx.fillText('学', W / 2, H * 0.47);
    ctx.fillStyle = C.coral;
    ctx.beginPath();
    ctx.roundRect(W - 96, H - 96, 56, 56, 10);
    ctx.fill();
  }, 0.1);
  face.position.z = 0.185;
  g.add(face);
  return { group: g };
}

function globe(): Built {
  const g = new THREE.Group();
  const R = 0.78;
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.sky;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.lineWidth = 3;
  for (let i = 1; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (i * 512) / 12);
    ctx.lineTo(1024, (i * 512) / 12);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 1024) / 24, 0);
    ctx.lineTo((i * 1024) / 24, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 0.6 })));
  const toVec = (lat: number, lon: number, r = R) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const th = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  };
  const cities = { paris: [48.86, 2.35], london: [51.5, -0.12], dubai: [25.2, 55.27] } as const;
  const cols = { paris: C.coral, london: C.lilac, dubai: C.butter };
  for (const [k, [lat, lon]] of Object.entries(cities)) {
    const p = toVec(lat, lon, R + 0.06);
    g.add(mesh(new THREE.SphereGeometry(0.055, 16, 12), clay(cols[k as keyof typeof cols]), p.x, p.y, p.z));
  }
  const arc = (a: readonly [number, number], b: readonly [number, number], lift: number) => {
    const pa = toVec(a[0], a[1]);
    const pb = toVec(b[0], b[1]);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const p = pa.clone().lerp(pb, t).normalize().multiplyScalar(R + 0.04 + Math.sin(t * Math.PI) * lift);
      pts.push(p);
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 6), clay(C.navy)));
  };
  arc(cities.paris, cities.dubai, 0.32);
  arc(cities.paris, cities.london, 0.12);
  // Tilt so Europe and the Gulf face the camera.
  g.rotation.set(0.55, -0.6, 0.15);
  const outer = new THREE.Group();
  outer.add(g);
  return { group: outer, animate: (t) => (g.rotation.y = -0.6 + Math.sin(t * 0.3) * 0.35) };
}

function scalpel(): Built {
  const g = new THREE.Group();
  const tool = new THREE.Group();
  tool.add(mesh(new RoundedBoxGeometry(1.1, 0.14, 0.06, 3, 0.025), metal(C.silver), -0.25, 0, 0));
  for (let i = 0; i < 6; i++) tool.add(mesh(new RoundedBoxGeometry(0.03, 0.15, 0.065, 1, 0.01), clay('#B8C0CE'), -0.6 + i * 0.07, 0, 0));
  const b = new THREE.Shape();
  b.moveTo(0, -0.05);
  b.lineTo(0.18, -0.06);
  b.bezierCurveTo(0.4, -0.06, 0.55, 0.02, 0.62, 0.12);
  b.bezierCurveTo(0.45, 0.08, 0.25, 0.06, 0, 0.05);
  b.lineTo(0, -0.05);
  const bg = new THREE.ExtrudeGeometry(b, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 1 });
  bg.translate(0, 0, -0.006);
  tool.add(mesh(bg, metal('#EEF2F8'), 0.3, 0, 0));
  tool.rotation.z = 0.35;
  g.add(tool);
  // Detection box corners
  const L = 0.22;
  const w = 1.7;
  const h = 1.0;
  const corner = new RoundedBoxGeometry(L, 0.04, 0.04, 1, 0.015);
  const cornerV = new RoundedBoxGeometry(0.04, L, 0.04, 1, 0.015);
  const box = new THREE.Group();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    box.add(mesh(corner, glow(C.mint), sx * (w / 2 - L / 2), sy * (h / 2), 0.1));
    box.add(mesh(cornerV, glow(C.mint), sx * (w / 2), sy * (h / 2 - L / 2), 0.1));
  }
  const tag = slab(0.42, 0.16, 0.04, 0.04, glow(C.mint));
  tag.position.set(-w / 2 + 0.21, h / 2 + 0.14, 0.1);
  box.add(tag);
  g.add(box);
  return { group: g, animate: (t) => box.scale.setScalar(1 + Math.sin(t * 2.2) * 0.025) };
}

export const factories = {
  trophy, laptop, badge, dna, cell, knight, f1, robot, chat, phone, pin, graph, paper, sliders, microphone, tile, globe, scalpel,
} as const;
export type ObjectId = keyof typeof factories;

export const labels: Record<ObjectId, string> = {
  trophy: 'Hackathons',
  laptop: 'Always building',
  badge: 'Paris Builds organiser',
  dna: 'AI x biology',
  cell: 'Virtual cells',
  knight: 'Chess',
  f1: 'Formula 1',
  robot: 'AI agents',
  chat: 'Alfred',
  phone: 'Peakly',
  pin: 'Noura',
  graph: 'Lattice',
  paper: 'Research',
  sliders: 'Weight editing',
  microphone: 'Paper Club',
  tile: 'Learning Mandarin',
  globe: 'Paris, Dubai, London',
  scalpel: 'Surgical-tool recognition',
};

export function build(id: ObjectId): Built {
  return factories[id]();
}
