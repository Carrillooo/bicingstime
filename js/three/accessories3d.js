// ============================================================
// ACCESORIOS 3D PROCEDURALES (provisionales).
// Cada generador recibe los anclajes del vehículo y devuelve un grupo de "piezas";
// cada pieza se coloca en su punto de montaje para poder animar su instalación.
// ============================================================
import * as THREE from 'three';
import { mesh, tube, rod, cylZ, rbox, arcSector, extrudeProfile, V3 } from './vehicles3d.js';
import { hardware } from './materials.js';

const deg = (d) => (d * Math.PI) / 180;
let H;
function mats(hex) {
  H = H || hardware();
  const body = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex || '#121213'), roughness: 0.45, metalness: 0.25, clearcoat: 0.4 });
  const fabric = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex || '#121213'), roughness: 0.88, metalness: 0 });
  const alu = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex || '#9aa0a8'), roughness: 0.3, metalness: 1 });
  return { body, fabric, alu, H };
}
function part(pos, rotZ = 0) { const g = new THREE.Group(); g.position.copy(pos); g.rotation.z = rotZ; return g; }
function rounded(w, h, d, r, mat) {
  const s = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const bev = Math.min(r, d / 2) * 0.8;
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * bev), bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -(d - 2 * bev) / 2);
  return mesh(g, mat);
}
function lightInfo(obj, type, dir, power = 1) { obj.userData.light = { type, dir: dir.clone().normalize(), power }; return obj; }

const B = {
  // ---------------- BIKE ----------------
  bikeFrontLight(A, hex, prm = {}) {
    const { body, H } = mats(hex); const s = prm.size || 1; const root = new THREE.Group();
    const p = part(A.bar_light.p);
    const housing = mesh(new THREE.CylinderGeometry(0.019 * s, 0.021 * s, 0.09 * s, 24).rotateZ(Math.PI / 2), body); housing.position.y = 0.03; p.add(housing);
    if (prm.dual) { const h2 = housing.clone(); h2.position.z = 0.044; housing.position.z = -0.012; p.add(h2); }
    const lens = mesh(new THREE.CircleGeometry(0.017 * s, 24).rotateY(Math.PI / 2), H.lensFront); lens.position.set(0.046 * s, 0.03, housing.position.z); p.add(lens);
    if (prm.dual) { const l2 = lens.clone(); l2.position.z = 0.044; p.add(l2); }
    const clamp = rbox(0.02, 0.03, 0.02, H.black); clamp.position.y = 0.012; p.add(clamp);
    lightInfo(p, 'front', V3(1, -0.06, 0), prm.dual ? 1.8 : 1);
    root.add(p); return root;
  },
  bikeRearLight(A, hex, prm = {}) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const p = part(A.seatpost_light.p);
    if (prm.round) {
      const disc = cylZ(0.024, 0.022, body, 32).rotateY(Math.PI / 2); disc.position.x = -0.02; p.add(disc);
      const ring = mesh(new THREE.TorusGeometry(0.017, 0.0035, 8, 32).rotateY(Math.PI / 2), H.lensRear); ring.position.x = -0.032; p.add(ring);
    } else {
      const w = prm.wide ? 0.045 : 0.03, h = prm.wide ? 0.09 : 0.062;
      const b = rounded(w, h, 0.03, 0.01, body); b.rotation.y = Math.PI / 2; b.position.x = -0.012; p.add(b);
      const lens = rbox(0.004, h - 0.012, w - 0.008, H.lensRear); lens.position.x = -0.027; p.add(lens);
    }
    lightInfo(p, 'rear', V3(-1, 0, 0), prm.wide ? 1.3 : 1); root.add(p); return root;
  },
  saddleCover(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.saddle.p);
    const shell = mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), fabric);
    shell.scale.set(0.15, 0.03, 0.085); shell.position.set(-0.03, -0.012, 0); p.add(shell);
    const nose = mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), fabric); nose.scale.set(0.09, 0.022, 0.03); nose.position.set(0.08, -0.016, 0); p.add(nose);
    const led = rbox(0.006, 0.012, 0.04, H.lensRear); led.position.set(-0.178, -0.01, 0); p.add(led);
    lightInfo(led, 'rear', V3(-1, 0, 0), 0.6); root.add(p); return root;
  },
  handlebarBag(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.bar_bag.p);
    const bag = rounded(0.13, 0.15, 0.25, 0.03, fabric); p.add(bag);
    const win = rbox(0.09, 0.003, 0.2, new THREE.MeshPhysicalMaterial({ color: 0x0d1013, roughness: 0.05, clearcoat: 1 })); win.position.y = 0.077; p.add(win);
    const strap = rbox(0.004, 0.12, 0.02, H.black); strap.position.set(0.067, -0.01, 0.06); p.add(strap);
    const logo = cylZ(0.012, 0.004, H.alu, 20).rotateY(Math.PI / 2); logo.position.set(0.067, 0.02, -0.06); p.add(logo);
    root.add(p); return root;
  },
  frameBagSmall(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const a = A.toptube; const p = part(a.p, a.rotZ);
    const pts = [[0.07, -0.025], [-0.24, -0.025], [-0.2, -0.13], [0.03, -0.11]];
    const bag = extrudeProfile(pts, 0.055, fabric, { bevel: 0.014, sharp: true }); p.add(bag);
    const refl = rbox(0.18, 0.006, 0.058, new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.2, metalness: 0.6 })); refl.position.set(-0.08, -0.06, 0); p.add(refl);
    root.add(p); return root;
  },
  barTape(A, hex, prm = {}) {
    const root = new THREE.Group(); const curves = A.bar_tape?.extra?.curves || [];
    const mat = prm.reflective ? new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.25, metalness: 0.7 }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.75 });
    curves.forEach((pts) => { const p = part(V3(0, 0, 0)); p.add(tube(pts, 0.0145, mat, { seg: 60, radial: 12 })); root.add(p); });
    return root;
  },
  phoneMount(A, hex, prm = {}) {
    const { body, H } = mats(hex); const s = prm.scale || 1; const root = new THREE.Group();
    const p = part((A.stem_top || A.bar_center).p);
    p.add(cylZ(0.02 * s, 0.03 * s, H.black).rotateX(Math.PI / 2));
    const arm = rbox(0.018 * s, 0.05 * s, 0.018 * s, body); arm.position.y = 0.03 * s; p.add(arm);
    const cradle = new THREE.Group(); cradle.position.y = 0.065 * s; cradle.rotation.z = deg(62); p.add(cradle);
    const phone = rounded(0.155 * s, 0.075 * s, 0.009 * s, 0.01 * s, H.black); phone.rotation.x = -Math.PI / 2; phone.rotation.z = Math.PI / 2; cradle.add(phone);
    const screen = rbox(0.004, 0.065 * s, 0.14 * s, H.screen); screen.rotation.z = 0; screen.position.y = 0.0; screen.rotation.set(0, Math.PI / 2, Math.PI / 2); screen.position.x = -0.006 * s;
    const sc = rounded(0.145 * s, 0.067 * s, 0.002, 0.008 * s, H.screen); sc.rotation.x = -Math.PI / 2; sc.rotation.z = Math.PI / 2; sc.position.y = 0.0055 * s; cradle.add(sc);
    const frame = rounded(0.168 * s, 0.086 * s, 0.006 * s, 0.012 * s, body); frame.rotation.x = -Math.PI / 2; frame.rotation.z = Math.PI / 2; frame.position.y = -0.007 * s; cradle.add(frame);
    root.add(p); return root;
  },
  cycleComputer(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const p = part(A.stem_top.p.clone().add(V3(0.0, -0.012)));
    const arm = rbox(0.11, 0.012, 0.022, H.black); arm.position.x = 0.05; p.add(arm);
    const dev = rounded(0.078, 0.05, 0.018, 0.01, body); dev.rotation.x = -Math.PI / 2; dev.position.set(0.1, 0.018, 0); dev.rotation.y = 0; p.add(dev);
    const scr = rbox(0.058, 0.002, 0.038, H.screen); scr.position.set(0.1, 0.028, 0); p.add(scr);
    root.add(p); return root;
  },
  bottleCage(A, hex) {
    const { H } = mats(hex); const root = new THREE.Group(); const a = A.downtube; const p = part(a.p, a.rotZ);
    const r = a.extra.r || 0.03;
    for (const s of [-1, 1]) p.add(tube([V3(-0.075, r + 0.004, s * 0.012), V3(-0.07, r + 0.04, s * 0.04), V3(0.0, r + 0.05, s * 0.04), V3(0.06, r + 0.035, s * 0.036), V3(0.075, r + 0.012, s * 0.02)], 0.004, H.carbon, { seg: 24, radial: 6 }));
    const base = rbox(0.13, 0.006, 0.02, H.carbon); base.position.y = r + 0.003; p.add(base);
    root.add(p); return root;
  },
  bottle(A, hex) {
    const m = mats(hex); const root = new THREE.Group(); const a = A.downtube; const p = part(a.p, a.rotZ);
    const r = a.extra.r || 0.03;
    const prof = []; const L = 0.2;
    [[0, 0.0], [0.034, 0.002], [0.037, 0.03], [0.034, 0.08], [0.037, 0.13], [0.036, 0.175], [0.026, 0.192], [0.012, 0.2]].forEach(([rr, y]) => prof.push(new THREE.Vector2(rr, y)));
    const g = new THREE.LatheGeometry(prof, 32); g.rotateZ(-Math.PI / 2); g.translate(-L / 2, 0, 0);
    const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex), roughness: 0.35, clearcoat: 0.6 });
    const b = mesh(g, mat); b.position.y = r + 0.044; p.add(b);
    const cap = cylZ(0.012, 0.025, m.H.black).rotateZ(Math.PI / 2).rotateX(Math.PI / 2); cap.position.set(L / 2 + 0.01, r + 0.044, 0); p.add(cap);
    root.add(p); return root;
  },
  topTubeBag(A, hex, prm = {}) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const a = A.toptube; const p = part(a.p, a.rotZ);
    if (prm.phone) {
      for (const s of [-1, 1]) { const side = rounded(0.19, 0.08, 0.05, 0.02, fabric); side.position.set(0, 0.035, s * 0.032); p.add(side); }
      const win = rbox(0.17, 0.004, 0.09, new THREE.MeshPhysicalMaterial({ color: 0x0d1013, roughness: 0.05, clearcoat: 1 })); win.position.y = 0.077; p.add(win);
      const phone = rbox(0.15, 0.006, 0.072, H.screen); phone.position.y = 0.073; p.add(phone);
    } else {
      const bag = rounded(0.2, 0.085, 0.06, 0.025, fabric); bag.position.y = 0.04; p.add(bag);
      const zip = rbox(0.18, 0.004, 0.004, H.black); zip.position.y = 0.083; p.add(zip);
    }
    root.add(p); return root;
  },
  frameBag(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const tri = A.frame_triangle.extra.tri;
    const c = tri.reduce((acc, v) => acc.add(v), V3(0, 0)).multiplyScalar(1 / tri.length);
    const pts = tri.map((v) => [v.x - c.x, v.y - c.y]).map(([x, y]) => [x * 0.9, y * 0.9]);
    const p = part(c); const bag = extrudeProfile(pts, 0.065, fabric, { bevel: 0.018, sharp: true }); p.add(bag);
    const zip = extrudeProfile(pts.map(([x, y]) => [x * 0.75, y * 0.75 + 0.01]), 0.068, H.black, { bevel: 0.0, sharp: true }); zip.scale.set(1, 0.06, 1); zip.position.y = 0.02; p.add(zip);
    root.add(p); return root;
  },
  saddleBag(A, hex, prm = {}) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.under_saddle.p);
    const g = new THREE.CylinderGeometry(0.038, 0.048, 0.13, 20); g.rotateZ(Math.PI / 2); g.scale(1, 1, 1.15);
    const b = mesh(g, fabric); b.position.set(0, -0.048, 0); p.add(b);
    if (prm.light) { const led = cylZ(0.014, 0.008, H.lensRear, 20).rotateY(Math.PI / 2); led.position.set(-0.071, -0.05, 0); p.add(led); lightInfo(led, 'rear', V3(-1, 0, 0), 0.8); }
    if (prm.bottle) {
      const pocket = rounded(0.08, 0.05, 0.05, 0.015, fabric); pocket.position.set(-0.02, -0.06, 0.07); p.add(pocket);
      const bottle = cylZ(0.022, 0.11, new THREE.MeshPhysicalMaterial({ color: 0x9aa0a8, roughness: 0.3, metalness: 0.6 }), 20).rotateY(Math.PI / 2); bottle.position.set(-0.02, -0.04, 0.07); p.add(bottle);
    }
    root.add(p); return root;
  },
  bikeFenders(A, hex) {
    const { body } = mats(hex); const root = new THREE.Group(); const e = A.fenders.extra;
    const f = part(e.front); f.add(arcSector(0, 0, e.R + 0.016, e.R + 0.022, 20, 140, 0.065, body)); root.add(f);
    const r = part(e.rear); r.add(arcSector(0, 0, e.R + 0.016, e.R + 0.022, 35, 165, 0.07, body)); root.add(r);
    return root;
  },
  bikeMirror(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const end = A.bar_ends.extra.ends[0];
    const p = part(end); p.add(tube([V3(0, 0, 0), V3(-0.02, 0.03, -0.05), V3(-0.05, 0.08, -0.07)], 0.005, H.black, { seg: 10 }));
    const m = cylZ(0.029, 0.014, body, 24).rotateY(Math.PI / 2); m.position.set(-0.055, 0.1, -0.075); p.add(m);
    const glass = mesh(new THREE.CircleGeometry(0.026, 24).rotateY(-Math.PI / 2), H.chrome); glass.position.set(-0.063, 0.1, -0.075); p.add(glass);
    root.add(p); return root;
  },
  bell(A, hex) {
    const { alu, H } = mats(hex); const root = new THREE.Group(); const p = part(A.bell.p);
    const dome = mesh(new THREE.SphereGeometry(0.018, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), alu); dome.position.y = 0.018; p.add(dome);
    p.add(rbox(0.012, 0.02, 0.012, H.black).translateY(0.008)); root.add(p); return root;
  },
  uLock(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const a = A.seattube_mount; const p = part(a.p, a.rotZ);
    const off = -(a.extra.r + 0.03);
    const u = mesh(new THREE.TorusGeometry(0.055, 0.0085, 10, 32, Math.PI), H.black); u.rotation.z = -Math.PI / 2; u.position.set(0.09, off, 0); p.add(u);
    for (const s of [-1, 1]) p.add(rod(V3(0.09, off + s * 0.055, 0), V3(-0.1, off + s * 0.055, 0), 0.0085, H.black));
    const bar = rounded(0.03, 0.145, 0.034, 0.01, body); bar.position.set(-0.11, off, 0); p.add(bar);
    const br = rbox(0.03, Math.abs(off), 0.02, H.black); br.position.set(0, off / 2, 0); p.add(br);
    root.add(p); return root;
  },
  flatPedals(A, hex) {
    const { alu, H } = mats(hex); const root = new THREE.Group();
    for (const e of A.pedals.extra.ends) {
      const p = part(e); p.add(rbox(0.1, 0.016, 0.1, alu));
      for (let i = 0; i < 8; i++) { const pin = cylZ(0.0025, 0.01, H.chrome, 6).rotateX(Math.PI / 2); pin.position.set(-0.04 + (i % 4) * 0.027, 0.012 * (i < 4 ? 1 : -1), (i % 2 ? 0.035 : -0.035)); p.add(pin); }
      root.add(p);
    }
    return root;
  },
  grips(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group();
    A.bar_ends.extra.ends.forEach((e) => {
      const s = Math.sign(e.z);
      const p = part(e.clone().add(V3(0, 0, -s * 0.066)));
      p.add(cylZ(0.0195, 0.12, fabric, 18));
      for (const dz of [-0.063, 0.063]) p.add(cylZ(0.021, 0.008, H.alu, 18).translateZ(dz));
      root.add(p);
    });
    return root;
  },
  bikeRack(A, hex) {
    const { H } = mats(hex); const root = new THREE.Group(); const e = A.rack.extra; const p = part(A.rack.p);
    const top = rbox(0.36, 0.008, 0.11, H.black); p.add(top);
    for (const s of [-1, 1]) {
      p.add(rod(V3(0.15, 0, s * 0.05), V3(-0.18, 0, s * 0.05), 0.006, H.black));
      p.add(rod(V3(-0.17, 0, s * 0.055), new THREE.Vector3(e.axle.x - A.rack.p.x - 0.02, e.axle.y - A.rack.p.y, s * 0.075), 0.006, H.black));
      p.add(rod(V3(0.0, 0, s * 0.055), new THREE.Vector3(e.axle.x - A.rack.p.x + 0.02, e.axle.y - A.rack.p.y, s * 0.075), 0.006, H.black));
      p.add(rod(V3(0.15, 0, s * 0.03), new THREE.Vector3(e.stay.x - A.rack.p.x, e.stay.y - A.rack.p.y - 0.02, s * 0.03), 0.005, H.black));
    }
    root.add(p); return root;
  },
  bikePannier(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.rack.p.clone().add(V3(-0.04, -0.13, 0.115)));
    const bag = rounded(0.3, 0.32, 0.12, 0.03, fabric); p.add(bag);
    const flap = rounded(0.31, 0.1, 0.125, 0.03, H.black); flap.position.y = 0.12; p.add(flap);
    const refl = rbox(0.2, 0.012, 0.002, H.lensRear); refl.position.set(0, -0.06, 0.062); p.add(refl);
    root.add(p); return root;
  },

  // ---------------- MOTO ----------------
  barEndMirrors(A, hex) {
    const { alu, H } = mats(hex); const root = new THREE.Group();
    A.bar_ends.extra.ends.forEach((e) => {
      const s = Math.sign(e.z); const p = part(e);
      p.add(cylZ(0.016, 0.03, H.black, 16).translateZ(s * 0.015));
      p.add(tube([V3(0, 0, s * 0.03), V3(-0.01, -0.01, s * 0.07), V3(-0.04, -0.005, s * 0.1)], 0.007, alu, { seg: 10 }));
      const m = mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 32).rotateZ(Math.PI / 2), alu); m.position.set(-0.05, 0.0, s * 0.12); m.rotation.y = s * 0.25; p.add(m);
      const g = mesh(new THREE.CircleGeometry(0.038, 32).rotateY(-Math.PI / 2), H.chrome); g.position.set(-0.06, 0.0, s * 0.12 + s * 0.002); g.rotation.y = s * 0.25; p.add(g);
      root.add(p);
    });
    return root;
  },
  auxLights(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const a = A.aux_lights;
    for (const s of [-1, 1]) {
      const p = part(a.p.clone().add(V3(0.02, -0.02, s * (a.extra.half + 0.075))));
      const housing = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.06, 24).rotateZ(Math.PI / 2), body); p.add(housing);
      const lens = mesh(new THREE.CircleGeometry(0.029, 24).rotateY(Math.PI / 2), H.lensFront); lens.position.x = 0.031; p.add(lens);
      p.add(rod(V3(-0.01, 0, 0), V3(-0.015, 0, -s * 0.07), 0.006, H.black));
      lightInfo(p, 'aux', V3(1, -0.05, s * 0.12), 1.4); root.add(p);
    }
    return root;
  },
  tankBag(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.tank.p);
    const bag = rounded(0.28, 0.13, 0.24, 0.04, fabric); bag.position.y = 0.06; bag.rotation.z = deg(-6); p.add(bag);
    const win = rbox(0.18, 0.004, 0.16, new THREE.MeshPhysicalMaterial({ color: 0x0d1013, roughness: 0.05, clearcoat: 1 })); win.position.set(0.0, 0.127, 0); win.rotation.z = deg(-6); p.add(win);
    const strap = rbox(0.3, 0.006, 0.02, H.black); strap.position.set(0, 0.02, 0.125); p.add(strap);
    root.add(p); return root;
  },
  tailBag(A, hex) {
    const { fabric, H } = mats(hex); const root = new THREE.Group(); const p = part(A.tail.p);
    const bag = rounded(0.3, 0.19, 0.28, 0.06, fabric); bag.position.y = 0.1; p.add(bag);
    for (const dx of [-0.08, 0.08]) { const st = rbox(0.022, 0.2, 0.3, H.black); st.position.set(dx, 0.1, 0); st.scale.set(1, 1.02, 1.02); p.add(st); }
    root.add(p); return root;
  },
  topCase(A, hex) {
    const { alu, H } = mats(hex); const root = new THREE.Group(); const p = part(A.tail.p.clone().add(V3(-0.05, 0)));
    const box = rounded(0.4, 0.3, 0.36, 0.03, alu); box.position.y = 0.16; p.add(box);
    const lid = rbox(0.405, 0.012, 0.365, H.black); lid.position.y = 0.2; p.add(lid);
    const refl = rbox(0.004, 0.025, 0.2, H.lensRear); refl.position.set(-0.203, 0.1, 0); p.add(refl);
    const base = rbox(0.3, 0.02, 0.24, H.black); base.position.y = 0.0; p.add(base);
    root.add(p); return root;
  },
  panniers(A, hex) {
    const { alu, H } = mats(hex); const root = new THREE.Group(); const a = A.sides;
    for (const s of [-1, 1]) {
      const p = part(a.p.clone().add(V3(0, 0, s * (a.extra.half + 0.1))));
      const box = rounded(0.44, 0.36, 0.17, 0.025, alu); p.add(box);
      const lid = rbox(0.445, 0.015, 0.175, H.black); lid.position.y = 0.12; p.add(lid);
      const corner = rbox(0.02, 0.36, 0.175, H.black); corner.position.x = -0.215; p.add(corner);
      p.add(tube([V3(0.2, 0.17, -s * 0.09), V3(0.24, 0.0, -s * 0.09), V3(0.18, -0.18, -s * 0.09), V3(-0.2, -0.18, -s * 0.09)], 0.008, H.black, { seg: 20 }));
      root.add(p);
    }
    return root;
  },
  crashBars(A, hex) {
    const { body } = mats(hex); const root = new THREE.Group(); const a = A.protection; const h = a.extra.half + 0.05;
    for (const s of [-1, 1]) {
      const p = part(V3(0, 0, 0));
      p.add(tube([V3(0.4, 0.78, s * 0.12), V3(0.5, 0.68, s * h * 0.9), V3(0.52, 0.5, s * h), V3(0.46, 0.3, s * h), V3(0.3, 0.24, s * h * 0.9), V3(0.12, 0.26, s * 0.14)], 0.0125, body, { seg: 50 }));
      p.add(tube([V3(0.5, 0.62, s * h * 0.95), V3(0.36, 0.6, s * h * 0.9), V3(0.24, 0.6, s * 0.15)], 0.011, body, { seg: 20 }));
      root.add(p);
    }
    return root;
  },
  frameSliders(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const a = A.protection;
    for (const s of [-1, 1]) {
      const p = part(V3(0.1, 0.56, s * (a.extra.half + 0.05)));
      p.add(cylZ(0.012, 0.05, H.alu, 12).translateZ(-s * 0.02));
      const puck = cylZ(0.028, 0.045, body, 24); puck.position.z = s * 0.025; p.add(puck);
      root.add(p);
    }
    return root;
  },
  tallScreen(A, hex) {
    const kind = A.screen.extra.kind; const root = new THREE.Group();
    const pts = kind === 'adv'
      ? [[0.63, 1.06], [0.49, 1.38], [0.41, 1.41], [0.44, 1.31], [0.55, 1.04]]
      : [[0.73, 0.925], [0.57, 1.12], [0.46, 1.17], [0.48, 1.1], [0.6, 0.97]];
    const mat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(hex), roughness: 0.04, transparent: true, opacity: 0.42, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const sc = extrudeProfile(pts, (A.screen.extra.w || 0.25) + 0.02, mat, { bevel: 0.004, taper: (x, y) => 1 - 0.3 * Math.min(1, Math.max(0, (y - 0.95) / 0.4)) });
    sc.castShadow = false;
    const p = part(V3(0, 0, 0)); p.add(sc); root.add(p); return root;
  },
  handguards(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group();
    A.bar_ends.extra.ends.forEach((e) => {
      const s = Math.sign(e.z); const p = part(e.clone().add(V3(0.0, 0, -s * 0.05)));
      const shell = mesh(new THREE.SphereGeometry(0.09, 24, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2), body);
      shell.scale.set(1.0, 0.75, 0.9); shell.rotation.z = -Math.PI / 2; shell.rotation.y = Math.PI / 2; shell.position.set(0.04, 0.0, s * 0.01); p.add(shell);
      p.add(rod(V3(0.0, 0, s * 0.06), V3(0.08, 0.0, -s * 0.11), 0.006, H.alu));
      root.add(p);
    });
    return root;
  },
  discLock(A, hex) {
    const { body, H } = mats(hex); const root = new THREE.Group(); const a = A.disc;
    const ang = deg(60); const p = part(a.p.clone().add(V3(Math.cos(ang) * (a.extra.r - 0.02), Math.sin(ang) * (a.extra.r - 0.02), -0.012)));
    p.rotation.z = ang;
    const blk = rounded(0.07, 0.045, 0.04, 0.012, body); p.add(blk);
    p.add(cylZ(0.006, 0.05, H.chrome, 10));
    root.add(p); return root;
  },
};

export const ACCESSORY_BUILDERS = Object.keys(B);
export function buildAccessory(build, anchors, hex, params) {
  const fn = B[build]; if (!fn) return null;
  const g = fn(anchors, hex, params || {}); g.name = 'acc:' + build;
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.accessory = true; } });
  return g;
}
