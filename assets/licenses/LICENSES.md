# Recursos externos — procedencia y licencias

Estado actual: **el prototipo no incluye ningún recurso 3D, textura ni HDRI de terceros.**
Todos los vehículos, accesorios, texturas (asfalto, carbono, hormigón) y la iluminación de estudio
son procedurales (generados por código). Las librerías se cargan desde CDN:

| Recurso | Versión | Origen | Licencia |
|---|---|---|---|
| three.js (+ OrbitControls, GLTFLoader, DRACOLoader, RoomEnvironment) | 0.160.0 | cdn.jsdelivr.net/npm/three | MIT |
| GSAP | 3.12.5 | cdnjs.cloudflare.com | Licencia estándar de GSAP (uso gratuito) |
| Barlow Condensed, Archivo, JetBrains Mono | — | Google Fonts | SIL Open Font License |

## Modelos recomendados (comprobados en la API pública de Sketchfab el 30/11/2026)

Todos son descargables y figuran con licencia **CC Attribution (CC BY 4.0)**: uso comercial y modificación
permitidos **con atribución** al autor. Antes de publicar, abre cada enlace y confirma la licencia vigente,
la calidad y que las piezas (ruedas, carrocería) estén separadas.

| Uso en RIDE STUDIO | Modelo | Autor | Licencia | Caras | Enlace |
|---|---|---|---|---|---|
| Moto deportiva → `assets/models/motorcycles/sport.glb` | Free Concept Sport Bike | 3DHorse | CC BY | 592 k | https://sketchfab.com/3d-models/none-57b48aa4e3e441868123f47a7145fe87 |
| Moto deportiva (alternativa) | Sports Bike | appsnation.co | CC BY | 641 k | https://sketchfab.com/3d-models/none-a80259b859c842d5824c25c61e0fc421 |
| Moto naked / café racer → `assets/models/motorcycles/naked.glb` | Cafe Racer | milinam2002 | CC BY | 95 k | https://sketchfab.com/3d-models/none-c02dec85ac0541b8ab6dd56098706b50 |
| Mountain bike → `assets/models/bikes/mtb.glb` | Generic Mountain Bike | tonielpro520 | CC BY | 508 k | https://sketchfab.com/3d-models/none-9be9ac7b8207405e87f1dea8a4b61557 |
| Bicicleta (alternativa) | Bicycle (#SketchfabWeeklyChallenge2023) | vmek3d | CC BY | 177 k | https://sketchfab.com/3d-models/none-7df4888624e2481fab5900140c1d238f |

**Evitados a propósito:** modelos que reproducen vehículos de marcas reales (p. ej. Ducati, Yamaha R1,
Honda CB750, Kawasaki Z1000, Santa Cruz, GT). Aunque algunos son CC BY, la licencia del modelo no cubre
las marcas registradas ni el diseño del fabricante, lo que no encaja con una tienda comercial.
Tampoco se usan licencias **NonCommercial** ni **Free Standard** de Sketchfab sin revisarlas.

No hay todavía modelos recomendados para la bici de carretera, la bici urbana ni la moto adventure:
siguen con el modelo provisional procedural hasta que se elijan.

## Poly Haven (CC0, sin atribución obligatoria)

Opcionales para mejorar la iluminación y los materiales (no integrados aún):

- HDRI de estudio: `studio_small_09` · https://polyhaven.com/a/studio_small_09
- HDRI de estudio: `brown_photostudio_02` · https://polyhaven.com/a/brown_photostudio_02
- HDRI nocturno: `moonless_golf` · https://polyhaven.com/a/moonless_golf
- Textura de asfalto: `asphalt_01` · https://polyhaven.com/a/asphalt_01

Colócalos en `assets/environments/` y `assets/textures/` y regístralos aquí con fecha de descarga.

## Plantilla de registro

```
- Archivo: assets/models/…/….glb
  Modelo: <nombre>  ·  Autor: <usuario>  ·  URL: <enlace>
  Licencia: CC BY 4.0  ·  Descargado: AAAA-MM-DD  ·  Cambios: decimado, Draco, renombrado de materiales
  Atribución mostrada en: pie de la web / página de créditos
```
