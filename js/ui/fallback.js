// Modo alternativo 2D (sin WebGL). No es una experiencia 3D: ilustraciones SVG con los colores elegidos.
import { productById } from '../data/catalog.js';
import { esc } from '../core/logic.js';

export function fallbackVehicleSVG(world, cfg) {
  const c = cfg.colors; const items = cfg.accessories.map((a) => productById(a.id)).filter(Boolean);
  const wheel = (x) => `<circle cx="${x}" cy="230" r="${world === 'bike' ? 92 : 80}" fill="none" stroke="#1b1b1c" stroke-width="${world === 'bike' ? 12 : 26}"/><circle cx="${x}" cy="230" r="${world === 'bike' ? 82 : 62}" fill="none" stroke="${c.wheels}" stroke-width="5"/><circle cx="${x}" cy="230" r="10" fill="#5a5d62"/>`;
  const body = world === 'bike'
    ? `<path d="M210 230 L330 230 L420 120 L270 120 Z M330 230 L300 100" fill="none" stroke="${c.primary}" stroke-width="12" stroke-linejoin="round"/><path d="M470 230 L430 100 L455 82" fill="none" stroke="${c.secondary}" stroke-width="10"/><path d="M455 82 L500 80" stroke="#222" stroke-width="8"/><path d="M270 90 L325 92" stroke="#222" stroke-width="12" stroke-linecap="round"/><circle cx="330" cy="230" r="22" fill="none" stroke="#444" stroke-width="4"/>`
    : `<path d="M180 200 C220 150 300 150 340 170 L420 150 C470 120 520 120 560 170 L520 205 L430 210 L380 250 L260 250 Z" fill="${c.primary}"/><path d="M300 165 L400 150 L410 140 L310 150 Z" fill="#111"/><path d="M180 200 L120 160 L150 150 L230 170 Z" fill="${c.primary}"/><path d="M380 250 L430 210" stroke="${c.accent}" stroke-width="8"/><path d="M520 120 L540 90 L560 100" fill="none" stroke="#8aa" stroke-width="4"/><path d="M200 230 L280 200" stroke="${c.secondary}" stroke-width="12"/>`;
  return `<svg viewBox="0 0 700 360" role="img" aria-label="Ilustración 2D del vehículo (modo alternativo)">
    <ellipse cx="350" cy="330" rx="300" ry="14" fill="#000" opacity=".5"/>
    ${wheel(world === 'bike' ? 210 : 190)}${wheel(world === 'bike' ? 480 : 520)}${body}
    <text x="350" y="30" text-anchor="middle" fill="#B8BEC5" font-family="JetBrains Mono, monospace" font-size="13" letter-spacing="2">MODO ALTERNATIVO 2D · SIN WEBGL · NO ES UNA VISTA 3D</text>
    ${items.map((p, i) => `<text x="20" y="${300 - i * 18}" fill="#fff" font-family="Archivo, Arial" font-size="13">+ ${esc(p.name)}</text>`).join('')}
  </svg>`;
}

export function fallbackHomeSVG() {
  return `<svg viewBox="0 0 900 500" role="img" aria-label="Ilustración de dos carriles (modo alternativo sin WebGL)">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050506"/><stop offset="1" stop-color="#1b1d21"/></linearGradient></defs>
    <rect width="900" height="500" fill="url(#sky)"/>
    <path d="M380 500 L440 220 L460 220 L520 500 Z" fill="#202124"/>
    <path d="M120 500 C250 380 380 300 440 220 L450 220 C400 320 300 420 250 500 Z" fill="#1a1b1e"/>
    <path d="M780 500 C650 380 520 300 460 220 L450 220 C500 320 600 420 650 500 Z" fill="#1a1b1e"/>
    <path d="M450 230 L450 500" stroke="#e9eaec" stroke-width="3" stroke-dasharray="18 22"/>
    <circle cx="300" cy="420" r="34" fill="none" stroke="#E9A23B" stroke-width="5"/><circle cx="390" cy="420" r="34" fill="none" stroke="#E9A23B" stroke-width="5"/><path d="M300 420 L340 380 L390 420 M340 380 L330 360" stroke="#E9A23B" stroke-width="5" fill="none"/>
    <circle cx="520" cy="420" r="32" fill="none" stroke="#E5322D" stroke-width="9"/><circle cx="640" cy="420" r="32" fill="none" stroke="#E5322D" stroke-width="9"/><path d="M520 420 L560 380 L620 378 L650 400" stroke="#E5322D" stroke-width="10" fill="none"/>
    <text x="450" y="40" text-anchor="middle" fill="#B8BEC5" font-family="JetBrains Mono, monospace" font-size="12" letter-spacing="2">MODO ALTERNATIVO · ILUSTRACIÓN 2D</text>
  </svg>`;
}
