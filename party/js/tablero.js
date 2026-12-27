/* YEFREE Party · el mapa: 37 casillas, dos atajos y las distancias entre ellas. No dibuja nada. */
import { lim } from './mate.js';

/** altura del suelo de la isla: plana, con la colina nevada al fondo a la derecha */
export const altura = (x, z) => { const a = Math.hypot(x - 11, z + 9), b = Math.hypot(x + 12, z - 7); return 2.6 * Math.exp(-a * a / 34) + 0.9 * Math.exp(-b * b / 40); };

// contorno del recorrido (x, z). Se reparte en casillas a la misma distancia
const PTS = [[0, 13], [-6, 12.4], [-11.5, 9.6], [-14.6, 4.4], [-12.8, -1], [-14.4, -6.4], [-10.4, -11], [-4.6, -10.4], [0.4, -13.2], [6.2, -12.6], [11.6, -11], [14.6, -5.6], [12.6, -0.4], [14.4, 5.2], [11, 10], [5.6, 11.4]];
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function curva(P, cerrada, n) {
  const N = P.length, seg = cerrada ? N : N - 1, q = i => P[cerrada ? (i + N) % N : lim(i, 0, N - 1)], F = [];
  for (let s = 0; s < seg; s++) for (let k = 0; k < 24; k++) { const t = k / 24; F.push([0, 1].map(e => cr(q(s - 1)[e], q(s)[e], q(s + 1)[e], q(s + 2)[e], t))); }
  F.push(cerrada ? F[0] : P[N - 1]); const L = [0]; for (let i = 1; i < F.length; i++) L.push(L[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]));
  const T = L[L.length - 1], R = []; let k = 0; for (let i = 0; i < n; i++) { const d = T * i / (cerrada ? n : n - 1); while (k < L.length - 2 && L[k + 1] < d) k++; const u = (d - L[k]) / (L[k + 1] - L[k] || 1); R.push([F[k][0] + (F[k + 1][0] - F[k][0]) * u, F[k][1] + (F[k + 1][1] - F[k][1]) * u]); } return R;
}
const AN = 28, anillo = curva(PTS, true, AN);
// s salida · a azul · r roja · u suerte · o objeto · g falla · p portal
const TIPOS = 's a o a r a u a a o r a g a u a a r o a p a r a u a a r'.split(' ');
export const NODOS = anillo.map(([x, z], i) => ({ i, x, z, t: TIPOS[i], sig: [(i + 1) % AN] }));
const rama = (de, a, pts, tipos) => { const P = curva([[NODOS[de].x, NODOS[de].z], ...pts, [NODOS[a].x, NODOS[a].z]], false, tipos.length + 2).slice(1, -1); let prev = de; P.forEach(([x, z], k) => { const i = NODOS.length; NODOS.push({ i, x, z, t: tipos[k], sig: [], rama: de }); NODOS[prev].sig.push(i); prev = i; }); NODOS[prev].sig.push(a); };
rama(5, 18, [[-7.5, 1.6], [0, 0.8], [6.6, -1.6]], ['r', 'g', 'a', 'p', 'r', 'u']); // el puente que cruza la isla
rama(21, 26, [[7.2, 3.6], [4.8, 7]], ['o', 'g', 'o']);                                    // el atajo del mercado
for (const n of NODOS) { n.y = altura(n.x, n.z); for (let k = 0; k < 12; k++) n.y = Math.max(n.y, altura(n.x + Math.sin(k / 6 * Math.PI) * 1.12, n.z + Math.cos(k / 6 * Math.PI) * 1.12) - 0.1); n.ent = []; } for (const n of NODOS) for (const s of n.sig) NODOS[s].ent.push(n.i);
export const PORTALES = NODOS.filter(n => n.t === 'p').map(n => n.i);
export const CORONAS = [3, 8, 13, 16, 23, 30].filter(i => NODOS[i].t === 'a' || i === 30);
export const NOMBRE = { s: 'Salida', a: 'Tuercas', r: 'Roja', u: 'Suerte', o: 'Objeto', g: 'Falla', p: 'Portal' };

/** pasos que faltan desde cada casilla hasta la casilla `a` */
const DM = new Map();
export function distancias(a) { if (DM.has(a)) return DM.get(a); const D = NODOS.map(() => 99), C = [a]; D[a] = 0; while (C.length) { const n = C.shift(); for (const p of NODOS[n].ent) if (D[p] > D[n] + 1) { D[p] = D[n] + 1; C.push(p); } } DM.set(a, D); return D; }
/** una casilla que está a `k` pasos de `a` */
export function antesDe(a, k) { const D = distancias(a), L = NODOS.filter(n => D[n.i] === k && n.t !== 'p'); return L.length ? L[0].i : 0; }
