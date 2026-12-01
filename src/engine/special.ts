// Cálculos especiales. ΔX para salvar una distancia vertical ΔZ con un codo de ángulo θ: ΔX = ΔZ / sen θ.
export const CODOS_ESPECIALES = [15, 30, 45, 60, 75] as const;
export function deltaX(deltaZ: number, codoGrados: number): number | null {
  if (!(deltaZ >= 0) || !(codoGrados > 0 && codoGrados < 180)) return null;
  return deltaZ / Math.sin(codoGrados * Math.PI / 180);
}

export interface P3 { x: number; y: number; z: number }
/** Distancia horizontal (en planta) entre las verticales de P1 y P2, y desnivel ΔZ = z2 − z1. */
export function distanciaHorizontal(p1: P3, p2: P3): { dx: number; dz: number } {
  return { dx: Math.hypot(p2.x - p1.x, p2.y - p1.y), dz: p2.z - p1.z };
}

export interface Recorrido { dx: number; dz: number; h1: number; h2: number; L1: number; L2: number; recto: number }
/** Recorrido P1→P2 con dos codos (α1 en P1, α2 en P2) que salvan cada uno la mitad del desnivel.
 *  h = (|ΔZ|/2)/tan α (proyección horizontal), L = (|ΔZ|/2)/sen α (longitud inclinada), recto = distancia horizontal − h1 − h2. */
export function recorrido(p1: P3, p2: P3, a1: number, a2: number): Recorrido {
  const { dx, dz } = distanciaHorizontal(p1, p2), m = Math.abs(dz) / 2, r = (g: number) => g * Math.PI / 180;
  const h1 = m / Math.tan(r(a1)), h2 = m / Math.tan(r(a2));
  return { dx, dz, h1, h2, L1: m / Math.sin(r(a1)), L2: m / Math.sin(r(a2)), recto: dx - h1 - h2 };
}

export interface TrianguloB { dX: number; dY: number; dZ: number; A: number; proyeccion: number; longitud: number; B: number }
/** Esquema «Cálculo distancia B» (planta): P3 = corte de la recta que sale de P1 con ángulo β y la horizontal de P2.
 *  B = |X2−X1| − |Y2−Y1|/tan β  (B < 0: β es demasiado pequeño y P3 queda más allá de P2). */
export function trianguloB(p1: P3, p2: P3, betaGrados: number): TrianguloB {
  const dX = Math.abs(p2.x - p1.x), dY = Math.abs(p2.y - p1.y), b = betaGrados * Math.PI / 180;
  const proyeccion = dY / Math.tan(b);
  return { dX, dY, dZ: p2.z - p1.z, A: Math.hypot(dX, dY), proyeccion, longitud: dY / Math.sin(b), B: dX - proyeccion };
}

export interface AlineacionP1P2 { dX: number; dY: number; dZ: number; D: number; anguloP1P2: number; planta: number; longitudal: number; lateral: number; moverX: number; moverY: number; inclinacion: number }
/** Alineación en planta de P2 con la recta que sale de P1 perpendicular a su cara (normal con azimut θ respecto a +X).
 *  lateral = desviación de P2 respecto a esa recta (componente perpendicular a la normal);
 *  mover = desplazamiento (X, Y) de P1 que deja P2 sobre la recta: lateral · t, con t = (−sen θ, cos θ).
 *  inclinacion = pendiente que tendría que tener la recta para pasar por P2 (ΔZ frente a la distancia a lo largo de la normal). */
export function alineacionP1P2(p1: P3, p2: P3, thetaGrados: number): AlineacionP1P2 {
  const dX = p2.x - p1.x, dY = p2.y - p1.y, dZ = p2.z - p1.z, t = thetaGrados * Math.PI / 180;
  const nx = Math.cos(t), ny = Math.sin(t), tx = -ny, ty = nx;
  const longitudal = dX * nx + dY * ny, lateral = dX * tx + dY * ty;
  return { dX, dY, dZ, D: Math.hypot(dX, dY, dZ), anguloP1P2: Math.atan2(dY, dX) * 180 / Math.PI, planta: Math.hypot(dX, dY), longitudal, lateral, moverX: lateral * tx, moverY: lateral * ty, inclinacion: Math.atan2(dZ, Math.abs(longitudal)) * 180 / Math.PI };
}
