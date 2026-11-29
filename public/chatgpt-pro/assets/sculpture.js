/*
 * Original folded-ribbon sculpture. No WebGL, external assets or dependencies.
 *
 * const sculpture = AtlasSculpture.mount(canvas, {
 *   mode: 'build', paused: false, scale: 1,
 *   onPauseChange: (paused, { reducedMotion }) => {}
 * });
 * sculpture.setMode('research' | 'run' | 'play' | 'build');
 * sculpture.setPaused(true); sculpture.reset(); sculpture.destroy();
 * sculpture.getState(); // effective pause includes prefers-reduced-motion
 *
 * CSS owns canvas dimensions. Give it a useful aria-label and visible focus
 * styles. Mouse/pen drag and arrow keys rotate; touch taps turn the sculpture;
 * Space pauses. Scrolling stays with the page. setPaused(false) respects reduced motion.
 */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const instances = new WeakMap();
  const meshes = new Map();
  const palettes = {
    build: [178, 207, 225],
    research: [181, 211, 217],
    run: [208, 215, 223],
    play: [186, 203, 222]
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const normalize = v => {
    const length = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / length, v[1] / length, v[2] / length];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const signedPower = (x, power) => Math.sign(x) * Math.pow(Math.abs(x), power);

  function center(t) {
    const radius = 0.96 + 0.345 * Math.cos(3 * t);
    return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), 0.39 * Math.sin(3 * t)];
  }

  function meshFor(compact) {
    const key = compact ? 'compact' : 'full';
    if (meshes.has(key)) return meshes.get(key);
    const steps = compact ? 128 : 176;
    const sides = compact ? 24 : 32;
    const positions = [], normals = [], faces = [];

    for (let i = 0; i < steps; i++) {
      const t = TAU * i / steps;
      const point = center(t);
      const before = center(t - 0.001), after = center(t + 0.001);
      const tangent = normalize(after.map((value, axis) => value - before[axis]));
      const lateral = normalize(cross(tangent, [0, 0, 1]));
      const upright = normalize(cross(lateral, tangent));
      // A modest, periodic twist makes the wide faces catch different lights.
      const twist = 0.23 * Math.sin(3 * t + 0.5) + 0.34;
      const cosine = Math.cos(twist), sine = Math.sin(twist);
      const wide = lateral.map((v, axis) => v * cosine + upright[axis] * sine);
      const thin = upright.map((v, axis) => v * cosine - lateral[axis] * sine);
      const width = 0.215 + 0.022 * Math.sin(3 * t - 0.4);
      const thickness = 0.075;

      for (let j = 0; j < sides; j++) {
        const a = TAU * j / sides;
        // Superellipse cross section: broad metal faces, softly rounded edges.
        const u = signedPower(Math.cos(a), 0.5);
        const v = signedPower(Math.sin(a), 0.5);
        positions.push(point.map((p, axis) => p + wide[axis] * width * u + thin[axis] * thickness * v));
        const normalWide = u * u * u / width;
        const normalThin = v * v * v / thickness;
        normals.push(normalize(wide.map((value, axis) => value * normalWide + thin[axis] * normalThin)));
      }
    }

    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j;
        const b = i * sides + (j + 1) % sides;
        const c = ((i + 1) % steps) * sides + (j + 1) % sides;
        const d = ((i + 1) % steps) * sides + j;
        faces.push({ indices: [a, b, c, d], normal: normalize([0, 1, 2].map(axis => (normals[a][axis] + normals[b][axis] + normals[c][axis] + normals[d][axis]) / 4)) });
      }
    }
    const mesh = { positions, normals, faces };
    meshes.set(key, mesh);
    return mesh;
  }

  function rotation(pitch, yaw, roll) {
    const sx = Math.sin(pitch), cx = Math.cos(pitch);
    const sy = Math.sin(yaw), cy = Math.cos(yaw);
    const sz = Math.sin(roll), cz = Math.cos(roll);
    return value => {
      const x1 = value[0], y1 = value[1] * cx - value[2] * sx, z1 = value[1] * sx + value[2] * cx;
      const x2 = x1 * cy + z1 * sy, y2 = y1, z2 = -x1 * sy + z1 * cy;
      return [x2 * cz - y2 * sz, x2 * sz + y2 * cz, z2];
    };
  }

  const keyLight = normalize([-0.62, -0.57, 1]);
  const halfLight = normalize([keyLight[0], keyLight[1], keyLight[2] + 1]);

  function surfaceIntensity(normal) {
    const nz = Math.max(0, normal[2]);
    const rx = 2 * normal[0] * nz, ry = 2 * normal[1] * nz;
    // Two large studio softboxes reflected in a neutral metallic surface.
    const verticalBox = Math.exp(-Math.pow((rx + 0.35) / 0.34, 4) - Math.pow((ry + 0.1) / 1.35, 4));
    const upperBox = Math.exp(-Math.pow((ry - 0.64) / 0.19, 2)) * 0.75;
    const edgeBox = Math.exp(-Math.pow((rx - 0.76) / 0.13, 2)) * 0.25;
    const diffuse = Math.max(0, dot(normal, keyLight));
    const specular = Math.pow(Math.max(0, dot(normal, halfLight)), 52);
    return clamp(0.08 + 0.14 * (normal[1] + 1) + diffuse * 0.14 + verticalBox * 0.63 + upperBox * 0.37 + edgeBox + specular * 0.34, 0, 1);
  }

  function surfaceColor(environment, tint) {
    environment = clamp(environment, 0, 1);
    const grey = 19 + environment * 236;
    // Highlights stay silver; only midtones carry a restrained ice-blue cast.
    const tintStrength = 0.17 * (1 - Math.pow(environment, 3));
    const color = tint.map(channel => Math.round(clamp(grey * (1 - tintStrength + tintStrength * channel / 210), 0, 255)));
    return 'rgb(' + color.join(',') + ')';
  }

  function mount(canvas, options) {
    options = options || {};
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('AtlasSculpture.mount requires a canvas.');
    if (instances.has(canvas)) instances.get(canvas).destroy();
    const context = canvas.getContext('2d', { alpha: true });
    let mode = Object.hasOwn(palettes, options.mode) ? options.mode : 'build';
    let disposed = false, manualPause = !!options.paused, visible = true;
    let width = 0, height = 0, dpr = 1, raf = 0, lastStamp = 0, lastPaint = -Infinity;
    let spin = 0, dragYaw = 0, dragPitch = 0, hoverX = 0, hoverY = 0, targetX = 0, targetY = 0;
    let dragging = false, pointerId = null, pointerX = 0, pointerY = 0;
    let dirty = true;
    const scale = clamp(Number(options.scale) || 1, 0.5, 1.4);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = [];
    const originalTouchAction = canvas.style.touchAction;
    const originalTabIndex = canvas.getAttribute('tabindex');
    canvas.style.touchAction = 'auto';
    if (originalTabIndex === null) canvas.tabIndex = 0;

    function paused() { return manualPause || media.matches; }
    function announcePause() {
      if (typeof options.onPauseChange === 'function') options.onPauseChange(paused(), { reducedMotion: media.matches });
    }
    function listen(target, type, callback, settings) {
      target.addEventListener(type, callback, settings);
      listeners.push(() => target.removeEventListener(type, callback, settings));
    }
    function schedule() {
      if (!raf && !disposed && context && visible && !document.hidden) raf = window.requestAnimationFrame(tick);
    }
    function invalidate() { dirty = true; schedule(); }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width); height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, width < 600 ? 2 : 1.65);
      const nextWidth = Math.round(width * dpr), nextHeight = Math.round(height * dpr);
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth; canvas.height = nextHeight;
      }
      invalidate();
    }

    function draw() {
      const mesh = meshFor(width < 600);
      const rotate = rotation(-0.36 + dragPitch + hoverY, 0.35 + spin + dragYaw + hoverX, -0.24);
      const fit = Math.min(width, height) / 3.5 * scale;
      const cx = width * 0.5, cy = height * 0.5;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const projected = mesh.positions.map(value => {
        const p = rotate(value);
        const perspective = 5.5 / (5.5 - p[2]);
        return [cx + p[0] * fit * perspective, cy + p[1] * fit * perspective, p[2]];
      });
      const rotatedNormals = mesh.normals.map(rotate);
      const intensities = rotatedNormals.map(surfaceIntensity);
      const faces = [];
      for (const face of mesh.faces) {
        const normal = rotate(face.normal);
        // Cull only clearly rear-facing faces; silhouettes retain their bevels.
        if (normal[2] < -0.12) continue;
        const points = face.indices.map(index => projected[index]);
        const z = points.reduce((sum, point) => sum + point[2], 0) / 4;
        faces.push({ points, intensities: face.indices.map(index => intensities[index]), z });
      }
      faces.sort((a, b) => a.z - b.z);
      context.lineJoin = 'round';
      context.lineWidth = 0.55;
      const tint = palettes[mode];
      for (const face of faces) {
        // Interpolate shared vertex lighting in both screen axes. A gradient
        // fitted to the quad avoids the tiled appearance of flat face shading.
        const p = face.points, light = face.intensities;
        const ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1];
        const vx = p[3][0] - p[0][0], vy = p[3][1] - p[0][1];
        const determinant = ux * vy - uy * vx;
        let surface = surfaceColor((light[0] + light[1] + light[2] + light[3]) / 4, tint);
        if (Math.abs(determinant) > 0.005) {
          const gx = ((light[1] - light[0]) * vy - (light[3] - light[0]) * uy) / determinant;
          const gy = (ux * (light[3] - light[0]) - vx * (light[1] - light[0])) / determinant;
          const magnitude = gx * gx + gy * gy;
          if (magnitude > 0.00000001) {
            const values = p.map(point => light[0] + gx * (point[0] - p[0][0]) + gy * (point[1] - p[0][1]));
            const minimum = Math.min(...values), maximum = Math.max(...values);
            const start = (minimum - light[0]) / magnitude, end = (maximum - light[0]) / magnitude;
            surface = context.createLinearGradient(p[0][0] + gx * start, p[0][1] + gy * start, p[0][0] + gx * end, p[0][1] + gy * end);
            surface.addColorStop(0, surfaceColor(minimum, tint));
            surface.addColorStop(1, surfaceColor(maximum, tint));
          }
        }
        context.fillStyle = surface; context.strokeStyle = surface;
        context.beginPath();
        context.moveTo(face.points[0][0], face.points[0][1]);
        for (let i = 1; i < 4; i++) context.lineTo(face.points[i][0], face.points[i][1]);
        context.closePath();
        context.fill();
        // Same-color subpixel overlap avoids cracks between adjacent polygons.
        context.stroke();
      }
    }

    function tick(stamp) {
      raf = 0;
      if (disposed) return;
      if (canvas.isConnected === false) { destroy(); return; }
      if (!visible || document.hidden) { lastStamp = 0; return; }
      const interval = width < 600 ? 1000 / 24 : 1000 / 30;
      if (dirty || stamp - lastPaint >= interval - 1) {
        const dt = lastStamp ? Math.min((stamp - lastStamp) / 1000, 0.1) : 0;
        lastStamp = stamp;
        if (!paused()) {
          if (!dragging) spin += dt * 0.105;
          hoverX += (targetX - hoverX) * Math.min(1, dt * 7);
          hoverY += (targetY - hoverY) * Math.min(1, dt * 7);
        }
        draw(); lastPaint = stamp; dirty = false;
      }
      if (!paused()) schedule();
    }

    function setPaused(value) {
      manualPause = !!value; lastStamp = 0;
      if (paused() && raf) { window.cancelAnimationFrame(raf); raf = 0; }
      announcePause(); invalidate();
    }
    function reset() {
      spin = dragYaw = dragPitch = hoverX = hoverY = targetX = targetY = 0;
      invalidate();
    }
    function pointerMove(event) {
      if (event.pointerType === 'touch') return;
      if (dragging && event.pointerId === pointerId) {
        dragYaw += (event.clientX - pointerX) * 0.008;
        dragPitch = clamp(dragPitch + (event.clientY - pointerY) * 0.008, -1.1, 1.1);
        pointerX = event.clientX; pointerY = event.clientY;
      } else {
        const rect = canvas.getBoundingClientRect();
        targetX = ((event.clientX - rect.left) / width - 0.5) * 0.24;
        targetY = ((event.clientY - rect.top) / height - 0.5) * -0.16;
        if (paused()) { hoverX = targetX; hoverY = targetY; }
      }
      invalidate();
    }
    function pointerEnd(event) {
      if (event.pointerId !== pointerId) return;
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
      dragging = false; pointerId = null; invalidate();
    }
    function destroy() {
      if (disposed) return;
      disposed = true;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      listeners.forEach(remove => remove());
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      canvas.style.touchAction = originalTouchAction;
      if (originalTabIndex === null) canvas.removeAttribute('tabindex');
      instances.delete(canvas);
    }

    listen(canvas, 'pointerdown', event => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      dragging = true; pointerId = event.pointerId;
      pointerX = event.clientX; pointerY = event.clientY;
      if (canvas.setPointerCapture) canvas.setPointerCapture(pointerId);
      canvas.focus({ preventScroll: true });
      event.preventDefault();
    });
    listen(canvas, 'pointermove', pointerMove);
    listen(canvas, 'click', event => {
      if (event.pointerType !== 'touch') return;
      dragYaw += 0.38;
      invalidate();
    });
    listen(canvas, 'pointerup', pointerEnd);
    listen(canvas, 'pointercancel', pointerEnd);
    listen(canvas, 'lostpointercapture', () => { dragging = false; pointerId = null; });
    listen(canvas, 'pointerleave', () => {
      if (dragging) return;
      targetX = targetY = 0;
      if (paused()) hoverX = hoverY = 0;
      invalidate();
    });
    listen(canvas, 'keydown', event => {
      const key = event.key;
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Home'].includes(key)) return;
      event.preventDefault();
      if (key === ' ') { setPaused(!manualPause); return; }
      if (key === 'Home') { reset(); return; }
      if (key === 'ArrowLeft') dragYaw -= 0.12;
      if (key === 'ArrowRight') dragYaw += 0.12;
      if (key === 'ArrowUp') dragPitch = clamp(dragPitch - 0.12, -1.1, 1.1);
      if (key === 'ArrowDown') dragPitch = clamp(dragPitch + 0.12, -1.1, 1.1);
      invalidate();
    });
    listen(document, 'visibilitychange', () => {
      lastStamp = 0;
      if (document.hidden && raf) { window.cancelAnimationFrame(raf); raf = 0; }
      else invalidate();
    });
    listen(media, 'change', () => {
      lastStamp = 0;
      if (paused() && raf) { window.cancelAnimationFrame(raf); raf = 0; }
      announcePause(); invalidate();
    });
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(canvas);
    else listen(window, 'resize', resize);
    const intersectionObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      lastStamp = 0;
      if (!visible && raf) { window.cancelAnimationFrame(raf); raf = 0; }
      if (visible) invalidate();
    }, { rootMargin: '80px' }) : null;
    if (intersectionObserver) intersectionObserver.observe(canvas);

    const api = {
      setMode(value) { if (Object.hasOwn(palettes, value)) { mode = value; invalidate(); } },
      setPaused,
      reset,
      destroy,
      getState() { return { mode, paused: paused(), reducedMotion: media.matches, visible, available: !!context, disposed }; }
    };
    instances.set(canvas, api);
    resize(); announcePause();
    return api;
  }

  window.AtlasSculpture = Object.freeze({ mount });
}());
