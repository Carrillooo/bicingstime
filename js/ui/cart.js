// Carrito lateral inteligente.
import { App } from '../app.js';
import { store } from '../core/store.js';
import { SETTINGS, t } from '../config.js';
import { productById } from '../data/catalog.js';
import { cartTotals, fmt, esc, recommend, lineTotal } from '../core/logic.js';
import { productImage, toast } from './common.js';

const drawer = document.getElementById('cart-drawer');
const scrim = document.getElementById('scrim');

export function openCart() {
  render(); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); scrim.hidden = false;
  setTimeout(() => drawer.querySelector('.close-x')?.focus(), 50);
}
export function closeCart() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); scrim.hidden = true; }
scrim.addEventListener('click', () => { closeCart(); document.getElementById('settings-pop')?.remove(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) closeCart(); });

export function addToCart(pid, variant, qty = 1, { dedupe = false, silent = false } = {}) {
  const p = productById(pid); if (!p) return false;
  variant = variant || p.variants[0]?.id;
  let added = false;
  store.update('cart', (s) => {
    const line = s.cart.find((l) => l.pid === pid && l.variant === variant);
    if (line) { if (!dedupe) { line.qty += qty; added = true; } }
    else { s.cart.push({ pid, variant, qty }); added = true; }
  });
  if (!silent) toast(added ? `${esc(p.name)} · ${t('added').toLowerCase()}` : `${esc(p.name)} ya estaba en el carrito`, { action: 'Ver carrito', onAction: openCart });
  return added;
}

export function render() {
  const s = store.get();
  const T = cartTotals(s.cart, s.promo, s.shipping);
  const installed = new Set([...(s.configs.bike.accessories || []), ...(s.configs.moto.accessories || [])].map((a) => a.id));
  const inCart = new Set(s.cart.map((l) => l.pid));
  const tried = [...installed].filter((id) => !inCart.has(id)).map(productById).filter(Boolean);
  const world = App.world;
  const recos = recommend({ world, vehicleId: s.configs[world].vehicleId, exclude: [...inCart], installed: [...installed], seed: [...inCart], limit: 3 });

  drawer.innerHTML = `
    <div class="drawer-head"><h2>${t('cart.title')}</h2><button type="button" class="close-x" aria-label="Cerrar carrito">✕</button></div>
    <div class="drawer-body">
      <div class="ship-bar" ${T.quote ? 'hidden' : ''}>
        <span>${T.freeShipLeft > 0 ? t('free.ship.left', { n: fmt(T.freeShipLeft) }) : t('free.ship.ok')} · umbral ${fmt(SETTINGS.freeShippingThreshold)}</span>
        <div class="meter"><span style="width:${Math.round(T.freeShipPct * 100)}%"></span></div>
      </div>
      ${T.lines.length ? T.lines.map((l) => {
        const p = l.product;
        return `<div class="line">
          <div class="acc-img">${productImage(p)}</div>
          <div><div class="acc-brand">${esc(p.brand)}</div><div class="line-name">${esc(p.name)}</div>
            <div class="line-sub">
              ${p.variants.length > 1 ? `<label class="sr-only" for="v-${p.id}-${l.variant}"></label><select id="v-${p.id}-${l.variant}" data-cart-variant="${p.id}|${l.variant}" aria-label="Variante">${p.variants.map((v) => `<option value="${v.id}" ${v.id === l.variant ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select>` : `<span class="tag dim">${esc(p.variants[0]?.name || '')}</span>`}
              <span class="qty"><button type="button" data-qty="${p.id}|${l.variant}|-1" aria-label="Restar una unidad">−</button><span>${l.qty}</span><button type="button" data-qty="${p.id}|${l.variant}|1" aria-label="Sumar una unidad">+</button></span>
            </div></div>
          <div class="line-price">${fmt(lineTotal(p, l.qty))}<button type="button" class="link-btn" data-remove="${p.id}|${l.variant}">Eliminar</button></div>
        </div>`;
      }).join('') : `<div class="empty" style="margin:20px 0">${t('cart.empty')}<a class="btn small" href="#shop" data-close>Ir a Quick Shop</a></div>`}
      ${tried.length ? `<div class="tried"><strong>Probados virtualmente · no están en el carrito</strong>${tried.map((p) => `<div class="tried-row"><span>${esc(p.name)} · ${fmt(p.price)}</span><button type="button" class="btn small" data-add="${p.id}">Añadir</button></div>`).join('')}</div>` : ''}
      ${recos.length ? `<div class="group"><div class="group-label">Recomendado para tu ${world === 'bike' ? 'bici' : 'moto'}</div>${recos.map((p) => `<div class="tried-row" style="padding:6px 0"><span>${esc(p.name)} · <span class="mono">${fmt(p.price)}</span></span><button type="button" class="btn small" data-add="${p.id}">Añadir</button></div>`).join('')}</div>` : ''}
    </div>
    <div class="drawer-foot">
      ${T.quote ? '<p class="hint" style="margin:0">Precios y disponibilidad bajo consulta: recibirás una oferta personalizada de Rolmovil.</p>' : ''}
      <div class="promo" ${T.quote ? 'hidden' : ''}><input id="promo-input" type="text" placeholder="Código de prueba (p. ej. RIDE10)" value="${esc(s.promo || '')}" aria-label="Código promocional de prueba"><button type="button" class="btn small" id="promo-apply">Aplicar</button></div>
      ${s.promo ? `<div class="hint" style="margin:0">${esc(T.promoMsg || 'Código no válido.')}</div>` : ''}
      <div class="sum-row"><span>Subtotal (${T.count})</span><span>${fmt(T.subtotal)}</span></div>
      ${T.discount ? `<div class="sum-row discount"><span>Descuento simulado</span><span>−${fmt(T.discount)}</span></div>` : ''}
      <div class="sum-row"><span>Envío estimado</span><span>${T.quote ? 'A consultar' : T.shipping ? fmt(T.shipping) : 'Gratis'}</span></div>
      <div class="sum-row total"><span>Total</span><span>${fmt(T.total)}</span></div>
      <div style="display:flex;gap:8px"><button type="button" class="btn ghost" id="cart-clear" ${T.lines.length ? '' : 'disabled'}>${t('cart.clear')}</button>
      <a class="btn primary" style="flex:1" href="#checkout" data-close ${T.lines.length ? '' : 'aria-disabled="true"'}>${T.quote ? 'Solicitar oferta' : t('cart.checkout')}</a></div>
    </div>`;
}

drawer.addEventListener('click', (e) => {
  const el = e.target.closest('button, a'); if (!el) return;
  if (el.classList.contains('close-x') || el.hasAttribute('data-close')) {
    if (el.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    closeCart(); return;
  }
  if (el.dataset.qty) { const [pid, v, d] = el.dataset.qty.split('|'); store.update('cart', (s) => { const l = s.cart.find((x) => x.pid === pid && x.variant === v); if (l) { l.qty += +d; if (l.qty <= 0) s.cart.splice(s.cart.indexOf(l), 1); } }); render(); }
  if (el.dataset.remove) { const [pid, v] = el.dataset.remove.split('|'); store.update('cart', (s) => { s.cart = s.cart.filter((x) => !(x.pid === pid && x.variant === v)); }); render(); }
  if (el.dataset.add) { addToCart(el.dataset.add, null, 1, { silent: true }); render(); }
  if (el.id === 'promo-apply') { const code = drawer.querySelector('#promo-input').value.trim().toUpperCase(); store.update('cart', (s) => { s.promo = code || null; }); render(); }
  if (el.id === 'cart-clear') { store.update('cart', (s) => { s.cart = []; s.promo = null; }); render(); }
});
drawer.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-cart-variant]'); if (!sel) return;
  const [pid, old] = sel.dataset.cartVariant.split('|');
  store.update('cart', (s) => {
    const l = s.cart.find((x) => x.pid === pid && x.variant === old); if (!l) return;
    const dup = s.cart.find((x) => x.pid === pid && x.variant === sel.value);
    if (dup && dup !== l) { dup.qty += l.qty; s.cart.splice(s.cart.indexOf(l), 1); } else l.variant = sel.value;
  });
  render();
});
