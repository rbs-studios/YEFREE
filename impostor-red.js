/* El Impostor de la Pizzería · partidas en línea por MQTT, el mismo servicio público que usan la plaza, Rivals y Golazo.
   Quien crea la sala lleva la partida. A cada persona le llega por separado lo que solo ella debe saber (su papel, sus pistas).
   Todo lo que llega de afuera se revisa: números con tope, textos recortados y nada se inserta como HTML. */
import { deGrupo, espera } from './grupo-sala.js';
import { Partida, VEL, COLORES, contexto } from './impostor-logica.js';
import { choca, EST } from './impostor-mapa.js';

const BASE = 'yefree/global/impostor/v1', LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const num = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? (v < a ? a : v > b ? b : v) : d; }, ent = (v, a, b, d = 0) => Math.round(num(v, a, b, d)), idOk = v => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v);
export const limpio = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n), salaOk = v => typeof v === 'string' && /^[A-HJ-NP-Z2-9]{5}$/.test(v);
const azar = (n, L) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => L[b % L.length]).join(''); }, ahora = () => performance.now() / 1000, c2 = v => Math.round(v * 100);
export const codigo = () => azar(5, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); const MAX = 8;
const FASES = ['roles', 'cocina', 'reunion', 'resultado', 'fin'], AV = ['luz', 'gas', 'imp'];

// ───────── conexión ─────────
/** la librería de red solo se descarga cuando alguien entra a jugar en línea */
const trae = () => globalThis.mqtt ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = 'https://unpkg.com/mqtt@5.18.1/dist/mqtt.min.js'; s.onload = () => ok(!!globalThis.mqtt); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); setTimeout(() => ok(!!globalThis.mqtt), 15000); });
export class Canal {
  constructor() { this.oyen = []; this.c = null; this.listo = false; }
  async abre(cambia) {
    if (this.c) return true; if (!await trae()) return false; let url = 'wss://broker.emqx.io:8084/mqtt'; if (LOCAL) { const p = new URLSearchParams(location.search).get('broker'); if (p && /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/\S*)?$/.test(p)) url = p; }
    const c = this.c = globalThis.mqtt.connect(url, { clientId: 'ip_' + azar(12, 'abcdefghijkmnpqrstuvwxyz23456789'), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 12000 }), di = v => { if (v !== this.listo) { this.listo = v; cambia(v); } };
    c.on('connect', () => di(true)); c.on('close', () => di(false)); c.on('offline', () => di(false)); c.on('error', e => console.warn('red:', e && e.message));
    c.on('message', (t, d) => { if (d.length > 24000) return; let o; try { o = JSON.parse(new TextDecoder().decode(d)); } catch (e) { return; } if (!o || typeof o !== 'object') return; for (const q of this.oyen.slice()) if (q.t === t) { try { q.f(o); } catch (e) { console.warn('mensaje de red descartado:', e.message); } } }); return true;
  }
  oye(t, f, qos = 0) { const o = { t, f }; this.oyen.push(o); this.c.subscribe(t, { qos }); return () => { this.oyen = this.oyen.filter(x => x !== o); if (this.c && !this.oyen.some(x => x.t === t)) this.c.unsubscribe(t); }; }
  di(t, o, qos = 0) { if (this.c && (this.c.connected || qos)) this.c.publish(t, JSON.stringify(o), { qos }); }
  cierra() { if (this.c) { try { this.c.end(); } catch (e) { } this.c = null; } this.listo = false; this.oyen = []; }
}
/** salas abiertas que se anuncian */
export function escuchaSalas(canal, M, pinta) { return canal.oye(BASE + '/salas', o => { if (!salaOk(o.s)) return; if (o.fin) { M.delete(o.s); pinta(); return; } if (M.size > 60 && !M.has(o.s)) return; M.set(o.s, { s: o.s, h: limpio(o.h, 16) || 'Alguien', c: ent(o.c, 1, MAX), n: ent(o.n, 4, MAX, 6), e: o.e === 'juego' ? 'juego' : 'sala', t: Date.now() }); pinta(); }); }

// ───────── lo que se manda del estado y cómo se lee ─────────
const manoA = M => !M ? 0 : M.k === 'ing' ? M.v + 1 : 100 + M.m * 3 + M.c, manoDe = v => { v = ent(v, 0, 600); return !v ? null : v < 100 ? { k: 'ing', v: Math.min(6, v - 1) } : { k: 'pizza', m: Math.min(127, Math.floor((v - 100) / 3)), c: (v - 100) % 3, toc: [], sucia: -1 }; };
function foto(P) {
  const r = P.reu; return { f: FASES.indexOf(P.fase), tf: c2(P.tf), rl: Math.round(P.reloj * 10), es: P.est, sv: P.serv, mt: P.meta, pd: P.ped.map(o => [o.id, o.r, Math.round(o.p * 200)]), ms: P.mesas.map(p => p ? p.m : -1), hr: P.hornos.map(h => h ? [h.m, Math.round(h.t * 10), h.c] : 0), av: AV.map(a => P.av[a] ? Math.round(P.av[a].p * 100) : -1), ol: P.olf ? [P.olf.m, P.olf.c, Math.round(P.olf.t * 10)] : 0, pc: Math.ceil(P.pausaCampana),
    js: P.jugs.map(j => [j.id, j.nombre, j.color, j.persona ? 1 : 0, j.vivo ? 1 : 0, manoA(j.mano), j.tarea ? 1 : 0, j.campana, j.salto]), re: r ? { m: r.motivo, q: r.quien, tc: r.toc, d: Math.round(r.dur * 10), v: Object.keys(r.votos).map(Number) } : 0, rs: P.res || 0, fn: P.fin || 0, hi: P.fin ? P.historia.map(h => [Math.round(h.t), h.a === 'calcetin' ? 'calcetin' : h.av]) : 0 };
}
/** la partida vista desde una máquina que solo mira */
export class Espejo {
  constructor() { this.espejo = true; this.fase = 'roles'; this.tf = 0; this.reloj = 0; this.est = 5; this.serv = 0; this.meta = 10; this.ped = []; this.mesas = [null, null, null]; this.hornos = [null, null]; this.av = { luz: null, gas: null, imp: null }; this.olf = null; this.pausaCampana = 0; this.jugs = []; this.reu = this.res = this.fin = null; this.ev = []; this.impostor = -1; this.cd = 0; this.t = 0; this.historia = []; }
  get vivos() { return this.jugs.filter(j => j.vivo); }
  lee(o, miId) {
    const L = (v, n) => Array.isArray(v) ? v.slice(0, n) : [], J = L(o.js, MAX), i8 = v => ent(v, 0, Math.max(0, J.length - 1)), votos = v => { const r = {}; if (v && typeof v === 'object') for (const k of Object.keys(v).slice(0, MAX)) r[i8(k)] = ent(v[k], -1, J.length - 1, -1); return r; };
    const f = FASES[ent(o.f, 0, 4)]; if (f !== this.fase) { this.fase = f; this.ev.push({ t: 'fase', f }); } this.tf = num(o.tf, 0, 1e6) / 100; this.reloj = num(o.rl, 0, 9e4) / 10; this.est = ent(o.es, 0, 5); this.serv = ent(o.sv, 0, 99); this.meta = ent(o.mt, 1, 99);
    this.ped = L(o.pd, 5).map(a => ({ id: ent(a[0], 0, 1e5), r: ent(a[1], 0, 9), p: num(a[2], 0, 200) / 200 })); this.mesas = [0, 1, 2].map(n => { const m = ent(o.ms && o.ms[n], -1, 127, -1); return m < 0 ? null : { k: 'pizza', m, c: 0, toc: [], sucia: -1 }; }); this.hornos = [0, 1].map(n => { const h = o.hr && o.hr[n]; return h ? { m: ent(h[0], 0, 127), t: num(h[1], 0, 9999) / 10, c: ent(h[2], 0, 2) } : null; }); AV.forEach((a, n) => { const v = num(o.av && o.av[n], -1, 100, -1); this.av[a] = v < 0 ? null : { p: v / 100 }; }); this.olf = o.ol ? { m: ent(o.ol[0], 0, 127), c: ent(o.ol[1], 0, 2), t: num(o.ol[2], 0, 100) / 10 } : null; this.pausaCampana = num(o.pc, 0, 99);
    this.jugs.length = Math.min(this.jugs.length, J.length); J.forEach((a, i) => { const j = this.jugs[i] || (this.jugs[i] = { i, x: 9.6, z: 3.4, rot: 0, salto: -1, vio: {}, pistas: [] }); j.id = idOk(a[0]) ? a[0] : ''; j.nombre = limpio(a[1], 16) || 'Chef'; j.color = ent(a[2], 0, COLORES.length - 1); j.persona = !!a[3]; j.vivo = !!a[4]; j.mano = manoDe(a[5]); j.tarea = a[6] ? {} : null; j.campana = ent(a[7], 0, 9); const s = ent(a[8], 0, 1e6); if (j.id === miId && s !== j.saltoYa) { j.saltoYa = s; j.nuevoSalto = true; } j.saltoRed = s; });
    const r = o.re; this.reu = r ? { motivo: ['queja', 'hallado', 'campana'].includes(r.m) ? r.m : 'campana', quien: i8(r.q), toc: L(r.tc, MAX).map(i8), dur: num(r.d, 0, 2000) / 10, votos: Object.fromEntries(L(r.v, MAX).map(v => [i8(v), -2])) } : null; const s = o.rs; this.res = s ? { quien: ent(s.quien, -1, J.length - 1, -1), era: !!s.era, votos: votos(s.votos), empate: !!s.empate } : null; const n = o.fn; this.fin = n ? { gana: n.gana === 'impostor' ? 'impostor' : 'cocineros', por: ['estrellas', 'pedidos', 'tiempo', 'descubierto', 'mayoria'].includes(n.por) ? n.por : 'pedidos', impostor: i8(n.impostor) } : null; this.historia = L(o.hi, 40).map(a => ({ t: ent(a[0], 0, 9999), a: a[1] === 'calcetin' ? 'calcetin' : 'rompe', av: AV.includes(a[1]) ? a[1] : 'luz' }));
  }
  /** entre foto y foto los relojes siguen andando */
  paso(dt) { this.t += dt; this.tf += dt; this.cd = Math.max(0, this.cd - (this.fase === 'cocina' ? dt : 0)); if (this.fase === 'cocina') { this.reloj = Math.max(0, this.reloj - dt); for (const h of this.hornos) if (h) h.t += dt * (this.av.gas ? 2.6 : 1); if (this.olf) this.olf.t += dt; for (const o of this.ped) o.p = Math.max(0, o.p - dt / 95); } }
}
const EVS = new Set(['pedido', 'vencido', 'servida', 'queja', 'equivocado', 'hallado', 'lista', 'quemada', 'averia', 'arreglo', 'accion', 'gesto', 'chat', 'voto', 'reunion', 'resultado', 'fin', 'limpia']);
function eventoLimpio(e, n) { if (!e || !EVS.has(e.t)) return null; const r = { t: e.t }; if (e.i != null) r.i = ent(e.i, 0, n - 1); if (e.n != null) r.n = ent(e.n, 0, 1); if (e.r != null) r.r = ent(e.r, 0, 9); if (e.m != null) r.m = ent(e.m, 0, 127); if (e.quien != null) r.quien = ent(e.quien, -1, n - 1, -1); if (e.era != null) r.era = !!e.era; if (e.av != null) { if (!AV.includes(e.av)) return null; r.av = e.av; } if (e.t === 'averia' || e.t === 'arreglo') if (!r.av) return null; if (e.est) { if (!Object.prototype.hasOwnProperty.call(EST, e.est)) return null; r.est = e.est; } else if (e.t === 'accion') return null; if (e.a != null) r.a = limpio(e.a, 12); if (e.txt != null) r.txt = limpio(e.txt, 140); if (e.motivo) r.motivo = limpio(e.motivo, 10); if (e.gana) r.gana = e.gana === 'impostor' ? 'impostor' : 'cocineros'; if (e.t === 'lista' && r.n == null) return null; if (Array.isArray(e.toc)) r.toc = e.toc.slice(0, MAX).map(v => ent(v, 0, n - 1)); return r; }

// ───────── una sala ─────────
/** X: lo que la pantalla ofrece { nombre, color, pinta, aviso, llena, noExiste, empieza(P), aSala, filtra } */
export class Red {
  constructor(X, canal) { this.X = X; this.c = canal; this.yo = Red.id || (Red.id = azar(8, 'abcdefghijkmnpqrstuvwxyz23456789')); this.sala = ''; this.jefe = ''; this.anf = false; this.ep = 0; this.G = new Map(); this.cfg = { n: 6, dif: 0.55 }; this.estado = 'sala'; this.P = null; this.t0 = ahora(); this.tJefe = ahora(); this.fuera = []; this.q = 0; this.qe = 0; this.vistos = new Map(); this.ultQ = 0; this.evs = []; this.acF = this.acE = 0; this.ultE = ''; }
  get tp() { return BASE + '/s/' + this.sala; }
  get gente() { return [...this.G.values()].sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : 1)); }
  entra(sala, crea, cfg) {
    this.sala = sala; this.anf = crea; if (crea) { this.jefe = this.yo; this.cfg = { ...this.cfg, ...cfg }; this.G.set(this.yo, { id: this.yo, nombre: this.X.nombre, color: this.X.color, o: 0, v: ahora() }); }
    this.fuera = [this.c.oye(this.tp + '/m', o => this.llega(o), 1), this.c.oye(this.tp + '/e', o => this.llegaFoto(o)), this.c.oye(this.tp + '/f', o => this.llegaPos(o)), this.c.oye(this.tp + '/i', o => this.llegaMio(o)), this.c.oye(this.tp + '/p/' + this.yo, o => this.privado(o), 1)]; this.lat = setInterval(() => this.latido(), 1000); this.k = 0; this.latido();
  }
  di(o, qos = 1) { o.id = this.yo; this.c.di(this.tp + '/m', o, qos); }
  a(id, o, qos = 1) { o.id = this.yo; this.c.di(this.tp + '/p/' + id, o, qos); }
  latido() {
    const t = ahora(); this.k++;
    if (this.anf) { for (const p of this.gente) if (p.id !== this.yo && t - p.v > 9) this.sale(p.id); if (this.k % 2) this.difunde(); if (this.k % 3 === 1 && !deGrupo(this.sala)) this.c.di(BASE + '/salas', { s: this.sala, h: this.X.nombre, c: this.G.size, n: this.cfg.n, e: this.estado }); const s = this.gente.find(p => p.id !== this.yo); if (s && this.P && this.estado === 'juego' && this.k % 2 === 0) this.a(s.id, { t: 'copia', P: this.P.guarda() }, 0); }
    else {
      this.di({ t: 'hola', n: this.X.nombre, c: this.X.color }, 0);
      if (this.jefe && t - this.tJefe > 5) { const k = this.gente.filter(p => p.id !== this.jefe).findIndex(p => p.id === this.yo); if (k >= 0 && t - this.tJefe > 5 + k * 2) this.asume(); }
      if (!this.jefe && t - this.t0 > espera(this.sala, 7)) this.X.noExiste();
    }
    this.X.pinta();
  }
  difunde() { if (this.anf) this.di({ t: 'sala', ep: this.ep, cfg: this.cfg, e: this.estado, P: this.gente.map(({ v, ...p }) => p) }, 0); }
  ajusta(o) { if (this.anf) { Object.assign(this.cfg, o); this.cfg.n = Math.max(this.cfg.n, this.G.size, 4); this.difunde(); this.X.pinta(); } }
  colorLibre(c, id) { const u = new Set(this.gente.filter(p => p.id !== id).map(p => p.color)); if (!u.has(c)) return c; for (let i = 0; i < 8; i++) if (!u.has(i)) return i; return c; }
  cambiaColor(c) { this.X.color = c; if (this.anf) { this.G.get(this.yo).color = this.colorLibre(c, this.yo); this.difunde(); } else this.di({ t: 'hola', n: this.X.nombre, c }); this.X.pinta(); }
  sale(id) { const p = this.G.get(id); if (!p) return; this.G.delete(id); if (this.P && this.estado === 'juego') { const j = this.P.jugs.find(j => j.id === id); if (j) { j.persona = false; j.id = ''; j.tarea = null; j.ia.reinicia(); if (this.P.fase === 'reunion' && j.vivo) { j.dicho = j.dicho || []; j.ia.reunion(); } } this.X.aviso(p.nombre + ' salió. Un bot sigue en su lugar.'); } this.difunde(); }

  llega(o) {
    if (!idOk(o.id) || o.id === this.yo) return; const t = ahora(), p = this.G.get(o.id); if (p) p.v = t;
    if (o.t === 'hola') { if (!this.anf) return; const nombre = limpio(this.X.filtra(limpio(o.n, 16)), 16) || 'Chef', c = ent(o.c, 0, 7); if (!p) { if (this.G.size >= MAX) { this.a(o.id, { t: 'llena' }); return; } this.G.set(o.id, { id: o.id, nombre, color: this.colorLibre(c, o.id), o: 1 + Math.max(0, ...this.gente.map(q => q.o)), v: t }); if (this.cfg.n < this.G.size) this.cfg.n = this.G.size; this.X.aviso(nombre + ' entró a la sala'); if (this.estado === 'juego') this.sienta(o.id); this.difunde(); this.X.pinta(); } else if (this.estado === 'sala' && c !== p.pide) { p.pide = c; p.color = this.colorLibre(c, o.id); this.difunde(); this.X.pinta(); } return; }
    if (o.t === 'chau') { if (o.id === this.jefe) this.tJefe = t - 5; if (this.anf) this.sale(o.id); else this.G.delete(o.id); this.X.pinta(); return; }
    if (o.t === 'sala') {
      const ep = ent(o.ep, 0, 1e6); if (this.anf) { if (ep > this.ep || ep === this.ep && o.id < this.yo) { this.anf = false; this.P = null; } else return; } if (this.jefe && o.id !== this.jefe && ep <= this.ep) return;
      this.jefe = o.id; this.tJefe = t; this.ep = ep; this.cfg = { n: ent(o.cfg && o.cfg.n, 4, MAX, 6), dif: num(o.cfg && o.cfg.dif, 0, 1, 0.55) }; const V = new Map(); for (const q of (Array.isArray(o.P) ? o.P : []).slice(0, MAX)) if (q && idOk(q.id)) V.set(q.id, { id: q.id, nombre: limpio(q.nombre, 16) || 'Chef', color: ent(q.color, 0, 7), o: ent(q.o, 0, 9999), v: t }); this.G = V; const antes = this.estado; this.estado = o.e === 'juego' ? 'juego' : 'sala'; if (antes === 'juego' && this.estado === 'sala' && this.P) { this.P = null; this.X.aSala(); } this.X.pinta(); return;
    }
    if (o.id === this.jefe) this.tJefe = t;
    if (o.t === 'ev' && o.id === this.jefe && !this.anf && this.P) { const q = ent(o.q, 0, 1e9), k = this.ep + '.' + q; if (this.vistos.has(k)) return; this.vistos.set(k, 1); if (this.vistos.size > 300) this.vistos.delete(this.vistos.keys().next().value); for (const e of (Array.isArray(o.L) ? o.L : []).slice(0, 40)) { const z = eventoLimpio(e, this.P.jugs.length); if (z) this.P.ev.push(z); } return; }
    if (o.t === 'ac' && this.anf && this.P && p) { const j = this.P.jugs.find(j => j.id === o.id), q = ent(o.q, 0, 1e9); if (!j || q <= (p.q || 0)) return; p.q = q; if (o.a === 'usar') this.P.usar(j.i); else if (o.a === 'sab') this.P.sabotear(j.i); else if (o.a === 'voto') this.P.votar(j.i, ent(o.v, -1, 7, -1)); else if (o.a === 'chat') this.P.dice(j.i, this.X.filtra(limpio(o.v, 140))); }
  }
  /** lo que le toca saber a cada persona */
  privado(o) {
    if (o.t === 'llena') { if (!this.jefe || o.id === this.jefe) this.X.llena(); return; } if (o.id !== this.jefe) return; this.tJefe = ahora();
    if (o.t === 'copia') { if (o.P && typeof o.P === 'object' && Array.isArray(o.P.jugs)) this.copia = o.P; return; }
    if (o.t === 'yo' && this.P && this.P.espejo) { const P = this.P, i = P.jugs.findIndex(j => j.id === this.yo); if (i < 0) return; P.impostor = o.malo ? i : -1; P.sabe = true; P.cd = num(o.cd, 0, 99); if (Array.isArray(o.d)) { const n = P.jugs.length - 1; P.jugs[i].dicho = o.d.slice(0, 5).filter(p => p && ['gesto', 'cerca', 'conmigo', 'vi'].includes(p.k)).map(p => ({ k: p.k, j: ent(p.j, 0, n), av: AV.includes(p.av) ? p.av : 'luz', s: ['despensa', 'bodega', 'cocina', 'comedor'].includes(p.s) ? p.s : 'cocina', hace: ent(p.hace, 0, 999) })); } return; }
    if (o.t === 'ev' && this.P) { const z = eventoLimpio(o.e, this.P.jugs.length); if (z) this.P.ev.push(z); }
  }

  // ── empezar y terminar
  empieza() {
    if (!this.anf) return; const L = this.gente.slice(0, MAX), n = Math.max(this.cfg.n, L.length), J = L.map(p => ({ id: p.id, nombre: p.nombre, color: p.color, persona: true })); this.X.bots(J, n); for (let i = J.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [J[i], J[k]] = [J[k], J[i]]; }
    this.ep++; this.estado = 'juego'; for (const p of this.G.values()) p.q = 0; this.P = new Partida({ semilla: Math.random() * 4e9, dif: this.cfg.dif, jugadores: J }); this.evs = []; this.ultE = ''; this.difunde(); this.cuentaTodo(); this.X.empieza(this.P);
  }
  /** alguien llega con la partida empezada: toma el lugar de un bot inocente */
  sienta(id) { const P = this.P, p = this.G.get(id); if (!P || P.fase === 'fin') return; const j = P.jugs.find(j => !j.persona && j.vivo && j.i !== P.impostor); if (!j) return; j.persona = true; j.id = id; j.nombre = p.nombre; j.tarea = null; j.vx = j.vz = 0; j.salto++; p.q = 0; this.cuentaA(j); }
  cuentaA(j) { this.a(j.id, { t: 'yo', malo: j.i === this.P.impostor ? 1 : 0, cd: j.i === this.P.impostor ? Math.round(this.P.cd) : 0, d: this.P.fase === 'reunion' ? j.dicho || [] : undefined }); }
  cuentaTodo() { for (const j of this.P.jugs) if (j.persona && j.id !== this.yo) this.cuentaA(j); }
  aSala() { if (this.anf) { this.estado = 'sala'; this.P = null; this.difunde(); } this.X.pinta(); }
  /** se fue quien llevaba la partida: seguimos desde la última copia */
  asume() {
    const v = this.jefe; this.G.delete(v); this.anf = true; this.jefe = this.yo; this.ep++; for (const p of this.G.values()) { p.v = ahora(); p.q = 0; } if (!this.G.has(this.yo)) this.G.set(this.yo, { id: this.yo, nombre: this.X.nombre, color: this.X.color, o: 1, v: ahora() }); this.q = 0;
    if (this.estado === 'juego') { let P = null; try { if (this.copia) P = Partida.carga(this.copia); } catch (e) { console.warn('copia dañada', e.message); } if (P && P.jugs.some(j => j.id === this.yo) && this.P && this.P.fase !== 'fin') { const mio = this.P.jugs.find(j => j.id === this.yo); for (const j of P.jugs) { if (j.persona && !this.G.has(j.id)) { j.persona = false; j.id = ''; j.ia.reinicia(); } if (j.id === this.yo && mio && j.salto === mio.saltoRed) { j.x = mio.x; j.z = mio.z; } } this.P = P; this.evs = []; this.ultE = ''; this.X.empieza(P, true); this.cuentaTodo(); } else { this.estado = 'sala'; this.P = null; this.X.aSala(); } }
    this.difunde(); this.X.aviso('Ahora la sala corre en tu equipo'); this.X.pinta();
  }

  // ── cada cuadro
  /** quien lleva la partida: reparte sucesos, posiciones y estado */
  reparte(dt, evs) {
    const P = this.P; let priv = false; for (const e of evs) {
      if (e.t === 'gesto') { for (const j of P.jugs) if (j.persona && j.id !== this.yo && (j.i === e.i || !j.vivo || P.ve(j, P.jugs[e.i], 12))) this.a(j.id, { t: 'ev', e }); priv = true; continue; }
      if (e.t === 'limpia') { const j = P.jugs[e.i]; if (j.persona && j.id !== this.yo) this.a(j.id, { t: 'ev', e }); continue; } if (e.t === 'fase') { priv = true; continue; } this.evs.push(e);
    }
    if (priv) this.cuentaTodo(); if (this.evs.length) this.di({ t: 'ev', q: ++this.qe, L: this.evs.splice(0, 40) });
    if ((this.acF += dt) > 0.1) { this.acF = 0; this.c.di(this.tp + '/f', { id: this.yo, e: this.ep, p: P.jugs.map(j => [c2(j.x), c2(j.z), c2(j.rot % 6.2832)]) }); }
    if ((this.acE += dt) > 0.2) { this.acE = 0; const o = foto(P), k = JSON.stringify([o.f, o.es, o.sv, o.ms, o.hr.map(h => h && [h[0], h[2]]), o.av, o.ol && 1, o.js, o.re, o.pd.map(a => a[0]), o.fn]); this.kE = (this.kE || 0) + 1; if (k !== this.ultE || this.kE % 5 === 0) { this.ultE = k; o.id = this.yo; o.e = this.ep; this.c.di(this.tp + '/e', o); } }
  }
  llegaFoto(o) { if (this.anf || o.id !== this.jefe || this.estado !== 'juego') return; const ep = ent(o.e, 0, 1e6); if (ep < this.ep) return; this.tJefe = ahora(); if (!this.P || this.epP !== ep) { this.epP = ep; const P = this.P = new Espejo(); this.q = 0; P.lee(o, this.yo); P.ev.length = 0; for (const j of P.jugs) j.salto = 0; this.X.empieza(P); this.di({ t: 'hola', n: this.X.nombre, c: this.X.color }); return; } this.P.lee(o, this.yo); }
  llegaPos(o) { const P = this.P; if (this.anf || !P || !P.espejo || o.id !== this.jefe || !Array.isArray(o.p)) return; this.tJefe = ahora(); o.p.slice(0, P.jugs.length).forEach((a, i) => { const j = P.jugs[i], x = num(a && a[0], -1400, 1400) / 100, z = num(a && a[1], -900, 900) / 100; if (j.id === this.yo && !j.nuevoSalto) return; if (j.salto !== j.saltoRed) j.salto = j.saltoRed; if (j.id === this.yo) j.nuevoSalto = false; j.x = x; j.z = z; j.rot = num(a && a[2], -700, 700) / 100; }); }
  /** mi lugar, 10 veces por segundo */
  mando(dt, j) { if ((this.acM = (this.acM || 0) + dt) < 0.1 || !j) return; this.acM = 0; this.c.di(this.tp + '/i', { id: this.yo, x: c2(j.x), z: c2(j.z), r: c2(j.rot % 6.2832), s: j.salto }); }
  llegaMio(o) { if (!this.anf || !this.P || !idOk(o.id)) return; const p = this.G.get(o.id), j = p && this.P.jugs.find(j => j.id === o.id); if (!j) return; const t = ahora(), dt = Math.min(1.5, t - (p.tp || t - 0.1)); p.v = t; if (this.P.fase !== 'cocina' || ent(o.s, 0, 1e6) !== j.salto) return; p.tp = t; const [x, z] = choca(num(o.x, -1400, 1400) / 100, num(o.z, -900, 900) / 100); if (Math.hypot(x - j.x, z - j.z) > VEL * dt * 1.5 + 1.2) { if (t - (p.ts || 0) > 1) { p.ts = t; j.salto++; } return; } j.x = x; j.z = z; j.rot = num(o.r, -700, 700) / 100; }
  orden(a, v) { const P = this.P; if (!P) return; if (this.anf) { const i = P.jugs.findIndex(j => j.id === this.yo); if (i < 0) return; if (a === 'usar') P.usar(i); else if (a === 'sab') P.sabotear(i); else if (a === 'voto') P.votar(i, v); else if (a === 'chat') P.dice(i, v); return; } this.di({ t: 'ac', q: ++this.q, a, v }); }
  salir() { clearInterval(this.lat); if (this.sala) { if (this.anf && this.G.size < 2) this.c.di(BASE + '/salas', { s: this.sala, fin: 1 }); this.di({ t: 'chau' }); } for (const f of this.fuera) f(); this.fuera = []; this.sala = ''; this.P = null; }
}
export { contexto };
