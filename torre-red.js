/* Torre de Robots · salas en línea por MQTT, el mismo servicio público que ya usan la isla, Rivals y Golazo.
   Quien crea la sala dirige: reparte la torre, mueve los bots y decide quién ganó. Si se va, otra persona sigue desde ahí.
   Nada de lo que llega se inserta como HTML; los textos se recortan y los números tienen topes. */
import { deGrupo, espera } from './grupo-sala.js';
import { ent, num } from './torre-partida.js';

const BASE = 'yefree/global/torre/v1', LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const MAX = 12, COLORES = ['#ff4d5e', '#ff9a2e', '#ffd23d', '#7be04a', '#22c98b', '#28c8e8', '#3f86ff', '#8b5cff', '#e35bff', '#ff6fb0', '#f2f4f8', '#4a5168'];
export const FRASES = ['¡Suban, suban!', '¡No me empujes!', '¡Jajaja!', '¡Casi me caigo!', '¡Buena esa!', '¡Otra torre!'];
export const limpio = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const idOk = v => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v), salaOk = v => typeof v === 'string' && /^[A-Z2-9]{5}$/.test(v);
const azarTxt = (n, L) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => L[b % L.length]).join(''); };
const ahora = () => performance.now() / 1000, texto = d => new TextDecoder().decode(d);
const lee = d => { if (d.length > 9000) return null; try { const o = JSON.parse(texto(d)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };
export const limpiaCodigo = v => String(v || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5);
const ajustes = c => ({ bots: ent(c && c.bots, 0, 11, 9), nivel: ent(c && c.nivel, 0, 2, 1) });
const persona = o => ({ id: idOk(o && o.id) ? o.id : '', nombre: limpio(o && o.nombre, 16) || 'Jugador', color: ent(o && o.color, 0, COLORES.length - 1), copas: ent(o && o.copas, 0, 99) });

/** la librería de red se baja solo cuando alguien entra a jugar en línea */
const trae = () => globalThis.mqtt ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = 'https://unpkg.com/mqtt@5.18.1/dist/mqtt.min.js'; s.onload = () => ok(!!globalThis.mqtt); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); setTimeout(() => ok(!!globalThis.mqtt), 15000); });

export class Canal {
  constructor(cambia) { this.cambia = cambia; this.c = null; this.listo = false; this.oyen = []; this.salas = new Map(); }
  async abre() {
    if (this.c) return true; if (!await trae()) return false; let url = 'wss://broker.emqx.io:8084/mqtt';
    if (LOCAL) { const p = new URLSearchParams(location.search).get('broker'); if (p && /^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(p)) url = p; }
    const c = this.c = mqtt.connect(url, { clientId: 'tr_' + azarTxt(12, 'abcdefghijkmnpqrstuvwxyz23456789'), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 12000 }), di = v => { this.listo = v; this.cambia(); };
    c.on('connect', () => di(true)); c.on('close', () => di(false)); c.on('error', () => { });
    c.on('message', (t, d) => { for (const o of this.oyen.slice()) if (o.t === t) try { o.f(d); } catch (e) { console.warn('mensaje raro', e); } });
    this.oye(BASE + '/salas', d => { if (d.length > 400) return; const o = lee(d); if (!o || !salaOk(o.s)) return; if (o.fin) this.salas.delete(o.s); else if (this.salas.has(o.s) || this.salas.size < 60) this.salas.set(o.s, { s: o.s, h: limpio(o.h, 16) || 'Alguien', c: ent(o.c, 1, MAX, 1), e: o.e === 'juego' ? 'juego' : 'sala', t: Date.now() }); this.cambia(); });
    return true;
  }
  abiertas() { const t = Date.now(); for (const [k, s] of this.salas) if (t - s.t > 8500) this.salas.delete(k); return [...this.salas.values()].filter(s => s.c < MAX).sort((a, b) => (a.e === 'sala' ? 0 : 1) - (b.e === 'sala' ? 0 : 1) || b.c - a.c).slice(0, 14); }
  oye(t, f, qos = 0) { const o = { t, f }; this.oyen.push(o); this.c.subscribe(t, { qos }); return () => { this.oyen = this.oyen.filter(x => x !== o); if (this.c && !this.oyen.some(x => x.t === t)) this.c.unsubscribe(t); }; }
  di(t, d, qos = 0) { if (!this.c || !this.c.connected && !qos) return; this.c.publish(t, typeof d === 'string' ? d : globalThis.Buffer ? globalThis.Buffer.from(d.buffer, d.byteOffset, d.byteLength) : d, { qos }); }
  cierra() { if (this.c) try { this.c.end(true); } catch (e) { } this.c = null; this.listo = false; this.oyen = []; this.salas.clear(); }
}

/** una sala. X: {pinta(), aviso(t), ronda(o), llena(), noExiste(), frase(p,t)} */
export class Sala {
  constructor(canal, X, yo, codigo, cfg, crea = !codigo) {
    this.c = canal; this.X = X; this.yo = Sala.id || (Sala.id = azarTxt(8, 'abcdefghijkmnpqrstuvwxyz23456789')); this.sala = codigo || azarTxt(5, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); this.jefe = crea ? this.yo : ''; this.ep = 0; this.cfg = ajustes(cfg); this.estado = 'sala'; this.ronda = null; this.P = new Map(); this.partida = null; this.t0 = this.tJefe = ahora(); this.k = 0; this.n = 0;
    this.mio = { ...persona(yo), id: this.yo, o: 0, v: ahora() }; if (crea) this.P.set(this.yo, this.mio);
    this.top = BASE + '/s/' + this.sala; this.quita = [canal.oye(this.top + '/m', d => this.mensaje(lee(d)), 1), canal.oye(this.top + '/p', d => this.fotos(d))];
    this.lat = setInterval(() => this.latido(), 1000); this.latido();
  }
  get dirijo() { return this.jefe === this.yo; }
  get gente() { return [...this.P.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)); }
  manda(m, qos = 1) { m.id = this.yo; this.c.di(this.top + '/m', JSON.stringify(m), qos); }
  latido() {
    const t = ahora(); this.k++;
    if (this.dirijo) { for (const [id, p] of this.P) if (id !== this.yo && t - p.v > 9) this.sale(id); if (this.k % 2) this.difunde(0); if (this.k % 3 === 1 && !deGrupo(this.sala)) this.c.di(BASE + '/salas', JSON.stringify({ s: this.sala, h: this.mio.nombre, c: this.P.size, e: this.estado })); }
    else {
      if (this.k % 2 || !this.jefe) this.manda({ t: 'hola', j: this.mio }, 0);
      if (this.jefe && t - this.tJefe > 5) { const L = this.gente.filter(p => p.id !== this.jefe && (p.id === this.yo || t - p.v < 7)), k = L.findIndex(p => p.id === this.yo); if (k >= 0 && t - this.tJefe > 5 + k * 1.7) this.asume(); }
      if (!this.jefe && t - this.t0 > espera(this.sala, 8)) { this.t0 = 1e12; this.X.noExiste(); }
    }
    this.X.pinta();
  }
  difunde(qos = 1) { const R = this.ronda, P = this.partida; this.manda({ t: 'sala', ep: this.ep, e: this.estado, cfg: this.cfg, P: this.gente.map(p => ({ id: p.id, nombre: p.nombre, color: p.color, copas: p.copas, o: p.o })), r: R ? { ...R, T: P ? P.T : 0, f: P ? P.fuera.map(i => [i, P.jug[i].tCae]) : [] } : null }, qos); }
  ajusta(o) { if (!this.dirijo) return; this.cfg = ajustes({ ...this.cfg, ...o }); this.difunde(); this.X.pinta(); }
  cambia(o) { Object.assign(this.mio, o); if (this.dirijo) this.difunde(); else this.manda({ t: 'hola', j: this.mio }); this.X.pinta(); }
  sale(id) { const p = this.P.get(id); if (!p) return; this.P.delete(id); if (this.partida && this.dirijo) this.partida.sale(id); this.X.aviso(p.nombre + ' salió'); if (this.dirijo) this.difunde(); }
  mensaje(m) {
    if (!m || !idOk(m.id) || m.id === this.yo) return; const t = ahora(), p = this.P.get(m.id); if (p) p.v = t; if (m.id === this.jefe) this.tJefe = t;
    if (m.t === 'hola') {
      if (!this.dirijo) return; const f = { ...persona(m.j), id: m.id };
      if (!p) { if (this.P.size >= MAX) { this.manda({ t: 'llena', a: m.id }); return; } this.P.set(m.id, { ...f, copas: 0, o: 1 + Math.max(0, ...this.gente.map(q => q.o)), v: t }); this.X.aviso(f.nombre + ' entró'); this.difunde(); this.X.pinta(); }
      else if (p.nombre !== f.nombre || p.color !== f.color) { p.nombre = f.nombre; p.color = f.color; this.difunde(); this.X.pinta(); }
    } else if (m.t === 'chau') { if (m.id === this.jefe) this.tJefe = t - 5; if (this.dirijo) this.sale(m.id); else this.P.delete(m.id); this.X.pinta(); }
    else if (m.t === 'llena') { if (m.a === this.yo) this.X.llena(); }
    else if (m.t === 'fr') { if (p && !(p.fr > t)) { p.fr = t + 1; this.X.frase(p, FRASES[ent(m.k, 0, FRASES.length - 1)]); } }
    else if (m.t === 'sala') this.llegaSala(m, t);
    else if (this.partida && ent(m.ep, 0, 9999, -1) === this.ep) this.partida.llega(m, j => this.maneja(m.id, j), m.id === this.jefe);
  }
  llegaSala(m, t) {
    const ep = ent(m.ep, 0, 9999); if (this.dirijo && !(ep > this.ep || ep === this.ep && m.id < this.yo && this.P.has(m.id))) return;
    if (this.jefe && m.id !== this.jefe && !this.dirijo && ep <= this.ep) return;
    if (this.dirijo && this.partida) this.partida.jefe = false;
    this.jefe = m.id; this.tJefe = t; this.cfg = ajustes(m.cfg); const V = new Map(); for (const q of (Array.isArray(m.P) ? m.P : []).slice(0, MAX)) { const f = persona(q); if (!f.id) continue; f.o = ent(q.o, 0, 999); f.v = (this.P.get(f.id) || { v: t }).v; f.fr = (this.P.get(f.id) || {}).fr; V.set(f.id, f); }
    const yo = V.get(this.yo); if (yo) { this.mio.o = yo.o; this.mio.copas = yo.copas; this.mio.v = t; V.set(this.yo, this.mio); } this.P = V; this.estado = m.e === 'juego' ? 'juego' : 'sala';
    const r = m.r; if (r && this.estado === 'juego') { if (!this.ronda || this.ronda.semilla !== ent(r.semilla, 1, 2e9, 1)) this.arranca(ep, r); else { this.ep = ep; if (this.partida && !this.partida.acabo) { const T = num(r.T, -9, 999) + 0.08; if (this.nT === undefined || T - this.partida.T > this.nT) this.nT = T - this.partida.T; else this.nT += (T - this.partida.T - this.nT) * 0.15; this.partida.reloj(this.partida.T + this.nT); this.nT = 0; this.partida.pon(r.f); } } }
    else { this.ep = ep; this.ronda = null; } this.X.pinta();
  }
  maneja(id, j) { return j.bot ? id === this.jefe : j.id === id; }
  fotos(d) { if (!this.partida || d.length < 17 || d.length > 260) return; const id = texto(d.subarray(0, 8)); if (!idOk(id) || id === this.yo || d[8] !== (this.ep & 255)) return; const p = this.P.get(id); if (p) p.v = ahora(); if (id === this.jefe) this.tJefe = ahora(); this.partida.llegaFoto(d.subarray(9), j => this.maneja(id, j)); }
  enviaFotos(b) { const d = new Uint8Array(9 + b.length); for (let i = 0; i < 8; i++) d[i] = this.yo.charCodeAt(i); d[8] = this.ep & 255; d.set(b, 9); this.c.di(this.top + '/p', d); }
  enviaSuceso(m) { m.ep = this.ep; this.manda(m, m.t === 'rom' || m.t === 'uso' ? 0 : 1); }
  /** nueva torre: la semilla y la lista de robots es todo lo que hace falta mandar */
  empieza(nombresBots) {
    if (!this.dirijo) return; const G = this.gente, n = Math.min(this.cfg.bots, MAX - G.length), J = G.map(p => ({ id: p.id, nombre: p.nombre, color: p.color })), usados = new Set(J.map(j => j.color)), libres = COLORES.map((c, i) => i).filter(i => !usados.has(i));
    nombresBots(n).forEach((nombre, i) => J.push({ id: 'bot' + i, nombre, color: libres.length ? libres.shift() : i % COLORES.length, bot: 1 })); this.ep++; this.estado = 'juego'; const r = { semilla: 1 + Math.floor(Math.random() * 1.9e9), J, nivel: this.cfg.nivel };
    this.arranca(this.ep, r); this.difunde();
  }
  arranca(ep, r) {
    this.ep = ep; this.nT = undefined; const J = (Array.isArray(r.J) ? r.J : []).slice(0, MAX).map(j => ({ id: String(j && j.id || '').slice(0, 8), nombre: limpio(j && j.nombre, 16) || 'Robot', color: ent(j && j.color, 0, COLORES.length - 1), bot: !!(j && j.bot) })); if (!J.length) return;
    this.ronda = { semilla: ent(r.semilla, 1, 2e9, 1), J, nivel: ent(r.nivel, 0, 2, 1) };
    this.partida = this.X.ronda({ ...this.ronda, yo: J.findIndex(j => j.id === this.yo), jefe: this.dirijo, T: r.T === undefined ? undefined : num(r.T, -9, 999) }); this.partida.pon(r.f);
  }
  /** quien dirige anota la copa y deja la sala lista para otra torre */
  cierraRonda(orden) { if (!this.dirijo) return; const g = this.partida && this.partida.jug[orden[0]], p = g && this.P.get(g.id); if (p) p.copas = Math.min(99, p.copas + 1); this.difunde(); }
  aSala() { if (!this.dirijo) return; this.estado = 'sala'; this.ronda = null; this.partida = null; this.difunde(); }
  asume() { this.P.delete(this.jefe); this.jefe = this.yo; this.ep++; this.mio.v = ahora(); this.P.set(this.yo, this.mio); if (this.partida && !this.partida.acabo) this.partida.asume(id => this.P.has(id)); this.X.aviso('Ahora diriges la sala'); this.difunde(); this.X.pinta(); this.X.asumo && this.X.asumo(); }
  frase(k) { this.manda({ t: 'fr', k }, 0); this.X.frase(this.mio, FRASES[k]); }
  salir() { clearInterval(this.lat); if (this.dirijo && this.P.size < 2) this.c.di(BASE + '/salas', JSON.stringify({ s: this.sala, fin: 1 })); this.manda({ t: 'chau' }); for (const f of this.quita) f(); }
}
