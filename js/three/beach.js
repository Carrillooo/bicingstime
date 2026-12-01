// ============================================================
// PORTADA — paseo marítimo al atardecer y tienda RIDE STUDIO.
// La bici recorre el carril bici junto a la playa y se detiene ante la tienda.
// Ejes: X = dirección del paseo, Y = arriba, Z+ = lado edificios, Z- = lado mar.
// ============================================================
import * as THREE from 'three';
import { asphaltTexture, asphaltRoughness, dirtTexture, gradientTexture, concreteTexture } from './materials.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const SHOP = { x: 37, doorZ: -6.5 };

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function signTexture() {
  return canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = '#0a0a0b'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(110, h / 2);
    g.transform(1, 0, -0.42, 1, 0, 0);
    g.fillStyle = '#b8bec5'; g.fillRect(-46, -40, 30, 80); g.fillStyle = '#e9a23b'; g.fillRect(-6, -40, 30, 80); g.restore();
    g.fillStyle = '#ffffff'; g.font = '800 118px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.textBaseline = 'middle';
    g.letterSpacing = '14px'; g.fillText('RIDE STUDIO', 190, h / 2 + 6);
  });
}
function windowTexture(base) {
  return canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 14; y < h - 10; y += 42) for (let x = 12; x < w - 10; x += 38) {
      const lit = Math.random() < 0.55;
      g.fillStyle = lit ? (Math.random() < 0.8 ? '#ffcf8a' : '#cfe3ff') : '#2a3240'; g.fillRect(x, y, 22, 28);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 3, y + 28, 28, 4);
    }
  });
}
function ribbon(x0, x1, z0, z1, y, mat, rep = [1, 1]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat);
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true;
  if (mat.map) mat.map.repeat.set(...rep);
  return m;
}

function palm(scene, x, z, h, lean) {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b5238, roughness: 0.95 });
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(V3(Math.sin(t * 1.6) * lean, t * h, Math.sin(t * 1.2) * lean * 0.3)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.16, 10), bark); trunk.castShadow = true; g.add(trunk);
  for (let i = 1; i < 18; i++) { const p = curve.getPoint(i / 18); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17 - i * 0.003, 0.025, 6, 14), bark); ring.position.copy(p); ring.rotation.x = Math.PI / 2; g.add(ring); }
  const top = curve.getPoint(1); const crown = new THREE.Group(); crown.position.copy(top); g.add(crown);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6b34, roughness: 0.7, side: THREE.DoubleSide });
  for (let k = 0; k < 9; k++) {
    const shape = new THREE.Shape(); shape.moveTo(0, 0);
    shape.quadraticCurveTo(1.2, 0.32, 2.6, 0.02); shape.quadraticCurveTo(1.2, -0.32, 0, 0);
    const geo = new THREE.ShapeGeometry(shape, 12); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const px = pos.getX(i); pos.setZ(i, -0.18 * px * px); }
    geo.computeVertexNormals();
    const leaf = new THREE.Mesh(geo, leafMat); leaf.castShadow = true;
    leaf.rotation.set(-Math.PI / 2 + 0.25, (k / 9) * Math.PI * 2, 0.15);
    crown.add(leaf);
  }
  const nuts = new THREE.MeshStandardMaterial({ color: 0x4a3420, roughness: 0.8 });
  for (let k = 0; k < 4; k++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), nuts); n.position.set(Math.cos(k * 1.6) * 0.18, -0.18, Math.sin(k * 1.6) * 0.18); crown.add(n); }
  return crown;
}

export function createBeach(envTex) {
  const scene = new THREE.Scene();
  scene.background = gradientTexture([[0, '#13203d'], [0.45, '#5b4a78'], [0.72, '#e48a5a'], [0.86, '#f6c27a'], [1, '#f6c27a']]);
  scene.fog = new THREE.Fog(0xd99a72, 45, 260);
  scene.environment = envTex;
  const anim = { palms: [], t: 0 };

  // light: low sun over the sea (behind the shop, from -Z), warm
  const sun = new THREE.DirectionalLight(0xffc58a, 2.6); sun.position.set(-20, 18, -60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 140 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xa7b9e6, 0x6b4a32, 0.85));
  const fill = new THREE.DirectionalLight(0x9fb4ff, 0.55); fill.position.set(10, 8, 30); scene.add(fill);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false }));
  sunDisc.position.set(-30, 16, -380); scene.add(sunDisc);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshBasicMaterial({ color: 0xffb070, transparent: true, opacity: 0.25, fog: false }));
  glow.position.set(-30, 16, -381); scene.add(glow);

  // sea
  const seaMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDeep: { value: new THREE.Color(0x1b3a5c) }, uShallow: { value: new THREE.Color(0x3f8aa0) }, uSun: { value: new THREE.Color(0xffc68a) } },
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH;
      void main(){ vec3 p = position; float h = sin(p.x*0.18 + uTime*0.9)*0.08 + sin(p.y*0.31 - uTime*1.3)*0.06 + sin((p.x+p.y)*0.7 + uTime*2.1)*0.02;
        p.z += h; vH = h; vec4 w = modelMatrix * vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSun; uniform float uTime; varying vec3 vW; varying float vH;
      void main(){ float shore = smoothstep(-40.0, -18.0, vW.z); vec3 c = mix(uDeep, uShallow, shore);
        vec3 V = normalize(cameraPosition - vW); vec3 L = normalize(vec3(-0.08, 0.1, -1.0));
        float spark = pow(max(dot(reflect(-L, vec3(0.0,1.0,0.0)), V), 0.0), 60.0);
        float glints = step(0.985, fract(sin(dot(floor(vW.xz*3.0), vec2(12.9898,78.233)) + uTime*0.5)*43758.5453)) * smoothstep(-260.0,-60.0, vW.z) * (1.0 - smoothstep(-60.0,-20.0,vW.z));
        float band = smoothstep(0.0, 1.0, 1.0 - abs(vW.x + 30.0)/90.0);
        c += uSun * (spark*0.9 + glints*0.6*band);
        float foam = smoothstep(-19.2, -18.0, vW.z) * (0.6 + 0.4*sin(vW.x*1.7 + uTime*2.0));
        c = mix(c, vec3(0.95,0.93,0.9), foam*0.7);
        float fogF = smoothstep(80.0, 300.0, length(cameraPosition - vW));
        c = mix(c, vec3(0.85,0.6,0.45), fogF*0.75);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 420, 160, 80), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.15, -228); scene.add(sea);

  // sand / promenade / bike lane / road / sidewalk
  const sand = new THREE.MeshStandardMaterial({ map: dirtTexture([40, 4]), color: 0xe6c79a, roughness: 1 });
  scene.add(ribbon(-200, 200, -19, -6.6, -0.02, sand));
  const promenade = new THREE.MeshStandardMaterial({ map: concreteTexture([80, 2]), color: 0xd7cfc4, roughness: 0.85 });
  scene.add(ribbon(-200, 200, -6.6, -4.2, 0.0, promenade));
  const lane = new THREE.MeshStandardMaterial({ map: asphaltTexture([80, 1]), color: 0xb04a3a, roughness: 0.8 });
  scene.add(ribbon(-200, 200, -4.2, -1.9, 0.004, lane));
  const road = new THREE.MeshStandardMaterial({ map: asphaltTexture([80, 3]), roughnessMap: asphaltRoughness([80, 3]), color: 0x8a8a8c, roughness: 0.8 });
  scene.add(ribbon(-200, 200, -1.9, 6.2, 0.002, road));
  scene.add(ribbon(-200, 200, 6.2, 9, 0.06, promenade));
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, roughness: 0.6 });
  for (let x = -200; x < 200; x += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.12).rotateX(-Math.PI / 2), white); d.position.set(x, 0.008, 2.2); scene.add(d); }
  for (const z of [-4.15, -1.95]) scene.add(ribbon(-200, 200, z - 0.05, z + 0.05, 0.009, white));
  // bike symbols on the lane
  const bikeSym = canvasTex(256, 128, (g) => { g.strokeStyle = '#f2f2f0'; g.lineWidth = 8; g.beginPath(); g.arc(60, 80, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(196, 80, 34, 0, 7); g.stroke(); g.beginPath(); g.moveTo(60, 80); g.lineTo(110, 34); g.lineTo(170, 34); g.lineTo(196, 80); g.moveTo(110, 34); g.lineTo(130, 80); g.lineTo(170, 34); g.stroke(); });
  for (let x = -60; x < 60; x += 24) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bikeSym, transparent: true, opacity: 0.85 })); s.position.set(x, 0.01, -3.05); s.rotation.y = 0; scene.add(s); }
  // kerb + railing on the beach side
  const kerb = new THREE.Mesh(new THREE.BoxGeometry(400, 0.18, 0.3), promenade); kerb.position.set(0, 0.09, -6.7); kerb.receiveShadow = true; scene.add(kerb);
  const rail = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.4, metalness: 0.3 });
  for (let x = -120; x < 120; x += 2.2) { if (x > SHOP.x - 8 && x < SHOP.x + 8) continue; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), rail); p.position.set(x, 0.45, -6.75); scene.add(p); }
  for (const [a, b] of [[-120, SHOP.x - 8], [SHOP.x + 8, 120]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, b - a, 8).rotateZ(Math.PI / 2), rail); t.position.set((a + b) / 2, 0.9, -6.75); scene.add(t); }

  // palms along the promenade
  for (let x = -90; x < 110; x += 11) { if (Math.abs(x - SHOP.x) < 10) continue; anim.palms.push(palm(scene, x + (Math.random() - 0.5) * 2, -5.4, 7 + Math.random() * 2.5, 0.6 + Math.random() * 0.8)); }
  // street lamps on the building side
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.6, roughness: 0.4 });
  for (let x = -100; x < 110; x += 16) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6, 10), lampMat); p.position.set(x, 3, 6.6); scene.add(p);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd9a8, emissiveIntensity: 1.6 })); head.position.set(x, 6, 6.2); scene.add(head);
  }

  // buildings across the road (Mediterranean palette)
  const palette = ['#f2ede4', '#e9d8bf', '#d9b48f', '#c9dbe3', '#efe3cf', '#d97f5c', '#f6f1e9'];
  let bx = -120;
  while (bx < 130) {
    const w = 9 + Math.random() * 9, h = 7 + Math.floor(Math.random() * 4) * 3, d = 10;
    const col = palette[Math.floor(Math.random() * palette.length)];
    const tex = windowTexture(col); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 4, h / 3.2);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, emissiveMap: tex, emissive: 0x332211, emissiveIntensity: 0.5 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [mat, mat, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }), mat, mat, mat]);
    b.position.set(bx + w / 2, h / 2, 9.5 + d / 2); b.castShadow = true; b.receiveShadow = true; scene.add(b);
    for (let fy = 3; fy < h - 1; fy += 3) { const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: 0xf5f5f2, roughness: 0.6 })); bal.position.set(bx + w / 2, fy, 9.1); scene.add(bal); }
    if (Math.random() < 0.6) { const aw = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.08, 1.4), new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0x2f5d8a : 0xb3402f, roughness: 0.8 })); aw.position.set(bx + w / 2, 2.8, 8.9); aw.rotation.x = 0.25; scene.add(aw); }
    bx += w + 0.4;
  }

  // ---------- RIDE STUDIO pavilion on the promenade ----------
  const shop = new THREE.Group(); shop.position.set(SHOP.x, 0, 0); scene.add(shop);
  const steel = new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.75, roughness: 0.35 });
  const W = 14, Dp = 9, Hh = 4.8, z0 = SHOP.doorZ;
  const floorI = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, Dp), new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.3, metalness: 0.2 }));
  floorI.position.set(0, 0.06, z0 - Dp / 2); floorI.receiveShadow = true; shop.add(floorI);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.5, Dp + 0.6), steel); roof.position.set(0, Hh, z0 - Dp / 2); roof.castShadow = true; shop.add(roof);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, 0.2), new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 })); back.position.set(0, Hh / 2, z0 - Dp); shop.add(back);
  for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.2, Hh, Dp), steel); side.position.set(sx * W / 2, Hh / 2, z0 - Dp / 2); side.castShadow = true; shop.add(side); }
  // interior glow, product wall and displays
  const warm = new THREE.PointLight(0xffd2a0, 30, 14, 1.4); warm.position.set(0, 3.8, z0 - 3.5); shop.add(warm);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(W - 2, 0.05, 0.25), new THREE.MeshBasicMaterial({ color: 0xfff3e0 })); strip.position.set(0, Hh - 0.3, z0 - 2.5); shop.add(strip);
  const strip2 = strip.clone(); strip2.position.z = z0 - 6; shop.add(strip2);
  const wallSign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.95), new THREE.MeshBasicMaterial({ map: signTexture() })); wallSign.position.set(0, 3.1, z0 - Dp + 0.12); shop.add(wallSign);
  for (let i = -2; i <= 2; i++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.4), new THREE.MeshStandardMaterial({ color: 0x9a7a55, roughness: 0.6 })); shelf.position.set(i * 2.2, 1.6, z0 - Dp + 0.35); shop.add(shelf);
    for (let k = 0; k < 3; k++) { const bx2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25 + Math.random() * 0.15, 0.25), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x0f0f10 : 0xe9a23b, roughness: 0.5 })); bx2.position.set(i * 2.2 - 0.45 + k * 0.45, 1.75, z0 - Dp + 0.35); shop.add(bx2); }
  }
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.18, 48), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.25, metalness: 0.4 })); plinth.position.set(0, 0.2, z0 - 5); shop.add(plinth);
  // facade: glass panels + sliding door + sign
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xa9c4d6, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  for (const [x0, x1] of [[-W / 2, -1.2], [1.2, W / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, Hh - 0.6), glass); p.position.set((x0 + x1) / 2, (Hh - 0.6) / 2 + 0.1, z0); shop.add(p);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 3) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, Hh - 0.4, 0.1), steel); m.position.set(x, (Hh - 0.4) / 2, z0); shop.add(m); }
  }
  const doors = [];
  for (const s of [-1, 1]) {
    const d = new THREE.Group(); d.position.set(s * 0.6, 0, z0 + 0.02); shop.add(d);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 3.2), glass); pane.position.y = 1.7; d.add(pane);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.06), steel); fr.position.y = 3.3; d.add(fr);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.06), new THREE.MeshStandardMaterial({ color: 0xd0d3d8, metalness: 1, roughness: 0.2 })); handle.position.set(-s * 0.5, 1.4, 0.05); d.add(handle);
    d.userData.closedX = s * 0.6; d.userData.openX = s * 1.75; doors.push(d);
  }
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.95, 0.12), steel); fascia.position.set(0, Hh - 0.25, z0 + 0.32); shop.add(fascia);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.16), new THREE.MeshBasicMaterial({ map: signTexture(), toneMapped: false })); sign.position.set(0, Hh - 0.25, z0 + 0.39); shop.add(sign);
  const signLight = new THREE.PointLight(0xffe0b0, 6, 6, 1.5); signLight.position.set(0, Hh - 0.6, z0 + 1.5); shop.add(signLight);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 1 })); mat.position.set(0, 0.012, z0 + 0.75); shop.add(mat);
  // ramp from the bike lane to the door
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 2.4), promenade); ramp.position.set(SHOP.x, 0.03, -5.4); ramp.receiveShadow = true; scene.add(ramp);

  // bike route: along the lane, then left turn into the door
  const route = new THREE.CatmullRomCurve3([V3(-26, 0, -3.05), V3(0, 0, -3.05), V3(SHOP.x - 6, 0, -3.05), V3(SHOP.x - 2.2, 0, -3.3), V3(SHOP.x - 0.2, 0, -4.6), V3(SHOP.x, 0, -5.4)], false, 'catmullrom', 0.35);
  const inside = new THREE.CatmullRomCurve3([V3(SHOP.x, 0, -5.4), V3(SHOP.x, 0, -7.5), V3(SHOP.x, 0, -11.2)]);

  function update(dt, t) {
    seaMat.uniforms.uTime.value = t;
    anim.palms.forEach((c, i) => { c.rotation.z = Math.sin(t * 0.6 + i) * 0.04; c.rotation.x = Math.sin(t * 0.45 + i * 2) * 0.03; });
  }
  return { scene, sun, doors, route, inside, update, shopCenter: V3(SHOP.x, 2.2, SHOP.doorZ) };
}
