/* YEFREE Kart · herramientas de dibujo: piezas que se funden en una sola malla, texturas hechas con canvas y ruido. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hornear, fundir, MAT_LOTE } from '../../arena-lote.js';
import { mez, azar } from './mate.js';
export { THREE, RoundedBoxGeometry, hornear, fundir, MAT_LOTE };

export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.ru ?? .7, metalness: o.me ?? 0, emissive: o.em ?? 0, emissiveIntensity: o.ei ?? 1, flatShading: !!o.fl });
const MATS = new Map();
const matDe = (c, o) => { const k = [c, o.ru, o.me, o.em, o.ei, o.fl].join('|'); if (!MATS.has(k)) MATS.set(k, mat(c, o)); return MATS.get(k); };
const GEOS = new Map();
export const geo = (k, f) => { if (!GEOS.has(k)) GEOS.set(k, f()); return GEOS.get(k); };

/** Junta piezas sencillas y las entrega como una malla. Cada pieza: posición p, giro r, escala e, color y material. */
export class Obra {
  constructor() { this.L = []; this.M = new THREE.Matrix4(); this.pila = []; }
  en(p = [0, 0, 0], r = [0, 0, 0], e = 1, f) { this.pila.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(e) ? new THREE.Vector3(...e) : new THREE.Vector3(e, e, e))); f(this); this.M = this.pila.pop(); return this; }
  pon(g, c, o = {}) { const m = new THREE.Matrix4().compose(new THREE.Vector3(...(o.p || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), Array.isArray(o.e) ? new THREE.Vector3(...o.e) : new THREE.Vector3().setScalar(o.e || 1)); const k = hornear(g, matDe(c, o), m.premultiply(this.M)); k.userData.capa = o.capa || ''; this.L.push(k); return this; }
  caja(w, h, d, c, o = {}) { const r = o.b ?? Math.min(w, h, d) * .18; return this.pon(geo(`c${w}|${h}|${d}|${r}|${o.sb || 2}`, () => r > 0 ? new RoundedBoxGeometry(w, h, d, o.sb || 2, r) : new THREE.BoxGeometry(w, h, d)), c, o); }
  cil(a, b, h, c, o = {}) { const n = o.n || 14; return this.pon(geo(`l${a}|${b}|${h}|${n}|${!!o.ab}`, () => new THREE.CylinderGeometry(a, b, h, n, 1, !!o.ab)), c, o); }
  esf(r, c, o = {}) { const n = o.n || 14; return this.pon(geo(`s${r}|${n}|${o.t0 || 0}|${o.t1 || Math.PI}`, () => new THREE.SphereGeometry(r, n, Math.max(6, n * .7 | 0), 0, Math.PI * 2, o.t0 || 0, o.t1 || Math.PI)), c, o); }
  toro(R, r, c, o = {}) { return this.pon(geo(`t${R}|${r}|${o.n || 20}|${o.a || 0}`, () => new THREE.TorusGeometry(R, r, o.m || 8, o.n || 20, o.a || Math.PI * 2)), c, o); }
  cono(r, h, c, o = {}) { return this.cil(0, r, h, c, o); }
  ico(r, c, o = {}) { return this.pon(geo(`i${r}|${o.det || 0}`, () => new THREE.IcosahedronGeometry(r, o.det || 0)), c, { fl: true, ...o }); }
  /** perfil de costado (z hacia adelante, y arriba) con ancho en x y bordes redondeados */
  perfil(pts, an, c, o = {}) { return this.pon(geo('p' + JSON.stringify(pts) + an + (o.bi ?? .06) + !!o.su, () => { const s = new THREE.Shape(), v = pts.map(q => new THREE.Vector2(q[0], q[1])); if (o.su) { s.moveTo(v[0].x, v[0].y); s.splineThru(v.slice(1)); } else s.setFromPoints(v); const b = o.bi ?? .06, g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, an - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, -an / 2 + b); g.rotateY(-Math.PI / 2); g.deleteAttribute('uv'); return g; }), c, o); }
  torno(pts, c, o = {}) { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); return this.pon(geo('o' + JSON.stringify(pts) + (o.n || 20), () => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), o.n || 20)), c, o); }
  geom(capa = '') { const L = this.L.filter(g => g.userData.capa === capa); return L.length ? fundir(L) : null; }
  malla(o = {}) { const m = new THREE.Mesh(this.geom(), MAT_LOTE); m.castShadow = !!o.sombra; m.receiveShadow = o.recibe !== false; return m; }
}
/** muchas copias; pone(i) devuelve {p,r,e,c} */
export function copias(g, m, L, o = {}) {
  const I = new THREE.InstancedMesh(g, m, L.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
  L.forEach((x, i) => { if (x.m) M.copy(x.m); else { if (x.q) q.copy(x.q); else q.setFromEuler(e.set(...(x.r || [0, 0, 0]))); Array.isArray(x.e) ? s.set(...x.e) : s.setScalar(x.e || 1); M.compose(v.set(...x.p), q, s); } I.setMatrixAt(i, M); if (x.c !== undefined) I.setColorAt(i, c.set(x.c)); }); I.castShadow = !!o.sombra; I.receiveShadow = !!o.recibe; I.computeBoundingSphere(); return I;
}
/** textura dibujada en un canvas */
export function lienzo(w, h, f, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.colorSpace = o.dato ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function grano(x, w, h, n, cols, r0, r1, a, sem = 1) { const R = azar(sem); for (let i = 0; i < n; i++) { x.globalAlpha = a * (.4 + R() * .6); x.fillStyle = cols[R() * cols.length | 0]; const r = r0 + R() * (r1 - r0), px = R() * w, py = R() * h; for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { if (px + ox + r < 0 || px + ox - r > w || py + oy + r < 0 || py + oy - r > h) continue; x.beginPath(); x.arc(px + ox, py + oy, r, 0, 7); x.fill(); } } x.globalAlpha = 1; }
// ruido suave en el plano
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mez(mez(h2(i, j), h2(i + 1, j), u), mez(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * ruido(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
export const GLSL_RUIDO = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*rui(p);p=p*2.03+17.;a*=.5;}return s;}`;
export const FUENTE = '"Baloo 2","Arial Rounded MT Bold",system-ui,sans-serif';
export function brillo() { return geo('brillo', () => lienzo(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); })); }
