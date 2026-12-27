/* Torre de Robots · el juego: menús, controles, cámara, marcador y el ciclo que une la partida con lo que se ve y se oye.
   Los nombres y textos de otras personas entran siempre con textContent. */
import { CREA, deGrupo } from './grupo-sala.js';
import { cargarRobot, robotListo } from './arena-robot.js?v=2026.12.25-e';
import { PISOS, CIMA, T_CIMA, TIPOS, ALTO, lim, derrumbe, giroCorto } from './torre-nivel.js';
import { NIVELES, nombresBots } from './torre-cuerpo.js';
import { Partida, monedas } from './torre-partida.js';
import { Vista, OBJ } from './torre-vista.js';
import { Sonido } from './torre-sonido.js';
import { Canal, Sala, COLORES, FRASES, MAX, limpio, limpiaCodigo } from './torre-red.js';

const $ = i => document.getElementById(i), qs = new URLSearchParams(location.search);
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
/** crea elementos sin usar innerHTML */
const h = (t, p = {}, ...c) => { const e = document.createElement(t); for (const k in p) { const v = p[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v === true ? '' : v); } for (const x of c.flat()) if (x != null && x !== false) e.append(x); return e; };
let H = null; try { H = JSON.parse(sessionStorage.getItem('yefree_handoff') || 'null'); } catch (e) { }
const MARCO = window.parent !== window, avisa = m => { if (MARCO) try { window.parent.postMessage(m, location.origin === 'null' ? '*' : location.origin); } catch (e) { } };
const NOMBRE = limpio((H && H.name) || LS.get('m3d_guest_name', '') || 'Invitado', 16) || 'Invitado', TACTIL = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
let LOWFX = false; try { LOWFX = !!JSON.parse(localStorage.getItem('yefree-settings') || '{}').lowfx; } catch (e) { } LOWFX = LOWFX || matchMedia('(prefers-reduced-motion:reduce)').matches;
const huella = [...NOMBRE].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const AJ = Object.assign({ cal: 'auto', vFx: 0.8, vMus: 0.6, mudo: !!LS.get('m3d_muted', false), nivel: 1, bots: 9, color: huella % 11 }, LS.get('torre_aj', {})), guarda = () => LS.set('torre_aj', AJ);
AJ.color = lim(AJ.color | 0, 0, COLORES.length - 1); AJ.nivel = lim(AJ.nivel | 0, 0, 2); AJ.bots = lim(AJ.bots | 0, 0, 11);
const son = new Sonido(AJ), calidad = () => AJ.cal === 'auto' ? (TACTIL ? 'baja' : (navigator.hardwareConcurrency || 4) >= 8 ? 'alta' : 'media') : AJ.cal;

const G = { P: null, modo: 'menu', vista: null, sala: null, canal: null, foco: -1, giro: 0.35, alza: 0.24, dist: 9.5, pausa: false, cuenta: 9, tMenu: 0, prox: 0, ganadas: 0 };
window.TORRE = G;

// ───────── avisos ─────────
function cartel(t, sub, ms = 1500) { const e = $('car'); e.replaceChildren(t, sub ? h('small', {}, sub) : ''); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); clearTimeout(cartel.t); cartel.t = setTimeout(() => e.replaceChildren(), ms); }
function nota(...t) { const e = h('p', {}, ...t), n = $('not'); n.append(e); while (n.children.length > 5) n.firstChild.remove(); setTimeout(() => e.remove(), 4200); }
const quien = j => h('b', { style: 'color:' + (j.color === 11 ? '#aab2cc' : COLORES[j.color]) }, j.i === G.P.yo ? 'Tú' : j.nombre);

// ───────── una ronda ─────────
function eventos() {
  const cerca = j => { const f = foco(); if (!f) return 0; return j.i === (G.P && G.P.yo) ? 1 : lim(1 - Math.hypot(j.x - f.x, j.y - f.y, j.z - f.z) / 22, 0, 1) * 0.55; };
  return {
    suceso(e) {
      const j = e.j, V = G.vista, menu = G.modo === 'menu' || G.modo === 'cine', s = (k, v = 1) => { if (!menu) son.toca(k, v * (j ? cerca(j) : 1)); }, yo = j && G.P && j.i === G.P.yo;
      if (e.t === 'salta') s('salta'); else if (e.t === 'cae') { if (e.v > 9) { s('cae'); V.estalla(j.x, j.y, j.z, 3, 0xffffff, 1.6, 0.14); } }
      else if (e.t === 'resorte') { s('resorte'); V.aro(j.x, j.y + 0.1, j.z, 1.7, 0xff5a7a); } else if (e.t === 'empuja') s('empuja');
      else if (e.t === 'trampa' || e.t === 'empujado' || e.t === 'choque') { s('golpe'); V.estalla(j.x, j.y + 0.8, j.z, 6, 0xffd23d, 4.5, 0.15); if (yo) V.temblor = LOWFX ? 0 : 1; }
      else if (e.t === 'bloquea') { s('bloquea'); V.aro(j.x, j.y + 0.8, j.z, 1.8, 0x7fd8ff); } else if (e.t === 'capsula') { s('capsula'); V.estalla(j.x, j.y + 0.9, j.z, 10, OBJ[e.k.que].c, 3.5, 0.14); if (yo) cartel(OBJ[e.k.que].e + ' ' + OBJ[e.k.que].n, TACTIL ? 'Toca el objeto para usarlo' : 'Pulsa Q para usarlo', 1300); }
      else if (e.t === 'usa') { if (e.q !== 'onda') s(e.q); if (e.q === 'cohete') V.estalla(j.x, j.y, j.z, 22, 0xff8a2e, 4.5, 0.24); }
      else if (e.t === 'onda') { s('onda'); V.aro(j.x, j.y + 0.4, j.z, 6, 0xff4d8a); V.aro(j.x, j.y + 0.8, j.z, 4.4, 0xffffff); if (cerca(j) > 0.2 && !LOWFX) V.temblor = 1; }
      else if (e.t === 'rescate') { s('rescate'); V.aro(j.x, j.y, j.z, 2.4, 0x7dffb0); if (yo) cartel('¡Un dron te rescató!', 'Solo pasa una vez por torre', 2000); else if (!menu) nota('🛟 ', quien(j), ' se salvó'); }
      else if (e.t === 'cima') { if (!menu) { son.toca('cima'); cartel('¡La corona se cae!', 'Las baldosas se rompen al pisarlas', 2600); } }
      else if (e.t === 'eliminado' && !menu) {
        son.toca('fuera', yo ? 1 : 0.35); if (e.por) { nota(quien(e.por), ' tiró a ', quien(j)); if (e.por.i === G.P.yo) cartel('¡Tiraste a ' + j.nombre + '!', '', 1300); } else nota(quien(j), yo ? ' te caíste' : ' se cayó');
        if (yo && !G.P.acabo) { cartel('¡Te caíste!', e.quedan > 1 ? 'Quedaste en el puesto ' + (e.quedan + 1) : '', 2200); G.foco = -1; } else if (e.quedan === 2 && G.P.mio && G.P.mio.vivo) cartel('¡Quedan dos!', 'Aguanta un poco más', 1500);
      }
    },
    manda: null, fotos: null, fin: orden => final(orden)
  };
}
function ronda(o) {
  const X = eventos(); if (o.sala) { X.manda = m => o.sala.enviaSuceso(m); X.fotos = b => o.sala.enviaFotos(b); }
  G.P = new Partida(o, X); G.vista.arma(G.P); G.foco = -1; G.cuenta = 9; G.pagado = false; G.pisoVisto = -1; G.vista.cd = null; G.giro = 0.35; G.alza = 0.24; G.dist = 9.5; pintaPuntos(); $('not').replaceChildren(); $('car').replaceChildren(); return G.P;
}
function lista(personas, n = AJ.bots) { const L = [...personas], usa = new Set(L.map(p => p.color)), li = COLORES.map((c, i) => i).filter(i => !usa.has(i)); nombresBots(Math.min(n, MAX - L.length), Math.random).forEach((n, i) => L.push({ id: 'bot' + i, nombre: n, color: li.length ? li.shift() : i % 12, bot: true })); return L; }
function demo() { G.modo = 'menu'; ronda({ semilla: +qs.get('semilla') || 1 + Math.floor(Math.random() * 1e9), J: lista([], 9), yo: -1, jefe: true, nivel: 2, T: -1 }); if (!G.P.jug.length) return; G.giro = 0.6; }
function solo() { modo('juego'); ronda({ semilla: +qs.get('semilla') || 1 + Math.floor(Math.random() * 1.9e9), J: lista([{ id: 'yo', nombre: NOMBRE, color: AJ.color }]), yo: 0, jefe: true, nivel: AJ.nivel }); son.musica('PhsychoDumb.mp3'); window.medirJuego?.('torre', 'solo'); }

/** para filmar: una torre solo con bots, sin interfaz y con el reloj quieto. Se avanza con TORRE.avanza(1/30) y, con camLibre,
    la cámara TORRE.vista.cam la mueve quien filma */
G.cine = (o = {}) => { G.manual = true; G.modo = 'cine'; for (const e of ['menu', 'hud', 'fin', 'ven']) $(e).classList.add('hide'); let s = o.semilla || 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647, n = lim(o.bots || 12, 2, MAX); return ronda({ semilla: o.semilla || 5, J: nombresBots(n, R).map((nombre, i) => ({ id: 'bot' + i, nombre, color: i, bot: true })), yo: -1, jefe: true, nivel: o.nivel ?? 2, T: o.T }); };
function modo(m) { G.modo = m; $('menu').classList.toggle('hide', m !== 'menu'); $('hud').classList.toggle('hide', m !== 'juego' && m !== 'final'); $('fin').classList.toggle('hide', m !== 'final'); $('tac').classList.toggle('hide', !TACTIL || m !== 'juego'); $('b-fra').classList.toggle('hide', !G.sala); $('fras').classList.add('hide'); $('not').classList.toggle('hide', m === 'final'); if (m !== 'pausa') cierra(); G.pausa = false; suelta(); }
function menu() { if (G.sala) { G.sala.salir(); G.sala = null; } if (G.canal) { const c = G.canal; G.canal = null; setTimeout(() => c.cierra(), 300); } G.prox = 0; demo(); modo('menu'); son.musica('PixelatedMorning.mp3'); }

// ───────── final ─────────
function final(orden) {
  const P = G.P; if (G.modo === 'cine') return; if (G.modo === 'menu') { G.prox = performance.now() + 5000; return; } const yo = P.mio, k = orden.indexOf(P.yo), gane = k === 0 && P.jug.length > 1; if (G.sala) G.sala.cierraRonda(orden);
  G.foco = orden[0]; son.toca(gane ? 'gana' : 'pierde'); cartel(gane ? '¡Ganaste!' : P.jug.length < 2 ? 'Fin de la torre' : 'Ganó ' + P.jug[orden[0]].nombre, gane ? 'Eres el último en pie' : '', 2600); if (P.jug[orden[0]].vivo) { const g = P.jug[orden[0]]; for (let i = 0; i < 5; i++) setTimeout(() => G.P === P && G.vista.estalla(g.x, g.y + 2.4, g.z, 16, COLORES[(i * 3) % 11], 6, 0.2), i * 260); }
  const m = monedas(P); G.ganadas = m; setTimeout(() => { if (G.P !== P || G.modo === 'menu') return; if (m && MARCO && !P.pagada) { P.pagada = true; avisa({ t: 'm3d_reward', n: m, src: 'torre' }); } modo('final'); $('mir').classList.add('hide'); G.prox = G.sala ? performance.now() + 11000 : 0; pintaFin(); }, 2700);
}
function pintaFin() {
  const P = G.P, o = P.acabo; if (!o) return; const k = o.indexOf(P.yo), S = G.sala, copas = id => { const p = S && S.P.get(id); return p && p.copas ? ' 🏆' + p.copas : ''; };
  const filas = o.slice(0, 6).map((i, n) => [i, n]); if (k > 5) filas.push([P.yo, k]);
  $('fin').firstElementChild.replaceChildren(...[h('h2', { class: 'ti' }, P.jug.length < 2 ? 'Llegaste al piso ' + P.mio.piso : k === 0 ? '¡Último en pie!' : k > 0 ? 'Puesto ' + (k + 1) + ' de ' + o.length : 'Fin de la torre'), P.mio ? h('p', { class: 'mo' }, (MARCO && G.ganadas ? '+' + G.ganadas + ' 🪙 · ' : '') + 'Piso ' + P.mio.piso + (P.mio.tiro ? ' · tiraste a ' + P.mio.tiro : '')) : null,
    ...filas.map(([i, n]) => { const j = P.jug[i]; return h('div', { class: 'pe' + (i === P.yo ? ' yo' : '') }, h('u', { class: 'ti' }, String(n + 1)), h('i', { style: 'background:' + COLORES[j.color] }), h('b', {}, j.nombre + copas(j.id)), h('em', {}, j.piso >= PISOS ? 'corona' : 'piso ' + j.piso)); }),
    S ? h('p', { class: 'nota', id: 'prox', style: 'margin-top:10px' }) : null, h('footer', {}, S ? (S.dirijo ? bt('Siguiente torre', siguiente, 'pr') : null) : bt('Otra torre', solo, 'pr'), S && S.dirijo ? bt('Volver a la sala', () => { S.aSala(); abreSala(); }) : null, bt(S ? 'Salir de la sala' : 'Menú', menu))].filter(Boolean));
}
function siguiente() { if (G.sala && G.sala.dirijo) { G.prox = 0; G.sala.empieza(n => nombresBots(n, Math.random)); } }

// ───────── ventanas ─────────
const bt = (t, f, c = '') => h('button', { class: 'bt ' + c, onclick: () => { son.activa(); son.toca('boton'); f(); } }, t);
let alCerrar = null;
function ventana(t, cuerpo, pie, cerrar) { const v = $('ven'), s = v.querySelector('.cu'), y = v.dataset.t === t ? s.scrollTop : 0; v.dataset.t = t; v.querySelector('h2').textContent = t; s.replaceChildren(...cuerpo.filter(Boolean)); v.querySelector('footer').replaceChildren(...pie.filter(Boolean)); v.classList.remove('hide'); s.scrollTop = y; alCerrar = cerrar; }
function cierra() { $('ven').classList.add('hide'); $('ven').dataset.t = ''; alCerrar = null; }
const seg = (L, v, f) => { const e = h('div', { class: 'seg' }); for (const [k, t] of L) e.append(h('button', { class: k === v ? 'on' : '', onclick: ev => { for (const b of e.children) b.classList.remove('on'); ev.currentTarget.classList.add('on'); f(k); } }, t)); return e; };
const fila = (t, e) => h('div', { class: 'fi' }, h('label', {}, t), e), rango = (k, f) => { const i = h('input', { type: 'range', min: 0, max: 1, step: 0.05 }); i.value = AJ[k]; i.oninput = () => { AJ[k] = +i.value; guarda(); f(); }; return h('div', { style: 'flex:2 1 230px' }, i); };
const segBots = f => seg([[0, 'Ninguno'], [4, '4'], [9, '9'], [11, 'Llenar']], AJ.bots, v => { AJ.bots = v; guarda(); f && f(); textoSolo(); }), segNiv = f => seg(NIVELES.map(n => [n.id, n.nombre]), AJ.nivel, v => { AJ.nivel = v; guarda(); f && f(); });
const textoSolo = () => { $('m-solo').lastElementChild.textContent = AJ.bots ? 'Contra ' + AJ.bots + ' bots' : 'Sin rivales, para practicar'; };
function ajustes(volver) { ventana('Ajustes', [fila('Bots en la torre', segBots()), fila('Cómo son los bots', segNiv()), fila('Música', rango('vMus', () => son.volumen())), fila('Efectos', rango('vFx', () => son.volumen())), fila('Gráficos', seg([['auto', 'Auto'], ['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']], AJ.cal, v => { AJ.cal = v; guarda(); G.vista.calidad = calidad(); G.vista.mide(); G.vista.esc.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); }))], [bt('Listo', volver || cierra, 'pr')], volver || cierra); }
function como() { const T = [['Moverte', 'W A S D o flechas'], ['Saltar', 'Espacio. Mantén para saltar más alto'], ['Empujar', 'E o clic'], ['Usar el objeto', 'Q o clic derecho'], ['Mirar alrededor', 'Arrastra con el ratón o el dedo · rueda para acercar'], ['En el celular', 'Palanca y botones en pantalla'], ['Con mando', 'Palanca, A salta, X empuja, B usa el objeto']];
  ventana('Cómo se juega', [h('p', { class: 'nota' }, 'La torre se derrumba desde abajo. Sube hacia la derecha saltando de plataforma en plataforma; cuando algo tiembla en rojo, está por caer. Si te caes al polvo quedas fuera, aunque un dron te rescata una vez por torre.'), h('table', {}, T.map(r => h('tr', {}, h('td', {}, r[0]), h('td', {}, r[1])))), h('p', { class: 'nota', style: 'margin-top:12px' }, 'Las cápsulas traen objetos: 🚀 te dispara hacia arriba, 🛡️ frena golpes y empujones, 💥 lanza lejos a todos los que tengas cerca y 🎈 te hace caer despacio. Arriba de todo está la corona: ahí el piso se rompe donde pisas.')], [bt('Entendido', G.modo === 'menu' ? cierra : pausa, 'pr')], cierra); }
function pausa() { if (G.modo !== 'juego') return; G.pausa = !G.sala; suelta(); ventana(G.sala ? 'Menú' : 'Pausa', [h('p', { class: 'nota' }, G.sala ? 'La torre sigue cayendo: en línea no hay pausa.' : 'La torre te espera.')], [bt('Salir al menú', menu), bt('Cómo se juega', como), bt('Ajustes', () => ajustes(pausa)), bt('Seguir', () => { G.pausa = false; cierra(); }, 'pr')], () => { G.pausa = false; cierra(); }); }

// ───────── en línea ─────────
let dicho = ''; const dice = t => { dicho = t; pintaRed(true); };
async function enLinea(codigo) {
  dicho = ''; ventana('En línea', [h('p', { class: 'nota' }, 'Conectando…')], [bt('Volver', menu)], menu); const c = new Canal(() => pintaRed()); G.canal = c; if (!await c.abre()) { if (G.canal === c) { G.canal = null; ventana('En línea', [h('p', { class: 'nota' }, 'No se pudo cargar la conexión en línea. Revisa tu internet y vuelve a intentarlo.')], [bt('Volver', cierra, 'pr')], cierra); } return; } if (G.canal !== c) { c.cierra(); return; }
  codigo = limpiaCodigo(codigo); if (codigo.length === 5) entra(codigo, CREA && deGrupo(codigo)); else pintaRed(true);
}
function entra(codigo, crea) {
  if (G.sala) G.sala.salir(); clearTimeout(G.busca); G.busca = 0; dicho = ''; let S = null; S = new Sala(G.canal, {
    pinta: () => { if (S && G.sala === S) pintaRed(); }, aviso: t => { if (G.modo === 'juego') nota(t); }, frase: (p, t) => { if (G.modo === 'menu') dice(p.nombre + ': ' + t); else nota(h('b', { style: 'color:' + COLORES[p.color] }, p.nombre), ': ' + t); },
    ronda: o => { modo('juego'); const P = ronda({ ...o, sala: S }); son.musica('PhsychoDumb.mp3'); if (P.yo < 0) cartel('Torre en curso', 'Entras en la siguiente', 2600); window.medirJuego?.('torre', 'en_linea'); return P; },
    llena: () => { fuera('Esa sala está llena.'); }, noExiste: () => { fuera('No encontramos la sala ' + codigo + '. Puede que ya haya terminado.'); }, asumo: () => { if (G.modo === 'final') pintaFin(); }
  }, { nombre: NOMBRE, color: AJ.color }, codigo, { bots: AJ.bots, nivel: AJ.nivel }, crea || !codigo); G.sala = S; if (G.modo !== 'juego') abreSala();
}
function fuera(t) { if (G.sala) { G.sala.salir(); G.sala = null; } if (G.modo !== 'menu') { demo(); modo('menu'); } dice(t); }
function abreSala() { if (G.modo !== 'menu') { demo(); modo('menu'); } pintaRed(true); }
let firma = '';
function pintaRed(ya) {
  const c = G.canal, S = G.sala; if (!c) return; if (S && S.estado === 'sala' && G.modo !== 'menu') { demo(); modo('menu'); ya = true; } if (G.modo !== 'menu') return; if ($('ven').contains(document.activeElement) && document.activeElement.id === 'cod' && !ya) return;
  const F = JSON.stringify(S ? [S.sala, S.jefe, S.estado, S.cfg, S.gente.map(p => [p.id, p.nombre, p.color, p.copas]), dicho] : [c.listo, dicho, !!G.busca, c.abiertas().map(s => [s.s, s.c, s.e])]); if (!ya && F === firma) return; firma = F;
  if (!S) {
    const L = c.abiertas(), cod = h('input', { id: 'cod', maxlength: 6, placeholder: 'Código', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código de la sala' }), ir = () => { const v = limpiaCodigo(cod.value); if (v.length === 5) entra(v); else dice('El código tiene 5 letras o números.'); }; cod.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') ir(); };
    ventana('En línea', [h('p', { class: 'nota' }, 'Hasta 12 robots por torre. Los lugares libres los ocupan bots.'), dicho ? h('p', { class: 'av' }, dicho) : null, c.listo ? h('div', { class: 'fi' }, bt(G.busca ? 'Buscando…' : 'Partida rápida', () => { if (G.busca) return; dicho = ''; G.busca = setTimeout(() => { G.busca = 0; if (!G.canal || G.sala) return; const s = G.canal.abiertas()[0]; entra(s ? s.s : ''); if (!s) G.auto = performance.now() + 15000; }, 2600); pintaRed(true); }, 'pr'), bt('Crear una sala', () => entra('')), cod, bt('Entrar', ir)) : h('p', { class: 'nota' }, 'Conectando…'),
      h('h2', { class: 'ti', style: 'font-size:20px;margin:12px 0 8px' }, 'Salas abiertas'), ...(L.length ? L.map(s => h('div', { class: 'sala' }, h('div', {}, h('b', {}, 'Sala de ' + s.h), h('small', {}, s.c + (s.c === 1 ? ' persona' : ' personas') + ' · ' + (s.e === 'juego' ? 'jugando' : 'en espera'))), bt('Entrar', () => entra(s.s)))) : [h('p', { class: 'nota' }, 'No hay salas abiertas ahora. Crea una y pásales el código a tus amigos.')])], [bt('Volver', menu)], menu); return;
  }
  if (!S.jefe) { ventana('Sala ' + S.sala, [h('p', { class: 'nota' }, 'Entrando a la sala…')], [bt('Cancelar', salirSala)], salirSala); return; }
  const J = S.gente.find(p => p.id === S.jefe), copia = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '?sala=' + S.sala); dice('Invitación copiada. Pégala donde quieras.'); } catch (e) { dice('Comparte este código: ' + S.sala); } }, aj = () => S.ajusta({ bots: AJ.bots, nivel: AJ.nivel });
  ventana(S.dirijo ? 'Tu sala' : 'Sala de ' + (J ? J.nombre : '…'), [h('div', { class: 'fi' }, h('span', { class: 'nota' }, 'Código'), h('b', { class: 'clave ti' }, S.sala), bt('Copiar invitación', copia)), dicho ? h('p', { class: 'av' }, dicho) : null, h('div', { class: 'gen' }, S.gente.map(p => h('div', { class: 'pe' }, h('i', { style: 'background:' + COLORES[p.color] }), h('b', {}, p.nombre + (p.id === S.yo ? ' (tú)' : '')), h('em', {}, p.copas ? '🏆 ' + p.copas : '')))), S.dirijo ? fila('Bots', segBots(aj)) : h('p', { class: 'nota' }, 'Empieza cuando ' + (J ? J.nombre : 'quien creó la sala') + ' lo decida. Se suman hasta ' + S.cfg.bots + ' bots.'), S.dirijo ? fila('Cómo son los bots', segNiv(aj)) : null, h('div', { class: 'fi' }, FRASES.map((f, i) => h('button', { class: 'bt', style: 'font-size:13px;padding:7px 12px', onclick: () => S.frase(i) }, f)))], [bt('Salir de la sala', salirSala), S.dirijo ? h('button', { class: 'bt pr', id: 'emp', onclick: () => { G.auto = 0; son.activa(); siguiente(); } }, '¡Empezar!') : null], salirSala);
}
function salirSala() { if (G.sala) { G.sala.salir(); G.sala = null; } G.auto = 0; dicho = ''; pintaRed(true); }

// ───────── controles ─────────
const T = {}, pal = { id: null, x: 0, y: 0 }; let arr = null, saltaDedo = false, manSalta = false, manB = {};
function suelta() { for (const k in T) T[k] = false; pal.id = null; pal.x = pal.y = 0; saltaDedo = manSalta = false; $('pal').firstElementChild.style.transform = ''; const m = G.P && G.P.mio; if (m) { m.c.ent.x = m.c.ent.z = 0; m.c.ent.salta = false; } }
const activo = () => G.modo === 'juego' && !G.pausa && $('ven').classList.contains('hide'), mio = () => activo() && G.P && G.P.mio && G.P.mio.vivo ? G.P.mio : null;
const salta = () => { const m = mio(); if (m) m.c.ent.salta = true; }, empuja = () => { if (mio()) G.P.empuja(); }, usa = () => { if (mio()) G.P.usa(); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; son.activa(); const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') { if (!$('ven').classList.contains('hide')) alCerrar && alCerrar(); else if (G.modo === 'juego') pausa(); return; } if (!activo()) return;
  if (k === ' ' || k.startsWith('arrow') || k === 'tab') e.preventDefault(); if (!e.repeat) { if (k === ' ') salta(); else if (k === 'e' || k === 'f') empuja(); else if (k === 'q') usa(); else if (k === 't' && G.sala) frases(); else if (!mio() && (k === 'a' || k === 'arrowleft')) mira(-1); else if (!mio() && (k === 'd' || k === 'arrowright')) mira(1); } T[k] = true;
});
addEventListener('keyup', e => { T[e.key.toLowerCase()] = false; }); addEventListener('blur', suelta);
const lz = $('c'); lz.addEventListener('pointerdown', e => { son.activa(); if (!activo() || arr) return; arr = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, b: e.button, t: e.pointerType }; lz.setPointerCapture(e.pointerId); });
lz.addEventListener('pointermove', e => { if (!arr || arr.id !== e.pointerId) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.x = e.clientX; arr.y = e.clientY; arr.m += Math.abs(dx) + Math.abs(dy); if (arr.m > 6) { G.giro += dx * 0.006; G.alza = lim(G.alza + dy * 0.005, -0.35, 1.25); } });
const fin = e => { if (!arr || arr.id !== e.pointerId) return; const a = arr; arr = null; if (e.type === 'pointerup' && a.m <= 6 && a.t === 'mouse') { if (a.b === 0) empuja(); else if (a.b === 2) usa(); } }; lz.addEventListener('pointerup', fin); lz.addEventListener('pointercancel', fin); addEventListener('contextmenu', e => e.preventDefault());
lz.addEventListener('wheel', e => { G.dist = lim(G.dist + e.deltaY * 0.008, 5, 16); }, { passive: true });
const PL = $('pal'), PK = PL.firstElementChild, palM = e => { const r = PL.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, l = Math.hypot(x, y), m = Math.min(1, l / (r.width * 0.4)); pal.x = l ? x / l * m : 0; pal.y = l ? -y / l * m : 0; PK.style.transform = `translate(${pal.x * 40}px,${-pal.y * 40}px)`; };
PL.addEventListener('pointerdown', e => { son.activa(); pal.id = e.pointerId; PL.setPointerCapture(e.pointerId); palM(e); }); PL.addEventListener('pointermove', e => { if (pal.id === e.pointerId) palM(e); }); for (const t of ['pointerup', 'pointercancel']) PL.addEventListener(t, e => { if (pal.id === e.pointerId) { pal.id = null; pal.x = pal.y = 0; PK.style.transform = ''; } });
const boton = (id, f, s) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); son.activa(); b.classList.add('on'); f(); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { b.classList.remove('on'); s && s(); }); };
boton('bsal', () => { saltaDedo = true; salta(); }, () => { saltaDedo = false; }); boton('bemp', empuja); boton('obj', usa);
function mando() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) { manSalta = false; return null; } const b = i => g.buttons[i] && g.buttons[i].pressed, pulsa = (i, f) => { const v = b(i); if (v && !manB[i]) f(); manB[i] = v; }; pulsa(0, salta); pulsa(2, empuja); pulsa(1, usa); pulsa(9, () => { if (activo()) pausa(); else if (alCerrar) alCerrar(); }); manSalta = !!b(0); const z = v => Math.abs(v) < 0.16 ? 0 : v; G.giro += z(g.axes[2] || 0) * 0.045; G.alza = lim(G.alza + z(g.axes[3] || 0) * 0.03, -0.35, 1.25); return [z(g.axes[0] || 0), -z(g.axes[1] || 0)]; }
function lee() {
  const g = mando(), m = mio(); if (!m) return; let x = (T.d || T.arrowright ? 1 : 0) - (T.a || T.arrowleft ? 1 : 0), y = (T.w || T.arrowup ? 1 : 0) - (T.s || T.arrowdown ? 1 : 0); if (pal.id !== null) { x = pal.x; y = pal.y; } else if (g && (g[0] || g[1])) [x, y] = g; const a = G.vista.ang || 0, fx = -Math.cos(a), fz = -Math.sin(a), e = m.c.ent;
  e.x = fx * y - fz * x; e.z = fz * y + fx * x; e.suelta = !(T[' '] || saltaDedo || manSalta);
}
// quien ya cayó mira a los demás
function mira(d) { const L = G.P.vivos; if (!L.length) return; const k = L.findIndex(j => j.i === G.foco); G.foco = L[(k + d + L.length) % L.length].i; }
$('mir').querySelectorAll('button').forEach(b => b.onclick = () => mira(+b.dataset.d));
function foco() { const P = G.P; if (!P) return null; if (P.acabo && G.modo !== 'menu') { const g = P.jug[P.acabo[0]]; if (g.vivo) return g; } if (P.mio && P.mio.vivo) return P.mio; let f = P.jug[G.foco]; if (!f || !f.vivo) { const L = P.vivos; if (!L.length) return f || P.mio || P.jug[0]; f = L.reduce((a, b) => b.y > a.y ? b : a); if (P.mio && P.T - P.mio.tCae < 1.3) return P.mio; G.foco = f.i; } return f; }
function frases() { const e = $('fras'); if (!e.classList.contains('hide')) { e.classList.add('hide'); return; } e.replaceChildren(...FRASES.map((f, i) => h('button', { onclick: () => { G.sala && G.sala.frase(i); e.classList.add('hide'); } }, f))); e.classList.remove('hide'); }

// ───────── marcador ─────────
let puntos = [];
function pintaPuntos() { const a = $('alt'); a.querySelectorAll('i').forEach(x => x.remove()); puntos = G.P.jug.map(j => { const e = h('i', { class: j.i === G.P.yo ? 'yo' : '', style: 'background:' + COLORES[j.color] }); a.append(e); return e; }); }
function marcador() {
  const P = G.P; if (G.modo === 'menu' || G.modo === 'cine') return; const pc = y => lim(y / CIMA, 0, 1) * 100 + '%'; $('vivn').textContent = P.vivos.length; $('alt').firstElementChild.style.height = pc(derrumbe(P.T)); P.jug.forEach((j, i) => { puntos[i].style.bottom = pc(j.y); puntos[i].classList.toggle('no', !j.vivo); });
  const m = P.mio, o = m && m.vivo ? m.c.objeto : ''; if (G.oV !== o) { G.oV = o; $('obj').classList.toggle('hay', !!o); $('obj').firstElementChild.textContent = o ? OBJ[o].e : ''; } $('obj').classList.toggle('hide', !m || !m.vivo || G.modo !== 'juego');
  const obs = G.modo === 'juego' && !P.acabo && !(m && m.vivo); $('mir').classList.toggle('hide', !obs || P.vivos.length === 0); if (TACTIL) $('tac').classList.toggle('hide', G.modo !== 'juego' || !(m && m.vivo)); if (obs) { const f = foco(); if (f) $('mir').querySelector('span').textContent = 'Mirando a ' + f.nombre; }
  // cuenta regresiva y nombre de cada piso
  if (P.T < 0) { const c = Math.ceil(-P.T); if (c !== G.cuenta && c <= 3) { G.cuenta = c; cartel(String(c), c === 3 ? '¡Sube hacia la derecha!' : '', 950); son.toca('cuenta'); } } else if (G.cuenta < 9) { G.cuenta = 9; cartel('¡Sube!', '', 900); son.toca('ya'); }
  if (m && m.vivo && P.T > 1) { const k = Math.min(PISOS, Math.floor(m.y / ALTO + 0.03)); if (k > G.pisoVisto && !m.aire) { G.pisoVisto = k; if (k) cartel(k === PISOS ? '¡La corona!' : 'Piso ' + k, k === PISOS ? 'Sé el último en pie' : TIPOS[P.N.pisos[k].tipo].nombre, 1400); } }
  son.ritmo(P.acabo ? 1 : 1 + 0.12 * lim((P.T - 45) / 70, 0, 1) + (P.T > T_CIMA ? 0.06 : 0));
  if (P.T > 0 && !P.acabo && m && m.vivo && m.y - derrumbe(P.T) < 9 && Math.floor(P.T * 0.9) !== G.ruge) { G.ruge = Math.floor(P.T * 0.9); son.toca('derrumbe', 0.6); }
}

// ───────── ciclo ─────────
let ult = performance.now(), fps = 60, tEsc = 0;
/** un cuadro: avanza dt segundos y, si dib, dibuja. Las pruebas y los videos lo llaman a mano */
G.avanza = (dt, dib = true) => {
  const P0 = G.P; if (!P0) return; lee(); if (!G.pausa) P0.avanza(dt); const P = G.P, now = performance.now();
  if (G.modo === 'menu' && P.acabo && G.prox && now > G.prox) { G.prox = 0; demo(); }
  if (G.modo === 'final' && G.sala) { const s = Math.max(0, Math.ceil((G.prox - now) / 1000)), e = $('prox'); if (e) e.textContent = G.sala.dirijo ? 'La siguiente torre empieza en ' + s + ' s' : 'Esperando la siguiente torre…'; if (G.sala.dirijo && G.prox && now > G.prox) siguiente(); }
  if (G.auto && G.sala && G.sala.dirijo && G.modo === 'menu') { const s = Math.ceil((G.auto - now) / 1000), e = $('emp'); if (e) e.textContent = '¡Empezar! (' + Math.max(0, s) + ')'; if (s <= 0) { G.auto = 0; siguiente(); } }
  if (!dib) return; const f = foco(), v = G.vista; marcador(); if (G.modo === 'menu') G.giro = 0.55 + Math.sin(now / 9000) * 0.45; const gan = P.acabo && G.modo !== 'menu';
  if (f && !G.camLibre) v.camara({ foco: f, giro: G.giro, alza: gan ? 0.16 : G.modo === 'menu' ? 0.12 : G.alza, dist: gan ? 5.2 : G.modo === 'menu' ? 12 : G.dist * (innerWidth < innerHeight ? 1.2 : 1), fija: P.T > T_CIMA && f.y > CIMA - 4 }, Math.min(dt, 0.1)); v.dibuja(G.pausa ? 0 : Math.min(dt, 0.1), f);
};
function cuadro(t) { requestAnimationFrame(cuadro); const dt = Math.min(1, (t - ult) / 1000); ult = t; if (G.manual || dt <= 0) return; G.avanza(dt); if (dt < 0.5) fps += (1 / dt - fps) * 0.04; tEsc += dt; if (tEsc > 4 && AJ.cal === 'auto') { tEsc = 0; const v = G.vista; if (fps < 34 && v.escala > 0.6) { v.escala *= 0.86; v.mide(); } else if (fps > 57 && v.escala < 1) { v.escala = Math.min(1, v.escala * 1.08); v.mide(); } } }
// con la pestaña escondida la sala tiene que seguir viva: quien dirige mueve a los bots
setInterval(() => { if (document.hidden && !G.manual) { const n = performance.now(), dt = Math.min(2.4, (n - ult) / 1000); ult = n; if (G.sala && G.modo !== 'menu') G.avanza(dt, false); } }, 250);
document.addEventListener('visibilitychange', () => { if (document.hidden) { son.calla(); suelta(); if (G.modo === 'juego' && !G.sala && $('ven').classList.contains('hide')) pausa(); } else { ult = performance.now(); son.activa(); } });
addEventListener('resize', () => G.vista && G.vista.mide()); addEventListener('pagehide', () => { if (G.sala) G.sala.salir(); });

// ───────── arranque ─────────
const SON = [`<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`, `<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 9l6 6M22 9l-6 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`], pinSon = () => { $('b-son').innerHTML = SON[AJ.mudo ? 1 : 0]; };
$('b-son').onclick = () => { AJ.mudo = !AJ.mudo; guarda(); pinSon(); son.activa(); son.volumen(); }; $('b-pau').onclick = () => { son.activa(); pausa(); }; $('b-fra').onclick = frases;
for (const [id, f] of [['m-solo', solo], ['m-red', () => enLinea()], ['m-como', como], ['m-aj', () => ajustes()], ['m-sal', () => { if (MARCO) avisa({ t: 'm3d_exit' }); else location.href = 'mundo3d.html'; }]]) $(id).onclick = () => { son.activa(); son.toca('boton'); f(); };
COLORES.forEach((c, i) => { const b = h('button', { style: 'background:' + c, class: i === AJ.color ? 'on' : '', 'aria-label': 'Color ' + (i + 1), onclick: () => { AJ.color = i; guarda(); [...$('colr').children].forEach((x, k) => x.classList.toggle('on', k === i)); } }); $('colr').append(b); });
if (TACTIL) document.body.classList.add('tactil'); pinSon(); textoSolo(); addEventListener('pointerdown', () => son.activa(), { capture: true });
(async () => {
  try { G.vista = new Vista(lz, calidad()); G.vista.poco = LOWFX; } catch (e) { console.error(e); $('cargaT').textContent = 'Tu navegador no pudo abrir los gráficos 3D. Prueba con Chrome o activa la aceleración por hardware.'; avisa({ t: 'm3d_ready' }); return; }
  $('barra').firstElementChild.style.width = '45%'; await cargarRobot('robot-lite.glb?v=1'); if (!robotListo()) { $('cargaT').textContent = 'No se pudo cargar el robot. Revisa tu conexión y vuelve a abrir el juego.'; avisa({ t: 'm3d_ready' }); return; }
  $('barra').firstElementChild.style.width = '90%'; try { await Promise.race([document.fonts.load('40px Nunito'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  demo(); modo('menu'); son.musica('PixelatedMorning.mp3'); $('carga').style.opacity = 0; setTimeout(() => $('carga').remove(), 500); avisa({ t: 'm3d_ready' }); G.arriba = true; ult = performance.now(); requestAnimationFrame(cuadro); const s = qs.get('sala'); if (s) enLinea(s);
})();
