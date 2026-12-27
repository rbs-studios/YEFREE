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
    this.speed = 7.6; this.jump = 11.2; this.grav = 32; this.yaw = yaw; this.pitch = 0.38; this.dist = 8; this.inv = 0; this.locked = false; this.friction = 1; this.invert = 1;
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
    let mx = this.locked ? 0 : I.move.x * this.invert, mz = this.locked ? 0 : I.move.y * this.invert; const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), tx = (mx * cy - mz * sy) * this.speed, tz = (-mx * sy - mz * cy) * this.speed;
    const a = (this.ground ? 75 : 38) * dt * this.friction; this.v.x = approach(this.v.x, tx, a); this.v.z = approach(this.v.z, tz, a);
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
      cps.forEach((c, i) => { if (i > cp && Math.abs(hero.p.x - c.x) < 3.4 && Math.abs(hero.p.z - c.z) < 3 && Math.abs(hero.p.y - c.y) < 2.5) { cp = i; env.sfx('coin'); env.toast('¡Checkpoint! (' + c.st + '/' + STAGES + ')'); if (c.f) c.f.material.color.set(0x2cff7a); } });
      if (hero.p.y < cps[cp].y - 14) die();
      if (!done && Math.abs(hero.p.x - x) < 5 && Math.abs(hero.p.z - zEnd) < 4.2 && Math.abs(hero.p.y - y) < 2.5) win();
      stageNow = Math.max(0, Math.min(STAGES, Math.round((hero.p.z / Math.max(1, zEnd)) * STAGES)));
      lava.position.set(hero.p.x, cps[cp].y - 13 + Math.sin(W.t * 2) * 0.2, hero.p.z); lava.material.color.setHSL(0.04 + Math.sin(W.t * 3) * 0.01, 1, 0.5 + Math.sin(W.t * 4) * 0.06);
      const b = best(); env.hud('Etapa <b>' + stageNow + '/' + STAGES + '</b> · Tiempo <b>' + fmt(t) + '</b> · Caídas ' + deaths + ' · Nivel <b>#' + seed + '</b>' + (b ? ' · Récord ' + fmt(b) : ''));
    },
    dispose() { W.dispose(); }
  };
  function die() { deaths++; env.sfx('hurt'); const c = cps[cp]; hero.respawn(new THREE.Vector3(c.x, c.y + 0.3, c.z)); hero.inv = 1; tiles.forEach(p => { p.on = true; p.mesh.visible = true; p.fall = 0; p.back = 0; p.touched = false; }); }
  function win() {
    done = true; hero.locked = true; env.sfx('win'); let key = 'm3d_obby_done'; let doneSet = []; try { doneSet = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { }
    const first = !doneSet.includes(seed); if (first) { doneSet.push(seed); try { localStorage.setItem(key, JSON.stringify(doneSet.slice(-500))); } catch (e) { } }
    const got = env.reward(first ? 50 : 10); const b = best(); const rec = !b || t < b; if (rec) try { localStorage.setItem('m3d_best_obby_' + seed, String(t)); } catch (e) { }
    env.end({ title: '¡Nivel #' + seed + ' completado!', text: 'Tiempo ' + fmt(t) + (rec ? ' · ¡nuevo récord!' : '') + ' · ' + deaths + ' caídas', reward: got, again: true, nextSeed: seed + 1 });
  }
}

// ───────────────────────── 2) TYCOON ─────────────────────────
function tycoon(env) {
  const W = new World(env, { sky: 0xaee6ff, fogNear: 70, fogFar: 220 });
  W.box(0, -0.5, 0, 160, 1, 160, 0x79d36b, { noEdge: true }); W.box(0, 0.06, -2, 44, 0.12, 40, 0xa9b8cf, { solid: false, noEdge: true });
  for (let i = -21; i <= 21; i += 3) { [[i, -22]].forEach(([fx, fz]) => W.box(fx, 0.7, fz, 0.35, 1.4, 0.35, 0xb98450, { solid: false })); }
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
    { n: 'Dropper 2', c: 60, f: () => { drop[1].on = drop[1].g.visible = true; } }, { n: 'Pulidora (x2)', c: 200, f: () => { polisher.visible = true; } },
    { n: 'Dropper 3', c: 450, f: () => { drop[2].on = drop[2].g.visible = true; } }, { n: 'Cinta turbo', c: 900, f: () => { } },
    { n: 'Mega dropper', c: 1800, f: () => { drop[3].on = drop[3].g.visible = true; } }, { n: 'Torre de oro (x3)', c: 3500, f: () => { tower.visible = true; } },
    { n: 'Trofeo YEFREE', c: 7000, f: () => { trophy.visible = true; S.won = true; } }
  ];
  const has = i => S.bought.includes(i), mult = () => (has(1) ? 2 : 1) * (has(5) ? 3 : 1), speed = () => has(3) ? 5.2 : 3.5, every = () => has(3) ? 1.1 : 1.6;
  STEPS.forEach((s, i) => { if (has(i)) s.f(); });
  const pads = STEPS.map((s, i) => { const px = -15 + i * 5; const p = W.box(px, 0.17, 10, 3.4, 0.2, 3.4, 0x2cd86a, { solid: false }); const l = label(s.n + '\n$' + s.c, { w: 5.4 }); l.position.set(px, 2.6, 10); W.scene.add(l); return { i, p, l, px }; });
  const cash = W.box(20, 0.17, 2, 4, 0.2, 4, 0xff9d2e, { solid: false }); const cashL = label('CAMBIAR POR MONEDAS\n$50 = 1 moneda', { w: 5.4, border: '#ff9d2e' }); cashL.position.set(20, 2.8, 2); W.scene.add(cashL);
  const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, 14), 0); 
  let acc = 0, sfxT = 0, msgT = 0, saveT = 0;
  const spawn = d => { const c = cubes.find(q => !q.live); if (!c) return; c.live = true; c.pol = false; c.m.visible = true; c.m.position.set(d.x, 1.2, -4); c.m.material.color.set(0x5be07a); };
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; hero.update(dt); trophy.rotation.y += dt * 2; tower.rotation.y += dt * 0.5;
      drop.forEach(d => { if (!d.on) return; d.t += dt; if (d.t >= every()) { d.t = 0; spawn(d); } });
      cubes.forEach(c => { if (!c.live) return; c.m.position.x += speed() * dt; c.m.rotation.y += dt; if (polisher.visible && !c.pol && c.m.position.x > 4.2 && c.m.position.x < 7.8) { c.pol = true; c.m.material.color.set(0xffd400); } if (c.m.position.x > 13) { c.live = false; c.m.visible = false; S.cash += Math.round(5 * mult() * (c.pol || !polisher.visible ? 1 : 0.5)); sfxT -= 1; if (sfxT < 0) { sfxT = 3; env.sfx('tick'); } coll.mesh.scale.setScalar(1.06); } });
      coll.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
      let shown = 0; pads.forEach(pd => { const bought = has(pd.i); const vis = !bought && shown < 2 && (pd.i === 0 || has(pd.i - 1) || shown < 1); if (!bought && vis) shown++; pd.p.mesh.visible = pd.l.visible = vis; if (vis) { pd.p.mesh.material.color.set(S.cash >= STEPS[pd.i].c ? 0x2cd86a : 0xd84a4a); if (Math.abs(hero.p.x - pd.px) < 1.7 && Math.abs(hero.p.z - 10) < 1.7 && hero.ground) { if (S.cash >= STEPS[pd.i].c) { S.cash -= STEPS[pd.i].c; S.bought.push(pd.i); STEPS[pd.i].f(); env.sfx('coin'); env.toast('' + STEPS[pd.i].n + ' comprado'); save(); if (pd.i === 6 && !S.wonPaid) { S.wonPaid = true; const g = env.reward(50); env.end({ title: '¡Fábrica completa!', text: 'Compraste todas las mejoras. Puedes seguir produciendo y cambiando dinero.', reward: g, again: false, cont: true }); save(); } } else if (msgT <= 0) { msgT = 1.5; env.toast('Te faltan $' + (STEPS[pd.i].c - S.cash), 1200); env.sfx('hurt'); } } } });
      msgT -= dt;
      if (Math.abs(hero.p.x - 20) < 2.2 && Math.abs(hero.p.z - 2) < 2.2 && hero.ground && S.cash >= 50 && msgT <= 0) { const want = Math.floor(S.cash / 50), got = env.reward(want); msgT = 1.2; if (got > 0) { S.cash -= got * 50; env.sfx('coin'); env.toast('+' + got + ' a tu cuenta YEFREE'); save(); } else env.toast('Hoy ya llegaste al límite diario de monedas 3D.', 2500); }
      if (hero.p.y < -6) hero.respawn(); saveT += dt; if (saveT > 5) { saveT = 0; save(); }
      env.hud('Dinero <b>$' + S.cash + '</b> · ' + drop.filter(d => d.on).length + ' droppers · Mejoras ' + S.bought.length + '/' + STEPS.length);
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
  const trees = []; for (let i = 0; i < 34; i++) { const tx = (R() - 0.5) * 80, tz = (R() - 0.5) * 80; if (Math.hypot(tx, tz + 34) < 10 || Math.hypot(tx, tz) < 6 || hills.some(([hx, hz]) => Math.abs(tx - hx) < 11 && Math.abs(tz - hz) < 11)) continue; const g = new THREE.Group(), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2, 8), toon(0x8a5a2b)); tr.position.y = 1; const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 9), toon(0x2fb35a)); c1.position.y = 3.3; const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 9), toon(0x3ccf6b)); c2.position.y = 4.8; g.add(tr, c1, c2); g.position.set(tx, 0, tz); W.scene.add(g); W.box(tx, 1, tz, 0.9, 2, 0.9, 0, { solid: true, mat: new THREE.MeshBasicMaterial({ visible: false }), noEdge: true }); trees.push(g); }
  // torres para cristales difíciles
  const spots = [[-8, 0, -8], [12, 0, 6], [-15, 0, 12], [6, 0, -24], [30, 0, 8], [-30, 0, -2]]; const cr = spots.map(([x, , z]) => [x, 1.4, z]);
  tops.forEach(([x, y, z]) => cr.push([x, y + 1.6, z])); [[0, 0, -12], [34, 0, -30], [-36, 0, -28]].forEach(([x, , z]) => { W.plat(x, 2.4, z, 3, 3, 0xffa63d, 2.4); W.plat(x + 3.2, 1.2, z, 3, 3, 0xffe03d, 1.2); cr.push([x, 3.8, z]); });
  const crystals = cr.map(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.6, 0), new THREE.MeshToonMaterial({ color: colors[i % 7], gradientMap: grad(), emissive: colors[i % 7], emissiveIntensity: 0.35 })); m.scale.y = 1.5; m.position.set(x, y, z); W.scene.add(m); return { m, x, y, z, got: false }; });
  const slimes = [[-6, 10, 1], [14, -6, 0], [-20, -4, 1], [8, 18, 0], [-4, -20, 1]].map(([x, z, ax]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), new THREE.MeshToonMaterial({ color: 0x7dff6a, gradientMap: grad(), transparent: true, opacity: 0.9 })); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), lineMat)); const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0 })); e1.position.set(-0.3, 0.2, 0.76); const e2 = e1.clone(); e2.position.x = 0.3; m.add(e1, e2); m.position.set(x, 0.6, z); W.scene.add(m); return { m, bx: x, bz: z, ax, ph: R() * 6, dead: 0 }; });
  const gate = W.box(0, 2.5, 36, 12, 5, 1.2, 0x8a6fe0); const gl = label('Reúne todos los cristales', { w: 8 }); gl.position.set(0, 6.4, 34); W.scene.add(gl); W.box(-8.5, 2.5, 36, 5, 5, 1.2, 0x6a52c0); W.box(8.5, 2.5, 36, 5, 5, 1.2, 0x6a52c0);
  W.plat(0, 0, 42, 20, 12, 0xffe49a, 1); const chest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.5), toon(0xc9822b)); chest.position.set(0, 0.7, 42); chest.add(new THREE.LineSegments(new THREE.EdgesGeometry(chest.geometry), lineMat)); W.scene.add(chest); const lid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 1.6), toon(0xffd400)); lid.position.set(0, 1.55, 42); W.scene.add(lid);
  const hello = label('Isla Cristal\nRecoge los cristales · Salta sobre los slimes', { w: 6.5 }); hello.position.set(0, 4.2, -26); W.scene.add(hello);
  const hero = new Hero(env, W, new THREE.Vector3(0, 0.05, -34), Math.PI); let hearts = 3, got = 0, t = 0, open = false, won = false, hit = 0;
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      W.t += dt; if (!won) t += dt; hero.update(dt); sea.position.y = -2.2 + Math.sin(W.t) * 0.08;
      crystals.forEach(c => { if (c.got) return; c.m.rotation.y += dt * 2; c.m.position.y = c.y + Math.sin(W.t * 2 + c.x) * 0.15; if (Math.hypot(hero.p.x - c.x, hero.p.z - c.z) < 1.4 && Math.abs(hero.p.y + 0.9 - c.y) < 1.8) { c.got = true; c.m.visible = false; got++; env.sfx('coin'); env.toast('' + got + '/' + crystals.length, 900); } });
      slimes.forEach(s => {
        if (s.dead > 0) { s.dead -= dt; s.m.visible = s.dead <= 0; return; }
        const off = Math.sin(W.t * 0.7 + s.ph) * 6; s.m.position.x = s.bx + (s.ax ? off : 0); s.m.position.z = s.bz + (s.ax ? 0 : off); const sq = 1 + Math.sin(W.t * 6 + s.ph) * 0.1; s.m.scale.set(1 / sq, sq, 1 / sq); s.m.position.y = 0.6 * sq;
        const dx = hero.p.x - s.m.position.x, dz = hero.p.z - s.m.position.z;
        if (Math.abs(dx) < 1.1 && Math.abs(dz) < 1.1 && hero.p.y < 1.6 && hero.p.y + 1.7 > 0) {
          if (hero.v.y < -1 && hero.p.y > 0.7) { s.dead = 5; s.m.visible = false; hero.v.y = 11; env.sfx('jump'); env.sfx('coin'); }
          else if (hero.inv <= 0) { hearts--; hero.inv = 1.6; const l = Math.hypot(dx, dz) || 1; hero.v.x = dx / l * 12; hero.v.z = dz / l * 12; hero.v.y = 7; env.sfx('hurt'); if (hearts <= 0) { hearts = 3; hero.respawn(new THREE.Vector3(0, 0.1, -34)); env.toast('¡Te derrotaron! Vuelves al inicio.'); } }
        }
      });
      if (!open && got >= crystals.length) { open = true; env.sfx('win'); env.toast('¡La puerta se abre!', 2500); gl.visible = false; }
      if (open && gate.mesh.position.y > -3) { gate.mesh.position.y -= dt * 3; W.sync(gate); if (gate.mesh.position.y <= -2.6) gate.on = false; }
      if (hero.p.y < -4) { hero.respawn(new THREE.Vector3(0, 0.1, -34)); hearts = Math.max(1, hearts - 1); env.sfx('hurt'); env.toast('¡Al agua! Vuelves al inicio.'); }
      lid.rotation.x = -won * 0.9; if (!won && open && Math.hypot(hero.p.x, hero.p.z - 42) < 2.6) { won = true; env.sfx('win'); const first = !localStorage.getItem('m3d_isla_done'); try { localStorage.setItem('m3d_isla_done', '1'); } catch (e) { } const g = env.reward(first ? 40 : 15); const k = 'm3d_best_isla', b = Number(localStorage.getItem(k)) || 0, rec = !b || t < b; if (rec) try { localStorage.setItem(k, String(t)); } catch (e) { } env.end({ title: '¡Tesoro encontrado!', text: 'Tiempo ' + fmt(t) + (rec ? ' · ¡nuevo récord!' : ''), reward: g, again: true }); }
      env.hud('Cristales <b>' + got + '/' + crystals.length + '</b> · Vidas <b>' + Math.max(0, hearts) + '</b> · Tiempo <b>' + fmt(t) + '</b>');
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
      const b = best(); env.hud('Sobrevivido <b>' + t.toFixed(1) + ' s</b> · Vidas <b>' + Math.max(0, hearts) + '</b>' + (b ? ' · Récord ' + b.toFixed(1) + ' s' : ''));
    },
    dispose() { W.dispose(); }
  };
  function finish() { over = true; hero.locked = true; env.sfx('lose'); const b = best(), rec = t > b; if (rec) try { localStorage.setItem('m3d_best_meteor', String(t)); } catch (e) { } const g = env.reward(Math.min(40, Math.floor(t / 4))); env.end({ title: 'Fin de la partida', text: 'Sobreviviste ' + t.toFixed(1) + ' s' + (rec ? ' · ¡nuevo récord!' : ''), reward: g, again: true }); }
}

// ───────────────────────── 5) MODO CAOS (fiesta del admin, en vivo) ─────────────────────────
// Arena oculta: solo se entra cuando el administrador envía a todos (ver mundo3d.html / index.html).
// env.chaos (inyectado por mundo3d.html) = { pid, isOwner(), queue:[], peers:{}, send(o), sendPos(o) }
const THEME_COLORS = {
  party: { a: [0.11, 0.05, 0.3], b: [0.42, 0.08, 0.5], dome: [[0.03, 0.01, 0.1], [0.24, 0.05, 0.28]], light: [0xff3df0, 0x3dc7ff, 0xffe03d] },
  crab: { a: [0.0, 0.14, 0.22], b: [0.0, 0.28, 0.38], dome: [[0.02, 0.05, 0.09], [0.1, 0.22, 0.3]], light: [0xff8a3d, 0x3dc7ff, 0xffe060] },
  candy: { a: [0.3, 0.1, 0.22], b: [0.55, 0.26, 0.4], dome: [[0.08, 0.02, 0.1], [0.32, 0.14, 0.26]], light: [0xff6bd6, 0x6bd6ff, 0xfff066] },
  relax: { a: [0.17, 0.1, 0.05], b: [0.26, 0.15, 0.07], dome: [[0.03, 0.02, 0.02], [0.16, 0.09, 0.05]], light: [0xffaa55, 0xff8844, 0xffcc88] }
};
function caosFloorShader() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uBeat: { value: 0 }, uDanger: { value: 0 }, uColA: { value: new THREE.Vector3(...THEME_COLORS.party.a) }, uColB: { value: new THREE.Vector3(...THEME_COLORS.party.b) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uT, uBeat, uDanger; uniform vec3 uColA, uColB;
      void main(){
        vec2 p = (vUv - 0.5) * 2.0; float r = length(p);
        float gx = abs(fract(p.x*7.0+uT*0.18)-0.5), gy = abs(fract(p.y*7.0+uT*0.18)-0.5);
        float grid = smoothstep(0.47,0.5,max(gx,gy));
        vec3 col = mix(uColA,uColB,0.5+0.5*sin(uT*0.5+r*5.0)) * (0.3+0.16*uBeat) + vec3(0.9,0.82,0.95)*grid*(0.22+0.22*uBeat);
        float safeR = mix(1.08, 0.12, uDanger);
        float dmix = smoothstep(safeR-0.06, safeR+0.04, r);
        vec3 dcol = mix(vec3(0.8,0.18,0.02), vec3(0.85,0.62,0.06), 0.5+0.5*sin(uT*9.0));
        col = mix(col, dcol*(0.95+0.25*sin(uT*11.0)), dmix*0.9);
        col *= smoothstep(1.08,0.65,r);
        gl_FragColor = vec4(col,1.0);
      }`
  });
}
function caosDome() {
  const p = THEME_COLORS.party.dome;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uT: { value: 0 }, uTop: { value: new THREE.Vector3(...p[0]) }, uBot: { value: new THREE.Vector3(...p[1]) } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 uTop, uBot; void main(){ float h = normalize(vP).y*0.5+0.5; vec3 col = mix(uBot, uTop, h); col += vec3(1.0,0.55,0.85) * pow(max(0.0, sin(uT*0.08 + vP.x*0.01)), 10.0) * 0.08; gl_FragColor = vec4(col,1.0); }`
  });
  return new THREE.Mesh(new THREE.SphereGeometry(420, 20, 14), mat);
}
function caosEmbers(n, spread) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vel = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * spread; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * spread; vel[i] = 0.6 + Math.random() * 1.4; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, color: 0xffe6f5, transparent: true, opacity: 0.45, depthWrite: false }));
  pts.userData.vel = vel; return pts;
}
// ───── decorados por tema (se intercambian al cambiar de canción) ─────
function crabMesh() {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), toon(0xff5a3d)); body.scale.set(1, 0.6, 1.2); g.add(body);
  [-1, 1].forEach(s => { const claw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.42), toon(0xff7a5a)); claw.position.set(s * 0.65, 0.05, 0.35); claw.rotation.y = s * 0.4; g.add(claw); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 6), toon(0xff5a3d)); arm.position.set(s * 0.42, 0, 0.2); arm.rotation.z = s * 0.8; g.add(arm); });
  for (let i = -1; i <= 1; i += 2) for (let j = 0; j < 2; j++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), toon(0xd8482e)); leg.position.set(i * 0.5, -0.15, -0.1 + j * 0.3); leg.rotation.z = i * 0.9; g.add(leg); }
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); e1.position.set(-0.18, 0.4, 0.5); const e2 = e1.clone(); e2.position.x = 0.18; g.add(e1, e2);
  g.position.y = 0.4; return g;
}
function buildCrabTheme(W, HALF, ARENA_R) {
  const grp = new THREE.Group();
  const sea = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R * 3.2, 48), new THREE.MeshBasicMaterial({ color: 0x0c6a8a, transparent: true, opacity: 0.9 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.6; grp.add(sea);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, r = ARENA_R * (1.35 + (i % 2) * 0.35); const isl = new THREE.Mesh(new THREE.CylinderGeometry(5 + (i % 3) * 1.5, 6 + (i % 3) * 1.5, 1.4, 16), toon(0xe0c878)); isl.position.set(Math.cos(a) * r, -0.6, Math.sin(a) * r); grp.add(isl); const palm = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3, 8), toon(0x2fb35a)); palm.position.set(isl.position.x, 1.6, isl.position.z); grp.add(palm); }
  const crabs = [];
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.4, r = HALF * (0.4 + 0.3 * (i % 2)); const m = crabMesh(); m.position.set(Math.cos(a) * r, 0.4, Math.sin(a) * r); grp.add(m); crabs.push({ m, ph: Math.random() * 6, cd: 2 + Math.random() * 3, lunge: 0 }); }
  grp.userData.crabs = crabs;
  return grp;
}
function updateCrabTheme(grp, dt, hero, env, blowUpFn) {
  const crabs = grp.userData.crabs; if (!crabs) return;
  crabs.forEach(c => {
    c.ph += dt * 3;
    if (c.lunge > 0) { c.lunge -= dt; const k = 1 - Math.abs(c.lunge - 0.25) / 0.25; c.m.scale.setScalar(1 + Math.max(0, k) * 0.5); if (c.lunge <= 0) c.m.scale.setScalar(1); }
    else { c.m.rotation.z = Math.sin(c.ph) * 0.18; c.m.position.y = 0.4 + Math.abs(Math.sin(c.ph * 2)) * 0.08; c.cd -= dt; if (c.cd <= 0 && !hero._boom) { const d = Math.hypot(hero.p.x - c.m.position.x, hero.p.z - c.m.position.z); if (d < 3.4) { c.lunge = 0.5; c.cd = 4 + Math.random() * 3; env.sfx('tick'); blowUpFn(hero, { x: hero.p.x - c.m.position.x, z: hero.p.z - c.m.position.z }, 48); } else c.cd = 0.6 + Math.random() * 0.8; } }
  });
}
function candyProp(kind, color) {
  const g = new THREE.Group();
  if (kind === 'lolli') { const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 8), toon(0xffffff)); stick.position.y = 1.2; const swirl = new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.22, 48, 8, 2, 3), toon(color)); swirl.position.y = 2.6; g.add(stick, swirl); }
  else if (kind === 'gum') { const b = new THREE.Mesh(new THREE.ConeGeometry(1, 1.6, 16), toon(color)); b.position.y = 0.8; g.add(b); }
  else { const c1 = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.18, 8, 16, Math.PI), toon(color)); c1.position.y = 2; c1.rotation.z = Math.PI; const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2, 8), toon(0xffffff)); c2.position.y = 1; g.add(c1, c2); }
  return g;
}
function buildCandyTheme(W, HALF, ARENA_R) {
  const grp = new THREE.Group(); const kinds = ['lolli', 'gum', 'cane']; const cols = [0xff5a9d, 0xffd400, 0x5ad1ff, 0x9d5aff, 0x5aff8f];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = ARENA_R * 0.92; const p = candyProp(kinds[i % 3], cols[i % cols.length]); const s = 0.9 + Math.random() * 0.6; p.scale.setScalar(s); p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.rotation.y = Math.random() * 6; grp.add(p); }
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 1, 24), toon(0xff8fd0)); stage.position.set(0, -0.5, -ARENA_R * 0.72); grp.add(stage);
  const booth = new THREE.Mesh(new THREE.BoxGeometry(4, 1.4, 1.6), toon(0xffffff)); booth.position.set(0, 0.7, -ARENA_R * 0.72); grp.add(booth);
  [-1, 1].forEach(s => { const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 12), toon(0xff5a9d)); knob.rotation.x = Math.PI / 2; knob.position.set(s * 1.1, 1.5, -ARENA_R * 0.72 + 0.7); grp.add(knob); });
  return grp;
}
function buildRelaxTheme(W, HALF, ARENA_R) {
  const grp = new THREE.Group(); const N = 14;
  for (let i = 0; i < N; i++) { if (i % 4 === 0) continue; const a = (i / N) * Math.PI * 2; const wall = new THREE.Mesh(new THREE.BoxGeometry(ARENA_R * 0.42, 2.6, 0.5), toon(0x8a5a35)); wall.position.set(Math.cos(a) * ARENA_R * 0.98, 1.3, Math.sin(a) * ARENA_R * 0.98); wall.rotation.y = a + Math.PI / 2; grp.add(wall); }
  const fireBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.7, 10), toon(0x5a5a5a)); fireBase.position.set(0, -0.15, -8); grp.add(fireBase);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85 })); flame.position.set(0, 0.8, -8); grp.add(flame); grp.userData.flame = flame;
  const fl = new THREE.PointLight(0xff8a3d, 2, 14); fl.position.set(0, 1.4, -8); grp.add(fl); grp.userData.fireLight = fl;
  const sofaCol = 0x7a3d2a; [[-6, 6, 0], [-6, -6, Math.PI / 2]].forEach(([x, z, ry]) => { const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 1.5), toon(sofaCol)); base.position.set(x, 0.45, z); base.rotation.y = ry; const back = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 0.4), toon(sofaCol)); back.position.set(x, 1.1, z); back.rotation.y = ry; const off = new THREE.Vector3(Math.sin(ry) * 0.55, 0, Math.cos(ry) * 0.55); back.position.sub(off); grp.add(base, back); });
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.15, 16), toon(0x6b4423)); table.position.set(0, 1, 6); grp.add(table);
  for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1, 8), toon(0x4a2f17)); const a = (i / 3) * Math.PI * 2; leg.position.set(Math.cos(a) * 0.9, 0.5, 6 + Math.sin(a) * 0.9); grp.add(leg); }
  return grp;
}
const THEMES = { party: null, crab: { build: buildCrabTheme, update: updateCrabTheme }, candy: { build: buildCandyTheme, update: null }, relax: { build: buildRelaxTheme, update: null } };
// Reconstruye/esparce el robot con su propia data de ensamblaje (la misma que usa la intro) -> "explosión" cómica reutilizable.
function scatterMesh(mesh, u) {
  mesh.traverse(m => { const d = m.userData; if (!d || !d.dir) return; m.position.copy(d.base).addScaledVector(d.dir, u * 2.4); m.rotation.set(d.spin.x * u * 6, d.spin.y * u * 6, d.spin.z * u * 6); });
}
function blowUp(hero, kick, vyOverride) {
  if (hero._boom) return; hero._boom = true; hero.locked = true; hero.inv = 99;
  hero._boomGrav = hero.grav; hero.grav = 32; // la física de la caída cómica siempre usa gravedad normal, aunque esté activo el vuelo
  const a = kick ? Math.atan2(kick.z, kick.x) : Math.random() * Math.PI * 2, sp = kick ? Math.min(14, 5 + Math.hypot(kick.x, kick.z)) : 6 + Math.random() * 4;
  hero.v.set(Math.cos(a) * sp, vyOverride || (13 + Math.random() * 4), Math.sin(a) * sp); hero._boomU = 0; hero._boomAxis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); hero._boomAng = 0; hero._boomSpin = 9 + Math.random() * 6;
}
function stepBoom(hero, dt, env, onLand) {
  if (!hero._boom) return;
  hero._boomU = Math.min(1, hero._boomU + dt * 5); hero._boomAng += dt * hero._boomSpin;
  hero.mesh.rotation.set(hero._boomAxis.x * hero._boomAng, hero._boomAxis.y * hero._boomAng, hero._boomAxis.z * hero._boomAng);
  scatterMesh(hero.mesh, hero._boomU);
  if (hero.ground && hero.v.y === 0) { hero._boom = false; hero.locked = false; hero.inv = 0.6; hero.mesh.rotation.set(0, 0, 0); scatterMesh(hero.mesh, 0); env.sfx('boom'); if (hero._boomGrav != null) { hero.grav = hero._boomGrav; hero._boomGrav = null; } if (onLand) onLand(); }
}
// Fantasma cómico para jugadores conectados (solo cosmético, sin física real)
function peerBoom(gh) { if (gh._boom) return; gh._boom = true; gh._boomT = 0; gh._boomAxis = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); gh._boomSpin = 9 + Math.random() * 6; }
function stepPeerBoom(gh, dt) {
  if (!gh._boom) return; gh._boomT += dt; const t = gh._boomT, dur = 1.15, k = clamp(t / dur, 0, 1);
  const arc = Math.sin(Math.PI * k) * 4.2; gh.mesh.position.y = gh.baseY + arc;
  const u = k < 0.75 ? Math.min(1, k / 0.25) : 0; gh.mesh.rotation.set(gh._boomAxis.x * t * gh._boomSpin, gh._boomAxis.y * t * gh._boomSpin, gh._boomAxis.z * t * gh._boomSpin);
  scatterMesh(gh.mesh, u);
  if (k >= 1) { gh._boom = false; gh.mesh.position.y = gh.baseY; gh.mesh.rotation.set(0, 0, 0); scatterMesh(gh.mesh, 0); }
}

export const SIMON_STEPS = ['¡Salta!', '¡Adelante!', '¡Atrás!', '¡Izquierda!', '¡Derecha!'];
function caos(env) {
  const ARENA_R = 58, HALF = ARENA_R / Math.SQRT2;
  const W = new World(env, { sky: 0x1a0a28, fogNear: 70, fogFar: 320 });
  W.scene.background = null; const domeMesh = caosDome(); W.scene.add(domeMesh); const domeMat = domeMesh.material;
  const embers = caosEmbers(180, ARENA_R * 2.6); W.scene.add(embers);
  W.box(0, -0.5, 0, HALF * 2, 1, HALF * 2, 0x1c0f2e, { noEdge: true });
  const floorMat = caosFloorShader(); const floor = new THREE.Mesh(new THREE.CircleGeometry(ARENA_R, 80), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.03; W.scene.add(floor);
  const lights = [0xff3df0, 0x3dc7ff, 0xffe03d].map((c, i) => { const l = new THREE.PointLight(c, 1.6, ARENA_R * 2.2); l.position.set(0, 14, 0); W.scene.add(l); return { l, ph: i * 2.1, c }; });
  const hero = new Hero(env, W, new THREE.Vector3(0, 0.3, 10), Math.PI); hero.dist = 10; hero.pitch = 0.55;
  hero.mesh.traverse(m => { if (m.material && m.material.color && !m.userData.clonedMat) { m.material = m.material.clone(); m.userData.clonedMat = true; m.userData.baseColor = m.material.color.clone(); } });
  const welcome = label('🎉 MODO CAOS 🎉\nEl admin tiene el control', { w: 7, border: '#ff3df0' }); welcome.position.set(0, 6, 0); W.scene.add(welcome);

  const state = { t: 0, theme: 'party', danger: 0, dangerT: 0, spot: null, pet: null, petGen: 0, petCaught: false, simon: null, vote: null, banner: '', bannerT: 0, warn: '', warnT: 0, disguiseT: 0, giantT: 0, giantMul: 1, frozenT: 0, slowT: 0, flightT: 0, zeroGT: 0, slipT: 0, invertT: 0, adminGranted: false, adminUntil: 0, lastDirectAt: 0 };
  // ───── zonas seguras: aquí no te alcanzan la lava, el Ojo, los rayos, los meteoritos ni los efectos "molestos" ─────
  const SAFE_ZONES = [{ x: HALF * 0.82, z: HALF * 0.82, r: 6 }, { x: -HALF * 0.82, z: -HALF * 0.82, r: 6 }];
  function inSafeZone(h) { return SAFE_ZONES.some(z => Math.hypot(h.p.x - z.x, h.p.z - z.z) < z.r); }
  SAFE_ZONES.forEach(z => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(z.r - 0.25, z.r, 40), new THREE.MeshBasicMaterial({ color: 0x4dffa0, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(z.x, 0.06, z.z); W.scene.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(z.r - 0.25, 40), new THREE.MeshBasicMaterial({ color: 0x1fae6e, transparent: true, opacity: 0.16, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.set(z.x, 0.05, z.z); W.scene.add(disc);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4, px = z.x + Math.cos(a) * (z.r - 0.6), pz = z.z + Math.sin(a) * (z.r - 0.6); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), toon(0xbfffe0)); pole.position.set(px, 1.3, pz); W.scene.add(pole); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(z.r * 0.75, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0x4dffa0, transparent: true, opacity: 0.3 })); roof.position.set(z.x, 2.9, z.z); roof.rotation.y = Math.PI / 4; W.scene.add(roof);
    const tag = label('🛡️ Zona segura', { w: 3.4 }); tag.position.set(z.x, 3.6, z.z); W.scene.add(tag);
  });
  const meteors = [];
  let themeGroup = null;
  function setTheme(id) {
    if (themeGroup) { W.scene.remove(themeGroup); themeGroup = null; }
    state.theme = THEMES[id] ? id : 'party'; const def = THEMES[state.theme];
    if (def) themeGroup = def.build(W, HALF, ARENA_R);
    if (themeGroup) W.scene.add(themeGroup);
    const tc = THEME_COLORS[state.theme] || THEME_COLORS.party;
    floorMat.uniforms.uColA.value.set(tc.a[0], tc.a[1], tc.a[2]); floorMat.uniforms.uColB.value.set(tc.b[0], tc.b[1], tc.b[2]);
    domeMat.uniforms.uTop.value.set(tc.dome[0][0], tc.dome[0][1], tc.dome[0][2]); domeMat.uniforms.uBot.value.set(tc.dome[1][0], tc.dome[1][1], tc.dome[1][2]);
    lights.forEach((o, i) => o.l.color.setHex(tc.light[i] || tc.light[0]));
    banner(state.theme === 'crab' ? '🦀 ¡Islas del Cangrejo!' : state.theme === 'candy' ? '🍬 ¡Candylandia!' : state.theme === 'relax' ? '🪵 Cabaña acogedora' : '🎉 Fiesta YEFREE', 2400);
  }
  const coins = []; const COIN_N = 36;
  for (let i = 0; i < COIN_N; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), new THREE.MeshToonMaterial({ color: 0xffd400, gradientMap: grad(), emissive: 0x996600, emissiveIntensity: 0.22 })); m.visible = false; m.rotation.x = Math.PI / 2; W.scene.add(m); coins.push({ m, vy: 0, live: false }); }
  let petMesh = null;
  const peers = {};

  function banner(txt, ms) { state.banner = txt; state.bannerT = (ms || 2600) / 1000; }
  function warn(txt, ms) { state.warn = txt; state.warnT = (ms || 1800) / 1000; env.sfx('tick'); }

  function spawnCoins(n) { let left = n; for (const c of coins) { if (left <= 0) break; if (c.live) continue; c.live = true; c.m.visible = true; c.m.position.set((Math.random() - 0.5) * HALF * 1.7, 14 + Math.random() * 10, (Math.random() - 0.5) * HALF * 1.7); c.vy = -(3 + Math.random() * 2); left--; } }
  let coinsGot = 0, coinCap = 18;
  function updateCoins(dt) {
    coins.forEach(c => { if (!c.live) return; c.m.position.y += c.vy * dt; c.m.rotation.y += dt * 4;
      if (c.m.position.y < 0.3) { c.live = false; c.m.visible = false; return; }
      if (!hero._boom && Math.hypot(hero.p.x - c.m.position.x, hero.p.z - c.m.position.z) < 1.3 && Math.abs(hero.p.y - c.m.position.y) < 1.8) { c.live = false; c.m.visible = false; if (coinsGot < coinCap) { coinsGot++; env.reward(1); env.sfx('coin'); } }
    });
  }

  function recolorDisguise(on) { hero.mesh.traverse(m => { if (!m.userData.clonedMat) return; if (on) m.material.color.setHSL(Math.random(), 0.85, 0.55); else m.material.color.copy(m.userData.baseColor); }); }

  function ensurePeer(id, d) {
    let gh = peers[id]; if (!gh) { const mesh = env.makeRobot(); mesh.scale.setScalar(1.7); W.scene.add(mesh); const tag = label(d.n || '?', { w: 3.2 }); tag.position.set(0, 2.5, 0); mesh.add(tag); gh = peers[id] = { mesh, x: d.x || 0, y: d.y || 0.3, z: d.z || 0, yaw: d.yaw || 0, baseY: d.y || 0.3, last: performance.now() }; }
    gh.tx = d.x; gh.ty = d.y; gh.tz = d.z; gh.tyaw = d.yaw; gh.last = performance.now(); gh.n = d.n;
    return gh;
  }
  function pruneAndStepPeers(dt) {
    const now = performance.now();
    for (const id in peers) { const gh = peers[id]; if (now - gh.last > 7000) { W.scene.remove(gh.mesh); delete peers[id]; continue; }
      if (gh.tx != null) { gh.x += (gh.tx - gh.x) * Math.min(1, dt * 8); gh.y += (gh.ty - gh.y) * Math.min(1, dt * 8); gh.z += (gh.tz - gh.z) * Math.min(1, dt * 8); gh.yaw += (((gh.tyaw - gh.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 8); gh.baseY = gh.y; }
      if (!gh._boom) { gh.mesh.position.set(gh.x, gh.y, gh.z); gh.mesh.rotation.y = gh.yaw; } stepPeerBoom(gh, dt);
    }
  }

  function goldenPetPos(t) { const w1 = 0.33, w2 = 0.5; return new THREE.Vector3(Math.cos(t * w1) * HALF * 0.75, 1.1 + Math.sin(t * 1.3) * 0.3, Math.sin(t * w2) * HALF * 0.75); }
  function spawnPet(ts) { state.pet = { ts, gen: ++state.petGen }; state.petCaught = false; if (!petMesh) { petMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), new THREE.MeshToonMaterial({ color: 0xffe060, gradientMap: grad(), emissive: 0xffaa00, emissiveIntensity: 0.9 })); W.scene.add(petMesh); } petMesh.visible = true; banner('✨ ¡Mascota dorada suelta! ¡Atrápala!', 3000); }
  function despawnPet() { state.pet = null; if (petMesh) petMesh.visible = false; }

  // ───── lluvia de meteoritos ─────
  function pickMeteorSpot() { for (let tries = 0; tries < 12; tries++) { const x = (Math.random() - 0.5) * HALF * 1.6, z = (Math.random() - 0.5) * HALF * 1.6; if (!SAFE_ZONES.some(s => Math.hypot(x - s.x, z - s.z) < s.r + 3)) return { x, z }; } return { x: 0, z: 0 }; }
  function spawnMeteorWave(n) {
    for (let i = 0; i < (n || 6); i++) {
      setTimeout0(i * 420 + Math.random() * 300, () => {
        const { x, z } = pickMeteorSpot();
        const warnRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 24), new THREE.MeshBasicMaterial({ color: 0xff3d1a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); warnRing.rotation.x = -Math.PI / 2; warnRing.position.set(x, 0.1, z); W.scene.add(warnRing);
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), toon(0x5a3d2a)); rock.position.set(x, 34, z); W.scene.add(rock);
        meteors.push({ rock, warnRing, x, z, vy: -22, t: 0, landed: false });
      });
    }
  }
  function updateMeteors(dt) {
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i]; m.t += dt; m.warnRing.material.opacity = 0.5 + 0.4 * Math.sin(m.t * 16); m.warnRing.scale.setScalar(1 + 0.08 * Math.sin(m.t * 16));
      if (!m.landed) {
        m.rock.position.y += m.vy * dt; m.rock.rotation.x += dt * 3; m.rock.rotation.z += dt * 2.4;
        if (m.rock.position.y <= 0.9) {
          m.landed = true; m.rock.position.y = 0.9; env.sfx('boom');
          if (!hero._boom && !inSafeZone(hero)) { const d = Math.hypot(hero.p.x - m.x, hero.p.z - m.z); if (d < 2.6) blowUp(hero, { x: hero.p.x - m.x, z: hero.p.z - m.z }); }
          setTimeout0(900, () => { W.scene.remove(m.rock); W.scene.remove(m.warnRing); const idx = meteors.indexOf(m); if (idx >= 0) meteors.splice(idx, 1); });
        }
      }
    }
  }
  function simonStart(ts, steps) { state.simon = { ts, steps, idx: -1, failed: false }; }
  function simonCurrentIdx(now) { const s = state.simon; if (!s) return -1; return Math.floor((now - s.ts) / 2000); }

  function applyEvent(ev) {
    const now = Date.now(); const delay = (ms) => Math.max(0, (ev.ts + ms) - now);
    // El "sync" periódico viaja con una foto de hace hasta ~2.5s: si mientras tanto ya llegó (o está por
    // llegar en este mismo lote) un comando directo más nuevo, ese sync está desactualizado y lo ignoramos
    // entero — así nunca pisa por accidente algo que el admin acaba de cambiar.
    if (ev.id === 'sync') { if (ev.ts && ev.ts < state.lastDirectAt) return; }
    else state.lastDirectAt = Math.max(state.lastDirectAt || 0, ev.ts || now);
    switch (ev.id) {
      case 'coinRain': banner('🪙 ¡Lluvia de monedas!', 2200); env.sfx('coin'); spawnCoins(28); coinsGot = 0; coinCap = 18; break;
      case 'lavaFloor': warn('🌋 ¡El suelo se va a poner peligroso!', 2000); state.dangerT = delay(2000) / 1000 + 22; state.dangerStart = true; break;
      case 'lavaOff': state.danger = 0; state.dangerT = 0; state.dangerStart = false; break;
      case 'flight': warn('🕊️ ¡Modo vuelo!', 1200); setTimeout0(delay(1200), () => { hero.grav = 0; banner('🕊️ ¡Vuela! Mantén presionado saltar para subir', 2400); }); state.flightT = state.t + delay(1200) / 1000 + 12; break;
      case 'flightOff': state.flightT = 0; hero.grav = 32; break;
      case 'giant': warn(ev.v === 'tiny' ? '🐜 ¡Vas a ser diminuto!' : '🦣 ¡Vas a ser gigante!', 1400); setTimeout0(delay(1400), () => { state.giantMul = ev.v === 'tiny' ? 0.5 : 3.2; hero.mesh.scale.setScalar(1.7 * state.giantMul); hero.speed = 7.6 / state.giantMul; banner(ev.v === 'tiny' ? '🐜 ¡Diminuto!' : '🦣 ¡Gigante!', 2000); }); state.giantT = state.t + delay(1400) / 1000 + 9; break;
      case 'giantOff': state.giantT = 0; state.giantMul = 1; hero.mesh.scale.setScalar(1.7); hero.speed = 7.6; break;
      case 'freeze': warn('🥶 ¡Se va a congelar todo!', 1200); setTimeout0(delay(1200), () => { hero.locked = true; banner('🥶 ¡Congelado!', 2000); }); state.frozenT = state.t + delay(1200) / 1000 + 4; break;
      case 'freezeOff': state.frozenT = 0; hero.locked = false; break;
      case 'lightning': { const zones = ev.zones || [[0, 0]]; warn('⚡ ¡Rayos en camino!', 1600); setTimeout0(delay(1600), () => { env.sfx('boom'); if (inSafeZone(hero)) return; zones.forEach(([zx, zz]) => { if (Math.hypot(hero.p.x - zx, hero.p.z - zz) < 3.2) { if (hero.locked && state.frozenT > state.t) blowUp(hero); else blowUp(hero, { x: hero.p.x - zx, z: hero.p.z - zz }); } }); }); break; }
      case 'zeroG': warn('🌌 ¡Gravedad cero en camino!', 1200); setTimeout0(delay(1200), () => { hero.grav = 4; banner('🌌 ¡Gravedad cero! Flotas con cada salto', 2400); }); state.zeroGT = state.t + delay(1200) / 1000 + 11; break;
      case 'zeroGOff': state.zeroGT = 0; if (!(state.flightT && state.t < state.flightT)) hero.grav = 32; break;
      case 'slippery': warn('🧊 ¡El suelo se va a poner resbaladizo!', 1000); setTimeout0(delay(1000), () => { hero.friction = 0.1; banner('🧊 ¡Piso resbaladizo!', 2000); }); state.slipT = state.t + delay(1000) / 1000 + 10; break;
      case 'slipperyOff': state.slipT = 0; hero.friction = 1; break;
      case 'invertControls': warn('🔄 ¡Van a invertir tus controles!', 1000); setTimeout0(delay(1000), () => { hero.invert = -1; banner('🔄 ¡Controles invertidos!', 2000); }); state.invertT = state.t + delay(1000) / 1000 + 9; break;
      case 'invertControlsOff': state.invertT = 0; hero.invert = 1; break;
      case 'meteorRain': warn('☄️ ¡Lluvia de meteoritos!', 1600); setTimeout0(delay(1600), () => { banner('☄️ ¡Cuidado arriba!', 2600); spawnMeteorWave(6); }); break;
      case 'sync': {
        // "Ponerse al día": el sync SOLO enciende efectos que estén activos globalmente y que a este
        // cliente (recién unido o recién reiniciado) le falten — nunca los apaga. Así, si un sync algo
        // desfasado llega justo después de un comando directo más reciente (ej. el admin acaba de activar
        // algo), nunca lo cancela por error; lo que sí se apaga, se apaga siempre por su propio comando
        // directo (xxxOff) o porque su temporizador expira solo.
        const adopt = (flag, onFn, curActive) => { if (flag && !curActive) onFn(); };
        if (ev.theme && ev.theme !== state.theme) setTheme(ev.theme);
        adopt(ev.flight, () => { hero.grav = 0; state.flightT = state.t + 16; }, !!(state.flightT && state.t < state.flightT));
        adopt(!!ev.giant, () => { state.giantMul = ev.giant === 'tiny' ? 0.5 : 3.2; hero.mesh.scale.setScalar(1.7 * state.giantMul); hero.speed = 7.6 / state.giantMul; state.giantT = state.t + 16; }, !!(state.giantT && state.t < state.giantT));
        adopt(ev.freeze, () => { hero.locked = true; state.frozenT = state.t + 16; }, !!(state.frozenT && state.t < state.frozenT));
        adopt(ev.slowmo, () => { state.slowT = state.t + 16; }, !!(state.slowT && state.t < state.slowT));
        adopt(ev.disguise, () => { recolorDisguise(true); state.disguiseT = state.t + 16; }, !!(state.disguiseT && state.t < state.disguiseT));
        adopt(ev.lava, () => { state.dangerStart = true; state.dangerT = 22; }, !!state.dangerStart);
        adopt(ev.zeroG, () => { hero.grav = 4; state.zeroGT = state.t + 16; }, !!(state.zeroGT && state.t < state.zeroGT));
        adopt(ev.slippery, () => { hero.friction = 0.1; state.slipT = state.t + 16; }, !!(state.slipT && state.t < state.slipT));
        adopt(ev.invert, () => { hero.invert = -1; state.invertT = state.t + 16; }, !!(state.invertT && state.t < state.invertT));
        break;
      }
      case 'slowmo': warn('🐌 ¡Cámara lenta!', 1000); setTimeout0(delay(1000), () => banner('🐌 Cámara lenta', 1800)); state.slowT = state.t + delay(1000) / 1000 + 7; break;
      case 'slowmoOff': state.slowT = 0; break;
      case 'disguise': setTimeout0(delay(600), () => { recolorDisguise(true); banner('🎭 ¡Disfraz al azar!', 2000); }); state.disguiseT = state.t + delay(600) / 1000 + 9; break;
      case 'disguiseOff': state.disguiseT = 0; recolorDisguise(false); break;
      case 'mixTeleport': setTimeout0(delay(500), () => { const a = Math.random() * Math.PI * 2, r = Math.random() * HALF * 0.8; hero.respawn(new THREE.Vector3(Math.cos(a) * r, 1.5, Math.sin(a) * r)); env.sfx('jump'); banner('🌀 ¡Teletransportado!', 1600); }); break;
      case 'eye': state.spot = { x: ev.x * HALF, z: ev.z * HALF, t: 0 }; break;
      case 'eyeOff': state.spot = null; break;
      case 'goldenPet': spawnPet(ev.ts); break;
      case 'petCaught': if (state.pet && state.pet.gen === ev.gen && !state.petCaught) { state.petCaught = true; despawnPet(); banner('✨ ¡' + (ev.n || '?') + ' atrapó la mascota dorada!', 2600); if (ev.i === env.chaos.pid) env.reward(80); } break;
      case 'simon': simonStart(ev.ts, ev.steps); break;
      case 'boom': if (!inSafeZone(hero)) blowUp(hero); banner('💥 ¡El admin te hizo explotar!', 1800); break;
      case 'boomAll': if (!inSafeZone(hero)) blowUp(hero); banner('💥 ¡BOOM! El admin activó el caos total', 2000); break;
      case 'vote': state.vote = { ts: ev.ts, opts: ev.opts, picks: {} }; break;
      case 'votePick': if (state.vote && ev.ts === state.vote.ts) state.vote.picks[ev.i] = ev.pick; break;
      case 'theme': setTheme(ev.theme || 'party'); break;
    }
  }
  const pendingTimers = [];
  function setTimeout0(msDelay, fn) { pendingTimers.push({ at: performance.now() + Math.max(0, msDelay), fn }); }
  function tickTimers() { const now = performance.now(); for (let i = pendingTimers.length - 1; i >= 0; i--) if (now >= pendingTimers[i].at) { const t = pendingTimers.splice(i, 1)[0]; try { t.fn(); } catch (e) { } } }

  let posT = 0;
  return {
    scene: W.scene, camera: W.camera, hero,
    update(dt) {
      state.t += dt; W.t += dt;
      while (env.chaos.queue.length) applyEvent(env.chaos.queue.shift());
      tickTimers();
      floorMat.uniforms.uT.value = state.t; floorMat.uniforms.uBeat.value = 0.5 + 0.5 * Math.sin(state.t * 2.4);
      domeMat.uniforms.uT.value = state.t;
      lights.forEach((o, i) => { o.ph += dt * 0.6; o.l.position.set(Math.cos(o.ph) * ARENA_R * 0.45, 11 + Math.sin(o.ph * 1.3) * 3, Math.sin(o.ph) * ARENA_R * 0.45); });
      const pos = embers.geometry.attributes.position, vel = embers.userData.vel;
      for (let i = 0; i < vel.length; i++) { let y = pos.array[i * 3 + 1] + vel[i] * dt; if (y > 30) y = 0; pos.array[i * 3 + 1] = y; } pos.needsUpdate = true;
      if (themeGroup) { if (themeGroup.userData.flame) { const f = themeGroup.userData.flame; f.scale.y = 1 + Math.sin(state.t * 9) * 0.18; f.scale.x = 1 + Math.sin(state.t * 13) * 0.1; if (themeGroup.userData.fireLight) themeGroup.userData.fireLight.intensity = 1.6 + Math.sin(state.t * 11) * 0.5; } const th = THEMES[state.theme]; if (th && th.update) th.update(themeGroup, dt, hero, env, blowUp); }

      if (state.dangerStart) { state.dangerT -= dt; state.danger = clamp(1 - state.dangerT / 22, 0, 1); if (state.dangerT <= 0) { state.dangerStart = false; state.danger = 0; } }
      floorMat.uniforms.uDanger.value = state.danger;
      if (state.danger > 0.02 && !hero._boom && !inSafeZone(hero)) { const r = Math.hypot(hero.p.x, hero.p.z), safeR = ARENA_R * Math.max(0.12, 1 - state.danger); if (r > safeR) { hero._outT = (hero._outT || 0) + dt; if (hero._outT > 1.1) blowUp(hero); } else hero._outT = 0; } else hero._outT = 0;
      if (state.flightT && state.t > state.flightT) { state.flightT = 0; if (!(state.zeroGT && state.t < state.zeroGT)) hero.grav = 32; }
      if (state.zeroGT && state.t > state.zeroGT) { state.zeroGT = 0; if (!(state.flightT && state.t < state.flightT)) hero.grav = 32; }
      if (state.slipT && state.t > state.slipT) { state.slipT = 0; hero.friction = 1; }
      if (state.invertT && state.t > state.invertT) { state.invertT = 0; hero.invert = 1; }
      if (state.giantT && state.t > state.giantT) { state.giantMul = 1; hero.mesh.scale.setScalar(1.7); hero.speed = 7.6; state.giantT = 0; }
      if (state.frozenT && state.t > state.frozenT) { hero.locked = false; state.frozenT = 0; }
      if (state.disguiseT && state.t > state.disguiseT) { recolorDisguise(false); state.disguiseT = 0; }
      const slow = (state.slowT && state.t < state.slowT) ? 0.3 : 1;
      const inJump = env.input.jumpHit, inX = env.input.move.x, inY = env.input.move.y, inJumpHeld = !!env.input.jumpHeld; // capturar antes de que Hero los consuma, para Simón Dice y vuelo

      if (state.flightT && state.t < state.flightT && !hero._boom) hero.v.y = approach(hero.v.y, inJumpHeld ? 9.5 : -1.6, dt * 22);
      hero.update(dt * slow); stepBoom(hero, dt, env); // ¡OJO! hero.update() SIEMPRE debe llamarse (incluso durante una explosión): ahí vive toda la física (gravedad, suelo, cámara). Si se salta, el jugador queda congelado para siempre girando en el aire.
      updateCoins(dt); updateMeteors(dt);
      if (hero.p.y < -10 && !hero._boom) blowUp(hero);

      if (state.spot && !inSafeZone(hero)) { const d = Math.hypot(hero.p.x - state.spot.x, hero.p.z - state.spot.z); if (d < 3.6 && !hero._boom) { hero._spotT = (hero._spotT || 0) + dt; if (hero._spotT > 3) { blowUp(hero); hero._spotT = 0; banner('👁️ ¡El Ojo del Admin te atrapó!', 2000); } } else hero._spotT = 0; } else hero._spotT = 0;

      // ───── Admin por 60 segundos: sobrevive la fiesta un rato y gana un mini-panel propio ─────
      if (!state.adminGranted && state.t > 75) { state.adminGranted = true; state.adminUntil = state.t + 60; banner('🎖️ ¡ADMIN POR 60 SEGUNDOS! Mira tu mini-panel', 3200); env.reward(40); env.sfx('win'); }
      if (state.adminUntil && state.t > state.adminUntil) state.adminUntil = 0;

      if (state.pet) { const p = goldenPetPos((Date.now() - state.pet.ts) / 1000); if (petMesh) { petMesh.position.copy(p); petMesh.rotation.y += dt * 3; petMesh.position.y += Math.sin(state.t * 4) * 0.15; } if (!state.petCaught && !hero._boom && petMesh && hero.p.distanceTo(p) < 1.6) { state.petCaught = true; env.chaos.send({ id: 'petCaught', gen: state.pet.gen, i: env.chaos.pid, n: env.chaos.name || '?' }); } }

      if (state.simon) {
        const idx = simonCurrentIdx(Date.now()); const s = state.simon;
        if (idx >= 0 && idx < s.steps.length && idx !== s.idx) { s.idx = idx; s.ok = false; banner('🔁 ' + s.steps[idx], 1900); }
        if (idx >= 0 && idx < s.steps.length && !s.ok && !hero._boom) { const need = s.steps[idx]; const got = (need === '¡Salta!' && inJump) || (need === '¡Adelante!' && inY > 0.5) || (need === '¡Atrás!' && inY < -0.5) || (need === '¡Izquierda!' && inX < -0.5) || (need === '¡Derecha!' && inX > 0.5); if (got) s.ok = true; }
        if (idx >= 0 && idx < s.steps.length) { const stepEnd = s.ts + (idx + 1) * 2000; if (Date.now() > stepEnd - 40 && !s.ok && !s['f' + idx] && !hero._boom) { s['f' + idx] = true; blowUp(hero); banner('💥 ¡Fallaste el Simón Dice!', 2000); } }
        if (idx >= s.steps.length) { if (!s._done) { s._done = true; banner('🏆 ¡Completaste el Simón Dice!', 2000); env.reward(15); } state.simon = null; }
      }

      if (state.vote && env.chaos.isOwner()) { if (Date.now() - state.vote.ts > 6200 && !state.vote._fired) { state.vote._fired = true; const tally = {}; Object.values(state.vote.picks).forEach(p => tally[p] = (tally[p] || 0) + 1); let best = state.vote.opts[0], bn = -1; state.vote.opts.forEach(o => { if ((tally[o.id] || 0) > bn) { bn = tally[o.id] || 0; best = o; } }); env.chaos.send(Object.assign({ ts: Date.now() }, best.ev)); state.vote = null; } }

      posT -= dt; if (posT <= 0) { posT = 0.12; env.chaos.sendPos({ x: hero.p.x, y: hero.p.y, z: hero.p.z, yaw: hero.face }); }
      for (const id in env.chaos.peers) ensurePeer(id, env.chaos.peers[id]);
      pruneAndStepPeers(dt);

      if (state.bannerT > 0) state.bannerT -= dt; if (state.warnT > 0) state.warnT -= dt;
      const peerN = Object.keys(peers).length;
      let h = '🎉 <b>MODO CAOS</b> · ' + Math.floor(state.t) + ' s';
      if (env.chaos.room) h += ' · <span style="opacity:.75">Sala ' + esc(env.chaos.room) + '</span>';
      if (state.warnT > 0) h += '<br><span style="color:#ffb020">⚠️ ' + esc(state.warn) + '</span>';
      else if (state.bannerT > 0) h += '<br><span style="color:#ffe060">' + esc(state.banner) + '</span>';
      h += '<br><span style="opacity:.8">👥 ' + (peerN + 1) + ' en la fiesta</span>';
      env.hud(h);
    },
    status() {
      return {
        theme: state.theme,
        flight: !!(state.flightT && state.t < state.flightT),
        giant: (state.giantT && state.t < state.giantT) ? (state.giantMul > 1 ? 'giant' : 'tiny') : null,
        freeze: !!(state.frozenT && state.t < state.frozenT),
        slowmo: !!(state.slowT && state.t < state.slowT),
        disguise: !!(state.disguiseT && state.t < state.disguiseT),
        lava: !!state.dangerStart,
        eye: !!state.spot,
        zeroG: !!(state.zeroGT && state.t < state.zeroGT),
        slippery: !!(state.slipT && state.t < state.slipT),
        invert: !!(state.invertT && state.t < state.invertT),
        tempAdmin: state.adminUntil ? Math.max(0, Math.ceil(state.adminUntil - state.t)) : 0,
        peers: Object.keys(peers).length + 1
      };
    },
    applyLocalEvent(ev) { applyEvent(ev); },
    dispose() { for (const id in peers) W.scene.remove(peers[id].mesh); W.dispose(); }
  };
}
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// ───────────────────────── Catálogo ─────────────────────────
export const GAMES = [
  { id: 'party', builtin: true, url: 'party.html?v=2026.12.27-a', thumb: 'party-mini.jpg', rw: 'Hasta 60', cat: 'fiesta', name: 'YEFREE Party', emoji: '🎲', c: ['#ffc52e', '#ff4b3e'], desc: 'Un tablero con dados y 10 minijuegos rápidos para 4. Recorre la isla, junta tuercas, compra coronas y gánales a tus amigos en cada ronda. Juega en línea o contra bots.', how: 'Tira el dado y avanza. Cada corona cuesta 20 tuercas y al terminar la ronda hay un minijuego para ganar más. Gana quien tenga más coronas; si hay empate, deciden las tuercas.', ctl: [['Tirar el dado y elegir', 'Clic, barra espaciadora o Enter'], ['Moverte en los minijuegos', 'W A S D o flechas'], ['Acción del minijuego', 'Barra espaciadora'], ['En el celular', 'Palanca a la izquierda · botón a la derecha']], reward: 'Según tu puesto: 60, 45, 32 o 22 monedas por fiesta. En las de 4 rondas se paga menos. Practicar un minijuego no da monedas.' },
  { id: 'kart', builtin: true, url: 'kart.html?v=2026.12.25-g', thumb: 'kart-mini.jpg', rw: 'Hasta 60', cat: 'carreras', name: 'YEFREE Kart', emoji: '🏎️', c: ['#ffc93d', '#1b2350'], desc: 'Carreras de robots con derrapes, turbos y objetos para lanzar: bolas de nieve, pizzas, cohetes, meteoritos y más. Cuatro pistas de los mundos de YEFREE, con un rizo de cabeza en los anillos de Saturno. Corre contra bots, haz la copa, baja tu marca o crea una sala en línea de hasta 8 personas.', how: 'Mantén el derrape mientras doblas hasta ver chispas y suéltalo para salir disparado. Pasa por las cajas para conseguir un objeto. Con tus monedas compras karts y ruedas en el garaje.', ctl: [['Doblar', 'A y D o flechas'], ['Acelerar y frenar', 'W y S · acelera solo si no tocas nada'], ['Derrape y salto', 'Barra espaciadora'], ['Objeto', 'E lo usa · Q lo tira hacia atrás'], ['Mirar atrás y pausa', 'C · P'], ['En el celular', 'Desliza a la izquierda para doblar · botones a la derecha'], ['Con mando', 'Palanca izquierda · RB derrapa · X usa el objeto']], reward: 'De 12 a 60 monedas por carrera según tu puesto y lo que juntes en la pista, y un premio extra por el podio de la copa' },
  { id: 'torre', builtin: true, url: 'torre.html?v=2026.12.25-g', thumb: 'torre-mini.jpg', rw: 'Hasta 60', cat: 'survival', name: 'Torre de Robots', emoji: '🗼', c: ['#ff5f8f', '#5a3fc0'], desc: 'Hasta 12 robots suben a la vez por una torre que se derrumba desde abajo. Salta entre plataformas móviles, hielo, martillos y resortes, empuja a los demás y llega a la corona. Gana el último en pie.', how: 'Sube hacia la derecha. Lo que tiembla en rojo está por caer. Si te caes, un dron te rescata una sola vez por torre.', ctl: [['Moverte', 'W A S D o flechas'], ['Saltar', 'Barra espaciadora · mantén para saltar más alto'], ['Empujar', 'E o clic'], ['Usar el objeto', 'Q o clic derecho'], ['Cámara', 'Arrastra para mirar · rueda para acercar'], ['En el celular', 'Palanca y botones en pantalla'], ['Con mando', 'Palanca · A salta · X empuja · B usa el objeto']], reward: 'Según tu puesto, los pisos que subas y los rivales que tires (hasta 60 por torre)' },
  { id: 'escondite', builtin: true, url: 'escondite.html?v=2026.12.25-g', thumb: 'escondite-mini.jpg', rw: 'Hasta 60', cat: 'accion', name: 'Escondite Caótico', emoji: '🫥', c: ['#ff4f8b', '#2a1f5c'], desc: 'Conviértete en una silla, un cono o un muñeco de nieve y que nadie te descubra. Los demás te buscan con un lanzador de confeti mientras todo se descontrola: apagones, disfraces gigantes, muebles embrujados y más. Juega en línea con tus amigos o contra bots.', how: 'Si te escondes, apunta a un objeto y pulsa E para convertirte en él. Quédate quieto cerca de otros iguales. Si buscas, dispara a lo que te parezca raro, pero pegarle a un mueble de verdad te quita energía. A quien encuentran pasa a buscar.', ctl: [['Mover', 'W A S D o flechas · barra espaciadora para saltar'], ['Mirar', 'Ratón · rueda para acercar la cámara'], ['Convertirte', 'E o clic · R te gira'], ['Chiflar', 'C da puntos: más si hay un buscador cerca'], ['Señuelo', 'Q deja una copia tuya (dos por ronda)'], ['Buscar', 'Clic dispara confeti · Q usa el radar'], ['Frases y pausa', 'Teclas 1 a 8 o T · P'], ['En el celular', 'Mueve con el dedo izquierdo, mira con el derecho y usa los botones de la derecha']], reward: 'Por sobrevivir, chiflar y encontrar: hasta 20 por ronda, 60 en una partida de tres rondas' },
  { id: 'impostor', builtin: true, url: 'impostor.html?v=2026.12.25-g', thumb: 'impostor-mini.jpg', rw: 'Hasta 60', cat: 'misterio', name: 'El Impostor de la Pizzería', emoji: '🕵️', c: ['#e23b2e', '#3a1a12'], desc: 'Todos cocinan pizzas, pero uno las sabotea a escondidas. Entreguen los pedidos, fíjense en quién hace cosas raras y descúbranlo hablando por el chat. De 4 a 8 cocineros, en línea o contra bots.', how: 'Lleva masa a una mesa, ponle lo que pide la comanda, hornéala y entrégala. Si un cliente se queja, hay reunión: conversen y voten. Si te toca ser el impostor, sabotea sin que te vean.', ctl: [['Caminar', 'W A S D o flechas'], ['Usar', 'E o barra espaciadora: tomar, dejar, hornear, entregar y reparar'], ['Impostor', 'Q abre los sabotajes'], ['Celular', 'Palanca a la izquierda · botones a la derecha']], reward: 'Hasta 60 monedas por partida, según los pedidos, los votos y si ganas' },
  { id: 'perihelio', builtin: true, url: 'perihelio.html?v=2026.12.25-a', thumb: 'perihelio-mini.jpg', rw: 'Hasta 60', cat: 'simulacion', name: 'Perihelio: Simulador Espacial', emoji: '🚀', c: ['#ffb03b', '#0b1d3a'], desc: 'Arma tu cohete pieza por pieza, despega y viaja a la Luna, a Marte, a los anillos de Saturno o a un cometa. El sistema solar está a escala real, con mapas hechos por sondas espaciales, meteoros, asteroides y la física de los viajes de verdad.', how: 'Empieza por la misión Primer salto. Sube la potencia con R, presiona Espacio para despegar e inclina la nave con WASD. Si no sabes cómo llegar a un mundo, el copiloto puede volar por ti.', ctl: [['Volar', 'W A S D o flechas inclinan la nave · Q y E la giran'], ['Motor', 'R y F más y menos potencia · Z máxima · X apagar'], ['Etapas', 'Barra espaciadora suelta la siguiente · P paracaídas · G patas'], ['Estabilizador', 'T lo enciende · 1 a 7 eligen hacia dónde apunta'], ['Mover de lado', 'C enciende los propulsores · I J K L U O'], ['Mapa y tiempo', 'M mapa · coma y punto cambian la velocidad del tiempo'], ['Cámara', 'V cambia de cámara · arrastra para mirar · rueda para acercar'], ['Copiloto', 'Y: despega, viaja y aterriza solo'], ['Astronauta', 'WASD camina · Espacio salta'], ['En el celular', 'Palanca y botones en pantalla'], ['Con mando', 'Palanca izquierda inclina · gatillos cambian la potencia']], reward: 'De 15 a 60 monedas por cada misión nueva, y otra vez por la misión del día' },
  { id: 'golazo', builtin: true, url: 'golazo.html?v=2026.12.24-a', thumb: 'golazo-mini.jpg', rw: 'Hasta 60', cat: 'deportes', name: 'Golazo: Fútbol Ragdoll', emoji: '⚽', c: ['#19a34a', '#0b2f7a'], desc: 'Fútbol 3D con jugadores realistas que tropiezan, chocan y se caen como muñecos. El estadio canta y un relator comenta en vivo lo que hace cada persona. Juega contra los bots, en línea con tus amigos, una tanda de penales o entrena.', how: 'Mete más goles que el rival. Corre con WASD, patea con J, pasa con K, barre con F y salta o cabecea con Espacio. De arquero, elige un lado y pulsa Espacio para atajar.', ctl: [['Correr', 'W A S D o flechas · Shift a toda velocidad · C para caminar'], ['Con la pelota', 'J tiro (mantén para más fuerza) · X + J tiro colocado · K pase · L globo o centro · R regate'], ['Sin la pelota', 'E quitar · F barrida · Q cambiar de jugador · Z pedir la pelota'], ['Pelota en el aire', 'Barra espaciadora salta y cabecea · J volea, palomita o chilena'], ['Atajar', 'G para tomar al arquero · una dirección + barra espaciadora'], ['Deslizarse y caer', 'Shift + C · T'], ['Celebrar', 'Teclas 1 a 0'], ['Cámara y pausa', 'V · P'], ['En el celular', 'Palanca y botones en pantalla'], ['Con mando', 'A pase · B tiro · X globo · Y salto · RT correr']], reward: 'Según el resultado y lo que hagas: goles, asistencias, quites y atajadas (hasta 60 por partido)' },
  { id: 'obby', rw: 'Hasta 50', cat: 'obby', name: 'Obby Arcoíris', emoji: '🌈', c: ['#ff6bd6', '#7a6bff'], desc: 'Salta, esquiva barras giratorias y plataformas que desaparecen. Cada número de nivel genera un recorrido distinto: hay 999.999 niveles.', how: 'Elige un nivel (1–999999). Checkpoints cada 5 etapas.', seeded: true, create: obby, reward: 'Hasta 50 monedas la primera vez por nivel' },
  { id: 'tycoon', rw: 'Hasta 50+', cat: 'tycoon', name: 'Fábrica de Robots Tycoon', emoji: '🏭', c: ['#ffb020', '#ff5a5a'], desc: 'Construye tu fábrica: droppers, pulidora, cinta turbo y una torre de oro. Cambia tu dinero por monedas YEFREE.', how: 'Pisa las plataformas verdes para comprar. Tu progreso se guarda.', create: tycoon, reward: '$50 = 1 moneda · +50 al terminarla' },
  { id: 'isla', rw: '40', cat: 'aventura', name: 'Isla Cristal', emoji: '🏝️', c: ['#3dc7ff', '#5be07a'], desc: 'Explora la isla, reúne 12 cristales, salta sobre los slimes y abre la puerta del tesoro.', how: 'Salta sobre los slimes para derrotarlos. Evita el agua.', create: aventura, reward: '40 monedas la primera vez' },
  { id: 'meteoros', rw: 'Hasta 40', cat: 'survival', name: 'Lluvia de Meteoritos', emoji: '☄️', c: ['#ff7a2f', '#7a2fff'], desc: 'Aguanta todo lo que puedas mientras caen meteoritos y el suelo se rompe.', how: 'Mira los círculos rojos del suelo: ahí va a caer uno.', create: meteoros, reward: '1 moneda cada 4 s (máx. 40)' },
  { id: 'rivals', builtin: true, url: 'arena-caos.html?v=2026.12.25-e', rw: 'Hasta 60', cat: 'accion', name: 'Rivals: Caos Total', emoji: '🔫', c: ['#ff3d6e', '#ffc93d'], desc: 'Shooter 3D en primera persona, todos contra todos, con 167 armas ridículas, construcción estilo Fortnite, tormenta y planeador. Y el admin puede arruinarlo todo en vivo: armas de agua, balas boomerang, cabezones, To Be Continued y 30 eventos más.', how: 'WASD para moverte, ratón para apuntar y disparar, E recoge armas y abre cofres, B construye. Si ganas la ronda, eres el admin durante el primer minuto de la siguiente.', reward: '3 por eliminación + 15 si ganas la ronda (hasta 60 por ronda)' },
  { id: 'caos', hidden: true, cat: '_evento', name: '🎉 Modo Caos', emoji: '🎉', c: ['#ff3df0', '#3dc7ff'], desc: 'La fiesta en vivo del administrador: música, monedas cayendo del cielo, suelo que se vuelve peligroso, gravedad invertida y mucho más. Solo se abre cuando el admin envía a todos.', how: 'El administrador controla la música y los eventos desde su panel. Sobrevive, diviértete y síguele el ritmo.', create: caos, reward: 'Variable según el evento' }
];
export const CATS = { accion: ['🔫', 'Acción'], obby: ['🏃', 'Obbys'], tycoon: ['🏭', 'Tycoons'], aventura: ['🗺️', 'Aventura'], survival: ['☄️', 'Supervivencia'], deportes: ['⚽', 'Deportes'], simulacion: ['🚀', 'Simulación'], carreras: ['🏁', 'Carreras'], misterio: ['🕵️', 'Misterio'], fiesta: ['🎲', 'Fiesta'], comunidad: ['🌐', 'Comunidad'] };
