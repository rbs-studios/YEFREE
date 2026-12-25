// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — modelos 3D de las armas y consumibles
//  Cada arma tiene su propio modelo: piezas, proporciones, miras, cañones,
//  culatas, cargadores, accesorios y acabado se eligen con una semilla única
//  por arma, y la rareza define materiales (gastado → dorado → energía).
// ═══════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARMAS, RAREZAS, consPorId } from './arena-armas.js?v=2026.12.25-e';
import { compactar } from './arena-lote.js?v=2026.12.25-e';

const PI = Math.PI;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
const css = c => '#' + new THREE.Color(c).getHexString();
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return o.getHex(); };

// ───────── texturas pintadas a mano (canvas) ─────────
const TEX = new Map();
function canvasTex(key, size, draw, srgb = true) {
  if (TEX.has(key)) return TEX.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); draw(x, size);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; TEX.set(key, t); return t;
}
function speckle(x, s, n, a, R, col) { for (let i = 0; i < n; i++) { x.fillStyle = col || (R() < 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + a + ')'); const r = 0.5 + R() * 1.5; x.fillRect(R() * s, R() * s, r, r); } }
function camo(pat, a, b, worn, seed) {
  return canvasTex('camo|' + pat + '|' + a + '|' + b + '|' + worn + '|' + (seed % 7), 256, (x, s) => {
    const R = mulberry(seed * 13 + 7), A = css(a), Bc = css(b), D = css(shade(a, 0.62)), L = css(shade(a, 1.25));
    x.fillStyle = A; x.fillRect(0, 0, s, s);
    if (pat === 'digital') { for (let i = 0; i < 260; i++) { x.fillStyle = [Bc, D, L][i % 3]; const q = 8 * (1 + Math.floor(R() * 3)); x.fillRect(Math.floor(R() * 32) * 8, Math.floor(R() * 32) * 8, q, 8 * (1 + Math.floor(R() * 2))); } }
    else if (pat === 'stripes') { x.strokeStyle = Bc; x.lineWidth = 18; for (let i = -s; i < s * 2; i += 52) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + s, s); x.stroke(); } }
    else if (pat === 'tiger') { x.fillStyle = Bc; for (let i = 0; i < 14; i++) { const y0 = R() * s; x.beginPath(); x.moveTo(0, y0); for (let k = 0; k <= 8; k++) x.lineTo(k * s / 8, y0 + Math.sin(k + i) * 10 + R() * 6); for (let k = 8; k >= 0; k--) x.lineTo(k * s / 8, y0 + 7 + Math.sin(k * 1.3 + i) * 6); x.fill(); } }
    else if (pat === 'hex') { x.strokeStyle = Bc; x.lineWidth = 2.5; const r = 14; for (let yy = 0; yy < s + r; yy += r * 1.5) for (let xx = 0; xx < s + r; xx += r * 1.732) { const ox = xx + ((yy / (r * 1.5)) % 2 ? r * 0.866 : 0); x.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * PI * 2 + PI / 6; x.lineTo(ox + Math.cos(an) * r, yy + Math.sin(an) * r); } x.closePath(); x.stroke(); } }
    else if (pat === 'splat') { for (let i = 0; i < 40; i++) { x.fillStyle = [Bc, D, L][i % 3]; x.beginPath(); x.ellipse(R() * s, R() * s, 8 + R() * 26, 6 + R() * 18, R() * 3, 0, PI * 2); x.fill(); } }
    else if (pat === 'carbon') { x.fillStyle = '#1b1d21'; x.fillRect(0, 0, s, s); for (let yy = 0; yy < s; yy += 8) for (let xx = 0; xx < s; xx += 8) { x.fillStyle = ((xx + yy) / 8) % 2 ? '#2a2d33' : '#16181b'; x.fillRect(xx, yy, 8, 4); x.fillStyle = ((xx + yy) / 8) % 2 ? '#16181b' : '#2a2d33'; x.fillRect(xx, yy + 4, 8, 4); } }
    else if (pat === 'damascus') { x.strokeStyle = css(shade(a, 0.75)); x.lineWidth = 2; for (let i = 0; i < 46; i++) { x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(k * 8, i * 6 + Math.sin(k * 0.5 + i * 0.7) * 6); x.stroke(); } }
    else if (pat === 'circuit') { x.fillStyle = '#0d0f14'; x.fillRect(0, 0, s, s); x.strokeStyle = Bc; x.lineWidth = 2; for (let i = 0; i < 26; i++) { let px = R() * s, py = R() * s; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { if (R() < 0.5) px += (R() - 0.5) * 90; else py += (R() - 0.5) * 90; x.lineTo(px, py); } x.stroke(); x.fillStyle = Bc; x.fillRect(px - 3, py - 3, 6, 6); } }
    if (worn) { speckle(x, s, 900, 0.18, R); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; for (let i = 0; i < 40; i++) { x.beginPath(); const px = R() * s, py = R() * s; x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 30, py + (R() - 0.5) * 8); x.stroke(); } }
    else speckle(x, s, 400, 0.06, R);
  });
}
const woodTex = () => canvasTex('wood', 256, (x, s) => { const R = mulberry(5); const g = x.createLinearGradient(0, 0, s, 0); g.addColorStop(0, '#8a5630'); g.addColorStop(0.5, '#a96d3d'); g.addColorStop(1, '#7c4b28'); x.fillStyle = g; x.fillRect(0, 0, s, s); for (let i = 0; i < 70; i++) { x.strokeStyle = 'rgba(60,30,10,' + (0.15 + R() * 0.25) + ')'; x.lineWidth = 0.6 + R() * 1.6; x.beginPath(); const y0 = R() * s; for (let k = 0; k <= 16; k++) x.lineTo(k * s / 16, y0 + Math.sin(k * 0.6 + i) * 3 + R() * 1.5); x.stroke(); } speckle(x, s, 300, 0.08, R); });
const gripTex = () => canvasTex('grip', 128, (x, s) => { x.fillStyle = '#202226'; x.fillRect(0, 0, s, s); x.fillStyle = '#2d3036'; for (let yy = 0; yy < s; yy += 6) for (let xx = (yy / 6) % 2 ? 3 : 0; xx < s; xx += 6) x.fillRect(xx, yy, 3, 3); });

// ───────── materiales (PBR) ─────────
const MATS = new Map();
function std(key, o) { if (MATS.has(key)) return MATS.get(key); const m = new THREE.MeshStandardMaterial(o); m.userData.k = key; MATS.set(key, m); return m; }
const MT = {
  dark: () => std('dark', { color: 0x2a2d33, metalness: 0.75, roughness: 0.4 }),
  steel: () => std('steel', { color: 0xb4bcc6, metalness: 0.9, roughness: 0.24 }),
  black: () => std('black', { color: 0x16171a, metalness: 0.35, roughness: 0.55 }),
  rubber: () => std('rubber', { map: gripTex(), color: 0xffffff, metalness: 0, roughness: 0.9 }),
  gold: () => std('gold', { color: 0xf3bf4a, metalness: 1, roughness: 0.2 }),
  chrome: () => std('chrome', { color: 0xe8ecf0, metalness: 1, roughness: 0.08 }),
  wood: (t) => std('wood' + (t || ''), { map: woodTex(), color: t || 0xffffff, metalness: 0, roughness: 0.62 }),
  glow: (c, k) => std('glow' + c + '|' + (k || 1.8), { color: c, emissive: c, emissiveIntensity: k || 1.8, roughness: 0.35, metalness: 0 }),
  lens: () => std('lens', { color: 0x0b1a33, metalness: 0.7, roughness: 0.04, emissive: 0x15305a, emissiveIntensity: 0.5 }),
  red: () => std('redlens', { color: 0xff2a2a, emissive: 0xff2020, emissiveIntensity: 2.2 }),
  poly: (c, r) => std('poly' + c + '|' + (r || 0.5), { color: c, metalness: 0.05, roughness: r || 0.5 }),
  metal: (c, r) => std('met' + c + '|' + (r || 0.35), { color: c, metalness: 0.85, roughness: r || 0.35 }),
  paint: (pat, a, b, worn, seed) => std('paint|' + pat + '|' + a + '|' + b + '|' + worn + '|' + (seed % 7), { map: camo(pat, a, b, worn, seed), color: 0xffffff, metalness: pat === 'carbon' ? 0.2 : 0.3, roughness: worn ? 0.72 : pat === 'carbon' ? 0.35 : 0.45 }),
  plastic: (c) => std('plas' + c, { color: c, metalness: 0, roughness: 0.32 }),
  glass: (c) => std('glass' + c, { color: c, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, emissive: c, emissiveIntensity: 0.4 })
};

// ───────── constructor de piezas ─────────
const _E = new THREE.Euler(), _Q = new THREE.Quaternion(), _P = new THREE.Vector3(), _S = new THREE.Vector3();
class Kit {
  constructor() { this.parts = []; this.sp = false; this.muzzle = [0, 0.06, -0.5]; this.len = 0.5; }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) { _E.set(rx, ry, rz); _Q.setFromEuler(_E); _P.set(x, y, z); if (s) _S.set(s[0], s[1], s[2]); else _S.set(1, 1, 1); this.parts.push({ g, m, mx: new THREE.Matrix4().compose(_P, _Q, _S), sp: this.sp }); return this; }
  box(w, h, d, m, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz); }
  rb(w, h, d, m, x, y, z, rx, ry, rz, r) { const rad = Math.min(r != null ? r : Math.min(w, h, d) * 0.3, Math.min(w, h, d) * 0.49); return this.add(new RoundedBoxGeometry(w, h, d, 2, rad), m, x, y, z, rx, ry, rz); }
  // cilindro a lo largo de Z: rf radio delantero (−z), rb radio trasero (+z)
  cz(rf, rbk, len, m, x, y, z, seg, rz) { return this.add(new THREE.CylinderGeometry(rbk, rf, len, seg || 14), m, x, y, z, PI / 2, 0, rz || 0); }
  cy(rt, rbt, h, m, x, y, z, seg, rx, rz) { return this.add(new THREE.CylinderGeometry(rt, rbt, h, seg || 12), m, x, y, z, rx || 0, 0, rz || 0); }
  cx(r, len, m, x, y, z, seg) { return this.add(new THREE.CylinderGeometry(r, r, len, seg || 12), m, x, y, z, 0, 0, PI / 2); }
  sph(r, m, x, y, z, s, seg) { return this.add(new THREE.SphereGeometry(r, seg || 14, Math.max(8, (seg || 14) - 4)), m, x, y, z, 0, 0, 0, s); }
  tor(R, t, m, x, y, z, rx, ry, rz, arc) { return this.add(new THREE.TorusGeometry(R, t, 8, 20, arc || PI * 2), m, x, y, z, rx || 0, ry || 0, rz || 0); }
  // perfil 2D (x = hacia adelante, y = arriba) extruido en grosor X; empieza en z0 y avanza hacia −z
  ext(shape, th, m, z0, y0, bevel, x0) { const g = new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel ? bevel * 0.8 : 0, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -th / 2); return this.add(g, m, x0 || 0, y0 || 0, z0, 0, PI / 2, 0); }
  lathe(pts, m, x, y, z, rx, seg) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 16), m, x, y, z, rx == null ? -PI / 2 : rx); }
  build() {
    const root = new THREE.Group(), spin = new THREE.Group(); spin.name = 'spin';
    const buckets = new Map();
    for (const p of this.parts) { const k = (p.sp ? 's|' : 'm|') + p.m.uuid; let b = buckets.get(k); if (!b) buckets.set(k, b = { m: p.m, sp: p.sp, list: [] }); b.list.push(p); }
    for (const b of buckets.values()) {
      const geos = b.list.map(p => { let g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.mx); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && a !== 'uv') g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.morphAttributes = {}; return g; });
      const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(merged, b.m); mesh.castShadow = true; mesh.receiveShadow = true; (b.sp ? spin : root).add(mesh);
    }
    this.parts.forEach(p => p.g.dispose());
    if (spin.children.length) { spin.position.set(this.spinC[0], this.spinC[1], this.spinC[2]); root.add(spin); }
    root.userData.muzzle = this.muzzle; root.userData.len = this.len; return root;
  }
}

// ───────── piezas reutilizables ─────────
function grip(k, z, ang, m, h) { k.rb(0.034, h || 0.115, 0.052, m, 0, -0.045, z + 0.012, ang == null ? 0.28 : ang, 0, 0, 0.012); }
function trigger(k, z, gold) { k.box(0.007, 0.004, 0.05, MT.black(), 0, -0.004, z - 0.03); k.box(0.007, 0.022, 0.005, MT.black(), 0, 0.006, z - 0.055); k.box(0.004, 0.018, 0.005, gold ? MT.gold() : MT.steel(), 0, 0.006, z - 0.026, 0.35); }
function rails(k, z0, z1, y, w, m) { const n = Math.max(2, Math.floor(Math.abs(z1 - z0) / 0.014)); for (let i = 0; i < n; i++) k.box(w, 0.007, 0.008, m || MT.black(), 0, y, z0 - i * (z0 - z1) / n); k.box(w * 0.7, 0.006, Math.abs(z1 - z0), m || MT.black(), 0, y - 0.004, (z0 + z1) / 2); }
function muzzleDev(k, type, z, y, r, gold) {
  const m = gold ? MT.gold() : MT.dark();
  if (type === 'brake') { k.rb(r * 3, r * 2.4, 0.05, m, 0, y, z - 0.025, 0, 0, 0, 0.004); for (let i = 0; i < 3; i++) k.box(r * 3.1, r * 0.5, 0.006, MT.black(), 0, y, z - 0.012 - i * 0.012); return z - 0.05; }
  if (type === 'supp') { k.cz(r * 2.1, r * 2.1, 0.16, m, 0, y, z - 0.08, 16); k.cz(r * 2.25, r * 2.25, 0.012, MT.black(), 0, y, z - 0.004); k.cz(r * 2.25, r * 2.25, 0.012, MT.black(), 0, y, z - 0.155); return z - 0.16; }
  if (type === 'flash') { k.cz(r * 1.7, r * 1.3, 0.045, m, 0, y, z - 0.022, 8); return z - 0.045; }
  if (type === 'comp') { k.rb(r * 2.6, r * 2.6, 0.035, m, 0, y, z - 0.018, 0, 0, 0, 0.005); k.box(r * 0.8, r * 2.8, 0.006, MT.black(), 0, y + r * 0.4, z - 0.02); return z - 0.035; }
  return z;
}
function sight(k, type, z, y, gold) {
  const body = gold ? MT.gold() : MT.black();
  if (type === 'iron') { k.box(0.02, 0.018, 0.012, body, 0, y + 0.009, z + 0.04); k.box(0.006, 0.02, 0.006, body, 0, y + 0.01, z - 0.2); }
  else if (type === 'dot') { k.rb(0.03, 0.028, 0.045, body, 0, y + 0.016, z, 0, 0, 0, 0.006); k.cz(0.011, 0.011, 0.003, MT.lens(), 0, y + 0.018, z - 0.023); k.box(0.002, 0.002, 0.001, MT.red(), 0, y + 0.018, z + 0.01); }
  else if (type === 'holo') { k.box(0.034, 0.01, 0.055, body, 0, y + 0.006, z); k.box(0.006, 0.034, 0.05, body, -0.016, y + 0.024, z); k.box(0.006, 0.034, 0.05, body, 0.016, y + 0.024, z); k.box(0.034, 0.006, 0.05, body, 0, y + 0.042, z); k.box(0.026, 0.026, 0.002, MT.lens(), 0, y + 0.024, z - 0.02); }
  else if (type === 'acog') { k.box(0.022, 0.012, 0.05, body, 0, y + 0.007, z); k.cz(0.017, 0.014, 0.1, body, 0, y + 0.03, z, 14); k.cz(0.019, 0.019, 0.004, MT.lens(), 0, y + 0.03, z - 0.05); }
  else if (type === 'scope') { k.box(0.016, 0.02, 0.012, body, 0, y + 0.01, z + 0.05); k.box(0.016, 0.02, 0.012, body, 0, y + 0.01, z - 0.05); k.cz(0.017, 0.017, 0.2, body, 0, y + 0.034, z, 16); k.cz(0.03, 0.019, 0.06, body, 0, y + 0.034, z - 0.12, 16); k.cz(0.022, 0.025, 0.04, body, 0, y + 0.034, z + 0.11, 16); k.cy(0.009, 0.009, 0.02, body, 0, y + 0.058, z); k.cx(0.008, 0.06, body, 0, y + 0.034, z); k.cz(0.027, 0.027, 0.003, MT.lens(), 0, y + 0.034, z - 0.151); }
}
function magStraight(k, z, len, m, ang, w) { k.rb(w || 0.024, len, 0.05, m, 0, -len / 2 + 0.005, z, ang || 0.06, 0, 0, 0.006); k.box((w || 0.024) + 0.004, 0.01, 0.054, MT.black(), 0, -len + 0.004, z + (ang || 0.06) * len * 0.5); }
function magCurved(k, z, len, m) { const n = 4; for (let i = 0; i < n; i++) { const a = 0.08 + i * 0.12; k.rb(0.024, len / n + 0.006, 0.05, m, 0, -i * (len / n) * Math.cos(a) - len / n / 2 + 0.01, z + Math.sin(a) * i * len / n * 0.9 - i * 0.004, a, 0, 0, 0.006); } }
function drum(k, z, r, m) { k.cx(r, 0.05, m, 0, -r - 0.01, z); k.cx(r * 0.5, 0.054, MT.black(), 0, -r - 0.01, z); }
function stock(k, type, z, len, m, R) {
  if (type === 'none') return;
  if (type === 'tube') { k.cz(0.014, 0.014, len, MT.black(), 0, 0.04, z + len / 2); k.rb(0.04, 0.08, 0.1, m, 0, 0.025, z + len - 0.04, 0, 0, 0, 0.01); k.rb(0.044, 0.09, 0.015, MT.rubber(), 0, 0.022, z + len + 0.012, 0, 0, 0, 0.005); }
  else if (type === 'fixed') { k.rb(0.04, 0.075, len, m, 0, 0.03, z + len / 2, -0.06, 0, 0, 0.015); k.rb(0.044, 0.095, 0.016, MT.rubber(), 0, 0.022, z + len + 0.005, 0, 0, 0, 0.006); }
  else if (type === 'skel') { k.box(0.012, 0.012, len, m, 0, 0.065, z + len / 2); k.box(0.012, 0.012, len * 1.05, m, 0, 0.0, z + len / 2, 0.18); k.rb(0.04, 0.1, 0.018, MT.rubber(), 0, 0.03, z + len, 0, 0, 0, 0.006); }
  else if (type === 'precision') { k.rb(0.042, 0.07, len, m, 0, 0.028, z + len / 2, 0, 0, 0, 0.012); k.rb(0.03, 0.025, len * 0.5, m, 0, 0.078, z + len * 0.6, 0, 0, 0, 0.008); k.rb(0.046, 0.11, 0.018, MT.rubber(), 0, 0.02, z + len + 0.006, 0, 0, 0, 0.006); k.box(0.01, 0.04, 0.03, MT.steel(), 0, -0.02, z + len * 0.85); }
  else if (type === 'thumb') { k.rb(0.04, 0.03, len, m, 0, 0.065, z + len / 2, 0, 0, 0, 0.01); k.rb(0.04, 0.03, len * 0.9, m, 0, -0.005, z + len / 2 + 0.02, 0.15, 0, 0, 0.01); k.rb(0.046, 0.11, 0.022, m, 0, 0.028, z + len, 0, 0, 0, 0.01); }
  else if (type === 'wood') { const s = new THREE.Shape(); s.moveTo(0, 0.07); s.lineTo(-len, 0.065); s.lineTo(-len - 0.01, -0.06); s.quadraticCurveTo(-len * 0.5, -0.02, 0, 0.0); s.lineTo(0, 0.07); k.ext(s, 0.04, MT.wood(), z, -0.005, 0.004); k.rb(0.046, 0.13, 0.016, MT.rubber(), 0, 0.005, z + len + 0.008, 0, 0, 0, 0.006); }
  void R;
}
function accessory(k, R, z, y) {
  const r = R();
  if (r < 0.22) { k.cy(0.009, 0.011, 0.07, MT.black(), 0, y - 0.04, z, 10); }                                           // empuñadura vertical
  else if (r < 0.38) { k.cz(0.012, 0.012, 0.06, MT.black(), 0.026, y - 0.005, z, 12); k.cz(0.011, 0.011, 0.002, MT.glow(0xfff6d0, 1.2), 0.026, y - 0.005, z - 0.031); } // linterna
  else if (r < 0.52) { k.rb(0.018, 0.016, 0.04, MT.black(), 0.024, y - 0.004, z, 0, 0, 0, 0.004); k.cz(0.003, 0.003, 0.002, MT.red(), 0.024, y - 0.004, z - 0.021); } // láser
  else if (r < 0.62) { for (const sx of [-1, 1]) k.box(0.008, 0.008, 0.12, MT.black(), sx * 0.012, y - 0.015, z + 0.05, 0, sx * 0.05, 0); } // bípode plegado
}
function rarityFx(k, tier, R, y, z0, z1, w) {
  const C = RAREZAS[tier].hex;
  if (tier >= 2 && tier < 5) for (const sx of [-1, 1]) k.box(0.002, 0.005, Math.abs(z1 - z0) * 0.55, MT.glow(C, tier === 4 ? 0.9 : 0.6), sx * (w / 2 + 0.0015), y, (z0 + z1) / 2);
  if (tier === 5) { const L = Math.abs(z1 - z0); for (const sx of [-1, 1]) { k.box(0.003, 0.007, L * 0.8, MT.glow(C, 2.6), sx * (w / 2 + 0.002), y, (z0 + z1) / 2); const n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) k.box(0.003, 0.016, 0.006, MT.glow(C, 2.2), sx * (w / 2 + 0.002), y - 0.016, z0 - 0.02 - i * 0.014); } k.box(w * 0.5, 0.003, L * 0.5, MT.glow(C, 2), 0, y + 0.03, (z0 + z1) / 2); }
}

// ───────── estilos según rareza ─────────
function finish(w, R, style) {
  const t = w.r, pats = [['solid'], ['solid', 'stripes', 'splat'], ['digital', 'hex', 'splat', 'stripes'], ['tiger', 'hex', 'digital', 'carbon'], ['damascus', 'carbon', 'hex'], ['circuit', 'carbon']][t];
  // las armas base usan esquemas de pintura según la rareza (las especiales conservan sus colores propios)
  const SCH = [[[0x4a4a42, 0x2e2e28], [0x5a4a36, 0x3a3024], [0x3e4a3a, 0x2a3328], [0x55524a, 0x7a6a50]], [[0x6b7a4a, 0x3e4a2a], [0xb8a27a, 0x6b5a3e], [0x4a5a3a, 0x8a9a6a], [0x7a6a4a, 0x4a3e2a]], [[0x3a5a8a, 0x1e2e44], [0x6a7a8a, 0x2e3a4a], [0x2e6a8a, 0x9ad0e8], [0x4a5a6a, 0x3aa0ff]], [[0x5a2e8a, 0x1a1a2a], [0x8a4ad0, 0x2a1a3a], [0x3a2a5a, 0xb04dff], [0x2a2a3a, 0x9a5aff]], [[0x1a1a1e, 0xf3bf4a], [0xe8e2d4, 0xc8962a], [0x2a2016, 0xffae2e], [0xf4f0e6, 0x1a1a1e]], [[0x111114, 0xff3d6e], [0x1a0a14, 0xff5a8a], [0x101820, 0xff3d6e], [0x1a1a1a, 0xffcc33]]];
  const sc = w.base ? pick(R, SCH[t]) : [w.a, w.b];
  const pat = style === 'gold' ? 'damascus' : pick(R, pats), a = style === 'gold' ? 0xf3bf4a : sc[0], b = style === 'gold' ? 0xb8862a : (t === 5 && !w.base ? RAREZAS[5].hex : sc[1]);
  const plastic = style === 'water' || style === 'toy';
  return {
    body: plastic ? MT.plastic(w.a) : style === 'gold' ? MT.gold() : MT.paint(pat, a, b, t === 0, w.i),
    lower: plastic ? MT.plastic(w.b) : style === 'gold' ? MT.metal(0x2a2216, 0.3) : t >= 3 ? MT.paint('carbon', 0x222, 0x333, false, 1) : MT.poly(shade(w.a, 0.45), 0.55),
    metal: plastic ? MT.plastic(shade(w.b, 0.8)) : style === 'gold' ? MT.gold() : t === 0 ? MT.metal(0x6a6258, 0.6) : MT.dark(),
    barrel: plastic ? MT.plastic(0xff8a1f) : style === 'gold' ? MT.chrome() : t === 0 ? MT.metal(0x7a7066, 0.55) : MT.steel(),
    grip: plastic ? MT.plastic(shade(w.a, 0.7)) : MT.rubber(),
    accentGold: t >= 4 || style === 'gold', tier: t, plastic
  };
}

// ═══════════════════════ GENERADORES POR CATEGORÍA ═══════════════════════
function genPistol(k, w, R, F) {
  const Ls = 0.165 + R() * 0.055, y = 0.058, sv = pick(R, ['std', 'block', 'race', 'compact']);
  k.rb(0.033, 0.036, Ls, F.body, 0, y, 0.045 - Ls / 2, 0, 0, 0, sv === 'block' ? 0.003 : 0.008);
  for (let i = 0; i < 5; i++) k.box(0.0345, 0.022, 0.003, MT.black(), 0, y, 0.035 - i * 0.007);
  if (sv === 'race') for (let i = 0; i < 4; i++) k.box(0.0345, 0.01, 0.012, MT.black(), 0, y + 0.006, -0.03 - i * 0.022);
  k.rb(0.029, 0.024, Ls * 0.8, F.lower, 0, 0.03, 0.03 - Ls * 0.4, 0, 0, 0, 0.006);
  k.cz(0.0075, 0.0075, 0.014, F.barrel, 0, y, 0.045 - Ls - 0.004);
  grip(k, 0.012, 0.22, F.grip, 0.1); trigger(k, 0.012, F.accentGold);
  k.box(0.02, 0.007, 0.006, MT.black(), 0, y + 0.022, 0.04); k.box(0.004, 0.007, 0.004, F.accentGold ? MT.gold() : MT.black(), 0, y + 0.022, 0.05 - Ls);
  let mz = 0.045 - Ls - 0.01;
  if (R() < 0.35 || sv === 'race') mz = muzzleDev(k, 'comp', mz + 0.006, y, 0.012, F.accentGold);
  if (R() < 0.4) { k.rb(0.024, 0.05, 0.04, F.metal, 0, -0.112, 0.042, 0.22, 0, 0, 0.005); } else k.box(0.03, 0.008, 0.05, MT.black(), 0, -0.098, 0.04, 0.22);
  if (w.r >= 3 || R() < 0.25) sight(k, 'dot', -0.02, y + 0.018, F.accentGold);
  if (R() < 0.3) { k.rb(0.022, 0.018, 0.04, MT.black(), 0, 0.012, -Ls * 0.55, 0, 0, 0, 0.004); k.cz(0.003, 0.003, 0.002, MT.red(), 0, 0.012, -Ls * 0.55 - 0.021); }
  rarityFx(k, w.r, R, y - 0.006, 0.03, 0.045 - Ls, 0.033);
  k.muzzle = [0, y, mz]; k.len = -mz;
}
function genRevolver(k, w, R, F) {
  const BL = 0.11 + R() * 0.11, y = 0.062;
  k.rb(0.034, 0.052, 0.11, F.metal, 0, 0.052, -0.015, 0, 0, 0, 0.008);
  k.cz(0.026, 0.026, 0.052, F.barrel, 0, 0.056, -0.03, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.box(0.006, 0.006, 0.048, MT.black(), Math.cos(a) * 0.026, 0.056 + Math.sin(a) * 0.026, -0.03); }
  k.cz(0.011, 0.011, BL, F.barrel, 0, y + 0.008, -0.06 - BL / 2, 14); k.box(0.012, 0.01, BL, F.metal, 0, y + 0.021, -0.06 - BL / 2);
  if (R() < 0.5) k.rb(0.018, 0.02, BL * 0.9, F.metal, 0, 0.05, -0.06 - BL * 0.45, 0, 0, 0, 0.005); else k.cz(0.006, 0.006, BL * 0.6, F.barrel, 0, 0.05, -0.06 - BL * 0.3);
  k.box(0.008, 0.02, 0.012, F.barrel, 0, 0.086, 0.04, -0.5);
  const gs = new THREE.Shape(); gs.moveTo(0, 0.03); gs.lineTo(-0.04, 0.025); gs.quadraticCurveTo(-0.055, -0.04, -0.04, -0.09); gs.lineTo(-0.005, -0.085); gs.quadraticCurveTo(0.01, -0.03, 0, 0.03);
  k.ext(gs, 0.03, F.plastic ? F.lower : MT.wood(F.tier >= 4 ? 0x8a5a3a : 0xffffff), 0.035, 0.0, 0.004);
  if (F.accentGold) k.cx(0.007, 0.034, MT.gold(), 0, -0.03, 0.045);
  trigger(k, 0.02, F.accentGold); k.box(0.004, 0.01, 0.006, MT.black(), 0, y + 0.03, -0.06 - BL + 0.01);
  if (w.r >= 4 && R() < 0.6) sight(k, 'acog', -0.04, y + 0.026, F.accentGold);
  rarityFx(k, w.r, R, 0.052, 0.03, -0.06, 0.034);
  k.muzzle = [0, y + 0.008, -0.06 - BL]; k.len = 0.06 + BL;
}
function genRifle(k, w, R, F, cat) {
  const bull = cat !== 'burst' && R() < 0.2, L = (cat === 'dmr' ? 0.4 : 0.34) * (0.9 + R() * 0.25), H = 0.05 + R() * 0.015, W = 0.052;
  const zB = bull ? 0.32 : 0.13, zF = zB - L, y = 0.072;
  k.rb(W, H, L, F.body, 0, y, (zB + zF) / 2, 0, 0, 0, pick(R, [0.004, 0.01, 0.016]));
  k.rb(W * 0.94, 0.04, L * (bull ? 0.9 : 0.62), F.lower, 0, 0.03, zB - L * (bull ? 0.45 : 0.31), 0, 0, 0, 0.008);
  k.box(0.002, 0.018, 0.06, MT.black(), W / 2 + 0.001, y, zB - L * 0.45); k.box(0.018, 0.012, 0.025, F.metal, 0.03, y + 0.01, zB - L * 0.3);
  const HG = 0.18 + R() * 0.14, hgS = pick(R, ['quad', 'slim', 'vent', 'tri']), zH = zF - HG;
  if (hgS === 'slim') k.cz(0.024, 0.026, HG, F.metal, 0, y - 0.005, zF - HG / 2, 12);
  else if (hgS === 'tri') { k.rb(0.046, 0.05, HG, F.metal, 0, y - 0.004, zF - HG / 2, 0, 0, PI / 4, 0.01); }
  else { k.rb(0.048, 0.052, HG, F.metal, 0, y - 0.004, zF - HG / 2, 0, 0, 0, 0.006); if (hgS === 'vent') for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) k.box(0.002, 0.012, 0.02, MT.black(), sx * 0.025, y - 0.004, zF - 0.025 - i * HG / 5.5); }
  rails(k, zB - 0.01, zH + 0.01, y + H / 2 + 0.004, 0.03);
  const BL = (cat === 'dmr' ? 0.18 : 0.08) + R() * 0.14, br = 0.011 + R() * 0.004;
  k.cz(br, br, BL + 0.04, F.barrel, 0, y - 0.002, zH - BL / 2 + 0.02, 12);
  if (R() < 0.35) k.cz(br * 1.4, br * 1.4, 0.02, F.metal, 0, y - 0.002, zH - BL * 0.5, 10);
  const mz = muzzleDev(k, pick(R, cat === 'dmr' ? ['brake', 'supp', 'brake'] : ['flash', 'brake', 'supp', 'comp', 'flash']), zH - BL + 0.02, y - 0.002, br, F.accentGold);
  if (bull) { magStraight(k, 0.17, 0.12 + R() * 0.04, F.metal, 0.1); grip(k, -0.02, 0.24, F.grip); trigger(k, -0.02, F.accentGold); }
  else { if (R() < 0.6) magCurved(k, zB - L * 0.62, 0.15 + R() * 0.04, F.metal); else magStraight(k, zB - L * 0.62, 0.14 + R() * 0.05, F.metal, 0.12); grip(k, 0, 0.28, F.grip); trigger(k, 0, F.accentGold); }
  if (!bull) stock(k, cat === 'dmr' ? pick(R, ['precision', 'thumb', 'fixed']) : pick(R, ['tube', 'fixed', 'skel', 'tube']), zB, 0.18 + R() * 0.08, F.lower, R);
  else k.rb(0.046, 0.1, 0.018, MT.rubber(), 0, 0.04, zB + 0.006, 0, 0, 0, 0.006);
  sight(k, cat === 'dmr' ? pick(R, ['scope', 'acog']) : pick(R, w.r >= 3 ? ['holo', 'acog', 'dot', 'holo'] : ['iron', 'dot', 'iron', 'holo']), zB - L * 0.45, y + H / 2 + 0.008, F.accentGold);
  accessory(k, R, zF - HG * 0.45, y - 0.03);
  if (cat === 'burst') { k.box(0.006, 0.006, 0.03, MT.glow(0xff8a2a, 1.2), W / 2 + 0.003, y + 0.012, zB - 0.03); }
  rarityFx(k, w.r, R, y + 0.008, zB - 0.02, zF + 0.02, W);
  k.muzzle = [0, y - 0.002, mz]; k.len = -mz;
}
function genSmg(k, w, R, F) {
  const v = pick(R, ['box', 'angled', 'uzi', 'p90']), L = 0.2 + R() * 0.09, y = 0.068, zB = v === 'p90' ? 0.2 : 0.09, zF = zB - L;
  if (v === 'p90') { k.rb(0.05, 0.08, L, F.body, 0, 0.05, (zB + zF) / 2, 0, 0, 0, 0.022); k.rb(0.03, 0.012, L * 0.7, MT.glass(0xffd06a), 0, 0.094, zB - L * 0.5, 0, 0, 0, 0.004); }
  else { k.rb(0.05, 0.06, L, F.body, 0, y, (zB + zF) / 2, 0, 0, 0, 0.01); if (v === 'angled') k.rb(0.046, 0.05, 0.09, F.lower, 0, 0.03, zF + 0.04, -0.6, 0, 0, 0.01); }
  const BL = 0.04 + R() * 0.08; k.cz(0.01, 0.01, BL + 0.03, F.barrel, 0, y - 0.005, zF - BL / 2 + 0.01);
  const mz = muzzleDev(k, pick(R, ['supp', 'flash', 'none', 'supp', 'comp']), zF - BL + 0.01, y - 0.005, 0.01, F.accentGold);
  if (v === 'uzi') { k.rb(0.03, 0.15, 0.05, F.grip, 0, -0.05, 0.012, 0.08, 0, 0, 0.01); k.box(0.026, 0.06, 0.04, F.metal, 0, -0.14, 0.02, 0.08); }
  else { grip(k, 0, 0.3, F.grip, 0.1); if (v !== 'p90') magStraight(k, zF + 0.05 + R() * 0.03, 0.15 + R() * 0.07, F.metal, 0.04); }
  trigger(k, 0, F.accentGold);
  if (v !== 'p90') stock(k, pick(R, ['skel', 'none', 'tube', 'skel']), zB, 0.15 + R() * 0.05, F.lower, R);
  if (R() < 0.6) sight(k, pick(R, ['dot', 'holo', 'iron']), zB - L * 0.5, (v === 'p90' ? 0.1 : y + 0.03), F.accentGold);
  if (R() < 0.5) k.cy(0.009, 0.011, 0.06, MT.black(), 0, y - 0.06, zF + 0.01, 10);
  rarityFx(k, w.r, R, y, zB - 0.02, zF + 0.02, 0.05);
  k.muzzle = [0, y - 0.005, mz]; k.len = -mz;
}
function genShotgun(k, w, R, F, cat) {
  const dbl = cat === 'pump' && R() < 0.3, sawn = cat === 'pump' && !dbl && R() < 0.2, y = 0.07;
  const L = 0.2 + R() * 0.05, zB = 0.13, zF = zB - L, BL = (sawn ? 0.2 : 0.36) + R() * 0.16;
  k.rb(0.054, 0.07, L, F.body, 0, y - 0.005, (zB + zF) / 2, 0, 0, 0, 0.01);
  if (dbl) { for (const sx of [-1, 1]) k.cz(0.017, 0.017, BL, F.barrel, sx * 0.018, y + 0.005, zF - BL / 2, 14); k.box(0.006, 0.01, BL, F.metal, 0, y + 0.024, zF - BL / 2); }
  else {
    k.cz(0.017, 0.017, BL, F.barrel, 0, y + 0.012, zF - BL / 2, 14);
    k.cz(0.014, 0.014, BL * 0.82, F.metal, 0, y - 0.024, zF - BL * 0.41, 12);
    if (cat === 'shotgun' && R() < 0.6) { k.rb(0.04, 0.012, BL * 0.7, F.metal, 0, y + 0.032, zF - BL * 0.4, 0, 0, 0, 0.004); for (let i = 0; i < 6; i++) k.box(0.042, 0.006, 0.008, MT.black(), 0, y + 0.036, zF - 0.03 - i * BL * 0.1); }
  }
  const fz = zF - 0.07 - R() * 0.04, fm = cat === 'pump' && !F.plastic ? MT.wood() : F.lower;
  k.rb(0.046, 0.044, 0.12, fm, 0, y - 0.024, fz, 0, 0, 0, 0.012); for (let i = 0; i < 6; i++) k.box(0.048, 0.046, 0.004, MT.black(), 0, y - 0.024, fz - 0.05 + i * 0.02);
  if (R() < 0.45 && !dbl) for (let i = 0; i < 4; i++) k.cz(0.007, 0.007, 0.03, MT.poly(0xc0392b, 0.5), 0.032, y - 0.01 + (i % 2) * 0.016, zB - 0.06 - Math.floor(i / 2) * 0.02, 8);
  grip(k, 0, 0.3, F.grip); trigger(k, 0, F.accentGold);
  if (!sawn) stock(k, cat === 'pump' && !F.plastic ? 'wood' : pick(R, ['fixed', 'tube', 'skel']), zB, 0.22 + R() * 0.06, cat === 'pump' ? MT.wood() : F.lower, R);
  if (cat === 'shotgun' && R() < 0.6) sight(k, pick(R, ['holo', 'dot']), zB - L * 0.5, y + 0.03, F.accentGold); else k.sph(0.004, F.accentGold ? MT.gold() : MT.steel(), 0, y + 0.032, zF - BL + 0.01);
  rarityFx(k, w.r, R, y, zB - 0.02, zF + 0.02, 0.054);
  k.muzzle = [0, y + 0.012, zF - BL]; k.len = BL - zF;
}
function genSniper(k, w, R, F) {
  const L = 0.36 + R() * 0.08, y = 0.07, zB = 0.15, zF = zB - L, BL = 0.36 + R() * 0.18;
  k.rb(0.05, 0.055, L, F.body, 0, y, (zB + zF) / 2, 0, 0, 0, 0.01);
  k.rb(0.052, 0.04, L * 0.7, F.lower, 0, 0.032, zB - L * 0.4, 0, 0, 0, 0.012);
  const fl = R() < 0.6; k.cz(0.014, 0.017, BL, F.barrel, 0, y, zF - BL / 2, 14); if (fl) for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.box(0.003, 0.003, BL * 0.6, MT.black(), Math.cos(a) * 0.0165, y + Math.sin(a) * 0.0165, zF - BL * 0.35); }
  const mz = muzzleDev(k, pick(R, ['brake', 'brake', 'supp']), zF - BL, y, 0.016, F.accentGold);
  k.cx(0.006, 0.05, F.barrel, 0.03, y + 0.01, zB - 0.06); k.sph(0.011, F.barrel, 0.056, y + 0.01, zB - 0.06);
  magStraight(k, zB - L * 0.55, 0.06 + R() * 0.03, F.metal, 0.05, 0.03);
  grip(k, 0, 0.32, F.grip); trigger(k, 0, F.accentGold);
  stock(k, pick(R, ['precision', 'thumb', 'precision']), zB, 0.24 + R() * 0.06, F.lower, R);
  sight(k, 'scope', zB - L * 0.48, y + 0.028, F.accentGold);
  if (R() < 0.7) for (const sx of [-1, 1]) k.box(0.008, 0.008, 0.16, MT.black(), sx * 0.014, y - 0.02, zF - 0.02, 0, sx * 0.06, 0);
  rarityFx(k, w.r, R, y + 0.01, zB - 0.02, zF + 0.02, 0.05);
  k.muzzle = [0, y, mz]; k.len = -mz;
}
function genLmg(k, w, R, F) {
  const L = 0.4 + R() * 0.06, y = 0.075, zB = 0.15, zF = zB - L, BL = 0.25 + R() * 0.12;
  k.rb(0.066, 0.07, L, F.body, 0, y, (zB + zF) / 2, 0, 0, 0, 0.01); k.rb(0.07, 0.02, L * 0.6, F.metal, 0, y + 0.044, zB - L * 0.35, 0, 0, 0, 0.004);
  k.cz(0.03, 0.03, BL * 0.8, F.metal, 0, y, zF - BL * 0.4, 14); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = j / 4 * PI * 2 + 0.4; k.box(0.008, 0.008, 0.008, MT.black(), Math.cos(a) * 0.03, y + Math.sin(a) * 0.03, zF - 0.03 - i * BL * 0.12); }
  k.cz(0.013, 0.013, BL, F.barrel, 0, y, zF - BL / 2, 12); const mz = muzzleDev(k, 'flash', zF - BL, y, 0.013, F.accentGold);
  if (R() < 0.5) drum(k, zB - L * 0.55, 0.06, F.metal); else { k.rb(0.09, 0.1, 0.07, F.metal, -0.06, 0.03, zB - L * 0.5, 0, 0, 0, 0.008); for (let i = 0; i < 5; i++) k.cy(0.006, 0.006, 0.012, MT.gold(), -0.015 + i * 0.002, y + 0.01 - i * 0.012, zB - L * 0.5, 6, 0, PI / 2); }
  for (const sx of [-1, 1]) { k.box(0.008, 0.06, 0.008, MT.black(), sx * 0.028, y + 0.07, zB - L * 0.45); } k.box(0.064, 0.008, 0.008, MT.black(), 0, y + 0.1, zB - L * 0.45); k.cz(0.009, 0.009, 0.12, MT.black(), 0, y + 0.1, zB - L * 0.5);
  grip(k, 0, 0.3, F.grip); trigger(k, 0, F.accentGold); stock(k, pick(R, ['fixed', 'skel', 'precision']), zB, 0.2, F.lower, R);
  for (const sx of [-1, 1]) k.box(0.008, 0.008, 0.18, MT.black(), sx * 0.016, y - 0.035, zF - 0.06, 0.1, sx * 0.06, 0);
  if (R() < 0.6) sight(k, pick(R, ['holo', 'acog', 'dot']), zB - L * 0.2, y + 0.054, F.accentGold);
  rarityFx(k, w.r, R, y, zB - 0.02, zF + 0.02, 0.066);
  k.muzzle = [0, y, mz]; k.len = -mz;
}
function genMinigun(k, w, R, F) {
  const y = 0.02, n = 6, BL = 0.45 + R() * 0.15, rr = 0.045;
  k.cz(0.075, 0.075, 0.2, F.body, 0, y, 0.05, 18); k.cz(0.08, 0.08, 0.02, F.metal, 0, y, -0.05, 18); k.cz(0.06, 0.07, 0.06, F.metal, 0, y, 0.18, 14);
  k.rb(0.03, 0.1, 0.04, F.grip, 0, y + 0.11, 0.05, 0, 0, 0, 0.01); k.box(0.012, 0.012, 0.16, MT.black(), 0, y + 0.16, 0.05);
  k.rb(0.12, 0.12, 0.14, F.lower, -0.1, y - 0.05, 0.1, 0, 0, 0, 0.012); for (let i = 0; i < 7; i++) k.cy(0.006, 0.006, 0.014, MT.gold(), -0.06 + i * 0.0, y - 0.0 - i * 0.004, 0.08 - i * 0.008, 6, 0, PI / 2);
  k.sp = true; k.spinC = [0, y, -0.06 - BL / 2];
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; k.cz(0.012, 0.012, BL, F.barrel, Math.cos(a) * rr, Math.sin(a) * rr, 0, 10); }
  k.cz(rr + 0.02, rr + 0.02, 0.025, F.metal, 0, 0, -BL / 2 + 0.03, 16); k.cz(rr + 0.018, rr + 0.018, 0.02, F.metal, 0, 0, BL * 0.05, 16);
  if (w.r >= 5) k.tor(rr + 0.02, 0.005, MT.glow(RAREZAS[5].hex, 2.4), 0, 0, -BL / 2 + 0.06);
  k.sp = false; rarityFx(k, w.r, R, y + 0.07, 0.14, -0.04, 0.02);
  k.muzzle = [0, y, -0.06 - BL]; k.len = 0.06 + BL;
}
function genRocket(k, w, R, F) {
  const twin = R() < 0.25, L = 0.75 + R() * 0.25, y = 0.09, r = 0.06 + R() * 0.02;
  const tubes = twin ? [-0.05, 0.05] : [0];
  for (const tx of tubes) { k.cz(r, r, L, F.body, tx, y, 0.1 - L / 2, 18); k.cz(r * 1.3, r, 0.08, F.metal, tx, y, 0.1 - L - 0.03, 18); k.cz(r, r * 1.35, 0.1, F.metal, tx, y, 0.12, 18); k.lathe([[0, 0], [r * 0.7, 0.02], [r * 0.6, 0.1], [0.001, 0.16]], MT.poly(w.r >= 4 ? 0xffcc33 : 0x9a2a2a, 0.4), tx, y, 0.1 - L - 0.04, -PI / 2); for (let i = 0; i < 2; i++) k.cz(r * 1.02, r * 1.02, 0.02, MT.poly(0xffd24d, 0.5), tx, y, 0.05 - L * (0.3 + i * 0.35), 18); }
  k.rb(0.04, 0.12, 0.05, F.grip, 0, -0.02, 0, 0.15, 0, 0, 0.01); trigger(k, 0.01, F.accentGold); k.rb(0.04, 0.1, 0.05, F.grip, 0, 0.0, -0.25, 0.1, 0, 0, 0.01);
  k.rb(0.03, 0.05, 0.08, MT.black(), twin ? 0 : r + 0.01, y + r * 0.6, -0.15, 0, 0, 0, 0.006); k.cz(0.013, 0.013, 0.003, MT.lens(), twin ? 0 : r + 0.01, y + r * 0.6, -0.191);
  k.rb(0.08, 0.04, 0.12, F.grip, 0, y + r + 0.01, 0.1, 0, 0, 0, 0.012);
  rarityFx(k, w.r, R, y - r * 0.8, 0.05, -L + 0.2, r * 2);
  k.muzzle = [0, y, 0.1 - L - 0.1]; k.len = L;
}
function genGrenadeL(k, w, R, F) {
  const y = 0.07, BL = 0.18 + R() * 0.1, dr = 0.055 + R() * 0.015;
  k.cz(dr, dr, 0.11, F.metal, 0, y - 0.02, -0.06, 16); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.cz(0.014, 0.014, 0.112, MT.black(), Math.cos(a) * dr * 0.62, y - 0.02 + Math.sin(a) * dr * 0.62, -0.06, 8); }
  k.cz(0.03, 0.03, BL, F.body, 0, y + 0.012, -0.12 - BL / 2, 16); k.cz(0.034, 0.034, 0.02, F.metal, 0, y + 0.012, -0.12 - BL + 0.01, 16);
  k.rb(0.05, 0.05, 0.16, F.lower, 0, y + 0.01, 0.04, 0, 0, 0, 0.012); grip(k, 0.02, 0.28, F.grip); trigger(k, 0.02, F.accentGold);
  stock(k, pick(R, ['skel', 'tube', 'fixed']), 0.12, 0.18, F.lower, R); k.box(0.006, 0.03, 0.02, MT.black(), 0, y + 0.05, -0.14);
  if (R() < 0.5) k.cy(0.01, 0.012, 0.07, MT.black(), 0, y - 0.03, -0.2, 10);
  rarityFx(k, w.r, R, y + 0.03, 0.1, -0.12, 0.05);
  k.muzzle = [0, y + 0.012, -0.12 - BL]; k.len = 0.12 + BL;
}
function genCrossbow(k, w, R, F) {
  const y = 0.06, L = 0.55 + R() * 0.12, span = 0.42 + R() * 0.16;
  k.rb(0.045, 0.05, L, F.plastic ? F.body : MT.wood(), 0, y, 0.12 - L / 2, 0, 0, 0, 0.01); k.box(0.012, 0.012, L * 0.8, F.metal, 0, y + 0.03, 0.08 - L * 0.4);
  const fz = 0.12 - L + 0.04; for (const sx of [-1, 1]) { k.rb(span / 2, 0.022, 0.035, F.body, sx * span / 4, y + 0.01, fz + 0.03, 0, sx * 0.32, 0, 0.008); k.cy(0.016, 0.016, 0.02, F.metal, sx * span * 0.47, y + 0.01, fz + 0.12, 12, PI / 2); }
  k.box(span * 0.94, 0.002, 0.002, MT.black(), 0, y + 0.02, fz + 0.12);
  k.cz(0.005, 0.005, 0.32, MT.metal(0x3a3a3a), 0, y + 0.042, fz + 0.08); k.lathe([[0, 0], [0.012, 0.015], [0.001, 0.05]], MT.steel(), 0, y + 0.042, fz - 0.08, -PI / 2);
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; k.box(0.001, 0.016, 0.04, MT.poly([0xd2232a, 0xffffff, 0xd2232a][i]), Math.cos(a) * 0.008, y + 0.042 + Math.sin(a) * 0.008, fz + 0.21); }
  k.tor(0.04, 0.006, F.metal, 0, y - 0.02, fz - 0.02, 0, PI / 2, 0, PI);
  grip(k, 0, 0.3, F.grip); trigger(k, 0, F.accentGold); if (R() < 0.7) sight(k, pick(R, ['scope', 'acog', 'dot']), 0.0, y + 0.04, F.accentGold);
  rarityFx(k, w.r, R, y, 0.1, fz + 0.1, 0.045);
  k.muzzle = [0, y + 0.042, fz - 0.1]; k.len = L;
}
function genRail(k, w, R, F) {
  const lum = new THREE.Color(w.b).getHSL({}).l, y = 0.07, L = 0.32 + R() * 0.06, RL = 0.4 + R() * 0.15, C = lum > 0.3 ? w.b : [0x5ad0ff, 0x5ad0ff, 0x3aa0ff, 0xb04dff, 0xffae2e, 0xff3d6e][w.r], glow = MT.glow(C, w.r >= 4 ? 2.6 : 1.8);
  k.rb(0.06, 0.075, L, F.body, 0, y, 0.12 - L / 2, 0, 0, 0, 0.02); k.rb(0.05, 0.024, L * 0.5, MT.glass(C), 0, y + 0.04, 0.1 - L * 0.4, 0, 0, 0, 0.008); k.sph(0.018, glow, 0, y + 0.03, 0.1 - L * 0.4);
  const z0 = 0.12 - L; for (const sy of [-1, 1]) k.box(0.02, 0.012, RL, F.metal, 0, y + sy * 0.025, z0 - RL / 2);
  const n = 4 + Math.floor(R() * 4); for (let i = 0; i < n; i++) k.tor(0.03, 0.005, glow, 0, y, z0 - 0.03 - i * (RL - 0.05) / n);
  for (let i = 0; i < 4; i++) k.box(0.07, 0.003, 0.012, F.metal, 0, y + 0.02 - i * 0.012, 0.06);
  grip(k, 0, 0.26, F.grip); trigger(k, 0, F.accentGold); stock(k, pick(R, ['skel', 'thumb', 'fixed']), 0.12, 0.18, F.lower, R);
  if (R() < 0.6) sight(k, pick(R, ['scope', 'holo']), 0.04, y + 0.038, F.accentGold);
  k.muzzle = [0, y, z0 - RL]; k.len = RL - z0;
}
function genFlame(k, w, R, F) {
  const y = 0.065, L = 0.36 + R() * 0.1, two = R() < 0.5;
  k.rb(0.055, 0.06, L, F.body, 0, y, 0.1 - L / 2, 0, 0, 0, 0.012);
  for (const tx of (two ? [-0.035, 0.035] : [0])) { k.cz(0.035, 0.035, 0.22, F.metal, tx, -0.05, -0.05, 16); k.sph(0.035, F.metal, tx, -0.05, -0.16, [1, 1, 0.5]); k.sph(0.035, F.metal, tx, -0.05, 0.06, [1, 1, 0.5]); k.cy(0.012, 0.012, 0.02, MT.poly(0xc0392b), tx, -0.01, 0.02); }
  k.tor(0.05, 0.007, MT.black(), 0.03, 0.0, -0.06, PI / 2, 0, 0, PI);
  const z0 = 0.1 - L; k.cz(0.028, 0.02, 0.1, F.barrel, 0, y, z0 - 0.05, 14); k.cz(0.034, 0.034, 0.02, MT.black(), 0, y, z0 - 0.1, 14); k.tor(0.026, 0.004, MT.glow(0x5ac8ff, 2), 0, y, z0 - 0.112);
  for (let i = 0; i < 5; i++) k.box(0.06, 0.004, 0.01, MT.black(), 0, y + 0.03, z0 + 0.04 + i * 0.03);
  grip(k, 0, 0.28, F.grip); trigger(k, 0, F.accentGold); k.cy(0.01, 0.012, 0.07, MT.black(), 0, y - 0.05, z0 + 0.06, 10);
  rarityFx(k, w.r, R, y + 0.01, 0.08, z0 + 0.03, 0.055);
  k.muzzle = [0, y, z0 - 0.12]; k.len = L + 0.12;
}
// ── cuerpo a cuerpo ──
function bladeShape(len, wid, kind) {
  const s = new THREE.Shape();
  if (kind === 'katana') { s.moveTo(0, -wid * 0.5); s.quadraticCurveTo(len * 0.6, -wid * 0.6, len, wid * 0.3); s.lineTo(len * 0.97, wid * 0.5); s.quadraticCurveTo(len * 0.6, wid * 0.3, 0, wid * 0.5); }
  else if (kind === 'cleaver') { s.moveTo(0, -wid * 0.3); s.lineTo(len, -wid * 0.45); s.lineTo(len, wid * 0.55); s.lineTo(0, wid * 0.4); }
  else if (kind === 'cutlass') { s.moveTo(0, -wid * 0.45); s.quadraticCurveTo(len * 0.7, -wid * 0.9, len, wid * 0.4); s.quadraticCurveTo(len * 0.6, wid * 0.4, 0, wid * 0.5); }
  else { s.moveTo(0, -wid * 0.45); s.lineTo(len * 0.78, -wid * 0.5); s.quadraticCurveTo(len * 0.97, -wid * 0.3, len, wid * 0.3); s.lineTo(0, wid * 0.5); }
  s.closePath(); return s;
}
function genMelee(k, w, R, F, sk) {
  const t = w.r, edge = t >= 5 ? MT.glow(RAREZAS[5].hex, 1.6) : t >= 4 ? MT.chrome() : t === 0 ? MT.metal(0x8a7a6a, 0.65) : MT.steel();
  if (sk === 'axe') { k.cy(0.016, 0.018, 0.62, MT.wood(), 0, 0, -0.26, 10, PI / 2); const hs = new THREE.Shape(); hs.moveTo(0, 0); hs.lineTo(0.06, -0.02); hs.quadraticCurveTo(0.14, -0.06, 0.15, 0.08); hs.quadraticCurveTo(0.1, 0.12, 0.06, 0.09); hs.lineTo(0, 0.04); k.ext(hs, 0.018, MT.metal(0xb02020, 0.4), -0.6, 0.0, 0.003, 0); k.box(0.024, 0.04, 0.05, MT.dark(), 0, 0.02, -0.58); k.muzzle = [0, 0, -0.7]; k.len = 0.7; return; }
  if (sk === 'machete') { k.rb(0.03, 0.036, 0.13, MT.rubber(), 0, 0, 0.01, 0, 0, 0, 0.01); k.ext(bladeShape(0.52, 0.07, 'cleaver'), 0.006, edge, -0.055, 0.005, 0.0015); k.box(0.004, 0.012, 0.45, MT.black(), 0, 0.03, -0.3); k.muzzle = [0, 0, -0.6]; k.len = 0.6; return; }
  const katana = sk === 'sword' && t >= 5, cut = sk === 'sword' && t < 5;
  if (sk === 'sword') {
    k.rb(0.03, 0.034, 0.2, katana ? MT.poly(0x1a1a2a, 0.8) : MT.wood(), 0, 0, 0.04, 0, 0, 0, 0.01);
    if (katana) { for (let i = 0; i < 6; i++) k.box(0.032, 0.036, 0.008, MT.poly(0xe8e0c8), 0, 0, -0.03 + i * 0.03, 0, 0, i % 2 ? 0.3 : -0.3); k.cy(0.05, 0.05, 0.008, MT.gold(), 0, 0, -0.065, 18, PI / 2); }
    else { k.box(0.12, 0.016, 0.02, MT.gold(), 0, 0, -0.065); k.tor(0.04, 0.005, MT.gold(), 0, -0.02, -0.03, 0, PI / 2, 0, PI); }
    k.ext(bladeShape(0.78, 0.05, katana ? 'katana' : 'cutlass'), 0.007, edge, -0.07, 0, 0.0015); k.sph(0.016, MT.gold(), 0, 0, 0.145);
    k.muzzle = [0, 0, -0.85]; k.len = 0.85; return;
  }
  // cuchillos
  const kitchen = t === 1; k.rb(0.026, 0.03, 0.12, kitchen ? MT.wood() : MT.rubber(), 0, 0, 0.0, 0, 0, 0, 0.01); if (!kitchen) k.box(0.05, 0.012, 0.012, MT.dark(), 0, 0, -0.06); for (let i = 0; i < 3; i++) k.cx(0.004, 0.028, MT.steel(), 0, 0, 0.03 - i * 0.03);
  k.ext(bladeShape(kitchen ? 0.24 : 0.2, kitchen ? 0.05 : 0.04, 'knife'), 0.005, edge, -0.065, 0, 0.0012); k.muzzle = [0, 0, -0.3]; k.len = 0.3; void cut; void R; void F;
}

// ── armas especiales con forma propia ──
function genSkin(k, w, R, sk) {
  const A = w.a, Bc = w.b, pa = MT.plastic(A), pb = MT.plastic(Bc);
  switch (sk) {
    case 'pan': k.cy(0.014, 0.016, 0.34, MT.wood(), 0, 0, -0.14, 10, PI / 2); k.lathe([[0.001, 0], [0.16, 0], [0.18, 0.05], [0.17, 0.05], [0.15, 0.01], [0.001, 0.01]], MT.metal(0x26282c, 0.3), 0, 0.0, -0.46, 0, 24); k.cy(0.15, 0.15, 0.002, MT.metal(0x55585e, 0.15), 0, 0.012, -0.46, 24); k.muzzle = [0, 0, -0.64]; k.len = 0.64; return;
    case 'fish': k.sph(0.1, MT.metal(A, 0.25), 0, 0, -0.42, [0.7, 1, 2.6]); k.sph(0.06, MT.metal(shade(A, 1.2), 0.25), 0, -0.03, -0.42, [0.62, 0.6, 2.2]); { const tl = new THREE.Shape(); tl.moveTo(0, 0); tl.lineTo(0.12, 0.1); tl.lineTo(0.1, 0); tl.lineTo(0.12, -0.1); tl.closePath(); k.ext(tl, 0.01, MT.metal(A, 0.3), -0.18, 0, 0.002); } k.cz(0.004, 0.012, 0.5, MT.chrome(), 0, 0.02, -0.92); k.sph(0.018, MT.poly(0xffffff, 0.2), 0.055, 0.03, -0.62); k.sph(0.01, MT.black(), 0.068, 0.03, -0.63); k.box(0.02, 0.16, 0.1, MT.metal(A, 0.3), 0, 0.09, -0.42); k.rb(0.03, 0.04, 0.12, MT.rubber(), 0, 0, 0.02, 0, 0, 0, 0.01); k.muzzle = [0, 0, -1.15]; k.len = 1.15; return;
    case 'plunger': k.cy(0.016, 0.016, 0.7, MT.wood(), 0, 0, -0.3, 10, PI / 2); k.lathe([[0.001, 0], [0.04, 0.0], [0.1, 0.08], [0.11, 0.12], [0.001, 0.12]], MT.poly(A, 0.35), 0, 0, -0.62, -PI / 2, 20); k.muzzle = [0, 0, -0.76]; k.len = 0.76; return;
    case 'squeakhammer': k.cy(0.022, 0.022, 0.6, pb, 0, 0, -0.25, 10, PI / 2); k.cx(0.11, 0.3, pa, 0, 0, -0.62, 20); k.cx(0.115, 0.03, pb, 0.15, 0, -0.62, 20); k.cx(0.115, 0.03, pb, -0.15, 0, -0.62, 20); k.muzzle = [0, 0, -0.74]; k.len = 0.74; return;
    case 'glove': k.cz(0.015, 0.015, 0.35, MT.chrome(), 0, 0, -0.18); for (let i = 0; i < 4; i++) k.tor(0.03, 0.006, MT.steel(), 0, 0, -0.04 - i * 0.08); k.sph(0.13, MT.poly(A, 0.35), 0, 0, -0.5, [1, 0.9, 1.15]); k.sph(0.06, MT.poly(A, 0.35), 0.09, 0.03, -0.44); k.cz(0.1, 0.09, 0.1, MT.poly(Bc, 0.4), 0, -0.01, -0.36, 18); k.muzzle = [0, 0, -0.64]; k.len = 0.64; return;
    case 'bat': k.lathe([[0.001, 0], [0.024, 0], [0.02, 0.05], [0.022, 0.25], [0.05, 0.6], [0.06, 0.82], [0.001, 0.84]], MT.metal(A, 0.3), 0, 0, 0.08, -PI / 2, 18); for (let i = 0; i < 3; i++) k.cz(0.025, 0.025, 0.04, MT.rubber(), 0, 0, 0.02 - i * 0.045); k.tor(0.054, 0.004, MT.glow(Bc, 1.6), 0, 0, -0.6); k.muzzle = [0, 0, -0.76]; k.len = 0.76; return;
    case 'banana': for (let i = 0; i < 9; i++) { const a = i * 0.09; k.rb(0.05 - Math.abs(i - 4) * 0.003, 0.05, 0.1, MT.poly(A, 0.5), 0, Math.sin(a) * 0.15 - 0.02, -0.08 - i * 0.085, -a * 0.9, 0, 0, 0.02); } k.cy(0.012, 0.016, 0.06, MT.poly(0x5a3a1a, 0.7), 0, 0, 0.0, 8, PI / 2); k.muzzle = [0, 0.1, -0.85]; k.len = 0.85; return;
    case 'broom': k.cy(0.016, 0.016, 0.95, MT.wood(), 0, 0, -0.35, 10, PI / 2); k.lathe([[0.02, 0], [0.05, 0.03], [0.14, 0.32], [0.001, 0.33]], MT.poly(0xd9b45a, 0.9), 0, 0, -0.8, -PI / 2, 14); k.tor(0.045, 0.008, MT.poly(0xc0392b), 0, 0, -0.84); k.muzzle = [0, 0, -1.1]; k.len = 1.1; return;
    case 'cue': k.lathe([[0.001, 0], [0.024, 0], [0.02, 0.6], [0.012, 1.2], [0.001, 1.21]], MT.wood(0xd8b08a), 0, 0, 0.15, -PI / 2, 14); k.cz(0.013, 0.013, 0.03, MT.poly(0x3aa0ff), 0, 0, -1.05); k.cz(0.025, 0.025, 0.2, MT.poly(0x111111, 0.4), 0, 0, 0.06); k.muzzle = [0, 0, -1.08]; k.len = 1.08; return;
    case 'umbrella': k.cy(0.012, 0.012, 0.8, MT.chrome(), 0, 0, -0.35, 8, PI / 2); k.tor(0.04, 0.012, MT.wood(), 0, -0.04, 0.06, 0, PI / 2, 0, PI); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.rb(0.04, 0.012, 0.42, MT.poly(i % 2 ? A : Bc, 0.5), Math.cos(a) * 0.035, Math.sin(a) * 0.035, -0.5, 0, 0, a, 0.004); } k.muzzle = [0, 0, -0.78]; k.len = 0.78; return;
    case 'banhammer': k.cy(0.03, 0.03, 0.9, MT.metal(0x3a2a1c, 0.6), 0, 0, -0.38, 10, PI / 2); k.rb(0.55, 0.28, 0.28, MT.metal(A, 0.3), 0, 0, -0.86, 0, 0, 0, 0.03); for (const sx of [-1, 1]) k.rb(0.04, 0.3, 0.3, MT.glow(Bc, 2.2), sx * 0.29, 0, -0.86, 0, 0, 0, 0.02); k.rb(0.34, 0.1, 0.01, MT.glow(Bc, 2.6), 0, 0, -0.719, 0, 0, 0, 0.004); k.muzzle = [0, 0, -1]; k.len = 1; return;
    case 'guitar': { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.05, 0.16, 0.2, 0.16, 0.22, 0.06); s.bezierCurveTo(0.24, 0.12, 0.38, 0.14, 0.4, 0); s.bezierCurveTo(0.38, -0.14, 0.24, -0.12, 0.22, -0.06); s.bezierCurveTo(0.2, -0.16, 0.05, -0.16, 0, 0); k.ext(s, 0.04, MT.poly(A, 0.25), -0.3, 0, 0.006); k.box(0.045, 0.012, 0.5, MT.wood(), 0, 0, -0.05); k.rb(0.05, 0.02, 0.1, MT.poly(Bc, 0.4), 0, 0, 0.24, 0, 0, 0, 0.006); for (let i = 0; i < 3; i++) k.box(0.05, 0.022, 0.012, MT.chrome(), 0, 0.0, -0.4 - i * 0.06); k.muzzle = [0, 0, -0.7]; k.len = 0.7; return; }
    case 'boomerang': { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.15, 0.05, 0.3, 0.2); s.lineTo(0.27, 0.24); s.quadraticCurveTo(0.12, 0.1, -0.02, 0.06); s.quadraticCurveTo(0.12, -0.02, 0.27, -0.22); s.lineTo(0.3, -0.18); s.quadraticCurveTo(0.15, -0.06, 0, 0); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }), MT.wood(A), 0, 0.04, -0.02, PI / 2, 0, PI / 2); k.muzzle = [0, 0.04, -0.3]; k.len = 0.3; return; }
    case 'toaster': k.rb(0.16, 0.16, 0.28, MT.chrome(), 0, 0.06, -0.12, 0, 0, 0, 0.04); for (const sx of [-1, 1]) { k.box(0.028, 0.005, 0.2, MT.black(), sx * 0.035, 0.141, -0.12); k.rb(0.022, 0.03, 0.17, MT.poly(0xd9a35a, 0.8), sx * 0.035, 0.15, -0.12, 0, 0, 0, 0.008); } k.box(0.01, 0.02, 0.03, MT.black(), 0.085, 0.08, -0.05); k.rb(0.035, 0.12, 0.05, MT.rubber(), 0, -0.04, 0.02, 0.25, 0, 0, 0.01); k.muzzle = [0, 0.15, -0.27]; k.len = 0.4; return;
    case 'trumpet': k.cz(0.016, 0.016, 0.42, MT.gold(), 0, 0.06, -0.2, 12); k.lathe([[0.016, 0], [0.03, 0.1], [0.06, 0.16], [0.11, 0.2]], MT.gold(), 0, 0.06, -0.41, -PI / 2, 24); for (let i = 0; i < 3; i++) k.cy(0.007, 0.007, 0.06, MT.chrome(), 0, 0.1, -0.1 - i * 0.03, 8); k.tor(0.05, 0.012, MT.gold(), 0, 0.03, -0.18, 0, PI / 2, 0); k.rb(0.034, 0.1, 0.05, MT.rubber(), 0, -0.04, 0.01, 0.2, 0, 0, 0.01); k.muzzle = [0, 0.06, -0.62]; k.len = 0.62; return;
    case 'chicken': k.sph(0.17, MT.poly(A, 0.4), 0, 0.06, -0.28, [0.9, 0.9, 1.5]); k.sph(0.09, MT.poly(A, 0.4), 0, 0.2, -0.56); k.lathe([[0.001, 0], [0.03, 0.0], [0.001, 0.06]], MT.poly(Bc, 0.4), 0, 0.19, -0.64, -PI / 2, 10); k.box(0.02, 0.05, 0.05, MT.poly(0xd2232a), 0, 0.29, -0.56); for (const sx of [-1, 1]) k.sph(0.012, MT.black(), sx * 0.06, 0.22, -0.62); k.cz(0.05, 0.05, 0.2, MT.dark(), 0, 0.06, 0.04, 14); k.rb(0.04, 0.12, 0.05, MT.rubber(), 0, -0.08, 0.0, 0.2, 0, 0, 0.01); trigger(k, 0.0, w.r >= 4); k.muzzle = [0, 0.2, -0.66]; k.len = 0.7; return;
    case 'duck': { const F = finish(w, R, 'water'); genRifle(k, w, R, F, 'ar'); k.sph(0.06, MT.plastic(A), 0, 0.15, -0.05); k.lathe([[0.001, 0], [0.025, 0.0], [0.001, 0.05]], MT.plastic(Bc), 0, 0.145, -0.1, -PI / 2, 10); for (const sx of [-1, 1]) k.sph(0.009, MT.black(), sx * 0.035, 0.17, -0.09); return; }
    case 'cat': { const F = finish(w, R, ''); genRail(k, w, R, F); for (const sx of [-1, 1]) k.cy(0.001, 0.03, 0.06, MT.poly(A, 0.4), sx * 0.022, 0.15, 0.03, 4, 0, sx * 0.25); return; }
    case 'noodle': case 'pickle': case 'baguette': {
      const len = sk === 'noodle' ? 1.0 : 0.95, r = sk === 'noodle' ? 0.018 : 0.05, m = sk === 'pickle' ? MT.poly(A, 0.55) : sk === 'baguette' ? MT.poly(A, 0.75) : MT.poly(A, 0.4);
      k.lathe([[0.001, 0], [r * 0.7, 0.01], [r, 0.08], [r, len - 0.08], [r * 0.7, len - 0.01], [0.001, len]], m, 0, 0.06, 0.15, -PI / 2, 16);
      if (sk === 'baguette') for (let i = 0; i < 5; i++) k.box(0.03, 0.01, 0.06, MT.poly(0xf0d29a, 0.8), 0, 0.105, -0.05 - i * 0.16, 0, 0.5, 0);
      if (sk === 'pickle') for (let i = 0; i < 30; i++) { const a = R() * PI * 2, z = 0.1 - R() * 0.85; k.sph(0.008, MT.poly(shade(A, 1.3), 0.5), Math.cos(a) * r, 0.06 + Math.sin(a) * r, z); }
      if (sk === 'noodle') for (let i = 0; i < 6; i++) k.tor(0.04, 0.008, MT.poly(A, 0.4), 0, 0.06 + Math.sin(i) * 0.03, -0.2 - i * 0.12, 0, PI / 2 * (i % 2), 0);
      k.rb(0.04, 0.12, 0.05, MT.rubber(), 0, -0.04, 0.02, 0.25, 0, 0, 0.01); trigger(k, 0.02, w.r >= 4); k.muzzle = [0, 0.06, -0.82]; k.len = 0.85; return;
    }
  }
}

const CACHE = new Map();
function buildWeapon(wi) {
  const w = ARMAS[wi]; if (!w) return new THREE.Group();
  const R = mulberry(wi * 7919 + 1013), k = new Kit(), sk = w.sk || '';
  const style = sk === 'water' ? 'water' : sk === 'gold' ? 'gold' : sk === 'toy' ? 'toy' : '';
  const F = finish(w, R, style);
  if (w.melee && !['pan', 'fish', 'plunger', 'squeakhammer', 'glove', 'bat', 'banana', 'broom', 'cue', 'umbrella', 'banhammer', 'guitar'].includes(sk)) genMelee(k, w, R, F, sk || 'knife');
  else if (['pan', 'fish', 'plunger', 'squeakhammer', 'glove', 'bat', 'banana', 'broom', 'cue', 'umbrella', 'banhammer', 'guitar', 'boomerang', 'toaster', 'trumpet', 'chicken', 'duck', 'cat', 'noodle', 'pickle', 'baguette'].includes(sk)) genSkin(k, w, R, sk);
  else {
    const g = { pistol: genPistol, revolver: genRevolver, smg: genSmg, ar: genRifle, burst: genRifle, dmr: genRifle, shotgun: genShotgun, pump: genShotgun, sniper: genSniper, lmg: genLmg, minigun: genMinigun, rocket: genRocket, grenade: genGrenadeL, crossbow: genCrossbow, rail: genRail, flame: genFlame }[w.cat] || genPistol;
    g(k, w, R, F, w.cat);
    if (style === 'water') { const ty = k.muzzle[1] + 0.055, tz = Math.max(-0.12, k.muzzle[2] * 0.25); k.cy(0.008, 0.008, 0.05, MT.plastic(w.b), 0, ty - 0.035, tz, 8); k.sph(0.045, MT.glass(0x5ad0ff), 0, ty, tz, [0.9, 0.75, 1.35]); k.sph(0.038, MT.glow(0x2ab0ff, 0.5), 0, ty - 0.006, tz, [0.8, 0.55, 1.2]); k.cy(0.012, 0.012, 0.018, MT.plastic(w.b), 0, ty + 0.035, tz, 10); }
    if (style === 'toy') k.cz(0.012, 0.012, 0.02, MT.plastic(0xff8a1f), 0, k.muzzle[1], k.muzzle[2] + 0.005);
    if (sk === 'chancla') { k.rb(0.12, 0.016, 0.26, MT.plastic(w.a), 0, 0.12, -0.2, 0, 0, 0, 0.006); k.box(0.1, 0.03, 0.012, MT.plastic(w.b), 0, 0.14, -0.26); k.box(0.012, 0.03, 0.06, MT.plastic(w.b), 0, 0.14, -0.23); }
  }
  return k.build();
}
export function modeloArma(_THREE, wi) {
  if (!CACHE.has(wi)) CACHE.set(wi, buildWeapon(wi));
  const src = CACHE.get(wi), c = src.clone(); c.userData = Object.assign({}, src.userData); return c;
}
// versión para el mundo (botín y manos de los demás): se ve igual con muchas menos llamadas de dibujo.
// "estilo" es una función opcional que cambia los materiales antes de fundir (armas de agua o de oro).
const CACHE_M = new Map();
function delMundo(clave, modelo, estilo) {
  if (!CACHE_M.has(clave)) { const m = modelo(); if (estilo) estilo(m); CACHE_M.set(clave, compactar(m, true)); }
  return CACHE_M.get(clave).clone();
}
export function armaMundo(wi, nombreEstilo, estilo) { return delMundo('w' + wi + '|' + (estilo ? nombreEstilo : ''), () => modeloArma(THREE, wi), estilo); }
export function consumibleMundo(id) { return delMundo('c' + id, () => modeloConsumible(THREE, id)); }
export function firmaArma(wi) { const g = CACHE.get(wi) || (CACHE.set(wi, buildWeapon(wi)), CACHE.get(wi)); let v = 0, n = 0; const box = new THREE.Box3().setFromObject(g); g.traverse(o => { if (o.isMesh) { v += o.geometry.attributes.position.count; n++; } }); return v + ':' + n + ':' + box.getSize(new THREE.Vector3()).toArray().map(x => x.toFixed(3)).join(','); }

// ───────── consumibles ─────────
export function modeloConsumible(_THREE, id) {
  const c = consPorId(id) || { id: 'venda' }, k = new Kit();
  switch (c.id) {
    case 'venda': k.cy(0.06, 0.06, 0.07, MT.poly(0xf4efe2, 0.9), 0, 0, 0, 18); k.cy(0.022, 0.022, 0.072, MT.poly(0xd8d0c0, 0.9), 0, 0, 0, 12); k.box(0.07, 0.03, 0.002, MT.poly(0xf4efe2, 0.9), 0.03, -0.03, 0.06, 0, 0, 0.6); k.box(0.03, 0.03, 0.002, MT.poly(0xd2232a), 0.0, 0.0, 0.061); break;
    case 'hamburguesa': k.lathe([[0.001, 0], [0.12, 0], [0.13, 0.03], [0.001, 0.04]], MT.poly(0xd99a4a, 0.6), 0, -0.04, 0, 0); k.cy(0.13, 0.13, 0.03, MT.poly(0x5a3218, 0.7), 0, 0.005, 0, 20); k.cy(0.135, 0.13, 0.008, MT.poly(0xffc93d, 0.4), 0, 0.024, 0, 20); k.cy(0.14, 0.14, 0.006, MT.poly(0x4fb83a, 0.6), 0, 0.03, 0, 20); k.cy(0.12, 0.12, 0.006, MT.poly(0xd2232a, 0.5), 0, 0.037, 0, 20); k.sph(0.13, MT.poly(0xd99a4a, 0.55), 0, 0.04, 0, [1, 0.55, 1]); for (let i = 0; i < 8; i++) k.sph(0.008, MT.poly(0xfff2c0), Math.cos(i * 1.3) * 0.07, 0.1 - (i % 3) * 0.01, Math.sin(i * 1.3) * 0.07); break;
    case 'miniescudo': k.cy(0.05, 0.055, 0.14, MT.glass(0x3aa0ff), 0, 0, 0, 14); k.cy(0.045, 0.05, 0.09, MT.glow(0x3aa8ff, 1.4), 0, -0.02, 0, 14); k.cy(0.02, 0.025, 0.04, MT.poly(0xffffff, 0.4), 0, 0.09, 0, 10); break;
    case 'escudo': k.sph(0.08, MT.glass(0x3aa0ff), 0, 0, 0); k.sph(0.07, MT.glow(0x3aa8ff, 1.6), 0, -0.01, 0); k.cy(0.025, 0.03, 0.08, MT.glass(0x3aa0ff), 0, 0.09, 0, 12); k.cy(0.028, 0.028, 0.025, MT.wood(), 0, 0.14, 0, 10); break;
    case 'gloglo': k.lathe([[0.001, -0.1], [0.08, -0.1], [0.1, -0.02], [0.08, 0.06], [0.04, 0.1], [0.045, 0.13], [0.001, 0.13]], MT.poly(0x8a5a3a, 0.7), 0, 0, 0, 0, 18); k.tor(0.05, 0.012, MT.poly(0x8a5a3a, 0.7), 0.1, 0.02, 0, 0, 0, 0); k.cy(0.06, 0.08, 0.06, MT.glow(0x3aa8ff, 1.2), 0, -0.02, 0, 14); break;
    case 'granada': case 'granpedo': case 'boing': { const col = c.id === 'granada' ? 0x3b5a35 : c.id === 'granpedo' ? 0x7aa33a : 0x2fd07a; k.sph(0.065, MT.metal(col, 0.5), 0, 0, 0, [1, 1.15, 1]); for (let i = 0; i < 4; i++) k.tor(0.066, 0.003, MT.metal(shade(col, 0.6), 0.5), 0, -0.04 + i * 0.027, 0, PI / 2, 0, 0); k.cy(0.022, 0.025, 0.035, MT.steel(), 0, 0.085, 0, 10); k.box(0.012, 0.09, 0.01, MT.steel(), 0.03, 0.05, 0, 0, 0, -0.2); k.tor(0.015, 0.003, MT.steel(), -0.025, 0.1, 0, 0, PI / 2, 0); if (c.id === 'boing') k.tor(0.07, 0.006, MT.glow(0x3dff8a, 1.8), 0, 0, 0, PI / 2, 0, 0); break; }
    case 'fuerte': k.rb(0.2, 0.16, 0.2, MT.wood(), 0, 0, 0, 0, 0, 0, 0.01); for (let i = 0; i < 4; i++) k.box(0.21, 0.012, 0.012, MT.metal(0x3a3a3a), 0, -0.06 + i * 0.04, 0.1); k.box(0.06, 0.06, 0.004, MT.poly(0xffc93d), 0, 0, 0.102); break;
    default: k.sph(0.08, MT.poly(0xffffff), 0, 0, 0);
  }
  return k.build();
}
export const MATERIALES = MT;
