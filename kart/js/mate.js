/* YEFREE Kart · cuentas que usan todos los archivos. Sin Three.js: también corre en Node para las pruebas. */
export const PI = Math.PI, DOS = PI * 2;
export const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const mez = (a, b, k) => a + (b - a) * k;
export const paso = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** acerca a hacia b con la misma rapidez a cualquier cantidad de cuadros por segundo */
export const amort = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const mod = (a, n) => ((a % n) + n) % n;
/** diferencia más corta entre dos ángulos */
export const angDif = (a, b) => mod(b - a + PI, DOS) - PI;
/** azar repetible: la misma semilla da siempre la misma pista */
export function azar(sem) { let a = sem >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const v3 = {
  sum: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], res: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  por: (a, k) => [a[0] * k, a[1] * k, a[2] * k], pun: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cru: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  lar: a => Math.hypot(a[0], a[1], a[2]), uni: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
export const reloj = t => { if (!(t > 0) || !isFinite(t)) return '–:––.––'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
