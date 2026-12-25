/* Torre de Robots · la torre: se arma a partir de un número (la semilla) y todo lo que se mueve o se cae depende solo de ese
   número y del reloj de la ronda. Así cada equipo calcula exactamente la misma torre sin mandarla por la red.
   Este archivo no usa Three.js ni la pantalla: también corre en Node para las pruebas. */
export const PI = Math.PI, TAU = PI * 2;
export const lim = (v, a, b) => v < a ? a : v > b ? b : v, mez = (a, b, k) => a + (b - a) * k;
export const giroCorto = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export function azar(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export const ALTO = 9, PISOS = 10, CIMA = ALTO * PISOS;          // metros por piso, pisos y altura de la corona
export const R_NUCLEO = 6.4, R_INT = 8.3, R_EXT = 12.7, R_BASE = 16, R_RUTA = 10.7;
export const HEX = 1.36;                                          // apotema de las baldosas de la corona
const LADO = -1;                                                  // se sube hacia la derecha, vista la torre desde afuera
export const T_GRIETA = 0.75, T_VUELVE = 5, T_CORONA = 0.9, AVISO = 1.7;

// ───────── el derrumbe ─────────
const V0 = 0.62, V1 = 1.12, SUBE = 85, ESPERA = 7, H0 = -4;
/** altura hasta la que ya se cayó la torre en el segundo T */
export function derrumbe(T) {
  const t = T - ESPERA; if (t <= 0) return H0;
  const k = (V1 - V0) / SUBE;
  return t < SUBE ? H0 + V0 * t + k * t * t / 2 : H0 + V0 * SUBE + k * SUBE * SUBE / 2 + V1 * (t - SUBE);
}
/** al revés: en qué segundo llega el derrumbe a la altura y */
export function cuando(y) {
  const k = (V1 - V0) / SUBE, d = y - H0; if (d <= 0) return ESPERA;
  const alto = V0 * SUBE + k * SUBE * SUBE / 2;
  return ESPERA + (d < alto ? (-V0 + Math.sqrt(V0 * V0 + 2 * k * d)) / k : SUBE + (d - alto) / V1);
}
export const T_CIMA = cuando(CIMA) + 1, DURA_CIMA = 40;
/** altura de la nube de polvo: quien la toca queda fuera */
export const polvo = T => Math.min(derrumbe(T), CIMA) - 9;

// ───────── tipos de piso ─────────
export const TIPOS = {
  escalones: { nombre: 'Escalones' }, grietas: { nombre: 'Baldosas que se rompen' }, moviles: { nombre: 'Plataformas móviles' },
  hielo: { nombre: 'Hielo' }, cintas: { nombre: 'Cintas locas' }, resortes: { nombre: 'Resortes' },
  postes: { nombre: 'Postes' }, martillos: { nombre: 'Martillos' }, viento: { nombre: 'Ventiladores' }
};
export const OBJETOS = ['cohete', 'escudo', 'onda', 'globo'];

export class Nivel {
  constructor(semilla) {
    this.semilla = semilla >>> 0; this.pl = []; this.pisos = []; this.martillos = []; this.barras = []; this.viento = []; this.capsulas = []; this.corona = [];
    const R = this.R = azar(this.semilla || 1);
    // orden de los pisos: el primero siempre es fácil y nunca se repite uno seguido
    const dificiles = ['grietas', 'moviles', 'hielo', 'cintas', 'resortes', 'postes', 'martillos', 'viento'];
    const baraja = () => { const b = dificiles.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const orden = ['escalones', ...baraja()]; while (orden.length < PISOS) { const b = baraja(); if (b[0] !== orden[orden.length - 1]) orden.push(...b); } orden.length = PISOS;
    let s = R() * TAU;
    for (let k = 0; k < PISOS; k++) s = this.piso(k, orden[k], s);
    this.cima();
    this.pl.forEach((p, i) => { p.i = i; });
    for (const p of this.pl) if (p.sigP) { p.sig = p.sigP.i; delete p.sigP; }
  }
  pon(p) { p.f = p.f || 0; this.pl.push(p); return p; }

  /** un piso: el anillo donde se juntan todos y dos caminos opuestos que suben al siguiente. Devuelve dónde se llega */
  piso(k, tipo, llega) {
    const R = this.R, y0 = k * ALTO, piso = { k, tipo, y: y0, pl: [], salidas: [] }; this.pisos.push(piso);
    const mio = p => { p.k = k; piso.pl.push(this.pon(p)); return p; };
    // de la llegada a la salida hay que correr un tramo del anillo
    const sale = llega + LADO * (0.75 + R() * 0.7);
    // anillo de 12 cuñas; faltan algunas, nunca entre la llegada y la salida
    const paso = TAU / 12, base = k === 0, falta = new Set();
    if (!base) for (let n = 0; n < 2 + Math.floor(R() * 3); n++) falta.add(Math.floor(R() * 12));
    const cunas = [];
    for (let c = 0; c < 12; c++) {
      const a = llega + LADO * c * paso, rel = c * paso % PI;   // las dos rutas son iguales giradas media vuelta
      if (falta.has(c) && rel > Math.abs(sale - llega) + paso * 0.9 && rel < PI - paso * 0.9) continue;
      cunas.push(mio({ forma: 'cuna', base, a, r: 0, r0: base ? R_NUCLEO : R_INT, r1: base ? R_BASE : R_EXT, me: paso / 2 - 0.006, y: y0, esp: '', anillo: true, tCae: cuando(y0) + 0.6 + R() * 2.6 }));
    }
    piso.cunas = cunas;
    // barredoras: brazos que giran al ras del anillo y hay que saltar
    if (k >= 2 && R() < 0.62) { const n = k >= 5 && R() < 0.6 ? 2 : 1; this.barras.push({ k, y: y0, n, a: R() * TAU, v: (R() < 0.5 ? 1 : -1) * (0.75 + k * 0.05 + R() * 0.25), tCae: cuando(y0) }); }
    // cápsulas con objetos
    if (k >= 1) for (let n = 0; n < 3; n++) { const c = cunas[Math.floor(R() * cunas.length)]; if (this.capsulas.some(q => q.p === c)) continue; this.capsulas.push({ p: c, k, a: c.a, r: 10.4, y: y0 + 0.85, que: OBJETOS[Math.floor(R() * OBJETOS.length)], tCae: c.tCae }); }
    // las dos rutas
    const f = R() * TAU, forma = this.ruta(tipo, R); let fin = 0;
    for (let lado = 0; lado < 2; lado++) {
      const a0 = sale + lado * PI; let previo = null; piso.salidas.push({ a: a0, p: null });
      forma.pasos.forEach((q, i) => {
        const y = y0 + q.y, p = mio({ forma: 'caja', a: a0 + LADO * q.s / R_RUTA, r: R_RUTA + (q.r || 0), y, w: q.w, d: q.d, esp: q.esp || '', dir: q.dir || 0, mov: q.mov ? { ...q.mov, f: q.mov.f + f } : null, camino: true, tCae: cuando(y) + R() * 1.3 });
        if (previo) previo.sigP = p; else piso.salidas[lado].p = p; previo = p;
        if (q.martillo) this.martillos.push({ p, k, a: p.a, y, r: p.r, amp: 3.1, w: q.martillo, f: f + i * 1.9 + lado, tCae: p.tCae });
      });
      fin = a0 + LADO * forma.largo / R_RUTA; previo.subeA = fin;
      if (forma.viento) this.viento.push({ k, a0: a0 + LADO * forma.largo * 0.5 / R_RUTA, me: forma.largo * 0.5 / R_RUTA, y0: y0 + 0.6, y1: y0 + ALTO - 0.4, f: f + lado * 2, tCae: cuando(y0 + ALTO) });
    }
    return fin - PI;  // da lo mismo cuál de las dos: están a media vuelta
  }
  /** los pasos de un camino: s = metros de arco desde la salida, y = altura sobre el anillo */
  ruta(tipo, R) {
    const pasos = [], sube = (n, sep, hace) => { const dy = ALTO / (n + 1); for (let i = 1; i <= n; i++) pasos.push({ s: sep * i, y: dy * i, w: 2.7, d: 2.7, ...hace(i) }); return sep * (n + 1); };
    let largo = 0, viento = false;
    if (tipo === 'escalones') largo = sube(7, 3.9, () => ({ w: 2.9, d: 3, r: (R() - 0.5) * 1.2 }));
    else if (tipo === 'grietas') largo = sube(7, 3.9, () => ({ esp: 'grieta', r: (R() - 0.5) * 0.9 }));
    else if (tipo === 'moviles') largo = sube(7, 3.9, i => ({ w: 2.8, d: 2.8, mov: i % 2 ? null : [{ e: 'r', amp: 1.5, w: 1.25, f: i }, { e: 'y', amp: 0.6, w: 1.5, f: i }, { e: 't', amp: 1.0, w: 1.3, f: i }][Math.floor(R() * 3)] }));
    else if (tipo === 'hielo') largo = sube(7, 4, () => ({ w: 3.1, d: 2.7, esp: 'hielo', r: (R() - 0.5) * 0.6 }));
    else if (tipo === 'cintas') largo = sube(7, 4.1, i => ({ w: 3.2, d: 2.5, esp: 'cinta', dir: i % 2 ? -1 : 1 }));
    else if (tipo === 'postes') largo = sube(8, 3.1, i => ({ w: 1.55, d: 1.55, r: (i % 2 ? 0.55 : -0.55) }));
    else if (tipo === 'martillos') largo = sube(7, 4, i => ({ w: 3.1, d: 2.9, martillo: i % 2 ? 0 : 1.75 + R() * 0.4 }));
    else if (tipo === 'viento') { largo = sube(7, 3.8, () => ({ w: 2.8, d: 3.3 })); viento = true; }
    else { // resortes: pocos pasos y saltos enormes
      pasos.push({ s: 3.8, y: 1.0, w: 2.5, d: 2.5, esp: 'resorte' }, { s: 9, y: 4.6, w: 2.8, d: 2.8 }, { s: 12.8, y: 5.5, w: 2.5, d: 2.5, esp: 'resorte' }); largo = 17.6;
    }
    // los últimos pasos salen por fuera del anillo de arriba, para que nadie quede con la cabeza metida en él
    if (tipo !== 'resortes') { const n = pasos.length; pasos[n - 1].r = 3.35; pasos[n - 2].r = 2.1; }
    return { pasos, largo, viento };
  }
  /** la corona: baldosas hexagonales que se van cayendo desde el borde hasta que no queda ninguna */
  cima() {
    const R = this.R, piso = { k: PISOS, tipo: 'corona', y: CIMA, pl: [], salidas: [] }; this.pisos.push(piso);
    const dx = HEX * 2, dz = HEX * Math.sqrt(3), L = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const x = i * dx + (j & 1 ? HEX : 0), z = j * dz, r = Math.hypot(x, z); if (r < 12.4) L.push({ x, z, r }); }
    L.map(q => ({ q, o: -q.r + R() * 7 })).sort((a, b) => a.o - b.o).forEach(({ q }, i) => {
      const p = this.pon({ forma: 'hex', k: PISOS, a: Math.atan2(q.z, q.x), r: q.r, y: CIMA, esp: 'corona', tCae: T_CIMA + 3 + Math.pow((i + 1) / L.length, 0.85) * DURA_CIMA });
      piso.pl.push(p); this.corona.push(p);
    });
  }

  // ───────── dónde está cada cosa en el segundo T ─────────
  /** corrimiento de una plataforma móvil respecto de su lugar */
  corre(p, T) { const m = p.mov; if (!m) return CERO; const v = Math.sin(m.w * T + m.f) * m.amp; COR.a = m.e === 't' ? v / p.r : 0; COR.r = m.e === 'r' ? v : 0; COR.y = m.e === 'y' ? v : 0; return COR; }
  /** momento en que esta plataforma se cae, contando si la rompieron de una pisada */
  cae(p) { return p.esp === 'corona' && p.rota !== undefined ? Math.min(p.tCae, p.rota + T_CORONA) : p.tCae; }
  firme(p, T) {
    if (T > this.cae(p) + 0.12) return false;
    if (p.esp === 'grieta' && p.rota !== undefined) { const t = T - p.rota; if (t > T_GRIETA && t < T_VUELVE) return false; }
    return true;
  }
  /** ¿el punto (x,z) cae sobre la plataforma p? m es un margen de cortesía */
  sobre(p, x, z, T, m) {
    if (p.forma === 'cuna') { const r = Math.hypot(x, z); if (r < p.r0 - m || r > p.r1 + m) return false; return Math.abs(giroCorto(Math.atan2(z, x) - p.a)) * r <= p.me * r + m; }
    const c = this.corre(p, T), a = p.a + c.a, r = p.r + c.r, ca = Math.cos(a), sa = Math.sin(a), ex = x - ca * r, ez = z - sa * r;
    if (p.forma === 'hex') return ex * ex + ez * ez <= (HEX * 1.05 + m * 0.6) ** 2;
    return Math.abs(ex * sa - ez * ca) <= p.w / 2 + m && Math.abs(ex * ca + ez * sa) <= p.d / 2 + m;
  }
  /** la plataforma firme más alta entre y0 (abajo) e y1 (arriba) bajo el punto */
  suelo(x, z, y0, y1, T, m = 0.2) {
    let mejor = null, alto = -1e9; const k0 = lim(Math.floor((y0 - 1) / ALTO), 0, PISOS), k1 = lim(Math.floor((y1 + 1) / ALTO), 0, PISOS);
    for (let k = k0; k <= k1; k++) for (const p of this.pisos[k].pl) {
      const y = p.y + this.corre(p, T).y; if (y < y0 || y > y1 || y <= alto) continue;
      if (this.sobre(p, x, z, T, m) && this.firme(p, T)) { mejor = p; alto = y; }
    }
    return mejor;
  }
  altura(p, T) { return p.y + this.corre(p, T).y; }
  centro(p, T) { if (p.forma === 'cuna') return { x: Math.cos(p.a) * R_RUTA, z: Math.sin(p.a) * R_RUTA, y: p.y }; const c = this.corre(p, T), y = p.y + c.y, a = p.a + c.a, r = p.r + c.r; return { x: Math.cos(a) * r, z: Math.sin(a) * r, y }; }
  /** pisar rompe: devuelve true si es una pisada nueva que hay que contarles a los demás */
  pisa(p, T) {
    if (p.esp === 'grieta') { if (p.rota === undefined || T > p.rota + T_VUELVE) { p.rota = T; return true; } }
    else if (p.esp === 'corona' && T > T_CIMA && p.rota === undefined) { p.rota = T; return true; }
    return false;
  }
  rompe(i, T) { const p = this.pl[i]; if (p && (p.esp === 'grieta' || p.esp === 'corona') && (p.rota === undefined || p.esp === 'grieta' && T > p.rota + 1)) p.rota = T; }

  // ───────── trampas ─────────
  martillo(m, T) { const v = Math.sin(m.w * T + m.f); return { r: m.r + v * m.amp, y: m.y + 0.95 + (1 - Math.cos(v * 0.85)) * 1.6, v: Math.cos(m.w * T + m.f) }; }
  barra(b, T, n) { return b.a + b.v * T + n * PI; }
  sopla(v, T) { return Math.sin(T * 1.35 + v.f) > 0.25; }
  /** golpe de una trampa contra alguien parado en (x,y,z): impulso o null */
  golpe(x, y, z, T) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    for (const b of this.barras) {
      if (T > b.tCae || y < b.y - 0.4 || y > b.y + 0.6 || r < R_INT - 0.5 || r > R_EXT + 0.3) continue;
      for (let n = 0; n < b.n; n++) if (Math.abs(giroCorto(a - this.barra(b, T, n))) * r < 0.55) { const s = Math.sign(b.v); return { x: -Math.sin(a) * s * 8.5 + Math.cos(a) * 3, y: 6.5, z: Math.cos(a) * s * 8.5 + Math.sin(a) * 3 }; }
    }
    for (const m of this.martillos) {
      if (T > m.tCae || Math.abs(y - m.y) > 2.6) continue; const e = this.martillo(m, T), hx = Math.cos(m.a) * e.r, hz = Math.sin(m.a) * e.r;
      if (Math.hypot(x - hx, z - hz) < 1.12 && Math.abs(y + 0.75 - e.y) < 1.35) { const s = Math.sign(e.v) || 1; return { x: Math.cos(m.a) * s * 9, y: 6, z: Math.sin(m.a) * s * 9 }; }
    }
    return null;
  }
  /** empuje del ventilador, hacia afuera, en m/s² */
  rafaga(x, y, z, T) { const a = Math.atan2(z, x); for (const v of this.viento) if (T < v.tCae && y > v.y0 && y < v.y1 && Math.abs(giroCorto(a - v.a0)) < v.me && this.sopla(v, T)) return 11; return 0; }
}
const CERO = { a: 0, r: 0, y: 0 }, COR = { a: 0, r: 0, y: 0 };
