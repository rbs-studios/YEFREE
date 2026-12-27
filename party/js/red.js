/* YEFREE Party · salas en línea por MQTT, el mismo servicio público que usan los otros juegos del Mundo 3D.
   Quien crea la sala lleva la partida: los demás mandan lo que quieren hacer y reciben cada suceso con el estado completo.
   Si se va, sigue otra persona; quien sale deja su lugar a un bot y quien llega toma el lugar de un bot.
   Nada de lo que llega se inserta como HTML; los textos se recortan y los números tienen topes. */
import { ent, num, limpio, COLORES, FRASES } from './mate.js';
import { leeEstado, leeSuceso, RONDAS } from './partida.js';
import { IDS } from './minis.js';

const BASE = 'yefree/global/party/v1', LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX = 4;
const idOk = v => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v), salaOk = v => typeof v === 'string' && /^[A-Z2-9]{5}$/.test(v), ahora = () => performance.now() / 1000;
const azarTxt = (n, L) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => L[b % L.length]).join(''); };
const lee = d => { if (d.length > 6000) return null; try { const o = JSON.parse(new TextDecoder().decode(d)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } };
export const limpiaCodigo = v => String(v || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5);
const ajustes = c => ({ rondas: RONDAS.includes(c && c.rondas) ? c.rondas : 6, nivel: ent(c && c.nivel, 0, 2, 1) });
const persona = o => ({ id: idOk(o && o.id) ? o.id : '', nombre: limpio(o && o.nombre, 16) || 'Jugador', color: ent(o && o.color, 0, COLORES.length - 1), copas: ent(o && o.copas, 0, 99) });
const trae = () => globalThis.mqtt ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = 'https://unpkg.com/mqtt@5.18.1/dist/mqtt.min.js'; s.onload = () => ok(!!globalThis.mqtt); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); setTimeout(() => ok(!!globalThis.mqtt), 15000); });

export class Canal {
  constructor(cambia) { this.cambia = cambia; this.c = null; this.listo = false; this.oyen = []; this.salas = new Map(); }
  async abre() {
    if (this.c) return true; if (!await trae()) return false; let url = 'wss://broker.emqx.io:8084/mqtt'; if (LOCAL) { const p = new URLSearchParams(location.search).get('broker'); if (p && /^ws:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(p)) url = p; }
    const c = this.c = mqtt.connect(url, { clientId: 'pa_' + azarTxt(12, 'abcdefghijkmnpqrstuvwxyz23456789'), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 12000 }), di = v => { this.listo = v; this.cambia(); };
    c.on('connect', () => di(true)); c.on('close', () => di(false)); c.on('error', () => { }); c.on('message', (t, d) => { for (const o of this.oyen.slice()) if (o.t === t) try { o.f(d); } catch (e) { console.warn('mensaje raro', e); } });
    this.oye(BASE + '/salas', d => { if (d.length > 400) return; const o = lee(d); if (!o || !salaOk(o.s)) return; if (o.fin) this.salas.delete(o.s); else if (this.salas.has(o.s) || this.salas.size < 60) this.salas.set(o.s, { s: o.s, h: limpio(o.h, 16) || 'Alguien', c: ent(o.c, 1, MAX, 1), e: o.e === 'juego' ? 'juego' : 'sala', t: Date.now() }); this.cambia(); });
    return true;
  }
  abiertas() { const t = Date.now(); for (const [k, s] of this.salas) if (t - s.t > 8500) this.salas.delete(k); return [...this.salas.values()].filter(s => s.c < MAX).sort((a, b) => (a.e === 'sala' ? 0 : 1) - (b.e === 'sala' ? 0 : 1) || b.c - a.c).slice(0, 12); }
  oye(t, f, qos = 0) { const o = { t, f }; this.oyen.push(o); this.c.subscribe(t, { qos }); return () => { this.oyen = this.oyen.filter(x => x !== o); if (this.c && !this.oyen.some(x => x.t === t)) this.c.unsubscribe(t); }; }
  di(t, o, qos = 0) { if (!this.c || !this.c.connected && !qos) return; this.c.publish(t, JSON.stringify(o), { qos }); }
  cierra() { if (this.c) try { this.c.end(true); } catch (e) { } this.c = null; this.listo = false; this.oyen = []; this.salas.clear(); }
}

/** X: {pinta, aviso, frase, llena, noExiste, arranca(E), suceso(v,n,E), estado(E,n,resto,T), mini(m,puede,jefe), fotos(L,puede), extra(o), asumo(resto), partida(), tiempo(), sala()} */
export class Sala {
  constructor(canal, X, yo, codigo, o = {}) {
    this.c = canal; this.X = X; this.yo = Sala.id || (Sala.id = azarTxt(8, 'abcdefghijkmnpqrstuvwxyz23456789')); this.sala = codigo || azarTxt(5, LETRAS); this.jefe = !codigo || o.crea ? this.yo : ''; this.oculta = !!o.oculta; this.paciencia = o.espera || 8; this.ep = 0; this.cfg = ajustes(o.cfg); this.estado = 'sala'; this.P = new Map(); this.E = null; this.n = 0; this.t0 = this.tJefe = ahora(); this.k = 0;
    this.mio = { ...persona(yo), id: this.yo, o: 0, v: ahora(), copas: 0 }; if (this.jefe) this.P.set(this.yo, this.mio);
    this.top = BASE + '/s/' + this.sala; this.quita = [canal.oye(this.top + '/m', d => this.mensaje(lee(d)), 1), canal.oye(this.top + '/p', d => this.rapido(lee(d)))]; this.lat = setInterval(() => this.latido(), 1000); this.latido();
  }
  get dirijo() { return this.jefe === this.yo; }
  get gente() { return [...this.P.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)); }
  silla(id = this.yo) { return this.E ? this.E.J.findIndex(j => j.id === id && !j.bot) : -1; }
  manda(m, qos = 1) { m.id = this.yo; this.c.di(this.top + '/m', m, qos); }
  latido() {
    const t = ahora(); this.k++;
    if (this.dirijo) { for (const [id, p] of this.P) if (id !== this.yo && t - p.v > 9) this.sale(id); this.difunde(0); if (this.k % 3 === 1 && !this.oculta) this.c.di(BASE + '/salas', { s: this.sala, h: this.mio.nombre, c: this.P.size, e: this.estado }); }
    else {
      if (this.k % 2 || !this.jefe) this.manda({ t: 'hola', j: this.mio }, 0);
      if (this.jefe && t - this.tJefe > 5) { const L = this.gente.filter(p => p.id !== this.jefe && (p.id === this.yo || t - p.v < 7)), k = L.findIndex(p => p.id === this.yo); if (k >= 0 && t - this.tJefe > 5 + k * 1.7) this.asume(); }
      if (!this.jefe && t - this.t0 > this.paciencia) { this.t0 = 1e12; this.X.noExiste(); }
    } this.X.pinta();
  }
  difunde(qos = 1) { const p = this.X.partida(), j = this.estado === 'juego'; this.manda({ t: 'sala', ep: this.ep, e: this.estado, cfg: this.cfg, P: this.gente.map(q => ({ id: q.id, nombre: q.nombre, color: q.color, copas: q.copas, o: q.o })), ...(j && p ? { n: p.n, E: p.E, r: +Math.max(0, p.espera).toFixed(2), T: +this.X.tiempo().toFixed(2) } : {}) }, qos); }
  ajusta(o) { if (!this.dirijo) return; this.cfg = ajustes({ ...this.cfg, ...o }); this.difunde(); this.X.pinta(); }
  libre(c, id) { const u = new Set(this.gente.filter(p => p.id !== id).map(p => p.color)); if (!u.has(c)) return c; return COLORES.findIndex((x, i) => !u.has(i)); }
  cambia(o) { Object.assign(this.mio, o); if (this.dirijo) { this.mio.color = this.libre(this.mio.color, this.yo); this.difunde(); } else this.manda({ t: 'hola', j: this.mio }); this.X.pinta(); }
  /** en plena partida, un bot toma el lugar de quien salió */
  sale(id) { const p = this.P.get(id); if (!p) return; this.P.delete(id); const k = this.silla(id); if (k >= 0 && this.dirijo) { this.E.J[k].bot = true; this.X.sillas(); } this.X.aviso(p.nombre + ' salió'); if (this.dirijo) this.difunde(); this.X.pinta(); }
  /** quien llega con la partida empezada recupera su lugar o toma el de un bot */
  sienta(p) { const E = this.E; if (this.estado !== 'juego' || !E) return; let k = E.J.findIndex(j => j.id === p.id); if (k < 0) { const L = E.J.map((j, i) => i).filter(i => E.J[i].bot); if (!L.length) return; k = L.find(i => !E.J.some((j, q) => q !== i && j.color === p.color)) ?? L[0]; if (!E.J.some((j, i) => i !== k && j.color === p.color)) E.J[k].color = p.color; } Object.assign(E.J[k], { id: p.id, nombre: p.nombre, bot: false }); this.X.sillas(); }
  mensaje(m) {
    if (!m || !idOk(m.id) || m.id === this.yo) return; const t = ahora(), p = this.P.get(m.id); if (p) p.v = t; if (m.id === this.jefe) this.tJefe = t; const jefe = m.id === this.jefe;
    if (m.t === 'hola') {
      if (!this.dirijo) return; const f = { ...persona(m.j), id: m.id };
      if (!p) { if (this.P.size >= MAX) { this.manda({ t: 'llena', a: m.id }); return; } const q = { ...f, color: this.libre(f.color, m.id), copas: 0, o: 1 + Math.max(0, ...this.gente.map(x => x.o)), v: t }; this.P.set(m.id, q); this.sienta(q); this.X.aviso(f.nombre + ' entró'); this.difunde(); this.X.pinta(); }
      else if (this.estado === 'sala' && (p.nombre !== f.nombre || p.color !== f.color)) { p.nombre = f.nombre; p.color = this.libre(f.color, m.id); this.difunde(); this.X.pinta(); } else if (this.estado === 'juego' && this.silla(m.id) < 0) this.sienta(p);
    } else if (m.t === 'chau') { if (jefe) this.tJefe = t - 5; if (this.dirijo) this.sale(m.id); else this.P.delete(m.id); this.X.pinta(); }
    else if (m.t === 'llena') { if (m.a === this.yo && !this.P.has(this.yo)) this.X.llena(); }
    else if (m.t === 'fr') { if (p && !(p.fr > t)) { p.fr = t + 1; this.X.frase(p, FRASES[ent(m.k, 0, FRASES.length - 1)]); } }
    else if (m.t === 'sala') this.llegaSala(m, t);
    else if (ent(m.ep, 0, 9999, -1) !== this.ep || this.estado !== 'juego') return;
    else if (m.t === 'ev') { if (!jefe) return; const E = leeEstado(m.E, IDS), v = leeSuceso(m.v, IDS); if (!E || !v) return; const n = ent(m.n, 0, 1e6); if (n <= this.n) return; this.n = n; this.tN = 0; this.E = E; this.X.suceso(v, n, E); }
    else if (m.t === 'pi') { if (this.dirijo && m.m && typeof m.m === 'object') { const k = this.silla(m.id); if (k >= 0) this.X.pide(k, m.m); } }
    else if (m.t === 'mi') { if (m.m && typeof m.m === 'object') this.X.mini(ent(m.k, 0, 2e9), m.m, i => this.puede(m.id, i), jefe); }
  }
  /** ¿quien manda maneja la silla i? cada persona la suya, y quien dirige las de los bots */
  puede(id, i) { const j = this.E && this.E.J[i]; return !!j && (j.bot ? id === this.jefe : j.id === id); }
  llegaSala(m, t) {
    const ep = ent(m.ep, 0, 9999); if (this.dirijo && !(ep > this.ep || ep === this.ep && m.id < this.yo && this.P.has(m.id))) return; if (this.jefe && m.id !== this.jefe && !this.dirijo && ep <= this.ep) return;
    const cedo = this.dirijo; this.jefe = m.id; this.tJefe = t; this.cfg = ajustes(m.cfg); this.ep = ep; if (cedo) this.X.cede();
    const V = new Map(); for (const q of (Array.isArray(m.P) ? m.P : []).slice(0, MAX)) { const f = persona(q); if (!f.id) continue; f.o = ent(q.o, 0, 999); const a = this.P.get(f.id) || {}; f.v = a.v || t; f.fr = a.fr; V.set(f.id, f); } const yo = V.get(this.yo); if (yo) { Object.assign(this.mio, { o: yo.o, copas: yo.copas, v: t, color: yo.color }); V.set(this.yo, this.mio); } this.P = V;
    const E = m.e === 'juego' ? leeEstado(m.E, IDS) : null; if (E) {
      const n = ent(m.n, 0, 1e6), nueva = this.estado !== 'juego'; this.estado = 'juego'; const falto = n > this.n && (nueva || (this.tN = this.tN || t) && t - this.tN > 1.6); if (n <= this.n) this.tN = 0;
      if (nueva || falto) { this.n = n; this.tN = 0; this.E = E; this.X.estado(E, n, num(m.r, 0, 9), num(m.T, -9, 99), nueva); } else if (n === this.n) { const J = JSON.stringify(E.J.map(j => [j.id, j.bot, j.color])); this.E = E; this.X.latido(E, num(m.T, -9, 99)); if (J !== this.fJ) { this.fJ = J; this.X.sillas(); } }
    } else { if (this.estado === 'juego') { this.estado = 'sala'; this.E = null; this.n = 0; this.X.sala(); } } this.X.pinta();
  }
  // ───────── mensajes de la partida ─────────
  suceso(v, n, E) { this.E = E; this.n = n; this.manda({ t: 'ev', ep: this.ep, n, v, E }); }
  pide(m) { this.manda({ t: 'pi', ep: this.ep, m }); }
  mini(k, m) { this.manda({ t: 'mi', ep: this.ep, k, m }); }
  fotos(k, L, x) { this.c.di(this.top + '/p', { id: this.yo, ep: this.ep, k, L, ...(x || {}) }); }
  rapido(m) { if (!m || !idOk(m.id) || m.id === this.yo || m.ep !== this.ep || this.estado !== 'juego') return; const p = this.P.get(m.id); if (p) p.v = ahora(); if (m.id === this.jefe) this.tJefe = ahora(); this.X.fotos(ent(m.k, 0, 2e9), m.L, i => this.puede(m.id, i), m.id === this.jefe ? { T: num(m.T, -9, 99), x: m.x } : null); }
  empieza(E) { this.ep++; this.estado = 'juego'; this.E = E; this.n = 0; this.difunde(); }
  aSala() { if (!this.dirijo) return; this.estado = 'sala'; this.E = null; this.n = 0; this.difunde(); }
  copa(id) { const p = this.P.get(id); if (p) p.copas = Math.min(99, p.copas + 1); }
  asume() { const era = this.jefe; this.P.delete(era); this.jefe = this.yo; this.ep++; this.mio.v = ahora(); this.P.set(this.yo, this.mio); if (this.E) { for (const j of this.E.J) if (!j.bot && !this.P.has(j.id)) j.bot = true; this.X.asumo(this.E, this.n); } this.X.aviso('Ahora diriges la sala'); this.difunde(); this.X.pinta(); }
  frase(k) { this.manda({ t: 'fr', k }, 0); this.X.frase(this.mio, FRASES[k]); }
  salir() { clearInterval(this.lat); if (this.dirijo && this.P.size < 2 && !this.oculta) this.c.di(BASE + '/salas', { s: this.sala, fin: 1 }); this.manda({ t: 'chau' }); for (const f of this.quita) f(); }
}
