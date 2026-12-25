// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — mapa "Isla del Caos", colisiones, raycast y construcción
//  Arte: texturas pintadas en canvas, UV en espacio del mundo, sombreado de
//  contacto por vértice, vegetación instanciada con viento y detalles a mano.
// ═══════════════════════════════════════════════════════════════════════
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { compactar, Lote } from './arena-lote.js?v=2026.12.25-f';

export const HALF = 72;            // la isla mide 144 × 144 m
export const CELL = 4;             // celda de construcción (estilo Fortnite)
const STEP = 0.55;                 // escalón que se sube caminando
const GRID = 8;                    // celda de la grilla espacial

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function crearMundo(THREE, scene, opts) {
  opts = opts || {}; const LOW = !!opts.low;
  const boxes = [], ramps = [], pads = [], chests = [], deco = new THREE.Group(), anim = [];
  const grid = new Map(); let stamp = 1;
  const gkey = (cx, cz) => cx * 4096 + cz;
  function gAdd(o) {
    const x0 = Math.floor(o.x0 / GRID), x1 = Math.floor(o.x1 / GRID), z0 = Math.floor(o.z0 / GRID), z1 = Math.floor(o.z1 / GRID); o._c = [];
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = gkey(cx, cz); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(o); o._c.push(k); }
  }
  function gDel(o) { for (const k of o._c || []) { const a = grid.get(k); if (a) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); } } o._c = []; }
  function query(x0, z0, x1, z1, fn) {
    const s = ++stamp; const cx0 = Math.floor(x0 / GRID), cx1 = Math.floor(x1 / GRID), cz0 = Math.floor(z0 / GRID), cz1 = Math.floor(z1 / GRID);
    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) { const a = grid.get(gkey(cx, cz)); if (!a) continue; for (let i = 0; i < a.length; i++) { const o = a[i]; if (o._s === s) continue; o._s = s; if (fn(o) === false) return; } }
  }

  // ───── texturas pintadas ─────
  const TX = {};
  function tex(key, size, draw, rep) {
    if (TX[key]) return TX[key]; const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); draw(x, size, mulberry(key.length * 977 + size));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = rep === false ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; return TX[key] = t;
  }
  const grain = (x, s, R, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,' + a * R() + ')' : 'rgba(0,0,0,' + a * R() + ')'; const r = 0.6 + R() * 1.8; x.fillRect(R() * s, R() * s, r, r); } };
  const concreteTex = () => tex('concrete', 512, (x, s, R) => { x.fillStyle = '#cfcfcf'; x.fillRect(0, 0, s, s); for (let i = 0; i < 160; i++) { const px = R() * s, py = R() * s, r = 10 + R() * 40, c = R() < 0.5 ? '255,255,255' : '40,40,40', g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(' + c + ',' + (0.02 + R() * 0.035) + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } for (let i = 0; i < 40; i++) { const px = R() * s, py = R() * s * 0.5, g = x.createLinearGradient(0, py, 0, py + 60 + R() * 140); g.addColorStop(0, 'rgba(60,55,50,' + (0.03 + R() * 0.05) + ')'); g.addColorStop(1, 'rgba(60,55,50,0)'); x.fillStyle = g; x.fillRect(px, py, 1 + R() * 3, 200); } grain(x, s, R, 9000, 0.12); x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 2; for (let k = 0; k <= 2; k++) { x.beginPath(); x.moveTo(0, k * s / 2); x.lineTo(s, k * s / 2); x.stroke(); x.beginPath(); x.moveTo(k * s / 2, 0); x.lineTo(k * s / 2, s); x.stroke(); } x.fillStyle = 'rgba(0,0,0,.25)'; for (const [px, py] of [[24, 24], [s - 24, 24], [24, s - 24], [s - 24, s - 24], [s / 2 + 24, 24], [24, s / 2 + 24]]) { x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); } });
  const panelTex = () => tex('panel', 512, (x, s, R) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, s, s); grain(x, s, R, 6000, 0.08); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const px = i * s / 4, py = j * s / 2; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(px + 2, py + 2, s / 4 - 4, s / 2 - 4); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.strokeRect(px + 6, py + 6, s / 4 - 12, s / 2 - 12); x.fillStyle = 'rgba(0,0,0,.35)'; for (const [qx, qy] of [[10, 10], [s / 4 - 10, 10], [10, s / 2 - 10], [s / 4 - 10, s / 2 - 10]]) { x.beginPath(); x.arc(px + qx, py + qy, 2.5, 0, 7); x.fill(); } } for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(0,0,0,' + (0.05 + R() * 0.1) + ')'; x.lineWidth = 1 + R() * 3; const px = R() * s, py = R() * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py + 10 + R() * 40); x.stroke(); } });
  const plankTex = () => tex('planks', 512, (x, s, R) => { const n = 6, h = s / n; for (let i = 0; i < n; i++) { const b = 150 + R() * 40; x.fillStyle = 'rgb(' + (b + 30) + ',' + (b - 20) + ',' + (b - 75) + ')'; x.fillRect(0, i * h, s, h); for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(70,35,10,' + (0.08 + R() * 0.18) + ')'; x.lineWidth = 0.6 + R() * 1.4; x.beginPath(); const y0 = i * h + R() * h; for (let q = 0; q <= 12; q++) x.lineTo(q * s / 12, y0 + Math.sin(q * 0.7 + k) * 2); x.stroke(); } x.fillStyle = 'rgba(40,20,5,.55)'; x.fillRect(0, i * h, s, 3); const cut = R() * s; x.fillRect(cut, i * h, 3, h); x.fillStyle = 'rgba(30,30,30,.6)'; for (const px of [cut - 10, cut + 12]) { x.beginPath(); x.arc(px, i * h + 12, 2.2, 0, 7); x.arc(px, i * h + h - 12, 2.2, 0, 7); x.fill(); } } grain(x, s, R, 5000, 0.08); });
  const crateTex = () => tex('crate', 256, (x, s, R) => { x.fillStyle = '#b07a44'; x.fillRect(0, 0, s, s); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(0,0,0,' + (0.05 + R() * 0.08) + ')'; x.fillRect(0, i * s / 5, s, 2); } x.strokeStyle = '#6e4521'; x.lineWidth = 22; x.strokeRect(11, 11, s - 22, s - 22); x.beginPath(); x.moveTo(20, 20); x.lineTo(s - 20, s - 20); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 2; x.strokeRect(22, 22, s - 44, s - 44); grain(x, s, R, 3000, 0.1); });
  const rockTex = () => tex('rock', 512, (x, s, R) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#a08f78'); g.addColorStop(1, '#7d6c58'); x.fillStyle = g; x.fillRect(0, 0, s, s); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(' + (R() < 0.5 ? '60,45,30' : '210,195,170') + ',' + (0.08 + R() * 0.12) + ')'; const y0 = R() * s; x.beginPath(); x.moveTo(0, y0); for (let k = 0; k <= 10; k++) x.lineTo(k * s / 10, y0 + Math.sin(k + i) * 6 + (R() - 0.5) * 6); x.lineTo(s, y0 + 8 + R() * 14); x.lineTo(0, y0 + 10); x.fill(); } for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(40,30,20,' + (0.1 + R() * 0.2) + ')'; x.lineWidth = 1 + R() * 2; const px = R() * s, py = R() * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 40, py + (R() - 0.5) * 18); x.stroke(); } grain(x, s, R, 9000, 0.12); });
  const detailTex = () => tex('gdetail', 256, (x, s, R) => { x.fillStyle = '#808080'; x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { const v = 90 + R() * 100 | 0; x.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.lineWidth = 1; const px = R() * s, py = R() * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 3, py - 3 - R() * 5); x.stroke(); } });
  // pasto de la isla pintado entero (caminos, plaza, flores) — 1 px ≈ 7 cm
  const PATHS = [[[0, -66], [0, 66]], [[-66, 0], [66, 0]], [[21, 21], [40, 40]], [[-21, 21], [-40, 40]], [[21, -21], [40, -40]], [[-21, -21], [-40, -40]]];
  const distSeg = (px, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); };
  const onPath = (x, z) => PATHS.some(([a, b]) => distSeg(x, z, a, b) < 3.6) || Math.abs(Math.hypot(x, z) - 30) < 3 || (Math.abs(x) < 15 && Math.abs(z) < 15);
  const SZ = LOW ? 1024 : 2048;
  const groundTex = tex('ground', SZ, (x, s, R) => {
    const W = s / (HALF * 2), X = v => (v + HALF) * W;
    x.fillStyle = '#5bb85a'; x.fillRect(0, 0, s, s);
    for (let i = 0; i < 4200; i++) { const g = R(); x.fillStyle = g < 0.33 ? 'rgba(70,150,62,.18)' : g < 0.66 ? 'rgba(120,200,90,.14)' : 'rgba(60,130,70,.16)'; x.beginPath(); x.ellipse(R() * s, R() * s, 6 + R() * 50, 4 + R() * 40, R() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 26000; i++) { x.strokeStyle = R() < 0.5 ? 'rgba(40,110,40,.35)' : 'rgba(150,215,110,.3)'; x.lineWidth = 1; const px = R() * s, py = R() * s; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 2, py - 2 - R() * 4); x.stroke(); }
    // caminos de tierra
    const road = (w, col) => { x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = w * W; for (const [a, b] of PATHS) { x.beginPath(); x.moveTo(X(a[0]), X(a[1])); x.lineTo(X(b[0]), X(b[1])); x.stroke(); } x.beginPath(); x.arc(X(0), X(0), 30 * W, 0, 7); x.stroke(); };
    road(8.6, 'rgba(120,96,60,.35)'); road(6.4, '#b89a6a'); road(4.6, '#c7aa78');
    for (let i = 0; i < 5000; i++) { const px = R() * s, py = R() * s; const wx = px / W - HALF, wz = py / W - HALF; if (!onPath(wx, wz)) continue; x.fillStyle = R() < 0.5 ? 'rgba(90,70,40,.35)' : 'rgba(235,220,190,.35)'; x.fillRect(px, py, 1.5 + R() * 2.5, 1.5 + R() * 2.5); }
    // plaza de piedra alrededor de la Torre del Admin
    const p0 = X(-14), p1 = X(14); x.fillStyle = '#b9b3a8'; x.fillRect(p0, p0, p1 - p0, p1 - p0);
    const tile = 2 * W; for (let yy = p0; yy < p1; yy += tile) for (let xx = p0; xx < p1; xx += tile) { const v = 165 + R() * 35 | 0; x.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 12) + ')'; x.fillRect(xx + 1.5, yy + 1.5, tile - 3, tile - 3); }
    x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; x.strokeRect(p0, p0, p1 - p0, p1 - p0);
    // flores
    for (let i = 0; i < 2200; i++) { const px = R() * s, py = R() * s, wx = px / W - HALF, wz = py / W - HALF; if (onPath(wx, wz)) continue; x.fillStyle = ['#ffffff', '#ffe066', '#ff8fb3', '#b48cff'][i % 4]; x.beginPath(); x.arc(px, py, 1 + R() * 1.4, 0, 7); x.fill(); }
    // borde más oscuro
    const g = x.createRadialGradient(s / 2, s / 2, s * 0.42, s / 2, s / 2, s * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,50,20,.35)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  }, false);

  // ───── materiales del mundo ─────
  const MC = {};
  const wmat = (key, map, color, rough, metal) => MC[key] || (MC[key] = new THREE.MeshStandardMaterial({ map, color, roughness: rough == null ? 0.8 : rough, metalness: metal || 0, vertexColors: true }));
  const C = { grass: 0x5fcf6a, rock: 0x8d8478, wood: 0xb9824a, metal: 0x6f7c8c, red: 0xe05252, blue: 0x4f8fe6, yellow: 0xf2c14e, purple: 0x9a6bff, white: 0xeef1f5, dark: 0x3c4450, crate: 0xc08a50 };
  const LOOK = {
    [C.rock]: () => wmat('rock', rockTex(), 0xb8ad9c, 0.95), [C.wood]: () => wmat('wood', plankTex(), 0xffffff, 0.75), [C.metal]: () => wmat('metal', panelTex(), 0x8a97a6, 0.45, 0.5),
    [C.red]: () => wmat('red', panelTex(), 0xe8695c, 0.55, 0.15), [C.blue]: () => wmat('blue', panelTex(), 0x5a8fe0, 0.55, 0.15), [C.yellow]: () => wmat('yellow', panelTex(), 0xf2bd52, 0.55, 0.15),
    [C.purple]: () => wmat('purple', panelTex(), 0x7d67ee, 0.5, 0.2), [C.white]: () => wmat('white', concreteTex(), 0xf1ece3, 0.85), [C.dark]: () => wmat('dark', concreteTex(), 0x59606c, 0.8), [C.crate]: () => wmat('crate', crateTex(), 0xffffff, 0.8)
  };
  const TS = { [C.wood]: 4, [C.crate]: 0, [C.rock]: 6, [C.white]: 4, [C.dark]: 4 };
  // UV según la cara (las texturas no se estiran aunque las cajas midan distinto)
  function worldUV(g, s, box) {
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
      if (!s) { // caja de madera: la textura cubre cada cara entera
        if (ay >= ax && ay >= az) { u = (p.getX(i) - box.x0) / (box.x1 - box.x0); v = (p.getZ(i) - box.z0) / (box.z1 - box.z0); } else if (ax >= az) { u = (p.getZ(i) - box.z0) / (box.z1 - box.z0); v = (p.getY(i) - box.y0) / (box.y1 - box.y0); } else { u = (p.getX(i) - box.x0) / (box.x1 - box.x0); v = (p.getY(i) - box.y0) / (box.y1 - box.y0); }
      } else if (ay >= ax && ay >= az) { u = p.getX(i) / s; v = p.getZ(i) / s; } else if (ax >= az) { u = p.getZ(i) / s; v = p.getY(i) / s; } else { u = p.getX(i) / s; v = p.getY(i) / s; }
      uv[i * 2] = u; uv[i * 2 + 1] = v;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  // sombreado de contacto: las caras laterales se oscurecen cerca de su base
  function contactAO(g, y0, h) {
    const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const ny = n.getY(i); let k = ny > 0.5 ? 1 : ny < -0.5 ? 0.5 : 0.62 + 0.38 * Math.min(1, Math.max(0, (p.getY(i) - y0) / Math.min(2.4, Math.max(0.4, h)))); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }

  // ───── geometría estática combinada por material ─────
  const geoByCol = new Map();
  function pushGeo(col, geo) { let a = geoByCol.get(col); if (!a) geoByCol.set(col, a = []); a.push(geo); }
  function solid(x0, y0, z0, x1, y1, z1, col) {
    const b = { t: 'box', x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), b: null };
    boxes.push(b); gAdd(b);
    if (col != null) { const g = new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0); g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); worldUV(g, TS[col] == null ? 4 : TS[col], b); contactAO(g, b.y0, b.y1 - b.y0); pushGeo(col, g); }
    return b;
  }
  // rampa: dir 0 sube hacia +x · 1 hacia +z · 2 hacia −x · 3 hacia −z
  function ramp(x0, z0, x1, z1, y0, y1, dir, col) {
    const r = { t: 'ramp', x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y0, y1, dir, b: null };
    ramps.push(r); gAdd(r);
    if (col != null) { const g = rampGeo(r, 0.35); worldUV(g, 4); contactAO(g, -10, 100); pushGeo(col, g); }
    return r;
  }
  function rampGeo(r, th) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, along = (r.dir % 2 === 0) ? w : d, rise = r.y1 - r.y0, L = Math.hypot(along, rise);
    const g = new THREE.BoxGeometry(r.dir % 2 === 0 ? L : w, th, r.dir % 2 === 0 ? d : L);
    const ang = Math.atan2(rise, along), m = new THREE.Matrix4();
    if (r.dir === 0) m.makeRotationZ(ang); else if (r.dir === 2) m.makeRotationZ(-ang); else if (r.dir === 1) m.makeRotationX(-ang); else m.makeRotationX(ang);
    g.applyMatrix4(m); g.translate((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - th / 2, (r.z0 + r.z1) / 2); return g;
  }
  const decoGeos = new Map(); const pushDeco = (key, mat, g) => { let a = decoGeos.get(key); if (!a) decoGeos.set(key, a = { mat, list: [] }); a.list.push(g); };

  // ───── la isla ─────
  const ground = { t: 'box', x0: -HALF, y0: -6, z0: -HALF, x1: HALF, y1: 0, z1: HALF, b: null }; boxes.push(ground); gAdd(ground);
  const gMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 });
  const dTex = detailTex(); gMat.onBeforeCompile = sh => { sh.uniforms.dMap = { value: dTex }; sh.fragmentShader = 'uniform sampler2D dMap;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(0.82, 1.18, texture2D(dMap, vMapUv * 90.0).r);'); };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), gMat); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; scene.add(top);
  const cliffMat = new THREE.MeshStandardMaterial({ map: rockTex(), color: 0xc8baa4, roughness: 0.95 });
  const cliffG = new THREE.BoxGeometry(HALF * 2, 6, HALF * 2); cliffG.translate(0, -3.02, 0); worldUV(cliffG, 8); const cliff = new THREE.Mesh(cliffG, cliffMat); cliff.receiveShadow = true; scene.add(cliff);
  // labio de pasto y rocas colgando del borde
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x4fa64e, roughness: 0.9 }), lips = [];
  for (const [sx, sz, w, d] of [[0, -1, HALF * 2 + 0.6, 0.6], [0, 1, HALF * 2 + 0.6, 0.6], [-1, 0, 0.6, HALF * 2 + 0.6], [1, 0, 0.6, HALF * 2 + 0.6]]) { const g = new THREE.BoxGeometry(w, 0.5, d); g.translate(sx * HALF, -0.22, sz * HALF); lips.push(g); }
  { const m = new THREE.Mesh(mergeGeometries(lips), lipMat); m.receiveShadow = true; scene.add(m); }
  const under = new THREE.Mesh(new THREE.ConeGeometry(HALF * 1.02, 46, 9, 4), cliffMat); under.rotation.x = Math.PI; under.position.y = -29; under.rotation.y = 0.3;
  { const p = under.geometry.attributes.position, R = mulberry(11); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -22 && y < 22) { p.setX(i, p.getX(i) * (0.9 + R() * 0.2)); p.setZ(i, p.getZ(i) * (0.9 + R() * 0.2)); } } under.geometry.computeVertexNormals(); }
  deco.add(under);

  // TORRE DEL ADMIN (centro): plataforma a y=5 + cima a y=10
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solid(sx * 8.2 - 0.8, 0, sz * 8.2 - 0.8, sx * 8.2 + 0.8, 4.4, sz * 8.2 + 0.8, C.dark);
  solid(-9, 4.4, -9, 9, 5, 9, C.purple);
  ramp(-2.6, -21, 2.6, -9, 0, 5, 1, C.wood); ramp(-2.6, 9, 2.6, 21, 0, 5, 3, C.wood);
  for (const s of [-1, 1]) { solid(-9, 5, s * 9 - 0.4 * s, -2.8, 6.1, s * 9, C.white); solid(2.8, 5, s * 9 - 0.4 * s, 9, 6.1, s * 9, C.white); solid(s * 9 - 0.4 * s, 5, -9, s * 9, 6.1, -2, C.white); solid(s * 9 - 0.4 * s, 5, 2, s * 9, 6.1, 9, C.white); }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solid(sx * 3.2 - 0.5, 5, sz * 3.2 - 0.5, sx * 3.2 + 0.5, 9.5, sz * 3.2 + 0.5, C.dark);
  solid(-4, 9.5, -4, 4, 10, 4, C.yellow); ramp(4, -1.5, 8.6, 1.5, 5, 10, 2, C.wood);
  solid(-4, 10, -4, -3.6, 10.9, 4, C.white); solid(-4, 10, 3.6, 4, 10.9, 4, C.white); solid(-4, 10, -4, 4, 10.9, -3.6, C.white);

  // PLATAFORMAS LATERALES con puentes al centro (y=5) y rampa al suelo
  for (const s of [-1, 1]) {
    const xa = s * 24, xb = s * 36;
    for (const [px, pz] of [[xa, -5], [xa, 5], [xb, -5], [xb, 5]]) solid(px - 0.7, 0, pz - 0.7, px + 0.7, 4.4, pz + 0.7, C.dark);
    solid(Math.min(xa, xb) - 1, 4.4, -6, Math.max(xa, xb) + 1, 5, 6, C.blue);
    solid(Math.min(s * 9, s * 23), 4.55, -1.6, Math.max(s * 9, s * 23), 5, 1.6, C.wood);
    if (s > 0) ramp(37, -2.6, 47, 2.6, 0, 5, 2, C.wood); else ramp(-47, -2.6, -37, 2.6, 0, 5, 0, C.wood);
    solid(Math.min(xa, xb) - 1, 5, s > 0 ? 5.6 : -6, Math.max(xa, xb) + 1, 6.2, s > 0 ? 6 : -5.6, C.white);
    solid(Math.min(xa, xb) - 1, 5, s > 0 ? -6 : 5.6, Math.max(xa, xb) + 1, 6.2, s > 0 ? -5.6 : 6, C.white);
    chests.push({ x: s * 30, y: 5, z: 0 });
  }

  // FUERTES DE LAS ESQUINAS (y=4) con rampa hacia el centro
  const flagSpots = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = sx * 48, cz = sz * 48, x0 = cx - 7, x1 = cx + 7, z0 = cz - 7, z1 = cz + 7;
    for (const [px, pz] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]) solid(px - 0.8, 0, pz - 0.8, px + 0.8, 3.5, pz + 0.8, C.dark);
    solid(x0, 3.5, z0, x1, 4, z1, sx * sz > 0 ? C.red : C.yellow);
    const wc = C.white;
    if (sx > 0) { solid(x1 - 0.4, 4, z0, x1, 5.4, z1, wc); solid(x0, 4, z0, x0 + 0.4, 5.4, cz - 3, wc); solid(x0, 4, cz + 3, x0 + 0.4, 5.4, z1, wc); }
    else { solid(x0, 4, z0, x0 + 0.4, 5.4, z1, wc); solid(x1 - 0.4, 4, z0, x1, 5.4, cz - 3, wc); solid(x1 - 0.4, 4, cz + 3, x1, 5.4, z1, wc); }
    solid(x0, 4, sz > 0 ? z1 - 0.4 : z0, x1, 5.4, sz > 0 ? z1 : z0 + 0.4, wc);
    if (sx > 0) ramp(x0 - 11, cz - 2.6, x0, cz + 2.6, 0, 4, 0, C.wood); else ramp(x1, cz - 2.6, x1 + 11, cz + 2.6, 0, 4, 2, C.wood);
    chests.push({ x: cx + sx * 3, y: 4, z: cz + sz * 3 }); chests.push({ x: cx, y: 0, z: cz });
    flagSpots.push([sx > 0 ? x1 - 0.2 : x0 + 0.2, 5.4, sz > 0 ? z1 - 0.2 : z0 + 0.2, sx * sz > 0 ? 0xe8695c : 0xf2bd52]);
  }

  // BÚNKERES (forma de U, abiertos hacia el centro)
  for (const [bx, bz, o] of [[0, -54, 0], [0, 54, 1], [-56, 0, 2], [56, 0, 3]]) {
    const s = 6, h = 2.6, t = 0.8;
    if (o < 2) { const back = o === 0 ? bz - s : bz + s - t; solid(bx - s, 0, back, bx + s, h, back + t, C.rock); solid(bx - s, 0, bz - s, bx - s + t, h, bz + s, C.rock); solid(bx + s - t, 0, bz - s, bx + s, h, bz + s, C.rock); }
    else { const back = o === 2 ? bx - s : bx + s - t; solid(back, 0, bz - s, back + t, h, bz + s, C.rock); solid(bx - s, 0, bz - s, bx + s, h, bz - s + t, C.rock); solid(bx - s, 0, bz + s - t, bx + s, h, bz + s, C.rock); }
    chests.push({ x: bx, y: 0, z: bz });
  }
  chests.push({ x: 0, y: 10, z: 0 }); chests.push({ x: 0, y: 0, z: 0 });

  // CAJAS DE COBERTURA (simétricas en los 4 cuadrantes)
  let sd = 1337; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const busy = (x, z) => (Math.abs(x) < 12 && Math.abs(z) < 23) || (Math.abs(z) < 8 && Math.abs(x) > 8 && Math.abs(x) < 49) || (Math.abs(x) > 38 && Math.abs(z) > 38) || (Math.abs(x) < 8 && Math.abs(z) > 45) || (Math.abs(z) < 8 && Math.abs(x) > 47) || (Math.abs(Math.abs(x) - 24) < 3 && Math.abs(Math.abs(z) - 24) < 3);
  const crateCols = [C.crate, C.red, C.blue, C.yellow, C.metal, C.crate];
  for (let i = 0, n = 0; i < 200 && n < 12; i++) {
    const x = 6 + rnd() * (HALF - 12), z = 6 + rnd() * (HALF - 12); if (busy(x, z)) continue; n++;
    const w = 1.6 + rnd() * 1.6, d = 1.6 + rnd() * 1.6, h = 1.2 + rnd() * 1.6, col = crateCols[Math.floor(rnd() * crateCols.length)];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) solid(sx * x - w / 2, 0, sz * z - d / 2, sx * x + w / 2, h, sz * z + d / 2, col);
  }
  // PLATAFORMAS DE SALTO (te lanzan al cielo con planeador)
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.4, metalness: 0.6 }), padGlow = new THREE.MeshStandardMaterial({ color: 0x3dff9a, emissive: 0x3dff9a, emissiveIntensity: 2.2, roughness: 0.4 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pads.push({ x: sx * 24, z: sz * 24, y: 0 });
  { // las 4 plataformas comparten malla: base, anillo y las 3 flechas que suben
    const baseG = new THREE.CylinderGeometry(1.9, 2.1, 0.22, 32); baseG.translate(0, 0.11, 0);
    const base = new Lote(scene, baseG, padMat, 4, { sombra: true, recibe: true }), ring = new Lote(scene, new THREE.TorusGeometry(1.55, 0.07, 8, 40), padGlow, 4), chev = [0, 1, 2].map(i => new Lote(scene, new THREE.TorusGeometry(0.9 - i * 0.25, 0.05, 6, 3, Math.PI), padGlow, 4));
    const mt = new THREE.Matrix4(), ps = new THREE.Vector3(), qr = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), es = new THREE.Vector3();
    for (const p of pads) base.poner(mt.makeTranslation(p.x, 0, p.z)); base.listo();
    anim.push(t => {
      ring.vaciar(); for (const p of pads) ring.poner(mt.compose(ps.set(p.x, 0.24, p.z), qr, es.setScalar(1 + Math.sin(t * 4 + p.x) * 0.05))); ring.listo();
      chev.forEach((c, i) => { const k = (t * 0.8 + i / 3) % 1; c.vaciar(); for (const p of pads) c.poner(mt.compose(ps.set(p.x, 0.25 + k * 1.4, p.z + 0.2 - i * 0.25), qr, es.setScalar(1 - k * 0.4))); c.listo(); });
    });
  }

  // ───── vegetación y detalles (con colisión en troncos y rocas grandes) ─────
  const blocked = (x, z, r) => { if (Math.abs(x) > HALF - 2 || Math.abs(z) > HALF - 2 || onPath(x, z)) return true; let hit = false; query(x - r, z - r, x + r, z + r, o => { if (o === ground) return; if (o.t === 'ramp' || (x + r > o.x0 && x - r < o.x1 && z + r > o.z0 && z - r < o.z1)) { hit = true; return false; } }); if (hit) return true; for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < 3.5) return true; for (const c of chests) if (Math.hypot(x - c.x, z - c.z) < 2.5) return true; return false; };
  const DR = mulberry(4242);
  // árboles
  const trunkG = new THREE.CylinderGeometry(0.22, 0.34, 3.2, 7); trunkG.translate(0, 1.6, 0);
  const leafG = new THREE.IcosahedronGeometry(1.5, 1);
  { const p = leafG.attributes.position, R = mulberry(9); for (let i = 0; i < p.count; i++) { const k = 0.85 + R() * 0.3; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } leafG.computeVertexNormals(); }
  const trees = []; for (let i = 0; i < 400 && trees.length < (LOW ? 26 : 44); i++) { const x = (DR() - 0.5) * (HALF * 2 - 8), z = (DR() - 0.5) * (HALF * 2 - 8); if (Math.hypot(x, z) < 34 && DR() < 0.8) continue; if (blocked(x, z, 2.4)) continue; if (trees.some(t => Math.hypot(t[0] - x, t[1] - z) < 6)) continue; trees.push([x, z, 0.8 + DR() * 0.6, DR()]); }
  const trunkM = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.9 }), trees.length), leafM = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), trees.length * 3);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  trees.forEach(([x, z, s, v], i) => {
    mtx.compose(pos.set(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v * 6), sc.set(s, s, s)); trunkM.setMatrixAt(i, mtx);
    const greens = v < 0.12 ? [0xe08a3a, 0xd06a2a, 0xf0b040] : [0x4caf50, 0x3f9a45, 0x66bb5a];
    for (let k = 0; k < 3; k++) { mtx.compose(pos.set(x + (k - 1) * 0.6 * s, (3.4 + k * 0.9) * s, z + ((k * 7) % 3 - 1) * 0.5 * s), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v * 9 + k), sc.set(s * (1.25 - k * 0.22), s * (1.1 - k * 0.18), s * (1.25 - k * 0.22))); leafM.setMatrixAt(i * 3 + k, mtx); leafM.setColorAt(i * 3 + k, col.setHex(greens[k])); }
    solid(x - 0.35 * s, 0, z - 0.35 * s, x + 0.35 * s, 3.2 * s, z + 0.35 * s, null);
  });
  trunkM.castShadow = leafM.castShadow = true; trunkM.receiveShadow = leafM.receiveShadow = true; if (trees.length) { scene.add(trunkM); scene.add(leafM); }
  // rocas
  const rockG = new THREE.DodecahedronGeometry(1, 0), rocksA = []; for (let i = 0; i < 300 && rocksA.length < 34; i++) { const x = (DR() - 0.5) * (HALF * 2 - 6), z = (DR() - 0.5) * (HALF * 2 - 6), s = 0.4 + DR() * DR() * 1.8; if (blocked(x, z, s + 0.5)) continue; rocksA.push([x, z, s, DR()]); }
  const rockM = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ map: rockTex(), color: 0xd0c4b0, roughness: 0.95, flatShading: true }), rocksA.length);
  rocksA.forEach(([x, z, s, v], i) => { mtx.compose(pos.set(x, s * 0.35, z), q.setFromEuler(new THREE.Euler(v * 3, v * 7, v * 2)), sc.set(s * 1.2, s * 0.8, s)); rockM.setMatrixAt(i, mtx); if (s > 1.1) solid(x - s * 0.8, 0, z - s * 0.7, x + s * 0.8, s * 1.0, z + s * 0.7, null); });
  rockM.castShadow = rockM.receiveShadow = true; scene.add(rockM);
  // arbustos
  const bushA = []; for (let i = 0; i < 500 && bushA.length < (LOW ? 40 : 80); i++) { const x = (DR() - 0.5) * (HALF * 2 - 4), z = (DR() - 0.5) * (HALF * 2 - 4); if (blocked(x, z, 1)) continue; bushA.push([x, z, 0.5 + DR() * 0.6, DR()]); }
  const bushM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), bushA.length * 2);
  bushA.forEach(([x, z, s, v], i) => { for (let k = 0; k < 2; k++) { mtx.compose(pos.set(x + k * 0.5 * s, s * (0.55 - k * 0.15), z + k * 0.3 * s), q.identity(), sc.set(s * (1 - k * 0.3), s * (0.8 - k * 0.2), s * (1 - k * 0.3))); bushM.setMatrixAt(i * 2 + k, mtx); bushM.setColorAt(i * 2 + k, col.setHex(v < 0.15 ? 0x9fd860 : v < 0.3 ? 0x2f8a40 : 0x48a84c)); } });
  bushM.castShadow = true; bushM.receiveShadow = true; scene.add(bushM);
  // pasto con viento
  const bladeTex = tex('blade', 128, (x, s) => { x.clearRect(0, 0, s, s); for (let i = 0; i < 9; i++) { const bx = 10 + i * 12, h = 70 + (i * 37) % 50; const g = x.createLinearGradient(0, s, 0, s - h); g.addColorStop(0, '#2f7a30'); g.addColorStop(1, '#9be070'); x.fillStyle = g; x.beginPath(); x.moveTo(bx - 4, s); x.quadraticCurveTo(bx + (i % 2 ? 6 : -6), s - h * 0.6, bx + (i % 3 - 1) * 8, s - h); x.lineTo(bx + 4, s); x.fill(); } });
  const tuftG = (() => { const a = new THREE.PlaneGeometry(1, 0.8); a.translate(0, 0.4, 0); const b = a.clone(); b.rotateY(Math.PI / 2); return mergeGeometries([a, b]); })();
  const grassMat = new THREE.MeshStandardMaterial({ map: bladeTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 });
  const windU = { value: 0 }; grassMat.onBeforeCompile = sh => { sh.uniforms.uT = windU; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float sw = sin(uT*1.7 + wp.x*0.21 + wp.z*0.17) * 0.12 * position.y; transformed.x += sw; transformed.z += sw * 0.6;'); };
  const tufts = []; const nT = LOW ? 1800 : 4200; for (let i = 0; i < nT * 3 && tufts.length < nT; i++) { const x = (DR() - 0.5) * (HALF * 2 - 2), z = (DR() - 0.5) * (HALF * 2 - 2); if (onPath(x, z)) continue; tufts.push([x, z, 0.5 + DR() * 0.45, DR()]); }
  const grassM = new THREE.InstancedMesh(tuftG, grassMat, tufts.length); tufts.forEach(([x, z, s, v], i) => { mtx.compose(pos.set(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v * 6.28), sc.set(s, s * (0.6 + v * 0.4), s)); grassM.setMatrixAt(i, mtx); grassM.setColorAt(i, col.setHSL(0.27 + v * 0.06, 0.55, 0.55 + v * 0.15)); });
  grassM.receiveShadow = true; scene.add(grassM); anim.push(t => { windU.value = t; });
  // faroles junto a los caminos
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.5, metalness: 0.7 }), bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd27a, emissiveIntensity: 2.5 });
  for (const [x, z] of [[4, -30], [-4, 30], [30, 4], [-30, -4], [4, 46], [-4, -46], [46, -4], [-46, 4], [22, 30], [-22, -30], [30, -22], [-30, 22]]) {
    const pole = new THREE.CylinderGeometry(0.08, 0.12, 4, 8); pole.translate(x, 2, z); pushDeco('lamp', lampMat, pole);
    const arm = new THREE.BoxGeometry(0.9, 0.08, 0.08); arm.translate(x + 0.4, 3.95, z); pushDeco('lamp', lampMat, arm);
    const cap = new THREE.ConeGeometry(0.28, 0.25, 10); cap.translate(x + 0.8, 3.95, z); pushDeco('lamp', lampMat, cap);
    const bulb = new THREE.SphereGeometry(0.14, 10, 8); bulb.translate(x + 0.8, 3.78, z); pushDeco('bulb', bulbMat, bulb);
    solid(x - 0.15, 0, z - 0.15, x + 0.15, 4, z + 0.15, null);
  }
  // cercas de madera en tramos del borde (con huecos: igual te pueden sacar volando)
  const fenceMat = wmat('fence', plankTex(), 0xd8b48a, 0.85);
  for (let i = -HALF + 4; i < HALF - 4; i += 5) for (const side of [0, 1, 2, 3]) {
    if (((i + side * 13) / 5 | 0) % 3 === 0) continue; const along = i, w = 4.4;
    const [x0, z0, x1, z1] = side === 0 ? [along, -HALF + 0.6, along + w, -HALF + 0.9] : side === 1 ? [along, HALF - 0.9, along + w, HALF - 0.6] : side === 2 ? [-HALF + 0.6, along, -HALF + 0.9, along + w] : [HALF - 0.9, along, HALF - 0.6, along + w];
    if (onPath((x0 + x1) / 2, (z0 + z1) / 2)) continue; let occ = false; query(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5, o => { if (o === ground) return; if (o.t === 'ramp' || (x1 + 0.5 > o.x0 && x0 - 0.5 < o.x1 && z1 + 0.5 > o.z0 && z0 - 0.5 < o.z1)) { occ = true; return false; } }); if (occ) continue;
    for (const yy of [0.35, 0.75]) { const g = new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0); g.translate((x0 + x1) / 2, yy, (z0 + z1) / 2); worldUV(g, 2); contactAO(g, 0, 1); pushDeco('fence', fenceMat, g); }
    for (const [px, pz] of [[x0, z0], [x1, z1]]) { const g = new THREE.BoxGeometry(0.16, 1, 0.16); g.translate(px, 0.5, pz); worldUV(g, 2); contactAO(g, 0, 1); pushDeco('fence', fenceMat, g); }
    solid(x0, 0, z0, x1, 0.95, z1, null);
  }
  // banderas en los fuertes
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 0.8, roughness: 0.3 });
  for (const [x, y, z, c] of flagSpots) {
    const pole = new THREE.CylinderGeometry(0.06, 0.06, 4, 8); pole.translate(x, y + 2, z); pushDeco('flagpole', poleMat, pole);
    const cg = new THREE.PlaneGeometry(2.2, 1.3, 12, 6); cg.translate(1.1, 0, 0); const cloth = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide })); cloth.position.set(x, y + 3.3, z); cloth.castShadow = true; scene.add(cloth);
    const base = cg.attributes.position.array.slice(); anim.push(t => { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.setZ(i, Math.sin(t * 5 + bx * 2.4 + x) * 0.18 * (bx / 2.2)); p.setY(i, base[i * 3 + 1] - (bx / 2.2) * 0.12); } p.needsUpdate = true; cg.computeVertexNormals(); });
  }

  // combinar geometría por material
  for (const [c, list] of geoByCol) { const m = new THREE.Mesh(mergeGeometries(list), (LOOK[c] || LOOK[C.white])()); m.castShadow = true; m.receiveShadow = true; scene.add(m); list.forEach(g => g.dispose()); }
  for (const { mat, list } of decoGeos.values()) { const m = new THREE.Mesh(mergeGeometries(list.map(g => { for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.color) { const cc = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); } return g.index ? g.toNonIndexed() : g; })), mat); if (mat === fenceMat || mat === lampMat || mat === poleMat) mat.vertexColors = true; m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  // islas flotantes a lo lejos
  const isleRock = new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.95, flatShading: true }), isleTrunk = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.9 }), isleLeaf = new THREE.MeshStandardMaterial({ color: 0x3f9a45, flatShading: true, roughness: 0.9 });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + DR() * 0.4, r = 150 + DR() * 90, s = 6 + DR() * 10, y = -20 + DR() * 40, g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.CylinderGeometry(s, s * 0.9, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x4f9e4a, roughness: 0.95 })); g.add(top);
    const bg = new THREE.ConeGeometry(s * 0.95, s * 1.7, 10, 5); { const p = bg.attributes.position; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); if (yy < s * 0.8) { const f = 0.8 + DR() * 0.4; p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); p.setY(k, yy + (DR() - 0.5) * s * 0.12); } } bg.computeVertexNormals(); }
    const bot = new THREE.Mesh(bg, isleRock); bot.rotation.x = Math.PI; bot.position.y = -s * 0.85 - 0.6; g.add(bot);
    for (let k = 0; k < 2; k++) { const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(s * (0.12 + DR() * 0.1), 0), isleRock); rk.position.set((DR() - 0.5) * s * 1.6, -s * (0.8 + DR() * 1.2), (DR() - 0.5) * s * 1.6); g.add(rk); }
    for (let k = 0; k < 3; k++) { const tx = (DR() - 0.5) * s, tz = (DR() - 0.5) * s, sc = 0.8 + DR(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.26 * sc, 2 * sc, 6), isleTrunk); tr.position.set(tx, 0.6 + sc, tz); g.add(tr); const t = new THREE.Mesh(leafG, isleLeaf); t.position.set(tx, 1.2 + 2.2 * sc, tz); t.scale.setScalar(sc * 1.1); g.add(t); }
    g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); const isla = compactar(g); isla.position.copy(g.position); deco.add(isla); const ph = DR() * 6; anim.push(t => { isla.position.y = y + Math.sin(t * 0.3 + ph) * 1.5; }); // cada isla, una sola malla
  }
  scene.add(deco);

  // ───── consultas físicas ─────
  function rampH(r, x, z) {
    let u; if (r.dir === 0) u = (x - r.x0) / (r.x1 - r.x0); else if (r.dir === 2) u = (r.x1 - x) / (r.x1 - r.x0); else if (r.dir === 1) u = (z - r.z0) / (r.z1 - r.z0); else u = (r.z1 - z) / (r.z1 - r.z0);
    return r.y0 + (r.y1 - r.y0) * Math.min(1, Math.max(0, u));
  }
  // superficie más alta bajo el cuerpo, que esté por debajo de "lim"
  function groundAt(x, z, rad, lim) {
    let best = -Infinity; const rr = rad * 0.75;
    query(x - rr, z - rr, x + rr, z + rr, o => {
      if (o.t === 'box') { if (x + rr > o.x0 && x - rr < o.x1 && z + rr > o.z0 && z - rr < o.z1 && o.y1 <= lim && o.y1 > best) best = o.y1; }
      else if (x >= o.x0 - 0.05 && x <= o.x1 + 0.05 && z >= o.z0 - 0.05 && z <= o.z1 + 0.05) { const h = rampH(o, x, z); if (h <= lim && h > best) best = h; }
    });
    return best;
  }
  // mueve un cuerpo { p (pies), v, r, h, ground } con colisiones
  function move(b, dt) {
    const r = b.r, prevY = b.p.y; b.hitWall = false;
    for (let ax = 0; ax < 2; ax++) {
      const k = ax === 0 ? 'x' : 'z', step = b.v[k] * dt; if (!step) continue;
      const before = b.p[k]; b.p[k] += step;
      query(b.p.x - r - 1, b.p.z - r - 1, b.p.x + r + 1, b.p.z + r + 1, o => {
        if (o.t !== 'box') return;
        if (o.y1 <= b.p.y + STEP || o.y0 >= b.p.y + b.h) return;
        if (b.p.x + r <= o.x0 || b.p.x - r >= o.x1 || b.p.z + r <= o.z0 || b.p.z - r >= o.z1) return;
        const lo = k === 'x' ? o.x0 : o.z0, hi = k === 'x' ? o.x1 : o.z1;
        if (before <= (lo + hi) / 2) b.p[k] = lo - r - 0.001; else b.p[k] = hi + r + 0.001;
        b.v[k] = 0; b.hitWall = true;
      });
    }
    b.p.y += b.v.y * dt;
    const lim = Math.max(prevY, b.p.y) + (b.ground ? STEP : 0.08);
    const gy = groundAt(b.p.x, b.p.z, r, lim);
    if (b.v.y <= 0 && b.p.y <= gy) { b.p.y = gy; b.v.y = 0; b.ground = true; }
    else if (b.ground && b.v.y <= 0 && gy > -Infinity && b.p.y - gy < 0.45) { b.p.y = gy; b.v.y = 0; b.ground = true; }
    else b.ground = false;
    if (b.v.y > 0) {
      query(b.p.x - r, b.p.z - r, b.p.x + r, b.p.z + r, o => {
        if (o.t !== 'box') return; if (b.p.x + r <= o.x0 || b.p.x - r >= o.x1 || b.p.z + r <= o.z0 || b.p.z - r >= o.z1) return;
        if (o.y0 >= prevY + b.h - 0.05 && o.y0 < b.p.y + b.h) { b.p.y = o.y0 - b.h; b.v.y = 0; }
      });
    }
  }
  // raycast contra el mundo y las construcciones: devuelve { t, n, kind, ref }
  const tmpN = [0, 0, 0];
  function ray(o, d, maxT) {
    let best = maxT, hit = null;
    const ex = o.x + d.x * maxT, ez = o.z + d.z * maxT;
    query(Math.min(o.x, ex) - 0.1, Math.min(o.z, ez) - 0.1, Math.max(o.x, ex) + 0.1, Math.max(o.z, ez) + 0.1, ob => {
      if (ob.t === 'box') {
        let t0 = 0, t1 = best, nAx = -1, nS = 0;
        for (let a = 0; a < 3; a++) {
          const oo = a === 0 ? o.x : a === 1 ? o.y : o.z, dd = a === 0 ? d.x : a === 1 ? d.y : d.z, lo = a === 0 ? ob.x0 : a === 1 ? ob.y0 : ob.z0, hi = a === 0 ? ob.x1 : a === 1 ? ob.y1 : ob.z1;
          if (Math.abs(dd) < 1e-9) { if (oo < lo || oo > hi) return; continue; }
          let ta = (lo - oo) / dd, tb = (hi - oo) / dd, s = -1; if (ta > tb) { const tt = ta; ta = tb; tb = tt; s = 1; }
          if (ta > t0) { t0 = ta; nAx = a; nS = s; } if (tb < t1) t1 = tb; if (t0 > t1) return;
        }
        if (t0 < best && t0 >= 0) { best = t0; hit = ob; tmpN[0] = tmpN[1] = tmpN[2] = 0; if (nAx >= 0) tmpN[nAx] = nS; else tmpN[1] = 1; }
      } else {
        // rampa: plano y = y0 + k·u(x,z)
        const along = ob.dir % 2 === 0 ? ob.x1 - ob.x0 : ob.z1 - ob.z0, k = (ob.y1 - ob.y0) / along;
        let fo, fd; // f(p) = p.y − y0 − k·u
        if (ob.dir === 0) { fo = o.y - ob.y0 - k * (o.x - ob.x0); fd = d.y - k * d.x; }
        else if (ob.dir === 2) { fo = o.y - ob.y0 - k * (ob.x1 - o.x); fd = d.y + k * d.x; }
        else if (ob.dir === 1) { fo = o.y - ob.y0 - k * (o.z - ob.z0); fd = d.y - k * d.z; }
        else { fo = o.y - ob.y0 - k * (ob.z1 - o.z); fd = d.y + k * d.z; }
        if (Math.abs(fd) < 1e-9) return; const t = -fo / fd; if (t < 0 || t >= best) return;
        const px = o.x + d.x * t, pz = o.z + d.z * t; if (px < ob.x0 || px > ob.x1 || pz < ob.z0 || pz > ob.z1) return;
        best = t; hit = ob; const ln = Math.hypot(1, k); tmpN[1] = 1 / ln; tmpN[0] = ob.dir === 0 ? -k / ln : ob.dir === 2 ? k / ln : 0; tmpN[2] = ob.dir === 1 ? -k / ln : ob.dir === 3 ? k / ln : 0;
      }
    });
    if (!hit) return null;
    return { t: best, n: [tmpN[0], tmpN[1], tmpN[2]], kind: hit.b ? 'build' : 'world', ref: hit.b };
  }
  const losO = new THREE.Vector3(), losD = new THREE.Vector3();
  function lineOfSight(a, b) { losD.subVectors(b, a); const L = losD.length(); if (L < 0.01) return true; losD.multiplyScalar(1 / L); losO.copy(a); return !ray(losO, losD, L - 0.05); }

  // ───── construcción (paredes, rampas y pisos de 4 m) ─────
  const builds = new Map();
  const woodMat = new THREE.MeshStandardMaterial({ map: plankTex(), color: 0xf0cfa4, roughness: 0.8 }), woodMat2 = new THREE.MeshStandardMaterial({ map: plankTex(), color: 0xd8b285, roughness: 0.8 });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x55b4ff, transparent: true, opacity: 0.35, depthWrite: false });
  const BHP = { wall: 150, ramp: 140, floor: 140 };
  function pieceGeom(p) {
    const x = p.cx * CELL, z = p.cz * CELL, y = p.l * CELL;
    if (p.ty === 'floor') return { box: [x, y - 0.25, z, x + CELL, y, z + CELL] };
    if (p.ty === 'wall') { const t = 0.3; if (p.rot === 0) return { box: [x + CELL - t, y, z, x + CELL, y + CELL, z + CELL] }; if (p.rot === 2) return { box: [x, y, z, x + t, y + CELL, z + CELL] }; if (p.rot === 1) return { box: [x, y, z + CELL - t, x + CELL, y + CELL, z + CELL] }; return { box: [x, y, z, x + CELL, y + CELL, z + t] }; }
    return { ramp: [x, z, x + CELL, z + CELL, y, y + CELL, p.rot] };
  }
  function pieceMesh(p, m) {
    const g = pieceGeom(p);
    if (g.box) { const [x0, y0, z0, x1, y1, z1] = g.box; const ms = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); ms.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return ms; }
    const [x0, z0, x1, z1, y0, y1, dir] = g.ramp; return new THREE.Mesh(rampGeo({ x0, z0, x1, z1, y0, y1, dir }, 0.3), m);
  }
  const bkey = p => p.ty + ':' + p.cx + ':' + p.cz + ':' + p.l + ':' + (p.ty === 'floor' ? 0 : p.rot);
  function addBuild(p) {
    if (builds.has(p.id)) return false; for (const q of builds.values()) if (q.key === bkey(p)) return false;
    const g = pieceGeom(p), rec = { id: p.id, ty: p.ty, cx: p.cx, cz: p.cz, l: p.l, rot: p.rot, hp: BHP[p.ty], max: BHP[p.ty], key: bkey(p), col: null, mesh: null, by: p.by };
    rec.col = g.box ? { t: 'box', x0: g.box[0], y0: g.box[1], z0: g.box[2], x1: g.box[3], y1: g.box[4], z1: g.box[5], b: p.id } : { t: 'ramp', x0: g.ramp[0], z0: g.ramp[1], x1: g.ramp[2], z1: g.ramp[3], y0: g.ramp[4], y1: g.ramp[5], dir: g.ramp[6], b: p.id };
    gAdd(rec.col); rec.mesh = pieceMesh(p, (p.cx + p.cz + p.l) % 2 ? woodMat : woodMat2); rec.mesh.castShadow = true; rec.mesh.receiveShadow = true; rec.mesh.scale.setScalar(0.2); rec.grow = 0; scene.add(rec.mesh);
    builds.set(p.id, rec); return true;
  }
  function removeBuild(id) { const r = builds.get(id); if (!r) return; gDel(r.col); scene.remove(r.mesh); r.mesh.geometry.dispose(); builds.delete(id); }
  function damageBuild(id, dmg) { const r = builds.get(id); if (!r) return false; r.hp -= dmg; r.flash = 0.12; if (r.hp <= 0) { removeBuild(id); return true; } return false; }
  function clearBuilds() { for (const id of [...builds.keys()]) removeBuild(id); }
  function tickBuilds(dt) { for (const r of builds.values()) { if (r.grow < 1) { r.grow = Math.min(1, r.grow + dt * 6); const s = 0.2 + 0.8 * r.grow; r.mesh.scale.setScalar(s); if (r.col.t === 'box') r.mesh.position.set((r.col.x0 + r.col.x1) / 2, r.col.y0 + (r.col.y1 - r.col.y0) * s / 2, (r.col.z0 + r.col.z1) / 2); } if (r.flash > 0) { r.flash -= dt; r.mesh.material = r.flash > 0 ? ghostMat : ((r.cx + r.cz + r.l) % 2 ? woodMat : woodMat2); } } }
  // pieza que se colocaría según la posición y hacia dónde miras
  function planBuild(ty, pos, yaw, pitch) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw); let rot; if (Math.abs(fx) > Math.abs(fz)) rot = fx > 0 ? 0 : 2; else rot = fz > 0 ? 1 : 3;
    let cx = Math.floor(pos.x / CELL), cz = Math.floor(pos.z / CELL);
    let l = Math.max(0, Math.round((pos.y + 0.3) / CELL - 0.25)); if (pitch > 0.75) l++;
    if (ty !== 'wall') { if (rot === 0) cx++; else if (rot === 2) cx--; else if (rot === 1) cz++; else cz--; }
    if (Math.abs(cx * CELL + 2) > HALF + 30 || Math.abs(cz * CELL + 2) > HALF + 30 || l > 12) return null;
    return { ty, cx, cz, l, rot };
  }
  let ghost = null, ghostKey = '';
  function showGhost(p) {
    const k = p ? bkey(p) : ''; if (k === ghostKey) return; ghostKey = k;
    if (ghost) { scene.remove(ghost); ghost.geometry.dispose(); ghost = null; } if (!p) return;
    ghost = pieceMesh(p, ghostMat); scene.add(ghost);
  }
  function pieceTaken(p) { const k = bkey(p); for (const q of builds.values()) if (q.key === k) return true; return false; }

  return { HALF, CELL, boxes, ramps, pads, chests, groundAt, move, ray, lineOfSight, builds, addBuild, removeBuild, damageBuild, clearBuilds, tickBuilds, planBuild, showGhost, pieceTaken, rampH, onPath, update: t => { for (const f of anim) f(t); } };
}
