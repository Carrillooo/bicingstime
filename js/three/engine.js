// ============================================================
// MOTOR 3D — renderer, escena de portada (The Crossroad), transición
// cinematográfica, estudio/configurador, hotspots, modos y miniaturas.
// La interfaz (UI) habla con este módulo solo a través de la API devuelta.
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildVehicle } from './vehicles3d.js';
import { buildAccessory } from './accessories3d.js';
import { createEnvironments } from './environments.js';
import { asphaltTexture, asphaltRoughness, applyFinish, gradientTexture, makePaint } from './materials.js';
import { vehicleById, ZONES } from '../data/vehicles.js';
import { SETTINGS } from '../config.js';

const gsap = window.gsap;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ANCHOR_LABELS = {
  stem_top: 'Potencia', bar_light: 'Soporte de luz', bar_ends: 'Extremos de manillar', bell: 'Timbre', seatpost_light: 'Tija (luz trasera)', under_saddle: 'Bajo el sillín',
  toptube: 'Tubo superior', downtube: 'Tubo diagonal (portabidón)', seattube_mount: 'Tubo de sillín', frame_triangle: 'Triángulo del cuadro', pedals: 'Pedales', fenders: 'Guardabarros', rack: 'Portaequipajes',
  bar_center: 'Tija superior', aux_lights: 'Horquilla (luces aux.)', tank: 'Depósito', tail: 'Colín / parrilla', sides: 'Laterales (maletas)', protection: 'Zona de protección', screen: 'Cúpula', disc: 'Disco delantero',
};

export async function createEngine(canvas, hooks = {}) {
  let active = 'home';
  // ---------- renderer ----------
  const isMobile = matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  let maxDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
  let dpr = maxDpr;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 300);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enabled = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.04; controls.minPolarAngle = 0.05;
  controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.8; controls.panSpeed = 0.6;
  controls.listenToKeyEvents(window);

  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dur = (s) => (reduced ? 0.001 : s);

  // ---------- GLTF ----------
  const gltf = new GLTFLoader();
  try { const draco = new DRACOLoader(); draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/'); gltf.setDRACOLoader(draco); } catch (e) { /* opcional */ }
  try { gltf.setMeshoptDecoder(MeshoptDecoder); } catch (e) { /* opcional */ }
  const glbCache = {};
  async function tryLoadGLB(url) {
    if (!SETTINGS.tryExternalModels || !url) return null;
    if (glbCache[url] !== undefined) return glbCache[url];
    try {
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) { glbCache[url] = null; return null; }
      const g = await gltf.loadAsync(url); glbCache[url] = g; return g;
    } catch (e) { glbCache[url] = null; return null; }
  }

  // ============================================================
  // HOME — THE CROSSROAD
  // ============================================================
  const home = new THREE.Scene();
  home.background = gradientTexture([[0, '#030304'], [0.55, '#0b0c0e'], [1, '#1b1d21']]);
  home.fog = new THREE.Fog(0x0b0c0e, 14, 75);
  home.environment = envTex;
  const H = { lanes: {}, vehicles: {}, spots: {}, hit: [], focus: null, focusT: { bike: 0, moto: 0 }, lamps: [] };
  {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 1 }));
    ground.receiveShadow = true; home.add(ground);
    const asphalt = new THREE.MeshStandardMaterial({ map: asphaltTexture([1, 1]), roughnessMap: asphaltRoughness([1, 1]), roughness: 0.9, color: 0x9a9a9a });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: 0.5, emissive: 0x111111 });
    function ribbon(curve, width, mat, y = 0.001, n = 200, uvScale = 0.35) {
      const pos = [], uv = [], idx = []; let dist = 0; let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n; const p = curve.getPointAt(t); const tg = curve.getTangentAt(t); const nrm = V3(-tg.z, 0, tg.x).normalize();
        if (prev) dist += p.distanceTo(prev); prev = p;
        const a = p.clone().addScaledVector(nrm, width / 2), b = p.clone().addScaledVector(nrm, -width / 2);
        pos.push(a.x, y, a.z, b.x, y, b.z); uv.push(0, dist * uvScale, width * uvScale, dist * uvScale);
        if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
    }
    function dashes(curve, from, to, every, len, w, x0 = 0) {
      const total = curve.getLength(); const group = new THREE.Group();
      for (let s = from * total; s < to * total; s += every) {
        const t = s / total; const p = curve.getPointAt(t); const tg = curve.getTangentAt(t);
        const d = new THREE.Mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), lineMat); d.position.set(p.x + x0, 0.004, p.z); d.rotation.y = Math.atan2(tg.x, tg.z); d.receiveShadow = true; group.add(d);
      }
      return group;
    }
    // main straight (behind vehicles) and two diverging branches toward the camera.
    // Screen-left = +X (camera looks toward +Z). BIKE = +X lane, MOTO = -X lane.
    const main = new THREE.CatmullRomCurve3([V3(0, 0, 80), V3(0, 0, 0), V3(0, 0, -2)]);
    home.add(ribbon(main, 7.2, asphalt, 0.001, 60));
    home.add(dashes(main, 0.0, 0.99, 3.2, 1.6, 0.12));
    for (const x of [-3.45, 3.45]) home.add(dashes(main, 0, 1, 0.5, 0.5, 0.1, x));
    const branch = (s) => new THREE.CatmullRomCurve3([V3(s * 1.8, 0, 6), V3(s * 1.8, 0, -1), V3(s * 2.1, 0, -6), V3(s * 5.5, 0, -14), V3(s * 14, 0, -24), V3(s * 30, 0, -34), V3(s * 52, 0, -42)]);
    for (const [world, s] of [['bike', 1], ['moto', -1]]) {
      const c = branch(s);
      home.add(ribbon(c, 3.6, asphalt, 0.0015, 240));
      home.add(dashes(c, 0.12, 1, 0.5, 0.5, 0.09, 0));
      const accent = new THREE.MeshBasicMaterial({ color: world === 'bike' ? 0xe9a23b : 0xe5322d, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
      const glow = ribbon(c, 0.16, accent, 0.006, 240); home.add(glow);
      H.lanes[world] = { curve: c, glow };
    }
    // street lamps
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.4, metalness: 0.7 });
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const z = 6 + i * 11; const x = s * 4.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.5, 10), poleMat); pole.position.set(x, 3.25, z); pole.castShadow = i < 2; home.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.07), poleMat); arm.position.set(x - s * 0.55, 6.45, z); home.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff0d8, emissiveIntensity: 2.4 })); head.position.set(x - s * 1.05, 6.38, z); home.add(head);
      if (i < 2) { const pl = new THREE.PointLight(0xffe2b8, 22, 16, 1.5); pl.position.set(x - s * 1.05, 6.1, z); home.add(pl); H.lamps.push(pl); }
    }
    // horizon silhouettes
    const sil = new THREE.MeshBasicMaterial({ color: 0x08090a, fog: true });
    for (let i = 0; i < 18; i++) { const h = 6 + Math.random() * 14; const m = new THREE.Mesh(new THREE.BoxGeometry(4 + Math.random() * 6, h, 4), sil); m.position.set(-60 + i * 7, h / 2, 70 + Math.random() * 10); home.add(m); }
    // lighting
    home.add(new THREE.HemisphereLight(0xb9c6d8, 0x050505, 0.35));
    const key = new THREE.DirectionalLight(0xdfe8ff, 1.6); key.position.set(3, 8, 12); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    home.add(key);
    const front = new THREE.DirectionalLight(0xffffff, 0.9); front.position.set(0, 3, -10); home.add(front);
    for (const [world, s] of [['bike', 1], ['moto', -1]]) {
      const sp = new THREE.SpotLight(world === 'bike' ? 0xffe3b5 : 0xffd2cc, 40, 12, 0.42, 0.75, 1.4);
      sp.position.set(s * 1.8, 5.2, -1.4); sp.target.position.set(s * 1.8, 0.4, 0); sp.castShadow = false; home.add(sp, sp.target); H.spots[world] = sp;
    }
    // dust particles
    const N = isMobile ? 260 : 600; const pg = new THREE.BufferGeometry(); const pp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pp[i * 3] = (Math.random() - 0.5) * 16; pp[i * 3 + 1] = Math.random() * 4; pp[i * 3 + 2] = -8 + Math.random() * 20; }
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    H.dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xb8bec5, size: 0.018, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    home.add(H.dust);
  }
  const HOME_CAM = { pos: V3(0, 1.5, -7.2), target: V3(0, 0.62, 0.3) };
  const homeCam = { pos: HOME_CAM.pos.clone(), target: HOME_CAM.target.clone() };

  function placeHomeVehicle(world, def, config) {
    const old = H.vehicles[world]; if (old) { home.remove(old.group); dispose(old.group); }
    const v = buildVehicle(def);
    applyConfigPaints(v, config, def);
    const s = world === 'bike' ? 1 : -1;
    v.group.rotation.y = Math.PI / 2 - s * 0.44; // local +X → toward the camera, angled onto its own branch (3/4 view)
    v.group.position.set(s * 1.8, 0, 0);
    v.group.updateMatrixWorld(true);
    home.add(v.group);
    const box = new THREE.Box3().setFromObject(v.group); const sz = box.getSize(V3()); const c = box.getCenter(V3());
    const hit = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 1.2, sz.y * 1.2, sz.z * 1.1), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.copy(c); hit.userData.world = world; home.add(hit);
    if (H.hitBoxes?.[world]) home.remove(H.hitBoxes[world]);
    H.hitBoxes = H.hitBoxes || {}; H.hitBoxes[world] = hit;
    H.vehicles[world] = v;
  }

  // ============================================================
  // STUDIO
  // ============================================================
  const studio = new THREE.Scene(); studio.environment = envTex;
  const envs = createEnvironments(studio);
  const S = { cur: null, def: null, world: 'moto', acc: new Map(), envId: 'studio', mode: 'normal', explode: 0, hotspotsOn: true, night: { day: false, head: true, tail: true, aux: true, intensity: 1 }, nightRig: null, xray: null, pulse: null, imported: null };
  const stage = new THREE.Group(); studio.add(stage);
  const contact = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  contact.position.y = 0.004; contact.scale.set(1.3, 1, 0.45); studio.add(contact);
  setEnv('studio');

  function setEnvIntensity(scene, v) { scene.traverse((o) => { if (o.isMesh && o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = v; }); }
  function setEnv(id) {
    S.envId = id; const p = envs.set(id); renderer.toneMappingExposure = p.exposure; S.envI = p.envI;
    setEnvIntensity(studio, p.envI);
    contact.material.opacity = id === 'studio' || id === 'garage' ? 0.4 : 0.25;
    if (S.mode === 'night') refreshNightRig();
  }

  function applyConfigPaints(v, config, def) {
    if (!config) return;
    for (const zone of ['primary', 'secondary', 'wheels', 'accent']) {
      const hex = config.colors?.[zone] || def.defaults[zone]; const fin = config.finishes?.[zone] || def.finishes[zone];
      if (v.paints[zone]) applyFinish(v.paints[zone], hex, fin);
    }
  }

  // ---------- vehicle loading ----------
  async function loadVehicle(def, config) {
    clearAccessories(false);
    if (S.cur) { stage.remove(S.cur.group); dispose(S.cur.group); }
    S.def = def; S.world = def.world; S.imported = null;
    let v = null; let provisional = true;
    const g = await tryLoadGLB(def.glb);
    if (g) { v = wrapImported(g.scene.clone(true), def.world, def); provisional = false; }
    if (!v) v = buildVehicle(def);
    v.provisional = provisional;
    applyConfigPaints(v, config, def);
    v.group.position.x = -v.center.x;
    stage.add(v.group); S.cur = v;
    setEnvIntensity(studio, S.envI ?? 1);
    contact.scale.set(v.size.x * 0.62, 1, Math.max(0.3, v.size.z * 0.9));
    buildHotspots();
    if (config?.accessories) for (const a of config.accessories) if (hooks.productById) { const p = hooks.productById(a.id); if (p?.model3d) install(p, a.hex, { animate: false }); }
    if (S.mode === 'xray') enterXray(); if (S.mode === 'night') refreshNightRig();
    return { provisional, name: def.name };
  }

  // Imported/real GLB → same interface as the procedural vehicles (approximate anchors).
  function wrapImported(scene3d, world, def) {
    const group = new THREE.Group(); const inner = scene3d; group.add(inner);
    let box = new THREE.Box3().setFromObject(inner); let size = box.getSize(V3());
    if (size.z > size.x * 1.15) { inner.rotation.y = Math.PI / 2; box = new THREE.Box3().setFromObject(inner); size = box.getSize(V3()); }
    const target = world === 'bike' ? 1.78 : 2.1; const k = target / size.x; inner.scale.multiplyScalar(k);
    box = new THREE.Box3().setFromObject(inner); const c = box.getCenter(V3());
    inner.position.x -= c.x; inner.position.z -= c.z; inner.position.y -= box.min.y;
    box = new THREE.Box3().setFromObject(group); size = box.getSize(V3());
    const L = size.x, Hh = size.y, W = size.z;
    const mats = new Map();
    group.traverse((o) => { if (o.isMesh) { o.castShadow = true; const arr = Array.isArray(o.material) ? o.material : [o.material]; arr.forEach((m) => { const e = mats.get(m) || { m, count: 0 }; e.count += o.geometry.attributes.position.count; mats.set(m, e); }); } });
    const list = [...mats.values()].sort((a, b) => b.count - a.count);
    const guess = list.find((e) => /paint|body|frame|carroc|fairing|tank|cuadro|chasis/i.test(e.m.name)) || list[0];
    const paintTarget = { primary: guess?.m || null };
    const P = (fx, fy, fz = 0) => V3(fx * L, fy * Hh, fz * W);
    const anchorsBike = {
      stem_top: P(0.3, 0.9), bar_light: P(0.33, 0.86, 0.05), bar_ends: P(0.28, 0.88), bell: P(0.29, 0.88, -0.2), seatpost_light: P(-0.17, 0.72), under_saddle: P(-0.2, 0.83),
      toptube: P(0.12, 0.72), downtube: P(0.05, 0.5), seattube_mount: P(-0.1, 0.5), frame_triangle: P(0, 0.55), pedals: P(-0.05, 0.3), fenders: P(0, 0), rack: P(-0.32, 0.66),
      hs_bar: P(0.3, 0.95, 0.15), hs_saddle: P(-0.2, 0.92), hs_frame: P(0.05, 0.72), hs_wheel: P(0.36, 0.38, 0.05), hs_fork: P(0.36, 0.55, 0.06), hs_bb: P(-0.05, 0.3, 0.14), hs_downtube: P(0.05, 0.52), hs_front: P(0.42, 0.85), hs_rear: P(-0.42, 0.7),
    };
    const anchorsMoto = {
      bar_center: P(0.2, 0.83), bar_ends: P(0.17, 0.8), aux_lights: P(0.36, 0.5), tank: P(0.07, 0.76), tail: P(-0.3, 0.8), sides: P(-0.3, 0.45), protection: P(0.12, 0.35), screen: P(0.3, 0.86), disc: P(0.36, 0.3, -0.06),
      hs_bar: P(0.17, 0.88, 0.25), hs_head: P(0.43, 0.68, 0.05), hs_mirror: P(0.22, 0.95, 0.3), hs_body: P(0.1, 0.55, 0.3), hs_seat: P(-0.1, 0.78), hs_wheel: P(-0.33, 0.3, 0.2), hs_rear: P(-0.43, 0.78), hs_screen: P(0.28, 0.95), hs_protect: P(0.15, 0.35, 0.3),
    };
    const raw = world === 'bike' ? anchorsBike : anchorsMoto; const anchors = {};
    for (const [n, p] of Object.entries(raw)) anchors[n] = { p, rotZ: n === 'downtube' ? 0.8 : n === 'seattube_mount' ? 1.8 : n === 'toptube' ? 0.15 : 0, extra: {} };
    const half = world === 'bike' ? 0.36 : 0.37;
    anchors.bar_ends.extra = { half, ends: [P(0.25, 0.88).setZ(-half), P(0.25, 0.88).setZ(half)] };
    anchors.downtube.extra = { r: 0.03 }; anchors.seattube_mount.extra = { r: 0.02 };
    anchors.frame_triangle && (anchors.frame_triangle.extra = { tri: [P(0.25, 0.75), P(0.22, 0.6), P(-0.05, 0.33), P(-0.12, 0.72)] });
    anchors.pedals && (anchors.pedals.extra = { ends: [P(0.0, 0.25).setZ(0.12), P(-0.1, 0.35).setZ(-0.12)] });
    anchors.fenders && (anchors.fenders.extra = { front: P(0.33, 0.2), rear: P(-0.33, 0.2), R: 0.2 * Hh });
    anchors.rack && (anchors.rack.extra = { axle: P(-0.33, 0.2), stay: P(-0.16, 0.72), R: 0.2 * Hh });
    anchors.aux_lights && (anchors.aux_lights.extra = { half: 0.1 }); anchors.tank && (anchors.tank.extra = { w: 0.3 }); anchors.tail && (anchors.tail.extra = { w: 0.24 });
    anchors.sides && (anchors.sides.extra = { half: W * 0.32 }); anchors.protection && (anchors.protection.extra = { half: W * 0.3 }); anchors.screen && (anchors.screen.extra = { w: 0.25, kind: 'sport' }); anchors.disc && (anchors.disc.extra = { r: 0.14 });
    const paints = { primary: paintTarget.primary ? ensurePhysical(paintTarget.primary, group) : makePaint('#888', 'gloss') };
    return {
      group, size, center: V3(0, size.y / 2, 0), paints, tags: {}, anchors, wheels: [], explode: [], stockLights: world === 'moto' ? [{ type: 'head', pos: P(0.44, 0.66), dir: V3(1, -0.08, 0) }, { type: 'tail', pos: P(-0.46, 0.78), dir: V3(-1, 0, 0) }] : [],
      rider: { eye: P(-0.05, 1.32), look: V3(3, 0.7, 0) }, xrayParts: [group], approximate: true, materials: list.map((e) => e.m), def,
    };
  }
  function ensurePhysical(m) { m.userData.paint = true; if (!m.userData.hex) { m.userData.hex = '#' + (m.color ? m.color.getHexString() : '888888'); m.userData.finish = 'gloss'; } return m; }

  // ---------- paint ----------
  function applyPaint(zone, hex, finish) {
    if (!S.cur) return; const m = S.cur.paints[zone]; if (!m) return;
    if (m.isMeshPhysicalMaterial) applyFinish(m, hex, finish);
    else { m.color.set(hex); if (finish === 'matte') { m.roughness = 0.8; m.metalness = 0; } else if (finish === 'metallic') { m.roughness = 0.3; m.metalness = 0.8; } else { m.roughness = 0.2; m.metalness = 0.1; } m.needsUpdate = true; m.userData.hex = hex; m.userData.finish = finish; }
  }

  // ---------- accessories ----------
  function install(product, hex, { animate = true, focus = false } = {}) {
    if (!S.cur || !product?.model3d) return false;
    uninstall(product.id, false);
    const g = buildAccessory(product.model3d.build, S.cur.anchors, hex || product.variants?.[0]?.hex, product.model3d.params);
    if (!g) return false;
    g.userData.productId = product.id; g.userData.hides = product.hides || [];
    setEnvIntensity(g, S.envI ?? 1);
    S.cur.group.add(g);
    S.acc.set(product.id, { group: g, product, hex });
    for (const t of product.hides || []) (S.cur.tags[t] || []).forEach((o) => { o.visible = false; });
    if (S.mode === 'xray') xrayAccessory(g, true);
    if (animate && !reduced && gsap) {
      g.children.forEach((part, i) => {
        const to = part.position.clone();
        part.position.y += 0.22; part.scale.setScalar(0.001);
        gsap.to(part.position, { y: to.y, duration: 0.7, delay: i * 0.07, ease: 'back.out(1.4)' });
        gsap.to(part.scale, { x: 1, y: 1, z: 1, duration: 0.55, delay: i * 0.07, ease: 'power3.out' });
      });
    }
    if (focus) focusAnchor(product.model3d.anchor, product.zones?.[0]);
    if (S.mode === 'night') refreshNightRig();
    return true;
  }
  function uninstall(id, animate = true) {
    const e = S.acc.get(id); if (!e) return; S.acc.delete(id);
    const restore = () => {
      e.group.parent?.remove(e.group); dispose(e.group);
      for (const t of e.product.hides || []) {
        const still = [...S.acc.values()].some((x) => (x.product.hides || []).includes(t));
        if (!still) (S.cur?.tags[t] || []).forEach((o) => { o.visible = true; });
      }
      if (S.mode === 'night') refreshNightRig();
    };
    if (animate && !reduced && gsap) {
      e.group.children.forEach((part) => { gsap.to(part.position, { y: part.position.y + 0.2, duration: 0.35, ease: 'power2.in' }); gsap.to(part.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.35, ease: 'power2.in' }); });
      setTimeout(restore, 380);
    } else restore();
  }
  function setAccessoryVariant(id, hex) { const e = S.acc.get(id); if (!e) return; install(e.product, hex, { animate: false }); }
  function clearAccessories(animate = true) { [...S.acc.keys()].forEach((id) => uninstall(id, animate)); }

  // ---------- hotspots ----------
  const layer = document.getElementById('hotspot-layer');
  let hsEls = [];
  function buildHotspots() {
    layer.innerHTML = ''; hsEls = [];
    if (!S.cur) return;
    for (const z of ZONES[S.world]) {
      const a = S.cur.anchors[z.anchor]; if (!a) continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot'; b.dataset.zone = z.id;
      b.setAttribute('aria-label', 'Zona: ' + z.label);
      b.innerHTML = `<span class="hs-dot"></span><span class="hs-label">${z.label}</span>`;
      b.addEventListener('click', () => hooks.onZone?.(z.id));
      layer.appendChild(b); hsEls.push({ el: b, zone: z, anchor: a, kind: 'zone' });
    }
  }
  function anchorWorld(a) { return S.cur.group.localToWorld(a.p.clone()); }
  const ray = new THREE.Raycaster(); let occFrame = 0;
  function updateHotspots() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const show = active === 'studio' && S.hotspotsOn && S.mode !== 'pov' && !camBusy;
    occFrame = (occFrame + 1) % 8;
    for (const e of hsEls) {
      if (!show && e.kind === 'zone') { e.el.style.display = 'none'; continue; }
      const wp = anchorWorld(e.anchor); const p = wp.clone().project(camera);
      if (p.z > 1 || p.x < -1.1 || p.x > 1.1 || p.y < -1.1 || p.y > 1.1) { e.el.style.display = 'none'; continue; }
      e.el.style.display = '';
      e.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
      if (occFrame === 0 && e.kind === 'zone') {
        const dir = wp.clone().sub(camera.position); const dist = dir.length(); ray.set(camera.position, dir.normalize()); ray.far = dist - 0.05;
        const hit = ray.intersectObject(S.cur.group, true).find((i) => i.object.visible && i.object.material?.opacity !== 0);
        e.el.classList.toggle('occluded', !!hit);
      }
    }
  }
  function setActiveZone(zoneId) { hsEls.forEach((e) => e.el.classList.toggle('on', e.zone?.id === zoneId)); }

  // ---------- camera ----------
  let camBusy = false; let lastStudioCam = null;
  function vehicleFrame() { const s = S.cur?.size || V3(2, 1.2, 0.8); return { L: s.x, Hh: s.y, T: V3(0, s.y * 0.45, 0) }; }
  const VIEW_DIRS = { three: V3(0.78, 0.36, 1), front: V3(1, 0.12, 0.0001), rear: V3(-1, 0.18, 0.0001), left: V3(0.0001, 0.12, -1), right: V3(0.0001, 0.12, 1), top: V3(0.0001, 1, 0.0002) };
  function flyTo(pos, target, d = 1.1) {
    camBusy = true;
    return new Promise((res) => {
      if (!gsap || reduced) { camera.position.copy(pos); controls.target.copy(target); controls.update(); camBusy = false; return res(); }
      gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: d, ease: 'power3.inOut' });
      gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: d, ease: 'power3.inOut', onUpdate: () => controls.update(), onComplete: () => { camBusy = false; res(); } });
    });
  }
  let insets = { left: 0, right: 0, top: 0, bottom: 0 };
  function applyViewOffset() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (active === 'studio' && S.mode !== 'pov') camera.setViewOffset(w, h, -(insets.left - insets.right) / 2, -(insets.top - insets.bottom) / 2, w, h);
    else camera.clearViewOffset();
  }
  function fitDist(kind = 'three') {
    const { L, Hh } = vehicleFrame();
    const W = canvas.clientWidth || 1, Hc = canvas.clientHeight || 1;
    const w = Math.max(160, W - insets.left - insets.right), h = Math.max(160, Hc - insets.top - insets.bottom);
    const t2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const visH = t2 * (h / Hc); const visW = visH * (w / h);
    const span = kind === 'front' || kind === 'rear' ? Math.max(0.9, (S.cur?.size.z || 0.8) * 1.6) : kind === 'three' ? L * 0.95 : L * 1.12;
    return Math.max(span / visW, (Hh * 1.25) / visH) + (kind === 'three' ? L * 0.15 : 0);
  }
  function view(id) {
    if (S.mode === 'pov') setMode('normal');
    const { T } = vehicleFrame();
    if (id === 'detail') { const z = ZONES[S.world][0]; return focusZone(z.id); }
    const dir = VIEW_DIRS[id] || VIEW_DIRS.three; const dist = fitDist(id === 'top' || id === 'left' || id === 'right' ? 'side' : id);
    return flyTo(T.clone().addScaledVector(dir.clone().normalize(), dist), T);
  }
  function focusZone(zoneId) {
    const z = ZONES[S.world].find((x) => x.id === zoneId); if (!z || !S.cur) return;
    const a = S.cur.anchors[z.anchor]; if (!a) return;
    const wp = anchorWorld(a); setActiveZone(zoneId); pulseAt(wp);
    const k = S.world === 'bike' ? 0.85 : 1;
    return flyTo(wp.clone().add(V3(...z.cam).multiplyScalar(k)), wp, 1.0);
  }
  function focusAnchor(anchorName, zoneId) {
    if (zoneId) return focusZone(zoneId);
    const a = S.cur?.anchors[anchorName]; if (!a) return; const wp = anchorWorld(a);
    return flyTo(wp.clone().add(V3(0.8, 0.5, 1.1)), wp, 1.0);
  }
  function zoom(dir) {
    const off = camera.position.clone().sub(controls.target); const len = off.length();
    const nl = THREE.MathUtils.clamp(len * (dir > 0 ? 0.8 : 1.25), controls.minDistance, controls.maxDistance);
    return flyTo(controls.target.clone().add(off.setLength(nl)), controls.target.clone(), 0.45);
  }
  function resetCamera() { setActiveZone(null); return view('three'); }
  function setLimits() {
    const { L } = vehicleFrame(); controls.minDistance = Math.max(0.45, L * 0.28); controls.maxDistance = Math.max(L * 3.2, fitDist('side') * 1.6);
  }
  controls.addEventListener('change', () => {
    if (active !== 'studio' || !S.cur) return;
    const { L, Hh } = vehicleFrame(); const t = controls.target;
    t.x = THREE.MathUtils.clamp(t.x, -L / 2, L / 2); t.y = THREE.MathUtils.clamp(t.y, 0.08, Hh * 1.05); t.z = THREE.MathUtils.clamp(t.z, -0.7, 0.7);
    if (camera.position.y < 0.08) camera.position.y = 0.08;
  });

  // pulse ring
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  pulse.renderOrder = 10; studio.add(pulse);
  function pulseAt(wp) {
    pulse.position.copy(wp); pulse.material.color.set(S.world === 'bike' ? 0xe9a23b : 0xe5322d);
    if (!gsap) return; gsap.killTweensOf(pulse.scale); gsap.killTweensOf(pulse.material);
    pulse.scale.setScalar(0.4); pulse.material.opacity = 1;
    gsap.to(pulse.scale, { x: 2.4, y: 2.4, z: 2.4, duration: 1.2, ease: 'power2.out', repeat: 1 });
    gsap.to(pulse.material, { opacity: 0, duration: 1.2, ease: 'power2.in', repeat: 1 });
  }

  // ---------- modes ----------
  let povLook = { x: 0, y: 0 };
  function setMode(mode) {
    const prev = S.mode; if (prev === mode) return;
    if (prev === 'xray') exitXray();
    if (prev === 'night') exitNight();
    if (prev === 'pov') { controls.enabled = true; if (lastStudioCam) flyTo(lastStudioCam.pos, lastStudioCam.target, 0.9); }
    S.mode = mode;
    if (mode === 'xray') enterXray();
    if (mode === 'night') enterNight();
    applyViewOffset();
    if (mode === 'pov') {
      lastStudioCam = { pos: camera.position.clone(), target: controls.target.clone() };
      controls.enabled = false; controls.autoRotate = false;
      const eye = S.cur.group.localToWorld(S.cur.rider.eye.clone()); const look = S.cur.group.localToWorld(S.cur.rider.look.clone());
      povLook = { x: 0, y: 0 };
      flyTo(eye, look, 1.2);
    }
  }
  canvas.addEventListener('pointermove', (e) => {
    if (S.mode !== 'pov' || camBusy) return;
    const r = canvas.getBoundingClientRect(); povLook.x = ((e.clientX - r.left) / r.width - 0.5) * 2; povLook.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });

  // X-RAY
  const xrayMat = new THREE.MeshBasicMaterial({ color: 0x9fb4cc, wireframe: true, transparent: true, opacity: 0.16, depthWrite: false });
  const ghostMat = new THREE.MeshPhysicalMaterial({ color: 0x9fb4cc, transparent: true, opacity: 0.07, roughness: 0.2, depthWrite: false });
  function enterXray() {
    if (!S.cur) return; const swapped = [];
    S.cur.xrayParts.forEach((p) => p.traverse((o) => { if (o.isMesh && !o.userData.accessory) { swapped.push([o, o.material]); o.material = o.geometry.attributes.position.count > 400 ? xrayMat : ghostMat; } }));
    S.xray = { swapped, markers: [] };
    S.acc.forEach((e) => xrayAccessory(e.group, true));
    for (const [n, a] of Object.entries(S.cur.anchors)) {
      if (n.startsWith('hs_') || !ANCHOR_LABELS[n]) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: S.world === 'bike' ? 0xe9a23b : 0xe5322d, depthTest: false }));
      m.renderOrder = 5; m.position.copy(a.p); S.cur.group.add(m); S.xray.markers.push(m);
      const el = document.createElement('span'); el.className = 'anchor-tag'; el.textContent = ANCHOR_LABELS[n]; layer.appendChild(el);
      hsEls.push({ el, anchor: a, kind: 'anchor' });
    }
  }
  function xrayAccessory(g, on) { g.traverse((o) => { if (o.isMesh && o.material && 'emissive' in o.material) { if (on) { o.userData.prevEmissive = o.material.emissive.getHex(); o.material.emissive.set(S.world === 'bike' ? 0x7a4e10 : 0x6a1210); } else if (o.userData.prevEmissive !== undefined) o.material.emissive.setHex(o.userData.prevEmissive); } }); }
  function exitXray() {
    if (!S.xray) return;
    S.xray.swapped.forEach(([o, m]) => { o.material = m; });
    S.xray.markers.forEach((m) => { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); });
    hsEls = hsEls.filter((e) => { if (e.kind === 'anchor') { e.el.remove(); return false; } return true; });
    S.acc.forEach((e) => xrayAccessory(e.group, false));
    S.xray = null; setExplode(0);
  }
  function setExplode(v) {
    S.explode = v; if (!S.cur) return;
    S.cur.explode.forEach((e) => { e.obj.position.copy(e.base).addScaledVector(e.dir, v); });
    S.acc.forEach((e) => { e.group.position.y = v * 0.25; });
  }

  // NIGHT LAB
  let envBeforeNight = 'studio';
  function beamMesh(color, len, radius, power) {
    const geo = new THREE.ConeGeometry(radius, len, 40, 1, true); geo.translate(0, -len / 2, 0);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(color) }, uPower: { value: power }, uLen: { value: len } },
      vertexShader: 'varying float vA; varying vec3 vN; varying vec3 vV; uniform float uLen; void main(){ vA = -position.y / uLen; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uPower; void main(){ float edge = pow(abs(dot(vN, vV)), 2.0); float a = pow(1.0 - clamp(vA,0.0,1.0), 1.6) * edge * 0.22 * uPower; gl_FragColor = vec4(uColor * a, a); }',
    });
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; return m;
  }
  function enterNight() { envBeforeNight = S.envId; setEnv(S.night.day ? 'circuit' : 'night'); refreshNightRig(); }
  function exitNight() { clearNightRig(); setEnv(envBeforeNight); }
  function clearNightRig() {
    if (!S.nightRig) return;
    S.nightRig.forEach((o) => { o.parent?.remove(o); if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } if (o.isSpotLight) o.dispose?.(); });
    S.nightRig = null;
  }
  function refreshNightRig() {
    clearNightRig(); if (!S.cur || S.mode !== 'night') return; const rig = []; const N = S.night;
    const addLight = (posLocal, dirLocal, type, power) => {
      const on = type === 'tail' || type === 'rear' ? N.tail : type === 'aux' ? N.aux : N.head; if (!on) return;
      const color = type === 'tail' || type === 'rear' ? 0xff2020 : type === 'aux' ? 0xfff2d6 : 0xeef4ff;
      const wp = S.cur.group.localToWorld(posLocal.clone()); const dir = dirLocal.clone().normalize(); const k = N.intensity * power;
      if (type === 'tail' || type === 'rear') {
        const pl = new THREE.PointLight(color, 1.5 * k, 2.2, 2); pl.position.copy(wp).addScaledVector(dir, 0.05); studio.add(pl); rig.push(pl); return;
      }
      const sp = new THREE.SpotLight(color, 140 * k, 22, type === 'aux' ? 0.32 : 0.42, 0.55, 1.3);
      sp.position.copy(wp); sp.target.position.copy(wp.clone().addScaledVector(dir, 6)); studio.add(sp, sp.target); rig.push(sp, sp.target);
      const beam = beamMesh(color, 7, type === 'aux' ? 1.6 : 2.4, k * (type === 'aux' ? 0.8 : 1)); beam.position.copy(wp); beam.quaternion.setFromUnitVectors(V3(0, -1, 0), dir); studio.add(beam); rig.push(beam);
    };
    (S.cur.stockLights || []).forEach((l) => addLight(l.pos, l.dir, l.type, 1));
    S.acc.forEach((e) => e.group.traverse((o) => { if (o.userData.light) { const L = o.userData.light; const local = S.cur.group.worldToLocal(o.getWorldPosition(V3())); addLight(local, L.dir, L.type, L.power); } }));
    S.nightRig = rig;
  }
  function setNight(opts) {
    Object.assign(S.night, opts);
    if (S.mode === 'night') { if ('day' in opts) setEnv(S.night.day ? 'circuit' : 'night'); refreshNightRig(); }
  }
  function nightLightsSummary() {
    const out = { stockHead: (S.cur?.stockLights || []).some((l) => l.type === 'head'), stockTail: (S.cur?.stockLights || []).some((l) => l.type === 'tail'), front: 0, rear: 0, aux: 0 };
    S.acc.forEach((e) => e.group.traverse((o) => { if (o.userData.light) out[o.userData.light.type] = (out[o.userData.light.type] || 0) + 1; }));
    return out;
  }

  // ---------- captures ----------
  function renderOnce() { renderer.render(active === 'home' ? home : studio, camera); }
  function snapshot(w = 480, h = 270, q = 0.72) {
    renderOnce();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const sw = canvas.width, sh = canvas.height; const ar = w / h; let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; }
    g.drawImage(canvas, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h);
    return c.toDataURL('image/jpeg', q);
  }
  function captureBeforeAfter() {
    if (!S.cur) return null;
    const after = snapshot(1280, 800, 0.86);
    const saved = {}; for (const z of Object.keys(S.cur.paints)) { const m = S.cur.paints[z]; saved[z] = [m.userData.hex, m.userData.finish]; }
    const def = S.def; const hidden = [];
    S.acc.forEach((e) => { e.group.visible = false; });
    Object.values(S.cur.tags).flat().forEach((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    if (def && !S.cur.approximate) for (const z of Object.keys(S.cur.paints)) applyPaint(z, def.defaults[z], def.finishes[z]);
    const before = snapshot(1280, 800, 0.86);
    S.acc.forEach((e) => { e.group.visible = true; }); hidden.forEach((o) => { o.visible = false; });
    for (const z of Object.keys(saved)) applyPaint(z, saved[z][0], saved[z][1]);
    renderOnce();
    return { before, after };
  }

  // ---------- thumbnails (separate small renderer) ----------
  let thumbR = null; const thumbCache = new Map();
  async function thumbnails(products, onEach) {
    try {
      if (!thumbR) {
        const c = document.createElement('canvas'); c.width = 320; c.height = 240;
        thumbR = { r: new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), c };
        thumbR.r.outputColorSpace = THREE.SRGBColorSpace; thumbR.r.toneMapping = THREE.ACESFilmicToneMapping; thumbR.r.setSize(320, 240, false);
        thumbR.scene = new THREE.Scene(); thumbR.scene.environment = pmrem.fromScene(new RoomEnvironment(thumbR.r), 0.04).texture;
        thumbR.r.toneMappingExposure = 1.35;
        const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(2, 3, 2);
        const rim = new THREE.DirectionalLight(0xcfe0ff, 2.2); rim.position.set(-2, 1.5, -2.5);
        thumbR.scene.add(k, rim, new THREE.HemisphereLight(0xffffff, 0x333333, 1.1));
        thumbR.cam = new THREE.PerspectiveCamera(30, 4 / 3, 0.01, 50);
        thumbR.refs = {};
      }
      const T = thumbR;
      for (const p of products) {
        if (!p.model3d || thumbCache.has(p.id)) { if (thumbCache.has(p.id)) onEach?.(p.id, thumbCache.get(p.id)); continue; }
        const refId = p.compat.includes('moto-adv') && !p.compat.includes('moto-sport') ? 'moto-adv' : p.compat[0];
        if (!T.refs[refId]) T.refs[refId] = buildVehicle(vehicleById(refId));
        const g = buildAccessory(p.model3d.build, T.refs[refId].anchors, p.variants?.[0]?.hex, p.model3d.params);
        if (!g) continue;
        T.scene.add(g);
        const box = new THREE.Box3().setFromObject(g); const c = box.getCenter(V3()); const sz = box.getSize(V3()).length();
        const shots = [];
        for (const dir of [V3(0.9, 0.55, 1), V3(-1, 0.4, 0.6), V3(0.2, 1, 0.9)]) {
          T.cam.position.copy(c).addScaledVector(dir.normalize(), sz * 1.55); T.cam.lookAt(c);
          T.r.render(T.scene, T.cam); shots.push(T.c.toDataURL('image/png'));
        }
        T.scene.remove(g); dispose(g);
        thumbCache.set(p.id, shots); onEach?.(p.id, shots);
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch (e) { console.warn('Miniaturas 3D no disponibles', e); }
    return thumbCache;
  }

  // ---------- GLB import (from user's computer) ----------
  async function importGLB(file) {
    const buf = await file.arrayBuffer();
    const g = await new Promise((res, rej) => gltf.parse(buf, '', res, rej));
    const def = S.def || vehicleById(S.world === 'bike' ? 'bike-mtb' : 'moto-sport');
    clearAccessories(false);
    if (S.cur) { stage.remove(S.cur.group); dispose(S.cur.group); }
    const v = wrapImported(g.scene, S.world, def); v.provisional = false; v.imported = file.name;
    stage.add(v.group); S.cur = v; S.imported = file.name;
    setEnvIntensity(studio, S.envI ?? 1); contact.scale.set(v.size.x * 0.62, 1, Math.max(0.3, v.size.z * 0.9));
    buildHotspots(); setLimits(); view('three');
    return { name: file.name, materials: v.materials.map((m, i) => ({ index: i, name: m.name || `Material ${i + 1}` })) };
  }
  function setImportedPaintTarget(index) {
    if (!S.cur?.approximate) return; const m = S.cur.materials[index]; if (!m) return;
    S.cur.paints.primary = ensurePhysical(m);
  }

  // ============================================================
  // TRANSITION (home → studio)
  // ============================================================
  function transition(world, { instant = false } = {}) {
    return new Promise((resolve) => {
      const v = H.vehicles[world]; const veil = document.getElementById('veil'); const label = document.getElementById('veil-label');
      label.textContent = world === 'bike' ? 'BIKE STUDIO' : 'MOTO STUDIO';
      if (instant || reduced || !gsap || !v) {
        if (gsap) gsap.fromTo(veil, { opacity: 1 }, { opacity: 0, duration: 0.35, delay: 0.05 }); resolve(); return;
      }
      const curve = H.lanes[world].curve; const start = v.group.position.clone();
      // parameter on curve nearest to the vehicle start
      let t0 = 0, best = 1e9; for (let i = 0; i <= 200; i++) { const t = i / 200; const d = curve.getPointAt(t).distanceTo(start); if (d < best) { best = d; t0 = t; } }
      const state = { t: t0, prevPos: start.clone() };
      const camState = { k: 0 };
      const camFrom = camera.position.clone(); const tgtFrom = homeCam.target.clone();
      const other = world === 'bike' ? 'moto' : 'bike';
      const tl = gsap.timeline({ onComplete: resolve });
      H.transitioning = true;
      tl.to(H.spots[other], { intensity: 0, duration: 0.6 }, 0);
      tl.to(H.lanes[world].glow.material, { opacity: 0.85, duration: 0.5 }, 0);
      tl.to(state, {
        t: Math.min(1, t0 + 0.42), duration: 2.1, ease: 'power2.in',
        onUpdate: () => {
          const p = curve.getPointAt(state.t); const tg = curve.getTangentAt(state.t);
          const dist = p.distanceTo(state.prevPos); state.prevPos.copy(p);
          v.group.position.set(p.x, 0, p.z);
          v.group.rotation.y = Math.atan2(-tg.z, tg.x);
          v.wheels.forEach((w) => { w.spin.rotation.z -= dist / w.R; });
        },
      }, 0.15);
      tl.to(camState, {
        k: 1, duration: 2.0, ease: 'power2.inOut',
        onUpdate: () => {
          const vp = v.group.position; const k = camState.k;
          const side = world === 'bike' ? 1 : -1;
          const chase = V3(vp.x + side * 2.2, 1.05, vp.z - 3.6);
          camera.position.lerpVectors(camFrom, chase, k);
          const look = tgtFrom.clone().lerp(V3(vp.x, 0.6, vp.z), Math.min(1, k * 1.4));
          camera.lookAt(look); homeCam.target.copy(look);
        },
      }, 0.1);
      tl.to(veil, { opacity: 1, duration: 0.45, ease: 'power2.in' }, 1.75);
      tl.add(() => resolve(), 2.25);
    });
  }
  function resetHomeVehicles() {
    for (const [world, s] of [['bike', 1], ['moto', -1]]) {
      const v = H.vehicles[world]; if (!v) continue;
      v.group.position.set(s * 1.8, 0, 0); v.group.rotation.set(0, Math.PI / 2 - s * 0.44, 0);
      H.spots[world].intensity = 40; H.lanes[world].glow.material.opacity = 0;
    }
    homeCam.pos.copy(HOME_CAM.pos); homeCam.target.copy(HOME_CAM.target); camera.position.copy(HOME_CAM.pos);
    H.transitioning = false;
  }

  async function enterStudio(world, def, config, { fromTransition = false } = {}) {
    active = 'studio';
    const info = await loadVehicle(def, config);
    setLimits(); controls.enabled = S.mode !== 'pov';
    const { L, T } = vehicleFrame(); applyViewOffset();
    const final = T.clone().addScaledVector(VIEW_DIRS.three.clone().normalize(), fitDist('three'));
    if (fromTransition && !reduced && gsap) {
      camera.position.copy(T.clone().add(V3(L * 0.55, 0.12, L * 0.42))); controls.target.copy(T); controls.update();
      const veil = document.getElementById('veil');
      gsap.to(veil, { opacity: 0, duration: 0.7, ease: 'power2.out' });
      await flyTo(final, T, 1.15);
    } else { camera.position.copy(final); controls.target.copy(T); controls.update(); }
    return info;
  }

  function showHome() {
    active = 'home'; controls.enabled = false; layer.innerHTML = ''; hsEls = []; camera.clearViewOffset();
    if (S.mode !== 'normal') setMode('normal');
    resetHomeVehicles();
  }

  // ---------- home hover / pick ----------
  const pointer = new THREE.Vector2(); let pointerIn = false; let lastFocus = null;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect(); pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); pointerIn = true;
  });
  canvas.addEventListener('pointerleave', () => { pointerIn = false; });
  canvas.addEventListener('click', (e) => {
    if (active !== 'home' || H.transitioning) return;
    const w = pickHome(e); if (!w) return;
    if (e.pointerType === 'touch' && H.focus !== w) { setHomeFocus(w); hooks.onHomeFocus?.(w); return; }
    hooks.onHomeSelect?.(w);
  });
  function pickHome(e) {
    const r = canvas.getBoundingClientRect(); const p = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(p, camera); ray.far = 100;
    const hits = ray.intersectObjects(Object.values(H.hitBoxes || {}), false); return hits[0]?.object.userData.world || null;
  }
  let forcedFocus = null;
  function setHomeFocus(w) { forcedFocus = w; }

  // ============================================================
  // LOOP
  // ============================================================
  const clock = new THREE.Clock(); let running = true; let frameAcc = 0, frameN = 0;
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 48 : 34; camera.updateProjectionMatrix(); applyViewOffset();
  }
  window.addEventListener('resize', resize); resize();
  function tick() {
    if (!running) return;
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;
    // adaptive resolution
    frameAcc += dt; frameN++;
    if (frameAcc > 2) { const avg = frameAcc / frameN; if (avg > 0.028 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); } else if (avg < 0.014 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr + 0.25); renderer.setPixelRatio(dpr); resize(); } frameAcc = 0; frameN = 0; }

    if (active === 'home') {
      if (!H.transitioning) {
        let focus = forcedFocus;
        if (!focus && pointerIn) { ray.setFromCamera(pointer, camera); ray.far = 100; const hit = ray.intersectObjects(Object.values(H.hitBoxes || {}), false)[0]; focus = hit?.object.userData.world || null; }
        if (focus !== lastFocus) { lastFocus = focus; H.focus = focus; hooks.onHomeFocus?.(focus); canvas.style.cursor = focus ? 'pointer' : ''; }
        for (const w of ['bike', 'moto']) {
          const goal = focus === w ? 1 : 0; H.focusT[w] += (goal - H.focusT[w]) * Math.min(1, dt * 4);
          const dim = focus && focus !== w ? 1 : 0;
          H.spots[w].intensity = 40 + H.focusT[w] * 90 - dim * 28;
          H.lanes[w].glow.material.opacity = H.focusT[w] * 0.55;
        }
        const fx = (H.focusT.bike - H.focusT.moto) * 1.1;
        const drift = reduced ? 0 : 1;
        const portrait = camera.aspect < 0.8 ? 1 : 0;
        homeCam.pos.set(HOME_CAM.pos.x + fx + Math.sin(t * 0.13) * 0.35 * drift, HOME_CAM.pos.y + portrait * 0.7 + Math.sin(t * 0.09) * 0.06 * drift, HOME_CAM.pos.z - portrait * 5.2 + Math.max(H.focusT.bike, H.focusT.moto) * 1.1);
        const tg = HOME_CAM.target.clone().add(V3(fx * 1.2, 0, 0));
        camera.position.lerp(homeCam.pos, Math.min(1, dt * 3)); homeCam.target.lerp(tg, Math.min(1, dt * 3)); camera.lookAt(homeCam.target);
      }
      if (H.dust && !reduced) { const a = H.dust.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i) + dt * 0.15; if (x > 8) x = -8; a.setX(i, x); a.setY(i, a.getY(i) + Math.sin(t + i) * 0.0008); } a.needsUpdate = true; }
      renderer.render(home, camera);
    } else {
      if (S.mode === 'pov' && !camBusy && S.cur) {
        const eye = S.cur.group.localToWorld(S.cur.rider.eye.clone()); const look = S.cur.group.localToWorld(S.cur.rider.look.clone());
        const fwd = look.clone().sub(eye); const yaw = -povLook.x * 0.5, pitch = -povLook.y * 0.25;
        fwd.applyAxisAngle(V3(0, 1, 0), yaw); fwd.y += pitch * fwd.length() * 0.5;
        camera.position.copy(eye); camera.lookAt(eye.clone().add(fwd));
      } else controls.update();
      if (pulse.material.opacity > 0) pulse.quaternion.copy(camera.quaternion);
      updateHotspots();
      renderer.render(studio, camera);
    }
  }
  tick();

  function dispose(obj) {
    obj.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!m.userData?.shared) m.dispose(); });
    });
  }

  // initial home vehicles
  hooks.onProgress?.(0.6);
  return {
    renderer, camera,
    async setHomeVehicles(configs) {
      placeHomeVehicle('bike', vehicleById(configs.bike.vehicleId) || vehicleById('bike-mtb'), configs.bike);
      placeHomeVehicle('moto', vehicleById(configs.moto.vehicleId) || vehicleById('moto-sport'), configs.moto);
    },
    showHome, transition, enterStudio, setHomeFocus,
    loadVehicle: async (def, config) => { const r = await loadVehicle(def, config); setLimits(); return r; },
    applyPaint, install, uninstall, setAccessoryVariant, clearAccessories, installedIds: () => [...S.acc.keys()],
    setEnvironment: (id) => { if (S.mode === 'night') { envBeforeNight = id; return; } setEnv(id); },
    view, zoom, resetCamera, focusZone, setActiveZone,
    setAutoRotate: (b) => { controls.autoRotate = b; controls.autoRotateSpeed = 1.2; },
    setHotspotsVisible: (b) => { S.hotspotsOn = b; },
    setMode, getMode: () => S.mode, setNight, getNight: () => ({ ...S.night }), nightLightsSummary, setExplode,
    captureBeforeAfter, snapshot, thumbnails, importGLB, setImportedPaintTarget,
    info: () => ({ provisional: !!S.cur?.provisional, approximate: !!S.cur?.approximate, imported: S.imported, world: S.world, vehicleId: S.def?.id }),
    setReducedMotion: (b) => { reduced = b; },
    setInsets: (v) => { insets = { ...insets, ...v }; applyViewOffset(); setLimits(); },
    pause: () => { running = false; }, resume: () => { if (!running) { running = true; clock.getDelta(); tick(); } },
  };
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
