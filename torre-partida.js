/* Torre de Robots · una ronda: el reloj, los robots, quién sigue en pie y qué se le cuenta a la red.
   Cada persona calcula su propio robot; quien dirige la sala calcula además los bots y decide el final. La torre no viaja por la
   red porque todos la calculan igual. Todo lo que llega de afuera se revisa con topes antes de usarse. */
import { Nivel, azar, lim, giroCorto, PISOS, ALTO, CIMA, T_CIMA } from './torre-nivel.js';
import { Cuerpo, Bot, salida } from './torre-cuerpo.js';

const PASO = 1 / 60, CADA = 1 / 12, ATRASO = 0.17, NADIE = 0xffff;
export const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? lim(v, a, b) : d; }, ent = (v, a, b, d = 0) => Math.round(num(v, a, b, d));
export const PREVIA = 4;   // cuenta regresiva

export class Partida {
  /** o: {semilla, J:[{id,nombre,color,bot}], yo, jefe, nivel, T}  X: {suceso(e), manda(m), fotos(bytes), fin(orden)} */
  constructor(o, X) {
    this.X = X; this.semilla = o.semilla; this.nivel = o.nivel; this.jefe = !!o.jefe; this.yo = o.yo; this.N = new Nivel(o.semilla); this.T = o.T ?? -PREVIA; this.R = azar(o.semilla ^ 0x5bd1e995); this.acu = 0; this.tFoto = 0; this.err = 0; this.fuera = []; this.acabo = null; this.tFin = 0; this.seq = 0; this.avisoCima = false;
    this.jug = o.J.map((j, i) => {
      const s = salida(i, Math.max(o.J.length, 6), this.N), c = new Cuerpo(this.N, s.x, 0, s.z); c.rumbo = Math.atan2(-Math.cos(s.a), -Math.sin(s.a)); c.i = i; c.sup = this.N.suelo(s.x, s.z, -1, 1, this.T);
      const local = i === o.yo || j.bot && this.jefe;
      return { i, id: j.id, nombre: j.nombre, color: j.color, bot: !!j.bot, c, local, ia: local && j.bot ? new Bot(c, o.nivel, this.R) : null, buf: [], x: s.x, y: 0, z: s.z, rumbo: c.rumbo, vx: 0, vy: 0, vz: 0, aire: false, mareo: false, empujando: false, escudo: false, globo: false, vivo: true, tCae: 0, tiro: 0, piso: 0, maxY: 0, usado: 0 };
    });
    this.mio = o.yo >= 0 ? this.jug[o.yo] : null;
  }
  get vivos() { return this.jug.filter(j => j.vivo); }
  get enCorona() { return this.T > T_CIMA; }

  // ───────── avanzar ─────────
  avanza(dt) {
    if (this.acabo) { this.tFin += dt; this.aterriza(dt); }
    // el reloj se acerca de a poco al de quien dirige
    if (Math.abs(this.err) > 0.6) { this.T += this.err; this.err = 0; } else if (this.err) { const k = lim(this.err, -dt * 0.06, dt * 0.06); this.err -= k; dt = Math.max(0, dt + k); }
    this.acu += Math.min(dt, 2.5); let n = 0;
    while (this.acu >= PASO && n < 150) { this.acu -= PASO; n++; this.tic(); }
    if (this.T > T_CIMA - 1.5 && !this.avisoCima) { this.avisoCima = true; this.X.suceso({ t: 'cima' }); }
    if (!this.acabo) this.lejos(); this.tFoto += dt; if (this.tFoto >= CADA && this.X.fotos) { this.tFoto %= CADA; const b = this.foto(); if (b) this.X.fotos(b); }
    if (this.jefe && !this.acabo) this.revisaFin();
  }
  tic() {
    if (this.acabo) return; this.T += PASO; const T = this.T;
    for (const j of this.jug) {
      if (!j.local || !j.vivo) continue; const c = j.c;
      if (T < 0) { c.ent.x = c.ent.z = 0; c.ent.salta = false; }
      else if (j.ia) { const q = j.ia.paso(T, this.jug.filter(o => o !== j)); if (q === 'empuja') this.empuja(j); else if (q === 'usa') this.usa(j); }
      c.paso(T); c.separa(this.jug); this.toma(j); this.copia(j); this.eventos(j);
    }
  }
  copia(j) { const c = j.c; j.x = c.x; j.y = c.y; j.z = c.z; j.vx = c.vx; j.vy = c.vy; j.vz = c.vz; j.rumbo = c.rumbo; j.aire = !c.sup; j.mareo = c.mareo > 0; j.empujando = c.empujando > 0; j.escudo = c.escudo > 0; j.globo = c.globo > 0; j.maxY = c.maxY; j.piso = lim(Math.floor(c.maxY / ALTO + 0.02), 0, PISOS); }
  eventos(j) {
    const L = j.c.ev; if (!L.length) return; const nuevos = L.splice(0);
    for (const e of nuevos) {
      if (e.t === 'rompe') this.manda({ t: 'rom', i: e.i, T: r3(this.T) });
      if (e.t === 'fuera') { const q = this.T - j.c.tQuien < 6 ? j.c.quien : -1; this.manda({ t: 'cae', a: j.i, T: r3(this.T), q, m: r3(j.maxY) }); this.sacar(j.i, this.T, q); }
      else this.X.suceso({ ...e, j });
    }
  }
  manda(m) { if (this.X.manda) this.X.manda(m); }

  // ───────── acciones ─────────
  empuja(j = this.mio) {
    if (!j || !j.local || this.T < 0 || this.acabo || !j.c.empuja()) return false;
    for (const [i, x, z] of j.c.alcanza(this.jug.filter(o => o !== j))) this.golpea(i, x, z, 11, j.i);
    return true;
  }
  golpea(i, x, z, f, de) { const o = this.jug[i]; if (!o || !o.vivo) return; if (o.local) o.c.recibe(x, z, f, de, this.T); else { this.manda({ t: 'emp', a: i, x: r3(x), z: r3(z), f, de }); this.X.suceso({ t: 'choque', j: o }); } }
  usa(j = this.mio) {
    if (!j || !j.local || this.T < 0 || this.acabo) return ''; const q = j.c.usa(); if (!q) return '';
    if (q === 'onda') { this.X.suceso({ t: 'onda', j }); for (const o of this.jug) { const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz); if (o !== j && o.vivo && d < 6 && Math.abs(o.y - j.y) < 3) this.golpea(o.i, dx / (d || 1), dz / (d || 1), 13, j.i); } }
    this.manda({ t: 'uso', a: j.i, q }); return q;
  }
  toma(j) { const c = j.c; if (c.objeto || !c.vivo) return; this.N.capsulas.forEach((k, i) => { if (k.tomada || this.T > k.tCae || c.objeto) return; if (Math.abs(c.y + 0.7 - k.y) < 1.2 && Math.hypot(Math.cos(k.a) * k.r - c.x, Math.sin(k.a) * k.r - c.z) < 1.05) { k.tomada = true; c.objeto = k.que; this.manda({ t: 'cap', i }); this.X.suceso({ t: 'capsula', j, k }); } }); }
  sacar(i, T, q = -1) {
    const j = this.jug[i]; if (!j || !j.vivo) return; j.vivo = false; j.c.vivo = false; j.tCae = T; this.fuera.push(i); const otro = q >= 0 && q !== i ? this.jug[q] : null; if (otro) otro.tiro++;
    this.X.suceso({ t: 'eliminado', j, por: otro, quedan: this.vivos.length });
  }
  revisaFin() {
    const v = this.vivos, n = this.jug.length; if (v.length > 1 || n === 1 && v.length) { this.tDuda = 0; return; }
    this.tDuda = this.tDuda || this.T; if (this.X.manda && this.T - this.tDuda < 0.4 && v.length) return;   // por si otro cayó en el mismo instante
    const orden = this.orden(); this.manda({ t: 'fin', o: orden }); this.termina(orden);
  }
  orden() { return this.jug.slice().sort((a, b) => (b.vivo - a.vivo) || b.tCae - a.tCae || b.maxY - a.maxY).map(j => j.i); }
  termina(orden) { if (this.acabo) return; this.acabo = orden; this.tFin = 0; this.X.fin(orden); }

  /** la torre queda quieta y quien ganó termina de caer sobre lo que tenga debajo; si no hay nada, lo sostiene un globo */
  aterriza(dt) {
    const j = this.jug[this.acabo[0]]; if (!j || !j.vivo) return; j.vx = j.vz = 0; j.mareo = j.empujando = false; if (!j.aire) return;
    const p = this.N.suelo(j.x, j.z, j.y - 14, j.y + 0.6, this.T, 0.3); if (!p) { j.globo = true; return; } const y = this.N.altura(p, this.T); j.vy = Math.min(0, j.vy) - 25 * dt; j.y = Math.max(y, j.y + j.vy * dt); if (j.y <= y) { j.vy = 0; j.aire = j.globo = false; }
  }

  // ───────── red: fotos de posición ─────────
  /** 7 bytes de encabezado y 14 por robot. Encima de algo que se mueve se manda el lugar en reposo, para que nadie se vea flotando */
  foto() {
    const L = this.jug.filter(j => j.local && j.vivo); if (!L.length) return null; const B = new ArrayBuffer(7 + L.length * 14), v = new DataView(B); let o = 0;
    v.setUint16(o, this.seq++ & 65535); v.setInt32(o + 2, Math.round(this.T * 1000)); v.setUint8(o + 6, L.length); o = 7;
    for (const j of L) {
      const c = j.c, p = c.sup; let x = c.x, y = c.y, z = c.z; if (p && p.mov) { const k = this.N.corre(p, this.T), r = Math.hypot(x, z) - k.r, a = Math.atan2(z, x) - k.a; x = Math.cos(a) * r; z = Math.sin(a) * r; y -= k.y; }
      v.setUint8(o, j.i); v.setUint16(o + 1, p ? p.i : NADIE); v.setInt16(o + 3, lim(x * 200, -32000, 32000)); v.setInt16(o + 5, lim(y * 200, -32000, 32000)); v.setInt16(o + 7, lim(z * 200, -32000, 32000)); v.setInt8(o + 9, giroCorto(j.rumbo) * 40); v.setInt8(o + 10, lim(c.vx * 8, -127, 127)); v.setInt8(o + 11, lim(c.vy * 4.5, -127, 127)); v.setInt8(o + 12, lim(c.vz * 8, -127, 127));
      v.setUint8(o + 13, (j.mareo ? 1 : 0) | (j.empujando ? 2 : 0) | (j.escudo ? 4 : 0) | (j.globo ? 8 : 0)); o += 14;
    }
    return new Uint8Array(B);
  }
  /** manda(id) dice qué robots puede mover quien la envió */
  llegaFoto(d, puede) {
    if (d.byteLength < 7) return; const v = new DataView(d.buffer, d.byteOffset, d.byteLength), T = v.getInt32(2) / 1000, n = v.getUint8(6); if (d.byteLength < 7 + n * 14 || Math.abs(T - this.T) > 6) return;
    for (let k = 0, o = 7; k < n; k++, o += 14) {
      const j = this.jug[v.getUint8(o)]; if (!j || j.local || !j.vivo || !puede(j)) continue; const u = j.buf[j.buf.length - 1]; if (u && T <= u.T) continue; const s = v.getUint16(o + 1);
      j.buf.push({ T, p: s === NADIE ? null : this.N.pl[s] || null, x: v.getInt16(o + 3) / 200, y: v.getInt16(o + 5) / 200, z: v.getInt16(o + 7) / 200, g: v.getInt8(o + 9) / 40, vx: v.getInt8(o + 10) / 8, vy: v.getInt8(o + 11) / 4.5, vz: v.getInt8(o + 12) / 8, f: v.getUint8(o + 13) }); if (j.buf.length > 14) j.buf.shift();
    }
  }
  /** los robots de otros se dibujan un instante atrás, entre dos fotos conocidas */
  lejos() {
    const T = this.T - ATRASO; for (const j of this.jug) {
      if (j.local || !j.buf.length) continue; const B = j.buf; let k = B.length - 1; while (k > 0 && B[k].T > T) k--; const a = B[k], b = B[k + 1]; let x, y, z, g = a.g;
      if (b) { const q = lim((T - a.T) / (b.T - a.T || 1), 0, 1); if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 7) ({ x, y, z } = b); else { x = a.x + (b.x - a.x) * q; y = a.y + (b.y - a.y) * q; z = a.z + (b.z - a.z) * q; } g = a.g + giroCorto(b.g - a.g) * q; }
      else { const t = lim(T - a.T, 0, 0.3); x = a.x + a.vx * t; z = a.z + a.vz * t; y = a.y + (a.p ? 0 : a.vy * t - 12 * t * t); }
      const p = a.p; if (p && p.mov) { const c = this.N.corre(p, this.T), r = Math.hypot(x, z) + c.r, w = Math.atan2(z, x) + c.a; x = Math.cos(w) * r; z = Math.sin(w) * r; y += c.y; }
      j.x = x; j.y = y; j.z = z; j.vx = a.vx; j.vy = a.vy; j.vz = a.vz; j.rumbo = g; j.aire = !p; j.mareo = !!(a.f & 1); j.empujando = !!(a.f & 2); j.escudo = !!(a.f & 4); j.globo = !!(a.f & 8); if (p) j.maxY = Math.max(j.maxY, y); j.piso = lim(Math.floor(j.maxY / ALTO + 0.02), 0, PISOS);
    }
  }
  /** un mensaje de otra persona. puede(j): si quien lo manda maneja ese robot; esJefe: si dirige la sala */
  llega(m, puede, esJefe) {
    const j = this.jug[ent(m.a, 0, 99, -1)];
    if (m.t === 'rom') this.N.rompe(ent(m.i, 0, 9999), num(m.T, this.T - 3, this.T + 1, this.T));
    else if (m.t === 'cap') { const k = this.N.capsulas[ent(m.i, 0, 999)]; if (k) k.tomada = true; }
    else if (m.t === 'emp') { const de = this.jug[ent(m.de, 0, 99, -1)]; if (!j || !j.local || !de || !puede(de) || Math.hypot(de.x - j.x, de.z - j.z) > 9) return; const x = num(m.x, -1, 1), z = num(m.z, -1, 1); j.c.recibe(x, z, num(m.f, 0, 13, 11), de.i, this.T); }
    else if (m.t === 'uso') { if (j && !j.local && puede(j)) { const q = ['cohete', 'escudo', 'onda', 'globo'].find(q => q === m.q); if (q) this.X.suceso({ t: q === 'onda' ? 'onda' : 'usa', q, j }); } }
    else if (m.t === 'cae') { if (j && !j.local && puede(j)) { j.maxY = Math.max(j.maxY, num(m.m, 0, CIMA + 3)); this.sacar(j.i, num(m.T, 0, 999, this.T), ent(m.q, -1, 99, -1)); } }
    else if (m.t === 'fin' && esJefe && !this.acabo && Array.isArray(m.o)) { const o = [...new Set(m.o.map(i => ent(i, 0, 99, -1)))].filter(i => this.jug[i]); for (const q of this.jug) if (!o.includes(q.i)) o.push(q.i); for (const i of o.slice(1)) if (this.jug[i].vivo) this.sacar(i, this.T); this.termina(o); }
  }
  /** la lista oficial de caídos, por si se perdió un mensaje */
  pon(fuera) { for (const f of Array.isArray(fuera) ? fuera.slice(0, 20) : []) { const j = this.jug[ent(f && f[0], 0, 99, -1)]; if (j && j.vivo && j.i !== this.yo) this.sacar(j.i, num(f[1], 0, 999)); } }
  reloj(T) { this.err = lim(T - this.T, -600, 600); }
  /** quien dirigía se fue: los bots siguen desde donde estaban, ahora calculados aquí */
  asume(quedan) {
    this.jefe = true; for (const j of this.jug) if (j.vivo && !j.local) { if (j.bot) { const c = j.c; c.x = j.x; c.y = j.y + 0.05; c.z = j.z; c.vx = j.vx; c.vy = Math.max(j.vy, 0); c.vz = j.vz; c.rumbo = j.rumbo; c.sup = null; c.maxY = j.maxY; c.inmune = 1; j.local = true; j.ia = new Bot(c, this.nivel, this.R); } else if (!quedan(j.id)) this.sale(j.id); }
  }
  sale(id) { const j = this.jug.find(j => j.id === id); if (j && j.vivo && !j.local) { this.manda({ t: 'cae', a: j.i, T: r3(this.T), q: -1, m: r3(j.maxY) }); this.sacar(j.i, this.T); } }
}
const r3 = v => Math.round(v * 1000) / 1000;
/** monedas de la ronda: puesto, pisos subidos y rivales que tiraste */
export function monedas(P) { const j = P.mio; if (!j || !P.acabo) return 0; const n = P.jug.length, k = P.acabo.indexOf(j.i); if (n < 2) return Math.min(12, j.piso); const base = [30, 20, 14][k] ?? 6; return Math.min(60, Math.round((base + j.piso * 1.5 + Math.min(4, j.tiro) * 3) * (n < 4 ? 0.6 : 1))); }
