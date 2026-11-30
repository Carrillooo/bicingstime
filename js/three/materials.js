import * as THREE from 'three';

// ---------- procedural textures (canvas) ----------
function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let _carbon, _asphalt, _asphaltRough, _concrete, _brushed, _dirt, _grille;
export function carbonTexture() {
  if (_carbon) return _carbon;
  _carbon = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#0d0d0e'; g.fillRect(0, 0, w, h);
    const s = 16;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const odd = ((x + y) / s) % 2 === 0;
      const grd = odd ? g.createLinearGradient(x, y, x + s, y) : g.createLinearGradient(x, y, x, y + s);
      grd.addColorStop(0, '#1a1b1d'); grd.addColorStop(.5, '#2e3034'); grd.addColorStop(1, '#151517');
      g.fillStyle = grd; g.fillRect(x + 1, y + 1, s - 2, s - 2);
    }
  }, { repeat: [10, 10] });
  return _carbon;
}
function noise(g, w, h, base, amp, count, size = 1) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const v = Math.floor(Math.random() * amp);
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * .5})`;
    g.fillRect(Math.random() * w, Math.random() * h, size, size);
  }
}
export function asphaltTexture(repeat = [8, 8]) {
  if (!_asphalt) _asphalt = canvasTex(512, 512, (g, w, h) => {
    noise(g, w, h, '#1b1c1e', 120, 60000, 2);
    for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(200,200,205,${Math.random() * .25})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
  });
  const t = _asphalt.clone(); t.needsUpdate = true; t.repeat.set(...repeat); return t;
}
export function asphaltRoughness(repeat = [8, 8]) {
  if (!_asphaltRough) _asphaltRough = canvasTex(256, 256, (g, w, h) => noise(g, w, h, '#d0d0d0', 255, 20000, 2), { srgb: false });
  const t = _asphaltRough.clone(); t.needsUpdate = true; t.repeat.set(...repeat); return t;
}
export function concreteTexture(repeat = [6, 6]) {
  if (!_concrete) _concrete = canvasTex(512, 512, (g, w, h) => {
    noise(g, w, h, '#3a3b3d', 90, 40000, 3);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
  });
  const t = _concrete.clone(); t.needsUpdate = true; t.repeat.set(...repeat); return t;
}
export function dirtTexture(repeat = [10, 10]) {
  if (!_dirt) _dirt = canvasTex(512, 512, (g, w, h) => {
    noise(g, w, h, '#6b5134', 140, 50000, 3);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(30,20,10,${Math.random() * .5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 4, 0, 7); g.fill(); }
  });
  const t = _dirt.clone(); t.needsUpdate = true; t.repeat.set(...repeat); return t;
}
export function brushedTexture() {
  if (_brushed) return _brushed;
  _brushed = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { const v = 120 + Math.random() * 100; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(0, y, w, 1); }
  }, { srgb: false, repeat: [2, 2] });
  return _brushed;
}
export function grilleTexture() {
  if (_grille) return _grille;
  _grille = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#0c0c0d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2c2f';
    for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 1, h);
  }, { repeat: [3, 3] });
  return _grille;
}
export function gradientTexture(stops, vertical = true) {
  return canvasTex(4, 512, (g, w, h) => {
    const grd = vertical ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0);
    stops.forEach(([o, c]) => grd.addColorStop(o, c));
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
}
export function radialFloorTexture(inner = '#1a1a1c', outer = '#080808') {
  return canvasTex(512, 512, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, inner); grd.addColorStop(1, outer);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

// ---------- paint finishes ----------
export const FINISH_PARAMS = {
  gloss: { metalness: 0.05, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04 },
  matte: { metalness: 0.0, roughness: 0.78, clearcoat: 0, clearcoatRoughness: 0.5 },
  metallic: { metalness: 0.75, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 },
  carbon: { metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03 },
};
export function makePaint(hex = '#888888', finish = 'gloss') {
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex) });
  applyFinish(m, hex, finish);
  m.userData.paint = true;
  return m;
}
export function applyFinish(m, hex, finish) {
  const f = FINISH_PARAMS[finish] || FINISH_PARAMS.gloss;
  m.color.set(hex);
  m.metalness = f.metalness; m.roughness = f.roughness; m.clearcoat = f.clearcoat; m.clearcoatRoughness = f.clearcoatRoughness;
  if (finish === 'carbon') { m.map = carbonTexture(); m.color.set('#ffffff').lerp(new THREE.Color(hex), 0.35); }
  else m.map = null;
  m.userData.hex = hex; m.userData.finish = finish;
  m.needsUpdate = true;
}

// ---------- shared hardware materials ----------
export function hardware() {
  return {
    rubber: new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.92, metalness: 0 }),
    tread: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.95 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141415, roughness: 0.55, metalness: 0.2 }),
    satin: new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.4, metalness: 0.6 }),
    alu: new THREE.MeshPhysicalMaterial({ color: 0xb9bdc2, roughness: 0.32, metalness: 1, roughnessMap: brushedTexture(), anisotropy: 0.6 }),
    darkAlu: new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.35, metalness: 1 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8eaee, roughness: 0.06, metalness: 1 }),
    titanium: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.28, metalness: 1 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.25, metalness: 1 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xa0522d, roughness: 0.35, metalness: 1 }),
    disc: new THREE.MeshStandardMaterial({ color: 0xaeb2b8, roughness: 0.22, metalness: 1, side: THREE.DoubleSide }),
    carbon: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: carbonTexture(), roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x121213, roughness: 0.7, metalness: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x9fb3c4, roughness: 0.03, metalness: 0, transmission: 0.0, transparent: true, opacity: 0.32, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    lensFront: new THREE.MeshStandardMaterial({ color: 0xeef4ff, emissive: 0xeef4ff, emissiveIntensity: 1.6, roughness: 0.1 }),
    lensRear: new THREE.MeshStandardMaterial({ color: 0xff1a1a, emissive: 0xff1010, emissiveIntensity: 1.8, roughness: 0.2 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xffa020, emissive: 0xff8a00, emissiveIntensity: 0.4, roughness: 0.2 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1118, emissive: 0x1d3f63, emissiveIntensity: 0.7, roughness: 0.15 }),
    grille: new THREE.MeshStandardMaterial({ map: grilleTexture(), roughness: 0.7, metalness: 0.4 }),
    caliper: new THREE.MeshPhysicalMaterial({ color: 0xc9a227, roughness: 0.3, metalness: 0.9, clearcoat: 0.6 }),
    spring: new THREE.MeshPhysicalMaterial({ color: 0xd9a21a, roughness: 0.35, metalness: 0.6, clearcoat: 0.5 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xe9eaec, roughness: 0.5 }),
  };
}
