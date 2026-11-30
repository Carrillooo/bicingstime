// Páginas: Quick Shop, ficha de producto, Smart Build, Ready to Ride, My Garage, Compare Lab,
// Wishlist, Checkout simulado y seguimiento de pedidos.
import { App } from '../app.js';
import { store, defaultConfig } from '../core/store.js';
import { SETTINGS, BRAND } from '../config.js';
import { PRODUCTS, CATEGORIES, BRANDS, productById, categoryName, PRICED } from '../data/catalog.js';
import { PACKS, packById } from '../data/packs.js';
import { VEHICLES, vehicleById, vehiclesOf, WORLDS, PAINT_ZONES } from '../data/vehicles.js';
import { fmt, esc, cartTotals, recommend, smartBuild, packInfo, GOAL_LABELS, conflictsWith, missingRequires, sumPrices, lineTotal } from '../core/logic.js';
import { productImage, toast, modal, confirmModal } from './common.js';
import { addToCart, openCart } from './cart.js';
import { installChecked, shareConfig, invalidateStudio } from './studio.js';

const page = document.getElementById('view-page');
const wished = (id) => store.get().wishlist.includes(id);
const compat = (p) => p.compatNote || p.compat.map((id) => vehicleById(id)?.name).filter(Boolean).join(' · ');

// ---------------------------------------------------------------- shared bits
function card(p) {
  return `<article class="card">
    <button type="button" class="card-img" data-quick="${p.id}" aria-label="Vista rápida: ${esc(p.name)}">${productImage(p)}</button>
    <button type="button" class="fav ${wished(p.id) ? 'on' : ''}" data-icon="heart" data-fav="${p.id}" aria-pressed="${wished(p.id)}" aria-label="${wished(p.id) ? 'Quitar de' : 'Guardar en'} favoritos"></button>
    <span class="acc-brand">${esc(p.brand)} · ${WORLDS[p.world].label}</span>
    <div class="card-title"><a href="#product-${p.id}">${esc(p.name)}</a></div>
    <div class="acc-meta">${p.model3d ? '<span class="tag ok">Prueba 3D</span>' : '<span class="tag dim">Sin prueba virtual</span>'}<span class="tag dim">${esc(p.sub)}</span></div>
    <div class="card-row"><span class="price">${fmt(p.price)}</span><span class="tag dim">${esc(p.ref || '')}</span></div>
    <div class="card-actions">
      <button type="button" class="btn small primary" data-add="${p.id}">Añadir</button>
      ${p.model3d ? `<button type="button" class="btn small light" data-try="${p.id}">Ver en mi vehículo</button>` : ''}
      <button type="button" class="btn small ghost" data-cmp="${p.id}">${store.get().compare.includes(p.id) ? 'En comparador' : 'Comparar'}</button>
    </div></article>`;
}
function head(kicker, title, text, right = '') {
  return `<div class="page-head"><div><span class="kicker">${kicker}</span><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${right}<span class="demo-banner">${esc(BRAND.demoNotice)}</span></div></div>`;
}
export async function viewInVehicle(pid, variantId) {
  const p = productById(pid); if (!p) return;
  const s = store.get(); const world = p.world;
  if (!p.compat.includes(s.configs[world].vehicleId)) {
    const target = p.compat[0]; const prev = s.configs[world];
    store.update('config', (st) => { st.configs[world] = { ...defaultConfig(target), env: prev.env, accessories: prev.accessories.filter((a) => productById(a.id)?.compat.includes(target)) }; });
    invalidateStudio();
    toast(`Cambiado a ${esc(vehicleById(target).name)}, compatible con ${esc(p.name)}.`);
  }
  App.pendingInstall = { pid, variantId };
  location.hash = world + '-studio';
}
export function toggleCompare(pid) {
  const p = productById(pid);
  store.update('compare', (s) => {
    if (s.compare.includes(pid)) { s.compare = s.compare.filter((x) => x !== pid); return; }
    const first = s.compare.length ? productById(s.compare[0]) : null;
    if (first && first.category !== p.category) { s.compare = [pid]; toast(`Comparador reiniciado: solo se comparan productos de la misma categoría (${esc(categoryName(p.category))}).`); return; }
    if (s.compare.length >= SETTINGS.maxCompare) { s.compare.shift(); }
    s.compare.push(pid);
  });
  const n = store.get().compare.length;
  toast(store.get().compare.includes(pid) ? `Añadido al comparador (${n}/${SETTINGS.maxCompare}).` : 'Quitado del comparador.', { action: 'Abrir Compare Lab', onAction: () => { location.hash = 'compare'; } });
  if (App.view === 'page') rerender();
}
export function toggleWish(pid) {
  store.update('wishlist', (s) => { s.wishlist = s.wishlist.includes(pid) ? s.wishlist.filter((x) => x !== pid) : [...s.wishlist, pid]; });
  document.querySelectorAll(`[data-fav="${pid}"]`).forEach((b) => { const on = wished(pid); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
export function quickView(pid) {
  const p = productById(pid); if (!p) return; markViewed(p);
  const body = `<div class="two"><div class="gallery-main" style="aspect-ratio:4/3">${productImage(p)}</div>
    <div style="display:grid;gap:10px;align-content:start"><span class="acc-brand">${esc(p.brand)}</span><strong style="font-size:18px">${esc(p.name)}</strong><span class="pdp-price" style="font-size:22px">${fmt(p.price)}</span><p style="margin:0;color:var(--titanium)">${esc(p.description)}</p>
    <span class="hint" style="margin:0">Compatible (demo): ${esc(compat(p))}</span>${p.model3d ? '' : '<span class="tag dim">Prueba virtual no disponible</span>'}</div></div>`;
  modal({ title: 'Vista rápida', body, wide: true, actions: [
    { label: 'Ficha completa', onClick: () => { location.hash = 'product-' + p.id; } },
    ...(p.model3d ? [{ label: 'Ver en mi vehículo', onClick: () => viewInVehicle(p.id) }] : []),
    { label: 'Añadir al carrito', kind: 'primary', onClick: () => { addToCart(p.id); } },
  ] });
}
function markViewed(p) {
  store.update('viewed', (s) => { s.viewed = [p.id, ...s.viewed.filter((x) => x !== p.id)].slice(0, 20); s.visitedCats[p.category] = (s.visitedCats[p.category] || 0) + 1; });
}

// ---------------------------------------------------------------- QUICK SHOP
const shop = { q: '', world: 'all', cats: new Set(), brands: new Set(), min: '', max: '', compat: '', only3d: false, sort: 'rel' };
function filtered() {
  const q = shop.q.trim().toLowerCase();
  let list = PRODUCTS.filter((p) => (shop.world === 'all' || p.world === shop.world)
    && (!shop.cats.size || shop.cats.has(p.category)) && (!shop.brands.size || shop.brands.has(p.brand))
    && (shop.min === '' || p.price >= +shop.min) && (shop.max === '' || p.price <= +shop.max)
    && (!shop.compat || p.compat.includes(shop.compat)) && (!shop.only3d || p.model3d)
    && (!q || [p.name, p.ref, p.brand, p.sub, categoryName(p.category), p.description].join(' ').toLowerCase().includes(q)));
  const sorters = { rel: (a, b) => (b.model3d ? 1 : 0) - (a.model3d ? 1 : 0), asc: (a, b) => a.price - b.price, desc: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name, 'es') };
  return list.sort(sorters[shop.sort]);
}
function renderShop() {
  const featured = PRODUCTS.filter((p) => ['hl03', 'hb01', 'rl04', 'ttb03'].includes(p.id));
  page.innerHTML = `<div class="page-inner">
    ${head('Quick Shop', 'Compra directa', 'Catálogo MOMO Design sin pasar por el configurador. Los productos con prueba 3D se pueden ver montados en tu bici.')}
    <div class="featured">${featured.map((p) => `<div class="feat"><div class="acc-img">${productImage(p)}</div><div style="display:grid;gap:6px"><span class="acc-brand">Destacado · ${esc(p.brand)}</span><a href="#product-${p.id}" style="font-weight:600;text-decoration:none">${esc(p.name)}</a><span class="mono">${fmt(p.price)}</span><div class="card-actions"><button type="button" class="btn small primary" data-add="${p.id}">Añadir</button><button type="button" class="btn small light" data-try="${p.id}">Ver en mi vehículo</button></div></div></div>`).join('')}</div>
    <div class="shop">
      <aside class="filters" aria-label="Filtros">
        <div class="group"><div class="group-label">Mundo</div><div class="seg">${[['all', 'Todo'], ['bike', 'Bike'], ['moto', 'Moto']].map(([k, l]) => `<button type="button" data-sw="${k}" class="${shop.world === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div class="group"><div class="group-label">Categorías</div><div class="check-list">${CATEGORIES.map((c) => `<label><input type="checkbox" data-cat="${c.id}" ${shop.cats.has(c.id) ? 'checked' : ''}> ${esc(c.name)} <small style="color:var(--titanium-dim)">${c.subs.slice(0, 3).join(', ')}</small></label>`).join('')}</div></div>
        <div class="group"><div class="group-label">Precio (€)</div><div class="price-range"><input type="number" min="0" id="pmin" placeholder="Mín." value="${shop.min}" aria-label="Precio mínimo"><span>–</span><input type="number" min="0" id="pmax" placeholder="Máx." value="${shop.max}" aria-label="Precio máximo"></div></div>
        <div class="group"><div class="group-label">Marca</div><div class="check-list">${BRANDS.map((b) => `<label><input type="checkbox" data-brand="${esc(b)}" ${shop.brands.has(b) ? 'checked' : ''}> ${esc(b)}</label>`).join('')}</div></div>
        <div class="group"><div class="group-label">Compatibilidad</div><select class="select" id="fcompat" aria-label="Compatible con"><option value="">Cualquier vehículo</option>${VEHICLES.map((v) => `<option value="${v.id}" ${shop.compat === v.id ? 'selected' : ''}>${esc(v.name)} · ${esc(v.type)}</option>`).join('')}</select>
          <label class="check-list" style="margin-top:10px"><span><input type="checkbox" id="f3d" ${shop.only3d ? 'checked' : ''}> Solo con prueba 3D</span></label></div>
        <div class="group"><button type="button" class="btn small ghost" id="fclear">Limpiar filtros</button></div>
      </aside>
      <div style="min-width:0">
        <div class="toolbar-row">
          <div class="search-wrap"><input class="search" id="search" type="search" autocomplete="off" placeholder="Buscar: luz, bolsa, cinta, SB02…" value="${esc(shop.q)}" aria-label="Buscar productos" role="combobox" aria-expanded="false" aria-controls="suggest"><div class="suggest" id="suggest" role="listbox" hidden></div></div>
          <select class="select" id="fsort" aria-label="Ordenar"><option value="rel">Relevancia</option><option value="asc">Precio: menor a mayor</option><option value="desc">Precio: mayor a menor</option><option value="name">Nombre</option></select>
          <span class="result-count" id="rcount"></span>
        </div>
        <div class="grid" id="grid"></div>
      </div>
    </div></div>`;
  page.querySelector('#fsort').value = shop.sort;
  drawGrid();
}
function drawGrid() {
  const list = filtered();
  page.querySelector('#grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty" style="grid-column:1/-1">No hay productos con estos filtros.</div>';
  page.querySelector('#rcount').textContent = `${list.length} producto${list.length === 1 ? '' : 's'}`;
}
function suggest(q) {
  const box = page.querySelector('#suggest'); const input = page.querySelector('#search');
  q = q.trim().toLowerCase(); if (!q) { box.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
  const items = [];
  PRODUCTS.filter((p) => (p.name + ' ' + (p.ref || '')).toLowerCase().includes(q)).slice(0, 5).forEach((p) => items.push({ label: p.name, kind: 'Producto', act: `product-${p.id}` }));
  CATEGORIES.filter((c) => c.name.toLowerCase().includes(q) || c.subs.some((s) => s.toLowerCase().includes(q))).slice(0, 3).forEach((c) => items.push({ label: c.name, kind: 'Categoría', act: `cat:${c.id}` }));
  BRANDS.filter((b) => b.toLowerCase().includes(q)).forEach((b) => items.push({ label: b, kind: 'Marca', act: `brand:${b}` }));
  box.innerHTML = items.length ? items.map((i, k) => `<button type="button" role="option" data-sugg="${esc(i.act)}" id="sg-${k}"><span>${esc(i.label)}</span><small>${i.kind}</small></button>`).join('') : '<button type="button" disabled><span>Sin sugerencias</span></button>';
  box.hidden = false; input.setAttribute('aria-expanded', 'true');
}

// ---------------------------------------------------------------- PRODUCT
function renderProduct(id) {
  const p = productById(id); if (!p) { page.innerHTML = `<div class="page-inner"><div class="empty">Producto no encontrado. <a class="btn small" href="#shop">Volver a Quick Shop</a></div></div>`; return; }
  markViewed(p);
  const s = store.get(); const vid = s.configs[p.world].vehicleId;
  const related = PRODUCTS.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4);
  const comps = [...p.complements.map(productById).filter(Boolean), ...recommend({ world: p.world, vehicleId: p.compat.includes(vid) ? vid : p.compat[0], exclude: [p.id, ...p.complements], seed: [p.id], limit: 3 })].slice(0, 4);
  const imgs = p.image ? (p.model3d ? [0, 1, 2, 3] : [0]) : (p.model3d ? [0, 1, 2] : [0]);
  page.innerHTML = `<div class="page-inner">
    <p style="margin:0 0 16px"><a class="link-quiet" href="#shop">← Quick Shop</a> <span class="hint">/ ${esc(categoryName(p.category))} / ${esc(p.sub)}</span></p>
    <div class="pdp">
      <div class="gallery"><div class="gallery-main" id="gmain">${productImage(p, 0)}</div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((i) => `<button type="button" data-gimg="${i}" class="${i === 0 ? 'on' : ''}" aria-label="Imagen ${i + 1}">${productImage(p, i)}</button>`).join('')}</div>` : ''}
        <p class="hint">${p.image ? 'Fotografía del catálogo MOMO Design' + (p.model3d ? '; las demás vistas son renders del modelo 3D provisional.' : '.') : 'Imagen bajo consulta: ilustración provisional.'}</p></div>
      <div class="pdp-info">
        <span class="acc-brand">${esc(p.brand)} · Ref. ${esc(p.ref || p.id)} · ${esc(p.sub)}</span>
        <h1>${esc(p.name)}</h1>
        <div class="pdp-price">${fmt(p.price)}</div>
        <p style="margin:0;color:var(--titanium)">${esc(p.description)}</p>
        ${p.variants.length > 1 ? `<div><div class="group-label">Variante</div><div class="variant-row">${p.variants.map((v, i) => `<button type="button" data-pv="${v.id}" class="${i === 0 ? 'on' : ''}"><i style="background:${v.hex}"></i>${esc(v.name)}</button>`).join('')}</div></div>` : ''}
        <div class="acc-meta">${p.stock == null ? '<span class="tag dim">Disponibilidad bajo consulta</span>' : `<span class="tag ${p.stock > 5 ? 'ok' : 'warn'}">Stock: ${p.stock} uds.</span>`}${p.model3d ? '<span class="tag ok">Prueba 3D disponible</span>' : '<span class="tag dim">Prueba virtual no disponible</span>'}</div>
        <div class="card-actions">
          <button type="button" class="btn primary" data-add-pdp="${p.id}">Añadir al carrito</button>
          ${p.model3d ? `<button type="button" class="btn light" data-try-pdp="${p.id}">VER EN MI VEHÍCULO</button>` : ''}
          <button type="button" class="btn ghost ${wished(p.id) ? 'on' : ''}" data-fav="${p.id}" aria-pressed="${wished(p.id)}">${wished(p.id) ? '♥ En favoritos' : '♡ Favoritos'}</button>
          <button type="button" class="btn ghost" data-cmp="${p.id}">Comparar</button>
        </div>
        <table class="specs"><tbody>${Object.entries(p.specs).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}
          <tr><th>Compatibilidad (demo)</th><td>${esc(compat(p))}</td></tr>
          ${p.requires.length ? `<tr><th>Requiere</th><td>${p.requires.map((r) => esc(productById(r)?.name)).join(', ')}</td></tr>` : ''}
          ${p.conflicts.length || p.slot ? `<tr><th>Montaje</th><td>${p.slot ? 'Posición exclusiva: no se combina con otro accesorio en el mismo punto.' : ''} ${p.conflicts.length ? 'Incompatible con: ' + p.conflicts.map((r) => esc(productById(r)?.name)).join(', ') : ''}</td></tr>` : ''}
        </tbody></table>
        ${p.pros.length || p.cons.length ? `<div class="two"><div><div class="group-label">Ventajas</div><ul style="margin:0;padding-left:18px">${p.pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><div class="group-label">Limitaciones</div><ul style="margin:0;padding-left:18px">${p.cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
        <p class="hint">Datos según el catálogo comercial MOMO Design / Rolmovil. La compatibilidad mostrada es orientativa: confírmala antes de comprar.</p>
      </div>
    </div>
    ${comps.length ? `<h2 class="section-title">Complementarios <small>Encajan con este producto</small></h2><div class="grid">${comps.map(card).join('')}</div>` : ''}
    ${related.length ? `<h2 class="section-title">Relacionados <small>${esc(categoryName(p.category))}</small></h2><div class="grid">${related.map(card).join('')}</div>` : ''}
  </div>`;
  page.dataset.pid = p.id; page.dataset.pv = p.variants[0]?.id;
}

// ---------------------------------------------------------------- SMART BUILD
const sb = { world: null, vehicleId: null, budget: 400, use: 'urbano', level: 'intermedio', goals: new Set(['seguridad']), results: null };
function renderSmart() {
  const s = store.get(); sb.world = sb.world || App.world; sb.vehicleId = sb.vehicleId && vehicleById(sb.vehicleId).world === sb.world ? sb.vehicleId : s.configs[sb.world].vehicleId;
  const uses = sb.world === 'bike' ? [['urbano', 'Urbano'], ['diario', 'Diario'], ['deportivo', 'Deportivo / carretera'], ['montana', 'Montaña'], ['viaje', 'Viaje / bikepacking']] : [['urbano', 'Urbano'], ['diario', 'Diario'], ['deportivo', 'Deportivo / circuito'], ['viaje', 'Viaje / touring'], ['montana', 'Off-road / aventura']];
  page.innerHTML = `<div class="page-inner">${head('Smart Build', 'Tu configuración recomendada', 'Responde cinco preguntas y generamos hasta tres configuraciones compatibles que no superan tu presupuesto. Reglas locales, sin IA externa.')}
    <div class="wizard">
      <form class="form-grid" id="sb-form">
        <fieldset class="field"><legend>1 · Tipo de vehículo</legend><div class="seg">${['bike', 'moto'].map((w) => `<button type="button" data-sbw="${w}" class="${sb.world === w ? 'on' : ''}">${WORLDS[w].label}</button>`).join('')}</div>
          <select class="select" id="sb-veh" aria-label="Modelo">${vehiclesOf(sb.world).map((v) => `<option value="${v.id}" ${v.id === sb.vehicleId ? 'selected' : ''}>${esc(v.name)} · ${esc(v.type)}</option>`).join('')}</select></fieldset>
        <label class="field" for="sb-budget" ${PRICED ? '' : 'hidden'}><span>2 · Presupuesto máximo: <strong class="mono" id="sb-bv">${fmt(sb.budget)}</strong></span><input type="range" id="sb-budget" min="50" max="${sb.world === 'bike' ? 800 : 2000}" step="10" value="${sb.budget}"></label>
        <fieldset class="field"><legend>3 · Uso principal</legend><div class="choice">${uses.map(([k, l]) => `<label><input type="radio" name="use" value="${k}" ${sb.use === k ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>4 · Experiencia</legend><div class="choice">${[['inicio', 'Empiezo'], ['intermedio', 'Intermedia'], ['experto', 'Experta']].map(([k, l]) => `<label><input type="radio" name="level" value="${k}" ${sb.level === k ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
        <fieldset class="field"><legend>5 · ¿Qué quieres resolver?</legend><div class="choice">${Object.entries(GOAL_LABELS).map(([k, l]) => `<label><input type="checkbox" name="goal" value="${k}" ${sb.goals.has(k) ? 'checked' : ''}>${l}</label>`).join('')}</div></fieldset>
        <button type="submit" class="btn primary">Generar configuraciones</button>
      </form>
      <div id="sb-results">${sb.results ? resultsHTML() : '<div class="empty">Tus configuraciones aparecerán aquí.<span class="hint">Ejemplo: moto deportiva, 600 €, uso diario, objetivo seguridad.</span></div>'}</div>
    </div></div>`;
}
function resultsHTML() {
  if (!sb.results.length) return '<div class="empty">No hay combinaciones dentro del presupuesto con esos objetivos. Prueba a subir el presupuesto o añadir objetivos.</div>';
  return `<div class="builds">${sb.results.map((b, i) => `<section class="build">
    <span class="kicker">${esc(vehicleById(sb.vehicleId).name)}</span><h3>${b.name}</h3>
    <div class="total">${fmt(b.total)}</div>
    ${b.total != null ? `<div class="meter" aria-label="Uso del presupuesto"><span style="width:${Math.min(100, (b.total / sb.budget) * 100)}%"></span></div>
    <span class="hint" style="margin:0">Presupuesto restante: <span class="mono">${fmt(b.remaining)}</span></span>` : '<span class="hint" style="margin:0">Precios bajo consulta: el presupuesto se aplicará cuando haya tarifas.</span>'}
    <ul>${b.items.map((p) => `<li><span>${esc(p.name)} ${p.model3d ? '<span class="tag ok">3D</span>' : ''}</span><span>${fmt(p.price)}</span></li>`).join('')}</ul>
    <p class="why">${esc(b.why)}</p>
    <span class="tag ok">Compatible con ${esc(vehicleById(sb.vehicleId).name)} (datos demo)</span>
    <div class="card-actions"><button type="button" class="btn small light" data-sb-install="${i}">Instalar todo y ver en 3D</button><button type="button" class="btn small primary" data-sb-cart="${i}">Añadir al carrito</button></div>
  </section>`).join('')}</div>`;
}

// ---------------------------------------------------------------- PACKS
const packEdits = {};
function renderPacks() {
  const s = store.get(); const world = App.world;
  page.innerHTML = `<div class="page-inner">${head('Ready to Ride', 'Packs completos', 'Conjuntos pensados por necesidad. Puedes quitar productos antes de comprar; el ahorro mostrado es simulado.', `<div class="seg" style="width:220px">${['bike', 'moto'].map((w) => `<button type="button" data-pw="${w}" class="${w === world ? 'on' : ''}">${WORLDS[w].label}</button>`).join('')}</div>`)}
    <div class="packs">${PACKS.filter((p) => p.world === world).map((pk) => {
      const vid = s.configs[world].vehicleId; const info = packInfo(pk, vid); const sel = packEdits[pk.id] || new Set(pk.items); packEdits[pk.id] = sel;
      const chosen = info.items.filter((p) => sel.has(p.id)); const sum = sumPrices(chosen); const price = sum == null ? null : sum * (1 - pk.discount / 100);
      return `<section class="pack"><span class="kicker">${WORLDS[world].label}${pk.discount ? ` · −${pk.discount}%` : ''} · ${info.items.length} productos</span><h3 style="font-size:28px">${esc(pk.name)}</h3><p class="why" style="margin:0">${esc(pk.description)}</p>
        <div class="pack-thumbs">${info.items.slice(0, 6).map((p) => `<div class="acc-img">${productImage(p)}</div>`).join('')}</div>
        <div class="pack-items">${info.items.map((p) => `<label><input type="checkbox" data-pk="${pk.id}|${p.id}" ${sel.has(p.id) ? 'checked' : ''}><span>${esc(p.name)} ${p.compat.includes(vid) ? '' : `<span class="tag warn">No compatible con ${esc(vehicleById(vid).name)}</span>`}</span><span class="mono">${fmt(p.price)}</span></label>`).join('')}</div>
        <div class="pack-price">${price == null ? '<strong style="font-size:18px">Precio del pack bajo consulta</strong>' : `${pk.discount ? `<s>${fmt(sum)}</s>` : ''}<strong>${fmt(price)}</strong>${pk.discount ? `<span class="tag ok">Ahorro ${fmt(sum - price)}</span>` : ''}`}</div>
        <div class="card-actions"><button type="button" class="btn small light" data-pk-install="${pk.id}">Instalar compatibles en 3D</button><button type="button" class="btn small primary" data-pk-cart="${pk.id}">Añadir pack al carrito</button></div></section>`;
    }).join('')}</div>
    ${PACKS.some((p) => p.world === world) ? '' : `<div class="empty">El catálogo actual no incluye packs de ${WORLDS[world].label.toLowerCase()}.</div>`}
    <p class="hint">Puedes quitar productos de cada pack antes de añadirlo. Precios bajo consulta.</p></div>`;
}
async function installMany(world, ids) {
  const vid = store.get().configs[world].vehicleId; const done = []; const skipped = [];
  store.update('config', (st) => {
    const cfg = st.configs[world];
    for (const id of ids) {
      const p = productById(id);
      if (!p?.model3d) continue;
      if (!p.compat.includes(vid)) { skipped.push(p.name); continue; }
      const cur = cfg.accessories.map((a) => a.id);
      const c = conflictsWith(p, cur);
      if (c.some((x) => done.includes(x))) { skipped.push(p.name); continue; }
      cfg.accessories = cfg.accessories.filter((a) => !c.includes(a.id));
      if (missingRequires(p, cfg.accessories.map((a) => a.id)).length) { skipped.push(p.name); continue; }
      if (!cfg.accessories.some((a) => a.id === p.id)) cfg.accessories.push({ id: p.id, variant: p.variants[0].id });
      done.push(p.id);
    }
  });
  invalidateStudio();
  location.hash = world + '-studio';
  setTimeout(() => toast(`${done.length} productos instalados virtualmente.${skipped.length ? ` Omitidos por compatibilidad o conflicto: ${skipped.map(esc).join(', ')}.` : ''}`, { ms: 6000 }), 900);
}

// ---------------------------------------------------------------- GARAGE
function renderGarage() {
  const g = store.get().garage;
  page.innerHTML = `<div class="page-inner">${head('My Garage', 'Tu garaje', 'Vehículos guardados en este navegador. Edítalos, duplícalos, compártelos o expórtalos como JSON.', `<label class="btn small file-btn">Importar JSON<input type="file" id="g-import" accept="application/json,.json"></label><a class="btn small primary" href="#${App.world}-studio">Configurar nuevo</a>`)}
    ${g.length ? `<div class="garage">${g.map((e) => {
      const v = vehicleById(e.cfg.vehicleId); const items = e.cfg.accessories.map((a) => productById(a.id)).filter(Boolean); const total = items.length ? sumPrices(items) : 0;
      return `<article class="slot" data-gid="${e.id}">
        <div class="slot-img">${e.img ? `<img src="${e.img}" alt="Vista de ${esc(e.name)}">` : `<span class="hint">${esc(v.name)}</span>`}</div>
        <div class="slot-body"><input class="slot-name" value="${esc(e.name)}" data-rename="${e.id}" aria-label="Nombre del vehículo" maxlength="40">
          <span class="acc-brand">${esc(v.name)} · ${esc(v.type)} · ${new Date(e.date).toLocaleDateString('es-ES')}</span>
          <div class="color-dots">${PAINT_ZONES[e.world].map((z) => `<i title="${z.label}" style="background:${e.cfg.colors[z.id]}"></i>`).join('')}</div>
          <span style="font-size:13px;color:var(--titanium)">${items.length} accesorio${items.length === 1 ? '' : 's'}: ${items.map((p) => esc(p.name)).join(', ') || 'ninguno'}</span>
          <span class="mono">${fmt(total)}</span></div>
        <div class="slot-actions">
          <button type="button" class="btn small light" data-g-open="${e.id}">Editar</button>
          <button type="button" class="btn small primary" data-g-cart="${e.id}">Todo al carrito</button>
          <button type="button" class="btn small ghost" data-g-dup="${e.id}">Duplicar</button>
          <button type="button" class="btn small ghost" data-g-share="${e.id}">Compartir / JSON</button>
          <button type="button" class="btn small ghost" data-g-del="${e.id}">Eliminar</button>
        </div></article>`;
    }).join('')}</div>` : `<div class="empty">Aún no has guardado ningún vehículo.<a class="btn small primary" href="#${App.world}-studio">Ir al ${WORLDS[App.world].studio}</a></div>`}</div>`;
}

// ---------------------------------------------------------------- COMPARE
function renderCompare() {
  const ids = store.get().compare; const list = ids.map(productById).filter(Boolean);
  const cat = list[0]?.category;
  const pool = cat ? PRODUCTS.filter((p) => p.category === cat && !ids.includes(p.id)) : [];
  page.innerHTML = `<div class="page-inner">${head('Compare Lab', 'Comparador', `Hasta ${SETTINGS.maxCompare} productos de la misma categoría. Los datos son de demostración; donde no hay dato, se indica.`)}
    ${list.length ? `<div class="table-wrap"><table class="cmp"><thead><tr><th></th>${list.map((p) => `<th><div class="acc-img" style="width:100%;height:120px">${productImage(p)}</div>${esc(p.name)}<div><button type="button" class="link-btn" data-cmp="${p.id}">Quitar</button></div></th>`).join('')}</tr></thead>
      <tbody>
        <tr><th>Precio</th>${list.map((p) => `<td class="mono">${fmt(p.price)}</td>`).join('')}</tr>
        <tr><th>Marca</th>${list.map((p) => `<td>${esc(p.brand)}</td>`).join('')}</tr>
        <tr><th>Materiales</th>${list.map((p) => `<td>${esc(p.specs.Material || '—')}</td>`).join('')}</tr>
        <tr><th>Dimensiones</th>${list.map((p) => `<td>${esc(p.specs.Dimensiones || p.specs.Capacidad || p.specs.Diámetro || '—')}</td>`).join('')}</tr>
        <tr><th>Peso</th>${list.map((p) => `<td>${esc(p.specs.Peso || 'Sin dato')}</td>`).join('')}</tr>
        <tr><th>Compatibilidad</th>${list.map((p) => `<td>${esc(compat(p))}</td>`).join('')}</tr>
        <tr><th>Variantes</th>${list.map((p) => `<td>${p.variants.map((v) => esc(v.name)).join(', ')}</td>`).join('')}</tr>
        <tr><th>Ventajas</th>${list.map((p) => `<td>${p.pros.length ? `<ul>${p.pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '—'}</td>`).join('')}</tr>
        <tr><th>Limitaciones</th>${list.map((p) => `<td>${p.cons.length ? `<ul>${p.cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '—'}</td>`).join('')}</tr>
        <tr><th>Prueba virtual</th>${list.map((p) => `<td>${p.model3d ? `<button type="button" class="btn small light" data-try="${p.id}">Alternar sobre el vehículo</button>` : 'No disponible'}</td>`).join('')}</tr>
        <tr><th></th>${list.map((p) => `<td><button type="button" class="btn small primary" data-add="${p.id}">Añadir</button></td>`).join('')}</tr>
      </tbody></table></div>
      ${pool.length && list.length < SETTINGS.maxCompare ? `<h2 class="section-title">Añadir de ${esc(categoryName(cat))}</h2><div class="grid">${pool.slice(0, 4).map(card).join('')}</div>` : ''}`
      : `<div class="empty">Añade productos con el botón «Comparar» desde Quick Shop o el configurador.<a class="btn small" href="#shop">Ir a Quick Shop</a></div>`}</div>`;
}

// ---------------------------------------------------------------- WISHLIST
function renderWishlist() {
  const s = store.get(); const list = s.wishlist.map(productById).filter(Boolean);
  const recos = recommend({ world: App.world, vehicleId: s.configs[App.world].vehicleId, exclude: [...s.wishlist, ...s.cart.map((l) => l.pid)], seed: s.wishlist, viewed: s.viewed, visitedCats: s.visitedCats, limit: 4 });
  page.innerHTML = `<div class="page-inner">${head('Wishlist', 'Favoritos', 'Guardados en este navegador.', list.length ? '<button type="button" class="btn small primary" id="wish-all">Añadir todo al carrito</button>' : '')}
    ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : '<div class="empty">No tienes favoritos todavía. Usa el corazón en cualquier producto.</div>'}
    ${recos.length ? `<h2 class="section-title">Recomendado para ti <small>Según tu vehículo y lo que has visto</small></h2><div class="grid">${recos.map(card).join('')}</div>` : ''}</div>`;
}

// ---------------------------------------------------------------- CHECKOUT (simulado)
function renderCheckout() {
  const s = store.get(); const T = cartTotals(s.cart, s.promo, s.shipping);
  if (!T.lines.length) { page.innerHTML = `<div class="page-inner">${head('Checkout', 'Checkout simulado', '')}<div class="empty">Tu carrito está vacío.<a class="btn small" href="#shop">Ir a Quick Shop</a></div></div>`; return; }
  page.innerHTML = `<div class="page-inner">${head('Checkout · Simulación', 'Finalizar pedido de prueba', 'Ninguna operación es real: no se solicitan datos bancarios ni se procesan pagos.')}
    <form class="checkout" id="co-form" novalidate>
      <div>
        <section class="co-section"><h2>Contacto <span class="tag dim">Datos de demostración</span></h2>
          <div class="two"><label class="field" for="co-name"><span>Nombre</span><input type="text" id="co-name" required value="Cliente Demo"></label><label class="field" for="co-email"><span>Email</span><input type="email" id="co-email" required value="demo@ridestudio.example"></label></div>
          <label class="field" for="co-tel"><span>Teléfono</span><input type="tel" id="co-tel" value="600 000 000"></label></section>
        <section class="co-section"><h2>Envío <span class="tag dim">Dirección de ejemplo</span></h2>
          <label class="field" for="co-addr"><span>Dirección</span><input type="text" id="co-addr" required value="Calle de Ejemplo 1"></label>
          <div class="two"><label class="field" for="co-city"><span>Ciudad</span><input type="text" id="co-city" required value="Madrid"></label><label class="field" for="co-zip"><span>Código postal</span><input type="text" id="co-zip" required value="28001"></label></div>
          <div class="field"><span>Método de envío</span>${SETTINGS.shipping.map((m) => `<label class="radio-card"><input type="radio" name="ship" value="${m.id}" ${s.shipping === m.id ? 'checked' : ''}><span>${esc(m.name)}${m.freeOverThreshold ? ` · gratis desde ${fmt(SETTINGS.freeShippingThreshold)}` : ''}</span><span>${m.price ? fmt(m.price) : 'Gratis'}</span></label>`).join('')}</div></section>
        <section class="co-section"><h2>Pago simulado</h2>
          ${[['card', 'Tarjeta (simulada)'], ['paypal', 'Monedero digital (simulado)'], ['transfer', 'Transferencia (simulada)']].map(([k, l], i) => `<label class="radio-card"><input type="radio" name="pay" value="${k}" ${i === 0 ? 'checked' : ''}><span>${l}</span><span></span></label>`).join('')}
          <p class="hint" style="margin:0">Este prototipo no pide números de tarjeta ni datos bancarios y no procesa pagos.</p></section>
      </div>
      <aside class="summary"><h2 style="font-size:20px;letter-spacing:.08em">Resumen</h2>
        ${T.lines.map((l) => `<div class="sum-row"><span>${l.qty} × ${esc(l.product.name)}</span><span>${fmt(lineTotal(l.product, l.qty))}</span></div>`).join('')}
        <div class="sum-row"><span>Subtotal</span><span>${fmt(T.subtotal)}</span></div>
        ${T.discount ? `<div class="sum-row discount"><span>Descuento (${esc(s.promo)})</span><span>−${fmt(T.discount)}</span></div>` : ''}
        <div class="sum-row"><span>Envío</span><span>${T.quote ? 'A consultar' : T.shipping ? fmt(T.shipping) : 'Gratis'}</span></div>
        <div class="sum-row total"><span>Total</span><span>${fmt(T.total)}</span></div>
        <button type="submit" class="btn primary block">${T.quote ? 'Enviar solicitud de oferta (simulada)' : 'Confirmar pedido de prueba'}</button>
        <p class="hint" style="margin:0">Al confirmar se crea un pedido simulado en este navegador.</p></aside>
    </form></div>`;
}
function renderTracking(id) {
  const orders = store.get().orders; const o = orders.find((x) => x.id === id) || orders[0];
  if (!o) { page.innerHTML = `<div class="page-inner">${head('Order Tracking', 'Seguimiento', '')}<div class="empty">No hay pedidos de prueba todavía.<a class="btn small" href="#shop">Ir a Quick Shop</a></div></div>`; return; }
  const step = SETTINGS.trackingStepSeconds; const elapsed = (Date.now() - o.date) / 1000 + (o.boost || 0) * step;
  const stages = ['Pedido recibido', 'Preparando pedido', 'Pedido enviado', 'Pedido entregado'];
  const cur = Math.min(3, Math.floor(elapsed / step));
  page.innerHTML = `<div class="page-inner">${head('Order Tracking · Simulación', `Pedido ${esc(o.id)}`, `Confirmado el ${new Date(o.date).toLocaleString('es-ES')}. Las etapas avanzan automáticamente cada ${step} s para la demostración.`, `<button type="button" class="btn small" id="trk-adv" ${cur >= 3 ? 'disabled' : ''}>Avanzar simulación</button>`)}
    <ol class="timeline">${stages.map((st, i) => `<li class="${i <= cur ? 'done' : ''}"><strong>${st}</strong><small>${i <= cur ? (i === cur ? 'Estado actual' : 'Completado') : 'Pendiente'}</small></li>`).join('')}</ol>
    <h2 class="section-title">Detalle</h2>
    <div class="summary" style="position:static;max-width:520px">${o.lines.map((l) => `<div class="sum-row"><span>${l.qty} × ${esc(l.name)}</span><span>${fmt(l.price == null ? null : l.price * l.qty)}</span></div>`).join('')}<div class="sum-row total"><span>Total simulado</span><span>${fmt(o.total)}</span></div></div>
    ${orders.length > 1 ? `<h2 class="section-title">Otros pedidos de prueba</h2><div class="list-btns" style="max-width:520px">${orders.filter((x) => x.id !== o.id).map((x) => `<a class="btn ghost" href="#tracking-${x.id}">${esc(x.id)} · ${fmt(x.total)}</a>`).join('')}</div>` : ''}</div>`;
  page.dataset.order = o.id;
  clearTimeout(App._trkTimer); if (cur < 3) App._trkTimer = setTimeout(() => { if (location.hash.startsWith('#tracking')) renderTracking(o.id); }, 4000);
}

// ---------------------------------------------------------------- router entry
let current = { name: null, arg: null };
export function renderPage(name, arg) {
  current = { name, arg };
  const map = { shop: renderShop, product: () => renderProduct(arg), 'smart-build': renderSmart, packs: renderPacks, garage: renderGarage, compare: renderCompare, wishlist: renderWishlist, checkout: renderCheckout, tracking: () => renderTracking(arg) };
  (map[name] || renderShop)();
  page.scrollTop = 0;
}
function rerender() { const y = page.scrollTop; renderPage(current.name, current.arg); page.scrollTop = y; }

// ---------------------------------------------------------------- events
page.addEventListener('click', async (e) => {
  const b = e.target.closest('button, a'); if (!b) return; const d = b.dataset;
  if (d.add) { addToCart(d.add); return; }
  if (d.fav) { toggleWish(d.fav); if (current.name === 'wishlist') rerender(); else if (current.name === 'product') rerender(); return; }
  if (d.quick) { quickView(d.quick); return; }
  if (d.try) { viewInVehicle(d.try); return; }
  if (d.cmp) { toggleCompare(d.cmp); return; }
  if (d.sugg) {
    const a = d.sugg; page.querySelector('#suggest').hidden = true;
    if (a.startsWith('product-')) { location.hash = a; return; }
    if (a.startsWith('cat:')) { shop.cats = new Set([a.slice(4)]); shop.q = ''; }
    if (a.startsWith('brand:')) { shop.brands = new Set([a.slice(6)]); shop.q = ''; }
    renderShop(); return;
  }
  if (d.sw) { shop.world = d.sw; renderShop(); return; }
  if (b.id === 'fclear') { Object.assign(shop, { q: '', world: 'all', cats: new Set(), brands: new Set(), min: '', max: '', compat: '', only3d: false, sort: 'rel' }); renderShop(); return; }
  // product page
  if (d.pv) { page.dataset.pv = d.pv; page.querySelectorAll('[data-pv]').forEach((x) => x.classList.toggle('on', x === b)); return; }
  if (d.gimg !== undefined) { const p = productById(page.dataset.pid); page.querySelector('#gmain').innerHTML = productImage(p, +d.gimg); page.querySelectorAll('[data-gimg]').forEach((x) => x.classList.toggle('on', x === b)); return; }
  if (d.addPdp) { addToCart(d.addPdp, page.dataset.pv); return; }
  if (d.tryPdp) { viewInVehicle(d.tryPdp, page.dataset.pv); return; }
  // smart build
  if (d.sbw) { sb.world = d.sbw; sb.vehicleId = null; sb.results = null; sb.budget = Math.min(sb.budget, d.sbw === 'bike' ? 800 : 2000); renderSmart(); return; }
  if (d.sbInstall !== undefined) { const bld = sb.results[+d.sbInstall]; App.world = sb.world; store.update('config', (s) => { if (s.configs[sb.world].vehicleId !== sb.vehicleId) s.configs[sb.world] = { ...defaultConfig(sb.vehicleId), env: s.configs[sb.world].env }; s.configs[sb.world].accessories = []; }); installMany(sb.world, bld.items.map((p) => p.id)); return; }
  if (d.sbCart !== undefined) { const bld = sb.results[+d.sbCart]; let n = 0; bld.items.forEach((p) => { if (addToCart(p.id, null, 1, { dedupe: true, silent: true })) n++; }); toast(`${n} productos añadidos al carrito.`, { action: 'Ver carrito', onAction: openCart }); return; }
  // packs
  if (d.pw) { App.world = d.pw; document.body.dataset.world = d.pw; renderPacks(); return; }
  if (d.pkInstall) { const sel = packEdits[d.pkInstall]; installMany(App.world, [...sel]); return; }
  if (d.pkCart) { const sel = packEdits[d.pkCart]; let n = 0; [...sel].forEach((id) => { if (addToCart(id, null, 1, { dedupe: true, silent: true })) n++; }); toast(`Pack: ${n} productos añadidos al carrito. El ahorro del pack es simulado.`, { action: 'Ver carrito', onAction: openCart }); return; }
  // garage
  const G = (id) => store.get().garage.find((x) => x.id === id);
  if (d.gOpen) { const g = G(d.gOpen); store.update('config', (s) => { s.configs[g.world] = JSON.parse(JSON.stringify(g.cfg)); }); invalidateStudio(); location.hash = g.world + '-studio'; return; }
  if (d.gCart) { const g = G(d.gCart); let n = 0; g.cfg.accessories.forEach((a) => { if (addToCart(a.id, a.variant, 1, { dedupe: true, silent: true })) n++; }); toast(`${n} accesorios añadidos (sin duplicados).`, { action: 'Ver carrito', onAction: openCart }); return; }
  if (d.gDup) { const g = G(d.gDup); store.update('garage', (s) => { s.garage.splice(s.garage.indexOf(s.garage.find((x) => x.id === g.id)) + 1, 0, { ...JSON.parse(JSON.stringify(g)), id: 'g' + Date.now().toString(36), name: g.name + ' (copia)', date: Date.now() }); }); renderGarage(); return; }
  if (d.gShare) { const g = G(d.gShare); shareConfig(g.world, g.cfg); return; }
  if (d.gDel) { const g = G(d.gDel); confirmModal('Eliminar vehículo', `<p>Se eliminará «${esc(g.name)}» de My Garage en este navegador. No se puede deshacer.</p>`, 'Eliminar', () => { store.update('garage', (s) => { s.garage = s.garage.filter((x) => x.id !== g.id); }); renderGarage(); }); return; }
  if (b.id === 'wish-all') { let n = 0; store.get().wishlist.forEach((id) => { if (addToCart(id, null, 1, { dedupe: true, silent: true })) n++; }); toast(`${n} favoritos añadidos al carrito.`, { action: 'Ver carrito', onAction: openCart }); return; }
  if (b.id === 'trk-adv') { store.update('orders', (s) => { const o = s.orders.find((x) => x.id === page.dataset.order); o.boost = (o.boost || 0) + 1; }); renderTracking(page.dataset.order); return; }
});
page.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'search') { shop.q = t.value; suggest(t.value); drawGrid(); }
  if (t.id === 'pmin') { shop.min = t.value; drawGrid(); }
  if (t.id === 'pmax') { shop.max = t.value; drawGrid(); }
  if (t.id === 'sb-budget') { sb.budget = +t.value; page.querySelector('#sb-bv').textContent = fmt(sb.budget); }
});
page.addEventListener('keydown', (e) => {
  if (e.target.id !== 'search') return; const box = page.querySelector('#suggest'); if (box.hidden) return;
  const opts = [...box.querySelectorAll('button:not([disabled])')]; let i = opts.findIndex((o) => o.classList.contains('active'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = e.key === 'ArrowDown' ? Math.min(opts.length - 1, i + 1) : Math.max(0, i - 1); opts.forEach((o, k) => o.classList.toggle('active', k === i)); e.target.setAttribute('aria-activedescendant', opts[i]?.id || ''); }
  if (e.key === 'Enter' && i >= 0) { e.preventDefault(); opts[i].click(); }
  if (e.key === 'Escape') box.hidden = true;
});
page.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.cat) { t.checked ? shop.cats.add(t.dataset.cat) : shop.cats.delete(t.dataset.cat); drawGrid(); }
  if (t.dataset.brand) { t.checked ? shop.brands.add(t.dataset.brand) : shop.brands.delete(t.dataset.brand); drawGrid(); }
  if (t.id === 'fcompat') { shop.compat = t.value; drawGrid(); }
  if (t.id === 'f3d') { shop.only3d = t.checked; drawGrid(); }
  if (t.id === 'fsort') { shop.sort = t.value; drawGrid(); }
  if (t.id === 'sb-veh') sb.vehicleId = t.value;
  if (t.dataset.pk) { const [pk, id] = t.dataset.pk.split('|'); t.checked ? packEdits[pk].add(id) : packEdits[pk].delete(id); renderPacks(); }
  if (t.dataset.rename) { const v = t.value.trim(); if (v) store.update('garage', (s) => { s.garage.find((x) => x.id === t.dataset.rename).name = v; }); }
  if (t.name === 'ship') { store.update('cart', (s) => { s.shipping = t.value; }); renderCheckout(); }
  if (t.id === 'g-import' && t.files[0]) {
    t.files[0].text().then((txt) => {
      try {
        const d = JSON.parse(txt); const c = d.config; const v = vehicleById(c?.vehicleId); if (!v) throw new Error('vehículo');
        const cfg = { vehicleId: v.id, colors: { ...v.defaults, ...(c.colors || {}) }, finishes: { ...v.finishes, ...(c.finishes || {}) }, accessories: (c.accessories || []).filter((a) => productById(a.id)?.compat.includes(v.id)), env: c.env || 'studio' };
        store.update('garage', (s) => { s.garage.unshift({ id: 'g' + Date.now().toString(36), name: 'Importado · ' + v.name, world: v.world, date: Date.now(), img: null, cfg }); });
        toast('Configuración importada.'); renderGarage();
      } catch (err) { toast('El archivo no es una configuración válida de RIDE STUDIO.', { warn: true }); }
    });
  }
});
page.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'sb-form') {
    const f = e.target; sb.use = f.use.value; sb.level = f.level.value; sb.goals = new Set([...f.querySelectorAll('[name="goal"]:checked')].map((x) => x.value)); sb.vehicleId = f.querySelector('#sb-veh').value;
    sb.results = smartBuild({ vehicleId: sb.vehicleId, budget: sb.budget, use: sb.use, level: sb.level, goals: [...sb.goals] });
    page.querySelector('#sb-results').innerHTML = resultsHTML(); return;
  }
  if (e.target.id === 'co-form') {
    const f = e.target; const bad = [...f.querySelectorAll('[required]')].filter((x) => !x.value.trim() || (x.type === 'email' && !/^\S+@\S+\.\S+$/.test(x.value)));
    f.querySelectorAll('[required]').forEach((x) => x.setAttribute('aria-invalid', bad.includes(x) ? 'true' : 'false'));
    if (bad.length) { toast('Revisa los campos marcados: faltan datos o el email no es válido.', { warn: true }); bad[0].focus(); return; }
    const s = store.get(); const T = cartTotals(s.cart, s.promo, s.shipping);
    const id = 'RS-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    store.update('orders', (st) => { st.orders.unshift({ id, date: Date.now(), total: T.total, lines: T.lines.map((l) => ({ pid: l.pid, name: l.product.name, price: l.product.price, qty: l.qty })), boost: 0 }); st.cart = []; st.promo = null; });
    toast(`Pedido de prueba ${id} confirmado. No se ha realizado ningún cobro.`, { ms: 6000 });
    location.hash = 'tracking-' + id;
  }
});
