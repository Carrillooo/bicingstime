// BIKE STUDIO & MOTO STUDIO — paneles, hotspots, accesorios, modos y barra inferior.
import { App } from '../app.js';
import { store, defaultConfig } from '../core/store.js';
import { PRODUCTS, productById, categoryName } from '../data/catalog.js';
import { PACKS } from '../data/packs.js';
import { VEHICLES, vehicleById, vehiclesOf, ZONES, PAINT_ZONES, COLORS, FINISHES, ENVIRONMENTS, VIEWS, WORLDS } from '../data/vehicles.js';
import { fmt, esc, isCompatible, conflictsWith, missingRequires, recommend, packInfo, encodeConfig, sumPrices } from '../core/logic.js';
import { productImage, toast, modal, confirmModal, copyText } from './common.js';
import { addToCart, openCart } from './cart.js';
import { fallbackVehicleSVG } from './fallback.js';

const $ = (s, r = document) => r.querySelector(s);
const ui = { zone: null, list: 'all', paintZone: 'primary', reco: null, loadedKey: null, loading: false };
const cfg = () => store.get().configs[App.world];
const variantHex = (p, vid) => (p.variants.find((v) => v.id === vid) || p.variants[0])?.hex;

// ---------------------------------------------------------------- framing
export function updateInsets() {
  if (!App.engine || App.view !== 'studio') return;
  const W = innerWidth, Hh = innerHeight; const mobile = matchMedia('(max-width: 760px)').matches;
  const top = ($('#stage-ui-top') || $('.stage-top')).getBoundingClientRect().bottom + 8;
  if (mobile) { App.engine.setInsets({ left: 0, right: 0, top, bottom: Hh - $('.mobile-tabs').getBoundingClientRect().top + 50 }); return; }
  const L = $('#panel-left').getBoundingClientRect(), R = $('#panel-right').getBoundingClientRect(), B = $('#studio-bar').getBoundingClientRect();
  App.engine.setInsets({ left: Math.max(0, L.right + 8), right: Math.max(0, W - R.left + 8), top: Math.min(top, Hh * 0.3), bottom: Hh - B.top + 50 });
}
addEventListener('resize', () => updateInsets());

// ---------------------------------------------------------------- enter
export async function enterStudio(world, { fromTransition = false, mode = null } = {}) {
  App.world = world; document.body.dataset.world = world;
  $('#studio-title').textContent = WORLDS[world].studio;
  const c = cfg(); const def = vehicleById(c.vehicleId);
  const key = world + ':' + c.vehicleId;
  renderLeft(); renderRight(); renderBar(); renderBadge();
  if (App.engine) {
    if (ui.loadedKey !== key || fromTransition || App.engine.info().world !== world || App.engine.info().vehicleId !== c.vehicleId) {
      ui.loadedKey = key; ui.loading = true;
      App.engine.setEnvironment(c.env || 'studio'); updateInsets();
      await App.engine.enterStudio(world, def, c, { fromTransition });
      ui.loading = false;
    } else await App.engine.enterStudio(world, def, c, { fromTransition: false });
    renderBadge();
    App.engine.setMode(mode || 'normal'); syncModeTabs(); renderModePanel();
  } else renderFallback();
}
export function invalidateStudio() { ui.loadedKey = null; }

// ---------------------------------------------------------------- left panel
function renderLeft() {
  const c = cfg(); const world = App.world;
  const zones = PAINT_ZONES[world]; const curHex = c.colors[ui.paintZone]; const curFin = c.finishes[ui.paintZone];
  const info = App.engine?.info() || {};
  $('#left-body').innerHTML = `
    <div class="group"><div class="group-label">Vehículo</div>
      <div class="seg">${['bike', 'moto'].map((w) => `<button type="button" data-world-to="${w}" class="${w === world ? 'on' : ''}">${WORLDS[w].label}</button>`).join('')}</div></div>
    <div class="group"><div class="group-label">Modelo</div>
      <div class="list-btns">${vehiclesOf(world).map((v) => `<button type="button" data-vehicle="${v.id}" class="${v.id === c.vehicleId ? 'on' : ''}"><span>${esc(v.name)}</span><small>${esc(v.type)}</small></button>`).join('')}</div></div>
    <div class="group"><div class="group-label">Color <em>${esc((COLORS.find((x) => x.hex.toLowerCase() === (curHex || '').toLowerCase()) || { name: 'Personalizado' }).name)}</em></div>
      <div class="zone-tabs" role="tablist">${zones.map((z) => `<button type="button" role="tab" aria-selected="${z.id === ui.paintZone}" data-pz="${z.id}" class="${z.id === ui.paintZone ? 'on' : ''}">${z.label}</button>`).join('')}</div>
      ${info.approximate && ui.paintZone !== 'primary' ? '<p class="hint">En modelos importados solo se pinta el material elegido abajo.</p>' : ''}
      <div class="swatches">${COLORS.map((col) => `<button type="button" class="swatch ${col.hex.toLowerCase() === (curHex || '').toLowerCase() ? 'on' : ''}" data-color="${col.hex}" data-fin="${col.finish}" title="${esc(col.name)}" aria-label="${esc(col.name)}"><span style="background:${col.hex}"></span></button>`).join('')}</div>
      <label class="swatch-custom" for="custom-color">Color personalizado <input id="custom-color" type="color" value="${curHex || '#888888'}"></label></div>
    <div class="group"><div class="group-label">Acabado</div>
      <div class="seg">${FINISHES.map((f) => `<button type="button" data-finish="${f.id}" class="${f.id === curFin ? 'on' : ''}">${f.name.replace('Fibra de carbono', 'Carbono')}</button>`).join('')}</div>
      <p class="hint">Personalización visual: cambiar el color no añade coste al carrito.</p></div>
    <div class="group"><div class="group-label">Escenario</div>
      <select class="select" id="env-select" aria-label="Escenario">${ENVIRONMENTS.map((e) => `<option value="${e.id}" ${e.id === (c.env || 'studio') ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
    <div class="group"><div class="group-label">Modelo 3D propio</div>
      <label class="btn small file-btn">Importar GLB / GLTF<input type="file" id="glb-input" accept=".glb,.gltf,model/gltf-binary"></label>
      ${info.imported ? `<p class="hint">Cargado: ${esc(info.imported)} · anclajes aproximados.</p><label class="field" style="margin-top:8px"><span>Material pintable</span><select class="select" id="paint-target">${(App._importMats || []).map((m) => `<option value="${m.index}">${esc(m.name)}</option>`).join('')}</select></label>` : '<p class="hint">Sustituye el modelo provisional por un archivo de tu ordenador (solo en esta sesión).</p>'}
    </div>
    <div class="group"><div class="group-label">Herramientas</div>
      <div class="list-btns">
        <button type="button" data-action="before-after"><span>Before &amp; After</span><small>Comparar</small></button>
        <button type="button" data-tool="reset-config"><span>Restablecer configuración</span><small>Colores y accesorios</small></button>
        <a class="btn ghost small" href="#garage">Abrir My Garage</a>
      </div></div>`;
}

// ---------------------------------------------------------------- right panel
function productCardStudio(p, installed, inCart) {
  const isOn = installed.has(p.id); const v = (cfg().accessories.find((a) => a.id === p.id) || {}).variant || p.variants[0]?.id;
  return `<article class="acc" data-pid="${p.id}">
    <div class="acc-img">${productImage(p)}</div>
    <div class="acc-main">
      <span class="acc-brand">${esc(p.brand)} · ${esc(categoryName(p.category))}</span>
      <span class="acc-name"><button type="button" data-quick="${p.id}">${esc(p.name)}</button></span>
      <span class="acc-price">${fmt(p.price)}</span>
      <div class="acc-meta">
        ${p.model3d ? '<span class="tag ok">Prueba 3D</span>' : '<span class="tag dim">Prueba virtual no disponible</span>'}
        ${isOn ? '<span class="tag accent">Instalado (virtual)</span>' : ''}${inCart.has(p.id) ? '<span class="tag">En carrito</span>' : ''}
        ${p.variants.length > 1 ? `<span class="vdots">${p.variants.map((x) => `<button type="button" class="vdot ${x.id === v ? 'on' : ''}" data-variant="${p.id}|${x.id}" title="${esc(x.name)}" aria-label="Variante ${esc(x.name)}"><span style="background:${x.hex}"></span></button>`).join('')}</span>` : ''}
      </div>
      <div class="acc-actions">
        ${p.model3d ? (isOn ? `<button type="button" class="btn small" data-uninstall="${p.id}">Quitar</button>` : `<button type="button" class="btn small light" data-install="${p.id}">Probar</button>`) : ''}
        <button type="button" class="btn small ${inCart.has(p.id) ? 'ghost' : 'primary'}" data-cart="${p.id}">${inCart.has(p.id) ? 'Añadir otro' : 'Añadir'}</button>
        <button type="button" class="btn small ghost" data-cmp="${p.id}">Comparar</button>
      </div>
    </div></article>`;
}
export function renderRight() {
  const c = cfg(); const s = store.get(); const world = App.world; const v = vehicleById(c.vehicleId);
  const installed = new Set(c.accessories.map((a) => a.id)); const inCart = new Set(s.cart.map((l) => l.pid));
  let list = PRODUCTS.filter((p) => p.world === world);
  const incompatible = list.filter((p) => !isCompatible(p, c.vehicleId)).length;
  list = list.filter((p) => isCompatible(p, c.vehicleId));
  const zone = ui.zone ? ZONES[world].find((z) => z.id === ui.zone) : null;
  if (zone) list = list.filter((p) => p.zones.includes(zone.id) || zone.slots.includes(p.slot));
  if (ui.list === 'installed') list = list.filter((p) => installed.has(p.id));
  if (ui.list === '3d') list = list.filter((p) => p.model3d);
  list.sort((a, b) => (b.model3d ? 1 : 0) - (a.model3d ? 1 : 0));
  $('#acc-title').textContent = zone ? zone.label : 'Accesorios';
  $('#zone-clear').hidden = !zone;
  const reco = ui.reco && productById(ui.reco)?.world === world ? productById(ui.reco) : null;
  $('#right-body').innerHTML = `
    <div class="acc-filters" role="group" aria-label="Filtrar accesorios">
      ${[['all', 'Todos'], ['3d', 'Con prueba 3D'], ['installed', `Instalados (${installed.size})`]].map(([k, l]) => `<button type="button" data-list="${k}" class="${ui.list === k ? 'on' : ''}">${l}</button>`).join('')}
    </div>
    ${reco && !installed.has(reco.id) ? `<div class="reco"><strong>Combina con lo que acabas de instalar</strong><span>${esc(reco.name)} · ${fmt(reco.price)}</span><div class="acc-actions">${reco.model3d ? `<button type="button" class="btn small light" data-install="${reco.id}">Probar</button>` : ''}<button type="button" class="btn small" data-cart="${reco.id}">Añadir</button><button type="button" class="link-btn" data-dismiss-reco>Ocultar</button></div></div>` : ''}
    <div class="acc-list">${list.length ? list.map((p) => productCardStudio(p, installed, inCart)).join('') : `<p class="hint" style="padding:16px 0">${PRODUCTS.some((p) => p.world === world) ? 'No hay accesorios para este filtro.' : `El catálogo actual (MOMO Design) no incluye accesorios de ${WORLDS[world].label.toLowerCase()}.`}</p>`}</div>
    ${incompatible ? `<p class="hint">${incompatible} productos del mundo ${WORLDS[world].label} no son compatibles con ${esc(v.name)} según los datos de demostración.</p>` : ''}`;
}

// ---------------------------------------------------------------- bottom bar & badge
export function renderBar() {
  const c = cfg(); const s = store.get();
  const items = c.accessories.map((a) => productById(a.id)).filter(Boolean);
  const total = sumPrices(items);
  const inCart = new Set(s.cart.map((l) => l.pid)); const notInCart = items.filter((p) => !inCart.has(p.id)).length;
  // ahorro: mejor pack totalmente cubierto por lo instalado
  let save = 0; let packName = '';
  PACKS.filter((pk) => pk.world === App.world).forEach((pk) => { const info = packInfo(pk, c.vehicleId); const ids = info.compatible.filter((p) => p.model3d).map((p) => p.id); if (pk.discount && info.sum != null && ids.length > 1 && ids.every((id) => c.accessories.some((a) => a.id === id))) { const part = info.compatible.filter((p) => ids.includes(p.id)); const sv = part.reduce((t, p) => t + p.price, 0) * pk.discount / 100; if (sv > save) { save = sv; packName = pk.name; } } });
  $('#bar-count').textContent = items.length;
  $('#bar-total').textContent = total == null ? (items.length ? 'A consultar' : fmt(0)) : fmt(total);
  $('#bar-save-wrap').hidden = !save; $('#bar-save').textContent = save ? `−${fmt(save)}` : '';
  $('#bar-note').textContent = items.length ? (notInCart ? `${notInCart} accesorio${notInCart > 1 ? 's' : ''} probado${notInCart > 1 ? 's' : ''} virtualmente aún no está${notInCart > 1 ? 'n' : ''} en el carrito.${save ? ` Ahorro simulado del pack ${packName} al añadirlo desde Ready to Ride.` : ''}` : 'Todo lo instalado ya está en el carrito.') : 'Pulsa un punto sobre el vehículo o «Probar» para instalar accesorios virtualmente.';
}
function renderBadge() {
  const c = cfg(); const v = vehicleById(c.vehicleId); const info = App.engine?.info() || {};
  const note = info.imported ? 'Modelo importado · anclajes aproximados' : info.provisional !== false ? 'Modelo provisional procedural · coloca el GLB profesional en assets/models/' : 'Modelo GLB cargado';
  $('#model-badge').innerHTML = `<span class="mb-type">${esc(v.type)}</span><span class="mb-name">${esc(info.imported ? info.imported.replace(/\.(glb|gltf)$/i, '') : v.name)}</span><span class="mb-note">${App.engine ? note : 'Modo alternativo 2D · sin WebGL'}</span>`;
  $('#view-buttons').innerHTML = VIEWS.map((x) => `<button type="button" data-view-id="${x.id}">${x.name}</button>`).join('');
}

// ---------------------------------------------------------------- install logic
export async function installChecked(p, variantId, { focus = true, quiet = false } = {}) {
  const world = p.world;
  if (App.world !== world) { App.world = world; }
  const c = store.get().configs[world]; const v = vehicleById(c.vehicleId);
  if (!p.model3d) { toast(`${esc(p.name)}: prueba virtual no disponible. Puedes comprarlo igualmente.`, { action: 'Añadir', onAction: () => addToCart(p.id) }); return false; }
  if (!isCompatible(p, c.vehicleId)) {
    const alt = p.compat.map(vehicleById).filter((x) => x && x.world === world);
    return new Promise((res) => modal({
      title: 'No compatible con este modelo',
      body: `<p>${esc(p.name)} no figura como compatible con <strong>${esc(v.name)}</strong> en los datos de demostración.</p><p class="hint">Compatible con: ${alt.map((x) => esc(x.name)).join(', ')}.</p>`,
      actions: [{ label: 'Cancelar', onClick: () => res(false) }, ...(alt[0] ? [{ label: `Cambiar a ${alt[0].name} y probar`, kind: 'primary', onClick: async () => { await switchVehicle(alt[0].id); res(await installChecked(p, variantId, { focus })); } }] : [])],
    }));
  }
  const ids = () => store.get().configs[world].accessories.map((a) => a.id);
  const conf = conflictsWith(p, ids());
  if (conf.length) {
    const names = conf.map((id) => productById(id).name);
    const ok = await new Promise((res) => modal({
      title: 'Conflicto de montaje',
      body: `<p><strong>${esc(p.name)}</strong> no puede convivir con <strong>${names.map(esc).join(', ')}</strong>: ocupan la misma posición de montaje o se excluyen entre sí.</p><p class="hint">¿Quieres sustituir${conf.length > 1 ? 'los' : 'lo'}?</p>`,
      actions: [{ label: 'Mantener actual', onClick: () => res(false) }, { label: 'Sustituir', kind: 'primary', onClick: () => res(true) }],
    }));
    if (!ok) return false;
    conf.forEach((id) => removeInstalled(id, { quiet: true }));
  }
  const req = missingRequires(p, ids()).map(productById).filter(Boolean);
  if (req.length) {
    const ok = await new Promise((res) => modal({
      title: 'Necesita otro accesorio',
      body: `<p>${esc(p.name)} requiere <strong>${req.map((r) => esc(r.name)).join(', ')}</strong> (${req.map((r) => fmt(r.price)).join(' + ')}).</p><p class="hint">Se instalarán ambos virtualmente. No se añade nada al carrito.</p>`,
      actions: [{ label: 'Cancelar', onClick: () => res(false) }, { label: 'Instalar ambos', kind: 'primary', onClick: () => res(true) }],
    }));
    if (!ok) return false;
    for (const r of req) { const rc = conflictsWith(r, ids()); rc.forEach((id) => removeInstalled(id, { quiet: true })); doInstall(r, r.variants[0].id, false); }
  }
  doInstall(p, variantId || p.variants[0]?.id, focus);
  const rec = recommend({ world, vehicleId: c.vehicleId, installed: ids(), exclude: store.get().cart.map((l) => l.pid), seed: [p.id], limit: 1 })[0];
  ui.reco = rec?.id || null;
  renderRight(); renderBar();
  if (!quiet) toast(`${esc(p.name)} instalado virtualmente`, { action: 'Añadir al carrito', onAction: () => { addToCart(p.id, variantId); refreshStudio(); } });
  return true;
}
function doInstall(p, variantId, focus) {
  const world = p.world;
  store.update('config', (s) => { const list = s.configs[world].accessories; const ex = list.find((a) => a.id === p.id); if (ex) ex.variant = variantId; else list.push({ id: p.id, variant: variantId }); });
  if (App.engine && App.world === world) App.engine.install(p, variantHex(p, variantId), { animate: true, focus });
}
export function removeInstalled(pid, { quiet = false } = {}) {
  const world = productById(pid)?.world || App.world;
  const dependents = store.get().configs[world].accessories.map((a) => productById(a.id)).filter((x) => x && x.requires.includes(pid));
  store.update('config', (s) => { s.configs[world].accessories = s.configs[world].accessories.filter((a) => a.id !== pid && !dependents.some((d) => d.id === a.id)); });
  App.engine?.uninstall(pid); dependents.forEach((d) => App.engine?.uninstall(d.id));
  if (dependents.length && !quiet) toast(`También se ha quitado ${dependents.map((d) => esc(d.name)).join(', ')} (lo necesita).`);
  refreshStudio();
}
async function switchVehicle(vehicleId) {
  const v = vehicleById(vehicleId); const world = v.world; const prev = store.get().configs[world];
  const keep = prev.accessories.filter((a) => isCompatible(productById(a.id), vehicleId));
  const dropped = prev.accessories.length - keep.length;
  store.update('config', (s) => { s.configs[world] = { ...defaultConfig(vehicleId), env: prev.env, accessories: keep }; });
  invalidateStudio();
  if (dropped) toast(`${dropped} accesorio${dropped > 1 ? 's' : ''} no compatible${dropped > 1 ? 's' : ''} con ${esc(v.name)} se ha${dropped > 1 ? 'n' : ''} retirado.`);
  await enterStudio(world);
}
export function refreshStudio() { if (App.view === 'studio') { renderRight(); renderBar(); renderLeft(); if (!App.engine) renderFallback(); } }

// ---------------------------------------------------------------- modes
function syncModeTabs() { const m = App.engine?.getMode() || 'normal'; document.querySelectorAll('.mode-tabs [data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === m))); }
export function renderModePanel() {
  const panel = $('#mode-panel'); const m = App.engine?.getMode() || 'normal';
  if (m === 'normal') { panel.hidden = true; panel.innerHTML = ''; return; }
  panel.hidden = false;
  if (m === 'night') {
    const n = App.engine.getNight(); const L = App.engine.nightLightsSummary();
    const front = L.stockHead || L.front || 0; const rear = L.stockTail || L.rear || 0;
    const sugg = App.world === 'bike'
      ? [!L.front && 'hl02', !L.front && 'hl03', !L.rear && 'rl02'].filter((id) => id && productById(id))
      : [];
    panel.innerHTML = `<h3>Night Lab</h3>
      <div class="seg"><button type="button" data-night-day="0" class="${!n.day ? 'on' : ''}">Noche</button><button type="button" data-night-day="1" class="${n.day ? 'on' : ''}">Día</button></div>
      <label class="row" for="n-head"><span>Luz delantera ${front ? '' : '<small class="tag dim">sin fuente</small>'}</span><input type="checkbox" id="n-head" ${n.head ? 'checked' : ''}></label>
      <label class="row" for="n-tail"><span>Luz trasera ${rear ? '' : '<small class="tag dim">sin fuente</small>'}</span><input type="checkbox" id="n-tail" ${n.tail ? 'checked' : ''}></label>
      <label class="row" for="n-aux"><span>Luces auxiliares ${L.aux ? '' : '<small class="tag dim">no instaladas</small>'}</span><input type="checkbox" id="n-aux" ${n.aux ? 'checked' : ''}></label>
      <label class="row" for="n-int"><span>Intensidad visual</span><input type="range" id="n-int" min="0.2" max="2" step="0.1" value="${n.intensity}"></label>
      ${App.world === 'bike' ? `<div class="row"><span>Comparar luz delantera</span></div><div class="seg"><button type="button" data-night-try="hl02">HL02 · 300 lm</button><button type="button" data-night-try="hl03">HL03 · 350 lm</button></div>` : ''}
      ${sugg.length ? `<div class="reco"><strong>Prueba iluminación compatible</strong>${sugg.map((id) => `<button type="button" class="btn small" data-install="${id}">${esc(productById(id).name)}</button>`).join('')}</div>` : ''}
      <p class="disclaimer">Simulación visual orientativa. No representa mediciones certificadas de potencia, alcance ni homologación de seguridad.</p>`;
  } else if (m === 'xray') {
    panel.innerHTML = `<h3>X-Ray</h3>
      <p class="hint" style="margin:0">Carrocería en transparencia, puntos de anclaje marcados y accesorios resaltados. Solo se muestran piezas presentes en el modelo.</p>
      <label class="row" for="x-explode"><span>Separar componentes</span><input type="range" id="x-explode" min="0" max="1" step="0.05" value="0"></label>
      <p class="hint" style="margin:0">${App.engine.info().approximate ? 'Modelo importado: la separación no está disponible.' : 'Ruedas, carrocería, asiento y motor se separan del chasis.'}</p>`;
  } else if (m === 'pov') {
    panel.innerHTML = `<h3>Vista del conductor</h3><p class="hint" style="margin:0">Mueve el cursor sobre la escena para mirar alrededor. Perspectiva aproximada.</p><button type="button" class="btn small" data-mode-exit>Salir de la vista</button>`;
  }
}

export function beforeAfter() {
  if (!App.engine) { toast('Before & After necesita WebGL.', { warn: true }); return; }
  const shots = App.engine.captureBeforeAfter(); if (!shots) return;
  const c = cfg(); const items = c.accessories.map((a) => productById(a.id)).filter(Boolean); const v = vehicleById(c.vehicleId);
  const changed = PAINT_ZONES[App.world].filter((z) => (c.colors[z.id] || '').toLowerCase() !== v.defaults[z.id].toLowerCase() || c.finishes[z.id] !== v.finishes[z.id]);
  const body = document.createElement('div'); body.style.display = 'grid'; body.style.gap = '14px';
  body.innerHTML = `<div class="ba" id="ba" style="--split:50%"><img src="${shots.before}" alt="Vehículo original"><img class="ba-after" src="${shots.after}" alt="Vehículo personalizado"><div class="ba-handle"></div><span class="ba-label l">Original</span><span class="ba-label r">Personalizado</span></div>
    <input type="range" id="ba-range" min="0" max="100" value="50" aria-label="Deslizador antes y después">
    <div class="two"><div><div class="group-label">Modificaciones</div><ul style="margin:0;padding-left:18px;font-size:13px">${changed.map((z) => `<li>${z.label}: ${esc(c.colors[z.id])} · ${esc(FINISHES.find((f) => f.id === c.finishes[z.id])?.name || '')}</li>`).join('')}${items.map((p) => `<li>${esc(p.name)} · <span class="mono">${fmt(p.price)}</span></li>`).join('') || (changed.length ? '' : '<li>Sin cambios todavía</li>')}</ul></div>
    <div><div class="group-label">Precio de los accesorios</div><div class="pdp-price">${items.length ? fmt(sumPrices(items)) : fmt(0)}</div><p class="hint">Los cambios de color son visuales y no tienen coste.</p></div></div>`;
  const m = modal({ title: 'Before & After', body, wide: true, actions: [{ label: 'Cerrar' }, { label: 'Añadir accesorios al carrito', kind: 'primary', onClick: () => addAll() }] });
  const ba = m.el.querySelector('#ba'); const range = m.el.querySelector('#ba-range');
  const setSplit = (v) => { ba.style.setProperty('--split', v + '%'); range.value = v; };
  range.addEventListener('input', () => setSplit(range.value));
  let drag = false; const move = (e) => { if (!drag) return; const r = ba.getBoundingClientRect(); setSplit(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100))); };
  ba.addEventListener('pointerdown', (e) => { drag = true; ba.setPointerCapture(e.pointerId); move(e); }); ba.addEventListener('pointermove', move); ba.addEventListener('pointerup', () => { drag = false; });
}

function addAll() {
  const c = cfg(); let n = 0;
  c.accessories.forEach((a) => { if (addToCart(a.id, a.variant, 1, { dedupe: true, silent: true })) n++; });
  toast(n ? `${n} accesorio${n > 1 ? 's' : ''} añadido${n > 1 ? 's' : ''} al carrito (sin duplicados).` : (c.accessories.length ? 'Todos ya estaban en el carrito.' : 'No hay accesorios instalados.'), { action: 'Ver carrito', onAction: openCart });
  refreshStudio();
}
function saveToGarage() {
  const c = cfg(); const v = vehicleById(c.vehicleId);
  const body = `<label class="field" for="g-name"><span>Nombre del vehículo</span><input type="text" id="g-name" value="${esc('Mi ' + v.name)}" maxlength="40"></label><p class="hint">Se guarda en este navegador (LocalStorage).</p>`;
  modal({ title: 'Guardar en My Garage', body, actions: [{ label: 'Cancelar' }, { label: 'Guardar', kind: 'primary', onClick: () => {
    const name = document.getElementById('g-name').value.trim() || v.name;
    let img = null; try { img = App.engine?.snapshot(480, 270, 0.7) || null; } catch (e) { img = null; }
    store.update('garage', (s) => { s.garage.unshift({ id: 'g' + Date.now().toString(36), name, world: App.world, date: Date.now(), img, cfg: JSON.parse(JSON.stringify(c)) }); });
    toast(`«${esc(name)}» guardado en My Garage.`, { action: 'Abrir garaje', onAction: () => { location.hash = 'garage'; } });
  } }] });
}
export function shareConfig(world = App.world, c = cfg()) {
  const code = encodeConfig(world, c);
  const base = location.href.split('#')[0];
  const link = `${base}#cfg-${code}`;
  const json = JSON.stringify({ app: 'RIDE STUDIO', version: 1, world, config: c }, null, 2);
  const body = `<label class="field" for="share-link"><span>Enlace de la configuración</span><textarea id="share-link" rows="3" readonly style="font-family:var(--font-mono);font-size:11px">${esc(link)}</textarea></label>
    <p class="hint">El enlace incluye el modelo, los colores y los accesorios. Ábrelo en este mismo prototipo para recuperarla.</p>
    <label class="field" for="share-json"><span>Exportación JSON</span><textarea id="share-json" rows="6" readonly style="font-family:var(--font-mono);font-size:11px">${esc(json)}</textarea></label>`;
  modal({ title: 'Compartir configuración', body, actions: [
    { label: 'Copiar JSON', onClick: () => { copyText(json, document.getElementById('share-json')).then((ok) => toast(ok ? 'JSON copiado.' : 'Selecciona el texto y cópialo manualmente.')); return true; } },
    { label: 'Copiar enlace', kind: 'primary', onClick: () => { copyText(link, document.getElementById('share-link')).then((ok) => toast(ok ? 'Enlace copiado.' : 'Selecciona el texto y cópialo manualmente.')); return true; } },
  ] });
}

// ---------------------------------------------------------------- fallback (no WebGL)
function renderFallback() {
  const c = cfg(); const st = document.getElementById('fallback-stage');
  st.hidden = false; st.innerHTML = fallbackVehicleSVG(App.world, c);
}

// ---------------------------------------------------------------- events
export function initStudio() {
  const root = document.getElementById('view-studio');
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button, a'); if (!b) return;
    const d = b.dataset; const c = cfg();
    if (d.worldTo) { location.hash = d.worldTo + '-studio'; return; }
    if (d.vehicle) { if (d.vehicle !== c.vehicleId) await switchVehicle(d.vehicle); return; }
    if (d.pz) { ui.paintZone = d.pz; renderLeft(); return; }
    if (d.color) { setPaint(d.color, d.fin); return; }
    if (d.finish) { setPaint(c.colors[ui.paintZone], d.finish); return; }
    if (d.tool === 'reset-config') {
      confirmModal('Restablecer configuración', '<p>Se restauran los colores de fábrica y se retiran los accesorios instalados virtualmente. El carrito no cambia.</p>', 'Restablecer', () => {
        App.engine?.clearAccessories(true);
        store.update('config', (s) => { s.configs[App.world] = { ...defaultConfig(c.vehicleId), env: c.env }; });
        const nc = cfg(); PAINT_ZONES[App.world].forEach((z) => App.engine?.applyPaint(z.id, nc.colors[z.id], nc.finishes[z.id])); refreshStudio();
      });
      return;
    }
    if (d.quick) { App.quickView?.(d.quick); return; }
    if (d.install) { await installChecked(productById(d.install), null); if (App.engine?.getMode() === 'night') renderModePanel(); return; }
    if (d.uninstall) { removeInstalled(d.uninstall); return; }
    if (d.cart) { const a = c.accessories.find((x) => x.id === d.cart); addToCart(d.cart, a?.variant); refreshStudio(); return; }
    if (d.cmp) { App.toggleCompare?.(d.cmp); return; }
    if (d.variant) {
      const [pid, vid] = d.variant.split('|'); const p = productById(pid);
      if (c.accessories.some((a) => a.id === pid)) { store.update('config', (s) => { s.configs[App.world].accessories.find((a) => a.id === pid).variant = vid; }); App.engine?.setAccessoryVariant(pid, variantHex(p, vid)); }
      else if (p.model3d) await installChecked(p, vid, { focus: true });
      refreshStudio(); return;
    }
    if (d.list) { ui.list = d.list; renderRight(); return; }
    if (b.hasAttribute('data-dismiss-reco')) { ui.reco = null; renderRight(); return; }
    if (b.id === 'zone-clear') { ui.zone = null; App.engine?.setActiveZone(null); renderRight(); return; }
    if (d.collapse) { const p = d.collapse === 'left' ? $('#panel-left') : $('#panel-right'); p.classList.toggle('collapsed'); document.body.classList.toggle(d.collapse + '-collapsed', p.classList.contains('collapsed')); setTimeout(() => { updateInsets(); App.engine?.view('three'); }, 470); return; }
    if (d.sheet) { toggleSheet(d.sheet, b); return; }
    if (d.mode) { App.engine?.setMode(d.mode); syncModeTabs(); renderModePanel(); return; }
    if (b.hasAttribute('data-mode-exit')) { App.engine?.setMode('normal'); syncModeTabs(); renderModePanel(); return; }
    if (d.viewId) { App.engine?.view(d.viewId); return; }
    if (d.nightDay !== undefined) { App.engine.setNight({ day: d.nightDay === '1' }); renderModePanel(); return; }
    if (d.nightTry) { await installChecked(productById(d.nightTry), null, { focus: false }); renderModePanel(); return; }
    switch (d.action) {
      case 'before-after': beforeAfter(); break;
      case 'zoom-in': App.engine?.zoom(1); break;
      case 'zoom-out': App.engine?.zoom(-1); break;
      case 'reset': App.engine?.resetCamera(); ui.zone = null; renderRight(); break;
      case 'autorotate': { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); App.engine?.setAutoRotate(on); break; }
      case 'hotspots': { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); App.engine?.setHotspotsVisible(on); break; }
      case 'fullscreen': try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch (err) { toast('Pantalla completa no disponible en este navegador.'); } break;
      case 'save-garage': saveToGarage(); break;
      case 'share': shareConfig(); break;
      case 'add-all': addAll(); break;
      default: break;
    }
  });
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'custom-color') setPaint(t.value, cfg().finishes[ui.paintZone], true);
    if (t.id === 'n-int') App.engine?.setNight({ intensity: +t.value });
    if (t.id === 'x-explode') App.engine?.setExplode(+t.value);
  });
  root.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'env-select') { store.update('config', (s) => { s.configs[App.world].env = t.value; }); App.engine?.setEnvironment(t.value); }
    if (t.id === 'n-head' || t.id === 'n-tail' || t.id === 'n-aux') App.engine?.setNight({ [t.id.slice(2)]: t.checked });
    if (t.id === 'paint-target') App.engine?.setImportedPaintTarget(+t.value);
    if (t.id === 'glb-input' && t.files[0]) {
      if (!App.engine) { toast('La importación necesita WebGL.', { warn: true }); return; }
      try {
        const res = await App.engine.importGLB(t.files[0]); App._importMats = res.materials;
        store.update('config', (s) => { s.configs[App.world].accessories = []; });
        invalidateStudio(); renderLeft(); renderRight(); renderBar(); renderBadge();
        toast(`Modelo «${esc(res.name)}» cargado. Anclajes de accesorios aproximados.`);
      } catch (err) { toast('No se ha podido leer el archivo. Usa un GLB o un GLTF con sus recursos embebidos.', { warn: true, ms: 6000 }); }
    }
  });
  document.getElementById('hotspot-layer').addEventListener('keydown', () => {});
}
function setPaint(hex, finish, live = false) {
  store.update('config', (s) => { const c = s.configs[App.world]; c.colors[ui.paintZone] = hex; c.finishes[ui.paintZone] = finish; });
  App.engine?.applyPaint(ui.paintZone, hex, finish);
  if (!live) renderLeft(); if (!App.engine) renderFallback();
}
function toggleSheet(which, btn) {
  const map = { left: $('#panel-left'), right: $('#panel-right'), bar: $('#studio-bar') };
  const el = map[which]; const open = !el.classList.contains('sheet-open');
  Object.values(map).forEach((x) => x.classList.remove('sheet-open'));
  document.querySelectorAll('.mobile-tabs button').forEach((x) => x.classList.remove('on'));
  if (open) { el.classList.add('sheet-open'); btn.classList.add('on'); }
}
export function onZone(zoneId) {
  ui.zone = zoneId; ui.list = 'all'; App.engine?.focusZone(zoneId); renderRight();
  if (matchMedia('(max-width: 760px)').matches) toggleSheet('right', document.querySelector('[data-sheet="right"]'));
  const p = document.getElementById('panel-right'); if (p.classList.contains('collapsed')) { p.classList.remove('collapsed'); document.body.classList.remove('right-collapsed'); }
}
