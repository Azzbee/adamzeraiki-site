// The shutter and puck share this route in both the diagram and the WebGL machine.
const route = [
  [-5.55, -1.56], [-3.5, -1.56], [-1.7, -1.56], [.4, -1.56], [2.68, -1.56],
  [3.74, -1.2], [4.26, -.45], [4.26, .55], [3.74, 1.34], [2.68, 1.7],
  [1, 1.7], [-.85, 1.7], [-2.65, 1.7],
];
const approval = .245;
const execution = .70;

const phases = {
  idle: { name: 'Standby', status: 'Dispatch a task. It stops at the approval gate.', button: 'Dispatch task', stage: -1 },
  planning: { name: 'Planning', status: 'Planning a route through the workflow.', button: 'Planning…', stage: 0 },
  approval: { name: 'Awaiting approval', status: 'Task held at the gate. Approve to continue.', button: 'Approve task', stage: 1 },
  execution: { name: 'Executing', status: 'Approval granted. Executing the plan.', button: 'Executing…', stage: 2 },
  rendering: { name: 'Rendering', status: 'Execution finished. Preparing the response.', button: 'Rendering…', stage: 3 },
  complete: { name: 'Complete', status: 'Response rendered. Try another run.', button: 'Run again', stage: 4 },
};

export function mountSwitchyard(root, loadThree) {
  if (!root) return;

  const stage = root.querySelector('[data-machine]');
  const diagram = root.querySelector('[data-diagram]');
  const button = root.querySelector('[data-run]');
  const reset = root.querySelector('[data-reset]');
  const status = root.querySelector('[data-status]');
  const mode = root.querySelector('[data-mode]');
  const steps = [...root.querySelectorAll('[data-stage]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = makeDiagram(diagram);
  let view = fallback;
  let phase = 'idle';
  let position = 0;
  let frame = 0;

  function draw() {
    view.draw(position, phase);
  }

  function setPhase(next) {
    phase = next;
    const copy = phases[phase];
    root.dataset.phase = phase;
    mode.textContent = copy.name;
    status.textContent = copy.status;
    button.firstChild.textContent = copy.button + ' ';
    button.setAttribute('aria-disabled', String(['planning', 'execution', 'rendering'].includes(phase)));
    steps.forEach((step, index) => {
      step.toggleAttribute('data-complete', index < copy.stage);
      if (index === copy.stage) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    draw();
  }

  function move(to, ms, after) {
    if (motion.matches) {
      position = to;
      after();
      return;
    }
    const from = position;
    const started = performance.now();
    const animate = (now) => {
      const amount = motion.matches ? 1 : Math.min(1, (now - started) / ms);
      const eased = .5 - Math.cos(amount * Math.PI) / 2;
      position = from + (to - from) * eased;
      draw();
      if (amount < 1) frame = requestAnimationFrame(animate);
      else after();
    };
    frame = requestAnimationFrame(animate);
  }

  button.addEventListener('click', () => {
    if (phase === 'idle' || phase === 'complete') {
      position = 0;
      setPhase('planning');
      move(approval, 1220, () => setPhase('approval'));
    } else if (phase === 'approval') {
      setPhase('execution');
      move(execution, 1450, () => {
        setPhase('rendering');
        move(1, 870, () => setPhase('complete'));
      });
    }
  });

  reset.addEventListener('click', () => {
    cancelAnimationFrame(frame);
    position = 0;
    setPhase('idle');
  });

  const resize = new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    view.resize(width, height);
    draw();
  });
  resize.observe(stage);
  setPhase('idle');

  // The workflow remains usable if the CDN or the GPU is unavailable.
  if (typeof WebGL2RenderingContext === 'undefined') return;
  loadThree().then(THREE => {
    const canvas = document.createElement('canvas');
    const machine = makeMachine(THREE, canvas);
    const bounds = stage.getBoundingClientRect();
    machine.resize(bounds.width, bounds.height);
    machine.draw(position, phase);
    stage.append(canvas);
    diagram.hidden = true;
    view = machine;
    root.dataset.renderer = 'webgl';

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      view = fallback;
      canvas.hidden = true;
      diagram.hidden = false;
      fallback.resize(stage.clientWidth, stage.clientHeight);
      draw();
      root.dataset.renderer = 'canvas';
    });

    let tiltFrame = 0;
    stage.addEventListener('pointermove', event => {
      if (view !== machine || motion.matches || event.pointerType !== 'mouse') return;
      const rect = stage.getBoundingClientRect();
      machine.tilt((event.clientX - rect.left) / rect.width - .5, (event.clientY - rect.top) / rect.height - .5);
      cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(draw);
    });
    stage.addEventListener('pointerleave', () => {
      machine.tilt(0, 0);
      draw();
    });
  }).catch(() => {
    root.dataset.renderer = 'canvas';
  });
}

function makeDiagram(canvas) {
  const ctx = canvas.getContext('2d');
  const segments = route.slice(1).map(([x, z], index) => Math.hypot(x - route[index][0], z - route[index][1]));
  const total = segments.reduce((sum, length) => sum + length, 0);
  let width = 1;
  let height = 1;
  let pixelRatio = 1;

  function pointAt(progress) {
    let distance = progress * total;
    for (let index = 0; index < segments.length; index++) {
      if (distance <= segments[index] || index === segments.length - 1) {
        const [x, y] = route[index];
        const [endX, endY] = route[index + 1];
        const part = distance / segments[index];
        return [x + part * (endX - x), y + part * (endY - y)];
      }
      distance -= segments[index];
    }
    return route[route.length - 1];
  }

  return {
    resize(w, h) {
      width = w;
      height = h;
      pixelRatio = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(w * pixelRatio));
      canvas.height = Math.max(1, Math.round(h * pixelRatio));
    },
    draw(position, phase) {
      if (!ctx) return;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const unit = Math.min(width / 13.2, height / 7.2);
      ctx.translate(width / 2, height / 2);
      ctx.scale(unit, unit);

      ctx.strokeStyle = '#84998923';
      ctx.lineWidth = .02;
      for (let x = -15; x <= 15; x += .45) {
        ctx.beginPath();
        ctx.moveTo(x, -10);
        ctx.lineTo(x, 10);
        ctx.stroke();
      }
      for (let y = -10; y <= 10; y += .45) {
        ctx.beginPath();
        ctx.moveTo(-15, y);
        ctx.lineTo(15, y);
        ctx.stroke();
      }

      ctx.fillStyle = '#1a211d';
      ctx.fillRect(-6.22, -2.36, 11.35, 4.96);
      ctx.fillStyle = '#3c4740';
      ctx.fillRect(-6.22, -2.56, 11.35, 4.96);
      ctx.strokeStyle = '#1a211d';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const [index, [x, y]] of route.entries()) {
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#71857a';
      ctx.lineWidth = 1.08;
      ctx.stroke();
      ctx.strokeStyle = '#26302a';
      ctx.lineWidth = .84;
      ctx.stroke();
      ctx.strokeStyle = '#849989';
      ctx.lineWidth = .032;
      ctx.setLineDash([.14, .20]);
      ctx.stroke();
      ctx.setLineDash([]);

      const [gx, gy] = pointAt(approval + .03);
      ctx.fillStyle = phase === 'approval' ? '#fa6e3d' : '#da8d52';
      ctx.fillRect(gx - .05, gy - .75, .1, 1.5);
      ctx.fillRect(gx - .13, gy - .77, .26, .14);
      ctx.fillRect(gx - .13, gy + .63, .26, .14);

      const [px, py] = pointAt(position);
      ctx.beginPath();
      ctx.arc(px, py, .32, 0, Math.PI * 2);
      ctx.fillStyle = '#f35732';
      ctx.fill();
      ctx.lineWidth = .045;
      ctx.strokeStyle = '#fff0d8';
      ctx.stroke();
      ctx.fillStyle = '#f4e6d0';
      ctx.fillRect(px - .13, py - .04, .20, .08);

      ctx.fillStyle = '#d1d9ca';
      ctx.font = '.26px monospace';
      ctx.fillText('IN / PLAN', -5.84, -.57);
      ctx.fillText('APPROVAL', gx - .65, -.57);
      ctx.fillText('RESPONSE / OUT', -3.25, .74);
    },
  };
}

function makeMachine(THREE, canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL 2 is unavailable.');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  renderer.setClearColor(0x222a24, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, .1, 150);
  const aim = new THREE.Vector3(-.35, .28, .04);
  const assembly = new THREE.Group();
  scene.add(assembly);

  scene.add(new THREE.HemisphereLight(0xeef3da, 0x3d3e30, 2.18));
  const sunlight = new THREE.DirectionalLight(0xffe2b8, 3.1);
  sunlight.position.set(-4, 8, 3.5);
  scene.add(sunlight);
  const edgeLight = new THREE.DirectionalLight(0xc8f8ef, 1.55);
  edgeLight.position.set(6, 3, -8);
  scene.add(edgeLight);

  const material = (color, metalness = .16, roughness = .5) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const chassis = material(0x3b4540, .42);
  const face = material(0x52605c, .35, .73);
  const frame = material(0x19211e, .22, .63);
  const steel = material(0xa6bbb0, .47, .3);
  const darkSteel = material(0x56645d, .55, .38);
  const rubber = material(0x161a18, .05, .82);
  const warning = material(0xf3a243, .24, .37);
  const orange = material(0xf5441f, .21, .3);
  const white = material(0xe9debc, .05, .72);

  function box(w, h, d, mat, x, y, z, parent = assembly) {
    const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    block.position.set(x, y, z);
    parent.add(block);
    return block;
  }

  const grid = new THREE.GridHelper(60, 100, 0x606b62, 0x606b62);
  grid.material.transparent = true;
  grid.material.opacity = .27;
  grid.position.y = -.56;
  scene.add(grid);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext('2d');
  const shadowGradient = shadowContext.createRadialGradient(128, 64, 20, 128, 64, 115);
  shadowGradient.addColorStop(0, '#030603d9');
  shadowGradient.addColorStop(.59, '#040605a8');
  shadowGradient.addColorStop(1, '#04060500');
  shadowContext.scale(1, .56);
  shadowContext.fillStyle = shadowGradient;
  shadowContext.translate(0, 50);
  shadowContext.fillRect(0, -50, 256, 235);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(14.9, 8.5), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false,
  }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(-.42, -.54, 0);
  scene.add(shadow);

  for (const x of [-5.85, 4.55]) {
    for (const z of [-2.1, 2.06]) box(.82, .19, .73, rubber, x, -.37, z);
  }
  box(11.75, .25, 5.3, frame, -.62, -.18, .05);
  box(11.65, .29, 5.15, chassis, -.62, .07, .05);
  box(11.47, .065, 4.99, face, -.62, .251, .05);
  box(11.36, .045, .065, darkSteel, -.62, .22, 2.60);
  box(11.32, .036, .04, warning, -.62, -.003, 2.642);

  const curve = new THREE.CatmullRomCurve3(route.map(([x, z]) => new THREE.Vector3(x, .48, z)), false, 'centripetal');
  const samples = 72;
  const tie = new THREE.InstancedMesh(new THREE.BoxGeometry(.15, .11, 1.30), rubber, samples + 1);
  const tieTop = new THREE.InstancedMesh(new THREE.BoxGeometry(.046, .020, 1.20), darkSteel, samples + 1);
  const railPoints = [[], []];
  const roller = new THREE.Object3D();
  for (let index = 0; index <= samples; index++) {
    const at = index / samples;
    const point = curve.getPointAt(at);
    const tangent = curve.getTangentAt(at);
    roller.position.set(point.x, .345, point.z);
    roller.rotation.y = -Math.atan2(tangent.z, tangent.x);
    roller.updateMatrix();
    tie.setMatrixAt(index, roller.matrix);
    roller.position.y = .406;
    roller.updateMatrix();
    tieTop.setMatrixAt(index, roller.matrix);

    for (const [railIndex, offset] of [-.59, .59].entries()) {
      railPoints[railIndex].push(new THREE.Vector3(point.x - tangent.z * offset, .472, point.z + tangent.x * offset));
    }
  }
  assembly.add(tie, tieTop);
  for (const points of railPoints) {
    const railPath = new THREE.CatmullRomCurve3(points);
    const rail = new THREE.TubeGeometry(railPath, 104, .064, 8, false);
    assembly.add(new THREE.Mesh(rail, steel));
  }

  const shutter = new THREE.Group();
  const gatePoint = curve.getPointAt(approval + .024);
  shutter.position.set(gatePoint.x, .32, gatePoint.z);
  assembly.add(shutter);
  for (const side of [-1, 1]) {
    const z = side * .91;
    box(.47, .11, .40, frame, 0, .055, z, shutter);
    box(.24, 1.23, .22, steel, 0, .68, z, shutter);
    box(.29, .21, .29, warning, 0, 1.16, z, shutter);
  }
  box(.28, .18, 2.13, frame, 0, 1.3, 0, shutter);
  box(.30, .065, 2.12, warning, 0, 1.411, 0, shutter);
  const gateArm = new THREE.Group();
  box(.114, .185, 1.69, orange, 0, 0, 0, gateArm);
  for (let index = -3; index <= 3; index++) {
    box(.122, .192, .073, rubber, 0, 0, index * .235, gateArm);
  }
  shutter.add(gateArm);
  const lamp = material(0xf85132, .1, .32);
  lamp.emissive.setHex(0xf35230);
  lamp.emissiveIntensity = .8;
  box(.19, .11, .36, lamp, 0, 1.50, 0, shutter);

  function label(text, x, z, width) {
    const decal = document.createElement('canvas');
    decal.width = 384;
    decal.height = 72;
    const ink = decal.getContext('2d');
    ink.fillStyle = '#242c28';
    ink.fillRect(0, 0, 384, 72);
    ink.fillStyle = '#e8e4cb';
    ink.font = 'bold 30px monospace';
    ink.textBaseline = 'middle';
    ink.fillText(text, 14, 37);
    const texture = new THREE.CanvasTexture(decal);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 72 / 384), new THREE.MeshBasicMaterial({ map: texture }));
    plate.rotation.x = -Math.PI / 2;
    plate.position.set(x, .289, z);
    assembly.add(plate);
  }

  label('IN   /   PLAN', -4.79, -.50, 1.9);
  label('APPROVAL', gatePoint.x, -.50, 1.64);
  label('EXECUTE', 3.19, .09, 1.35);
  label('RESPONSE   /   OUT', -1.85, .70, 2.38);

  for (const x of [-6.1, 4.83]) {
    for (const z of [-2.24, 2.32]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.092, .092, .04, 6), steel);
      bolt.position.set(x, .3, z);
      assembly.add(bolt);
    }
  }
  for (let index = 0; index < 11; index++) {
    box(.061, .036, .29, rubber, -5.82 + index * .12, .294, 2.17);
  }

  const cup = new THREE.Group();
  const disk = (radius, height, mat, y) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 40), mat);
    mesh.position.y = y;
    cup.add(mesh);
  };
  disk(.342, .115, rubber, .04);
  disk(.357, .095, steel, .125);
  disk(.352, .195, orange, .252);
  disk(.293, .018, white, .356);
  disk(.25, .020, orange, .365);
  box(.25, .025, .063, white, 0, .385, 0, cup);
  box(.059, .025, .11, white, .098, .385, 0, cup);
  assembly.add(cup);

  const point = new THREE.Vector3();
  const heading = new THREE.Vector3();
  let tiltX = 0;
  let tiltY = 0;
  return {
    resize(width, height) {
      const ratio = Math.max(.01, width / Math.max(1, height));
      const span = Math.max(6.8, 13.8 / ratio);
      camera.top = span / 2;
      camera.bottom = -span / 2;
      camera.right = span * ratio / 2;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    tilt(x, y) {
      tiltX = x;
      tiltY = y;
    },
    draw(position, phase) {
      const open = ['execution', 'rendering', 'complete'].includes(phase);
      camera.position.set(7.9 + tiltX * 1.2, 10.6 + tiltY, 14.3);
      camera.lookAt(aim);
      curve.getPointAt(position, point);
      curve.getTangentAt(position, heading);
      cup.position.set(point.x, .42, point.z);
      cup.rotation.y = -Math.atan2(heading.z, heading.x);
      gateArm.position.y = open ? 1.08 : .42;
      lamp.color.setHex(open ? 0xbde477 : 0xf85132);
      lamp.emissive.setHex(open ? 0x94c655 : 0xf35230);
      renderer.render(scene, camera);
    },
  };
}
