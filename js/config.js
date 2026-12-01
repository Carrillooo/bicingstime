// ============================================================
// RIDE STUDIO — configuración centralizada de marca y negocio.
// Cambia aquí identidad, textos, umbrales y códigos de prueba.
// ============================================================

export const BRAND = {
  name: 'RIDE STUDIO',
  slogan: 'TU BICI. TUS REGLAS.',
  claim: 'Accesorios MOMO Design probados sobre tu bici antes de comprar',
  eyebrow: 'Paseo marítimo · Ride Studio',
  currency: 'EUR',
  locale: 'es-ES',
  demoNotice: 'Catálogo MOMO Design · Rolmovil · precios y disponibilidad bajo consulta · pedidos simulados',
  colors: {
    carbon: '#080808', graphite: '#141414', metal: '#252525', titanium: '#B8BEC5', white: '#FFFFFF',
    accentBike: '#E9A23B', accentMoto: '#E5322D',
  },
};

export const SETTINGS = {
  freeShippingThreshold: 99,
  shipping: [
    { id: 'std', name: 'Estándar (3–5 días laborables)', price: 4.95, freeOverThreshold: true },
    { id: 'exp', name: 'Express (24–48 h)', price: 9.95, freeOverThreshold: false },
    { id: 'pickup', name: 'Recogida en punto RIDE', price: 0, freeOverThreshold: false },
  ],
  // Códigos promocionales DE PRUEBA (no hay backend).
  promoCodes: {
    RIDE10: { type: 'pct', value: 10, label: '10 % de descuento (código de prueba)' },
    DEMO20: { type: 'pct', value: 20, min: 200, label: '20 % en pedidos desde 200 € (código de prueba)' },
    ENVIOGRATIS: { type: 'ship', label: 'Envío gratuito (código de prueba)' },
  },
  introSeconds: 3.0,
  // Si es true, intenta cargar los GLB de assets/models/... antes de usar el modelo provisional.
  tryExternalModels: true,
  trackingStepSeconds: 25,
  maxCompare: 3,
  storageKey: 'ride-studio:v1',
};

// Textos preparados para i18n (es como idioma inicial).
export const STRINGS = {
  es: {
    'nav.home': 'Inicio',
    'cart.title': 'Carrito',
    'cart.empty': 'Tu carrito está vacío.',
    'cart.checkout': 'Pasar al checkout',
    'cart.clear': 'Vaciar carrito',
    'add': 'Añadir al carrito',
    'added': 'Añadido al carrito',
    'try': 'Probar',
    'remove3d': 'Quitar',
    'view.in.vehicle': 'VER EN MI VEHÍCULO',
    'no3d': 'Prueba virtual no disponible',
    'demo': 'DEMO',
    'free.ship.left': 'Te faltan {n} para el envío gratuito',
    'free.ship.ok': 'Envío gratuito conseguido',
  },
};
let LANG = 'es';
export function t(key, vars = {}) {
  let s = (STRINGS[LANG] && STRINGS[LANG][key]) || key;
  for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}
