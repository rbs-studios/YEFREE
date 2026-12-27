/* YEFREE Party · las reglas del tablero. Quien dirige la sala avanza la partida y cada suceso sale con el estado completo;
   las demás pantallas solo lo muestran. Aquí no hay nada de dibujo ni de red. */
import { lim, ent, limpio, elige, baraja, COLORES } from './mate.js';
import { NODOS, CORONAS, PORTALES, distancias, antesDe } from './tablero.js';

export const PRECIO = 20, MAXOBJ = 2, PREMIO = [10, 6, 3, 1], RONDAS = [4, 6, 10];
export const OBJ = {
  doble: { n: 'Dado doble', e: '🎲', d: 'Tiras dos dados este turno.' },
  elige: { n: 'Dado a tu gusto', e: '🎯', d: 'Eliges el número, del 1 al 6.' },
  iman: { n: 'Imán', e: '🧲', d: 'Le quitas 4 tuercas a cada rival.' },
  trampa: { n: 'Cáscara', e: '🍌', d: 'La dejas en tu casilla. El primer rival que pase te paga 8 tuercas.' },
  cohete: { n: 'Cohete', e: '🚀', d: 'Te deja a 4 casillas de la corona.' }
};
const BOLSA = ['doble', 'doble', 'doble', 'elige', 'elige', 'iman', 'iman', 'trampa', 'trampa', 'cohete'];
export const SUERTES = ['hallazgo', 'fiesta', 'regalo', 'cohete', 'robo', 'cambio'], FALLAS = ['cortocircuito', 'reparto', 'salida', 'mudanza', 'impuesto'];
export const FASES = ['inicio', 'turno', 'anda', 'corona', 'trampa', 'cruce', 'cae', 'sig', 'mini', 'previa', 'jugando', 'cierre', 'bonos', 'podio', 'fin'];
/** cuánto dura en pantalla cada suceso, en segundos */
export const DURA = { presenta: 5.2, turno: 0.9, dado: 2.1, corona: 5.4, objeto: 2.3, trampa: 2.4, cae: 1.35, efecto: 3.3, portal: 2.2, ronda: 2.3, mres: 6, bono: 3.8, podio: 4 };
const PASO = 0.36;
export const duracion = v => !v ? 0 : v.t === 'anda' ? v.p.length * PASO + 0.25 : v.t === 'cae' && (v.k === 'u' || v.k === 'g') ? DURA.efecto : v.t === 'cae' && v.k === 'p' ? DURA.portal : DURA[v.t] || 0;

export class Partida {
  /** o: {J, rondas, jefe, minis:[ids], alMini(id, semilla)} */
  constructor(o) {
    this.jefe = !!o.jefe; this.X = o; this.n = 0; this.espera = 0; this.tP = 0; this.cola = [];
    this.E = o.E || { ronda: 1, rondas: o.rondas || 6, turno: 0, fase: 'inicio', orden: [0, 1, 2, 3], J: o.J.map(j => ({ id: j.id, nombre: j.nombre, color: j.color, bot: !!j.bot, pos: 0, tu: 10, co: 0, obj: [], gan: 0, mal: 0, cam: 0 })), corona: elige(CORONAS.filter(c => c !== 3 && c !== 30)), tr: {}, r: 0, i: 0, usa: 0, mini: '', sem: 0, listos: [0, 0, 0, 0], res: null };
    this.usados = [];
  }
  get act() { return this.E.i; }
  get doble() { return this.E.ronda > this.E.rondas - 2 && this.E.rondas > 3 ? 2 : 1; }
  /** clasificación: coronas y después tuercas */
  static puestos(J) { return J.map(a => 1 + J.filter(b => b.co > a.co || b.co === a.co && b.tu > a.tu).length); }
  di(v) { this.n++; this.v = v; this.espera = duracion(v); this.X.suceso && this.X.suceso(v, this.n); }

  avanza(dt) {
    if (!this.jefe) return; this.espera -= dt; if (this.espera > 0) return; this.tP += dt; const E = this.E, j = E.J[E.i];
    const pasa = f => { E.fase = f; this.tP = 0; };
    switch (E.fase) {
      case 'inicio': E.orden = baraja([0, 1, 2, 3]); E.turno = 0; E.i = E.orden[0]; pasa('turno'); this.di({ t: 'presenta' }); this.abre = 1; break;
      case 'turno':
        if (this.abre) { this.abre = 0; E.usa = 0; this.tP = 0; this.di({ t: 'turno', i: E.i }); break; }
        if (j.bot) { if (this.tP > 0.75) this.pideBot(); } else if (this.tP > 20) this.tira(); break;
      case 'anda': this.anda(); break;
      case 'corona': { j.tu -= PRECIO; j.co++; const de = E.corona, D = distancias(de); let L = CORONAS.filter(c => c !== de && D[c] > 6); if (!L.length) L = CORONAS.filter(c => c !== de); E.corona = elige(L); pasa(E.r > 0 ? 'anda' : 'cae'); this.di({ t: 'corona', i: E.i, de, a: E.corona }); break; }
      case 'trampa': { const d = E.tr[j.pos], q = Math.min(8, j.tu); delete E.tr[j.pos]; j.tu -= q; E.J[d].tu += q; pasa(E.r > 0 ? 'anda' : 'cae'); this.di({ t: 'trampa', i: E.i, d, q }); break; }
      case 'cruce': if (j.bot ? this.tP > 0.9 : this.tP > 12) this.elegir(this.rutaBot(j)); break;
      case 'cae': this.cae(j); break;
      case 'sig': E.turno++; if (E.turno < 4) { E.i = E.orden[E.turno]; pasa('turno'); this.abre = 1; } else pasa('mini'); break;
      case 'mini': { let L = this.X.minis.filter(m => !this.usados.includes(m)); if (!L.length) { this.usados = this.usados.slice(-2); L = this.X.minis.filter(m => !this.usados.includes(m)); } E.mini = elige(L); this.usados.push(E.mini); E.sem = 1 + Math.floor(Math.random() * 1.9e9); E.listos = E.J.map(p => p.bot ? 1 : 0); pasa('previa'); this.di({ t: 'mini', id: E.mini, s: E.sem }); break; }
      case 'previa': E.J.forEach((p, k) => { if (p.bot) E.listos[k] = 1; }); if (this.tP > 25 || this.tP > 3 && E.listos.every(Boolean)) { pasa('jugando'); this.di({ t: 'mgo' }); } break;
      case 'jugando': break; // lo cierra terminaMini
      case 'cierre': if (E.ronda >= E.rondas) { pasa('bonos'); this.bono = 0; break; } E.ronda++; E.turno = 0; E.i = E.orden[0]; E.res = null; pasa('turno'); this.abre = 1; this.di({ t: 'ronda' }); break;
      case 'bonos': {
        const B = [['gan', 'gan'], ['cam', 'cam'], ['mal', 'mal']]; if (!this.bol) this.bol = baraja(B).slice(0, 2); if (this.bono >= 2) { this.bol = null; pasa('podio'); break; }
        const [k] = this.bol[this.bono++], m = Math.max(...E.J.map(p => p[k])), L = E.J.map((p, i) => i).filter(i => m > 0 && E.J[i][k] === m); for (const i of L) E.J[i].co++; this.di({ t: 'bono', k, L, m }); break;
      }
      case 'podio': pasa('fin'); E.res = Partida.puestos(E.J); this.di({ t: 'podio' }); break;
    }
  }
  // ───────── un turno ─────────
  tira(num) {
    const E = this.E, k = E.usa, d = k === 'elige' ? [lim(num || 6, 1, 6)] : k === 'doble' ? [1, 2].map(() => 1 + Math.floor(Math.random() * 6)) : [1 + Math.floor(Math.random() * 6)];
    E.usa = 0; E.r = d.reduce((a, b) => a + b); E.fase = 'anda'; this.di({ t: 'dado', i: E.i, d, k: k === 'elige' ? 1 : 0 });
  }
  /** lo que pide quien tiene el turno. m: {a:'tira'|'obj'|'ruta'|'listo', ...} */
  pide(i, m) {
    const E = this.E, j = E.J[i]; if (!this.jefe || !j || !m) return;
    if (m.a === 'listo') { if (E.fase === 'previa' && !E.listos[i]) { E.listos[i] = 1; this.X.cambio && this.X.cambio(); } return; }
    if (i !== E.i || this.espera > 0.15) return;
    if (m.a === 'tira' && E.fase === 'turno' && !this.abre) { if (E.usa === 'elige') { const v = ent(m.v, 0, 6, 0); if (v) this.tira(v); } else this.tira(); }
    else if (m.a === 'obj' && E.fase === 'turno' && !this.abre && !E.usa) this.objeto(j, String(m.k));
    else if (m.a === 'ruta' && E.fase === 'cruce') { const s = ent(m.v, 0, NODOS.length - 1, -1); if (NODOS[j.pos].sig.includes(s)) this.elegir(s); }
  }
  objeto(j, k) {
    const q = j.obj.indexOf(k), E = this.E; if (q < 0 || !Object.hasOwn(OBJ, k) || k === 'trampa' && (E.tr[j.pos] !== undefined || j.pos === 0)) return false; j.obj.splice(q, 1); this.tP = 0; const v = { t: 'objeto', i: E.i, k };
    if (k === 'doble' || k === 'elige') E.usa = k; else E.usa = 1;
    if (k === 'iman') { v.q = E.J.map((p, i) => i === E.i ? 0 : Math.min(4, p.tu)); E.J.forEach((p, i) => { p.tu -= v.q[i]; j.tu += v.q[i]; }); }
    else if (k === 'trampa') E.tr[j.pos] = E.i; else if (k === 'cohete') v.a = j.pos = antesDe(E.corona, 4);
    this.di(v); return true;
  }
  anda() {
    const E = this.E, j = E.J[E.i], p = []; let f = '';
    while (E.r > 0 && !f) {
      const S = NODOS[j.pos].sig; let s = S[0]; if (S.length > 1) { if (this.ruta === undefined) { f = 'cruce'; break; } s = this.ruta; this.ruta = undefined; }
      j.pos = s; j.cam++; p.push(s); E.r--; if (E.tr[s] !== undefined && E.tr[s] !== E.i) f = 'trampa'; if (s === E.corona && j.tu >= PRECIO) f = 'corona';
    }
    E.fase = f || 'cae'; this.tP = 0; if (p.length) this.di({ t: 'anda', i: E.i, p, r: E.r }); else if (f === 'cruce') this.X.cambio && this.X.cambio();
  }
  elegir(s) { this.ruta = s; this.E.fase = 'anda'; this.anda(); }
  cae(j) {
    const E = this.E, i = E.i, t = NODOS[j.pos].t, m = this.doble, v = { t: 'cae', i, k: t }; E.fase = 'sig'; this.tP = 0;
    const da = (p, n) => { p.tu = Math.max(0, p.tu + n); }, dale = () => { const k = elige(BOLSA); if (j.obj.length >= MAXOBJ) return ''; j.obj.push(k); return k; };
    if (t === 'a' || t === 's') { v.q = 3 * m; da(j, v.q); } else if (t === 'r') { v.q = -Math.min(j.tu, 3 * m); da(j, v.q); j.mal++; }
    else if (t === 'o') { v.o = dale(); if (!v.o) { v.q = 5; da(j, 5); } }
    else if (t === 'p') v.a = j.pos = PORTALES[(PORTALES.indexOf(j.pos) + 1) % PORTALES.length];
    else if (t === 'u') {
      let s = elige(SUERTES); const rico = E.J.map((p, k) => k).filter(k => k !== i && E.J[k].tu > 0).sort((a, b) => E.J[b].tu - E.J[a].tu)[0]; if (s === 'robo' && rico === undefined || s === 'regalo' && j.obj.length >= MAXOBJ) s = 'hallazgo'; v.s = s;
      if (s === 'hallazgo') da(j, v.q = 8); else if (s === 'fiesta') { v.q = 5; E.J.forEach(p => da(p, 5)); } else if (s === 'regalo') v.o = dale(); else if (s === 'cohete') v.a = j.pos = antesDe(E.corona, 4);
      else if (s === 'robo') { v.d = rico; v.q = Math.min(7, E.J[rico].tu); da(E.J[rico], -v.q); da(j, v.q); } else { const L = [0, 1, 2, 3].filter(k => k !== i); v.d = elige(L); const a = j.pos; j.pos = E.J[v.d].pos; E.J[v.d].pos = a; v.a = j.pos; v.b = a; }
    } else {
      const s = v.s = elige(FALLAS); j.mal++; if (s === 'cortocircuito') { v.q = -Math.min(8, j.tu); da(j, v.q); } else if (s === 'salida') v.a = j.pos = 0; else if (s === 'mudanza') { v.de = E.corona; v.a = E.corona = elige(CORONAS.filter(c => c !== E.corona)); }
      else if (s === 'impuesto') { v.q = -4; E.J.forEach(p => da(p, -4)); } else { const q = Math.min(3, Math.floor(j.tu / 3)); v.q = q; E.J.forEach((p, k) => da(p, k === i ? -3 * q : q)); }
    }
    this.di(v);
  }
  // ───────── bots del tablero ─────────
  rutaBot(j) { const S = NODOS[j.pos].sig, D = distancias(this.E.corona); return j.tu >= PRECIO - 4 ? S.reduce((a, b) => D[b] < D[a] ? b : a) : elige(S); }
  pideBot() {
    const E = this.E, j = E.J[E.i], D = distancias(E.corona)[j.pos], rico = j.tu >= PRECIO, hay = k => j.obj.includes(k); if (E.usa === 'elige') { let b = 6; if (rico && D <= 6) b = D; else for (let n = 1, m = -9; n <= 6; n++) { let p = j.pos; for (let k = 0; k < n; k++) p = NODOS[p].sig[0]; const v = { a: 3, o: 4, u: 3, r: -3, g: -5, p: 1, s: 3 }[NODOS[p].t] + n * 0.1; if (v > m) { m = v; b = n; } } this.tira(b); return; }
    if (!E.usa && Math.random() < 0.8) { const k = rico && D > 6 && hay('cohete') ? 'cohete' : hay('iman') && E.J.some((p, i) => i !== E.i && p.tu > 3) ? 'iman' : hay('trampa') && j.pos !== 0 ? 'trampa' : D > 5 && hay('doble') ? 'doble' : hay('elige') ? 'elige' : ''; if (k && this.objeto(j, k)) return; } this.tira();
  }
  /** P: puesto de cada quien en el minijuego (1 a 4, con empates) */
  terminaMini(P) { const E = this.E; if (!this.jefe || E.fase !== 'jugando') return; const q = P.map(p => PREMIO[lim(p, 1, 4) - 1]); E.J.forEach((j, i) => { j.tu += q[i]; if (P[i] === 1) j.gan++; }); E.res = P.slice(); E.fase = 'cierre'; this.tP = 0; this.di({ t: 'mres', P: P.slice(), q }); }

  /** si quien dirigía se fue, esta pantalla sigue la partida desde el último estado */
  asume(resto = 0) { this.jefe = true; this.tP = 0; this.espera = Math.max(0.4, resto); this.abre = this.E.fase === 'turno' && this.v && ['cae', 'ronda', 'presenta'].includes(this.v.t) ? 1 : 0; if (this.E.fase === 'bonos') { this.bol = null; this.bono = 2; } }
  recibe(n, v, E) { this.n = n; this.v = v; if (E) this.E = E; }
}
/** monedas de YEFREE al terminar */
export const monedas = (puesto, rondas) => { const k = rondas <= 4 ? 0.65 : 1; return Math.round([60, 45, 32, 22][lim(puesto, 1, 4) - 1] * k); };

// ───────── lectura segura de lo que llega ─────────
const nodo = v => ent(v, 0, NODOS.length - 1), quien = v => ent(v, 0, 3);
export function leeEstado(o, minis) {
  if (!o || typeof o !== 'object' || !Array.isArray(o.J) || o.J.length !== 4) return null;
  const J = o.J.map(p => { p = p || {}; return { id: limpio(p.id, 8), nombre: limpio(p.nombre, 16) || 'Robot', color: ent(p.color, 0, COLORES.length - 1), bot: !!p.bot, pos: nodo(p.pos), tu: ent(p.tu, 0, 999), co: ent(p.co, 0, 99), obj: (Array.isArray(p.obj) ? p.obj : []).filter(k => typeof k === 'string' && Object.hasOwn(OBJ, k)).slice(0, MAXOBJ), gan: ent(p.gan, 0, 99), mal: ent(p.mal, 0, 99), cam: ent(p.cam, 0, 999) }; });
  const tr = {}; if (o.tr && typeof o.tr === 'object') for (const k of Object.keys(o.tr).slice(0, 20)) if (/^\d+$/.test(k)) tr[nodo(k)] = quien(o.tr[k]); const or = Array.isArray(o.orden) ? o.orden.map(quien) : [];
  return { ronda: ent(o.ronda, 1, 20, 1), rondas: ent(o.rondas, 1, 20, 6), turno: ent(o.turno, 0, 4), fase: FASES.includes(o.fase) ? o.fase : 'turno', orden: new Set(or).size === 4 && or.length === 4 ? or : [0, 1, 2, 3], J, corona: nodo(o.corona), tr, r: ent(o.r, 0, 12), i: quien(o.i), usa: o.usa === 'doble' || o.usa === 'elige' ? o.usa : o.usa ? 1 : 0, mini: minis.includes(o.mini) ? o.mini : '', sem: ent(o.sem, 0, 2e9), listos: [0, 1, 2, 3].map(i => Array.isArray(o.listos) && o.listos[i] ? 1 : 0), res: Array.isArray(o.res) && o.res.length === 4 ? o.res.map(x => ent(x, 1, 4, 4)) : null };
}
const TV = ['presenta', 'turno', 'anda', 'dado', 'corona', 'objeto', 'trampa', 'cae', 'ronda', 'mini', 'mgo', 'mres', 'bono', 'podio'];
export function leeSuceso(v, minis) {
  if (!v || typeof v !== 'object' || !TV.includes(v.t)) return null; const r = { t: v.t, i: quien(v.i) };
  const L = (a, f, n) => (Array.isArray(a) ? a : []).slice(0, n).map(f), q = x => ent(x, -99, 99);
  if (v.t === 'anda') { r.p = L(v.p, nodo, 12); r.r = ent(v.r, 0, 12); if (!r.p.length) return null; } else if (v.t === 'dado') { r.d = L(v.d, x => ent(x, 1, 6, 1), 2); r.k = v.k ? 1 : 0; if (!r.d.length) return null; } else if (v.t === 'corona') { r.de = nodo(v.de); r.a = nodo(v.a); }
  else if (v.t === 'objeto') { if (typeof v.k !== 'string' || !Object.hasOwn(OBJ, v.k)) return null; r.k = v.k; if (v.k === 'iman') { r.q = L(v.q, q, 4); if (r.q.length < 4) return null; } if (v.a !== undefined) r.a = nodo(v.a); } else if (v.t === 'trampa') { r.d = quien(v.d); r.q = q(v.q); }
  else if (v.t === 'cae') { r.k = 'saruogp'.includes(v.k) && String(v.k).length === 1 ? v.k : 'a'; if (v.q !== undefined) r.q = q(v.q); r.o = typeof v.o === 'string' && Object.hasOwn(OBJ, v.o) ? v.o : ''; if (r.k === 'u') r.s = SUERTES.includes(v.s) ? v.s : SUERTES[0]; if (r.k === 'g') r.s = FALLAS.includes(v.s) ? v.s : FALLAS[0]; for (const k of ['a', 'b', 'de']) if (v[k] !== undefined) r[k] = nodo(v[k]); if (v.d !== undefined) r.d = quien(v.d); }
  else if (v.t === 'mini') { if (!minis.includes(v.id)) return null; r.id = v.id; r.s = ent(v.s, 1, 2e9, 1); } else if (v.t === 'mres') { r.P = L(v.P, x => ent(x, 1, 4, 4), 4); r.q = L(v.q, q, 4); if (r.P.length < 4 || r.q.length < 4) return null; } else if (v.t === 'bono') { r.k = ['gan', 'cam', 'mal'].includes(v.k) ? v.k : 'gan'; r.L = L(v.L, quien, 4); r.m = ent(v.m, 0, 999); }
  return r;
}
