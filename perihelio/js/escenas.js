// Perihelio · puntos de partida de las misiones: cada función deja una nave lista en su lugar y la devuelve
import { V, Q, RAD, TAU, limita, azar } from './base.js';
import { POR, posAbs, relativa, orientacion, velGiro, aLatLon, latlon } from './cuerpos.js';
import { Nave, copiaDiseno } from './nave.js';
import { LISTOS, ESTACION } from './piezas.js';
export { LISTOS };
import { ponEnOrbita, ponEnSuelo } from './fisica.js';
import { rpMeta } from './planes.js';
const UA = 1.495978707e11, Y0 = [0, 1, 0];
export const alSol = (c, t) => V.norma(V.por(posAbs(c, t), -1)); // dirección hacia el Sol vista desde un mundo
export function hazNave(m, id, nombre) { const L = LISTOS.find(l => l.id === id), n = new Nave(L.raiz(), nombre || L.nombre); n.dis = copiaDiseno(L.raiz()); n.t0 = m.t; n.sas = true; n.modo = 'pro'; return n; }
export function soloCarga(m, n, c, etapas) { // deja la nave como si ya hubiera soltado `etapas` etapas (o null: las de despegue)
  if (n.etapas.length < 3 && etapas == null || n.partes.some(p => p.k === 'harpia') && etapas == null) return n; const antes = new Set(m.naves), calla = m.callado; m.callado = true; n.c = c; n.r = [c.r * 3, 0, 0]; n.v = [0, 0, 0]; n.estado = 'vuelo';
  const motor = i => n.etapas.slice(i).some(E => E.some(id => { const p = n.partes.find(q => q.id === id); return p && p.t.motor; })); try { if (etapas != null) for (let i = 0; i < etapas; i++) m.etapaSig(n); else while (n.etapas.length - n.etapa > 3 && motor(n.etapa + 2)) m.etapaSig(n); } finally { m.callado = calla; }
  m.naves = m.naves.filter(x => antes.has(x) || x === n); for (const p of n.motores) if (n.etapas.slice(n.etapa).some(E => E.includes(p.id)) || !n.tieneComb(p)) p.act = false; n.gas = 0; for (const p of n.partes) p.emp = 0; return n;
}
// la siguiente etapa con motor queda armada, para que baste con subir la potencia
export function arma(m, n) { if (n.motores.some(x => x.act && n.tieneComb(x))) return n; const p = n.partes.find(q => q.t.motor && n.tieneComb(q) && !n.etapas.slice(n.etapa).some(E => E.includes(q.id))); if (p) p.act = true; return n; }
const quieta = (m, n, dir) => { n.w = [0, 0, 0]; n.gas = 0; if (dir) { const y = V.norma(dir), S = n.c.id === 'sol' ? V.por(n.r, -1) : alSol(n.c, m.t), x = V.sin(S, y); if (V.largo(x) > 1e-3 * V.largo(S)) { const X = V.norma(x); n.q = Q.base(X, y, V.cruz(X, y)); } else n.q = Q.entre(Y0, y); } /* el costado claro mira al Sol */ if (n.paneles.length) m.paneles(n, true); n.nodos = []; n.max.h = Math.max(n.max.h, V.largo(n.r) - n.c.r); return n; };
export function enPlano(m, n, c, h, N, ang = .6) { // órbita redonda en el plano de normal N, empezando a `ang` del mediodía
  const S = V.norma(V.sin(alSol(c, m.t), N)), T = V.cruz(N, S), a = V.mas(V.por(S, Math.cos(ang)), V.por(T, Math.sin(ang))), b = V.cruz(N, a), R = c.r + h; n.c = c; n.r = V.por(a, R); n.v = V.por(b, Math.sqrt(c.mu / R)); n.estado = 'vuelo'; quieta(m, n, b); m.mete(n); m.aRiel(n); return n;
}
const adelanta = (m, dt) => { if (!(dt > 0)) return; const a = m.activa; m.activa = null; m.avanza(dt); m.activa = a; }; // corre el reloj del mundo sin mover la nave del jugador
export function sobreLugar(m, n, c, { la, lo, hora = 22.5, h = 3e5, rumbo = 100 }) { // en órbita sobre un lugar, a cierta hora solar, viajando hacia `rumbo` grados
  la *= RAD; lo *= RAD; const lon = t => { const [, l] = aLatLon(Q.desgira(orientacion(c, t), alSol(c, t))); return ((lo - l) / TAU * 24 + 12 + 48) % 24; }, h0 = lon(m.t), ritmo = ((lon(m.t + 900) - h0 + 36) % 24 - 12) / 900, dia = 24 / Math.abs(ritmo); /* horas de Sol por segundo: en Venus el Sol va al revés */ adelanta(m, (((hora - h0) / ritmo) % dia + dia) % dia);
  const Y = c.ejeY || Y0, u = Q.gira(orientacion(c, m.t), latlon(la, lo)), e = V.norma(V.cruz(Y, u)), nor = V.cruz(u, e), r = rumbo * RAD, p = V.mas(V.por(e, Math.sin(r)), V.por(nor, Math.cos(r))), R = c.r + h; n.c = c; n.r = V.por(u, R); n.v = V.por(p, Math.sqrt(c.mu / R)); n.estado = 'vuelo'; quieta(m, n, p); m.mete(n); m.aRiel(n); return n;
}
export function esperaFase(m, e, ang) { // espera a que una nave en órbita quede a `ang` radianes después del mediodía
  m.sincroniza(e); const N = V.norma(V.cruz(e.r, e.v)), S = V.norma(V.sin(alSol(e.c, m.t), N)), T = V.cruz(N, S), a = Math.atan2(V.punto(e.r, T), V.punto(e.r, S)), w = V.largo(e.v) / V.largo(e.r); adelanta(m, (((ang - a) % TAU + TAU) % TAU) / w); m.sincroniza(e);
}
export function llegando(m, n, D, { frac = .3, vinf = 3000, rp = rpMeta(D), ang = .9, sube = .12 } = {}) { // en camino hacia un mundo: hipérbola que pasa a rp del centro
  const Y = D.ejeY || Y0, S = V.norma(V.sin(alSol(D, m.t), Y)), T = V.cruz(Y, S), a = V.norma(V.mas(V.mas(V.por(S, Math.cos(ang)), V.por(T, Math.sin(ang))), V.por(Y, sube))), b = V.norma(V.cruz(Y, a)), R = Math.min(D.soi * frac, 3e10), v = Math.sqrt(vinf * vinf + 2 * D.mu / R), vt = rp * Math.sqrt(vinf * vinf + 2 * D.mu / rp) / R; n.c = D; n.r = V.por(a, R); n.v = V.mas(V.por(a, -Math.sqrt(Math.max(0, v * v - vt * vt))), V.por(b, vt)); n.estado = 'vuelo'; n.modo = 'retro'; quieta(m, n, V.por(n.v, -1)); m.mete(n); m.aRiel(n); return n;
}
export function haciaPequeno(m, n, D, { d = 1.2e5, v = 60, falla = 400, ang = .7 } = {}) { // cerca de un asteroide o cometa, viajando con él alrededor del Sol
  const { p, v: vd } = relativa(D, m.t), S = V.norma(V.por(p, -1)), T = V.norma(V.sin(vd, S)), N = V.cruz(S, T), u = V.mas(V.por(S, Math.cos(ang)), V.por(T, Math.sin(ang))); n.c = POR.sol; n.r = V.mas(p, V.mas(V.por(u, d), V.por(N, falla))); n.v = V.mas(vd, V.por(u, -v)); n.estado = 'vuelo'; quieta(m, n, V.por(u, -1)); m.mete(n); m.aRiel(n); return n;
}
export function posada(m, n, c, la, lo) { ponEnSuelo(m, n, c, la, lo); if (n.patas.length) { m.callado = true; m.tren(n, true); m.callado = false; for (const p of n.patas) p.des = 1; n.dcom = null; ponEnSuelo(m, n, c, la, lo); } if (n.paneles.length && !c.atm) m.paneles(n, true); m.mete(n); return n; }
export function lugarLibre(m, c, la, lo, sep = 70) { // un sitio al lado de otro si ya hay una nave posada ahí
  const u = latlon(la, lo), x = V.perp(u), y = V.cruz(u, x), L = m.naves.filter(n => n.c === c && n.estado === 'fija' && n.fijo).map(n => V.por(V.norma(n.fijo.p), c.r)); for (let k = 0; k < 60; k++) { const d = sep * Math.sqrt(k), a = k * 2.39996, p = V.norma(V.mas(V.por(u, c.r), V.mas(V.por(x, d * Math.cos(a)), V.por(y, d * Math.sin(a))))), P = V.por(p, c.r); if (L.every(q => V.dist(q, P) > sep * .8)) return aLatLon(p); } return [la, lo];
}
export function sitioDia(c, t, elev = 32 * RAD, lat = 6 * RAD) { // un punto donde sea de mañana, con el Sol a `elev` de altura
  const s = Q.desgira(orientacion(c, t), alSol(c, t)), [la, lo] = aLatLon(s); return [limita(la * .5 + lat, -1, 1), lo - (Math.PI / 2 - elev)];
}
// ── estación ──
export function estacion(m, crea = true) {
  let e = m.naves.find(n => n.est === 'cenote') || m.naves.find(n => n.partes.some(p => p.otro && p.otro.est === 'cenote')); if (e || !crea) return e || null; e = new Nave(ESTACION.raiz(), ESTACION.nombre); e.est = 'cenote'; const T = POR.tierra, N = V.norma(V.mas(V.por(T.ejeY, Math.cos(28 * RAD)), V.por(V.perp(T.ejeY), Math.sin(28 * RAD)))); enPlano(m, e, T, 418e3, N, -.95); const u = V.norma(e.r), p = V.norma(e.v); e.q = Q.base(V.cruz(p, u), p, u); for (const x of e.partes) if (x.t.panel) x.des = 1; e.sas = true; e.modo = 'giro'; e.sale = 1; return e;
}
export const ocupada = e => e.partes.some(p => p.unido); // ¿ya tiene otra nave en el puerto?
export function vacia(m, e) { m.quita(e); return estacion(m); }
export function cercaDe(m, n, b, { atras = 1500, abajo = 230, lado = 110 } = {}) { m.sincroniza(b); const u = V.norma(b.r), p = V.norma(V.sin(b.v, u)), l = V.cruz(p, u); n.c = b.c; n.r = V.mas(b.r, V.mas(V.mas(V.por(p, -atras), V.por(u, -abajo)), V.por(l, lado))); n.v = b.v.slice(); n.estado = 'vuelo'; quieta(m, n, V.menos(b.r, n.r)); m.mete(n); m.aRiel(n); return n; }
// ── meteorito que va a caer en la Tierra ──
export function meteorito(m, h = 9 * 3600) {
  const T = POR.tierra, n = new Nave({ k: 'roca' }, 'Meteorito Xibalbá'), p = n.partes[0]; n.roca = 1; p.d = p.dt = p.l = 74; p.m = 2.6e8; n.com = null; n.masa = 0; n.ordena(); n.radio = 40; n.c = T; const rp = T.r - 9e5, ra = 2.6e8, a = (rp + ra) / 2, e = (ra - rp) / (ra + rp), inc = 24 * RAD, P = TAU * Math.sqrt(a * a * a / T.mu), M = TAU * (1 - h / P); let E = Math.PI; for (let i = 0; i < 60; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), k = Math.sqrt(T.mu * a) / (a * (1 - e * Math.cos(E))), vx = -k * Math.sin(E), vy = k * Math.sqrt(1 - e * e) * Math.cos(E); const S = V.norma(V.sin(alSol(T, m.t), T.ejeY)), g = 2.2, X = V.mas(V.por(S, Math.cos(g)), V.por(V.cruz(T.ejeY, S), Math.sin(g))), al = V.mas(V.por(V.cruz(T.ejeY, X), Math.cos(inc)), V.por(T.ejeY, Math.sin(inc))); n.r = V.mas(V.por(X, x), V.por(al, y)); n.v = V.mas(V.por(X, vx), V.por(al, vy)); n.q = Q.norma([.3, .5, .1, .8]); n.sas = false; n.estado = 'vuelo'; m.mete(n); m.aRiel(n); return n;
}
export function contraRoca(m, n, b, { d = 1.7e6, v = 1500, falla = 5200 } = {}) { m.sincroniza(b); const S = alSol(b.c, m.t), vr = V.norma(b.v), l = V.norma(V.sin(S, vr)), u = V.norma(V.mas(l, V.por(vr, .35))), f = V.norma(V.sin(V.cruz(vr, l), u)); n.c = b.c; n.r = V.mas(b.r, V.mas(V.por(u, d), V.por(f, falla))); n.v = V.mas(b.v, V.por(u, -v)); n.estado = 'vuelo'; quieta(m, n, V.por(u, -1)); m.mete(n); m.aRiel(n); return n; }
// ── entre el hielo de los anillos ──
export function enAnillos(m, n, { r = 1.052e8, alto = 230 } = {}) { // la nave un poco por encima del plano de los anillos, del lado con Sol
  const c = POR.saturno, Yp = c.ejeY, S = alSol(c, m.t), s = V.punto(S, Yp) >= 0 ? 1 : -1, X = V.norma(V.sin(S, Yp)), Z = V.cruz(Yp, X), g = .5, a = V.mas(V.por(X, Math.cos(g)), V.por(Z, Math.sin(g))), b = V.cruz(Yp, a), vc = Math.sqrt(c.mu / r); n.c = c; n.r = V.mas(V.por(a, r), V.por(Yp, s * alto)); n.v = V.por(b, vc); n.estado = 'vuelo'; quieta(m, n, b); m.mete(n); m.aRiel(n); return n;
}
export function sondaPerdida(m, r = 1.052e8) { const n = hazNave(m, 'viajera', 'Sonda Colibrí'); soloCarga(m, n, POR.saturno, 5); enAnillos(m, n, { r, alto: 0 }); m.sincroniza(n); const p = V.norma(n.v); n.r = V.norma(V.mas(V.por(n.r, 1 / r), V.por(p, 1.6e3 / r))); n.r = V.por(n.r, r); n.v = V.por(V.norma(V.cruz(POR.saturno.ejeY, n.r)), Math.sqrt(POR.saturno.mu / r)); n.estado = 'vuelo'; n.sas = false; n.est = 'colibri'; for (const x of n.partes) { x.comb = 0; x.mono = 0; } n.ener = 0; m.aRiel(n); return n; }
// ── alrededor del Sol ──
export function solar(m, n, { afelio = 1 * UA, perihelio = .7 * UA } = {}) { const T = POR.tierra, { p, v } = relativa(T, m.t), a = V.norma(p), N = V.norma(V.cruz(p, v)), g = 1.2, u = V.mas(V.por(a, Math.cos(g)), V.por(V.cruz(N, a), Math.sin(g))), mu = POR.sol.mu, sa = (afelio + perihelio) / 2; n.c = POR.sol; n.r = V.por(u, afelio); n.v = V.por(V.cruz(N, u), Math.sqrt(mu * (2 / afelio - 1 / sa))); n.estado = 'vuelo'; quieta(m, n, V.por(n.v, -1)); m.mete(n); m.aRiel(n); return n; }
// adelanta el reloj hasta que un cometa esté activo cerca del Sol
export function esperaCometa(m, D, rMax = 1.35 * UA) { let t = m.t, g = 0; while (V.largo(relativa(D, t).p) > rMax && g++ < 4000) t += 86400 * .5; if (t > m.t) { const a = m.activa; m.activa = null; m.avanza(t - m.t); m.activa = a; } return m.t; }
