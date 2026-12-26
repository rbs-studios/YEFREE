/* YEFREE Kart · pistas. Todo el juego mide en coordenadas de la pista: s (avance), d (hacia la derecha) y h (altura sobre el piso).
   Así el mismo manejo sirve para una calle nevada, un puente que pasa sobre otro o un rizo de cabeza en los anillos de Saturno. */
import { lim, mez, mod, v3, paso, azar, DOS } from './mate.js';

export class Pista {
  constructor(def) {
    this.def = def; this.id = def.id; this.nombre = def.nombre; const P = def.puntos, n = P.length, SUB = 40;
    let pts = [], ups = [], ws = [], us = [];
    const arr = P.map(q => q.up || [0, 1, 0]), an = P.map(q => q.w || def.w);
    for (let i = 0; i < n; i++) for (let j = 0; j < SUB; j++) {
      const t = j / SUB, a = P[mod(i - 1, n)].p, b = P[i].p, c = P[(i + 1) % n].p, e = P[(i + 2) % n].p, t2 = t * t, t3 = t2 * t, q = [];
      for (let k = 0; k < 3; k++) q.push(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t3));
      pts.push(q); const f = t * t * (3 - 2 * t); ups.push(v3.uni([0, 1, 2].map(k => mez(arr[i][k], arr[(i + 1) % n][k], f)))); ws.push(mez(an[i], an[(i + 1) % n], f)); us.push(i + t);
    }
    // a pasos iguales de un metro, suavizar y volver a medir
    const iguala = () => {
      const m = pts.length, ac = [0]; for (let i = 0; i < m; i++) ac.push(ac[i] + v3.lar(v3.res(pts[(i + 1) % m], pts[i])));
      const L = ac[m], N = Math.round(L), np = [], nu = [], nw = [], ns = []; let k = 0;
      for (let i = 0; i < N; i++) { const s = i / N * L; while (ac[k + 1] <= s) k++; const t = (s - ac[k]) / (ac[k + 1] - ac[k]), z = (k + 1) % m; np.push([0, 1, 2].map(c => mez(pts[k][c], pts[z][c], t))); nu.push([0, 1, 2].map(c => mez(ups[k][c], ups[z][c], t))); nw.push(mez(ws[k], ws[z], t)); ns.push(z ? mez(us[k], us[z], t) : mez(us[k], n, t)); }
      pts = np; ups = nu; ws = nw; us = ns; this.L = L; this.N = N;
    };
    iguala(); const N0 = pts.length; for (let r = 0; r < 24; r++) pts = pts.map((p, i) => [0, 1, 2].map(c => (pts[mod(i - 1, N0)][c] + 2 * p[c] + pts[(i + 1) % N0][c]) / 4)); iguala();
    const N = this.N, L = this.L, ds = L / N; this.ds = ds; const F = k => new Float32Array(N * k);
    this.C = F(3); this.T = F(3); this.R = F(3); this.U = F(3); this.k = F(1); this.kv = F(1); this.w = F(1);
    const T = pts.map((p, i) => v3.uni(v3.res(pts[(i + 1) % N], pts[mod(i - 1, N)]))), marco = U => T.map((t, i) => { const r = v3.uni(v3.cru(t, U[i])); return [r, v3.cru(r, t)]; });
    let M = marco(ups); const curva = (k) => { let q = T.map((t, i) => v3.pun(v3.por(v3.res(T[(i + 1) % N], T[mod(i - 1, N)]), 1 / (2 * ds)), M[i][k])); for (let r = 0; r < 6; r++) q = q.map((x, i) => (q[mod(i - 1, N)] + 2 * x + q[(i + 1) % N]) / 4); return q; };
    let k = curva(0); let per = k.map(x => lim(x * (def.peralte ?? 7), -.34, .34)); for (let r = 0; r < 60; r++) per = per.map((x, i) => (per[mod(i - 1, N)] + 2 * x + per[(i + 1) % N]) / 4);
    M = marco(M.map(([r, u], i) => v3.sum(v3.por(u, Math.cos(per[i])), v3.por(r, Math.sin(per[i]))))); k = curva(0); const kv = curva(1);
    for (let i = 0; i < N; i++) { this.C.set(pts[i], i * 3); this.T.set(T[i], i * 3); this.R.set(M[i][0], i * 3); this.U.set(M[i][1], i * 3); this.k[i] = k[i]; this.kv[i] = kv[i]; this.w[i] = ws[i]; }
    this.us = us; this.m = def.m ?? 4; this.semilla = def.semilla || 7;
    this.arma(def);
  }
  /** metro de la pista que corresponde a un punto de control (3.5 = a medio camino entre el 3 y el 4) */
  en(u) { u = mod(u, this.def.puntos.length); let a = 0, b = this.N - 1; while (a < b) { const m = (a + b) >> 1; if (this.us[m] < u) a = m + 1; else b = m; } return a * this.ds; }
  arma(def) {
    const e = u => this.en(u), tramo = (L) => (L || []).map(z => ({ ...z, de: e(z.de), a: e(z.a) })); this.cajas = []; this.monedas = [];
    this.meta = 0;
    for (const c of def.cajas || []) { const s = e(c.en), w = this.an(s), n = c.n || 4; for (let i = 0; i < n; i++) this.cajas.push({ s, d: (c.d ?? 0) + (n > 1 ? (i / (n - 1) - .5) * 2 * (c.an ?? w * .72) : 0), h: c.h || 0, i: this.cajas.length }); }
    for (const c of def.monedas || []) { const s = e(c.en), n = c.n || 5; for (let i = 0; i < n; i++) this.monedas.push({ s: this.s(s + i * 4.2), d: (c.d || 0) + (c.g || 0) * i, h: c.h ? c.h * Math.sin((i + .5) / n * Math.PI) : 0, i: this.monedas.length }); }
    this.turbos = (def.turbos || []).map(z => ({ s: e(z.en), d: z.d || 0, w: z.w || 2.4, l: z.l || 7 }));
    this.rampas = (def.rampas || []).map(z => ({ s: e(z.en), l: z.l || 12, h: z.h || 2.2, d: z.d || 0, w: z.w || 99, tur: z.tur ?? 1 }));
    this.huecos = (def.huecos || []).map(z => ({ s: z.tras !== undefined ? this.s(this.rampas[z.tras].s + this.rampas[z.tras].l + (z.x || 0)) : e(z.en), l: z.l || 14 }));
    this.fijos = (def.fijos || []).map(z => ({ s: this.s(e(z.en) + (z.x || 0)), d: z.d, r: z.r || 1.2, tipo: z.tipo }));
    this.moviles = (def.moviles || []).map((z, i) => ({ r: 1.5, per: 5, fase: 0, ...z, s: this.s(e(z.en) + (z.x || 0)), i }));
    this.hielo = tramo(def.hielo); this.libre = tramo(def.libre); this.bandas = tramo(def.bandas); this.tuneles = tramo(def.tuneles); this.puentes = tramo(def.puentes);
    // línea que siguen los bots: por dentro en las curvas y abriéndose antes de entrar
    const N = this.N; let li = Array.from({ length: N }, (_, i) => { const k = this.k[i], a = Math.abs(k) > .006 ? lim(k * 34, -.62, .62) : 0; const an = this.k[(i + 38) % N]; return (a || (Math.abs(an) > .012 ? -lim(an * 18, -.4, .4) : 0)) * this.w[i]; });
    for (let r = 0; r < 90; r++) li = li.map((x, i) => (li[mod(i - 1, N)] + 2 * x + li[(i + 1) % N]) / 4); this.linea = Float32Array.from(li);
  }
  s(x) { return mod(x, this.L); }
  dif(a, b) { return mod(b - a + this.L / 2, this.L) - this.L / 2; }
  lee(A, s) { const x = mod(s, this.L) / this.ds, i = Math.floor(x) % this.N, j = (i + 1) % this.N; return mez(A[i], A[j], x - Math.floor(x)); }
  an(s) { return this.lee(this.w, s); }
  cur(s) { return this.lee(this.k, s); }
  dentro(z, s, x = 0) { return mod(s - z.de + x, this.L) <= mod(z.a - z.de, this.L) + 2 * x; }
  es(L, s, x) { for (const z of L) if (this.dentro(z, s, x)) return z; return null; }
  /** marco en s: centro, avance, derecha y arriba */
  marco(s, o = {}) {
    const x = mod(s, this.L) / this.ds, i = Math.floor(x) % this.N, j = (i + 1) % this.N, t = x - Math.floor(x);
    for (const [n, A] of [['c', this.C], ['t', this.T], ['r', this.R], ['u', this.U]]) { const q = o[n] || (o[n] = [0, 0, 0]); for (let k = 0; k < 3; k++) q[k] = mez(A[i * 3 + k], A[j * 3 + k], t); if (n !== 'c') { const l = Math.hypot(q[0], q[1], q[2]); q[0] /= l; q[1] /= l; q[2] /= l; } }
    return o;
  }
  punto(s, d, h, o) { const m = this.marco(s, o); return [m.c[0] + m.r[0] * d + m.u[0] * h, m.c[1] + m.r[1] * d + m.u[1] * h, m.c[2] + m.r[2] * d + m.u[2] * h]; }
  /** altura del piso sobre la línea central (rampas); -99 si ahí no hay piso */
  piso(s, d) {
    for (const g of this.huecos) if (mod(s - g.s, this.L) < g.l) return -99;
    if (Math.abs(d) > this.an(s) + this.m && this.es(this.libre, s)) return -99;
    for (const r of this.rampas) { const x = mod(s - r.s, this.L); if (x < r.l && Math.abs(d - r.d) < r.w) { const t = x / r.l; return r.h * t * t * (1.6 - .6 * t); } }
    return 0;
  }
  pend(s, d) { const a = this.piso(s - .4, d), b = this.piso(s + .4, d); return a < -9 || b < -9 || Math.abs(b - a) > 1 ? 0 : (b - a) / .8; }
  /** dónde está cada obstáculo que se mueve; el tiempo es el de la carrera, igual para todos */
  movil(z, t) {
    const f = mod(t / z.per + z.fase, 1);
    if (z.tipo === 'prensa') { const h = f < .5 ? 4.6 : f < .56 ? 4.6 * (1 - (f - .5) / .06) : f < .74 ? 0 : 4.6 * paso(.74, 1, f); return { s: z.s, d: z.d, h, mata: h < 1.5, aviso: f > .3 && f < .56 }; }
    if (z.tipo === 'bola') { const w = this.an(z.s) + 1; return { s: this.s(z.s + 8 * Math.sin(f * DOS)), d: (f < .5 ? mez(-w, w, f * 2) : mez(w, -w, f * 2 - 1)), h: 0, mata: true }; }
    if (z.tipo === 'cangrejo') { const w = z.am || this.an(z.s) * .7; return { s: z.s, d: (z.d || 0) + Math.sin(f * DOS) * w, h: 0, mata: true, dir: Math.cos(f * DOS) }; }
    if (z.tipo === 'asteroide') { const a = f * DOS; return { s: this.s(z.s + Math.cos(a) * 9), d: Math.sin(a) * (z.am || this.an(z.s) * .75), h: .4, mata: true }; }
    return { s: z.s, d: z.d || 0, h: 0, mata: true };
  }
  salida(i) { return { s: this.s(-7 - i * 4.4), d: (i % 2 ? 1 : -1) * 3.4 }; }
}

const p = (x, y, z, o) => ({ p: [x, y, z], ...o });
const U = (x, y, z) => ({ up: [x, y, z] });
export const DEFS = [
  { id: 'nieve', nombre: 'Plaza Nevada', lema: 'Iglús, hielo y un salto de esquí', nivel: 1, w: 9, m: 4.5, semilla: 11, musica: 'nieve',
    puntos: [p(-55, 0, 0, { w: 10.5 }), p(0, 0, 0, { w: 10.5 }), p(58, 0, 2), p(106, 2, 24), p(126, 6, 70), p(104, 11, 112), p(62, 15, 112), p(24, 19, 92), p(-14, 22, 96), p(-36, 25, 130), p(-20, 27, 170), p(24, 28, 188), p(76, 28, 184), p(128, 23, 186), p(172, 14, 172), p(196, 8, 134), p(192, 3, 92), p(196, 0, 46), p(208, -2, 0, { w: 12 }), p(184, -2, -46, { w: 13 }), p(130, -2, -66, { w: 13 }), p(74, -2, -60, { w: 11 }), p(22, -1, -78), p(-32, 0, -98), p(-84, 0, -90), p(-116, 0, -50), p(-100, 0, -10)],
    cajas: [{ en: 3.5, n: 4 }, { en: 8.3, n: 4 }, { en: 15.5, n: 4 }, { en: 21.6, n: 5 }], monedas: [{ en: 1.6, n: 5, d: -4 }, { en: 5.2, n: 5, d: 3 }, { en: 11.3, n: 5 }, { en: 16.4, n: 5, d: -3 }, { en: 19.4, n: 6, d: 5 }, { en: 23.4, n: 5, d: -3, g: 1 }],
    turbos: [{ en: 6.6, d: 3 }, { en: 11.9, d: 0, w: 3.4 }, { en: 17.2, d: -4 }, { en: 24.6, d: 5 }], rampas: [{ en: 12.7, l: 15, h: 3.2 }, { en: 22.4, l: 9, h: 1.5, d: -3, w: 3.2 }],
    hielo: [{ de: 17.7, a: 21.2 }], tuneles: [{ de: 9.2, a: 10.7 }], fijos: [{ en: 20.1, d: -3.5, r: 1.5, tipo: 'muneco' }, { en: 20.7, d: 4, r: 1.5, tipo: 'muneco' }, { en: 22.9, d: 4.5, r: 1.5, tipo: 'muneco' }],
    moviles: [{ tipo: 'bola', en: 7.4, r: 1.9, per: 7 }, { tipo: 'bola', en: 14.6, r: 1.9, per: 6, fase: .4 }] },

  { id: 'fabrica', nombre: 'Fábrica de Robots', lema: 'Prensas, cintas y curvas cerradas', nivel: 2, w: 8, m: 2.6, semilla: 23, musica: 'fabrica', peralte: 5,
    puntos: [p(-60, 0, 0, { w: 9.5 }), p(-10, 0, 0, { w: 9.5 }), p(44, 0, 0), p(92, 0, 4), p(118, 0, 34), p(100, 2, 66), p(56, 5, 72), p(12, 8, 66), p(-14, 11, 88), p(0, 14, 122), p(46, 16, 130), p(98, 17, 122), p(142, 17, 128), p(170, 16, 98), p(168, 15, 52), p(166, 14, 6), p(148, 13, -36), p(106, 12, -50), p(60, 11, -40), p(26, 11, -8), p(10, 10.5, 30), p(-26, 9, 46), p(-66, 6, 34), p(-104, 3, 40), p(-126, 1, 14), p(-104, 0, -6)],
    cajas: [{ en: 2.6, n: 4 }, { en: 7.4, n: 3 }, { en: 13.5, n: 4 }, { en: 20.4, n: 4 }], monedas: [{ en: 1.4, n: 5, d: 3 }, { en: 5.6, n: 5, d: 3 }, { en: 10.4, n: 5, d: -3 }, { en: 14.6, n: 6 }, { en: 17.6, n: 5, d: -2 }, { en: 22.3, n: 5, d: 2 }],
    turbos: [{ en: 3.2, d: -4 }, { en: 11, d: 0, w: 3 }, { en: 15.6, d: 3 }, { en: 21.5, d: -3 }], rampas: [{ en: 11.4, l: 11, h: 2.2 }], huecos: [{ tras: 0, l: 15 }],
    bandas: [{ de: 5.9, a: 7.2, v: 5 }, { de: 14.1, a: 15.3, v: 6 }, { de: 17.6, a: 18.4, v: -4.5 }],
    moviles: [{ tipo: 'prensa', en: 6.2, d: -3.8, r: 3, per: 3.6 }, { tipo: 'prensa', en: 6.7, d: 3.8, r: 3, per: 3.6, fase: .5 }, { tipo: 'prensa', en: 14.4, d: 3.8, r: 3, per: 3.2, fase: .2 }, { tipo: 'prensa', en: 14.95, d: -3.8, r: 3, per: 3.2, fase: .7 }, { tipo: 'prensa', en: 22.6, d: 0, r: 3, per: 4 }] },

  { id: 'isla', nombre: 'Isla Cristal', lema: 'Playa, cueva de cristales y puente roto', nivel: 2, w: 9, m: 4.5, semilla: 37, musica: 'isla',
    puntos: [p(-60, 2.5, 100, { w: 10 }), p(-8, 2.5, 106, { w: 10 }), p(44, 2.5, 100), p(92, 3, 78), p(122, 4, 40), p(118, 6, -4), p(84, 9, -26), p(46, 13, -12), p(24, 17, 20), p(-14, 20, 34), p(-46, 21, 10), p(-40, 20, -32), p(-4, 18, -56), p(40, 16, -74), p(86, 14, -84), p(132, 12, -78), p(170, 9, -100), p(172, 6, -142), p(132, 4, -164), p(82, 3, -156), p(34, 2.5, -138), p(-16, 2.5, -132), p(-64, 2.5, -120), p(-100, 3, -86), p(-116, 3, -40), p(-104, 3, 6), p(-124, 2.5, 50), p(-104, 2.5, 90)],
    cajas: [{ en: 2.4, n: 4 }, { en: 8.5, n: 4 }, { en: 15.3, n: 4 }, { en: 21.6, n: 5 }, { en: 25.4, n: 3 }], monedas: [{ en: 1.2, n: 5, d: 4 }, { en: 4.4, n: 5, d: 3 }, { en: 9.4, n: 5, d: -3 }, { en: 13.75, n: 5, h: 2.6 }, { en: 17.4, n: 5, d: 3 }, { en: 20.5, n: 6, d: -5 }, { en: 24.4, n: 5, d: 2 }],
    turbos: [{ en: 3.3, d: 5 }, { en: 7.3, d: -4 }, { en: 13.05, d: 0, w: 3.4 }, { en: 18.8, d: 4 }, { en: 23.4, d: -4 }], rampas: [{ en: 13.35, l: 12, h: 2.4 }], huecos: [{ tras: 0, l: 17 }],
    tuneles: [{ de: 9.6, a: 11.7 }], puentes: [{ de: 12.6, a: 15.6 }], fijos: [{ en: 21, d: 0, r: 1.5, tipo: 'palma' }, { en: 26.4, d: -1, r: 1.5, tipo: 'cristal' }, { en: 10.4, d: 0, r: 1.6, tipo: 'cristal' }],
    moviles: [{ tipo: 'cangrejo', en: 1.9, r: 1.6, per: 6 }, { tipo: 'cangrejo', en: 19.6, r: 1.6, per: 5, fase: .3 }, { tipo: 'cangrejo', en: 22.4, r: 1.6, per: 5.5, fase: .6 }] },

  { id: 'saturno', nombre: 'Anillos de Saturno', lema: 'Un rizo de cabeza y asteroides', nivel: 3, w: 9, m: 2.2, semilla: 53, musica: 'saturno',
    puntos: [p(-70, 0, 0, { w: 10.5 }), p(-15, 0, 0, { w: 10.5 }), p(40, 0, 0), p(90, 0, 0), // recta de salida
      p(124, 7, 2, U(-.42, .9, 0)), p(146, 32, 6, U(-1, 0, 0)), p(122, 57, 11, U(0, -1, 0)), p(98, 32, 17, U(1, 0, 0)), p(122, 7, 23, U(.42, .9, 0)), // rizo
      p(160, 0, 27), p(214, -2, 38), p(254, 0, 80), p(250, 5, 134), p(206, 10, 164), p(152, 15, 160), // curva larga
      p(100, 20, 150, U(0, .75, .66)), p(50, 26, 152, U(0, 0, 1)), p(0, 30, 156, U(0, -.75, .66)), p(-48, 30, 160, U(0, -.75, -.66)), p(-96, 26, 156, U(0, 0, -1)), p(-144, 20, 148, U(0, .75, -.66)), // sacacorchos
      p(-190, 14, 128), p(-206, 9, 84), p(-176, 5, 50), p(-186, 2, 14), p(-160, 0, -14), p(-118, 0, -6)],
    cajas: [{ en: 2.5, n: 4 }, { en: 10.4, n: 5 }, { en: 14.5, n: 4 }, { en: 21.4, n: 4 }, { en: 23.2, n: 3 }], monedas: [{ en: 1.5, n: 5, d: -4 }, { en: 5.4, n: 6 }, { en: 11.6, n: 6, d: 4 }, { en: 13.2, n: 5, h: 2.4 }, { en: 17, n: 8, d: -3, g: .8 }, { en: 22.3, n: 5, d: -3 }],
    turbos: [{ en: 3.05, d: 0, w: 4 }, { en: 9.4, d: 0, w: 3 }, { en: 12.6, d: 3 }, { en: 15.2, d: 0, w: 3 }, { en: 20.2, d: -3 }, { en: 24.7, d: 3 }], rampas: [{ en: 13.05, l: 11, h: 2.2 }], huecos: [{ tras: 0, l: 16 }],
    libre: [{ de: 9.8, a: 12.4 }, { de: 21.1, a: 24.2 }], moviles: [{ tipo: 'asteroide', en: 11.1, r: 1.9, per: 7 }, { tipo: 'asteroide', en: 17.6, r: 1.9, per: 6, fase: .5 }, { tipo: 'asteroide', en: 22, r: 1.9, per: 6.5 }] }
];
const hechas = new Map();
export function pista(id) { if (!hechas.has(id)) hechas.set(id, new Pista(DEFS.find(d => d.id === id) || DEFS[0])); return hechas.get(id); }
export { azar };
