// Objeto compartido entre módulos de interfaz (lo completa main.js).
export const App = {
  engine: null,      // API del motor 3D (null en modo alternativo 2D)
  webgl: true,
  world: 'moto',
  view: 'home',
  fromTransition: false,
};
