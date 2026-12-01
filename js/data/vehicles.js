// Vehículos, zonas interactivas, colores, acabados, entornos y vistas.
// `glb`: ruta donde colocar el modelo profesional. Si no existe, se usa el modelo provisional procedural.

export const WORLDS = {
  bike: {
    id: 'bike', label: 'BIKE', studio: 'Ride Studio', accent: '#E9A23B',
    tagline: 'Ligereza, control y precisión. Prueba luces, bolsas y componentes sobre tu bici antes de comprarlos.',
  },
};

export const VEHICLES = [
  { id: 'bike-city', world: 'bike', name: 'City Classic', type: 'Bicicleta urbana', builder: 'glb', glb: 'assets/models/bikes/city.glb',
    defaults: { primary: '#2E64C6' }, finishes: { primary: 'gloss' },
    // Anclajes en metros, ejes web: X delante, Y arriba, Z derecha (medidos en Blender sobre el modelo).
    anchors: {
      hs_bar: [0.268, 1.06, 0.15], hs_saddle: [-0.26, 1.04, 0], hs_frame: [0.05, 0.9, 0.04], hs_wheel: [0.56, 0.42, 0.12],
      hs_fork: [0.42, 0.62, 0.06], hs_bb: [-0.12, 0.38, 0.12], hs_downtube: [0.18, 0.64, 0.05], hs_front: [0.42, 0.95, 0], hs_rear: [-0.33, 0.86, 0],
    },
    wheels: { WheelF: [0.558, 0.376], WheelR: [-0.564, 0.376] }, wheelR: 0.41,
    rider: { eye: [-0.12, 1.62, 0], look: [4, 0.65, 0] },
  },
];
export const vehicleById = (id) => VEHICLES.find((v) => v.id === id);
export const vehiclesOf = (world) => VEHICLES.filter((v) => v.world === world);

// Zonas interactivas (hotspots). `anchor` = nombre del punto 3D que expone el modelo.
// `slots` = posiciones de montaje cuyos accesorios se muestran al pulsar el hotspot.
export const ZONES = {
  bike: [
    { id: 'manillar', label: 'Manillar', anchor: 'hs_bar', slots: ['bar_light', 'handlebar_bag', 'bar_tape'], cam: [0.75, 0.45, 0.95] },
    { id: 'sillin', label: 'Sillín', anchor: 'hs_saddle', slots: ['under_saddle', 'saddle_cover', 'seatpost_light'], cam: [-0.7, 0.45, 0.95] },
    { id: 'cuadro', label: 'Cuadro', anchor: 'hs_frame', slots: ['toptube', 'frame_bag'], cam: [0.2, 0.3, 1.3] },
    { id: 'delantera', label: 'Parte delantera', anchor: 'hs_front', slots: ['bar_light', 'handlebar_bag'], cam: [1.4, 0.3, 0.6] },
    { id: 'trasera', label: 'Parte trasera', anchor: 'hs_rear', slots: ['seatpost_light', 'under_saddle'], cam: [-1.3, 0.35, 0.6] },
    { id: 'ruedas', label: 'Ruedas', anchor: 'hs_wheel', slots: [], cam: [0.7, 0.1, 1.3] },
    { id: 'pedales', label: 'Transmisión', anchor: 'hs_bb', slots: [], cam: [0.1, -0.05, 1.2] },
  ],
  moto: [],
};

export const PAINT_ZONES = {
  bike: [{ id: 'primary', label: 'Cuadro y guardabarros' }],
  moto: [],
};

export const COLORS = [
  { id: 'original', name: 'Azul original', hex: '#2E64C6', finish: 'gloss' },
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
  { id: 'shop', name: 'Tienda Ride Studio' },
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
