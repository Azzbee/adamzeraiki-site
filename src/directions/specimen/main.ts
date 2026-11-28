// Specimen: one particle system, six formations, driven by scroll.
// 0 name  1 agent network  2 DNA helix  3 thirty-six teams  4 globe  5 field of cells
import * as THREE from 'three';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => innerWidth < 760;

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const R = rand(7);
const gauss = () => {
  const u = 1 - R();
  const v = R();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

async function nameShape(N: number, mobile: boolean, targetW: number): Promise<Float32Array> {
  try {
    await document.fonts.load('italic 600 200px "Newsreader Variable"');
  } catch {}
  const W = 1400;
  const H = mobile ? 900 : 520;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (mobile) {
    ctx.font = 'italic 600 330px "Newsreader Variable", Georgia, serif';
    ctx.fillText('Adam', W / 2, H * 0.3);
    ctx.fillText('Zeraiki', W / 2, H * 0.72);
  } else {
    ctx.font = 'italic 600 250px "Newsreader Variable", Georgia, serif';
    ctx.fillText('Adam Zeraiki', W / 2, H / 2);
  }
  const data = ctx.getImageData(0, 0, W, H).data;
  const pts: number[] = [];
  for (let y = 0; y < H; y += 2)
    for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 140) pts.push(x, y);
  const out = new Float32Array(N * 3);
  let minX = W, maxX = 0;
  for (let i = 0; i < pts.length; i += 2) { if (pts[i] < minX) minX = pts[i]; if (pts[i] > maxX) maxX = pts[i]; }
  const sx = targetW / Math.max(1, maxX - minX);
  const count = pts.length / 2;
  for (let i = 0; i < N; i++) {
    const k = Math.floor(R() * count) * 2;
    out[i * 3] = (pts[k] - W / 2) * sx + (R() - 0.5) * 0.012;
    out[i * 3 + 1] = -(pts[k + 1] - H / 2) * sx + (R() - 0.5) * 0.012;
    out[i * 3 + 2] = (R() - 0.5) * 0.12;
  }
  return out;
}

function network(N: number) {
  const out = new Float32Array(N * 3);
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < 46; i++) {
    const v = new THREE.Vector3(gauss(), gauss(), gauss()).normalize().multiplyScalar(0.7 + R() * 1.0);
    v.y *= 0.8;
    nodes.push(v);
  }
  const edges: [number, number][] = [];
  nodes.forEach((a, i) => {
    const near = nodes
      .map((b, j) => [a.distanceTo(b), j] as [number, number])
      .filter(([, j]) => j !== i)
      .sort((x, y) => x[0] - y[0])
      .slice(0, 3);
    near.forEach(([, j]) => i < j && edges.push([i, j]));
  });
  for (let i = 0; i < N; i++) {
    let p: THREE.Vector3;
    if (R() < 0.42) {
      const n = nodes[Math.floor(R() * nodes.length)];
      const r = 0.035 + (nodes.indexOf(n) % 5 === 0 ? 0.05 : 0);
      p = n.clone().add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(r));
    } else {
      const [a, b] = edges[Math.floor(R() * edges.length)];
      p = nodes[a].clone().lerp(nodes[b], R()).add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.006));
    }
    out.set([p.x, p.y, p.z], i * 3);
  }
  return out;
}

function helix(N: number) {
  const out = new Float32Array(N * 3);
  const turns = 2.6;
  const h = 3.4;
  const r = 0.55;
  for (let i = 0; i < N; i++) {
    const t = R();
    const a = t * Math.PI * 2 * turns;
    const y = (t - 0.5) * h;
    let x: number, z: number;
    const kind = R();
    if (kind < 0.36) {
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    } else if (kind < 0.72) {
      x = Math.cos(a + Math.PI) * r;
      z = Math.sin(a + Math.PI) * r;
    } else {
      // rungs, quantised along the strand
      const tq = Math.round(t * 44) / 44;
      const aq = tq * Math.PI * 2 * turns;
      const u = R() * 2 - 1;
      x = Math.cos(aq) * r * u;
      z = Math.sin(aq) * r * u;
      out.set([x, (tq - 0.5) * h, z], i * 3);
      continue;
    }
    out.set([x + gauss() * 0.022, y + gauss() * 0.01, z + gauss() * 0.022], i * 3);
  }
  // Tilt the helix
  const m = new THREE.Matrix4().makeRotationZ(0.42);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.fromArray(out, i * 3).applyMatrix4(m);
    v.toArray(out, i * 3);
  }
  return out;
}

function teams(N: number) {
  // 36 teams of builders: 6 x 6 clusters, each a little ring of heads around a table.
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = Math.floor(R() * 36);
    const gx = (t % 6) - 2.5;
    const gz = Math.floor(t / 6) - 2.5;
    const cx = gx * 0.62;
    const cz = gz * 0.62;
    let x: number, y: number, z: number;
    if (R() < 0.7) {
      const seat = Math.floor(R() * (3 + (t % 3)));
      const seats = 3 + (t % 3);
      const a = (seat / seats) * Math.PI * 2 + t;
      x = cx + Math.cos(a) * 0.17 + gauss() * 0.025;
      z = cz + Math.sin(a) * 0.17 + gauss() * 0.025;
      y = 0.02 + Math.abs(gauss()) * 0.04;
    } else {
      x = cx + gauss() * 0.06;
      z = cz + gauss() * 0.06;
      y = -0.03 + gauss() * 0.008;
    }
    out.set([x, y, z], i * 3);
  }
  const m = new THREE.Matrix4().makeRotationX(0.95);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.fromArray(out, i * 3).applyMatrix4(m);
    v.toArray(out, i * 3);
  }
  return out;
}

function globe(N: number) {
  const out = new Float32Array(N * 3);
  const R0 = 1.25;
  const toV = (lat: number, lon: number, r = R0) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const th = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  };
  const cities: [number, number][] = [[48.86, 2.35], [51.5, -0.12], [25.2, 55.27], [53.35, -6.26]];
  const arcs: [number, number][] = [[0, 2], [0, 1], [0, 3]];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const k = R();
    let p: THREE.Vector3;
    if (k < 0.7) {
      const j = Math.floor(R() * 2600);
      const y = 1 - (j / 2599) * 2;
      const rr = Math.sqrt(1 - y * y);
      const th = golden * j;
      p = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr).multiplyScalar(R0);
    } else if (k < 0.85) {
      const [a, b] = arcs[Math.floor(R() * arcs.length)];
      const t = R();
      const pa = toV(...cities[a]);
      const pb = toV(...cities[b]);
      p = pa.clone().lerp(pb, t).normalize().multiplyScalar(R0 + Math.sin(t * Math.PI) * (a === 0 && b === 2 ? 0.45 : 0.18));
    } else {
      const c = cities[Math.floor(R() * cities.length)];
      p = toV(c[0], c[1], R0 + 0.02).add(new THREE.Vector3(gauss(), gauss(), gauss()).multiplyScalar(0.035));
    }
    out.set([p.x, p.y, p.z], i * 3);
  }
  // Face Europe and the Gulf
  const m = new THREE.Matrix4().makeRotationY(-1.25).premultiply(new THREE.Matrix4().makeRotationX(0.5));
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.fromArray(out, i * 3).applyMatrix4(m);
    v.toArray(out, i * 3);
  }
  return out;
}

function cells(N: number) {
  const out = new Float32Array(N * 3);
  const centres: [number, number, number][] = [];
  for (let i = 0; i < 22; i++) centres.push([(R() - 0.5) * 6, (R() - 0.5) * 3.4, (R() - 0.5) * 1.5, 0.12 + R() * 0.26] as never);
  for (let i = 0; i < N; i++) {
    const c = centres[Math.floor(R() * centres.length)] as unknown as number[];
    const r = c[3];
    const a = R() * Math.PI * 2;
    const inside = R() < 0.25;
    const rr = inside ? r * 0.35 * Math.sqrt(R()) : r * (0.92 + gauss() * 0.04);
    out.set([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, c[2] + gauss() * 0.02], i * 3);
  }
  return out;
}

const vert = /* glsl */ `
  attribute vec3 p0; attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5;
  attribute vec4 aRand;
  uniform float uStage, uTime, uSize, uPR, uSwirl;
  uniform vec3 uMouse;
  uniform vec3 uProp;
  varying vec3 vColor; varying float vAlpha;
  vec3 shape(float k){
    if (k < .5) return p0; if (k < 1.5) return p1; if (k < 2.5) return p2;
    if (k < 3.5) return p3; if (k < 4.5) return p4; return p5;
  }
  void main(){
    float s = clamp(uStage, 0., 5.);
    float i = floor(min(s, 4.999));
    float f = s - i;
    float d = aRand.x * .45;
    float t = smoothstep(d, d + .55, f);
    vec3 a = shape(i); vec3 b = shape(i + 1.);
    vec3 pos = mix(a, b, t);
    float mid = sin(t * 3.14159);
    vec3 swirl = vec3(sin(aRand.y * 40. + uTime * .7), cos(aRand.z * 40. + uTime * .6), sin(aRand.w * 40. + uTime * .5));
    pos += swirl * mid * .55 * uSwirl;
    pos += vec3(sin(uTime * (.6 + aRand.y) + aRand.z * 6.28), cos(uTime * (.5 + aRand.z) + aRand.y * 6.28), 0.) * .012 * uSwirl;
    vec4 world = modelMatrix * vec4(pos, 1.);
    vec3 dir = world.xyz - uMouse;
    float dist = length(dir.xy);
    world.xy += normalize(dir.xy + 1e-4) * smoothstep(.55, 0., dist) * .22;
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (.55 + aRand.y * .9) / -mv.z;
    float w = aRand.w;
    vec3 green = vec3(.49, 1., .7); vec3 blue = vec3(.35, .48, 1.); vec3 pink = vec3(1., .33, .58);
    vColor = w < uProp.x ? green : (w < uProp.x + uProp.y ? blue : pink);
    vColor = mix(vColor, vec3(1.), .12 + .25 * step(.985, aRand.z));
    vAlpha = .55 + .45 * aRand.z;
  }
`;
const frag = /* glsl */ `
  varying vec3 vColor; varying float vAlpha;
  void main(){
    vec2 c = gl_PointCoord - .5;
    float d = length(c);
    float a = smoothstep(.5, .0, d);
    gl_FragColor = vec4(vColor * a, a * vAlpha);
  }
`;

// Colour proportions (green, blue, rest pink) per formation.
const PROPS: [number, number, number][] = [
  [0.72, 0.2, 0],
  [0.62, 0.12, 0],
  [0.4, 0.5, 0],
  [0.32, 0.38, 0],
  [0.18, 0.72, 0],
  [0.55, 0.25, 0],
];
const MAG = ['4x', '10x', '20x', '40x', '63x', '100x'];

export async function start() {
  const canvas = document.getElementById('scope') as HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  renderer.setClearColor(0x000000, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const mobile = narrow();
  const N = mobile ? 11000 : 26000;
  const geo = new THREE.BufferGeometry();
  const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const visW = visH * (innerWidth / innerHeight);
  const sc0 = mobile ? 0.82 : 1;
  const shapes = [await nameShape(N, mobile, Math.min(visW * (mobile ? 0.84 : 0.8), 7) / sc0), network(N), helix(N), teams(N), globe(N), cells(N)];
  shapes.forEach((s, i) => geo.setAttribute('p' + i, new THREE.BufferAttribute(s, 3)));
  geo.setAttribute('position', new THREE.BufferAttribute(shapes[0].slice(), 3));
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) rnd[i] = R();
  geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

  const uniforms = {
    uStage: { value: 0 },
    uTime: { value: 0 },
    uSize: { value: mobile ? 34 : 30 },
    uPR: { value: Math.min(devicePixelRatio, 2) },
    uSwirl: { value: reduced ? 0 : 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uProp: { value: new THREE.Vector3(...PROPS[0]) },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  scene.add(points);

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const mouse = new THREE.Vector2(9, 9);
  const ndc = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    mouse.set(e.clientX, e.clientY);
    const x = document.getElementById('hud-x');
    const y = document.getElementById('hud-y');
    if (x && y) {
      x.textContent = ((e.clientX - innerWidth / 2) * 1.7).toFixed(0).padStart(5, ' ');
      y.textContent = ((innerHeight / 2 - e.clientY) * 1.7).toFixed(0).padStart(5, ' ');
    }
  }, { passive: true });
  addEventListener('pointerleave', () => ndc.set(9, 9));

  const sections = [...document.querySelectorAll<HTMLElement>('[data-stage]')];
  const magEl = document.getElementById('hud-mag');
  const barEl = document.getElementById('hud-bar');
  const barLabel = document.getElementById('hud-bar-label');
  let stage = 0;
  let rot = 0;
  let lastMag = -1;
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  let last = performance.now();

  function targetStage() {
    const vh = innerHeight;
    let s = 0;
    for (const el of sections) {
      const r = el.getBoundingClientRect();
      s += Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (vh * 0.7)));
    }
    return s;
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tgt = targetStage();
    stage += (tgt - stage) * (reduced ? 1 : 0.06);
    uniforms.uStage.value = stage;
    uniforms.uTime.value = reduced ? 0 : now / 1000;

    // Formation layout: centred for the name, shifted right beside the text on desktop.
    const nameW = Math.max(0, 1 - stage);
    const shift = narrow() ? 0 : Math.min(1, stage) * 1.55;
    points.position.x += (shift - points.position.x) * 0.08;
    const sc = narrow() ? 0.82 : 1;
    points.scale.setScalar(sc);
    if (!reduced) rot += dt * 0.18 * (1 - nameW);
    rot *= nameW > 0.98 ? 0.94 : 1;
    const isTeams = Math.abs(stage - 3) < 0.5;
    points.rotation.y = isTeams ? rot * 0.25 : rot;

    const k = Math.min(5, Math.round(stage));
    const kf = Math.min(4, Math.floor(stage));
    const f = Math.min(1, stage - kf);
    const a = PROPS[kf];
    const b = PROPS[Math.min(5, kf + 1)];
    uniforms.uProp.value.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 0);

    if (k !== lastMag && magEl && barEl && barLabel) {
      lastMag = k;
      magEl.textContent = MAG[k];
      const um = [500, 200, 100, 50, 20, 10][k];
      barLabel.textContent = `${um} µm`;
    }

    if (ndc.x < 5) {
      ray.setFromCamera(ndc, camera);
      ray.ray.intersectPlane(plane, hit);
      uniforms.uMouse.value.copy(hit);
    } else uniforms.uMouse.value.set(99, 99, 0);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.documentElement.classList.add('scope-ready');
}
