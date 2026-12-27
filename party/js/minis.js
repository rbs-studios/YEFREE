/* YEFREE Party · los diez minijuegos por dentro: física, reglas y bots. Sin dibujo ni red, así se pueden probar solos.
   Todo lo que no depende de las personas (la barra, los colores, lo que cae) sale de la semilla y del reloj, igual en las cuatro
   pantallas. Cada pantalla mueve a su robot; quien dirige mueve a los bots y decide los puestos. */
import { PI, TAU, lim, mez, giro, azar, baraja, num, ent } from './mate.js';

const DT = 1 / 60, G = 22, RAD = 0.42;
export const INFO = {
  barra: { n: 'Barra Loca', e: '🌀', d: 'Salta la barra cada vez que pase. Gira más y más rápido.', a: 'Saltar', dur: 38 },
  colores: { n: 'Color Traidor', e: '🎨', d: 'Corre al color que muestra Infonito. Lo demás se cae.', a: 'Saltar', dur: 45 },
  hielo: { n: 'Hielo Sumo', e: '🧊', d: 'Embiste a los demás para sacarlos del hielo. El hielo se achica.', a: 'Embestir', dur: 40 },
  lluvia: { n: 'Lluvia de Tuercas', e: '🔩', d: 'Junta tuercas. La dorada vale 3 y el yunque te quita 2.', a: 'Saltar', dur: 26 },
  bomba: { n: 'Bomba Caliente', e: '💣', d: 'Si tienes la bomba, toca a otro para pasarla. Nadie sabe cuándo explota.', a: 'Saltar', dur: 45 },
  pinta: { n: 'Pintura Fresca', e: '🖌️', d: 'Pinta el suelo caminando. Gana quien deje más piso de su color.', a: 'Saltar', dur: 25 },
  estatua: { n: 'Infonito Te Ve', e: '👀', d: 'Avanza hacia la meta. Si Infonito mira, quédate quieto o retrocedes.', a: '', dur: 45 },
  cuenta: { n: '¿Cuántos Eran?', e: '🔢', d: 'Cuenta lo que se pide mientras pasa el desfile y marca tu número.', a: '', dur: 21 },
  baile: { n: 'Baile Robot', e: '🕺', d: 'Pulsa cada flecha justo cuando llega al círculo.', a: '', dur: 27 },
  globo: { n: 'Infla y Revienta', e: '🎈', d: 'Bombea hasta reventar tu globo. Si te apuras demasiado, la bomba se recalienta.', a: 'Bombear', dur: 30 }
};
export const IDS = Object.keys(INFO);
export const HAB = [{ n: 'Tranquilos', h: 0.35 }, { n: 'Normales', h: 0.65 }, { n: 'Bravos', h: 0.92 }];

class Mini {
  /** o: {id, semilla, yo, jefe, bots:[bool], nivel, X:{suceso, manda}} */
  constructor(o) {
    Object.assign(this, { id: o.id, semilla: o.semilla, yo: o.yo, jefe: !!o.jefe, bots: o.bots, col: o.col || [0, 1, 2, 3], X: o.X || {}, h: HAB[lim(o.nivel ?? 1, 0, 2)].h, T: -3.2, acc: 0, acabo: null, dur: INFO[o.id].dur, vel: 5.4, ace: 34, cae: true, choca: true, salto: 8 });
    this.R = azar(o.semilla); this.J = [0, 1, 2, 3].map(i => { const a = PI / 4 + i * PI / 2; return { i, x: Math.sin(a) * 2.6, y: 0, z: Math.cos(a) * 2.6, vx: 0, vy: 0, vz: 0, ang: a + PI, vivo: true, pts: 0, tm: -1, aire: false, st: 0, tSt: 0, ent: { x: 0, z: 0, a: false }, bot: { t: 0, x: 0, z: 0 }, rx: null, atur: 0 }; });
    this.arma();
  }
  arma() { }
  mio(j) { return j.i === this.yo || this.jefe && this.bots[j.i]; }
  get vivos() { return this.J.filter(j => j.vivo); }
  /** altura del suelo bajo un punto, o null si no hay */
  piso() { return 0; }
  regla() { } jugador() { } robot() { } accion(j) { this.salta(j); } acabaYa() { return this.vivos.length <= 1; }
  salta(j) { if (!j.aire && j.vivo) { j.vy = this.salto; j.aire = true; this.di({ t: 'salta', j }); } }
  di(e) { this.X.suceso && this.X.suceso(e); }
  manda(m) { this.X.manda && this.X.manda(m); }
  muere(j, por) { if (!j.vivo) return; j.vivo = false; j.tm = this.T; this.di({ t: 'muere', j, por }); if (this.mio(j)) this.manda({ t: 'mu', i: j.i, T: +this.T.toFixed(2) }); }

  avanza(dt) { this.acc = Math.min(0.5, this.acc + dt); while (this.acc >= DT) { this.acc -= DT; this.paso(DT); } }
  paso(dt) {
    const a = this.T; this.T += dt; if (this.acabo) { for (const j of this.J) this.mueve(j, dt, true); return; }
    if (this.T > 0) { if (a <= 0) this.di({ t: 'ya' }); this.regla(dt); }
    this.nP = (this.nP || 0) + 1; for (let k = 0; k < 4; k++) { const j = this.J[(k + this.nP) & 3]; // el orden rota para que nadie tenga ventaja
      if (!this.mio(j)) { this.sigue(j, dt); continue; }
      if (this.T > 0 && j.vivo && this.bots[j.i]) { j.ent.a = false; this.robot(j, dt, j.bot); }
      if (this.T > 0 && j.vivo && j.ent.a && j.atur <= 0) this.accion(j); j.ent.a = false; this.mueve(j, dt, this.T <= 0); if (this.T > 0 && j.vivo) this.jugador(j, dt);
    }
    if (this.jefe && this.T > 0.5 && (this.T >= this.dur || this.acabaYa())) this.cierra();
  }
  mueve(j, dt, quieto) {
    if (!j.vivo && j.y < -9) return; j.atur = Math.max(0, j.atur - dt); if (j.tSt > 0 && (j.tSt -= dt) <= 0) j.st = 0; const e = j.ent, l = Math.hypot(e.x, e.z), libre = !quieto && j.vivo && j.atur <= 0; let tx = 0, tz = 0;
    if (libre && l > 0.12) { const v = this.rapidez(j) * Math.min(1, l) / l; tx = e.x * v; tz = e.z * v; j.ang += giro(j.ang, Math.atan2(tx, tz)) * Math.min(1, dt * 14); }
    const ac = (j.aire ? 0.45 : this.resbala && j.atur > 0 ? 0.25 : 1) * this.ace * dt, dx = tx - j.vx, dz = tz - j.vz, d = Math.hypot(dx, dz); if (d > 0 && !(j.st === 1 && this.id === 'hielo')) { const k = Math.min(1, ac / d); j.vx += dx * k; j.vz += dz * k; }
    j.x += j.vx * dt; j.z += j.vz * dt; if (this.choca && j.vivo) for (const o of this.J) { if (o === j || !o.vivo) continue; const x = j.x - o.x, z = j.z - o.z, q = Math.hypot(x, z) || 0.01; if (q < RAD * 2 && Math.abs(j.y - o.y) < 0.9) this.toque(j, o, x / q, z / q, RAD * 2 - q); }
    if (this.limite) this.limite(j);
    const p = this.piso(j.x, j.z, j), hay = p !== null && j.y >= p - 0.35; if (hay && !j.aire && j.vy <= 0) j.y = p; else if (hay && j.vy <= 0 && j.y + j.vy * dt <= p) { j.y = p; j.vy = 0; if (j.aire) this.di({ t: 'cae', j }); j.aire = false; } else { j.aire = true; j.vy -= G * dt; j.y += j.vy * dt; }
    if (j.vivo && j.y < -2.2 && this.cae) this.muere(j);
  }
  rapidez() { return this.vel; }
  toque(j, o, x, z, m) { const k = this.mio(o) ? 0.5 : 0.8; j.x += x * m * k; j.z += z * m * k; }
  // ───────── red ─────────
  foto() { return this.J.filter(j => this.mio(j)).map(j => [j.i, +j.x.toFixed(2), +j.y.toFixed(2), +j.z.toFixed(2), +j.vx.toFixed(1), +j.vy.toFixed(1), +j.vz.toFixed(1), +j.ang.toFixed(2), j.st, j.pts, j.aire ? 1 : 0]); }
  llegaFoto(L, puede) { for (const f of (Array.isArray(L) ? L : []).slice(0, 4)) { if (!Array.isArray(f)) continue; const j = this.J[ent(f[0], 0, 3, -1)]; if (!j || this.mio(j) || !puede(j.i)) continue; const r = { x: num(f[1], -40, 40), y: num(f[2], -30, 20), z: num(f[3], -40, 40), vx: num(f[4], -30, 30), vy: num(f[5], -40, 40), vz: num(f[6], -30, 30), ang: num(f[7], -1e4, 1e4), t: this.T }; if (!j.rx) { j.x = r.x; j.y = r.y; j.z = r.z; } j.rx = r; const s = ent(f[8], 0, 9); if (s !== j.st) { j.st = s; this.di({ t: 'st', j }); } if (this.ptsDueno) j.pts = num(f[9], -999, 9999); j.aire = !!f[10]; } }
  sigue(j, dt) { const r = j.rx; if (!r) return; const d = Math.min(0.25, this.T - r.t), x = r.x + r.vx * d, z = r.z + r.vz * d, k = 1 - Math.exp(-dt * 13); j.x = mez(j.x, x, k); j.z = mez(j.z, z, k); j.y = mez(j.y, r.y + r.vy * d * 0.5, 1 - Math.exp(-dt * 20)); j.vx = r.vx; j.vz = r.vz; j.vy = r.vy; j.ang += giro(j.ang, r.ang) * k; }
  /** sucesos de otra pantalla; puede(i) dice si quien lo manda maneja a ese robot */
  llega(m, puede, esJefe) {
    if (m.t === 'mu') { const j = this.J[ent(m.i, 0, 3, -1)]; if (j && !this.mio(j) && puede(j.i) && j.vivo) { this.muere(j); j.tm = num(m.T, 0, 99, this.T); } }
    else if (m.t === 'fin' && esJefe && Array.isArray(m.P) && m.P.length === 4) { this.acaba(m.P.map(p => ent(p, 1, 4, 4))); if (Array.isArray(m.pt) && m.pt.length === 4) this.J.forEach((j, i) => { j.pts = num(m.pt[i], -999, 9999); }); }
    else this.suceso(m, puede);
  }
  suceso() { } extra() { return 0; } ponExtra() { }
  // ───────── final ─────────
  /** cuanto más alto el valor, mejor puesto */
  valor(j) { return j.vivo ? 1e6 : j.tm; }
  puestos() { const V = this.J.map(j => Math.round(this.valor(j) * 20) / 20); return V.map(v => 1 + V.filter(w => w > v).length); }
  cierra() { const P = this.puestos(); this.manda({ t: 'fin', P, pt: this.J.map(j => j.pts) }); this.acaba(P); }
  acaba(P) { if (this.acabo) return; this.acabo = P; this.di({ t: 'fin', P }); }
  /** el robot camina hacia (x,z) */
  hacia(j, x, z, f = 1) { const dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz); if (d < 0.18) { j.ent.x = j.ent.z = 0; return true; } const k = Math.min(1, d * 2) * f; j.ent.x = dx / d * k; j.ent.z = dz / d * k; return false; }
}

// ───────── 1 · barra que gira ─────────
class Barra extends Mini {
  arma() { this.rad = 5; this.dir = this.R() < 0.5 ? 1 : -1; this.a0 = this.R() * TAU; this.vel = 3.4; this.J.forEach(j => { const a = this.a0 + this.dir * (1 + j.i * PI / 2); j.x = Math.sin(a) * 3; j.z = Math.cos(a) * 3; j.ang = a + PI; }); }
  w(T) { return 1.25 + 0.074 * T; }
  /** ángulo de la barra; tiene dos brazos desde el segundo 12 */
  ang(T) { const t = Math.max(0, T); return this.a0 + this.dir * (1.25 * t + 0.037 * t * t); }
  brazos(T) { return T > 12 ? 2 : 1; }
  piso(x, z) { return Math.hypot(x, z) < this.rad + 0.15 ? 0 : null; }
  /** segundos hasta que un brazo llegue al robot */
  falta(j) { const a = Math.atan2(j.x, j.z), w = this.w(this.T); let m = 99; for (let b = 0; b < this.brazos(this.T); b++) { let d = this.dir * (a - this.ang(this.T) - b * PI) % TAU; if (d < 0) d += TAU; m = Math.min(m, d / w); } return m; }
  jugador(j) {
    if (Math.hypot(j.x, j.z) > this.rad + 0.2 || j.y < -0.2) return; const a = Math.atan2(j.x, j.z), an = 0.16 / Math.max(0.6, Math.hypot(j.x, j.z)) + 0.03;
    for (let b = 0; b < this.brazos(this.T); b++) if (j.y < 0.5 && Math.abs(giro(this.ang(this.T) + b * PI, a)) < an) { const t = a + this.dir * PI / 2; j.vx = Math.sin(t) * 7 + Math.sin(a) * 7; j.vz = Math.cos(t) * 7 + Math.cos(a) * 7; j.vy = 7; j.aire = true; this.di({ t: 'golpe', j }); this.muere(j); return; }
  }
  robot(j, dt, b) { const r = Math.hypot(j.x, j.z); if (r > 3.7 || r < 2.2) { this.hacia(j, j.x / r * 3, j.z / r * 3, 0.6); } else j.ent.x = j.ent.z = 0; const f = this.falta(j); if (!b.ok && f < 1.2) { b.ok = 1; const mal = 0.007 * (1 - this.h * 0.8) * Math.max(0, this.T - 4); b.en = Math.random() < mal ? 0.02 + Math.random() * 0.05 : 0.2 + (Math.random() - 0.5) * 0.12; } if (b.ok === 1 && f < b.en) { b.ok = 2; j.ent.a = true; } if (f > 1.2 || b.ok === 2 && f > b.en + 0.3) b.ok = 0; }
}

// ───────── 2 · baldosas de colores ─────────
export const TINTES = ['#ff4b3e', '#2f7dff', '#26b85c', '#ffc52e', '#ff6fb5', '#8a5bff'], SIGNOS = ['●', '▲', '■', '★', '♥', '◆'];
class Colores extends Mini {
  arma() {
    this.N = 6; this.L = 1.62; const R = azar(this.semilla + 5); this.rondas = []; let t = 1; for (let k = 0; k < 14; k++) { const n = this.N * this.N, usa = baraja([0, 1, 2, 3, 4, 5], R), c = usa[0], q = k < 2 ? 6 : k < 5 ? 4 : k < 7 ? 2 : 1, G2 = baraja(Array.from({ length: n }, (_, i) => i < q ? c : usa[1 + i % 5]), R), av = Math.max(1.15, 3.5 - k * 0.3); this.rondas.push({ t0: t, c, G: G2, av, tc: t + 0.9 + av }); t += 0.9 + av + 1.9; }
    this.dur = Math.min(this.dur, t);
  }
  get ron() { let r = this.rondas[0], k = 0; while (k < this.rondas.length && this.rondas[k].t0 <= this.T) r = this.rondas[k++]; return r; }
  /** 0 mostrando · 1 pide un color · 2 cayeron las demás */
  fase() { const r = this.ron, t = this.T; return t < r.t0 + 0.9 ? 0 : t < r.tc ? 1 : t < r.tc + 1.45 ? 2 : 0; }
  casilla(x, z) { const h = this.N * this.L / 2, a = Math.floor((x + h) / this.L), b = Math.floor((z + h) / this.L); return a < 0 || b < 0 || a >= this.N || b >= this.N ? -1 : b * this.N + a; }
  centro(i) { const h = this.N * this.L / 2; return [(i % this.N + 0.5) * this.L - h, (Math.floor(i / this.N) + 0.5) * this.L - h]; }
  piso(x, z) { const i = this.casilla(x, z); if (i < 0) return null; const r = this.ron; return this.fase() === 2 && r.G[i] !== r.c ? null : 0; }
  regla() { const f = this.fase(), k = this.rondas.indexOf(this.ron) * 3 + f; if (k !== this.kF) { this.kF = k; this.di({ t: 'colores', f, r: this.ron }); } }
  robot(j, dt, b) {
    const f = this.fase(), r = this.ron; if (b.r !== r) { b.r = r; b.en = r.t0 + 0.9 + 0.2 + (1 - this.h) * 0.75 * Math.random() + Math.random() * 0.22; b.m = -1; b.err = Math.random() < (1.15 - this.h) * 0.14; }
    if (f === 0 && this.T < r.t0 + 0.9) { if (this.T > b.t) { b.t = this.T + 0.5 + Math.random(); b.x = (Math.random() - 0.5) * 5; b.z = (Math.random() - 0.5) * 5; } this.hacia(j, b.x, b.z, 0.4); return; }
    if (this.T < b.en) { j.ent.x = j.ent.z = 0; return; } if (b.m < 0) { let m = 1e9; r.G.forEach((c, i) => { if (c !== r.c && !(b.err && c === (r.c + 1) % 6)) return; const [x, z] = this.centro(i), d = Math.hypot(x - j.x, z - j.z) + this.J.filter(o => o !== j && o.vivo && Math.hypot(o.x - x, o.z - z) < 1).length * 0.9; if (d < m) { m = d; b.m = i; } }); }
    const [x, z] = this.centro(b.m); this.hacia(j, x, z);
  }
}

// ───────── 3 · sumo en el hielo ─────────
class Hielo extends Mini {
  arma() { this.vel = 5; this.ace = 8.5; this.resbala = true; this.J.forEach(j => { j.x *= 1.35; j.z *= 1.35; j.cd = 0; }); }
  rad(T = this.T) { return mez(6.2, 0.55, lim((T - 4) / 27, 0, 1)); }
  piso(x, z) { return Math.hypot(x, z) < this.rad() + 0.1 ? 0 : null; }
  accion(j) { if (j.cd > this.T || j.aire || this.T < 1) return; const e = j.ent, l = Math.hypot(e.x, e.z), x = l > 0.1 ? e.x / l : Math.sin(j.ang), z = l > 0.1 ? e.z / l : Math.cos(j.ang); j.vx = x * 9; j.vz = z * 9; j.ang = Math.atan2(x, z); j.st = 1; j.tSt = 0.34; j.cd = this.T + 1.45; this.di({ t: 'embiste', j }); }
  toque(j, o, x, z, m) {
    super.toque(j, o, x, z, m); const vn = (j.vx - o.vx) * x + (j.vz - o.vz) * z; if (vn >= 0) return;
    if (j.st === 1 && !(j.pego > this.T)) { j.pego = this.T + 0.4; if (this.mio(o)) this.golpea(o, -x, -z, j); else this.manda({ t: 'gol', i: j.i, a: o.i, x: +(-x).toFixed(2), z: +(-z).toFixed(2) }); j.vx = x * 1.5; j.vz = z * 1.5; j.st = 0; j.tSt = 0; } else if (o.st !== 1) { j.vx -= vn * x * 0.8; j.vz -= vn * z * 0.8; }
  }
  golpea(j, x, z, o) { if (j.gol > this.T || !j.vivo) return; j.gol = this.T + 0.35; j.vx = x * 5; j.vz = z * 5; j.st = 0; j.atur = 0.25; j.por = o.i; this.di({ t: 'golpe', j, o }); }
  suceso(m, puede) { if (m.t !== 'gol') return; const o = this.J[ent(m.i, 0, 3, -1)], j = this.J[ent(m.a, 0, 3, -1)]; if (!o || !j || !puede(o.i) || o === j) return; if (this.mio(j)) { const x = num(m.x, -1, 1), z = num(m.z, -1, 1); this.golpea(j, x, z, o); } else this.di({ t: 'golpe', j, o }); }
  robot(j, dt, b) {
    const r = Math.hypot(j.x, j.z), R = this.rad(), fuera = (j.x * j.vx + j.z * j.vz) / (r || 1), lim1 = R * (0.86 - this.h * 0.14); if (r + fuera * 0.45 > lim1) { this.hacia(j, 0, 0); return; }
    if (this.T > b.t) { b.t = this.T + 0.35 + Math.random() * 0.7 * (1.3 - this.h); const q = o => Math.hypot(o.x - j.x, o.z - j.z) - Math.hypot(o.x, o.z) * 0.6 + Math.random() * 2; b.o = this.vivos.filter(o => o !== j).map(o => [q(o), o]).sort((a, c) => a[0] - c[0]).map(a => a[1])[0]; } const o = b.o; if (!o || !o.vivo) return; const d = Math.hypot(o.x - j.x, o.z - j.z), t = Math.min(0.4, d / 8); this.hacia(j, o.x + o.vx * t, o.z + o.vz * t);
    if (d < 2.6 && Math.random() < dt * (1 + this.h * 3) && Math.hypot(j.x + (o.x - j.x) / d * 1.9, j.z + (o.z - j.z) / d * 1.9) < R * (0.75 + this.h * 0.25)) j.ent.a = true;
  }
}

// ───────── 4 · lluvia de tuercas ─────────
class Lluvia extends Mini {
  arma() { this.ptsDueno = true; this.M = 5.2; this.C = []; const R = this.R; let t = 0.4, k = 0; while (t < this.dur - 1.6) { const q = R(), tipo = q < 0.14 ? 'oro' : q < 0.33 ? 'yunque' : 'tuerca'; this.C.push({ k: k++, t, x: (R() - 0.5) * 9.8, z: (R() - 0.5) * 9.8, tipo, de: -1, cayo: 0 }); t += mez(0.34, 0.17, t / this.dur); } this.TC = 1.25; }
  limite(j) { j.x = lim(j.x, -this.M, this.M); j.z = lim(j.z, -this.M, this.M); }
  /** altura de una pieza en el instante T */
  alto(c) { const d = this.T - c.t; return d < 0 ? 9 : Math.max(0, 8.5 * (1 - d / this.TC)); }
  esta(c) { const d = this.T - c.t; return c.de < 0 && d > 0 && d < this.TC + (c.tipo === 'yunque' ? 0.16 : 5); }
  regla() { for (const c of this.C) if (!c.cayo && this.T > c.t + this.TC) { c.cayo = 1; if (c.tipo === 'yunque') this.di({ t: 'yunque', c }); } }
  vale(c) { return c.tipo === 'oro' ? 3 : c.tipo === 'yunque' ? -2 : 1; }
  toma(j, c) { c.de = j.i; const v = this.vale(c); j.pts = Math.max(0, j.pts + v); if (v < 0) { j.atur = 1.1; j.st = 2; j.tSt = 1.1; } this.di({ t: 'toma', j, c, v }); this.manda({ t: 'tom', i: j.i, k: c.k }); }
  jugador(j) { if (j.atur > 0) return; for (const c of this.C) if (this.esta(c) && Math.hypot(c.x - j.x, c.z - j.z) < (c.tipo === 'yunque' ? 0.66 : 0.8)) { const y = this.alto(c); if (y < j.y + 1.35) this.toma(j, c); } }
  suceso(m, puede) { if (m.t !== 'tom') return; const j = this.J[ent(m.i, 0, 3, -1)], c = this.C[ent(m.k, 0, 999, -1)]; if (!j || !c || !puede(j.i) || this.mio(j)) return; if (c.de >= 0) { const o = this.J[c.de]; if (o !== j && this.mio(o) && j.i < o.i) { o.pts = Math.max(0, o.pts - this.vale(c)); c.de = j.i; } return; } c.de = j.i; this.di({ t: 'toma', j, c, v: this.vale(c) }); }
  acabaYa() { return false; } valor(j) { return j.pts; }
  robot(j, dt, b) {
    if (this.T > b.t) { b.t = this.T + 0.16 + (1 - this.h) * 0.4; let m = 0; b.c = null; for (const c of this.C) { if (!this.esta(c) || c.tipo === 'yunque') continue; const d = Math.hypot(c.x - j.x, c.z - j.z), rival = this.J.some(o => o !== j && Math.hypot(c.x - o.x, c.z - o.z) < d - 0.6), v = this.vale(c) / (d + 0.8) * (rival ? 0.4 : 1) * (0.7 + Math.random() * 0.6); if (v > m) { m = v; b.c = c; } } b.pel = this.C.find(c => c.tipo === 'yunque' && this.esta(c) && Math.hypot(c.x - j.x, c.z - j.z) < 1.05 && Math.random() < this.h); }
    if (b.pel && this.esta(b.pel)) { const d = Math.hypot(j.x - b.pel.x, j.z - b.pel.z) || 0.1; this.hacia(j, j.x + (j.x - b.pel.x) / d * 2, j.z + (j.z - b.pel.z) / d * 2 + 0.01); } else if (b.c && this.esta(b.c)) this.hacia(j, b.c.x, b.c.z); else this.hacia(j, 0, 0, 0.4);
  }
}

// ───────── 5 · bomba caliente ─────────
class Bomba extends Mini {
  arma() { this.M = 5; const R = azar(this.semilla + 9); this.ex = []; let t = 1; for (let k = 0; k < 3; k++) { t += 7 + R() * 5.5; this.ex.push(t); t += 1.6; } this.dur = t + 1; this.k = 0; this.de = Math.floor(R() * 4); this.np = 0; this.tp = 0; this.vel = 5; }
  limite(j) { const r = Math.hypot(j.x, j.z); if (r > this.M) { j.x *= this.M / r; j.z *= this.M / r; } }
  rapidez(j) { return j.i === this.de ? 5.75 : 5; }
  get queda() { return this.k < 3 ? this.ex[this.k] - this.T : 9; }
  regla() {
    if (this.k > 2) return; const d = this.J[this.de]; if (!d.vivo && this.vivos.length > 1 && this.queda > 0) this.nuevo(); if (this.queda <= 0) { this.k++; const j = this.J[this.de]; this.di({ t: 'bum', j }); if (this.mio(j)) this.muere(j); else { j.vivo = false; j.tm = this.T; } j.y = -10; this.nuevo(); }
  }
  nuevo() { const L = this.vivos; if (L.length) this.de = L[(this.semilla + this.k) % L.length].i; this.np++; this.tp = this.T + 1.2; this.di({ t: 'pasa', j: this.J[this.de], nuevo: 1 }); }
  jugador(j) { if (j.i !== this.de || this.T < this.tp || this.k > 2) return; for (const o of this.vivos) if (o !== j && Math.hypot(o.x - j.x, o.z - j.z) < 1.02 && Math.abs(o.y - j.y) < 0.9) { this.pasa(o.i); this.manda({ t: 'pas', i: j.i, a: o.i, n: this.np }); return; } }
  pasa(a) { this.de = a; this.np++; this.tp = this.T + 0.75; this.J[a].atur = 0.35; this.di({ t: 'pasa', j: this.J[a] }); }
  suceso(m, puede) { if (m.t !== 'pas') return; const i = ent(m.i, 0, 3, -1), a = ent(m.a, 0, 3, -1), n = ent(m.n, 0, 999); if (i < 0 || a < 0 || !puede(i) || !this.J[a].vivo || n < this.np) return; this.pasa(a); this.np = n; }
  extra() { return [this.de, this.np]; } ponExtra(x) { if (!Array.isArray(x)) return; const n = ent(x[1], 0, 999); if (n > this.np + 1 && this.J[ent(x[0], 0, 3)].vivo) { this.np = n; this.de = ent(x[0], 0, 3); } }
  robot(j, dt, b) {
    const L = this.vivos.filter(o => o !== j); if (!L.length) return; const cerca = L.reduce((a, o) => Math.hypot(o.x - j.x, o.z - j.z) < Math.hypot(a.x - j.x, a.z - j.z) ? o : a);
    if (j.i === this.de) { if (this.T > b.t) { b.t = this.T + 0.5 + Math.random() * 0.6; b.o = Math.random() < 0.75 ? cerca : L[Math.floor(Math.random() * L.length)]; } const o = b.o && b.o.vivo && b.o !== j ? b.o : cerca; this.hacia(j, o.x + o.vx * 0.2, o.z + o.vz * 0.2, 0.75 + this.h * 0.25); return; }
    const d = this.J[this.de], x = j.x - d.x, z = j.z - d.z, q = Math.hypot(x, z) || 0.1; if (this.T > b.t) { b.t = this.T + 0.25 + (1 - this.h) * 0.4; let m = -9; for (let k = 0; k < 10; k++) { const a = Math.random() * TAU, px = lim(j.x + Math.sin(a) * 2.4, -4.4, 4.4), pz = lim(j.z + Math.cos(a) * 2.4, -4.4, 4.4), v = Math.hypot(px - d.x, pz - d.z) - Math.max(0, Math.hypot(px, pz) - 3.6) * 1.6; if (v > m) { m = v; b.x = px; b.z = pz; } } } if (q < 4.4) this.hacia(j, b.x, b.z, 0.7 + this.h * 0.3); else j.ent.x = j.ent.z = 0;
  }
}

// ───────── 6 · pintar el suelo ─────────
class Pinta extends Mini {
  arma() { this.N = 14; this.L = 0.78; this.M = this.N * this.L / 2 - 0.2; this.G = new Int8Array(this.N * this.N).fill(-1); this.J.forEach(j => { j.x = (j.i % 2 ? 1 : -1) * 4; j.z = (j.i > 1 ? 1 : -1) * 4; j.ang = Math.atan2(-j.x, -j.z); }); const R = this.R; this.C = [3, 7.5, 12, 16.5, 20.5].map((t, k) => ({ k, t: t + R(), x: (R() - 0.5) * 8, z: (R() - 0.5) * 8, de: -1 })); this.cam = 0; }
  limite(j) { j.x = lim(j.x, -this.M, this.M); j.z = lim(j.z, -this.M, this.M); }
  esta(c) { return c.de < 0 && this.T > c.t; }
  mancha(j, r) { const h = this.N * this.L / 2; for (let b = 0; b < this.N; b++) for (let a = 0; a < this.N; a++) { const x = (a + 0.5) * this.L - h, z = (b + 0.5) * this.L - h; if (Math.hypot(x - j.x, z - j.z) < r) this.pon(b * this.N + a, j.i); } }
  pon(i, v) { const a = this.G[i]; if (a === v) return; if (a >= 0) this.J[a].pts--; this.G[i] = v; if (v >= 0) this.J[v].pts++; this.cam++; }
  regla() { if (this.T < this.dur) for (const j of this.J) if (!j.aire) this.mancha(j, 0.56); }
  jugador(j) { for (const c of this.C) if (this.esta(c) && Math.hypot(c.x - j.x, c.z - j.z) < 0.85) { this.toma(j, c); this.manda({ t: 'tom', i: j.i, k: c.k }); } }
  toma(j, c) { c.de = j.i; this.mancha({ x: c.x, z: c.z, i: j.i }, 2.15); this.di({ t: 'mancha', j, c }); }
  suceso(m, puede) { if (m.t !== 'tom') return; const j = this.J[ent(m.i, 0, 3, -1)], c = this.C[ent(m.k, 0, 9, -1)]; if (j && c && c.de < 0 && puede(j.i)) this.toma(j, c); }
  extra() { return Array.from(this.G, v => '.0123'[v + 1]).join(''); }
  ponExtra(x) { if (typeof x === 'string' && x.length === this.G.length) for (let i = 0; i < x.length; i++) { const v = '.0123'.indexOf(x[i]); if (v >= 0 && !(this.G[i] === this.yo && Math.hypot(...this.cen(i, this.J[this.yo])) < 1.6)) this.pon(i, v - 1); } }
  cen(i, j) { const h = this.N * this.L / 2; return [(i % this.N + 0.5) * this.L - h - j.x, (Math.floor(i / this.N) + 0.5) * this.L - h - j.z]; }
  acabaYa() { return false; } valor(j) { return j.pts; }
  robot(j, dt, b) { const c = this.C.find(q => this.esta(q)); if (this.T > b.t || Math.hypot(b.x - j.x, b.z - j.z) < 0.4) { b.t = this.T + 1.1; if (c && Math.random() < this.h) { b.x = c.x; b.z = c.z; } else { let m = -9; for (let k = 0; k < 5 + this.h * 12; k++) { const x = (Math.random() - 0.5) * 10, z = (Math.random() - 0.5) * 10, d = Math.hypot(x - j.x, z - j.z); let v = -Math.abs(d - 3) * 0.12; for (let s = 1; s < 6; s++) { const h = this.N * this.L / 2, a = Math.floor((mez(j.x, x, s / 5) + h) / this.L), q = Math.floor((mez(j.z, z, s / 5) + h) / this.L), g = this.G[lim(q, 0, 13) * 14 + lim(a, 0, 13)]; v += g === j.i ? 0 : g < 0 ? 0.8 : 1; } if (v > m) { m = v; b.x = x; b.z = z; } } } } this.hacia(j, b.x, b.z, 0.82 + this.h * 0.18); }
}

// ───────── 7 · luz verde, luz roja ─────────
class Estatua extends Mini {
  arma() { this.choca = false; this.vel = 2.7; this.ace = 26; this.Z0 = 10; this.Z1 = -10; const R = this.R; this.L = []; let t = 0.2; while (t < this.dur) { const v = 1.2 + R() * 2.3, r = 1.1 + R() * 1.3; this.L.push([t, t + v, t + v + r]); t += v + r; } this.J.forEach(j => { j.x = (j.i - 1.5) * 2.4; j.z = this.Z0; j.ang = PI; }); }
  /** 0 avanza · 1 se está dando vuelta · 2 mira */
  mira(T = this.T) { for (const [, b, c] of this.L) if (T < c) return T < b - 0.42 ? 0 : T < b ? 1 : 2; return 0; }
  limite(j) { const c = (j.i - 1.5) * 2.4; j.x = lim(j.x, c - 0.8, c + 0.8); j.z = lim(j.z, this.Z1 - 1.2, this.Z0 + 0.6); }
  regla() { const m = this.mira(); if (m !== this.mA) { this.mA = m; this.di({ t: 'mira', m }); } }
  jugador(j) {
    if (j.meta) return; if (j.z < this.Z1) { j.meta = 1; j.pts = 1000 - this.T; j.st = 5; j.tSt = 99; this.di({ t: 'meta', j }); this.manda({ t: 'meta', i: j.i, T: +this.T.toFixed(2) }); return; }
    if (j.vuelve > 0) { j.vuelve -= DT; j.atur = 0.1; j.z = Math.min(this.Z0, j.z + DT * 7.5); j.vx = j.vz = 0; return; }
    const en = this.L.find(l => this.T < l[2]); if (this.mira() === 2 && en && this.T > en[1] + 0.12 && Math.hypot(j.vx, j.vz) > 0.7) { j.vuelve = 0.8; j.st = 4; j.tSt = 0.9; this.di({ t: 'visto', j }); this.manda({ t: 'vis', i: j.i }); }
  }
  suceso(m, puede) { const j = this.J[ent(m.i, 0, 3, -1)]; if (!j || !puede(j.i) || this.mio(j)) return; if (m.t === 'meta' && !j.meta) { j.meta = 1; j.pts = 1000 - num(m.T, 0, 99, this.T); this.di({ t: 'meta', j }); } else if (m.t === 'vis') this.di({ t: 'visto', j }); }
  acabaYa() { const n = this.J.filter(j => j.meta).length; return n >= 3 || n && this.T > this.tM(); } tM() { return Math.min(...this.J.filter(j => j.meta).map(j => 1000 - j.pts)) + 9; }
  valor(j) { return j.meta ? 1000 + j.pts : -j.z; }
  robot(j, dt, b) { if (j.meta) { j.ent.x = j.ent.z = 0; return; } const m = this.mira(); if (m !== b.m) { b.m = m; if (m === 1) b.en = this.T + 0.12 + Math.random() * (0.78 - this.h * 0.42); else if (m === 0) b.en = this.T + 0.12 + Math.random() * 0.4; } const para = m === 0 ? this.T < b.en : m === 1 ? this.T > b.en : this.T > b.en; j.ent.x = 0; j.ent.z = para ? 0 : -1; }
}

// ───────── 8 · contar el desfile ─────────
export const COSAS = ['pizza', 'globo', 'robot', 'estrella'], COSAN = ['pizzas', 'globos', 'cabezas de robot', 'estrellas'];
class Cuenta extends Mini {
  arma() { this.choca = false; this.cae = false; const R = this.R; this.que = Math.floor(R() * 4); this.tot = 7 + Math.floor(R() * 10); this.D = []; const otros = 12 + Math.floor(R() * 8), L = baraja([...Array(this.tot).fill(this.que), ...Array.from({ length: otros }, () => (this.que + 1 + Math.floor(R() * 3)) % 4)], R); L.forEach((q, i) => this.D.push({ q, t: 0.6 + i / L.length * 8.6 + R() * 0.5, v: 5 + R() * 3.2, y: 1.6 + R() * 3.6, z: -4 - R() * 3, d: R() < 0.24 ? -1 : 1, f: R() * TAU })); this.TR = 12.6; this.J.forEach(j => { j.x = (j.i - 1.5) * 2.3; j.z = 3; j.ang = 0; j.num = 10; j.rep = 0; j.ea = 0; }); }
  mueve() { }
  /** x de una pieza del desfile */
  px(d) { return d.d * (-13 + (this.T - d.t) * d.v); }
  toca(j, s) { j.num = lim(j.num + s, 0, 30); if (j.i === this.yo) this.di({ t: 'num', j }); }
  jugador(j, dt) { const e = j.ent.x > 0.5 ? 1 : j.ent.x < -0.5 ? -1 : 0; if (e !== j.ea) { j.ea = e; j.rep = 0.32; if (e) this.toca(j, e); } else if (e && (j.rep -= dt) < 0) { j.rep = 0.12; this.toca(j, e); } j.pts = j.num; }
  accion() { } get ptsDueno() { return true; }
  acabaYa() { return false; } valor(j) { return -Math.abs(j.pts - this.tot); }
  robot(j, dt, b) { j.ent.x = 0; if (this.T < this.TR - 2) return; if (b.o === undefined) { const s = (1 - this.h) * 3.4 + 0.45; b.o = lim(Math.round(this.tot + (Math.random() + Math.random() + Math.random() - 1.5) * 2 * s * 0.8), 0, 30); } if (this.T > b.t) { b.t = this.T + 0.14 + Math.random() * 0.12; if (j.num !== b.o) this.toca(j, Math.sign(b.o - j.num)); } }
}

// ───────── 9 · baile ─────────
export const BEAT = 0.5;
class Baile extends Mini {
  arma() { this.ptsDueno = true; this.choca = false; this.cae = false; const R = this.R; this.NT = []; let t = 2, u = -1; while (t < this.dur - 2) { let d; do d = Math.floor(R() * 4); while (d === u && R() < 0.7); u = d; this.NT.push({ t, d }); const f = t / this.dur; t += R() < f * 0.75 - 0.1 ? BEAT / 2 : R() < 0.55 ? BEAT : BEAT * (f > 0.5 ? 1 : 2); } this.J.forEach(j => { j.x = (j.i - 1.5) * 2.2; j.z = 0; j.ang = 0; j.hec = new Int8Array(this.NT.length); j.ra = 0; j.mr = 0; j.fl = -1; j.pd = 0; }); }
  mueve(j, dt) { j.tSt = Math.max(0, j.tSt - dt); if (!j.tSt) j.st = 0; }
  /** flecha 0 izquierda · 1 abajo · 2 arriba · 3 derecha */
  pulsa(j, d) {
    if (this.T < 0 || this.acabo) return; let m = -1, q = 0.21; this.NT.forEach((n, i) => { const e = Math.abs(n.t - this.T); if (!j.hec[i] && e < q) { q = e; m = i; } }); j.fl = d; j.st = 5 + d; j.tSt = 0.4; if (m < 0) { j.ra = 0; this.di({ t: 'nota', j, r: 0 }); return; }
    const ok = this.NT[m].d === d; j.hec[m] = ok ? q < 0.085 ? 3 : 2 : -1; if (ok) { j.ra++; j.mr = Math.max(j.mr, j.ra); j.pts += (q < 0.085 ? 3 : 2) + (j.ra >= 8 ? 1 : 0); } else j.ra = 0; this.di({ t: 'nota', j, r: ok ? q < 0.085 ? 2 : 1 : 0, k: m });
  }
  jugador(j) { this.NT.forEach((n, i) => { if (!j.hec[i] && this.T > n.t + 0.21) { j.hec[i] = -1; j.ra = 0; this.di({ t: 'nota', j, r: -1, k: i }); } }); }
  accion() { } acabaYa() { return false; } valor(j) { return j.pts; }
  robot(j, dt, b) { if (b.k === undefined) b.k = 0; const n = this.NT[b.k]; if (!n) return; if (b.kk !== b.k) { b.kk = b.k; const q = Math.random(); b.d = q < (1 - this.h) * 0.34 + 0.02 ? 9 : (Math.random() + Math.random() - 1) * (0.2 - this.h * 0.09); } if (b.d === 9) { if (this.T > n.t) b.k++; } else if (this.T > n.t + b.d) { this.pulsa(j, n.d); b.k++; } }
}

// ───────── 10 · inflar el globo ─────────
class Globo extends Mini {
  arma() { this.ptsDueno = true; this.choca = false; this.cae = false; this.J.forEach(j => { j.x = (j.i - 1.5) * 2.5; j.z = 1; j.ang = 0; j.cal = 0; j.blo = 0; }); }
  mueve(j, dt) { j.tSt = Math.max(0, j.tSt - dt); if (!j.tSt) j.st = 0; }
  accion(j) { if (j.blo > this.T || j.pts >= 100) return; j.pts = Math.min(100, j.pts + 1.3); j.cal += 0.135; j.st = 6; j.tSt = 0.13; this.di({ t: 'bombea', j }); if (j.cal >= 1) { j.blo = this.T + 1.7; j.st = 7; j.tSt = 1.7; this.di({ t: 'quema', j }); } if (j.pts >= 100) { j.tm = this.T; this.di({ t: 'revienta', j }); this.manda({ t: 'rev', i: j.i, T: +this.T.toFixed(2) }); } }
  jugador(j, dt) { j.cal = Math.max(0, j.cal - dt * (j.blo > this.T ? 0.6 : 0.88)); }
  suceso(m, puede) { if (m.t !== 'rev') return; const j = this.J[ent(m.i, 0, 3, -1)]; if (j && puede(j.i) && !this.mio(j) && !(j.tm > 0)) { j.pts = 100; j.tm = num(m.T, 0, 99, this.T); this.di({ t: 'revienta', j }); } }
  acabaYa() { const L = this.J.filter(j => j.tm > 0); return L.length >= 3 || L.length > 0 && this.T > Math.min(...L.map(j => j.tm)) + 4; } valor(j) { return j.tm > 0 ? 1000 - j.tm : j.pts; }
  robot(j, dt, b) { if (this.T > b.t) { b.t = this.T + (j.cal > 0.62 + Math.random() * 0.4 * (1.25 - this.h * 0.7) ? 0.42 : 0.125 + Math.random() * (0.13 - this.h * 0.08)); j.ent.a = true; } }
}

const CLASES = { barra: Barra, colores: Colores, hielo: Hielo, lluvia: Lluvia, bomba: Bomba, pinta: Pinta, estatua: Estatua, cuenta: Cuenta, baile: Baile, globo: Globo };
export const crearMini = o => new CLASES[o.id](o);
