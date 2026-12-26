/* El Impostor de la Pizzería · reglas del juego. Una sola máquina (quien creó la sala, o la propia si juegas con bots)
   lleva la partida; las demás reciben lo que se puede ver. No toca la pantalla: se puede simular en Node. */
import { ESTACIONES, EST, RECETAS, ingredientes, ING, SALAS, salaDe, choca, seVen, lejos, ALCANCE } from './impostor-mapa.js';
import { Cerebro } from './impostor-bots.js';

export const COLORES = [['Rojo', '#ff4757'], ['Azul', '#3d8bff'], ['Verde', '#2ed573'], ['Amarillo', '#ffd32a'], ['Morado', '#a55eea'], ['Naranja', '#ff8c2e'], ['Rosa', '#ff7ac8'], ['Celeste', '#3fe0e8']];
export const NOMBRES_BOT = ['Chef Tornillo', 'Tuerquita', 'Don Bit', 'Pixelina', 'Robo Paco', 'Chispita', 'Señor Cable', 'Lata', 'Bujía', 'Enchufe', 'Doña Antena', 'Voltio'];
export const T = { reunion: 55, resultado: 7, roles: 5, coccion: 9, quema: 16, reparar: 2.6, olfa: 3.2, enfria: 18, turno: 360, paciencia: 95 };
export const AVERIAS = { luz: { de: 'del apagón', cuando: 'se fue la luz', aviso: '¡Se fue la luz!', arregla: 'Reparar la luz', rompe: 'Cortar la luz' }, gas: { de: 'de que los hornos se volvieran locos', cuando: 'los hornos se volvieron locos', aviso: '¡Los hornos están fuera de control!', arregla: 'Cerrar el gas', rompe: 'Abrir el gas' }, imp: { de: 'de que se borraran los pedidos', cuando: 'se borraron los pedidos', aviso: '¡Se borraron los pedidos!', arregla: 'Reiniciar pedidos', rompe: 'Borrar pedidos' } };
export const VEL = 4.5, metaDe = n => ({ 4: 11, 5: 14, 6: 17, 7: 18, 8: 19 }[n] || 17);
export const azar = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hay = (m, k) => !!(m & (1 << k));
export const recetaDe = m => RECETAS.findIndex(r => r.m === m);

/** qué puede hacer alguien donde está parado. Lo usan las reglas, los bots y el botón de la pantalla */
export function contexto(P, j) {
  if (!j || P.fase !== 'cocina') return {};
  const cerca = ESTACIONES.map(e => [lejos(e, j.x, j.z), e]).filter(x => x[0] < ALCANCE).sort((a, b) => a[0] - b[0]), M = j.mano; let usar = null, sab = null, nota = '';
  const di = (e, a, t) => { if (!usar) usar = { est: e.id, a, t }; };
  for (const [, e] of cerca) {
    if (e.tipo === 'caja') { if (!M) di(e, 'toma', 'Tomar ' + ING[e.ing].nombre.toLowerCase()); else if (M.k === 'ing' && M.v === e.ing) di(e, 'devuelve', 'Devolver'); }
    else if (e.tipo === 'mesa') {
      const p = P.mesas[e.n];
      if (M && M.k === 'ing') { if (M.v === 0 ? !p : p && !hay(p.m, M.v)) di(e, 'pone', 'Poner ' + ING[M.v].nombre.toLowerCase()); else nota = !p ? 'Primero va la masa' : p && M.v ? 'Esta pizza ya tiene ' + ING[M.v].nombre.toLowerCase() : 'Esta mesa está ocupada'; }
      else if (M && M.c === 0 && !p) di(e, 'deja', 'Dejar la pizza');
      else if (!M && p) { if (P.av.imp || P.ped.some(o => RECETAS[o.r].m === p.m)) { if (p.m > 1) di(e, 'alza', 'Tomar la pizza'); } else if (!P.ped.some(o => (RECETAS[o.r].m & p.m) === p.m)) di(e, 'alza', 'Quitar esta pizza'); else nota = 'A esta pizza le faltan ingredientes'; }
      if (p && p.m > 0) sab = sab || { est: e.id, a: 'calcetin', t: 'Meter un calcetín' };
    } else if (e.tipo === 'horno') {
      const h = P.hornos[e.n];
      if (M && M.k === 'pizza' && M.c === 0 && !h) di(e, 'hornea', 'Meter al horno'); else if (!M && h && h.c > 0) di(e, 'saca', h.c === 2 ? 'Sacar la quemada' : 'Sacar la pizza'); else if (!M && h) nota = 'Se está horneando';
      else if (M && h) nota = 'Este horno está ocupado';
    } else if (e.tipo === 'entrega') { if (M && M.k === 'pizza') { if (M.c === 1) di(e, 'entrega', 'Entregar'); else nota = M.c ? 'Está quemada: a la basura' : 'Falta hornearla'; } }
    else if (e.tipo === 'basura') { if (M) di(e, 'bota', 'Tirar a la basura'); }
    else if (e.tipo === 'olfa') { if (M && M.k === 'pizza' && !P.olf) di(e, 'olfatea', 'Revisar la pizza'); else if (P.olf) nota = 'El Olfateador está ocupado'; }
    else if (e.tipo === 'averia') { if (P.av[e.av]) di(e, 'arregla', AVERIAS[e.av].arregla); else sab = sab || { est: e.id, a: 'rompe', t: AVERIAS[e.av].rompe }; }
    else if (e.tipo === 'campana') { if (j.vivo && j.campana > 0) { if (P.pausaCampana > 0) nota = 'La campana se podrá tocar en ' + Math.ceil(P.pausaCampana) + ' s'; else di(e, 'campana', 'Tocar la campana'); } }
  }
  if (!sab && M && M.k === 'pizza' && M.c < 2) sab = { est: '', a: 'calcetin', t: 'Meter un calcetín' };
  return { usar, sab: j.vivo ? sab : null, nota: usar ? '' : nota };
}

export class Partida {
  /** jugadores: [{ id, nombre, color, persona }] ; impostor: índice o -1 al azar */
  constructor(o) {
    this.R = azar(o.semilla >>> 0); this.dif = o.dif ?? 0.55; this.t = 0; this.fase = 'roles'; this.tf = 0; this.reloj = o.turno || T.turno; this.est = 5; this.serv = 0;
    const n = o.jugadores.length; this.meta = o.meta || metaDe(n); this.impostor = o.impostor >= 0 ? o.impostor : Math.floor(this.R() * n);
    this.jugs = o.jugadores.map((q, i) => ({ i, id: q.id || '', nombre: q.nombre, color: q.color ?? i, persona: !!q.persona, vivo: true, x: 0, z: 0, rot: 0, vx: 0, vz: 0, mano: null, tarea: null, campana: 1, tCampana: 0, hizo: 0, vio: {}, pistas: [] }));
    this.ped = []; this.nPed = 0; this.tPed = 1; this.mesas = [null, null, null]; this.hornos = [null, null]; this.av = { luz: null, gas: null, imp: null }; this.olf = null; this.tFallo = 45 + this.R() * 30; this.cd = 14; this.pausaCampana = 12;
    this.reu = null; this.res = null; this.fin = null; this.ev = []; this.historia = []; this.ultReceta = -1;
    this.jugs.forEach(j => j.ia = new Cerebro(this, j)); this.alinea();
  }
  /** copia completa, para que otra persona pueda seguir la partida si se va quien la lleva */
  guarda() { const K = {}; for (const k of ['dif', 't', 'fase', 'tf', 'reloj', 'est', 'serv', 'meta', 'impostor', 'ped', 'nPed', 'tPed', 'mesas', 'hornos', 'av', 'olf', 'tFallo', 'cd', 'pausaCampana', 'reu', 'res', 'historia']) K[k] = this[k]; K.jugs = this.jugs.map(({ ia, vio, pistas, ...j }) => ({ ...j, tarea: null })); return JSON.parse(JSON.stringify(K)); }
  static carga(o) { const P = new Partida({ semilla: Math.random() * 1e9, dif: o.dif, meta: o.meta, impostor: o.impostor, jugadores: o.jugs }); const js = P.jugs; Object.assign(P, o, { jugs: js }); o.jugs.forEach((q, i) => Object.assign(js[i], q)); P.fin = null; P.ev = []; for (const h of P.hornos) if (h && !h.p) h.p = { k: 'pizza', m: h.m, c: h.c, sucia: -1, toc: [] }; if (P.fase === 'reunion') for (const j of P.vivos) if (!j.persona) { j.dicho = j.dicho || []; j.ia.reunion(); } return P; }
  di(t, o = {}) { this.ev.push({ t, ...o }); }
  get vivos() { return this.jugs.filter(j => j.vivo); }
  /** todos alrededor de la campana */
  alinea() { const V = this.jugs, c = EST.campana; V.forEach((j, k) => { const a = k / V.length * Math.PI * 2 + 0.4; [j.x, j.z] = choca(c.x + Math.cos(a) * 2, c.z + Math.sin(a) * 1.95); j.rot = Math.atan2(c.x - j.x, c.z - j.z); j.vx = j.vz = 0; j.tarea = null; j.salto = (j.salto | 0) + 1; j.ia.reinicia(); }); }

  paso(dt) {
    this.t += dt; this.tf += dt;
    if (this.fase === 'roles') { if (this.tf > T.roles) this.cambia('cocina'); return; }
    if (this.fase === 'reunion') return this.pasoReunion(dt);
    if (this.fase === 'resultado') { if (this.tf > T.resultado) this.trasResultado(); return; }
    if (this.fase !== 'cocina') return;
    this.reloj -= dt; this.cd = Math.max(0, this.cd - dt); this.pausaCampana = Math.max(0, this.pausaCampana - dt);
    this.pedidos(dt); this.maquinas(dt); this.fallo(dt);
    for (const j of this.jugs) { if (!j.persona) { j.ia.paso(dt); } if (j.tarea) this.sigueTarea(j, dt); }
    this.tVer = (this.tVer || 0) - dt; if (this.tVer <= 0) { this.tVer = 0.25; this.mira(); }
    if (this.fase === 'cocina') { if (this.est <= 0) this.termina('impostor', 'estrellas'); else if (this.serv >= this.meta) this.termina('cocineros', 'pedidos'); else if (this.reloj <= 0) { this.reloj = 0; this.termina('impostor', 'tiempo'); } }
  }
  cambia(f) { this.fase = f; this.tf = 0; this.di('fase', { f }); }
  termina(gana, por) { if (this.fin) return; this.fin = { gana, por, impostor: this.impostor }; this.cambia('fin'); this.di('fin', this.fin); }

  // ── pedidos, hornos y averías
  pedidos(dt) {
    for (const o of this.ped) o.p -= dt / T.paciencia;
    const v = this.ped.filter(o => o.p <= 0); if (v.length) { this.ped = this.ped.filter(o => o.p > 0); for (const o of v) { this.est--; this.di('vencido', { r: o.r }); } }
    this.tPed -= dt; const cupo = Math.min(4, this.meta - this.serv);
    if (this.ped.length < cupo && (this.tPed <= 0 || !this.ped.length)) {
      let r; const facil = this.nPed < 2; do r = Math.floor(this.R() * (facil ? 5 : RECETAS.length)); while (r === this.ultReceta || this.ped.some(o => o.r === r)); this.ultReceta = r;
      this.ped.push({ id: ++this.nPed, r, p: 1 }); this.tPed = 15 + this.R() * 6; this.di('pedido', { r });
    }
  }
  maquinas(dt) {
    const loco = this.av.gas ? 2.6 : 1;
    this.hornos.forEach((h, n) => { if (!h) return; h.t += dt * loco; const c = h.t > T.coccion + T.quema ? 2 : h.t > T.coccion ? 1 : 0; if (c !== h.c) { h.c = c; this.di(c === 1 ? 'lista' : 'quemada', { n }); } });
    if (this.olf) { this.olf.t += dt; if (this.olf.t >= T.olfa) this.finOlfa(); }
  }
  /** la pizzería es vieja: a veces algo se rompe solo, así que estar cerca no es prueba suficiente */
  fallo(dt) {
    this.tFallo -= dt; if (this.tFallo > 0) return; this.tFallo = 45 + this.R() * 35; const L = ['luz', 'gas', 'imp'].filter(a => !this.av[a]), av = L[Math.floor(this.R() * L.length)]; if (!av || L.length < 3) return;
    this.av[av] = { p: 0 }; this.di('averia', { av }); this.recuerda('averia', -1, av);
  }
  servir(j, p) {
    const k = this.ped.findIndex(o => RECETAS[o.r].m === p.m);
    if (p.sucia >= 0) { this.est--; if (k >= 0) this.ped.splice(k, 1); this.di('queja', { toc: p.toc, m: p.m }); if (this.est > 0) this.reunir('queja', j.i, p.toc); return; }
    if (k < 0) { this.est--; this.di('equivocado', { m: p.m, i: j.i }); return; }
    const o = this.ped.splice(k, 1)[0]; this.serv++; j.hizo += 2; this.di('servida', { r: o.r, i: j.i });
  }
  finOlfa() {
    const p = this.olf.p, i = this.olf.i, j = this.jugs[i]; this.olf = null; const sucia = p.sucia >= 0, toc = [...p.toc]; p.sucia = -1;
    if (!j.mano) j.mano = p; else { const n = this.mesas.findIndex(m => !m); if (n >= 0 && p.c === 0) this.mesas[n] = p; }
    if (sucia) { this.di('hallado', { i, toc, m: p.m }); p.toc = []; this.reunir('hallado', i, toc); } else { this.di('limpia', { i }); }
  }

  // ── acciones
  /** devuelve true si se pudo. Vale para personas y bots */
  usar(i) {
    const j = this.jugs[i]; if (!j || j.tarea) return false; const u = contexto(this, j).usar; if (!u) return false; const e = EST[u.est], M = j.mano;
    switch (u.a) {
      case 'toma': j.mano = { k: 'ing', v: e.ing }; break;
      case 'devuelve': case 'bota': j.mano = null; break;
      case 'pone': if (M.v === 0) this.mesas[e.n] = { k: 'pizza', m: 1, c: 0, sucia: -1, toc: [i] }; else { this.mesas[e.n].m |= 1 << M.v; this.toca(this.mesas[e.n], i); } j.mano = null; j.hizo += 0.5; break;
      case 'deja': this.mesas[e.n] = M; this.toca(M, i); j.mano = null; break;
      case 'alza': j.mano = this.mesas[e.n]; this.toca(j.mano, i); this.mesas[e.n] = null; break;
      case 'hornea': this.hornos[e.n] = { t: 0, c: 0, p: M, m: M.m }; j.mano = null; j.hizo += 0.5; break;
      case 'saca': { const h = this.hornos[e.n]; h.p.c = h.c; j.mano = h.p; this.toca(h.p, i); this.hornos[e.n] = null; break; }
      case 'entrega': j.mano = null; this.di('accion', { i, a: u.a, est: u.est }); this.servir(j, M); return true;
      case 'olfatea': this.olf = { t: 0, p: M, i, m: M.m, c: M.c }; this.toca(M, i); j.mano = null; break;
      case 'arregla': j.tarea = { a: 'arregla', est: e.id, t: 0 }; break;
      case 'campana': j.campana--; j.tCampana = this.t; this.di('accion', { i, a: u.a, est: u.est }); this.reunir('campana', i, []); return true;
    }
    this.di('accion', { i, a: u.a, est: u.est }); return true;
  }
  toca(p, i) { if (!p.toc.includes(i)) p.toc.push(i); }
  sigueTarea(j, dt) {
    const T1 = j.tarea, e = EST[T1.est]; if (lejos(e, j.x, j.z) > ALCANCE || !this.av[e.av]) { j.tarea = null; return; }
    const a = this.av[e.av]; a.p += dt / T.reparar * (j.vivo ? 1 : 0.6); if (a.p >= 1) { this.av[e.av] = null; j.hizo += 1; j.tarea = null; this.di('arreglo', { av: e.av, i: j.i }); }
  }
  sabotear(i) {
    const j = this.jugs[i]; if (!j || i !== this.impostor || this.cd > 0 || j.tarea) return false; const s = contexto(this, j).sab; if (!s) return false;
    if (s.a === 'calcetin') { const p = s.est ? this.mesas[EST[s.est].n] : j.mano; if (p.sucia >= 0) return false; p.sucia = i; this.toca(p, i); this.di('gesto', { i, est: s.est }); this.recuerda('gesto', i); }
    else { const av = EST[s.est].av; this.av[av] = { p: 0 }; this.di('averia', { av }); this.recuerda('averia', i, av); }
    this.cd = T.enfria; this.historia.push({ t: this.t, a: s.a, av: s.est }); return true;
  }

  // ── quién vio qué: de aquí salen las pistas, tanto para los bots como para las personas
  ve(a, b, max = 9) { const d = Math.hypot(a.x - b.x, a.z - b.z); return d < (this.av.luz ? 2.8 : max) && seVen(a.x, a.z, b.x, b.z); }
  mira() { for (const a of this.jugs) { if (!a.vivo) continue; for (const b of this.jugs) if (a !== b && b.vivo && this.ve(a, b)) a.vio[b.i] = { t: this.t, s: salaDe(b.x, b.z) }; } }
  recuerda(k, quien, av) {
    this.mira();
    for (const a of this.jugs) {
      if (!a.vivo || a.i === this.impostor && k === 'gesto') continue;
      if (k === 'gesto') { if (this.ve(a, this.jugs[quien], 6) && (a.persona || this.R() < 0.08 + this.dif * 0.22)) a.pistas.push({ k: 'gesto', j: quien, t: this.t }); continue; }
      const s = salaDe(EST[av].x, EST[av].z), dentro = salaDe(a.x, a.z) === s;
      for (const b of this.vivos) { const v = a.vio[b.i]; if (b === a || !v) continue; if (v.s === s && this.t - v.t < 7) a.pistas.push({ k: 'cerca', j: b.i, av, t: this.t }); else if (!dentro && this.t - v.t < 1) a.pistas.push({ k: 'conmigo', j: b.i, av, t: this.t }); }
    }
  }
  /** lo que una persona puede contar en la reunión: lo más importante primero */
  pistasDe(i) {
    const j = this.jugs[i], L = j.pistas.slice(-8).sort((a, b) => (b.k === 'gesto') - (a.k === 'gesto') || (b.k === 'cerca') - (a.k === 'cerca') || b.t - a.t).slice(0, 4).map(p => ({ ...p, hace: Math.round(this.t - p.t) }));
    const V = Object.entries(j.vio).filter(([k, v]) => this.jugs[k].vivo && this.t - v.t < 40).sort((a, b) => b[1].t - a[1].t); for (const [k, v] of V) { if (L.length >= 5) break; if (!L.some(p => p.j === +k)) L.push({ k: 'vi', j: +k, s: v.s, hace: Math.round(this.t - v.t) }); }
    return L;
  }

  // ── reunión
  reunir(motivo, quien, toc) {
    this.reu = { motivo, quien, toc: toc.slice(), dur: T.reunion, votos: {}, dice: this.jugs.map(j => ({ t: -9, n: 0 })) };
    for (const j of this.jugs) { j.dicho = this.pistasDe(j.i); j.antes = salaDe(j.x, j.z); if (this.olf && this.olf.i === j.i && !j.mano) { j.mano = this.olf.p; this.olf = null; } }
    this.alinea(); this.cambia('reunion'); this.di('reunion', { motivo, quien, toc: this.reu.toc });
    for (const j of this.vivos) if (!j.persona) j.ia.reunion();
  }
  dice(i, txt, claim) { const j = this.jugs[i], r = this.reu; if (this.fase !== 'reunion' || !j || !j.vivo) return false; txt = String(txt).trim().slice(0, 140); if (!txt || this.t - r.dice[i].t < 0.7 || r.dice[i].n > 30) return false; r.dice[i].t = this.t; r.dice[i].n++; this.di('chat', { i, txt }); for (const q of this.vivos) if (!q.persona && q !== j) q.ia.oye(i, txt, claim); return true; }
  /** a: índice de jugador, o -1 para saltar */
  votar(i, a) { const j = this.jugs[i], r = this.reu; if (this.fase !== 'reunion' || !j || !j.vivo || i in r.votos || !(a === -1 || (this.jugs[a] && this.jugs[a].vivo))) return false; r.votos[i] = a; this.di('voto', { i }); return true; }
  pasoReunion(dt) {
    const r = this.reu, V = this.vivos; for (const j of V) if (!j.persona) j.ia.pasoReunion(dt);
    const falta = V.filter(j => !(j.i in r.votos)); if (!falta.length && this.tf < r.dur - 2.5) r.dur = this.tf + 2.5;
    if (this.tf >= r.dur) this.cuenta();
  }
  cuenta() {
    const r = this.reu, c = {}; for (const k in r.votos) c[r.votos[k]] = (c[r.votos[k]] || 0) + 1;
    const L = Object.entries(c).sort((a, b) => b[1] - a[1]), sale = L.length && +L[0][0] >= 0 && (!L[1] || L[1][1] < L[0][1]) ? +L[0][0] : -1;
    this.res = { quien: sale, era: sale === this.impostor, votos: { ...r.votos }, empate: sale < 0 && L.length > 1 && L[0][1] === L[1][1] };
    if (sale >= 0) { const j = this.jugs[sale]; j.vivo = false; if (j.mano) j.mano = null; for (const q of this.vivos) if (!q.persona) q.ia.trasVoto(this.res); }
    this.cambia('resultado'); this.di('resultado', this.res);
  }
  trasResultado() {
    if (this.res.era) return this.termina('cocineros', 'descubierto');
    if (this.vivos.length <= 2) return this.termina('impostor', 'mayoria');
    this.reu = null; this.res = null; for (const j of this.jugs) { j.pistas = []; j.vio = {}; } this.cd = Math.max(this.cd, 14); this.pausaCampana = 20; for (const o of this.ped) o.p = Math.max(o.p, 0.35); this.alinea(); this.cambia('cocina');
  }
}

// ───────── frases ─────────
/** una pista en palabras. n: función índice → nombre */
export function frasePista(p, n) {
  const q = n(p.j);
  if (p.k === 'gesto') return `¡Vi a ${q} meter algo raro en una pizza!`;
  if (p.k === 'cerca') return `Vi a ${q} cerca justo antes ${AVERIAS[p.av].de}`;
  if (p.k === 'conmigo') return `${q} estaba conmigo cuando ${AVERIAS[p.av].cuando}`;
  return p.hace < 3 ? `${q} y yo estábamos en ${SALAS[p.s]}` : `Vi a ${q} en ${SALAS[p.s]} hace ${p.hace} segundos`;
}
/** el siguiente paso útil para alguien, para la flecha de ayuda */
export function sugerencia(P, j) { const P2 = Object.create(P); P2.impostor = -1; P2.R = () => 0.5; P2.dif = 1; const w = new Cerebro(P2, j).elige(); return w && w.est ? w.est : ''; }
export { ingredientes };
