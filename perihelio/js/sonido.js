// Perihelio · sonido: motores, viento, reentrada, golpes, base, caminata, radio y música. Todo lo que no es música ni voz se fabrica aquí.
import { V, G, limita, mezcla, suave } from './base.js';
import { POR, aire, velGiro, posAbs } from './cuerpos.js';
import { el, rehaz, boton, soloIcono, deslizador, pon } from './ui.js';
const RUTA = new URL('../', import.meta.url).href, JT = 'Joacoteck X', PROPIA = 'Música original de Perihelio';
export const PISTAS = { // para quitar una canción: borra su línea aquí y su mp3 de perihelio/musica/
  'perihelio': ['Perihelio', PROPIA],
  'banco-de-trabajo': ['Banco de trabajo', PROPIA],
  'cuenta-regresiva': ['Cuenta regresiva', PROPIA],
  'rompe-el-azul': ['Rompe el azul', PROPIA],
  'otros-suelos': ['Otros suelos', PROPIA],
  'orbita-infinita': ['Órbita Infinita', JT],
  'angeles-entre-estrellas': ['Ángeles Entre Estrellas', JT],
  'interstellar-drift': ['Interstellar Drift', JT],
  'weightless-gravity': ['Weightless Gravity', JT]
};
const LISTAS = { // qué suena en cada momento
  menu: ['perihelio', 'weightless-gravity', 'angeles-entre-estrellas'], taller: ['banco-de-trabajo', 'interstellar-drift'], base: ['cuenta-regresiva'], ascenso: ['rompe-el-azul'],
  espacio: ['orbita-infinita', 'angeles-entre-estrellas', 'interstellar-drift', 'weightless-gravity'], suelo: ['otros-suelos', 'weightless-gravity', 'orbita-infinita', 'angeles-entre-estrellas', 'interstellar-drift']
};
for (const k in LISTAS) LISTAS[k] = LISTAS[k].filter(id => PISTAS[id]);
const al = (a = 1, b = 0) => b + Math.random() * (a - b);

// ───── ruidos de base: se calculan una vez, sin archivos ─────
function llenaBucle(ctx, seg, f, canales = 2) { // f(x, sr, canal) llena un arreglo; se cose el final con el principio
  const sr = ctx.sampleRate, n = Math.floor(seg * sr), c = Math.floor(sr * .4), b = ctx.createBuffer(canales, n, sr); for (let k = 0; k < canales; k++) { const x = new Float32Array(n + c); f(x, sr, k); const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = x[i]; for (let i = 0; i < c; i++) { const a = i / c; d[i] = x[i] * Math.sqrt(a) + x[n + i] * Math.sqrt(1 - a); } } return b;
}
const RUIDOS = {
  blanco: [2.5, (x) => { for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }],
  // turbulencia: ruido grave que se retuerce como el chorro de un motor
  rugido: [9, (x, sr) => { let b = 0, p0 = 0, p1 = 0, p2 = 0, m = 0, mm = 0, h = 0; const km = Math.exp(-6.28 * 9 / sr), k2 = Math.exp(-6.28 * 1.1 / sr), kh = Math.exp(-6.28 * 24 / sr); for (let i = 0; i < x.length; i++) { const w = Math.random() * 2 - 1; b = b * .9968 + w * .058; p0 = .99765 * p0 + w * .099; p1 = .963 * p1 + w * .2965; p2 = .57 * p2 + w * 1.0527; m = m * km + (Math.random() * 2 - 1) * (1 - km) * 34; mm = mm * k2 + (Math.random() * 2 - 1) * (1 - k2) * 95; const y = (b * 1.25 + (p0 + p1 + p2) * .11) * Math.max(.25, 1 + .5 * m + .28 * mm); h = h * kh + y * (1 - kh); x[i] = Math.tanh((y - h) * 1.15) * .8; } }],
  // chasquidos de los motores grandes: golpes de presión sueltos, muy desiguales
  crepita: [6, (x, sr) => { let t = 0; while (t < x.length) { t += -Math.log(1 - Math.random()) * sr / 95; const a = Math.pow(Math.random(), 3.2) * .95 + .04, n = Math.floor(sr * al(.007, .0012)), i0 = Math.floor(t); for (let j = 0; j < n * 5 && i0 + j < x.length; j++) { const u = j / n; x[i0 + j] += a * (u < 1 ? 1 - 2.1 * u : -1.1 * Math.exp(-(u - 1) * 1.5)); } } for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.1) * .7; }],
  // olas en la playa de la base
  mar: [18, (x, sr, k) => { let a = 0, b = 0; const f1 = [.133, .121][k], f2 = [.0889, .0945][k]; for (let i = 0; i < x.length; i++) { const t = i / sr, e1 = Math.pow(.5 + .5 * Math.sin(6.283 * f1 * t + k), 4), e2 = Math.pow(.5 + .5 * Math.sin(6.283 * f2 * t + 2.2 + k * .6), 5), e = .16 + e1 * .6 + e2 * .75, w = Math.random() * 2 - 1, c = .04 + .3 * Math.min(1, e); a += (w - a) * c; b += (a - b) * .5; x[i] = b * e * 1.5; } }],
  grillos: [4, (x, sr, k) => { for (const [f, r, ph, v] of [[4310, 2.1, 0, .5], [4690, 1.63, .4, .34], [3950, 2.6, .7, .3]]) for (let i = 0; i < x.length; i++) { const t = i / sr, c = (t * r + ph + k * .13) % 1, tr = c < .34 ? Math.max(0, Math.sin(6.283 * 38 * c / r)) * Math.sin(Math.PI * c / .34) : 0; x[i] += Math.sin(6.283 * f * t) * tr * v * .3; } }],
  tela: [2, (x, sr) => { let a = 0; for (let i = 0; i < x.length; i++) { const t = i / sr, w = Math.random() * 2 - 1; a += (w - a) * .22; x[i] = a * (.35 + .65 * Math.pow(Math.abs(Math.sin(6.283 * 6.5 * t + Math.sin(t * 17) * 1.3)), 3)) * 1.7; } }],
  respira: [7.6, (x, sr) => { let a = 0; const c = 3.8; for (let i = 0; i < x.length; i++) { const t = (i / sr) % c, w = Math.random() * 2 - 1, e = t < 1.35 ? Math.pow(Math.sin(Math.PI * t / 1.35), 1.4) * .75 : t > 1.65 && t < 3.3 ? Math.pow(Math.sin(Math.PI * (t - 1.65) / 1.65), 1.2) : 0; a += (w - a) * (t < 1.5 ? .34 : .2); x[i] = a * e * 1.2; } }, 1]
};

// ───── canciones de cada persona: se guardan solo en su navegador ─────
const MIAS = {
  abre() { return this.p ||= new Promise((si, no) => { try { const r = indexedDB.open('perihelio-musica', 1); r.onupgradeneeded = () => r.result.createObjectStore('c', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }); },
  async haz(modo, f) { const d = await this.abre(); return new Promise((si, no) => { const t = d.transaction('c', modo), q = f(t.objectStore('c')); t.oncomplete = () => si(q.result); t.onerror = t.onabort = () => no(t.error); }); },
  todas() { return this.haz('readonly', s => s.getAll()).catch(() => []); }, guarda(o) { return this.haz('readwrite', s => s.add(o)); }, borra(id) { return this.haz('readwrite', s => s.delete(id)); }
};

// ───── música: funde una pista con la siguiente y deja silencios entre medio ─────
class Musica {
  constructor(S) { this.S = S; this.momento = null; this.act = null; this.espera = 0; this.est = Object.assign({ fuente: 'juego', i: {} }, G.lee('musica', {})); this.mias = []; this.url = {}; this.parada = false; this.vista = null; MIAS.todas().then(l => { this.mias = l; if (!l.length) this.est.fuente = 'juego'; this.pinta(); }); }
  guarda() { G.pon('musica', this.est); }
  lista() { return this.est.fuente === 'mia' && this.mias.length ? this.mias.map(m => 'mia:' + m.id) : LISTAS[this.momento] || []; }
  datos(id) { if (id.startsWith('mia:')) { const m = this.mias.find(q => 'mia:' + q.id === id); return m ? [m.nombre, 'De tu colección'] : null; } return PISTAS[id]; }
  dir(id) { if (!id.startsWith('mia:')) return RUTA + 'musica/' + id + '.mp3'; const m = this.mias.find(q => 'mia:' + q.id === id); return m ? this.url[id] ||= URL.createObjectURL(m.datos) : null; }
  pide(k) { // cambia el momento del juego; no corta una canción que también vale para el momento nuevo
    if (k === this.momento) return; const antes = this.momento; this.momento = k; if (!k || this.parada) return; if (this.est.fuente === 'mia' && this.mias.length) { if (!this.act) this.espera = Math.min(this.espera, 1); return; }
    const L = this.lista(), suave_ = (antes === 'espacio' || antes === 'suelo' || antes === 'ascenso') && (k === 'espacio' || k === 'suelo'); if (this.act && (L.includes(this.act.id) || suave_ || this.act.elegida && k !== 'ascenso')) return; if (!this.act && suave_) { this.espera = Math.min(this.espera, 6); return; } this.corta(k === 'ascenso' ? .8 : 2.6); this.espera = k === 'ascenso' ? .05 : antes ? 1.6 : .4;
  }
  corta(seg = 2) { const a = this.act; if (!a) return; this.act = null; const t = this.S.ctx.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, seg / 3.2); setTimeout(() => this.tira(a), seg * 1000 + 500); }
  tira(a) { a.fin = true; a.e.pause(); a.e.removeAttribute('src'); a.e.load(); try { a.s.disconnect(); a.g.disconnect(); } catch (e) { } }
  sigue(paso = 1) { const L = this.lista(); if (!L.length) return; const k = this.est.fuente === 'mia' ? 'mia' : this.momento; let i = this.est.i[k]; i = i == null ? (k === 'espacio' ? Math.floor(Math.random() * L.length) : 0) : (i + paso + L.length) % L.length; this.est.i[k] = i; this.guarda(); this.suena(L[i % L.length]); }
  suena(id, elegida = false) {
    const S = this.S; if (!S.listo()) { this.espera = .3; return; } const u = this.dir(id); if (!u) return; if (this.act) this.corta(1.4); const e = new Audio(); e.preload = 'auto'; e.src = u; let s; try { s = S.ctx.createMediaElementSource(e); } catch (x) { return; } const g = S.ctx.createGain(); g.gain.value = 0; s.connect(g); g.connect(S.mus); const a = this.act = { id, e, s, g, elegida }; g.gain.setTargetAtTime(1, S.ctx.currentTime, id === 'rompe-el-azul' ? .02 : .5);
    e.onended = () => { if (this.act !== a) return; this.act = null; this.tira(a); this.espera = elegida ? 3 : this.momento === 'espacio' || this.momento === 'suelo' ? al(24, 9) : this.momento === 'ascenso' ? 16 : 5; if (this.momento === 'ascenso') this.momento = null; this.pinta(); };
    e.onerror = () => { if (a.fin || this.act !== a) return; this.act = null; this.espera = 20; this.pinta(); }; const p = e.play(); if (p) p.catch(() => { if (this.act === a) { this.act = null; this.tira(a); this.espera = 1.5; } }); this.pinta();
  }
  paso(dt) { if (this.parada || this.act || !this.momento) return; this.espera -= dt; if (this.espera <= 0) { this.espera = 4; this.sigue(); } }
  pausa(b) { this.parada = b; if (b) { if (this.act) this.act.e.pause(); } else if (this.act) this.act.e.play().catch(() => { }); else this.espera = 0; this.pinta(); }
  calla(b) { if (this.act && !this.parada) { if (b) this.act.e.pause(); else this.act.e.play().catch(() => { }); } }
  // ── hoja «Música» ──
  async carga(archivos) {
    let n = 0, mal = 0; for (const f of archivos) { if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|ogg|opus|wav|flac|aac)$/i.test(f.name) || f.size > 6e7) { mal++; continue; } try { await MIAS.guarda({ nombre: f.name.replace(/\.[^.]+$/, '').slice(0, 80), datos: f }); n++; } catch (e) { mal++; } } this.mias = await MIAS.todas(); if (n) { this.est.fuente = 'mia'; this.guarda(); this.suena('mia:' + this.mias[this.mias.length - n].id, true); } this.S.J.hud.avisa(n ? `Listo: ${n === 1 ? 'una canción nueva' : n + ' canciones nuevas'} en «Mi música».` : 'No se pudo guardar. Prueba con un archivo de audio de menos de 60 MB.', n ? 'bien' : 'mal'); if (n && mal) this.S.J.hud.avisa(mal === 1 ? 'Un archivo no se pudo guardar.' : mal + ' archivos no se pudieron guardar.', 'mal'); this.pinta();
  }
  async quita(id) { await MIAS.borra(id); const k = 'mia:' + id; if (this.act && this.act.id === k) this.corta(.6); if (this.url[k]) { URL.revokeObjectURL(this.url[k]); delete this.url[k]; } this.mias = await MIAS.todas(); if (!this.mias.length) { this.est.fuente = 'juego'; this.guarda(); this.espera = 1; } this.pinta(); }
  pinta() { if (!this.vista || !this.vista.isConnected) { this.vista = null; return; } rehaz(this.vista, ...this.cuerpo()); }
  panel() { this.vista = el('div.musica'); rehaz(this.vista, ...this.cuerpo()); return this.vista; }
  cuerpo() {
    const A = this.S.J.ajustes, a = this.act, d = a && this.datos(a.id), fila = (id, quita) => { const t = this.datos(id)[0], va = a && a.id === id; return el('div.tema' + (va ? '.va' : ''), {}, el('button', { type: 'button', onclick: () => { this.parada = false; this.suena(id, true); }, 'aria-label': 'Escuchar ' + t }, el('b', { txt: t })), quita && soloIcono('basura', 'Quitar ' + t, quita)); };
    const busca = el('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.ogg,.wav,.flac', multiple: true, est: 'display:none', onchange: e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) this.carga(f); } });
    const seg = el('div.seg', {}, [['juego', 'Del juego'], ['mia', 'Mi música']].map(([v, t]) => el('button' + (this.est.fuente === v ? '.on' : ''), { type: 'button', txt: t, onclick: () => { if (v === 'mia' && !this.mias.length) { busca.click(); return; } this.est.fuente = v; this.guarda(); this.parada = false; this.sigue(); } })));
    return [el('div.sonando', {}, el('div', {}, el('b', { txt: d ? d[0] : this.parada ? 'En pausa' : 'En silencio' }), el('span', { txt: d ? d[1] : 'La próxima empieza en un momento.' })), soloIcono(this.parada ? 'sigue' : 'pausa', this.parada ? 'Seguir' : 'Pausar', () => this.pausa(!this.parada)), soloIcono('masT', 'Siguiente', () => { this.parada = false; this.sigue(); })), el('div.op', {}, el('span', { txt: 'Volumen' }), deslizador({ min: 0, max: 1, val: A.mus, etiqueta: 'Volumen de la música', on: v => { A.mus = v; this.S.volumen(); this.S.J.guardaAjustes(); } })), el('div.op', {}, el('span', { txt: 'Qué suena' }), seg),
      el('h2', { txt: 'Mi música' }), el('p', { txt: 'Carga canciones de tu equipo. Se quedan en este navegador: no se suben a internet ni las oye nadie más.' }), this.mias.map(m => fila('mia:' + m.id, () => this.quita(m.id))), el('div.fila', { est: 'margin:10px 0 0' }, boton('Cargar canciones', 'carga', () => busca.click()), busca), el('h2', { txt: 'Joacoteck X' }), LISTAS.espacio.map(id => fila(id)), el('h2', { txt: 'Compuesta para el juego' }), Object.keys(PISTAS).filter(k => PISTAS[k][1] === PROPIA).map(id => fila(id))].flat();
  }
}

// ───── radio con control de misión ─────
const CON_VOZ = new Set('c1 c2 c3 c4 c5 despegue torre sonido maxq separa separa2 segundo cofia espacio orbita apaga poco seco maniobra reentra sinsenal senal caliente frena para1 para2 agua casa m500 m200 m100 m50 m30 m20 m10 contacto pieza perdida acople cerca100 suelta afuera bandera entra impacto cumplida lista hielo cometa meteoro golpe en-luna en-marte en-venus en-mercurio en-fobos en-deimos en-io en-europa en-ganimedes en-calisto en-titan en-encelado en-triton en-pluton en-ceres en-vesta en-bennu en-eros en-otro va-luna va-marte va-venus va-mercurio va-jupiter va-saturno va-urano va-neptuno va-pluton va-sol va-tierra'.split(' '));
class Radio {
  constructor(S) { this.S = S; this.buf = {}; this.cola = []; this.ult = {}; this.hablando = 0; }
  trae(k) { return this.buf[k] ||= fetch(RUTA + 'voz/' + k + '.mp3').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => this.S.ctx.decodeAudioData(b)).catch(() => null); }
  prepara(...L) { if (this.S.ctx && this.S.J.ajustes.voz !== 0) L.forEach(k => CON_VOZ.has(k) && this.trae(k)); }
  // prio: 2 interrumpe la cola, 1 normal, 0 solo si no hay nada más que decir. cada: segundos antes de repetirla
  di(k, prio = 1, cada = 20, dura = 5) {
    const S = this.S; if (!CON_VOZ.has(k) || S.J.ajustes.voz === 0 || !S.listo()) return false; const t = S.ctx.currentTime; if (t - (this.ult[k] ?? -1e9) < cada) return false; if (!prio && (this.cola.length || this.hablando > t)) return false; this.ult[k] = t; if (prio === 2) this.cola.length = 0; this.cola.push({ k, hasta: t + dura }); if (this.cola.length > 3) this.cola.shift(); this.trae(k); this.mueve(); return true;
  }
  async mueve() {
    if (this.ocupada) return; this.ocupada = true; const S = this.S; try { while (this.cola.length) { const c = this.cola.shift(), t = S.ctx.currentTime; if (t > c.hasta) continue; const b = await this.trae(c.k); if (!b || S.ctx.currentTime > c.hasta + 1) continue; await new Promise(si => { const s = S.ctx.createBufferSource(); s.buffer = b; s.connect(S.voz); this.hablando = S.ctx.currentTime + b.duration; this.fuente = s; S.agacha(true); let ya = 0; const fin = () => { if (ya) return; ya = 1; this.fuente = null; si(); }; s.onended = fin; setTimeout(fin, b.duration * 1000 + 400); s.start(); }); if (!this.cola.length) S.agacha(false); } } finally { this.ocupada = false; }
  }
  calla() { this.cola.length = 0; if (this.fuente) try { this.fuente.stop(); } catch (e) { } }
}

export class Sonido {
  constructor(J) {
    this.J = J; this.ctx = null; this.mudo = false; this.tp = 0; this.v = {}; this.musi = new Musica(this); this.radio = new Radio(this); this.pideMusica = null; const d = () => this.despierta(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, d, { capture: true, passive: true });
  }
  listo() { return !!this.ctx && this.ctx.state === 'running' && !this.mudo; }
  despierta() { // los navegadores solo dejan sonar después de que la persona toca algo
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.mudo) this.ctx.resume().catch(() => { }); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; let c; try { c = this.ctx = new K({ latencyHint: 'interactive' }); } catch (e) { return; }
    const g = v => { const n = c.createGain(); n.gain.value = v; return n; }, f = (t, h, q = .7) => { const n = c.createBiquadFilter(); n.type = t; n.frequency.value = h; n.Q.value = q; return n; }; this.nG = g; this.nF = f; const lim = c.createDynamicsCompressor(); lim.threshold.value = -13; lim.knee.value = 8; lim.ratio.value = 7; lim.attack.value = .004; lim.release.value = .22; this.fin = g(1); lim.connect(this.fin); this.fin.connect(c.destination);
    this.efe = g(0); this.bajaE = g(1); this.efe.connect(this.bajaE); this.bajaE.connect(lim); this.mus = g(0); this.baja = g(1); this.mus.connect(this.baja); this.baja.connect(lim); this.voz = g(0); this.voz.connect(lim); this.ui = g(0); this.ui.connect(lim);
    // todo lo que suena en la nave pasa por el aire (o por el metal, si no hay aire) y viaja a la velocidad del sonido
    this.nave = g(1); this.lejos = c.createDelay(24); this.metal = f('lowpass', 16000, .5); this.nave.connect(this.lejos); this.lejos.connect(this.metal); this.metal.connect(this.efe); this.lejos.delayTime.value = 0; this.b = {}; for (const k in RUIDOS) { const [s, h, ch] = RUIDOS[k]; this.b[k] = () => { const x = llenaBucle(c, s, h, ch || 2); this.b[k] = x; return x; }; }
    const L = (k, dest, filtros) => { const n = { g: g(0), f: filtros, s: null, k }; let a = n.g; for (const q of filtros) { a.connect(q); a = q; } a.connect(dest); return n; };
    this.L = { grave: L('rugido', this.nave, [f('lowpass', 120, .8)]), cuerpo: L('rugido', this.nave, [f('highpass', 90, .5), f('lowpass', 1500, .5)]), silba: L('blanco', this.nave, [f('bandpass', 2400, .55)]), crep: L('crepita', this.nave, [f('highpass', 180, .5), f('lowpass', 5200, .5)]), viento: L('blanco', this.efe, [f('bandpass', 500, .8), f('lowpass', 5000, .5)]), plasma: L('rugido', this.efe, [f('lowpass', 420, .7)]), plasmaH: L('blanco', this.efe, [f('bandpass', 3100, .8)]), rcs: L('blanco', this.nave, [f('highpass', 1500, .6), f('lowpass', 8200, .5)]), mar: L('mar', this.efe, [f('lowpass', 3600, .5)]), grillos: L('grillos', this.efe, []), brisa: L('rugido', this.efe, [f('bandpass', 420, .7)]), tela: L('tela', this.nave, [f('bandpass', 900, .5)]), respira: L('respira', this.efe, [f('bandpass', 850, .7), f('lowpass', 2300, .6)]), purga: L('blanco', this.nave, [f('bandpass', 1500, .5)]), rueda: L('rugido', this.nave, [f('bandpass', 260, 1)]) };
    this.t0 = c.currentTime; this.volumen(); if (this.mudo) c.suspend(); else c.resume().catch(() => { }); if (this.pideMusica) this.musi.pide(this.pideMusica);
  }
  volumen() { if (!this.ctx) return; const A = this.J.ajustes, t = this.ctx.currentTime, p = v => Math.pow(limita(v ?? .8, 0, 1), 1.7); this.efe.gain.setTargetAtTime(p(A.vol) * 1.05, t, .05); this.ui.gain.setTargetAtTime(p(A.vol) * .55, t, .05); this.voz.gain.setTargetAtTime(p(A.vol) * 1.45, t, .05); this.mus.gain.setTargetAtTime(p(A.mus) * .85, t, .05); }
  agacha(b) { if (!this.ctx) return; const t = this.ctx.currentTime; this.baja.gain.setTargetAtTime(b ? .4 : 1, t, b ? .08 : .5); this.bajaE.gain.setTargetAtTime(b ? .5 : 1, t, b ? .06 : .35); } // la radio siempre se entiende
  calla(b) { this.mudo = b; if (b) this.radio.calla(); this.musi.calla(b); if (this.ctx) (b ? this.ctx.suspend() : this.ctx.resume()).catch(() => { }); }
  buf(k) { const b = this.b[k]; return typeof b === 'function' ? b() : b; }
  // sube o baja un sonido continuo; se enciende solo cuando hace falta
  lleva(k, v, { f = null, r = null, tau = .09 } = {}) {
    const n = this.L[k], t = this.ctx.currentTime; if (v < .0008) v = 0; if (!v && !n.s) return; if (v && !n.s) { const s = n.s = this.ctx.createBufferSource(); s.buffer = this.buf(n.k); s.loop = true; s.connect(n.g); s.start(t, al(s.buffer.duration * .9)); n.cero = 0; } n.g.gain.setTargetAtTime(v, t, tau); if (f != null) n.f[0].frequency.setTargetAtTime(limita(f, 20, 18000), t, tau); if (r != null && n.s) n.s.playbackRate.setTargetAtTime(r, t, tau); if (!v) { n.cero = (n.cero || 0) + 1; if (n.cero > 60) { n.s.stop(); n.s.disconnect(); n.s = null; } } else n.cero = 0;
  }

  // ───── ladrillos: tonos, soplidos, metal y golpes ─────
  tono(f, d, { v = .2, f2 = null, tipo = 'sine', t = 0, a = .004, dest = this.ui, q = null } = {}) { const c = this.ctx, t0 = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(12, f2), t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); o.connect(g); let x = g; if (q) { const fi = this.nF(...q); g.connect(fi); x = fi; } x.connect(dest); o.start(t0); o.stop(t0 + d + .05); }
  soplo(d, { v = .3, f = 1200, f2 = null, q = .7, tipo = 'bandpass', t = 0, a = .004, dest = this.nave, cola = 1, buf = 'blanco' } = {}) { const c = this.ctx, t0 = c.currentTime + t, s = c.createBufferSource(), fi = this.nF(tipo, f, q), g = c.createGain(); s.buffer = this.buf(buf); s.loop = true; if (f2) { fi.frequency.setValueAtTime(f, t0); fi.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + d); } g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.setTargetAtTime(.0001, t0 + a, Math.max(.01, (d - a) / (4.5 * cola))); s.connect(fi); fi.connect(g); g.connect(dest); s.start(t0, al(1.5)); s.stop(t0 + d + .1); }
  hierro(f0, v, { t = 0, d = .5, dest = this.nave } = {}) { for (const [k, a, c] of [[1, 1, 1], [2.32, .6, .8], [3.87, .42, .55], [5.61, .3, .4], [7.93, .2, .28]]) this.tono(f0 * k * al(1.02, .98), d * c, { v: v * a * .5, t, a: .001, dest, tipo: 'triangle' }); this.soplo(.06, { v: v * .9, f: f0 * 9, q: .6, t, dest }); }
  bum(v, { t = 0, f = 62, d = .7, dest = this.nave } = {}) { this.tono(f, d, { v, f2: f * .42, t, a: .003, dest }); this.soplo(d * .5, { v: v * .7, f: 380, f2: 90, tipo: 'lowpass', t, dest }); }
  servo(f, d, v, t = 0) { const c = this.ctx, t0 = c.currentTime + t, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), b = this.nF('bandpass', f * 5.5, 1.3); o.type = 'sawtooth'; o2.type = 'square'; for (const [x, k] of [[o, 1], [o2, 2.01]]) { x.frequency.setValueAtTime(f * .6 * k, t0); x.frequency.linearRampToValueAtTime(f * k, t0 + .18); x.frequency.setValueAtTime(f * k, t0 + d - .16); x.frequency.linearRampToValueAtTime(f * .55 * k, t0 + d); x.connect(b); x.start(t0); x.stop(t0 + d + .05); } g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + .08); g.gain.setValueAtTime(v, t0 + d - .1); g.gain.linearRampToValueAtTime(0, t0 + d); b.connect(g); g.connect(this.nave); this.hierro(150, v * 1.3, { t: t + d - .03, d: .28 }); }
  explosion(v, D, aire_) { // D: distancia a la cámara
    const c = this.ctx, d = aire_ > .03 ? Math.min(20, D / 343) : 0, g = c.createGain(), lp = this.nF('lowpass', mezcla(220, 15000 / (1 + D / 700), aire_), .4); g.gain.value = Math.min(1.25, v * Math.pow(1 + D / 140, -.7)) * mezcla(D < 300 ? .5 : 0, 1, Math.min(1, aire_ * 2)); if (g.gain.value < .004) return; g.connect(lp); lp.connect(this.efe); const o = { dest: g }; this.tono(58, 1.5, { v: 1, f2: 24, t: d, a: .002, ...o }); this.soplo(2.6, { v: 1.2, f: 2600, f2: 75, tipo: 'lowpass', t: d, a: .002, ...o }); this.soplo(3.6, { v: .55, f: 420, f2: 50, tipo: 'lowpass', t: d + .06, a: .05, cola: .8, ...o }); for (let i = 0; i < 9; i++) this.soplo(al(.3, .08), { v: al(.32, .08), f: al(2600, 500), t: d + .15 + al(1.9) * al(1), ...o }); setTimeout(() => { try { lp.disconnect(); } catch (e) { } }, (d + 6) * 1000);
  }

  // ───── interfaz ─────
  toca(k, x = 1) {
    if (!this.listo()) return; const T = (f, d, o) => this.tono(f, d, o); switch (k) {
      case 'boton': T(1850, .035, { v: .16, tipo: 'triangle', f2: 1400 }); this.soplo(.018, { v: .14, f: 4200, dest: this.ui }); break;
      case 'encaja': this.hierro(210, .3, { dest: this.ui, d: .22 }); T(330, .14, { v: .2, f2: 440, t: .02 }); break; case 'quita': T(420, .12, { v: .16, f2: 210, tipo: 'triangle' }); this.soplo(.07, { v: .14, f: 1500, dest: this.ui }); break;
      case 'bien': T(784, .16, { v: .17 }); T(1175, .3, { v: .17, t: .09 }); break; case 'mal': T(311, .17, { v: .19, tipo: 'triangle' }); T(233, .3, { v: .19, tipo: 'triangle', t: .13 }); break;
      case 'paso': [659, 880, 1319].forEach((f, i) => T(f, .34, { v: .15, t: i * .075 })); break;
      case 'premio': [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { T(f, .9 - i * .06, { v: .17, t: i * .085 }); T(f * 2.005, .4, { v: .05, t: i * .085 }); }); this.radio.di('cumplida', 1, 6, 8); break;
      case 'golpe': this.hierro(95, .35 + x * .5, { d: .6 }); this.bum(.3 + x * .5, { f: 75, d: .35 }); break; case 'patas': break;
      case 'tiempo': T(300 * Math.pow(1.122, x), .07, { v: .1, tipo: 'triangle' }); break; case 'alarma': T(988, .11, { v: .15, tipo: 'square', q: ['lowpass', 2400, .7] }); T(740, .13, { v: .15, tipo: 'square', t: .13, q: ['lowpass', 2400, .7] }); break;
    }
  }
  cuenta(k) { if (!this.listo()) return; if (k > 0) { this.tono(880, .12, { v: .13 }); this.radio.di('c' + k, 2, .5, 1.2); if (k === 5) this.radio.prepara('c4', 'c3', 'c2', 'c1', 'despegue', 'torre', 'sonido', 'maxq', 'separa', 'segundo', 'espacio'); } else { this.tono(1320, .5, { v: .13 }); this.v.conto = this.ctx.currentTime; this.radio.di('despegue', 2, 5, 2); } }

  // ───── lo que pasa en el vuelo ─────
  suceso(k, d, mia) {
    if (!this.listo()) return; const J = this.J, vu = J.vuelo, n = d.nave, R = this.radio, rapido = vu.warp > 60, ox = this.aireCam || 0, cerca = mia || n && vu.E.r && n.c === vu.E.c && V.dist(n.r, vu.E.r) < 400, masa = n ? limita(Math.log10(Math.max(1e3, n.masa || 1e3)) / 6 - .4, .1, .65) : .3; if (n && n.libre && k === 'orbita') return;
    switch (k) {
      case 'enciende': { if (!cerca) break; const t = this.ctx.currentTime; if (t - (this.v.enc || -9) < .13) break; this.v.enc = t; const F = limita((Math.log10(Math.max(1e4, d.m.t.motor.F)) - 4) / 3.9, 0, 1); this.soplo(.7 + F * .6, { v: .22 + F * .4, f: 260, f2: 1500 - F * 700, a: .12, q: .5 }); this.bum(.22 + F * .6, { f: 66 - F * 24, d: .5 + F * .5, t: .05 }); if (d.m.t.motor.tipo !== 'sol') this.tono(280, .9, { v: .018 + F * .02, f2: 1900, tipo: 'sawtooth', a: .3, dest: this.nave, q: ['bandpass', 1500, 1] }); if (mia && !this.v.segundo && n.etapa > 1 && n.c.id === 'tierra' && this.v.subiendo) { this.v.segundo = 1; R.di('segundo', 1, 60, 6); } break; }
      case 'apaga': if (cerca) { this.soplo(.5, { v: .2, f: 700, f2: 160, tipo: 'lowpass' }); if (d.m.t.motor.tipo !== 'sol') this.tono(1500, 1.1, { v: .018, f2: 180, tipo: 'sawtooth', dest: this.nave, q: ['bandpass', 900, 1] }); } break;
      case 'separa': if (!cerca) break; this.hierro(120, .75, { d: .7 }); this.bum(.55 + masa * .4, { f: 70, d: .4 }); this.soplo(.7, { v: .38, f: 1700, f2: 420, q: .5 }); if (mia && !rapido && vu.m.activa && n.estado !== 'fija') { this.v.nSep = (this.v.nSep || 0) + 1; R.di(this.v.nSep % 2 ? 'separa' : 'separa2', 1, 3, 4); } break;
      case 'cofia': if (cerca) { this.bum(.5, { f: 80, d: .3 }); this.hierro(260, .4, { t: .03 }); this.soplo(.9, { v: .3, f: 900, f2: 300 }); if (mia) R.di('cofia', 1, 20, 5); } break;
      case 'patas': if (cerca) this.servo(95, 1.5, .11); break; case 'paneles': if (cerca) this.servo(150, 2.4, .06); break;
      case 'para': if (!cerca) break; if (d.k === 1) { this.bum(.45, { f: 110, d: .2 }); this.soplo(.8, { v: .5, f: 500, f2: 1100 }); if (mia) R.di('para1', 1, 20, 5); } else { this.bum(.85, { f: 70, d: .55 }); this.soplo(1.2, { v: .65, f: 380, f2: 160, tipo: 'lowpass' }); if (mia) R.di('para2', 1, 20, 6); } break;
      case 'toque': if (cerca && d.v > .25) { const f = limita(d.v / 7, .03, 1); this.bum(.06 + f * .9, { f: 85 - masa * 60, d: .3 + masa * .4 }); this.hierro(140 - masa * 90, f * .7, { d: .4 }); } break;
      case 'chapuzon': if (cerca) { const f = limita(d.v / 8, .15, 1.2); this.soplo(1.2 + f, { v: .75 * f, f: 1800, f2: 220, tipo: 'lowpass', a: .02 }); this.soplo(2.2 + f * 1.4, { v: .34 * f, f: 3800, f2: 900, t: .2, a: .25 }); this.bum(.1 + .5 * f, { f: 62, d: .5 }); } break;
      case 'posada': if (!mia || n.astro || n.t0 == null || J.deco) break; if (d.c.id === 'tierra') { if (n.max.h > 12000) R.di(d.agua ? 'agua' : 'casa', 2, 20, 8); else R.di('contacto', 1, 20, 5); } else { R.di('contacto', 2, 20, 5); const q = 'en-' + d.c.id; R.di(CON_VOZ.has(q) ? q : 'en-otro', 1, 60, 9); } break;
      case 'explota': if (vu.E.r && d.c === vu.E.c) this.explosion(limita(.5 + Math.log10(Math.max(1, d.k || d.masa || 20)) * .16, .35, 1.1), V.dist(d.r, vu.E.r), ox); break;
      case 'rompe': if (cerca) { this.soplo(.35, { v: .55, f: 900, f2: 200, tipo: 'lowpass' }); this.hierro(170, .6, { d: .35 }); this.hierro(310, .4, { t: .07, d: .25 }); if (mia) R.di('pieza', 1, 25, 4); } break; case 'quiebra': if (cerca) { this.hierro(70, 1, { d: 1.1 }); this.soplo(.9, { v: .8, f: 1300, f2: 120, tipo: 'lowpass' }); } break;
      case 'perdida': if (mia && !(n && n.astro)) R.di('perdida', 2, 10, 9); break; case 'seco': if (mia && n.partes && !n.motores.some(x => x.act && n.tieneComb(x))) R.di('seco', 0, 25, 3); break;
      case 'acople': if (cerca) { this.hierro(88, .7, { d: .8 }); this.hierro(132, .5, { t: .22, d: .5 }); this.servo(120, 1.1, .06, .5); this.soplo(1.3, { v: .14, f: 2600, t: 1.6, a: .2 }); if (mia) R.di('acople', 2, 10, 8); } break; case 'desacople': if (cerca) { this.hierro(110, .5, { d: .5 }); this.soplo(.8, { v: .28, f: 2200, f2: 700 }); if (mia) R.di('suelta', 1, 10, 5); } break;
      case 'caminata': this.soplo(1.4, { v: .22, f: 3200, f2: 500, dest: this.efe }); this.hierro(130, .3, { dest: this.efe, t: .1 }); R.di('afuera', 1, 90, 6); break; case 'entra': this.hierro(120, .4, { dest: this.efe }); this.soplo(1.6, { v: .16, f: 500, f2: 3000, a: .5, dest: this.efe }); R.di('entra', 1, 90, 6); break;
      case 'bandera': this.hierro(420, .22, { dest: this.efe, d: .2 }); this.hierro(400, .26, { dest: this.efe, d: .2, t: .28 }); R.di('bandera', 1, 60, 6); break;
      case 'impacto': this.bum(1, { f: 48, d: 1.6 }); this.soplo(2.4, { v: .8, f: 900, f2: 60, tipo: 'lowpass' }); if (d.fuerte) R.di('impacto', 2, 10, 9); break; case 'golpe': if (mia && d.v > 1.2) R.di('golpe', 1, 15, 3); break;
      case 'orbita': if (mia) { this.v.orbita = 1; R.di('orbita', 1, 60, 8); } break; case 'maniobra': if (mia && !rapido) R.di('maniobra', 0, 40, 4); break; case 'cuerpo': if (mia && !(d.a.id === 'tierra' && this.v.orbita == null && d.de && d.de.id === 'sol' && !n.max.h)) R.di('va-' + d.a.id, 1, 40, 9); break; case 'activa': this.nuevaNave(n); break;
    }
  }
  nuevaNave(n) { this.v = { id: n && n.id, alt: null }; }
  // ───── cada cuadro ─────
  paso(dt) {
    if (!this.ctx || !this.listo()) return; this.musi.paso(dt); this.tp += dt; if (this.tp < .033) return; const h = Math.min(.2, this.tp); this.tp = 0; const J = this.J, vu = J.vuelo, m = vu.m, E = vu.E, n = m && m.activa, en = (J.estado === 'vuelo' || J.estado === 'mapa') && !J.deco && n && !vu.pausa && E.r && E.c === n.c && vu.warp <= 12;
    if (!en) { for (const k in this.L) this.lleva(k, 0, { tau: .12 }); if ((J.estado === 'vuelo' || J.estado === 'mapa') && n && !vu.pausa && !J.deco) { if (this.v.id !== n.id) this.nuevaNave(n); this.momento(n, E); const u = V.norma(n.r), vs = V.menos(n.v, V.cruz(velGiro(n.c), n.r)), f = n.estado === 'fija'; this.habla(n, n.c, { alt: V.largo(n.r) - n.c.r, vz: f ? 0 : V.punto(vs, u), vm: f ? 0 : V.largo(vs), q: n.qd || 0, h, lo: 0 }); } return; }
    const c = n.c, S = this.v; if (S.id !== n.id) this.nuevaNave(n); const v = this.v, altC = V.largo(E.r) - c.r, Ac = aire(c, altC), ox = this.aireCam = limita(Math.pow(Ac.d / 1.22, .4), 0, 1.25), D = V.dist(E.r, n.r), W = velGiro(c), vs = V.menos(n.v, V.cruz(W, n.r)), vm = n.estado === 'fija' ? 0 : V.largo(vs), u = V.norma(n.r), alt = V.largo(n.r) - c.r, vz = n.estado === 'fija' ? 0 : V.punto(vs, u), An = aire(c, alt), bordo = vu.cam.modo === 'bordo', mapa = J.estado === 'mapa' ? .3 : 1; this.momento(n, E);
    // la distancia retrasa el sonido, y en el vacío solo llega lo que tiembla en el metal
    const t = this.ctx.currentTime, ret = ox > .02 ? Math.min(22, Math.max(0, D - 60) / Math.max(200, Ac.s || 343)) : 0; if (Math.abs(ret - (this.ret || 0)) > .35 && vu.cam.modo !== this.modo || ret - (this.ret || 0) < -.6) { this.nave.gain.cancelScheduledValues(t); this.metal.frequency.setValueAtTime(30, t); this.lejos.delayTime.cancelScheduledValues(t); this.lejos.delayTime.setValueAtTime(ret, t + .01); this.corteYa = t + .03; } else this.lejos.delayTime.setTargetAtTime(ret, t, .25); this.ret = ret; this.modo = vu.cam.modo;
    const corte = mezcla(D < 400 ? 420 : 40, 17000 / (1 + D / 850), limita(ox * 1.5, 0, 1)) * (bordo ? .3 : 1); if (!(this.corteYa > t)) this.metal.frequency.setTargetAtTime(corte, t, .08);
    // motores
    const F = n.astro ? 0 : n.emp || 0, lo = limita((Math.log10(Math.max(F, 1)) - 4) / 3.9, 0, 1), on = F > 50 ? 1 : 0, at = Math.pow(1 + D / 130, -.72) * mapa, va = mezcla(D < 400 ? .4 : 0, 1, limita(ox * 1.6, 0, 1)); let sol = 0, cal = 1; if (on) { let s = 0; for (const x of n.motores) if (x.emp > 0) { s += x.emp * x.t.motor.F; if (x.t.motor.tipo === 'sol') sol += x.emp * x.t.motor.F; if (x.t.motor.tipo === 'ion') cal = .12; } sol /= Math.max(1, s); } const baj = suave(400, 20, n.sobre || 0) * ox, r = 1.32 - lo * .56, tm = Math.min(1.35, lo * 1.2 + .1) * on * cal;
    this.lleva('grave', tm * at * va * (.6 + baj * .16), { f: 78 + lo * 62, r }); this.lleva('cuerpo', on * (.16 + lo * 1.05) * at * va * limita(ox * 1.3, .12, 1) * cal, { f: 70, r: r * 1.12 }); this.lleva('silba', on * mezcla(.16, .09, lo) * at * va * limita(ox, .05, 1) * (1 + sol * .7), { f: 3300 - lo * 1700 }); this.lleva('crep', on * (suave(.4, 1, lo) * 1.5 + sol * .6) * at * ox * (1 + baj * .5), { r: 1.15 - lo * .35 });
    // viento, reentrada y tela
    const q = n.qd || 0, son = suave(.85, 1, n.mach || 0) * (1 - suave(1.05, 1.35, n.mach || 0)), cam = D < 600 ? 1 : 0; this.lleva('viento', cam * mapa * limita(Math.pow(q / 32000, .62), 0, 1.1) * .34 * (1 + son * .6), { f: 260 + Math.min(2300, vm * 1.6) }); const pl = cam * limita((Math.log10(Math.max(1, n.flujo || 0)) - 4.9) / 1.7, 0, 1); this.lleva('plasma', pl * .75 * mapa, { f: 260 + 260 * pl, r: .82 + .1 * Math.sin(t * 1.7), tau: .2 }); this.lleva('plasmaH', pl * pl * .09 * mapa * (1 + .5 * Math.sin(t * 5.3) * Math.sin(t * 2.1)), { tau: .15 });
    let te = 0; if (n.paras && n.paras.length && vm > 1) for (const p of n.paras) if (p.des > .05) te = Math.max(te, p.des >= 1 ? .16 : .42); this.lleva('tela', te * cam * limita(ox, .1, 1) * mapa * limita(vm / 8, .2, 1.4), { f: 500 + Math.min(900, vm * 6) });
    // gas de giro: nave o mochila del astronauta
    let gi = 0; if (n.astro) gi = n.gasA ? .3 : 0; else if (n.rcs && n.mono > 0) { const w = n.uso || [0, 0, 0]; gi = Math.min(1, Math.abs(w[0]) + Math.abs(w[1]) + Math.abs(w[2])); if (gi < .07) gi = 0; gi = Math.max(gi, V.largo(n.mueve) > .05 ? .8 : 0) * .22; } this.lleva('rcs', gi * mapa * Math.pow(1 + D / 90, -.8), { tau: .025 });
    // lugar: playa y selva en la base, viento en otros mundos
    const hs = Math.max(0, altC - (vu.altura ? 0 : 0)), base = c.id === 'tierra' && hs < 4000 && vu.cercaBase ? vu.cercaBase({ r: E.r, c, fijo: null, estado: 'vuelo' }) : 1e9, pb = base < 9000 ? (1 - suave(3500, 9000, base)) * (1 - suave(150, 1800, hs)) : 0, noche = vu.noche || 0; this.lleva('mar', pb * .13, { tau: .4 }); this.lleva('grillos', pb * noche * .16, { tau: .6 }); const br = c.atm && altC < c.atm.alto * .12 ? limita(Math.pow(Ac.p / 101325, .22), .16, 1.5) * (c.id === 'tierra' ? .05 : .16) * (1 - suave(400, 6000, n.sobre ?? 1e9)) : 0; this.lleva('brisa', br * (1 + .45 * Math.sin(t * .37) + .3 * Math.sin(t * .91 + 2)), { f: 330 + 170 * Math.sin(t * .23) + 90 * Math.sin(t * .71), r: .9, tau: .4 }); if (pb > .2 && noche < .4) this.pajaros(pb, h);
    // oxígeno líquido que se escapa antes de salir
    const carga = n.estado === 'fija' && c.id === 'tierra' && !n.astro && n.t0 == null && base < 400; this.lleva('purga', carga ? .05 * at * (1 + .6 * Math.sin(t * .8) * Math.sin(t * .33)) : 0, { tau: .5 }); this.lleva('rueda', !n.astro && n.toca > 0 && vm > 1.5 && n.estado !== 'fija' ? Math.min(.5, vm * .012) * at : 0);
    // astronauta: respiración y pasos dentro del traje
    this.lleva('respira', n.astro ? .13 * mapa : 0, { tau: .3 }); if (n.astro && n.toca > 0 && vm > .25) { if ((n.pisadas || 0) !== S.pisadas) { S.pisadas = n.pisadas || 0; this.soplo(.13, { v: .2, f: c.id === 'europa' || c.id === 'encelado' ? 1500 : 620, f2: 230, dest: this.efe }); this.tono(92, .09, { v: .16, f2: 55, dest: this.efe }); } }
    this.habla(n, c, { alt, vz, vm, q, An, h, lo });
  }
  pajaros(k, h) { this.pj = (this.pj ?? 2) - h; if (this.pj > 0) return; this.pj = al(7, 1.6); const n = 1 + Math.floor(al(5)), f = al(3600, 1700), pa = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : this.nG(1), g = this.nG(k * al(.05, .015)); if (pa.pan) pa.pan.value = al(.9, -.9); g.connect(pa); pa.connect(this.efe); const tr = Math.random() < .35; for (let i = 0; i < n; i++) this.tono(f * al(1.08, .94), tr ? .05 : al(.16, .07), { v: 1, f2: f * al(1.35, .72), t: i * (tr ? .07 : al(.24, .15)), a: .012, dest: g }); setTimeout(() => { try { pa.disconnect(); } catch (e) { } }, 4000); }
  // lo que dice control de misión según cómo va el vuelo
  habla(n, c, d) {
    const S = this.v, R = this.radio, vu = this.J.vuelo, a0 = S.alt, enT = c.id === 'tierra', cruza = x => a0 != null && a0 < x && d.alt >= x; if (n.astro) { S.alt = d.alt; return; } this.avisos(n, c, d); const fija = n.estado === 'fija', cb = enT && d.alt < 9000 ? vu.cercaBase(n) : 1e9;
    if (fija) { S.enPlat = cb < 300 && n.t0 == null; if (S.enPlat && !this.dijoLista && this.ctx.currentTime - this.t0 > 6) { this.dijoLista = 1; R.di('lista', 0, 600, 5); R.prepara('despegue', 'torre', 'sonido', 'maxq', 'separa', 'segundo', 'espacio'); } } else if (S.enPlat && (n.sobre || 0) > 6 && d.vz > 1) { S.enPlat = 0; S.subiendo = 1; if (this.ctx.currentTime - (S.conto || -99) > 12) R.di('despegue', 2, 20, 3); S.torre = 1; } if (S.torre && (n.sobre || 0) > 95) { S.torre = 0; R.di('torre', 1, 30, 6); }
    if (S.subiendo && enT) { if (S.mach != null && S.mach < 1 && n.mach >= 1 && d.vz > 0) R.di('sonido', 1, 120, 5); S.mach = n.mach; if (d.q > (S.qm || 0)) S.qm = d.q; else if (!S.maxq && S.qm > 9000 && d.q < S.qm * .93 && d.vz > 0) { S.maxq = 1; R.di('maxq', 1, 120, 6); } if (cruza(1e5)) R.di('espacio', 1, 200, 9); if (!S.orbita && d.alt > 1.2e5 && n.emp < 50 && (S.to = (S.to || 0) + d.h) > 1) { S.to = 0; const R0 = V.largo(n.r), v2 = V.largo2(n.v), en = v2 / 2 - c.mu / R0, H = V.largo(V.cruz(n.r, n.v)), e = Math.sqrt(Math.max(0, 1 + 2 * en * H * H / (c.mu * c.mu))), rp = H * H / c.mu / (1 + e); if (en < 0 && rp - c.r > 1.2e5) { S.orbita = 1; R.di('orbita', 1, 60, 8); } } }
    if (enT && d.vz < -20 && d.vm > 5000 && a0 > 118e3 && d.alt <= 118e3) R.di('reentra', 1, 120, 8); const pl = n.flujo || 0; if (!S.sin && pl > 3.4e5 && n.trip > 0) { S.sin = 1; R.di('sinsenal', 2, 120, 5); } else if (S.sin === 1 && pl < 1e5 && d.vm < 5000) { S.sin = 2; R.di('senal', 1, 120, 8); } if ((n.calorMax || 0) > .84) R.di('caliente', 1, 30, 4);
    const paras = n.paras && n.paras.some(p => p.des > .1); if (!paras && d.vz < -.4 && (n.emp > 50 || !c.atm) && (n.sobre || 0) < 700 && n.max.h > 700) { const s = n.sobre; for (const x of [500, 200, 100, 50, 30, 20, 10]) if (S.so > x && s <= x) { R.di('m' + x, 2, 6, 1.4); break; } S.so = s; } else S.so = n.sobre;
    const falta = d.vz < -14 && !paras ? (n.sobre || 1e9) / -d.vz : 99, frena = d.vz * d.vz / (2 * Math.max(.1, n.sobre || 1)); if (falta < 7 && !(n.emp > 50 && frena < n.emp / n.masa)) { if ((S.al = (S.al || 0) - d.h) <= 0) { S.al = .55; this.toca('alarma'); } R.di('frena', 2, 14, 2.5); } S.alt = d.alt;
  }
  avisos(n, c, d) { // lo que se revisa una vez por segundo
    const S = this.v, R = this.radio, J = this.J, vu = J.vuelo, m = vu.m; if (n.emp > 50) S.on = (S.on || 0) + d.h; else { if (S.on > 6 && d.alt > 8e4 && n.motores.some(x => x.act && n.tieneComb(x))) R.di('apaga', 0, 45, 3); S.on = 0; } if ((S.rev = (S.rev || 0) - d.h) > 0) return; S.rev = .8;
    if (n.emp > 50 && n.motores.every(x => x.act) && !(S.poco > 0)) { const q = vu.datos(); if (q && q.comb < .12 && q.comb > .01) { S.poco = 1; R.di('poco', 1, 90, 4); } }
    const o = m.objetivo; if (o && o.partes && o.c === c) { const l = V.dist(o.estado === 'vuelo' ? o.r : (m.sincroniza(o), o.r), n.r), va = S.dObj != null ? S.dObj - l : 0; if (S.dObj > 100 && l <= 100 && va > 0) R.di('cerca100', 1, 60, 4); S.dObj = l; } else S.dObj = null;
    const men = J.cosas && J.cosas.men; if (men) { if (men.nHielo > 3) R.di('hielo', 1, 900, 5); if (S.vi != null && men.vistos > S.vi && c.id === 'tierra' && d.alt > 1.5e5) R.di('meteoro', 0, 400, 4); S.vi = men.vistos; }
    if (c.tipo === 'cometa' ? d.alt < 5e6 : m.objetivo && m.objetivo.tipo === 'cometa' && V.dist(posAbs(m.objetivo, m.t), V.mas(posAbs(c, m.t), n.r)) < 2e7) R.di('cometa', 1, 900, 5);
  }
  // música según dónde estás
  momento(n, E) { if (this.pideMusica !== 'vuelo' && this.pideMusica !== 'base') return; const S = this.v, c = n.c, alt = V.largo(n.r) - c.r; let k = 'espacio'; if (this.pideMusica === 'base' && n.estado === 'fija' && n.t0 == null) k = 'base'; else if (c.id === 'tierra' && S.subiendo && alt < 4e6 && !S.finAsc) { k = 'ascenso'; if (this.musi.momento === null || this.musi.momento === 'espacio') { S.finAsc = 1; k = 'espacio'; } } else if (n.estado === 'fija' || alt < Math.min(3e4, c.r * .02)) k = c.id === 'tierra' ? this.musi.momento || 'espacio' : 'suelo'; if (k === 'base' || k === 'ascenso') this.pideMusica = 'base'; else this.pideMusica = 'vuelo'; this.musi.pide(k); }
  musica(k) { if (!k) return; this.pideMusica = k; if (!this.ctx) return; if (k !== 'vuelo') this.musi.pide(k); else if (this.musi.momento === 'menu' || this.musi.momento === 'taller') this.musi.pide('espacio'); }
  panel() { this.despierta(); return this.musi.panel(); }
  creditos() { return el('p', { txt: `Música: «Órbita Infinita», «Ángeles Entre Estrellas», «Interstellar Drift» y «Weightless Gravity», de ${JT}. «Perihelio», «Banco de trabajo», «Cuenta regresiva», «Rompe el azul» y «Otros suelos» se compusieron para este juego. La voz de control de misión está hecha con IA.` }); }
}
