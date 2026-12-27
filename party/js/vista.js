/* YEFREE Party · lo que se ve en todas partes: cielo, mar, luces, robots con gorro de fiesta, dados, etiquetas y confeti.
   isla.js dibuja el tablero y arenas.js los minijuegos; ninguna de las tres decide nada. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearRobot } from '../../arena-robot.js';
import { PI, TAU, lim, COLORES } from './mate.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), NADA = new THREE.Matrix4().makeScale(0, 0, 0);
export const TINTA = '#16324a', CREMA = '#fff3d6';

// ───────── piezas de color fundidas en una sola malla ─────────
/** junta muchas formas con su color: g.pon(geometría, color, x,y,z, {rx,ry,rz,s}) y al final g.malla() */
export class Montaje {
  constructor() { this.L = []; }
  pon(geo, color, x = 0, y = 0, z = 0, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (g.groups) g.clearGroups();
    const s = o.s ?? 1; M.compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), Array.isArray(s) ? S.set(...s) : S.setScalar(s)); g.applyMatrix4(M); if (o.base) g.applyMatrix4(o.base);
    const n = g.attributes.position.count, a = new Float32Array(n * 3); C.set(color); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.L.push(g); return this;
  }
  malla(p = {}) { const g = mergeGeometries(this.L); this.L.forEach(q => q.dispose()); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.55, ...p })); m.castShadow = m.receiveShadow = true; return m; }
}
export const caja = (x, y, z, r = 0.08) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1)), cil = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), esf = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), toro = (r, t, n = 24, a = TAU) => new THREE.TorusGeometry(r, t, 8, n, a);
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, envMapIntensity: 0.6, ...o });

export function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
/** corona de verdad: aro con cinco puntas y bolitas */
export function corona() { const g = new Montaje(), o = '#ffc21f'; g.pon(new THREE.CylinderGeometry(0.62, 0.55, 0.34, 30, 1, true), o); g.pon(new THREE.CylinderGeometry(0.6, 0.53, 0.34, 30, 1, true).scale(-1, 1, 1), '#e08a00'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.pon(new THREE.ConeGeometry(0.25, 0.56, 4).rotateY(PI / 4).scale(1, 1, 0.35), o, Math.sin(a) * 0.6, 0.4, Math.cos(a) * 0.6, { ry: a }); g.pon(esf(0.11, 12), i % 2 ? '#ff4b3e' : '#2fd0e0', Math.sin(a) * 0.62, 0.73, Math.cos(a) * 0.62); } g.pon(toro(0.6, 0.06, 30).rotateX(PI / 2), '#ffdf70', 0, -0.17, 0); return g.malla({ metalness: 0.55, roughness: 0.25, envMapIntensity: 1.1 }); }
export function tuercaGeo(r = 0.42, h = 0.2) { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const p = new THREE.Path(); p.absarc(0, 0, r * 0.5, 0, TAU, true); s.holes.push(p); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -h / 2); return g; }
const PUNTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
let DADO = null;
function dado() { if (!DADO) { const cara = [2, 5, 1, 6, 3, 4]; DADO = { g: new RoundedBoxGeometry(0.86, 0.86, 0.86, 4, 0.13), m: cara.map(n => new THREE.MeshStandardMaterial({ roughness: 0.3, envMapIntensity: 0.6, map: lienzo(128, 128, g => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 128, 128); g.fillStyle = n === 1 ? '#ff4b3e' : TINTA; for (const [x, y] of PUNTOS[n]) { g.beginPath(); g.arc(64 + x * 32, 64 + y * 32, n === 1 ? 20 : 12.5, 0, TAU); g.fill(); } }) })) }; } const m = new THREE.Mesh(DADO.g, DADO.m); m.castShadow = true; m.visible = false; return m; }
/** giro que deja la cara n hacia la cámara */
const CARA = { 1: [PI / 2, 0], 6: [-PI / 2, 0], 3: [0, 0], 4: [0, PI], 2: [0, -PI / 2], 5: [0, PI / 2] };

export function letrero(texto, o = {}) {
  const f = `${o.peso || 400} 60px "Lilita One",Impact,"Arial Black",sans-serif`, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = f; const w = Math.ceil(g.measureText(texto).width) + 40; c.width = w; c.height = 84; g.font = f; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (o.fondo) { g.fillStyle = o.fondo; g.beginPath(); g.roundRect(3, 6, w - 6, 72, 36); g.fill(); } else { g.strokeStyle = o.borde || TINTA; g.lineWidth = 14; g.strokeText(texto, 20, 44); } g.fillStyle = o.color || '#fff'; g.fillText(texto, 20, 44);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: o.tapa !== false, depthWrite: false, toneMapped: false })), k = o.alto || 0.5; s.scale.set(w / 84 * k, k, 1); s.renderOrder = 8; s.userData.k = [w / 84 * k, k]; return s;
}
export const tira = o => { if (!o) return; o.removeFromParent(); o.traverse(q => { if (q.isSprite) { q.material.map?.dispose(); q.material.dispose(); } else if (q.isMesh && !q.isSkinnedMesh) { q.geometry.dispose(); for (const m of [q.material].flat()) { m.map?.dispose(); m.dispose(); } if (q.isInstancedMesh) q.dispose(); } }); };

export class Vista {
  constructor(lz, calidad) {
    const r = this.ren = new THREE.WebGLRenderer({ canvas: lz, antialias: calidad !== 'baja', powerPreference: 'high-performance' }); r.toneMapping = THREE.NoToneMapping; r.shadowMap.type = THREE.PCFSoftShadowMap; this.calidad = calidad; this.escala = 1; this.t = 0; this.poco = false;
    this.esc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(46, 1, 0.1, 500); this.esc.fog = new THREE.Fog(0xbdeef0, 60, 210); const pm = new THREE.PMREMGenerator(r); this.esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.hemi = new THREE.HemisphereLight(0xeafcff, 0xa89468, 1.15); this.sol = new THREE.DirectionalLight(0xfff1d2, 1.95); this.sol.position.set(9, 22, 12); const s = this.sol.shadow; s.mapSize.set(calidad === 'alta' ? 2048 : 1024, calidad === 'alta' ? 2048 : 1024); s.camera.near = 1; s.camera.far = 80; s.bias = -0.0006; s.normalBias = 0.04; this.esc.add(this.hemi, this.sol, this.sol.target);
    this.pos = new THREE.Vector3(0, 26, 26); this.mir = new THREE.Vector3(); this.dP = this.pos.clone(); this.dM = this.mir.clone(); this.tiembla = 0; this.lado = this.ladoD = 0; this.cielo(); this.confeti(); this.dados = [dado(), dado()]; this.esc.add(...this.dados); this.flot = []; this.robots = []; this.mide(); this.sombra(20);
  }
  sombra(n) { const c = this.sol.shadow.camera; if (c.right === n) return; c.left = c.bottom = -n; c.right = c.top = n; c.updateProjectionMatrix(); }
  mide() { const w = innerWidth, h = innerHeight, q = this.calidad; this.ren.setPixelRatio(Math.max(0.5, Math.min(devicePixelRatio || 1, q === 'alta' ? 2 : q === 'media' ? 1.4 : 1.15) * this.escala)); this.ren.setSize(w, h, false); this.cam.aspect = w / h; this.alto = w < h; this.cam.fov = w < h ? 62 : 46; this.cam.updateProjectionMatrix(); this.ren.shadowMap.enabled = q !== 'baja'; this.sol.castShadow = q !== 'baja'; }
  cielo() {
    this.uC = { a: { value: new THREE.Color('#ffe9b8') }, b: { value: new THREE.Color('#2ab7cf') } }; const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uC, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform vec3 a,b; varying vec3 d; void main(){ float y=normalize(d).y; gl_FragColor=vec4(mix(a,b,smoothstep(-.05,.55,y)),1.);\n#include <colorspace_fragment>\n}' });
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), m); this.domo.renderOrder = -10; this.esc.add(this.domo);
    this.uM = { t: { value: 0 }, k: { value: 1 } }; const u = this.uM; this.mar = new THREE.Mesh(new THREE.CircleGeometry(260, 64).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ color: 0x25bccb, roughness: 0.32, envMapIntensity: 0.5 }));
    this.mar.material.onBeforeCompile = s => { s.uniforms.t = u.t; s.uniforms.k = u.k; s.vertexShader = 'varying vec2 w;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n w=position.xz;'); s.fragmentShader = 'uniform float t,k; varying vec2 w;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float r=length(w), o=sin(w.x*.55+t*.8+sin(w.y*.4+t*.5)*1.6)*sin(w.y*.6-t*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.93,.88),smoothstep(28.,19.,r)*.75*k); diffuseColor.rgb+=smoothstep(.86,.93,o)*.16;'); };
    this.mar.position.y = -1.35; this.mar.receiveShadow = false; this.esc.add(this.mar);
    const n = new Montaje(); for (let k = 0; k < 15; k++) { const a = k * 2.399, r = 62 + (k * 31 % 55), y = 9 + (k * 17 % 24); for (let i = -2; i < 3; i++) { const s = 4.6 - Math.abs(i) * 1.15; n.pon(new THREE.IcosahedronGeometry(1, 2), '#ffffff', Math.cos(a) * r + i * 3.6 * Math.sin(a), y, Math.sin(a) * r - i * 3.6 * Math.cos(a), { s: [s, s * 0.62, s] }); } } this.nubes = n.malla({ emissive: 0x9fdce0, emissiveIntensity: 0.35, roughness: 1 }); this.nubes.castShadow = this.nubes.receiveShadow = false; this.nubes.material.fog = false; this.esc.add(this.nubes);
  }
  confeti() { const n = this.nC = 320; this.cf = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n); this.cf.frustumCulled = false; this.cD = Array.from({ length: n }, () => ({ v: 0 })); this.cI = 0; for (let i = 0; i < n; i++) { this.cf.setMatrixAt(i, NADA); this.cf.setColorAt(i, C.set('#fff')); } this.esc.add(this.cf); }
  /** suelta n pedacitos; color puede ser una lista */
  estalla(x, y, z, n, color, f = 4, tam = 0.16, vida = 1) { if (this.poco) n = Math.ceil(n / 3); const L = [color].flat(); for (let i = 0; i < n; i++) { const d = this.cD[this.cI], a = Math.random() * TAU, s = f * (0.25 + Math.random() * 0.9); d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vy = f * (0.5 + Math.random()); d.vz = Math.sin(a) * s; d.v = d.m = vida * (0.7 + Math.random() * 0.6); d.s = tam * (0.6 + Math.random() * 0.8); d.g = Math.random() * 9; this.cf.setColorAt(this.cI, C.set(L[i % L.length])); this.cI = (this.cI + 1) % this.nC; } this.cf.instanceColor.needsUpdate = true; }
  /** quita textos y confeti al cambiar de escenario */
  barre() { this.flot.forEach(tira); this.flot = []; for (let i = 0; i < this.nC; i++) { this.cD[i].v = 0; this.cf.setMatrixAt(i, NADA); } this.cf.instanceMatrix.needsUpdate = true; }
  /** un texto o dibujo que sube y se apaga */
  flota(texto, x, y, z, color = '#fff', alto = 0.9, vida = 1.4) { const s = letrero(texto, { color, alto, tapa: false }); s.position.set(x, y, z); s.userData.v = s.userData.m = vida; this.esc.add(s); this.flot.push(s); return s; }

  // ───────── robots ─────────
  ponRobots(J, yo) {
    const f = JSON.stringify([J.map(j => [j.nombre, j.color, !!j.bot]), yo]); if (f === this.fR) return; this.fR = f; for (const r of this.robots) { r.R.dispose(); tira(r.g); tira(r.so); }
    this.robots = J.map((j, i) => {
      const col = COLORES[j.color], n = parseInt(col.slice(1), 16), R = crearRobot(n, j.bot ? 0xffb14a : 0x7fe9ff), g = new THREE.Group(), cu = new THREE.Group(); R.root.scale.setScalar(1.6); cu.add(R.root); g.add(cu); const bm = mat(n, { roughness: 0.7 }), blanco = mat(0xffffff, { roughness: 0.8 });
      const bu = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 20).rotateX(PI / 2), bm); bu.position.y = 0.02; const co = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.035).translate(0, -0.14, 0), bm); co.position.set(0.05, 0.02, -0.15); R.J.head.add(bu); R.J.head.add(co);
      const go = new THREE.Group(), ca = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 22), bm), po = new THREE.Mesh(esf(0.055, 12), blanco); ca.position.y = 0.18; po.position.y = 0.37; ca.castShadow = true; for (const [y, q] of [[0.07, 0.127], [0.19, 0.077]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(q, 0.016, 6, 22).rotateX(PI / 2), blanco); a.position.y = y; go.add(a); } go.add(ca, po); go.position.set(0.03, 0.4, 0); go.rotation.z = -0.16; R.J.head.add(go);
      const et = letrero(j.nombre, { fondo: i === yo ? '#ffc52e' : 'rgba(255,248,230,.94)', color: TINTA, alto: 0.44 }); et.position.y = 2.45; g.add(et); const so = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x14283a, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.esc.add(g, so);
      return { i, j, R, g, cu, et, so, go, f: i * 1.7, vuel: 0, x: 0, y: 0, z: 0, ang: 0, esc: 1, suelo: 0, pose: 'quieto', v: 0 };
    });
  }
  /** pone la pose. poses: quieto, corre, aire, gana, triste, golpe, embiste, baila, bombea, quema, congelado */
  pinta(r, dt) {
    const J = r.R.J, t = this.t, k = 1 - Math.exp(-dt * 15), p = r.pose, pon = (o, x, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; }; r.g.position.set(r.x, r.y, r.z); r.g.scale.setScalar(Math.max(0.001, r.esc)); r.cu.rotation.y = r.ang + r.vuel; let ix = 0, iy = 0, cab = 0;
    if (p === 'corre') { r.f += dt * Math.max(2, r.v) * 2.1; const s = Math.sin(r.f); J.legL.rotation.x = s * 0.95; J.legR.rotation.x = -s * 0.95; J.armL.rotation.x = -s * 0.85; J.armR.rotation.x = s * 0.85; J.armL.rotation.z = J.armR.rotation.z = 0; iy = Math.abs(Math.cos(r.f)) * 0.07; ix = 0.12; }
    else if (p === 'aire') { pon(J.armL, -2.5, -0.5); pon(J.armR, -2.5, 0.5); pon(J.legL, -0.7); pon(J.legR, 0.5); }
    else if (p === 'gana') { const s = Math.sin(t * 9 + r.i); iy = Math.abs(s) * 0.4; pon(J.armL, -2.9, -0.35 + s * 0.3); pon(J.armR, -2.9, 0.35 + s * 0.3); pon(J.legL, s * 0.4); pon(J.legR, -s * 0.4); }
    else if (p === 'triste') { cab = 0.5; pon(J.armL, 0.15, 0.05); pon(J.armR, 0.15, -0.05); pon(J.legL, 0); pon(J.legR, 0); ix = 0.1; }
    else if (p === 'golpe') { pon(J.armL, -2 + Math.sin(t * 30), -1); pon(J.armR, -2 - Math.sin(t * 30), 1); pon(J.legL, 0.9); pon(J.legR, -0.9); }
    else if (p === 'embiste') { pon(J.armL, -1.65); pon(J.armR, -1.65); pon(J.legL, 0.8); pon(J.legR, -0.6); ix = 0.42; }
    else if (p === 'baila') { const s = Math.sin(t * TAU + r.i), d = r.paso ?? -1; iy = Math.abs(Math.sin(t * TAU)) * 0.13; if (d === 0) { pon(J.armL, -0.4, -1.9); pon(J.armR, -0.3, -0.6); } else if (d === 3) { pon(J.armR, -0.4, 1.9); pon(J.armL, -0.3, 0.6); } else if (d === 2) { pon(J.armL, -3, -0.3); pon(J.armR, -3, 0.3); iy += 0.25; } else if (d === 1) { pon(J.armL, -1.3, -0.5); pon(J.armR, -1.3, 0.5); iy -= 0.16; pon(J.legL, -0.9); pon(J.legR, -0.9); } else { pon(J.armL, s * 0.6, -0.3); pon(J.armR, -s * 0.6, 0.3); } if (d !== 1) { pon(J.legL, s * 0.35); pon(J.legR, -s * 0.35); } r.cu.rotation.z = Math.sin(t * PI) * 0.09; }
    else if (p === 'bombea') { pon(J.armL, -1.15); pon(J.armR, -1.15); pon(J.legL, -0.35); pon(J.legR, -0.35); ix = 0.38; iy = -0.1; }
    else if (p === 'arriba') { pon(J.armL, -1.9); pon(J.armR, -1.9); pon(J.legL, 0); pon(J.legR, 0); ix = 0.05; }
    else if (p === 'congelado') { /* la pose se queda como estaba */ }
    else { const s = Math.sin(t * 2.6 + r.i * 2); pon(J.armL, s * 0.07, -0.07); pon(J.armR, -s * 0.07, 0.07); pon(J.legL, 0); pon(J.legR, 0); cab = s * 0.04; }
    if (p !== 'baila') r.cu.rotation.z *= 0.9; r.cu.rotation.x += (ix - r.cu.rotation.x) * k; r.cu.position.y += (iy - r.cu.position.y) * (p === 'corre' || p === 'gana' || p === 'baila' ? 1 : k); J.head.rotation.x += (cab - J.head.rotation.x) * k; const h = r.y - r.suelo, ve = r.g.visible && r.suelo !== null && h > -0.4 && h < 7; r.so.visible = ve; if (ve) { r.so.position.set(r.x, r.suelo + 0.03, r.z); r.so.scale.setScalar(Math.max(0.2, 1 - h * 0.11) * r.esc); }
  }
  // ───────── dados ─────────
  /** estado del dado k sobre (x,y,z): n=0 gira, n>0 muestra esa cara */
  ponDado(k, x, y, z, n, s = 1) { const d = this.dados[k]; d.visible = true; d.position.set(x, y, z); d.scale.setScalar(s); if (!n) { d.rotation.set(this.t * 9 + k, this.t * 11, 0); return; } const c = CARA[n]; E.set(-0.42 + 0, 0, 0); Q.setFromEuler(E); d.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromEuler(E.set(c[0], c[1], 0))); }
  sinDados() { this.dados[0].visible = this.dados[1].visible = false; }

  // ───────── cámara y cuadro ─────────
  mira(px, py, pz, mx, my, mz, ya) { this.dP.set(px, py, pz); this.dM.set(mx, my, mz); if (ya) { this.pos.copy(this.dP); this.mir.copy(this.dM); } }
  dibuja(dt, suav = 3.2) {
    this.t += dt; this.uM.t.value = this.t; const k = 1 - Math.exp(-dt * suav); this.pos.lerp(this.dP, k); this.mir.lerp(this.dM, k); this.cam.position.copy(this.pos); if (this.tiembla > 0) { this.tiembla = Math.max(0, this.tiembla - dt * 2.4); const q = this.tiembla * 0.22; this.cam.position.x += (Math.random() - 0.5) * q; this.cam.position.y += (Math.random() - 0.5) * q; } this.cam.lookAt(this.mir); if (Math.abs(this.ladoD - this.lado) > 0.0005 || this.lado) { this.lado += (this.ladoD - this.lado) * k; if (Math.abs(this.lado) < 0.001) { this.lado = 0; this.cam.clearViewOffset(); } else this.cam.setViewOffset(innerWidth, innerHeight, this.lado * innerWidth, 0, innerWidth, innerHeight); } this.nubes.rotation.y = this.t * 0.004; this.domo.position.copy(this.cam.position);
    for (let i = 0; i < this.nC; i++) { const d = this.cD[i]; if (d.v <= 0) continue; d.v -= dt; if (d.v <= 0) { this.cf.setMatrixAt(i, NADA); continue; } d.vy -= 9 * dt; const f = Math.exp(-dt * 1.3); d.vx *= f; d.vz *= f; d.vy *= f; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.g += dt * 7; const s = d.s * Math.min(1, d.v * 3); M.compose(V.set(d.x, d.y, d.z), Q.setFromEuler(E.set(d.g, d.g * 0.7, d.g * 0.4)), S.setScalar(s)); this.cf.setMatrixAt(i, M); } this.cf.instanceMatrix.needsUpdate = true;
    this.flot = this.flot.filter(s => { const u = s.userData; u.v -= dt; if (u.v <= 0) { tira(s); return false; } const e = 1 - u.v / u.m, q = lim(e * 7, 0.2, 1) * (1 + Math.max(0, 0.18 - e) * 1.5); s.position.y += dt * 0.9 * (1 - e); s.scale.set(u.k[0] * q, u.k[1] * q, 1); s.material.opacity = lim(u.v * 2.5, 0, 1); return true; });
    this.ren.render(this.esc, this.cam);
  }
}
