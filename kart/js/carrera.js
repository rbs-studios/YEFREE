/* YEFREE Kart · la carrera: manejo, derrapes, objetos, choques y vueltas. No dibuja ni suena: avisa con X.ev(suceso).
   Cada equipo de la red decide lo que les pasa a sus propios karts; los ajenos (k.ajeno) solo se mueven con lo que llega. */
import { lim, mez, amort, mod, angDif, paso } from './mate.js';
import { equipo } from './garaje.js';
import { maneja } from './bots.js';

export const DT = 1 / 60, NIV = [.85, 1.9, 3.2], GRAV = 27;
export const OBJ = {
  turbo: { n: 'Turbo' }, turbo3: { n: 'Turbo triple', usos: 3 }, bola: { n: 'Bola de nieve' }, bola3: { n: 'Tres bolas de nieve', usos: 3 }, pizza: { n: 'Pizza resbalosa' },
  escudo: { n: 'Escudo' }, cohete: { n: 'Cohete Perihelio' }, balon: { n: 'Balón gigante' }, caos: { n: 'Caos total' }, meteoros: { n: 'Lluvia de meteoritos' }, yefito: { n: 'Yefito al rescate' }
};
// probabilidad según el puesto: adelante, cosas para defenderse; atrás, cosas para remontar
const SUERTE = [
  { pizza: 38, bola: 24, escudo: 22, turbo: 16 },
  { pizza: 18, bola: 24, escudo: 16, turbo: 20, bola3: 8, cohete: 10, balon: 4 },
  { bola: 16, turbo: 20, bola3: 14, cohete: 20, balon: 12, escudo: 8, turbo3: 10 },
  { turbo: 14, bola3: 14, cohete: 20, balon: 16, turbo3: 20, caos: 10, meteoros: 6 },
  { cohete: 16, balon: 12, turbo3: 30, caos: 14, meteoros: 14, yefito: 14 },
  { turbo3: 34, caos: 12, meteoros: 16, yefito: 38 }
];
export function sortea(pos, n, r = Math.random()) { const q = n < 2 ? 2 : lim(Math.round(pos / (n - 1) * 5), 0, 5), T = SUERTE[q]; let t = 0; for (const k in T) t += T[k]; r *= t; for (const k in T) { r -= T[k]; if (r <= 0) return k; } return 'turbo'; }

export class Carrera {
  constructor(P, o = {}) {
    this.P = P; this.vueltas = o.vueltas || 3; this.modo = o.modo || 'carrera'; this.X = o.X || { ev() { } }; this.t = 0; this.fase = 'espera'; this.cuenta = 0; this.K = []; this.O = []; this.nO = 1; this.pref = o.pref || 'l';
    this.cajaT = P.cajas.map(() => 0); this.monT = P.monedas.map(() => 0); this.orden = []; this.dif = o.dif ?? .6; this.sinObj = this.modo === 'crono'; this.puestos = 0; this.cierre = 0;
  }
  ev(t, o) { this.X.ev({ t, ...o }); }
  agrega(o) {
    const i = this.K.length, q = this.P.salida(i), e = equipo(o.kart, o.ruedas);
    const k = { i, id: o.id || 'b' + i, nombre: o.nombre, bot: !!o.bot, ajeno: !!o.ajeno, persona: !o.bot, dueno: o.dueno || "", kart: o.kart, ruedas: o.ruedas, color: o.color, e, vmax: 26 + e[0] * .62, ka: .62 + e[1] * .11, gir: 1.32 + e[2] * .075, tod: .5 + e[3] * .055, pes: .7 + e[4] * .16,
      s: q.s, d: q.d, h: 0, vh: 0, psi: 0, dir: 0, v: 0, giro: 0, aire: false, derr: 0, carga: 0, nivel: 0, tur: 0, kt: 0, salto: false, truco: 0, av: q.s - this.P.L, vuelta: 1, item: null, usos: 0, ruleta: 0, mon: 0, escudo: 0, trompo: 0, inm: 0, caos: 0, auto: 0, fuera: 0, cae: false, fin: 0, puesto: i, tv: 0, vueltasT: [], mejor: 0, sSeg: q.s, dSeg: q.d, ban: 1, atras: 0, ctl: { acel: 0, freno: 0, giro: 0, salto: false, usa: false, detras: false }, ia: {}, hab: o.hab ?? this.dif };
    k.a = { s: k.s, d: k.d, h: 0, psi: 0, giro: 0 }; this.K.push(k); this.orden.push(k); return k;
  }
  larga(cuenta = 3.6) { this.fase = 'cuenta'; this.cuenta = cuenta; this.ult = 9; }

  avanza() {
    if (this.fase === 'cuenta') {
      this.cuenta -= DT; const n = Math.ceil(this.cuenta); if (n !== this.ult && n <= 3 && n > 0) { this.ult = n; this.ev('cuenta', { n }); }
      for (const k of this.K) { if (k.ajeno) continue; if (k.ctl.salto && !k.salto) k.tSal = this.cuenta; k.salto = k.ctl.salto; if (k.bot && k.tSal === undefined && this.cuenta < .1 && Math.random() < .02 + k.hab * .05) k.tSal = .1; }
      if (this.cuenta <= 0) { this.fase = 'corre'; this.t = 0; this.ev('ya', {}); for (const k of this.K) if (!k.ajeno && k.tSal !== undefined && k.tSal < .32) { this.turbo(k, 1.1, 1.34); this.ev('salidaP', { k: k.i }); } }
    }
    if (this.fase === 'fin') this.t += DT; if (this.fase !== 'corre' && this.fase !== 'fin') { for (const k of this.K) this.guarda(k); return; }
    if (this.fase === 'corre') this.t += DT;
    for (const k of this.K) { this.guarda(k); if (k.ajeno) { this.X.ajeno && this.X.ajeno(k, DT); continue; } if (k.bot || k.fin || k.auto > 0 || k.piloto) maneja(this, k, DT); this.mueve(k, k.ctl, DT); }
    this.choques(); this.objetos(DT); this.recoge(); this.ordena();
  }
  guarda(k) { const a = k.a; a.s = k.s; a.d = k.d; a.h = k.h; a.psi = k.psi; a.giro = k.giro; }
  turbo(k, t, f = 1.36) { k.tur = Math.max(k.tur, t); k.kt = Math.max(k.tur > 0 ? k.kt : 0, f); }

  mueve(k, c, dt) {
    const P = this.P; for (const n of ['trompo', 'inm', 'caos', 'escudo', 'tur', 'atras']) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt);
    if (k.auto > 0) { k.auto -= dt; k.inm = .2; if (k.auto <= 0) this.turbo(k, .8); } if (k.tur <= 0) k.kt = 0;
    if (k.ruleta > 0) { k.ruleta -= dt; if (k.ruleta <= 0) { k.item = k.sale || sortea(k.puesto, this.K.length); k.sale = null; k.usos = OBJ[k.item].usos || 1; this.ev('item', { k: k.i, item: k.item }); } }
    if (k.fuera > 0) { k.fuera -= dt; if (k.fuera <= 0) { k.s = k.sSeg; k.d = lim(k.dSeg, -3, 3); k.av = k.avSeg; k.h = 2.4; k.vh = 0; k.psi = k.dir = 0; k.v = 9; k.cae = false; k.aire = true; k.inm = 1.6; k.derr = 0; k.carga = 0; this.guarda(k); this.ev('vuelve', { k: k.i }); } return; }
    // ── mando
    let g = lim(c.giro || 0, -1, 1); if (k.caos > 0) g = -g; k.giro = amort(k.giro, g, k.bot ? 14 : 11, dt); g = k.giro;
    const an = P.an(k.s), hielo = !!P.es(P.hielo, k.s), afuera = Math.abs(k.d) > an + .4, vel = Math.abs(k.v), pisa = !k.aire;
    let tope = k.vmax * k.ban * (1 + Math.min(10, k.mon) * .007); if (k.tur > 0) tope *= k.kt; else if (afuera && pisa) tope *= k.tod; if (k.auto > 0) tope = k.vmax * 1.55;
    const sube = P.lee(P.T3y || (P.T3y = Float32Array.from({ length: P.N }, (_, i) => P.T[i * 3 + 1] * (P.def.id === 'saturno' ? 0 : 1))), k.s);
    if (k.trompo > 0) { k.v = amort(k.v, 3, 2.2, dt); k.derr = 0; k.carga = 0; }
    else if (pisa || k.auto > 0) {
      if (c.freno && !(c.acel && k.v < 2)) k.v = k.v > .5 ? Math.max(0, k.v - 34 * dt) : amort(k.v, -8, 2.4, dt);
      else if (c.acel) { const q = k.v > tope ? 1.5 : (k.tur > 0 ? 3.2 : k.ka); k.v += (tope - k.v) * (1 - Math.exp(-q * dt)) + (k.v < 11 && k.v < tope ? (9 + k.e[1] * 1.6) * dt : 0); k.v -= sube * 7 * dt; }
      else k.v = amort(k.v, 0, .7, dt);
    }
    // ── salto y derrape
    const aprieta = c.salto && !k.salto; k.salto = !!c.salto;
    if (aprieta && k.trompo <= 0) { if (pisa) { k.vh = 4.4; k.h += .02; k.aire = true; k.brinco = true; this.ev('salto', { k: k.i }); } else if (k.rampa > 0 && !k.truco) { k.truco = 1; this.ev('truco', { k: k.i }); } }
    if (k.rampa > 0) k.rampa -= dt;
    if (k.derr && pisa) {
      k.carga += dt * (1 + .55 * g * k.derr); const n = k.carga > NIV[2] ? 3 : k.carga > NIV[1] ? 2 : k.carga > NIV[0] ? 1 : 0; if (n > k.nivel) { k.nivel = n; this.ev('nivel', { k: k.i, n }); }
      if (!c.salto || k.v < 11) { if (k.nivel && k.v >= 11) { this.turbo(k, [0, .75, 1.3, 2.1][k.nivel], [0, 1.27, 1.33, 1.38][k.nivel]); this.ev('mini', { k: k.i, n: k.nivel }); } k.derr = 0; k.carga = 0; k.nivel = 0; }
    }
    if (c.usa) { c.usa = false; if (k.item && k.trompo <= 0) this.usa(k, c.detras); }
    // ── giro
    let gy; const f = lim(vel / 8, 0, 1) * (k.v < 0 ? -1 : 1);
    if (k.trompo > 0) gy = 0; else if (k.derr) gy = k.derr * (1.02 + .72 * g * k.derr) * k.gir; else gy = g * k.gir * f * (k.aire ? .55 : 1) * (1 - .16 * lim(vel / 34, 0, 1));
    const ag = (hielo && !k.aire) ? (k.derr ? 2.1 : 2.6 + k.e[3] * .5) : k.derr ? 3.7 : k.aire ? 1.2 : 9.5; k.psi += gy * dt;
    const sl = angDif(k.dir, k.psi); k.dir += sl * (1 - Math.exp(-ag * dt)); if (pisa && !k.derr) k.v -= k.v * Math.abs(Math.sin(sl)) * .5 * dt;
    // ── avance sobre la pista
    const cur = P.cur(k.s), den = Math.max(.25, 1 - cur * k.d), ds0 = k.v * Math.cos(k.dir) / den; let ds = ds0; const b = pisa && P.es(P.bandas, k.s); if (b) ds += b.v;
    const antes = k.s; k.s = P.s(k.s + ds * dt); k.d += k.v * Math.sin(k.dir) * dt; k.psi -= cur * ds0 * dt; k.dir -= cur * ds0 * dt; if (k.psi > Math.PI || k.psi < -Math.PI) k.psi = angDif(0, k.psi); if (k.dir > Math.PI || k.dir < -Math.PI) k.dir = angDif(0, k.dir);
    k.av += P.dif(antes, k.s);
    // ── altura
    const p = k.cae ? -99 : P.piso(k.s, k.d), kv = P.lee(P.kv, k.s), v2 = k.v * k.v;
    if (!k.aire && p > -9 && p >= k.h - .25) { const nv = (p - k.h) / dt; k.vh = lim(nv, -12, 14); k.h = p; if (P.rampas.some(r => mod(k.s - r.s, P.L) < r.l && Math.abs(k.d - r.d) < r.w)) { k.rampa = .45; if (P.rampas.find(r => mod(k.s - r.s, P.L) < r.l).tur) this.turbo(k, .55, 1.24); } }
    else {
      if (!k.aire) { k.aire = true; k.tAire = 0; if (k.rampa > 0 && k.vh > 3) { k.rampa = .4; this.ev('vuela', { k: k.i }); } }
      k.tAire = (k.tAire || 0) + dt; k.vh += Math.min(-9, -GRAV - kv * v2) * dt; k.h += k.vh * dt;
      if (p > -9 && k.h <= p) {
        if (k.h < p - .9) { k.cae = true; k.v *= .2; this.ev('pared', { k: k.i, f: 20 }); }
        else { const f = -k.vh; k.h = p; k.vh = 0; k.aire = false; k.rampa = 0; if (f > 6 || k.tAire > .35) this.ev('cae', { k: k.i, f }); if (k.truco) { this.turbo(k, .85, 1.34); this.ev('mini', { k: k.i, n: 2 }); } k.truco = 0; if (k.salto && Math.abs(g) > .25 && k.v > 13 && k.trompo <= 0) { k.derr = g > 0 ? 1 : -1; k.carga = 0; k.nivel = 0; } k.brinco = false; }
      }
      if (k.h < -13) { k.fuera = 1.25; k.trompo = 0; k.v = 0; k.mon = Math.max(0, k.mon - 3); this.ev('fuera', { k: k.i }); return; }
    }
    if (!k.aire && !k.cae && Math.abs(k.d) < an - 1 && !P.huecos.some(z => mod(z.s - k.s, P.L) < 45) && !P.rampas.some(z => mod(z.s - k.s, P.L) < 4)) { k.sSeg = k.s; k.dSeg = k.d; k.avSeg = k.av; }
    // ── bordes
    const lm = an + P.m - 1.05; if (Math.abs(k.d) > lm && !P.es(P.libre, k.s) && k.h > -2) { const l = Math.sign(k.d), sn = Math.sin(k.dir) * l; k.d = l * lm; if (sn > 0) { const f = sn * vel; k.v *= 1 - .62 * sn; k.dir = -k.dir * .3; k.psi = mez(k.psi, k.dir, .55); if (f > 3) this.ev('pared', { k: k.i, f, l }); if (k.derr === l || f > 9) { k.derr = 0; k.carga = 0; k.nivel = 0; } } }
    // ── turbos del piso
    if (!k.aire) for (const z of P.turbos) if (Math.abs(P.dif(z.s, k.s)) < z.l / 2 && Math.abs(k.d - z.d) < z.w) { if (k.tur < .5) this.ev('pad', { k: k.i }); this.turbo(k, 1.05); }
    // ── obstáculos
    for (const z of P.fijos) { const x = P.dif(z.s, k.s), y = k.d - z.d, r = Math.hypot(x, y), R = z.r + .95; if (r < R && k.h < 2.6) { const q = 1 / (r || 1); k.d += y * q * (R - r); k.s = P.s(k.s + x * q * (R - r)); if (k.v > 9 && this.golpe(k, 'obst')) { } else k.v *= .9; } }
    for (const z of P.moviles) { const m = P.movil(z, this.t), x = P.dif(m.s, k.s), y = k.d - m.d; if (z.tipo === 'prensa') { if (Math.abs(x) < z.r + .4 && Math.abs(y) < z.r + .4 && m.mata && k.h < 3) { if (m.h > .1) this.golpe(k, 'prensa'); else { const l = Math.sign(x) || 1; k.s = P.s(m.s + l * (z.r + .45)); if (l < 0) k.v = Math.min(k.v, 2); } } } else if (m.mata && Math.hypot(x, y) < z.r + .9 && k.h < z.r * 1.5) this.golpe(k, z.tipo); }
    // ── vueltas
    if (!k.fin) { k.tv += dt; const v = Math.floor(k.av / P.L) + 1; if (v > k.vuelta) { k.vueltasT.push(k.tv); k.mejor = k.mejor ? Math.min(k.mejor, k.tv) : k.tv; const tv = k.tv; k.tv = 0; k.vuelta = v; if (v > this.vueltas) { this.termina(k, this.t); } else this.ev('vuelta', { k: k.i, n: v, tv }); } if (k.persona) { const at = Math.cos(k.psi) < -.2 && k.v > 4 && !k.trompo; k.contra = at ? (k.contra || 0) + dt : 0; } }
  }
  termina(k, t) { if (k.fin) return; k.fin = t; k.item = null; k.ruleta = 0; k.vuelta = this.vueltas; this.ordena(); this.ev('meta', { k: k.i, p: k.puesto, t }); }

  golpe(k, por, o) {
    if (k.inm > 0 || k.fuera > 0 || k.auto > 0 || k.fin && por !== 'red') return false;
    if (k.escudo > 0) { k.escudo = 0; k.inm = .9; this.ev('escudoRoto', { k: k.i }); return true; }
    const fuerte = por === 'cohete' || por === 'meteoro' || por === 'prensa' || por === 'balon'; k.trompo = fuerte ? 1.5 : 1.15; k.inm = k.trompo + 1.5; k.v *= fuerte ? .1 : .4; k.derr = 0; k.carga = 0; k.nivel = 0; k.tur = 0; if (fuerte && por !== 'prensa') { k.vh = 9; k.aire = true; k.h += .05; } const pi = Math.min(k.mon, 3); k.mon -= pi;
    this.ev('golpe', { k: k.i, por, de: o ? o.de : -1, pi }); return true;
  }
  usa(k, detras) {
    const it = k.item; if (!it) return; if (--k.usos <= 0) k.item = null; const base = it.replace('3', '');
    if (base === 'turbo') this.turbo(k, 1.35, 1.42); else if (it === 'escudo') k.escudo = 9; else if (it === 'yefito') { k.auto = 5.2; k.trompo = 0; k.derr = 0; }
    else if (it === 'caos') { this.ev('caos', { k: k.i, local: 1 }); this.caos(k.i); }
    else if (it === 'meteoros') { const L = []; const ade = this.orden.filter(q => q !== k && !q.fin && q.av > k.av).slice(0, 4); (ade.length ? ade : this.orden.filter(q => q !== k).slice(0, 2)).forEach((q, j) => { for (let i = 0; i < 3; i++) L.push([Math.round(this.P.s(q.s + 26 + i * 15 + j * 3)), +lim(q.d * (1 - i * .4) + (Math.random() - .5) * 9, -8, 8).toFixed(1), +(1.25 + i * .55 + j * .12).toFixed(2)]); }); for (const [s, d, e] of L) this.lanza({ tipo: 'meteoro', de: k.i, s, d, e }); }
    else this.lanza({ tipo: base, de: k.i, s: this.P.s(k.s + (base === 'pizza' || detras ? -3.2 : 3)), d: k.d, dir: detras ? Math.PI + k.dir : k.dir, v: detras ? 30 : base === 'balon' ? Math.max(39, k.v + 9) : base === 'cohete' ? 46 : Math.max(46, k.v + 16), obj: base === 'cohete' ? this.delante(k) : -1 });
    this.ev('usa', { k: k.i, item: base });
  }
  delante(k) { const o = this.orden.indexOf(k); for (let i = o - 1; i >= 0; i--) if (!this.orden[i].fin) return this.orden[i].i; return -1; }
  caos(de) { const k = this.K[de]; for (const q of this.K) if (q !== k && !q.fin && !(q.inm > 1) && q.av > k.av - 30) { if (q.escudo > 0) { q.escudo = 0; continue; } q.caos = 4; } }
  /** crea un objeto; o.id viene puesto si llega de la red */
  lanza(o) { const q = { t: 0, h: 0, reb: 0, r: { bola: 1.1, balon: 2.3, cohete: 1.3, pizza: 1.25, meteoro: 3.4 }[o.tipo], id: o.id || this.pref + this.nO++, dir: 0, v: 0, obj: -1, ...o }; if (this.O.length > 70) this.quita(this.O[0]); this.O.push(q); if (!o.id) this.ev('lanza', { o: q, local: 1 }); else this.ev('lanza', { o: q }); return q; }
  quita(o, por) { const i = this.O.indexOf(o); if (i >= 0) { this.O.splice(i, 1); this.ev('quita', { o, por }); } }
  objetos(dt) {
    const P = this.P; for (const o of [...this.O]) {
      o.t += dt; o.as = o.s; if (o.tipo === 'pizza') { if (o.t > 70) this.quita(o); }
      else if (o.tipo === 'meteoro') { o.h = Math.max(0, (o.e - o.t) * 60); if (o.t >= o.e && !o.ya) { o.ya = true; this.ev('impacto', { o }); } if (o.t > o.e + .12) { this.quita(o, 'fin'); continue; } if (!o.ya) continue; }
      else {
        const cur = P.cur(o.s); if (o.tipo === 'cohete') { const q = this.K[o.obj]; if (q && !q.fuera) { const x = P.dif(o.s, q.s); o.d = amort(o.d, x < 45 && x > -4 ? q.d : P.lee(P.linea, o.s + 8) * .8, x < 20 ? 7 : 2.6, dt); } o.s = P.s(o.s + o.v * dt / Math.max(.3, 1 - cur * o.d)); o.dir = 0; if (o.t > 9) { this.quita(o, 'fin'); continue; } }
        else { if (o.tipo === 'balon') { o.d = amort(o.d, P.lee(P.linea, o.s + 14), 1.1, dt); o.dir = amort(o.dir, 0, 2, dt); } const ds = o.v * Math.cos(o.dir) / Math.max(.3, 1 - cur * o.d); o.s = P.s(o.s + ds * dt); o.d += o.v * Math.sin(o.dir) * dt; o.dir -= cur * ds * dt; const lm = P.an(o.s) + P.m - o.r; if (Math.abs(o.d) > lm) { if (P.es(P.libre, o.s)) { this.quita(o, 'fin'); continue; } o.d = Math.sign(o.d) * lm; o.dir = o.tipo === 'balon' ? -o.dir * .5 : Math.PI * (Math.abs(o.dir) > Math.PI / 2 ? Math.sign(o.dir) * 1 : 0) - (o.dir - Math.PI * (Math.abs(o.dir) > Math.PI / 2 ? Math.sign(o.dir) : 0)); o.reb++; this.ev('rebote', { o }); if (o.reb > 5) { this.quita(o, 'fin'); continue; } } if (o.t > (o.tipo === 'balon' ? 5.5 : 5)) { this.quita(o, 'fin'); continue; } }
        o.h = o.tipo === 'balon' ? Math.abs(Math.sin(o.t * 4.6)) * 1.5 : 0;
      }
      for (const k of this.K) {
        if (k.ajeno || k.fuera || k.fin || k.i === o.de && (o.tipo !== 'pizza' && o.tipo !== 'bola' || o.t < 1)) continue; if (k.i === o.de && o.tipo === 'bola' && !o.reb) continue;
        const x = P.dif(o.s, k.s), y = k.d - o.d; if (Math.abs(x) < o.r + 1.9 && Math.hypot(x, y) < o.r + 1 && k.h < (o.tipo === 'balon' || o.tipo === 'meteoro' ? 4 : 1.7)) { if (k.inm > 0 && k.auto <= 0) continue; this.golpe(k, o.tipo, o); if (o.tipo !== 'balon' && o.tipo !== 'meteoro') { this.ev('gasta', { o, local: 1 }); this.quita(o, 'golpe'); break; } }
      }
      if (this.O.includes(o) && o.tipo !== 'pizza' && o.tipo !== 'meteoro') for (const z of this.O) if (z.tipo === 'pizza' && z.t > .3 && Math.abs(P.dif(z.s, o.s)) < 1.8 && Math.abs(z.d - o.d) < 1.8) { this.quita(z, 'golpe'); if (o.tipo !== 'balon') this.quita(o, 'golpe'); break; }
    }
  }
  choques() {
    const P = this.P, K = this.K; for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
      const a = K[i], b = K[j]; if (a.ajeno && b.ajeno || a.fuera || b.fuera) continue; const x = P.dif(a.s, b.s); if (Math.abs(x) > 2.4) continue; const y = b.d - a.d, r = Math.hypot(x * .82, y), R = 1.95; if (r >= R || Math.abs(a.h - b.h) > 1.5) continue;
      const q = 1 / (r || .01), nx = x * .82 * q, ny = (r ? y : .01) * q, ov = R - r, ma = a.auto > 0 ? 9 : a.pes, mb = b.auto > 0 ? 9 : b.pes, wa = a.ajeno ? 0 : b.ajeno ? 1 : mb / (ma + mb), wb = b.ajeno ? 0 : a.ajeno ? 1 : ma / (ma + mb);
      a.s = P.s(a.s - nx * ov * wa); a.av -= nx * ov * wa; a.d -= ny * ov * wa; b.s = P.s(b.s + nx * ov * wb); b.av += nx * ov * wb; b.d += ny * ov * wb;
      if (a.auto > 0 && !b.ajeno) this.golpe(b, 'yefito', { de: a.i }); if (b.auto > 0 && !a.ajeno) this.golpe(a, 'yefito', { de: b.i });
      const rv = (b.v - a.v) * nx + (Math.sin(b.dir) * b.v - Math.sin(a.dir) * a.v) * ny; if (rv < 0) { const imp = -rv * .8; const em = (k, l, w) => { if (k.ajeno) return; k.v = Math.max(0, k.v + l * nx * imp * w * .6); k.dir += lim(l * ny * imp * w / Math.max(12, k.v), -.3, .3); }; em(a, -1, wa); em(b, 1, wb); if (imp > 2.4 && this.t - (a.tCh || -9) > .3) { a.tCh = this.t; this.ev('choque', { k: i, b: j, f: imp }); } }
    }
  }
  recoge() {
    const P = this.P, t = this.t; for (const k of this.K) {
      if (k.ajeno || k.fuera) continue; if (!this.sinObj && !k.fin) for (const c of P.cajas) if (this.cajaT[c.i] <= t && Math.abs(P.dif(c.s, k.s)) < 1.9 && Math.abs(c.d - k.d) < 1.9 && Math.abs(k.h - c.h) < 2.6) { this.cajaT[c.i] = t + 3; if (!k.item && k.ruleta <= 0) k.ruleta = k.bot ? 1.6 : 1.5; this.ev('caja', { k: k.i, i: c.i, local: 1 }); }
      if (k.mon < 10 || k.persona) for (const c of P.monedas) if (this.monT[c.i] <= t && Math.abs(P.dif(c.s, k.s)) < 1.7 && Math.abs(c.d - k.d) < 1.7 && Math.abs(k.h - c.h) < 2) { this.monT[c.i] = t + 9; k.mon = Math.min(10, k.mon + 1); this.ev('moneda', { k: k.i, i: c.i, local: 1 }); }
    }
  }
  ordena() { this.orden.sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.av - a.av); this.orden.forEach((k, i) => k.puesto = i); }
  /** al cerrar la carrera, quien falta queda según lo que avanzó */
  cierra() { this.ordena(); let u = this.t; for (const k of this.orden) if (!k.fin) { const falta = this.P.L * this.vueltas - k.av; k.est = this.t + Math.max(.3, falta / (k.vmax * .92)); u = k.est = Math.max(u + .05, k.est); } this.fase = 'fin'; }
}
/** monedas por carrera: el puesto, lo que juntaste en la pista y un extra por correr con otras personas */
export const premio = (puesto, mon, gente) => Math.min(60, ([44, 36, 30, 25, 21, 17, 14, 12][puesto] || 10) + Math.min(10, mon) + (gente > 1 ? 6 : 0));
export const PUNTOS = [15, 12, 10, 8, 6, 4, 2, 1];
export { paso };
