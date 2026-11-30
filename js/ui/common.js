// Utilidades de interfaz: imágenes de producto, modales, toasts.
import { esc } from '../core/logic.js';

export const THUMBS = new Map(); // productId → [dataURL, …] renderizadas desde el modelo 3D

const S = 'stroke="#B8BEC5" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  Cascos: `<path ${S} d="M28 60c0-20 14-34 34-34s32 14 32 30v6H58l-6 8H34c-4 0-6-4-6-10z"/><path ${S} d="M60 44h30M64 36c6 0 12 2 16 6"/>`,
  Guantes: `<path ${S} d="M42 72V40l4-14 5 1-2 15 3-20 6 1-2 20 4-18 6 2-3 18 5-12 5 2-6 22c-2 8-4 15-9 15H42z"/><path ${S} d="M42 64h30"/>`,
  Bombas: `<path ${S} d="M30 52h56M34 46h44v12H34zM78 48h10M30 50l-8 0"/><path ${S} d="M90 52c6 0 8 6 4 8"/>`,
  Herramientas: `<path ${S} d="M34 30h52l-6 34H40z"/><path ${S} d="M46 40v14M56 40v16M66 40v14M74 40v12"/>`,
  Limpieza: `<path ${S} d="M50 30h14v8H50zM46 38h22v36H46zM64 30l10-6M56 50v14"/><path ${S} d="M78 54h12v20H78z"/>`,
  Carga: `<path ${S} d="M44 34h32v30H44zM52 64v10M68 64v10M54 44h12M60 40v14"/>`,
  Fundas: `<path ${S} d="M22 64c4-18 16-28 34-30 18-2 34 6 42 22l2 8H22z"/><circle ${S} cx="40" cy="66" r="7"/><circle ${S} cx="84" cy="66" r="7"/>`,
  'Sillas infantiles': `<path ${S} d="M40 30h30c6 0 8 4 8 10v22H44c-4 0-6-3-6-7V34c0-3 1-4 2-4z"/><path ${S} d="M38 50h40M50 62v12M70 62v12M44 74h34"/>`,
  Cadena: `<rect ${S} x="28" y="40" width="20" height="12" rx="6"/><rect ${S} x="44" y="40" width="20" height="12" rx="6"/><rect ${S} x="60" y="40" width="20" height="12" rx="6"/><rect ${S} x="76" y="40" width="16" height="12" rx="6"/>`,
  default: `<rect ${S} x="34" y="28" width="52" height="40" rx="2"/><path ${S} d="M34 40h52"/>`,
};
export function iconSVG(p) {
  const body = ICONS[p.sub] || ICONS.default;
  return `<svg viewBox="0 0 120 90" role="img" aria-label="Ilustración: ${esc(p.name)}">${body}</svg>`;
}
export function productImage(p, i = 0) {
  if (p.image && i === 0) return `<img class="photo" src="${p.image}" alt="${esc(p.name)} (fotografía del catálogo)" loading="lazy">`;
  if (p.image) i -= 1;
  const t = THUMBS.get(p.id);
  if (t) return `<img src="${t[i] || t[0]}" alt="${esc(p.name)} (imagen generada del modelo 3D)" loading="lazy" data-thumb="${p.id}" data-idx="${i}">`;
  if (p.model3d) return `<span data-thumb="${p.id}" data-idx="${i}" style="display:contents">${iconSVG(p)}</span>`;
  return iconSVG(p);
}
export function refreshThumb(id) {
  const t = THUMBS.get(id); if (!t) return;
  document.querySelectorAll(`[data-thumb="${id}"]`).forEach((el) => {
    const i = +el.dataset.idx || 0;
    if (el.tagName === 'IMG') { el.src = t[i] || t[0]; return; }
    const img = document.createElement('img'); img.src = t[i] || t[0]; img.alt = 'Imagen generada del modelo 3D'; img.dataset.thumb = id; img.dataset.idx = i; el.replaceWith(img);
  });
}

export function toast(msg, { action, onAction, warn = false, ms = 3800 } = {}) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div'); el.className = 'toast' + (warn ? ' warn' : '');
  el.innerHTML = `<span>${msg}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').addEventListener('click', () => { onAction?.(); el.remove(); });
  root.appendChild(el); setTimeout(() => el.remove(), ms);
}

let lastFocus = null;
export function modal({ title, body, actions = [], wide = false, onClose }) {
  const root = document.getElementById('modal-root');
  lastFocus = document.activeElement;
  const wrap = document.createElement('div'); wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="close-x" aria-label="Cerrar">✕</button></div>
    <div class="modal-body"></div>
    ${actions.length ? '<div class="modal-foot"></div>' : ''}</div>`;
  const b = wrap.querySelector('.modal-body'); if (typeof body === 'string') b.innerHTML = body; else b.appendChild(body);
  const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey); onClose?.(); lastFocus?.focus?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.querySelector('.close-x').addEventListener('click', close);
  const foot = wrap.querySelector('.modal-foot');
  actions.forEach((a) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn ' + (a.kind || 'ghost'); btn.textContent = a.label;
    btn.addEventListener('click', () => { const keep = a.onClick?.(); if (keep !== true) close(); }); foot.appendChild(btn);
  });
  root.appendChild(wrap);
  (wrap.querySelector('.modal-foot .btn.primary') || wrap.querySelector('.close-x')).focus();
  return { close, el: wrap };
}
export function confirmModal(title, html, okLabel, onOk, cancelLabel = 'Cancelar') {
  return modal({ title, body: html, actions: [{ label: cancelLabel }, { label: okLabel, kind: 'primary', onClick: onOk }] });
}
export async function copyText(text, fallbackEl) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) { if (fallbackEl) { fallbackEl.focus(); fallbackEl.select?.(); } return false; }
}
