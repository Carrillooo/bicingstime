// Estado de la aplicación + persistencia local (LocalStorage).
// Preparado para sustituir la persistencia por una API (Supabase/PostgreSQL) más adelante:
// toda lectura/escritura pasa por load()/save().
import { SETTINGS } from '../config.js';
import { VEHICLES } from '../data/vehicles.js';
import { PRODUCTS } from '../data/catalog.js';

function safeGet(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
function safeSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }

export function defaultConfig(vehicleId) {
  const v = VEHICLES.find((x) => x.id === vehicleId);
  return { vehicleId, colors: { ...v.defaults }, finishes: { ...v.finishes }, accessories: [], env: 'studio' };
}

const DEFAULT = () => ({
  prefs: { skipIntro: false, reducedMotion: false, sound: false, world: 'bike' },
  cart: [], promo: null, shipping: 'std',
  wishlist: [], garage: [], orders: [], viewed: [], visitedCats: {}, compare: [],
  configs: { bike: defaultConfig('bike-mtb'), moto: defaultConfig('moto-sport') },
});

const listeners = new Set();
let state = DEFAULT();
const saved = safeGet(SETTINGS.storageKey);
if (saved) {
  state = { ...state, ...saved, prefs: { ...state.prefs, ...(saved.prefs || {}) }, configs: { ...state.configs, ...(saved.configs || {}) } };
  for (const w of ['bike', 'moto']) if (!VEHICLES.some((v) => v.id === state.configs[w]?.vehicleId)) state.configs[w] = DEFAULT().configs[w];
  // Limpia referencias a productos que ya no están en el catálogo.
  const ok = new Set(PRODUCTS.map((x) => x.id));
  for (const w of ['bike', 'moto']) state.configs[w].accessories = (state.configs[w].accessories || []).filter((a) => ok.has(a.id));
  state.cart = (state.cart || []).filter((l) => ok.has(l.pid)); state.wishlist = (state.wishlist || []).filter((id) => ok.has(id));
  state.compare = (state.compare || []).filter((id) => ok.has(id)); state.viewed = (state.viewed || []).filter((id) => ok.has(id));
  (state.garage || []).forEach((g) => { g.cfg.accessories = g.cfg.accessories.filter((a) => ok.has(a.id)); });
}

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const ok = safeSet(SETTINGS.storageKey, state);
    if (!ok) emit('storage-error');
  }, 120);
}
function emit(topic) { listeners.forEach((fn) => { try { fn(topic, state); } catch (e) { console.error(e); } }); }

export const store = {
  get: () => state,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  update(topic, mutator) { mutator(state); persist(); emit(topic); },
  reset() { state = DEFAULT(); persist(); emit('reset'); },
  storageAvailable() { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } },
};
