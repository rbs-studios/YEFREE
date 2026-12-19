// YEFREE · Mundo 3D — motor y juegos (Three.js)
// Cada juego: create(env) -> { scene, camera, update(dt), dispose() }
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
export const rng = seed => { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

let _grad;
export const grad = () => _grad || (_grad = (() => { const t = new THREE.DataTexture(new Uint8Array([85, 160, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })());
export const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad() });
const lineMat = new THREE.LineBasicMaterial({ color: 0x0b1530 });

export function label(text, o = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = o.bg || 'rgba(8,20,50,.78)'; x.beginPath(); x.roundRect(4, 4, 504, 120, 28); x.fill();
  x.strokeStyle = o.border || '#ffd400'; x.lineWidth = 6; x.stroke();
  x.fillStyle = o.fg || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lines = String(text).split('\n'); x.font = '800 ' + (lines.length > 1 ? 44 : 58) + 'px system-ui,sans-serif';
  lines.forEach((l, i) => x.fillText(l, 256, 64 + (i - (lines.length - 1) / 2) * 52));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); const w = o.w || 6; s.scale.set(w, w / 4, 1); s.userData.canvas = c; return s;
}
function relabel(s, text, o) { const n = label(text, o); s.material.map.dispose(); s.material.map = n.material.map; s.material.needsUpdate = true; }

// ───────────────────────── Mundo base ─────────────────────────
class World {
  constructor(env, o = {}) {
    this.env = env; this.scene = new THREE.Scene(); const sky = new THREE.Color(o.sky || 0x8fd3ff);
    this.scene.background = sky; this.scene.fog = new THREE.Fog(sky, o.fogNear || 45, o.fogFar || 150);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a90b0, 0.95));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(30, 50, 20); this.scene.add(sun);
    this.solids = []; this.t = 0; this.killY = -50;
  }
  box(cx, cy, cz, w, h, d, color, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || toon(color)); m.position.set(cx, cy, cz);
    if (!o.noEdge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lineMat));
    this.scene.add(m);
    const s = { mesh: m, w, h, d, solid: o.solid !== false, dx: 0, dz: 0, on: true, tag: o.tag || '' }; this.sync(s); if (s.solid) this.solids.push(s); return s;
  }
  sync(s) { const p = s.mesh.position; s.x0 = p.x - s.w / 2; s.x1 = p.x + s.w / 2; s.y0 = p.y - s.h / 2; s.y1 = p.y + s.h / 2; s.z0 = p.z - s.d / 2; s.z1 = p.z + s.d / 2; }
  plat(x, ytop, z, w, d, color, h = 1, o) { return this.box(x, ytop - h / 2, z, w, h, d, color, o); }
  groundBelow(x, z, y) { let best = null; for (const s of this.solids) { if (!s.on) continue; if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.y1 <= y + 0.3 && (best === null || s.y1 > best)) best = s.y1; } return best; }
  dispose() { this.scene.traverse(o => { if (o.userData.shared) return; if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); } }); }
}

// ───────────────────────── Personaje ─────────────────────────
class Hero {
  constructor(env, world, spawn, yaw = 0) {
    this.env = env; this.w = world; this.p = spawn.clone(); this.v = new THREE.Vector3(); this.r = 0.38; this.h = 1.7;
    this.spawn = spawn.clone(); this.ground = null; this.coyote = 0; this.buf = 0; this.face = 0; this.walk = 0;
    this.speed = 7.6; this.jump = 11.2; this.grav = 32; this.yaw = yaw; this.pitch = 0.38; this.dist = 8; this.inv = 0; this.locked = false;
    this.mesh = env.makeRobot(); this.mesh.scale.setScalar(1.7); world.scene.add(this.mesh);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; world.scene.add(this.shadow); this.cam = new THREE.Vector3().copy(spawn);
    this.placeCamera(1);
  }
  respawn(pos) { this.p.copy(pos || this.spawn); this.v.set(0, 0, 0); this.ground = null; this.cam.copy(this.p); }
  ov(s) { const p = this.p, r = this.r; return s.on && p.x + r > s.x0 && p.x - r < s.x1 && p.z + r > s.z0 && p.z - r < s.z1 && p.y + this.h > s.y0 && p.y < s.y1; }
  axis(ax, d) {
    if (!d) return; this.p[ax] += d;
    for (const s of this.w.solids) {
      if (!this.ov(s)) continue;
      if (s.y1 - this.p.y <= 0.42 && this.v.y <= 0.01) { this.p.y = s.y1; continue; }
      const lo = ax === 'x' ? s.x0 : s.z0, hi = ax === 'x' ? s.x1 : s.z1;
      this.p[ax] = d > 0 ? lo - this.r - 0.001 : hi + this.r + 0.001; this.v[ax] = 0;
    }
  }
  update(dt) {
    const E = this.env, I = E.input, W = this.w;
    this.yaw -= I.look.x * 0.0055; this.pitch = clamp(this.pitch + I.look.y * 0.005, -0.05, 1.25); this.dist = clamp(this.dist + I.zoom * 0.01, 3.5, 15); I.look.x = I.look.y = 0; I.zoom = 0;
    let mx = this.locked ? 0 : I.move.x, mz = this.locked ? 0 : I.move.y; const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), tx = (mx * cy - mz * sy) * this.speed, tz = (-mx * sy - mz * cy) * this.speed;
    const a = (this.ground ? 75 : 38) * dt; this.v.x = approach(this.v.x, tx, a); this.v.z = approach(this.v.z, tz, a);
    if (I.jumpHit) { this.buf = 0.14; I.jumpHit = false; } this.buf -= dt; this.coyote = this.ground ? 0.1 : this.coyote - dt;
    if (this.buf > 0 && this.coyote > 0 && !this.locked) { this.v.y = this.jump; this.buf = 0; this.coyote = 0; this.ground = null; E.sfx('jump'); }
    this.v.y = Math.max(this.v.y - this.grav * dt, -46);
    if (this.ground) { this.p.x += this.ground.dx; this.p.z += this.ground.dz; }
    this.axis('x', this.v.x * dt); this.axis('z', this.v.z * dt);
    this.p.y += this.v.y * dt; this.ground = null;
    for (const s of W.solids) { if (!this.ov(s)) continue; if (this.v.y <= 0) { this.p.y = s.y1; this.v.y = 0; this.ground = s; } else { this.p.y = s.y0 - this.h - 0.001; this.v.y = 0; } }
    if (this.inv > 0) this.inv -= dt;
    // visual
    const sp = Math.hypot(this.v.x, this.v.z);
    if (sp > 0.6) { const ta = Math.atan2(this.v.x, this.v.z); let d = ta - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * Math.min(1, dt * 14); }
    this.walk += dt * (sp * 1.5 + 0.1); const k = clamp(sp / this.speed, 0, 1) * (this.ground ? 1 : 0.35), L = this.mesh.userData.limbs, sw = Math.sin(this.walk);
    if (L) { L.legL.rotation.x = sw * 0.75 * k; L.legR.rotation.x = -sw * 0.75 * k; L.armL.rotation.x = -sw * 0.7 * k; L.armR.rotation.x = sw * 0.7 * k; if (!this.ground) { L.armL.rotation.x = L.armR.rotation.x = -2.4 * clamp(this.v.y / 11, -0.2, 1); L.armL.rotation.z = -0.5; L.armR.rotation.z = 0.5; } else { L.armL.rotation.z = L.armR.rotation.z = 0; } }
    this.mesh.position.set(this.p.x, this.p.y + Math.abs(sw) * 0.05 * k, this.p.z); this.mesh.rotation.y = this.face; this.mesh.visible = this.inv <= 0 || Math.floor(this.inv * 14) % 2 === 0;
    const gy = W.groundBelow(this.p.x, this.p.z, this.p.y + 0.2);
    if (gy !== null) { this.shadow.visible = true; this.shadow.position.set(this.p.x, gy + 0.03, this.p.z); const s = clamp(1.1 - (this.p.y - gy) * 0.05, 0.4, 1.1); this.shadow.scale.setScalar(s); this.shadow.material.opacity = 0.38 * s; } else this.shadow.visible = false;
    this.placeCamera(Math.min(1, dt * 9));
  }
  placeCamera(k) {
    this.cam.lerp(new THREE.Vector3(this.p.x, this.p.y + 1.35, this.p.z), k);
    const c = this.w.camera, cp = Math.cos(this.pitch);
    c.position.set(this.cam.x + Math.sin(this.yaw) * cp * this.dist, this.cam.y + Math.sin(this.pitch) * this.dist, this.cam.z + Math.cos(this.yaw) * cp * this.dist);
    c.lookAt(this.cam);
  }
}

const colors = [0xff5a5a, 0xffa63d, 0xffe03d, 0x5be07a, 0x3dc7ff, 0x7a6bff, 0xff6bd6];
function lavaMesh(scene) { const m = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshBasicMaterial({ color: 0xff5a1f })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; }
function flag(W, x, y, z, color) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 8), toon(0xffffff)); pole.position.set(x, y + 1.5, z); W.scene.add(pole); const f = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.05), toon(color)); f.position.set(x + 0.7, y + 2.5, z); W.scene.add(f); return f; }
const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ───────────────────────── 1) OBBY ─────────────────────────
function obby(env) {
  const seed = clamp(Math.floor(env.seed || 1), 1, 999999), R = rng(seed * 7919 + 13), rr = (a, b) => a + R() * (b - a);
  const W = new World(env, { sky: 0x7fd0ff, fogNear: 60, fogFar: 200 });
  const STAGES = 30; let x = 0, y = 0, zf = 5; // zf = borde delantero de la última plataforma
  W.plat(0, 0, 0, 10, 10, 0x66d9a0, 1);
  const movers = [], tiles = [], spinners = [], cps = [{ x: 0, y: 0.1, z: 0, f: null }]; let cp = 0, deaths = 0, t = 0, done = false, stageNow = 0;
  const lava = lavaMesh(W.scene); const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, 0), Math.PI);
  const spawnLabel = label('NIVEL #' + seed + '\n¡Llega a la meta!', { w: 5 }); spawnLabel.position.set(0, 5, 3.5); W.scene.add(spawnLabel);
  for (let st = 1; st <= STAGES; st++) {
    const dif = st / STAGES, col = colors[st % 7];
    if (st % 5 === 0) { // checkpoint
      const z = zf + 1.8 + 3; W.plat(x, y, z, 7, 6, 0xffffff, 1); cps.push({ x, y: y + 0.1, z, f: flag(W, x - 2.6, y, z - 2, col), st }); zf = z + 3; continue;
    }
    const types = ['jumps', 'jumps', 'stairs', 'beam', 'moving', 'tiles', 'spinner']; const ty = types[Math.floor(R() * types.length)];
    if (ty === 'jumps') { const n = 3 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const g = 2 + R() * (1.1 + dif * 0.7), s = 3.4 - dif * 1.1, z = zf + g + s / 2, dy = rr(-0.5, 0.6); x = clamp(x + rr(-2.6, 2.6), -14, 14); y += dy; W.plat(x, y, z, s, s, col, 1); zf = z + s / 2; } }
    else if (ty === 'stairs') { const n = 4 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const z = zf + 0.7 + 1.2; y += 0.9; W.plat(x, y, z, 3.4, 2.4, colors[(st + i) % 7], 1); zf = z + 1.2; } }
    else if (ty === 'beam') { const len = 10 + R() * 8, z = zf + 1.6 + len / 2; W.plat(x, y, zf + 1, 4, 2, col, 1); W.plat(x, y, z, 1.2 - dif * 0.3, len, colors[(st + 2) % 7], 0.6); zf = z + len / 2; }
    else if (ty === 'moving') { const n = 2 + Math.floor(R() * 2); for (let i = 0; i < n; i++) { const z = zf + 1.4 + 1.5, s = 3.2, amp = 3 + R() * 2, sp = 0.7 + R() * 0.7 + dif * 0.5, ph = R() * 6.28, b = x; const p = W.plat(x, y, z, s, s, col, 0.8); p.mesh.userData.mv = true; movers.push(dt => { const nx = b + amp * Math.sin(t * sp + ph); p.dx = nx - p.mesh.position.x; p.mesh.position.x = nx; W.sync(p); }); zf = z + s / 2; W.plat(x, y, zf + 1.6, 5, 3, 0xffffff, 0.8); zf += 3.2; } }
    else if (ty === 'tiles') { const rows = 4 + Math.floor(R() * 3); for (let i = 0; i < rows; i++) { const z = zf + 0.5 + 1.2; const cnt = 3; for (let j = 0; j < cnt; j++) { const p = W.plat(x + (j - 1) * 2.5, y, z, 2.2, 2.2, colors[(st + j) % 7], 0.6); p.fall = 0; tiles.push(p); } zf = z + 1.1; } W.plat(x, y, zf + 1.6, 5, 3, 0xffffff, 0.8); zf += 3.2; }
    else { // spinner
      const s = 9, z = zf + 1.5 + s / 2; W.plat(x, y, z, s, s, col, 1); const bar = new THREE.Mesh(new THREE.BoxGeometry(8, 0.8, 0.6), toon(0xff3d3d)); bar.position.set(x, y + 0.6, z); bar.add(new THREE.LineSegments(new THREE.EdgesGeometry(bar.geometry), lineMat)); W.scene.add(bar);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 12), toon(0x333a55)); post.position.set(x, y + 0.6, z); W.scene.add(post); spinners.push({ x, y, z, bar, sp: (R() < 0.5 ? -1 : 1) * (1.2 + dif * 1.3 + R() * 0.5), a: R() * 6 }); zf = z + s / 2;
    }
  }
  const zEnd = zf + 4.5; W.plat(x, y, zEnd, 11, 9, 0xffd400, 1); const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), toon(0xffe060)); trophy.position.set(x, y + 2.4, zEnd); W.scene.add(trophy);
  const fl = label('¡META!', { w: 6, border: '#ffd400' }); fl.position.set(x, y + 5, zEnd); W.scene.add(fl);
  const best = () => { try { return Number(localStorage.getItem('m3d_best_obby_' + seed)) || 0; } catch (e) { return 0; } };
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; if (!done) t += dt; movers.forEach(f => f(dt)); trophy.rotation.y += dt * 2;
      tiles.forEach(p => { if (p.fall > 0) { p.fall -= dt; if (p.fall <= 0) { p.on = false; p.mesh.visible = false; p.back = 3.2; } } else if (p.back > 0) { p.back -= dt; if (p.back <= 0) { p.on = true; p.mesh.visible = true; p.back = 0; p.touched = false; } } else if (!p.touched && hero.ground === p) { p.touched = true; p.fall = 0.55; env.sfx('tick'); } });
      spinners.forEach(s => { s.a += s.sp * dt; s.bar.rotation.y = s.a; });
      hero.update(dt);
      for (const s of spinners) { const dx = hero.p.x - s.x, dz = hero.p.z - s.z; if (Math.abs(dx) < 6 && Math.abs(dz) < 6 && hero.p.y < s.y + 1.2 && hero.p.y + hero.h > s.y + 0.2) { const c = Math.cos(s.a), sn = Math.sin(s.a), lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.abs(lx) < 4.2 && Math.abs(lz) < 0.65) { die(); break; } } }
      cps.forEach((c, i) => { if (i > cp && Math.abs(hero.p.x - c.x) < 3.4 && Math.abs(hero.p.z - c.z) < 3 && Math.abs(hero.p.y - c.y) < 2.5) { cp = i; env.sfx('coin'); env.toast('🚩 ¡Checkpoint! (' + c.st + '/' + STAGES + ')'); if (c.f) c.f.material.color.set(0x2cff7a); } });
      if (hero.p.y < cps[cp].y - 14) die();
      if (!done && Math.abs(hero.p.x - x) < 5 && Math.abs(hero.p.z - zEnd) < 4.2 && Math.abs(hero.p.y - y) < 2.5) win();
      stageNow = Math.max(0, Math.min(STAGES, Math.round((hero.p.z / Math.max(1, zEnd)) * STAGES)));
      lava.position.set(hero.p.x, cps[cp].y - 13 + Math.sin(W.t * 2) * 0.2, hero.p.z); lava.material.color.setHSL(0.04 + Math.sin(W.t * 3) * 0.01, 1, 0.5 + Math.sin(W.t * 4) * 0.06);
      const b = best(); env.hud('🏁 Etapa <b>' + stageNow + '/' + STAGES + '</b> · ⏱ <b>' + fmt(t) + '</b> · 💀 ' + deaths + ' · Nivel <b>#' + seed + '</b>' + (b ? ' · 🏆 ' + fmt(b) : ''));
    },
    dispose() { W.dispose(); }
  };
  function die() { deaths++; env.sfx('hurt'); const c = cps[cp]; hero.respawn(new THREE.Vector3(c.x, c.y + 0.3, c.z)); hero.inv = 1; tiles.forEach(p => { p.on = true; p.mesh.visible = true; p.fall = 0; p.back = 0; p.touched = false; }); }
  function win() {
    done = true; hero.locked = true; env.sfx('win'); let key = 'm3d_obby_done'; let doneSet = []; try { doneSet = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { }
    const first = !doneSet.includes(seed); if (first) { doneSet.push(seed); try { localStorage.setItem(key, JSON.stringify(doneSet.slice(-500))); } catch (e) { } }
    const got = env.reward(first ? 50 : 10); const b = best(); const rec = !b || t < b; if (rec) try { localStorage.setItem('m3d_best_obby_' + seed, String(t)); } catch (e) { }
    env.end({ title: '🏆 ¡Nivel #' + seed + ' completado!', text: 'Tiempo ' + fmt(t) + (rec ? ' · ¡nuevo récord!' : '') + ' · ' + deaths + ' caídas', reward: got, again: true, nextSeed: seed + 1 });
  }
}

// ───────────────────────── 2) TYCOON ─────────────────────────
function tycoon(env) {
  const W = new World(env, { sky: 0xaee6ff, fogNear: 70, fogFar: 220 });
  W.box(0, -0.5, 0, 160, 1, 160, 0x79d36b, { noEdge: true }); W.box(0, 0.06, -2, 44, 0.12, 40, 0xa9b8cf, { solid: false, noEdge: true });
  for (let i = -21; i <= 21; i += 3) { [[i, -22], [i, 18]].forEach(([fx, fz]) => W.box(fx, 0.7, fz, 0.35, 1.4, 0.35, 0xb98450, { solid: false })); }
  const S = { cash: 0, bought: [], won: false, wonPaid: false }; try { Object.assign(S, JSON.parse(localStorage.getItem('m3d_tycoon') || '{}')); } catch (e) { }
  const save = () => { try { localStorage.setItem('m3d_tycoon', JSON.stringify(S)); } catch (e) { } };
  W.box(-2, 0.35, -4, 30, 0.5, 2.6, 0x4b5568, { solid: false }); for (let i = -16; i < 13; i += 2) W.box(i, 0.63, -4, 0.5, 0.05, 2.2, 0xffd400, { solid: false, noEdge: true });
  const coll = W.box(14.5, 1.4, -4, 3.4, 2.8, 4, 0xffb020); const cl = label('RECOGEDOR', { w: 5 }); cl.position.set(14.5, 4.3, -4); W.scene.add(cl);
  const dX = [-12, -7, -2, 3], drop = dX.map((x, i) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 2.6), toon(colors[i + 1])); b.position.y = 1.8; b.add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), lineMat)); const ch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.6, 1.6), toon(0x333a55)); ch.position.set(0, 2.2, 1.9); g.add(b, ch); g.position.set(x, 0, -8.5); g.visible = i === 0; W.scene.add(g); return { g, x, t: 0, on: i === 0 }; });
  const polisher = new THREE.Group(); [[-1.8], [1.8]].forEach(([dx]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4, 0.7), toon(0xc0c8ff)); p.position.set(dx, 2, 0); polisher.add(p); }); const top = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.8, 3.4), toon(0x7a6bff)); top.position.y = 4.2; top.add(new THREE.LineSegments(new THREE.EdgesGeometry(top.geometry), lineMat)); polisher.add(top); polisher.position.set(6, 0, -4); polisher.visible = false; W.scene.add(polisher);
  const tower = new THREE.Group(); const tb = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 5, 12), toon(0xffd400)); tb.position.y = 2.5; const tt = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), toon(0xffe880)); tt.position.y = 6; tower.add(tb, tt); tower.position.set(-16, 0, 4); tower.visible = false; W.scene.add(tower);
  const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), toon(0xffe060)); trophy.position.set(0, 4.5, -14); trophy.visible = false; W.scene.add(trophy);
  const cubes = Array.from({ length: 48 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), toon(0x5be07a)); m.visible = false; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lineMat)); W.scene.add(m); return { m, live: false, pol: false }; });
  const STEPS = [
    { n: '⚙️ Dropper 2', c: 60, f: () => { drop[1].on = drop[1].g.visible = true; } }, { n: '✨ Pulidora (x2)', c: 200, f: () => { polisher.visible = true; } },
    { n: '⚙️ Dropper 3', c: 450, f: () => { drop[2].on = drop[2].g.visible = true; } }, { n: '⚡ Cinta turbo', c: 900, f: () => { } },
    { n: '⚙️ Mega dropper', c: 1800, f: () => { drop[3].on = drop[3].g.visible = true; } }, { n: '👑 Torre de oro (x3)', c: 3500, f: () => { tower.visible = true; } },
    { n: '🏆 Trofeo YEFREE', c: 7000, f: () => { trophy.visible = true; S.won = true; } }
  ];
  const has = i => S.bought.includes(i), mult = () => (has(1) ? 2 : 1) * (has(5) ? 3 : 1), speed = () => has(3) ? 5.2 : 3.5, every = () => has(3) ? 1.1 : 1.6;
  STEPS.forEach((s, i) => { if (has(i)) s.f(); });
  const pads = STEPS.map((s, i) => { const px = -15 + i * 5; const p = W.box(px, 0.17, 10, 3.4, 0.2, 3.4, 0x2cd86a, { solid: false }); const l = label(s.n + '\n$' + s.c, { w: 5.4 }); l.position.set(px, 2.6, 10); W.scene.add(l); return { i, p, l, px }; });
  const cash = W.box(20, 0.17, 2, 4, 0.2, 4, 0xff9d2e, { solid: false }); const cashL = label('💱 CAMBIAR\n$50 = 1 🪙', { w: 5.4, border: '#ff9d2e' }); cashL.position.set(20, 2.8, 2); W.scene.add(cashL);
  const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, 14), 0); const hint = label('Camina sobre las plataformas verdes para comprar', { w: 7 }); hint.position.set(0, 4.5, 13); W.scene.add(hint);
  let acc = 0, sfxT = 0, msgT = 0, saveT = 0;
  const spawn = d => { const c = cubes.find(q => !q.live); if (!c) return; c.live = true; c.pol = false; c.m.visible = true; c.m.position.set(d.x, 1.2, -4); c.m.material.color.set(0x5be07a); };
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; hero.update(dt); trophy.rotation.y += dt * 2; tower.rotation.y += dt * 0.5;
      drop.forEach(d => { if (!d.on) return; d.t += dt; if (d.t >= every()) { d.t = 0; spawn(d); } });
      cubes.forEach(c => { if (!c.live) return; c.m.position.x += speed() * dt; c.m.rotation.y += dt; if (polisher.visible && !c.pol && c.m.position.x > 4.2 && c.m.position.x < 7.8) { c.pol = true; c.m.material.color.set(0xffd400); } if (c.m.position.x > 13) { c.live = false; c.m.visible = false; S.cash += Math.round(5 * mult() * (c.pol || !polisher.visible ? 1 : 0.5)); sfxT -= 1; if (sfxT < 0) { sfxT = 3; env.sfx('tick'); } coll.mesh.scale.setScalar(1.06); } });
      coll.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
      let shown = 0; pads.forEach(pd => { const bought = has(pd.i); const vis = !bought && shown < 2 && (pd.i === 0 || has(pd.i - 1) || shown < 1); if (!bought && vis) shown++; pd.p.mesh.visible = pd.l.visible = vis; if (vis) { pd.p.mesh.material.color.set(S.cash >= STEPS[pd.i].c ? 0x2cd86a : 0xd84a4a); if (Math.abs(hero.p.x - pd.px) < 1.7 && Math.abs(hero.p.z - 10) < 1.7 && hero.ground) { if (S.cash >= STEPS[pd.i].c) { S.cash -= STEPS[pd.i].c; S.bought.push(pd.i); STEPS[pd.i].f(); env.sfx('coin'); env.toast('✅ ' + STEPS[pd.i].n + ' comprado'); save(); if (pd.i === 6 && !S.wonPaid) { S.wonPaid = true; const g = env.reward(50); env.end({ title: '🏆 ¡Fábrica completa!', text: 'Compraste todas las mejoras. Puedes seguir produciendo y cambiando dinero.', reward: g, again: false, cont: true }); save(); } } else if (msgT <= 0) { msgT = 1.5; env.toast('Te faltan $' + (STEPS[pd.i].c - S.cash), 1200); env.sfx('hurt'); } } } });
      msgT -= dt;
      if (Math.abs(hero.p.x - 20) < 2.2 && Math.abs(hero.p.z - 2) < 2.2 && hero.ground && S.cash >= 50 && msgT <= 0) { const want = Math.floor(S.cash / 50), got = env.reward(want); msgT = 1.2; if (got > 0) { S.cash -= got * 50; env.sfx('coin'); env.toast('💱 +' + got + ' 🪙 a tu cuenta YEFREE'); save(); } else env.toast('Hoy ya llegaste al límite diario de monedas 3D.', 2500); }
      if (hero.p.y < -6) hero.respawn(); saveT += dt; if (saveT > 5) { saveT = 0; save(); }
      env.hud('💵 Dinero <b>$' + S.cash + '</b> · ⚙️ ' + drop.filter(d => d.on).length + ' droppers · Mejoras ' + S.bought.length + '/' + STEPS.length);
    },
    dispose() { save(); W.dispose(); }
  };
}

// ───────────────────────── 3) AVENTURA ─────────────────────────
function aventura(env) {
  const R = rng(777), W = new World(env, { sky: 0x9fe0ff, fogNear: 50, fogFar: 170 });
  W.killY = -5; W.box(0, -2, 0, 90, 4, 90, 0x74d46a); const sea = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshBasicMaterial({ color: 0x2a8fe0, transparent: true, opacity: 0.85 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -2.2; W.scene.add(sea);
  const sand = W.box(0, -1.95, 0, 96, 3.9, 96, 0xf0d78a, { noEdge: true, solid: false }); sand.mesh.position.y = -2.05;
  const hills = [[-22, -14], [24, -18], [-10, 24]]; const tops = [];
  hills.forEach(([hx, hz], i) => { for (let k = 0; k < 3; k++) { const s = 18 - k * 6; W.plat(hx, 1.6 + k * 1.6, hz, s, s, [0x6fcf65, 0x8ddc6f, 0xb2e87a][k], 1.6 + k * 0.01); } tops.push([hx, 4.8 + 0.0, hz]); });
  const trees = []; for (let i = 0; i < 34; i++) { const tx = (R() - 0.5) * 80, tz = (R() - 0.5) * 80; if (Math.hypot(tx, tz - 30) < 10 || Math.hypot(tx, tz) < 6 || hills.some(([hx, hz]) => Math.abs(tx - hx) < 11 && Math.abs(tz - hz) < 11)) continue; const g = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2, 8), toon(0x8a5a2b)); tr.position.y = 1; const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 9), toon(0x2fb35a)); c1.position.y = 3.3; const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 9), toon(0x3ccf6b)); c2.position.y = 4.8; g.add(tr, c1, c2); g.position.set(tx, 0, tz); W.scene.add(g); W.box(tx, 1, tz, 0.9, 2, 0.9, 0, { solid: true, mat: new THREE.MeshBasicMaterial({ visible: false }), noEdge: true }); trees.push(g); }
  // torres para cristales difíciles
  const spots = [[-8, 0, -8], [12, 0, 6], [-15, 0, 12], [6, 0, -24], [30, 0, 8], [-30, 0, -2]]; const cr = spots.map(([x, , z]) => [x, 1.4, z]);
  tops.forEach(([x, y, z]) => cr.push([x, y + 1.6, z])); [[0, 0, -12], [34, 0, -30], [-36, 0, -28]].forEach(([x, , z]) => { W.plat(x, 2.4, z, 3, 3, 0xffa63d, 2.4); W.plat(x + 3.2, 1.2, z, 3, 3, 0xffe03d, 1.2); cr.push([x, 3.8, z]); });
  const crystals = cr.map(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshToonMaterial({ color: colors[i % 7], gradientMap: grad(), emissive: colors[i % 7], emissiveIntensity: 0.35 })); m.scale.y = 1.5; m.position.set(x, y, z); W.scene.add(m); return { m, x, y, z, got: false }; });
  const slimes = [[-6, 10, 1], [14, -6, 0], [-20, -4, 1], [8, 18, 0], [-4, -20, 1]].map(([x, z, ax]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), new THREE.MeshToonMaterial({ color: 0x7dff6a, gradientMap: grad(), transparent: true, opacity: 0.9 })); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lineMat)); const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0 })); e1.position.set(-0.3, 0.2, 0.76); const e2 = e1.clone(); e2.position.x = 0.3; m.add(e1, e2); m.position.set(x, 0.6, z); W.scene.add(m); return { m, bx: x, bz: z, ax, ph: R() * 6, dead: 0 }; });
  const gate = W.box(0, 2.5, 36, 12, 5, 1.2, 0x8a6fe0); const gl = label('🔒 Reúne todos los cristales', { w: 8 }); gl.position.set(0, 6.4, 34); W.scene.add(gl); W.box(-8.5, 2.5, 36, 5, 5, 1.2, 0x6a52c0); W.box(8.5, 2.5, 36, 5, 5, 1.2, 0x6a52c0);
  W.plat(0, 0, 42, 20, 12, 0xffe49a, 1); const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.5), toon(0xc9822b)); chest.position.set(0, 0.7, 42); chest.add(new THREE.LineSegments(new THREE.EdgesGeometry(chest.geometry), lineMat)); W.scene.add(chest); const lid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 1.6), toon(0xffd400)); lid.position.set(0, 1.55, 42); W.scene.add(lid);
  const hello = label('Isla Cristal\nRecoge 💎 · Salta sobre los slimes', { w: 6.5 }); hello.position.set(0, 4.2, 24); W.scene.add(hello);
  const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, 30), Math.PI * 0 + 0); hero.yaw = 0; let hearts = 3, got = 0, t = 0, open = false, won = false, hit = 0;
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; if (!won) t += dt; hero.update(dt); sea.position.y = -2.2 + Math.sin(W.t) * 0.08;
      crystals.forEach(c => { if (c.got) return; c.m.rotation.y += dt * 2; c.m.position.y = c.y + Math.sin(W.t * 2 + c.x) * 0.15; if (Math.hypot(hero.p.x - c.x, hero.p.z - c.z) < 1.4 && Math.abs(hero.p.y + 0.9 - c.y) < 1.8) { c.got = true; c.m.visible = false; got++; env.sfx('coin'); env.toast('💎 ' + got + '/' + crystals.length, 900); } });
      slimes.forEach(s => {
        if (s.dead > 0) { s.dead -= dt; s.m.visible = s.dead <= 0; return; }
        const off = Math.sin(W.t * 0.7 + s.ph) * 6; s.m.position.x = s.bx + (s.ax ? off : 0); s.m.position.z = s.bz + (s.ax ? 0 : off); const sq = 1 + Math.sin(W.t * 6 + s.ph) * 0.1; s.m.scale.set(1 / sq, sq, 1 / sq); s.m.position.y = 0.6 * sq;
        const dx = hero.p.x - s.m.position.x, dz = hero.p.z - s.m.position.z;
        if (Math.abs(dx) < 1.1 && Math.abs(dz) < 1.1 && hero.p.y < 1.6 && hero.p.y + 1.7 > 0) {
          if (hero.v.y < -1 && hero.p.y > 0.7) { s.dead = 5; s.m.visible = false; hero.v.y = 11; env.sfx('jump'); env.sfx('coin'); }
          else if (hero.inv <= 0) { hearts--; hero.inv = 1.6; const l = Math.hypot(dx, dz) || 1; hero.v.x = dx / l * 12; hero.v.z = dz / l * 12; hero.v.y = 7; env.sfx('hurt'); if (hearts <= 0) { hearts = 3; hero.respawn(new THREE.Vector3(0, 0.1, 30)); env.toast('💥 ¡Te derrotaron! Vuelves al inicio.'); } }
        }
      });
      if (!open && got >= crystals.length) { open = true; env.sfx('win'); env.toast('🔓 ¡La puerta se abre!', 2500); gl.visible = false; }
      if (open && gate.mesh.position.y > -3) { gate.mesh.position.y -= dt * 3; W.sync(gate); if (gate.mesh.position.y <= -2.6) gate.on = false; }
      if (hero.p.y < -4) { hero.respawn(new THREE.Vector3(0, 0.1, 30)); hearts = Math.max(1, hearts - 1); env.sfx('hurt'); env.toast('🌊 ¡Al agua! Vuelves al inicio.'); }
      lid.rotation.x = -won * 0.9; if (!won && open && Math.hypot(hero.p.x, hero.p.z - 42) < 2.6) { won = true; env.sfx('win'); const first = !localStorage.getItem('m3d_isla_done'); try { localStorage.setItem('m3d_isla_done', '1'); } catch (e) { } const g = env.reward(first ? 40 : 15); const k = 'm3d_best_isla', b = Number(localStorage.getItem(k)) || 0, rec = !b || t < b; if (rec) try { localStorage.setItem(k, String(t)); } catch (e) { } env.end({ title: '🏝️ ¡Tesoro encontrado!', text: 'Tiempo ' + fmt(t) + (rec ? ' · ¡nuevo récord!' : ''), reward: g, again: true }); }
      env.hud('💎 <b>' + got + '/' + crystals.length + '</b> · ' + '❤️'.repeat(Math.max(0, hearts)) + '🖤'.repeat(3 - Math.max(0, hearts)) + ' · ⏱ ' + fmt(t));
    },
    dispose() { W.dispose(); }
  };
}

// ───────────────────────── 4) SUPERVIVENCIA ─────────────────────────
function meteoros(env) {
  const R = Math.random, W = new World(env, { sky: 0x2b1a4a, fogNear: 40, fogFar: 130 }); W.scene.fog.color.set(0x2b1a4a);
  const N = 8, T = 3.2, tiles = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = W.plat((i - (N - 1) / 2) * T, 0, (j - (N - 1) / 2) * T, T - 0.08, T - 0.08, (i + j) % 2 ? 0x8fa3d9 : 0xb6c4ef, 1); p.fall = 0; tiles.push(p); }
  const lava = lavaMesh(W.scene); lava.position.y = -7; const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, 0), 0); hero.dist = 11; hero.pitch = 0.7;
  const meteors = []; let t = 0, spawnT = 1.5, hearts = 3, over = false, boom = [];
  const rockG = new THREE.IcosahedronGeometry(1.3, 0), ringG = new THREE.RingGeometry(0.2, 1, 32);
  function spawn() { const x = (R() < 0.5 ? hero.p.x + (R() - 0.5) * 8 : (R() - 0.5) * N * T * 0.9), z = (R() < 0.5 ? hero.p.z + (R() - 0.5) * 8 : (R() - 0.5) * N * T * 0.9); const rock = new THREE.Mesh(rockG, toon(0xff7a2f)); rock.userData.shared = false; rock.position.set(x, 45, z); const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xff3d3d, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.1, z); ring.scale.setScalar(3.3); W.scene.add(rock, ring); meteors.push({ rock, ring, x, z, a: 0, dur: 1.5 + R() * 0.5 }); }
  const best = () => Number(localStorage.getItem('m3d_best_meteor')) || 0;
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; if (!over) t += dt; hero.update(dt);
      lava.material.color.setHSL(0.04, 1, 0.45 + Math.sin(W.t * 4) * 0.06); lava.position.x = hero.p.x; lava.position.z = hero.p.z;
      spawnT -= dt; if (!over && spawnT <= 0) { spawn(); if (t > 15 && R() < 0.5) spawn(); if (t > 40 && R() < 0.5) spawn(); spawnT = Math.max(0.22, 1.1 - t * 0.012); }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]; m.a += dt / m.dur; m.rock.position.y = 45 - m.a * 45; m.rock.rotation.x += dt * 3; m.ring.material.opacity = 0.15 + m.a * 0.6;
        if (m.a >= 1) {
          W.scene.remove(m.rock, m.ring); m.ring.material.dispose(); meteors.splice(i, 1); env.sfx('boom');
          const fx = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.8 })); fx.position.set(m.x, 0.8, m.z); W.scene.add(fx); boom.push({ fx, a: 0 });
          if (Math.hypot(hero.p.x - m.x, hero.p.z - m.z) < 3.3 && hero.p.y < 2.2 && hero.inv <= 0 && !over) { hearts--; hero.inv = 1.6; hero.v.y = 9; const dx = hero.p.x - m.x, dz = hero.p.z - m.z, l = Math.hypot(dx, dz) || 1; hero.v.x = dx / l * 10; hero.v.z = dz / l * 10; env.sfx('hurt'); if (hearts <= 0) finish(); }
          tiles.forEach(p => { if (p.on && Math.hypot(p.mesh.position.x - m.x, p.mesh.position.z - m.z) < 1.8 && R() < 0.55) p.fall = 0.01; });
        }
      }
      for (let i = boom.length - 1; i >= 0; i--) { const b = boom[i]; b.a += dt * 3; b.fx.scale.setScalar(1 + b.a * 3); b.fx.material.opacity = Math.max(0, 0.8 - b.a); if (b.a > 0.8) { W.scene.remove(b.fx); b.fx.geometry.dispose(); b.fx.material.dispose(); boom.splice(i, 1); } }
      tiles.forEach(p => { if (p.fall > 0) { p.fall -= dt; p.mesh.position.y -= dt * 0.5; p.mesh.rotation.z += dt; if (p.fall <= 0) { p.on = false; p.mesh.visible = false; } } });
      if (hero.p.y < -6 && !over) finish();
      const b = best(); env.hud('☄️ Sobrevivido <b>' + t.toFixed(1) + ' s</b> · ' + '❤️'.repeat(Math.max(0, hearts)) + (b ? ' · 🏆 ' + b.toFixed(1) + ' s' : ''));
    },
    dispose() { W.dispose(); }
  };
  function finish() { over = true; hero.locked = true; env.sfx('lose'); const b = best(), rec = t > b; if (rec) try { localStorage.setItem('m3d_best_meteor', String(t)); } catch (e) { } const g = env.reward(Math.min(40, Math.floor(t / 4))); env.end({ title: '☄️ Fin de la partida', text: 'Sobreviviste ' + t.toFixed(1) + ' s' + (rec ? ' · ¡nuevo récord!' : ''), reward: g, again: true }); }
}

// ───────────────────────── Catálogo ─────────────────────────
export const GAMES = [
  { id: 'obby', cat: 'obby', name: 'Obby Arcoíris', emoji: '🌈', c: ['#ff6bd6', '#7a6bff'], desc: 'Salta, esquiva barras giratorias y plataformas que desaparecen. Cada número de nivel genera un recorrido distinto: hay 999.999 niveles.', how: 'Elige un nivel (1–999999). Checkpoints cada 5 etapas.', seeded: true, create: obby, reward: 'Hasta 50 🪙 la primera vez por nivel' },
  { id: 'tycoon', cat: 'tycoon', name: 'Fábrica de Robots Tycoon', emoji: '🏭', c: ['#ffb020', '#ff5a5a'], desc: 'Construye tu fábrica: droppers, pulidora, cinta turbo y una torre de oro. Cambia tu dinero por monedas YEFREE.', how: 'Pisa las plataformas verdes para comprar. Tu progreso se guarda.', create: tycoon, reward: '$50 = 1 🪙 · +50 🪙 al terminarla' },
  { id: 'isla', cat: 'aventura', name: 'Isla Cristal', emoji: '🏝️', c: ['#3dc7ff', '#5be07a'], desc: 'Explora la isla, reúne 12 cristales, salta sobre los slimes y abre la puerta del tesoro.', how: 'Salta sobre los slimes para derrotarlos. Evita el agua.', create: aventura, reward: '40 🪙 la primera vez' },
  { id: 'meteoros', cat: 'survival', name: 'Lluvia de Meteoritos', emoji: '☄️', c: ['#ff7a2f', '#7a2fff'], desc: 'Aguanta todo lo que puedas mientras caen meteoritos y el suelo se rompe.', how: 'Mira los círculos rojos del suelo: ahí va a caer uno.', create: meteoros, reward: '1 🪙 cada 4 s (máx. 40)' }
];
export const CATS = { obby: ['🏃', 'Obbys'], tycoon: ['🏭', 'Tycoons'], aventura: ['🗺️', 'Aventura'], survival: ['☄️', 'Supervivencia'], comunidad: ['🌐', 'Comunidad'] };
