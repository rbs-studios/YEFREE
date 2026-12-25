// Perihelio · cosas del espacio: astronauta y banderas, puertos, estación, meteorito, rocas, meteoros y cometas
import { V, Q, limita, azarDir } from './base.js';
import { Nave } from './nave.js';
import { Menores } from './menores.js';
import { Astronauta } from './astro.js';
import { Piedras } from './piedras.js';
import { revisa, desune, uniones } from './acople.js';
import { choque } from './choques.js';
export class Cosas {
  constructor(J) { this.J = J; this.men = new Menores(J.vista); this.astro = new Astronauta(J); this.piedras = new Piedras(J, this.men); this.esq = []; J.naves3d.astro = this.astro; J.naves3d.rocas = this.men; this.ritmo = 0; }
  mundo(m) { m.mueveAstro = (n, h, Fl, Ml, up, A) => this.astro.mueve(m, n, h, Fl, Ml, up, A); this.ritmo = 0; this.men.met.length = this.esq.length = 0; this.piedras.limpia(); }
  // ── cada cuadro ──
  paso(dt) {
    const J = this.J, vu = J.vuelo, m = vu.m; if (!m) return; const n = m.activa; if (this.esq.length) this.mueveEsq(m.t); if (vu.E.c && J.estado !== 'taller' && vu.warp <= 20) this.men.meteoros(vu.E, vu.pausa ? 0 : Math.min(dt, .1) * Math.min(vu.warp || 0, 4), m.t, this.ritmo); if (!n || vu.pausa) return; if (n.astro) { this.astro.chorros(n); if (n.toca > 0 && n.estado !== 'fija') { this.piedras.estorba(n); this.piedras.pisa(n, m.t, !n.pisaba); } n.pisaba = n.toca > 0; return; } if (vu.warp <= 5) { if (n.puertos.length) { const u = revisa(m, n); if (u) { vu.recolocar(n); J.hud.avisa('¡Acoplados!', 'bien', 6000); } } this.choca(m, n); if (m.activa === n) { const v = choque(m, n); if (v > 1) { this.J.vuelo.temblor = Math.min(2.5, this.J.vuelo.temblor + v * .2); this.J.suceso('golpe', { nave: n, v }); } } }
  }
  dibuja(est, VP, cerca) {
    const E = est.E, c = E.c, t = E.t, cam = E.r; if (!cerca) return; const H = this.men.hielo(c, cam, t), L = this.men.piedras(c, cam, t).concat(H, this.esquirlas(c, cam)); this.men.nHielo = H.length; if (L.length) this.men.dibujaRocas(est, VP, L); const B = this.astro.cerca(c, cam, t); if (B.length) { const F = this.astro.tela(), N = this.J.naves3d; N.sueltos(est, VP, B.map(b => ({ m: F.palo, M: b.M }))); N.sueltos(est, VP, B.map(b => ({ m: F.tela, M: b.M })), { letrero: [1, 1.3, .075, .42], tinta: [.93, .9, .82, 1] }); }
  }
  suelo(est, VP) { this.piedras.dibuja(est, VP); this.J.efectos.espuma(est, VP, this.J.vuelo.aLaVista || []); } // antes que las naves, para que las huellas y sombras queden debajo
  brillos(est) { this.men.brilla(est); }
  // ── caminata ──
  puedeSalir(n) { return n && (n.astro || (n.trip - (n.fuera || 0) > 0 && !(n.emp > 0) && !(n.estado === 'fija' && n.enAgua) && (n.estado === 'fija' || !(n.c.atm && V.largo(n.r) - n.c.r < n.c.atm.alto)) && !this.astro.puede(n))); }
  eva(n) { if (n.astro) return this.astro.entra(n); return !!this.astro.sale(n); }
  // ── puertos ──
  unida(n) { return n && !n.astro && n.puertos.length && uniones(n).length > 0; }
  desacopla(n) { if (!this.unida(n)) return; const m = this.J.vuelo.m; if (n.estado === 'fija') m.suelta(n); const o = desune(m, n); if (!o) return; m.aVuelo(n); if (!n.mandos.length && o.mandos.length) this.J.vuelo.cambia(o); this.J.vuelo.recolocar(m.activa); this.J.hud.avisa('Separadas. ' + o.nombre + ' queda libre.', 'bien'); }
  choca(m, n) { // la nave contra el meteorito
    for (const b of m.naves) { if (!b.roca || b.c !== n.c || b.roto) continue; m.sincroniza(b); const d = V.menos(n.r, b.r), D = V.largo(d); if (D > 5000) { b._rel = d; continue; } const p = b._rel || d, s = V.menos(d, p), l2 = V.punto(s, s), k = l2 > 0 ? limita(-V.punto(p, s) / l2, 0, 1) : 1, mi = V.largo(V.suma(p, s, k)); b._rel = d; if (mi > 34 + n.dmax * .4) continue; const vr = V.menos(n.v, b.v), v = V.largo(vr); if (v < 6) { const u = V.por(d, 1 / Math.max(D, 1)); n.r = V.mas(b.r, V.por(u, 36 + n.dmax * .5)); n.v = V.mas(b.v, V.por(u, .4)); if (n.estado === 'riel') m.aVuelo(n); continue; } this.impacto(m, n, b, v, V.mas(b.r, V.por(V.norma(V.suma(p, s, k)), 30))); return; }
  }
  impacto(m, n, b, v, punto) {
    const F = this.J.fuego, c = n.c, fuerte = v > 250, E = .5 * n.masa * v * v, u = V.norma(V.menos(punto, b.r)), col = [.36, .32, .28], tam = fuerte ? 46 : 12, k = F.max / 520; F.estallido(c, punto, b.v, tam, u, { polvo: col }); this.J.vuelo.temblor = 3;
    for (let i = 0; i < (fuerte ? 70 : 12) * k; i++) { const d = azarDir(), s = 2 + 60 * Math.pow(Math.random(), 2); F.humo({ libre: 1, frena: 0, sube: 0, fino: 1, est: 1.9, dir: d, p: V.suma(b.r, d, 12 + Math.random() * 20), v: V.suma(b.v, d, s), r: 9 + Math.random() * 13, crece: 1.5 + s * .3, vida: 12 + Math.random() * 14, op: .5, dil: .5, col }); } // el polvo que envuelve los trozos
    if (fuerte) { m.quita(b); for (let i = 0; i < 7; i++) { const o = new Nave({ k: 'roca' }, 'Trozo de meteorito'), p = o.partes[0], r = 12 + Math.random() * 22; p.d = p.dt = p.l = r; p.m = 2.6e8 * Math.pow(r / 74, 3); o.com = null; o.masa = 0; o.ordena(); o.roca = 1; o.roto = 1; o.radio = r / 2; o.c = c; const d = azarDir(); o.r = V.suma(b.r, d, 14 + Math.random() * 16); o.v = V.mas(b.v, V.mas(V.por(d, 1.5 + Math.random() * 7), V.por(V.menos(n.v, b.v), .004))); o.q = Q.norma([Math.random(), Math.random(), Math.random(), Math.random()]); o.w = [Math.random() - .5, Math.random() - .5, Math.random() - .5]; o.resto = true; o.vida = 0; m.mete(o); } }
    for (let i = 0; i < (fuerte ? 170 : 24) * k; i++) { const g = Math.random(), r = .25 + (fuerte ? 5.5 : 1.2) * g * g * g, d = Math.random() < .45 ? V.norma(V.suma(azarDir(), u, 1.1)) : azarDir(), s = (3 + 70 * Math.pow(Math.random(), 2)) / (.6 + r * .35); this.esq.push({ c, t0: m.t, p: V.suma(fuerte ? b.r : punto, d, fuerte ? 12 + Math.random() * 22 : 1), v: V.suma(b.v, d, s), r, e: azarDir(), w: (Math.random() - .5) * 5 / (.4 + r * .5), i: i % 5, k: .75 + Math.random() * .5 }); } this.tEsq = m.t; // pedazos sueltos que salen girando
    this.J.suceso('impacto', { nave: n, con: b, v, fuerte, E, punto }); if (fuerte || v > 25) { this.J.vuelo.callado = true; m.quita(n); this.J.vuelo.callado = false; if (fuerte) this.J.vuelo.miraChoque(c, b.r, b.v, 60); this.J.suceso('perdida', { nave: n, por: 'impacto', fuerte }); }
  }
  mueveEsq(t) { const d = limita(t - this.tEsq, 0, 60); this.tEsq = t; if (d <= 0) return; const N = Math.ceil(d / .5), h = d / N; this.esq = this.esq.filter(o => t - o.t0 < 240); for (const o of this.esq) for (let i = 0; i < N; i++) { const R2 = V.largo2(o.p); V.agrega(o.v, o.p, -o.c.mu / (R2 * Math.sqrt(R2)) * h); V.agrega(o.p, o.v, h); } }
  esquirlas(c, cam) { const L = [], t = this.tEsq; for (const o of this.esq) { if (o.c !== c) continue; const p = V.menos(o.p, cam); if (V.largo2(p) > 4e8 * o.r) continue; L.push({ p, r: o.r, q: Q.eje(o.e, (t - o.t0) * o.w + o.i), c: [.2 * o.k, .165 * o.k, .135 * o.k], h: 0, i: o.i }); } return L; }
}
