// RIDE SIMULATOR — entornos del configurador (procedurales, ligeros).
import * as THREE from 'three';
import { signTexture } from './beach.js';
import { asphaltTexture, asphaltRoughness, concreteTexture, dirtTexture, gradientTexture, radialFloorTexture } from './materials.js';

function windowsTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#0b0c10'; g.fillRect(0, 0, 64, 128);
  for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
    if (Math.random() < 0.45) { g.fillStyle = Math.random() < 0.7 ? '#f3c47a' : '#9fc4ff'; g.globalAlpha = 0.5 + Math.random() * 0.5; g.fillRect(x, y, 4, 5); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function createEnvironments(scene) {
  const groups = {};
  const lights = {
    hemi: new THREE.HemisphereLight(0xdfe6ee, 0x0a0a0a, 0.6),
    key: new THREE.DirectionalLight(0xffffff, 2.2),
    rim: new THREE.DirectionalLight(0xbfd4ff, 1.4),
    top: new THREE.SpotLight(0xffffff, 60, 14, 0.55, 0.8, 1.6),
  };
  lights.key.position.set(4, 7, 5); lights.key.castShadow = true;
  const sc = lights.key.shadow; sc.mapSize.set(2048, 2048); sc.camera.left = -3; sc.camera.right = 3; sc.camera.top = 3; sc.camera.bottom = -3; sc.camera.near = 1; sc.camera.far = 20; sc.bias = -0.0004; sc.normalBias = 0.02; sc.radius = 4;
  lights.rim.position.set(-5, 3, -4);
  lights.top.position.set(0, 6, 0); lights.top.target.position.set(0, 0, 0);
  Object.values(lights).forEach((l) => scene.add(l)); scene.add(lights.top.target);

  const floorGeo = new THREE.CircleGeometry(30, 96); floorGeo.rotateX(-Math.PI / 2);
  const mk = (id) => { const g = new THREE.Group(); g.name = 'env:' + id; g.visible = false; scene.add(g); groups[id] = g; return g; };
  const floor = (g, mat, size = 30) => { const m = new THREE.Mesh(size === 30 ? floorGeo : new THREE.CircleGeometry(size, 96).rotateX(-Math.PI / 2), mat); m.receiveShadow = true; g.add(m); return m; };

  // ---- studio premium negro ----
  {
    const g = mk('studio');
    floor(g, new THREE.MeshStandardMaterial({ map: radialFloorTexture('#1c1d20', '#060606'), roughness: 0.32, metalness: 0.25 }), 12);
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.62, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a3d42 })); ring.position.y = 0.002; g.add(ring);
    for (const x of [-5, 5]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xe8ecf2 })); bar.position.set(x, 1.8, -3.5); g.add(bar); }
  }
  // ---- garaje industrial ----
  {
    const g = mk('garage');
    floor(g, new THREE.MeshStandardMaterial({ map: concreteTexture([8, 8]), roughness: 0.55, metalness: 0.1, color: 0x8a8c90 }), 14);
    const wallMat = new THREE.MeshStandardMaterial({ map: concreteTexture([4, 2]), roughness: 0.9, color: 0x6b6e73, side: THREE.BackSide });
    const room = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 12), wallMat); room.position.y = 3; g.add(room);
    for (let i = -2; i <= 2; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff })); strip.position.set(i * 2.6, 5.9, 0); g.add(strip); }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 0.7), new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.6 })); bench.position.set(-3, 0.45, -5.2); bench.castShadow = true; g.add(bench);
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.04), new THREE.MeshStandardMaterial({ color: 0x3b3e43, roughness: 0.7 })); board.position.set(-3, 1.9, -5.9); g.add(board);
    for (let i = 0; i < 4; i++) { const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 12, 32), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 })); tire.rotation.x = Math.PI / 2; tire.position.set(5.5, 0.1 + i * 0.2, -4.5); g.add(tire); }
  }
  // ---- carretera nocturna ----
  {
    const g = mk('night');
    floor(g, new THREE.MeshStandardMaterial({ map: asphaltTexture([24, 24]), roughnessMap: asphaltRoughness([24, 24]), roughness: 0.85, color: 0x9a9a9a }), 40);
    const dash = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.6, emissive: 0x222222 });
    for (let i = -10; i <= 30; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.1).rotateX(-Math.PI / 2), dash); d.position.set(i * 3, 0.003, -1.6); g.add(d); }
    for (const z of [-3.8, 3.8]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.1).rotateX(-Math.PI / 2), dash); e.position.set(0, 0.003, z); g.add(e); }
    for (const x of [-9, 9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6, 12), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, metalness: 0.6, roughness: 0.4 })); pole.position.set(x, 3, -5); g.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0xffb760, emissiveIntensity: 2 })); head.position.set(x, 6, -4.4); g.add(head);
      const pl = new THREE.PointLight(0xffa850, 18, 14, 1.6); pl.position.set(x, 5.8, -4.2); g.add(pl);
    }
  }
  // ---- ciudad ----
  {
    const g = mk('city');
    floor(g, new THREE.MeshStandardMaterial({ map: asphaltTexture([20, 20]), roughness: 0.7, color: 0x8c8c8c }), 40);
    const wt = windowsTexture();
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.1; const r = 18 + Math.random() * 10; const h = 6 + Math.random() * 22; const w = 3 + Math.random() * 4;
      const tex = wt.clone(); tex.needsUpdate = true; tex.repeat.set(w / 4, h / 8);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: 0x15171c, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.8 }));
      b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); b.lookAt(0, h / 2, 0); g.add(b);
    }
    const kerb = new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.8 });
    for (const z of [-4, 4]) { const k = new THREE.Mesh(new THREE.BoxGeometry(60, 0.15, 2), kerb); k.position.set(0, 0.075, z * 1.4); k.receiveShadow = true; g.add(k); }
  }
  // ---- montaña ----
  {
    const g = mk('mountain');
    floor(g, new THREE.MeshStandardMaterial({ map: dirtTexture([16, 16]), roughness: 0.95, color: 0x8f9b7a }), 60);
    const mm = new THREE.MeshStandardMaterial({ color: 0x5d6b62, roughness: 1, flatShading: true });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2; const r = 45 + Math.random() * 15; const h = 12 + Math.random() * 20;
      const m = new THREE.Mesh(new THREE.ConeGeometry(10 + Math.random() * 10, h, 6 + Math.floor(Math.random() * 4)), mm); m.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r); g.add(m);
      const snow = new THREE.Mesh(new THREE.ConeGeometry(3, h * 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.9, flatShading: true })); snow.position.set(m.position.x, h - 1 - h * 0.11, m.position.z); g.add(snow);
    }
  }
  // ---- circuito ----
  {
    const g = mk('circuit');
    floor(g, new THREE.MeshStandardMaterial({ map: asphaltTexture([30, 30]), roughness: 0.6, color: 0xa0a0a0 }), 50);
    for (let i = -14; i < 14; i++) for (const z of [-4.2, 4.2]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(1, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: (i % 2) ? 0xd11c1c : 0xf2f2f2, roughness: 0.6 })); k.position.set(i, 0.03, z); k.receiveShadow = true; g.add(k);
    }
    const stand = new THREE.Mesh(new THREE.BoxGeometry(40, 6, 6), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.8 })); stand.position.set(0, 3, -22); g.add(stand);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(42, 0.4, 8), new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: 0.6 })); roof.position.set(0, 7, -21); g.add(roof);
  }
  // ---- aventura ----
  {
    const g = mk('adventure');
    floor(g, new THREE.MeshStandardMaterial({ map: dirtTexture([14, 14]), roughness: 1, color: 0xd9b48a }), 60);
    const rm = new THREE.MeshStandardMaterial({ color: 0x7a5a3e, roughness: 1, flatShading: true });
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2; const r = 4 + Math.random() * 30; const s = 0.2 + Math.random() * (r > 15 ? 3 : 0.8);
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), rm); m.position.set(Math.cos(a) * r, s * 0.4, Math.sin(a) * r); m.rotation.set(Math.random(), Math.random(), Math.random()); m.castShadow = r < 10; g.add(m);
    }
    const mesa = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, 10, 8), rm); mesa.position.set(-30, 4, -40); g.add(mesa);
  }

  // ---- tienda RIDE STUDIO (interior) ----
  {
    const g = mk('shop');
    floor(g, new THREE.MeshStandardMaterial({ map: concreteTexture([6, 6]), color: 0x6c6d70, roughness: 0.28, metalness: 0.15 }), 12);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.1, 64), new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.2, metalness: 0.5 }));
    plinth.position.y = -0.05; plinth.receiveShadow = true; g.add(plinth);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.012, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe9a23b })); ring.position.y = 0.002; g.add(ring);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.75 });
    const slat = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.55 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.2), wallMat); back.position.set(0, 2.5, -4.2); back.receiveShadow = true; g.add(back);
    for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.2, 0.06), slat); s.position.set(-7 + i * 0.36, 2.3, -4.05); g.add(s); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.79), new THREE.MeshBasicMaterial({ map: signTexture(), toneMapped: false })); sign.position.set(0, 3.5, -3.98); g.add(sign);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.2, 5, 10), wallMat); side.position.set(-6.5, 2.5, 0.5); g.add(side);
    const side2 = side.clone(); side2.position.x = 6.5; g.add(side2);
    const loader = new THREE.TextureLoader();
    ['sb02', 'hl03', 'hb01', 'rl04', 'ttb03', 'gsc02'].forEach((id, i) => {
      const tex = loader.load('assets/products/' + id + '.jpg'); tex.colorSpace = THREE.SRGBColorSpace;
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.87), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
      const left = i < 3; frame.position.set(left ? -6.38 : 6.38, 2.1, -2.2 + (i % 3) * 1.6); frame.rotation.y = left ? Math.PI / 2 : -Math.PI / 2; g.add(frame);
    });
    for (let i = -2; i <= 2; i++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.42), slat); shelf.position.set(i * 2.4, 1.3, -3.85); g.add(shelf);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.26, 0.26), new THREE.MeshStandardMaterial({ color: k === 1 ? 0xe9a23b : 0x101012, roughness: 0.45 })); b.position.set(i * 2.4 - 0.5 + k * 0.5, 1.46, -3.82); b.castShadow = true; g.add(b); }
    }
    for (let i = -1; i <= 1; i++) { const strip = new THREE.Mesh(new THREE.BoxGeometry(3, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: 0xfff4e2 })); strip.position.set(i * 3.6, 4.9, -0.5); g.add(strip); }
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(14, 0.1, 10), wallMat); ceil.position.set(0, 5.05, 0.5); g.add(ceil);
  }

  const PRESETS = {
    shop: { bg: ['#141416', '#1f2023'], fog: null, hemi: 0.55, key: [2.2, 0xffeedd], rim: [1.2, 0xffe2bf], top: 80, exposure: 1.0, envI: 0.9 },
    studio: { bg: ['#020202', '#0d0e10'], fog: [0x070707, 9, 26], hemi: 0.35, key: [2.6, 0xffffff], rim: [1.8, 0xd5e2ff], top: 90, exposure: 1.0, envI: 1.0 },
    garage: { bg: ['#25272b', '#3a3c40'], fog: null, hemi: 0.7, key: [1.8, 0xfff1dd], rim: [0.9, 0xffffff], top: 70, exposure: 1.0, envI: 0.8 },
    night: { bg: ['#020308', '#0b1020'], fog: [0x05070c, 8, 34], hemi: 0.06, key: [0.18, 0x9fb7ff], rim: [0.25, 0x8aa0ff], top: 4, exposure: 1.05, envI: 0.12 },
    city: { bg: ['#141a2b', '#c0704a'], fog: [0x40343d, 16, 55], hemi: 0.45, key: [1.4, 0xffc89a], rim: [1.2, 0x8fb0ff], top: 20, exposure: 1.0, envI: 0.55 },
    mountain: { bg: ['#5f86b4', '#dfe7ee'], fog: [0xc9d4de, 20, 90], hemi: 1.0, key: [3.2, 0xfff4e0], rim: [0.8, 0xffffff], top: 0, exposure: 0.95, envI: 0.9 },
    circuit: { bg: ['#7ea4cf', '#eef2f5'], fog: [0xdfe6ec, 25, 95], hemi: 0.9, key: [3.0, 0xffffff], rim: [1.0, 0xffffff], top: 0, exposure: 0.95, envI: 0.9 },
    adventure: { bg: ['#c98d55', '#f3d9b5'], fog: [0xe7c9a1, 14, 70], hemi: 0.8, key: [3.2, 0xffd2a0], rim: [0.7, 0xffe7c7], top: 0, exposure: 0.95, envI: 0.75 },
  };
  const bgCache = {};
  let current = null;
  function set(id) {
    const p = PRESETS[id] || PRESETS.studio; current = id;
    Object.entries(groups).forEach(([k, g]) => { g.visible = k === id; });
    bgCache[id] = bgCache[id] || gradientTexture([[0, p.bg[0]], [1, p.bg[1]]]);
    scene.background = bgCache[id];
    scene.fog = p.fog ? new THREE.Fog(p.fog[0], p.fog[1], p.fog[2]) : null;
    lights.hemi.intensity = p.hemi; lights.key.intensity = p.key[0]; lights.key.color.set(p.key[1]);
    lights.rim.intensity = p.rim[0]; lights.rim.color.set(p.rim[1]); lights.top.intensity = p.top;
    return p;
  }
  return { set, groups, lights, presets: PRESETS, get current() { return current; } };
}
