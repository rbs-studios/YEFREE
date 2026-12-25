// Perihelio · planificador de viajes: calcula solo las maniobras para ir a una luna, a otro planeta, volver, frenar al llegar y encontrarse con otra nave
import { V, limita, TAU } from './base.js';
import { relativa, posRel, absoluta, latlon, orientacion, velGiro, POR } from './cuerpos.js';
import { Q } from './base.js';
import { propaga, elementos, tramos, lambert, ventanas, afina, acercamiento, vCirc } from './orbita.js';
import { aNodo, aVector, marco } from './piloto.js';
const DIA = 86400;
export const rpMeta = (c, regreso) => c.r + (c.atm && !c.atm.gas ? (regreso ? (c.id === 'tierra' ? 50e3 : c.atm.alto * .3) : c.atm.alto * 1.3) : c.atm ? c.atm.alto + 2e6 : Math.max(c.r * .06, Math.min(60e3, c.r * .5)));

// mejora local por tanteo: f devuelve un costo, x es una lista de números
function tantea(f, x, p, { n = 160, min = 1e-3 } = {}) { let b = f(x), it = 0; p = p.slice(); while (it++ < n) { let ok = false; for (let i = 0; i < x.length; i++) for (const s of [1, -1]) { const y = x.slice(); y[i] += s * p[i]; const c = f(y); if (c < b) { b = c; x = y; ok = true; p[i] *= 1.35; break; } } if (!ok) { p = p.map(v => v * .5); if (p.every((v, i) => v < min)) break; } } return { x, c: b }; }

// qué tan cerca pasa del destino después de una maniobra
function llegada(c, r, v, t, dest, tope) { const L = tramos(c, r, v, t, { max: 4, tope }); const g = L.find(g => g.c === dest); if (g) return { g, rp: g.o.rp, L }; const h = L.find(g => g.c === dest.padre) || L[L.length - 1]; if (h.c === dest.padre) { const a = acercamiento(h, tt => posRel(dest, tt), tope); return { d: a.d, t: a.t, L }; } return { d: 1e15, L }; }
function costoLlegada(q, meta) { return q.g ? Math.abs(q.rp - meta) / 1e3 : 1e6 + (q.d || 1e15) / 1e3; }

const estado = (n, t) => { const s = propaga(n.r, n.v, t - n.tt, n.c.mu); return s; };
const base = (m, n) => { if (n.estado !== 'fija') m.sincroniza(n); n.tt = m.t; return n; };

// ───── ir a un satélite del mismo cuerpo (de la Tierra a la Luna, de Júpiter a Europa…) ─────
export function aLuna(m, n, d, { dias = 28 } = {}) {
  base(m, n); const c = n.c, o = elementos(n.r, n.v, c.mu); if (o.e >= 1) return null; const T = o.T, H = Math.PI * Math.sqrt(Math.pow(o.a + d.orb.a, 3) / 8 / c.mu), h = o.h; let mejor = null; const dur = Math.min(dias * DIA, Math.max(d.orb.T * 1.02, T * 1.5)), cubos = o.e > .4 ? 0 : Math.min(150, Math.ceil(dur / Math.max(T, dur / 130)));
  if (o.e > .4) { // órbita muy alargada: se sale desde cerca del punto más alto, donde cambiar de rumbo cuesta poco
    let alto = tiempoAlPe(o) + T / 2; if (alto > T) alto -= T; for (let k = -6; k <= 6; k++) { const dt = alto + k * T * .022; if (dt < 180) continue; const t = m.t + dt, s = propaga(n.r, n.v, dt, c.mu); for (let i = 0; i < 240; i++) { const tof = T * (.16 + i / 240), q = relativa(d, t + tof), l = lambert(s.p, q.p, tof, c.mu, !(V.punto(V.cruz(s.p, q.p), h) > 0)); if (!l) continue; const dv = V.dist(l.v1, s.v), va = V.dist(l.v2, q.v), cst = dv + va + (t + tof - m.t) / DIA * 3; if (!mejor || cst < mejor.cst) mejor = { cst, t, tof, dv, va }; } }
  }
  for (let k = 0; k < cubos; k++) {
    const tb = m.t + 120 + dur * k / cubos; for (const f of [.62, .74, .86, .97]) {
      const tof = H * f, q = posRel(d, tb + tof), qp = V.menos(q, V.por(h, V.punto(q, h))); if (V.largo(qp) < 1) continue; const nuq = Math.atan2(V.punto(qp, o.Q), V.punto(qp, o.P));
      for (const g of [2.55, 2.85, 3.1, 3.35, 3.65]) { // cuánto antes del punto opuesto se enciende
        const nu = nuq - g, dt = espera(o, nu, tb - m.t), t = m.t + dt, s = propaga(n.r, n.v, dt, c.mu), q2 = posRel(d, t + tof), hh = V.punto(V.cruz(s.p, q2), h) > 0, l = lambert(s.p, q2, tof, c.mu, !hh); if (!l) continue; const dv = V.dist(l.v1, s.v), va = V.dist(l.v2, relativa(d, t + tof).v), cst = dv + va * .35 + (t - m.t) / DIA * 14; if (!mejor || cst < mejor.cst) mejor = { cst, t, tof, dv, va, g };
      }
    }
  }
  if (!mejor) return null; const meta = rpMeta(d);
  // afina salida y duración hacia el centro, luego corre la mira para pasar a la altura pedida
  const sol = (t, tof, b, a) => { const s = propaga(n.r, n.v, t - m.t, c.mu), q = relativa(d, t + tof), l0 = lambert(s.p, q.p, tof, c.mu, !(V.punto(V.cruz(s.p, q.p), h) > 0)); if (!l0) return null; const vi = V.menos(l0.v2, q.v), e1 = V.norma(V.cruz(d.orb.h, vi)), e2 = V.norma(V.cruz(vi, e1)), p2 = V.mas(q.p, V.mas(V.por(e1, b * Math.cos(a)), V.por(e2, b * Math.sin(a)))), l = lambert(s.p, p2, tof, c.mu, !(V.punto(V.cruz(s.p, p2), h) > 0)); return l && { s, l, vi, dv: V.menos(l.v1, s.v), va: V.dist(l.v2, q.v) }; };
  const z = tantea(x => { const q = sol(x[0], x[1], 0, 0); return q ? V.largo(q.dv) + q.va * (o.e > .4 ? 1 : .35) : 1e9; }, [mejor.t, mejor.tof], o.e > .4 ? [T * .006, T * .002] : [T * .02, H * .03], { n: 60, min: 1 }), [t, tof] = z.x; let q0 = sol(t, tof, 0, 0); if (!q0) return null; const vi = V.largo(q0.vi); let b = meta * Math.sqrt(1 + 2 * d.mu / (meta * vi * vi)), res = null;
  for (const lado of [0, Math.PI]) { let bb = b, r = null; for (let i = 0; i < 14; i++) { const q = sol(t, tof, bb, lado); if (!q) break; const ll = llegada(c, q.s.p, V.mas(q.s.v, q.dv), t, d, tof * 1.6), cost = costoLlegada(ll, meta); if (!r || cost < r.cost) r = { q, ll, cost, bb }; if (!ll.g) { bb *= .7; continue; } if (Math.abs(ll.rp - meta) < 500) break; bb = Math.max(0, bb * limita(meta / Math.max(ll.rp, meta * .1), .4, 2)); } if (r && (!res || r.cost < res.cost - 20)) res = r; }
  if (!res) return null; let dv = aNodo(res.q.s.p, res.q.s.v, res.q.dv); if (res.cost > 5) { const z2 = tantea(x => costoLlegada(llegada(c, res.q.s.p, V.mas(res.q.s.v, aVector(res.q.s.p, res.q.s.v, x)), t, d, tof * 1.6), meta) + Math.max(0, V.largo(x) - V.largo(dv) - 30), dv, [4, 4, 4], { n: 120, min: .001 }); dv = z2.x; }
  return { nodo: { t, dv }, dv: V.largo(dv), llega: t + tof, va: res.q.va, dest: d };
}
function espera(o, nu, min) { const E = v => { const x = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(v / 2), Math.sqrt(1 + o.e) * Math.cos(v / 2)); return x - o.e * Math.sin(x); }; const w = TAU / o.T; let d = (E(nu) - E(o.nu)) % TAU; if (d < 0) d += TAU; d /= w; while (d < min) d += o.T * Math.max(1, Math.floor((min - d) / o.T)); return d; }

// velocidad que hace falta en r para salir con velocidad sobrante vi (vector)
function escapa(r, vi, mu) { const R = V.largo(r), s = V.largo(vi), sh = V.por(vi, 1 / s), rh = V.por(r, 1 / R), co = V.punto(rh, sh), d = 1 + co; if (d < 1e-4) return null; const D = Math.sqrt(mu / (R * d) + s * s / 4); return V.mas(V.por(sh, D + s / 2), V.por(rh, D - s / 2)); }

// la salida más conveniente: pesa el costo y también lo que hay que esperar
export function mejorVentana(c, d, t0, opc = {}) { const W = ventanas(c, d, t0, opc).map((w, i, L) => [w, (L[i - 1]?.c ?? 1e9) >= w.c && (L[i + 1]?.c ?? 1e9) >= w.c]).filter(x => x[1]).map(x => afina(c, d, x[0], t0)); if (!W.length) return null; const k = w => w.c + (w.t - t0) / DIA * .6; return W.reduce((a, b) => k(b) < k(a) ? b : a); }

// ───── ir a otro planeta desde la órbita del planeta actual ─────
export function aPlaneta(m, n, d, opc = {}) {
  base(m, n); const c = n.c, S = c.padre; if (!S || d.padre !== S) return null; const o = elementos(n.r, n.v, c.mu); if (o.e >= 1) return null; let w = opc.ventana; if (!w || w.t < m.t + 1200) w = mejorVentana(c, d, m.t + 3600, opc); if (!w) return null; const vi = V.menos(w.v1, relativa(c, w.t).v); let mejor = null; const t0 = Math.max(m.t + 60, w.t - o.T / 2);
  const f = t => { const s = estado(n, t), v = escapa(s.p, vi, c.mu); if (!v) return null; const dv = V.menos(v, s.v), e = elementos(s.p, v, c.mu); return { t, dv: aNodo(s.p, s.v, dv), m: V.largo(dv) + (e.rp < c.r + 1e4 && !(e.nu > 0) ? 1e5 : 0) }; }; for (let i = 0; i < 360; i++) { const q = f(t0 + o.T * i / 360); if (q && (!mejor || q.m < mejor.m)) mejor = q; } if (!mejor) return null; let p = o.T / 360; for (let k = 0; k < 20; k++) { for (const s of [-1, 1]) { const q = f(mejor.t + s * p); if (q && q.t > m.t + 30 && q.m < mejor.m) mejor = q; } p *= .6; }
  return { nodo: { t: mejor.t, dv: mejor.dv }, dv: mejor.m, llega: w.t + w.d, va: w.e, dest: d, ventana: w, vi };
}

// ───── corrección en pleno viaje ─────
export function corrige(m, n, d, llega, { meta = null, pronto = 900 } = {}) {
  base(m, n); const L = tramos(n.c, n.r, n.v, m.t, { max: 4 }), ya = L.find(g => g.c === d), P = d.padre; meta = meta || rpMeta(d); if (ya && ya !== L[0] && Math.abs(ya.o.rp - meta) < Math.max(3000, meta * .02)) return { nada: true, rp: ya.o.rp, llega: ya.t0 }; const g = L.find(g => g.c === P); if (!g) return null; const t0 = Math.max(m.t + pronto, g.t0 + (g.t0 > m.t ? 6 * 3600 : 0));
  let ta = ya ? ya.t0 + Math.max(0, tiempoAlPe(ya.o)) : llega && llega > t0 + DIA * .05 ? llega : acercamiento(g, tt => posRel(d, tt)).t; if (ta - t0 < 600) return null; const h = d.orb.h;
  // resuelve el viaje desde un punto de la trayectoria actual; b desvía la mira para no chocar
  const sol = (s, t, tof, b, lado) => { const q = relativa(d, t + tof), r2 = q.p, larg = !(V.punto(V.cruz(s.p, r2), g.o.h) > 0), l0 = lambert(s.p, r2, tof, P.mu, larg); if (!l0) return null; const vi = V.menos(l0.v2, q.v), l = b ? lambert(s.p, V.mas(r2, V.por(V.norma(V.cruz(h, vi)), b * lado)), tof, P.mu, larg) : l0; return l && { dv: V.menos(l.v1, s.v), vi: V.largo(vi) }; };
  // corregir enseguida no siempre es lo más barato: cuando el destino queda casi enfrente conviene esperar
  let mejor = null; for (const f of [0, .02, .05, .1, .17, .26, .37, .5, .62]) { const t = t0 + (ta - t0) * f; if (isFinite(g.t1) && t > g.t1 - 60) break; const s = propaga(g.r, g.v, t - g.t0, P.mu), H = ta - t; for (let i = 0; i <= 16; i++) { const tof = H * (.86 + .3 * i / 16), q = sol(s, t, tof, 0, 1); if (!q) continue; const c = V.largo(q.dv) * (1 + f * .3) + q.vi * .1 + f * 3; if (!mejor || c < mejor.c) mejor = { c, t, s, tof, vi: q.vi, f }; } } if (!mejor) return null;
  const { t, s, f } = mejor, H = ta - t; { const z = tantea(x => { const q = sol(s, t, x[0], 0, 1); return q ? V.largo(q.dv) * (1 + f * .3) + q.vi * .1 : 1e9; }, [mejor.tof], [H * .012], { n: 60, min: 5 }); mejor.tof = z.x[0]; }
  let res = null; for (const lado of [1, -1]) { let b = meta * Math.sqrt(1 + 2 * d.mu / (meta * mejor.vi * mejor.vi)), r = null; for (let i = 0; i < 16; i++) { const q = sol(s, t, mejor.tof, b, lado); if (!q) break; const ll = llegada(P, s.p, V.mas(s.v, q.dv), t, d, mejor.tof * 1.5), co = costoLlegada(ll, meta); if (!r || co < r.co) r = { q, co, ll }; if (!ll.g) { b *= .7; continue; } if (Math.abs(ll.rp - meta) < 400) break; b = Math.max(0, b * limita(meta / Math.max(ll.rp, meta * .1), .35, 2.2)); } if (r) { r.k = Math.min(r.co, 1e5) + V.largo(r.q.dv) * .5 + (d.tipo === 'gaseoso' && r.ll.g && V.punto(r.ll.g.o.h, d.ejeY) < 0 ? 9e4 : 0); if (!res || r.k < res.k) res = r; } }
  if (!res) return null; let dv = aNodo(s.p, s.v, res.q.dv); if (res.co > 4) dv = tantea(x => costoLlegada(llegada(P, s.p, V.mas(s.v, aVector(s.p, s.v, x)), t, d, mejor.tof * 1.5), meta), dv, [1, 1, 1], { n: 110, min: 1e-5 }).x; return { nodo: { t, dv }, dv: V.largo(dv), llega: t + mejor.tof, va: mejor.vi, dest: d };
}
const tiempoAlPe = o => { if (o.e < 1) { const E = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(o.nu / 2), Math.sqrt(1 + o.e) * Math.cos(o.nu / 2)), M = E - o.e * Math.sin(E); return ((-M % TAU) + TAU) % TAU / (TAU / o.T); } const F = 2 * Math.atanh(limita(Math.sqrt((o.e - 1) / (o.e + 1)) * Math.tan(o.nu / 2), -.99999999, .99999999)); return -(o.e * Math.sinh(F) - F) / Math.sqrt(o.mu / Math.pow(-o.a, 3)); };

// ───── frenar al llegar: órbita alrededor del cuerpo de turno (o del próximo) ─────
export function captura(m, n, ex = 0) {
  base(m, n); const L = tramos(n.c, n.r, n.v, m.t, { max: 4 }); let g = L[0]; if (g.o.e < 1 && g.fin !== 'sale') { const s = L.find((x, i) => i > 0 && x.c.tipo !== 'estrella' && x.c.padre === g.c); if (s) g = s; } else if (g.o.asc && L[1] && g.o.e >= 1) { const s = L.find((x, i) => i > 0 && (x.o.e >= 1 || x.fin === 'sale') && x.c.tipo !== 'estrella'); if (s) g = s; else return null; } const o = g.o; if (o.rp < g.c.r) return { choque: true, c: g.c }; const dt = tiempoAlPe(o), t = g.t0 + Math.max(0, dt); if (t < m.t) return null; const s = propaga(g.r, g.v, t - g.t0, g.c.mu), R = V.largo(s.p), v = Math.sqrt(g.c.mu * (1 + ex) / R), dv = v - V.largo(s.v); return { nodo: { t, dv: [dv, 0, 0] }, dv: Math.abs(dv), c: g.c, h: R - g.c.r };
}
export function redondea(m, n, arriba = true) { base(m, n); const o = elementos(n.r, n.v, n.c.mu); if (o.e >= 1) return captura(m, n); const dt = arriba ? (() => { const d = tiempoAlPe(o) + o.T / 2; return d > o.T ? d - o.T : d; })() : tiempoAlPe(o), s = propaga(n.r, n.v, dt, n.c.mu), R = V.largo(s.p), hz = V.norma(V.menos(s.v, V.por(V.norma(s.p), V.punto(s.v, V.norma(s.p))))), dv = V.menos(V.por(hz, vCirc(n.c, R)), s.v); return { nodo: { t: m.t + dt, dv: aNodo(s.p, s.v, dv) }, dv: V.largo(dv) }; }
export function cambiaAltura(m, n, h) { base(m, n); const o = elementos(n.r, n.v, n.c.mu); if (o.e >= 1) return null; const dt = o.e < .01 ? 120 : tiempoAlPe(o), s = propaga(n.r, n.v, dt, n.c.mu), R = V.largo(s.p), a = (R + n.c.r + h) / 2, v = Math.sqrt(n.c.mu * (2 / R - 1 / a)), dv = v - V.largo(s.v); return { nodo: { t: m.t + dt, dv: [dv, 0, 0] }, dv: Math.abs(dv) }; }

// ───── volver del satélite al planeta (de la Luna a la Tierra) o salir hacia la órbita del padre ─────
export function quieto(m, n, dt = 45) { // de estar casi detenida sobre un mundo a quedar en órbita redonda
  base(m, n); const c = n.c, s = propaga(n.r, n.v, dt, c.mu), u = V.norma(s.p), l = V.sin(s.v, u), e = V.cruz(c.ejeY || [0, 1, 0], u), h = V.largo(l) > .25 * vCirc(c, V.largo(s.p)) ? V.norma(l) : V.largo(e) > .05 ? V.norma(e) : V.perp(u), dv = V.menos(V.por(h, vCirc(c, V.largo(s.p))), s.v); return { nodo: { t: m.t + dt, dv: aNodo(s.p, s.v, dv) }, dv: V.largo(dv), c }; }
export function regresa(m, n) {
  base(m, n); const c = n.c, P = c.padre; if (!P || P.tipo === 'estrella') return null; const o = elementos(n.r, n.v, c.mu); if (o.e >= 1) return null; const meta = rpMeta(P, true), T = o.T; let mejor = null;
  const eva = (t, dv) => { const s = estado(n, t), v = V.mas(s.v, aVector(s.p, s.v, dv)), L = tramos(c, s.p, v, t, { max: 2, hijos: false }), g = L[1]; if (!g || g.c !== P) return 1e7; if (g.o.e < 1 && L[0].fin !== 'sale') return 1e7; return Math.abs(g.o.rp - meta) / 1e3 + (V.punto(g.o.h, c.orb.h) < 0 ? 2e4 : 0); };
  const q = relativa(c, m.t + T), ra = V.largo(q.p), va = Math.sqrt(2 * P.mu * meta / (ra * (ra + meta))), vi = V.por(V.norma(q.v), -(V.largo(q.v) - va)); for (let i = 0; i < 180; i++) { const t = m.t + 60 + T * i / 180, s = estado(n, t), v = escapa(s.p, vi, c.mu); if (!v) continue; const dv = V.menos(v, s.v), k = V.largo(dv), e = elementos(s.p, v, c.mu); if (e.rp < c.r + 3000 && e.nu < 0) continue; if (!mejor || k < mejor.k) mejor = { k, t, dv: aNodo(s.p, s.v, dv) }; } if (!mejor) return null;
  const z = tantea(x => eva(x[0], x.slice(1)) + Math.max(0, V.largo(x.slice(1)) - mejor.k - 40), [mejor.t, ...mejor.dv], [T / 300, 5, 5, 5], { n: 300, min: 1e-4 }); return { nodo: { t: z.x[0], dv: z.x.slice(1) }, dv: V.largo(z.x.slice(1)), ok: z.c < 60, dest: P };
}
// bajar el periapsis para entrar en la atmósfera (desde una órbita) o corregirlo en el viaje de vuelta
export function ajustaPe(m, n, rp, t = null) { base(m, n); const g = tramos(n.c, n.r, n.v, m.t, { max: 1 })[0], tt = t ?? m.t + 300, s = estado(n, tt), f = x => { const o = elementos(s.p, V.mas(s.v, aVector(s.p, s.v, [x[0], 0, x[1]])), n.c.mu); return Math.abs(o.rp - rp) / 1e3 + (Math.abs(x[0]) + Math.abs(x[1])) * .02; }, z = tantea(f, [0, 0], [5, 5], { n: 200, min: 1e-3 }); return { nodo: { t: tt, dv: [z.x[0], 0, z.x[1]] }, dv: Math.hypot(...z.x) }; }

// ───── encontrarse con otra nave que orbita lo mismo ─────
export function encuentro(m, n, b) {
  base(m, n); m.sincroniza(b); if (b.c !== n.c || b.estado === 'fija') return null; const c = n.c, r0 = b.r.slice(), v0 = b.v.slice(), t0 = m.t, o = elementos(n.r, n.v, c.mu), ob = elementos(r0, v0, c.mu); if (o.e >= 1 || ob.e >= 1) return null; const T = Math.min(o.T, ob.T), pos = t => propaga(r0, v0, t - t0, c.mu); let mejor = null;
  const sin = 1 / Math.max(1e-9, Math.abs(1 / o.T - 1 / ob.T)), Hz = Math.min(sin * 1.05, T * 60) + T * 2, N = Math.min(1500, Math.ceil(Hz / T * 28)); for (let i = 0; i < N; i++) { const t = m.t + 60 + Hz * i / N, s = estado(n, t); for (const j of [.22, .34, .43, .48, .52, .58, .7]) { const tof = T * j, q = pos(t + tof), l = lambert(s.p, q.p, tof, c.mu, !(V.punto(V.cruz(s.p, q.p), o.h) > 0)); if (!l) continue; const e = elementos(s.p, l.v1, c.mu); if (e.rp < c.r + (c.atm ? c.atm.alto : 5000)) continue; const d1 = V.dist(l.v1, s.v), d2 = V.dist(l.v2, q.v), k = d1 + d2 + (t - m.t) / T * 1.2; if (!mejor || k < mejor.k) mejor = { k, t, tof, d1, d2 }; } } if (!mejor) return null;
  const g = x => { const s = estado(n, x[0]), q = pos(x[0] + x[1]), l = lambert(s.p, q.p, x[1], c.mu, !(V.punto(V.cruz(s.p, q.p), o.h) > 0)); return l ? { s, q, l, k: V.dist(l.v1, s.v) + V.dist(l.v2, q.v) } : null; }, z = tantea(x => x[0] < m.t + 30 ? 1e9 : g(x)?.k ?? 1e9, [mejor.t, mejor.tof], [T / 80, T / 60], { n: 60, min: 1 }), f = g(z.x), t2 = z.x[0] + z.x[1]; return { nodos: [{ t: z.x[0], dv: aNodo(f.s.p, f.s.v, V.menos(f.l.v1, f.s.v)) }, { t: t2, dv: aNodo(f.q.p, f.l.v2, V.menos(f.q.v, f.l.v2)) }], dv: f.k, llega: t2 };
}

// ───── a qué hora despegar para que la órbita quede en el plano del destino ─────
export function horaDespegue(m, c, la, lo, d, vuelo = 700) {
  let S; if (d.padre === c) { const H = Math.PI * Math.sqrt(Math.pow(c.r + 2e5 + d.orb.a, 3) / 8 / c.mu) * .82; S = t => V.norma(posRel(d, t + 5400 + H)); } else if (c.padre && d.padre === c.padre) { const w = mejorVentana(c, d, m.t + 7200); if (!w) return null; const vi = V.norma(V.menos(w.v1, relativa(c, w.t).v)); const f = t => vi; f.t0 = w.t - 1.2 * Math.abs(TAU / c.giro); f.w = w; S = f; } else return null;
  const t0 = Math.max(m.t + 60, S.t0 || 0), D = Math.abs(TAU / c.giro), u0 = latlon(la, lo), sd = Math.asin(limita(V.punto(S(t0 + D / 2), c.ejeY), -1, 1)), inc = Math.max(Math.abs(la), Math.min(Math.abs(sd) + .01, 1.5)), sa = limita(Math.cos(inc) / Math.cos(la), -1, 1); let b = null;
  for (const baja of Math.abs(sa) > .9995 ? [false] : [false, true]) { const az = baja ? Math.PI - Math.asin(sa) : Math.asin(sa), f = t => { const u = Q.gira(orientacion(c, t), u0), e = V.norma(V.cruz(c.ejeY, u)), k = V.cruz(u, e), h = V.cruz(u, V.mas(V.por(e, Math.sin(az)), V.por(k, Math.cos(az)))); return V.punto(h, S(t)); }; let a = f(t0); for (let i = 1; i <= 220; i++) { const t = t0 + D * 1.02 * i / 220, x = f(t); if (a * x < 0) { let p = t0 + D * 1.02 * (i - 1) / 220, q = t; for (let k = 0; k < 40; k++) { const z = (p + q) / 2; if (f(z) * a > 0) p = z; else q = z; } if (!b || b.d > .001 || p < b.t) b = { t: p, d: 0, inc, baja }; break; } if (!b || (b.d > 0 && Math.abs(x) < b.d)) b = { t, d: Math.abs(x), inc, baja }; a = x; } }
  return { t: b.t - vuelo * .35, fuera: Math.asin(limita(b.d, 0, 1)), ventana: S.w, inc: b.inc, baja: b.baja };
}
