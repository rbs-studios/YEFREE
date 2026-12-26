/* Torre de Robots · cómo se mueve un robot (persona o bot): correr, saltar, empujar, tropezar y usar objetos. Las plataformas se
   atraviesan desde abajo y sostienen desde arriba, así nadie se golpea la cabeza al subir. Sin Three.js: corre también en Node. */
import { lim, giroCorto, polvo, R_NUCLEO, T_CIMA } from './torre-nivel.js';

export const G = 25, VEL = 7.2, SALTO = 10.4, RESORTE = 16.2, ALCANCE = 2.3, ESPERA_EMP = 1.15;
const PASO = 1 / 60;

export class Cuerpo {
  constructor(nivel, x, y, z) {
    this.N = nivel; this.x = x; this.y = y; this.z = z; this.vx = this.vy = this.vz = 0; this.rumbo = 0; this.sup = null; this.vivo = true;
    this.mareo = 0; this.inmune = 0; this.empujando = 0; this.espEmp = 0; this.escudo = 0; this.globo = 0; this.objeto = ''; this.coyote = 0; this.quiere = 0; this.maxY = y; this.quien = -1; this.tQuien = -99; this.rescate = 1;
    this.ent = { x: 0, z: 0, salta: false, suelta: true }; this.ev = [];
  }
  /** avanza un paso fijo; T es el reloj de la ronda al final del paso */
  paso(T) {
    const N = this.N, e = this.ent, dt = PASO; if (!this.vivo) return;
    for (const k of ['mareo', 'inmune', 'empujando', 'espEmp', 'escudo', 'globo', 'coyote', 'quiere']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    // la plataforma lleva a quien está encima
    let p = this.sup;
    if (p) {
      if (p.mov) { const a = { ...N.corre(p, T - dt) }, b = N.corre(p, T), r = Math.hypot(this.x, this.z) + b.r - a.r, g = Math.atan2(this.z, this.x) + b.a - a.a; this.x = Math.cos(g) * r; this.z = Math.sin(g) * r; this.y += b.y - a.y; }
      if (p.esp === 'cinta') { const s = 3.1 * p.dir * dt; this.x += Math.sin(p.a) * s; this.z -= Math.cos(p.a) * s; }
      if (!N.firme(p, T) || !N.sobre(p, this.x, this.z, T, 0.2)) { this.sup = p = null; this.coyote = 0.11; }
    }
    // correr
    let dx = e.x, dz = e.z; const l = Math.hypot(dx, dz); if (l > 1) { dx /= l; dz /= l; } if (this.mareo > 0) dx = dz = 0;
    const hielo = p && p.esp === 'hielo', ac = (this.mareo > 0 ? (p ? 9 : 1.5) : p ? (hielo ? 9 : 62) : 27) * dt, ox = dx * VEL - this.vx, oz = dz * VEL - this.vz, o = Math.hypot(ox, oz);
    if (o > 0) { const k = Math.min(1, ac / o); this.vx += ox * k; this.vz += oz * k; }
    if (l > 0.12 && this.mareo <= 0) this.rumbo += giroCorto(Math.atan2(dx, dz) - this.rumbo) * Math.min(1, dt * 15);
    const af = this.escudo > 0 ? 0 : N.rafaga(this.x, this.y, this.z, T); if (af) { const r = Math.hypot(this.x, this.z) || 1; this.vx += this.x / r * af * dt; this.vz += this.z / r * af * dt; }
    // saltar: se acepta un poco antes de tocar el piso y un poco después de dejarlo
    if (e.salta) { this.quiere = 0.13; e.salta = false; }
    if (this.quiere > 0 && this.mareo <= 0 && (p || this.coyote > 0)) { this.vy = SALTO; this.sup = p = null; this.coyote = this.quiere = 0; this.alzado = true; this.ev.push({ t: 'salta' }); }
    if (!p) {
      if (this.alzado && this.vy > 4 && e.suelta) this.vy -= 26 * dt;       // soltar el botón hace un salto más corto
      const g = this.globo > 0 && this.vy < 0 ? G * 0.16 : G; this.vy = Math.max(this.globo > 0 ? -3.2 : -26, this.vy - g * dt); if (this.vy <= 0) this.alzado = false;
    }
    const y0 = this.y; this.x += this.vx * dt; this.z += this.vz * dt; if (!p) this.y += this.vy * dt;
    // la columna del centro
    const r = Math.hypot(this.x, this.z), tope = R_NUCLEO + 0.45; if (r < tope && this.y < 88.5) { const nx = this.x / (r || 1), nz = this.z / (r || 1), v = this.vx * nx + this.vz * nz; this.x = nx * tope; this.z = nz * tope; if (v < 0) { this.vx -= nx * v; this.vz -= nz * v; } }
    if (p) { this.y = N.altura(p, T); if (!N.sobre(p, this.x, this.z, T, 0.2)) { const q = N.suelo(this.x, this.z, this.y - 0.35, this.y + 0.35, T); if (q) this.sube(q, T); else { this.sup = null; this.coyote = 0.11; this.vy = 0; } } }
    else if (this.vy <= 0) {
      // aterrizar, con ayuda en el borde: si faltan pocos centímetros, el robot se trepa solo
      const q = N.suelo(this.x, this.z, this.y - 0.02, Math.max(y0 + 0.03, this.y + (this.mareo > 0 ? 0 : 0.55)), T);
      if (q) { const v = this.vy; this.sube(q, T); this.ev.push({ t: 'cae', v: -v }); if (q.esp === 'resorte' && this.mareo <= 0) { this.vy = RESORTE; this.sup = null; this.alzado = false; this.ev.push({ t: 'resorte', p: q }); } }
    }
    if (this.sup) { if (N.pisa(this.sup, T)) this.ev.push({ t: 'rompe', i: this.sup.i }); this.maxY = Math.max(this.maxY, this.y); }
    // trampas
    if (this.inmune <= 0) { const g = N.golpe(this.x, this.y, this.z, T); if (g) { if (this.escudo > 0) { this.inmune = 0.5; this.ev.push({ t: 'bloquea' }); } else { this.lanza(g.x, g.y, g.z, 0.6); this.ev.push({ t: 'trampa' }); } } }
    if (this.y < polvo(T)) { if (this.rescate > 0 && T < T_CIMA - 6) this.rescata(T); else { this.vivo = false; this.ev.push({ t: 'fuera' }); } }
  }
  /** una vez por torre, un dron devuelve al que se cayó al anillo más bajo que todavía aguanta un rato */
  rescata(T) {
    const N = this.N; let c = null; for (const s of N.pisos) { c = (s.cunas || []).filter(p => p.tCae > T + 7); if (c.length) break; } if (!c || !c.length) { this.vivo = false; this.ev.push({ t: 'fuera' }); return; }
    const a = Math.atan2(this.z, this.x), p = c.reduce((m, q) => Math.abs(giroCorto(q.a - a)) < Math.abs(giroCorto(m.a - a)) ? q : m); this.rescate--; this.x = Math.cos(p.a) * 10.7; this.z = Math.sin(p.a) * 10.7; this.y = p.y + 2.2; this.vx = this.vy = this.vz = 0; this.sup = null; this.mareo = 0; this.inmune = 2; this.quien = -1; this.ev.push({ t: 'rescate' });
  }
  sube(q, T) { this.sup = q; this.y = this.N.altura(q, T); this.vy = 0; this.alzado = false; }
  lanza(x, y, z, mareo) { this.vx = x; this.vy = y; this.vz = z; this.sup = null; this.coyote = 0; this.alzado = false; this.mareo = mareo; this.inmune = 0.95; }
  /** empujón de otro robot; devuelve false si el escudo lo frenó */
  recibe(dx, dz, f, quien, T) {
    if (!this.vivo || this.inmune > 0) return false; if (this.escudo > 0) { this.ev.push({ t: 'bloquea' }); return false; }
    this.lanza(dx * f, 4.6, dz * f, 0.5); this.quien = quien; this.tQuien = T; this.ev.push({ t: 'empujado' }); return true;
  }
  empuja() { if (!this.vivo || this.espEmp > 0 || this.mareo > 0) return false; this.espEmp = ESPERA_EMP; this.empujando = 0.28; this.vx += Math.sin(this.rumbo) * 4; this.vz += Math.cos(this.rumbo) * 4; this.ev.push({ t: 'empuja' }); return true; }
  /** a quién alcanza el empujón: lista de [índice, dx, dz] */
  alcanza(otros) { const L = [], fx = Math.sin(this.rumbo), fz = Math.cos(this.rumbo); for (const o of otros) { if (!o.vivo || Math.abs(o.y - this.y) > 1.5) continue; const x = o.x - this.x, z = o.z - this.z, d = Math.hypot(x, z); if (d > ALCANCE || d > 0.4 && (x * fx + z * fz) / d < 0.35) continue; const k = d > 0.2 ? 0.5 : 0; const nx = fx + x / (d || 1) * k, nz = fz + z / (d || 1) * k, n = Math.hypot(nx, nz) || 1; L.push([o.i, nx / n, nz / n]); } return L; }
  usa() {
    const q = this.objeto; if (!q || !this.vivo || this.mareo > 0) return ''; this.objeto = '';
    if (q === 'cohete') { this.vy = 18.5; this.sup = null; this.alzado = false; } else if (q === 'escudo') this.escudo = 6; else if (q === 'globo') { this.globo = 5.5; if (!this.sup) this.vy = Math.max(this.vy, 7); }
    this.ev.push({ t: 'usa', q }); return q;
  }
  /** no se amontonan: cada quien se corre de los que tiene encima */
  separa(otros) { if (!this.vivo) return; for (const o of otros) { if (o.i === this.i || !o.vivo || Math.abs(o.y - this.y) > 1.2) continue; const x = this.x - o.x, z = this.z - o.z, d = Math.hypot(x, z); if (d < 0.8 && d > 0.001) { const k = (0.8 - d) * 0.12 / d; this.x += x * k; this.z += z * k; } } }
}

// ───────── bots ─────────
const NOMBRES = ['Tuerquita', 'Chispa', 'Bip-Bop', 'Latita', 'Don Tornillo', 'Rulemán', 'Wifi', 'Píxel', 'Cable Suelto', 'Turbo', 'Bujía', 'Resortín', 'Abollado', 'Señor Clavija', 'Zumbido', 'Mini Mega', 'Óxido', 'Batería Baja'];
export const nombresBots = (n, R) => { const L = NOMBRES.slice(), s = []; while (s.length < n && L.length) s.push(L.splice(Math.floor(R() * L.length), 1)[0]); return s; };
export const NIVELES = [{ id: 0, nombre: 'Tranquilos', piensa: 0.62, falla: 0.2, vel: 0.74, malo: 0.10 }, { id: 1, nombre: 'Normales', piensa: 0.36, falla: 0.1, vel: 0.86, malo: 0.3 }, { id: 2, nombre: 'Salvajes', piensa: 0.14, falla: 0.035, vel: 0.98, malo: 0.75 }];

export class Bot {
  constructor(c, nivel, R) { this.c = c; this.R = R; const n = NIVELES[nivel] || NIVELES[1], q = 0.82 + R() * 0.36; this.piensa = n.piensa / q; this.falla = n.falla / q; this.vel = lim(n.vel * (0.94 + R() * 0.12), 0.5, 1); this.malo = n.malo; this.esp = 0.2 + R() * 1.2; this.ult = null; this.meta = null; this.des = [0, 0]; this.tVago = 0; this.tMalo = 1; this.lado = R() < 0.5 ? 0 : 1; this.tQuieto = 0; }
  paso(T, otros) {
    const c = this.c, e = c.ent, R = this.R, dt = PASO, N = c.N; e.x = e.z = 0; e.suelta = false; if (!c.vivo || T < 0 || c.mareo > 0) return null;
    let sale = null; this.tMalo -= dt; this.tVago -= dt;
    // objetos: el cohete y el globo se guardan para una emergencia
    if (c.objeto) { const mal = !c.sup && c.vy < -9; if ((c.objeto === 'cohete' || c.objeto === 'globo') && mal || c.objeto === 'escudo' && R() < 0.01) sale = 'usa'; else if (c.objeto === 'onda' && otros.filter(o => o.vivo && Math.hypot(o.x - c.x, o.z - c.z) < 4 && Math.abs(o.y - c.y) < 2).length >= 2 && R() < 0.008) sale = 'usa'; }
    if (this.tMalo <= 0 && c.sup) { this.tMalo = 0.35; if (R() < this.malo && c.alcanza(otros).length) sale = sale || 'empuja'; }
    const p = c.sup;
    if (!p) { // en el aire: apunta a la meta y frena para no pasarse
      if (this.meta && this.meta.esp === 'resorte' && c.vy > 9) this.siguiente(this.meta);
      const m = this.meta; let q = m && N.centro(m, T + 0.2);
      if (!m || c.y < q.y - 2.5) { const s = this.salva(T); if (s) q = N.centro(s, T + 0.2); else return sale; }
      const t = lim((c.vy + Math.sqrt(Math.max(0, c.vy * c.vy + 50 * Math.max(0, c.y - q.y)))) / 25, 0.12, 1.2), k = m && m.forma === 'caja' ? 1 : 0.3; e.x = (q.x + this.des[0] * k - c.x) / t / VEL; e.z = (q.z + this.des[1] * k - c.z) / t / VEL; return sale;
    }
    if (p !== this.ult) { this.ult = p; this.esp = p.anillo || p.forma === 'hex' || N.martillos.some(m => m.p === p) ? 0 : this.piensa * (0.4 + R() * 1.2); this.meta = null; if (p.esp === 'grieta') this.esp = Math.min(this.esp, 0.45); const f = R() < this.falla ? 1.9 : 0.35; this.des = [(R() - 0.5) * f, (R() - 0.5) * f]; }
    if (p.forma === 'hex') { this.enCima(T, otros); return sale; }
    const a = Math.atan2(c.z, c.x), r = Math.hypot(c.x, c.z);
    if (p.forma === 'cuna') {
      // brazo que se acerca: saltarlo
      for (const b of N.barras) if (b.k === p.k && T < b.tCae) for (let n = 0; n < b.n; n++) { const d = giroCorto(a - N.barra(b, T, n)) * Math.sign(b.v), t = d / Math.abs(b.v); if (d > 0 && t < 0.24 + this.falla * 0.5 * R() && R() > this.falla) e.salta = true; }
      const S = N.pisos[p.k].salidas; let m = null, mejor = 99;
      for (const s of S) for (const w of [-1, 1]) { let d = giroCorto(s.a - a) * w; if (d < -0.12) d += Math.PI * 2; d = Math.max(0, d); let pena = 0; for (let g = 0.25; g < d; g += 0.26) if (!N.suelo(Math.cos(a + g * w) * 10.6, Math.sin(a + g * w) * 10.6, p.y - 0.4, p.y + 0.4, T, 0)) pena += 1.2; if (d + pena < mejor) { mejor = d + pena; m = { s, w, d }; } }
      const q = N.centro(m.s.p, T + 0.4), cerca = Math.hypot(q.x - c.x, q.z - c.z);
      if (m.d < 0.2 || cerca < 4.4) { this.meta = m.s.p; if (Math.abs(r - 10.7) > 0.9 && cerca > 3.6) this.ve(Math.cos(a) * 10.7, Math.sin(a) * 10.7); else this.salta(q, T, cerca); }
      else { const g = a + m.w * 0.3, rr = 10.6; this.ve(Math.cos(g) * rr, Math.sin(g) * rr); if (!N.suelo(c.x + c.vx * 0.13, c.z + c.vz * 0.13, p.y - 0.4, p.y + 0.4, T, 0.1)) { e.salta = true; } }
      return sale;
    }
    // en un camino: esperar un instante y saltar al siguiente paso
    this.esp -= dt; if (this.esp > 0) { const q = N.centro(p, T); if (Math.hypot(q.x - c.x, q.z - c.z) > 0.4) this.ve(q.x, q.z, 0.5); return sale; }
    const q = this.siguiente(p, T + 0.55);
    // si adelante hay un martillo, espera a que esté lejos del centro
    const h = N.martillos.find(m => m.p === this.meta || m.p === p && !this.meta.camino); if (h && h.p !== p && T < h.tCae && R() > this.falla * 0.15) { const v = t => Math.sin(h.w * (T + t) + h.f); if (Math.abs(v(0.6)) < 0.62 || Math.abs(v(0.95)) < 0.5) return sale; }
    if (this.meta.i !== undefined && !N.firme(this.meta, T + 0.55) && p.esp !== 'grieta') return sale;
    this.salta(q, T, Math.hypot(q.x - c.x, q.z - c.z)); return sale;
  }
  /** la meta después de p: el paso que sigue o, al final del camino, el anillo de arriba */
  siguiente(p, T = 0) {
    const N = this.c.N; if (p.sig !== undefined) { this.meta = N.pl[p.sig]; return N.centro(this.meta, T); }
    const y = (p.k + 1) * 9; this.meta = { forma: 'cuna', a: p.subeA, y }; return { x: Math.cos(p.subeA) * 10.7, z: Math.sin(p.subeA) * 10.7, y };
  }
  ve(x, z, v = 1) { const c = this.c, dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz) || 1; c.ent.x = dx / l * this.vel * v; c.ent.z = dz / l * this.vel * v; }
  salta(q, T, d) { const c = this.c, N = c.N; this.ve(q.x, q.z); const borde = !N.sobre(c.sup, c.x + c.ent.x * 0.55, c.z + c.ent.z * 0.55, T, 0); if (borde || d < 2.6) { if (d < 6.2) c.ent.salta = true; else if (c.sup.forma === 'caja') c.ent.x = c.ent.z = 0; } }
  salva(T) { const c = this.c, N = c.N; let m = null, b = 1e9; const k0 = lim(Math.floor((c.y - 12) / 9), 0, 10), k1 = lim(Math.floor(c.y / 9), 0, 10); for (let k = k0; k <= k1; k++) for (const p of N.pisos[k].pl) { if (p.y > c.y - 0.3 || !N.firme(p, T + 0.6)) continue; const q = N.centro(p, T), d = Math.hypot(q.x - c.x, q.z - c.z) + (c.y - p.y) * 0.45; if (d < b) { b = d; m = p; } } return m; }
  /** en la corona: buscar baldosas que duren, moverse y molestar */
  enCima(T, otros) {
    const c = this.c, N = c.N, R = this.R, dura = p => N.cae(p) - T;
    if (this.tVago <= 0 || !this.meta || this.meta.forma !== 'hex' || dura(this.meta) < 0.5 || Math.hypot(...[N.centro(this.meta, T)].map(q => [q.x - c.x, q.z - c.z])[0]) < 0.5) {
      this.tVago = 0.5 + R() * 0.9; let m = null, b = -1e9; for (const p of N.corona) { if (p === c.sup || dura(p) < 0.8 || p.rota !== undefined) continue; const q = N.centro(p, T), d = Math.hypot(q.x - c.x, q.z - c.z); if (d > 6.5) continue; const v = Math.min(14, dura(p)) * (0.5 + R() * (0.5 + this.falla * 4)) - d * 1.3; if (v > b) { b = v; m = p; } }
      if (R() < this.malo * 0.4) { const o = otros.find(o => o.vivo && Math.hypot(o.x - c.x, o.z - c.z) < 5 && Math.abs(o.y - c.y) < 1); if (o) { const s = N.suelo(o.x, o.z, c.y - 0.3, c.y + 0.3, T); if (s && dura(s) > 0.6) m = s; } } this.meta = m || this.meta;
    }
    if (!this.meta || this.meta.forma !== 'hex') return; if (T < 0) return; const q = N.centro(this.meta, T); if (Math.hypot(q.x - c.x, q.z - c.z) > 0.3) this.ve(q.x, q.z, T < N.corona[0].tCae - 4 ? 0.45 : 1);
    if (!N.suelo(c.x + c.vx * 0.14, c.z + c.vz * 0.14, c.y - 0.4, c.y + 0.4, T, 0.1)) c.ent.salta = true;
  }
}
/** lugares de salida, repartidos alrededor de la base */
export function salida(i, n, N) { const a = i / n * Math.PI * 2 + (N.semilla % 100) / 30; return { x: Math.cos(a) * 13.2, z: Math.sin(a) * 13.2, a }; }
