/* El Impostor de la Pizzería · plano del local: paredes, estaciones, choques, quién ve a quién y caminos de los bots.
   Medidas en metros: x hacia la derecha, z hacia la cámara. No depende de la pantalla, así se puede probar en Node. */
export const LIM = { x0: -13, x1: 13, z0: -8, z1: 8 };
export const RADIO = 0.36, ALCANCE = 1.05;
const caja = (x, z, w, d) => ({ x, z, w, d });
const muroV = (x, a, b) => caja(x, (a + b) / 2, 0.3, b - a), muroH = (z, a, b) => caja((a + b) / 2, z, b - a, 0.3);

/** paredes de adentro: tapan la vista. Los huecos son las puertas */
export const MUROS = [
  muroV(-5, -8, -4.9), muroV(-5, -2.7, 3.4), muroV(-5, 5.6, 8),
  muroH(1.6, -13, -10), muroH(1.6, -7.8, -5),
  muroV(6, -8, -3.6), muroV(6, -0.4, 2), muroV(6, 4.4, 8)
];

export const ING = [
  { id: 'masa', nombre: 'Masa', icono: '🫓' }, { id: 'salsa', nombre: 'Salsa', icono: '🍅' }, { id: 'queso', nombre: 'Queso', icono: '🧀' },
  { id: 'pepperoni', nombre: 'Pepperoni', icono: '🍖' }, { id: 'champi', nombre: 'Champiñón', icono: '🍄' }, { id: 'pina', nombre: 'Piña', icono: '🍍' }, { id: 'oliva', nombre: 'Aceituna', icono: '🫒' }
];
const BASE = 7; // masa + salsa + queso
export const RECETAS = [
  { m: BASE, nombre: 'Margarita' }, { m: BASE | 8, nombre: 'Pepperoni' }, { m: BASE | 16, nombre: 'Del Bosque' }, { m: BASE | 32, nombre: 'La Polémica' }, { m: BASE | 64, nombre: 'Verde Oliva' },
  { m: BASE | 8 | 16, nombre: 'Súper YEFREE' }, { m: BASE | 8 | 32, nombre: 'Tropical' }, { m: BASE | 8 | 64, nombre: 'Volcán' }, { m: BASE | 16 | 64, nombre: 'Jardín' }, { m: BASE | 16 | 32, nombre: 'Marciana' }
];
export const ingredientes = m => ING.map((g, i) => i).filter(i => m & (1 << i));

const est = (id, tipo, x, z, w, d, o) => Object.assign({ id, tipo, x, z, w, d }, o);
export const ESTACIONES = [
  est('c_masa', 'caja', -1.8, 7.35, 1.6, 1, { ing: 0 }), est('c_salsa', 'caja', 1.4, 7.35, 1.6, 1, { ing: 1 }), est('c_queso', 'caja', -6.3, 0.95, 1.8, 0.95, { ing: 2 }),
  est('c_pepperoni', 'caja', -11.4, -7.35, 1.6, 1, { ing: 3 }), est('c_champi', 'caja', -8.8, 7.35, 1.6, 1, { ing: 4 }), est('c_pina', 'caja', -8.2, -7.35, 1.6, 1, { ing: 5 }), est('c_oliva', 'caja', -12.35, -2.6, 1, 1.6, { ing: 6 }),
  est('mesa0', 'mesa', -2.2, 0.3, 1.8, 1.2, { n: 0 }), est('mesa1', 'mesa', 0.7, 0.3, 1.8, 1.2, { n: 1 }), est('mesa2', 'mesa', 3.6, 0.3, 1.8, 1.2, { n: 2 }),
  est('horno0', 'horno', -1.7, -7.1, 2.1, 1.6, { n: 0 }), est('horno1', 'horno', 1.2, -7.1, 2.1, 1.6, { n: 1 }),
  est('entrega', 'entrega', 6, -2, 0.9, 3.2), est('basura', 'basura', 4.9, 7.2, 0.9, 0.9), est('olfa', 'olfa', -4.3, -1.1, 1, 1.4),
  est('gas', 'averia', 4.3, -7.6, 1, 0.6, { av: 'gas' }), est('luz', 'averia', -12.65, 5, 0.5, 1.5, { av: 'luz' }), est('imp', 'averia', 8.4, -7.4, 1.1, 0.9, { av: 'imp' }),
  est('campana', 'campana', 9.6, 1.2, 1.3, 1.3)
];
export const EST = Object.fromEntries(ESTACIONES.map(e => [e.id, e]));
/** muebles que solo estorban */
export const MUEBLES = [caja(10.4, -4.6, 1.7, 1.7), caja(11.2, 5.8, 1.7, 1.7), caja(8.5, 6.4, 1.7, 1.7)];
export const SALAS = { despensa: 'la despensa', bodega: 'la bodega', cocina: 'la cocina', comedor: 'el comedor' };
export const salaDe = (x, z) => x < -5 ? (z < 1.6 ? 'despensa' : 'bodega') : x < 6 ? 'cocina' : 'comedor';

const SOLIDOS = [...MUROS, ...ESTACIONES, ...MUEBLES];
/** saca un círculo de adentro de los muebles y paredes; devuelve [x, z] */
export function choca(x, z, r = RADIO) {
  for (let k = 0; k < 2; k++) for (const s of SOLIDOS) {
    const hw = s.w / 2, hd = s.d / 2, dx = x - s.x, dz = z - s.z, px = Math.max(-hw, Math.min(hw, dx)), pz = Math.max(-hd, Math.min(hd, dz)), ex = dx - px, ez = dz - pz, d2 = ex * ex + ez * ez;
    if (d2 >= r * r) continue;
    if (d2 > 1e-9) { const d = Math.sqrt(d2), q = (r - d) / d; x += ex * q; z += ez * q; }
    else { const sx = hw - Math.abs(dx), sz = hd - Math.abs(dz); if (sx < sz) x = s.x + Math.sign(dx || 1) * (hw + r); else z = s.z + Math.sign(dz || 1) * (hd + r); }
  }
  return [Math.max(LIM.x0 + r, Math.min(LIM.x1 - r, x)), Math.max(LIM.z0 + r, Math.min(LIM.z1 - r, z))];
}
/** ¿una línea recta cruza una caja? (con margen) */
function cruza(s, ax, az, bx, bz, g = 0) {
  let t0 = 0, t1 = 1;
  for (const [a, b, c, h] of [[ax, bx, s.x, s.w / 2 + g], [az, bz, s.z, s.d / 2 + g]]) {
    const d = b - a; if (Math.abs(d) < 1e-9) { if (Math.abs(a - c) > h) return false; continue; }
    let u = (c - h - a) / d, v = (c + h - a) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
export const seVen = (ax, az, bx, bz) => !MUROS.some(s => cruza(s, ax, az, bx, bz));
const libre = (ax, az, bx, bz) => !SOLIDOS.some(s => cruza(s, ax, az, bx, bz, RADIO + 0.02));

/** distancia de un punto al borde de una estación */
export function lejos(e, x, z) { return Math.hypot(Math.max(0, Math.abs(x - e.x) - e.w / 2), Math.max(0, Math.abs(z - e.z) - e.d / 2)); }

// ───────── caminos: rejilla de medio metro con A* y atajos en línea recta ─────────
const P = 0.5, NX = Math.round((LIM.x1 - LIM.x0) / P) + 1, NZ = Math.round((LIM.z1 - LIM.z0) / P) + 1;
const cx = i => LIM.x0 + (i % NX) * P, cz = i => LIM.z0 + Math.floor(i / NX) * P;
const PASA = new Uint8Array(NX * NZ).map((_, i) => { const x = cx(i), z = cz(i); return x > LIM.x0 + RADIO && x < LIM.x1 - RADIO && z > LIM.z0 + RADIO && z < LIM.z1 - RADIO && !SOLIDOS.some(s => Math.hypot(Math.max(0, Math.abs(x - s.x) - s.w / 2), Math.max(0, Math.abs(z - s.z) - s.d / 2)) < RADIO + 0.03) ? 1 : 0; });
function cercana(x, z) { let m = -1, md = 1e9; for (let i = 0; i < PASA.length; i++) if (PASA[i]) { const d = (cx(i) - x) ** 2 + (cz(i) - z) ** 2; if (d < md) { md = d; m = i; } } return m; }
export function camino(ax, az, bx, bz) {
  if (libre(ax, az, bx, bz)) return [[bx, bz]];
  const a = cercana(ax, az), b = cercana(bx, bz), g = new Float32Array(PASA.length).fill(1e9), de = new Int32Array(PASA.length).fill(-1), ab = new Set([a]), h = i => Math.hypot(cx(i) - cx(b), cz(i) - cz(b)); g[a] = 0;
  while (ab.size) {
    let n = -1, f = 1e9; for (const i of ab) { const q = g[i] + h(i); if (q < f) { f = q; n = i; } }
    if (n === b) break; ab.delete(n); const x = n % NX, z = (n / NX) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue; const m = Z * NX + X;
      if (!PASA[m] || (dx && dz && (!PASA[z * NX + X] || !PASA[Z * NX + x]))) continue;
      const c = g[n] + (dx && dz ? 1.414 : 1) * P; if (c < g[m] - 1e-6) { g[m] = c; de[m] = n; ab.add(m); }
    }
  }
  const L = [[bx, bz]]; for (let i = b; i >= 0 && i !== a; i = de[i]) L.unshift([cx(i), cz(i)]);
  const R = []; let ox = ax, oz = az; for (let i = 0; i < L.length;) { let k = i; for (let j = Math.min(L.length - 1, i + 14); j > i; j--) if (libre(ox, oz, L[j][0], L[j][1])) { k = j; break; } R.push(L[k]); [ox, oz] = L[k]; i = k + 1; }
  return R;
}
/** desde dónde se usa una estación: el lado libre más cercano */
export function puesto(e, x, z) {
  const s = 0.5, C = [[e.x, e.z + e.d / 2 + s], [e.x, e.z - e.d / 2 - s], [e.x + e.w / 2 + s, e.z], [e.x - e.w / 2 - s, e.z]].filter(([a, b]) => a > LIM.x0 + RADIO && a < LIM.x1 - RADIO && b > LIM.z0 + RADIO && b < LIM.z1 - RADIO && !SOLIDOS.some(q => q !== e && lejos(q, a, b) < RADIO) && salaDe(a, b) === (e.id === 'entrega' ? 'cocina' : salaDe(e.x, e.z)));
  let m = C[0], d = 1e9; for (const c of C) { const q = Math.hypot(c[0] - x, c[1] - z); if (q < d) { d = q; m = c; } } return m;
}
