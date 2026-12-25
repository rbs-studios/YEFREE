// Perihelio · física del vuelo: gravedad, aire, motores, calor, choques y paso del tiempo
import { V, Q, limita, mezcla, suave, TAU } from './base.js';
import { POR, aire, orientacion, velGiro, relativa, posRel, posAbs, absoluta, latlon, aLatLon } from './cuerpos.js';
import { propaga, elementos, tramos } from './orbita.js';
import { Nave, G0, fuerzaMotor, corta, separaGrupo } from './nave.js';

export const DIFS = {
  facil: { n: 'Fácil', isp: 2.5, calor: 0, tol: 2.2, qa: Infinity, desc: 'Motores muy eficientes, sin daño por calor y golpes suaves perdonados.' },
  normal: { n: 'Normal', isp: 1.5, calor: .55, tol: 1.3, qa: 2.2e5, desc: 'Motores algo mejores que los de verdad. El calor y los golpes sí rompen.' },
  real: { n: 'Realista', isp: 1, calor: 1, tol: 1, qa: 9e4, desc: 'Motores y combustible como los de hoy. Cada kilo cuenta.' }
};
const tri = (M, a, b, c) => M < .7 ? a : M < 1.1 ? mezcla(a, b, suave(.7, 1.1, M)) : M < 4 ? mezcla(b, c, suave(1.1, 4, M)) : c;
const CD = { ojiva: [.05, .24, .10], proa: [.06, .24, .11], capsula: [.32, .78, .62], domo: [.25, .7, .8], cono: [.2, .55, .42], plano: [.82, 1.35, 1.62], solido: [.1, .3, .16], escudo: [.95, 1.3, 1.45] };
const cdDe = p => CD[p.t.forma] || (p.t.forma === 'lunar' ? CD.domo : CD.plano);
const SB = 5.670374e-8;

// oleaje: subida del agua en metros y balanceo en radianes (igual para la física y para lo que se ve)
export const ola = t => .15 * Math.sin(t * .83) + .07 * Math.sin(t * 1.47 + 1.3), mece = t => [.045 * Math.sin(t * .71 + .4) + .02 * Math.sin(t * 1.31), .04 * Math.sin(t * .59 + 2) + .018 * Math.sin(t * 1.13 + 1)];
export class Mundo {
  constructor(dif = 'normal') { this.t = 0; this.dif = DIFS[dif]; this.difId = dif; this.naves = []; this.activa = null; this.oyentes = []; this.altura = () => 0; this.agua = () => false; this.trampas = {}; this.warp = 1; this.control = null; this.restosMax = 14; this.sacude = 0; }
  on(f) { this.oyentes.push(f); } emite(k, d = {}) { if (this.callado) return; for (const f of this.oyentes) f(k, d); }
  mete(n) { if (!this.naves.includes(n)) this.naves.push(n); return n; } quita(n) { this.naves = this.naves.filter(x => x !== n); if (this.activa === n) this.activa = null; }

  // ── estados ──
  aRiel(n) { n.estado = 'riel'; n.k = { r: n.r.slice(), v: n.v.slice(), t: this.t }; n.plan = null; this.prevé(n); }
  prevé(n) { n.tr = tramos(n.c, n.k.r, n.k.v, n.k.t, { max: 1 })[0]; }
  aVuelo(n) { n.estado = 'vuelo'; }
  sincroniza(n, t = this.t) { // estado exacto en el tiempo t según cómo esté guardada
    if (n.estado === 'riel') { if (n.k.t !== t || n.tS !== t) { const s = propaga(n.k.r, n.k.v, t - n.k.t, n.c.mu); n.r = s.p; n.v = s.v; n.tS = t; } }
    else if (n.estado === 'fija') { const q = orientacion(n.c, t), W = velGiro(n.c); n.r = Q.gira(q, n.fijo.p); n.v = V.cruz(W, n.r); n.q = Q.por(q, n.fijo.q); if (n.fijo.t != null) { const t0 = n.fijo.t, u = V.norma(n.r), a = mece(t), b = mece(t0), x = V.norma(V.cruz(n.c.ejeY || [0, 1, 0], u)), z = V.cruz(x, u); V.agrega(n.r, u, ola(t) - ola(t0)); n.q = Q.norma(Q.por(Q.por(Q.eje(x, a[0] - b[0]), Q.eje(z, a[1] - b[1])), n.q)); } }
    return n;
  }
  fija(n) { const q = orientacion(n.c, this.t); n.fijo = { p: Q.desgira(q, n.r), q: Q.por(Q.inv(q), n.q) }; n.estado = 'fija'; n.w = [0, 0, 0]; }
  suelta(n) { this.sincroniza(n); n.estado = 'vuelo'; n.w = Q.desgira(n.q, velGiro(n.c)); n.quieta = 0; }
  // altura sobre el nivel medio y sobre el suelo
  mide(n) { const c = n.c, R = V.largo(n.r), q = orientacion(c, this.t), f = Q.desgira(q, n.r), u = V.por(f, 1 / R), hs = this.altura(c, u), ag = this.agua(c, u) && hs <= .5; return { R, h: R - c.r, hs: ag ? Math.max(0, hs) : hs, sobre: R - c.r - (ag ? Math.max(0, hs) : hs), u, qc: q, agua: ag }; }

  // ── avance del tiempo ──
  avanza(dt) {
    const a = this.activa, t1 = this.t + dt; if (!a) { this.t = t1; this.revisaRieles(); return; }
    let guardia = 0; while (this.t < t1 - 1e-9 && guardia++ < 400) {
      const n = this.activa; if (!n) { this.t = t1; break; }
      const resta = t1 - this.t; if (this.control && this.control.antes) { this.control.antes(this, n); if (this.activa !== n) continue; }
      if (n.estado === 'fija') { if (this.quiereMoverse(n)) { this.suelta(n); continue; } const h = Math.min(resta, this.hayFisica(n) ? 1 / 60 : resta); this.cercanas(n, h); this.t += h; this.sistemas(n, h); continue; }
      if (this.puedeRiel(n)) {
        if (n.estado !== 'riel') this.aRiel(n); let h = resta; const T = n.tr; if (isFinite(T.t1) && T.t1 - this.t < h) h = Math.max(0, T.t1 - this.t);
        if (n.c.atm) { const te = this.entraAire(n); if (te - this.t < h) h = Math.max(1e-3, te - this.t); }
        if (T.fin === 'choque') { const te = this.cercaSuelo(n); if (te - this.t < h) h = Math.max(1e-3, te - this.t); }
        if (this.control && this.control.tope) h = Math.max(1e-4, Math.min(h, this.control.tope(this, n))); if (this.hayFisica(n)) h = Math.min(h, 1 / 60); this.cercanas(n, h); this.t += h; this.sincroniza(n); this.sistemas(n, h); this.giraLibre(n, h); if (isFinite(T.t1) && this.t >= T.t1 - 1e-6) this.cambiaCuerpo(n, T); if (this.debeVolar(n)) this.aVuelo(n); continue;
      }
      // integración paso a paso; en el vacío y sin tocar nada se puede ir más rápido
      if (n.estado === 'riel') { this.sincroniza(n); this.aVuelo(n); }
      const lejos = V.largo(n.r) - n.c.r > (n.c.atm ? n.c.atm.alto : 0) + 3000, h = Math.min(resta, lejos && this.warp > 4 ? Math.min(this.warp / 120, n.emp > 0 || n.gas ? .06 : .2) : n.toca || this.bajo(n) ? 1 / 120 : this.warp > 25 && (n.ac || 0) < .01 ? 1 / 30 : 1 / 60); this.cercanas(n, h); this.paso(n, h, n === this.activa); this.t += h; if (this.activa === n) this.revisaSOI(n);
    }
    this.revisaRieles(); if (this.activa && this.activa.estado === 'fija') this.sincroniza(this.activa); // el mundo giró debajo: la nave posada va con él
  }
  hayFisica(n) { return this.naves.some(m => m !== n && m.estado === 'vuelo'); }
  cercanas(n, h) { for (const m of this.naves.slice()) { if (m === n) continue; if (m.estado === 'vuelo') { if (m.resto) { m.vida = (m.vida || 0) + h; } if (h > .1) { if (this.enAire(m) || this.bajo(m)) { this.quita(m); continue; } this.aRiel(m); continue; } this.sincronizaA(m); this.paso(m, h, false); const d = m.c === n.c ? V.dist(m.r, n.r) : Infinity; if (m.resto && (d > 60000 || m.vida > 600)) { this.quita(m); continue; } if (d > 40000 || (!this.enAire(m) && !this.bajo(m) && !m.gas && m.vida > 8)) { if (this.enAire(m)) this.quita(m); else this.aRiel(m); } } } const R = this.naves.filter(m => m.resto); if (R.length > this.restosMax) this.quita(R[0]); }
  sincronizaA(m) { } enAire(n) { return n.c.atm && V.largo(n.r) - n.c.r < n.c.atm.alto; }
  bajo(n) { const h = V.largo(n.r) - n.c.r; if (h > 26000 + n.radio) return false; if (n._hs == null || (n._k = (n._k || 0) + 1) % 6 === 0) { const m = this.mide(n); n._hs = m.hs; } return h - n._hs < n.radio + 25 + Math.abs(V.punto(n.v, n.r) / V.largo(n.r)) * .2; }
  quiereMoverse(n) { return (n.gas > 0 && n.motores.some(m => m.act && n.tieneComb(m))) || n.motores.some(m => m.act && m.t.sol && m.comb > 0) || n.empuja > 0 || (n.ruedas.length && (n.mueve[2] || n.mando[0] || n.mando[1] || n.mando[2])) || (n.astro && (n.mueve[0] || n.mueve[1] || n.mueve[2])); }
  debeVolar(n) { return this.enAire(n) || this.bajo(n); }
  puedeRiel(n) { if (n.estado === 'riel' && !n.motores.some(m => m.act && m.emp > 0) && !this.quiereMoverse(n) && !this.traslada(n)) return !this.debeVolar(n); return !this.quiereMoverse(n) && !this.traslada(n) && !n.motores.some(m => m.act && m.emp > .001) && !this.enAire(n) && !this.bajo(n) && !n.toca; }
  traslada(n) { return n.rcs && (n.mueve[0] || n.mueve[1] || n.mueve[2]); }
  entraAire(n) { const o = n.tr.o, R = n.c.r + n.c.atm.alto; if (o.rp >= R) return Infinity; if (n._ta && n._tk === n.k) return n._ta < this.t ? Infinity : n._ta; const nu = Math.acos(limita((o.p / R - 1) / Math.max(o.e, 1e-9), -1, 1)); let q = tiempo(o, -nu) - tiempo(o, o.nu); if (o.e < 1) { q %= o.T; if (q < 0) q += o.T; } else if (q < 0) q = Infinity; n._tk = n.k; n._ta = n.k.t + q; return n._ta; }
  cercaSuelo(n) { return n.tr.t1 - Math.min(60, 22000 / Math.max(50, Math.sqrt(2 * n.c.mu / n.c.r))); }
  cambiaCuerpo(n, T) { const de = n.c; if (T.fin === 'sale') { const q = relativa(de, this.t); n.r = V.mas(n.r, q.p); n.v = V.mas(n.v, q.v); n.c = de.padre; } else if (T.fin === 'entra') { const q = relativa(T.hijo, this.t); n.r = V.menos(n.r, q.p); n.v = V.menos(n.v, q.v); n.c = T.hijo; } else return; this.aRiel(n); if (n === this.activa) this.emite('cuerpo', { nave: n, de, a: n.c }); }
  revisaSOI(n) { const R = V.largo(n.r); if (R > n.c.soi && n.c.padre) return this.cambiaCuerpo(n, { fin: 'sale' }); for (const m of n.c.hijos) { const p = posRel(m, this.t); if (V.dist(p, n.r) < m.soi * .999) { const e = n.estado; this.cambiaCuerpo(n, { fin: 'entra', hijo: m }); if (e === 'vuelo') n.estado = 'vuelo'; return; } } }
  revisaRieles() { for (const n of this.naves) if (n !== this.activa && n.estado === 'riel') { let g = 0; while (n.tr && isFinite(n.tr.t1) && this.t >= n.tr.t1 && g++ < 6) { if (n.tr.fin === 'choque') { if (n.resto) this.quita(n); break; } const t = this.t, tr = n.tr; const s = propaga(n.k.r, n.k.v, tr.t1 - n.k.t, n.c.mu); n.r = s.p; n.v = s.v; this.t = tr.t1; this.cambiaCuerpo(n, tr); this.t = t; } } }
  giraLibre(n, h) { // orientación en órbita
    if (h > .25) { const d = this.control && this.control.rumbo && this.control.rumbo(this, n); if (d) { const y = Q.gira(n.q, [0, 1, 0]); n.q = Q.norma(Q.por(Q.entre(y, d), n.q)); } n.w = [0, 0, 0]; return; }
    this.calculaPar(n, 0); const tau = this.control ? this.control.par(this, n, h) : [0, 0, 0]; this.gastaGiro(n, tau, h); this.integraGiro(n, tau, h);
  }
  gastaGiro(n, tau, h) { n.uso = [0, 0, 0]; if (n.rcs && n.mono > 0) { const p = n.pr, u = Math.max(Math.abs(tau[0]) - p.r[0] - p.g[0] - p.al[0], Math.abs(tau[1]) - p.r[1] - p.g[1] - p.al[1], Math.abs(tau[2]) - p.r[2] - p.g[2] - p.al[2]); if (u > 0) this.gastaMono(n, u / Math.max(n.radio, 1) / (240 * G0) * h * .5); n.uso = [tau[0] / Math.max(1, n.pr.t[0]), tau[1] / Math.max(1, n.pr.t[1]), tau[2] / Math.max(1, n.pr.t[2])]; } }
  gastaMono(n, kg) { if (this.trampas.comb) return; let r = kg; for (const p of n.partes) if (p.mono > 0) { const g = Math.min(p.mono, r); p.mono -= g; r -= g; if (r <= 0) break; } n.mono = Math.max(0, n.mono - kg); }
  integraGiro(n, tau, h) { const w = n.w, I = n.I, gx = w[1] * w[2] * (I[2] - I[1]), gy = w[2] * w[0] * (I[0] - I[2]), gz = w[0] * w[1] * (I[1] - I[0]); w[0] += (tau[0] - gx) / I[0] * h; w[1] += (tau[1] - gy) / I[1] * h; w[2] += (tau[2] - gz) / I[2] * h; const W = V.largo(w); if (W > 12) { const k = 12 / W; w[0] *= k; w[1] *= k; w[2] *= k; } if (W > 1e-9) n.q = Q.norma(Q.por(n.q, Q.eje(V.por(w, 1 / W), W * h))); }

  // pares disponibles: giroscopios, toberas, gas y aletas
  calculaPar(n, pa, qd = 0, uL = null) {
    const con = n.trip > 0 || n.mandos.length > 0, r = con ? n.rgira * (n.ener > 0 || !n.enerMax ? 1 : .15) : 0, g = [0, 0, 0], com = n.com; let fg = 0; const gas = n.rcs && n.mono > 0;
    for (const m of n.motores) if (m.emp > 0 && m.t.motor.gim) { const F = m.emp * m.Fv, s = Math.sin(m.t.motor.gim * Math.PI / 180) * F, y = Math.abs(m.p[1] - m.l * .3 - com[1]), rr = Math.hypot(m.p[0] - com[0], m.p[2] - com[2]) + (m.t.motor.n > 1 ? m.d * .28 : 0); g[0] += s * y; g[2] += s * y; g[1] += s * rr; }
    if (gas) for (const p of n.partes) { const f = p.t.rcs || p.t.rcsf; if (!f) continue; const y = Math.abs(p.p[1] - com[1]), rr = Math.max(p.d * .4, Math.hypot(p.p[0] - com[0], p.p[2] - com[2])); fg += f; g[0] += f * Math.max(y, rr); g[2] += f * Math.max(y, rr); g[1] += f * rr; }
    let al = [0, 0, 0]; if (qd > 40) for (const p of n.mandos) if (p.t.flap) { al[0] += qd * p.t.flap; al[2] += qd * p.t.flap; al[1] += qd * p.t.flap * .15; } if (qd > 40) for (const p of n.aletas) { const mov = p.t.aleta ? p.t.aleta.mov : p.des > .5 ? 18 : 0; if (!mov) continue; const S = (p.t.aleta || p.t.rejilla).S * p.esc * p.esc, f = qd * S * 1.6 * .3 * (p.t.rejilla ? 1.2 : 1), y = Math.abs(p.p[1] - com[1]), rr = Math.hypot(p.p[0] - com[0], p.p[2] - com[2]); al[0] += f * y * .5; al[2] += f * y * .5; al[1] += f * rr; }
    const k = con ? (this.dif.isp > 1 ? .032 : .014) * (r > 0 ? 1 : 0) : 0, rx = Math.max(r, n.I[0] * k), ry = Math.max(r * .6, n.I[1] * k * 1.5), rz = Math.max(r, n.I[2] * k); // los giroscopios se ajustan al tamaño para que ninguna nave tarde minutos en girar
    n.pr = { r: [rx, ry, rz], g, al, t: [rx + g[0] + al[0], ry + g[1] + al[1], rz + g[2] + al[2]], gas: fg }; return n.pr.t;
  }

  // ── un paso completo ──
  paso(n, h, mia) {
    const c = n.c, r = n.r, R = V.largo(r), up = V.por(r, 1 / R), alt = R - c.r, A = aire(c, alt), W = velGiro(c), mu = c.mu, T = this.t; n.aire = A;
    // motores
    let Fl = [0, 0, 0], Ml = [0, 0, 0], emp = 0; const com = n.com, mult = this.dif.isp; const sinComb = this.trampas.comb && mia;
    for (const m of n.motores) {
      const e = m.t.motor, hay = m.act && (sinComb || n.tieneComb(m)); let obj = 0; if (hay) { if (e.tipo === 'sol') obj = m.comb > m.comb0 * .06 || sinComb ? 1 : Math.max(.12, m.comb / (m.comb0 * .06)); else { const g = n.gas * m.lim; obj = g <= .001 ? 0 : Math.max(e.min, g); } if (e.ener && n.ener <= 0) obj *= .02; }
      const k = e.arr || .5; if (hay && obj > 0 && m.emp < .01 && !m.enc) { m.enc = true; this.emite('enciende', { nave: n, m }); } if (!obj && m.enc && m.emp < .05) { m.enc = false; this.emite('apaga', { nave: n, m }); } m.emp = hay || m.emp > .01 ? m.emp + limita(obj - m.emp, -h / Math.min(k, .35), h / k) : 0; if (!hay && m.emp < .02) m.emp = 0; if (!hay) m.emp = Math.max(0, m.emp - h * 5);
      m.Fv = fuerzaMotor(m, A.p); m.gi = [0, 0]; if (m.emp > 0) { const kg = e.F * m.emp / (e.isp * G0 * mult) * h; if (!sinComb) { const s = n.gasta(m, kg); if (s < .999) { if (s < .01) { m.emp *= .5; if (m.act && !m.seco) { m.seco = true; this.emite('seco', { nave: n, m }); } } } } if (e.ener) n.ener = Math.max(0, n.ener - e.ener * m.emp * h); emp += m.emp * m.Fv; }
    }
    n.emp = emp; if (emp > 0 || n._pesa) { n.pesa(); if (n.dcom) { const d = Q.gira(n.q, n.dcom); r[0] += d[0]; r[1] += d[1]; r[2] += d[2]; } n._pesa = false; }
    // aire relativo (el aire gira con el planeta)
    const va = V.menos(n.v, V.cruz(W, r)); if (A.d > 0 && this.viento) V.agrega(va, this.viento(c, alt, up, T), -1); const sp = V.largo(va), qd = .5 * A.d * sp * sp, uL = Q.desgira(n.q, va), mach = sp / A.s; n.qd = qd; n.mach = A.d > 0 ? mach : 0; n.vAire = sp;
    this.calculaPar(n, A.p, qd, uL);
    const tau = n.muerta ? [0, 0, 0] : this.control ? this.control.par(this, n, h, mia) : [0, 0, 0]; const av = n.pr.t; for (let i = 0; i < 3; i++) tau[i] = limita(tau[i], -av[i] - n.pr.gas * n.radio * 0, av[i]); this.gastaGiro(n, tau, h);
    // reparte: aletas y giroscopios suman par; las toberas además empujan de lado
    if (emp > 0) {
      const kx = n.pr.g[0] > 0 ? limita(tau[0] / av[0], -1, 1) : 0, kz = n.pr.g[2] > 0 ? limita(tau[2] / av[2], -1, 1) : 0, ky = n.pr.g[1] > 0 ? limita(tau[1] / av[1], -1, 1) : 0;
      for (const m of n.motores) if (m.emp > 0) {
        const F = m.emp * m.Fv, g = Math.sin((m.t.motor.gim || 0) * Math.PI / 180), ye = m.p[1] - com[1], s = ye < 0 ? -1 : 1, ax = m.p[0] - com[0], az = m.p[2] - com[2], rr = Math.hypot(ax, az); let gx = -kz * g * s, gz = kx * g * s; if (rr > .3) { gx += ky * g * az / rr * .7; gz -= ky * g * ax / rr * .7; } const l = Math.hypot(gx, gz); if (l > g && l > 0) { gx *= g / l; gz *= g / l; } m.gi = [gx, gz]; // desvío de la tobera (para el dibujo)
        const e = m.e, a = V.menos(m.p, com), f = [e[0] * F, e[1] * F, e[2] * F]; Fl[0] += f[0] + gx * F; Fl[1] += f[1]; Fl[2] += f[2] + gz * F; Ml[0] += a[1] * f[2] - a[2] * f[1]; Ml[1] += a[2] * f[0] - a[0] * f[2]; Ml[2] += a[0] * f[1] - a[1] * f[0];
      }
    }
    if (n.rcs && n.mono > 0 && n.pr.gas > 0 && (n.mueve[0] || n.mueve[1] || n.mueve[2])) { const f = n.pr.gas * .8; Fl[0] += n.mueve[0] * f; Fl[1] += n.mueve[1] * f; Fl[2] += n.mueve[2] * f; this.gastaMono(n, f / (240 * G0) * h * V.largo(n.mueve)); }
    V.agrega(Ml, tau);
    if (n.astro && this.mueveAstro) this.mueveAstro(n, h, Fl, Ml, up, A);
    if (qd > .02) this.fuerzasAire(n, A, uL, sp, qd, mach, Fl, Ml, tau, h, alt);
    // gravedad en dos mitades para conservar la órbita
    const g0 = -mu / (R * R * R), Fw = Q.gira(n.q, Fl), im = 1 / n.masa; let ax = Fw[0] * im, ay = Fw[1] * im, az = Fw[2] * im; const am = Math.hypot(ax, ay, az); if (emp > 0 && mia && this.control && this.control.descuenta && !(qd > 200)) this.control.descuenta(n, [ax * h, ay * h, az * h]);
    n.v[0] += (ax + g0 * r[0] * .5) * h; n.v[1] += (ay + g0 * r[1] * .5) * h; n.v[2] += (az + g0 * r[2] * .5) * h;
    const con = this.contactos(n, h, mia, Ml); n.v[0] += con[0] * h * im; n.v[1] += con[1] * h * im; n.v[2] += con[2] * h * im; n.ac = V.largo([ax + con[0] * im, ay + con[1] * im, az + con[2] * im]) / G0; if (!n.toca) n.max.g = Math.max(n.max.g, n.ac < 60 ? n.ac : 0);
    r[0] += n.v[0] * h; r[1] += n.v[1] * h; r[2] += n.v[2] * h; const R2 = V.largo(r), g1 = -mu / (R2 * R2 * R2); n.v[0] += g1 * r[0] * .5 * h; n.v[1] += g1 * r[1] * .5 * h; n.v[2] += g1 * r[2] * .5 * h;
    this.integraGiro(n, Ml, h); this.sistemas(n, h);
    // calor diez veces por segundo
    n._c = (n._c || 0) + h; if (n._c >= .1) { this.calor(n, A, uL, sp, mach, n._c); n._c = 0; if (this.dif.qa < Infinity && qd > 3000 && !n.astro) { const al = Math.acos(limita(Math.abs(uL[1]) / Math.max(sp, 1e-6), 0, 1)), L = (n.y1 - n.y0) / Math.max(n.dmax, .5); if (qd * al > this.dif.qa * (L > 6 ? 1 : 2.5) && !n.muerta) { n._est = (n._est || 0) + .1; if (n._est > .35) this.quiebra(n); } else n._est = 0; } }
    if (!isFinite(n.r[0] + n.v[0] + n.q[0] + n.w[0])) { n.v = V.cruz(W, up); n.w = [0, 0, 0]; n.q = [0, 0, 0, 1]; if (!isFinite(n.r[0])) n.r = V.por(up, c.r + 1e4); }
  }
  quiebra(n) { // se dobla y se parte por la mitad
    const L = n.partes.filter(p => p.padre >= 0 && p.como === 'aba' && !p.oculto); if (!L.length) return; const cy = (n.y0 + n.y1) / 2, p = L.sort((a, b) => Math.abs(a.p[1] - cy) - Math.abs(b.p[1] - cy))[0]; n._est = 0; const o = corta(n, p.i); if (!o) return; o.resto = true; o.vida = 0; this.mete(o); this.emite('quiebra', { nave: n, otra: o }); this.explota(n, Q.gira(n.q, V.menos(p.p, n.com)), 3, n.v);
  }

  fuerzasAire(n, A, u, sp, qd, mach, Fl, Ml, tau, h, alt) {
    const com = n.com, w = n.w, rho = A.d, cdl = mach < .8 ? 1.05 : 1.45, av = n.pr.t; const F = (f, a) => { Fl[0] += f[0]; Fl[1] += f[1]; Fl[2] += f[2]; Ml[0] += a[1] * f[2] - a[2] * f[1]; Ml[1] += a[2] * f[0] - a[0] * f[2]; Ml[2] += a[0] * f[1] - a[1] * f[0]; };
    for (const p of n.partes) {
      if (p.oculto) continue; const a = [p.p[0] - com[0], p.p[1] - com[1], p.p[2] - com[2]], ux = u[0] + w[1] * a[2] - w[2] * a[1], uy = u[1] + w[2] * a[0] - w[0] * a[2], uz = u[2] + w[0] * a[1] - w[1] * a[0], e = p.e, t = p.t;
      if (t.aleta) { // placa: fuerza perpendicular a su cara
        const S = t.aleta.S * p.esc * p.esc, z = Q.gira(p.q, [0, 0, 1]); let vn = ux * z[0] + uy * z[1] + uz * z[2]; const s2 = ux * ux + uy * uy + uz * uz, s = Math.sqrt(s2); if (s < 1) continue; let sa = vn / s; if (t.aleta.mov) { const mz = a[1] * z[2] - a[2] * z[1], my = a[2] * z[0] - a[0] * z[2], mx = a[0] * z[1] - a[1] * z[0], ml = Math.hypot(mx, my, mz) || 1; const ord = -(tau[0] / Math.max(av[0], 1) * mz + tau[1] / Math.max(av[1], 1) * my + tau[2] / Math.max(av[2], 1) * mx) / ml; p.giro = limita(ord, -1, 1) * t.aleta.mov * Math.PI / 180; sa = limita(sa + Math.sin(p.giro) * Math.sign(uy || 1), -1, 1); }
        const ca = Math.sqrt(Math.max(0, 1 - sa * sa)), cna = mach < .85 ? 2.7 : mach < 1.2 ? 3.1 : Math.min(3.1, 4 / Math.sqrt(mach * mach - 1)), cn = cna * sa * ca + 1.3 * sa * Math.abs(sa), q = .5 * rho * s2 * S, cd = .012 + (mach > .9 ? .02 : 0); F([-z[0] * cn * q - ux / s * cd * q, -z[1] * cn * q - uy / s * cd * q, -z[2] * cn * q - uz / s * cd * q], a); continue;
      }
      if (t.rejilla) { if (p.des < .1) continue; const S = t.rejilla.S * p.des, s = Math.hypot(ux, uy, uz), q = .5 * rho * s; const kx = limita(-(tau[2] / Math.max(av[2], 1)) * Math.sign(a[1]) || 0, -1, 1), kz = limita((tau[0] / Math.max(av[0], 1)) * Math.sign(a[1]) || 0, -1, 1); p.giro = kx * .3; F([-ux * q * S * 2.2 + kx * q * s * S * .5, -uy * q * S * .55, -uz * q * S * 2.2 + kz * q * s * S * .5], a); continue; }
      if (t.para && p.des > 0) { // paracaídas: tira hacia atrás
        const s = Math.hypot(ux, uy, uz), cda = t.para.cda * p.esc * p.esc * (p.des < 1 ? .035 * Math.min(1, p.des * 2.5) : .035 + .965 * p.desQ), f = Math.min(.5 * rho * s * cda, n.masa * .8 / h, n.masa * 42 / Math.max(s, 1) / n.paras.length); p.tens = f * s; F([-ux * f, -uy * f, -uz * f], [a[0], a[1] + (p.como === 'lad' ? limita((n.y1 - n.com[1] - a[1]) * .8, .6, 4) : .6), a[2]]); } /* las cuerdas de los laterales se juntan más arriba: si no, la cabina colgaría de cabeza */
      if (p.como === 'lad' && t.lado) { const s = Math.hypot(ux, uy, uz); let cda = .5 * p.d * p.l; if (t.panel) cda += t.panel.S * p.des * .9; if (t.pata) cda += p.des * t.pata.largo * .25; const f = .5 * rho * s * cda; F([-ux * f, -uy * f, -uz * f], a); if (t.panel && p.des > .3 && qd > 900 && !this.trampas.dano) this.rompe(n, p, 'viento'); continue; }
      // cuerpos alargados: resistencia de frente, sustentación de la punta y arrastre de costado
      const un = ux * e[0] + uy * e[1] + uz * e[2], lx = ux - un * e[0], ly = uy - un * e[1], lz = uz - un * e[2], ul = Math.hypot(lx, ly, lz), L = p.l, aa = Math.abs(un); let Ar = p.Aarr, Ab = p.Aaba, D = Math.max(p.d, p.dt), Lh = L; const co = Math.PI / 4 * (p.d * p.d - p.dt * p.dt); let cf = cdDe(p), yF = L / 2;
      if (p.cofia) { const k = p.cof; Ar = Math.PI * k.r * k.r; cf = CD.ojiva; D = k.r * 2; Lh = k.h; yF = k.h * .75; }
      let Af, cd, ya, An; if (un > 0) { const cs = tri(mach, cf[0], cf[1], cf[2]), cp = tri(mach, .82, 1.35, 1.62); Af = p.cofia ? Ar : 0; if (p.cofia) cd = cs * Ar; else { const cono = co > .01, punta = p.dt < p.d * .6 || p.t.forma === 'ojiva' || p.t.forma === 'domo'; cd = punta ? cs * (Ar + Math.max(0, co)) : cp * Ar + (cono ? tri(mach, .2, .55, .42) * co : 0); } cd += (emp0(n) ? .02 : tri(mach, .12, .2, .06)) * Ab; ya = yF; An = p.cofia ? Ar : Ar * .8 + Math.max(0, co); }
      else { const escudo = p.t.forma === 'capsula' || p.t.forma === 'escudo', cb = escudo ? tri(mach, .95, 1.3, 1.45) : tri(mach, .85, 1.35, 1.6); cd = cb * Ab + tri(mach, .12, .2, .06) * Ar + (co < 0 ? tri(mach, .3, .6, .5) * -co : 0); if (escudo && Ab > .1) { const f = .5 * rho * sp * cd; const k = [a[0] + e[0] * (p.d * .62 - L / 2), a[1] + e[1] * (p.d * .62 - L / 2), a[2] + e[2] * (p.d * .62 - L / 2)]; F([-ux * f, -uy * f, -uz * f], k); continue; } ya = -L / 2; An = Ab * .8; }
      const fa = -.5 * rho * un * aa * cd - .0022 * .5 * rho * un * aa * Math.PI * D * Lh, ft = -rho * aa * An, fc = -.5 * rho * ul * cdl * D * Lh * .82, m1 = [a[0] + e[0] * ya, a[1] + e[1] * ya, a[2] + e[2] * ya]; F([fa * e[0] + ft * lx, fa * e[1] + ft * ly, fa * e[2] + ft * lz], m1); const yc = p.cofia ? Lh / 2 : 0; F([fc * lx, fc * ly, fc * lz], [a[0] + e[0] * yc, a[1] + e[1] * yc, a[2] + e[2] * yc]);
    }
  }

  calor(n, A, uL, sp, mach, h) {
    const k = this.dif.calor * (this.trampas.dano && n === this.activa ? 0 : 1); let top = 0; const kg = n.c.atm && n.c.atm.gas ? .55e-4 : 1.74e-4, fm = suave(2.2, 4.4, mach), hay = A.d > 0 && fm > 0 && sp > 600; const qs = hay ? kg * Math.sqrt(A.d / Math.max(.4, n.dmax * .6)) * sp * sp * sp * fm : 0; n.flujo = qs; const d = sp > 1 ? V.por(uL, 1 / sp) : [0, 1, 0];
    if (qs > 500) { // qué piezas van delante y cuáles quedan a la sombra
      const P = n.partes; for (const p of P) { let s = 1; if (p.oculto) s = 0; else { const ss = V.punto(p.p, d); for (const q of P) { if (q === p || q.oculto) continue; const sq = V.punto(q.p, d); if (sq < ss + .15) continue; const dx = q.p[0] - p.p[0] - d[0] * (sq - ss), dy = q.p[1] - p.p[1] - d[1] * (sq - ss), dz = q.p[2] - p.p[2] - d[2] * (sq - ss), rl = Math.hypot(dx, dy, dz), ay = Math.abs(V.punto(q.e, d)), Rq = q.d / 2 * ay + Math.min(q.d, q.l) / 2 * (1 - ay), Rp = Math.min(p.d, p.l) * .35; if (rl + Rp < Rq * 1.05) { s = Math.min(s, .04); break; } else if (rl < Rq) s = Math.min(s, .35); } } p.som = s; }
    }
    for (const p of n.partes) {
      const c = V.punto(p.e, d), ab = Math.abs(c), sn = Math.sqrt(Math.max(0, 1 - c * c)); let f = 0; if (qs > 0) { const fr = c > 0 ? (p.Aarr > .05 || p.dt < p.d ? (p.t.forma === 'ojiva' || p.t.forma === 'proa' ? .5 : 1) : 0) : (p.Aaba > .05 ? 1 : 0); f = (p.t.lado ? .7 : Math.max(fr * ab, sn * sn * .55 + .03)) * (p.som ?? 1); if (p.cofia) f = .35; }
      let q = qs * f * k, lim = p.t.tmax; const teja = (p.t.id === 'harpia' || p.los || ((p.t.motor || (p.t.pata && p.des < .5)) && n.partes[p.padre]?.los)) && sn > .4, escudo = p.abl > 0 && (p.t.id === 'harpia' ? sn > .45 : c < -.35); if (escudo && q > 2e4) { const S = p.t.id === 'harpia' ? p.d * p.l * .75 : Math.PI / 4 * p.d * p.d, g = Math.max(0, q - 1.2e5) * S / 2.6e7 * h; p.abl = Math.max(0, p.abl - g); lim = p.t.tb; }
      else if (teja) lim = 2080; const T = p.T, eq = SB * .85 * (T * T * T * T - 7e9), C = escudo ? 7000 : 13000; let nT = T + (q - eq) / C * h; const Te = Math.pow(q / (SB * .85) + 7e9, .25); if ((nT - Te) * (T - Te) < 0) nT = Te; p.T = Math.max(3, nT); const fr = p.T / lim; p.cal = fr; if (fr > top) top = fr; if (fr > 1 && !p.oculto) { p.sobre = (p.sobre || 0) + h; if (p.sobre > .6) { this.rompe(n, p, 'calor'); return; } } else p.sobre = 0;
    }
    n.calorMax = top;
  }

  // ── suelo y agua ──
  puntos(p) { // puntos de contacto en el marco de la pieza
    if (p._pt && p._ptd === (p.des > .5)) return p._pt; const L = [], t = p.t; p._ptd = p.des > .5;
    if (t.pata) { if (p.des > .5) { const e = t.pata; L.push([e.abre * p.esc, -Math.sqrt(e.largo * e.largo - e.abre * e.abre) * p.esc, 0, 1]); } else L.push([.1, -p.l / 2, 0, 0]); }
    else if (t.rueda) L.push([.2, -t.rueda.r, 0, 2]); else if (t.lado && !t.motor) L.push([p.d, -p.l / 2, 0, 0], [p.d, p.l / 2, 0, 0]);
    else { const rb = t.motor && !t.sol ? (t.motor.n > 1 ? p.d * .46 : t.motor.rb) : p.d / 2, N = p.d > 2 ? 8 : 6; for (let i = 0; i < N; i++) { const a = i / N * TAU; L.push([Math.cos(a) * rb, -p.l / 2, Math.sin(a) * rb, 0], [Math.cos(a) * p.dt / 2, p.l / 2, Math.sin(a) * p.dt / 2, 0]); } }
    return p._pt = L;
  }
  contactos(n, h, mia, Ml) {
    const F = [0, 0, 0], c = n.c, R = V.largo(n.r); n.toca = 0; if (c.atm && c.atm.gas) { if (R - c.r < -60000) this.aplasta(n); return F; } if (R - c.r > 24000 + n.radio) { n.sobre = R - c.r; return F; } const qc = orientacion(c, this.t), f0 = Q.desgira(qc, n.r), u0 = V.por(f0, 1 / R), h0 = this.altura(c, u0), ag = this.agua(c, u0), sob = R - c.r - h0; n.sobre = sob; if (sob > n.radio * 1.15 + 6) return F; if (R < c.r + h0 - 400 - n.radio) { n.r = V.por(n.r, (c.r + h0 + n.radio) / R); }
    // plano local del suelo a partir de tres muestras
    const W = velGiro(c), qr = Q.por(Q.inv(qc), n.q); let N = 0, peor = null, aguaT = 0; const w = n.w, kT = this.dif.tol, mT = n.masa, puntos = [];
    for (const p of n.partes) {
      const L = this.puntos(p), pr = p.p, base = [pr[0] - n.com[0], pr[1] - n.com[1], pr[2] - n.com[2]]; const cf = V.mas(f0, Q.gira(qr, base)), rc = V.largo(cf); if (rc - c.r - h0 > Math.max(p.l, p.d) + (p.t.pata ? p.t.pata.largo : 0) + 5 + Math.abs(sob) * .3) continue;
      if (ag && h0 <= .5) { // flota: empuje hacia arriba según lo hundido
        const pro = c.r + ola(this.t) - rc + Math.min(p.d, p.l) * .5, al = Math.max(.3, Math.min(p.d, p.l)), s = limita(pro / al, 0, 1), dt = p.dt || p.d; if (s > 0) { if (p.t.forma === 'capsula') V.agrega(base, p.e, p.l * .4); /* la cabina flota derecha, con el escudo abajo */ const vol = p.t.lado ? .02 : Math.PI / 12 * (p.d * p.d + p.d * dt + dt * dt) * p.l * (p.t.motor && !p.t.sol ? .15 : .9), up = V.por(n.r, 1 / R), a = Q.gira(n.q, base), vp = V.mas(n.v, V.cruz(Q.gira(n.q, w), a)), vr = V.menos(vp, V.cruz(W, V.mas(n.r, a))), sv = V.largo(vr); if (sv > p.t.tol * 1.9 * kT && s < .9 && !this.trampas.dano) { puntos.push([p, sv]); }
          const g = c.g, B = 1025 * vol * s * g, D = Math.min(.5 * 1025 * sv * Math.max(p.d * p.l, .3) * .7 * s, mT * .5 / h / Math.max(1, n.partes.length * .25)), f = [up[0] * B - vr[0] * D, up[1] * B - vr[1] * D, up[2] * B - vr[2] * D]; V.agrega(F, f); const fl = Q.desgira(n.q, f), tl = V.cruz(base, fl); V.agrega(Ml, tl); const am = Math.min(n.I[0], n.I[2]) * .9 * s; Ml[0] -= w[0] * am; Ml[1] -= w[1] * n.I[1] * .5 * s; Ml[2] -= w[2] * am; aguaT += s; } continue;
      }
      for (const k of L) {
        const q = Q.gira(p.q, k), a = [base[0] + q[0], base[1] + q[1], base[2] + q[2]], pf = V.mas(f0, Q.gira(qr, a)), rp = V.largo(pf), u = [pf[0] / rp, pf[1] / rp, pf[2] / rp], hs = this.altura(c, u), pen = c.r + hs - rp; if (pen <= 0) continue; puntos.push([p, 0, k, a, u, pen]); N++;
      }
    }
    if (aguaT) { n.toca = 1; n.agua = true; const v = V.largo(V.menos(n.v, V.cruz(W, n.r))); if (!(n.mojada > this.t - 6)) this.emite('chapuzon', { nave: n, v }); n.mojada = this.t; this.sueltaParas(n); if (v < .8 && V.largo(w) < .16) { n.quieta = (n.quieta || 0) + h; if (n.quieta > 3) this.posa(n, true); } else n.quieta = 0; for (const [p, s] of puntos) if (s && n.partes.includes(p)) { this.rompe(n, p, 'golpe', s); break; } return F; }
    n.agua = false; if (!N) { n.quieta = 0; if (n.ancla && this.t - n.ancla < 5 && !this.quiereMoverse(n)) V.agrega(F, Q.gira(qc, u0), -mT * .12); return F; } n.toca = N; this.sueltaParas(n); const nor = this.normal(c, u0), nw = Q.gira(qc, nor), wI = Q.gira(n.q, w), g = c.g, kk = mT * Math.max(g, 1.2), M = Math.max(1, Math.min(N, 6)); let vmax = 0;
    for (const [p, , k, a, u, pen] of puntos) {
      const aw = Q.gira(n.q, a), vp = V.menos(V.mas(n.v, V.cruz(wI, aw)), V.cruz(W, V.mas(n.r, aw))), vn = V.punto(vp, nw), pata = k[3] === 1, rueda = k[3] === 2; vmax = Math.max(vmax, -vn);
      const tol = p.t.tol * kT * (pata ? 1.15 : 1); if (-vn > tol && !this.trampas.dano) { if (!peor || -vn / tol > peor[1]) peor = [p, -vn / tol, -vn]; }
      const nl = Q.desgira(n.q, nw), ef = d => { const c = V.cruz(a, d), I = n.I; return 1 / (1 / mT + c[0] * c[0] / I[0] + c[1] * c[1] / I[1] + c[2] * c[2] / I[2]); }; const meN = ef(nl) / N; // masa que de verdad siente este punto (cuenta el giro)
      const flex = pata ? .32 * Math.min(1, p.t.pata.largo / 4) : rueda ? .1 : .035, K = Math.min(kk / (flex * M), meN * .35 / (h * h)), cc = Math.min(2 * .65 * Math.sqrt(K * mT / M), meN * .8 / h); let fn = K * pen - cc * vn; if (fn < 0) fn = 0; fn = Math.min(fn, mT * 60 * G0 / M + kk * 2); if (pata) p.comp = limita(pen / .5, 0, 1);
      let vt = [vp[0] - nw[0] * vn, vp[1] - nw[1] * vn, vp[2] - nw[2] * vn], f; if (rueda) { // la rueda corre a lo largo de su eje de avance
        const ad = Q.gira(n.q, Q.gira(p.q, [0, 0, 1])), dir = V.norma(V.menos(ad, V.por(nw, V.punto(ad, nw)))), sg = Math.sign(p.x[0] * 0 + 1), lat = V.cruz(nw, dir), vl = V.punto(vt, lat), vd = V.punto(vt, dir); const giro = Math.sign(V.punto(Q.gira(p.q, [0, 0, 1]), [0, 0, 1])) || 1, ord = (n.mueve[2] + n.mando[1] * 0) * giro, par = p.t.rueda.par / p.t.rueda.r * ord * (n.ener > 0 ? 1 : 0) * (Math.abs(vd) < 22 ? 1 : 0), fl = limita(-vl * mT * 4 / N, -fn * .9, fn * .9), fr = limita(-vd * (n.freno ? mT * 3 / N : mT * .02), -fn * .8, fn * .8); f = V.mas(V.por(nw, fn), V.mas(V.por(lat, fl), V.por(dir, fr + par))); p.rueda = (p.rueda || 0) + vd * h / p.t.rueda.r; if (ord) n.ener = Math.max(0, n.ener - .02 * h);
      } else { const s = V.largo(vt), mu = pata ? .9 : n.astro ? .1 : .6, ft = s > 1e-9 ? Math.min(mu * fn, s * ef(Q.desgira(n.q, V.por(vt, 1 / s))) / N / h * .8) : 0; f = V.mas(V.por(nw, fn), s > 1e-6 ? V.por(vt, -ft / s) : [0, 0, 0]); }
      V.agrega(F, f); const fl = Q.desgira(n.q, f); Ml[0] += a[1] * fl[2] - a[2] * fl[1]; Ml[1] += a[2] * fl[0] - a[0] * fl[2]; Ml[2] += a[0] * fl[1] - a[1] * fl[0];
    }
    if (n.ruedas.length && mia && N) { // giro del explorador
      const vd = V.punto(V.menos(n.v, V.cruz(W, n.r)), Q.gira(n.q, [0, 0, 1])), obj = -(n.mando[2] || n.mando[1] || 0) * limita(vd / 3 + (Math.abs(vd) < .3 ? .4 : 0), -1.1, 1.1); Ml[1] += (obj - w[1]) * n.I[1] * 3; }
    const amort = Math.min(1, N / 4) * .8; Ml[0] -= w[0] * n.I[0] * amort; Ml[1] -= w[1] * n.I[1] * amort; Ml[2] -= w[2] * n.I[2] * amort;
    if (peor) { n.quieta = 0; this.rompe(n, peor[0], 'golpe', peor[2]); if (peor[1] > 1.7 && this.naves.includes(n)) { const cerca = n.partes.slice().sort((a, b) => V.punto(Q.gira(n.q, a.p), nw) - V.punto(Q.gira(n.q, b.p), nw)); for (const p of cerca.slice(0, Math.min(6, Math.floor(peor[1] * 1.5)))) if (n.partes.includes(p)) this.rompe(n, p, 'golpe', peor[2]); } return [0, 0, 0]; }
    if (vmax > .7 && !n._toco) { n._toco = this.t; this.emite('toque', { nave: n, v: vmax }); }
    if (c.g < .03 && n.patas.length && !this.quiereMoverse(n)) { const rel = V.menos(n.v, V.cruz(W, n.r)); if (V.largo(rel) < 1.6) { const k = Math.min(1, h * 8); V.agrega(n.v, rel, -k); n.w = V.por(w, 1 - k); n.ancla = this.t; } } // en los mundos diminutos las patas llevan ganchos: si no, la nave rebotaría al espacio
    const vg = V.largo(V.menos(n.v, V.cruz(W, n.r))), wr = V.largo(V.menos(wI, W)); if (vg < .12 && wr < .03 && !this.quiereMoverse(n)) { n.quieta = (n.quieta || 0) + h; if (n.quieta > 1.2) this.posa(n, false); } else { n.quieta = 0; if (n._toco && this.t - n._toco > 4 && vg > 2) n._toco = 0; }
    return F;
  }
  bajoDe(n) { const k = n.trenOn ? 1 : 0; if (n._ybk === k && n._ybn === n.partes.length) return n._yb; let y = Infinity; for (const p of n.partes) { const d = p.des; if (p.t.pata) { p.des = k; p._pt = null; } for (const q of this.puntos(p)) y = Math.min(y, p.p[1] + Q.gira(p.q, q)[1]); if (p.t.pata) { p.des = d; p._pt = null; } } n._ybk = k; n._ybn = n.partes.length; return n._yb = y; } // punto más bajo de la nave con las patas como están
  normal(c, u) { const k = c.r > 1e5 ? 2 / c.r : .5 / c.r * Math.max(1, c.r / 2e3), a = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = V.norma(V.cruz(a, u)), z = V.cruz(u, x), h = (s, t) => this.altura(c, V.norma([u[0] + (x[0] * s + z[0] * t) * k, u[1] + (x[1] * s + z[1] * t) * k, u[2] + (x[2] * s + z[2] * t) * k])), e = 2 * k * c.r, dx = (h(1, 0) - h(-1, 0)) / e, dz = (h(0, 1) - h(0, -1)) / e; return V.norma([u[0] - x[0] * dx - z[0] * dz, u[1] - x[1] * dx - z[1] * dz, u[2] - x[2] * dx - z[2] * dz]); }
  posa(n, agua) { this.fija(n); n.quieta = 0; n.enAgua = agua; if (agua) n.fijo.t = this.t; const [la, lo] = aLatLon(n.fijo.p); if (!n.posadaEn || n.posadaEn.c !== n.c.id || this.t - (n.posadaEn.t || 0) > 20) { n.posadaEn = { c: n.c.id, la, lo, t: this.t, agua }; this.emite('posada', { nave: n, c: n.c, la, lo, agua }); } }
  aplasta(n) { this.explota(n, [0, 0, 0], 8, n.v); this.emite('perdida', { nave: n, por: 'presion' }); this.quita(n); }

  // ── roturas ──
  explota(n, d, tam, v, comb = 0) { this.emite('explota', { c: n.c, r: V.mas(n.r, d), v: v ? v.slice() : n.v.slice(), tam, comb, masa: tam * tam * tam, nave: n }); }
  rompe(n, p, por, vel = 0) {
    if (!n.partes.includes(p)) return; const era = n.mandos.length, tam = limita(1.2 + Math.cbrt(p.comb / 400 + p.m / 900) * 1.6, 1.2, 26), d = Q.gira(n.q, V.menos(p.p, n.com)); this.explota(n, d, limita(1.1 + Math.cbrt(p.m / 900) * 1.1 + Math.cbrt(p.comb) * .42, 1.2, 30), n.v, p.comb); this.emite('rompe', { nave: n, pieza: p, por, vel }); const hijos = n.partes.filter(q => q.padre === p.i);
    for (const h of hijos) { if (!n.partes.includes(h) || h.padre < 0) continue; const o = corta(n, h.i); if (!o) continue; o.resto = !o.mandos.length; o.vida = 0; V.agrega(o.v, Q.gira(n.q, V.por(V.norma(V.menos(h.p, p.p)), 1 + Math.random() * 3))); o.w = V.mas(o.w, [Math.random() - .5, (Math.random() - .5) * .3, Math.random() - .5]); this.mete(o); }
    const k = n.partes.indexOf(p); if (k >= 0) { if (n.partes.length === 1) { this.pierde(n, por); return; } const o = p.padre < 0 ? null : corta(n, k); if (!o) { this.pierde(n, por); return; } } n._pesa = true;
    if (era && !n.mandos.length) { const o = this.naves.find(m => m !== n && m.mandos.length && m.vida === 0); this.emite('sinmando', { nave: n, otra: o }); if (n === this.activa) { if (o) { o.resto = false; this.activa = o; n.resto = true; n.vida = 0; } else { n.muerta = true; this.emite('perdida', { nave: n, por }); } } } if (p.comb > 3000 && por !== 'viento') for (const q of n.partes.slice()) if (V.dist(q.p, p.p) < tam * .55 && Math.random() < .55 && n.partes.includes(q) && q.t.cat !== 'mando') { this.rompe(n, q, 'onda'); break; }
  }
  pierde(n, por) { this.quita2(n); this.emite('perdida', { nave: n, por }); }
  quita2(n) { const a = this.activa === n; this.naves = this.naves.filter(x => x !== n); if (a) { const o = this.naves.find(m => m.mandos.length && m.vida === 0); this.activa = o || null; if (o) o.resto = false; n.muerta = true; } }

  // ── acciones ──
  etapaSig(n) {
    if (n.etapa >= n.etapas.length) return false; const E = n.etapas[n.etapa++], hechos = []; let gas0 = n.gas; for (const id of E) { const p = n.partes.find(q => q.id === id); if (!p) continue; if (p.t.motor && !p.act) { p.act = true; hechos.push('motor'); } if (p.cofia) { this.sueltaCofia(n, p); hechos.push('cofia'); } if (p.t.para) { this.abrePara(n, p); hechos.push('para'); } }
    for (const id of E) { const p = n.partes.find(q => q.id === id); if (!p || !(p.t.sepv || p.t.seph)) continue; this.separa(n, p); hechos.push('separa'); }
    this.emite('etapa', { nave: n, k: n.etapa, hechos }); return true;
  }
  separa(n, p) {
    if (n.estado === 'riel') { this.sincroniza(n); this.aVuelo(n); } if (n.estado === 'fija') this.suelta(n); const lado = !!p.t.seph, dir = lado ? Q.gira(n.q, p.x) : V.por(Q.gira(n.q, p.e), p.como === 'arr' ? 1 : -1), pos = Q.gira(n.q, V.menos(p.p, n.com)), o = corta(n, p.i); if (!o) return null; const m1 = n.masa, m2 = o.masa, dv = lado ? 3.2 : 1.6; V.agrega(o.v, dir, dv * m1 / (m1 + m2)); V.agrega(n.v, dir, -dv * m2 / (m1 + m2)); if (lado) { o.w = V.mas(o.w, Q.desgira(o.q, V.por(V.cruz(Q.gira(n.q, [0, 1, 0]), dir), -.10))); } o.vida = 0; o.resto = !o.mandos.length; o.motores.forEach(m => { if (!m.t.sol) m.act = false; }); this.mete(o); this.emite('separa', { nave: n, otra: o, r: V.mas(n.r, pos), v: n.v.slice(), dir, d: p.d, lado }); return o;
  }
  sueltaCofia(n, p) { p.cofia = false; const M = TAU * p.cof.r * p.cof.h * 9; p.m -= M; n.perfil(); n._pesa = true; this.emite('cofia', { nave: n, p, cof: p.cof }); }
  abrePara(n, p) { if (p.des > 0 || p.usado) return; const a = aire(n.c, V.largo(n.r) - n.c.r); if (a.d < 1e-5) { this.emite('aviso', { txt: 'Sin aire el paracaídas no se infla. Se abrirá solo cuando haya atmósfera.' }); } p.des = .001; p.arma = true; }
  sueltaParas(n) { for (const p of n.paras) if (p.des > .05) { this.emite('paraSuelta', { nave: n, p, des: p.des, desQ: p.desQ }); p.des = p.desQ = 0; p.arma = false; p.usado = true; } } // al tocar el suelo o el agua se corta y la tela cae a un lado
  tren(n, v = !n.trenOn) { n.trenOn = v; n.patas.forEach(p => { p.obj = v ? 1 : 0; }); if (n.patas.length) this.emite('patas', { nave: n, v }); }
  paneles(n, v) { n.panelOn = v ?? !n.panelOn; n.paneles.forEach(p => { p.obj = n.panelOn ? 1 : 0; }); if (n.paneles.length) this.emite('paneles', { nave: n, v: n.panelOn }); }

  // ── energía, patas, paracaídas y paneles ──
  sistemas(n, h) {
    const dt = Math.min(h, 60); for (const p of n.patas) if (p.obj != null && p.des !== p.obj) p.des = limita(p.des + Math.sign(p.obj - p.des) * dt / 1.8, 0, 1); for (const p of n.paneles) if (p.obj != null && p.des !== p.obj) p.des = limita(p.des + Math.sign(p.obj - p.des) * dt / 4, 0, 1); for (const p of n.aletas) if (p.t.rejilla && p.obj != null) p.des = limita(p.des + Math.sign(p.obj - p.des) * dt / 1.2, 0, 1);
    for (const p of n.paras) if (p.arma) { const A = n.aire || aire(n.c, V.largo(n.r) - n.c.r); if (n.estado === 'vuelo' && A.d > 1e-4) { const q = n.qd || 0, sob = n.sobre != null && V.largo(n.r) - n.c.r < 24000 ? n.sobre : V.largo(n.r) - n.c.r; if (p.des < .02 && sob > 1500 && (q > 2e4 || V.largo(n.v) > 450 + V.largo(V.cruz(velGiro(n.c), n.r)))) continue; /* armado: espera a que no sea peligroso */ if (p.des < .4) { p.des = Math.min(.4, p.des + dt / 1.5); if (p.des >= .4 && !p.av) { p.av = 1; this.emite('para', { nave: n, p, k: 1 }); } } if (this.dif.calor && q > 42000 && p.des > .1 && !this.trampas.dano) { this.emite('aviso', { txt: '¡El paracaídas se rompió! Ibas demasiado rápido.' }); this.rompe(n, p, 'viento'); return; } if (p.des >= .4 && p.des < 1 && sob < 1800 && q < 9000) { p.des = 1; this.emite('para', { nave: n, p, k: 2 }); } if (p.des >= 1) p.desQ = Math.min(1, p.desQ + dt / 2.6); } if (n.estado === 'fija' && p.des > 0) { p.des = 0; p.desQ = 0; p.arma = false; p.usado = true; } }
    // energía en kJ
    let g = 0; for (const p of n.partes) { if (p.t.rtg) g += p.t.rtg; if (p.t.panel && p.des > .9) { const s = posAbs(n.c, this.t), S = V.mas(s, n.r), d = V.largo(S), f = Math.pow(1.496e11 / d, 2); if (n._som == null || (n._sk = (n._sk || 0) + 1) % 30 === 0) n._som = this.sombra(n); g += p.t.panel.S * .3 * f * n._som * .8; } } if (n.mandos.length) g -= .006 + n.mandos.length * .004; n.gen = g; n.ener = n.t0 == null && n.estado === 'fija' && n.c.id === 'tierra' ? n.enerMax : limita(n.ener + g * h, 0, n.enerMax); // en la plataforma la corriente viene de la torre
    const H = V.largo(n.r) - n.c.r; if (H > n.max.h) n.max.h = H;
  }
  sombra(n) { const s = V.por(V.norma(V.mas(posAbs(n.c, this.t), n.r)), -1), b = V.punto(n.r, s); if (b > 0) return 1; const d2 = V.largo2(n.r) - b * b; return d2 > n.c.r * n.c.r ? 1 : 0; }
}
const emp0 = n => n.emp > 0;
const tiempo = (o, nu) => { if (o.e < 1) { const E = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(nu / 2), Math.sqrt(1 + o.e) * Math.cos(nu / 2)); return (E - o.e * Math.sin(E)) / Math.sqrt(o.mu / (o.a * o.a * o.a)); } const F = 2 * Math.atanh(limita(Math.sqrt((o.e - 1) / (o.e + 1)) * Math.tan(nu / 2), -1 + 1e-15, 1 - 1e-15)); return (o.e * Math.sinh(F) - F) / Math.sqrt(o.mu / Math.pow(-o.a, 3)); };
// coloca una nave parada sobre el suelo en una latitud y longitud
export function ponEnSuelo(m, n, c, la, lo, { sube = 0, rumbo = 0 } = {}) {
  const u = latlon(la, lo), hs = Math.max(m.altura(c, u), m.agua(c, u) ? 0 : -1e9) + sube, este = V.norma(V.cruz([0, 1, 0], u)), norte = V.cruz(u, este); let x = V.mas(V.por(este, Math.cos(rumbo)), V.por(norte, Math.sin(rumbo))); let bajo = n.y0; const L = []; for (const p of n.partes) for (const k of m.puntos(p)) { const q = V.mas(p.p, Q.gira(p.q, k)); L.push(q); bajo = Math.min(bajo, q[1]); } let R = c.r + hs + n.com[1] - bajo, X = x, Y = u;
  const pies = L.filter(q => q[1] < bajo + .15).map(q => V.menos(q, n.com)); if (!n.astro && !sube && pies.length > 2 && !m.agua(c, u)) { // se recuesta sobre la pendiente que hay bajo las patas
    const z = V.cruz(x, u), alt = d => m.altura(c, V.norma(V.suma(u, d, 1 / c.r))), H = pies.map(q => alt(V.mas(V.por(x, q[0]), V.por(z, q[2])))), k = pies.length, me = f => pies.reduce((a, q, i) => a + f(q, H[i]), 0) / k, mx = me(q => q[0]), mz = me(q => q[2]), mh = me((q, h) => h), xx = me(q => (q[0] - mx) ** 2), zz = me(q => (q[2] - mz) ** 2), xz = me(q => (q[0] - mx) * (q[2] - mz)), xh = me((q, h) => (q[0] - mx) * (h - mh)), zh = me((q, h) => (q[2] - mz) * (h - mh)), D = xx * zz - xz * xz;
    if (D > 1e-6) { let a = (xh * zz - zh * xz) / D, b = (zh * xx - xh * xz) / D; const s = Math.hypot(a, b), f = Math.min(1, .3 / Math.max(s, 1e-9)); a *= f; b *= f; Y = V.norma(V.menos(V.menos(u, V.por(x, a)), V.por(z, b))); X = V.norma(V.sin(x, Y)); const Z = V.cruz(X, Y); R = -Infinity; for (const q of pies) { const d = V.mas(V.mas(V.por(X, q[0]), V.por(Y, q[1])), V.por(Z, q[2])); R = Math.max(R, c.r + alt(V.sin(d, u)) - V.punto(d, u)); } } }
  n.c = c; n.fijo = { p: V.por(u, R), q: Q.base(X, Y, V.cruz(X, Y)) }; n.estado = 'fija'; n.t = m.t; m.sincroniza(n); n.posadaEn = { c: c.id, la, lo, t: m.t }; n.w = [0, 0, 0]; return n;
}
export function ponEnOrbita(m, n, c, h, { inc = 0, ang = 0 } = {}) { const Y = c.ejeY || [0, 1, 0], X = V.norma(V.sin(c.ejeX || [1, 0, 0], Y)), Z = V.cruz(X, Y), a = V.mas(V.por(X, Math.cos(ang)), V.por(Z, -Math.sin(ang))), b0 = V.mas(V.por(X, -Math.sin(ang)), V.por(Z, -Math.cos(ang))), b = V.mas(V.por(b0, Math.cos(inc)), V.por(Y, Math.sin(inc))), R = c.r + h; n.c = c; n.r = V.por(a, R); n.v = V.por(b, Math.sqrt(c.mu / R)); n.q = Q.entre([0, 1, 0], b); n.w = [0, 0, 0]; n.estado = 'vuelo'; m.aRiel(n); return n; }
