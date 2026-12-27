/* YEFREE Kart · carreras en línea por MQTT, el mismo servicio público que ya usan la isla, Rivals y Golazo.
   Cada persona simula su propio kart y avisa 15 veces por segundo dónde va; quien creó la sala simula además a los bots. Quien
   recibe un golpe es quien decide si le dio. Si se va quien creó la sala, otra persona sigue con los bots desde donde estaban.
   Todo lo que llega de afuera se revisa: números con tope, textos recortados y nada se inserta como HTML. */
import { deGrupo, espera } from '../../grupo-sala.js';
import { lim, amort, angDif } from './mate.js';
import { KARTS, RUEDAS, COLORES, BOTS, propio } from './garaje.js';
import { DEFS } from './pistas.js';
import { OBJ } from './carrera.js';

const BASE = 'yefree/global/kart/v1', LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const MAX = 8, FRASES = ['¡Buena carrera!', '¡Uy, por poco!', '¡Revancha!', '¿Quién lanzó eso?', '¡Te alcanzo!', '¡Vamos, vamos!'];
const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? lim(v, a, b) : d; }, ent = (v, a, b, d = 0) => Math.round(num(v, a, b, d)), uno = (v, L, d) => L.includes(v) ? v : d, r2 = v => Math.round(v * 100) / 100;
export const texto = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const idOk = v => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v), ahora = () => performance.now() / 1000;
export const salaOk = v => typeof v === 'string' && /^[A-HJ-NP-Z2-9]{5}$/.test(v), limpiaCodigo = v => String(v || '').toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 5);
const azarDe = (L, n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => L[b % L.length]).join(''); };
export const codigo = () => azarDe('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 5);
const PISTAS = DEFS.map(d => d.id), TIPOS = ['bola', 'pizza', 'cohete', 'balon', 'meteoro'];
export const ficha = o => ({ id: idOk(o?.id) ? o.id : '', nombre: texto(o?.nombre, 16) || 'Jugador', kart: propio(KARTS, o?.kart) ? o.kart : 'clasico', ruedas: propio(RUEDAS, o?.ruedas) ? o.ruedas : 'calle', color: uno(o?.color, COLORES, COLORES[0]) });
export const ajustes = c => ({ pista: uno(c?.pista, PISTAS, 'nieve'), vueltas: ent(c?.vueltas, 1, 5, 3), dif: uno(num(c?.dif, 0, 1, .6), [.25, .6, .95], .6), bots: c?.bots === 0 || c?.bots === false ? 0 : 1 });

/** la librería de red solo se descarga cuando alguien entra a jugar en línea */
export const traeMqtt = () => globalThis.mqtt ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = 'https://unpkg.com/mqtt@5.18.1/dist/mqtt.min.js'; s.onload = () => ok(!!globalThis.mqtt); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); setTimeout(() => ok(!!globalThis.mqtt), 15000); });
const lee = d => { if (d.length > 9000) return null; try { const o = JSON.parse(new TextDecoder().decode(d)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };

export class Canal {
  constructor() { this.oyen = []; this.c = null; this.listo = false; }
  conecta(alCambiar) { let url = 'wss://broker.emqx.io:8084/mqtt'; if (LOCAL) { const p = new URLSearchParams(location.search).get('broker'); if (p && /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(p)) url = p; } const c = this.c = globalThis.mqtt.connect(url, { clientId: 'yk_' + azarDe('abcdefghijkmnpqrstuvwxyz23456789', 12), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 12000 }), di = v => { this.listo = v; alCambiar(v); }; c.on('connect', () => di(true)); c.on('close', () => di(false)); c.on('error', e => console.info('red:', e && e.message)); c.on('message', (t, d) => { for (const o of [...this.oyen]) if (o.t === t) { try { o.f(d); } catch (e) { console.info('mensaje de red descartado:', e.message); } } }); }
  oye(t, f, qos = 0) { const o = { t, f }; this.oyen.push(o); this.c.subscribe(t, { qos }); return () => { this.oyen = this.oyen.filter(x => x !== o); if (!this.oyen.some(x => x.t === t) && this.c) this.c.unsubscribe(t); }; }
  di(t, d, qos = 0) { if (!this.c || !this.c.connected && !qos) return; this.c.publish(t, d instanceof Uint8Array ? (globalThis.Buffer ? globalThis.Buffer.from(d.buffer, d.byteOffset, d.byteLength) : d) : JSON.stringify(d), { qos }); }
  cierra() { try { this.c?.end(true); } catch (e) { } this.c = null; this.listo = false; this.oyen = []; }
}

/** lista de salas abiertas */
export class Salas {
  constructor(canal, alCambiar) { this.m = new Map(); this.f = canal.oye(BASE + '/salas', d => { const o = lee(d); if (!o || !salaOk(o.s)) return; if (o.fin) this.m.delete(o.s); else { if (this.m.size > 60 && !this.m.has(o.s)) return; const a = ajustes(o); this.m.set(o.s, { s: o.s, h: texto(o.h, 16) || 'Alguien', c: ent(o.c, 1, MAX, 1), e: o.e === 'carrera' ? 'carrera' : 'sala', pista: a.pista, vueltas: a.vueltas, t: Date.now() }); } alCambiar(); }); this.r = setInterval(() => { let c = 0; for (const [k, s] of this.m) if (Date.now() - s.t > 8000) { this.m.delete(k); c = 1; } if (c) alCambiar(); }, 1000); }
  get lista() { return [...this.m.values()].sort((a, b) => (a.e === 'sala' ? 0 : 1) - (b.e === 'sala' ? 0 : 1) || b.c - a.c); }
  cierra() { clearInterval(this.r); this.f(); }
}

// ───────── foto de los karts, en binario ─────────
const POR = 24;
export function foto(id, ep, t, K) {
  const B = new Uint8Array(16 + K.length * POR), v = new DataView(B.buffer); v.setUint8(0, 1); v.setUint8(1, ep & 255); for (let i = 0; i < 8; i++) B[2 + i] = id.charCodeAt(i); v.setFloat32(10, t); v.setUint8(14, K.length); let o = 16; const i16 = (p, x) => v.setInt16(o + p, Math.round(lim(x, -32767, 32767)));
  for (const k of K) { v.setUint8(o, k.i); v.setInt8(o + 1, Math.round(k.giro * 100)); v.setUint16(o + 2, Math.round(k.s * 40)); i16(4, k.d * 1000); i16(6, k.h * 200); i16(8, k.vh * 200); i16(10, angDif(0, k.psi) * 10000); i16(12, angDif(0, k.dir) * 10000); i16(14, k.v * 400); v.setUint8(o + 16, (k.aire ? 1 : 0) | (k.derr > 0 ? 2 : k.derr < 0 ? 4 : 0) | (k.trompo > 0 ? 8 : 0) | (k.escudo > 0 ? 16 : 0) | (k.caos > 0 ? 32 : 0) | (k.auto > 0 ? 64 : 0) | (k.cae ? 128 : 0)); v.setUint8(o + 17, k.nivel | (k.tur > 0 ? 4 : 0) | (k.fuera > 0 ? 8 : 0) | (k.inm > 0 ? 16 : 0) | (k.truco ? 32 : 0)); v.setUint8(o + 18, Math.round(k.kt * 100)); v.setUint8(o + 19, k.mon); v.setFloat32(o + 20, k.av); o += POR; } return B;
}
export function leeFoto(d) {
  if (d.byteLength < 16 || d.byteLength > 16 + MAX * POR) return null; const v = new DataView(d.buffer, d.byteOffset, d.byteLength); if (v.getUint8(0) !== 1) return null; const f = { ep: v.getUint8(1), id: String.fromCharCode(...d.subarray(2, 10)), t: v.getFloat32(10), K: [] }, n = v.getUint8(14); if (!idOk(f.id) || !Number.isFinite(f.t) || d.byteLength !== 16 + n * POR) return null; let o = 16; const i16 = p => v.getInt16(o + p);
  for (let i = 0; i < n; i++) { const a = v.getUint8(o + 16), b = v.getUint8(o + 17); f.K.push({ i: v.getUint8(o), giro: lim(v.getInt8(o + 1) / 100, -1, 1), s: v.getUint16(o + 2) / 40, d: lim(i16(4) / 1000, -25, 25), h: i16(6) / 200, vh: i16(8) / 200, psi: i16(10) / 10000, dir: i16(12) / 10000, v: lim(i16(14) / 400, -12, 60), aire: !!(a & 1), derr: a & 2 ? 1 : a & 4 ? -1 : 0, trompo: !!(a & 8), escudo: !!(a & 16), caos: !!(a & 32), auto: !!(a & 64), cae: !!(a & 128), nivel: b & 3, tur: !!(b & 4), fuera: !!(b & 8), inm: !!(b & 16), truco: !!(b & 32), kt: v.getUint8(o + 18) / 100, mon: Math.min(10, v.getUint8(o + 19)), av: num(v.getFloat32(o + 20), -9e3, 9e4) }); o += POR; } return f;
}

// ───────── una sala ─────────
export class Red {
  /** X: persona(), pinta(), aviso(t), llena(), noExiste(), arma(cfg, parrilla), larga(), fin(R), cambiaDuenos() */
  constructor(X, canal) { this.X = X; this.c = canal; this.yo = Red.miId || (Red.miId = azarDe('abcdefghijkmnpqrstuvwxyz23456789', 8)); this.sala = ''; this.jefe = ''; this.anf = false; this.ep = 0; this.P = new Map(); this.cfg = ajustes(); this.estado = 'sala'; this.t0 = ahora(); this.tJefe = 0; this.fuera = []; this.C = null; this.F = []; this.n = 0; this.q = 0; this.vistos = new Set(); }
  get tp() { return BASE + '/s/' + this.sala; }
  get gente() { return [...this.P.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)); }
  entra(sala, crea, cfg) { this.sala = sala; const yo = this.mio = ficha({ ...this.X.persona(), id: this.yo }); this.anf = !!crea; if (crea) { this.jefe = this.yo; this.cfg = ajustes(cfg); yo.o = 0; yo.v = ahora(); this.P.set(this.yo, yo); } this.fuera = [this.c.oye(this.tp + '/m', d => this.mensaje(lee(d)), 1), this.c.oye(this.tp + '/f', d => this.llegaFoto(d))]; this.k = 0; this.lat = setInterval(() => this.latido(), 1000); this.latido(); }
  manda(o, qos = 1) { o.id = this.yo; this.c.di(this.tp + '/m', o, qos); }
  difunde() { if (this.anf) this.manda({ t: 'sala', ep: this.ep, cfg: this.cfg, e: this.estado, cu: this.cuenta ? Math.max(0, r2(this.cuenta - ahora())) : 0, P: this.gente.map(p => ({ ...p, v: undefined })) }, 0); }
  latido() {
    const t = ahora(); this.k++; if (this.anf) { this.mio.v = t; for (const [id, p] of this.P) if (id !== this.yo && t - p.v > 9) this.sale(id); if (this.k % 2 === 1) this.difunde(); if (this.k % 3 === 1 && !deGrupo(this.sala)) this.c.di(BASE + '/salas', { s: this.sala, h: this.mio.nombre, c: this.P.size, e: this.estado, pista: this.cfg.pista, vueltas: this.cfg.vueltas }); if (this.espera && t > this.espera) this.larga(); if (this.cuenta && t > this.cuenta && this.estado === 'sala') this.empieza(); }
    else { this.manda({ t: 'hola', j: this.mio }, 0); if (this.jefe && t - this.tJefe > 5) { const L = this.gente.filter(p => p.id !== this.jefe && (p.id === this.yo || t - (p.v || 0) < 7)), k = L.findIndex(p => p.id === this.yo); if (k >= 0 && t - this.tJefe > 5 + k * 1.7) this.asume(); } if (!this.jefe && t - this.t0 > espera(this.sala, 7)) { this.X.noExiste(); return; } } this.X.pinta();
  }
  cambia(o) { Object.assign(this.mio, ficha({ ...this.mio, ...o })); if (this.anf) this.difunde(); else this.manda({ t: 'hola', j: this.mio }); this.X.pinta(); }
  ajusta(o) { if (!this.anf) return; this.cfg = ajustes({ ...this.cfg, ...o }); this.difunde(); this.X.pinta(); }
  sale(id) { const p = this.P.get(id); if (!p) return; this.P.delete(id); if (this.C) this.X.aviso(p.nombre + ' salió de la carrera'); this.duenos(); if (this.anf) { this.difunde(); this.faltan?.delete(id); this.revisaListos(); } this.X.pinta(); }
  /** de quién es cada kart: el suyo si sigue en la sala; los demás los mueve quien dirige */
  duenos() { const C = this.C; if (!C) return; let c = 0; for (const k of C.K) { const aqui = k.dueno && this.P.has(k.dueno), aj = aqui ? k.dueno !== this.yo : !this.anf; if (!aqui && k.dueno && !k.bot) { k.bot = true; k.persona = false; c = 1; } if (k.ajeno !== aj) { k.ajeno = aj; k.red = null; if (!aj) for (const n of ['trompo', 'escudo', 'caos', 'auto', 'fuera']) if (k[n] > .5) k[n] = .5; } } if (c) this.X.pinta(); }
  asume() { const j = this.P.get(this.jefe); this.P.delete(this.jefe); this.anf = true; this.jefe = this.yo; this.ep += this.C ? 0 : 1; this.gen = (this.gen || 0) + 1; for (const p of this.P.values()) p.v = ahora(); this.duenos(); this.difunde(); if (j) this.X.aviso(j.nombre + ' salió. Ahora diriges la sala'); if (this.C && this.C.fase === 'espera') this.espera = ahora() + 4; this.X.pinta(); }
  mensaje(o) {
    if (!o || !idOk(o.id) || o.id === this.yo) return; const t = ahora(), p = this.P.get(o.id); if (p) p.v = t;
    if (o.t === 'hola') { if (!this.anf) return; const f = ficha({ ...o.j, id: o.id }); if (!p) { if (this.P.size >= MAX) { this.manda({ t: 'llena', a: o.id }); return; } f.o = 1 + Math.max(0, ...this.gente.map(q => q.o || 0)); f.v = t; this.P.set(o.id, f); this.X.aviso(f.nombre + ' entró a la sala'); this.difunde(); } else { const a = JSON.stringify(ficha(p)); Object.assign(p, f); if (a !== JSON.stringify(f)) this.difunde(); } this.X.pinta(); }
    else if (o.t === 'chau') { if (o.id === this.jefe) this.tJefe = t - 5; else if (p) { if (this.anf) this.sale(o.id); else { this.P.delete(o.id); this.duenos(); this.X.pinta(); } } }
    else if (o.t === 'llena') { if (o.a === this.yo && !this.P.has(this.yo)) this.X.llena(); }
    else if (o.t === 'fr') { if (p && !(p.fr > t)) { p.fr = t + .9; this.X.aviso(p.nombre + ': ' + FRASES[ent(o.k, 0, FRASES.length - 1)]); } }
    else if (o.t === 'sala') {
      const ep = ent(o.ep, 0, 9999); if (this.anf) { if (ep > this.ep || ep === this.ep && o.id < this.yo) { this.anf = false; this.cuenta = this.espera = 0; } else return; } else if (this.jefe && o.id !== this.jefe && ep < this.ep) return;
      const camb = this.jefe !== o.id; this.jefe = o.id; this.tJefe = t; this.ep = ep; this.cfg = ajustes(o.cfg); this.cuenta = num(o.cu, 0, 60) ? t + num(o.cu, 0, 60) : 0; const V = new Map(); for (const q of (Array.isArray(o.P) ? o.P : []).slice(0, MAX)) { const f = ficha(q); if (!f.id) continue; f.o = ent(q.o, 0, 999); f.v = this.P.get(f.id)?.v ?? t; if (f.id === this.yo) this.mio.o = f.o; V.set(f.id, f.id === this.yo ? this.mio : f); } if (V.has(o.id)) V.get(o.id).v = t; const antes = this.P; this.P = V; for (const [id, q] of antes) if (!V.has(id) && id !== this.yo && this.C) this.X.aviso(q.nombre + ' salió de la carrera'); this.estado = o.e === 'carrera' ? 'carrera' : 'sala'; if (camb || antes.size !== V.size) this.duenos(); this.X.pinta();
    }
    else if (o.t === 'va' && o.id === this.jefe && !this.anf) { this.tJefe = t; this.ep = ent(o.ep, 0, 9999); this.cfg = ajustes(o.cfg); const G = this.parrilla(o.G); if (!G.some(g => g.dueno === this.yo)) return; this.estado = 'carrera'; this.prepara(G); }
    else if (o.t === 'listo' && this.anf && o.ep === this.ep) { this.faltan?.delete(o.id); this.revisaListos(); }
    else if (o.t === 'ya' && o.id === this.jefe && o.ep === this.ep && this.C && this.C.fase === 'espera') this.X.larga();
    else if (o.t === 'ev' && p && this.C && o.ep === this.ep) { const q = o.id + ent(o.q, 0, 1e6); if (this.vistos.has(q)) return; this.vistos.add(q); if (Array.isArray(o.L)) for (const e of o.L.slice(0, 40)) this.suceso(e, o.id); }
    else if (o.t === 'fin' && o.id === this.jefe && o.ep === this.ep && this.C) { const R = (Array.isArray(o.R) ? o.R : []).slice(0, MAX).map(x => ({ i: ent(x?.i, 0, MAX - 1), t: num(x?.t, 0, 3600), est: x?.est ? 1 : 0 })); this.estado = 'sala'; this.X.fin(R); }
  }
  parrilla(L) { const u = new Set(); return (Array.isArray(L) ? L : []).slice(0, MAX).map((g, i) => { const f = ficha(g), d = idOk(g?.dueno) && !u.has(g.dueno) ? g.dueno : ''; if (d) u.add(d); return { ...f, id: 'k' + i, dueno: d, bot: !d }; }); }
  empieza() {
    if (!this.anf || this.estado !== 'sala') return; this.cuenta = 0; const G = [], usados = new Set(this.gente.map(p => p.nombre)), nom = BOTS.filter(b => !usados.has(b)).sort(() => Math.random() - .5), K = Object.keys(KARTS), R = Object.keys(RUEDAS); const n = this.cfg.bots ? MAX : Math.max(2, this.P.size); for (let i = 0; i < n - this.P.size; i++) G.push({ nombre: nom[i], kart: K[Math.random() * K.length | 0], ruedas: R[Math.random() * R.length | 0], color: COLORES[(i * 5 + this.ep) % COLORES.length], dueno: '' }); const pe = this.gente.sort(() => Math.random() - .5); for (const p of pe) G.push({ ...ficha(p), dueno: p.id });
    this.ep++; this.estado = 'carrera'; this.manda({ t: 'va', ep: this.ep, cfg: this.cfg, G }); this.faltan = new Set(this.P.keys()); this.espera = ahora() + 25; this.difunde(); this.prepara(this.parrilla(G));
  }
  async prepara(G) { const ep = this.ep; this.C = null; this.F = []; this.vistos.clear(); this.finR = 0; const C = await this.X.arma(this.cfg, G); if (this.ep !== ep || !this.sala || !C) return; this.C = C; this.duenos(); if (this.anf) { this.faltan.delete(this.yo); this.revisaListos(); } else this.manda({ t: 'listo', ep }); }
  revisaListos() { if (this.anf && this.faltan && !this.faltan.size && this.C && this.C.fase === 'espera') this.larga(); }
  larga() { this.espera = 0; this.faltan = null; if (!this.C || this.C.fase !== 'espera') { if (!this.C) this.espera = ahora() + 5; return; } this.manda({ t: 'ya', ep: this.ep }); this.X.larga(); }

  // ── durante la carrera
  /** sucesos propios que los demás tienen que saber */
  anota(e) { const C = this.C; if (!C) return; if (e.t === 'meta') { const k = C.K[e.k]; if (!k.ajeno) this.F.push({ e: 'm', k: e.k, t: r2(e.t * 1) }); return; } if (!e.local) return; if (e.t === 'lanza') { const o = e.o; this.F.push({ e: 'l', T: o.tipo, k: o.de, i: o.id, s: r2(o.s), d: r2(o.d), r: r2(o.dir), v: r2(o.v), o: o.obj, x: o.e }); } else if (e.t === 'gasta') this.F.push({ e: 'g', i: e.o.id }); else if (e.t === 'caos') this.F.push({ e: 'c', k: e.k }); else if (e.t === 'caja' || e.t === 'moneda') this.F.push({ e: e.t === 'caja' ? 'b' : 'n', k: e.k, i: e.i }); }
  suyo(i, id) { const k = this.C.K[i]; return k && k.ajeno && (k.dueno && this.P.has(k.dueno) ? k.dueno === id : id === this.jefe) ? k : null; }
  suceso(e, id) {
    const C = this.C; if (!e || typeof e !== 'object') return; if (e.e === 'g') { const o = C.O.find(o => o.id === e.i); if (o) C.quita(o, 'golpe'); return; } const k = this.suyo(ent(e.k, 0, MAX - 1), id); if (!k) return;
    if (e.e === 'l') { if (!TIPOS.includes(e.T) || typeof e.i !== 'string' || !/^[a-z0-9]{3,12}$/.test(e.i) || C.O.some(o => o.id === e.i) || C.O.filter(o => o.de === k.i).length > 14) return; const v = num(e.v, 0, 80), o = { tipo: e.T, id: e.i, de: k.i, s: C.P.s(num(e.s, 0, 9e3)), d: num(e.d, -20, 20), dir: num(e.r, -7, 7), v, obj: ent(e.o, -1, MAX - 1, -1) }; if (e.T === 'meteoro') o.e = num(e.x, .8, 6, 1.5); else if (e.T !== 'pizza') o.s = C.P.s(o.s + v * Math.cos(o.dir) * .1); C.lanza(o); if (e.T !== 'meteoro') C.ev('usa', { k: k.i, item: e.T }); else C.ev('usa', { k: k.i, item: 'meteoros' }); }
    else if (e.e === 'c') { C.caos(k.i); C.ev('usa', { k: k.i, item: 'caos' }); } else if (e.e === 'b') { const i = ent(e.i, 0, C.cajaT.length - 1); if (C.cajaT[i] <= C.t) { C.cajaT[i] = C.t + 3; C.ev('caja', { k: k.i, i }); } } else if (e.e === 'n') { const i = ent(e.i, 0, C.monT.length - 1); if (C.monT[i] !== undefined) C.monT[i] = C.t + 9; } else if (e.e === 'm') C.termina(k, num(e.t, 5, 3600, C.t));
  }
  llegaFoto(d) {
    const C = this.C; if (!C) return; const f = leeFoto(d); if (!f || f.id === this.yo || f.ep !== (this.ep & 255) || !this.P.has(f.id)) return; const t = ahora(); this.P.get(f.id).v = t; if (f.id === this.jefe) { this.tJefe = t; if (C.fase === 'corre' && f.t > 0) { const e = f.t + .1 - C.t; if (Math.abs(e) > .15 && Math.abs(e) < 8) C.t += lim(e, -.01, .03); } }
    for (const q of f.K) { const k = this.suyo(q.i, f.id); if (!k) continue; q.rx = t; const a = k.red; if (a && f.t < a.ft) continue; q.ft = f.t; k.red = q; k.derr = q.derr; k.nivel = q.nivel; k.truco = q.truco ? 1 : 0; k.mon = q.mon; k.giro = q.giro; k.kt = q.kt; k.av = q.av; k.vuelta = lim(Math.floor(q.av / C.P.L) + 1, 1, C.vueltas); k.cae = q.cae; k.inm = q.inm ? .3 : 0; if (q.trompo && !(k.trompo > 0)) { k.trompo = 1; C.ev('golpe', { k: k.i, por: 'red', de: -1, pi: 0 }); } for (const n of ['trompo', 'escudo', 'caos', 'auto', 'tur', 'fuera']) k[n] = q[n] ? Math.max(.4, n === 'escudo' ? 3 : .4) : 0; }
  }
  /** un paso de 1/60 de un kart que simula otra persona: sigue de largo y se corrige de a poco */
  ajeno(k, dt) {
    const q = k.red, P = this.C.P; if (!q) return; const e = Math.min(.45, ahora() - q.rx + .07), cur = P.cur(q.s), av = q.v * Math.cos(q.dir) / Math.max(.3, 1 - cur * q.d), ts = q.s + av * e, td = lim(q.d + q.v * Math.sin(q.dir) * e, -25, 25), tp = q.psi - cur * av * e + (q.derr ? q.derr * 1.1 * e : q.giro * .8 * e * (q.v > 6 ? 1 : 0)); let x = P.dif(k.s, ts); if (Math.abs(x) > 14 || q.fuera) { k.s = P.s(ts); k.d = td; k.psi = tp; k.h = q.h; k.a.s = k.s; k.a.d = k.d; k.a.h = k.h; x = 0; } else { k.s = P.s(k.s + av * dt + (x - av * dt) * (1 - Math.exp(-9 * dt))); k.d = amort(k.d, td, 11, dt); k.psi += angDif(k.psi, tp) * (1 - Math.exp(-11 * dt)); } k.dir = q.dir; k.v = amort(k.v, q.v, 8, dt); k.vh = q.vh; k.aire = q.aire; const p = P.piso(k.s, k.d); if (q.aire) k.h = amort(k.h, Math.max(q.h + q.vh * e - 13 * e * e, p > -9 && !q.cae ? p : -14), 16, dt); else k.h = p > -9 ? p : k.h; for (const n of ['trompo', 'escudo', 'caos', 'auto', 'tur']) if (k[n] > 0) k[n] = Math.max(0, k[n] - dt * .4);
  }
  /** después de cada paso de la carrera */
  tras() {
    const C = this.C; if (!C || C.fase === 'espera') return; if (++this.n % 4 === 0) { const L = C.K.filter(k => !k.ajeno); if (L.length) this.c.di(this.tp + '/f', foto(this.yo, this.ep, C.t, L)); } if (this.F.length && (this.n % 3 === 0 || this.F.length > 20)) this.manda({ t: 'ev', ep: this.ep, q: ++this.q, L: this.F.splice(0, 40) });
    if (this.anf && C.fase === 'corre') { const H = C.K.filter(k => k.dueno && this.P.has(k.dueno)), ya = H.filter(k => k.fin); if (ya.length && !this.finR) this.finR = C.t + 30; if (H.length && ya.length === H.length && this.finR > C.t + 3) this.finR = C.t + 3; if (this.finR && C.t > this.finR) { C.cierra(); const R = C.orden.map(k => ({ i: k.i, t: r2(k.fin || k.est), est: k.fin ? 0 : 1 })); this.manda({ t: 'fin', ep: this.ep, R }); this.estado = 'sala'; this.difunde(); this.X.fin(R); } }
  }
  frase(k) { this.manda({ t: 'fr', k }, 0); this.X.aviso('Tú: ' + FRASES[k]); }
  salir() { clearInterval(this.lat); if (this.sala) { if (this.anf && this.P.size < 2) this.c.di(BASE + '/salas', { s: this.sala, fin: 1 }); this.manda({ t: 'chau' }, 0); } for (const f of this.fuera) f(); this.fuera = []; this.sala = ''; this.C = null; }
}
export { OBJ };
