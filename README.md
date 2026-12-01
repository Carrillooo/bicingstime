# RIDE STUDIO — prototipo frontend

**TWO WORLDS. ONE PASSION.** Configurador 3D y tienda de accesorios de bici y moto.
Solo frontend: datos simulados, LocalStorage, sin backend ni pagos reales.

## Ejecutar en local

Los módulos ES necesitan un servidor (no funciona abriendo el archivo con doble clic):

```bash
cd ride-studio
python3 -m http.server 8765
```

Abre http://localhost:8765. Necesita conexión para cargar three.js, GSAP y las fuentes desde CDN.

## Estructura

```
index.html                 Página única (SPA con rutas #hash)
css/styles.css             Identidad visual (tokens de color y tipografía)
js/config.js               Marca, textos, envío, códigos de prueba (centralizado)
js/data/catalog.js         Catálogo MOMO Design / Rolmovil: 15 productos (12 con prueba 3D); price: null = bajo consulta
js/data/vehicles.js        6 vehículos, zonas/hotspots, colores, acabados, entornos
js/data/packs.js           7 packs Ready to Ride con productos MOMO Design
assets/products/           Fotografías extraídas del catálogo comercial (PDF)
js/core/store.js           Estado + persistencia LocalStorage (punto único para cambiar a API)
js/core/logic.js           Precios, compatibilidad, conflictos, recomendaciones, Smart Build
js/three/engine.js         Renderer, portada 3D, transición, estudio, hotspots, modos
js/three/beach.js          Portada: paseo marítimo al atardecer y tienda RIDE STUDIO
js/three/environments.js   7 entornos del configurador
js/ui/*.js                 Studio, páginas, carrito, modo 2D alternativo
assets/models/{bikes,motorcycles,accessories}/   ← coloca aquí los GLB
assets/licenses/LICENSES.md                      ← procedencia y licencias
```

## Modelos 3D profesionales

Los vehículos actuales son **provisionales** (generados por código) y así se indica en pantalla.
Para usar modelos reales:

1. Descarga el modelo en formato **glTF/GLB** (ver enlaces comprobados en `assets/licenses/LICENSES.md`).
2. Optimízalo (recomendado): `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp`
3. Guárdalo con el nombre exacto: `assets/models/motorcycles/sport.glb`, `naked.glb`, `adventure.glb`,
   `assets/models/bikes/mtb.glb`, `road.glb`, `urban.glb`.
4. Recarga: el motor lo detecta, lo escala, lo apoya en el suelo y lo usa en lugar del provisional.
   Los anclajes de accesorios son aproximados (por proporciones de la caja); para un ajuste fino,
   define anclajes por modelo en `wrapImported()` de `engine.js`.
5. Para pintar, el motor busca un material llamado `paint`, `body`, `frame`, `fairing`, `tank`…
   Si no lo hay, elige el material elegido en «Material pintable» del panel izquierdo.

También puedes probar un GLB al instante con **Importar GLB / GLTF** en el panel izquierdo del Studio
(solo para esa sesión).

## Qué está implementado

P0: identidad centralizada · portada 3D con dos carriles, hover/tap y CTAs · transición GSAP con ruedas
girando y omitir introducción · Bike/Moto Studio con órbita, zoom, límites, 7 vistas, pantalla completa ·
colores (9 + selector) por zona y 4 acabados sobre materiales 3D · 9 hotspots por mundo anclados en 3D ·
instalación virtual animada, variantes, conflictos, requisitos y sustitución · catálogo · Quick Shop ·
carrito persistente.

P1: Smart Build (3 configuraciones dentro de presupuesto) · Ready to Ride (12 packs editables) ·
My Garage (guardar, renombrar, duplicar, eliminar, exportar/importar JSON, enlace) · Night Lab
(día/noche, haces de luz, intensidad) · Before & After con deslizador · favoritos · Compare Lab ·
recomendaciones locales · checkout simulado.

P2: X-Ray (transparencia, anclajes, despiece) · 7 entornos · vista del conductor · compartir por enlace ·
seguimiento simulado · animación de montaje · modo alternativo 2D sin WebGL · sonido ambiente opcional.

## Limitaciones conocidas

- Vehículos y accesorios procedurales: no tienen calidad fotográfica (sustituir por GLB).
- Las «fotografías» de producto son renders del modelo 3D provisional o ilustraciones.
- Night Lab es una visualización orientativa, no una medición.
- El descuento de packs y los códigos promocionales son simulados.

## Catálogo actual

15 productos de **MOMO Design** (catálogo comercial de Rolmovil): bolsas SB02, SB03, TTB03, FB01, HB01;
funda GSC02; luces HL02, HL03, RL02, RL04; cintas HT01, HT02 (solo bici de carretera); bomba FP01;
sillas infantiles CS-10 y CS-12 (imagen y compatibilidad bajo consulta).
El catálogo no incluye precios: se muestran como «Precio a consultar» y el checkout envía una
**solicitud de oferta simulada**. Para activar importes, rellena `price` en `js/data/catalog.js`.
El mundo MOTO sigue disponible en el configurador, pero el catálogo actual no tiene productos de moto.

## Versión actual (bici + paseo marítimo)

- **Portada:** la bici recorre el carril bici de un paseo marítimo al atardecer y se detiene ante la tienda
  RIDE STUDIO; al pulsar «Entrar en Ride Studio» se abren las puertas y entra en la tienda (configurador).
- **Bici real:** `assets/models/bikes/city.glb` (modelo de Leanid, ver licencias). El color del cuadro y los
  guardabarros se cambia en tiempo real sobre la textura original, conservando el desgaste.
- **Accesorios MOMO:** 12 modelos GLB hechos en Blender a escala sobre esta bici (`assets/models/accessories/`).
- **Moto retirada:** ya no hay mundo MOTO ni selector BIKE/MOTO.
