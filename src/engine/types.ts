export type Shape = 'Circular' | 'Rectangular' | 'Oval';
export type DuctTypeId = 1 | 2 | 3 | 4;
export type Mfr = 'Munters' | 'Fabricated';

export const SHIP_TYPES = ['Fragata', 'Corbeta', 'BAC', 'BAM', 'BAM-IS', 'BAM-AGI', 'Patrullera', 'Submarino', 'Portaaeronaves', 'Buque de intervención', 'FSS', 'LPD', 'BHC', 'LHD', 'LCM-1', 'LCM-1E', 'LASV75', 'USV', 'UUV/AUV', 'TCG', 'ALFA 4000'] as const;

export const CATEGORIAS_DATO = ['Cliente', 'Electricidad', 'Equipos', 'Estructura', 'Habilitación', 'HVAC', 'Polines', 'Tubería'] as const; // orden alfabético
export const ESTADOS_DATO = ['Confirmado', 'Pendiente'] as const;
export interface DatoImportante { concepto: string; valor?: string /* heredado: se fusiona en la descripción */; categoria?: string; fuente?: string; estado?: string; obs: string; unidad?: string /* heredado: se fusiona en valor */ }
export interface Local { name: string; vTarget: number; vMin: number; vMax: number; nbq: boolean; overP: number } // m/s, m/s, m/s, sobrepresión Pa
export interface WeightRow { uid: string; descripcion: string; shape: 'Rectangular' | 'Circular' | 'Oval'; dims: string; longitud: number; espesor: number; peso: number; extra: number; total: number }
export const ELEMENT_TYPES = ['Codo', 'Conducto', 'Difusor', 'Plenum', 'Reducción', 'Te', 'Terminal'] as const;

export interface DesignData {
  // Proyecto
  nombre: string; codigo: string; cliente: string; ingeniero: string; fecha: string; tipoBuque: string;
  // Información general
  buque: string;
  // Condiciones de diseño
  tIntVerano: number; tExtVerano: number; tIntInvierno: number; tExtInvierno: number;
  presion: number; // Pa
  // Herencia
  buquePartida: string; buqueSimilar: string; notasHerencia: string;
  // Parámetros de dimensionado
  fricObjetivo: number;       // Pa/m
  regainFactor: number;       // recuperación estática
  regainV1: number;           // m/s velocidad inicial
  paso: number;               // mm redondeo de dimensiones
  relacionAspecto: number;    // ancho/alto
  tolVel: number;             // % tolerancia "igual"
  velTipos: Record<DuctTypeId, number>; // m/s
  locales?: Local[];          // undefined = locales por defecto
  datosImportantes?: DatoImportante[]; // undefined = fila de ejemplo (primera vez)
}

export interface CambioLinea { t: number; autor: string; campo: string; de: string; a: string }
export const CAMPOS_TRAZA: Record<string, string> = { linea: 'Nº línea', eCaudal: 'Q diagrama', fAlto: 'Alto', fAncho: 'Ancho', fDiam: 'Diámetro', forma: 'Tipo conducto', dhDiagrama: 'ØDh diagrama', velTeorica: 'V teórica', terminal: 'Terminal', estado: 'Estado', comentario: 'Comentario', bloque: 'Bloque' };
export const ESTADOS_LINEA = [['pendiente', 'Pendiente'], ['enviado', 'Enviado'], ['aprobado', 'Aprobado']] as const;
export interface DuctRow {
  uid: string;
  id: number;
  sistema: number | null;
  tipo: DuctTypeId;
  plenum: boolean;
  eAlto: number | null; eAncho: number | null; eDiam: number | null; // esquema, mm
  eCaudal: number | null;                                           // m³/h
  fAlto: number | null; fAncho: number | null; fDiam: number | null; // Foran, mm
  longitud: number | null;
  elemento: string;
  equipo: string; bloque: string;
  funcional: boolean; detalle: boolean; soportado: boolean;
  forma?: 'Circular' | 'Circular-espiro' | 'Rectangular' | 'Oval';  // tipo de conducto final
  /** las medidas las puso el asistente a partir del caudal (misma velocidad): al cambiar el caudal se reescalan; al editarlas a mano se desactiva */
  medAuto?: boolean;
  /** piezas sueltas suprimidas del tramo: brIni (brida o contrabrida del inicio), junta, tor (tornillería de la unión), brFin */ pzQuita?: string[];
  bifurca?: boolean;            // tramo de bifurcación: sus ramales deben sumar su caudal
  linea?: string;               // Nº de línea (denotación según diagrama, p. ej. 400ACON5564)
  codigo?: string;              // posición automática en el árbol: 1, 2A, 2B, 3A… (no editable)
  dhDiagrama?: number | null;   // Ø hidráulico según diagrama (mm), a mano
  continuaDe?: string | null;   // uid del tramo del que es continuación (mismo nivel, otra velocidad/zona)
  padre?: string | null;                        // uid del tramo del que sale (árbol); null = principal
  velTeorica?: number | null;                   // m/s, según diagrama (si no, la de datos de diseño)
  terminal?: string;                            // terminal al final del tramo (id del catálogo: G:uid, GS23:350, PKA:200, MBB:200, manual)
  estado?: 'pendiente' | 'enviado' | 'aprobado'; // estado de la línea frente al cliente
  comentario?: string;
  hist?: CambioLinea[];         // trazabilidad: fecha, autor, campo, valor anterior y nuevo
  termCuello?: { a?: number | null; b?: number | null; d?: number | null }; // cuello del terminal si es «manual» (mm)
  aislado?: boolean;
  aisMm?: number;               // Ductos 3D: espesor de aislamiento (mm) fijado a mano o por RITE
  spoolAuto?: boolean;          // Ductos 3D: la brida del final la insertó el spooleado automático
  spoolAutoIni?: boolean;       // ídem para la brida del inicio
  /** Ductos 3D: desplazamiento libre del eje en un cambio de sección excéntrico [horizontal (+ babor), vertical (+ arriba)] en mm, respecto al eje del tramo anterior */
  reducDesp?: [number, number];
  reducExc?: 'arriba' | 'abajo' | 'babor' | 'estribor'; // Ductos 3D: cambio de sección excéntrico: la pared de ese lado queda alineada (sin valor: concéntrico)
  alabes?: { n: number; pos?: number[] }; // Ductos 3D: álabes del codo de entrada a mano (n = 0: ninguno; pos = posiciones 0…1 entre la pared interior y la exterior)
  codoTipo?: 'arco' | 'recto' | 'dosRadios'; // Ductos 3D: codo de entrada: arco simple, con tramos rectos o de ancho variable (dos radios)
  /** Ductos 3D: longitud con la que se creó un tramo que solo aloja un codo (tangente + 1 mm); mientras no se alargue, no cuenta como tubo recto */
  soloCodoL?: number;
  derivTipo?: 'cruce' | 'zapato' | 'tRadio' | 'pantalon';  // Ductos 3D: pieza de la derivación de un ramal rectangular
  radioK?: number;              // Ductos 3D: radio del codo de entrada en múltiplos del ancho (rect./oval) o del Ø (circular); por defecto 1
  fab?: 'pendiente' | 'cortado' | 'montado'; // Ductos 3D: estado de fabricación del tramo
  inactivo?: boolean;           // Ductos 3D: línea desactivada (no entra en spools; se dibuja atenuada)                            // Ductos 3D: el tramo lleva aislamiento (espirotubo: serie aislada de la tabla 4S-1; resto: 30 mm)
  aire?: TipoAire;                              // Ductos 3D: clase de conducto según el aire que lleva (por defecto, impulsión)
  aireInv?: boolean;                            // Ductos 3D: invierte el sentido de la flecha del aire
  /** Ductos 3D: notas de revisión ancladas al tramo (t = posición 0…1 entre su inicio y su final) */ notas?: { id: string; t: number; texto: string; estado: 'abierta' | 'resuelta'; fecha: string; autor?: string; capa?: string; resuelta?: string }[];
  espesor3d?: number;                           // Ductos 3D: espesor de chapa (mm) para dibujar el conducto hueco; en espiro lo da el diámetro
  /** Ductos 3D: revisión de un tramo a menos de 50 mm de un obstáculo: visto bueno del diseñador / le da igual / el diseñador es consciente */ holgura50?: 'vb' | 'igual' | 'consciente';
  bridaIni?: string; bridaFin?: string;        // Ductos 3D: brida en el inicio (solo línea principal) y en el final del tramo (id de la ficha: brCirc1, brRect2…)
  puntos?: PuntoFicha[];                       // Ductos 3D: penetraciones, tapas de acceso y sondas a una distancia del inicio del tramo
  /** Ductos 3D: toma lateral. El ramal arranca en el punto medio de una cara del tramo padre, a `d` mm de su inicio, formando `ang`° con el eje (hacia = +1 inclinado hacia el final del padre, −1 hacia su inicio). */
  toma?: { d: number; cara: Dir3; ang: 30 | 45 | 60 | 90; hacia: 1 | -1 };
  deriv?: '45' | '90' | 'cono';                // Ductos 3D: el ramal sale con una derivación comercial (45°, 90° o cónica)
  comp?: { /** rejilla de impulsión KOOLAIR serie 20/21 (7.8.6) colocada al final de un conducto rectangular de (L−5)×(H−5) */ rej?: { L: number; H: number; aletas: 'H' | 'V'; doble: boolean; acero: boolean; comp: boolean; marco: boolean; des: string }; kind: string; nombre: string; ficha: string; copic?: string; masa?: number | null; /** apartado de la ficha (dmpReg, jnFlex…) */ sub?: string; /** la longitud no sale de la ficha: es orientativa y editable */ orient?: boolean; /** penetración tipo 2 (7.14.3 / 8.2): espesor de la estructura que atraviesa (mm; null = por defecto) */ pen?: { e1: number | null; /** piezas suprimidas por separado: anillo, br1/br2 (brida del anillo), ju1/ju2 (junta), bd1/bd2 (brida del ducto) */ quita?: string[]; /** bridas estancas (tipo 2, por defecto) o no estancas (tipo 1) */ estanca?: boolean } }; // Ductos 3D: la fila es un componente del apartado Componentes (damper, válvula, junta, reducción, tapón…) con la longitud de su ficha
  dirV?: [number, number, number] | null;       // Ductos 3D: sentido libre (vector unitario); si existe, manda sobre `dir`, que guarda el eje más cercano
  dir?: Dir3;                                   // Ductos 3D: sentido del tramo desde su origen (proa +X, popa −X, babor +Y, estribor −Y, arriba +Z, abajo −Z)
  x0?: number | null; y0?: number | null; z0?: number | null; // Ductos 3D: origen (mm) de una línea principal
}
/** Penetración, tapa de acceso o sonda situada a `d` mm del inicio del tramo; e1 = espesor de la estructura que atraviesa (penetraciones). */
export interface PuntoFicha { id: string; cat: 'pen' | 'tapa' | 'sonda'; /** penetración: bridas estancas (por defecto) o no estancas */ estanca?: boolean; sub: string; nombre: string; d: number; e1?: number | null; /** penetración: material de la junta entre brida y contrabrida (goma en zona sin fuego, fibra de vidrio en zona de fuego) */ junta?: 'goma' | 'fibra'; /** penetración: contrabrida estanca a cada lado (no indicada = sin contrabrida dibujada) */ contra?: 'estanca' | 'no' }
export type TipoAire = 'impulsion' | 'recirculacion' | 'exhaustacion' | 'desenfumaje' | 'natural' | 'nbq';
export type Dir3 = '+X' | '-X' | '+Y' | '-Y' | '+Z' | '-Z';

export interface GrilleRow {
  uid: string;
  nr: number; sws: number; idRejilla: string; descripcion: string;
  caudal: number | null;   // m³/h
  mfr: Mfr; partNo: string;
  area: number | null;     // m²  (esquema)
  velReq: number | null;   // m/s (esquema)
  alto: number | null; ancho: number | null; // mm
}

export interface LossRow {
  uid: string;
  n1: number; n2: number | null; n3: number | null;
  sistema: string; nLinea: string;
  tipo: Shape;
  accesorio: string;
  caudal: number | null; // m³/h
  alto: number | null; ancho: number | null;
  ovAlto: number | null; ovAncho: number | null;
  diam: number | null;
  longitud: number | null; // mm
  material: string;
  local?: string;
}

export interface Accessory { name: string; k: number }
export interface Material { name: string; roughness: number; c: number }

export interface Project {
  id: string;
  design: DesignData;
  ducts: DuctRow[];
  ducts3d?: DuctRow[];                 // apartado 3 · Ductos 3D: red propia, independiente de la del apartado 2
  grilles: GrilleRow[];
  losses: LossRow[];
  accessories: Accessory[];
  materials: Material[];
  ovalSizes?: { minor: number; major: number }[]; // undefined = tabla provisional
  circSizes?: number[];
  weights?: WeightRow[];
  calc?: Record<string, unknown>; // datos de entrada de los módulos 6–8 (calculadoras)
  updatedAt: number;
}
