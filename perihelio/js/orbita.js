// Perihelio · mecánica orbital: propagación de Kepler con variable universal, elementos, tramos encadenados (cónicas por partes) y problema de Lambert
import { V, TAU, vuelta, limita } from './base.js';
import { relativa, posRel, POR } from './cuerpos.js';

// funciones de Stumpff
function stumpC(z) { if (z > 1e-6) { const s = Math.sqrt(z); return (1 - Math.cos(s)) / z; } if (z < -1e-6) { const s = Math.sqrt(-z); return (Math.cosh(s) - 1) / -z; } return .5 - z / 24 + z * z / 720; }
function stumpS(z) { if (z > 1e-6) { const s = Math.sqrt(z); return (s - Math.sin(s)) / (s * s * s); } if (z < -1e-6) { const s = Math.sqrt(-z); return (Math.sinh(s) - s) / (s * s * s); } return 1 / 6 - z / 120 + z * z / 5040; }

// lleva el estado (r, v) un tiempo dt sobre su cónica
export function propaga(r, v, dt, mu) {
  const r0 = V.largo(r), v2 = V.largo2(v), rv = V.punto(r, v), sm = Math.sqrt(mu), al = 2 / r0 - v2 / mu; if (dt === 0) return { p: V.c(r), v: V.c(v) };
  if (al > 1e-14) { const T = TAU / (sm * Math.pow(al, 1.5)); if (Math.abs(dt) > T) dt = dt % T; }
  let x; // primera estimación
  if (al > 1e-12) x = sm * dt * al; else if (al < -1e-12) { const a = 1 / al, s = Math.sign(dt); x = s * Math.sqrt(-a) * Math.log(Math.max(1e-12, (-2 * mu * al * dt) / (rv + s * Math.sqrt(-mu * a) * (1 - r0 * al)))); if (!isFinite(x)) x = sm * dt / r0; } else x = sm * dt / r0;
  let z = 0, C = .5, S = 1 / 6, rr = r0; const vr = rv / sm;
  // Newton con respaldo por intervalo: la ecuación crece siempre con x
  let lo = dt > 0 ? 0 : -Infinity, hi = dt > 0 ? Infinity : 0; if (al < 0) { const k = 40 / Math.sqrt(-al), c = Math.cbrt(6 * sm * Math.abs(dt)) * 1.01 + Math.abs(rv / sm); x = limita(x, -Math.min(k, c * 4 + sm * Math.abs(dt) / r0), Math.min(k, c * 4 + sm * Math.abs(dt) / r0)); } if (!(x > lo && x < hi)) x = sm * dt / r0;
  for (let i = 0; i < 60; i++) {
    z = al * x * x; C = stumpC(z); S = stumpS(z); const F = vr * x * x * C + (1 - al * r0) * x * x * x * S + r0 * x - sm * dt; rr = vr * x * (1 - z * S) + (1 - al * r0) * x * x * C + r0; if (F > 0) hi = Math.min(hi, x); else lo = Math.max(lo, x);
    let d = F / rr, n = x - d; if (!(n > lo && n < hi)) n = isFinite(lo) && isFinite(hi) ? (lo + hi) / 2 : (isFinite(lo) ? lo * 2 + Math.abs(sm * dt / r0) : hi * 2 - Math.abs(sm * dt / r0)); if (!isFinite(n)) n = isFinite(lo) ? (lo + x) / 2 : x * .5; d = n - x; x = n; if (Math.abs(d) < 1e-9 * Math.max(1, Math.abs(x))) break;
  }
  z = al * x * x; C = stumpC(z); S = stumpS(z); const f = 1 - x * x * C / r0, g = dt - x * x * x * S / sm, p = [f * r[0] + g * v[0], f * r[1] + g * v[1], f * r[2] + g * v[2]], r1 = V.largo(p), fd = sm / (r1 * r0) * x * (z * S - 1), gd = 1 - x * x * C / r1;
  return { p, v: [fd * r[0] + gd * v[0], fd * r[1] + gd * v[1], fd * r[2] + gd * v[2]] };
}

// elementos de la cónica a partir del estado
export function elementos(r, v, mu) {
  const h = V.cruz(r, v), H = V.largo(h), R = V.largo(r), E = V.largo2(v) / 2 - mu / R, a = Math.abs(E) < 1e-12 ? Infinity : -mu / (2 * E), ev = V.menos(V.por(V.cruz(v, h), 1 / mu), V.por(r, 1 / R)), e = V.largo(ev), n = H > 0 ? V.por(h, 1 / H) : [0, 1, 0], P = e > 1e-9 ? V.por(ev, 1 / e) : V.norma(r), Q = V.cruz(n, P), p = H * H / mu, rp = p / (1 + e), ra = e < 1 ? p / (1 - e) : Infinity;
  const nu = Math.atan2(V.punto(r, Q), V.punto(r, P)), i = Math.acos(limita(n[1], -1, 1)); return { a, e, p, h: n, H, P, Q, rp, ra, nu, i, E, mu, T: e < 1 ? TAU * Math.sqrt(a * a * a / mu) : Infinity, asc: V.punto(r, v) > 0 };
}
export const enNu = (o, nu) => { const r = o.p / (1 + o.e * Math.cos(nu)), c = r * Math.cos(nu), s = r * Math.sin(nu); return [o.P[0] * c + o.Q[0] * s, o.P[1] * c + o.Q[1] * s, o.P[2] * c + o.Q[2] * s]; };
// tiempo desde el periapsis hasta la anomalía verdadera nu
export function tiempoDeNu(o, nu) {
  if (o.e < 1) { const E = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(nu / 2), Math.sqrt(1 + o.e) * Math.cos(nu / 2)); return (E - o.e * Math.sin(E)) / Math.sqrt(o.mu / (o.a * o.a * o.a)); }
  const t = Math.sqrt((o.e - 1) / (o.e + 1)) * Math.tan(nu / 2), F = 2 * Math.atanh(limita(t, -1 + 1e-15, 1 - 1e-15)); return (o.e * Math.sinh(F) - F) / Math.sqrt(o.mu / Math.pow(-o.a, 3));
}
// segundos hasta pasar por nu (siguiente vez)
export function hasta(o, nu) { let d = tiempoDeNu(o, nu) - tiempoDeNu(o, o.nu); if (o.e < 1) { d %= o.T; if (d < 0) d += o.T; } return d; }
export const nuDeRadio = (o, r) => o.e < 1e-9 ? 0 : Math.acos(limita((o.p / r - 1) / o.e, -1, 1));

// ───── tramos encadenados ─────
// Un tramo: { c: cuerpo, t0, r, v, o: elementos, t1: fin, fin: 'choque'|'sale'|'entra'|'aire'|null, hijo }
// Busca la entrada a la esfera de influencia de un satélite del cuerpo central
function buscaEntrada(c, hijos, r, v, t0, t1, o, foco) {
  let mejor = null;
  for (const m of hijos) {
    const a = m.orb.a, e = m.orb.e, rmin = a * (1 - e) - m.soi, rmax = a * (1 + e) + m.soi; if (o.rp > rmax || o.ra < rmin) continue;
    // solo se mira mientras la nave está en la franja de distancias donde podría encontrarse con él
    const d = (t, q) => { const s = propaga(r, v, t - t0, c.mu), p = posRel(m, t); if (q) q.s = s; return V.dist(s.p, p); }; const Tn = isFinite(o.T) ? Math.min(o.T, m.orb.T) : m.orb.T; let paso = Math.min(Tn / 60, (t1 - t0) / 24); const vrel = Math.sqrt(2 * c.mu / Math.max(rmin, o.rp, c.r)) + m.orb.a * m.orb.n; paso = Math.max(paso, m.soi / vrel * .5); let t = t0, da = d(t), n = 0; if (da < m.soi) { // ya está dentro: es una salida reciente, se espera a que se aleje
      while (da < m.soi * 1.0001 && t < t1 && n++ < 400) { t += Math.max(1, m.soi / vrel * .2); da = d(t); } if (n > 398) continue; }
    n = 0;
    while (t < t1 && n++ < 900) {
      // avance seguro: no puede cruzar la esfera antes de recorrer la distancia que falta
      const falta = Math.max(0, da - m.soi), seg = Math.max(falta / vrel, m.soi / vrel * .04), t2 = Math.min(t1, t + Math.max(seg, .5)); const db = d(t2);
      if (db < m.soi) { let A = t, B = t2; for (let i = 0; i < 60; i++) { const M = (A + B) / 2; if (d(M) < m.soi) B = M; else A = M; if (B - A < 1e-3) break; } if (!mejor || B < mejor.t) mejor = { t: B, m }; break; }
      t = t2; da = db; if (mejor && t > mejor.t) break;
    }
  }
  return mejor;
}
const PISO = c => c.r + (c.atm && !c.atm.gas ? 0 : 0);
export function tramos(c, r, v, t0, { max = 5, tope = 0, hijos = true } = {}) {
  const L = [];
  for (let k = 0; k < max; k++) {
    const o = elementos(r, v, c.mu), g = { c, t0, r, v, o, t1: Infinity, fin: null }; L.push(g);
    const R = V.largo(r), rs = PISO(c); let t1 = Infinity, fin = null;
    // choque con el suelo (radio medio)
    if (o.rp < rs && R > rs) { const nu = -nuDeRadio(o, rs), q = hasta(o, nu); if (q >= 0 && (o.e < 1 || o.nu < nu)) { t1 = t0 + q; fin = 'choque'; } }
    // salida de la esfera de influencia
    if (c.soi < 1e14 && o.ra > c.soi) { const nu = nuDeRadio(o, c.soi), q = hasta(o, nu); if (q >= 0 && t0 + q < t1 && R < c.soi * 1.001) { t1 = t0 + q; fin = 'sale'; } }
    let lim = t1; if (!isFinite(lim)) lim = t0 + (isFinite(o.T) ? o.T * (k ? 1 : 1.02) : 0); if (tope) lim = Math.min(lim, t0 + tope);
    if (hijos && c.hijos.length) { const h = c.hijos.filter(m => m.tipo !== 'cometa' || m.r > 1e6), e = buscaEntrada(c, h, r, v, t0, lim, o); if (e && e.t < t1) { t1 = e.t; fin = 'entra'; g.hijo = e.m; } }
    g.t1 = t1; g.fin = fin; if (!fin || fin === 'choque') break;
    const s = propaga(r, v, t1 - t0, c.mu);
    if (fin === 'sale') { if (!c.padre) break; const q = relativa(c, t1); r = V.mas(s.p, q.p); v = V.mas(s.v, q.v); c = c.padre; } else { const q = relativa(g.hijo, t1); r = V.menos(s.p, q.p); v = V.menos(s.v, q.v); c = g.hijo; }
    t0 = t1;
  }
  return L;
}
// menor distancia entre la trayectoria (un tramo) y un cuerpo o nave que orbita lo mismo
export function acercamiento(g, otra, dur) {
  const T = Math.min(g.t1 - g.t0, dur || (isFinite(g.o.T) ? g.o.T : 1e9)), f = t => V.dist(propaga(g.r, g.v, t, g.c.mu).p, otra(g.t0 + t)); let b = Infinity, tb = 0; const N = 160; for (let i = 0; i <= N; i++) { const t = T * i / N, d = f(t); if (d < b) { b = d; tb = t; } }
  let a = Math.max(0, tb - T / N), c = Math.min(T, tb + T / N); for (let i = 0; i < 50; i++) { const m1 = a + (c - a) * .382, m2 = a + (c - a) * .618; if (f(m1) < f(m2)) c = m2; else a = m1; } const t = (a + c) / 2; return { t: g.t0 + t, d: f(t) };
}

// ───── Lambert (Izzo simplificado con variable universal y bisección) ─────
export function lambert(r1, r2, dt, mu, largo = false, h = null) {
  const R1 = V.largo(r1), R2 = V.largo(r2); let cs = limita(V.punto(r1, r2) / (R1 * R2), -1, 1), dn = Math.acos(cs); if (largo) dn = TAU - dn; const A = Math.sin(dn) * Math.sqrt(R1 * R2 / (1 - cs)); if (Math.abs(A) < 1e-3) return null;
  let lo = -4 * Math.PI * Math.PI, hi = 4 * Math.PI * Math.PI, z = 0, y = 0, C, S;
  for (let i = 0; i < 90; i++) { z = (lo + hi) / 2; C = stumpC(z); S = stumpS(z); y = R1 + R2 + A * (z * S - 1) / Math.sqrt(C); if (A > 0 && y < 0) { lo = z; continue; } const x = Math.sqrt(y / C), t = (x * x * x * S + A * Math.sqrt(y)) / Math.sqrt(mu); if (t <= dt) lo = z; else hi = z; if (hi - lo < 1e-12) break; }
  const f = 1 - y / R1, g = A * Math.sqrt(y / mu), gd = 1 - y / R2; if (!isFinite(g) || Math.abs(g) < 1e-9) return null; return { v1: V.por(V.menos(r2, V.por(r1, f)), 1 / g), v2: V.por(V.menos(V.por(r2, gd), r1), 1 / g) };
}

// ───── ventanas de viaje entre planetas: rejilla fecha de salida × duración ─────
// Devuelve los mejores viajes con la velocidad extra de salida y llegada
export function ventanas(de, a, t0, { dias = 0, n = 60, k = 36 } = {}) {
  const mu = de.padre.mu, T1 = de.orb.T, T2 = a.orb.T, sin = 1 / Math.abs(1 / T1 - 1 / T2), H = Math.PI * Math.sqrt(Math.pow(de.orb.a + a.orb.a, 3) / 8 / mu), rango = dias ? dias * 86400 : Math.min(sin * 1.05, Math.max(T1, T2) * 2.2), L = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + rango * i / n, p = relativa(de, t); let mejor = null;
    for (let j = 0; j <= k; j++) {
      const d = H * (.35 + 1.25 * j / k), q = relativa(a, t + d), h = V.cruz(p.p, q.p), dir = V.punto(h, de.orb.h) > 0, l = lambert(p.p, q.p, d, mu, !dir); if (!l) continue; const s = V.dist(l.v1, p.v), e = V.dist(l.v2, q.v), c = s + e * .35; if (!mejor || c < mejor.c) mejor = { t, d, s, e, c, v1: l.v1 };
    }
    if (mejor) L.push(mejor);
  }
  return L;
}
export function afina(de, a, w, t0) { // mejora la ventana elegida moviendo salida y duración
  const mu = de.padre.mu; let pt = w.d * .04, pd = w.d * .05, b = w; for (let k = 0; k < 40; k++) {
    let ok = false; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const t = Math.max(t0, b.t + x * pt), d = b.d + y * pd; if (d < 86400 * .2) continue; const p = relativa(de, t), q = relativa(a, t + d), h = V.cruz(p.p, q.p), l = lambert(p.p, q.p, d, mu, !(V.punto(h, de.orb.h) > 0)); if (!l) continue; const s = V.dist(l.v1, p.v), e = V.dist(l.v2, q.v), c = s + e * .35; if (c < b.c) { b = { t, d, s, e, c, v1: l.v1 }; ok = true; } } if (!ok) { pt *= .5; pd *= .5; } if (pt < 600) break;
  } return b;
}
// velocidad de una órbita circular y de escape
export const vCirc = (c, r) => Math.sqrt(c.mu / r), vEsc = (c, r) => Math.sqrt(2 * c.mu / r);
