// Perihelio · la nave: convierte el diseño (árbol) en piezas colocadas, calcula masa, etapas, combustible y empuje, y la parte en dos cuando hace falta
import { V, Q, RAD, TAU } from './base.js';
import { PIEZA, medidas } from './piezas.js';
export const G0 = 9.80665;
const Y = [0, 1, 0];

// ───── del árbol a la lista de piezas ─────
let uid = 1;
export function copiaDiseno(n) { return JSON.parse(JSON.stringify(n)); }
export function recorre(n, f, padre = null, como = 'raiz') { f(n, padre, como); if (n.arr) recorre(n.arr, f, n, 'arr'); if (n.aba) recorre(n.aba, f, n, 'aba'); (n.lad || []).forEach(l => recorre(l.n, f, n, 'lad')); if (n.fue) recorre(n.fue, f, n, 'fue'); }
export function numera(raiz) { let m = 0; recorre(raiz, n => { if (n.u > m) m = n.u; }); recorre(raiz, n => { if (!n.u) n.u = ++m; }); return m; }
// las piezas de diámetro automático copian a su vecina
export function ajusta(raiz) {
  numera(raiz);
  const f = (n, p, como) => {
    const t = PIEZA[n.k], md = p && medidas(p);
    if (t.auto === 1 && p) { if (como === 'aba') { n.d = PIEZA[p.k].motor && !PIEZA[p.k].sol ? (p.dEtapa || md.d) : md.d; if (t.sepv && n.aba) { const h = PIEZA[n.aba.k]; n.dAba = h.auto ? n.d : medidas(n.aba).dt; } else if (t.sepv) n.dAba = n.d; if (t.cofia) { n.d = Math.max(n.aba ? medidas(n.aba).dt : 0, md.d); } } else if (como === 'arr') n.d = md.dt; else if (como === 'fue') n.d = t.d; }
    if (t.auto === 2 && p) { if (como === 'aba') { n.dt = md.d; n.d = n.aba && !PIEZA[n.aba.k].auto ? medidas(n.aba).dt : (n.d || t.d); } else { n.d = md.dt; n.dt = n.arr && !PIEZA[n.arr.k].auto ? medidas(n.arr).d : (n.dt || t.dt); } }
    n.dEtapa = t.motor && !t.sol && p && como === 'aba' ? (p.dEtapa && PIEZA[p.k].motor ? p.dEtapa : md.d) : medidas(n).d;
  }; recorre(raiz, f); recorre(raiz, f); return raiz;
}
export function aplana(raiz) {
  ajusta(raiz); const L = [];
  const pon = (n, padre, como, pos, q, copia) => {
    const t = PIEZA[n.k], md = medidas(n), i = L.length, par = { i, k: n.k, t, u: n.u, copia, padre, como, p: pos, q, e: Q.gira(q, Y), x: Q.gira(q, [1, 0, 0]), d: md.d, dt: md.dt, l: md.l, m: md.m, comb: md.comb * (n.f ?? 1), comb0: md.comb, xen: md.xen, xen0: md.xen, abl: md.abl, abl0: md.abl, mono: md.mono, mono0: md.mono, T: 290, act: false, emp: 0, lim: n.g ?? 1, des: 0, desQ: 0, col: n.c ?? 0, esc: n.e || 1, pasa: !!n.pasa, los: !!n.los, vivo: true, cubre: 0 }; L.push(par);
    const at = (dy, lp) => V.mas(pos, Q.gira(q, [0, dy, 0]));
    if (n.arr) { const h = medidas(n.arr); pon(n.arr, i, 'arr', at(md.l / 2 + h.l / 2), q, copia); }
    if (n.aba) { const h = medidas(n.aba); if (PIEZA[n.aba.k].sepv && t.motor && !t.sol) { const j = L.length; pon(n.aba, i, 'aba', at(-md.l / 2 - h.l / 2), q, copia); L[j].cubre = md.l; L[j].dt = L[j].d; if (n.aba.dAba) L[j].d = n.aba.dAba; } else { const j = L.length; pon(n.aba, i, 'aba', at(-md.l / 2 - h.l / 2), q, copia); if (PIEZA[n.aba.k].sepv) { L[j].dt = L[j].d; if (n.aba.dAba) L[j].d = n.aba.dAba; } } }
    if (n.fue) { const h = medidas(n.fue); pon(n.fue, i, 'fue', V.mas(pos, Q.gira(q, [(t.saca || 0) / 2 + h.d / 2, 0, 0])), q, copia); }
    for (const l of n.lad || []) { const h = medidas(l.n), th = PIEZA[l.n.k]; for (let s = 0; s < (l.s || 1); s++) { const a = ((l.a || 0) + 360 * s / (l.s || 1)) * RAD, y = (l.y || 0) * md.l, R = md.dt + (md.d - md.dt) * (.5 - (l.y || 0)), qh = Q.por(q, Q.eje(Y, a)); pon(l.n, i, 'lad', V.mas(pos, Q.gira(qh, [R / 2 + (th.saca || 0) / 2, y, 0])), qh, copia + '.' + s); } }
  };
  pon(raiz, -1, 'raiz', [0, 0, 0], [0, 0, 0, 1], ''); L.forEach(p => { p.id = uid++; });
  // la cofia cubre todo lo que tiene encima
  L.forEach(p => { if (p.t.cofia) midecofia(L, p); }); return L;
}
function midecofia(L, p) { // radio y alto necesarios
  const arriba = new Set(); let j = p.padre; const mete = k => { if (arriba.has(k)) return; arriba.add(k); L.forEach((q, i) => { if (q.padre === k && i !== p.i) mete(i); }); }; while (j >= 0) { mete(j); j = L[j].padre; } let r = p.d / 2 * .9, h = 1; arriba.forEach(k => { const q = L[k], dx = Math.hypot(q.p[0] - p.p[0], q.p[2] - p.p[2]) + Math.max(q.d, q.dt) / 2 + (q.como === 'lad' && !q.t.motor ? .15 : 0); r = Math.max(r, dx); h = Math.max(h, q.p[1] + q.l / 2 - p.p[1]); q.tapa = p.i; }); p.cof = { r: r + .12, h: h + .3 + r * 1.5, hc: h + .1 }; p.cofia = true; p.m += (TAU * p.cof.r * p.cof.h) * 9; }

// ───── secciones de combustible, masa y etapas ─────
export class Nave {
  constructor(raiz, nombre = 'Nave') {
    this.id = 'n' + Date.now().toString(36) + (uid++); this.nombre = nombre; this.partes = raiz ? aplana(raiz) : []; this.gas = 0; this.sas = true; this.modo = 'giro'; this.rcs = false; this.tren = false; this.etapa = 0; this.r = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.estado = 'vuelo'; this.mando = [0, 0, 0]; this.mueve = [0, 0, 0]; this.nodos = []; this.ener = 0; this.t0 = 0; this.max = { h: 0, v: 0, g: 0, T: 0 };
    if (raiz) { this.etapas = haceEtapas(this.partes); this.ordena(); this.ener = this.enerMax; }
  }
  ordena() { // se llama cada vez que cambia la lista de piezas
    const P = this.partes, sec = P.map((_, i) => i), raiz = i => { while (sec[i] !== i) i = sec[i] = sec[sec[i]]; return i; }; P.forEach((p, i) => { p.i = i; if (p.padre >= 0 && !p.t.sepv && !p.t.seph) sec[raiz(i)] = raiz(p.padre); }); P.forEach((p, i) => { p.sec = raiz(i); });
    this.motores = P.filter(p => p.t.motor); this.tanques = P.filter(p => p.comb0 && !p.t.sol); this.xenon = P.filter(p => p.xen0); this.mandos = P.filter(p => p.t.cat === 'mando'); this.enerMax = P.reduce((s, p) => s + (p.t.ener || 0), 0); this.trip = P.reduce((s, p) => s + (p.t.trip || 0), 0); this.rgira = P.reduce((s, p) => s + (p.t.sas || 0), 0);
    this.monoMax = P.reduce((s, p) => s + (p.mono0 || 0), 0); this.patas = P.filter(p => p.t.pata); this.ruedas = P.filter(p => p.t.rueda); this.paras = P.filter(p => p.t.para); this.paneles = P.filter(p => p.t.panel); this.aletas = P.filter(p => p.t.aleta || p.t.rejilla); this.puertos = P.filter(p => p.t.puerto);
    // de qué secciones bebe cada motor: las que le pasan combustible van primero
    this.fuentes = new Map(); const pasan = s => P.filter(p => p.t.seph && p.pasa && P[p.padre] && P[p.padre].sec === s).map(p => p.sec); for (const m of this.motores) if (!m.t.sol && !this.fuentes.has(m.sec)) { const L = []; const ve = s => { pasan(s).forEach(ve); if (!L.includes(s)) L.push(s); }; ve(m.sec); this.fuentes.set(m.sec, L.map(s => this.tanques.filter(q => q.sec === s)).filter(l => l.length)); }
    this.perfil(); this.pesa(); this.radio = P.reduce((s, p) => Math.max(s, V.dist(p.p, this.com) + Math.max(p.l, p.d) * .6), 1); let a = Infinity, b = -Infinity; P.forEach(p => { a = Math.min(a, p.p[1] - p.l / 2); b = Math.max(b, p.p[1] + p.l / 2); }); this.y0 = a; this.y1 = b; this.dmax = P.reduce((s, p) => p.como === 'lad' ? s : Math.max(s, p.d, p.dt), .5);
  }
  pesa() {
    let m = 0, x = 0, y = 0, z = 0; const P = this.partes; for (const p of P) { const c = p.comb + p.xen + p.mono + (p.abl || 0), f = p.comb0 ? p.comb / p.comb0 : 0, mt = p.m + c; p.mt = mt; const b = p.comb0 && !p.t.sol ? -p.l * .5 * (1 - f) * (p.comb / Math.max(mt, 1)) : 0; p.cy = b; m += mt; x += (p.p[0] + p.e[0] * b) * mt; y += (p.p[1] + p.e[1] * b) * mt; z += (p.p[2] + p.e[2] * b) * mt; }
    m = Math.max(m, 1); const com = [x / m, y / m, z / m]; if (this.com && this.masa) { const d = V.menos(com, this.com); this.dcom = d; } else this.dcom = null; let Ix = 0, Iy = 0, Iz = 0;
    for (const p of P) { const a = p.p[0] + p.e[0] * p.cy - com[0], b = p.p[1] + p.e[1] * p.cy - com[1], c = p.p[2] + p.e[2] * p.cy - com[2], r = p.d / 2, I1 = p.mt * r * r * .5, I2 = p.mt * (3 * r * r + p.l * p.l) / 12, ex = p.e[0] * p.e[0], ey = p.e[1] * p.e[1], ez = p.e[2] * p.e[2]; Ix += I2 + (I1 - I2) * ex + p.mt * (b * b + c * c); Iy += I2 + (I1 - I2) * ey + p.mt * (a * a + c * c); Iz += I2 + (I1 - I2) * ez + p.mt * (a * a + b * b); }
    this.com = com; this.I = [Math.max(Ix, 1), Math.max(Iy, 1), Math.max(Iz, 1)]; this.masa = m; this.mono = P.reduce((s, p) => s + p.mono, 0); return m;
  }
  perfil() { // áreas expuestas arriba y abajo de cada pieza
    const P = this.partes, A = d => Math.PI / 4 * d * d; P.forEach(p => { p.Aarr = p.como === 'lad' || p.t.lado ? 0 : A(p.dt); p.Aaba = p.como === 'lad' || p.t.lado ? 0 : A(p.d); });
    P.forEach(p => { if (p.padre < 0) return; const q = P[p.padre]; if (!q) return; if (p.como === 'aba') { const a = Math.min(A(p.dt), A(q.d)); p.Aarr = Math.max(0, p.Aarr - A(q.d)); q.Aaba = Math.max(0, q.Aaba - A(p.dt)); if (p.cubre) q.Aaba = 0; } else if (p.como === 'arr') { p.Aaba = Math.max(0, p.Aaba - A(q.dt)); q.Aarr = Math.max(0, q.Aarr - A(p.d)); } });
    P.forEach(p => { p.oculto = false; const t = P[p.tapa]; if (p.tapa != null && t && t.cofia) p.oculto = true; if (p.t.motor && !p.t.sol) { const h = P.find(q => q.padre === p.i && q.cubre); if (h) p.oculto = true; } });
  }
  // ── empuje y consumo ──
  empujeMax(pa = 0, solo = null) { let F = 0; for (const m of this.motores) if (m.act && (!solo || solo(m)) && this.tieneComb(m)) F += fuerzaMotor(m, pa) * (m.t.sol ? 1 : m.lim); return F; }
  tieneComb(m) { if (m.t.sol) return m.comb > 0; if (m.t.motor.tipo === 'plasma') return this.xenon.some(x => x.xen > 0) && this.ener > 0; const F = this.fuentes.get(m.sec); if (F) for (const l of F) for (const q of l) if (q.comb > 0) return true; return false; }
  gasta(m, kg) { // devuelve la fracción que se pudo servir
    if (m.t.sol) { const g = Math.min(m.comb, kg); m.comb -= g; return kg ? g / kg : 0; } if (m.t.motor.tipo === 'plasma') { let r = kg; for (const x of this.xenon) { const g = Math.min(x.xen, r); x.xen -= g; r -= g; if (r <= 0) break; } return 1 - r / kg; }
    let r = kg; const F = this.fuentes.get(m.sec) || []; for (const l of F) { let S = 0; for (const q of l) S += q.comb; if (S <= 0) continue; const g = Math.min(S, r), f = 1 - g / S; for (const q of l) q.comb = f < 1e-9 ? 0 : q.comb * f; r -= g; if (r <= 1e-9) break; } return 1 - r / kg;
  }
  combEtapa() { // combustible que queda para los motores encendidos
    let a = 0, b = 0; const v = new Set(); for (const m of this.motores) { if (!m.act) continue; if (m.t.sol) { a += m.comb; b += m.comb0; continue; } if (m.t.motor.tipo === 'plasma') { this.xenon.forEach(x => { if (!v.has(x)) { v.add(x); a += x.xen; b += x.xen0; } }); continue; } for (const l of this.fuentes.get(m.sec) || []) for (const q of l) if (!v.has(q)) { v.add(q); a += q.comb; b += q.comb0; } } return { a, b };
  }
}
export function fuerzaMotor(m, pa) { const e = m.t.motor, fsl = e.F * e.sl / e.isp; return Math.max(0, e.F - (e.F - fsl) * pa / 101325); }

// orden automático: abajo primero; los propulsores laterales se encienden con el centro y se sueltan al vaciarse
export function haceEtapas(P) {
  const cad = i => { let v = 0, h = 0, j = P[i].padre; while (j >= 0) { if (P[j].t.sepv) v++; if (P[j].t.seph) h++; j = P[j].padre; } return { v, h }; }; P.forEach((p, i) => { p.prof = cad(i); });
  const act = P.filter(p => p.t.motor || p.t.sepv || p.t.seph || p.cofia || p.t.para), man = P.some(p => p.eta != null); if (man) { const E = []; act.forEach(p => { (E[p.eta ?? 0] ||= []).push(p.id); }); return E.filter(Boolean); }
  const E = [], id = L => L.map(p => p.id), M = P.filter(p => p.t.motor), max = Math.max(0, ...M.map(p => p.prof.v), ...P.filter(p => p.t.sepv).map(p => p.prof.v + 1)); let cof = P.filter(p => p.cofia);
  for (let k = max; k >= 0; k--) {
    const mot = M.filter(p => p.prof.v === k), sep = P.filter(p => p.t.sepv && p.prof.v === k), L = [...(k < max ? sep : []), ...mot]; if (L.length) E.push(id(L)); if (k < max && cof.length && mot.length) { E.push(id(cof)); cof = []; }
    const H = P.filter(p => p.t.seph && p.prof.v === k), hs = [...new Set(H.map(p => p.prof.h))].sort((a, b) => b - a); hs.forEach(h => E.push(id(H.filter(p => p.prof.h === h))));
  }
  if (cof.length) E.splice(1, 0, id(cof)); const pa = P.filter(p => p.t.para); if (pa.length) E.push(id(pa)); return E;
}

// ───── parte la nave por el enlace de una pieza con su padre: devuelve el trozo que se desprende ─────
export function corta(n, i) {
  const P = n.partes, van = new Set([i]); let cambia = true; while (cambia) { cambia = false; P.forEach((p, j) => { if (!van.has(j) && van.has(p.padre)) { van.add(j); cambia = true; } }); } return separaGrupo(n, van);
}
export function separaGrupo(n, van) {
  const P = n.partes, A = [], B = [], ma = new Map(), mb = new Map(); P.forEach((p, j) => { if (van.has(j)) { mb.set(j, B.length); B.push(p); } else { ma.set(j, A.length); A.push(p); } }); if (!B.length) return null;
  const arregla = (L, m) => L.forEach(p => { p.padre = m.has(p.padre) ? m.get(p.padre) : -1; p.tapa = p.tapa != null && m.has(p.tapa) ? m.get(p.tapa) : undefined; }); arregla(A, ma); arregla(B, mb); const o = new Nave(null, n.nombre + ' (resto)'), com0 = n.com;
  o.partes = B; o.etapas = n.etapas.map(e => e.filter(id => B.some(p => p.id === id))); o.etapa = n.etapa; const w = Q.gira(n.q, n.w); const lleva = (m, L) => { m.com = null; m.masa = 0; m.partes = L; m.ordena(); const d = Q.gira(m.q, V.menos(m.com, com0)); return d; };
  o.q = n.q.slice(); o.w = n.w.slice(); o.estado = 'vuelo'; const r0 = n.r, v0 = n.v, db = lleva(o, B); o.r = V.mas(r0, db); o.v = V.mas(v0, V.cruz(w, db)); o.c = n.c; o.t = n.t; o.gas = 0; if (A.length) { const da = lleva(n, A); n.r = V.mas(r0, da); n.v = V.mas(v0, V.cruz(w, da)); } n.dcom = null; o.dcom = null; return o;
}

// ───── cuentas para el taller: Δv y empuje/peso por etapa ─────
export function analiza(raiz, mult = 1, g = G0, pa = 101325) {
  const n = new Nave(copiaDiseno(raiz)), R = []; let P = n.partes, sim = 0; const E = n.etapas, res = [];
  for (let e = 0; e < E.length; e++) {
    let dv = 0, tw = 0, t = 0, emp = 0; const L = E[e]; for (const id of L) { const p = n.partes.find(q => q.id === id); if (!p) continue; if (p.t.sepv || p.t.seph) corta(n, p.i); else if (p.cofia) { p.cofia = false; p.m -= TAU * p.cof.r * p.cof.h * 9; } else if (p.t.motor) p.act = true; } n.pesa(); const sig = E[e + 1] || [], lat = sig.map(id => n.partes.find(q => q.id === id)).filter(p => p && p.t.seph), p0 = e === 0 ? pa : 0, m0 = n.masa; let k = 0;
    while (k++ < 400) { // quema hasta que se vacía lo que toca
      const mm = n.motores.filter(m => m.act && n.tieneComb(m)); if (!mm.length) break; if (lat.length && !mm.some(m => lat.some(s => s.sec === m.sec))) break; let F = 0, q = 0; for (const m of mm) { const f = fuerzaMotor(m, p0) * (m.t.sol ? 1 : m.lim); F += f; q += m.t.motor.F * (m.t.sol ? 1 : m.lim) / (m.t.motor.isp * G0 * mult); } if (k === 1) { emp = F; tw = F / (n.masa * g); }
      let dt = Infinity; for (const m of mm) { const c = m.t.sol ? m.comb : n.fuentes.get(m.sec)?.find(l => l.some(x => x.comb > 0))?.reduce((s, x) => s + x.comb, 0) ?? n.xenon.reduce((s, x) => s + x.xen, 0), qs = m.t.sol ? m.t.motor.F / (m.t.motor.isp * G0 * mult) : mm.filter(o => o.sec === m.sec && !o.t.sol).reduce((s, o) => s + o.t.motor.F * o.lim / (o.t.motor.isp * G0 * mult), 0); dt = Math.min(dt, c / Math.max(qs, 1e-9)); }
      dt = Math.min(Math.max(dt, .05), 60); const a = n.masa; for (const m of mm) n.gasta(m, m.t.motor.F * (m.t.sol ? 1 : m.lim) / (m.t.motor.isp * G0 * mult) * dt); n.pesa(); const b = n.masa; dv += b < a ? F / q * Math.log(a / b) : 0; t += dt; if (t > 4e6) break;
    }
    res.push({ dv, twr: tw, t, F: emp, m0 });
  }
  const N = new Nave(copiaDiseno(raiz)); return { etapas: res, dv: res.reduce((s, r) => s + r.dv, 0), masa: N.masa, alto: N.y1 - N.y0, ancho: N.dmax, piezas: N.partes.length, trip: N.trip, nave: N, twr: res[0]?.twr || 0 };
}
