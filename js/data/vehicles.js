// Vehículos, zonas interactivas, colores, acabados, entornos y vistas.
// `glb`: ruta donde colocar el modelo profesional. Si no existe, se usa el modelo provisional procedural.

export const WORLDS = {
  bike: {
    id: 'bike', label: 'BIKE', studio: 'Bike Studio', accent: '#E9A23B',
    tagline: 'Ligereza, control y precisión. Prueba luces, bolsas y componentes sobre tu bici antes de comprarlos.',
  },
  moto: {
    id: 'moto', label: 'MOTO', studio: 'Moto Studio', accent: '#E5322D',
    tagline: 'Potencia, protección y carácter. Monta cúpulas, maletas y luces auxiliares en tu moto en tiempo real.',
  },
};

export const VEHICLES = [
  { id: 'bike-mtb', world: 'bike', name: 'Trail 29', type: 'Mountain bike premium', builder: 'bike', kind: 'mtb',
    glb: 'assets/models/bikes/mtb.glb',
    defaults: { primary: '#2E5B73', secondary: '#111112', wheels: '#141414', accent: '#E9A23B' },
    finishes: { primary: 'metallic', secondary: 'matte', wheels: 'matte', accent: 'gloss' } },
  { id: 'bike-road', world: 'bike', name: 'Aero R', type: 'Bicicleta de carretera', builder: 'bike', kind: 'road',
    glb: 'assets/models/bikes/road.glb',
    defaults: { primary: '#0B0B0C', secondary: '#0B0B0C', wheels: '#141414', accent: '#C8161D' },
    finishes: { primary: 'carbon', secondary: 'carbon', wheels: 'gloss', accent: 'gloss' } },
  { id: 'bike-urban', world: 'bike', name: 'Metro 7', type: 'Bicicleta urbana', builder: 'bike', kind: 'urban',
    glb: 'assets/models/bikes/urban.glb',
    defaults: { primary: '#4A5434', secondary: '#4A5434', wheels: '#B8BEC5', accent: '#B8BEC5' },
    finishes: { primary: 'matte', secondary: 'matte', wheels: 'metallic', accent: 'metallic' } },
  { id: 'moto-sport', world: 'moto', name: 'RS 1000', type: 'Motocicleta deportiva', builder: 'moto', kind: 'sport',
    glb: 'assets/models/motorcycles/sport.glb',
    defaults: { primary: '#0A4DFF', secondary: '#2A2B2E', wheels: '#0B0B0C', accent: '#F2F3F5' },
    finishes: { primary: 'metallic', secondary: 'metallic', wheels: 'gloss', accent: 'gloss' } },
  { id: 'moto-naked', world: 'moto', name: 'Street 900', type: 'Motocicleta naked', builder: 'moto', kind: 'naked',
    glb: 'assets/models/motorcycles/naked.glb',
    defaults: { primary: '#252525', secondary: '#C8161D', wheels: '#0B0B0C', accent: '#FF6A13' },
    finishes: { primary: 'metallic', secondary: 'gloss', wheels: 'gloss', accent: 'gloss' } },
  { id: 'moto-adv', world: 'moto', name: 'Terra 1250', type: 'Motocicleta adventure', builder: 'moto', kind: 'adv',
    glb: 'assets/models/motorcycles/adventure.glb',
    defaults: { primary: '#F2F3F5', secondary: '#141414', wheels: '#141414', accent: '#FF6A13' },
    finishes: { primary: 'gloss', secondary: 'matte', wheels: 'matte', accent: 'gloss' } },
];
export const vehicleById = (id) => VEHICLES.find((v) => v.id === id);
export const vehiclesOf = (world) => VEHICLES.filter((v) => v.world === world);

// Zonas interactivas (hotspots). `anchor` = nombre del punto 3D que expone el modelo.
// `slots` = posiciones de montaje cuyos accesorios se muestran al pulsar el hotspot.
export const ZONES = {
  bike: [
    { id: 'manillar', label: 'Manillar', anchor: 'hs_bar', slots: ['stem_top', 'bar_light', 'bar_end', 'grips', 'bell'], cam: [0.9, 0.55, 1.1] },
    { id: 'sillin', label: 'Sillín', anchor: 'hs_saddle', slots: ['under_saddle', 'seatpost_light'], cam: [-0.6, 0.6, 1.2] },
    { id: 'cuadro', label: 'Cuadro', anchor: 'hs_frame', slots: ['toptube', 'frame_triangle', 'seattube_mount'], cam: [0.15, 0.25, 1.6] },
    { id: 'ruedas', label: 'Ruedas', anchor: 'hs_wheel', slots: ['fenders'], cam: [0.6, 0.1, 1.5] },
    { id: 'horquilla', label: 'Horquilla', anchor: 'hs_fork', slots: ['fenders', 'bar_light'], cam: [1.2, 0.3, 0.9] },
    { id: 'pedales', label: 'Pedales', anchor: 'hs_bb', slots: ['pedals'], cam: [0.2, -0.05, 1.3] },
    { id: 'portabidon', label: 'Portabidón', anchor: 'hs_downtube', slots: ['downtube', 'bottle'], cam: [0.3, 0.1, 1.3] },
    { id: 'delantera', label: 'Parte delantera', anchor: 'hs_front', slots: ['bar_light', 'stem_top'], cam: [1.6, 0.35, 0.5] },
    { id: 'trasera', label: 'Parte trasera', anchor: 'hs_rear', slots: ['seatpost_light', 'rack', 'pannier', 'fenders', 'under_saddle'], cam: [-1.6, 0.4, 0.6] },
  ],
  moto: [
    { id: 'manillar', label: 'Manillar', anchor: 'hs_bar', slots: ['bar_center', 'hands', 'mirrors'], cam: [-0.5, 0.9, 0.9] },
    { id: 'faro', label: 'Faro', anchor: 'hs_head', slots: ['aux_lights'], cam: [1.8, 0.2, 0.7] },
    { id: 'retrovisores', label: 'Retrovisores', anchor: 'hs_mirror', slots: ['mirrors'], cam: [0.6, 0.6, 1.2] },
    { id: 'carroceria', label: 'Carrocería', anchor: 'hs_body', slots: ['tank', 'protection'], cam: [0.2, 0.5, 1.8] },
    { id: 'asiento', label: 'Asiento', anchor: 'hs_seat', slots: ['tail', 'tank'], cam: [-0.4, 1.0, 1.2] },
    { id: 'ruedas', label: 'Ruedas', anchor: 'hs_wheel', slots: ['disc'], cam: [1.0, 0.0, 1.4] },
    { id: 'trasera', label: 'Parte trasera', anchor: 'hs_rear', slots: ['tail', 'sides'], cam: [-1.8, 0.6, 0.9] },
    { id: 'cupula', label: 'Cúpula', anchor: 'hs_screen', slots: ['screen'], cam: [1.3, 0.7, 0.8] },
    { id: 'proteccion', label: 'Protección', anchor: 'hs_protect', slots: ['protection', 'hands', 'disc'], cam: [0.9, 0.15, 1.5] },
  ],
};

export const PAINT_ZONES = {
  bike: [
    { id: 'primary', label: 'Cuadro' }, { id: 'secondary', label: 'Horquilla' },
    { id: 'wheels', label: 'Llantas' }, { id: 'accent', label: 'Detalles' },
  ],
  moto: [
    { id: 'primary', label: 'Carrocería' }, { id: 'secondary', label: 'Chasis' },
    { id: 'wheels', label: 'Llantas' }, { id: 'accent', label: 'Detalles' },
  ],
};

export const COLORS = [
  { id: 'black-gloss', name: 'Negro brillante', hex: '#0B0B0C', finish: 'gloss' },
  { id: 'black-matte', name: 'Negro mate', hex: '#151516', finish: 'matte' },
  { id: 'white', name: 'Blanco', hex: '#F2F3F5', finish: 'gloss' },
  { id: 'red', name: 'Rojo deportivo', hex: '#C8161D', finish: 'gloss' },
  { id: 'blue', name: 'Azul eléctrico', hex: '#0A4DFF', finish: 'metallic' },
  { id: 'grey', name: 'Gris metálico', hex: '#6B7079', finish: 'metallic' },
  { id: 'green', name: 'Verde militar', hex: '#4A5434', finish: 'matte' },
  { id: 'yellow', name: 'Amarillo', hex: '#F2C200', finish: 'gloss' },
  { id: 'orange', name: 'Naranja', hex: '#FF6A13', finish: 'gloss' },
];

export const FINISHES = [
  { id: 'gloss', name: 'Brillante' },
  { id: 'matte', name: 'Mate' },
  { id: 'metallic', name: 'Metálico' },
  { id: 'carbon', name: 'Fibra de carbono' },
];

export const ENVIRONMENTS = [
  { id: 'studio', name: 'Estudio premium negro' },
  { id: 'garage', name: 'Garaje industrial' },
  { id: 'night', name: 'Carretera nocturna' },
  { id: 'city', name: 'Ciudad' },
  { id: 'mountain', name: 'Montaña' },
  { id: 'circuit', name: 'Circuito' },
  { id: 'adventure', name: 'Entorno de aventura' },
];

export const VIEWS = [
  { id: 'three', name: '3/4' },
  { id: 'front', name: 'Frontal' },
  { id: 'rear', name: 'Trasera' },
  { id: 'left', name: 'Lat. izq.' },
  { id: 'right', name: 'Lat. dcha.' },
  { id: 'top', name: 'Superior' },
  { id: 'detail', name: 'Detalle' },
];
