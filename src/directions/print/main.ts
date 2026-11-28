// Print run: a live three-colour risograph. The hero artwork is composed from the object
// renders, then halftoned in a shader into pink, blue and yellow screens at different
// angles. Each screen drifts out of register with the cursor, like a slipped print.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uImg; uniform vec2 uRes; uniform float uCell; uniform vec2 uOffP; uniform vec2 uOffB; uniform vec2 uOffY; uniform float uT;
const vec3 PAPER = vec3(.953,.941,.91);
const vec3 PINK = vec3(1.,.282,.69);
const vec3 BLUE = vec3(0.,.47,.75);
const vec3 YELLOW = vec3(1.,.91,0.);
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float screen(vec2 px, float ang, vec2 off, int ch){
  vec2 p = rot(ang) * (px - off);
  vec2 cell = floor(p / uCell) * uCell + uCell * .5;
  vec2 c = rot(-ang) * cell + off;
  vec4 s = texture2D(uImg, c / uRes);
  float v = ch == 0 ? s.r : (ch == 1 ? s.g : s.b);
  float dens = (1. - v) * s.a;
  float r = sqrt(dens) * uCell * .62;
  float d = length(p - cell);
  return 1. - smoothstep(r - .9, r + .9, d);
}
void main(){
  vec2 px = vec2(vUv.x, 1. - vUv.y) * uRes;
  float b = screen(px, .2618, uOffB, 0);   // cyan-ish from red channel
  float p = screen(px, 1.309, uOffP, 1);   // pink from green channel
  float y = screen(px, 0., uOffY, 2);      // yellow from blue channel
  vec3 col = PAPER;
  col *= mix(vec3(1.), BLUE, b * .92);
  col *= mix(vec3(1.), PINK, p * .9);
  col *= mix(vec3(1.), YELLOW, y * .85);
  gl_FragColor = vec4(col, 1.);
}`;
const VS = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

function load(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = src;
  });
}

export async function start() {
  const canvas = document.getElementById('riso') as HTMLCanvasElement;
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) {
    document.documentElement.classList.add('no-webgl');
    return;
  }
  const names = ['robot', 'trophy', 'dna', 'knight', 'f1', 'chat', 'globe', 'laptop'];
  const imgs = await Promise.all(names.map((n) => load(`/renders/${n}.png`)));
  const art = document.createElement('canvas');

  function compose(w: number, h: number) {
    art.width = w;
    art.height = h;
    const x = art.getContext('2d')!;
    x.clearRect(0, 0, w, h);
    const narrow = w < h;
    // [name, cx, cy, size] as fractions of the canvas (size of height on desktop, of width on phones)
    const lay: [number, number, number, number][] = narrow
      ? [[0, .5, .58, .62], [1, .2, .3, .32], [2, .84, .34, .36], [3, .16, .84, .32], [4, .82, .86, .34], [5, .76, .14, .22], [6, .26, .1, .2], [7, .5, .96, .2]]
      : [[0, .5, .52, .62], [1, .2, .3, .36], [2, .82, .42, .52], [3, .1, .74, .34], [4, .66, .84, .3], [5, .66, .16, .2], [6, .32, .82, .22], [7, .35, .22, .2]];
    for (const [i, cx, cy, s] of lay) {
      const im = imgs[i];
      if (!im) continue;
      const size = (narrow ? w : h) * s;
      x.drawImage(im, cx * w - size / 2, cy * h - size / 2, size, size);
    }
  }

  const prog = gl.createProgram()!;
  const sh = (t: number, s: string) => {
    const o = gl.createShader(t)!;
    gl.shaderSource(o, s);
    gl.compileShader(o);
    gl.attachShader(prog, o);
  };
  sh(gl.VERTEX_SHADER, VS);
  sh(gl.FRAGMENT_SHADER, FS);
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const tex = gl.createTexture();

  let W = 0, H = 0;
  function size() {
    const dpr = Math.min(devicePixelRatio, 2);
    W = Math.floor(canvas.clientWidth * dpr);
    H = Math.floor(canvas.clientHeight * dpr);
    canvas.width = W;
    canvas.height = H;
    compose(W, H);
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, art);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.viewport(0, 0, W, H);
    gl!.uniform2f(U('uRes'), W, H);
    gl!.uniform1f(U('uCell'), Math.max(7, Math.round(W / 150)) * (dpr > 1 ? 1 : 0.8));
  }
  size();
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - lastW) > 2) {
      lastW = innerWidth;
      size();
    }
  });

  const m = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    m.tx = (e.clientX / innerWidth - 0.5) * 2;
    m.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  const head = document.querySelector<HTMLElement>('.mast');
  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(canvas);
  function frame(now: number) {
    const t = reduced ? 0 : now / 1000;
    if (!coarse) {
      m.x += (m.tx - m.x) * 0.08;
      m.y += (m.ty - m.y) * 0.08;
    } else {
      m.x = Math.sin(t * 0.5) * 0.5;
      m.y = Math.cos(t * 0.4) * 0.5;
    }
    const k = reduced ? 0 : 18 * (devicePixelRatio > 1 ? 2 : 1);
    if (visible) {
      gl!.uniform2f(U('uOffP'), m.x * k, m.y * k * 0.6);
      gl!.uniform2f(U('uOffB'), -m.x * k * 0.7, -m.y * k);
      gl!.uniform2f(U('uOffY'), m.y * k * 0.4, m.x * k * 0.5);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }
    if (head) {
      head.style.setProperty('--px', `${(m.x * 10).toFixed(2)}px`);
      head.style.setProperty('--py', `${(m.y * 6).toFixed(2)}px`);
    }
    requestAnimationFrame(frame);
  }
  const coarse = matchMedia('(pointer: coarse)').matches;
  requestAnimationFrame(frame);
}

// Flyer artwork: halftone each render on the CPU once, into three slightly misregistered screens.
export async function prints() {
  const els = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-riso]')];
  for (const cv of els) {
    const img = await load(cv.dataset.riso!);
    if (!img) continue;
    const S = 520;
    cv.width = cv.height = S;
    const src = document.createElement('canvas');
    src.width = src.height = S;
    const sx = src.getContext('2d')!;
    sx.drawImage(img, S * 0.06, S * 0.06, S * 0.88, S * 0.88);
    const data = sx.getImageData(0, 0, S, S).data;
    const ctx = cv.getContext('2d')!;
    ctx.globalCompositeOperation = 'multiply';
    const layers: [string, number, number, number, number][] = [
      ['#0078BF', 0, 0.2618, 2, -1],
      ['#FF48B0', 1, 1.309, -2, 2],
      ['#FFE800', 2, 0, 1, 1],
    ];
    const cell = 7;
    for (const [col, ch, ang, ox, oy] of layers) {
      ctx.fillStyle = col;
      const c = Math.cos(ang), s = Math.sin(ang);
      const R = S * 0.75;
      for (let gy = -R; gy < R; gy += cell)
        for (let gx = -R; gx < R; gx += cell) {
          // grid point in rotated space, back to image space
          const x = c * gx - s * gy + S / 2;
          const y = s * gx + c * gy + S / 2;
          if (x < 0 || y < 0 || x >= S || y >= S) continue;
          const i = (Math.floor(y) * S + Math.floor(x)) * 4;
          const a = data[i + 3] / 255;
          if (a < 0.05) continue;
          const dens = (1 - data[i + ch] / 255) * a;
          const r = Math.sqrt(dens) * cell * 0.66;
          if (r < 0.35) continue;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
        }
    }
  }
}
