// ============================================================
// RIDE STUDIO — arranque, enrutado (#hash), barra superior, portada y preferencias.
// ============================================================
import { App } from './app.js';
import { BRAND } from './config.js';
import { store } from './core/store.js';
import { productById, PRODUCTS } from './data/catalog.js';
import { WORLDS, vehicleById } from './data/vehicles.js';
import { decodeConfig, esc } from './core/logic.js';
import { THUMBS, refreshThumb, toast, confirmModal } from './ui/common.js';
import { openCart, closeCart, render as renderCart, addToCart } from './ui/cart.js';
import { enterStudio, initStudio, onZone, refreshStudio, installChecked, invalidateStudio, renderModePanel } from './ui/studio.js';
import { renderPage, quickView, toggleCompare, toggleWish } from './ui/pages.js';
import { fallbackHomeSVG } from './ui/fallback.js';

const $ = (s) => document.querySelector(s);
const body = document.body;
App.quickView = quickView; App.toggleCompare = toggleCompare; App.toggleWish = toggleWish; App.addToCart = addToCart;

// ---------- brand from central config ----------
document.querySelectorAll('[data-brand]').forEach((el) => { const k = el.dataset.brand; if (BRAND[k]) el.textContent = BRAND[k]; });
$('#enter-shop').addEventListener('click', () => explore('bike'));
$('#skip-ride').addEventListener('click', () => App.engine?.skipRide());
function onArrive() { $('#view-home').classList.add('arrived'); $('#home-status').textContent = 'Has llegado a RIDE STUDIO'; $('#enter-shop').classList.add('ready'); $('#skip-ride').hidden = true; }

// ---------- loader ----------
const loader = { set(p, txt) { $('#loader-fill').style.width = Math.round(p * 100) + '%'; if (txt) $('#loader-text').textContent = txt; }, done() { $('#loader').classList.add('done'); setTimeout(() => $('#loader').remove(), 700); } };

// ---------- prefs ----------
const prefs = () => store.get().prefs;
function applyPrefs() {
  body.classList.toggle('reduced-motion', !!prefs().reducedMotion);
  App.engine?.setReducedMotion(!!prefs().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
  $('#pref-skip-intro').checked = !!prefs().skipIntro;
}
$('#pref-skip-intro').addEventListener('change', (e) => store.update('prefs', (s) => { s.prefs.skipIntro = e.target.checked; }));

// ---------- sound (WebAudio, off by default) ----------
const Sound = {
  ctx: null, nodes: null,
  start() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = this.ctx; const len = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
      const g = ctx.createGain(); g.gain.value = 0.05;
      const osc = ctx.createOscillator(); osc.frequency.value = 52; const og = ctx.createGain(); og.gain.value = 0.015;
      src.connect(lp).connect(g).connect(ctx.destination); osc.connect(og).connect(ctx.destination); src.start(); osc.start();
      this.nodes = [src, osc];
    } catch (e) { /* audio no disponible */ }
  },
  stop() { this.nodes?.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); this.nodes = null; },
  whoosh() {
    if (!prefs().sound || !this.ctx) return; const ctx = this.ctx;
    const len = ctx.sampleRate * 1.4; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    const s = ctx.createBufferSource(); s.buffer = buf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(200, ctx.currentTime); bp.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 1.3);
    const g = ctx.createGain(); g.gain.value = 0.25; s.connect(bp).connect(g).connect(ctx.destination); s.start();
  },
};

// ---------- settings popover ----------
$('#settings-btn').addEventListener('click', () => {
  const old = $('#settings-pop'); if (old) { old.remove(); return; }
  const p = prefs(); const el = document.createElement('div'); el.className = 'settings-pop'; el.id = 'settings-pop';
  el.innerHTML = `<strong style="font-family:var(--font-display);letter-spacing:.12em;text-transform:uppercase">Preferencias</strong>
    <label for="s-sound">Sonido ambiente <input type="checkbox" id="s-sound" ${p.sound ? 'checked' : ''}></label>
    <label for="s-rm">Movimiento reducido <input type="checkbox" id="s-rm" ${p.reducedMotion ? 'checked' : ''}></label>
    <label for="s-intro">No reproducir la introducción <input type="checkbox" id="s-intro" ${p.skipIntro ? 'checked' : ''}></label>
    <button type="button" class="btn small ghost" id="s-reset">Borrar datos de la demo</button>
    <span class="hint" style="margin:0">${esc(BRAND.demoNotice)}</span>`;
  document.body.appendChild(el);
  el.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 's-sound') { store.update('prefs', (s) => { s.prefs.sound = t.checked; }); t.checked ? Sound.start() : Sound.stop(); }
    if (t.id === 's-rm') { store.update('prefs', (s) => { s.prefs.reducedMotion = t.checked; }); applyPrefs(); }
    if (t.id === 's-intro') { store.update('prefs', (s) => { s.prefs.skipIntro = t.checked; }); applyPrefs(); }
  });
  el.querySelector('#s-reset').addEventListener('click', () => confirmModal('Borrar datos de la demo', '<p>Se borran carrito, favoritos, garaje, pedidos simulados y configuraciones guardadas en este navegador.</p>', 'Borrar', () => { store.reset(); invalidateStudio(); el.remove(); route(); toast('Datos de la demo borrados.'); }));
});
document.addEventListener('click', (e) => { const pop = $('#settings-pop'); if (pop && !pop.contains(e.target) && e.target.id !== 'settings-btn') pop.remove(); });

// ---------- top bar ----------
$('#cart-btn').addEventListener('click', openCart);
document.querySelectorAll('[data-world-btn]').forEach((b) => b.addEventListener('click', () => {
  const w = b.dataset.worldBtn; App.world = w; body.dataset.world = w; syncWorldSwitch();
  if (App.view === 'studio') location.hash = w + '-studio'; else if (App.view === 'page') { route(); } else location.hash = w + '-studio';
}));
function syncWorldSwitch() { document.querySelectorAll('[data-world-btn]').forEach((b) => b.classList.toggle('on', b.dataset.worldBtn === App.world)); }
$('#menu-btn').addEventListener('click', () => {
  const m = $('#mobile-menu'); m.hidden = !m.hidden;
  if (!m.hidden) m.innerHTML = [...document.querySelectorAll('#mainnav a')].map((a) => `<a href="${a.getAttribute('href')}">${a.textContent}</a>`).join('') + '<a href="#garage">My Garage</a><a href="#wishlist">Favoritos</a><a href="#tracking">Seguimiento de pedidos</a><button type="button" id="mm-settings">Preferencias</button>';
});
$('#mobile-menu').addEventListener('click', (e) => { if (e.target.id === 'mm-settings') { $('#mobile-menu').hidden = true; $('#settings-btn').click(); return; } if (e.target.closest('a')) $('#mobile-menu').hidden = true; });
function badges() {
  const s = store.get();
  const set = (id, n) => { const el = $(id); el.hidden = !n; el.textContent = n; };
  set('#cart-count', s.cart.reduce((t, l) => t + l.qty, 0)); set('#wish-count', s.wishlist.length); set('#garage-count', s.garage.length);
}
store.subscribe((topic) => {
  badges();
  if (topic === 'cart' && $('#cart-drawer').classList.contains('open')) renderCart();
  if ((topic === 'cart' || topic === 'wishlist') && App.view === 'studio') refreshStudio();
  if (topic === 'storage-error') toast('No se ha podido guardar en este navegador (almacenamiento bloqueado o lleno).', { warn: true });
});

// ---------- home ----------
document.querySelectorAll('[data-explore]').forEach((b) => {
  b.addEventListener('click', () => explore(b.dataset.explore));
  b.addEventListener('mouseenter', () => App.engine?.setHomeFocus(b.dataset.explore));
  b.addEventListener('focus', () => App.engine?.setHomeFocus(b.dataset.explore));
  b.addEventListener('mouseleave', () => App.engine?.setHomeFocus(null));
  b.addEventListener('blur', () => App.engine?.setHomeFocus(null));
});
function homeFocus(w) {
  document.querySelectorAll('.lane-cta').forEach((el) => { el.classList.toggle('focus', el.dataset.lane === w); el.classList.toggle('dim', !!w && el.dataset.lane !== w); });
}
let transitioning = false;
async function explore(world) {
  if (transitioning) return;
  App.world = world; body.dataset.world = world; syncWorldSwitch();
  const skip = prefs().skipIntro || prefs().reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches || !App.engine;
  if (skip) { location.hash = 'bike-studio'; return; }
  transitioning = true; Sound.whoosh();
  const skipBtn = $('#skip-intro'); skipBtn.hidden = false;
  let skipped = false;
  const onSkip = () => { skipped = true; };
  skipBtn.addEventListener('click', onSkip, { once: true });
  $('#view-home').style.opacity = '0';
  await Promise.race([App.engine.transition(world), new Promise((r) => skipBtn.addEventListener('click', r, { once: true }))]);
  skipBtn.hidden = true; $('#view-home').style.opacity = '';
  App.fromTransition = !skipped;
  if (skipped) window.gsap?.set('#veil', { opacity: 1 });
  transitioning = false;
  location.hash = world + '-studio';
}

// ---------- router ----------
function setView(v) {
  App.view = v; body.dataset.view = v;
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', location.hash === '#' + a.dataset.nav));
  $('#mobile-menu').hidden = true; closeCart();
  if (v !== 'studio') { $('#hotspot-layer').innerHTML = ''; }
  if (v === 'page') App.engine?.pause(); else App.engine?.resume();
  const fb = $('#fallback-stage'); if (!App.engine) { fb.hidden = v === 'page'; if (v === 'home') fb.innerHTML = fallbackHomeSVG(); }
}
async function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  if (h.startsWith('cfg-')) {
    const d = decodeConfig(h.slice(4));
    if (d) { store.update('config', (s) => { s.configs[d.world] = d.cfg; }); invalidateStudio(); toast('Configuración compartida cargada.'); history.replaceState(null, '', '#' + d.world + '-studio'); App.world = d.world; return route(); }
    toast('El enlace de configuración no es válido.', { warn: true }); location.hash = 'home'; return;
  }
  if (h === 'home') {
    setView('home');
    $('#view-home').classList.remove('arrived');
    $('#home-status').textContent = 'De camino a la tienda por el paseo marítimo…'; $('#enter-shop').classList.remove('ready'); $('#skip-ride').hidden = false;
    if (App.engine) { await App.engine.setHomeVehicles(store.get().configs); App.engine.showHome(); if (prefs().skipIntro) App.engine.skipRide(); }
    window.gsap?.to('#veil', { opacity: 0, duration: 0.3 });
    return;
  }
  if (h === 'bike-studio' || h === 'moto-studio' || h === 'night-lab') {
    const world = 'bike';
    App.world = world; body.dataset.world = world; syncWorldSwitch();
    setView('studio');
    const fromT = App.fromTransition; App.fromTransition = false;
    await enterStudio(world, { fromTransition: fromT, mode: h === 'night-lab' ? 'night' : null });
    window.gsap?.to('#veil', { opacity: 0, duration: 0.5 });
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === h));
    if (App.pendingInstall) { const { pid, variantId } = App.pendingInstall; App.pendingInstall = null; const p = productById(pid); if (p) setTimeout(() => installChecked(p, variantId, { focus: true }), 350); }
    return;
  }
  setView('page');
  const [name, ...rest] = h.split('-'); const arg = rest.join('-');
  if (name === 'product') renderPage('product', arg);
  else if (name === 'tracking') renderPage('tracking', arg || null);
  else if (['shop', 'smart', 'packs', 'garage', 'compare', 'wishlist', 'checkout'].includes(name)) renderPage(h, null);
  else renderPage('shop', null);
  if (name === 'product') { const p = productById(arg); if (p) { App.world = p.world; body.dataset.world = p.world; syncWorldSwitch(); } }
}
window.addEventListener('hashchange', route);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#mobile-menu').hidden = true; $('#settings-pop')?.remove(); } });

// ---------- boot ----------
async function boot() {
  App.world = 'bike'; body.dataset.world = 'bike'; syncWorldSwitch(); badges(); applyPrefs(); initStudio();
  loader.set(0.15, 'Cargando motor 3D…');
  let engineMod = null;
  try { engineMod = await import('./three/engine.js'); } catch (e) { console.warn('Motor 3D no disponible', e); }
  App.webgl = !!engineMod && engineMod.webglAvailable();
  if (App.webgl) {
    try {
      loader.set(0.35, 'Construyendo escena…');
      App.engine = await engineMod.createEngine($('#gl'), {
        onZone, productById,
        onArrive,
        onProgress: (p) => loader.set(p),
      });
      await App.engine.setHomeVehicles(store.get().configs);
      $('#home-model-note').textContent = 'Bici: «Bike - game-ready» de Leanid (Sketchfab) · accesorios MOMO Design modelados en Blender';
    } catch (e) { console.error(e); App.engine = null; App.webgl = false; }
  }
  if (!App.engine) {
    body.classList.add('no-webgl'); $('#gl').style.display = 'none';
    $('#home-model-note').textContent = 'Modo alternativo 2D: WebGL no disponible. Catálogo, carrito, garaje y checkout funcionan.';
    document.querySelectorAll('.mode-tabs button, .stage-tools .tool').forEach((b) => { b.disabled = true; });
  }
  applyPrefs();
  if (prefs().sound) { /* el audio solo puede empezar tras una interacción */ document.addEventListener('pointerdown', () => Sound.start(), { once: true }); }
  loader.set(1, 'Listo'); await route(); loader.done();
  // miniaturas 3D del catálogo en segundo plano
  if (App.engine) {
    const run = () => App.engine.thumbnails(PRODUCTS.filter((p) => p.model3d), (id, shots) => { THUMBS.set(id, shots); refreshThumb(id); });
    (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(run);
  }
  window.addEventListener('beforeunload', () => store.update('prefs', (s) => { s.prefs.world = App.world; }));
}
boot();
export { renderModePanel };
