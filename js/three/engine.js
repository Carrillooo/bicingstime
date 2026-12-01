// ============================================================
// MOTOR 3D — paseo marítimo (portada), entrada a la tienda RIDE STUDIO,
// configurador con la bici GLB, accesorios MOMO GLB, hotspots, modos y miniaturas.
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createEnvironments } from './environments.js';
import { createBeach, SHOP } from './beach.js';
import { vehicleById, ZONES } from '../data/vehicles.js';

const gsap = window.gsap;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ANCHOR_LABELS = {
  hs_bar: 'Manillar · luces, bolsa, cinta', hs_saddle: 'Sillín · funda, bolsa', hs_frame: 'Tubo superior · bolsas',
  hs_front: 'Frontal', hs_rear: 'Tija · luz trasera', hs_wheel: 'Rueda delantera', hs_bb: 'Pedalier',
};

export async function createEngine(canvas, hooks = {}) {
  let active = 'home';
  const isMobile = matchMedia('(max-width: 760px)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const maxDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2); let dpr = maxDpr;
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 900);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enabled = false;
  controls.maxPolarAngle = Math.PI / 2 - 0.04; controls.minPolarAngle = 0.05; controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.8;
  controls.listenToKeyEvents(window);
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- GLB loading (cached) ----------
  const gltf = new GLTFLoader(); const glbCache = new Map();
  // En el artifact de Claude los .glb se publican como «.glb.wasm» (tipo servido); en Vercel/GitHub se usa el .glb normal.
  function loadGLB(url) {
    if (!glbCache.has(url)) glbCache.set(url, gltf.loadAsync(url).catch(() => gltf.loadAsync(url + '.wasm')));
    return glbCache.get(url);
  }

  // ---------- bike paint (hue replacement of the baked blue paint) ----------
  function makePaintable(mat) {
    const u = { uPaint: { value: new THREE.Color('#2E64C6') }, uOn: { value: 0 }, uRough: { value: 0.35 }, uMetal: { value: 0.1 } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = 'uniform vec3 uPaint; uniform float uOn; uniform float uRough; uniform float uMetal;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          vec3 pc = diffuseColor.rgb; float pmx = max(pc.r, max(pc.g, pc.b)); float pmn = min(pc.r, min(pc.g, pc.b));
          float psat = pmx > 0.0 ? (pmx - pmn) / pmx : 0.0;
          float paintMask = smoothstep(0.35, 0.6, psat) * smoothstep(0.0, 0.06, pc.b - max(pc.r, pc.g));
          vec3 ptint = uPaint * clamp(pmx / 0.42, 0.0, 1.5);
          diffuseColor.rgb = mix(pc, ptint, paintMask * uOn);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, uRough, paintMask * uOn);`)
        .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
          metalnessFactor = mix(metalnessFactor, uMetal, paintMask * uOn);`);
    };
    mat.customProgramCacheKey = () => 'ridepaint';
    const FIN = { gloss: [0.22, 0.05], matte: [0.82, 0.0], metallic: [0.3, 0.65], carbon: [0.3, 0.3] };
    return {
      isHue: true, userData: { hex: '#2E64C6', finish: 'gloss' },
      set(hex, finish, def) {
        u.uPaint.value.set(hex); const f = FIN[finish] || FIN.gloss; u.uRough.value = f[0]; u.uMetal.value = f[1];
        u.uOn.value = (def && hex.toLowerCase() === def.defaults.primary.toLowerCase() && finish === def.finishes.primary) ? 0 : 1;
        this.userData.hex = hex; this.userData.finish = finish;
      },
    };
  }

  async function buildBike(def) {
    const g = await loadGLB(def.glb);
    const root = g.scene.clone(true);
    const paintMats = new Map();
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      const m = o.material; if (!paintMats.has(m)) { const c = m.clone(); paintMats.set(m, c); }
      o.material = paintMats.get(m);
    });
    const paint = { set: () => {} }; const ctrls = [];
    paintMats.forEach((m) => ctrls.push(makePaintable(m)));
    Object.assign(paint, { isHue: true, userData: ctrls[0].userData, set: (h, f) => ctrls.forEach((c) => c.set(h, f, def)) });
    const group = new THREE.Group(); group.add(root); group.name = def.id;
    const wheels = []; for (const [name] of Object.entries(def.wheels)) { const n = root.getObjectByName(name); if (n) wheels.push({ spin: n, R: def.wheelR }); }
    const anchors = {}; for (const [k, p] of Object.entries(def.anchors)) anchors[k] = { p: V3(...p) };
    const box = new THREE.Box3().setFromObject(group);
    const steer = root.getObjectByName('Steer'), wf = root.getObjectByName('WheelF'), wr = root.getObjectByName('WheelR');
    const explode = [steer && { obj: steer, dir: V3(0.3, 0.08, 0) }, wf && { obj: wf, dir: V3(0.55, 0, 0) }, wr && { obj: wr, dir: V3(-0.5, 0, 0) }].filter(Boolean);
    explode.forEach((e) => { e.base = e.obj.position.clone(); });
    return {
      group, size: box.getSize(V3()), center: box.getCenter(V3()), paints: { primary: paint }, tags: {}, anchors, wheels, explode,
      stockLights: [], rider: { eye: V3(...def.rider.eye), look: V3(...def.rider.look) },
      xrayParts: [root.getObjectByName('Frame'), steer].filter(Boolean), provisional: false, def,
    };
  }
  function paintVehicle(v, config, def) {
    if (!config) return; const p = v.paints.primary;
    const hex = config.colors?.primary || def.defaults.primary, fin = config.finishes?.primary || def.finishes.primary;
    p.set(hex, fin, def);
  }

  // ============================================================
  // HOME — paseo marítimo
  // ============================================================
  const beach = createBeach(envTex);
  const home = beach.scene;
  const H = { bike: null, state: 'idle', u: 0, arrived: false, tl: null };
  const homeCam = { pos: V3(-30, 3.2, 9), look: V3(-24, 0.8, -3) };

  function placeOnRoute(curve, u, bike) {
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    bike.group.position.set(p.x, 0, p.z); bike.group.rotation.y = Math.atan2(-t.z, t.x);
  }
  function spinWheels(bike, dist) { bike.wheels.forEach((w) => { w.spin.rotation.z -= dist / w.R; }); }

  async function setHomeVehicles(configs) {
    const def = vehicleById(configs.bike.vehicleId) || vehicleById('bike-city');
    if (H.bike) { home.remove(H.bike.group); }
    H.bike = await buildBike(def); paintVehicle(H.bike, configs.bike, def);
    for (const a of configs.bike.accessories || []) { const p = hooks.productById?.(a.id); if (p?.model3d?.glb) await attachAccessory(H.bike, p, false); }
    home.add(H.bike.group);
    placeOnRoute(beach.route, 0, H.bike);
  }

  function rideCam(u) {
    // establishing → tracking alongside → in front of the shop
    const b = H.bike.group.position;
    if (u < 0.72) {
      const k = THREE.MathUtils.smoothstep(u, 0, 0.18);
      const side = V3(b.x + 1.6, 1.25, 3.4); const est = V3(b.x - 7, 3.2, 8.5);
      homeCam.pos.copy(est.lerp(side, k)); homeCam.look.set(b.x + 0.8, 0.8, b.z);
    } else {
      const k = THREE.MathUtils.smoothstep(u, 0.72, 1);
      const shopView = V3(SHOP.x + 5.5, 1.6, 11.5);
      homeCam.pos.copy(V3(b.x + 1.6, 1.25, 3.4).lerp(shopView, k));
      homeCam.look.copy(V3(b.x + 0.8, 0.8, b.z).lerp(V3(SHOP.x - 0.6, 2.4, SHOP.doorZ - 2), k));
    }
  }

  function startRide() {
    if (!H.bike) return;
    H.tl?.kill(); H.arrived = false; H.state = 'ride';
    beach.doors.forEach((d) => { d.position.x = d.userData.closedX; });
    if (reduced || !gsap) { H.u = 1; placeOnRoute(beach.route, 1, H.bike); rideCam(1); arrive(); return; }
    const st = { u: 0 }; let prev = beach.route.getPointAt(0);
    H.tl = gsap.to(st, {
      u: 1, duration: 9, ease: 'power1.inOut',
      onUpdate: () => {
        H.u = st.u; placeOnRoute(beach.route, st.u, H.bike);
        const p = H.bike.group.position; spinWheels(H.bike, p.distanceTo(prev)); prev = p.clone();
        rideCam(st.u);
      },
      onComplete: arrive,
    });
  }
  function skipRide() { if (H.state !== 'ride') return; H.tl?.kill(); H.u = 1; placeOnRoute(beach.route, 1, H.bike); rideCam(1); arrive(); }
  function arrive() { H.state = 'arrived'; H.arrived = true; hooks.onArrive?.(); }

  function enterShop() {
    return new Promise((resolve) => {
      const veil = document.getElementById('veil'); document.getElementById('veil-label').textContent = 'RIDE STUDIO';
      if (H.state === 'ride') skipRide();
      if (reduced || !gsap || !H.bike) { gsap?.fromTo(veil, { opacity: 1 }, { opacity: 0, duration: 0.35, delay: 0.05 }); resolve(); return; }
      H.state = 'enter';
      const tl = gsap.timeline({ onComplete: resolve });
      beach.doors.forEach((d) => tl.to(d.position, { x: d.userData.openX, duration: 0.9, ease: 'power2.inOut' }, 0));
      const st = { u: 0 }; let prev = beach.inside.getPointAt(0);
      tl.to(st, {
        u: 1, duration: 2.2, ease: 'power2.in',
        onUpdate: () => { placeOnRoute(beach.inside, st.u, H.bike); const p = H.bike.group.position; spinWheels(H.bike, p.distanceTo(prev)); prev = p.clone(); },
      }, 0.5);
      const from = homeCam.pos.clone(), fromLook = homeCam.look.clone(); const cam = { k: 0 };
      tl.to(cam, {
        k: 1, duration: 2.5, ease: 'power2.inOut',
        onUpdate: () => {
          const b = H.bike.group.position;
          homeCam.pos.copy(from.clone().lerp(V3(SHOP.x + 0.15, 1.45, b.z + 2.6), cam.k));
          homeCam.look.copy(fromLook.clone().lerp(V3(b.x, 0.9, b.z - 2), cam.k));
        },
      }, 0.3);
      tl.to(veil, { opacity: 1, duration: 0.5, ease: 'power2.in' }, 2.3);
    });
  }

  function showHome(configsChanged) {
    active = 'home'; controls.enabled = false; layer.innerHTML = ''; hsEls = []; camera.clearViewOffset();
    if (S.mode !== 'normal') setMode('normal');
    if (H.bike) { placeOnRoute(beach.route, 0, H.bike); }
    startRide();
  }

  // ============================================================
  // STUDIO
  // ============================================================
  const studio = new THREE.Scene(); studio.environment = envTex;
  const envs = createEnvironments(studio);
  const S = { cur: null, def: null, world: 'bike', acc: new Map(), envId: 'shop', mode: 'normal', hotspotsOn: true, night: { day: false, head: true, tail: true, aux: true, intensity: 1 }, nightRig: null, xray: null, imported: null, envI: 1 };
  const stage = new THREE.Group(); studio.add(stage);
  const contact = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  contact.position.y = 0.004; contact.scale.set(1.3, 1, 0.35); studio.add(contact);

  function setEnvIntensity(scene, v) { scene.traverse((o) => { if (o.isMesh && o.material && 'envMapIntensity' in o.material) o.material.envMapIntensity = v; }); }
  function setEnv(id) {
    S.envId = id; const p = envs.set(id); renderer.toneMappingExposure = p.exposure; S.envI = p.envI;
    setEnvIntensity(studio, p.envI);
    contact.material.opacity = ['studio', 'garage', 'shop'].includes(id) ? 0.42 : 0.25;
    if (S.mode === 'night') refreshNightRig();
  }
  setEnv('shop');

  async function loadVehicle(def, config) {
    clearAccessories(false);
    if (S.cur) { stage.remove(S.cur.group); }
    S.def = def; S.imported = null;
    const v = await buildBike(def);
    paintVehicle(v, config, def);
    v.group.position.x = -v.center.x;
    stage.add(v.group); S.cur = v;
    setEnvIntensity(studio, S.envI);
    contact.scale.set(v.size.x * 0.62, 1, 0.3);
    buildHotspots();
    for (const a of config?.accessories || []) { const p = hooks.productById?.(a.id); if (p?.model3d) await install(p, null, { animate: false }); }
    if (S.mode === 'xray') enterXray(); if (S.mode === 'night') refreshNightRig();
    return { provisional: false, name: def.name };
  }

  // ---------- accessories (GLB, modelled on the bike in Blender) ----------
  async function attachAccessory(v, product, animate) {
    const g = await loadGLB(product.model3d.glb);
    const acc = g.scene.clone(true); acc.name = 'acc:' + product.id;
    acc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.accessory = true; if (o.material?.transparent) o.castShadow = false; } });
    v.group.children[0].add(acc);
    if (animate && !reduced && gsap) {
      acc.position.y = 0.28; gsap.to(acc.position, { y: 0, duration: 0.75, ease: 'back.out(1.5)' });
      acc.traverse((o) => { if (o.isMesh && o.position.lengthSq() > 0.0004) { const s = o.scale.clone(); o.scale.setScalar(0.001); gsap.to(o.scale, { x: s.x, y: s.y, z: s.z, duration: 0.6, delay: Math.random() * 0.2, ease: 'power3.out' }); } });
    }
    return acc;
  }
  async function install(product, hex, { animate = true, focus = false } = {}) {
    if (!S.cur || !product?.model3d?.glb) return false;
    uninstall(product.id, false);
    const token = Symbol(); S.acc.set(product.id, { group: null, product, token });
    const acc = await attachAccessory(S.cur, product, animate);
    const e = S.acc.get(product.id);
    if (!e || e.token !== token) { acc.parent?.remove(acc); return false; }
    e.group = acc; setEnvIntensity(acc, S.envI);
    if (S.mode === 'xray') xrayAccessory(acc, true);
    if (focus) { const z = product.zones?.[0]; if (z) focusZone(z); }
    if (S.mode === 'night') refreshNightRig();
    return true;
  }
  function uninstall(id, animate = true) {
    const e = S.acc.get(id); if (!e) return; S.acc.delete(id);
    const g = e.group; if (!g) return;
    const done = () => { g.parent?.remove(g); if (S.mode === 'night') refreshNightRig(); };
    if (animate && !reduced && gsap) gsap.to(g.position, { y: 0.3, duration: 0.35, ease: 'power2.in', onComplete: done }); else done();
  }
  function clearAccessories(animate = true) { [...S.acc.keys()].forEach((id) => uninstall(id, animate)); }

  // ---------- hotspots ----------
  const layer = document.getElementById('hotspot-layer');
  let hsEls = [];
  function buildHotspots() {
    layer.innerHTML = ''; hsEls = []; if (!S.cur) return;
    for (const z of ZONES.bike) {
      const a = S.cur.anchors[z.anchor]; if (!a) continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hotspot'; b.dataset.zone = z.id;
      b.setAttribute('aria-label', 'Zona: ' + z.label); b.innerHTML = `<span class="hs-dot"></span><span class="hs-label">${z.label}</span>`;
      b.addEventListener('click', () => hooks.onZone?.(z.id)); layer.appendChild(b); hsEls.push({ el: b, zone: z, anchor: a, kind: 'zone' });
    }
  }
  function anchorWorld(a) { return S.cur.group.localToWorld(a.p.clone()); }
  const ray = new THREE.Raycaster(); let occFrame = 0;
  function updateHotspots() {
    const w = canvas.clientWidth, h = canvas.clientHeight; const show = active === 'studio' && S.hotspotsOn && S.mode !== 'pov' && !camBusy;
    occFrame = (occFrame + 1) % 8;
    for (const e of hsEls) {
      if (!show && e.kind === 'zone') { e.el.style.display = 'none'; continue; }
      const wp = anchorWorld(e.anchor); const p = wp.clone().project(camera);
      if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) { e.el.style.display = 'none'; continue; }
      e.el.style.display = ''; e.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * w}px, ${(-p.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
      if (occFrame === 0 && e.kind === 'zone') {
        const dir = wp.clone().sub(camera.position); const dist = dir.length(); ray.set(camera.position, dir.normalize()); ray.far = dist - 0.05;
        e.el.classList.toggle('occluded', !!ray.intersectObject(S.cur.group, true).find((i) => i.object.visible));
      }
    }
  }
  function setActiveZone(zoneId) { hsEls.forEach((e) => e.el.classList.toggle('on', e.zone?.id === zoneId)); }

  // ---------- camera ----------
  let camBusy = false; let lastStudioCam = null; let insets = { left: 0, right: 0, top: 0, bottom: 0 };
  function vehicleFrame() { const s = S.cur?.size || V3(1.9, 1.05, 0.4); return { L: s.x, Hh: s.y, T: V3(0, s.y * 0.5, 0) }; }
  const VIEW_DIRS = { three: V3(0.78, 0.32, 1), front: V3(1, 0.12, 0.0001), rear: V3(-1, 0.18, 0.0001), left: V3(0.0001, 0.12, -1), right: V3(0.0001, 0.12, 1), top: V3(0.0001, 1, 0.0002) };
  function flyTo(pos, target, d = 1.1) {
    camBusy = true;
    return new Promise((res) => {
      if (!gsap || reduced) { camera.position.copy(pos); controls.target.copy(target); controls.update(); camBusy = false; return res(); }
      gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: d, ease: 'power3.inOut' });
      gsap.to(controls.target, { x: target.x, y: target.y, z: target.z, duration: d, ease: 'power3.inOut', onUpdate: () => controls.update(), onComplete: () => { camBusy = false; res(); } });
    });
  }
  function applyViewOffset() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (active === 'studio' && S.mode !== 'pov') camera.setViewOffset(w, h, -(insets.left - insets.right) / 2, -(insets.top - insets.bottom) / 2, w, h); else camera.clearViewOffset();
  }
  function fitDist(kind = 'three') {
    const { L, Hh } = vehicleFrame(); const W = canvas.clientWidth || 1, Hc = canvas.clientHeight || 1;
    const w = Math.max(160, W - insets.left - insets.right), h = Math.max(160, Hc - insets.top - insets.bottom);
    const t2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2); const visH = t2 * (h / Hc); const visW = visH * (w / h);
    const span = kind === 'front' || kind === 'rear' ? 0.9 : kind === 'three' ? L * 0.95 : L * 1.12;
    return Math.max(span / visW, (Hh * 1.25) / visH) + (kind === 'three' ? L * 0.12 : 0);
  }
  function view(id) {
    if (S.mode === 'pov') setMode('normal');
    const { T } = vehicleFrame();
    if (id === 'detail') return focusZone('manillar');
    const dir = VIEW_DIRS[id] || VIEW_DIRS.three;
    return flyTo(T.clone().addScaledVector(dir.clone().normalize(), fitDist(id === 'top' || id === 'left' || id === 'right' ? 'side' : id)), T);
  }
  function focusZone(zoneId) {
    const z = ZONES.bike.find((x) => x.id === zoneId); if (!z || !S.cur) return;
    const a = S.cur.anchors[z.anchor]; if (!a) return;
    const wp = anchorWorld(a); setActiveZone(zoneId); pulseAt(wp);
    return flyTo(wp.clone().add(V3(...z.cam)), wp, 1.0);
  }
  function zoom(dir) {
    const off = camera.position.clone().sub(controls.target); const nl = THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.8 : 1.25), controls.minDistance, controls.maxDistance);
    return flyTo(controls.target.clone().add(off.setLength(nl)), controls.target.clone(), 0.45);
  }
  function resetCamera() { setActiveZone(null); return view('three'); }
  function setLimits() { const { L } = vehicleFrame(); controls.minDistance = 0.4; controls.maxDistance = Math.max(L * 3.2, fitDist('side') * 1.6); }
  controls.addEventListener('change', () => {
    if (active !== 'studio' || !S.cur) return;
    const { L, Hh } = vehicleFrame(); const t = controls.target;
    t.x = THREE.MathUtils.clamp(t.x, -L / 2, L / 2); t.y = THREE.MathUtils.clamp(t.y, 0.08, Hh * 1.05); t.z = THREE.MathUtils.clamp(t.z, -0.6, 0.6);
    if (camera.position.y < 0.08) camera.position.y = 0.08;
  });
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.062, 48), new THREE.MeshBasicMaterial({ color: 0xe9a23b, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  pulse.renderOrder = 10; studio.add(pulse);
  function pulseAt(wp) {
    pulse.position.copy(wp); if (!gsap) return; gsap.killTweensOf(pulse.scale); gsap.killTweensOf(pulse.material);
    pulse.scale.setScalar(0.4); pulse.material.opacity = 1;
    gsap.to(pulse.scale, { x: 2.4, y: 2.4, z: 2.4, duration: 1.2, ease: 'power2.out', repeat: 1 }); gsap.to(pulse.material, { opacity: 0, duration: 1.2, ease: 'power2.in', repeat: 1 });
  }

  // ---------- modes ----------
  let povLook = { x: 0, y: 0 };
  function setMode(mode) {
    const prev = S.mode; if (prev === mode) return;
    if (prev === 'xray') exitXray(); if (prev === 'night') exitNight();
    if (prev === 'pov') { controls.enabled = true; if (lastStudioCam) flyTo(lastStudioCam.pos, lastStudioCam.target, 0.9); }
    S.mode = mode; applyViewOffset();
    if (mode === 'xray') enterXray(); if (mode === 'night') enterNight();
    if (mode === 'pov') {
      lastStudioCam = { pos: camera.position.clone(), target: controls.target.clone() }; controls.enabled = false; controls.autoRotate = false;
      povLook = { x: 0, y: 0 }; flyTo(S.cur.group.localToWorld(S.cur.rider.eye.clone()), S.cur.group.localToWorld(S.cur.rider.look.clone()), 1.2);
    }
  }
  canvas.addEventListener('pointermove', (e) => { if (S.mode !== 'pov' || camBusy) return; const r = canvas.getBoundingClientRect(); povLook.x = ((e.clientX - r.left) / r.width - 0.5) * 2; povLook.y = ((e.clientY - r.top) / r.height - 0.5) * 2; });

  const xrayMat = new THREE.MeshBasicMaterial({ color: 0x9fb4cc, wireframe: true, transparent: true, opacity: 0.18, depthWrite: false });
  function enterXray() {
    if (!S.cur) return; const swapped = [];
    S.cur.xrayParts.forEach((p) => p.traverse((o) => { if (o.isMesh && !o.userData.accessory) { swapped.push([o, o.material]); o.material = xrayMat; } }));
    S.xray = { swapped, markers: [] }; S.acc.forEach((e) => e.group && xrayAccessory(e.group, true));
    for (const [n, a] of Object.entries(S.cur.anchors)) {
      if (!ANCHOR_LABELS[n]) continue;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe9a23b, depthTest: false })); m.renderOrder = 5; m.position.copy(a.p); S.cur.group.add(m); S.xray.markers.push(m);
      const el = document.createElement('span'); el.className = 'anchor-tag'; el.textContent = ANCHOR_LABELS[n]; layer.appendChild(el); hsEls.push({ el, anchor: a, kind: 'anchor' });
    }
  }
  function xrayAccessory(g, on) { g.traverse((o) => { if (o.isMesh && o.material && 'emissive' in o.material) { if (on) { o.userData.prevE = o.material.emissive.getHex(); o.material = o.material.clone(); o.material.emissive.set(0x7a4e10); } else if (o.userData.prevE !== undefined) o.material.emissive.setHex(o.userData.prevE); } }); }
  function exitXray() {
    if (!S.xray) return; S.xray.swapped.forEach(([o, m]) => { o.material = m; });
    S.xray.markers.forEach((m) => m.parent?.remove(m)); hsEls = hsEls.filter((e) => { if (e.kind === 'anchor') { e.el.remove(); return false; } return true; });
    S.acc.forEach((e) => e.group && xrayAccessory(e.group, false)); S.xray = null; setExplode(0);
  }
  function setExplode(v) { if (!S.cur) return; S.cur.explode.forEach((e) => e.obj.position.copy(e.base).addScaledVector(e.dir, v)); S.acc.forEach((e) => { if (e.group) e.group.position.y = v * 0.25; }); }

  // NIGHT LAB
  let envBeforeNight = 'shop';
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
  function clearNightRig() { (S.nightRig || []).forEach((o) => o.parent?.remove(o)); S.nightRig = null; }
  function lightsOf(g) { const out = []; g?.traverse((o) => { if (o.isMesh && typeof o.userData.light === 'string') out.push(o); }); return out; }
  function refreshNightRig() {
    clearNightRig(); if (!S.cur || S.mode !== 'night') return; const rig = []; const N = S.night; const seen = new Set();
    S.acc.forEach((e) => lightsOf(e.group).forEach((o) => {
      const type = o.userData.light; const key = e.product.id + type; if (seen.has(key)) return; seen.add(key);
      if (type === 'rear' ? !N.tail : !N.head) return;
      const wp = o.getWorldPosition(V3()); const k = N.intensity;
      if (type === 'rear') { const pl = new THREE.PointLight(0xff2020, 1.6 * k, 2.4, 2); pl.position.copy(wp).add(V3(-0.05, 0, 0)); studio.add(pl); rig.push(pl); return; }
      const dir = V3(1, -0.07, 0).normalize();
      const sp = new THREE.SpotLight(0xeef4ff, 150 * k, 22, 0.4, 0.55, 1.3); sp.position.copy(wp); sp.target.position.copy(wp.clone().addScaledVector(dir, 6)); studio.add(sp, sp.target); rig.push(sp, sp.target);
      const beam = beamMesh(0xeef4ff, 7, 2.2, k); beam.position.copy(wp); beam.quaternion.setFromUnitVectors(V3(0, -1, 0), dir); studio.add(beam); rig.push(beam);
    }));
    S.nightRig = rig;
  }
  function setNight(o) { Object.assign(S.night, o); if (S.mode === 'night') { if ('day' in o) setEnv(S.night.day ? 'circuit' : 'night'); refreshNightRig(); } }
  function nightLightsSummary() {
    const out = { stockHead: false, stockTail: false, front: 0, rear: 0, aux: 0 };
    S.acc.forEach((e) => { const t = new Set(lightsOf(e.group).map((o) => o.userData.light)); t.forEach((x) => { out[x] = (out[x] || 0) + 1; }); });
    return out;
  }

  // ---------- captures ----------
  function renderOnce() { renderer.render(active === 'home' ? home : studio, camera); }
  function snapshot(w = 480, h = 270, q = 0.72) {
    renderOnce(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    const sw = canvas.width, sh = canvas.height, ar = w / h; let cw = sw, ch = sw / ar; if (ch > sh) { ch = sh; cw = sh * ar; }
    g.drawImage(canvas, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h); return c.toDataURL('image/jpeg', q);
  }
  function captureBeforeAfter() {
    if (!S.cur) return null;
    const after = snapshot(1280, 800, 0.86); const p = S.cur.paints.primary; const saved = [p.userData.hex, p.userData.finish];
    S.acc.forEach((e) => { if (e.group) e.group.visible = false; }); p.set(S.def.defaults.primary, S.def.finishes.primary, S.def);
    const before = snapshot(1280, 800, 0.86);
    S.acc.forEach((e) => { if (e.group) e.group.visible = true; }); p.set(saved[0], saved[1], S.def); renderOnce();
    return { before, after };
  }
  let thumbR = null; const thumbCache = new Map();
  async function thumbnails(products, onEach) {
    try {
      if (!thumbR) {
        const c = document.createElement('canvas'); c.width = 320; c.height = 240;
        const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
        r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.3; r.setSize(320, 240, false);
        const sc = new THREE.Scene(); sc.environment = pmrem.fromScene(new RoomEnvironment(r), 0.04).texture;
        const k = new THREE.DirectionalLight(0xffffff, 2.6); k.position.set(2, 3, 2); const rim = new THREE.DirectionalLight(0xcfe0ff, 2); rim.position.set(-2, 1.5, -2.5);
        sc.add(k, rim, new THREE.HemisphereLight(0xffffff, 0x333333, 1.1));
        thumbR = { r, c, sc, cam: new THREE.PerspectiveCamera(30, 4 / 3, 0.005, 50) };
      }
      const T = thumbR;
      for (const p of products) {
        if (!p.model3d?.glb) continue;
        if (thumbCache.has(p.id)) { onEach?.(p.id, thumbCache.get(p.id)); continue; }
        const g = (await loadGLB(p.model3d.glb)).scene.clone(true); T.sc.add(g);
        const box = new THREE.Box3().setFromObject(g); const c = box.getCenter(V3()); const sz = box.getSize(V3()).length();
        const shots = [];
        for (const dir of [V3(0.9, 0.55, 1), V3(-1, 0.4, 0.6), V3(0.2, 1, 0.9)]) { T.cam.position.copy(c).addScaledVector(dir.normalize(), sz * 1.6); T.cam.lookAt(c); T.r.render(T.sc, T.cam); shots.push(T.c.toDataURL('image/png')); }
        T.sc.remove(g); thumbCache.set(p.id, shots); onEach?.(p.id, shots);
        await new Promise((r) => setTimeout(r, 0));
      }
    } catch (e) { console.warn('Miniaturas 3D no disponibles', e); }
    return thumbCache;
  }
  async function importGLB(file) {
    const buf = await file.arrayBuffer(); const g = await new Promise((res, rej) => gltf.parse(buf, '', res, rej));
    clearAccessories(false); if (S.cur) stage.remove(S.cur.group);
    const group = new THREE.Group(); const inner = g.scene; group.add(inner);
    let box = new THREE.Box3().setFromObject(inner); let size = box.getSize(V3());
    if (size.z > size.x * 1.15) { inner.rotation.y = Math.PI / 2; box = new THREE.Box3().setFromObject(inner); size = box.getSize(V3()); }
    inner.scale.multiplyScalar(1.8 / size.x); box = new THREE.Box3().setFromObject(inner); const c = box.getCenter(V3());
    inner.position.x -= c.x; inner.position.z -= c.z; inner.position.y -= box.min.y; box = new THREE.Box3().setFromObject(group); size = box.getSize(V3());
    const mats = []; group.traverse((o) => { if (o.isMesh) { o.castShadow = true; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (!mats.includes(m)) mats.push(m); }); } });
    const P = (fx, fy, fz = 0) => V3(fx * size.x, fy * size.y, fz * size.z);
    const anchors = {}; for (const [k, p] of Object.entries(S.def.anchors)) anchors[k] = { p: V3(...p).multiply(V3(size.x / 1.886, size.y / 1.026, 1)) };
    const paintM = mats[0]; const paint = { isHue: false, userData: { hex: '#888888', finish: 'gloss' }, set(hex) { paintM.color?.set(hex); this.userData.hex = hex; } };
    S.cur = { group, size, center: V3(0, size.y / 2, 0), paints: { primary: paint }, tags: {}, anchors, wheels: [], explode: [], stockLights: [], rider: { eye: P(-0.05, 1.5), look: V3(3, 0.7, 0) }, xrayParts: [group], approximate: true, materials: mats, def: S.def };
    S.imported = file.name; stage.add(group); buildHotspots(); setLimits(); view('three');
    return { name: file.name, materials: mats.map((m, i) => ({ index: i, name: m.name || `Material ${i + 1}` })) };
  }
  function setImportedPaintTarget(i) {
    if (!S.cur?.approximate) return; const m = S.cur.materials[i]; if (!m) return;
    S.cur.paints.primary = { isHue: false, userData: { hex: '#888888', finish: 'gloss' }, set(hex) { m.color?.set(hex); this.userData.hex = hex; } };
  }

  async function enterStudio(world, def, config, { fromTransition = false } = {}) {
    active = 'studio'; await loadVehicle(def, config); setLimits(); controls.enabled = S.mode !== 'pov';
    const { L, T } = vehicleFrame(); applyViewOffset();
    const final = T.clone().addScaledVector(VIEW_DIRS.three.clone().normalize(), fitDist('three'));
    if (fromTransition && !reduced && gsap) {
      camera.position.copy(T.clone().add(V3(-L * 0.9, 0.25, 0.15))); controls.target.copy(T); controls.update();
      gsap.to(document.getElementById('veil'), { opacity: 0, duration: 0.7, ease: 'power2.out' });
      await flyTo(final, T, 1.4);
    } else { camera.position.copy(final); controls.target.copy(T); controls.update(); }
    return { provisional: false };
  }

  // ============================================================
  // LOOP
  // ============================================================
  const clock = new THREE.Clock(); let running = true; let frameAcc = 0, frameN = 0;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 50 : 34; camera.updateProjectionMatrix(); applyViewOffset();
  }
  addEventListener('resize', resize); resize();
  function tick() {
    if (!running) return; requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;
    frameAcc += dt; frameN++;
    if (frameAcc > 2) { const avg = frameAcc / frameN; if (avg > 0.028 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); } else if (avg < 0.014 && dpr < maxDpr) { dpr = Math.min(maxDpr, dpr + 0.25); renderer.setPixelRatio(dpr); resize(); } frameAcc = 0; frameN = 0; }
    if (active === 'home') {
      beach.update(dt, t);
      if (H.state === 'arrived' && !reduced) { homeCam.pos.x = SHOP.x + 5.5 + Math.sin(t * 0.25) * 0.8; }
      const portrait = camera.aspect < 0.8;
      camera.position.copy(homeCam.pos); if (portrait) camera.position.add(V3(0, 0.6, 2.4));
      camera.lookAt(homeCam.look);
      renderer.toneMappingExposure = 1.05;
      renderer.render(home, camera);
    } else {
      if (S.mode === 'pov' && !camBusy && S.cur) {
        const eye = S.cur.group.localToWorld(S.cur.rider.eye.clone()); const look = S.cur.group.localToWorld(S.cur.rider.look.clone());
        const fwd = look.clone().sub(eye); fwd.applyAxisAngle(V3(0, 1, 0), -povLook.x * 0.5); fwd.y += -povLook.y * 0.25 * fwd.length() * 0.5;
        camera.position.copy(eye); camera.lookAt(eye.clone().add(fwd));
      } else controls.update();
      if (pulse.material.opacity > 0) pulse.quaternion.copy(camera.quaternion);
      updateHotspots(); renderer.toneMappingExposure = envs.presets[S.envId]?.exposure || 1;
      renderer.render(studio, camera);
    }
  }
  tick();

  return {
    renderer, camera,
    setHomeVehicles, showHome, startRide, skipRide, enterShop, transition: () => enterShop(), setHomeFocus: () => {}, isArrived: () => H.arrived,
    enterStudio, loadVehicle: async (def, config) => { const r = await loadVehicle(def, config); setLimits(); return r; },
    applyPaint: (zone, hex, finish) => S.cur?.paints[zone]?.set(hex, finish, S.def),
    install, uninstall, setAccessoryVariant: () => {}, clearAccessories, installedIds: () => [...S.acc.keys()],
    setEnvironment: (id) => { if (S.mode === 'night') { envBeforeNight = id; return; } setEnv(id); },
    view, zoom, resetCamera, focusZone, setActiveZone,
    setAutoRotate: (b) => { controls.autoRotate = b; controls.autoRotateSpeed = 1.2; },
    setHotspotsVisible: (b) => { S.hotspotsOn = b; },
    setMode, getMode: () => S.mode, setNight, getNight: () => ({ ...S.night }), nightLightsSummary, setExplode,
    captureBeforeAfter, snapshot, thumbnails, importGLB, setImportedPaintTarget,
    info: () => ({ provisional: false, approximate: !!S.cur?.approximate, imported: S.imported, world: 'bike', vehicleId: S.def?.id }),
    setReducedMotion: (b) => { reduced = b; },
    setInsets: (v) => { insets = { ...insets, ...v }; applyViewOffset(); setLimits(); },
    pause: () => { running = false; }, resume: () => { if (!running) { running = true; clock.getDelta(); tick(); } },
  };
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
