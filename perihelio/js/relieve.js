// Perihelio · relieve: la misma función de altura en JavaScript (choques) y en GLSL (dibujo).
// altura = mapa real (curva B cúbica) + detalle inventado por octavas de ruido y cráteres hasta medio metro
import { V, limita, suave } from './base.js';
import { POR } from './cuerpos.js';
export const MEDIO = Math.PI / 2;
// caras del cubo: dirección = C + s·U + t·V (t = −1 en la primera fila), igual que los cubemaps de GL
export const CARAS = [
  { C: [1, 0, 0], U: [0, 0, -1], V: [0, -1, 0] }, { C: [-1, 0, 0], U: [0, 0, 1], V: [0, -1, 0] }, { C: [0, 1, 0], U: [1, 0, 0], V: [0, 0, 1] },
  { C: [0, -1, 0], U: [1, 0, 0], V: [0, 0, -1] }, { C: [0, 0, 1], U: [1, 0, 0], V: [0, -1, 0] }, { C: [0, 0, -1], U: [-1, 0, 0], V: [0, -1, 0] }];
export function caraDe(d) { const a = Math.abs(d[0]), b = Math.abs(d[1]), c = Math.abs(d[2]); const f = a >= b && a >= c ? (d[0] > 0 ? 0 : 1) : b >= c ? (d[1] > 0 ? 2 : 3) : d[2] > 0 ? 4 : 5, F = CARAS[f], k = 1 / V.punto(d, F.C); return [f, V.punto(d, F.U) * k, V.punto(d, F.V) * k]; }

// ───── carácter del suelo de cada mundo ─────
// H, Hb: suavidad del detalle por encima y por debajo de Lb metros · sm: pendiente mínima a escala pequeña · cr: cráteres · ero: erosión · rid: crestas · amp: fuerza del detalle · bl: bloques · tono: colores del suelo cercano
const R0 = { H: 1, Hb: 1.07, Lb: 300, sm: .016, cr: 1, ero: 0, rid: 0, amp: .62, bl: 0, fres: .35, var: .12 };
export const SUELO = {
  luna: { ...R0 }, mercurio: { ...R0, cr: .95 }, calisto: { ...R0, cr: .9, fres: .7, sm: .05 }, ganimedes: { ...R0, cr: .45, fres: .5 }, mimas: { ...R0 }, tetis: { ...R0, cr: .8, fres: .1 }, dione: { ...R0, cr: .7, fres: .1 }, rea: { ...R0, cr: .9, fres: .1 }, japeto: { ...R0, cr: .9 }, miranda: { ...R0, cr: .5, rid: .3, sm: .06 }, ariel: { ...R0, cr: .5 }, umbriel: { ...R0 }, titania: { ...R0, cr: .7 }, oberon: { ...R0, cr: .9 }, caronte: { ...R0, cr: .5 }, ceres: { ...R0, cr: .8 }, vesta: { ...R0, cr: .9, sm: .05 },
  fobos: { ...R0, cr: .8, sm: .06 }, deimos: { ...R0, cr: .35, sm: .04 }, eros: { ...R0, cr: .7, sm: .07, bl: .25 }, bennu: { ...R0, cr: .1, sm: .14, bl: 1, H: .8, Hb: .8 }, encke: { ...R0, cr: .1, sm: .12, bl: .7 }, chury: { ...R0, cr: .08, sm: .1, bl: .6 }, halley: { ...R0, cr: .15, sm: .1, bl: .6 },
  marte: { ...R0, H: .9, Hb: 1.08, Lb: 200, amp: .85, cr: .16, ero: .55, rid: .35, sm: .02, fres: -.05, var: .16 }, venus: { ...R0, cr: .015, ero: .35, rid: .2, sm: .045, amp: .6 }, tierra: { ...R0, H: .74, Hb: 1.12, Lb: 90, amp: 1.55, cr: 0, ero: .32, rid: .92, rl: .45, sm: .006, var: .3 }, titan: { ...R0, cr: .01, ero: .5, rid: .1, sm: .022, amp: .7 },
  io: { ...R0, cr: 0, rid: .25, sm: .03, amp: .8 }, europa: { ...R0, cr: .02, rid: .7, sm: .04 }, encelado: { ...R0, cr: .15, rid: .5, sm: .03, fres: .05 }, triton: { ...R0, cr: .05, rid: .3, sm: .035 }, pluton: { ...R0, cr: .18, rid: .2, sm: .035 }
};
// giros fijos para que las octavas no se alineen
const rot = (a, b, c) => { const [x, y, z] = [a, b, c], cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z); return [cy * cz, cy * sz, -sy, sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy, cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy]; }; // por filas
export const GIROS = [rot(.3, .7, 1.1), rot(1.9, .4, 2.3), rot(2.6, 1.3, .5), rot(.9, 2.1, 1.7)];
const gira = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const giraT = (M, v) => [M[0] * v[0] + M[3] * v[1] + M[6] * v[2], M[1] * v[0] + M[4] * v[1] + M[7] * v[2], M[2] * v[0] + M[5] * v[1] + M[8] * v[2]];

// ───── escalera de escalas de un mundo ─────
export const TX = 128, FIN = .32; // texeles por loseta y tamaño del texel más fino (m)
export function escalas(id, meta) { // meta: fila de mundos.json
  const c = POR[id], S = SUELO[id] || R0, R = c.r, n = meta && meta.n ? meta.n : 256, tx = MEDIO * R / n, rug = meta ? meta.rug : 0, oct = [], cra = []; const L0 = tx * 1.55; let L = L0; for (let k = 0; k < 18 && L > FIN * 1.6; k++) { oct.push({ L, rd: S.rid * suave(25 * (S.rl || 1), 260 * (S.rl || 1), L), a: Math.pow(Math.max(L, S.Lb) / L0, S.H) * Math.pow(Math.min(L, S.Lb) / S.Lb, S.Hb) * S.amp, m: S.sm * L, M: k & 3, s: 17 + k }); L /= 2.03; }
  if (S.cr > 0) { let C = tx * 9; for (let k = 0; k < 14 && C > 3.2; k++) { cra.push({ L: C, M: (k + 1) & 3, s: 101 + k, p: .7 + .3 * suave(20, 1800, C), q: Math.min(1, Math.pow(900 / C, .85)) }); C /= 2.17; } }
  const lmax = Math.max(0, Math.ceil(Math.log2(MEDIO * R / (TX * FIN)))); return { id, R, S, tx, n, oct, cra, lmax, rug, lo: meta ? meta.lo : 0, hi: meta ? meta.hi : 0, res: meta ? meta.R : 0, L0 };
}
// peso de una octava según el tamaño del texel que la va a mostrar
export const pesoOct = (L, d) => suave(1.15, 2.4, L / d), pesoCra = (L, d) => suave(7, 15, L / d);

// ───── ruido entero ─────
const hh = (x, y, z, s) => { let h = Math.imul(x, 0x8da6b343) ^ Math.imul(y, 0xd8163841) ^ Math.imul(z, 0xcb1ab31f) ^ Math.imul(s, 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const h1 = (x, y, z, s) => (hh(x, y, z, s) >>> 8) / 16777216;
const N = [0, 0, 0, 0];
export function ruido(q, s) { // valor −1…1 y gradiente por celda
  const x = Math.floor(q[0]), y = Math.floor(q[1]), z = Math.floor(q[2]), a = q[0] - x, b = q[1] - y, c = q[2] - z, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), w = c * c * c * (c * (c * 6 - 15) + 10), du = 30 * a * a * (a * (a - 2) + 1), dv = 30 * b * b * (b * (b - 2) + 1), dw = 30 * c * c * (c * (c - 2) + 1);
  const A = h1(x, y, z, s), B = h1(x + 1, y, z, s), C = h1(x, y + 1, z, s), D = h1(x + 1, y + 1, z, s), E = h1(x, y, z + 1, s), F = h1(x + 1, y, z + 1, s), G = h1(x, y + 1, z + 1, s), H = h1(x + 1, y + 1, z + 1, s), k1 = B - A, k2 = C - A, k3 = E - A, k4 = A - B - C + D, k5 = A - C - E + G, k6 = A - B - E + F, k7 = -A + B + C - D + E - F - G + H;
  N[0] = -1 + 2 * (A + k1 * u + k2 * v + k3 * w + k4 * u * v + k5 * v * w + k6 * w * u + k7 * u * v * w); N[1] = 2 * du * (k1 + k4 * v + k6 * w + k7 * v * w); N[2] = 2 * dv * (k2 + k5 * w + k4 * u + k7 * w * u); N[3] = 2 * dw * (k3 + k6 * u + k5 * v + k7 * u * v); return N;
}
// detalle inventado: u = dirección, sig = rugosidad del mapa (m), masc = 0…1
export function detalle(E, u, sig, masc, d = FIN) {
  const R = E.R, S = E.S; let h = 0, g = [0, 0, 0]; if (masc <= 0) return 0;
  for (const o of E.oct) {
    const w = pesoOct(o.L, d); if (w <= 0) break; const M = GIROS[o.M], k = R / o.L, q = gira(M, [u[0] * k, u[1] * k, u[2] * k]), n = ruido(q, o.s); let v = n[0], gr = [n[1], n[2], n[3]]; const rid = o.rd * limita(sig / 60, 0, 1); if (rid > 0) { const a = Math.sqrt(v * v + .008), r = 1 - 2.6 * a, sg = -2.6 * v / a; gr = [gr[0] * (1 - rid + rid * sg), gr[1] * (1 - rid + rid * sg), gr[2] * (1 - rid + rid * sg)]; v = v * (1 - rid) + r * rid; } if (S.bl > 0) { const a = Math.sqrt(v * v + .004), b = 1.7 * a - .5, sg = 1.7 * v / a, B = S.bl; gr = [gr[0] * (1 - B + B * sg), gr[1] * (1 - B + B * sg), gr[2] * (1 - B + B * sg)]; v = v * (1 - B) + b * B; }
    const A = Math.hypot(sig * o.a, o.m) * w * masc, G = giraT(M, gr), e = A / o.L; g[0] += G[0] * e; g[1] += G[1] * e; g[2] += G[2] * e; const c = V.punto(g, u), q2 = V.largo2(g) - c * c; h += A * v / (1 + S.ero * 4 * q2);
  }
  if (S.cr > 0) { const al = suave(.05, .3, sig / Math.max(E.rug, 1e-6)); for (const c of E.cra) { const w = pesoCra(c.L, d); if (w <= 0) break; h += crater(E, u, c, S.cr * (c.q + (1 - c.q) * al))[0] * w * masc; } }
  return h;
}
const ESQ = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
function crater(E, u, c, den) { // altura y brillo de los cráteres de una escala
  const M = GIROS[c.M], k = E.R / c.L, n = gira(M, u), q = [n[0] * k, n[1] * k, n[2] * k], b = [Math.floor(q[0] - .5), Math.floor(q[1] - .5), Math.floor(q[2] - .5)]; let h = 0, br = 0;
  for (const e of ESQ) {
    const x = b[0] + e[0], y = b[1] + e[1], z = b[2] + e[2], a = hh(x, y, z, c.s), a2 = hh(x, y, z, c.s + 57); const ex = limita((den - (a2 & 1023) / 1024) * 12, 0, 1); if (ex <= 0) continue; const p = [x + (a & 1023) / 1024 - q[0], y + ((a >>> 10) & 1023) / 1024 - q[1], z + ((a >>> 20) & 1023) / 1024 - q[2]], pn = V.punto(p, n), t2 = V.largo2(p) - pn * pn, de = pn + t2 / (2 * k); if (Math.abs(de) >= .5) continue; const r = .25 / Math.sqrt(1 + 3 * ((a2 >>> 10) & 1023) / 1024), X = Math.sqrt(Math.max(0, t2)) / r; if (X >= 2) continue; const f0 = ((a2 >>> 20) & 1023) / 1024, f = .16 + .84 * f0 * f0, P = .38 * r * c.L * f * c.p * ex, B = P * .34; h += X < 1 ? -P + (P + B) * Math.pow(X, 2.3) : B * Math.pow(2 - X, 3); br += Math.max(0, f0 - .72) * 3.5 * ex * Math.pow(1 - X * .5, 1.5);
  } return [h, br];
}

// ───── mapa real en memoria (para choques) ─────
const bsp = f => { const g = 1 - f, f2 = f * f, f3 = f2 * f; return [g * g * g / 6, (3 * f3 - 6 * f2 + 4) / 6, (-3 * f3 + 3 * f2 + 3 * f + 1) / 6, f3 / 6]; };
export class Terreno {
  constructor(id, meta) { this.id = id; this.meta = meta; this.E = escalas(id, meta); this.basto = null; this.fino = [null, null, null, null, null, null]; this.memo = new Map(); this.zona = null; }
  // basto: { a: Uint16Array (780×520), b: Uint8Array } · fino[f]: Uint8Array (n+4)²
  mapa(u) { // altura y rugosidad del mapa sin detalle
    const [f, s, t] = caraDe(u), B = this.basto, E = this.E; if (!B) return [0, 0]; const W = 780, ox = (f % 3) * 260, oy = (f / 3 | 0) * 260, x = (s * .5 + .5) * 256 + 2 - .5, y = (t * .5 + .5) * 256 + 2 - .5, i = Math.floor(x), j = Math.floor(y), wx = bsp(x - i), wy = bsp(y - j); let h = 0, r = 0;
    for (let b = 0; b < 4; b++) { const yy = oy + limita(j - 1 + b, 0, 259); for (let a = 0; a < 4; a++) { const k = yy * W + ox + limita(i - 1 + a, 0, 259), w = wx[a] * wy[b]; h += B.a[k] * w; r += B.b[k] * w; } } h = E.lo + h / 65535 * (E.hi - E.lo); r /= 255; const sig = r * r * E.rug;
    const F = this.fino[f], n = E.n; if (F && this.meta.n) { const S = n + 4, X = (s * .5 + .5) * n + 1.5, Y = (t * .5 + .5) * n + 1.5, I = Math.floor(X), J = Math.floor(Y), wX = bsp(X - I), wY = bsp(Y - J); let q = 0; for (let b = 0; b < 4; b++) { const yy = limita(J - 1 + b, 0, S - 1) * S; for (let a = 0; a < 4; a++) { const v = (F[yy + limita(I - 1 + a, 0, S - 1)] - 128) / 127; q += v * Math.abs(v) * wX[a] * wY[b]; } } h += q * E.res; } return [h, sig];
  }
  altura(u, d = FIN) { // completa, en metros sobre el radio medio
    const [h0, sig] = this.mapa(u); if (this.zona) { const z = this.zona(u, h0, sig, d); if (z !== null) return z; } if (this.id === 'tierra') { const m = suave(.5, 14, h0); return Math.max(h0, 0) + (h0 > .2 ? Math.max(detalle(this.E, u, sig, m, d), -h0 * .8) : 0); } return h0 + detalle(this.E, u, sig, 1, d);
  }
  rapida(u) { // interpola en una malla de ~0,6 m que se guarda para no repetir cuentas
    const [f, s, t] = caraDe(u), K = Math.pow(2, this.E.lmax) * 64, x = (s * .5 + .5) * K, y = (t * .5 + .5) * K, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, h = (I, J) => { const k = f * 1.8014398509481984e16 / 8 + I * 67108864 + J; let v = this.memo.get(k); if (v === undefined) { const S = I / K * 2 - 1, T = J / K * 2 - 1, F = CARAS[f]; v = this.altura(V.norma([F.C[0] + S * F.U[0] + T * F.V[0], F.C[1] + S * F.U[1] + T * F.V[1], F.C[2] + S * F.U[2] + T * F.V[2]])); if (this.memo.size > 60000) this.memo.clear(); this.memo.set(k, v); } return v; }; return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  }
}

// ───── lo mismo en GLSL ─────
const m3 = M => `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map(i => M[i].toFixed(9)).join(',')})`; // por columnas
export const GLSL_RELIEVE = `
const mat3 GIRO[4] = mat3[4](${GIROS.map(m3).join(',')});
uint hh(ivec3 p, uint s){ uint h = uint(p.x)*0x8da6b343u ^ uint(p.y)*0xd8163841u ^ uint(p.z)*0xcb1ab31fu ^ s*0x9e3779b1u; h ^= h >> 15; h *= 0x2c1b3c6du; h ^= h >> 12; h *= 0x297a2d39u; return h ^ (h >> 15); }
float h1(ivec3 p, uint s){ return float(hh(p, s) >> 8) * (1./16777216.); }
vec4 ruido(ivec3 i0, vec3 f0, uint s){
  vec3 fl = floor(f0), w = f0 - fl; ivec3 i = i0 + ivec3(fl); vec3 u = w*w*w*(w*(w*6.-15.)+10.), du = 30.*w*w*(w*(w-2.)+1.);
  float a=h1(i,s), b=h1(i+ivec3(1,0,0),s), c=h1(i+ivec3(0,1,0),s), d=h1(i+ivec3(1,1,0),s), e=h1(i+ivec3(0,0,1),s), f=h1(i+ivec3(1,0,1),s), g=h1(i+ivec3(0,1,1),s), h=h1(i+ivec3(1,1,1),s);
  float k1=b-a, k2=c-a, k3=e-a, k4=a-b-c+d, k5=a-c-e+g, k6=a-b-e+f, k7=-a+b+c-d+e-f-g+h;
  return vec4(-1.+2.*(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z), 2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z, k2+k5*u.z+k4*u.x+k7*u.z*u.x, k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
vec4 bsp(float f){ float g=1.-f, f2=f*f, f3=f2*f; return vec4(g*g*g, 3.*f3-6.*f2+4., -3.*f3+3.*f2+3.*f+1., f3)/6.; }
`;
