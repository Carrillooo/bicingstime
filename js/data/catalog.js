// ============================================================
// CATÁLOGO — MOMO DESIGN / ROLMOVIL · Colección de accesorios para bicicletas.
// Fuente: «Catálogo comercial» (Adrián Carrillo · Rolmovil). Datos técnicos tal como aparecen en el catálogo.
// price: null = precio bajo consulta (el catálogo no incluye tarifas). Al rellenarlo, toda la tienda calcula importes.
// image: fotografía del catálogo. model3d: representación 3D provisional para la prueba virtual.
// slot: posición de montaje; dos productos con el mismo slot no pueden coexistir en el vehículo.
// ============================================================

const BIKES = ['bike-mtb', 'bike-road', 'bike-urban'];

export const CATEGORIES = [
  { id: 'bolsas', name: 'Bolsas y almacenamiento', subs: ['Bolsas de sillín', 'Bolsas de cuadro', 'Bolsas de manillar'] },
  { id: 'iluminacion', name: 'Iluminación', subs: ['Delantera', 'Trasera'] },
  { id: 'confort', name: 'Confort y agarre', subs: ['Fundas de sillín', 'Cintas de manillar'] },
  { id: 'mantenimiento', name: 'Mantenimiento', subs: ['Bombas'] },
  { id: 'familia', name: 'Familia', subs: ['Sillas infantiles'] },
];

export const BRANDS = ['MOMO Design'];

const STD = { id: 'std', name: 'Según catálogo', hex: '#1b1c1e' };

function p(o) {
  return {
    world: 'bike', brand: 'MOMO Design', price: null, image: null, variants: [STD], stock: null, compat: BIKES, compatNote: null,
    conflicts: [], requires: [], hides: [], goals: [], complements: [], tier: 'essential', pros: [], cons: [], specs: {}, model3d: null, slot: null, zones: [], ...o,
  };
}

export const PRODUCTS = [
  // ---------------- Bolsas y almacenamiento ----------------
  p({ id: 'sb02', ref: 'SB02', name: 'Bolsa de sillín con luz', category: 'bolsas', sub: 'Bolsas de sillín', image: 'assets/products/sb02.jpg',
    description: 'Bolsa de sillín de 0,8 L con luz LED integrada.',
    specs: { Referencia: 'SB02', Capacidad: '0,8 L', Iluminación: 'Luz LED integrada' },
    zones: ['sillin', 'trasera'], slot: 'under_saddle', model3d: { build: 'saddleBag', anchor: 'under_saddle', params: { light: true } },
    goals: ['transporte', 'visibilidad', 'seguridad'], complements: ['hl02', 'fp01'] }),
  p({ id: 'sb03', ref: 'SB03', name: 'Bolsa con portabotellas y luz', category: 'bolsas', sub: 'Bolsas de sillín', image: 'assets/products/sb03.jpg',
    description: 'Bolsa de 0,8 L con bolsillo para botella y luz LED.',
    specs: { Referencia: 'SB03', Capacidad: '0,8 L', Extras: 'Bolsillo para botella', Iluminación: 'LED' },
    zones: ['sillin', 'trasera'], slot: 'under_saddle', model3d: { build: 'saddleBag', anchor: 'under_saddle', params: { light: true, bottle: true } },
    goals: ['transporte', 'comodidad', 'visibilidad', 'aventura'], complements: ['fb01'], tier: 'performance' }),
  p({ id: 'ttb03', ref: 'TTB03', name: 'Bolsa doble con soporte móvil', category: 'bolsas', sub: 'Bolsas de cuadro', image: 'assets/products/ttb03.jpg',
    description: 'Bolsa doble de 1,25 L para el tubo superior con soporte para teléfono.',
    specs: { Referencia: 'TTB03', Capacidad: '1,25 L', Extras: 'Soporte para teléfono' },
    zones: ['cuadro', 'manillar', 'delantera'], slot: 'toptube', model3d: { build: 'topTubeBag', anchor: 'toptube', params: { phone: true } },
    goals: ['transporte', 'comodidad', 'aventura'], complements: ['hl03'], tier: 'performance' }),
  p({ id: 'fb01', ref: 'FB01', name: 'Bolsa de cuadro', category: 'bolsas', sub: 'Bolsas de cuadro', image: 'assets/products/fb01.jpg',
    description: 'Bolsa de cuadro de 1 L con detalles reflectantes.',
    specs: { Referencia: 'FB01', Capacidad: '1 L', Visibilidad: 'Detalles reflectantes' },
    zones: ['cuadro', 'portabidon'], slot: 'frame_bag', model3d: { build: 'frameBagSmall', anchor: 'toptube' },
    goals: ['transporte', 'visibilidad', 'aventura'], complements: ['sb03'] }),
  p({ id: 'hb01', ref: 'HB01', name: 'Bolsa de manillar', category: 'bolsas', sub: 'Bolsas de manillar', image: 'assets/products/hb01.jpg',
    description: 'Bolsa de manillar de 3 L con bolsillo transparente y correa.',
    specs: { Referencia: 'HB01', Capacidad: '3 L', Extras: 'Bolsillo transparente y correa' },
    zones: ['manillar', 'delantera'], slot: 'handlebar_bag', model3d: { build: 'handlebarBag', anchor: 'bar_bag' },
    goals: ['transporte', 'comodidad', 'aventura'], complements: ['rl02'], tier: 'performance' }),

  // ---------------- Equipamiento urbano / iluminación ----------------
  p({ id: 'gsc02', ref: 'GSC02', name: 'Funda de sillín de gel con luz', category: 'confort', sub: 'Fundas de sillín', image: 'assets/products/gsc02.jpg',
    description: 'Funda de sillín de gel en versión ancha, con luz LED.',
    specs: { Referencia: 'GSC02', Material: 'Gel', Iluminación: 'Luz LED', Formato: 'Versión ancha' },
    zones: ['sillin'], slot: 'saddle_cover', model3d: { build: 'saddleCover', anchor: 'saddle' },
    goals: ['comodidad', 'visibilidad'] }),
  p({ id: 'hl02', ref: 'HL02', name: 'Luz delantera con zoom', category: 'iluminacion', sub: 'Delantera', image: 'assets/products/hl02.jpg',
    description: 'Luz delantera con zoom de 300 lm, recargable por USB.',
    specs: { Referencia: 'HL02', 'Flujo luminoso': '300 lm', Carga: 'Recargable por USB', Óptica: 'Zoom' },
    zones: ['manillar', 'delantera', 'horquilla'], slot: 'bar_light', model3d: { build: 'bikeFrontLight', anchor: 'bar_light', params: { size: 1.15 } },
    goals: ['seguridad', 'visibilidad'], complements: ['rl02', 'rl04'] }),
  p({ id: 'hl03', ref: 'HL03', name: 'Luz delantera doble LED', category: 'iluminacion', sub: 'Delantera', image: 'assets/products/hl03.jpg',
    description: 'Luz delantera de doble LED de 350 lm, recargable por USB.',
    specs: { Referencia: 'HL03', 'Flujo luminoso': '350 lm', Carga: 'Recargable por USB', LED: 'Doble' },
    zones: ['manillar', 'delantera', 'horquilla'], slot: 'bar_light', model3d: { build: 'bikeFrontLight', anchor: 'bar_light', params: { dual: true } },
    goals: ['seguridad', 'visibilidad', 'aventura'], complements: ['rl04', 'rl02'], tier: 'performance' }),

  // ---------------- Visibilidad y agarre ----------------
  p({ id: 'rl02', ref: 'RL02', name: 'Luz trasera panorámica', category: 'iluminacion', sub: 'Trasera', image: 'assets/products/rl02.jpg',
    description: 'Luz trasera panorámica de 180 lm, recargable por USB.',
    specs: { Referencia: 'RL02', 'Flujo luminoso': '180 lm', Carga: 'Recargable por USB', Formato: 'Panorámica' },
    zones: ['trasera', 'sillin'], slot: 'seatpost_light', model3d: { build: 'bikeRearLight', anchor: 'seatpost_light', params: { wide: true } },
    goals: ['seguridad', 'visibilidad'], complements: ['hl02', 'hl03'] }),
  p({ id: 'rl04', ref: 'RL04', name: 'Luz trasera inteligente', category: 'iluminacion', sub: 'Trasera', image: 'assets/products/rl04.jpg',
    description: 'Luz trasera inteligente de 120 lm con sensor de movimiento y de frenado.',
    specs: { Referencia: 'RL04', 'Flujo luminoso': '120 lm', Sensor: 'Movimiento / frenado' },
    zones: ['trasera', 'sillin'], slot: 'seatpost_light', model3d: { build: 'bikeRearLight', anchor: 'seatpost_light', params: { round: true } },
    goals: ['seguridad', 'visibilidad', 'rendimiento'], complements: ['hl03', 'hl02'], tier: 'performance' }),
  p({ id: 'ht01', ref: 'HT01', name: 'Cinta de manillar Performance', category: 'confort', sub: 'Cintas de manillar', image: 'assets/products/ht01.jpg',
    description: 'Cinta de manillar de espuma de 2,8 mm en material PU.',
    specs: { Referencia: 'HT01', Grosor: 'Espuma de 2,8 mm', Material: 'PU' },
    compat: ['bike-road'], zones: ['manillar'], slot: 'bar_tape', hides: [], model3d: { build: 'barTape', anchor: 'bar_tape' },
    goals: ['comodidad', 'rendimiento', 'estetica'], tier: 'performance' }),
  p({ id: 'ht02', ref: 'HT02', name: 'Cinta de manillar reflectante', category: 'confort', sub: 'Cintas de manillar', image: 'assets/products/ht02.jpg',
    variants: [{ id: 'refl', name: 'Reflectante', hex: '#8d939b' }],
    description: 'Cinta de manillar de espuma de 2,8 mm con acabado reflectante.',
    specs: { Referencia: 'HT02', Grosor: 'Espuma de 2,8 mm', Acabado: 'Reflectante' },
    compat: ['bike-road'], zones: ['manillar'], slot: 'bar_tape', model3d: { build: 'barTape', anchor: 'bar_tape', params: { reflective: true } },
    goals: ['visibilidad', 'seguridad', 'comodidad', 'estetica'] }),

  // ---------------- Mantenimiento y familia ----------------
  p({ id: 'fp01', ref: 'FP01', name: 'Bomba de aire de pie', category: 'mantenimiento', sub: 'Bombas', image: 'assets/products/fp01.jpg',
    description: 'Bomba de pie de 160 PSI con manómetro y tres tipos de válvula.',
    specs: { Referencia: 'FP01', Presión: '160 PSI', Manómetro: 'Sí', Válvulas: 'Tres tipos' },
    goals: ['rendimiento', 'comodidad'] }),
  p({ id: 'cs-10', ref: 'CS-10', name: 'Silla infantil para bicicleta CS-10', category: 'familia', sub: 'Sillas infantiles',
    description: 'Silla infantil para bicicleta. Consultar ficha técnica y compatibilidad.',
    specs: { Referencia: 'CS-10', 'Ficha técnica': 'Bajo consulta' }, compatNote: 'Consultar ficha técnica y compatibilidad',
    goals: ['transporte', 'seguridad'] }),
  p({ id: 'cs-12', ref: 'CS-12', name: 'Silla infantil para bicicleta CS-12', category: 'familia', sub: 'Sillas infantiles',
    description: 'Silla infantil para bicicleta. Consultar ficha técnica y compatibilidad.',
    specs: { Referencia: 'CS-12', 'Ficha técnica': 'Bajo consulta' }, compatNote: 'Consultar ficha técnica y compatibilidad',
    goals: ['transporte', 'seguridad'] }),
];

export const PRICED = PRODUCTS.some((x) => x.price != null);
export const productById = (id) => PRODUCTS.find((x) => x.id === id);
export const categoryName = (id) => (CATEGORIES.find((c) => c.id === id) || { name: id }).name;
