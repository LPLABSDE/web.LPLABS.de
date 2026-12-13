/*
 * LPLABS – 3D-Zahnräder im Hero
 * Quelle für assets/js/hero-gears.js (gebündelt mit esbuild, siehe README).
 * Reagiert auf Maus, Scrollen und Klick/Tippen.
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, Path, ExtrudeGeometry,
  MeshStandardMaterial, MeshBasicMaterial, Mesh, BoxGeometry, PMREMGenerator,
  DirectionalLight, PointLight, AmbientLight, BufferGeometry, Float32BufferAttribute,
  Points, PointsMaterial, AdditiveBlending, CanvasTexture, Color, Fog, SRGBColorSpace,
  ACESFilmicToneMapping, MathUtils, Vector2, CylinderGeometry,
} from 'three';

const YELLOW = 0xffd84d;

export function initHeroGears(canvas, opts = {}) {
  const reduced = !!opts.reducedMotion;
  const isSmall = () => window.innerWidth < 820;

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.fog = new Fog(0x09090b, 9, 17);
  const camera = new PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, 0, 10);

  // ---------- Umgebung (Reflexionen) ----------
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new Scene();
  envScene.background = new Color(0x050506);
  const panel = (w, h, color, intensity, x, y, z, ry = 0) => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(intensity) }));
    m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(6, 2, 0xffffff, 3.2, 0, 6, 2);
  panel(3, 6, YELLOW, 3.6, -7, 1, 1);
  panel(2, 4, 0xffa640, 2.4, 7, -2, 3);
  panel(8, 1, 0xffffff, 1.4, 0, -6, -2);
  panel(2, 2, 0x8fb4ff, 1.2, 5, 4, -5);
  const envMap = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = envMap;

  // ---------- Licht ----------
  scene.add(new AmbientLight(0xffffff, 0.15));
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const rim = new DirectionalLight(YELLOW, 2.2); rim.position.set(-6, -2, -4); scene.add(rim);
  const glow = new PointLight(YELLOW, 18, 12, 1.6); glow.position.set(0.5, 0.2, 2.6); scene.add(glow);

  // ---------- Zahnrad-Geometrie ----------
  const MODULE = 0.13;
  function gearGeometry(teeth, { depth = 0.38, spokes = 5, hub = 0.28 } = {}) {
    const rp = (MODULE * teeth) / 2;
    const rOut = rp + MODULE * 0.95;
    const rRoot = rp - MODULE * 1.15;
    const step = (Math.PI * 2) / teeth;
    const s = new Shape();
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      const pts = [
        [a, rRoot], [a + step * 0.16, rRoot], [a + step * 0.29, rOut],
        [a + step * 0.61, rOut], [a + step * 0.74, rRoot],
      ];
      pts.forEach(([ang, r], j) => {
        const x = Math.cos(ang) * r, y = Math.sin(ang) * r;
        if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y);
      });
    }
    s.closePath();
    // Nabe
    const hubHole = new Path(); hubHole.absarc(0, 0, rp * 0.13, 0, Math.PI * 2, true); s.holes.push(hubHole);
    // Speichen-Ausschnitte
    const inner = rRoot * 0.78, outer = hub * rp * 1.35;
    if (spokes > 0 && inner - outer > 0.12) {
      const mid = (inner + outer) / 2, rad = (inner - outer) / 2 * 0.92;
      for (let k = 0; k < spokes; k++) {
        const ang = (k / spokes) * Math.PI * 2 + step * 0.45;
        const h = new Path();
        h.absarc(Math.cos(ang) * mid, Math.sin(ang) * mid, rad, 0, Math.PI * 2, true);
        s.holes.push(h);
      }
    }
    const geo = new ExtrudeGeometry(s, {
      depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 3, curveSegments: 28,
    });
    geo.translate(0, 0, -depth / 2);
    return { geo, rp, toothCenter: step * 0.45 };
  }

  const darkMetal = new MeshStandardMaterial({ color: 0x232328, metalness: 1, roughness: 0.32, envMapIntensity: 1.1 });
  const yellowMetal = new MeshStandardMaterial({ color: YELLOW, metalness: 0.75, roughness: 0.28, envMapIntensity: 1.25, emissive: 0x3a2a00, emissiveIntensity: 0.35 });
  const steel = new MeshStandardMaterial({ color: 0x8a8a92, metalness: 1, roughness: 0.22 });

  const rig = new Group();
  scene.add(rig);

  // Zahnräder: [Zähne, Material, Winkel zum Vorgänger]
  const defs = [
    { teeth: 26, mat: darkMetal, spokes: 6 },
    { teeth: 16, mat: yellowMetal, spokes: 5, attach: 0, angle: 2.35 },
    { teeth: 12, mat: darkMetal, spokes: 4, attach: 0, angle: -0.55 },
    { teeth: 10, mat: steel, spokes: 0, attach: 1, angle: 1.55 },
  ];
  const gears = [];
  defs.forEach((d, i) => {
    const { geo, rp, toothCenter } = gearGeometry(d.teeth, { spokes: d.spokes, depth: i === 0 ? 0.42 : 0.36 });
    const mesh = new Mesh(geo, d.mat);
    const g = { mesh, teeth: d.teeth, rp, toothCenter, ratio: 1, phase: 0, x: 0, y: 0 };
    if (d.attach !== undefined) {
      const p = gears[d.attach];
      const dist = p.rp + rp + MODULE * 0.12;
      g.x = p.x + Math.cos(d.angle) * dist;
      g.y = p.y + Math.sin(d.angle) * dist;
      g.ratio = -p.ratio * (p.teeth / d.teeth);
      // Phase so wählen, dass Zahn in Lücke greift
      const theta = d.angle;
      const stepC = (Math.PI * 2) / d.teeth;
      // Rotation des Elternrads bei t=0: p.phase. Zahnmitte Eltern bei Winkel theta erreicht, wenn
      // p.phase + p.toothCenter ≡ theta. Daraus Phase des Kindes:
      const parentOffset = theta - (p.phase + p.toothCenter);
      g.phase = theta + Math.PI - toothCenter - stepC / 2 + parentOffset * (p.teeth / d.teeth);
    }
    mesh.position.set(g.x, g.y, (i % 2) * 0.02);
    rig.add(mesh);
    gears.push(g);
  });
  // Achsen
  gears.forEach((g) => {
    const cap = new Mesh(new CylinderGeometry(g.rp * 0.2, g.rp * 0.2, 0.62, 6), steel);
    cap.position.set(g.x, g.y, 0);
    cap.rotation.x = Math.PI / 2;
    rig.add(cap);
    g.cap = cap;
  });
  // Rig zentrieren
  const cx = gears.reduce((s, g) => s + g.x, 0) / gears.length;
  const cy = gears.reduce((s, g) => s + g.y, 0) / gears.length;
  rig.children.forEach((c) => { c.position.x -= cx; c.position.y -= cy; });

  // ---------- Funken ----------
  const SPARKS = isSmall() ? 140 : 260;
  const sparkGeo = new BufferGeometry();
  const pos = new Float32Array(SPARKS * 3);
  const vel = new Float32Array(SPARKS * 3);
  const life = new Float32Array(SPARKS);
  const resetSpark = (i, burst = false) => {
    const a = Math.random() * Math.PI * 2;
    const r = burst ? Math.random() * 0.6 : 1.2 + Math.random() * 3.2;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.sin(a) * r - (burst ? 0 : 1.2); pos[i * 3 + 2] = (Math.random() - 0.5) * 2;
    const sp = burst ? 0.04 + Math.random() * 0.08 : 0.004 + Math.random() * 0.01;
    vel[i * 3] = burst ? Math.cos(a) * sp : (Math.random() - 0.5) * 0.004;
    vel[i * 3 + 1] = burst ? Math.sin(a) * sp : sp;
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
    life[i] = burst ? 1 : Math.random();
  };
  for (let i = 0; i < SPARKS; i++) resetSpark(i);
  sparkGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  const dctx = dot.getContext('2d');
  const grd = dctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,240,180,1)'); grd.addColorStop(0.35, 'rgba(255,216,77,.7)'); grd.addColorStop(1, 'rgba(255,216,77,0)');
  dctx.fillStyle = grd; dctx.fillRect(0, 0, 64, 64);
  const sparkMat = new PointsMaterial({ size: 0.09, map: new CanvasTexture(dot), transparent: true, depthWrite: false, blending: AdditiveBlending, color: 0xffe08a });
  const sparks = new Points(sparkGeo, sparkMat);
  rig.add(sparks);

  // ---------- Interaktion ----------
  const pointer = new Vector2(0, 0), pointerS = new Vector2(0, 0);
  let scrollP = 0, scrollS = 0, spin = 0, impulse = 0, visible = true, running = false;
  const onPointer = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const onScroll = () => {
    const h = canvas.parentElement.offsetHeight || window.innerHeight;
    scrollP = MathUtils.clamp(window.scrollY / h, 0, 1.2);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function burst() {
    impulse = Math.min(impulse + 2.6, 6);
    let n = 0;
    for (let i = 0; i < SPARKS && n < 70; i++) {
      if (life[i] < 0.5 || Math.random() < 0.3) { resetSpark(i, true); n++; }
    }
    if (!running) frame();
  }

  function layout() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const aspect = w / h;
    if (aspect < 0.85) { rig.scale.setScalar(0.72); rig.userData.base = [0.85, -2.75, 0]; }
    else if (aspect < 1.3) { rig.scale.setScalar(0.85); rig.userData.base = [1.6, -0.9, 0]; }
    else { rig.scale.setScalar(0.92); rig.userData.base = [Math.min(3.35, 1.2 + aspect * 1.25), -0.2, 0]; }
  }
  layout();
  const ro = new ResizeObserver(layout); ro.observe(canvas);

  let last = performance.now();
  function frame(now = performance.now()) {
    const dt = Math.min((now - last) / 16.67, 3); last = now;
    pointerS.lerp(pointer, 0.06 * dt);
    scrollS += (scrollP - scrollS) * 0.08 * dt;
    impulse *= Math.pow(0.95, dt);
    const speed = reduced ? 0 : (0.004 + scrollS * 0.03 + impulse * 0.02);
    spin += speed * dt;

    gears.forEach((g) => { g.mesh.rotation.z = g.phase + spin * g.ratio; g.cap.rotation.y = g.phase + spin * g.ratio; });

    const b = rig.userData.base || [0, 0, 0];
    rig.position.set(b[0] + pointerS.x * 0.25, b[1] - pointerS.y * 0.2 + scrollS * 1.4, b[2] - scrollS * 1.5);
    rig.rotation.x = -0.32 + pointerS.y * 0.22 + scrollS * 0.35;
    rig.rotation.y = -0.42 + pointerS.x * 0.35;
    rig.rotation.z = 0.06 + scrollS * 0.15;
    glow.intensity = 14 + impulse * 6 + Math.sin(now * 0.002) * 2;

    for (let i = 0; i < SPARKS; i++) {
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3] *= 0.985; vel[i * 3 + 1] = vel[i * 3 + 1] * 0.985 + 0.0004 * dt;
      life[i] -= 0.004 * dt;
      if (life[i] <= 0) resetSpark(i);
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkMat.opacity = 0.55 + Math.min(impulse, 1) * 0.45;

    renderer.render(scene, camera);
    running = visible && !document.hidden && (!reduced || impulse > 0.02);
    if (running) requestAnimationFrame(frame);
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !running) { last = performance.now(); frame(); }
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visible && !running) { last = performance.now(); frame(); }
  });

  frame();
  return { burst };
}
