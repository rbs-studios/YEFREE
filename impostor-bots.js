/* El Impostor de la Pizzería · los bots: cocinan, sospechan con lo que de verdad vieron, conversan en el chat y votan.
   Un bot nunca mira quién es el impostor, salvo que lo sea él. */
import { ESTACIONES, EST, RECETAS, SALAS, salaDe, camino, puesto, choca, lejos } from './impostor-mapa.js';
import { AVERIAS, frasePista } from './impostor-logica.js';

const plano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const ACUSA = /\b(fue|sospech\w*|impostora?|culpable|vot[aeo]\w*|sus|mentiros[oa]|miente|mintio|raro|rara|metio|meter|cerca|saboteo|sabotea\w*|echen|saquen|fuera)\b/, DEFIENDE = /\b(confio|inocente|conmigo|no fue|no es|no era|no creo que|esta limpi[oa]|es buen[oa])\b/;
const FLOJAS = new Set(['chef', 'don', 'doña', 'dona', 'senor', 'señor', 'robo', 'el', 'la', 'los', 'the']);
/** entiende lo que alguien escribe: a quién acusa, a quién defiende y si pregunta dónde estaban */
export function interpreta(txt, jugs, quien) {
  const s = ' ' + plano(txt) + ' ', nom = jugs.filter(j => j.i !== quien).filter(j => { const p = plano(j.nombre); if (p && s.includes(' ' + p + ' ')) return true; return p.split(' ').some(w => w.length > 2 && !FLOJAS.has(w) && s.includes(' ' + w + ' ')); }).map(j => j.i), r = { acusa: [], defiende: [], donde: /\bdonde\b/.test(s), nombra: nom, yo: /\b(no fui|yo no|soy inocente|no soy)\b/.test(s) };
  if (nom.length) { if (DEFIENDE.test(s)) r.defiende = nom; else if (ACUSA.test(s)) r.acusa = nom; }
  return r;
}

export class Cerebro {
  constructor(P, j) { this.P = P; this.j = j; this.R = P.R; this.sus = P.jugs ? P.jugs.map(() => 0) : []; this.ruta = []; this.job = null; this.esp = 0.5 + this.R(); this.cola = []; this.habl = 0.4 + this.R() * 0.6; this.ritmo = 0.85 + this.R() * 0.3; this.sabPlan = null; this.tSab = 0; }
  get malo() { return this.j.i === this.P.impostor; }
  reinicia() { this.ruta = []; this.job = null; this.esp = 0.3 + this.R() * 1.4; this.sabPlan = null; this.atasco = 0; }
  sosp(i) { return this.sus[i] || 0; }
  suma(i, v) { if (i !== this.j.i) this.sus[i] = Math.max(-6, Math.min(14, (this.sus[i] || 0) + v)); }

  // ───────── cocina ─────────
  paso(dt) {
    const j = this.j, P = this.P; if (j.tarea) { j.vx = j.vz = 0; return; }
    if (this.malo && j.vivo) this.trama(dt);
    if (this.ruta.length) { this.anda(dt); return; }
    j.vx = j.vz = 0; this.esp -= dt; if (this.esp > 0) return;
    if (this.job) { const w = this.job; this.job = null; this.llega(w); this.esp = (0.18 + this.R() * 0.5) * (1.5 - P.dif * 0.8); return; }
    const w = this.elige(); if (!w) { this.esp = 0.3; return; } this.ve(w);
  }
  ve(w) { this.job = w; const j = this.j, p = w.est ? puesto(EST[w.est], j.x, j.z) : w.p; this.ruta = w.est && lejos(EST[w.est], j.x, j.z) < 0.7 ? [] : camino(j.x, j.z, p[0], p[1]); this.tr = 0; }
  anda(dt) {
    const j = this.j, v = 3.75 * this.ritmo * (0.9 + this.P.dif * 0.2) * (j.vivo ? 1 : 0.8) * (this.P.av.luz ? 0.75 : 1), [x, z] = this.ruta[0], dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz), a = v * dt; this.tr += dt;
    if (d <= a + 0.05) { this.ruta.shift(); if (!this.ruta.length) { j.vx = j.vz = 0; if (this.job && this.job.est) { const e = EST[this.job.est]; j.rot = Math.atan2(e.x - j.x, e.z - j.z); } } return; }
    j.vx = dx / d * v; j.vz = dz / d * v; const ox = j.x, oz = j.z; [j.x, j.z] = choca(j.x + j.vx * dt, j.z + j.vz * dt); j.rot = Math.atan2(dx, dz);
    if (Math.hypot(j.x - ox, j.z - oz) < a * 0.25) { this.atasco = (this.atasco || 0) + dt; if (this.atasco > 0.8) { this.atasco = 0; this.ruta = []; this.job = null; } } else this.atasco = 0;
    if (this.tr > 14) { this.ruta = []; this.job = null; }
  }
  llega(w) {
    const P = this.P, j = this.j; if (w.hacer) { w.hacer(); return; } if (!w.est) return;
    if (w.a && !w.vale()) return; P.usar(j.i);
  }
  /** qué pizza conviene armar en cada mesa, según los pedidos y lo que ya está en camino */
  plan() {
    const P = this.P, O = P.ped.map(o => RECETAS[o.r].m), quita = m => { const k = O.indexOf(m); if (k >= 0) O.splice(k, 1); return k >= 0; };
    for (const h of P.hornos) if (h && h.c < 2) quita(h.m); if (P.olf) quita(P.olf.m); for (const q of P.jugs) if (q.mano && q.mano.k === 'pizza' && q.mano.c < 2) quita(q.mano.m);
    const L = [null, null, null]; P.mesas.forEach((p, n) => { if (p && quita(p.m)) L[n] = p.m; });
    P.mesas.forEach((p, n) => { if (!p || L[n]) return; const k = O.findIndex(m => (m & p.m) === p.m); if (k >= 0) L[n] = O.splice(k, 1)[0]; else L[n] = -1; });
    P.mesas.forEach((p, n) => { if (!p && O.length) L[n] = O.shift(); }); return L;
  }
  elige() {
    const P = this.P, j = this.j, M = j.mano, otros = P.jugs.filter(q => q !== j), ocup = (est, a) => otros.some(q => !q.persona && q.ia && q.ia.job && q.ia.job.est === est && (!a || q.ia.job.a === a)), va = (est, a, vale) => ({ est, a, vale: vale || (() => true) }), cerca = L => L.sort((a, b) => lejos(EST[a.est], j.x, j.z) - lejos(EST[b.est], j.x, j.z))[0], L = this.plan();
    if (M && M.k === 'ing') {
      const v = M.v, W = []; L.forEach((m, n) => { const p = P.mesas[n]; if (!m || m < 0) return; if (v === 0 ? !p : p && (m & (1 << v)) && !(p.m & (1 << v))) W.push(va('mesa' + n, 'pone', () => v === 0 ? !P.mesas[n] : P.mesas[n] && !(P.mesas[n].m & (1 << v)))); });
      if (W.length) return cerca(W); this.dudas = (this.dudas || 0) + 1; if (this.dudas < 6) return null; this.dudas = 0; return va('basura', 'bota');
    }
    this.dudas = 0;
    if (M && M.c === 0) { // recién armada: al horno, o antes al Olfateador si la tocó alguien sospechoso
      if (M.toc && !M.rev && !P.olf && j.vivo && !this.malo && !ocup('olfa')) { M.rev = 1; const s = Math.max(...M.toc.filter(i => i !== j.i).map(i => this.sosp(i)), 0); if (this.R() < 0.08 + Math.max(0, s - 1) * 0.12) return va('olfa', 'olfatea', () => !P.olf); }
      const H = [0, 1].filter(n => !P.hornos[n] && !ocup('horno' + n, 'hornea')).map(n => va('horno' + n, 'hornea', () => !P.hornos[n])); if (H.length) return cerca(H); return P.hornos.every(Boolean) ? this.pasea('cocina') : cerca([0, 1].map(n => va('horno' + n, 'hornea', () => !P.hornos[n])));
    }
    if (M && M.c === 1) return P.ped.some(o => RECETAS[o.r].m === M.m) ? va('entrega', 'entrega') : va('basura', 'bota');
    if (M) return va('basura', 'bota');
    for (const av of ['luz', 'gas', 'imp']) if (P.av[av] && otros.filter(q => !q.persona && q.ia && (q.tarea && q.tarea.est === av || q.ia.job && q.ia.job.est === av)).length < 1 && !(this.malo && this.R() < 0.7)) { const d = lejos(EST[av], j.x, j.z), mejor = otros.filter(q => !q.persona && !q.mano && lejos(EST[av], q.x, q.z) < d - 2).length; if (!mejor || this.R() < 0.4) return va(av, 'arregla', () => P.av[av]); }
    const S = [];
    P.hornos.forEach((h, n) => { if (h && (h.c > 0 || h.t > 6.5) && !ocup('horno' + n)) S.push(va('horno' + n, 'saca', () => P.hornos[n] && P.hornos[n].c > 0)); }); if (S.length) return cerca(S);
    L.forEach((m, n) => { const p = P.mesas[n]; if (p && (m === p.m || m === -1) && !ocup('mesa' + n, 'alza')) S.push(va('mesa' + n, 'alza')); }); if (S.length && (P.hornos.some(h => !h) || this.R() < 0.4)) return cerca(S);
    const F = []; L.forEach((m, n) => { if (!m || m < 0) return; const p = P.mesas[n], ya = p ? p.m : 0; if (m === ya) return; const f = p ? [1, 2, 3, 4, 5, 6].filter(k => (m & (1 << k)) && !(ya & (1 << k))) : [0]; for (const k of f) F.push(k); });
    for (const q of otros) { const k = q.mano && q.mano.k === 'ing' ? q.mano.v : !q.persona && q.ia && q.ia.job && q.ia.job.ing !== undefined ? q.ia.job.ing : -1, x = F.indexOf(k); if (x >= 0) F.splice(x, 1); }
    if (F.length) { const k = F[Math.floor(this.R() * Math.min(F.length, 3))], e = ESTACIONES.find(q => q.tipo === 'caja' && q.ing === k); return { ...va(e.id, 'toma'), ing: k }; }
    return this.pasea();
  }
  pasea(s) { const Z = { cocina: [-3.5, 5, -4.5, 5], comedor: [7.5, 12, -3, 4], despensa: [-11, -6, -5.5, -1], bodega: [-11, -6, 3.5, 6] }, q = Z[s || ['cocina', 'cocina', 'comedor', 'despensa', 'bodega'][Math.floor(this.R() * 5)]]; return { p: choca(q[0] + this.R() * (q[1] - q[0]), q[2] + this.R() * (q[3] - q[2])) }; }

  // ───────── el impostor de la máquina ─────────
  trama(dt) {
    const P = this.P, j = this.j; if (P.cd > 0) return; this.tSab -= dt; if (this.tSab > 0) return; this.tSab = 0.5;
    const ojos = P.vivos.filter(q => q !== j && P.ve(q, j, 6)).length, p = j.mano && j.mano.k === 'pizza' ? j.mano : [0, 1, 2].filter(n => lejos(EST['mesa' + n], j.x, j.z) < 0.95).map(n => P.mesas[n]).find(m => m && m.m > 3), audaz = [0.7, 0.3, 0.1, 0.03][Math.min(3, ojos)];
    if (p && p.c < 2 && p.sucia < 0 && this.R() < audaz) { P.sabotear(j.i); return; }
    if (!this.sabPlan && !j.mano && !this.ruta.length && this.R() < 0.3) {
      const L = ['luz', 'gas', 'imp'].filter(a => !P.av[a]); if (!L.length) return; const av = L[Math.floor(this.R() * L.length)]; this.sabPlan = av;
      this.ve({ est: av, hacer: () => { this.sabPlan = null; const o = P.vivos.filter(q => q !== j && P.ve(q, j, 6)).length; if (P.cd <= 0 && (o === 0 || this.R() < 0.12)) P.sabotear(j.i); const w = this.pasea(); this.ve(w); } });
    }
  }

  // ───────── reunión: pensar, hablar y votar ─────────
  nom(i) { return this.P.jugs[i].nombre; }
  elegir(L) { return L[Math.floor(this.R() * L.length)]; }
  reunion() {
    const P = this.P, j = this.j, r = P.reu, n = P.vivos.length; this.cola = []; this.resp = 0; this.claims = {}; this.sus = this.sus.map(x => (x || 0) * 0.5); this.votaEn = 17 + this.R() * 16;
    if (r.toc.length) { for (const q of P.vivos) if (q !== j) this.suma(q.i, r.toc.includes(q.i) ? 2 / Math.sqrt(Math.max(1, r.toc.length - 1)) : -0.3); }
    const juntos = {}; for (const p of j.dicho) if (p.k === 'cerca') juntos[p.t] = (juntos[p.t] || 0) + 1;
    for (const p of j.dicho) this.suma(p.j, p.k === 'gesto' ? 7 : p.k === 'cerca' ? 1.1 / juntos[p.t] : p.k === 'conmigo' ? -1 : 0);
    if (r.motivo === 'hallado' && r.quien !== j.i) this.suma(r.quien, -2.5);
    if (this.malo) { this.sus = P.jugs.map(() => 0); for (const i of r.toc) this.suma(i, 1.5); this.presa = this.elegir(P.vivos.filter(q => q !== j && (r.toc.includes(q.i) || !r.toc.length))) || this.elegir(P.vivos.filter(q => q !== j)); this.suma(this.presa.i, 1 + this.R() * 2); }
    const fuerte = j.dicho.find(p => p.k === 'gesto') || (this.R() < 0.75 && j.dicho.find(p => p.k === 'cerca')) || (this.R() < 0.5 && j.dicho.find(p => p.k === 'conmigo')), t0 = 2 + this.R() * 9;
    if (r.motivo === 'campana' && r.quien === j.i) this.dira(1.2, 'Toqué la campana. Tenemos que hablar.');
    if (this.malo) { if (this.R() < 0.75) { const q = this.presa, c = r.toc.includes(q.i) && this.R() < 0.7; this.dira(t0 + 2, c ? this.elegir([`${q.nombre} tocó esa pizza, me parece raro`, `Yo miraría a ${q.nombre}, estuvo en esa pizza`]) : this.elegir([`Vi a ${q.nombre} dando vueltas sin cocinar, qué raro`, `${q.nombre} estaba muy cerca de todo... sospechoso`]), { acusa: q.i, w: 1.2 }); } }
    else if (fuerte) this.dira(fuerte.k === 'gesto' ? 1.5 + this.R() * 3 : t0, frasePista(fuerte, i => this.nom(i)), fuerte.k === 'conmigo' ? { defiende: fuerte.j, w: 1 } : { acusa: fuerte.j, w: fuerte.k === 'gesto' ? 2.4 : 0.6 });
    else if (this.R() < 0.7) { const v = j.dicho.find(p => p.k === 'vi'); this.dira(t0, this.elegir([v ? frasePista(v, i => this.nom(i)) : `Yo estaba en ${SALAS[j.antes]}`, `Yo estaba en ${SALAS[j.antes]} y no vi nada`, '¿Alguien vio algo?', r.toc.length ? '¿Quién metió ese calcetín?' : '¿Quién fue?'])); }
    if (n > 3 && this.R() < this.habl) this.dira(12 + this.R() * 10, null);
  }
  dira(t, txt, claim) { this.cola.push({ t: this.P.tf + t, txt, claim }); }
  tope() { const L = this.P.vivos.filter(q => q !== this.j).map(q => [this.sosp(q.i) + this.R() * 0.3, q.i]).sort((a, b) => b[0] - a[0]); return { i: L[0][1], v: L[0][0], dif: L[0][0] - (L[1] ? L[1][0] : 0) }; }
  oye(de, txt, claim) {
    const P = this.P, j = this.j, q = claim ? { acusa: claim.acusa != null ? [claim.acusa] : [], defiende: claim.defiende != null ? [claim.defiende] : [], nombra: [] } : interpreta(txt, P.jugs, de), cree = Math.max(0.15, Math.min(1, 1 - this.sosp(de) * 0.13)), w = (claim ? claim.w : 1.7) * 0.6;
    const peso = (i, s) => { const k = de + '>' + i, u = this.claims[k] || 0; this.claims[k] = u + 1; return s * cree / (1 + u * 1.5); };
    for (const i of q.acusa) { if (i === j.i) { this.suma(de, this.malo ? 1.5 : 0.7); if (this.resp < 2) { this.resp++; this.dira(1.4 + this.R() * 2.4, this.elegir([`¡Yo no fui! Estaba en ${SALAS[this.coartada()]}`, 'Te equivocas, yo solo estaba cocinando', `¿Yo? Sospecho de ti, ${this.nom(de)}`, `Fui a ${SALAS[this.coartada()]} por ingredientes, nada más`])); } } else this.suma(i, peso(i, w)); }
    for (const i of q.defiende) this.suma(i, -peso(i, w * 0.8));
    if (q.donde && this.resp < 3 && (!q.nombra.length || q.nombra.includes(j.i)) && (q.nombra.length || this.R() < 0.55)) { this.resp++; const v = j.dicho.find(p => p.k === 'vi'); this.dira(1.2 + this.R() * 3, `Yo estaba en ${SALAS[this.coartada()]}` + (v && v.s === j.antes ? ` con ${this.nom(v.j)}` : '')); }
  }
  coartada() { return this.malo && this.j.antes === 'bodega' ? 'cocina' : this.j.antes; }
  pasoReunion() {
    const P = this.P, j = this.j, r = P.reu;
    const k = this.cola.findIndex(c => c.t <= P.tf); if (k >= 0 && P.t - r.dice[j.i].t > 1.5) { const c = this.cola.splice(k, 1)[0]; let { txt, claim } = c; if (!txt) { const s = this.tope(); if (s.v > 3.1) { txt = this.elegir([`Mi voto es para ${this.nom(s.i)}`, `Sospecho de ${this.nom(s.i)}`, `Para mí fue ${this.nom(s.i)}`]); claim = { acusa: s.i, w: 0.8 }; } else txt = this.elegir(['No estoy seguro, mejor salto el voto', 'No hay pruebas suficientes', 'Hay que mirar mejor las mesas', 'Usemos el Olfateador antes de entregar']); } P.dice(j.i, txt, claim || { w: 0 }); }
    if (j.i in r.votos) return; const gente = P.vivos.filter(q => q.persona), prisa = gente.length && gente.every(q => q.i in r.votos) && P.tf > 10; if (P.tf < (prisa ? Math.min(this.votaEn, P.tf + 0.01) : this.votaEn)) return;
    const s = this.tope(), min = this.malo ? 2 : 4.7 - P.dif * 0.9; P.votar(j.i, s.v >= min && (s.dif > 0.35 || this.R() < 0.3) ? s.i : -1);
  }
  trasVoto(res) { // si salió un inocente, quienes lo acusaron quedan peor parados
    if (res.quien < 0 || res.era) return; for (const k in res.votos) if (res.votos[k] === res.quien) this.suma(+k, 0.7); for (let i = 0; i < this.sus.length; i++) this.sus[i] = (this.sus[i] || 0) * 0.85;
  }
}
