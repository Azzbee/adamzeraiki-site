// A small stable-fluids solver in raw WebGL2. The name is drawn into a texture and the
// display pass samples it through the velocity field, with chromatic split on fast flow.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB; uniform vec2 texel;
void main(){ vUv = aPos * .5 + .5; vL = vUv - vec2(texel.x, 0.); vR = vUv + vec2(texel.x, 0.); vT = vUv + vec2(0., texel.y); vB = vUv - vec2(0., texel.y); gl_Position = vec4(aPos, 0., 1.); }`;

const FS = {
  splat: `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTarget; uniform float aspect; uniform vec3 color; uniform vec2 point; uniform float radius;
void main(){ vec2 p = vUv - point; p.x *= aspect; vec3 s = exp(-dot(p, p) / radius) * color; o = vec4(texture(uTarget, vUv).xyz + s, 1.); }`,
  advect: `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texel; uniform float dt; uniform float dissipation;
void main(){ vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texel; o = texture(uSource, coord) / (1. + dissipation * dt); }`,
  divergence: `#version 300 es
precision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o; uniform sampler2D uVelocity;
void main(){ float L = texture(uVelocity, vL).x; float R = texture(uVelocity, vR).x; float T = texture(uVelocity, vT).y; float B = texture(uVelocity, vB).y; o = vec4(.5 * (R - L + T - B), 0., 0., 1.); }`,
  curl: `#version 300 es
precision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o; uniform sampler2D uVelocity;
void main(){ float L = texture(uVelocity, vL).y; float R = texture(uVelocity, vR).y; float T = texture(uVelocity, vT).x; float B = texture(uVelocity, vB).x; o = vec4(.5 * (R - L - T + B), 0., 0., 1.); }`,
  vorticity: `#version 300 es
precision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o; uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
void main(){ float L = texture(uCurl, vL).x; float R = texture(uCurl, vR).x; float T = texture(uCurl, vT).x; float B = texture(uCurl, vB).x; float C = texture(uCurl, vUv).x;
  vec2 f = .5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); f /= length(f) + 1e-4; f *= curl * C; f.y *= -1.;
  vec2 v = texture(uVelocity, vUv).xy + f * dt; o = vec4(clamp(v, -1000., 1000.), 0., 1.); }`,
  pressure: `#version 300 es
precision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o; uniform sampler2D uPressure; uniform sampler2D uDivergence;
void main(){ float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x; float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x; float d = texture(uDivergence, vUv).x; o = vec4((L + R + B + T - d) * .25, 0., 0., 1.); }`,
  gradient: `#version 300 es
precision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o; uniform sampler2D uPressure; uniform sampler2D uVelocity;
void main(){ float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x; float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x; vec2 v = texture(uVelocity, vUv).xy - vec2(R - L, T - B); o = vec4(v, 0., 1.); }`,
  clear: `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTexture; uniform float value; void main(){ o = value * texture(uTexture, vUv); }`,
  display: `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uVelocity; uniform sampler2D uText; uniform sampler2D uDye; uniform vec3 bg; uniform vec3 ink; uniform vec3 accent;
void main(){
  vec2 v = texture(uVelocity, vUv).xy;
  float sp = length(v);
  vec2 off = v * .00055;
  float r = texture(uText, vUv - off * 1.35).a;
  float g = texture(uText, vUv - off).a;
  float b = texture(uText, vUv - off * .65).a;
  float dye = clamp(texture(uDye, vUv).x, 0., 1.);
  vec3 col = bg;
  col = mix(col, accent, dye * .55);
  vec3 txt = vec3(mix(bg.r, ink.r, r), mix(bg.g, ink.g, g), mix(bg.b, ink.b, b));
  float m = max(r, max(g, b));
  col = mix(col, txt, m);
  col += (vec3(r, g, b) - g) * smoothstep(40., 400., sp) * vec3(1., .3, .9) * .55;
  o = vec4(col, 1.);
}`,
};

type FBO = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Double = { read: FBO; write: FBO; swap: () => void };

export function startFluid(canvas: HTMLCanvasElement, drawText: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, colors: { bg: number[]; ink: number[]; accent: number[] }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) return false;
  gl.getExtension('OES_texture_float_linear');

  function compile(type: number, src: string) {
    const s = gl!.createShader(type)!;
    gl!.shaderSource(s, src);
    gl!.compileShader(s);
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) || 'shader');
    return s;
  }
  const vs = compile(gl.VERTEX_SHADER, VS);
  const progs: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {};
  for (const [k, src] of Object.entries(FS)) {
    const p = gl.createProgram()!;
    gl.attachShader(p, vs);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    const u: Record<string, WebGLUniformLocation | null> = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i)!.name;
      u[name] = gl.getUniformLocation(p, name);
    }
    progs[k] = { p, u };
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function fbo(w: number, h: number, internal: number, format: number): FBO {
    const tex = gl!.createTexture()!;
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, internal, w, h, 0, format, gl!.HALF_FLOAT, null);
    const fb = gl!.createFramebuffer()!;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
    gl!.viewport(0, 0, w, h);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    return { tex, fb, w, h };
  }
  function double(w: number, h: number, i: number, f: number): Double {
    const d = { read: fbo(w, h, i, f), write: fbo(w, h, i, f), swap() { const t = d.read; d.read = d.write; d.write = t; } };
    return d;
  }

  let vel: Double, dye: Double, pres: Double, div: FBO, curlF: FBO, simW = 0, simH = 0;
  const textTex = gl.createTexture()!;
  const textCanvas = document.createElement('canvas');

  function size() {
    const dpr = Math.min(devicePixelRatio, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    const s = 160;
    const a = w / h;
    simW = a > 1 ? Math.round(s * a) : s;
    simH = a > 1 ? s : Math.round(s / a);
    vel = double(simW, simH, gl!.RG16F, gl!.RG);
    dye = double(simW, simH, gl!.R16F, gl!.RED);
    pres = double(simW, simH, gl!.R16F, gl!.RED);
    div = fbo(simW, simH, gl!.R16F, gl!.RED);
    curlF = fbo(simW, simH, gl!.R16F, gl!.RED);
    textCanvas.width = w;
    textCanvas.height = h;
    const ctx = textCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);
    drawText(ctx, w, h);
    gl!.bindTexture(gl!.TEXTURE_2D, textTex);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, textCanvas);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
  }

  function run(name: string, target: FBO | null, set: (u: Record<string, WebGLUniformLocation | null>) => void) {
    const { p, u } = progs[name];
    gl!.useProgram(p);
    if (u.texel) gl!.uniform2f(u.texel, 1 / simW, 1 / simH);
    set(u);
    if (target) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, target.fb);
      gl!.viewport(0, 0, target.w, target.h);
    } else {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      gl!.viewport(0, 0, canvas.width, canvas.height);
    }
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  }
  let unit = 0;
  function tex(t: WebGLTexture) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    return unit++;
  }

  function splat(x: number, y: number, dx: number, dy: number, amount: number) {
    unit = 0;
    run('splat', vel.write, (u) => {
      gl!.uniform1i(u.uTarget, tex(vel.read.tex));
      gl!.uniform1f(u.aspect, canvas.width / canvas.height);
      gl!.uniform2f(u.point, x, y);
      gl!.uniform3f(u.color, dx, dy, 0);
      gl!.uniform1f(u.radius, 0.0022);
    });
    vel.swap();
    unit = 0;
    run('splat', dye.write, (u) => {
      gl!.uniform1i(u.uTarget, tex(dye.read.tex));
      gl!.uniform1f(u.aspect, canvas.width / canvas.height);
      gl!.uniform2f(u.point, x, y);
      gl!.uniform3f(u.color, amount, 0, 0);
      gl!.uniform1f(u.radius, 0.0016);
    });
    dye.swap();
  }

  function step(dt: number) {
    unit = 0;
    run('curl', curlF, (u) => gl!.uniform1i(u.uVelocity, tex(vel.read.tex)));
    unit = 0;
    run('vorticity', vel.write, (u) => {
      gl!.uniform1i(u.uVelocity, tex(vel.read.tex));
      gl!.uniform1i(u.uCurl, tex(curlF.tex));
      gl!.uniform1f(u.curl, 22);
      gl!.uniform1f(u.dt, dt);
    });
    vel.swap();
    unit = 0;
    run('divergence', div, (u) => gl!.uniform1i(u.uVelocity, tex(vel.read.tex)));
    unit = 0;
    run('clear', pres.write, (u) => {
      gl!.uniform1i(u.uTexture, tex(pres.read.tex));
      gl!.uniform1f(u.value, 0.8);
    });
    pres.swap();
    for (let i = 0; i < 18; i++) {
      unit = 0;
      run('pressure', pres.write, (u) => {
        gl!.uniform1i(u.uPressure, tex(pres.read.tex));
        gl!.uniform1i(u.uDivergence, tex(div.tex));
      });
      pres.swap();
    }
    unit = 0;
    run('gradient', vel.write, (u) => {
      gl!.uniform1i(u.uPressure, tex(pres.read.tex));
      gl!.uniform1i(u.uVelocity, tex(vel.read.tex));
    });
    vel.swap();
    unit = 0;
    run('advect', vel.write, (u) => {
      gl!.uniform1i(u.uVelocity, tex(vel.read.tex));
      gl!.uniform1i(u.uSource, tex(vel.read.tex));
      gl!.uniform1f(u.dt, dt);
      gl!.uniform1f(u.dissipation, 0.9);
    });
    vel.swap();
    unit = 0;
    run('advect', dye.write, (u) => {
      gl!.uniform1i(u.uVelocity, tex(vel.read.tex));
      gl!.uniform1i(u.uSource, tex(dye.read.tex));
      gl!.uniform1f(u.dt, dt);
      gl!.uniform1f(u.dissipation, 1.6);
    });
    dye.swap();
  }

  function display() {
    unit = 0;
    run('display', null, (u) => {
      gl!.uniform1i(u.uVelocity, tex(vel.read.tex));
      gl!.uniform1i(u.uText, tex(textTex));
      gl!.uniform1i(u.uDye, tex(dye.read.tex));
      gl!.uniform3fv(u.bg, colors.bg);
      gl!.uniform3fv(u.ink, colors.ink);
      gl!.uniform3fv(u.accent, colors.accent);
    });
  }

  size();
  let lastW = innerWidth;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - lastW) > 2) {
      lastW = innerWidth;
      size();
    }
  });
  document.fonts?.ready.then(() => size());

  const ptr = { x: 0, y: 0, px: 0, py: 0, active: false, last: 0 };
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.x = (e.clientX - r.left) / r.width;
    ptr.y = 1 - (e.clientY - r.top) / r.height;
    if (!ptr.active) {
      ptr.px = ptr.x;
      ptr.py = ptr.y;
    }
    ptr.active = true;
    ptr.last = performance.now();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.px = ptr.x = (e.clientX - r.left) / r.width;
    ptr.py = ptr.y = 1 - (e.clientY - r.top) / r.height;
    ptr.active = true;
    ptr.last = performance.now();
  });

  let visible = true;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(canvas);
  let last = performance.now();
  let auto = 0;
  function frame(now: number) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (visible) {
      if (!reduced) {
        const idle = now - ptr.last > 2500;
        if (idle) {
          // A slow figure-of-eight stroke through the name until someone touches it.
          auto += dt;
          const x = 0.5 + Math.sin(auto * 0.7) * 0.36;
          const y = 0.5 + Math.sin(auto * 1.4) * 0.16;
          const dx = Math.cos(auto * 0.7) * 0.7 * 0.36;
          const dy = Math.cos(auto * 1.4) * 1.4 * 0.16;
          splat(x, y, dx * 900, dy * 900, 0.12);
        } else if (ptr.active) {
          const dx = (ptr.x - ptr.px) * 6000;
          const dy = (ptr.y - ptr.py) * 6000;
          if (Math.abs(dx) + Math.abs(dy) > 0.5) splat(ptr.x, ptr.y, dx, dy, 0.35);
          ptr.px = ptr.x;
          ptr.py = ptr.y;
        }
        step(dt);
      }
      display();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return true;
}
