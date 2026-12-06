# HVAC
SPA React + TypeScript + Vite · Fluent UI (estilo Windows 11) · AG Grid · Firebase (Auth + Firestore).

## Uso
- `npm install` · `npm run dev` · `npm run build` (salida en `dist/`, válido para GitHub Pages) · `npm test`
- Firebase: copia `.env.example` a `.env`, rellena las claves, publica `firestore.rules`. Sin `.env` la app guarda en el navegador (modo local).

## Unidades
Interfaz en mm, m/s, m³/h, Pa. La importación convierte pulgadas→mm, CFM→m³/h, fpm→m/s, ft²→m².

## Decisiones de cálculo
- Fricción: Colebrook-White iterativo (laminar 64/Re). ρ y ν se calculan con la T interior de verano (Módulo 1).
- Diámetro hidráulico oval corregido (4A/P, elipse con perímetro de Ramanujan); el de la hoja original daba la mitad.
- Pérdidas: una fila por accesorio, agrupadas por ID TRAMO (N1.N2.N3). ΔP total de una fila = total al final del tramo padre + acumulado del tramo hasta esa fila.
- Métodos de dimensionado: fricción igual, velocidad reducida, recuperación estática.
- Tabla de accesorios: «Junta flexible» duplicada → la segunda se llama «Junta flexible (2)».

## Enlace con INV3D (módulo 6 · Componentes)
Cada ficha con *Ver 3D* tiene **Exportar a INV3D**: crea el componente en INV3D como pieza.
- Espirotubo y accesorios NWT, aislados y estancos (tubos, codos, derivaciones, te 90°, reducciones, acoplamientos y tapones) llegan como **piezas paramétricas** del generador de espirotubo de INV3D, con sus bocas (ePoints) para unirlas en un ensamblaje.
- El resto (bridas, juntas, dampers, terminales, difusores, transiciones, válvulas, penetraciones…) llega con la **geometría de la ficha** reconstruida como sólido; el conducto de muestra y el mamparo de contexto no se importan.
- Si INV3D está abierto en otra pestaña del mismo sitio (`jamanteiga.github.io`) el componente se inserta en su documento activo (en un ensamblaje, unido a la boca libre seleccionada); si no, se abre INV3D en una pestaña nueva con el componente. Otra dirección de INV3D: `localStorage['hvac.inv3dUrl']`.

## Despliegue (GitHub Pages)
Settings → Pages → Source: **GitHub Actions**. Las claves de Firebase van en Settings → Secrets and variables → Actions (`VITE_FIREBASE_*`).
La versión anterior (estática) se conserva en `legacy/`.
