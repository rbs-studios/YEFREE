/* Torre de Robots · todo lo que se ve: el cielo, la torre hecha de cabezas de robot, las plataformas que tiemblan y caen, la nube
   de polvo, los robots y las chispas. Lee la partida y dibuja; nunca decide nada. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crearRobot } from './arena-robot.js?v=2026.12.25-e';
import { PI, TAU, lim, mez, giroCorto, ALTO, PISOS, CIMA, R_NUCLEO, R_INT, R_EXT, R_BASE, HEX, AVISO, T_CIMA, T_GRIETA, T_VUELVE, derrumbe, polvo, cuando } from './torre-nivel.js';
import { COLORES } from './torre-red.js';

// un color por piso: abajo el día, arriba la noche
const PALETA = ['#ffb347', '#ff7a59', '#ff5f8f', '#d95cff', '#8f6bff', '#4d8dff', '#27c4f2', '#1fd6a4', '#8be04e', '#ffd23d'];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), C2 = new THREE.Color();
const NADA = new THREE.Matrix4().makeScale(0, 0, 0);
const suave = (a, b, v) => { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/** dibujos de la cara de arriba de cada tipo de plataforma */
function calco(tipo) {
  const c = document.createElement('canvas'), n = c.width = c.height = 128, g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  if (tipo === 'grieta') { g.strokeStyle = 'rgba(40,16,10,.85)'; for (const [w, L] of [[5, [[8, 20, 40, 44, 62, 40, 90, 70, 122, 78], [62, 40, 70, 8], [40, 44, 34, 84, 50, 122]]], [3, [[90, 70, 78, 100, 96, 124], [34, 84, 8, 92], [70, 24, 104, 14]]]]) { g.lineWidth = w; for (const p of L) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); } } }
  else if (tipo === 'cinta') { g.fillStyle = '#232838'; g.fillRect(0, 0, n, n); g.fillStyle = '#ffd23d'; for (let i = 0; i < 2; i++) { const x = i * 64 + 8; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 20, 18); g.lineTo(x + 44, 64); g.lineTo(x + 20, 110); g.lineTo(x, 110); g.lineTo(x + 24, 64); g.fill(); } }
  else if (tipo === 'hielo') { const q = g.createLinearGradient(0, 0, n, n); q.addColorStop(0, '#f3fdff'); q.addColorStop(1, '#8fdcff'); g.fillStyle = q; g.fillRect(0, 0, n, n); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 7; for (const x of [20, 46, 92]) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 34, 40); g.stroke(); } }
  else if (tipo === 'resorte') { g.fillStyle = '#ff3d5a'; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 11; for (const y of [58, 86]) { g.beginPath(); g.moveTo(36, y); g.lineTo(64, y - 28); g.lineTo(92, y); g.stroke(); } }
  else { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.strokeRect(13, 13, n - 26, n - 26); g.fillStyle = 'rgba(255,255,255,.55)'; for (const x of [28, 100]) for (const y of [28, 100]) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (tipo === 'cinta') t.wrapS = THREE.RepeatWrapping; return t;
}
/** cuña de anillo con cantos: la misma geometría girada para las doce */
function cuna(r0, r1, me, alto) {
  const s = new THREE.Shape(), g = 0.05, a0 = -me + g / r1, a1 = me - g / r1; s.absarc(0, 0, r1 - 0.08, a0, a1, false); s.absarc(0, 0, r0 + 0.08, a1, a0, true);
  const e = new THREE.ExtrudeGeometry(s, { depth: alto - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2, curveSegments: 8 }); e.rotateX(PI / 2); e.translate(0, -0.08, 0); return e;
}
function hexagono() { const s = new THREE.Shape(), R = (HEX - 0.1) / Math.cos(PI / 6); for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }); e.rotateX(PI / 2); e.translate(0, -0.08, 0); return e; }
function etiqueta(texto, color, yo) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 40px Nunito,"Segoe UI",sans-serif'; g.font = f; const w = Math.ceil(g.measureText(texto).width) + 44; c.width = w; c.height = 64; g.font = f; g.fillStyle = yo ? 'rgba(255,210,61,.95)' : 'rgba(12,16,38,.72)'; g.beginPath(); g.roundRect(2, 4, w - 4, 52, 26); g.fill(); g.fillStyle = color; g.fillRect(24, 50, w - 48, 6); g.fillStyle = yo ? '#241a00' : '#fff'; g.textBaseline = 'middle'; g.fillText(texto, 22, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.set(w / 64 * 0.42, 0.42, 1); s.renderOrder = 5; return s;
}

export class Vista {
  constructor(lienzo, calidad) {
    const r = this.ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: calidad !== 'baja', powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.type = THREE.PCFSoftShadowMap; this.escala = 1; this.calidad = calidad;
    this.esc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, 0.1, 600); this.esc.fog = new THREE.Fog(0xffc9a0, 60, 260);
    const pm = new THREE.PMREMGenerator(r); this.esc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.hemi = new THREE.HemisphereLight(0xdfeaff, 0x8a5a78, 0.9); this.sol = new THREE.DirectionalLight(0xfff0d8, 2.3); this.sol.castShadow = true; const s = this.sol.shadow; s.mapSize.set(1536, 1536); s.camera.left = s.camera.bottom = -17; s.camera.right = s.camera.top = 17; s.camera.far = 90; s.bias = -0.0006; s.normalBias = 0.03; this.esc.add(this.hemi, this.sol, this.sol.target);
    this.TEX = {}; for (const t of ['', 'grieta', 'cinta', 'hielo', 'resorte']) this.TEX[t] = calco(t);
    this.t = 0; this.robots = []; this.temblor = 0; this.cielo(); this.polvos(); this.chispas(); this.mide(); this.tor = new THREE.Group(); this.esc.add(this.tor);
  }
  mide() { const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1, q = this.calidad; this.ren.setPixelRatio(Math.max(0.5, Math.min(d, q === 'alta' ? 2 : q === 'media' ? 1.4 : 1.15) * this.escala)); this.ren.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 74 : 58; this.cam.updateProjectionMatrix(); this.ren.shadowMap.enabled = q !== 'baja'; this.sol.castShadow = q !== 'baja'; }

  // ───────── fondo ─────────
  cielo() {
    this.uC = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, n: { value: 0 }, t: { value: 0 } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uC, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `uniform vec3 a,b; uniform float n,t; varying vec3 d; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(a,b,smoothstep(-.15,.75,y)); float s=max(0.,dot(v,normalize(vec3(.55,.28,.6)))); c+=vec3(1.,.72,.42)*(pow(s,220.)*2.+pow(s,9.)*.28)*(1.-n);
      if(n>.02){ vec3 q=floor(v*130.); float e=h(q); vec3 f=fract(v*130.)-.5; float l=step(.9965,e)*smoothstep(.36,.0,length(f))*(.6+.4*sin(t*2.+e*900.)); c+=l*n*1.4; }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const o = this.domo = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), m); o.frustumCulled = false; o.renderOrder = -10; this.esc.add(o);
    // islas y torres lejanas para sentir la altura
    const L = [], g = new THREE.CylinderGeometry(1, 1, 1, 10); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + Math.sin(i * 7) * 0.1, r = 95 + (i * 37 % 60), h = 34 + (i * 53 % 95), w = 3.5 + (i * 17 % 5), q = g.clone(); q.scale(w, h, w); q.translate(Math.cos(a) * r, h / 2 - 34, Math.sin(a) * r); L.push(q); const k = g.clone(); k.scale(w * 1.35, 2.4, w * 1.35); k.translate(Math.cos(a) * r, h - 38 - (i % 3) * 8, Math.sin(a) * r); L.push(k); }
    this.lejos = new THREE.Mesh(mergeGeometries(L), new THREE.MeshLambertMaterial({ color: 0xa98fd0 })); this.esc.add(this.lejos);
    // nubes en capas
    const ic = new THREE.IcosahedronGeometry(1, 2); this.nubes = new THREE.InstancedMesh(ic, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x554466, transparent: true, opacity: 0.92 }), 110); let n = 0;
    for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 42 + (k * 29 % 60), y = -6 + (k * 47 % 118); for (let i = 0; i < 5; i++) { V.set(Math.cos(a) * r + (i - 2) * 3.6 * Math.sin(a), y + (i % 2) * 1.1, Math.sin(a) * r - (i - 2) * 3.6 * Math.cos(a)); const s = 4.4 - Math.abs(i - 2) * 0.95; M.compose(V, Q.identity(), S.set(s, s * 0.6, s)); this.nubes.setMatrixAt(n++, M); } } this.nubes.frustumCulled = false; this.esc.add(this.nubes);
  }
  polvos() {
    const g = new THREE.IcosahedronGeometry(1, 2), m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a1420 }); this.pv = new THREE.InstancedMesh(g, m, 230); this.pv.frustumCulled = false; this.pvD = []; const c1 = new THREE.Color('#ffb49a'), c2 = new THREE.Color('#b05f9e');
    for (let i = 0; i < 230; i++) { const r = 2 + Math.sqrt((i + 0.5) / 230) * 42; this.pvD.push({ a: i * 2.39996, r, s: 1.9 + (i * 31 % 17) / 7 + r * 0.07, f: i * 1.7, y: -(i * 13 % 7) * 0.35 }); this.pv.setColorAt(i, C.copy(c1).lerp(c2, (i * 7 % 11) / 11)); } this.esc.add(this.pv);
    this.fondo = new THREE.Mesh(new THREE.CircleGeometry(230, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x8a4f74 })); this.esc.add(this.fondo);
  }
  chispas() { const n = this.nCh = 260; this.ch = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n); this.ch.frustumCulled = false; this.chD = Array.from({ length: n }, () => ({ v: 0 })); this.chI = 0; for (let i = 0; i < n; i++) { this.ch.setMatrixAt(i, NADA); this.ch.setColorAt(i, C.set(0xffffff)); } this.esc.add(this.ch);
    this.aros = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 40).rotateX(PI / 2), new THREE.MeshBasicMaterial({ transparent: true, color: 0xffffff, depthWrite: false })); m.visible = false; m.userData.t = 9; this.esc.add(m); return m; }); }
  /** suelta n pedacitos en (x,y,z) */
  estalla(x, y, z, n, color, f = 5, tam = 0.2) { if (this.poco) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const d = this.chD[this.chI], a = Math.random() * TAU, s = f * (0.4 + Math.random()); d.x = x; d.y = y; d.z = z; d.vx = Math.cos(a) * s; d.vy = Math.random() * f * 1.3; d.vz = Math.sin(a) * s; d.v = d.m = 0.6 + Math.random() * 0.6; d.s = tam * (0.5 + Math.random()); d.g = Math.random() * 6; this.ch.setColorAt(this.chI, C.set(color)); this.chI = (this.chI + 1) % this.nCh; } this.ch.instanceColor.needsUpdate = true; }
  aro(x, y, z, r, color) { const m = this.aros.reduce((a, b) => a.userData.t > b.userData.t ? a : b); m.position.set(x, y, z); m.material.color.set(color); m.userData.t = 0; m.userData.r = r; m.visible = true; }

  // ───────── la torre ─────────
  arma(P) {
    this.P = P; for (const r of this.robots) this.quitaRobot(r); this.robots = []; this.tor.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); } }); this.tor.clear(); const N = P.N, grupos = new Map();
    const clave = p => p.forma === 'caja' ? 'c' + p.w.toFixed(2) + 'x' + p.d.toFixed(2) : p.forma === 'cuna' ? (p.base ? 'b' : 'a') : 'h';
    for (const p of N.pl) { const k = clave(p); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(p); }
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05, envMapIntensity: 0.55 }); this.mallas = []; this.vis = new Map();
    for (const [k, L] of grupos) {
      const p = L[0], g = p.forma === 'caja' ? new RoundedBoxGeometry(p.w, 0.5, p.d, 3, 0.13).translate(0, -0.25, 0) : p.forma === 'cuna' ? cuna(p.r0, p.r1, p.me, 0.62) : hexagono(); if (p.forma !== 'caja' && g.groups) g.clearGroups();
      const m = new THREE.InstancedMesh(g, mat, L.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.tor.add(m); this.mallas.push(m);
      L.forEach((q, i) => { const c = this.color(q); this.vis.set(q, { m, i, c, quieto: false, fuera: false }); m.setColorAt(i, c); });
    }
    // calcos: una malla de planos por tipo
    for (const tipo of ['', 'grieta', 'cinta', 'hielo', 'resorte']) { const L = N.pl.filter(p => p.forma === 'caja' && p.esp === tipo); if (!L.length) continue; const g = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: this.TEX[tipo], transparent: true, roughness: tipo === 'hielo' ? 0.08 : 0.6, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: tipo === 'hielo' ? 1.2 : 0.5 }), L.length); m.receiveShadow = true; m.frustumCulled = false; this.tor.add(m); L.forEach((p, i) => { const v = this.vis.get(p); v.cal = m; v.ci = i; v.sc = p.esp === 'cinta' && p.dir < 0 ? -1 : 1; }); }
    for (const [p, v] of this.vis) this.coloca(p, v, P.T, true);
    this.nucleo(N); this.trampas(N); this.robots = P.jug.map(j => this.robot(j, j.i === P.yo));
  }
  color(p) { const c = new THREE.Color(p.forma === 'hex' ? '#ffcf3a' : PALETA[p.k % PALETA.length]); if (p.forma === 'hex') return c.offsetHSL((p.i % 5) * 0.008 - 0.016, 0, (p.i % 3) * 0.04 - 0.05); if (p.esp === 'hielo') return c.lerp(C2.set('#cdf3ff'), 0.75); if (p.esp === 'grieta') return c.lerp(C2.set('#d8a878'), 0.6); if (p.esp === 'cinta') return c.lerp(C2.set('#3a4058'), 0.8); if (p.esp === 'resorte') return c.lerp(C2.set('#ffffff'), 0.7); if (p.forma === 'cuna') return c.lerp(C2.set('#ffffff'), p.i % 2 ? 0.62 : 0.4); return c; }
  /** pone una plataforma donde toca: quieta, moviéndose, temblando o cayendo */
  coloca(p, v, T, fuerza) {
    const N = this.P.N, cae = N.cae(p); let baja = 0, giro = 0, tiembla = 0, chico = 1, rota = false;
    if (T > cae) { const t = T - cae; baja = 11 * t * t; giro = t * (0.5 + (p.i % 7) * 0.13); if (baja > 60) { if (!v.fuera) { v.fuera = true; v.m.setMatrixAt(v.i, NADA); v.m.instanceMatrix.needsUpdate = true; if (v.cal) { v.cal.setMatrixAt(v.ci, NADA); v.cal.instanceMatrix.needsUpdate = true; } } return; } if (!v.avisada) { v.avisada = true; const c = N.centro(p, T); if (!fuerza && Math.abs(c.y - this.cam.position.y) < 26) this.estalla(c.x, c.y, c.z, 4, v.c, 3, 0.35); } }
    else if (T > cae - AVISO && T > 0) tiembla = 1 - (cae - T) / AVISO;
    if (p.esp === 'grieta' && p.rota !== undefined) { const t = T - p.rota; if (t < T_GRIETA) tiembla = Math.max(tiembla, 0.4 + t); else if (t < T_VUELVE) { baja = 11 * (t - T_GRIETA) ** 2; giro = (t - T_GRIETA) * 1.3; if (baja > 40) chico = 0; } else if (t < T_VUELVE + 0.35) chico = (t - T_VUELVE) / 0.35; rota = t < T_VUELVE + 0.5; }
    const din = p.mov || baja || tiembla || rota || fuerza; if (!din && v.quieto) return; v.quieto = !din;
    const c = N.corre(p, T), a = p.a + c.a, r = p.r + c.r, tx = tiembla ? Math.sin(T * 61 + p.i) * 0.055 * tiembla : 0, tz = tiembla ? Math.cos(T * 53 + p.i * 2) * 0.055 * tiembla : 0; E.set(giro * ((p.i % 3) - 1), p.forma === 'cuna' ? -a : p.forma === 'hex' ? 0 : PI / 2 - a, giro * ((p.i % 2) * 2 - 1)); Q.setFromEuler(E);
    // la cuña gira sobre su propio centro al caer, no sobre el de la torre
    if (p.forma === 'cuna') { const w = p.base ? 11 : 10.5; V.set(-w, 0, 0).applyQuaternion(Q); V.x += Math.cos(a) * w + tx; V.y += p.y - baja; V.z += Math.sin(a) * w + tz; } else V.set(Math.cos(a) * r + tx, p.y + c.y - baja, Math.sin(a) * r + tz);
    M.compose(V, Q, S.setScalar(chico || 0.0001)); v.m.setMatrixAt(v.i, M); v.m.instanceMatrix.needsUpdate = true;
    if (v.cal) { const q = p.esp === 'resorte' ? 0.86 : p.esp === 'cinta' ? 0.9 : p.esp ? 0.94 : 0.92; V.add(S.set(0, 0.012, 0).applyQuaternion(Q)); M.compose(V, Q, S.set(p.w * q * v.sc * (chico || 1e-4), chico || 1e-4, p.d * q * (chico || 1e-4) * v.sc)); v.cal.setMatrixAt(v.ci, M); v.cal.instanceMatrix.needsUpdate = true; }
    const al = Math.round(tiembla * 8); if (al !== v.al) { v.al = al; C.copy(v.c).lerp(C2.set('#ff2d2d'), al / 8 * (0.55 + 0.45 * Math.sin(T * 22))); v.m.setColorAt(v.i, C); v.m.instanceColor.needsUpdate = true; if (al) v.al = -1; }
  }
  /** el centro de la torre: una cabeza de robot por piso, que mira a quien va cerca y se asusta cuando le toca caer */
  nucleo(N) {
    const R = R_NUCLEO - 0.5, h = ALTO - 0.7, perfil = [[0, 0], [R - 1.3, 0], [R - 0.4, 0.3], [R, 1.1], [R, h - 1.1], [R - 0.4, h - 0.3], [R - 1.3, h], [0, h]].map(q => new THREE.Vector2(q[0], q[1])), cab = new THREE.LatheGeometry(perfil, 40), visG = new THREE.CylinderGeometry(R + 0.12, R + 0.12, 3.6, 36, 1, true, -1.05, 2.1), ojoG = new THREE.CapsuleGeometry(0.62, 0.9, 6, 16).scale(1, 1, 0.3), orG = new THREE.CylinderGeometry(1.1, 1.3, 0.8, 20).rotateZ(PI / 2), cuG = new THREE.CylinderGeometry(R - 1.6, R - 1.6, 0.8, 24), boG = new THREE.TorusGeometry(1, 0.13, 8, 24, PI).rotateX(PI);
    const vis = new THREE.MeshStandardMaterial({ color: 0x090b14, roughness: 0.08, metalness: 0.4 }), cue = new THREE.MeshStandardMaterial({ color: 0x343b52, roughness: 0.5, metalness: 0.5 }); this.cab = [];
    for (let k = 0; k < PISOS; k++) {
      const g = new THREE.Group(), blanco = new THREE.MeshStandardMaterial({ color: new THREE.Color(PALETA[k]).lerp(C2.set('#ffffff'), k % 2 ? 0.82 : 0.12), roughness: 0.35, envMapIntensity: 0.6 }), luz = new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffb82e : 0x9ff6ff, toneMapped: false }); const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
      add(cab, blanco, 0, 0.7); add(cuG, cue, 0, 0.35); add(visG, vis, 0, 4.9); add(orG, cue, -R - 0.1, 4.9); add(orG, cue, R + 0.1, 4.9); const o1 = add(ojoG, luz, -1.75, 5.2, R - 0.12), o2 = add(ojoG, luz, 1.75, 5.2, R - 0.12); o1.rotation.y = -0.3; o2.rotation.y = 0.3; const bo = add(boG, luz, 0, 4.0, R + 0.18); bo.scale.setScalar(0.62);
      g.position.y = k * ALTO; if (k === PISOS - 1) g.scale.y = 0.93; this.tor.add(g); this.cab.push({ g, o1, o2, bo, luz, base: luz.color.clone(), k, y: k * ALTO, cae: cuando((k + 1) * ALTO) - 1.2, a: k * 2 });
    }
    // la corona dorada que asoma alrededor de la cima
    const pg = new THREE.ConeGeometry(0.8, 3.4, 5).translate(0, 1.2, 0), pm = new THREE.MeshStandardMaterial({ color: 0xffc02e, metalness: 0.75, roughness: 0.25 }); this.puas = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, m = new THREE.Mesh(pg, pm); m.position.set(Math.cos(a) * 14.3, CIMA - 1.5, Math.sin(a) * 14.3); m.rotation.set(0, -a, 0); this.puas.add(m); const b = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), new THREE.MeshStandardMaterial({ color: COLORES[i % 10], roughness: 0.2, emissive: COLORES[i % 10], emissiveIntensity: 0.35 })); b.position.set(Math.cos(a) * 14.3, CIMA + 1.75, Math.sin(a) * 14.3); this.puas.add(b); } const ar = new THREE.Mesh(new THREE.TorusGeometry(14.3, 0.38, 8, 60).rotateX(PI / 2), pm); ar.position.y = CIMA - 1.6; this.puas.add(ar); this.tor.add(this.puas);
  }
  trampas(N) {
    const met = new THREE.MeshStandardMaterial({ color: 0x39415c, roughness: 0.35, metalness: 0.7 }), franja = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#ffd23d'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#e8283f'; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 32, 32); g.lineTo(i * 32 + 16, 32); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 16, 0); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; return t; }; const ray = this.ray || (this.ray = new THREE.MeshStandardMaterial({ map: franja(), roughness: 0.4 }));
    const add = (g, m, p) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
    const bl = R_EXT + 0.1 - R_NUCLEO + 0.6, bG = new THREE.CapsuleGeometry(0.24, bl, 5, 12).rotateZ(PI / 2).translate(R_NUCLEO - 0.6 + bl / 2, 0.36, 0);
    this.barG = N.barras.map(b => { const g = new THREE.Group(); for (let n = 0; n < b.n; n++) { const q = new THREE.Group(); add(bG, ray, q); q.rotation.y = -n * PI; g.add(q); } g.position.y = b.y; this.tor.add(g); return { b, g }; });
    const caG = new THREE.CylinderGeometry(0.72, 0.72, 1.7, 18).rotateX(PI / 2), maG = new THREE.CylinderGeometry(0.1, 0.1, 5, 8).translate(0, 2.5, 0), brG = new THREE.BoxGeometry(0.35, 0.35, 5.6).translate(0, 0, -2.8);
    this.marG = N.martillos.map(m => { const g = new THREE.Group(), p = new THREE.Group(), y = m.y + 5.6; add(maG, met, p).position.y = -4.6; const c = add(caG, ray, p); c.position.y = -4.65; c.rotation.y = 0; const br = add(brG, met, g); br.position.z = 0.2; g.add(p); g.position.set(Math.cos(m.a) * m.r, y, Math.sin(m.a) * m.r); g.rotation.y = PI / 2 - m.a; this.tor.add(g); return { m, g, p }; });
    // ventiladores: hélices en la columna y rayas de viento
    const heG = mergeGeometries([0, 1, 2, 3].map(i => new THREE.BoxGeometry(0.5, 1.5, 0.08).translate(0, 0.85, 0).rotateZ(i * PI / 2))), rayG = new THREE.BoxGeometry(0.05, 0.05, 1.3), rayM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
    this.venG = N.viento.map(v => { const g = new THREE.Group(), H = [], n = 26; for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6, a = v.a0 + (0.5 - f) * 2 * v.me, h = add(heG, met, g); h.position.set(Math.cos(a) * (R_NUCLEO + 0.1), v.y0 + 1 + f * (ALTO - 2.4), Math.sin(a) * (R_NUCLEO + 0.1)); h.rotation.set(0, PI / 2 - a, 0); H.push(h); } const r = new THREE.InstancedMesh(rayG, rayM, n); r.frustumCulled = false; g.add(r); this.tor.add(g); return { v, g, H, r, n }; });
    const capG = new THREE.CapsuleGeometry(0.36, 0.34, 6, 14); this.capG = N.capsulas.map(k => { const col = OBJ[k.que].c, g = new THREE.Group(), o = new THREE.Mesh(capG, new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, metalness: 0.2, emissive: col, emissiveIntensity: 0.55 })), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: icono(OBJ[k.que].e), depthWrite: false })); s.scale.setScalar(0.72); s.position.y = 0.95; g.add(o, s); const an = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(an); g.userData = { o, an }; g.position.set(Math.cos(k.a) * k.r, k.y, Math.sin(k.a) * k.r); this.tor.add(g); return { k, g }; });
  }

  // ───────── robots ─────────
  robot(j, yo) {
    const col = COLORES[j.color] || COLORES[0], n = parseInt(col.slice(1), 16), R = crearRobot(n, j.bot ? 0xff7a4a : 0x8ff4ff), g = new THREE.Group(), cu = new THREE.Group(); R.root.scale.setScalar(1.55); cu.add(R.root); g.add(cu);
    // bufanda del color de cada quien, para reconocerlo de lejos
    const bm = new THREE.MeshStandardMaterial({ color: n, roughness: 0.75 }), buf = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.075, 8, 20).rotateX(PI / 2), bm); buf.position.y = 0.93; buf.scale.z = 0.85; cu.add(buf); const cola = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.46, 0.05).translate(0, -0.23, 0), bm); cola.position.set(0.08, 0.93, -0.22); cu.add(cola);
    const et = etiqueta(j.nombre, col, yo); et.position.y = 2.05; g.add(et);
    const so = new THREE.Mesh(new THREE.CircleGeometry(0.44, 22).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: yo ? 0x141030 : 0x201838, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); this.esc.add(so);
    const es = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 2), new THREE.MeshStandardMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false, emissive: 0x2a8fff, emissiveIntensity: 0.5 })); es.position.y = 0.85; es.visible = false; g.add(es);
    const gl = new THREE.Group(), bo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14).scale(1, 1.15, 1), new THREE.MeshStandardMaterial({ color: 0xff4d8a, roughness: 0.15 })), hi = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); bo.position.y = 3; hi.position.y = 2; gl.add(bo, hi); gl.visible = false; g.add(gl);
    this.esc.add(g); return { j, R, g, cu, et, so, es, gl, cola, buf, fase: j.i, pose: 0, ap: 0, cae: 0, vuelta: 0, x: j.x, z: j.z };
  }
  quitaRobot(r) { this.esc.remove(r.g, r.so); r.R.dispose(); r.et.material.map.dispose(); r.et.material.dispose(); r.so.geometry.dispose(); r.g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
  mueveRobot(r, dt) {
    const j = r.j, J = r.R.J, t = this.t, P = this.P;
    if (!j.vivo) { r.cae += dt; if (r.cae > 1.6) { r.g.visible = r.so.visible = false; return; } r.g.position.y -= 14 * dt; r.cu.rotation.x += dt * 7; r.so.visible = false; return; }
    const v = Math.hypot(j.vx, j.vz), gana = P.acabo && P.acabo[0] === j.i; r.g.visible = true; r.g.position.set(j.x, j.y, j.z); r.cu.rotation.y = j.rumbo; const k = 1 - Math.exp(-dt * 14), pon = (o, x, z = 0) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; };
    r.vuelta = j.mareo ? r.vuelta + dt * 13 : r.vuelta * Math.exp(-dt * 9); r.cu.rotation.x = j.mareo ? r.vuelta : giroCorto(r.vuelta) * 0.5; r.cu.position.y = j.mareo ? 0.35 : 0;
    if (gana) { r.fase += dt * 9; const s = Math.sin(r.fase); r.g.position.y += Math.abs(s) * 0.55; pon(J.armL, -2.9, -0.35 + s * 0.3); pon(J.armR, -2.9, 0.35 + s * 0.3); pon(J.legL, s * 0.5); pon(J.legR, -s * 0.5); r.cu.rotation.y = r.fase * 0.45; }
    else if (j.mareo) { pon(J.armL, -2 + Math.sin(t * 30), -1); pon(J.armR, -2 - Math.sin(t * 30), 1); pon(J.legL, 0.9); pon(J.legR, -0.9); }
    else if (j.empujando) { pon(J.armL, -1.65); pon(J.armR, -1.65); pon(J.legL, 0.7); pon(J.legR, -0.5); r.cu.rotation.x = 0.3; }
    else if (j.globo && j.aire) { pon(J.armL, -2.9, 0.1); pon(J.armR, -2.9, -0.1); pon(J.legL, Math.sin(t * 5) * 0.3); pon(J.legR, -Math.sin(t * 5) * 0.3); }
    else if (j.aire) { const s = j.vy > 0; pon(J.armL, s ? -2.5 : -2.7, s ? -0.2 : -0.7 - Math.sin(t * 24) * 0.3); pon(J.armR, s ? -2.5 : -2.7, s ? 0.2 : 0.7 + Math.sin(t * 24) * 0.3); pon(J.legL, s ? -0.7 : 0.4); pon(J.legR, s ? 0.5 : -0.3); }
    else if (v > 0.6) { r.fase += dt * v * 2.05; const s = Math.sin(r.fase); J.legL.rotation.x = s * 0.95; J.legR.rotation.x = -s * 0.95; J.armL.rotation.x = -s * 0.85; J.armR.rotation.x = s * 0.85; J.armL.rotation.z = J.armR.rotation.z = 0; r.cu.position.y = Math.abs(Math.cos(r.fase)) * 0.06; r.cu.rotation.x = 0.12; }
    else { const s = Math.sin(t * 2.6 + r.fase); pon(J.legL, 0); pon(J.legR, 0); pon(J.armL, s * 0.06, -0.06); pon(J.armR, -s * 0.06, 0.06); }
    // se estira al saltar y se aplasta al caer
    if (r.aire && !j.aire) r.ap = 1; r.aire = j.aire; r.ap *= Math.exp(-dt * 11); const q = j.aire && !j.mareo ? lim(j.vy * 0.012, -0.05, 0.14) : -r.ap * 0.24; r.cu.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
    r.cola.rotation.x = 0.25 + Math.min(1.25, v * 0.15 + (j.aire ? Math.max(0, -j.vy * 0.05) : 0)) + Math.sin(t * 11 + r.fase) * 0.12; r.es.visible = j.escudo; if (j.escudo) { r.es.rotation.y = t; r.es.scale.setScalar(1 + Math.sin(t * 9) * 0.03); } r.gl.visible = j.globo; if (j.globo) r.gl.rotation.z = Math.sin(t * 3) * 0.12;
    const s = j.aire ? P.N.suelo(j.x, j.z, j.y - 9, j.y + 0.1, P.T, 0) : P.N.suelo(j.x, j.z, j.y - 0.6, j.y + 0.5, P.T, 0.2); r.so.visible = !!s; if (s) { const y = P.N.altura(s, P.T), h = j.y - y; r.so.position.set(j.x, y + 0.03, j.z); r.so.scale.setScalar(lim(1 - h * 0.05, 0.5, 1)); }
  }

  // ───────── cámara y cuadro ─────────
  /** o: {foco robot|punto, giro, alza, dist} — la cámara mira desde afuera de la torre y acompaña al robot al darle la vuelta */
  camara(o, dt) {
    const c = this.cd || (this.cd = { x: 0, y: 0, z: 0, a: 0, listo: false }), f = o.foco, r = Math.hypot(f.x, f.z), a = Math.atan2(f.z, f.x); if (!c.listo || o.corta) { c.x = f.x; c.y = f.y; c.z = f.z; c.a = a; c.listo = true; }
    const k = 1 - Math.exp(-dt * 11); c.x += (f.x - c.x) * k; c.z += (f.z - c.z) * k; c.y += (f.y - c.y) * (1 - Math.exp(-dt * (f.aire && f.vy > -8 ? 4.5 : 9)));
    if (!o.fija) c.a += giroCorto(a - c.a) * (1 - Math.exp(-dt * 5)) * suave(4, 8, r); // si el anillo de arriba taparía al robot, la cámara baja un poco
    let tope = 1.3; const qr = Math.hypot(c.x, c.z), an = Math.ceil((c.y + 0.6) / ALTO) * ALTO - 0.75 - c.y - 1.5; if (qr < R_EXT - 0.3 && c.y > 1 && c.y < CIMA - 1 && an > 0.15) tope = Math.atan2(an, R_EXT + 0.4 - qr); this.tope = mez(this.tope ?? 1.3, tope, 1 - Math.exp(-dt * 7));
    const g = c.a + o.giro, al = Math.min(o.alza, this.tope), d = o.dist, cx = Math.cos(g) * Math.cos(al), cz = Math.sin(g) * Math.cos(al), cam = this.cam; let x = c.x + cx * d, y = c.y + 1.3 + Math.sin(al) * d, z = c.z + cz * d;
    // sin meterse dentro de la columna
    const q = Math.hypot(x, z), min = R_NUCLEO + 0.8; if (q < min && y < CIMA) { x *= min / (q || 1); z *= min / (q || 1); } y = Math.max(y, polvo(this.P ? this.P.T : 0) + 3.5);
    const tm = this.temblor = Math.max(0, this.temblor - dt * 1.4), T = this.t; cam.position.set(x + Math.sin(T * 47) * tm * 0.12, y + Math.cos(T * 53) * tm * 0.12, z); cam.lookAt(c.x, c.y + 1.9, c.z); this.ang = Math.atan2(cam.position.z - c.z, cam.position.x - c.x);
  }
  dibuja(dt, foco) {
    const P = this.P, T = P.T; this.t += dt; const t = this.t, cam = this.cam, cy = cam.position.y; for (const [p, v] of this.vis) if (!v.fuera) this.coloca(p, v, T);
    this.TEX.cinta.offset.x = -(T * 3.1 / 3.2 * 1) % 1;
    for (const c of this.cab) { const e = T - c.cae, vis = Math.abs(c.y + 4 - cy) < 60; c.g.visible = vis && e < 3; if (!c.g.visible) continue; const f = foco || { x: 1, z: 0 }; c.a += giroCorto(Math.atan2(f.x, f.z) - c.a) * (1 - Math.exp(-dt * 1.6)); c.g.rotation.set(0, c.a, 0); const susto = e > -5; if (e > 0) { c.g.position.y = c.y - 6 * e * e; c.g.rotation.z = e * 0.16 * (c.k % 2 ? 1 : -1); } else c.g.position.set(susto ? Math.sin(T * 50) * 0.05 : 0, c.y, 0); const par = (t + c.k * 1.7) % 4.2 < 0.14 ? 0.08 : 1; c.o1.scale.y = c.o2.scale.y = susto ? 1.3 : par; c.bo.rotation.z = susto ? PI : 0; c.bo.position.y = susto ? 3.55 : 4.0; c.luz.color.copy(c.base); if (susto) c.luz.color.lerp(C.set('#ff3b3b'), 0.6 + 0.4 * Math.sin(T * 14)); }
    this.puas.visible = cy > CIMA - 60; const pc = T - T_CIMA - 6; this.puas.position.y = pc > 0 ? -5 * pc * pc : 0; if (pc > 5) this.puas.visible = false;
    for (const { b, g } of this.barG) { const e = T - b.tCae; g.visible = e < 2.5; g.rotation.y = -this.P.N.barra(b, T, 0); g.position.y = b.y - (e > 0 ? 10 * e * e : 0); }
    for (const { m, g, p } of this.marG) { const e = T - m.tCae, v = Math.sin(m.w * T + m.f); g.visible = e < 2 && Math.abs(m.y - cy) < 45; if (!g.visible) continue; const q = P.N.martillo(m, T); p.rotation.x = -Math.atan2(q.r - m.r, m.y + 5.6 - q.y); g.position.y = m.y + 5.6 - (e > 0 ? 10 * e * e : 0); }
    for (const w of this.venG) { const v = w.v; w.g.visible = T < v.tCae && Math.abs(v.y0 + 4 - cy) < 40; if (!w.g.visible) continue; const s = P.N.sopla(v, T); w.f = mez(w.f || 0, s ? 1 : 0.12, 1 - Math.exp(-dt * 6)); for (const h of w.H) h.rotation.z += dt * 24 * w.f; w.r.visible = s; if (s) { for (let i = 0; i < w.n; i++) { const q = (t * 1.5 + i * 0.37) % 1, f = (i * 0.618) % 1, a = v.a0 + (0.5 - f) * 2 * v.me, r = R_NUCLEO + 0.6 + q * 9, y = v.y0 + 0.8 + f * (ALTO - 2) + ((i * 7) % 5) * 0.3; Q.setFromEuler(E.set(0, PI / 2 - a, 0)); w.r.setMatrixAt(i, M.compose(V.set(Math.cos(a) * r, y, Math.sin(a) * r), Q, S.set(1, 1, 0.5 + Math.sin(q * PI)))); } w.r.instanceMatrix.needsUpdate = true; } }
    for (const { k, g } of this.capG) { g.visible = !k.tomada && T < k.tCae && Math.abs(k.y - cy) < 34; if (g.visible) { g.position.y = k.y + Math.sin(t * 2.4 + k.a) * 0.12; g.userData.o.rotation.set(0.4, t * 1.6, 0); g.userData.an.rotation.set(t * 1.3, t, 0); } }
    for (const r of this.robots) this.mueveRobot(r, dt);
    // cielo: la luz cambia con la altura
    const u = lim(cy / CIMA, 0, 1.1), A = PASOS_CIELO; let i = 0; while (i < A.length - 2 && u > A[i + 1][0]) i++; const f = lim((u - A[i][0]) / (A[i + 1][0] - A[i][0]), 0, 1), mz = (o, n) => o.set(A[i][n]).lerp(C2.set(A[i + 1][n]), f); mz(this.uC.a.value, 1); mz(this.uC.b.value, 2); this.uC.n.value = mez(A[i][4], A[i + 1][4], f); this.uC.t.value = t; mz(this.esc.fog.color, 1); mz(this.sol.color, 3); this.sol.intensity = mez(A[i][5], A[i + 1][5], f); this.hemi.intensity = mez(1.0, 0.75, f); this.lejos.material.color.copy(this.uC.a.value).multiplyScalar(0.62); this.nubes.material.color.copy(this.uC.a.value).lerp(C.set(0xffffff), 0.55); this.nubes.rotation.y = t * 0.006;
    this.domo.position.copy(cam.position); const lx = foco ? foco.x : 0, ly = foco ? foco.y : cy, lz = foco ? foco.z : 0; this.sol.target.position.set(lx, ly, lz); this.sol.position.set(lx + 24, ly + 36, lz + 26);
    // polvo
    const py = polvo(T); this.fondo.position.y = py - 2.2; const vePolvo = py > cy - 90; this.pv.visible = vePolvo; if (vePolvo) { this.pvD.forEach((d, n) => { const a = d.a + t * 0.05 * (n % 2 ? 1 : -1), s = d.s * (1 + Math.sin(t * 1.3 + d.f) * 0.12); M.makeScale(s, s * 0.72, s); M.setPosition(Math.cos(a) * d.r, py - 1.8 + d.y + Math.sin(t * 0.9 + d.f) * 0.6, Math.sin(a) * d.r); this.pv.setMatrixAt(n, M); }); this.pv.instanceMatrix.needsUpdate = true; }
    // pedacitos y aros
    let algo = false; this.chD.forEach((d, n) => { if (d.v <= 0) return; algo = true; d.v -= dt; if (d.v <= 0) { this.ch.setMatrixAt(n, NADA); return; } d.vy -= 16 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.g += dt * 7; Q.setFromEuler(E.set(d.g, d.g * 0.7, 0)); this.ch.setMatrixAt(n, M.compose(V.set(d.x, d.y, d.z), Q, S.setScalar(d.s * Math.min(1, d.v / d.m * 2)))); }); if (algo) this.ch.instanceMatrix.needsUpdate = true;
    for (const m of this.aros) if (m.visible) { const q = (m.userData.t += dt) / 0.45; if (q > 1) m.visible = false; else { m.scale.setScalar(0.3 + m.userData.r * (1 - (1 - q) ** 3)); m.material.opacity = 1 - q; } }
    this.ren.render(this.esc, cam);
  }
}
// altura, horizonte, cenit, sol, estrellas, fuerza del sol
const PASOS_CIELO = [[0, '#ffd9b0', '#6db8f2', '#fff0d8', 0, 2.5], [0.35, '#ffb08a', '#7a8df0', '#ffdcb0', 0, 2.4], [0.65, '#e07ab8', '#3f3fa8', '#ffc4b8', 0.35, 2.1], [0.9, '#6a4fc0', '#141a5c', '#cfd4ff', 0.9, 1.9], [1.1, '#4a3fb0', '#070a2c', '#d8dcff', 1, 1.9]];
export const OBJ = { cohete: { n: 'Cohete', e: '🚀', c: 0xff7a2e }, escudo: { n: 'Escudo', e: '🛡️', c: 0x3fa9ff }, onda: { n: 'Onda', e: '💥', c: 0xff4d8a }, globo: { n: 'Globo', e: '🎈', c: 0x5fe07a } };
const IC = {}; function icono(e) { if (IC[e]) return IC[e]; const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.font = '72px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 48, 54); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return IC[e] = t; }
