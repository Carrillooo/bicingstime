// ============================================================
// MODELOS PROVISIONALES PROCEDURALES (bicicletas y motos).
// Se usan mientras no existan los GLB profesionales en assets/models/.
// Ejes: X = hacia delante, Y = arriba, Z = lado derecho. Suelo en y = 0.
// Cada modelo expone: pinturas por zona, ruedas (para girar), anclajes de accesorios,
// piezas ocultables (tags), luces de serie, grupos para vista explosionada y cámara de conductor.
// ============================================================
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePaint, hardware } from './materials.js';

const V3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const deg = (d) => (d * Math.PI) / 180;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, cast = true) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = false; return m;
}
function tube(points, r, mat, { closed = false, seg = 48, radial = 12, tension = 0.5 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', tension);
  return mesh(new THREE.TubeGeometry(curve, seg, r, radial, closed), mat);
}
function rod(a, b, r, mat, radial = 12) {
  const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, radial), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  return m;
}
function cylZ(r, len, mat, seg = 32) { const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2); return mesh(g, mat); }
function rbox(w, h, d, mat) { return mesh(new THREE.BoxGeometry(w, h, d), mat); }

// Smooth closed shape from 2D points, extruded across Z (width), optionally tapered.
export { mesh, tube, rod, cylZ, rbox, arcSector, sstep, V3 };
export function extrudeProfile(pts, width, mat, { bevel = 0.03, bevelT, taper = null, segs = 5, curveSegments = 40, sharp = false } = {}) {
  const shape = new THREE.Shape();
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  shape.moveTo(v[0].x, v[0].y);
  if (sharp) { v.slice(1).forEach((p) => shape.lineTo(p.x, p.y)); shape.closePath(); }
  else shape.splineThru([...v.slice(1), v[0].clone()]);
  const bt = bevelT ?? bevel;
  const depth = Math.max(0.001, width - 2 * bt);
  let geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bt, bevelSize: bevel, bevelSegments: segs, curveSegments, steps: 1 });
  geo.translate(0, 0, -depth / 2);
  if (taper) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * taper(pos.getX(i), pos.getY(i)));
  }
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4);
  geo.computeVertexNormals();
  return mesh(geo, mat);
}
function arcSector(cx, cy, r0, r1, a0, a1, width, mat, bevel = 0.004) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, deg(a0), deg(a1), false);
  s.absarc(0, 0, r0, deg(a1), deg(a0), true);
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 32 });
  g.translate(0, 0, -width / 2);
  const m = mesh(g, mat); m.position.set(cx, cy, 0); return m;
}
function helix(a, b, radius, turns, wire, mat) {
  const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length(); const pts = [];
  const n = turns * 24;
  for (let i = 0; i <= n; i++) { const t = i / n; const ang = t * turns * Math.PI * 2; pts.push(V3(Math.cos(ang) * radius, t * len, Math.sin(ang) * radius)); }
  const m = tube(pts, wire, mat, { seg: n * 2, radial: 6 });
  m.position.copy(a); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize());
  return m;
}
function instancedSpokes(count, fn, mat, r = 0.0012) {
  const geo = new THREE.CylinderGeometry(r, r, 1, 5);
  const im = new THREE.InstancedMesh(geo, mat, count); im.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const [a, b] = fn(i); const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
    q.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); s.set(1, len, 1);
    m.compose(a.clone().addScaledVector(d, 0.5), q, s); im.setMatrixAt(i, m);
  }
  return im;
}
function anchor(p, extra = {}, rotZ = 0) { return { p: p.clone(), rotZ, extra }; }

// ============================================================
// BICICLETAS
// ============================================================
const BIKE_KINDS = {
  mtb: { r: 0.372, tw: 0.058, wb: 1.19, ha: 65.5, fork: 0.555, bbDrop: 0.035, cs: 0.435, stLen: 0.43, stA: 75, ht: 0.11, post: 0.2, bar: 'flat', barW: 0.39, stem: 0.05, susp: true, knobs: true, fenders: false, spokes: 28, rotor: 0.09 },
  road: { r: 0.345, tw: 0.026, wb: 0.99, ha: 72.5, fork: 0.395, bbDrop: 0.07, cs: 0.41, stLen: 0.52, stA: 73.5, ht: 0.15, post: 0.15, bar: 'drop', barW: 0.21, stem: 0.11, susp: false, knobs: false, fenders: false, spokes: 20, rotor: 0.08 },
  urban: { r: 0.35, tw: 0.042, wb: 1.08, ha: 69, fork: 0.43, bbDrop: 0.06, cs: 0.45, stLen: 0.47, stA: 72, ht: 0.17, post: 0.17, bar: 'riser', barW: 0.33, stem: 0.06, susp: false, knobs: false, fenders: true, spokes: 32, rotor: 0.08 },
};

function bikeWheel(K, H, paints, isRear) {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin);
  const R = K.r, tw = K.tw;
  spin.add(mesh(new THREE.TorusGeometry(R - tw, tw, 18, 96), H.rubber));
  if (K.knobs) {
    const kg = new THREE.BoxGeometry(0.02, 0.016, 0.018);
    const n = 64, im = new THREE.InstancedMesh(kg, H.tread, n * 3); im.castShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    let k = 0;
    for (let i = 0; i < n; i++) for (const zz of [-1, 0, 1]) {
      const a = (i / n) * Math.PI * 2 + (zz === 0 ? Math.PI / n : 0);
      const rr = R - 0.002 - Math.abs(zz) * 0.012;
      q.setFromAxisAngle(V3(0, 0, 1), a);
      m.compose(V3(Math.cos(a) * rr, Math.sin(a) * rr, zz * tw * 0.62), q, V3(1, 1, 1)); im.setMatrixAt(k++, m);
    }
    spin.add(im);
  }
  const rimR = R - 2 * tw + 0.006;
  const rim = mesh(new THREE.TorusGeometry(rimR, 0.014, 10, 96), paints.wheels); rim.scale.z = tw > 0.04 ? 1.5 : 1.1; spin.add(rim);
  if (!K.knobs) { const deep = mesh(new THREE.TorusGeometry(rimR - 0.02, 0.022, 10, 96), paints.wheels); deep.scale.z = 0.55; spin.add(deep); }
  const n = K.spokes;
  spin.add(instancedSpokes(n, (i) => {
    const side = i % 2 ? 1 : -1; const a = (i / n) * Math.PI * 2;
    return [V3(Math.cos(a) * 0.028, Math.sin(a) * 0.028, side * 0.03), V3(Math.cos(a + side * 0.22) * (rimR - 0.012), Math.sin(a + side * 0.22) * (rimR - 0.012), 0)];
  }, H.satin));
  spin.add(cylZ(0.018, 0.11, H.darkAlu)); spin.add(cylZ(0.032, 0.004, H.darkAlu).translateZ(0.03)); spin.add(cylZ(0.032, 0.004, H.darkAlu).translateZ(-0.03));
  const rotor = mesh(new THREE.RingGeometry(K.rotor - 0.022, K.rotor, 48), H.disc); rotor.position.z = -0.055; spin.add(rotor);
  const spider = cylZ(K.rotor - 0.03, 0.004, H.black, 6); spider.position.z = -0.055; spin.add(spider);
  if (isRear) for (let i = 0; i < 9; i++) { const c = cylZ(0.05 - i * 0.004, 0.002, H.alu, 24); c.position.z = 0.028 + i * 0.0035; spin.add(c); }
  return { g, spin, R };
}

export function buildBike(def) {
  const K = BIKE_KINDS[def.kind] || BIKE_KINDS.mtb;
  const H = hardware();
  const d = def.defaults, f = def.finishes;
  const paints = {
    primary: makePaint(d.primary, f.primary), secondary: makePaint(d.secondary, f.secondary),
    wheels: makePaint(d.wheels, f.wheels), accent: makePaint(d.accent, f.accent),
  };
  const root = new THREE.Group(); root.name = def.id;
  const G = { frame: new THREE.Group(), front: new THREE.Group(), rear: new THREE.Group(), drive: new THREE.Group(), seat: new THREE.Group() };
  Object.values(G).forEach((g) => root.add(g));
  const tags = { pedals: [], grips: [], stockFenders: [] };

  const Ar = V3(-K.wb / 2, K.r), Af = V3(K.wb / 2, K.r);
  const BB = V3(Ar.x + K.cs, K.r - K.bbDrop);
  const ha = deg(K.ha), dF = V3(-Math.cos(ha), Math.sin(ha));
  const crown = Af.clone().addScaledVector(dF, K.fork);
  const HTb = crown.clone().addScaledVector(dF, 0.02), HTt = HTb.clone().addScaledVector(dF, K.ht);
  const sA = deg(K.stA), dS = V3(-Math.cos(sA), Math.sin(sA));
  const STt = BB.clone().addScaledVector(dS, K.stLen);

  // ---- frame (primary) ----
  const P = paints.primary;
  const ttFront = HTt.clone().addScaledVector(dF, -0.02), ttRear = STt.clone().addScaledVector(dS, -0.035);
  const ttMid = ttFront.clone().lerp(ttRear, 0.5); if (def.kind === 'mtb') ttMid.y += 0.012;
  G.frame.add(tube([ttFront, ttMid, ttRear], def.kind === 'road' ? 0.02 : 0.022, P, { seg: 24 }));
  const dtTop = HTb.clone().addScaledVector(dF, 0.012), dtBot = BB.clone().add(V3(0.03, 0.03));
  G.frame.add(tube([dtTop, dtTop.clone().lerp(dtBot, 0.5).add(V3(0, def.kind === 'mtb' ? -0.01 : 0)), dtBot], def.kind === 'road' ? 0.026 : 0.031, P, { seg: 24 }));
  G.frame.add(rod(BB, STt, 0.0175, P));
  G.frame.add(rod(HTb.clone().addScaledVector(dF, -0.005), HTt.clone().addScaledVector(dF, 0.005), 0.026, P, 20));
  G.frame.add(cylZ(0.024, 0.085, P).translateX(BB.x).translateY(BB.y));
  for (const s of [-1, 1]) {
    G.frame.add(tube([BB.clone().setZ(s * 0.035), BB.clone().lerp(Ar, 0.5).setZ(s * 0.06), Ar.clone().setZ(s * 0.068)], 0.011, P, { seg: 16 }));
    const ssTop = STt.clone().addScaledVector(dS, -0.045).setZ(s * 0.018);
    G.frame.add(tube([ssTop, ssTop.clone().lerp(Ar, 0.5).setZ(s * 0.055), Ar.clone().setZ(s * 0.066)], 0.0095, P, { seg: 16 }));
  }
  // decal bands (accent) on down tube
  const dtDir = new THREE.Vector3().subVectors(dtTop, dtBot).normalize();
  for (const t of [0.35, 0.42]) {
    const band = mesh(new THREE.CylinderGeometry(0.0325, 0.0325, 0.025, 20), paints.accent);
    band.position.copy(dtBot.clone().lerp(dtTop, t)); band.quaternion.setFromUnitVectors(V3(0, 1, 0), dtDir); G.frame.add(band);
  }
  // headset
  G.frame.add(rod(HTt, HTt.clone().addScaledVector(dF, 0.012), 0.028, H.black));

  // ---- fork / front end (secondary) ----
  const steerTop = HTt.clone().addScaledVector(dF, 0.035);
  G.front.add(rod(HTt, steerTop, 0.016, H.black));
  if (K.susp) {
    const crownBox = rbox(0.05, 0.03, 0.17, H.black); crownBox.position.copy(crown); crownBox.rotation.z = Math.atan2(dF.y, dF.x) - Math.PI / 2; G.front.add(crownBox);
    for (const s of [-1, 1]) {
      const st0 = crown.clone().setZ(s * 0.066), st1 = crown.clone().addScaledVector(dF, -0.2).setZ(s * 0.066);
      G.front.add(rod(st0, st1, 0.0175, H.gold));
      const l0 = crown.clone().addScaledVector(dF, -0.17).setZ(s * 0.066), l1 = Af.clone().addScaledVector(dF, -0.01).setZ(s * 0.066);
      G.front.add(rod(l0, l1, 0.0215, paints.secondary));
    }
    const arch = mesh(new THREE.TorusGeometry(0.066, 0.012, 8, 24, Math.PI), paints.secondary);
    arch.position.copy(crown.clone().addScaledVector(dF, -0.2)).add(V3(0.025, 0)); arch.rotation.y = Math.PI / 2; G.front.add(arch);
  } else {
    for (const s of [-1, 1]) {
      const c0 = crown.clone().setZ(s * 0.04); const mid = crown.clone().lerp(Af, 0.5).add(V3(0.015, 0)).setZ(s * 0.05); const a1 = Af.clone().setZ(s * 0.052);
      G.front.add(tube([c0, mid, a1], def.kind === 'road' ? 0.012 : 0.014, paints.secondary, { seg: 16 }));
    }
    const cr = rbox(0.045, 0.03, 0.1, paints.secondary); cr.position.copy(crown); G.front.add(cr);
  }
  // stem + bar
  const stemEnd = steerTop.clone().add(V3(K.stem, def.kind === 'urban' ? 0.03 : 0.008));
  G.front.add(rod(steerTop, stemEnd, 0.017, H.black));
  const bc = stemEnd.clone(); const barPts = [];
  const tapeCurves = [];
  if (K.bar === 'flat') {
    for (const s of [-1, 1]) G.front.add(tube([bc, bc.clone().add(V3(-0.004, 0.008, s * 0.12)), bc.clone().add(V3(-0.02, 0.018, s * K.barW))], 0.011, H.black, { seg: 12 }));
    barPts.push(...[-1, 1].map((s) => bc.clone().add(V3(-0.02, 0.018, s * K.barW))));
  } else if (K.bar === 'drop') {
    for (const s of [-1, 1]) {
      const dropPts = [bc.clone().add(V3(0, 0, s * 0.03)), bc.clone().add(V3(0, 0.002, s * 0.16)), bc.clone().add(V3(0.05, 0, s * 0.205)), bc.clone().add(V3(0.085, -0.06, s * 0.21)), bc.clone().add(V3(0.05, -0.12, s * 0.21)), bc.clone().add(V3(-0.03, -0.12, s * 0.21))];
      G.front.add(tube([bc, ...dropPts.slice(1)], 0.012, H.black, { seg: 40 })); tapeCurves.push(dropPts);
      const hood = rbox(0.06, 0.035, 0.03, H.black); hood.position.copy(bc.clone().add(V3(0.075, 0.015, s * 0.205))); hood.rotation.z = -0.3; G.front.add(hood);
      const lever = rbox(0.012, 0.09, 0.012, H.black); lever.position.copy(bc.clone().add(V3(0.1, -0.03, s * 0.205))); lever.rotation.z = 0.25; G.front.add(lever);
    }
    barPts.push(...[-1, 1].map((s) => bc.clone().add(V3(-0.03, -0.12, s * 0.21))));
  } else {
    for (const s of [-1, 1]) G.front.add(tube([bc, bc.clone().add(V3(0, 0.03, s * 0.09)), bc.clone().add(V3(-0.06, 0.05, s * 0.25)), bc.clone().add(V3(-0.1, 0.05, s * K.barW))], 0.011, H.black, { seg: 20 }));
    barPts.push(...[-1, 1].map((s) => bc.clone().add(V3(-0.1, 0.05, s * K.barW))));
  }
  if (K.bar !== 'drop') {
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const end = barPts[i];
      const grip = cylZ(0.0165, 0.13, H.rubber, 16); grip.position.copy(end).add(V3(0, 0, -s * 0.065)); G.front.add(grip); tags.grips.push(grip);
      const lever = rbox(0.1, 0.008, 0.016, H.black); lever.position.copy(end).add(V3(0.04, -0.01, -s * 0.16)); lever.rotation.y = s * 0.25; G.front.add(lever);
      const clamp = cylZ(0.019, 0.025, H.black, 12); clamp.position.copy(end).add(V3(0, 0, -s * 0.15)); G.front.add(clamp);
    }
  }
  // front wheel
  const fw = bikeWheel(K, H, paints, false); fw.g.position.copy(Af); G.front.add(fw.g);
  const fCal = rbox(0.05, 0.03, 0.02, H.black); fCal.position.copy(Af).add(V3(-0.04, 0.07, -0.07)); fCal.rotation.z = 0.6; G.front.add(fCal);

  // ---- rear wheel ----
  const rw = bikeWheel(K, H, paints, true); rw.g.position.copy(Ar); G.rear.add(rw.g);
  const rCal = rbox(0.05, 0.03, 0.02, H.black); rCal.position.copy(Ar).add(V3(0.06, 0.06, -0.07)); rCal.rotation.z = -0.5; G.rear.add(rCal);

  // ---- drivetrain (right side, +Z) ----
  const ring = mesh(new THREE.TorusGeometry(0.088, 0.005, 6, 64), H.satin); ring.position.copy(BB).setZ(0.052); G.drive.add(ring);
  const ringDisc = cylZ(0.084, 0.004, H.darkAlu, 48); ringDisc.position.copy(BB).setZ(0.052); G.drive.add(ringDisc);
  const crankLen = 0.17;
  const pedalsAt = [];
  for (const [s, ang] of [[1, deg(-20)], [-1, deg(160)]]) {
    const end = BB.clone().add(V3(Math.cos(ang) * crankLen, Math.sin(ang) * crankLen, s * 0.072));
    const arm = rod(BB.clone().setZ(s * 0.068), end, 0.012, H.black); arm.scale.set(1.4, 1, 0.8); G.drive.add(arm);
    const pedal = rbox(0.09, 0.016, 0.085, H.black); pedal.position.copy(end).setZ(s * 0.125); G.drive.add(pedal); tags.pedals.push(pedal);
    pedalsAt.push(end.clone().setZ(s * 0.125));
  }
  const chainPts = [V3(BB.x, BB.y + 0.088), V3(Ar.x + 0.05, Ar.y + 0.052), V3(Ar.x - 0.005, Ar.y + 0.05), V3(Ar.x - 0.05, Ar.y + 0.005),
    V3(Ar.x - 0.02, Ar.y - 0.045), V3(Ar.x + 0.03, Ar.y - 0.11), V3(Ar.x + 0.06, Ar.y - 0.15), V3(BB.x - 0.02, BB.y - 0.088), V3(BB.x + 0.088, BB.y)].map((v) => v.setZ(0.05));
  G.drive.add(tube(chainPts, 0.0045, H.satin, { closed: true, seg: 160, radial: 6 }));
  const der = rbox(0.05, 0.07, 0.016, H.black); der.position.set(Ar.x + 0.04, Ar.y - 0.11, 0.05); der.rotation.z = 0.4; G.drive.add(der);

  // ---- seat ----
  const postTop = STt.clone().addScaledVector(dS, K.post);
  G.seat.add(rod(STt.clone().addScaledVector(dS, -0.04), postTop, 0.0136, H.black));
  const sh = new THREE.Shape();
  sh.moveTo(0.14, 0); sh.bezierCurveTo(0.14, 0.022, 0.06, 0.026, 0.0, 0.03); sh.bezierCurveTo(-0.07, 0.05, -0.13, 0.075, -0.135, 0.06);
  sh.bezierCurveTo(-0.15, 0.03, -0.15, -0.03, -0.135, -0.06); sh.bezierCurveTo(-0.13, -0.075, -0.07, -0.05, 0.0, -0.03); sh.bezierCurveTo(0.06, -0.026, 0.14, -0.022, 0.14, 0);
  const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 24 });
  sg.rotateX(-Math.PI / 2);
  const saddle = mesh(sg, H.seat); saddle.position.copy(postTop).add(V3(0.01, 0.01, 0)); G.seat.add(saddle);
  const trim = mesh(new THREE.BoxGeometry(0.12, 0.004, 0.012), paints.accent); trim.position.copy(postTop).add(V3(-0.03, 0.058, 0)); G.seat.add(trim);

  // ---- stock fenders (urban) ----
  if (K.fenders) {
    const ff = arcSector(Af.x, Af.y, K.r + 0.012, K.r + 0.02, 15, 150, 0.06, paints.secondary); G.front.add(ff); tags.stockFenders.push(ff);
    const rf = arcSector(Ar.x, Ar.y, K.r + 0.012, K.r + 0.02, 30, 175, 0.06, paints.secondary); G.rear.add(rf); tags.stockFenders.push(rf);
    const guard = mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 48, Math.PI), H.black); guard.position.copy(BB).setZ(0.07); guard.rotation.z = Math.PI; G.drive.add(guard);
  }

  // ---- anchors ----
  const ttDir = new THREE.Vector3().subVectors(ttFront, ttRear).normalize();
  const dtUp = new THREE.Vector3().subVectors(dtTop, dtBot).normalize();
  const stUp = dS.clone();
  const anchors = {
    stem_top: anchor(steerTop.clone().lerp(stemEnd, 0.55).add(V3(0, 0.022))),
    bar_light: anchor(bc.clone().add(V3(0.03, 0.0, 0.07))),
    bar_bag: anchor(bc.clone().add(V3(0.075, -0.075, 0)), { drop: K.bar === 'drop' }),
    bar_tape: anchor(bc.clone(), { curves: tapeCurves }),
    saddle: anchor(postTop.clone().add(V3(0.0, 0.05, 0))),
    bar_ends: anchor(bc.clone(), { half: K.bar === 'drop' ? 0.21 : K.barW, ends: barPts.map((p) => p.clone()), y: barPts[0].y, x: barPts[0].x }),
    bell: anchor(bc.clone().add(V3(-0.006, 0.01, -0.12))),
    seatpost_light: anchor(STt.clone().addScaledVector(dS, K.post * 0.45).add(V3(-0.02, 0))),
    under_saddle: anchor(postTop.clone().add(V3(-0.07, -0.005))),
    toptube: anchor(ttFront.clone().lerp(ttRear, 0.22).add(V3(0, 0.024)), {}, Math.atan2(ttDir.y, ttDir.x)),
    downtube: anchor(dtBot.clone().lerp(dtTop, 0.45), { r: 0.031 }, Math.atan2(dtUp.y, dtUp.x)),
    seattube_mount: anchor(BB.clone().lerp(STt, 0.42), { r: 0.018 }, Math.atan2(stUp.y, stUp.x)),
    frame_triangle: anchor(V3(0, 0), { tri: [ttFront.clone().addScaledVector(ttDir, -0.03), dtTop.clone().addScaledVector(dtUp, -0.06), BB.clone().add(V3(0.06, 0.07)), ttRear.clone().addScaledVector(stUp, -0.06)] }),
    pedals: anchor(BB.clone(), { ends: pedalsAt }),
    fenders: anchor(V3(0, 0), { front: Af.clone(), rear: Ar.clone(), R: K.r }),
    rack: anchor(Ar.clone().add(V3(0.02, K.r + 0.06)), { axle: Ar.clone(), stay: STt.clone().addScaledVector(dS, -0.045), R: K.r }),
    hs_bar: anchor(bc.clone().add(V3(0, 0.03, 0.16))),
    hs_saddle: anchor(postTop.clone().add(V3(-0.02, 0.07))),
    hs_frame: anchor(ttMid.clone().add(V3(0, 0.03))),
    hs_wheel: anchor(Af.clone().add(V3(0.12, 0.12, 0.05))),
    hs_fork: anchor(crown.clone().lerp(Af, 0.45).setZ(0.08)),
    hs_bb: anchor(BB.clone().setZ(0.14)),
    hs_downtube: anchor(dtBot.clone().lerp(dtTop, 0.45).add(V3(-0.04, 0.05))),
    hs_front: anchor(bc.clone().add(V3(0.08, 0.02))),
    hs_rear: anchor(Ar.clone().add(V3(-0.05, K.r + 0.08))),
  };
  return finalize(root, {
    def, paints, tags, anchors,
    wheels: [{ spin: fw.spin, R: K.r }, { spin: rw.spin, R: K.r }],
    explode: [{ obj: G.front, dir: V3(0.35, 0.05, 0) }, { obj: G.rear, dir: V3(-0.35, 0, 0) }, { obj: G.seat, dir: V3(0, 0.3, 0) }, { obj: G.drive, dir: V3(0, -0.05, 0.3) }],
    stockLights: [],
    rider: { eye: V3(bc.x - 0.42, postTop.y + 0.62, 0), look: V3(bc.x + 4, 0.5, 0) },
    xrayParts: [G.frame],
  });
}

// ============================================================
// MOTOS
// ============================================================
const MOTO_KINDS = {
  sport: {
    Af: [0.7, 0.3], Rf: 0.3, wf: 0.125, Ar: [-0.7, 0.315], Rr: 0.315, wr: 0.19, rake: 24, fork: 0.74, pivot: [-0.14, 0.45],
    wheel: 'cast', bar: { type: 'clip', x: 0.33, y: 0.925, half: 0.35 }, head: 'twin', mirrors: 'fairing', frame: 'spar', exhaust: 'side', rack: false, skid: false,
    fairing: [[0.88, 0.8], [0.72, 0.93], [0.57, 0.985], [0.48, 0.9], [0.4, 0.8], [0.3, 0.74], [0.12, 0.66], [-0.02, 0.5], [-0.08, 0.32], [0.02, 0.19], [0.3, 0.19], [0.36, 0.3], [0.4, 0.44], [0.46, 0.54], [0.58, 0.63], [0.74, 0.645], [0.85, 0.69]],
    fairW: 0.38, fairTaper: (x, y) => (1 - 0.48 * sstep(0.55, 0.9, x)) * (1 - 0.28 * sstep(0.4, 0.18, y)),
    stripe: [[0.86, 0.735], [0.6, 0.69], [0.22, 0.5], [0.0, 0.31], [0.07, 0.28], [0.26, 0.45], [0.62, 0.655], [0.86, 0.7]],
    tank: [[0.02, 0.8], [0.1, 0.93], [0.24, 0.96], [0.36, 0.925], [0.4, 0.84], [0.3, 0.78], [0.06, 0.76]], tankW: 0.32,
    seat: [[-0.32, 0.82], [0.04, 0.8], [0.06, 0.845], [-0.12, 0.862], [-0.34, 0.888]], seatW: 0.25,
    tail: [[-0.18, 0.74], [-0.3, 0.84], [-0.6, 0.95], [-0.885, 1.0], [-0.86, 0.95], [-0.62, 0.84], [-0.36, 0.7], [-0.22, 0.68]], tailW: 0.25,
    screen: [[0.73, 0.925], [0.6, 1.04], [0.5, 1.075], [0.515, 1.03], [0.6, 0.97]], screenW: 0.25,
    fender: [20, 128], eye: [-0.18, 1.33], look: [3, 0.7],
  },
  naked: {
    Af: [0.72, 0.31], Rf: 0.3, wf: 0.12, Ar: [-0.7, 0.315], Rr: 0.315, wr: 0.18, rake: 25, fork: 0.76, pivot: [-0.14, 0.46],
    wheel: 'cast', bar: { type: 'wide', x: 0.3, y: 1.07, half: 0.39 }, head: 'round', mirrors: 'bar', frame: 'trellis', exhaust: 'short', rack: false, skid: false,
    tank: [[-0.02, 0.82], [0.08, 0.975], [0.26, 1.0], [0.4, 0.955], [0.45, 0.86], [0.3, 0.8], [0.05, 0.78]], tankW: 0.36,
    shroud: [[0.28, 0.87], [0.46, 0.82], [0.5, 0.64], [0.38, 0.6], [0.28, 0.72]], shroudW: 0.38,
    seat: [[-0.34, 0.84], [0.02, 0.82], [0.04, 0.865], [-0.1, 0.885], [-0.36, 0.905]], seatW: 0.27,
    tail: [[-0.2, 0.76], [-0.32, 0.86], [-0.62, 0.935], [-0.79, 0.955], [-0.77, 0.9], [-0.58, 0.84], [-0.34, 0.74]], tailW: 0.22,
    fender: [30, 115], eye: [-0.18, 1.42], look: [3, 0.8],
  },
  adv: {
    Af: [0.8, 0.36], Rf: 0.36, wf: 0.09, Ar: [-0.76, 0.335], Rr: 0.335, wr: 0.15, rake: 27, fork: 0.86, pivot: [-0.16, 0.5],
    wheel: 'spoke', bar: { type: 'wide', x: 0.33, y: 1.2, half: 0.42 }, head: 'adv', mirrors: 'bar', frame: 'tube', exhaust: 'high', rack: true, skid: true,
    fairing: [[0.71, 0.95], [0.63, 1.08], [0.5, 1.11], [0.42, 0.99], [0.4, 0.83], [0.52, 0.78], [0.66, 0.85]], fairW: 0.36, fairTaper: (x, y) => 1 - 0.35 * sstep(0.55, 0.75, x),
    beak: [[0.6, 0.83], [0.86, 0.77], [0.94, 0.71], [0.8, 0.735], [0.6, 0.775]], beakW: 0.15,
    stripe: [[0.0, 0.83], [0.44, 0.9], [0.46, 0.86], [0.02, 0.8]],
    tank: [[0.0, 0.86], [0.1, 1.02], [0.3, 1.06], [0.44, 1.0], [0.47, 0.86], [0.3, 0.8], [0.05, 0.8]], tankW: 0.4,
    seat: [[-0.4, 0.9], [0.04, 0.88], [0.06, 0.935], [-0.1, 0.945], [-0.42, 0.975]], seatW: 0.3,
    tail: [[-0.22, 0.82], [-0.4, 0.92], [-0.7, 0.98], [-0.86, 0.995], [-0.84, 0.94], [-0.62, 0.88], [-0.36, 0.78]], tailW: 0.24,
    screen: [[0.63, 1.06], [0.52, 1.27], [0.45, 1.29], [0.47, 1.22], [0.55, 1.04]], screenW: 0.3,
    fender: [35, 110], eye: [-0.2, 1.55], look: [3, 0.8],
  },
};

function motoWheel(R, w, type, H, paints, discs, rear) {
  const g = new THREE.Group(); const spin = new THREE.Group(); g.add(spin);
  const h = rear ? 0.095 : 0.078;
  const prof = [];
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * Math.PI;
    prof.push(new THREE.Vector2(R - h + h * Math.pow(Math.sin(t), 0.55), -Math.cos(t) * w / 2));
  }
  const tg = new THREE.LatheGeometry(prof, 96); tg.rotateX(Math.PI / 2);
  spin.add(mesh(tg, H.rubber));
  const rimR = R - h - 0.004;
  if (type === 'spoke') {
    const rim = mesh(new THREE.TorusGeometry(rimR, 0.012, 10, 96), H.alu); rim.scale.z = 2.2; spin.add(rim);
    spin.add(instancedSpokes(36, (i) => {
      const side = i % 2 ? 1 : -1; const a = (i / 36) * Math.PI * 2;
      return [V3(Math.cos(a) * 0.055, Math.sin(a) * 0.055, side * 0.045), V3(Math.cos(a + side * 0.3) * (rimR - 0.01), Math.sin(a + side * 0.3) * (rimR - 0.01), 0)];
    }, H.chrome, 0.0022));
    spin.add(cylZ(0.05, 0.13, paints.wheels));
  } else {
    const rim = mesh(new THREE.TorusGeometry(rimR, 0.012, 10, 96), paints.wheels); rim.scale.z = w * 6.2; spin.add(rim);
    const lipA = mesh(new THREE.TorusGeometry(rimR + 0.004, 0.006, 6, 96), H.alu); lipA.position.z = w * 0.36; spin.add(lipA);
    const lipB = lipA.clone(); lipB.position.z = -w * 0.36; spin.add(lipB);
    for (let i = 0; i < 5; i++) {
      for (const off of [-0.1, 0.1]) {
        const a = (i / 5) * Math.PI * 2;
        const a0 = V3(Math.cos(a) * 0.06, Math.sin(a) * 0.06), a1 = V3(Math.cos(a + off) * (rimR - 0.01), Math.sin(a + off) * (rimR - 0.01));
        const sp = rod(a0, a1, 0.011, paints.wheels, 8); sp.scale.x = 0.9; sp.scale.z = 1.5; spin.add(sp);
      }
    }
    spin.add(cylZ(0.065, rear ? 0.16 : 0.13, paints.wheels));
  }
  spin.add(cylZ(0.022, rear ? 0.26 : 0.22, H.alu, 16));
  for (const dz of discs) {
    const dr = rear ? 0.11 : 0.155;
    const s = new THREE.Shape(); s.absarc(0, 0, dr, 0, Math.PI * 2);
    const hole = new THREE.Path(); hole.absarc(0, 0, dr - 0.036, 0, Math.PI * 2, true); s.holes.push(hole);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; const hp = new THREE.Path(); hp.absarc(Math.cos(a) * (dr - 0.018), Math.sin(a) * (dr - 0.018), 0.0045, 0, Math.PI * 2, true); s.holes.push(hp); }
    const dg = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false, curveSegments: 48 }); dg.translate(0, 0, -0.0025);
    const disc = mesh(dg, H.disc); disc.position.z = dz; spin.add(disc);
    const carrier = cylZ(dr - 0.036, 0.007, H.gold, 5); carrier.position.z = dz; carrier.scale.set(1, 1, 1); spin.add(carrier);
  }
  return { g, spin };
}

export function buildMoto(def) {
  const K = MOTO_KINDS[def.kind] || MOTO_KINDS.sport;
  const H = hardware();
  const d = def.defaults, f = def.finishes;
  const paints = {
    primary: makePaint(d.primary, f.primary), secondary: makePaint(d.secondary, f.secondary),
    wheels: makePaint(d.wheels, f.wheels), accent: makePaint(d.accent, f.accent),
  };
  const root = new THREE.Group(); root.name = def.id;
  const G = { body: new THREE.Group(), chassis: new THREE.Group(), engine: new THREE.Group(), front: new THREE.Group(), rear: new THREE.Group(), seat: new THREE.Group() };
  Object.values(G).forEach((g) => root.add(g));
  const tags = { mirrors: [], screen: [] };
  const Af = V3(...K.Af), Ar = V3(...K.Ar), Pv = V3(...K.pivot);
  const dF = V3(-Math.sin(deg(K.rake)), Math.cos(deg(K.rake)));
  const topC = Af.clone().addScaledVector(dF, K.fork), botC = Af.clone().addScaledVector(dF, K.fork - 0.19);

  // ---------- wheels ----------
  const fw = motoWheel(K.Rf, K.wf, K.wheel, H, paints, [-0.075, 0.075], false); fw.g.position.copy(Af); G.front.add(fw.g);
  const rw = motoWheel(K.Rr, K.wr, K.wheel, H, paints, [0.095], true); rw.g.position.copy(Ar); G.rear.add(rw.g);
  for (const s of [-1, 1]) {
    const cal = extrudeProfile([[-0.03, -0.045], [0.03, -0.045], [0.034, 0.045], [-0.034, 0.045]], 0.034, H.caliper, { bevel: 0.008 });
    const a = deg(135); cal.position.set(Af.x + Math.cos(a) * 0.125, Af.y + Math.sin(a) * 0.125, s * 0.096); cal.rotation.z = a - Math.PI / 2; G.front.add(cal);
  }
  const rcal = extrudeProfile([[-0.025, -0.035], [0.025, -0.035], [0.028, 0.035], [-0.028, 0.035]], 0.03, H.black, { bevel: 0.006 });
  rcal.position.set(Ar.x + 0.07, Ar.y - 0.06, 0.112); rcal.rotation.z = deg(40); G.rear.add(rcal);

  // ---------- front fork ----------
  for (const s of [-1, 1]) {
    G.front.add(rod(topC.clone().addScaledVector(dF, 0.02).setZ(s * 0.105), Af.clone().addScaledVector(dF, 0.3).setZ(s * 0.105), 0.031, K.wheel === 'spoke' ? H.black : H.gold, 20));
    G.front.add(rod(Af.clone().addScaledVector(dF, 0.32).setZ(s * 0.105), Af.clone().addScaledVector(dF, 0.06).setZ(s * 0.105), 0.024, H.titanium, 20));
    G.front.add(rod(Af.clone().addScaledVector(dF, 0.1).setZ(s * 0.105), Af.clone().addScaledVector(dF, -0.03).setZ(s * 0.105), 0.029, H.darkAlu, 16));
  }
  for (const c of [topC, botC]) {
    const tc = extrudeProfile([[-0.05, -0.012], [0.04, -0.012], [0.04, 0.012], [-0.05, 0.012]], 0.28, H.darkAlu, { bevel: 0.01, sharp: true });
    tc.position.copy(c); tc.rotation.z = Math.atan2(dF.y, dF.x) - Math.PI / 2; G.front.add(tc);
  }
  // front fender
  const ff = arcSector(Af.x, Af.y, K.Rf + 0.015, K.Rf + 0.028, K.fender[0], K.fender[1], 0.13, paints.primary, 0.005); G.front.add(ff);

  // ---------- handlebar & cockpit ----------
  const B = K.bar; const barEnds = [];
  if (B.type === 'clip') {
    for (const s of [-1, 1]) {
      const a = topC.clone().add(V3(0, -0.04, s * 0.105)), b = V3(B.x, B.y, s * B.half);
      G.front.add(rod(a, b, 0.0115, H.black));
      const grip = rod(b.clone().lerp(a, 0.42), b, 0.017, H.rubber, 14); G.front.add(grip);
      const lever = rbox(0.13, 0.008, 0.016, H.alu); lever.position.copy(b.clone().lerp(a, 0.35)).add(V3(0.06, 0, 0)); lever.rotation.y = s * 0.3; G.front.add(lever);
      barEnds.push(b);
    }
  } else {
    const bc = V3(B.x + 0.05, B.y - 0.02);
    for (const s of [-1, 1]) {
      G.front.add(rod(topC.clone().setZ(s * 0.05), bc.clone().setZ(s * 0.05), 0.014, H.black));
      G.front.add(tube([bc.clone(), bc.clone().add(V3(-0.005, 0.005, s * 0.15)), V3(B.x, B.y, s * (B.half - 0.08)), V3(B.x - 0.02, B.y - 0.01, s * B.half)], 0.012, H.black, { seg: 20 }));
      const b = V3(B.x - 0.02, B.y - 0.01, s * B.half);
      const grip = cylZ(0.018, 0.13, H.rubber, 14); grip.position.copy(b).add(V3(0, 0, -s * 0.06)); G.front.add(grip);
      const lever = rbox(0.14, 0.008, 0.016, H.alu); lever.position.copy(b).add(V3(0.06, -0.01, -s * 0.13)); lever.rotation.y = s * 0.28; G.front.add(lever);
      const res = cylZ(0.018, 0.03, H.black, 12); res.position.copy(b).add(V3(0.0, 0.03, -s * 0.2)); res.rotation.x = Math.PI / 2; G.front.add(res);
      barEnds.push(b);
    }
  }
  const barCenter = barEnds[0].clone().lerp(barEnds[1], 0.5);
  const dash = rbox(0.012, 0.075, 0.13, H.black); const dashPos = topC.clone().add(V3(0.07, 0.05)); dash.position.copy(dashPos); dash.rotation.z = deg(-40); G.front.add(dash);
  const scr = rbox(0.002, 0.06, 0.11, H.screen); scr.position.copy(dashPos).add(V3(-0.007, 0.004)); scr.rotation.z = deg(-40); G.front.add(scr);

  // ---------- headlight ----------
  const stockLights = [];
  if (K.head === 'twin') {
    for (const s of [-1, 1]) {
      const l = rbox(0.03, 0.016, 0.05, H.lensFront); l.position.set(0.865, 0.772, s * 0.052); l.rotation.set(0, s * 0.35, -0.35); G.body.add(l);
    }
    const ram = rbox(0.03, 0.045, 0.06, H.black); ram.position.set(0.875, 0.715, 0); G.body.add(ram);
    stockLights.push({ type: 'head', pos: V3(0.88, 0.77), dir: V3(1, -0.08) });
  } else if (K.head === 'round') {
    const hc = topC.clone().lerp(botC, 0.85).add(V3(0.13, -0.06));
    const bowlPts = []; for (let i = 0; i <= 12; i++) { const t = (i / 12) * Math.PI / 2; bowlPts.push(new THREE.Vector2(Math.sin(t) * 0.09, -Math.cos(t) * 0.07)); }
    const bowl = new THREE.LatheGeometry(bowlPts, 40); bowl.rotateZ(-Math.PI / 2);
    const bm = mesh(bowl, paints.primary); bm.position.copy(hc); G.front.add(bm);
    const lens = mesh(new THREE.CircleGeometry(0.084, 40).rotateY(Math.PI / 2), H.lensFront); lens.position.copy(hc).add(V3(0.002, 0)); G.front.add(lens);
    const ringc = mesh(new THREE.TorusGeometry(0.087, 0.006, 8, 40).rotateY(Math.PI / 2), H.chrome); ringc.position.copy(hc).add(V3(0.002, 0)); G.front.add(ringc);
    const fly = extrudeProfile([[0, 0], [0.09, 0.02], [0.06, 0.13], [-0.02, 0.1]], 0.2, paints.primary, { bevel: 0.006 }); fly.position.copy(hc).add(V3(-0.07, 0.06)); G.front.add(fly);
    stockLights.push({ type: 'head', pos: hc.clone().add(V3(0.02, 0)), dir: V3(1, -0.08) });
  } else {
    for (const s of [-1, 1]) { const l = rbox(0.02, 0.03, 0.06, H.lensFront); l.position.set(0.715, 0.93, s * 0.05); l.rotation.set(0, s * 0.3, -0.5); G.body.add(l); }
    stockLights.push({ type: 'head', pos: V3(0.73, 0.93), dir: V3(1, -0.1) });
  }

  // ---------- bodywork ----------
  const P = paints.primary;
  if (K.fairing) G.body.add(extrudeProfile(K.fairing, K.fairW, P, { bevel: 0.035, taper: K.fairTaper }));
  const tankTaper = (x, y) => 1 - 0.32 * sstep(0.84, 1.0, y) - 0.15 * sstep(0.2, -0.02, x);
  if (K.stripe) {
    const onTank = def.kind === 'adv';
    G.body.add(extrudeProfile(K.stripe, (onTank ? K.tankW : K.fairW) + 0.012, paints.accent, { bevel: 0.004, taper: onTank ? tankTaper : K.fairTaper }));
  }
  G.body.add(extrudeProfile(K.tank, K.tankW, P, { bevel: 0.04, taper: tankTaper }));
  if (K.shroud) {
    G.body.add(extrudeProfile(K.shroud, K.shroudW, P, { bevel: 0.025, taper: (x, y) => 1 - 0.2 * sstep(0.75, 0.6, y) }));
    G.body.add(extrudeProfile([[0.3, 0.86], [0.44, 0.82], [0.45, 0.78], [0.31, 0.82]], K.shroudW + 0.01, paints.accent, { bevel: 0.003 }));
  }
  if (K.beak) G.body.add(extrudeProfile(K.beak, K.beakW, P, { bevel: 0.02 }));
  G.seat.add(extrudeProfile(K.seat, K.seatW, H.seat, { bevel: 0.03 }));
  G.body.add(extrudeProfile(K.tail, K.tailW, P, { bevel: 0.03, taper: (x) => 1 - 0.55 * sstep(-0.4, -0.88, x) }));
  if (K.screen) { const sc = extrudeProfile(K.screen, K.screenW, H.glass, { bevel: 0.004, taper: (x, y) => 1 - 0.3 * sstep(0.95, 1.3, y) }); sc.castShadow = false; G.body.add(sc); tags.screen.push(sc); }
  // tail light, plate, indicators
  const tailTip = V3(...K.tail[3]);
  const tl = rbox(0.012, 0.02, 0.1, H.lensRear); tl.position.copy(tailTip).add(V3(0.005, -0.03)); G.body.add(tl);
  stockLights.push({ type: 'tail', pos: tl.position.clone(), dir: V3(-1, 0) });
  G.body.add(rod(tailTip.clone().add(V3(0.08, -0.09)), tailTip.clone().add(V3(0.02, -0.3)), 0.008, H.black));
  const plate = rbox(0.004, 0.11, 0.16, H.plate); plate.position.copy(tailTip).add(V3(0.0, -0.36)); plate.rotation.z = -0.25; G.body.add(plate);
  for (const s of [-1, 1]) { const ind = cylZ(0.009, 0.035, H.amber, 10); ind.position.copy(tailTip).add(V3(0.04, -0.23, s * 0.1)); G.body.add(ind); }
  // rear hugger
  G.rear.add(arcSector(Ar.x, Ar.y, K.Rr + 0.02, K.Rr + 0.03, 70, 135, 0.15, H.black));

  // ---------- mirrors ----------
  if (K.mirrors === 'fairing') {
    for (const s of [-1, 1]) {
      const st = rod(V3(0.6, 0.955, s * 0.16), V3(0.585, 1.0, s * 0.255), 0.007, H.black); G.body.add(st); tags.mirrors.push(st);
      const hm = mesh(new THREE.SphereGeometry(1, 24, 16), P); hm.scale.set(0.033, 0.03, 0.068); hm.position.set(0.59, 1.005, s * 0.29); G.body.add(hm); tags.mirrors.push(hm);
    }
  } else {
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const b = barEnds[i].clone().add(V3(0.02, 0, -s * 0.15));
      const st = tube([b, b.clone().add(V3(-0.02, 0.1, s * 0.03)), b.clone().add(V3(-0.04, 0.2, s * 0.08))], 0.006, H.black, { seg: 12 }); G.front.add(st); tags.mirrors.push(st);
      const hm = mesh(new THREE.SphereGeometry(1, 24, 16), H.black); hm.scale.set(0.018, 0.045, 0.06); hm.position.copy(b).add(V3(-0.045, 0.22, s * 0.1)); G.front.add(hm); tags.mirrors.push(hm);
    }
  }

  // ---------- chassis (secondary) ----------
  const S = paints.secondary;
  const head = topC.clone().lerp(botC, 0.5);
  if (K.frame === 'spar') {
    for (const s of [-1, 1]) {
      const sp = extrudeProfile([[head.x + 0.02, head.y + 0.08], [head.x + 0.05, head.y - 0.1], [0.12, 0.56], [-0.06, 0.48], [-0.17, 0.4], [-0.2, 0.52], [-0.08, 0.64], [0.12, 0.72]], 0.04, S, { bevel: 0.01 });
      sp.position.z = s * 0.13; G.chassis.add(sp);
    }
  } else {
    const r = 0.013;
    for (const s of [-1, 1]) {
      const z = s * 0.125;
      const top = [head.clone().setZ(s * 0.05), V3(0.2, 0.83, z), V3(-0.05, 0.74, z), V3(Pv.x, Pv.y + 0.18, z)];
      const low = [head.clone().add(V3(0.03, -0.12)).setZ(s * 0.06), V3(0.22, 0.6, z), V3(0.02, 0.5, z), V3(Pv.x + 0.02, Pv.y, z)];
      G.chassis.add(tube(top, r, S, { seg: 20 })); G.chassis.add(tube(low, r, S, { seg: 20 }));
      for (let i = 0; i < 3; i++) {
        const a = new THREE.CatmullRomCurve3(top).getPoint((i + 0.5) / 3), b = new THREE.CatmullRomCurve3(low).getPoint((i + 1) / 3), c = new THREE.CatmullRomCurve3(low).getPoint(i / 3);
        G.chassis.add(rod(a, b, r * 0.8, S, 8)); G.chassis.add(rod(a, c, r * 0.8, S, 8));
      }
      G.chassis.add(rod(V3(-0.05, 0.74, z), V3(-0.6, 0.86, s * 0.08), 0.01, S, 8));
    }
  }
  // swingarm
  for (const s of [-1, 1]) {
    const sa = extrudeProfile([[Pv.x + 0.04, Pv.y + 0.035], [Pv.x - 0.1, Pv.y + 0.03], [Ar.x + 0.03, Ar.y + 0.03], [Ar.x - 0.02, Ar.y], [Ar.x + 0.03, Ar.y - 0.03], [Pv.x - 0.1, Pv.y - 0.06], [Pv.x + 0.04, Pv.y - 0.04]], 0.045, K.frame === 'spar' ? S : H.darkAlu, { bevel: 0.012 });
    sa.position.z = s * 0.135; G.chassis.add(sa);
  }
  const brace = rbox(0.06, 0.04, 0.24, K.frame === 'spar' ? S : H.darkAlu); brace.position.set(Pv.x - 0.18, Pv.y - 0.01, 0); G.chassis.add(brace);
  G.chassis.add(cylZ(0.022, 0.32, H.alu, 16).translateX(Pv.x).translateY(Pv.y));
  // rear shock
  const shA = V3(Pv.x - 0.12, Pv.y - 0.02), shB = V3(Pv.x + 0.04, Pv.y + 0.25);
  G.chassis.add(rod(shA, shB, 0.016, H.darkAlu)); G.chassis.add(helix(shA.clone().lerp(shB, 0.12), shA.clone().lerp(shB, 0.8), 0.032, 8, 0.0055, H.spring));
  // rearsets
  for (const s of [-1, 1]) {
    const peg = cylZ(0.01, 0.07, H.alu, 10); peg.position.set(Pv.x - 0.06, Pv.y - 0.02, s * 0.2); G.chassis.add(peg);
    const plateR = extrudeProfile([[0, 0], [0.08, 0.04], [0.06, 0.12], [-0.02, 0.06]], 0.008, H.alu, { bevel: 0.002, sharp: true }); plateR.position.set(Pv.x - 0.1, Pv.y - 0.05, s * 0.165); G.chassis.add(plateR);
  }
  // rack (adventure)
  if (K.rack) { const rk = rbox(0.3, 0.012, 0.24, H.black); rk.position.set(-0.64, 1.005, 0); G.body.add(rk); for (const s of [-1, 1]) G.body.add(rod(V3(-0.5, 1.0, s * 0.11), V3(-0.78, 1.0, s * 0.11), 0.01, H.black)); }

  // ---------- engine ----------
  const E = G.engine;
  E.add(extrudeProfile([[-0.06, 0.42], [0.04, 0.27], [0.3, 0.24], [0.42, 0.32], [0.44, 0.46], [0.3, 0.54], [0.0, 0.57], [-0.08, 0.52]], 0.3, H.satin, { bevel: 0.02 }));
  const blk = extrudeProfile([[0.16, 0.5], [0.4, 0.43], [0.52, 0.66], [0.3, 0.75]], 0.3, H.darkAlu, { bevel: 0.015, sharp: true }); E.add(blk);
  if (K.frame !== 'spar') for (let i = 0; i < 7; i++) {
    const fin = rbox(0.24, 0.004, 0.32, H.darkAlu); const t = i / 7; fin.position.set(0.28 + t * 0.12, 0.5 + t * 0.2, 0); fin.rotation.z = deg(22); E.add(fin);
  }
  const cam = extrudeProfile([[0.3, 0.75], [0.52, 0.66], [0.56, 0.73], [0.36, 0.83]], 0.29, K.frame === 'spar' ? H.black : paints.accent, { bevel: 0.015 }); E.add(cam);
  const clutch = cylZ(0.1, 0.035, H.darkAlu, 40); clutch.position.set(0.18, 0.38, 0.165); E.add(clutch);
  const clRing = mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 40), H.alu); clRing.position.set(0.18, 0.38, 0.183); E.add(clRing);
  const alt = cylZ(0.085, 0.03, H.darkAlu, 40); alt.position.set(0.04, 0.42, -0.165); E.add(alt);
  const sprocket = cylZ(0.045, 0.012, H.satin, 18); sprocket.position.set(0.0, 0.4, -0.12); E.add(sprocket);
  const rearSp = cylZ(0.11, 0.01, H.darkAlu, 40); rearSp.position.set(Ar.x, Ar.y, -0.11); G.rear.add(rearSp);
  E.add(tube([V3(0.0, 0.445, -0.12), V3(Ar.x * 0.5, (0.445 + Ar.y + 0.11) / 2 + 0.01, -0.12), V3(Ar.x, Ar.y + 0.11, -0.12), V3(Ar.x - 0.11, Ar.y, -0.12), V3(Ar.x, Ar.y - 0.11, -0.12), V3(Ar.x * 0.5, (0.355 + Ar.y - 0.11) / 2, -0.12), V3(0.0, 0.355, -0.12), V3(0.045, 0.4, -0.12)], 0.006, H.black, { closed: true, seg: 160, radial: 5 }));
  const rad = rbox(0.035, 0.24, 0.36, H.grille); rad.position.set(0.47, 0.6, 0); rad.rotation.z = deg(-12); E.add(rad);
  if (K.skid) { const sk = extrudeProfile([[-0.06, 0.24], [0.4, 0.2], [0.5, 0.34], [0.42, 0.36], [0.32, 0.26], [-0.04, 0.3]], 0.3, H.alu, { bevel: 0.01, sharp: true }); E.add(sk); }

  // ---------- exhaust (right side) ----------
  const hdr = [];
  for (let i = 0; i < 4; i++) {
    const z = -0.09 + i * 0.06;
    hdr.push(tube([V3(0.5, 0.6, z), V3(0.58, 0.48, z), V3(0.5, 0.26, z * 0.8), V3(0.3, 0.17, z * 0.6), V3(0.05, 0.17, 0.05)], 0.019, H.titanium, { seg: 40 }));
  }
  hdr.forEach((h) => E.add(h));
  let canA, canB;
  if (K.exhaust === 'side') { canA = V3(-0.1, 0.25, 0.17); canB = V3(-0.5, 0.42, 0.18); }
  else if (K.exhaust === 'short') { canA = V3(-0.02, 0.22, 0.16); canB = V3(-0.36, 0.34, 0.17); }
  else { canA = V3(-0.3, 0.48, 0.19); canB = V3(-0.7, 0.66, 0.19); }
  E.add(tube([V3(0.05, 0.17, 0.05), V3(-0.05, 0.2, 0.13), canA], 0.03, H.titanium, { seg: 24 }));
  const canLen = canA.distanceTo(canB);
  const canGeo = new THREE.CylinderGeometry(0.062, 0.05, canLen, 6); const can = mesh(canGeo, H.carbon);
  can.position.copy(canA).lerp(canB, 0.5); can.quaternion.setFromUnitVectors(V3(0, 1, 0), canB.clone().sub(canA).normalize()); E.add(can);
  const capG = new THREE.CylinderGeometry(0.052, 0.062, 0.05, 6); const cap = mesh(capG, H.titanium);
  cap.position.copy(canB).addScaledVector(canB.clone().sub(canA).normalize(), 0.024); cap.quaternion.copy(can.quaternion); E.add(cap);

  // ---------- anchors ----------
  const tankTop = V3(...K.tank[2]);
  const seatTop = V3(...K.seat[3]);
  const anchors = {
    bar_center: anchor(K.bar.type === 'clip' ? topC.clone().add(V3(0.02, 0.012)) : barCenter.clone().add(V3(0.02, 0.012))),
    bar_ends: anchor(barCenter.clone(), { ends: barEnds.map((v) => v.clone()), half: K.bar.half }),
    aux_lights: anchor(Af.clone().addScaledVector(dF, 0.4), { half: 0.105 }),
    tank: anchor(V3((K.tank[1][0] + K.tank[3][0]) / 2, tankTop.y + 0.005), { w: K.tankW }),
    tail: anchor(V3(K.rack ? -0.64 : (K.tail[2][0] + K.tail[1][0]) / 2, K.rack ? 1.012 : (K.tail[2][1] + K.tail[1][1]) / 2 + 0.03), { w: K.tailW, rack: K.rack }),
    sides: anchor(V3(Ar.x + 0.16, Ar.y + 0.3), { half: 0.2 }),
    protection: anchor(V3(0.3, 0.42), { half: K.frame === 'spar' ? 0.17 : 0.19, spar: K.frame === 'spar' }),
    screen: anchor(V3(...K.screen?.[0] || [0.62, 0.95]), { w: K.screenW || 0.25, kind: def.kind }),
    disc: anchor(Af.clone().setZ(-0.08), { r: 0.155 }),
    hs_bar: anchor(barEnds[1].clone().add(V3(0.0, 0.05, -0.07))),
    hs_head: anchor(stockLights[0].pos.clone().add(V3(0.03, 0.02, 0.08))),
    hs_mirror: anchor(K.mirrors === 'fairing' ? V3(0.59, 1.06, 0.29) : barEnds[1].clone().add(V3(-0.04, 0.27, -0.05))),
    hs_body: anchor(V3(0.22, 0.62, K.fairing ? 0.21 : 0.2)),
    hs_seat: anchor(seatTop.clone().add(V3(0, 0.06, 0))),
    hs_wheel: anchor(Ar.clone().add(V3(0, 0, 0.16))),
    hs_rear: anchor(tailTip.clone().add(V3(0.05, 0.05))),
    hs_screen: anchor(V3(...(K.screen ? K.screen[2] : [0.5, 1.1])).add(V3(0, 0.03))),
    hs_protect: anchor(V3(0.36, 0.36, 0.2)),
  };
  return finalize(root, {
    def, paints, tags, anchors,
    wheels: [{ spin: fw.spin, R: K.Rf }, { spin: rw.spin, R: K.Rr }],
    explode: [{ obj: G.body, dir: V3(0, 0.35, 0) }, { obj: G.seat, dir: V3(0, 0.5, 0) }, { obj: G.front, dir: V3(0.45, 0.05, 0) }, { obj: G.rear, dir: V3(-0.4, 0, 0) }, { obj: G.engine, dir: V3(0, -0.12, 0.35) }],
    stockLights,
    rider: { eye: V3(...K.eye), look: V3(...K.look) },
    xrayParts: [G.body],
  });
}

function finalize(root, data) {
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  data.explode.forEach((e) => { e.base = e.obj.position.clone(); });
  return { group: root, size, center, ...data };
}

export function buildVehicle(def) { return def.builder === 'bike' ? buildBike(def) : buildMoto(def); }
