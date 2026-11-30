// Reglas de negocio locales: precios, compatibilidad, conflictos, recomendaciones, Smart Build y packs.
import { BRAND, SETTINGS } from '../config.js';
import { PRODUCTS, productById } from '../data/catalog.js';
import { vehicleById } from '../data/vehicles.js';

const nf = new Intl.NumberFormat(BRAND.locale, { style: 'currency', currency: BRAND.currency });
export const fmt = (n) => (n == null || Number.isNaN(n) ? 'Precio a consultar' : nf.format(Math.round(n * 100) / 100));
export const lineTotal = (p, qty = 1) => (p?.price == null ? null : p.price * qty);
// Suma de precios: null si algún producto tiene el precio bajo consulta.
export const sumPrices = (list) => (list.some((p) => p?.price == null) ? null : list.reduce((t, p) => t + p.price, 0));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const isCompatible = (p, vehicleId) => !!p && p.compat.includes(vehicleId);
export const has3D = (p) => !!p?.model3d;

// Productos instalados (ids) que chocan con `p`: mismo slot o conflicto explícito (en cualquier sentido).
export function conflictsWith(p, installedIds) {
  return installedIds.filter((id) => {
    if (id === p.id) return false; const o = productById(id); if (!o) return false;
    return (p.slot && o.slot === p.slot) || p.conflicts.includes(id) || o.conflicts.includes(p.id);
  });
}
export const missingRequires = (p, installedIds) => p.requires.filter((r) => !installedIds.includes(r));

export function cartTotals(cart, promoCode, shippingId) {
  const lines = cart.map((l) => ({ ...l, product: productById(l.pid) })).filter((l) => l.product);
  const quote = lines.some((l) => l.product.price == null);
  const subtotal = quote ? null : lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const promo = promoCode ? SETTINGS.promoCodes[promoCode] : null;
  let discount = 0; let promoOk = false; let promoMsg = '';
  if (promo && !quote) {
    if (promo.type === 'pct') {
      if (!promo.min || subtotal >= promo.min) { discount = subtotal * promo.value / 100; promoOk = true; promoMsg = promo.label; }
      else promoMsg = `El código ${promoCode} requiere un pedido mínimo de ${fmt(promo.min)}.`;
    } else if (promo.type === 'ship') { promoOk = true; promoMsg = promo.label; }
  }
  const after = quote ? 0 : subtotal - discount;
  const ship = SETTINGS.shipping.find((s) => s.id === shippingId) || SETTINGS.shipping[0];
  const freeByThreshold = !quote && after >= SETTINGS.freeShippingThreshold;
  let shipping = ship.price;
  if ((ship.freeOverThreshold && freeByThreshold) || (promo?.type === 'ship' && promoOk)) shipping = 0;
  if (!lines.length) shipping = 0;
  return {
    lines, subtotal, discount, shipping, total: quote ? null : after + shipping, promoOk, promoMsg, quote,
    freeShipLeft: Math.max(0, SETTINGS.freeShippingThreshold - after), freeShipPct: Math.min(1, after / SETTINGS.freeShippingThreshold),
    count: lines.reduce((s, l) => s + l.qty, 0),
  };
}

// Recomendaciones locales (compatibles, no repetidas, ponderadas por contexto).
const PAIRS = { iluminacion: ['iluminacion', 'equipamiento'], soportes: ['soportes'], bolsas: ['bolsas', 'mantenimiento'], hidratacion: ['hidratacion', 'bolsas'], proteccion: ['proteccion', 'antirrobo'], antirrobo: ['proteccion'], equipamiento: ['equipamiento'], cupulas: ['soportes', 'bolsas'], componentes: ['componentes'], mantenimiento: ['mantenimiento'] };
export function recommend({ world, vehicleId, exclude = [], installed = [], viewed = [], visitedCats = {}, budget = Infinity, limit = 4, seed = [] }) {
  const ex = new Set([...exclude, ...installed]);
  const seedProducts = seed.map(productById).filter(Boolean);
  const scored = PRODUCTS.filter((p) => (!world || p.world === world) && (!vehicleId || p.compat.includes(vehicleId)) && !ex.has(p.id) && p.price <= budget)
    .filter((p) => !p.slot || !conflictsWith(p, installed).length)
    .map((p) => {
      let s = 0;
      seedProducts.forEach((sp) => { if (sp.complements.includes(p.id)) s += 10; if ((PAIRS[sp.category] || []).includes(p.category) && sp.category !== p.category) s += 3; if (p.requires.includes(sp.id)) s += 6; });
      installed.map(productById).forEach((ip) => { if (ip?.complements.includes(p.id)) s += 6; });
      s += (visitedCats[p.category] || 0) * 0.6;
      if (viewed.includes(p.id)) s += 1.5;
      if (p.model3d) s += 1;
      return { p, s };
    })
    .sort((a, b) => b.s - a.s || a.p.price - b.p.price);
  return scored.slice(0, limit).map((x) => x.p);
}

// SMART BUILD — reglas locales que respetan presupuesto, compatibilidad, conflictos y requisitos.
const USE_GOALS = {
  urbano: ['seguridad', 'visibilidad', 'transporte'], diario: ['comodidad', 'seguridad', 'transporte'], deportivo: ['rendimiento', 'competicion', 'estetica'],
  viaje: ['transporte', 'comodidad', 'aventura'], montana: ['aventura', 'rendimiento', 'transporte'],
};
const TIER_W = { essential: 1, performance: 2, ultimate: 3 };
export const GOAL_LABELS = { seguridad: 'Seguridad', comodidad: 'Comodidad', rendimiento: 'Rendimiento', estetica: 'Estética', visibilidad: 'Visibilidad', transporte: 'Transporte', aventura: 'Aventura', competicion: 'Competición' };
export function smartBuild({ vehicleId, budget, use, level, goals }) {
  const v = vehicleById(vehicleId); const want = new Set([...(goals || []), ...(USE_GOALS[use] || [])]);
  const lvl = { inicio: 1, intermedio: 2, experto: 3 }[level] || 2;
  const pool = PRODUCTS.filter((p) => p.world === v.world && p.compat.includes(vehicleId)).map((p) => {
    const hits = p.goals.filter((g) => want.has(g)); const tierFit = 1 - Math.abs(TIER_W[p.tier] - lvl) * 0.25;
    return { p, hits, score: (hits.length * 3 + (goals || []).filter((g) => p.goals.includes(g)).length * 2) * tierFit + (p.model3d ? 0.5 : 0) };
  }).filter((x) => x.hits.length).sort((a, b) => b.score - a.score || a.p.price - b.p.price);

  const make = (name, cap, maxItems, prefer) => {
    const chosen = []; let total = 0;
    const ids = () => chosen.map((c) => c.id);
    const list = [...pool].sort((a, b) => (prefer === 'value' ? (b.score / (b.p.price || 1)) - (a.score / (a.p.price || 1)) : b.score - a.score || (b.p.price || 0) - (a.p.price || 0)));
    for (const { p } of list) {
      if (chosen.length >= maxItems) break;
      if (ids().includes(p.id) || conflictsWith(p, ids()).length) continue;
      const need = missingRequires(p, ids()).map(productById).filter(Boolean);
      if (need.some((n) => conflictsWith(n, ids()).length)) continue;
      const cost = (p.price ?? 0) + need.reduce((s, n) => s + (n.price ?? 0), 0);
      if (total + cost > cap) continue;
      need.forEach((n) => chosen.push(n)); chosen.push(p); total += cost;
    }
    const covered = [...new Set(chosen.flatMap((p) => p.goals.filter((g) => want.has(g))))];
    const priced = chosen.every((x) => x.price != null);
    return { name, items: chosen, total: priced ? total : null, remaining: priced ? budget - total : null, covered };
  };
  const builds = [make('Essential Build', budget * 0.45, 3, 'value'), make('Performance Build', budget * 0.75, 5, 'score'), make('Ultimate Build', budget, 8, 'score')];
  const seen = new Set();
  return builds.filter((b) => { const k = b.items.map((p) => p.id).sort().join(); if (!b.items.length || seen.has(k)) return false; seen.add(k); return true; })
    .map((b) => ({ ...b, why: explain(b, want, v) }));
}
function explain(b, want, v) {
  const labels = b.covered.map((g) => GOAL_LABELS[g].toLowerCase());
  const three = b.items.filter((p) => p.model3d).length;
  return `Cubre ${labels.length ? labels.join(', ') : 'tus objetivos'} para tu ${v.type.toLowerCase()} ${v.name}. ${three} de ${b.items.length} productos se pueden ver instalados en 3D.`;
}

export function packInfo(pack, vehicleId) {
  const items = pack.items.map(productById).filter(Boolean);
  const sum = sumPrices(items);
  const price = sum == null ? null : sum * (1 - pack.discount / 100);
  const compatible = vehicleId ? items.filter((p) => p.compat.includes(vehicleId)) : items;
  return { items, sum, price, saving: sum == null ? null : sum - price, compatible };
}

// Configuración ⇄ texto compacto para enlaces (#cfg-…). Solo letras/dígitos en hexadecimal.
export function encodeConfig(world, cfg) {
  const data = { w: world, v: cfg.vehicleId, c: cfg.colors, f: cfg.finishes, a: cfg.accessories.map((a) => [a.id, a.variant]), e: cfg.env };
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
export function decodeConfig(hex) {
  try {
    const bytes = new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));
    const d = JSON.parse(new TextDecoder().decode(bytes));
    if (!vehicleById(d.v)) return null;
    return { world: d.w, cfg: { vehicleId: d.v, colors: d.c, finishes: d.f, accessories: (d.a || []).filter(([id]) => productById(id)).map(([id, variant]) => ({ id, variant })), env: d.e || 'studio' } };
  } catch (e) { return null; }
}
