// Contenido de la ayuda del visor 3D (traducida al idioma de la interfaz). Las imágenes están en public/ayuda/ (las genera scripts/ayuda_img.mjs).
export type BloqueAyuda =
  | { t: 'p'; txt: string }
  | { t: 'img'; src: string; pie: string }
  | { t: 'pasos'; items: string[] }
  | { t: 'lista'; items: string[] }
  | { t: 'nota'; txt: string }
  | { t: 'tabla'; cab: string[]; filas: string[][] };
export interface SeccionAyuda { id: string; titulo: string; bloques: BloqueAyuda[] }

export const AYUDA_VISOR: SeccionAyuda[] = [
  { id: 'inicio', titulo: '1 · Primeros pasos', bloques: [
    { t: 'p', txt: 'El visor 3D es una página aparte que trabaja con la misma red de ductos que la tabla del apartado 3 · Ductos 3D de la pestaña principal. Lo que cambias en uno se refleja en el otro.' },
    { t: 'pasos', items: ['En la pestaña principal, apartado 3 · Ductos 3D, pulsa «+ Principal» y escribe la longitud para crear la primera línea.', 'Pulsa «Vista 3D» (encima de la tabla). Se abre el visor en otra pestaña con el árbol de la red a la izquierda y el modelo en el centro.', 'Usa «Dibujar», «Editar tramo» o los componentes para completar la red. Cada cambio aparece en la tabla.'] },
    { t: 'img', src: 'tabla_apartado3.png', pie: 'Apartado 3 · Ductos 3D: árbol de conductos, tabla y el botón «Vista 3D».' },
    { t: 'img', src: 'visor_general.png', pie: 'El visor: barras de herramientas arriba, árbol de la red a la izquierda y el modelo 3D. A la derecha, la leyenda del sentido del aire.' },
    { t: 'img', src: 'barra_red.png', pie: 'Nuevo: empieza otra red. Cerrar: cierra la red actual. Guardar: guarda la estructura.' },
    { t: 'nota', txt: 'El visor guarda una copia automática de su trabajo. Si recargas la página (Ctrl+F5) y la copia del visor es más reciente que la de la pestaña principal, se recupera.' },
  ] },
  { id: 'vista', titulo: '2 · Moverse por el 3D', bloques: [
    { t: 'p', txt: 'Las vistas estándar están en «Vistas ▾»: Planta (1), Alzado (2), Perfil (3) e Isométrica (4). «Ajustar» encuadra el modelo, «Zoom selección (F)» encuadra el tramo elegido y «Normal a (N)» mira perpendicular al tramo.' },
    { t: 'img', src: 'menu_vistas.png', pie: 'Menú «Vistas ▾» con las cuatro vistas estándar.' },
    { t: 'img', src: 'viewcube.png', pie: 'El cubo de vistas (arriba a la derecha): pulsa una cara para mirar desde ese lado; las flechas giran 90°; la casita vuelve a la vista isométrica.' },
    { t: 'img', src: 'escena_obstaculos.png', pie: 'Vista isométrica con una línea, un mamparo (rosa), una tubería (azul) y un equipo (gris).' },
    { t: 'lista', items: ['Alt + clic sobre el modelo: centra la vista y el giro en ese punto.', '«Mostrar todo»: vuelve a mostrar todo lo que estuviera oculto o aislado.', '«Medir entre tramos», «Cotas» y «Corte» están en la segunda y tercera fila de la barra.'] },
  ] },
  { id: 'ejes', titulo: '3 · Sentidos y coordenadas', bloques: [
    { t: 'tabla', cab: ['Sentido', 'Eje'], filas: [['Proa', '+X'], ['Popa', '−X'], ['Babor', '+Y'], ['Estribor', '−Y'], ['Arriba', '+Z'], ['Abajo', '−Z']] },
    { t: 'p', txt: 'Todas las coordenadas están en milímetros. El triedro de la esquina inferior izquierda del visor muestra la orientación actual.' },
  ] },
  { id: 'dibujar', titulo: '4 · Dibujar ductos', bloques: [
    { t: 'p', txt: 'Con «Dibujar (D)» se parte de un nodo (extremo de un tramo) y se arrastra en la dirección deseada. Junto al estado de «Dibujar» está el selector de ángulo.' },
    { t: 'img', src: 'barra_angulo.png', pie: 'Selector «Ángulo»: Ortogonal · 90°, 60°, 45°, 30°, 15°, 5° o Libre. La tecla L alterna entre ortogonal y libre.' },
    { t: 'lista', items: ['Línea principal (P): crea una línea nueva.', 'Ramal (R): sale de un tramo existente.', 'Continuación (C): prolonga el final de un tramo.', 'Bifurcación (B) y Trifurcación (T): dividen el caudal entre dos o tres salidas.'] },
    { t: 'nota', txt: 'Tramo mínimo entre piezas: 100 mm en rectangular y 80 mm en espirotubo. Relación de aspecto rectangular: ancho ≤ 3,5 × alto.' },
  ] },
  { id: 'editar', titulo: '5 · Editar un tramo', bloques: [
    { t: 'p', txt: 'Selecciona un tramo y pulsa «Editar tramo (Intro)».' },
    { t: 'img', src: 'editar_tramo.png', pie: 'Ficha del tramo: sentido, acimut y elevación, longitud, tipo de conducto, medidas, espesor, tipo de aire, Nº de línea, caudal y origen de la línea.' },
    { t: 'lista', items: ['«Aplicar también aguas abajo» extiende el cambio a los tramos siguientes.', '«Invertir flecha (I)» cambia el sentido del aire.', '«Arrastrar tramo (W)» mueve el tramo; «Partir (X)» lo parte en un punto; «Unir (U)» une dos tramos; «Recortar / extender (Q)» ajusta su longitud.', '«Repetir tramo (E)», «Copiar rama (Ctrl+C)» y «Pegar (Ctrl+V)» reproducen tramos o ramas completas.'] },
  ] },
  { id: 'componentes', titulo: '6 · Componentes', bloques: [
    { t: 'p', txt: 'La paleta «Componentes» reúne los elementos del apartado 7 (acoplamientos, bridas, codos, conductos, dampers, derivaciones…). Se arrastran al ducto y se imantan al inicio, al final o a un punto del tubo.' },
    { t: 'img', src: 'paleta.png', pie: 'Paleta de componentes: busca por nombre o despliega una familia.' },
    { t: 'p', txt: 'También puedes generar la pieza desde su ficha del apartado 7 y pulsar «Insertar en 3D»: se abre (o se reutiliza) el visor y la pieza queda pendiente; haz clic en el punto del modelo donde quieras colocarla. Esc cancela.' },
    { t: 'nota', txt: 'Un codo no hereda la unión embridada del tramo anterior. Las bridas de corte que aparecen solas vienen del spooleado automático (apartado 11).' },
  ] },
  { id: 'obstaculos', titulo: '7 · Obstáculos', bloques: [
    { t: 'p', txt: 'Los obstáculos son la estructura, cubiertas, cenefas, tuberías, bandejas, equipos y zonas de mantenimiento o montaje que el trazado automático debe respetar. «Obstáculos» (Shift+O) los lista y los crea por coordenadas.' },
    { t: 'img', src: 'obstaculos.png', pie: 'Ventana «Obstáculos del trazado»: tipo, forma, esquinas A y B, «Atravesable (penetración estanca)» y «Zona de fuego».' },
    { t: 'img', src: 'barra_obstaculos.png', pie: '«Dibujar obstáculos» (Shift+B): herramientas para dibujarlos directamente sobre el visor, con zonas de mantenimiento alrededor de un elemento.' },
    { t: 'lista', items: ['Atravesable: el ducto puede cruzarlo, siempre perpendicular, con una penetración estanca (brida estanca a cada lado, junta y contrabrida).', 'Zona de fuego: la junta de la penetración es de fibra de vidrio en lugar de goma.', 'Las zonas de mantenimiento y montaje se pueden rozar pero no invadir.', 'También se pueden traer como referencia desde «IFC · STEP · referencia».'] },
  ] },
  { id: 'trazado', titulo: '8 · Trazado automático', bloques: [
    { t: 'p', txt: 'Calcula rutas ortogonales entre un origen y un destino esquivando los obstáculos. Se abre con «Trazado auto» (Shift+T).' },
    { t: 'pasos', items: ['Elige el origen: escribe las coordenadas, usa el selector del visor (◆) o «Partir del final del tramo seleccionado».', 'Indica el destino y, si hace falta, el sentido de salida y de llegada.', 'Define la sección inicial (rectangular o circular) y el tipo de aire.', 'Añade «Puntos intermedios» si la ruta debe pasar por un sitio o cambia de sección.', 'Ajusta holgura, tramo mínimo y recto en penetración, y pulsa «Calcular trazado».'] },
    { t: 'img', src: 'ruta_formulario.png', pie: 'Formulario del trazado automático.' },
    { t: 'lista', items: ['Holgura: distancia mínima a cualquier obstáculo.', 'Recto en penetración: tramo recto antes y después de atravesar un obstáculo.', 'Contrabrida estanca en penetraciones y «Solo ducto» (sin penetraciones ni transiciones).', '«Terminar en pantalón» acaba la ruta en dos salidas.'] },
    { t: 'p', txt: 'El resultado son hasta tres alternativas dibujadas a la vez, cada una de un color: «Más corta», «Menos codos» y «Menos cambios de altura». Pulsa la tarjeta de la que te interese.' },
    { t: 'img', src: 'ruta_alternativas.png', pie: 'Tarjetas de alternativas: codos, longitud, cruces, holgura usada y avisos. La elegida lleva el borde verde.' },
    { t: 'img', src: 'ruta_3d.png', pie: 'La alternativa elegida se dibuja más gruesa, con sus vértices numerados.' },
    { t: 'nota', txt: 'Si con la holgura pedida no hay paso, se reintenta sin holgura y se avisa en la tarjeta.' },
  ] },
  { id: 'modificar', titulo: '9 · Modificar la ruta elegida', bloques: [
    { t: 'p', txt: 'La alternativa elegida se puede retocar antes de crearla. Hay tres maneras, que se pueden combinar.' },
    { t: 'p', txt: 'A) Tabla de vértices: edita X, Y y Z de cada vértice; «＋» añade un vértice a medio camino hacia el siguiente y «✕» lo quita. El primer vértice se bloquea si partes de un tramo existente.' },
    { t: 'p', txt: 'B) «Pasar por aquí»: fuerza que el trazado pase por ese vértice y recalcula las alternativas, esquivando los obstáculos. El vértice queda como punto intermedio («Paso N»).' },
    { t: 'img', src: 'ruta_pasar_ventana.png', pie: 'Tras «Pasar por aquí» aparece el punto intermedio «Paso 1» y se recalculan las alternativas.' },
    { t: 'img', src: 'ruta_pasar_3d.png', pie: 'La ruta recalculada pasa por el vértice elegido.' },
    { t: 'p', txt: 'C) Arrastrar las esferas en el 3D: agarra una esfera numerada y muévela. En horizontal por defecto; con Mayús, en vertical. Los codos que rodean al vértice se ajustan a 15°, 30°, 45°, 60° o 90°; con Ctrl el ángulo es libre.' },
    { t: 'img', src: 'ruta_arrastre.png', pie: 'Arrastrando el vértice 2 de la ruta.' },
    { t: 'p', txt: 'Al editar, la tarjeta se recalcula (codos, longitud, cruces) y avisa en rojo o naranja de:' },
    { t: 'lista', items: ['Choques con obstáculos y otros ductos (nombre, tramo y distancia).', 'Tramos por debajo del recto mínimo (100 mm rectangular, 80 mm espirotubo).', 'Codos demasiado cerca de una penetración, o cruces en oblicuo.', 'Cambios de sección a menos del recto mínimo de un codo.'] },
    { t: 'img', src: 'ruta_avisos.png', pie: 'Ruta editada: avisos de choque con la tubería y de cruce oblicuo del mamparo.' },
    { t: 'img', src: 'ruta_editada_3d.png', pie: 'La ruta editada en el visor.' },
    { t: 'p', txt: 'Los cambios de sección se anclan a su vértice y se mueven con él. «Restablecer la ruta propuesta» devuelve la ruta original.' },
    { t: 'nota', txt: 'Los avisos son informativos: no impiden crear la ruta. Revísalos antes de darla por buena.' },
  ] },
  { id: 'crear', titulo: '10 · Crear la ruta en el árbol', bloques: [
    { t: 'p', txt: 'Con «Dar por buena la elegida y añadir al árbol» se descartan las otras alternativas y se construye todo.' },
    { t: 'lista', items: ['Tramos de ducto con la sección de cada zona.', 'Codos con su ángulo real, etiquetados «Ruta automática (codo N)».', 'Transiciones cuando cambia entre circular y rectangular.', 'Una penetración estanca en cada obstáculo atravesable, con anillo, brida estanca a cada lado, junta y contrabrida.', 'Con «Terminar en pantalón», el pantalón: traza después cada salida.'] },
    { t: 'img', src: 'ruta_creada.png', pie: 'La ruta creada, con su penetración en el mamparo.' },
    { t: 'img', src: 'ruta_creada_arbol.png', pie: 'En el árbol: tramos, codo y penetración estanca.' },
    { t: 'p', txt: 'Lo creado es un ducto normal: aparece en la tabla del apartado 3 y se edita como cualquier otro.' },
  ] },
  { id: 'spools', titulo: '11 · Spools', bloques: [
    { t: 'p', txt: 'Un spool termina en cada brida y en cada componente en línea y, además, donde supera la longitud o el peso máximos. Se abre con «Spools (N)».' },
    { t: 'img', src: 'spools_ventana.png', pie: 'Ventana de spools: límites, cortes, «Color por spool», «Spoolear», «Exportar», «Montaje» y la tabla.' },
    { t: 'lista', items: ['Long. máx. y Peso máx.: límites por spool (0 = sin límite). El contador indica cuántos cortes con brida se necesitan.', '«Spoolear (insertar bridas)» inserta en el modelo las bridas de corte, en un solo paso del historial (con confirmación).', '«Color por spool» colorea cada spool en el 3D.', '«Exportar ▾» ofrece el isométrico en PDF y en DXF.', '«Montaje ▸» reproduce el orden de montaje spool a spool.', 'La tabla marca el spool del tramo seleccionado; un clic en una fila selecciona su primer tramo.'] },
    { t: 'img', src: 'spools_color.png', pie: 'Cada spool con su color.' },
    { t: 'img', src: 'spools_exportar.png', pie: 'Exportar abre las opciones de PDF y DXF.' },
    { t: 'nota', txt: 'La longitud del spool se mide entre caras de brida, descontando media junta por brida.' },
  ] },
  { id: 'otras', titulo: '12 · Cálculo rápido, revisión, avisos e historial', bloques: [
    { t: 'img', src: 'calculo_rapido.png', pie: 'Cálculo rápido: calcula el Ø o las medidas para un caudal y una velocidad. «Tomar de la fila seleccionada» usa el tramo elegido.' },
    { t: 'img', src: 'revision.png', pie: 'Revisión: colisiones y holguras entre tramos, datos que faltan e informe PDF.' },
    { t: 'img', src: 'avisos.png', pie: 'Avisos: finales abiertos sin continuación, terminal, brida ni tapón.' },
    { t: 'img', src: 'historial.png', pie: 'Historial: pulsa un paso para volver a ese estado; los posteriores se pueden rehacer.' },
  ] },
  { id: 'tabla', titulo: '13 · La tabla del apartado 3', bloques: [
    { t: 'p', txt: 'La tabla refleja la red del visor. «Columnas ▾» muestra u oculta columnas y se pueden guardar como vista junto con los filtros.' },
    { t: 'img', src: 'tabla_columnas.png', pie: 'Columnas ocultas por defecto: Inserción X, Y, Z y Orientación.' },
    { t: 'lista', items: ['Inserción X / Y / Z (mm): punto de inserción (inicio) del tramo o componente.', 'Orientación (vector): hacia dónde apunta su eje.', 'Orientación de la sección: dirección del ancho (solo rectangulares).', 'Longitud, Sentido, Pieza de entrada, Componente en línea, Bridas y Puntos son editables o informativas según el caso.'] },
  ] },
  { id: 'atajos', titulo: '14 · Atajos de teclado', bloques: [
    { t: 'img', src: 'atajos.png', pie: '«Atajos…» permite ver y cambiar cada atajo: pulsa el botón de una orden y luego la nueva combinación (Esc cancela, Supr borra).' },
    { t: 'tabla', cab: ['Orden', 'Atajo'], filas: [['Editar tramo', 'Intro'], ['Dibujar', 'D'], ['Ajustar', 'Inicio'], ['Ángulo ortogonal / libre', 'L'], ['Arrastrar tramo', 'W'], ['Continuación', 'C'], ['Bifurcación', 'B'], ['Copiar rama', 'Ctrl+C'], ['Pegar', 'Ctrl+V'], ['Deshacer', 'Ctrl+Z'], ['Obstáculos', 'Shift+O'], ['Dibujar obstáculos', 'Shift+B'], ['Trazado auto', 'Shift+T'], ['Cancelar', 'Esc']] },
  ] },
  { id: 'piezas', titulo: '15 · Reglas de montaje y piezas', bloques: [
    { t: 'p', txt: 'Estas reglas se aplican solas al insertar, editar o spoolear. Sirven para saber qué esperar del modelo.' },
    { t: 'lista', items: [
      'Rejillas de impulsión (7.8.6): genera la ficha, pulsa «Insertar en 3D» y haz clic sobre el ducto. La rejilla se coloca en su cara superior; el hueco libre es (L−5) × (H−5) sin marco o L × H con marco metálico MM.',
      'Sobre la rejilla se instala un ducto con una holgura interior de 7,5 mm por cada cara.',
      'Bifurcar un ducto rectangular instala una Te (no un simple corte): la derivación sale perpendicular al ducto base.',
      'Cruz y trifurcación rectangular: los cortes de las ramas son perpendiculares al ducto y no se interfieren entre sí.',
      'Codos: son perpendiculares al ducto. Al cambiar la longitud del ducto entre dos codos, el segundo codo se recoloca con el nuevo tramo.',
      'Espirotubo: tras un codo se deja un tramo recto de 500 mm como mínimo antes de la brida de corte.',
      'Spooleado: cada corte inserta el montaje completo brida + junta + brida con sus elementos de fijación (tornillería).'] },
    { t: 'img', src: 'montaje_rejilla.png', pie: 'Rejilla de impulsión 21-SH 250×150 al final de un ducto de 245×145 mm.' },
    { t: 'img', src: 'montaje_te.png', pie: 'Bifurcar un ducto rectangular: Te con la derivación perpendicular al ducto base.' },
    { t: 'img', src: 'montaje_cruz.png', pie: 'Cruz rectangular: las dos ramas arrancan perpendiculares, sin interferencias.' },
    { t: 'img', src: 'montaje_spool_espiro.png', pie: 'Espirotubo spooleado: tramo recto tras el codo y montaje brida + junta + brida con tornillería.' },
    { t: 'nota', txt: 'Tramo recto mínimo entre piezas: 100 mm en rectangular y 80 mm en espirotubo. La regla de 500 mm del espirotubo solo afecta a las bridas de corte del spooleado.' },
  ] },
  { id: 'dudas', titulo: '16 · Preguntas frecuentes', bloques: [
    { t: 'lista', items: ['«Apareció una brida sola»: al cambiar una longitud, el spooleado automático vuelve a repartir la línea y pone bridas de corte donde se superan los límites.', '«No hay paso con la holgura pedida»: baja la holgura, mueve el destino o quita un obstáculo; la ruta sin holgura se calcula igualmente y se avisa.', '«Tramo de menos de 100 mm»: ajusta el origen, el destino o los puntos intermedios; el mínimo es 100 mm (80 mm en espirotubo).', '«Perdí cambios al recargar»: el visor guarda una copia automática; si la de la pestaña principal es más antigua, se restaura la del visor.', '«La pieza no entra donde quiero»: comprueba que el tramo mide más que la pieza y que el punto no cae sobre otro componente.'] },
  ] },
];
