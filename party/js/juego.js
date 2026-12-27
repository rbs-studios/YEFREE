/* YEFREE Party · el juego: menús, marcador, controles y el ciclo que une las reglas, los minijuegos, la red y lo que se ve.
   Los nombres y textos de otras personas entran siempre con textContent. */
import { cargarRobot, robotListo } from '../../arena-robot.js';
import { lim, COLORES, NOMCOL, FRASES, BOTS, baraja, limpio } from './mate.js';
import { Partida, OBJ, PRECIO, PREMIO, RONDAS, monedas } from './partida.js';
import { NODOS, NOMBRE, distancias } from './tablero.js';
import { crearMini, INFO, IDS, HAB, BEAT, COSAN } from './minis.js';
import { Vista } from './vista.js';
import { Isla, icono } from './isla.js';
import { Arena, Podio } from './arenas.js';
import { Sonido } from './sonido.js';
import { Canal, Sala, MAX, limpiaCodigo } from './red.js';

const $ = i => document.getElementById(i), qs = new URLSearchParams(location.search), copia = o => JSON.parse(JSON.stringify(o));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
/** crea elementos sin usar innerHTML */
const h = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) { const v = p[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const x of c.flat()) if (x != null && x !== false) e.append(x); return e; };
let H = null; try { H = JSON.parse(sessionStorage.getItem('yefree_handoff') || 'null'); } catch (e) { }
const MARCO = window.parent !== window, avisa = m => { if (MARCO) try { window.parent.postMessage(m, location.origin === 'null' ? '*' : location.origin); } catch (e) { } };
const NOMBRE_YO = limpio((H && H.name) || LS.get('m3d_guest_name', '') || 'Invitado', 16) || 'Invitado', TACTIL = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
let LOWFX = false; try { LOWFX = !!JSON.parse(localStorage.getItem('yefree-settings') || '{}').lowfx; } catch (e) { } LOWFX = LOWFX || matchMedia('(prefers-reduced-motion:reduce)').matches;
const AJ = Object.assign({ cal: 'auto', vFx: 0.8, vMus: 0.6, mudo: !!LS.get('m3d_muted', false), nivel: 1, rondas: 6, color: [...NOMBRE_YO].reduce((a, c) => a + c.charCodeAt(0), 0) % 8, rapido: true }, LS.get('party_aj', {})), guarda = () => LS.set('party_aj', AJ);
AJ.color = lim(AJ.color | 0, 0, 7); AJ.nivel = lim(AJ.nivel | 0, 0, 2); if (!RONDAS.includes(AJ.rondas)) AJ.rondas = 6;
const son = new Sonido(AJ), calidad = () => AJ.cal === 'auto' ? (TACTIL ? 'baja' : (navigator.hardwareConcurrency || 4) >= 8 ? 'alta' : 'media') : AJ.cal;

const G = { modo: 'menu', P: null, E: null, yo: -1, cola: [], isla: null, arena: null, podio: null, mini: null, corre: false, sala: null, canal: null, vista: null, pausa: false, vis: null, tFoto: 0, tExtra: 0, suelto: '' };
window.PARTY = G;
const enIsla = () => !G.arena && !G.podio, soy = i => i === G.yo, nom = i => soy(i) ? 'Tú' : G.E.J[i].nombre, Es = (i, yo, el) => soy(i) ? yo : G.E.J[i].nombre + ' ' + el;

// ───────── avisos ─────────
function cartel(t, sub = '', ms = 1700, color = '') { const e = $('car'); e.replaceChildren(h('b', { class: 'ti', style: color ? 'color:' + color : '' }, t), sub ? h('span', {}, sub) : ''); e.classList.remove('pop', 'hide'); void e.offsetWidth; e.classList.add('pop'); clearTimeout(cartel.t); cartel.t = setTimeout(() => e.classList.add('hide'), ms); }
function nota(...t) { const e = h('p', {}, ...t), n = $('not'); n.append(e); while (n.children.length > 4) n.firstChild.remove(); setTimeout(() => e.remove(), 4200); }
/** cierra y abre el telón alrededor de un cambio de escenario */
function telon(f) { if (G.manual || LOWFX) { f(); return; } const t = $('telon'); son.toca('telon'); t.className = 'cierra'; G.enTelon = true; setTimeout(() => { G.enTelon = false; f(); t.className = 'abre'; }, 330); }

// ───────── partida ─────────
function sillas(P) { const u = new Set(P.map(p => p.color)), li = baraja(COLORES.map((c, i) => i).filter(i => !u.has(i))), no = baraja(BOTS.filter(b => !P.some(p => p.nombre === b))), J = P.map(p => ({ id: p.id, nombre: p.nombre, color: p.color, bot: false })); while (J.length < 4) J.push({ id: 'bot' + J.length, nombre: no.pop(), color: li.pop(), bot: true }); return J; }
const cbs = () => ({ minis: IDS, suceso: (v, n) => { const E = copia(G.P.E); if (G.sala) G.sala.suceso(v, n, E); G.cola.push([v, E]); }, cambio: () => { if (G.sala) G.sala.difunde(); if (!G.cola.length && !(G.isla.an)) { G.E = copia(G.P.E); G.isla.E = G.E; } } });
function limpia() { quitaEscena(); G.cola = []; G.P = null; G.E = null; G.vis = null; G.isla.an = null; G.isla.mapa = false; G.pagado = false; $('not').replaceChildren(); $('car').classList.add('hide'); }
function nueva(P, rondas) { limpia(); G.P = new Partida({ J: sillas(P), rondas, jefe: true, ...cbs() }); G.E = copia(G.P.E); }
function entraJuego() { modo('juego'); G.vista.ponRobots(G.E.J, G.yo); G.isla.ver(true); G.isla.pon(G.E); pintaHud(); son.musica('PixelatedMorning.mp3'); }
function solo() { nueva([{ id: 'yo', nombre: NOMBRE_YO, color: AJ.color }], AJ.rondas); G.yo = 0; entraJuego(); window.medirJuego?.('juego_3d', 'party_solo'); }
function pide(m) { if (G.yo < 0) return; if (G.P && G.P.jefe) { G.P.pide(G.yo, m); if (m.a === 'listo') G.E.listos[G.yo] = 1; } else if (G.sala) { G.sala.pide(m); if (m.a === 'listo') G.E.listos[G.yo] = 1; else G.mandado = performance.now(); } panel(); }
G.pide = pide;

// ───────── sucesos: uno a la vez, en orden ─────────
const SUE = { hallazgo: ['¡Encontraste un cofre!', 'encontró un cofre', '8 tuercas'], fiesta: ['¡Fiesta para todos!', 'trajo la fiesta', '5 tuercas para cada robot'], regalo: ['¡Un regalo!', 'recibió un regalo', ''], cohete: ['¡Cohete gratis!', 'despega', 'Directo cerca de la corona'], robo: ['¡Manos rápidas!', 'metió la mano', ''], cambio: ['¡Cambio de lugar!', 'cambia de lugar', ''], cortocircuito: ['¡Cortocircuito!', 'hizo cortocircuito', 'Se pierden tuercas'], reparto: ['Te toca compartir', 'tiene que compartir', '3 tuercas o menos para cada rival'], salida: ['¡De vuelta a la salida!', 'vuelve a la salida', ''], mudanza: ['¡La corona se muda!', 'espantó a la corona', 'Miren adónde se va'], impuesto: ['¡Impuesto sorpresa!', 'trajo el impuesto', '4 tuercas menos para cada robot'] };
function toma(v, E) {
  const antes = G.E; G.E = E; G.mandado = 0; const X = { son: (k, x) => son.toca(k, x), hud: () => { G.vis = null; pintaHud(); }, fin: () => { G.vis = null; pintaHud(); } }; const isla = () => { G.isla.evento(v, E, X); };
  if (v.t === 'mini') { telon(() => entraMini(v.id, v.s)); return; } if (v.t === 'mgo') { if (!G.mini) entraMini(E.mini, E.sem); arranca(); return; }
  if (v.t === 'mres') { if (G.mini && !G.mini.acabo) G.mini.acaba(v.P); resultado(v); G.vis = null; pintaHud(); G.hasta = performance.now() + 5600; return; }
  if (v.t === 'podio') { telon(() => { quitaEscena(); G.isla.ver(false); G.podio = new Podio(G.vista, E.J, E.res || Partida.puestos(E.J)); pintaHud(); son.musica('FancyDay.mp3'); const g = (E.res || []).indexOf(1); cartel(soy(g) ? '¡Ganaste la fiesta!' : '¡Ganó ' + E.J[g].nombre + '!', '', 3200, COLORES[E.J[g].color]); son.toca(soy(g) ? 'gana' : 'fin'); }); setTimeout(() => G.E === E && final(), G.manual ? 0 : 4300); return; }
  if (!enIsla()) { telon(() => { aIsla(antes); isla(); banner(v, E); }); return; }
  if (['corona', 'objeto', 'trampa', 'cae'].includes(v.t)) G.vis = copia(antes.J); isla(); banner(v, E); pintaHud();
}
function banner(v, E) {
  const i = v.i, c = COLORES[E.J[i || 0].color];
  if (v.t === 'presenta') { cartel('YEFREE Party', 'Orden de los turnos: ' + E.orden.map(k => E.J[k].nombre).join(', '), 4600); son.toca('gana'); }
  else if (v.t === 'ronda') { const u = E.rondas - E.ronda; cartel(u ? 'Ronda ' + E.ronda : '¡Última ronda!', u === 1 && E.rondas > 3 ? 'Desde ahora, las casillas azules y rojas valen doble' : 'Faltan ' + (u + 1) + (u ? ' rondas' : ' ronda'), 2000); son.toca('turno'); }
  else if (v.t === 'turno') { if (soy(i)) { cartel('¡Te toca!', '', 1100, c); son.toca('turno'); } else cartel('Turno de ' + E.J[i].nombre, '', 1000, c); }
  else if (v.t === 'corona') { cartel(soy(i) ? '¡Conseguiste una corona!' : '¡Corona para ' + E.J[i].nombre + '!', 'La próxima corona aparece en otro lugar', 2600, '#ffc21f'); }
  else if (v.t === 'objeto') cartel(OBJ[v.k].n, Es(i, 'Lo usas en este turno', 'lo usa en este turno'), 1800, c);
  else if (v.t === 'trampa') cartel(soy(i) ? '¡Pisaste una cáscara!' : E.J[i].nombre + ' pisó una cáscara', 'Era de ' + (soy(v.d) ? 'ti' : E.J[v.d].nombre), 2000);
  else if (v.t === 'cae' && v.s) { const s = SUE[v.s]; let t = s[2]; if (v.s === 'regalo') t = v.o ? OBJ[v.o].n : ''; if (v.s === 'robo') t = v.q + ' tuercas de ' + (soy(v.d) ? 'ti' : E.J[v.d].nombre); if (v.s === 'cambio') t = 'Con ' + (soy(v.d) ? 'tigo' : E.J[v.d].nombre); if (v.s === 'cortocircuito') t = -v.q + ' tuercas menos'; cartel(soy(i) ? s[0] : E.J[i].nombre + ' ' + s[1], v.s === 'cambio' && soy(v.d) ? 'Contigo' : t, 2900, v.k === 'u' ? '#8dffb0' : '#d9b8ff'); }
  else if (v.t === 'cae' && v.o) cartel(OBJ[v.o].n, OBJ[v.o].d, 1500); else if (v.t === 'bono') { const T = { gan: ['Corona al campeón', 'Más minijuegos ganados'], cam: ['Corona al caminante', 'Más casillas recorridas'], mal: ['Corona a la mala suerte', 'Más casillas rojas y fallas'] }[v.k]; cartel(v.L.length ? v.L.map(nom).join(' y ') : 'Nadie', T[0] + ' · ' + T[1] + ': ' + v.m, 3500, '#ffc21f'); son.toca('corona'); G.vis = null; pintaHud(); }
}
function quitaEscena() { G.vista.barre(); $('not').replaceChildren(); $('car').classList.add('hide'); if (G.arena) { G.arena.fuera(); G.arena = null; } if (G.podio) { G.podio.fuera(); G.podio = null; } G.mini = null; G.corre = false; for (const i of ['ficha', 'res', 'fin', 'tac', 'mt', 'pista', 'med']) $(i).classList.add('hide'); }
function aIsla(E) { quitaEscena(); G.isla.ver(true); G.isla.pon(E || G.E); son.musica('PixelatedMorning.mp3'); pintaHud(); }

// ───────── minijuegos ─────────
function eventosMini(m) {
  const V = G.vista, yo = j => j && j.i === G.yo;
  return {
    manda: q => { if (G.sala) G.sala.mini(m.semilla, q); }, suceso: e => {
      const j = e.j, s = (k, x) => son.toca(k, x), c = j && COLORES[G.E.J[j.i].color];
      if (e.t === 'ya') { cartel('¡Ya!', '', 700); s('ya'); } else if (e.t === 'salta') s('salta'); else if (e.t === 'embiste') s('embiste'); else if (e.t === 'golpe') { s('golpe'); V.estalla(j.x, j.y + 1, j.z, 10, ['#fff', '#ffc52e'], 4); if (yo(j) && !LOWFX) V.tiembla = 1; }
      else if (e.t === 'muere') { s('muere'); if (yo(j) && !m.acabo) cartel('¡Afuera!', 'Mira cómo termina', 1600); else nota(h('b', { style: 'color:' + c }, G.E.J[j.i].nombre), ' quedó fuera'); }
      else if (e.t === 'colores') { if (e.f === 1) { s('color'); } if (e.f === 2) s('cae'); } else if (e.t === 'yunque') { s('yunque'); V.estalla(e.c.x, 0.2, e.c.z, 6, '#8a94a5', 3); }
      else if (e.t === 'toma') { const v = e.v; if (yo(j)) { s(v > 1 ? 'oro' : v > 0 ? 'tuerca' : 'golpe'); if (v !== 1) V.flota((v > 0 ? '+' : '−') + Math.abs(v), j.x, j.y + 2.2, j.z, v > 0 ? '#ffe28a' : '#ffb0a6', 0.8, 0.9); } if (v > 1) V.estalla(j.x, 1, j.z, 6, '#ffb400', 3); if (v < 0) V.estalla(j.x, 1.4, j.z, 10, ['#fff', '#ffc52e'], 4); }
      else if (e.t === 'pasa') { s('pasa'); if (yo(j)) cartel('¡Tienes la bomba!', 'Toca a otro para pasarla', 1000, '#ff6a5c'); } else if (e.t === 'bum') { s('bum'); V.estalla(j.x, 1, j.z, 60, ['#ff8a2e', '#ffc52e', '#3b4454', '#fff'], 8, 0.3, 1.2); if (!LOWFX) V.tiembla = 2; }
      else if (e.t === 'mancha') { s('mancha'); V.estalla(e.c.x, 0.3, e.c.z, 30, c, 6, 0.22); } else if (e.t === 'mira') s(e.m === 1 ? 'alto' : e.m === 0 ? 'sigue' : 'tic'); else if (e.t === 'visto') { s('visto'); V.flota('¡Te vi!', j.x, 2.6, j.z, '#ffb0a6', 0.8); } else if (e.t === 'meta') { s('gana'); V.estalla(j.x, 1.5, j.z, 30, [c, '#fff'], 5); }
      else if (e.t === 'num') s('num'); else if (e.t === 'nota') { if (yo(j)) { s('nota' + Math.max(0, e.r)); juicio(e.r); } } else if (e.t === 'bombea') { if (yo(j)) s('bombea', j.pts); } else if (e.t === 'quema') { if (yo(j)) { s('quema'); cartel('¡Se recalentó!', 'Espera a que se enfríe', 1300); } } else if (e.t === 'revienta') { s('revienta'); V.estalla(j.x + 0.45, 2.2, -0.4, 50, [c, '#fff'], 7, 0.22, 1.4); }
      else if (e.t === 'fin') { s('fin'); cartel('¡Tiempo!', '', 1500); G.tFin = 2.3; if (m.id === 'cuenta') { cartel('Eran ' + m.tot, COSAN[m.que], 3000); G.tFin = 3.6; } }
    }
  };
}
function entraMini(id, s) {
  quitaEscena(); G.isla.ver(false); const E = G.E, m = G.mini = crearMini({ id, semilla: s, yo: G.yo, jefe: !G.sala || G.sala.dirijo, bots: E.J.map(j => j.bot), col: E.J.map(j => j.color), nivel: G.sala ? G.sala.cfg.nivel : AJ.nivel, X: {} }); m.X = eventosMini(m); G.arena = new Arena(G.vista, id, m, { son: (k, x) => son.toca(k, x) }); G.corre = false; G.tFin = 0; G.beat = -1; G.cu = 9; G.vis = null; pintaHud(); ficha(id);
}
function ficha(id) {
  const I = INFO[id], T = id === 'baile' ? (TACTIL ? 'Toca las flechas de abajo' : 'Flechas o W A S D') : id === 'cuenta' ? (TACTIL ? 'Toca − y +' : 'A y D o ← y → cambian tu número') : id === 'globo' ? (TACTIL ? 'Toca el botón grande' : 'Barra espaciadora') : id === 'estatua' ? (TACTIL ? 'Empuja la palanca hacia arriba' : 'W o ↑ para avanzar') : (TACTIL ? 'Palanca para moverte · botón para ' : 'W A S D o flechas · Espacio para ') + I.a.toLowerCase();
  $('ficha').replaceChildren(h('div', { class: 'fe' }, I.e), h('h2', { class: 'ti' }, I.n), h('p', {}, I.d + (id === 'cuenta' ? ' Esta vez: ' + COSAN[G.mini.que] + '.' : '')), h('p', { class: 'ctl' }, T), h('div', { class: 'pre' }, PREMIO.map((p, i) => h('span', {}, (i + 1) + 'º ', h('b', {}, '+' + p)))), G.yo >= 0 ? h('button', { class: 'bt pr', id: 'b-listo', onclick: () => { son.toca('clic'); listo(); } }, '¡Listo!') : null, h('div', { id: 'listos' })); $('ficha').classList.remove('hide'); pintaListos();
}
function listo() { if (G.suelto) { arranca(); return; } if (G.E.fase === 'previa' && !G.E.listos[G.yo]) pide({ a: 'listo' }); pintaListos(); }
function pintaListos() { const b = $('b-listo'), E = G.E; if (!b || G.suelto) return; b.disabled = !!E.listos[G.yo]; b.textContent = E.listos[G.yo] ? 'Esperando…' : '¡Listo!'; $('listos').replaceChildren(...E.J.map((j, i) => h('i', { class: E.listos[i] ? 'on' : '', style: 'background:' + COLORES[j.color], title: j.nombre }))); }
function arranca() { if (!G.mini || G.corre) return; $('ficha').classList.add('hide'); G.corre = true; if (G.mini.id === 'baile') son.pausa(true); else son.musica('PhsychoDumb.mp3'); controles(true); $('mt').classList.remove('hide'); $('pista').classList.toggle('hide', G.mini.id !== 'baile' || G.yo < 0); $('med').classList.toggle('hide', G.mini.id !== 'globo' || G.yo < 0); }
function resultado(v) {
  const E = G.E, L = [0, 1, 2, 3].sort((a, b) => v.P[a] - v.P[b]); controles(false); $('mt').classList.add('hide'); $('pista').classList.add('hide'); $('med').classList.add('hide'); son.pausa(false);
  const pie = G.suelto ? h('footer', {}, bt('Otro minijuego', () => { menu(); sueltos(); }), bt('Otra vez', () => practica(G.suelto), 'pr')) : null, dato = j => { const q = G.mini && G.mini.J[j], id = G.mini && G.mini.id; if (!q) return ''; return id === 'lluvia' ? q.pts + ' tuercas' : id === 'pinta' ? Math.round(q.pts / 1.96) + ' % del piso' : id === 'cuenta' ? 'dijo ' + q.pts : id === 'baile' ? q.pts + ' puntos' : id === 'globo' ? (q.tm > 0 ? q.tm.toFixed(1) + ' s' : Math.floor(q.pts) + ' %') : id === 'estatua' ? (q.meta ? (1000 - q.pts).toFixed(1) + ' s' : 'no llegó') : q.vivo ? 'aguantó' : q.tm.toFixed(1) + ' s'; };
  $('res').replaceChildren(h('h2', { class: 'ti' }, v.P[G.yo] === 1 ? '¡Ganaste ' + INFO[G.mini.id].n + '!' : INFO[G.mini.id].n), ...L.map(i => h('div', { class: 'fr' + (soy(i) ? ' yo' : '') }, h('u', { class: 'ti' }, v.P[i] + 'º'), h('i', { style: 'background:' + COLORES[E.J[i].color] }), h('b', {}, E.J[i].nombre), h('em', {}, dato(i)), G.suelto ? null : h('strong', {}, '+' + v.q[i] + ' 🔩'))), pie || ''); $('res').classList.remove('hide'); son.toca(v.P[G.yo] === 1 ? 'gana' : v.P[G.yo] === 4 ? 'pierde' : 'mas');
}
function practica(id) { limpia(); G.suelto = id; const J = sillas([{ id: 'yo', nombre: NOMBRE_YO, color: AJ.color }]); G.E = copia(new Partida({ J, rondas: 6 }).E); G.E.fase = 'previa'; G.yo = 0; modo('juego'); G.vista.ponRobots(G.E.J, 0); entraMini(id, +qs.get('semilla') || 1 + Math.floor(Math.random() * 1.9e9)); window.medirJuego?.('juego_3d', 'party_minijuego'); }
G.practica = practica;

// ───────── marcador ─────────
let fH = '';
function pintaHud() {
  const E = G.E; if (!E || G.modo !== 'juego') return; const J = G.vis || E.J, P = Partida.puestos(J), m = G.mini, turno = enIsla() && !['mini', 'cierre', 'bonos', 'podio', 'fin', 'inicio'].includes(E.fase) ? E.i : -1;
  const pt = j => { const id = m.id; return !m.J[j].vivo ? 'fuera' : id === 'lluvia' ? m.J[j].pts + ' 🔩' : id === 'pinta' ? Math.round(m.J[j].pts / 1.96) + ' %' : id === 'baile' ? String(m.J[j].pts) : id === 'globo' ? Math.floor(m.J[j].pts) + ' %' : id === 'estatua' ? (m.J[j].meta ? '¡llegó!' : Math.round((10 - m.J[j].z) / 20 * 100) + ' %') : id === 'cuenta' ? (soy(j) || m.acabo ? String(m.J[j].num) : '?') : 'en juego'; };
  const F = JSON.stringify([J.map((j, i) => [j.nombre, j.color, j.tu, j.co, j.obj, m ? pt(i) : 0]), P, turno, G.yo, G.suelto]); if (F !== fH) { fH = F; $('jug').replaceChildren(...J.map((j, i) => h('div', { class: 'ju' + (i === turno ? ' act' : '') + (soy(i) ? ' yo' : '') + (m && !m.J[i].vivo ? ' no' : ''), style: '--c:' + COLORES[j.color] }, h('b', {}, j.nombre), m ? h('span', { class: 'mp ti' }, pt(i)) : h('span', { class: 'cu2' }, h('i', { class: 'ti' }, '👑' + j.co), h('i', { class: 'ti' }, '🔩' + j.tu)), m ? null : h('small', {}, P[i] + 'º', h('em', {}, j.obj.map(k => OBJ[k].e).join('')))))); }
  $('ron').classList.toggle('hide', !!m || !!G.podio); $('hud').classList.toggle('mini', !!m); const D = G.yo >= 0 ? distancias(E.corona)[E.J[G.yo].pos] : 0; $('ron').replaceChildren(h('b', {}, 'Ronda ' + E.ronda + ' de ' + E.rondas), G.yo >= 0 ? h('span', {}, D ? 'Corona a ' + D + (D === 1 ? ' paso' : ' pasos') : 'Estás en la corona') : ''); panel();
}
let fP = '';
/** lo que puede hacer quien tiene el turno */
function panel() {
  const p = $('pan'), E = G.E, an = !G.isla || G.isla.an || G.cola.length || G.enTelon; if (G.modo !== 'juego' || !E || !enIsla() || an || !soy(E.i) || G.mandado > performance.now() - 2500 || !['turno', 'cruce'].includes(E.fase) || G.pausa) { if (fP) { fP = ''; p.classList.add('hide'); } $('mapa').classList.toggle('hide', !E || !enIsla() || G.modo !== 'juego'); return; }
  $('mapa').classList.remove('hide'); const j = E.J[G.yo], F = JSON.stringify([E.fase, E.usa, j.obj, j.pos, E.ronda]); if (F === fP) return; fP = F; p.classList.remove('hide');
  if (E.fase === 'cruce') { const D = distancias(E.corona), S = NODOS[j.pos].sig.slice().sort((a, b) => NODOS[a].x - NODOS[b].x); p.replaceChildren(h('p', {}, '¿Por dónde sigues?'), h('div', { class: 'op' }, S.map((s, k) => h('button', { class: 'bt pr', onclick: () => { son.toca('clic'); pide({ a: 'ruta', v: s }); } }, k ? 'Derecha →' : '← Izquierda', h('small', {}, 'Corona a ' + (D[s] + 1) + ' pasos'))))); }
  else if (E.usa === 'elige') p.replaceChildren(h('p', {}, 'Elige tu número'), h('div', { class: 'op n' }, [1, 2, 3, 4, 5, 6].map(n => h('button', { class: 'bt pr ti', onclick: () => pide({ a: 'tira', v: n }) }, String(n)))));
  else p.replaceChildren(h('div', { class: 'op' }, !E.usa ? j.obj.map(k => h('button', { class: 'bt ob', title: OBJ[k].d, onclick: () => pide({ a: 'obj', k }) }, h('span', {}, OBJ[k].e + ' ' + OBJ[k].n), h('small', {}, OBJ[k].d))) : null, h('button', { class: 'bt pr gr ti', id: 'b-tira', onclick: () => pide({ a: 'tira' }) }, E.usa === 'doble' ? 'Tirar dos dados' : 'Tirar el dado')));
}
function juicio(r) { const e = $('jui'); e.textContent = r === 2 ? '¡Perfecto!' : r === 1 ? 'Bien' : r === 0 ? 'Uy' : 'Tarde'; e.className = 'ti r' + Math.max(0, r); void e.offsetWidth; e.classList.add('pop'); }
const FLE = ['←', '↓', '↑', '→'], notas = [];
function pintaPista(m) { const c = $('pista'), n = $('nts'); m.NT.forEach((q, i) => { const d = q.t - m.T, v = d < 1.9 && d > -0.35 && !(m.J[G.yo].hec[i] > 0); let e = notas[i]; if (v && !e) { e = notas[i] = h('i', { class: 'd' + q.d }, FLE[q.d]); n.append(e); } if (e && !v) { e.remove(); notas[i] = null; } else if (e) { e.style.transform = 'translate(-50%,-50%) translateX(' + (d / 1.9 * (c.clientWidth - 78)).toFixed(1) + 'px)'; e.style.opacity = d < -0.05 ? 0.35 : 1; } }); $('rch').textContent = m.J[G.yo].ra > 3 ? m.J[G.yo].ra + ' seguidas' : ''; }

// ───────── final ─────────
function final() {
  const E = G.E, P = E.res || Partida.puestos(E.J), L = [0, 1, 2, 3].sort((a, b) => P[a] - P[b]), S = G.sala, k = P[G.yo] || 0, m = k ? monedas(k, E.rondas) : 0; if (!G.pagado) { G.pagado = true; if (m && MARCO) avisa({ t: 'm3d_reward', n: m, src: 'party' }); if (S && S.dirijo) { E.J.forEach((j, i) => { if (P[i] === 1 && !j.bot) S.copa(j.id); }); } }
  $('fin').replaceChildren(h('h2', { class: 'ti' }, k === 1 ? '¡Ganaste la fiesta!' : k ? 'Quedaste en el puesto ' + k : 'Fin de la fiesta'), m && MARCO ? h('p', { class: 'mo' }, '+' + m + ' 🪙 para tu cuenta') : '', ...L.map(i => { const c = S && S.P.get(E.J[i].id); return h('div', { class: 'fr' + (soy(i) ? ' yo' : '') }, h('u', { class: 'ti' }, P[i] + 'º'), h('i', { style: 'background:' + COLORES[E.J[i].color] }), h('b', {}, E.J[i].nombre + (c && c.copas ? ' 🏆' + c.copas : '')), h('strong', {}, '👑 ' + E.J[i].co + '  🔩 ' + E.J[i].tu)); }), S && !S.dirijo ? h('p', { class: 'nt' }, 'Quien dirige la sala puede empezar otra fiesta.') : '', h('footer', {}, bt(S ? 'Salir de la sala' : 'Menú', menu), S ? (S.dirijo ? bt('Volver a la sala', () => { S.aSala(); limpia(); fondo(); modo('menu'); pintaRed(true); }, 'pr') : null) : bt('Otra fiesta', solo, 'pr'))); $('fin').classList.remove('hide');
}

// ───────── ventanas y menú ─────────
const bt = (t, f, c = '') => h('button', { class: 'bt ' + c, onclick: () => { son.abre(); son.toca('clic'); f(); } }, t);
let alCerrar = null;
function ventana(t, cuerpo, pie, cerrar) { const v = $('ven'), s = v.querySelector('.cu'), y = v.dataset.t === t ? s.scrollTop : 0; v.dataset.t = t; v.querySelector('h2').textContent = t; s.replaceChildren(...cuerpo.filter(Boolean)); v.querySelector('footer').replaceChildren(...pie.filter(Boolean)); v.classList.remove('hide'); s.scrollTop = y; alCerrar = cerrar; }
function cierra() { $('ven').classList.add('hide'); $('ven').dataset.t = ''; alCerrar = null; }
const seg = (L, v, f) => { const e = h('div', { class: 'seg' }); for (const [k, t] of L) e.append(h('button', { class: k === v ? 'on' : '', onclick: ev => { for (const b of e.children) b.classList.remove('on'); ev.currentTarget.classList.add('on'); son.toca('clic'); f(k); } }, t)); return e; };
const fila = (t, e) => h('div', { class: 'fi' }, h('label', {}, t), e), rango = k => { const i = h('input', { type: 'range', min: 0, max: 1, step: 0.05, 'aria-label': 'Volumen' }); i.value = AJ[k]; i.oninput = () => { AJ[k] = +i.value; guarda(); son.volumen(); }; return h('div', { style: 'flex:2 1 220px' }, i); };
const segRon = f => seg([[4, 'Corta (4)'], [6, 'Normal (6)'], [10, 'Larga (10)']], AJ.rondas, v => { AJ.rondas = v; guarda(); textoSolo(); f && f(); }), segNiv = f => seg(HAB.map((n, i) => [i, n.n]), AJ.nivel, v => { AJ.nivel = v; guarda(); f && f(); });
const textoSolo = () => { $('m-solo').lastElementChild.textContent = AJ.rondas + ' rondas contra 3 bots, unos ' + { 4: 6, 6: 9, 10: 15 }[AJ.rondas] + ' minutos'; };
function modo(m) { G.modo = m; $('menu').classList.toggle('hide', m !== 'menu'); $('hud').classList.toggle('hide', m !== 'juego'); $('b-fra').classList.toggle('hide', !G.sala); $('fras').classList.add('hide'); cierra(); G.pausa = false; suelta(); fH = fP = ''; $('pan').classList.add('hide'); }
/** detrás del menú: la isla con cuatro robots de paseo */
function fondo() { limpia(); G.suelto = ''; G.yo = -1; G.P = new Partida({ J: sillas([]), rondas: 10, jefe: true, minis: IDS, suceso: (v, n) => { if (G.modo === 'menu') G.cola.push([v, copia(G.P.E)]); } }); G.E = copia(G.P.E); G.vista.ponRobots(G.E.J, -1); G.isla.ver(true); G.isla.pon(G.E); G.isla.menu = true; }
function menu() { if (G.sala) { G.sala.salir(); G.sala = null; } if (G.canal) { const c = G.canal; G.canal = null; setTimeout(() => c.cierra(), 300); } fondo(); modo('menu'); son.pausa(false); son.musica('FancyDay.mp3'); }
function sueltos() { ventana('Minijuegos', [h('p', { class: 'nt' }, 'Practica el que quieras contra 3 bots. Aquí no se ganan monedas.'), h('div', { class: 'gm' }, IDS.map(k => h('button', { onclick: () => { son.toca('clic'); practica(k); } }, h('span', {}, INFO[k].e), h('b', {}, INFO[k].n), h('small', {}, INFO[k].d))))], [bt('Volver', cierra)], cierra); }
function ajustesV(volver) { ventana('Ajustes', [G.modo === 'menu' ? fila('Duración', segRon()) : null, fila('Bots', segNiv()), fila('Turnos de los bots', seg([[true, 'Rápidos'], [false, 'Normales']], !!AJ.rapido, v => { AJ.rapido = v; guarda(); })), fila('Música', rango('vMus')), fila('Efectos', rango('vFx')), fila('Gráficos', seg([['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], AJ.cal, v => { AJ.cal = v; guarda(); G.vista.calidad = calidad(); G.vista.mide(); G.vista.esc.traverse(o => { for (const q of [o.material].flat()) if (q) q.needsUpdate = true; }); }))], [bt('Listo', volver || cierra, 'pr')], volver || cierra); }
const cas = t => { const c = h('canvas', { width: 64, height: 64 }), g = c.getContext('2d'); g.beginPath(); g.arc(32, 32, 32, 0, 7); g.clip(); icono(g, t, 64); return c; };
function como() { const D = { a: 'Ganas 3 tuercas.', r: 'Pierdes 3 tuercas.', u: 'Algo bueno al azar.', o: 'Te llevas un objeto. Caben dos.', g: 'Algo malo al azar.', p: 'Saltas al otro portal.' }; ventana('Cómo se juega', [h('p', { class: 'nt' }, 'Gana quien termine con más coronas; si hay empate, deciden las tuercas. Tira el dado, avanza y, si pasas junto a la corona con ' + PRECIO + ' tuercas, la compras. Después de cada ronda hay un minijuego para ganar más.'), h('div', { class: 'cas' }, Object.keys(D).map(t => h('div', {}, cas(t), h('span', {}, h('b', {}, NOMBRE[t]), D[t])))), h('h3', { class: 'ti' }, 'Objetos'), h('div', { class: 'cas' }, Object.keys(OBJ).map(k => h('div', {}, h('span', { class: 'em' }, OBJ[k].e), h('span', {}, h('b', {}, OBJ[k].n), OBJ[k].d)))), h('h3', { class: 'ti' }, 'Controles'), h('p', { class: 'nt' }, TACTIL ? 'En el tablero, toca los botones. En los minijuegos aparecen una palanca y un botón.' : 'Tablero: Espacio tira el dado, 1 y 2 usan tus objetos y M muestra el mapa. Minijuegos: W A S D o flechas para moverte y Espacio para la acción. También funciona con mando.'), h('p', { class: 'nt' }, 'Al final se reparten dos coronas sorpresa, así que nadie está perdido hasta el podio.')], [bt('Entendido', G.modo === 'menu' ? cierra : pausa, 'pr')], G.modo === 'menu' ? cierra : pausa); }
function pausa() { if (G.modo !== 'juego') return; G.pausa = !G.sala; suelta(); panel(); ventana(G.sala ? 'Menú' : 'Pausa', [h('p', { class: 'nt' }, G.sala ? 'La fiesta sigue: en línea no hay pausa. Si sales, un bot toma tu lugar.' : 'La fiesta te espera.')], [bt('Salir al menú', menu), bt('Cómo se juega', como), bt('Ajustes', () => ajustesV(pausa)), bt('Seguir', sigue, 'pr')], sigue); }
function sigue() { G.pausa = false; cierra(); panel(); }

// ───────── en línea ─────────
let dicho = '', firma = ''; const dice = t => { dicho = t; pintaRed(true); };
async function enLinea(codigo) {
  dicho = ''; ventana('En línea', [h('p', { class: 'nt' }, 'Conectando…')], [bt('Volver', menu)], menu); const c = new Canal(() => pintaRed()); G.canal = c; if (!await c.abre()) { if (G.canal === c) { G.canal = null; ventana('En línea', [h('p', { class: 'nt' }, 'No se pudo cargar la conexión en línea. Revisa tu internet y vuelve a intentarlo.')], [bt('Volver', cierra, 'pr')], cierra); } return; } if (G.canal !== c) { c.cierra(); return; }
  codigo = limpiaCodigo(codigo); const gr = qs.get('grupo') === '1'; if (codigo.length === 5) entra(codigo, { crea: gr && qs.get('crea') === '1', oculta: gr, espera: gr ? 50 : 8 }); else pintaRed(true);
}
function entra(codigo, o = {}) {
  if (G.sala) G.sala.salir(); clearTimeout(G.busca); G.busca = 0; dicho = ''; let S = null; const mia = () => G.sala === S && S;
  const deMini = k => G.mini && !G.suelto && G.mini.semilla === k ? G.mini : null;
  S = new Sala(G.canal, {
    pinta: () => { if (mia()) pintaRed(); }, aviso: t => { if (G.modo === 'juego') nota(t); }, frase: (p, t) => { son.toca('frase'); if (G.modo === 'menu') dice(p.nombre + ': ' + t); else { nota(h('b', { style: 'color:' + COLORES[p.color] }, p.nombre), ': ' + t); const k = S.silla(p.id), r = G.vista.robots[k]; if (r) G.vista.flota(t, r.x, r.y + 2.9, r.z, '#fff', 0.65, 2); } },
    llena: () => fuera('Esa sala está llena.'), noExiste: () => fuera('No encontramos la sala ' + codigo + '. Puede que ya haya terminado.'),
    partida: () => G.P && G.P.jefe && G.modo === 'juego' ? G.P : null, tiempo: () => G.mini ? G.mini.T : 0, sala: () => { limpia(); fondo(); modo('menu'); pintaRed(true); },
    suceso: (v, n, E) => { if (G.modo !== 'juego') return; if (G.P) G.P.recibe(n, v, copia(E)); G.cola.push([v, E]); if (G.cola.length > 3) { const [w, F] = G.cola.pop(); salta(F); G.cola = [[w, F]]; } },
    estado: (E, n, r, T) => { if (G.modo !== 'juego') { limpia(); G.E = E; } G.P = new Partida({ E: copia(E), J: E.J, jefe: false, ...cbs() }); G.P.n = n; G.yo = S.silla(); G.cola = []; if (G.modo !== 'juego') { modo('juego'); son.musica('PixelatedMorning.mp3'); window.medirJuego?.('juego_3d', 'party_en_linea'); } salta(E, T); },
    latido: (E, T) => { if (G.P) G.P.E = copia(E); if (!G.cola.length && !G.isla.an) { G.E = E; G.isla.E = E; } if (G.E) G.E.listos = E.listos; if (G.mini && !G.corre) pintaListos(); reloj(T + 0.08); pintaHud(); },
    sillas: () => { if (G.P && G.P.jefe && S.dirijo) { S.E = G.P.E; } const E = S.E; if (!E) return; G.E.J.forEach((j, i) => Object.assign(j, { id: E.J[i].id, nombre: E.J[i].nombre, bot: E.J[i].bot, color: E.J[i].color })); G.yo = S.silla(); G.vista.ponRobots(G.E.J, G.yo); if (G.arena) { G.mini.yo = G.yo; G.mini.bots = E.J.map(j => j.bot); } else if (enIsla() && !G.isla.an) G.isla.pon(G.E); if (G.corre) controles(true); pintaHud(); },
    pide: (k, m) => { if (G.P && G.P.jefe) G.P.pide(k, m); }, mini: (k, m, p, j) => { const q = deMini(k); if (q) q.llega(m, p, j); }, fotos: (k, L, p, j) => { const q = deMini(k); if (!q) return; q.llegaFoto(L, p); if (j) { if (G.corre) reloj(j.T + 0.06); if (j.x !== undefined) q.ponExtra(j.x); } },
    asumo: (E, n) => { G.P = G.P || new Partida({ E: copia(E), J: E.J, ...cbs() }); G.P.E = copia(E); G.P.n = n; G.P.asume(G.isla.an ? G.isla.an.d - G.isla.an.t : 0.6); S.E = G.P.E; if (G.mini) { G.mini.jefe = true; G.mini.bots = E.J.map(j => j.bot); if (G.mini.acabo && !G.tFin) G.tFin = 0.5; } G.E.J.forEach((j, i) => { j.bot = E.J[i].bot; }); if (G.modo === 'juego' && G.podio && !$('fin').classList.contains('hide')) final(); },
    cede: () => { if (G.P) G.P.jefe = false; if (G.mini) G.mini.jefe = false; }
  }, { nombre: NOMBRE_YO, color: AJ.color }, codigo, { cfg: { rondas: AJ.rondas, nivel: AJ.nivel }, ...o }); G.sala = S; pintaRed(true);
}
/** en los minijuegos, el reloj de quien dirige manda */
function reloj(T) { const m = G.mini; if (!m || !G.corre || m.jefe || m.acabo) return; const d = T - m.T; if (Math.abs(d) > 0.6) m.T = T; else m.T += d * 0.12; }
/** muestra un estado sin animar: al entrar tarde o si se perdió algún mensaje */
function salta(E, T = -3.2) { G.E = copia(E); G.yo = G.sala ? G.sala.silla() : G.yo; G.vista.ponRobots(E.J, G.yo); G.isla.an = null; if (E.fase === 'previa' || E.fase === 'jugando') { if (!G.mini || G.mini.semilla !== E.sem) entraMini(E.mini, E.sem); if (E.fase === 'jugando') { arranca(); if (T > G.mini.T) G.mini.T = T; } } else if (E.fase === 'fin') { quitaEscena(); G.isla.ver(false); G.podio = new Podio(G.vista, E.J, E.res || Partida.puestos(E.J)); final(); } else aIsla(G.E); pintaHud(); }
function fuera(t) { if (G.sala) { G.sala.salir(); G.sala = null; } if (G.modo !== 'menu') { fondo(); modo('menu'); } dice(t); }
function salirSala() { if (G.sala) { G.sala.salir(); G.sala = null; } G.auto = 0; dicho = ''; pintaRed(true); }
function empiezaSala() { const S = G.sala; if (!S || !S.dirijo) return; G.auto = 0; nueva(S.gente, S.cfg.rondas); S.empieza(G.P.E); G.yo = S.silla(); entraJuego(); window.medirJuego?.('juego_3d', 'party_en_linea'); }
function pintaRed(ya) {
  const c = G.canal, S = G.sala; if (!c || G.modo !== 'menu') return; if ($('ven').contains(document.activeElement) && document.activeElement.id === 'cod' && !ya) return;
  const F = JSON.stringify(S ? [S.sala, S.jefe, S.estado, S.cfg, S.gente.map(p => [p.id, p.nombre, p.color, p.copas]), dicho] : [c.listo, dicho, !!G.busca, c.abiertas().map(s => [s.s, s.c, s.e])]); if (!ya && F === firma) return; firma = F;
  if (!S) {
    const L = c.abiertas(), cod = h('input', { id: 'cod', maxlength: 6, placeholder: 'Código', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código de la sala' }), ir = () => { const v = limpiaCodigo(cod.value); if (v.length === 5) entra(v); else dice('El código tiene 5 letras o números.'); }; cod.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ir(); };
    ventana('En línea', [h('p', { class: 'nt' }, 'De 1 a 4 personas. Los bots ocupan los lugares libres.'), dicho ? h('p', { class: 'av' }, dicho) : null, c.listo ? h('div', { class: 'fi' }, bt(G.busca ? 'Buscando…' : 'Partida rápida', () => { if (G.busca) return; dicho = ''; G.busca = setTimeout(() => { G.busca = 0; if (!G.canal || G.sala) return; const s = G.canal.abiertas()[0]; entra(s ? s.s : ''); if (!s) G.auto = performance.now() + 20000; }, 3200); pintaRed(true); }, 'pr'), bt('Crear una sala', () => entra(''))) : h('p', { class: 'nt' }, 'Conectando…'), c.listo ? h('div', { class: 'fi' }, cod, bt('Entrar con código', ir)) : null,
      h('h3', { class: 'ti' }, 'Salas abiertas'), ...(L.length ? L.map(s => h('div', { class: 'fr' }, h('b', {}, 'Sala de ' + s.h), h('em', {}, s.c + ' de ' + MAX + ' · ' + (s.e === 'juego' ? 'jugando' : 'en espera')), bt('Entrar', () => entra(s.s)))) : [h('p', { class: 'nt' }, 'No hay salas abiertas ahora. Crea una y pásales el código a tus amigos.')])], [bt('Volver', menu)], menu); return;
  }
  if (!S.jefe) { ventana('Sala ' + S.sala, [h('p', { class: 'nt' }, S.oculta ? 'Esperando a tu grupo…' : 'Entrando a la sala…')], [bt('Cancelar', salirSala)], salirSala); return; }
  const J = S.gente.find(p => p.id === S.jefe), invita = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '?sala=' + S.sala); dice('Invitación copiada. Pégala donde quieras.'); } catch (e) { dice('Comparte este código: ' + S.sala); } }, aj = () => S.ajusta({ rondas: AJ.rondas, nivel: AJ.nivel }), us = new Set(S.gente.filter(p => p.id !== S.yo).map(p => p.color));
  ventana(S.dirijo ? 'Tu sala' : 'Sala de ' + (J ? J.nombre : '…'), [h('div', { class: 'fi' }, h('span', {}, 'Código'), h('b', { class: 'clave ti' }, S.sala), bt('Copiar invitación', invita)), dicho ? h('p', { class: 'av' }, dicho) : null, h('div', { class: 'sis' }, [0, 1, 2, 3].map(i => { const p = S.gente[i]; return h('div', { class: p ? '' : 'v', style: p ? '--c:' + COLORES[p.color] : '' }, h('i'), h('b', {}, p ? p.nombre + (p.id === S.yo ? ' (tú)' : '') : 'Bot'), p && p.copas ? h('em', {}, '🏆 ' + p.copas) : null); })), fila('Tu color', h('div', { class: 'colr' }, COLORES.map((x, i) => h('button', { style: 'background:' + x, class: i === S.mio.color ? 'on' : '', disabled: us.has(i), 'aria-label': NOMCOL[i], onclick: () => { AJ.color = i; guarda(); S.cambia({ color: i }); pintaRed(true); } })))), S.dirijo ? fila('Duración', segRon(aj)) : h('p', { class: 'nt' }, 'Serán ' + S.cfg.rondas + ' rondas. Empieza cuando ' + (J ? J.nombre : 'quien creó la sala') + ' lo decida.'), S.dirijo ? fila('Bots', segNiv(aj)) : null, h('div', { class: 'fi' }, FRASES.map((f, i) => h('button', { class: 'bt chi', onclick: () => S.frase(i) }, f)))], [bt('Salir de la sala', salirSala), S.dirijo ? h('button', { class: 'bt pr', id: 'emp', onclick: () => { son.abre(); empiezaSala(); } }, '¡Empezar!') : null], salirSala);
}

// ───────── controles ─────────
const T = {}, pal = { id: null, x: 0, y: 0 }, manB = {}; let boton = false;
function suelta() { for (const k in T) T[k] = false; pal.id = null; pal.x = pal.y = 0; boton = false; $('pal').firstElementChild.style.transform = ''; }
const activo = () => G.modo === 'juego' && !G.pausa && $('ven').classList.contains('hide'), juego = () => activo() && G.corre && G.mini && !G.mini.acabo && G.yo >= 0 ? G.mini : null;
function controles(v) { const m = G.mini, id = m && m.id, si = TACTIL && v && G.yo >= 0; $('tac').classList.toggle('hide', !si); if (!si) return; $('pal').classList.toggle('hide', ['baile', 'cuenta', 'globo'].includes(id)); $('acc').classList.toggle('hide', !INFO[id].a); $('acc').textContent = INFO[id].a; $('acc').classList.toggle('xl', id === 'globo'); $('fls').classList.toggle('hide', id !== 'baile'); $('mm').classList.toggle('hide', id !== 'cuenta'); }
function accion() { const m = juego(); if (m && m.T > 0) m.J[G.yo].ent.a = true; }
function flecha(d) { const m = juego(); if (m && m.id === 'baile') m.pulsa(m.J[G.yo], d); }
const TF = { arrowleft: 0, a: 0, arrowdown: 1, s: 1, arrowup: 2, w: 2, arrowright: 3, d: 3 };
function principal() { if (!activo()) return; if (G.mini) { if (!G.corre) listo(); else accion(); return; } const b = $('pan').classList.contains('hide') ? null : $('b-tira'); if (b) b.click(); }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') { if (!$('ven').classList.contains('hide')) alCerrar && alCerrar(); else if (G.modo === 'juego' && $('fin').classList.contains('hide')) pausa(); return; } if (!activo()) return; if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); if (e.repeat) return;
  if (k === ' ' || k === 'enter') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); principal(); } else if (TF[k] !== undefined && G.corre) flecha(TF[k]); else if (k === 'm') mapa(); else if (k === 't' && G.sala) frases(); else if ((k === '1' || k === '2') && !$('pan').classList.contains('hide')) { const b = $('pan').querySelectorAll('.ob')[+k - 1]; if (b) b.click(); }
  if (G.E && G.E.fase === 'cruce' && (TF[k] === 0 || TF[k] === 3)) { const b = $('pan').querySelectorAll('.bt')[TF[k] ? 1 : 0]; if (b && !$('pan').classList.contains('hide')) b.click(); } T[k] = true;
});
addEventListener('keyup', e => { T[e.key.toLowerCase()] = false; }); addEventListener('blur', suelta); addEventListener('contextmenu', e => e.preventDefault());
const PL = $('pal'), PK = PL.firstElementChild, palM = e => { const r = PL.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, l = Math.hypot(x, y), m = Math.min(1, l / (r.width * 0.4)); pal.x = l ? x / l * m : 0; pal.y = l ? -y / l * m : 0; PK.style.transform = `translate(${pal.x * 40}px,${-pal.y * 40}px)`; };
PL.addEventListener('pointerdown', e => { pal.id = e.pointerId; PL.setPointerCapture(e.pointerId); palM(e); }); PL.addEventListener('pointermove', e => { if (pal.id === e.pointerId) palM(e); }); for (const t of ['pointerup', 'pointercancel']) PL.addEventListener(t, e => { if (pal.id === e.pointerId) { pal.id = null; pal.x = pal.y = 0; PK.style.transform = ''; } });
$('acc').addEventListener('pointerdown', e => { e.preventDefault(); accion(); }); [...$('fls').children].forEach((b, i) => b.addEventListener('pointerdown', e => { e.preventDefault(); flecha(i); })); [...$('mm').children].forEach((b, i) => { b.addEventListener('pointerdown', e => { e.preventDefault(); pal.x = i ? 1 : -1; pal.id = 'b'; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { if (pal.id === 'b') { pal.id = null; pal.x = 0; } }); });
function mando() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) return null; const b = i => g.buttons[i] && g.buttons[i].pressed, z = v => Math.abs(v) < 0.2 ? 0 : v, pulsa = (i, f) => { const v = b(i); if (v && !manB[i]) f(); manB[i] = v; }; pulsa(0, () => { const c = !$('pan').classList.contains('hide') && $('pan').querySelector('.pr'); if (c && !G.mini) c.click(); else principal(); }); pulsa(9, () => { if (activo()) pausa(); else if (alCerrar) alCerrar(); }); [[14, 0], [13, 1], [12, 2], [15, 3]].forEach(([q, d]) => pulsa(q, () => flecha(d))); return [z(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), -z(g.axes[1] || 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0)]; }
function leeControl() { const g = mando(), m = juego(); if (!m) { if (G.mini && G.yo >= 0) { const e = G.mini.J[G.yo].ent; e.x = e.z = 0; } return; } let x = (T.d || T.arrowright ? 1 : 0) - (T.a || T.arrowleft ? 1 : 0), y = (T.w || T.arrowup ? 1 : 0) - (T.s || T.arrowdown ? 1 : 0); if (pal.id !== null) { x = pal.x; y = pal.y; } else if (g && (g[0] || g[1])) [x, y] = g; const e = m.J[G.yo].ent; e.x = x; e.z = -y; }
function mapa() { if (enIsla()) { G.isla.mapa = !G.isla.mapa; $('mapa').classList.toggle('on', G.isla.mapa); } }
function frases() { const e = $('fras'); if (!e.classList.contains('hide')) { e.classList.add('hide'); return; } e.replaceChildren(...FRASES.map((f, i) => h('button', { class: 'bt chi', onclick: () => { G.sala && G.sala.frase(i); e.classList.add('hide'); } }, f))); e.classList.remove('hide'); }

// ───────── ciclo ─────────
let ult = performance.now(), fps = 60, tEsc = 0, tH = 0;
/** un cuadro: avanza dt segundos y, si dib, dibuja. Las pruebas y los videos lo llaman a mano */
G.avanza = (dt, dib = true) => {
  if (!G.E) return; leeControl(); const quieto = G.pausa, now = performance.now(); let d = quieto ? 0 : dt;
  // sin nadie más mirando, los turnos de los bots se pueden acelerar
  if (d && !G.sala && AJ.rapido && G.modo === 'juego' && !G.mini && enIsla() && G.E.J[G.E.i].bot && ['turno', 'anda', 'cruce', 'cae', 'sig', 'trampa'].includes(G.E.fase)) d *= 1.7;
  if (G.P && G.P.jefe && d) G.P.avanza(d);
  if (G.modo === 'menu' && G.P && (G.P.E.fase === 'mini' || G.P.E.fase === 'previa')) { G.P.E.fase = 'turno'; G.P.E.turno = 0; G.P.E.i = G.P.E.orden[0]; G.P.abre = 1; G.cola = []; }
  if (!G.isla.an && !G.enTelon && G.cola.length && d) { const [v, E] = G.cola.shift(); if (G.modo === 'menu') { G.E = E; if (!['mini', 'mgo'].includes(v.t)) G.isla.evento(v, E, { son() { }, hud() { }, fin() { } }); } else toma(v, E); }
  if (G.mini && G.corre && d) {
    const m = G.mini; m.avanza(d); if (m.T < 0) { const c = Math.ceil(-m.T); if (c !== G.cu && c <= 3) { G.cu = c; cartel(String(c), m.id === 'cuenta' ? 'Cuenta: ' + COSAN[m.que] : '', 900); son.toca('cuenta'); } }
    if (m.id === 'baile' && !m.acabo && dib) { const b = Math.floor(m.T / (BEAT / 2)); if (b !== G.beat && b >= 0) { G.beat = b; son.toca('ritmo', b); } }
    if (G.sala && m.T < m.dur + 4) { G.tFoto += d; if (G.tFoto > 0.075) { G.tFoto = 0; const L = m.foto(), x = m.jefe ? { T: +m.T.toFixed(3) } : null; if (x && (G.tExtra += 0.075) > 0.4) { G.tExtra = 0; const q = m.extra(); if (q) x.x = q; } if (L.length) G.sala.fotos(m.semilla, L, x); } }
    if (m.acabo && G.tFin > 0 && (G.tFin -= d) <= 0) { if (G.suelto) { G.corre = false; resultado({ P: m.acabo, q: [0, 0, 0, 0] }); } else if (G.P && G.P.jefe) G.P.terminaMini(m.acabo); }
  }
  if (G.auto && G.sala && G.sala.dirijo && G.modo === 'menu') { const s = Math.ceil((G.auto - now) / 1000), e = $('emp'); if (e) e.textContent = '¡Empezar! (' + Math.max(0, s) + ')'; if (s <= 0) empiezaSala(); }
  if (G.arena) { G.arena.avanza(d); if (G.corre && dib) { const m = G.mini; $('mt').textContent = m.T > 0 ? String(Math.max(0, Math.ceil(m.dur - m.T))) : ''; if (m.id === 'baile' && G.yo >= 0) pintaPista(m); if (m.id === 'globo' && G.yo >= 0) { const j = m.J[G.yo]; $('med').firstElementChild.style.width = Math.min(100, j.cal * 100) + '%'; $('med').classList.toggle('mal', j.blo > m.T); } } } else if (G.podio) G.podio.avanza(d); else { G.isla.avanza(d); if (G.modo === 'menu') { const a = G.vista.t * 0.05, V = G.vista, k = V.alto ? 1.6 : 1; V.mira(Math.sin(a) * 25 * k, 14.5 * k, Math.cos(a) * 25 * k, V.alto ? 0 : -Math.cos(a) * 7, V.alto ? 6 : 1.2, V.alto ? 0 : Math.sin(a) * 7); } }
  if (!dib) return; G.vista.ladoD = !G.vista.alto && (!$('ficha').classList.contains('hide') || !$('fin').classList.contains('hide')) ? G.podio ? 0.19 : 0.14 : 0; tH -= dt; if (tH < 0) { tH = 0.2; pintaHud(); } G.vista.dibuja(Math.min(d || (quieto ? 0 : dt), 0.1), G.modo === 'menu' ? 9 : G.arena ? 6 : 3.4);
};
function cuadro(t) { requestAnimationFrame(cuadro); const dt = Math.min(1, (t - ult) / 1000); ult = t; if (G.manual || dt <= 0) return; G.avanza(dt); if (dt < 0.5) fps += (1 / dt - fps) * 0.04; tEsc += dt; if (tEsc > 4 && AJ.cal === 'auto') { tEsc = 0; const v = G.vista; if (fps < 34 && v.escala > 0.6) { v.escala *= 0.86; v.mide(); } else if (fps > 57 && v.escala < 1) { v.escala = Math.min(1, v.escala * 1.08); v.mide(); } } }
// con la pestaña escondida el navegador no dibuja, pero la sala tiene que seguir
setInterval(() => { if (!document.hidden || !G.sala || G.manual || !G.vista) return; const t = performance.now(); let d = Math.min(3, (t - ult) / 1000); ult = t; while (d > 0) { G.avanza(Math.min(0.25, d), false); d -= 0.25; } }, 250);
addEventListener('resize', () => G.vista && G.vista.mide());

// ───────── arranque ─────────
const SON = ['M3 9v6h4l6 5V4L7 9zM16 8a5 5 0 0 1 0 8M18.5 5.5a9 9 0 0 1 0 13', 'M3 9v6h4l6 5V4L7 9zM16 9l6 6M22 9l-6 6'], pinSon = () => { $('b-son').querySelector('path').setAttribute('d', SON[AJ.mudo ? 1 : 0]); $('b-son').setAttribute('aria-pressed', String(!AJ.mudo)); };
$('b-son').onclick = () => { AJ.mudo = !AJ.mudo; guarda(); pinSon(); son.abre(); son.volumen(); }; $('b-pau').onclick = pausa; $('b-fra').onclick = frases; $('mapa').onclick = mapa;
for (const [id, f] of [['m-solo', solo], ['m-red', () => enLinea()], ['m-min', sueltos], ['m-como', como], ['m-aj', () => ajustesV()], ['m-sal', () => { if (MARCO) avisa({ t: 'm3d_exit' }); else location.href = 'mundo3d.html'; }]]) $(id).onclick = () => { son.abre(); son.toca('clic'); f(); };
COLORES.forEach((c, i) => $('colr').append(h('button', { style: 'background:' + c, class: i === AJ.color ? 'on' : '', 'aria-label': 'Robot ' + NOMCOL[i].toLowerCase(), onclick: () => { AJ.color = i; guarda(); [...$('colr').children].forEach((x, k) => x.classList.toggle('on', k === i)); } })));
if (TACTIL) document.body.classList.add('tactil'); pinSon(); textoSolo();
(async () => {
  const falla = t => { $('cargaT').textContent = t; avisa({ t: 'm3d_ready' }); }, barra = n => { $('barra').firstElementChild.style.width = n + '%'; };
  try { G.vista = new Vista($('c'), calidad()); G.vista.poco = LOWFX; } catch (e) { console.error(e); falla('Tu navegador no pudo abrir los gráficos 3D. Prueba con Chrome o activa la aceleración por hardware.'); return; }
  barra(40); try { await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('700 20px Nunito')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { } await cargarRobot('robot-lite.glb?v=1'); if (!robotListo()) { falla('No se pudo cargar el robot. Revisa tu conexión y vuelve a abrir el juego.'); return; } barra(85);
  G.isla = new Isla(G.vista); fondo(); modo('menu'); son.musica('FancyDay.mp3'); $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), 500); avisa({ t: 'm3d_ready' }); G.arriba = true; ult = performance.now(); requestAnimationFrame(cuadro); const s = qs.get('sala'); if (s) enLinea(s);
})();
