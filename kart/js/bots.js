/* YEFREE Kart · quien maneja a los bots (y al tuyo cuando ya cruzaste la meta). Usan el mismo mando que una persona. */
import { lim, mod, angDif } from './mate.js';
const usarDetras = new Set(['pizza']);
export function maneja(C, k, dt) {
  const P = C.P, c = k.ctl, I = k.ia; if (I.per === undefined) { I.per = (k.i * 37 % 11) / 11 - .5; I.fase = k.i * 1.7; I.tU = 0; }
  const v = Math.max(6, k.v), la = 8 + v * .5; let d = P.lee(P.linea, k.s + la) * (.7 + .3 * k.hab) + I.per * 3.4 + Math.sin(C.t * .45 + I.fase) * 1.3 * (1.2 - k.hab);
  const an = P.an(k.s + la);
  // ── a qué apuntar: cajas si no llevo nada, turbos si están cerca de mi línea
  let mejor = 8; if (!C.sinObj && !k.item && k.ruleta <= 0) for (const q of P.cajas) { const x = mod(q.s - k.s, P.L); if (x < 34 && x > 2 && C.cajaT[q.i] <= C.t + x / v) { const e = Math.abs(q.d - k.d) + Math.abs(q.d - d) * .4; if (e < mejor) { mejor = e; d = q.d; } } }
  if (mejor === 8) for (const q of P.turbos) { const x = mod(q.s - k.s, P.L); if (x < 38 && x > 3 && Math.abs(q.d - k.d) < 4 + k.hab * 3) d = q.d; }
  // ── de qué huir
  const huye = (s, qd, r, lej = 24) => { const x = mod(s - k.s, P.L); if (x > lej || x < .5) return; const cruce = Math.abs(d - qd) < r + 1.5 || Math.abs(k.d - qd) < r + 1.3; if (!cruce) return; const l = (k.d - qd) || .1, lado = Math.abs(qd) > an * .45 ? -Math.sign(qd) : Math.sign(l); d = qd + lado * (r + 2.2); };
  for (const z of P.fijos) huye(z.s, z.d, z.r + .4, 42); const atento = k.hab > .35 || mod(Math.floor(C.t / 3) + k.i, 3) > 0;
  if (atento) { for (const z of P.moviles) { const x = mod(z.s - k.s, P.L); if (x > 46) continue; const m = P.movil(z, C.t + x / v), m2 = P.movil(z, C.t + x / v + .2); if (m.mata || m2.mata || m.aviso) huye(z.tipo === 'prensa' ? z.s : m.s, m.d, z.r + .3, 40); } for (const o of C.O) if (o.tipo === 'pizza') huye(o.s, o.d, 1.3, 20); else if (o.tipo === 'meteoro' && !o.ya) huye(o.s, o.d, 3, 26); }
  d = lim(d, -an + 1.4, an - 1.4);
  // ── girar hacia ahí; en curvas largas, derrapar
  const cur = P.cur(k.s + v * .12), quiere = Math.atan2(d - k.d, la) * 1.25, gy = angDif(k.dir, quiere) * 3.1 + cur * v; let ad = 0; for (let i = 1; i <= 5; i++) ad += P.cur(k.s + i * 6 + 2); ad /= 5;
  const derrapa = k.hab > .2 && Math.abs(ad) > .021 && k.v > 17 && Math.sign(ad) === Math.sign(gy) && Math.abs(gy) > .72;
  if (k.derr) { const x = (gy * k.derr / k.gir - 1.02) / .72; c.giro = lim(x, -1, 1) * k.derr; c.salto = !(x < -1.35 || Math.abs(ad) < .012 || k.nivel >= (k.hab > .7 ? 2 : 1) && Math.abs(ad) < .02 || k.carga > 4); }
  else { c.giro = lim(gy / k.gir, -1, 1); if (I.pre > 0) { I.pre -= dt; c.salto = true; c.giro = I.lado * Math.max(.5, c.giro * I.lado); } else { c.salto = false; if (derrapa && !k.aire && (I.tD = (I.tD || 0) + dt) > .25 * (1.3 - k.hab)) { c.salto = true; I.pre = .45; I.tD = 0; I.lado = Math.sign(ad); } } }
  if (k.aire && k.rampa > 0 && k.hab > .5 && !k.truco) c.salto = !k.salto;
  if (k.caos > 0) c.giro = -c.giro * (k.hab > .7 ? .8 : -.3);
  c.acel = 1; const vs = k.gir * 1.55 / Math.max(.001, Math.abs(ad)); c.freno = !k.fin && k.v > vs + 2 && !k.derr ? 1 : 0;
  if (Math.cos(k.psi) < 0) { c.giro = Math.sin(k.psi) > 0 ? -1 : 1; c.freno = 0; }
  if (k.v < 2.5 && C.t > 3 && !k.trompo) { I.tr = (I.tr || 0) + dt; if (I.tr > 1) { c.acel = 0; c.freno = 1; c.giro = -c.giro; if (I.tr > 2) I.tr = 0; } } else if (k.v > 5) I.tr = 0;
  // ── goma elástica suave respecto de la mejor persona
  let hu = null; for (const q of C.K) if (q.persona && !q.fin && (!hu || q.av > hu.av)) hu = q; const base = .9 + k.hab * .095; k.ban = k.bot && hu ? base + lim((hu.av - k.av) / 900, -.07, .055) : k.bot ? base : 1;
  if (k.fin) { k.ban = .72; c.freno = 0; return; }
  // ── objetos
  if (k.item && k.auto <= 0 && k.persona === false) {
    I.tU += dt; const esp = 1.2 + (1 - k.hab) * 2.5; if (I.tU > esp) {
      const it = k.item, j = k.puesto, ad1 = C.orden[j - 1], at = C.orden[j + 1], cerca = (q, a, b) => q && (x => x > a && x < b)(P.dif(k.s, q.s)); let u = I.tU > 12;
      if (it.startsWith('turbo')) u = u || Math.abs(ad) < .012 && k.tur <= 0; else if (it === 'pizza') u = u || cerca(at, -22, -3); else if (it.startsWith('bola')) u = u || ad1 && cerca(ad1, 4, 32) && Math.abs(ad1.d - k.d) < 3.5 && Math.abs(ad) < .02; else if (it === 'escudo') u = u || C.O.some(o => o.obj === k.i) || cerca(at, -12, 0); else u = u || I.tU > esp + 1;
      if (u) { c.usa = true; c.detras = usarDetras.has(it); I.tU = 0; }
    }
  } else I.tU = 0;
}
