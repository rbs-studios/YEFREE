/* El Impostor de la Pizzería · todo lo que se ve: el local, las pizzas, los robots cocineros, la vista limitada y las cámaras.
   Solo lee el estado de la partida; nunca lo cambia. */
import * as THREE from 'three';
import { cargarRobot, crearRobot, robotListo } from './arena-robot.js?v=2026.12.25-e';
import { hornear, fundir, MAT_LOTE } from './arena-lote.js?v=2026.12.25-e';
import { ESTACIONES, EST, MUROS, MUEBLES, LIM, ING, RECETAS, ingredientes, seVen, choca } from './impostor-mapa.js';
import { COLORES, T } from './impostor-logica.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z), mez = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => v < a ? a : v > b ? b : v, azar = Math.random;
const giro = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

// ───────── lo que no puedes ver queda a oscuras: un mapa de luz del local que leen todos los materiales ─────────
const LW = 320, LH = 208, MX = 16, MZ = 10.4; // el mapa cubre x ±16, z ±10.4
const luzC = document.createElement('canvas'); luzC.width = LW; luzC.height = LH; const luzX = luzC.getContext('2d'); luzX.fillStyle = '#fff'; luzX.fillRect(0, 0, LW, LH);
const luzT = new THREE.CanvasTexture(luzC); luzT.flipY = false; luzT.generateMipmaps = false; luzT.minFilter = THREE.LinearFilter;
const U = { uLuz: { value: luzT }, uNoche: { value: new THREE.Color(0.2, 0.24, 0.42) }, uFuerza: { value: 0 } };
function conVista(m) {
  if (!m || m.userData.vista) return m; m.userData.vista = true; const antes = m.onBeforeCompile, clave = m.customProgramCacheKey.bind(m)();
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec2 vPiso;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 pisoP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n pisoP = instanceMatrix * pisoP;\n#endif\n vPiso = (modelMatrix * pisoP).xz;');
    s.fragmentShader = 'varying vec2 vPiso; uniform sampler2D uLuz; uniform vec3 uNoche; uniform float uFuerza;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n { float q = texture2D(uLuz, vec2(vPiso.x / ${(MX * 2).toFixed(1)} + 0.5, vPiso.y / ${(MZ * 2).toFixed(1)} + 0.5)).r; gl_FragColor.rgb *= mix(vec3(1.0), mix(uNoche, vec3(1.0), q), uFuerza); }`);
  };
  m.customProgramCacheKey = () => 'vista' + clave; m.needsUpdate = true; return m;
}
conVista(MAT_LOTE);

// ───────── piezas ─────────
const MATS = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0, ...o })); return MATS.get(k); };
const acero = () => mat('#c9d1da', { roughness: 0.32, metalness: 0.55 }), oscuro = () => mat('#2b303c', { roughness: 0.5, metalness: 0.3 }), madera = c => mat(c || '#b0713a', { roughness: 0.8 });
const G = { caja: new THREE.BoxGeometry(1, 1, 1), cil: new THREE.CylinderGeometry(1, 1, 1, 20), bola: new THREE.SphereGeometry(1, 16, 12), cono: new THREE.ConeGeometry(1, 1, 16), dona: new THREE.TorusGeometry(1, 0.2, 8, 24) };
/** junta piezas simples en una sola malla */
class Pieza {
  constructor() { this.L = []; }
  pon(g, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { this.L.push(hornear(typeof g === 'string' ? G[g] : g, m, new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V3(sx, sy, sz)))); return this; }
  geo() { return fundir(this.L); }
  malla(sombra = true) { const m = new THREE.Mesh(this.geo(), MAT_LOTE); m.castShadow = sombra; m.receiveShadow = true; return m; }
}
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };

// ───────── pizzas e ingredientes ─────────
const PZ = new Map();
export function geoPizza(m, c) {
  const k = m + '|' + c; if (PZ.has(k)) return PZ.get(k); const p = new Pieza(), N = c === 2, col = (a, b) => mat(N ? '#1d1917' : c === 1 ? b : a, { roughness: 0.75 }), en = (n, r0, f, g = 0) => { for (let i = 0; i < n; i++) { const a = g + i / n * 6.283, r = r0 * (i % 2 ? 0.55 : 1); f(Math.cos(a) * r, Math.sin(a) * r, a); } };
  p.pon('cil', col('#f3ddb0', '#e2a855'), 0, 0.03, 0, 0.44, 0.05, 0.44); p.pon(new THREE.TorusGeometry(0.42, 0.045, 8, 28), col('#f6e3bb', '#cf8a3c'), 0, 0.055, 0, 1, 1, 1, Math.PI / 2);
  if (m & 2) p.pon('cil', col('#d8321f', '#b92a17'), 0, 0.058, 0, 0.385, 0.012, 0.385);
  if (m & 4) { const Q = c ? 0.36 : 0.34; p.pon('cil', col('#ffdf6b', '#ffc445'), 0, 0.068, 0, Q, 0.014, Q); en(7, 0.33, (x, z) => p.pon('cil', col('#ffe58a', '#ffb93a'), x, 0.069, z, 0.07, 0.014, 0.07)); }
  if (m & 8) en(8, 0.27, (x, z) => { p.pon('cil', col('#c0332b', '#9e241d'), x, 0.082, z, 0.068, 0.016, 0.068); p.pon('cil', col('#d95a4a', '#bb3d30'), x, 0.091, z, 0.05, 0.004, 0.05); }, 0.2);
  if (m & 16) en(7, 0.23, (x, z, a) => { p.pon('cil', col('#efe3cf', '#d8c29c'), x, 0.088, z, 0.05, 0.02, 0.035, 0, a); p.pon('caja', col('#d9c7a8', '#bfa47a'), x + Math.cos(a) * 0.045, 0.088, z + Math.sin(a) * 0.045, 0.05, 0.02, 0.022, 0, -a); }, 0.6);
  if (m & 32) en(8, 0.26, (x, z, a) => p.pon(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 3), col('#ffd83a', '#f5a91f'), x, 0.094, z, 1, 1, 1, 0, a * 3), 1);
  if (m & 64) en(9, 0.25, (x, z) => p.pon(new THREE.TorusGeometry(0.032, 0.015, 6, 12), col('#3f5d2a', '#2d4420'), x, 0.093, z, 1, 1, 1, Math.PI / 2), 0.4);
  const g = p.geo(); PZ.set(k, g); return g;
}
const IG = [];
function geoIng(i) {
  if (IG[i]) return IG[i]; const p = new Pieza();
  if (i === 0) { p.pon('bola', mat('#f4deb2'), 0, 0.12, 0, 0.23, 0.15, 0.23); p.pon('bola', mat('#fff3d6'), 0.05, 0.2, 0.03, 0.12, 0.07, 0.12); }
  if (i === 1) { p.pon('cil', acero(), 0, 0.15, 0, 0.15, 0.3, 0.15); p.pon('cil', mat('#d8321f'), 0, 0.15, 0, 0.156, 0.19, 0.156); p.pon('bola', mat('#ff5a3c'), 0, 0.15, 0.14, 0.07, 0.07, 0.03); }
  if (i === 2) { p.pon(new THREE.CylinderGeometry(0.24, 0.24, 0.17, 24, 1, false, 0, 4.9), mat('#ffd34d'), 0, 0.1, 0); for (const [a, r] of [[0.7, 0.14], [2.2, 0.1], [3.6, 0.16]]) p.pon('bola', mat('#e8a820'), Math.sin(a) * r, 0.185, Math.cos(a) * r, 0.035, 0.012, 0.035); }
  if (i === 3) { p.pon('cil', mat('#a3261f'), 0, 0.1, 0, 0.09, 0.42, 0.09, 0, 0.4, Math.PI / 2); for (const s of [-1, 1]) p.pon('bola', mat('#d95a4a'), s * 0.19, 0.1, -s * 0.08, 0.075, 0.085, 0.085); }
  if (i === 4) for (const [x, z, s] of [[0, 0, 1], [0.16, 0.08, 0.7], [-0.14, 0.09, 0.75]]) { p.pon('cil', mat('#f6ecd9'), x, 0.08 * s, z, 0.05 * s, 0.16 * s, 0.05 * s); p.pon('bola', mat('#c98b5b'), x, 0.17 * s, z, 0.13 * s, 0.09 * s, 0.13 * s); }
  if (i === 5) { p.pon('bola', mat('#f2ae24'), 0, 0.17, 0, 0.15, 0.19, 0.15); for (let k = 0; k < 7; k++) p.pon('cono', mat(k % 2 ? '#3fa34d' : '#2d7f3c'), Math.sin(k) * 0.05, 0.42, Math.cos(k) * 0.05, 0.035, 0.22, 0.035, Math.cos(k) * 0.5, 0, -Math.sin(k) * 0.5); }
  if (i === 6) { p.pon('cil', mat('#9fd3c0', { roughness: 0.2 }), 0, 0.14, 0, 0.14, 0.28, 0.14); p.pon('cil', mat('#e4b545', { metalness: 0.5, roughness: 0.3 }), 0, 0.3, 0, 0.145, 0.05, 0.145); for (let k = 0; k < 8; k++) p.pon('bola', mat('#4b6e2e'), Math.cos(k * 0.785) * 0.12, 0.08 + (k % 2) * 0.1, Math.sin(k * 0.785) * 0.12, 0.045, 0.05, 0.045); }
  return IG[i] = p.geo();
}
let CAL = null; const geoCalcetin = () => CAL || (CAL = new Pieza().pon('cil', mat('#e85fae'), 0, 0.2, 0, 0.075, 0.26, 0.075).pon('cil', mat('#ffffff'), 0, 0.31, 0, 0.082, 0.05, 0.082).pon('cil', mat('#3fd0c9'), 0, 0.2, 0, 0.079, 0.05, 0.079).pon('bola', mat('#e85fae'), 0, 0.06, 0.03, 0.08, 0.07, 0.09).pon('bola', mat('#3fd0c9'), 0, 0.05, 0.14, 0.075, 0.06, 0.1).geo());
const nuevo = g => { const m = new THREE.Mesh(g, MAT_LOTE); m.castShadow = true; return m; };

// ───────── el local ─────────
function piso(E) {
  const cuadros = (a, b, n, px = 64) => lienzo(px * 2, px * 2, (x, w) => { for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { x.fillStyle = (i + k) % 2 ? a : b; x.fillRect(i * px, k * px, px, px); x.strokeStyle = 'rgba(60,30,10,.18)'; x.lineWidth = 2; x.strokeRect(i * px + 1, k * px + 1, px - 2, px - 2); } });
  const tablas = (a, L) => lienzo(256, 256, x => { x.fillStyle = a; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { x.fillStyle = L[i % L.length]; x.fillRect(0, i * 32 + 1, 256, 30); x.fillStyle = 'rgba(40,18,4,.35)'; x.fillRect((i * 97) % 256, i * 32, 2, 32); for (let k = 0; k < 5; k++) { x.fillStyle = 'rgba(60,28,8,.09)'; x.fillRect(0, i * 32 + 4 + k * 6, 256, 1.5); } } });
  const losa = (x0, x1, z0, z1, t, rep, r = 0.6) => { const w = x1 - x0, d = z1 - z0; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / rep, d / rep); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), conVista(new THREE.MeshStandardMaterial({ map: t, roughness: r }))); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; E.add(m); };
  losa(-5, 6, -8, 8, cuadros('#f6ead2', '#d9674e'), 2.2); losa(-13, -5, -8, 1.6, tablas('#8b5a2f', ['#a56d3b', '#9a6434', '#ae7641']), 3); losa(-13, -5, 1.6, 8, cuadros('#7f8ba3', '#6c7890'), 2); losa(6, 13, -8, 8, tablas('#6d3a24', ['#8a4a2d', '#7f4329', '#935233']), 3.2);
  const alf = new THREE.Mesh(new THREE.CircleGeometry(2.75, 48), conVista(new THREE.MeshStandardMaterial({ map: lienzo(256, 256, (x, w) => { for (const [r, c] of [[128, '#a32035'], [116, '#ffd26b'], [110, '#a32035'], [70, '#c23a48'], [62, '#ffd26b'], [58, '#8c1a2d']]) { x.fillStyle = c; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill(); } }), roughness: 0.95 }))); alf.rotation.x = -Math.PI / 2; alf.position.set(9.6, 0.012, 1.2); alf.receiveShadow = true; E.add(alf);
}
function paredes(E) {
  const lad = lienzo(256, 128, (x, w, h) => { x.fillStyle = '#8d4632'; x.fillRect(0, 0, w, h); const C = ['#b9604a', '#c46a50', '#ad5641', '#bd6549']; for (let f = 0; f < 4; f++) for (let i = -1; i < 5; i++) { x.fillStyle = C[(f * 3 + i * 5 + 9) % 4]; x.fillRect(i * 64 + (f % 2) * 32 + 2, f * 32 + 2, 60, 28); } }); lad.wrapS = lad.wrapT = THREE.RepeatWrapping;
  const mL = conVista(new THREE.MeshStandardMaterial({ map: lad, roughness: 0.9 })), p = new Pieza(), crema = mat('#fff0d4'), H = 1.35;
  const muro = (x, z, w, d, h) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, ps = g.attributes.position; for (let i = 0; i < uv.count; i++) { const a = Math.abs(n.getX(i)) > 0.5 ? ps.getZ(i) : ps.getX(i); uv.setXY(i, a / 1.7, (ps.getY(i) + h / 2) / 0.85); } const m = new THREE.Mesh(g, mL); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; E.add(m); p.pon('caja', crema, x, h + 0.05, z, w + 0.1, 0.1, d + 0.1); };
  for (const m of MUROS) muro(m.x, m.z, m.w, m.d, H);
  const L = LIM; muro(0, L.z0 - 0.2, 26.8, 0.4, 2.7); muro(L.x0 - 0.2, 0, 0.4, 16, H); muro(L.x1 + 0.2, -3.6, 0.4, 8.8, H); muro(L.x1 + 0.2, 5.8, 0.4, 4.4, H); muro(0, L.z1 + 0.15, 26.8, 0.3, 0.45);
  // ventanas con la noche afuera, estantes y cuadros en la pared del fondo
  const vent = mat('#16305e', { emissive: '#1d4488', emissiveIntensity: 0.7, roughness: 0.2 }); for (const x of [-10, 10.9]) { p.pon('caja', crema, x, 1.75, L.z0 + 0.02, 2.2, 1.1, 0.06); p.pon('caja', vent, x, 1.75, L.z0 + 0.05, 2, 0.9, 0.05); p.pon('caja', crema, x, 1.75, L.z0 + 0.08, 0.07, 0.9, 0.05); p.pon('caja', crema, x, 1.75, L.z0 + 0.08, 2, 0.07, 0.05); }
  p.pon('caja', madera('#7a4a24'), -5.0, 2.0, L.z0 + 0.2, 2.8, 0.08, 0.4); for (let i = 0; i < 6; i++) p.pon('cil', mat(['#d8321f', '#ffd34d', '#4b6e2e', '#c9d1da', '#f2ae24', '#a3261f'][i]), -6.1 + i * 0.44, 2.2, L.z0 + 0.2, 0.13, 0.32, 0.13);
  for (const [x, c] of [[7, '#2ed573'], [13 - 0.6, '#ff7ac8']]) { p.pon('caja', madera('#5b3216'), x, 1.8, L.z0 + 0.03, 0.8, 1, 0.06); p.pon('caja', mat(c), x, 1.8, L.z0 + 0.06, 0.66, 0.86, 0.04); p.pon('cono', mat('#ffd34d'), x, 1.8, L.z0 + 0.09, 0.22, 0.4, 0.03, 0, 0, Math.PI); }
  E.add(p.malla());
}
function estaciones(E) {
  const p = new Pieza(), caj = '#c98d4f', caj2 = '#a56d35';
  for (const e of ESTACIONES) {
    const { x, z, w, d } = e;
    if (e.tipo === 'caja') { for (const [y, c] of [[0.13, caj], [0.38, caj2], [0.6, caj]]) for (const s of [-1, 1]) { p.pon('caja', madera(c), x, y, z + s * (d / 2 - 0.04), w, 0.2, 0.07); p.pon('caja', madera(c), x + s * (w / 2 - 0.04), y, z, 0.07, 0.2, d); } p.pon('caja', madera('#6d4420'), x, 0.35, z, w - 0.1, 0.5, d - 0.1); const g = geoIng(e.ing), nx = Math.max(2, Math.round(w / 0.45)), nz = Math.max(2, Math.round(d / 0.42)); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = g.clone(); q.applyMatrix4(new THREE.Matrix4().compose(V3(x + (i + 0.5 - nx / 2) * (w - 0.25) / nx, 0.58 + ((i * 7 + k * 3) % 3) * 0.05, z + (k + 0.5 - nz / 2) * (d - 0.2) / nz), new THREE.Quaternion().setFromEuler(new THREE.Euler(((i + k) % 3 - 1) * 0.25, i * 2.1 + k, 0)), V3(0.95, 0.95, 0.95))); p.L.push(q); } }
    else if (e.tipo === 'mesa') { p.pon('caja', acero(), x, 0.83, z, w, 0.1, d).pon('caja', oscuro(), x, 0.76, z, w - 0.12, 0.05, d - 0.12).pon('caja', acero(), x, 0.28, z, w - 0.2, 0.05, d - 0.2); for (const a of [-1, 1]) for (const b of [-1, 1]) p.pon('cil', acero(), x + a * (w / 2 - 0.1), 0.4, z + b * (d / 2 - 0.1), 0.045, 0.8, 0.045); p.pon('caja', madera('#7b4c28'), x, 0.893, z, 1.02, 0.03, 0.96).pon('caja', madera('#91602f'), x, 0.9, z, 0.92, 0.025, 0.86); p.pon('cil', mat('#d8321f'), x + w / 2 - 0.2, 0.98, z - d / 2 + 0.2, 0.06, 0.2, 0.06).pon('cil', mat('#ffffff'), x - w / 2 + 0.2, 0.95, z - d / 2 + 0.2, 0.06, 0.14, 0.06); }
    else if (e.tipo === 'horno') { const lb = mat('#b85a3f', { roughness: 0.9 }), lc = mat('#e08a5f', { roughness: 0.9 }); p.pon('caja', lb, x, 0.45, z, w, 0.9, d).pon('caja', mat('#8d3f2b'), x, 0.93, z, w + 0.08, 0.1, d + 0.08); p.pon('bola', lc, x, 0.95, z - 0.08, w / 2 - 0.05, 0.95, d / 2 - 0.02); p.pon('cil', mat('#57251a'), x, 1.25, z + 0.44, 0.52, 0.5, 0.42, Math.PI / 2); p.pon('caja', mat('#8d3f2b'), x, 0.985, z + 0.6, 1.1, 0.06, 0.4); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; p.pon('caja', mat(i % 2 ? '#ffe2b8' : '#d86f4a'), x + Math.cos(a) * 0.58, 1.02 + Math.sin(a) * 0.55, z + 0.7, 0.2, 0.16, 0.14, 0, 0, a + Math.PI / 2); } p.pon('cil', lb, x, 2.2, z - 0.3, 0.24, 1.2, 0.24).pon('cil', mat('#ffe2b8'), x, 2.82, z - 0.3, 0.3, 0.1, 0.3); }
    else if (e.tipo === 'entrega') { p.pon('caja', madera('#8a4a24'), x, 0.42, z, w - 0.16, 0.84, d).pon('caja', madera('#e0a35c'), x, 0.9, z, w + 0.12, 0.1, d + 0.12); for (let i = 0; i < 6; i++) p.pon('caja', mat(i % 2 ? '#fff0d4' : '#d8321f'), x + w / 2 - 0.05, 0.45, z - d / 2 + (i + 0.5) * d / 6, 0.05, 0.7, d / 6); for (const s of [-1, 1]) p.pon('cil', madera('#6d3a1d'), x, 1.4, z + s * (d / 2 - 0.1), 0.06, 1, 0.06); for (let i = 0; i < 8; i++) p.pon('caja', mat(i % 2 ? '#fff0d4' : '#d8321f', { roughness: 0.9 }), x + 0.1, 1.95, z - d / 2 + (i + 0.5) * d / 8, 1.2, 0.05, d / 8, 0, 0, -0.32); }
    else if (e.tipo === 'basura') p.pon('cil', mat('#3f7d58'), x, 0.42, z, 0.36, 0.84, 0.36).pon('cil', mat('#2f6145'), x, 0.88, z, 0.4, 0.08, 0.4).pon('cil', oscuro(), x, 0.93, z, 0.27, 0.03, 0.27);
    else if (e.tipo === 'olfa') { const v = mat('#7d5bd6', { roughness: 0.4 }); p.pon('caja', v, x, 0.42, z, w, 0.84, d).pon('caja', mat('#5a3fb0'), x, 0.87, z, w + 0.06, 0.08, d + 0.06).pon('cil', oscuro(), x + 0.05, 0.92, z, 0.42, 0.05, 0.42); p.pon('cil', acero(), x - 0.35, 1.35, z, 0.06, 0.95, 0.06).pon('cil', acero(), x - 0.15, 1.82, z, 0.05, 0.42, 0.05, 0, 0, Math.PI / 2); p.pon('bola', mat('#ffb18f'), x + 0.08, 1.7, z, 0.2, 0.24, 0.17).pon('bola', mat('#7a3b2a'), x + 0.13, 1.51, z - 0.07, 0.045, 0.03, 0.045).pon('bola', mat('#7a3b2a'), x + 0.13, 1.51, z + 0.07, 0.045, 0.03, 0.045); }
    else if (e.id === 'gas') p.pon('caja', mat('#59616f'), x, 0.6, z, w, 1.2, d).pon('caja', mat('#ffd34d'), x, 1.05, z + d / 2 + 0.01, w - 0.15, 0.1, 0.03).pon('cil', mat('#c9552e', { metalness: 0.5 }), x - 0.32, 1.7, z - 0.1, 0.07, 1.2, 0.07).pon('cil', mat('#c9552e', { metalness: 0.5 }), x - 1.3, 2.25, z - 0.1, 0.07, 2, 0.07, 0, 0, Math.PI / 2);
    else if (e.id === 'luz') { p.pon('caja', mat('#59616f'), x, 0.75, z, w, 1.5, d).pon('caja', mat('#7d8798'), x + w / 2, 0.8, z, 0.04, 1.2, d - 0.2); for (let i = 0; i < 6; i++) p.pon('caja', mat(i % 3 ? '#2ed573' : '#ffd34d', { emissive: i % 3 ? '#2ed573' : '#ffd34d', emissiveIntensity: 0.4 }), x + w / 2 + 0.03, 0.6 + (i % 2) * 0.35, z - 0.4 + Math.floor(i / 2) * 0.4, 0.05, 0.16, 0.12); p.pon('cil', oscuro(), x, 2, z, 0.05, 1.2, 0.05); }
    else if (e.id === 'imp') p.pon('caja', madera('#7a4a24'), x, 0.4, z, w, 0.8, d).pon('caja', mat('#e9edf3'), x, 1.02, z, 0.8, 0.42, 0.6).pon('caja', oscuro(), x, 1.15, z + 0.29, 0.6, 0.1, 0.04).pon('caja', mat('#ffffff'), x, 1.32, z + 0.05, 0.45, 0.3, 0.02, -0.25);
    else if (e.tipo === 'campana') p.pon('cil', madera('#7a4a24'), x, 0.38, z, 0.13, 0.76, 0.13).pon('cil', madera('#5b3216'), x, 0.05, z, 0.42, 0.08, 0.42).pon('cil', madera('#c98d4f'), x, 0.8, z, 0.66, 0.08, 0.66).pon('cil', mat('#d8321f'), x, 0.85, z, 0.32, 0.04, 0.32);
  }
  for (const m of MUEBLES) { p.pon('cil', madera('#7a4a24'), m.x, 0.36, m.z, 0.09, 0.72, 0.09).pon('cil', mat('#fff5e4'), m.x, 0.75, m.z, 0.62, 0.05, 0.62).pon('cil', mat('#d8321f'), m.x, 0.72, m.z, 0.66, 0.05, 0.66).pon('cil', mat('#ffd34d', { emissive: '#ff9f1a', emissiveIntensity: 0.9 }), m.x, 0.86, m.z, 0.05, 0.16, 0.05); }
  // plantas y cajas de reparto
  for (const [x, z] of [[12.4, -7.4], [6.7, -7.3], [12.4, 7.4]]) { p.pon('cil', mat('#d97b46'), x, 0.25, z, 0.25, 0.5, 0.25); for (let i = 0; i < 7; i++) p.pon('cono', mat(i % 2 ? '#3fa34d' : '#2d8a44'), x + Math.cos(i * 0.9) * 0.14, 0.75, z + Math.sin(i * 0.9) * 0.14, 0.1, 0.75, 0.1, Math.sin(i * 0.9) * 0.5, 0, -Math.cos(i * 0.9) * 0.5); }
  for (let i = 0; i < 4; i++) p.pon('caja', mat(i % 2 ? '#e8c48f' : '#f1d3a4'), 6.0 + 0.05 * (i % 2), 1 + i * 0.1, -3.2, 0.62, 0.09, 0.62, 0, i * 0.12);
  E.add(p.malla());
}
function afuera(E) {
  const p = new Pieza(), nieve = mat('#8ea4da', { roughness: 0.95 }), suelo = new THREE.Mesh(new THREE.PlaneGeometry(140, 110), new THREE.MeshStandardMaterial({ color: '#6379b8', roughness: 1 })); suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.4; suelo.receiveShadow = true; E.add(suelo);
  p.pon('caja', mat('#2c3558'), 22, -0.36, 0, 6, 0.04, 90); for (let i = -9; i < 10; i++) p.pon('caja', mat('#9fb0dc'), 22, -0.33, i * 4, 0.25, 0.02, 1.6);
  p.pon('caja', mat('#55659a'), 16, -0.2, 2, 5.4, 0.42, 3.4); p.pon('caja', mat('#d8321f'), 14.6, 0.05, 2, 1.6, 0.03, 2);
  p.pon('caja', mat('#4a4f6b'), 0, -0.22, 0.05, 27, 0.4, 16.9); const pino = (x, z, s) => { p.pon('cil', madera('#6d4420'), x, 0.4 * s, z, 0.18 * s, 0.8 * s, 0.18 * s); for (let i = 0; i < 3; i++) { p.pon('cono', mat(['#174a4a', '#1a5551', '#206259'][i]), x, (1.3 + i * 0.85) * s, z, (1.25 - i * 0.3) * s, 1.4 * s, (1.25 - i * 0.3) * s); p.pon('cono', nieve, x, (1.62 + i * 0.85) * s, z, (0.8 - i * 0.2) * s, 0.8 * s, (0.8 - i * 0.2) * s); } };
  for (const [x, z, s] of [[-17, -9, 1.3], [-19, -3, 1], [-16.6, 4, 1.15], [-20, 9, 1.4], [-12, -13, 1.2], [-5, -14, 1.5], [2, -13, 1.1], [9, -14, 1.35], [16.5, -10, 1.2], [18, 9, 1.1], [-14.5, 12, 1.2], [27, -8, 1.4], [28, 5, 1.6]]) pino(x, z, s);
  for (const [x, z, s] of [[-16, 0, 1.3], [16, -4, 1], [-15.6, 9, 1.6], [0, -11, 2.2], [16.6, 6.6, 1.2], [6, 10.4, 1.3], [-6, 10.6, 1.6]]) p.pon('bola', nieve, x, 0, z, 1.3 * s, 0.45 * s, s);
  for (const z of [-7, 13]) { p.pon('cil', oscuro(), 18.2, 1.6, z, 0.07, 3.2, 0.07); p.pon('bola', mat('#ffe9a8', { emissive: '#ffcf6b', emissiveIntensity: 1.6 }), 18.2, 3.3, z, 0.24, 0.24, 0.24); }
  // muñeco de nieve con gorro de chef
  p.pon('bola', nieve, 15.6, 0.45, 5.1, 0.55, 0.52, 0.55).pon('bola', nieve, 15.6, 1.15, 5.1, 0.38, 0.36, 0.38).pon('cono', mat('#ff8c2e'), 15.9, 1.16, 5.25, 0.06, 0.32, 0.06, 1.2, 0, -0.9).pon('cil', mat('#ffffff'), 15.6, 1.55, 5.1, 0.24, 0.2, 0.24).pon('bola', mat('#ffffff'), 15.6, 1.72, 5.1, 0.32, 0.17, 0.32);
  E.add(p.malla());
}
function letrero(E) {
  const t = lienzo(1024, 200, (x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '132px "Lilita One",Impact,sans-serif'; for (const [b, c] of [[46, '#ff2d55'], [22, '#ff6a3d']]) { x.shadowBlur = b; x.shadowColor = c; x.fillStyle = c; x.fillText('PIZZERÍA YEFREE', w / 2, h / 2 + 6); } x.shadowBlur = 0; x.fillStyle = '#fff1d0'; x.fillText('PIZZERÍA YEFREE', w / 2, h / 2 + 6); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.84), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); m.position.set(1, 3.75, -8.1); m.rotation.x = -0.12; E.add(m); const p = new Pieza(); for (const x of [-3.2, 5.2]) p.pon('cil', oscuro(), x, 3.05, -8.2, 0.05, 0.9, 0.05); E.add(p.malla(false)); return m;
}

// ───────── textos y globitos ─────────
const texto = (t, col) => { const c = lienzo(512, 96, x => { x.font = '46px "Lilita One",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = 'rgba(12,8,22,.85)'; x.strokeText(t, 256, 50, 490); x.fillStyle = col; x.fillText(t, 256, 50, 490); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c, transparent: true, depthTest: false })); s.scale.set(2.5, 0.47, 1); s.renderOrder = 20; return s; };
class Globo { // cartelito dibujado sobre una estación
  constructor(E, x, y, z, w = 256, h = 128, s = 1.5) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.t, transparent: true, depthTest: false })); this.s.scale.set(s, s * h / w, 1); this.s.position.set(x, y, z); this.s.renderOrder = 15; this.s.visible = false; this.k = ''; E.add(this.s); }
  pinta(k, f) { this.s.visible = !!k; if (!k || k === this.k) return; this.k = k; const x = this.c.getContext('2d'); x.clearRect(0, 0, this.c.width, this.c.height); f(x, this.c.width, this.c.height); this.t.needsUpdate = true; }
}

// ───────── partículas ─────────
class Chispas {
  constructor(E, n, tam) { this.n = n; this.k = 0; this.p = new Float32Array(n * 3).fill(-50); this.c = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.g = new Float32Array(n); const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); const t = lienzo(32, 32, x => { const q = x.createRadialGradient(16, 16, 2, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.55, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); }); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: tam, map: t, vertexColors: true, transparent: true, depthWrite: false })); m.frustumCulled = false; E.add(m); }
  suelta(x, y, z, n, col, vel, vida, grav, sube = 0) { const c = new THREE.Color(); for (let i = 0; i < n; i++) { const k = this.k = (this.k + 1) % this.n, a = azar() * 6.283, b = azar() * 2 - 1, r = Math.sqrt(1 - b * b), s = vel * (0.4 + azar() * 0.6); this.p.set([x, y, z], k * 3); this.v.set([Math.cos(a) * r * s, b * s + sube, Math.sin(a) * r * s], k * 3); if (Array.isArray(col)) c.set(col[Math.floor(azar() * col.length)]); else c.set(col); this.c.set([c.r, c.g, c.b], k * 3); this.l[k] = vida * (0.6 + azar() * 0.7); this.g[k] = grav; } }
  paso(dt) { for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) continue; this.l[i] -= dt; if (this.l[i] <= 0) { this.p[i * 3 + 1] = -50; continue; } this.v[i * 3 + 1] -= this.g[i] * dt; for (let k = 0; k < 3; k++) this.p[i * 3 + k] += this.v[i * 3 + k] * dt; } this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true; }
}

// ───────── un cocinero ─────────
let GORRO = null, SABANA = null;
const geoGorro = () => { if (GORRO) return GORRO; const b = mat('#ffffff', { roughness: 0.85 }), p = new Pieza().pon('cil', b, 0, 0.05, 0, 0.115, 0.12, 0.115); for (let i = 0; i < 6; i++) p.pon('bola', b, Math.cos(i * 1.047) * 0.075, 0.15, Math.sin(i * 1.047) * 0.075, 0.085, 0.075, 0.085); p.pon('bola', b, 0, 0.18, 0, 0.12, 0.08, 0.12); return GORRO = p.geo(); };
const geoSabana = () => { if (SABANA) return SABANA; const P = []; for (let i = 0; i <= 12; i++) { const a = i / 12; P.push(new THREE.Vector2(a < 0.5 ? Math.sin(a * Math.PI) * 0.3 : 0.3 + (a - 0.5) * 0.24, a < 0.5 ? 0.62 + Math.cos(a * Math.PI) * 0.42 : 0.62 - (a - 0.5) * 1.1)); } const g = new THREE.LatheGeometry(P, 28), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y < 0.3) { const a = Math.atan2(q.getZ(i), q.getX(i)); q.setY(i, y + Math.sin(a * 7) * 0.04); } } g.computeVertexNormals(); return SABANA = g; };
class Cocinero {
  constructor(E, j) {
    this.E = E; this.col = COLORES[j.color % COLORES.length][1]; const r = this.root = new THREE.Group(); this.R = crearRobot(new THREE.Color(this.col).getHex(), 0xffb82e); this.J = this.R.J; for (const k of ['armL', 'armR']) this.J[k].rotation.order = 'YXZ';
    const c = this.cuerpo = this.R.root; c.scale.setScalar(1.75); r.add(c); c.traverse(o => { if (o.isMesh) conVista(o.material); });
    this.gorro = new THREE.Group(); this.gorro.add(nuevo(geoGorro())); const cinta = new Pieza().pon('cil', mat(this.col, { roughness: 0.5 }), 0, 0.02, 0, 0.12, 0.055, 0.12).malla(); this.gorro.add(cinta); this.gorro.position.set(0, 0.392, -0.01);  this.gorro.scale.setScalar(1.18); this.J.head.add(this.gorro);
    const dl = this.delantal = new Pieza().pon(new THREE.CylinderGeometry(0.17, 0.215, 0.25, 16, 1, true, -1.05, 2.1), mat(this.col, { side: THREE.FrontSide, roughness: 0.8 }), 0, 0.385, 0.005).pon('caja', mat('#ffffff'), 0, 0.38, 0.205, 0.1, 0.065, 0.02, -0.17).malla(); this.J.torso.add(dl);
    this.sabana = new THREE.Mesh(geoSabana(), new THREE.MeshStandardMaterial({ color: '#e9f2ff', transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 1 })); this.sabana.visible = false; const ojo = new Pieza().pon('bola', mat('#1b2036'), -0.09, 0.78, 0.235, 0.04, 0.06, 0.03).pon('bola', mat('#1b2036'), 0.09, 0.78, 0.235, 0.04, 0.06, 0.03).malla(false); this.sabana.add(ojo); c.add(this.sabana);
    const s = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.5, 32), new THREE.MeshBasicMaterial({ color: this.col, transparent: true, opacity: 0.85, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.025; this.aro = s; r.add(s);
    this.nom = texto(j.nombre, '#ffffff'); this.nom.position.y = 2.5; r.add(this.nom); this.mano = new THREE.Group(); this.mano.position.set(0, 0.95, 0.62); r.add(this.mano); this.manoK = ''; this.f = azar() * 6; this.x = j.x; this.z = j.z; this.rot = j.rot; this.vel = 0; this.salto = j.salto; this.op = 1; this.gesto = 0; E.add(r);
  }
  lleva(M) { const k = M ? M.k === 'ing' ? 'i' + M.v : 'p' + M.m + '|' + M.c : ''; if (k === this.manoK) return; this.manoK = k; this.mano.clear(); if (!M) return; this.mano.add(nuevo(M.k === 'ing' ? geoIng(M.v) : geoPizza(M.m, M.c))); this.gesto = Math.max(this.gesto, 0.3); }
  paso(dt, j, ve, t) {
    if (j.salto !== this.salto) { this.salto = j.salto; this.x = j.x; this.z = j.z; this.rot = j.rot; }
    const ox = this.x, oz = this.z, k = 1 - Math.exp(-dt * (j.local ? 40 : 14)); this.x = mez(this.x, j.x, k); this.z = mez(this.z, j.z, k); this.rot = giro(this.rot, j.rot, 1 - Math.exp(-dt * 12)); const v = Math.hypot(this.x - ox, this.z - oz) / Math.max(dt, 1e-3); this.vel = mez(this.vel, v, 1 - Math.exp(-dt * 10));
    this.op = mez(this.op, ve ? 1 : 0, 1 - Math.exp(-dt * 16)); const r = this.root; r.visible = this.op > 0.03; if (!r.visible) return; r.position.set(this.x, 0, this.z); this.cuerpo.rotation.y = this.rot; r.scale.setScalar(mez(0.6, 1, this.op)); this.nom.material.opacity = this.op;
    const d = Math.sin(this.rot), e = Math.cos(this.rot); this.mano.position.set(d * 0.66, 0.98, e * 0.66); this.mano.rotation.y = this.rot;
    const m = Math.min(1, this.vel / 3.4), F = !j.vivo; this.f += dt * (3 + this.vel * 2.7); const s = Math.sin(this.f) * m, J = this.J; this.gesto = Math.max(0, this.gesto - dt);
    J.legL.rotation.x = s * 0.85; J.legR.rotation.x = -s * 0.85; this.cuerpo.position.y = Math.abs(Math.cos(this.f)) * 0.07 * m + (F ? 0.25 + Math.sin(t * 2 + this.f * 0.1) * 0.08 : 0); this.cuerpo.rotation.x = m * 0.07; J.head.rotation.z = Math.sin(t * 1.7 + j.i) * 0.05; J.head.rotation.y = m < 0.1 ? Math.sin(t * 0.6 + j.i * 2) * 0.25 : 0;
    if (j.tarea) { J.armL.rotation.set(-1.4 + Math.sin(t * 14) * 0.3, 0.15, 0); J.armR.rotation.set(-1.4 - Math.sin(t * 14) * 0.3, -0.15, 0); }
    else if (this.manoK) { J.armL.rotation.set(-1.32 + Math.sin(this.f * 2) * 0.03, 0.28, 0); J.armR.rotation.set(-1.32 + Math.sin(this.f * 2) * 0.03, -0.28, 0); }
    else if (this.baila) { J.armL.rotation.set(-2.7 + Math.sin(t * 9) * 0.35, 0, 0.3); J.armR.rotation.set(-2.7 - Math.sin(t * 9) * 0.35, 0, -0.3); this.cuerpo.position.y = Math.abs(Math.sin(t * 6 + j.i)) * 0.22; }
    else { const g = this.gesto * 3; J.armL.rotation.set(-s * 0.8 - g * 0.5, 0, 0.06); J.armR.rotation.set(s * 0.8 - g, 0, -0.06); }
    this.sabana.visible = F; this.gorro.visible = this.delantal.visible = !F; this.R.root.children.forEach(o => { if (o.isSkinnedMesh) o.visible = !F; }); this.aro.visible = !F;
  }
  quita() { this.E.remove(this.root); this.R.dispose(); this.nom.material.map.dispose(); this.nom.material.dispose(); }
}

// ───────── clientes: bolitas peludas ─────────
function cliente(E, x, z, ry, col) {
  const g = new THREE.Group(), p = new Pieza(), pelo = mat(col, { roughness: 1 }); p.pon('bola', pelo, 0, 0.42, 0, 0.4, 0.38, 0.38); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 26 * 1.7, r = Math.sqrt(1 - y * y); p.pon('cono', pelo, Math.cos(a) * r * 0.38, 0.42 + y * 0.36, Math.sin(a) * r * 0.36, 0.08, 0.2, 0.08, Math.sin(a) * r * 1.5, 0, -Math.cos(a) * r * 1.5); }
  for (const s of [-1, 1]) p.pon('bola', mat('#ffffff', { roughness: 0.3 }), s * 0.13, 0.52, 0.33, 0.1, 0.12, 0.07).pon('bola', mat('#1b1428', { roughness: 0.2 }), s * 0.12, 0.51, 0.39, 0.045, 0.06, 0.03); p.pon('bola', mat('#7a2338'), 0, 0.33, 0.38, 0.1, 0.05, 0.03).pon('cil', madera('#7a4a24'), 0, 0.04, 0, 0.3, 0.08, 0.3);
  const m = p.malla(); g.add(m); g.position.set(x, 0.3, z); g.rotation.y = ry; E.add(g); return { g, m, f: azar() * 6, enojo: 0, feliz: 0 };
}

// ═════════ la escena completa ═════════
export class Escena {
  constructor(canvas, o) {
    this.o = o; const R = this.ren = new THREE.WebGLRenderer({ canvas, antialias: o.cal !== 'baja', powerPreference: 'high-performance' }); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.shadowMap.enabled = o.cal !== 'baja'; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.pr = Math.min(devicePixelRatio || 1, { alta: 2, media: 1.35, baja: 0.85 }[o.cal] || 1.5); const S = this.S = new THREE.Scene(); S.background = new THREE.Color('#101a3c'); S.fog = new THREE.Fog('#101a3c', 34, 75); this.cam = new THREE.PerspectiveCamera(40, 1, 0.3, 140); this.cam.position.set(0, 14, 16); this.mira = V3(0, 0, 0);
    this.cielo = new THREE.HemisphereLight('#ffeeda', '#6a5a80', 1.5); S.add(this.cielo); const L = this.sol = new THREE.DirectionalLight('#fff0d6', 1.9); L.position.set(-7, 18, 9); L.castShadow = true; L.shadow.mapSize.set(o.cal === 'alta' ? 2048 : 1024, o.cal === 'alta' ? 2048 : 1024); Object.assign(L.shadow.camera, { left: -17, right: 19, top: 14, bottom: -14, near: 2, far: 45 }); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.03; S.add(L);
    this.focos = [[0.7, 3.6, 0.6, '#ffd9a0', 26, 11], [9.6, 3.4, 1.2, '#ffb87a', 22, 9], [-9, 3.4, -3.4, '#ffd9a0', 16, 9], [-0.3, 1.5, -5.6, '#ff7a2e', 12, 5]].map(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); l.userData.i = i; S.add(l); return l; }); if (o.cal === 'baja') this.focos.splice(1).forEach(l => S.remove(l));
    piso(S); paredes(S); estaciones(S); afuera(S); this.neon = letrero(S); this.lamparas();
    // fuego de los hornos, campana y luces de avería
    this.fuego = [0, 1].map(n => { const e = EST['horno' + n], m = new THREE.Mesh(new THREE.CircleGeometry(0.44, 24, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#ff9a3c', toneMapped: false })); m.position.set(e.x, 1.02, e.z + 0.69); S.add(m); return m; });
    this.camp = new THREE.Group(); this.camp.add(new Pieza().pon('bola', mat('#ffcf4a', { metalness: 0.75, roughness: 0.22 }), 0, 0, 0, 0.24, 0.2, 0.24).pon('cil', mat('#d9a32c', { metalness: 0.7, roughness: 0.3 }), 0, -0.02, 0, 0.27, 0.05, 0.27).pon('bola', mat('#d8321f'), 0, 0.22, 0, 0.06, 0.05, 0.06).malla()); this.camp.position.set(EST.campana.x, 0.9, EST.campana.z); S.add(this.camp);
    this.rueda = new Pieza().pon('dona', mat('#d8321f', { metalness: 0.4, roughness: 0.4 }), 0, 0, 0, 0.24, 0.24, 0.24).pon('caja', mat('#d8321f'), 0, 0, 0, 0.46, 0.05, 0.05).pon('caja', mat('#d8321f'), 0, 0, 0, 0.05, 0.46, 0.05).malla(); this.rueda.position.set(EST.gas.x, 0.72, EST.gas.z + 0.38); S.add(this.rueda);
    this.pMesa = [0, 1, 2].map(n => { const m = nuevo(geoPizza(1, 0)); m.position.set(EST['mesa' + n].x, 0.91, EST['mesa' + n].z); m.visible = false; S.add(m); return m; }); this.pHorno = [0, 1].map(n => { const m = nuevo(geoPizza(1, 0)); m.position.set(EST['horno' + n].x, 1.02, EST['horno' + n].z + 0.52); m.visible = false; S.add(m); return m; }); this.pOlfa = nuevo(geoPizza(1, 0)); this.pOlfa.position.set(EST.olfa.x + 0.05, 0.95, EST.olfa.z); this.pOlfa.visible = false; S.add(this.pOlfa);
    this.gMesa = [0, 1, 2].map(n => new Globo(S, EST['mesa' + n].x, 1.95, EST['mesa' + n].z - 0.2, 320, 128, 1.9)); this.gHorno = [0, 1].map(n => new Globo(S, EST['horno' + n].x, 2.35, EST['horno' + n].z + 0.6, 128, 128, 0.95)); this.gOlfa = new Globo(S, EST.olfa.x, 2.4, EST.olfa.z, 128, 128, 0.8); this.gAv = ['gas', 'luz', 'imp'].map(a => [a, new Globo(S, EST[a].x + (a === 'luz' ? 0.5 : 0), 2.15, EST[a].z, 128, 128, 1.1)]);
    for (const e of ESTACIONES) if (e.tipo === 'caja') { const g = new Globo(S, e.x, 1.5, e.z - 0.1, 128, 128, 0.72); g.pinta('x', x => { x.fillStyle = 'rgba(255,248,232,.96)'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = '#a5562c'; x.stroke(); x.font = '66px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ING[e.ing].icono, 64, 70); }); (this.gCaja = this.gCaja || []).push(g); }
    const ar = this.marca = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); ar.rotation.x = -Math.PI / 2; ar.position.y = 0.03; ar.visible = false; S.add(ar);
    this.flecha = new Pieza().pon('cono', mat('#ffe066', { emissive: '#ffb300', emissiveIntensity: 0.7 }), 0, 0, 0, 0.24, 0.5, 0.24, Math.PI).malla(false); this.flecha.visible = false; S.add(this.flecha); this.guia = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.42, 3), new THREE.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: 0.92, depthTest: false, toneMapped: false })); this.guia.geometry.rotateX(Math.PI / 2); this.guia.geometry.scale(1, 0.2, 1); this.guia.visible = false; this.guia.renderOrder = 9; S.add(this.guia);
    this.cli = [[10.4, -5.7, 0.1, '#ff7ac8'], [11.5, -4.4, -1.6, '#6fd3ff'], [9.3, -4.4, 1.6, '#ffd34d'], [12.3, 5.6, -1.6, '#9be564'], [10.1, 6, 1.6, '#c79bff'], [8.4, 5.3, 0.1, '#ff9a5c']].map(a => cliente(S, ...a)); // las bolitas miran a su mesa
    this.ch = new Chispas(S, 420, 0.16); this.hu = new Chispas(S, 160, 0.75); this.nieva(); this.coc = []; this.vuelan = []; this.modo = 'demo'; this.t = 0; this.yo = -1; this.zoom = 1; this.sacude = 0; this.talla();
  }
  lamparas() { const p = new Pieza(), l = mat('#fff0c0', { emissive: '#ffcf6b', emissiveIntensity: 2 }); for (const [x, z] of [[-8, -3], [9.6, 1.2]]) p.pon('cil', oscuro(), x, 5.2, z, 0.02, 2.6, 0.02).pon('cono', mat('#d8321f'), x, 3.95, z, 0.45, 0.4, 0.45).pon('bola', l, x, 3.76, z, 0.17, 0.13, 0.17); const m = this.mLamp = p.malla(false); m.visible = false; this.S.add(m); }
  nieva() { const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { let x, z; do { x = (azar() - 0.5) * 70; z = (azar() - 0.5) * 46; } while (Math.abs(x) < 14 && Math.abs(z) < 9); p.set([x, azar() * 14, z], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.nv = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.13, transparent: true, opacity: 0.8 })); this.S.add(this.nv); }
  talla() { const w = innerWidth, h = innerHeight; this.ren.setPixelRatio(this.pr); this.ren.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** arma los robots de una partida */
  pon(P) { for (const c of this.coc) c.quita(); this.coc = P.jugs.map(j => new Cocinero(this.S, j)); this.firma = P.jugs.map(j => j.nombre + j.color).join(); this.vuelan.forEach(v => this.S.remove(v.m)); this.vuelan = []; this.exp = null; }

  // ── qué se ve desde donde está parado quien juega
  luz(P) {
    const X = luzX, sx = LW / (MX * 2), sz = LH / (MZ * 2), yo = P.jugs[this.yo], limita = this.modo === 'juego' && yo && yo.vivo; U.uFuerza.value = mez(U.uFuerza.value, limita || P.av.luz && P.fase === 'cocina' ? 1 : 0, 0.15); this.limita = limita;
    if (!limita && !P.av.luz) return; X.globalCompositeOperation = 'source-over'; X.fillStyle = limita ? '#000' : '#1c1c1c'; X.fillRect(0, 0, LW, LH);
    if (!limita) { luzT.needsUpdate = true; return; } const c = this.coc[this.yo], ax = c.x, az = c.z, A = [], R = 34; for (let i = 0; i < 140; i++) A.push(i / 140 * 6.2832 - Math.PI);
    for (const m of MUROS) for (const s of [-1, 1]) for (const u of [-1, 1]) { const a = Math.atan2(m.z + u * m.d / 2 - az, m.x + s * m.w / 2 - ax); A.push(a - 0.002, a, a + 0.002); } A.sort((a, b) => a - b);
    X.save(); X.filter = 'blur(1.2px)'; X.beginPath(); for (const a of A) { const dx = Math.cos(a), dz = Math.sin(a); let t = R; for (const m of MUROS) { let t0 = 0, t1 = t, ok = true; for (const [o, d, ce, h] of [[ax, dx, m.x, m.w / 2], [az, dz, m.z, m.d / 2]]) { if (Math.abs(d) < 1e-7) { if (Math.abs(o - ce) > h) { ok = false; break; } continue; } let p = (ce - h - o) / d, q = (ce + h - o) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) { ok = false; break; } } if (ok && t0 < t) t = t0 + 0.32; } X.lineTo((ax + dx * t + MX) * sx, (az + dz * t + MZ) * sz); } X.closePath();
    const r = P.av.luz ? 3 : 24, g = X.createRadialGradient((ax + MX) * sx, (az + MZ) * sz, 0, (ax + MX) * sx, (az + MZ) * sz, r * sx); g.addColorStop(0, '#fff'); g.addColorStop(P.av.luz ? 0.45 : 0.6, P.av.luz ? '#ddd' : '#fff'); g.addColorStop(1, P.av.luz ? '#000' : '#bbb'); X.fillStyle = g; X.fill(); X.restore(); luzT.needsUpdate = true;
  }
  ve(P, j) { const yo = P.jugs[this.yo]; if (!yo || !this.limita || j.i === this.yo) return true; const d = Math.hypot(j.x - yo.x, j.z - yo.z); return (!P.av.luz || d < 2.9) && d < 17 && seVen(yo.x, yo.z, j.x, j.z); }

  // ── sucesos que se notan en 3D
  suceso(e, P) {
    const S = e.est ? EST[e.est] : null, c = e.i != null ? this.coc[e.i] : null, ve = c && P.jugs[e.i] ? this.ve(P, P.jugs[e.i]) : true;
    if (e.t === 'accion' && c) { c.gesto = 0.3; if (e.a === 'pone' && ve) this.ch.suelta(S.x, 1.05, S.z, 8, '#fff4dc', 1.1, 0.4, 3); if (e.a === 'bota' && ve) this.hu.suelta(S.x, 1, S.z, 3, '#9aa58c', 0.5, 0.7, -0.6); if (e.a === 'campana') this.repica = 1; }
    if (e.t === 'gesto' && c && ve) { c.gesto = 0.75; const p = S || { x: c.x + Math.sin(c.rot) * 0.66, z: c.z + Math.cos(c.rot) * 0.66 }, m = nuevo(geoCalcetin()); m.scale.setScalar(1.25); this.S.add(m); this.vuelan.push({ m, t: 0, d: 0.75, a: V3(c.x, 1.1, c.z), b: V3(p.x, S ? 0.95 : 1, p.z) }); }
    if (e.t === 'servida') { this.ch.suelta(6.4, 1.3, -2, 46, ['#ffd34d', '#2ed573', '#ff7ac8', '#6fd3ff', '#ffffff'], 3.6, 1, 6, 2.5); this.cli.forEach(k => k.feliz = 1.4); }
    if (e.t === 'queja' || e.t === 'equivocado' || e.t === 'vencido') { this.cli.forEach(k => k.enojo = 3); this.sacude = 0.4; }
    if (e.t === 'lista') this.ch.suelta(EST['horno' + e.n].x, 1.5, EST['horno' + e.n].z + 0.9, 14, '#ffd34d', 1.6, 0.6, 2);
    if (e.t === 'averia') { const q = EST[e.av]; this.ch.suelta(q.x, 1.2, q.z + 0.3, 24, ['#ffe066', '#ffffff', '#ff8c2e'], 3, 0.6, 7); this.sacude = 0.3; } if (e.t === 'arreglo') { const q = EST[e.av]; this.ch.suelta(q.x, 1.4, q.z + 0.3, 20, '#2ed573', 2, 0.7, 2); }
    if (e.t === 'resultado') this.exp = e.quien >= 0 ? { i: e.quien, t: 0 } : null;
  }
  paso(dt, P) {
    this.t += dt; const t = this.t; if (this.firma !== P.jugs.map(j => j.nombre + j.color).join()) this.pon(P); this.luz(P);
    P.jugs.forEach((j, i) => { const c = this.coc[i]; c.lleva(j.mano); c.baila = P.fase === 'fin' && P.fin && (P.fin.gana === 'impostor' ? i === P.fin.impostor : i !== P.fin.impostor); if (!(this.exp && this.exp.i === i && P.fase === 'resultado')) c.paso(dt, j, P.fase !== 'cocina' || this.ve(P, j) && (j.vivo || !this.limita), t); c.nom.visible = this.nombres !== false && this.modo !== 'rol'; });
    P.mesas.forEach((p, n) => { const m = this.pMesa[n]; m.visible = !!p; if (p) m.geometry = geoPizza(p.m, 0); let falta = ''; if (p && !P.av.imp && P.fase === 'cocina') { const o = P.ped.map(o => RECETAS[o.r].m).filter(q => (q & p.m) === p.m).sort((a, b) => a - b)[0]; falta = o === undefined ? 'x' : o === p.m ? 'ok' : ingredientes(o & ~p.m).join(); } this.gMesa[n].pinta(falta, (x, w, h) => { const L = falta === 'x' ? ['✖'] : falta === 'ok' ? ['✔'] : falta.split(',').map(i => ING[i].icono), an = L.length * 64 + 28; x.fillStyle = falta === 'ok' ? 'rgba(38,170,96,.95)' : falta === 'x' ? 'rgba(200,50,50,.95)' : 'rgba(255,248,232,.95)'; rr(x, w / 2 - an / 2, 14, an, 78, 24); x.fill(); x.beginPath(); x.moveTo(w / 2 - 14, 90); x.lineTo(w / 2 + 14, 90); x.lineTo(w / 2, 112); x.fill(); x.font = '48px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; L.forEach((i, k) => x.fillText(i, w / 2 + (k + 0.5 - L.length / 2) * 64, 56)); }); });
    P.hornos.forEach((h, n) => { const m = this.pHorno[n], F = this.fuego[n]; m.visible = !!h; if (h) m.geometry = geoPizza(h.m, h.c); const loco = P.av.gas ? 1 : 0; F.material.color.setRGB(1, 0.42 + Math.sin(t * 9 + n * 2) * 0.09 + (h ? 0.1 : 0), loco ? 0.02 : 0.12).multiplyScalar(loco ? 1.5 : h ? 1.15 : 0.75); if (azar() < dt * (h && h.c === 2 ? 9 : loco ? 14 : h ? 2.5 : 0.7)) this.hu.suelta(EST['horno' + n].x, 2.9, EST['horno' + n].z - 0.3, 1, h && h.c === 2 ? '#2a2730' : loco ? '#ff8a3c' : '#cfd3dd', 0.25, 1.6, -0.8, 0.5);
      const q = !h ? 0 : h.c === 0 ? h.t / T.coccion : h.c === 1 ? 1 - (h.t - T.coccion) / T.quema : 1; this.gHorno[n].pinta(h ? h.c + '|' + Math.round(q * 24) : '', x => { x.fillStyle = 'rgba(18,14,30,.85)'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.lineWidth = 13; x.strokeStyle = h.c === 0 ? '#ffb93a' : h.c === 1 ? (q < 0.35 ? '#ff4757' : '#2ed573') : '#5a5560'; x.beginPath(); x.arc(64, 64, 47, -Math.PI / 2, -Math.PI / 2 + q * 6.283); x.stroke(); x.font = '46px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(h.c === 0 ? '🔥' : h.c === 1 ? '🍕' : '💨', 64, 68); }); });
    const O = P.olf; this.pOlfa.visible = !!O; if (O) this.pOlfa.geometry = geoPizza(O.m, O.c); this.gOlfa.pinta(O ? 'o' + Math.floor(O.t * 6) : '', x => { x.fillStyle = 'rgba(90,63,176,.95)'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.lineWidth = 12; x.strokeStyle = '#d9c8ff'; x.beginPath(); x.arc(64, 64, 47, -Math.PI / 2, -Math.PI / 2 + lim(O.t / T.olfa, 0, 1) * 6.283); x.stroke(); x.font = '52px system-ui,"Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('👃', 64, 68); });
    for (const [a, g] of this.gAv) { const v = P.av[a]; g.pinta(v && P.fase === 'cocina' ? 'a' + Math.round(v.p * 24) : '', x => { x.fillStyle = '#ff4757'; x.beginPath(); x.moveTo(64, 6); x.lineTo(124, 112); x.lineTo(4, 112); x.fill(); x.font = '900 70px system-ui,sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText('!', 64, 102); if (v.p > 0) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(4, 114, 120, 13); x.fillStyle = '#2ed573'; x.fillRect(6, 116, 116 * v.p, 9); } }); if (v) g.s.position.y = 2.15 + Math.abs(Math.sin(t * 4)) * 0.18; }
    const cerca = this.modo === 'rol' || P.fase === 'resultado' || P.fase === 'fin' || this.nombres === false; for (const g of this.gCaja) g.s.visible = !cerca; if (cerca) for (const g of [...this.gMesa, ...this.gHorno, this.gOlfa]) g.s.visible = false; this.camp.visible = this.modo !== 'rol';
    const ap = P.av.luz && P.fase === 'cocina' ? 0.1 : 1, k = 1 - Math.exp(-dt * 9); this.cielo.intensity = mez(this.cielo.intensity, 1.5 * mez(0.35, 1, ap), k); this.sol.intensity = mez(this.sol.intensity, 1.9 * mez(0.12, 1, ap), k); this.focos.forEach((l, i) => l.intensity = mez(l.intensity, l.userData.i * (i === 3 ? 1 : ap) * (P.av.gas && i === 3 ? 2.6 + Math.sin(t * 17) : 1), k)); this.neon.material.opacity = ap < 1 ? 0.12 : 0.93 + Math.sin(t * 23) * 0.04 * (Math.sin(t * 0.9) > 0.92 ? 6 : 1); if (P.av.gas) this.rueda.rotation.z += dt * 5;
    this.repica = Math.max(0, (this.repica || 0) - dt * 0.7); this.camp.rotation.z = Math.sin(t * 30) * 0.35 * this.repica;
    for (const c of this.cli) { c.enojo = Math.max(0, c.enojo - dt); c.feliz = Math.max(0, c.feliz - dt); const q = c.enojo ? 9 : c.feliz ? 7 : 1.6; c.g.position.y = 0.3 + Math.abs(Math.sin(t * q + c.f)) * (c.enojo ? 0.22 : c.feliz ? 0.35 : 0.04); c.m.scale.set(1, 1 + Math.sin(t * q * 2 + c.f) * 0.04, 1); c.m.rotation.z = c.enojo ? Math.sin(t * 24 + c.f) * 0.12 : 0; }
    for (let i = this.vuelan.length - 1; i >= 0; i--) { const v = this.vuelan[i]; v.t += dt; const q = Math.min(1, v.t / v.d); v.m.position.lerpVectors(v.a, v.b, q); v.m.position.y += Math.sin(q * Math.PI) * 0.75; v.m.rotation.set(q * 5, q * 4, 0); if (q >= 1) { this.S.remove(v.m); this.vuelan.splice(i, 1); this.hu.suelta(v.b.x, 1.1, v.b.z, 4, '#a8d08d', 0.4, 0.8, -0.5); } }
    const np = this.nv.geometry.attributes.position; for (let i = 0; i < np.count; i++) { let y = np.getY(i) - dt * (0.9 + (i % 5) * 0.12); if (y < 0) y = 14; np.setY(i, y); } np.needsUpdate = true;
    const u = this.usa, me = this.coc[this.yo]; this.marca.visible = !!u && this.modo === 'juego'; if (u && EST[u]) { const e = EST[u]; this.marca.position.set(e.x, 0.03, e.z); const s = Math.max(e.w, e.d) / 2 + 0.28 + Math.sin(t * 6) * 0.05; this.marca.scale.set(e.w / 2 + 0.35 + Math.sin(t * 6) * 0.04, e.d / 2 + 0.35 + Math.sin(t * 6) * 0.04, s); }
    const ay = this.modo === 'juego' && me && P.fase === 'cocina' && this.ayuda && EST[this.ayuda.est]; this.flecha.visible = !!ay; this.guia.visible = !!ay && Math.hypot(ay.x - me.x, ay.z - me.z) > 2.2; if (ay) { this.flecha.position.set(ay.x, 2.45 + Math.sin(t * 5) * 0.14, ay.z); const q = this.ayuda.p, a = Math.atan2(q[0] - me.x, q[1] - me.z); this.guia.position.set(me.x + Math.sin(a) * 0.95, 0.06, me.z + Math.cos(a) * 0.95); this.guia.rotation.y = a; }
    if (this.exp && P.fase === 'resultado') this.expulsa(dt, P); this.ch.paso(dt); this.hu.paso(dt); this.camara(dt, P, me);
  }
  /** a quien echan lo mandan a volar desde la puerta */
  expulsa(dt, P) {
    const x = this.exp, c = this.coc[x.i], J = c.J; x.t += dt; const r = c.root; r.visible = true; r.scale.setScalar(1); c.nom.visible = true; c.nom.material.opacity = 1; c.sabana.visible = false; c.gorro.visible = c.delantal.visible = true; c.aro.visible = false; c.R.root.children.forEach(o => { if (o.isSkinnedMesh) o.visible = true; });
    const s = x.t; if (s < 1.5) { r.position.set(mez(12.6, 15.4, s / 1.5), 0, 2); c.cuerpo.rotation.set(0, Math.PI / 2 - Math.max(0, s - 1.2) * 4, 0); const w = Math.sin(s * 14) * 0.7; J.legL.rotation.x = w; J.legR.rotation.x = -w; J.armL.rotation.set(-w, 0, 0); J.armR.rotation.set(w, 0, 0); }
    else if (s < 2.5) { r.position.set(15.4, 0, 2); c.cuerpo.rotation.set(0, mez(c.cuerpo.rotation.y, 0.4, 0.15), 0); J.legL.rotation.x = J.legR.rotation.x = 0; J.armR.rotation.set(0, 0, 2.5 + Math.sin(s * 16) * 0.35); J.armL.rotation.set(0, 0, 0); }
    else { const q = s - 2.5; if (!x.ya) { x.ya = 1; this.ch.suelta(15.4, 0.4, 2, 60, ['#ffd34d', '#ff8c2e', '#ffffff'], 5, 0.8, 4); this.hu.suelta(15.4, 0.4, 2, 24, '#eef2ff', 2.4, 1.3, -0.3); this.sacude = 0.7; } r.position.set(15.4 + q * 3.2, q * 6 + q * q * 1.6, 2 - q * 2.2); c.cuerpo.rotation.set(q * 9, q * 3, 0); J.armL.rotation.set(-2.4, 0, 0.6); J.armR.rotation.set(-2.4, 0, -0.6); if (azar() < 0.8) this.hu.suelta(r.position.x, r.position.y + 0.3, r.position.z, 1, '#ffffff', 0.3, 0.9, 0); if (q > 2.4) { if (r.visible && !x.fin) { x.fin = 1; this.ch.suelta(r.position.x, r.position.y, r.position.z, 30, '#ffffff', 5, 0.5, 0); } r.visible = !x.fin; } }
    c.x = -100; c.salto = -1;
  }
  camara(dt, P, me) {
    const C = this.cam, por = C.aspect < 1 ? Math.min(1.5, 1 / C.aspect * 0.95) : 1; let p, m, v = 5, f = 40; const t = this.t;
    if (this.fija) { p = this.fija.p; m = this.fija.m; f = this.fija.f || 40; v = this.fija.v || 60; }
    else if (this.modo === 'rol' && me) { const j = P.jugs[this.yo], a = j.rot + Math.sin(t * 0.5) * 0.25; p = V3(j.x + Math.sin(a) * 3.3, 2.15, j.z + Math.cos(a) * 3.3); m = V3(j.x, 1.02, j.z); v = 9; f = 46 * Math.min(1.25, por); }
    else if (P.fase === 'resultado' && this.exp && this.modo !== 'demo') { p = V3(20.5, 2.6, 9.5); const q = Math.max(0, this.exp.t - 2.5); m = V3(14.8 + q * 2, 1.3 + Math.min(16, q * 6 + q * q * 1.2), 1.8 - q * 1.5); v = 5; f = 42 * Math.min(1.4, por); }
    else if ((P.fase === 'reunion' || P.fase === 'resultado') && this.modo !== 'demo') { const l = C.aspect > 1.15 ? 2.3 : 0; p = V3(9.6 + l * 0.7, 6.4 * por, 9.8 * Math.max(1, por * 0.9)); m = V3(9.6 + l, 0.6, C.aspect > 1.15 ? 1 : 5.6); v = 4; }
    else if (P.fase === 'fin' && this.modo !== 'demo') { p = V3(9.6 + Math.sin(t * 0.2) * 3, 5.2 * por, 10 * por); m = V3(9.6, 0.9, 1); v = 3; }
    else if (this.modo === 'juego' && me) { const q = 1.14 * this.zoom * por; m = V3(lim(me.x, -9.5, 9.5), 0.5, lim(me.z, -5.2, 5) + 0.2); p = V3(m.x, 12.6 * q, m.z + 8.6 * q); v = 7; }
    else { const a = Math.sin(t * 0.11); p = V3(a * 5 + 3, 12.5 * por, 14.5 * por); m = V3(a * 3.4 - 1.8 * (C.aspect > 1.2 ? 1 : 0), 0, 0.3); v = 2; f = 40; }
    const k = this.ya ? 1 - Math.exp(-dt * v) : 1; this.ya = true; C.position.lerp(p, k); this.mira.lerp(m, k); C.fov = mez(C.fov, f, k); C.near = lim(C.position.distanceTo(this.mira) * 0.12, 0.3, 2.5); C.updateProjectionMatrix(); this.sacude = Math.max(0, this.sacude - dt); const s = this.o.calma ? 0 : this.sacude * 0.12; C.position.x += (azar() - 0.5) * s; C.position.y += (azar() - 0.5) * s; C.lookAt(this.mira);
  }
  salta() { this.ya = false; }
  dibuja() { this.ren.render(this.S, this.cam); }
  /** posición en pantalla de un punto del mundo */
  aPantalla(x, y, z) { const v = V3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z < 1]; }
}
export const carga = () => robotListo() ? Promise.resolve(true) : cargarRobot('robot-lite.glb');
export { THREE, choca };
