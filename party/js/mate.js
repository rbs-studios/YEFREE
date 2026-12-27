/* YEFREE Party · números y textos que comparten todas las piezas */
export const PI = Math.PI, TAU = PI * 2;
export const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const mez = (a, b, t) => a + (b - a) * t;
export const suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
export const giro = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
/** azar repetible: la misma semilla da el mismo juego en todas las pantallas */
export function azar(s) { s = (s >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const elige = (L, R = Math.random) => L[Math.floor(R() * L.length)];
export const baraja = (L, R = Math.random) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** lo que llega por la red pasa siempre por aquí */
export const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? lim(v, a, b) : d; };
export const ent = (v, a, b, d = 0) => Math.round(num(v, a, b, d));
export const limpio = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
export const COLORES = ['#ff4b3e', '#2f7dff', '#26b85c', '#ffb400', '#ff6fb5', '#19c3d6', '#8a5bff', '#ff8a1f'];
export const NOMCOL = ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Rosa', 'Celeste', 'Morado', 'Naranja'];
export const FRASES = ['¡Vamos!', '¡Jajaja!', '¡Nooo!', '¡Qué suerte!', '¡Buena esa!', '¡Mi corona!'];
export const BOTS = ['Tuerquita', 'Chispa', 'Don Bot', 'Pixel', 'Lola 3000', 'Rulemán', 'Bip Bop', 'Motorcito', 'Canela', 'Turbo'];
