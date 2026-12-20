// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — mapa "Isla del Caos", colisiones, raycast y construcción
// ═══════════════════════════════════════════════════════════════════════
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HALF = 72;            // la isla mide 144 × 144 m
export const CELL = 4;             // celda de construcción (estilo Fortnite)
const STEP = 0.55;                 // escalón que se sube caminando
const GRID = 8;                    // celda de la grilla espacial

export function crearMundo(THREE, scene) {
  const boxes = [], ramps = [], pads = [], chests = [], deco = new THREE.Group();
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

  // ───── geometría estática combinada por color (pocas llamadas de dibujo) ─────
  const geoByCol = new Map();
  function pushGeo(col, geo) { let a = geoByCol.get(col); if (!a) geoByCol.set(col, a = []); a.push(geo); }
  function solid(x0, y0, z0, x1, y1, z1, col, opt) {
    const b = { t: 'box', x0: Math.min(x0, x1), y0: Math.min(y0, y1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1: Math.max(y0, y1), z1: Math.max(z0, z1), b: null };
    boxes.push(b); gAdd(b);
    if (col != null) { const g = new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0); g.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); pushGeo(col, g); }
    return b;
  }
  // rampa: dir 0 sube hacia +x · 1 hacia +z · 2 hacia −x · 3 hacia −z
  function ramp(x0, z0, x1, z1, y0, y1, dir, col) {
    const r = { t: 'ramp', x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y0, y1, dir, b: null };
    ramps.push(r); gAdd(r);
    if (col != null) pushGeo(col, rampGeo(r, 0.35));
    return r;
  }
  function rampGeo(r, th) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, along = (r.dir % 2 === 0) ? w : d, rise = r.y1 - r.y0, L = Math.hypot(along, rise);
    const g = new THREE.BoxGeometry(r.dir % 2 === 0 ? L : w, th, r.dir % 2 === 0 ? d : L);
    const ang = Math.atan2(rise, along), m = new THREE.Matrix4();
    if (r.dir === 0) m.makeRotationZ(ang); else if (r.dir === 2) m.makeRotationZ(-ang); else if (r.dir === 1) m.makeRotationX(-ang); else m.makeRotationX(ang);
    g.applyMatrix4(m); g.translate((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2 - th / 2, (r.z0 + r.z1) / 2); return g;
  }

  // ───── el mapa ─────
  const C = { grass: 0x5fcf6a, grass2: 0x4cb85a, rock: 0x8d8478, wood: 0xb9824a, metal: 0x6f7c8c, red: 0xe05252, blue: 0x4f8fe6, yellow: 0xf2c14e, purple: 0x9a6bff, white: 0xeef1f5, dark: 0x3c4450 };
  // suelo de la isla (con textura de cuadrícula aparte)
  const ground = { t: 'box', x0: -HALF, y0: -6, z0: -HALF, x1: HALF, y1: 0, z1: HALF, b: null }; boxes.push(ground); gAdd(ground);
  const gcv = document.createElement('canvas'); gcv.width = gcv.height = 256; const gx = gcv.getContext('2d');
  gx.fillStyle = '#5fcf6a'; gx.fillRect(0, 0, 256, 256); gx.fillStyle = '#56c262'; gx.fillRect(0, 0, 128, 128); gx.fillRect(128, 128, 128, 128);
  gx.strokeStyle = 'rgba(255,255,255,.18)'; gx.lineWidth = 3; gx.strokeRect(0, 0, 256, 256);
  const gtex = new THREE.CanvasTexture(gcv); gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(HALF * 2 / 8, HALF * 2 / 8); gtex.colorSpace = THREE.SRGBColorSpace;
  const gm = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2, 6, HALF * 2), [new THREE.MeshLambertMaterial({ color: 0x7a6a55 }), new THREE.MeshLambertMaterial({ color: 0x7a6a55 }), new THREE.MeshLambertMaterial({ map: gtex }), new THREE.MeshLambertMaterial({ color: 0x5a4a38 }), new THREE.MeshLambertMaterial({ color: 0x7a6a55 }), new THREE.MeshLambertMaterial({ color: 0x7a6a55 })]);
  gm.position.y = -3; scene.add(gm);
  // roca colgante bajo la isla
  const under = new THREE.Mesh(new THREE.ConeGeometry(HALF * 1.05, 40, 7), new THREE.MeshLambertMaterial({ color: 0x6b5a46 })); under.rotation.x = Math.PI; under.position.y = -26; under.rotation.y = 0.3; deco.add(under);

  // TORRE DEL ADMIN (centro): plataforma a y=5 + cima a y=10
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solid(sx * 8.2 - 0.8, 0, sz * 8.2 - 0.8, sx * 8.2 + 0.8, 4.4, sz * 8.2 + 0.8, C.dark);
  solid(-9, 4.4, -9, 9, 5, 9, C.purple);
  ramp(-2.6, -21, 2.6, -9, 0, 5, 1, C.wood); ramp(-2.6, 9, 2.6, 21, 0, 5, 3, C.wood);
  // muritos del borde (cobertura) con huecos para las rampas y puentes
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
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = sx * 48, cz = sz * 48, x0 = cx - 7, x1 = cx + 7, z0 = cz - 7, z1 = cz + 7;
    for (const [px, pz] of [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]) solid(px - 0.8, 0, pz - 0.8, px + 0.8, 3.5, pz + 0.8, C.dark);
    solid(x0, 3.5, z0, x1, 4, z1, sx * sz > 0 ? C.red : C.yellow);
    // muros con hueco del lado de la rampa
    const wc = C.white;
    if (sx > 0) { solid(x1 - 0.4, 4, z0, x1, 5.4, z1, wc); solid(x0, 4, z0, x0 + 0.4, 5.4, cz - 3, wc); solid(x0, 4, cz + 3, x0 + 0.4, 5.4, z1, wc); }
    else { solid(x0, 4, z0, x0 + 0.4, 5.4, z1, wc); solid(x1 - 0.4, 4, z0, x1, 5.4, cz - 3, wc); solid(x1 - 0.4, 4, cz + 3, x1, 5.4, z1, wc); }
    solid(x0, 4, sz > 0 ? z1 - 0.4 : z0, x1, 5.4, sz > 0 ? z1 : z0 + 0.4, wc);
    if (sx > 0) ramp(x0 - 11, cz - 2.6, x0, cz + 2.6, 0, 4, 0, C.wood); else ramp(x1, cz - 2.6, x1 + 11, cz + 2.6, 0, 4, 2, C.wood);
    chests.push({ x: cx + sx * 3, y: 4, z: cz + sz * 3 }); chests.push({ x: cx, y: 0, z: cz });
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
  const crateCols = [C.wood, C.red, C.blue, C.yellow, C.metal];
  for (let i = 0, n = 0; i < 200 && n < 12; i++) {
    const x = 6 + rnd() * (HALF - 12), z = 6 + rnd() * (HALF - 12); if (busy(x, z)) continue; n++;
    const w = 1.6 + rnd() * 1.6, d = 1.6 + rnd() * 1.6, h = 1.2 + rnd() * 1.6, col = crateCols[Math.floor(rnd() * crateCols.length)];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) solid(sx * x - w / 2, 0, sz * z - d / 2, sx * x + w / 2, h, sz * z + d / 2, col);
  }
  // PLATAFORMAS DE SALTO (te lanzan al cielo con planeador)
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pads.push({ x: sx * 24, z: sz * 24, y: 0 });

  // combinar geometría por color
  for (const [col, list] of geoByCol) { const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshLambertMaterial({ color: col })); scene.add(m); list.forEach(g => g.dispose()); }
  // decoración: rocas flotantes alrededor y nubes
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2 + rnd() * 0.2, r = HALF * 1.35 + rnd() * 40, s = 2 + rnd() * 6;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), new THREE.MeshLambertMaterial({ color: rnd() < 0.5 ? 0x8d8478 : 0x6b5a46 }));
    m.position.set(Math.cos(a) * r, -10 + rnd() * 30, Math.sin(a) * r); m.rotation.set(rnd() * 3, rnd() * 3, 0); deco.add(m);
    if (rnd() < 0.5) { const t = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, 0.6, s * 1.6), new THREE.MeshLambertMaterial({ color: 0x5fcf6a })); t.position.copy(m.position); t.position.y += s * 0.8; deco.add(t); }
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
  const woodMat = new THREE.MeshLambertMaterial({ color: 0xc48a4a }), woodMat2 = new THREE.MeshLambertMaterial({ color: 0xa8743c });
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
    gAdd(rec.col); rec.mesh = pieceMesh(p, (p.cx + p.cz + p.l) % 2 ? woodMat : woodMat2); rec.mesh.scale.setScalar(0.2); rec.grow = 0; scene.add(rec.mesh);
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

  return { HALF, CELL, boxes, ramps, pads, chests, groundAt, move, ray, lineOfSight, builds, addBuild, removeBuild, damageBuild, clearBuilds, tickBuilds, planBuild, showGhost, pieceTaken, rampH };
}
