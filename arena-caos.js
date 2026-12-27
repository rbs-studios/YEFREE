// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — shooter 3D en primera persona + Admin Abuse en vivo
//  Parte del Mundo 3D de YEFREE. Multijugador por MQTT (sin servidor propio).
// ═══════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ARMAS, RAREZAS, N_ARMAS, ARMA_INICIAL, PICO, PISTOLA_JUGUETE, sortearArma, sortearConsumible, CONSUMIBLES, consPorId, catName, CATEGORIAS } from './arena-armas.js?v=2026.12.25-e';
import { modeloArma, modeloConsumible, armaMundo, consumibleMundo } from './arena-modelos.js?v=2026.12.25-e';
import { soloSombras, compactar, Lote, MAT_LOTE } from './arena-lote.js?v=2026.12.25-e';
import { crearMundo, HALF, CELL } from './arena-mundo.js?v=2026.12.25-e';
import { SALA_GRUPO } from './grupo-sala.js';
import { cargarRobot, robotListo, crearRobot, brazoRobot } from './arena-robot.js?v=2026.12.25-e';

const VERSION = '2026.12.25-e';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const nowS = () => performance.now() / 1000;
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

// ───────── sesión (viene de YEFREE / Mundo 3D) ─────────
let H = null; try { H = JSON.parse(sessionStorage.getItem('yefree_handoff') || 'null'); } catch (e) { }
const qs = new URLSearchParams(location.search);
const user = { name: String((H && H.name) || LS.get('m3d_guest_name', 'Invitado')).slice(0, 20), own: !!(H && H.own) };
const PID = 'p' + Math.random().toString(36).slice(2, 9);
const IN_FRAME = (() => { try { return window.parent !== window; } catch (e) { return true; } })();
const NORENDER = qs.get('norender') === '1';
const MOBILE = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const myColor = hashStr(user.name) % 12;

// ═══════════════════════ AUDIO ═══════════════════════
const FX = {
  oof: 'roblox-death-sound-effect.mp3', oofSlow: 'slowed-down-roblox-death-noise.mp3', bruh: 'bruh-sound-effect_WstdzdM.mp3', wilhelm: 'wilhelm-scream-original-recording.mp3',
  auugh: 'auuuuuugh.mp3', auughLong: 'auughhh.mp3', fahh: 'fahhhhhhhhhhhhhh.mp3', omg: 'oh-my-god-meme.mp3', trombone: 'fail-sound-effect.mp3', tbc: 'to-be-continued-meme.mp3',
  omae: 'hokuto-hyakuretsu-ken-omae-wa-mou-shindeiru.mp3', amongReveal: 'among-us-role-reveal-sound.mp3', amongYell: 'guy-yelling-among-us-sound-effect.mp3', galaxy: 'galaxy-brain-meme-2.mp3',
  gangnam: 'gangnam-style-uaaaa-uaaao.mp3', sicko: 'the-beginning-of-sicko-mode-sound-effect-for-memes_xAcUeuI.mp3', djstop: 'dj-stop.mp3', error: 'error_CDOxCYm.mp3', drip: 'drip-goku-sound-effect.mp3',
  challenge: 'challenge_complete_uHsY1YS.mp3', robloxWin: 'roblox-old-winning-sound-effect.mp3', credits: 'meme-de-creditos-finales.mp3', intro: 'intro-song.mp3', speedrun: 'youtuber-speedrun-music.mp3',
  gta: 'gta-san-andreas-theme-song-marimba-ringtone.mp3', fnafScream: 'five-nights-at-freddys-2-full-scream-sound.mp3', fnafScream2: 'five-nights-at-freddys-full-scream-sound_2.mp3', musicBox: 'fnaf-1-music-box.mp3',
  hallway: 'hallway-ambiance-extended-five-nights-at-freddys-2-music.mp3', harhar: 'fnaf-meme-har-har.mp3', freddyLaugh: 'fnaf-freddys-laugh.mp3', scary: 'robiox-scary-horror.mp3', shock: '126-shock-horror.mp3',
  susto: 'som-de-susto-youtuber.mp3', whatHell: 'what-the-hell-meme-sound-effect.mp3', bottomText: 'what-bottom-text-meme-sanctuary-guardian-sound-effect-hd.mp3', haaa: 'haaaaaaaaaaaaaaaaaaaaaaa_8Tcv6Ps.mp3',
  babyLaugh: 'baby-laughing-meme.mp3', nom: 'nom-nom-nom_gPJiWn4.mp3', drink: 'minecraft-drinking-sound-effect.mp3', punch: 'punch-gaming-sound-effect-hd_RzlG1GE.mp3', okay: 'okay-meme.mp3',
  party: 'partyfavorraspypart_ac01_3.mp3', fart1: 'perfect-fart.mp3', fart2: 'dry-fart.mp3', fart3: 'fart-meme-sound.mp3', fartRev: 'fart-with-reverb.mp3', brainFart: 'brain-fart.mp3', burpFart: 'burp-fart.mp3',
  doNotOpen: 'do-not-open.mp3', nemesis: 'tf_nemesis.mp3', alien: 'annihilation-the-alien.mp3', jojo: 'jojos-golden-wind_kL2WElB.mp3',
  // estos 4 no traían un nombre claro: suenan como "sonidos misteriosos" al azar cuando el admin trolea
  cave: 'cave11_0QWMESM.mp3', echo: 'echo3b.mp3', akh: 'akh.mp3', mystery: 'tmp_7901-951678082.mp3'
};
const MISTERIO = ['harhar', 'freddyLaugh', 'babyLaugh', 'mystery', 'echo', 'akh', 'cave'];
const AC = { ctx: null, master: null, sfx: null, music: null, bufs: {}, loading: {}, noise: null, vol: LS.get('rv_vol', 0.8), muted: false };
function audioInit() {
  if (AC.ctx) { if (AC.ctx.state === 'suspended') AC.ctx.resume(); return; }
  try {
    AC.ctx = new (window.AudioContext || window.webkitAudioContext)();
    AC.master = AC.ctx.createGain(); AC.master.gain.value = AC.vol; AC.master.connect(AC.ctx.destination);
    AC.sfx = AC.ctx.createGain(); AC.sfx.gain.value = 0.9; AC.sfx.connect(AC.master);
    AC.music = AC.ctx.createGain(); AC.music.gain.value = 0.55; AC.music.connect(AC.master);
    const n = AC.ctx.sampleRate, b = AC.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; AC.noise = b;
    ['oof', 'bruh', 'wilhelm', 'auugh', 'fahh', 'omg', 'trombone', 'drink', 'nom', 'punch', 'party', 'fart1', 'fart2', 'fart3', 'okay', 'error', 'djstop'].forEach(loadFx);
  } catch (e) { console.warn('Audio no disponible', e); }
}
function loadFx(name) {
  if (!AC.ctx || AC.bufs[name] || AC.loading[name] || !FX[name]) return AC.loading[name];
  return AC.loading[name] = fetch('fx/' + FX[name]).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(a => new Promise((res, rej) => AC.ctx.decodeAudioData(a, res, rej))).then(b => { AC.bufs[name] = b; return b; }).catch(e => { console.warn('No pude cargar', FX[name], e); });
}
// reproduce un archivo de fx/ — devuelve un control con stop()
function play(name, o) {
  o = o || {}; if (!AC.ctx) return { stop() { } };
  const h = { src: null, g: null, stopped: false, stop(ms) { this.stopped = true; if (!this.src) return; try { const t = AC.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value, t); this.g.gain.linearRampToValueAtTime(0, t + (ms || 60) / 1000); this.src.stop(t + (ms || 60) / 1000 + 0.02); } catch (e) { } } };
  let vol = o.vol == null ? 1 : o.vol;
  if (o.pos) { const d = o.pos.distanceTo(camera.position); vol *= clamp(1 - d / (o.range || 55), 0, 1); if (vol < 0.02) return h; }
  const go = (buf) => {
    if (h.stopped || !buf) return; const s = AC.ctx.createBufferSource(); s.buffer = buf; s.loop = !!o.loop; s.playbackRate.value = (o.rate || 1) * (o.noslow ? 1 : clamp(TS, 0.35, 1));
    const g = AC.ctx.createGain(); g.gain.value = vol; s.connect(g); g.connect(o.music ? AC.music : AC.sfx); s.start(0, o.offset || 0); h.src = s; h.g = g;
  };
  if (AC.bufs[name]) go(AC.bufs[name]); else { const t0 = performance.now(); const p = loadFx(name); if (p) p.then(b => { if (o.late || performance.now() - t0 < 1500) go(b); }); }
  return h;
}
const playRand = (arr, o) => play(arr[Math.floor(Math.random() * arr.length)], o);
// sonidos sintetizados de las armas (poco serios a propósito)
function synth(p, vol, pos) {
  if (!AC.ctx || !p) return; let v = vol == null ? 0.5 : vol;
  if (pos) { const d = pos.distanceTo(camera.position); v *= clamp(1 - d / 70, 0, 1); if (v < 0.02) return; }
  const c = AC.ctx, t = c.currentTime, out = c.createGain(); out.gain.value = v; out.connect(AC.sfx);
  const sp = clamp(TS, 0.35, 1), f = (p.f || 400) * sp;
  const osc = (type, f0, f1, dur, g0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(g0 == null ? 0.6 : g0, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02); return o; };
  const noise = (type, freq, dur, g0, q) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AC.noise; fl.type = type; fl.frequency.value = freq; fl.Q.value = q || 0.8; g.gain.setValueAtTime(g0 == null ? 0.6 : g0, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); };
  switch (p.t) {
    case 'pew': osc('square', f, f * 0.28, 0.13, 0.35); noise('highpass', 2000, 0.05, 0.25); break;
    case 'bang': noise('lowpass', f * 5, 0.2, 0.9); osc('sine', f, f * 0.4, 0.16, 0.7); break;
    case 'boom': noise('lowpass', 500, 0.55, 1); osc('sine', 90, 35, 0.5, 0.9); break;
    case 'laser': osc('sawtooth', f * 2, f * 0.4, 0.22, 0.3); osc('sine', f * 3, f, 0.18, 0.25); break;
    case 'squeak': { const o = osc('sine', f * 1.4, null, 0.2, 0.5); o.frequency.linearRampToValueAtTime(f * 2.4, t + 0.08); o.frequency.linearRampToValueAtTime(f * 1.2, t + 0.2); break; }
    case 'honk': osc('square', f, f * 0.95, 0.26, 0.28); osc('square', f * 1.26, f * 1.2, 0.26, 0.2); break;
    case 'quack': { osc('sawtooth', f * 1.2, f * 0.6, 0.16, 0.4); noise('bandpass', 1300, 0.12, 0.35, 3); break; }
    case 'pop': osc('sine', f * 2, f * 0.4, 0.08, 0.6); noise('highpass', 3000, 0.03, 0.3); break;
    case 'thwack': noise('bandpass', f * 3, 0.09, 0.8, 1.5); osc('triangle', f, f * 0.5, 0.07, 0.4); break;
    case 'boing': { const o = osc('sine', f, null, 0.4, 0.5), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 18; lg.gain.value = f * 0.3; l.connect(lg); lg.connect(o.frequency); o.frequency.linearRampToValueAtTime(f * 3, t + 0.4); l.start(t); l.stop(t + 0.42); break; }
    case 'fart': { const o = osc('sawtooth', f, f * 0.7, 0.45, 0.5), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 25; lg.gain.value = 30; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.46); noise('lowpass', 300, 0.4, 0.3); break; }
    case 'spray': noise('highpass', f * 4, 0.12, 0.35); break;
    case 'meow': { const o = osc('triangle', f * 1.2, null, 0.32, 0.4); o.frequency.linearRampToValueAtTime(f * 1.9, t + 0.12); o.frequency.linearRampToValueAtTime(f, t + 0.32); break; }
    case 'chord': [1, 1.26, 1.5].forEach(m => osc('sawtooth', f * m, f * m * 0.98, 0.6, 0.15)); break;
    case 'bonk': osc('sine', 320, 140, 0.18, 0.8); noise('bandpass', 900, 0.05, 0.6, 2); break;
    // interfaz
    case 'hit': osc('sine', 1900, 1700, 0.05, 0.35); break;
    case 'head': osc('sine', 2400, 2600, 0.06, 0.4); osc('sine', 3200, 3400, 0.08, 0.3); break;
    case 'shield': osc('triangle', 1400, 1200, 0.06, 0.3); break;
    case 'ding': osc('sine', 1320, 1320, 0.35, 0.4); osc('sine', 1980, 1980, 0.25, 0.25); break;
    case 'pick': [660, 880, 1320].forEach((q, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(0, t + i * 0.05); g.gain.linearRampToValueAtTime(0.3, t + i * 0.05 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.15); o.connect(g); g.connect(out); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.17); }); break;
    case 'build': noise('bandpass', 700, 0.08, 0.8, 2); osc('square', 160, 120, 0.06, 0.2); break;
    case 'empty': noise('highpass', 4000, 0.02, 0.4); break;
    case 'reload': noise('bandpass', 2500, 0.04, 0.5, 4); break;
    case 'alert': { const o = osc('sawtooth', 500, null, 0.9, 0.18); o.frequency.linearRampToValueAtTime(1100, t + 0.3); o.frequency.linearRampToValueAtTime(500, t + 0.6); o.frequency.linearRampToValueAtTime(1100, t + 0.9); break; }
    case 'jump': osc('sine', 300, 600, 0.12, 0.15); break;
    case 'pad': osc('sine', 200, 900, 0.35, 0.5); break;
    case 'glide': noise('bandpass', 600, 0.6, 0.25, 0.6); break;
    case 'dash': noise('bandpass', 1200, 0.18, 0.5, 1); osc('sine', 500, 1500, 0.15, 0.2); break;
  }
}

// ═══════════════════════ RENDER ═══════════════════════
const canvas = $('c');
// calidad: alta (sombras + bloom + FXAA), media (sombras suaves, sin posproceso), baja (para equipos modestos)
const QUALITY = (() => { const q = qs.get('q') || LS.get('rv_quality', (LS.get('yefree-settings', null) || {}).lowfx ? 'baja' : MOBILE ? 'media' : 'alta'); return ['alta', 'media', 'baja'].includes(q) ? q : 'alta'; })();
const Q = { alta: { pr: 1.5, shadow: 2048, post: true, aa: false }, media: { pr: 1.25, shadow: 1024, post: false, aa: true }, baja: { pr: 0.85, shadow: 0, post: false, aa: false } }[QUALITY];
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr)); renderer.autoClear = false;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
if (Q.shadow) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; soloSombras(renderer); }
const FOG_COL = new THREE.Color(0xcfe2f3);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(FOG_COL.clone(), 110, 460);
const camera = new THREE.PerspectiveCamera(80, 1, 0.05, 900); camera.rotation.order = 'YXZ'; scene.add(camera);
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
const vmHemi = new THREE.HemisphereLight(0xe8f2ff, 0x6b6250, 0.7); vmScene.add(vmHemi); const vmDir = new THREE.DirectionalLight(0xfff1dc, 2.0); vmDir.position.set(0.6, 1.4, 0.8); vmScene.add(vmDir);
const vmRim = new THREE.DirectionalLight(0x9ac8ff, 1.2); vmRim.position.set(-1, 0.4, -0.6); vmScene.add(vmRim);
const vmRoot = new THREE.Group(); vmScene.add(vmRoot);
// cielo pintado a mano (degradado + halo del sol) y sol; el mismo cielo, más tenue, ilumina como mapa de entorno
const SUN_DIR = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(50), THREE.MathUtils.degToRad(145));
const SKY_FS = 'uniform vec3 uSun, uZen, uHor, uLow; uniform float uMul, uDisc; varying vec3 vDir; void main(){ vec3 d = normalize(vDir); float h = d.y; vec3 c = mix(uHor, uZen, pow(clamp(h, 0.0, 1.0), 0.5)); c = mix(c, uLow, smoothstep(0.0, -0.2, h)); float s = max(dot(d, uSun), 0.0); c += vec3(1.0, 0.82, 0.55) * (pow(s, 6.0) * 0.18 + pow(s, 90.0) * 0.6); c += vec3(1.0, 0.96, 0.88) * smoothstep(0.9990, 0.9996, s) * uDisc; gl_FragColor = vec4(c * uMul, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const SKY_VS = 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }';
const skyMat = (mul, disc) => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: SKY_VS, fragmentShader: SKY_FS,
  uniforms: { uSun: { value: SUN_DIR.clone() }, uZen: { value: new THREE.Color(0x3a9ae6) }, uHor: { value: new THREE.Color(0xd4ecfa) }, uLow: { value: new THREE.Color(0xe4edf6) }, uMul: { value: mul }, uDisc: { value: disc } } });
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat(1, 7)); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x55663e, 0.55); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 3.1); sun.position.copy(SUN_DIR).multiplyScalar(150); scene.add(sun); scene.add(sun.target);
const HEMI_I = 0.55, SUN_I = 3.1;
if (Q.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); const S = 48; Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 20, far: 340 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.camera.updateProjectionMatrix(); }
const pmrem = new THREE.PMREMGenerator(renderer);
let ENV = null, ENV_DARK = null;
try {
  const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat(0.55, 0)));
  const g = new THREE.Mesh(new THREE.CircleGeometry(45, 24), new THREE.MeshBasicMaterial({ color: 0x31452a })); g.rotation.x = -Math.PI / 2; g.position.y = -2; es.add(g);
  ENV = pmrem.fromScene(es, 0.02).texture; ENV_DARK = pmrem.fromScene(new THREE.Scene(), 0).texture; scene.environment = ENV;
} catch (e) { console.warn('Sin mapa de entorno', e); }
try { vmScene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; } catch (e) { }
// nubes: un mar de nubes bajo la isla y nubes sueltas alrededor
const cloudTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const px = 50 + Math.random() * 156, py = 90 + Math.random() * 70, r = 30 + Math.random() * 46, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const seaTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e9f1f8'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 160; i++) { const px = Math.random() * 512, py = Math.random() * 512, r = 20 + Math.random() * 70; for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(190,210,232,0)'); x.fillStyle = g; x.fillRect(px + ox - r, py + oy - r, r * 2, r * 2); } } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const cloudSea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ map: seaTex, color: 0xffffff, emissive: 0x8fa6c0, emissiveIntensity: 0.25 })); cloudSea.rotation.x = -Math.PI / 2; cloudSea.position.y = -75; scene.add(cloudSea);
const CLOUDS = []; for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, fog: false })); const a = Math.random() * Math.PI * 2, r = 220 + Math.random() * 380, s = 70 + Math.random() * 110; sp.position.set(Math.cos(a) * r, -30 + Math.random() * 140, Math.sin(a) * r); sp.scale.set(s, s * 0.5, 1); scene.add(sp); CLOUDS.push({ sp, a, r, w: 0.002 + Math.random() * 0.004 }); }

const M = crearMundo(THREE, scene, { low: QUALITY === 'baja' });
// posproceso (calidad alta): bloom suave + FXAA, con el arma en primer plano en su propia pasada
let composer = null, fxaa = null, bloom = null;
if (Q.post) {
  try {
    composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
    const vp = new RenderPass(vmScene, vmCam); vp.clear = false; vp.clearDepth = true; composer.addPass(vp);
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.45, 1.05); composer.addPass(bloom);
    composer.addPass(new OutputPass()); fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa);
  } catch (e) { console.warn('Posproceso no disponible', e); composer = null; }
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); vmCam.aspect = w / h; vmCam.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); const pr = renderer.getPixelRatio(); fxaa.material.uniforms.resolution.value.set(1 / (w * pr), 1 / (h * pr)); }
}
addEventListener('resize', resize); resize();
// el sol sigue al jugador para que las sombras siempre se vean nítidas cerca
function updateSun() { const t = camera.position, k = 96 / (Q.shadow || 1024); const sx = Math.round(t.x / k) * k, sz = Math.round(t.z / k) * k; sun.target.position.set(sx, 0, sz); sun.position.set(sx + SUN_DIR.x * 150, SUN_DIR.y * 150, sz + SUN_DIR.z * 150); }

// ═══════════════════════ PARTÍCULAS ═══════════════════════
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
function makeParticles(max, size, additive) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), col = new Float32Array(max * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setDrawRange(0, 0);
  const m = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true }));
  m.frustumCulled = false; scene.add(m);
  const vel = new Float32Array(max * 3), life = new Float32Array(max), grav = new Float32Array(max), base = new Float32Array(max * 3), ml = new Float32Array(max); let n = 0;
  return {
    emit(x, y, z, vx, vy, vz, r, g, b, l, gr) { if (n >= max) return; const i = n++; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; base[i * 3] = r; base[i * 3 + 1] = g; base[i * 3 + 2] = b; life[i] = ml[i] = l; grav[i] = gr || 0; },
    update(dt) {
      for (let i = 0; i < n; i++) {
        life[i] -= dt; if (life[i] <= 0) { n--; if (i !== n) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = pos[n * 3 + k]; vel[i * 3 + k] = vel[n * 3 + k]; base[i * 3 + k] = base[n * 3 + k]; } life[i] = life[n]; ml[i] = ml[n]; grav[i] = grav[n]; } i--; continue; }
        vel[i * 3 + 1] -= grav[i] * dt; const dr = 1 - Math.min(0.9, dt * 1.5); vel[i * 3] *= dr; vel[i * 3 + 2] *= dr;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        const f = additive ? life[i] / ml[i] : 1; col[i * 3] = base[i * 3] * f; col[i * 3 + 1] = base[i * 3 + 1] * f; col[i * 3 + 2] = base[i * 3 + 2] * f;
      }
      geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    }
  };
}
const PSpark = makeParticles(700, 0.3, true), PBits = makeParticles(900, 0.2, false), PPuff = makeParticles(400, 1.6, false);
const tmpC = new THREE.Color();
function burst(p, n, colHex, spd, life, kind, grav) {
  const P = kind === 'puff' ? PPuff : kind === 'bits' ? PBits : PSpark;
  for (let i = 0; i < n; i++) {
    if (colHex === 'rainbow') tmpC.setHSL(Math.random(), 0.9, 0.6); else tmpC.set(colHex);
    const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - 1, s = spd * (0.4 + Math.random() * 0.6), q = Math.sqrt(1 - b * b);
    P.emit(p.x, p.y, p.z, Math.cos(a) * q * s, b * s + (kind === 'bits' ? spd * 0.4 : 0), Math.sin(a) * q * s, tmpC.r, tmpC.g, tmpC.b, life * (0.6 + Math.random() * 0.6), grav == null ? (kind === 'puff' ? -1 : 9) : grav);
  }
}
// bolas/anillos efímeros (explosiones, avisos)
const FXM = [];
function fxSphere(p, r, col, dur, op) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op || 0.7, depthWrite: false })); m.position.copy(p); m.scale.setScalar(0.1); scene.add(m); FXM.push({ m, t: 0, dur, r, kind: 'sph', op: op || 0.7 }); return m; }
function fxRing(p, r, col, dur) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.8, r, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(p); m.position.y += 0.08; scene.add(m); FXM.push({ m, t: 0, dur, kind: 'ring' }); return m; }
function updateFXM(dt) {
  for (let i = FXM.length - 1; i >= 0; i--) {
    const f = FXM[i]; f.t += dt; const k = f.t / f.dur;
    if (k >= 1) { scene.remove(f.m); if (f.kind !== 'beam') f.m.geometry.dispose(); f.m.material.dispose(); FXM.splice(i, 1); continue; }
    if (f.kind === 'sph') { f.m.scale.setScalar(0.2 + f.r * Math.sqrt(k)); f.m.material.opacity = f.op * (1 - k); }
    else if (f.kind === 'ring') { f.m.material.opacity = 0.35 + 0.5 * Math.abs(Math.sin(f.t * 12)); }
  }
}

// ═══════════════════════ AVATARES (jugadores y bots) ═══════════════════════
const SUITS = [0xe05252, 0x4f8fe6, 0x5fcf6a, 0xf2c14e, 0x9a6bff, 0xff7ad1, 0x3dd6d0, 0xff9a3d, 0x8a8f99, 0x2a3140, 0xf4f4f4, 0x7a4a2a];
const SKINS = [0xffd6b0, 0xf1c27d, 0xc68642, 0x8d5524, 0xffe0bd];
const AMAT = new Map(); const amat = c => { if (!AMAT.has(c)) AMAT.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1 })); return AMAT.get(c); };
const BG = new Map(); const bgeo = (w, h, d) => { const k = w + ',' + h + ',' + d; if (!BG.has(k)) BG.set(k, new THREE.BoxGeometry(w, h, d)); return BG.get(k); };
function textSprite(txt, col, w) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
  x.font = '46px "Lilita One",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const tw = Math.min(500, x.measureText(txt).width + 40);
  x.fillStyle = 'rgba(10,14,24,.55)'; if (x.roundRect) { x.beginPath(); x.roundRect(256 - tw / 2, 18, tw, 62, 22); x.fill(); } else x.fillRect(256 - tw / 2, 18, tw, 62);
  x.fillStyle = col || '#fff'; x.fillText(txt, 256, 51);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: true, transparent: true })); sp.scale.set(w || 2.4, (w || 2.4) * 96 / 512, 1); return sp;
}
function makeAvatar(name, col, isBot) { return robotListo() ? makeRobotAvatar(name, col, isBot) : makeBlocky(name, col, isBot); }
function addGliderTag(av, name, col, isBot, tagY) {
  const glider = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: SUITS[(col + 3) % SUITS.length], roughness: 0.6, side: THREE.DoubleSide });
  const wing = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.3, 3), gm); wing.rotation.x = Math.PI / 2; wing.scale.set(1, 1, 0.45); glider.add(wing);
  for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 4), amat(0x222222)); st.position.set(sx * 0.45, -0.6, 0); st.rotation.z = sx * 0.35; glider.add(st); }
  glider.position.set(0, 2.5, 0); glider.visible = false; av.root.add(glider); av.glider = glider;
  av.tag = textSprite(name, isBot ? '#ffd27a' : '#ffffff'); av.tag.position.y = tagY; av.tagY = tagY; av.root.add(av.tag);
}
function makeRobotAvatar(name, col, isBot) {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); rig.position.y = 0.9;
  const R = crearRobot(SUITS[col % SUITS.length], isBot ? 0xff4a3a : 0xffb82e), body = R.root;
  body.rotation.y = Math.PI; body.scale.setScalar(1.8); body.position.y = -0.9; rig.add(body);
  const J = R.J; J.armL.rotation.order = 'YXZ'; J.armR.rotation.order = 'YXZ';
  const aim = new THREE.Group(); aim.position.set(0.4, 0.11, 0); rig.add(aim);
  const hand = new THREE.Group(); hand.position.set(0.1, 0.14, -0.72); aim.add(hand);
  // el brazo derecho del personaje es el "L" del modelo (queda a la derecha al girarlo 180°)
  const av = { robot: true, R, root, rig, body, legL: J.legR, legR: J.legL, armL: J.armR, armR: J.armL, head: J.head, torso: J.torso, aim, hand, mark: null, wid: -2, wmesh: null, ph: Math.random() * 6, suit: SUITS[col % SUITS.length], col, tumble: 0, scale: 1, hs: 1 };
  addGliderTag(av, name, col, isBot, 2.12); scene.add(root); return av;
}
function makeBlocky(name, col, isBot) {
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); rig.position.y = 0.9;
  const suit = amat(SUITS[col % SUITS.length]), skin = amat(SKINS[hashStr(name) % SKINS.length]), dark = amat(0x22262e);
  const part = (w, h, d, m, x, y, z, parent) => { const ms = new THREE.Mesh(bgeo(w, h, d), m); ms.position.set(x, y, z); ms.castShadow = true; (parent || rig).add(ms); return ms; };
  const piv = (x, y, z, parent) => { const g = new THREE.Group(); g.position.set(x, y, z); (parent || rig).add(g); return g; };
  const legL = piv(-0.13, 0, 0), legR = piv(0.13, 0, 0); part(0.22, 0.86, 0.24, dark, 0, -0.43, 0, legL); part(0.22, 0.86, 0.24, dark, 0, -0.43, 0, legR);
  const torso = part(0.58, 0.64, 0.34, suit, 0, 0.33, 0);
  const armL = piv(-0.38, 0.6, 0), armR = piv(0.38, 0.6, 0); part(0.17, 0.62, 0.19, suit, 0, -0.29, 0, armL); part(0.17, 0.62, 0.19, suit, 0, -0.29, 0, armR);
  const hand = piv(0, -0.62, 0, armR); hand.rotation.x = -Math.PI / 2;
  const neck = piv(0, 0.66, 0), head = new THREE.Group(); neck.add(head);
  part(0.44, 0.44, 0.44, skin, 0, 0.22, 0, head); part(0.09, 0.1, 0.03, dark, -0.1, 0.25, -0.225, head); part(0.09, 0.1, 0.03, dark, 0.1, 0.25, -0.225, head);
  const av = { robot: false, root, rig, legL, legR, torso, armL, armR, hand, neck, head, mark: null, wid: -2, wmesh: null, ph: Math.random() * 6, suit: SUITS[col % SUITS.length], col, tumble: 0, scale: 1, hs: 1 };
  addGliderTag(av, name, col, isBot, 2.45); scene.add(root); return av;
}
function avSetWeapon(av, wid, look) {
  const key = wid + '|' + (look || ''); if (av.wkey === key) return; av.wkey = key;
  if (av.wmesh) { av.hand.remove(av.wmesh); av.wmesh = null; } if (wid == null || wid < -1) return;
  const m = wid === -1 ? consumibleMundo(look && look.startsWith('c:') ? look.slice(2) : 'venda') : armaMundo(wid, look, look === 'water' ? plasticize : look === 'gold' ? goldify : null);
  m.scale.setScalar(look === 'giant' ? 5 : av.robot ? 1.15 : 1);
  av.wmesh = m; av.hand.add(m);
}
function avSetMark(av, txt, col) { if (av.markTxt === txt) return; av.markTxt = txt; if (av.mark) { av.root.remove(av.mark); av.mark.material.map.dispose(); av.mark.material.dispose(); av.mark = null; } if (txt) { av.mark = textSprite(txt, col || '#ff3d3d', 3.4); av.mark.position.y = 2.95; av.root.add(av.mark); } }
function avDispose(av) { scene.remove(av.root); if (av.R) av.R.dispose(); av.tag.material.map.dispose(); av.tag.material.dispose(); if (av.mark) { av.mark.material.map.dispose(); av.mark.material.dispose(); } }
// animación: st = { spd, ground, crouch, slide, glide, dance, pitch, fire, freefall, frozen }
function avAnimate(av, dt, st, t) {
  av.ph += dt * (2 + st.spd * 1.3); const mv = Math.min(1, st.spd / 7), sw = Math.sin(av.ph) * mv * 0.75;
  av.rig.position.y = 0.9; av.rig.rotation.set(0, 0, 0);
  if (av.robot) {
    const aimX = -(Math.PI / 2 + clamp(st.pitch, -1.2, 1.2)); av.legL.scale.y = av.legR.scale.y = 1; av.hand.visible = true;
    // nivel de detalle: el modelo completo solo cerca de la cámara (con margen para que no parpadee)
    const d2 = av.root.position.distanceToSquared(camera.position); av.R.setLod(d2 < (av.R.lod === 0 ? 196 : 121) ? 0 : 1);
    av.rig.position.y = 0.9 + Math.abs(Math.sin(av.ph)) * 0.035 * mv;
    av.legL.rotation.set(-sw, 0, 0); av.legR.rotation.set(sw, 0, 0);
    av.armR.rotation.set(aimX, 0, 0); av.armL.rotation.set(aimX + 0.3, -0.55, 0);
    av.aim.rotation.x = clamp(st.pitch, -1.2, 1.2); av.head.rotation.set(clamp(-st.pitch * 0.45, -0.5, 0.5), 0, 0);
    if (!st.ground && !st.glide && !st.freefall) { av.legL.rotation.x = 0.5; av.legR.rotation.x = -0.3; }
    if (st.crouch) { av.rig.position.y = 0.66; av.legL.scale.y = av.legR.scale.y = 0.55; }
    if (st.slide) { av.rig.position.y = 0.55; av.rig.rotation.x = 0.55; av.legL.rotation.x = -1.2; av.legR.rotation.x = -1.0; }
    if (st.glide || st.freefall) { av.armL.rotation.set(-Math.PI * 0.95, 0, 0); av.armR.rotation.set(-Math.PI * 0.95, 0, 0); av.hand.visible = false; if (st.freefall) av.rig.rotation.x = -1.0; }
    if (st.dance) { const b = Math.abs(Math.sin(t * 8)); av.rig.position.y = 0.9 + b * 0.16; av.legL.rotation.x = Math.sin(t * 8) * 0.5; av.legR.rotation.x = -Math.sin(t * 8) * 0.5; av.armR.rotation.set(-Math.PI * 0.85, Math.sin(t * 8) * 0.6, 0); av.armL.rotation.set(-Math.PI * 0.4, 0.6, 0); av.rig.rotation.y = Math.sin(t * 4) * 0.4; av.hand.visible = false; }
    if (st.fire) av.aim.rotation.x += Math.random() * 0.03;
  } else {
    av.head.rotation.x = clamp(-st.pitch * 0.6, -0.6, 0.6);
    av.legL.rotation.set(sw, 0, 0); av.legR.rotation.set(-sw, 0, 0); av.armL.rotation.set(Math.PI / 2 - 0.25 + st.pitch, 0, 0.35); av.armR.rotation.set(Math.PI / 2 + st.pitch, 0, 0);
    if (st.crouch) { av.rig.position.y = 0.62; av.legL.rotation.x = -1.1; av.legR.rotation.x = -1.1; }
    if (st.slide) { av.rig.position.y = 0.45; av.rig.rotation.x = 0.7; }
    if (st.glide || st.freefall) { av.armL.rotation.set(Math.PI * 0.95, 0, 0.3); av.armR.rotation.set(Math.PI * 0.95, 0, -0.3); }
    if (st.dance) { const b = Math.abs(Math.sin(t * 8)); av.rig.position.y = 0.9 + b * 0.18; av.armR.rotation.set(Math.PI * 0.7, 0, Math.sin(t * 8) * 0.7); }
  }
  if (av.tumble > 0) { av.tumble -= dt; av.rig.rotation.x = t * 14; av.rig.rotation.z = t * 9; }
  av.glider.visible = !!st.glide;
  av.head.scale.setScalar(lerp(av.head.scale.x, av.hs, Math.min(1, dt * 6))); av.root.scale.setScalar(lerp(av.root.scale.x, av.scale, Math.min(1, dt * 6)));
  av.tag.position.y = av.tagY + (av.head.scale.x - 1) * (av.robot ? 0.62 : 0.5); if (av.mark) av.mark.position.y = av.tag.position.y + 0.5;
}
// colores especiales de armas para eventos
const PLASTIC = [0xff8a1f, 0x22c3ff, 0x3dff8a, 0xffe14d, 0xff5ab4].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0 }));
function plasticize(g) { let i = 0; g.traverse(o => { if (o.isMesh) { o.material = PLASTIC[i++ % PLASTIC.length]; } }); }
const GOLDM = new THREE.MeshStandardMaterial({ color: 0xf3bf4a, metalness: 1, roughness: 0.22, emissive: 0x3a2400, emissiveIntensity: 0.4 });
function goldify(g) { g.traverse(o => { if (o.isMesh) o.material = GOLDM; }); }

// ═══════════════════════ ENTRADA ═══════════════════════
const keys = {}, mouse = { l: false, r: false, lHit: false }; let lookDX = 0, lookDY = 0, wheel = 0, locked = false;
const tap = { jump: false, use: false, reload: false, slide: false, dash: false, build: false, piece: false, slot: -1 };
let sens = LS.get('rv_sens', 1), uiOpen = null; // uiOpen: 'pause' | 'admin' | 'chat' | 'board' ...
addEventListener('keydown', e => {
  if (!started) return; const k = e.key.toLowerCase();
  if (uiOpen === 'chat') { if (k === 'escape') closeChat(); return; }
  if (e.target && e.target.tagName === 'INPUT') return;
  if (k === 'tab') { e.preventDefault(); showBoard(true); return; }
  if (k === 'escape') { if (uiOpen === 'admin') { toggleAdmin(false); return; } if (uiOpen === 'pause') { setPause(false); return; } setPause(true); return; }
  if (uiOpen === 'pause') return;
  if (k === 'p' || k === '`' || k === 'º') { toggleAdmin(); return; }
  if (uiOpen === 'admin') return;
  if (k === 't' || k === 'enter') { e.preventDefault(); openChat(); return; }
  keys[k] = true;
  if (k === ' ') { e.preventDefault(); if (!e.repeat) tap.jump = true; }
  if (k === 'e') tap.use = true; if (k === 'r') tap.reload = true; if (k === 'f') tap.dash = true;
  if ((k === 'c' || k === 'control') && !e.repeat) tap.slide = true;
  if (k === 'b') tap.build = true; if (k === 'q') tap.piece = true;
  if (k === 'g' && !e.repeat) emote();
  if (k >= '1' && k <= '6') tap.slot = Number(k) - 1;
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === 'tab') showBoard(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; });
canvas.addEventListener('mousedown', e => {
  if (!started || MOBILE) return; audioInit();
  if (!locked && !uiOpen && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (er) { } }
  if (e.button === 0) { mouse.l = true; mouse.lHit = true; } if (e.button === 2) mouse.r = true;
});
addEventListener('mouseup', e => { if (e.button === 0) mouse.l = false; if (e.button === 2) mouse.r = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
let dragLook = null;
addEventListener('mousemove', e => { if (locked) { lookDX += e.movementX; lookDY += e.movementY; } else if (dragLook && !MOBILE) { lookDX += e.clientX - dragLook.x; lookDY += e.clientY - dragLook.y; dragLook.x = e.clientX; dragLook.y = e.clientY; } });
canvas.addEventListener('pointerdown', e => { if (!MOBILE && !locked && e.pointerType === 'mouse' && !document.pointerLockElement) dragLook = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { dragLook = null; });
addEventListener('wheel', e => { if (started && !uiOpen) wheel += Math.sign(e.deltaY); }, { passive: true });
document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; if (was && !locked && started && !uiOpen && !MOBILE) setPause(true); });

// ── controles táctiles ──
const TJ = { id: null, x: 0, y: 0 }, TL = { id: null, x: 0, y: 0 };
function setupTouch() {
  if (!MOBILE) return; document.body.classList.add('mobile');
  const J = $('tjoy'), K = J.firstElementChild;
  const jm = e => { const r = J.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = Math.min(1, Math.hypot(dx, dy) / (r.width / 2)), a = Math.atan2(dy, dx); TJ.x = Math.cos(a) * m; TJ.y = -Math.sin(a) * m; K.style.transform = 'translate(' + Math.cos(a) * m * 40 + 'px,' + Math.sin(a) * m * 40 + 'px)'; };
  J.addEventListener('pointerdown', e => { TJ.id = e.pointerId; J.setPointerCapture(e.pointerId); jm(e); audioInit(); });
  J.addEventListener('pointermove', e => { if (TJ.id === e.pointerId) jm(e); });
  const je = e => { if (TJ.id === e.pointerId) { TJ.id = null; TJ.x = TJ.y = 0; K.style.transform = ''; } }; J.addEventListener('pointerup', je); J.addEventListener('pointercancel', je);
  const lz = $('tlook');
  lz.addEventListener('pointerdown', e => { if (TL.id !== null) return; TL.id = e.pointerId; TL.x = e.clientX; TL.y = e.clientY; lz.setPointerCapture(e.pointerId); audioInit(); });
  lz.addEventListener('pointermove', e => { if (TL.id === e.pointerId) { lookDX += (e.clientX - TL.x) * 1.6; lookDY += (e.clientY - TL.y) * 1.6; TL.x = e.clientX; TL.y = e.clientY; } });
  const le = e => { if (TL.id === e.pointerId) TL.id = null; }; lz.addEventListener('pointerup', le); lz.addEventListener('pointercancel', le);
  const btn = (id, down, up) => { const b = $(id); if (!b) return; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); audioInit(); down(); }); if (up) { b.addEventListener('pointerup', e => { e.preventDefault(); up(); }); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); } };
  btn('tb-fire', () => { mouse.l = true; mouse.lHit = true; }, () => { mouse.l = false; });
  btn('tb-aim', () => { mouse.r = !mouse.r; });
  btn('tb-jump', () => { tap.jump = true; keys[' '] = true; }, () => { keys[' '] = false; });
  btn('tb-slide', () => { tap.slide = true; keys.shift = true; }, () => { keys.shift = false; });
  btn('tb-reload', () => { tap.reload = true; }); btn('tb-dash', () => { tap.dash = true; }); btn('tb-use', () => { tap.use = true; });
  btn('tb-build', () => { tap.build = true; }); btn('tb-piece', () => { tap.piece = true; }); btn('tb-menu', () => setPause(true));
  btn('tb-admin', () => toggleAdmin()); btn('tb-board', () => showBoard(!$('board').classList.contains('on')));
}

// ═══════════════════════ ESTADO ═══════════════════════
let started = false, TS = 1, isHost = true, ROOM = null, frameT = 0;
const ACT = new Map();       // otros combatientes: jugadores remotos y bots
const EVA = new Map();       // eventos activos: id → { end, tg, sd, by }
const on = id => { const e = EVA.get(id); return !!e && e.end > nowS(); };
const KATANA = ARMAS.findIndex(w => w.n === 'Katana mítica');
const KNIFE_GIANT = Object.assign({}, ARMAS[KATANA], { rng: 7.5, dmg: 60, kb: 12, rpm: 110, giant: true, n: 'Cuchillo gigante' });
function effWid(wid) { if (wid == null || wid < 0) return wid; if (on('err404')) return PISTOLA_JUGUETE; if (on('knives')) return KATANA; return wid; }
function wdef(wid) { const e = effWid(wid); if (e === KATANA && on('knives')) return KNIFE_GIANT; return ARMAS[e] || ARMAS[PICO]; }
function wlook(wid) { if (wid == null || wid < 0) return ''; if (on('knives')) return 'giant'; const w = ARMAS[effWid(wid)]; if (on('water') && w && !w.melee) return 'water'; if (on('golden')) return 'gold'; return ''; }
const THROWS = {
  granada: { pv: 'grenade', spd: 24, grv: 20, life: 2, bnc: 3, exp: 4.5, dmg: 70, kb: 12, fuse: true, snd: { t: 'pop', f: 260 } },
  pedo: { pv: 'fartball', spd: 22, grv: 20, life: 1.6, bnc: 2, exp: 3.5, dmg: 15, kb: 3, fuse: true, sp: 'fart', snd: { t: 'fart', f: 100 } },
  boing: { pv: 'grenade', spd: 22, grv: 20, life: 1.4, bnc: 2, exp: 5, dmg: 0, kb: 0, fuse: true, sp: 'launch', snd: { t: 'boing', f: 250 } }
};
const CONS_IDX = Object.fromEntries(CONSUMIBLES.map((c, i) => [c.id, i]));

const me = {
  body: { p: new THREE.Vector3(0, 70, 0), v: new THREE.Vector3(), r: 0.4, h: 1.8, ground: false },
  yaw: 0, pitch: 0, hp: 100, sh: 0, inv: [], sel: 1, wood: 60, alive: false, deadT: 0, glide: false, freefall: false,
  slideT: 0, slideCD: 0, dashCD: 0, airDash: true, crouch: false, fireCD: 0, burst: 0, burstT: 0, reloadT: 0, reloadMax: 0, useT: 0, useMax: 0, useId: null, useSnd: null,
  spin: 0, ads: 0, bloom: 0, kickP: 0, kills: 0, deaths: 0, streak: 0, nem: {}, frozenT: 0, slowT: 0, tinyT: 0, burnT: 0, burnBy: null, prot: 0, landT: 0,
  build: false, bty: 0, lastHitBy: null, lastHitT: 0, scale: 1, hs: 1, melee: 0, killer: null, specT: 0, wasGround: false, airJumps: 0, pickT: 0, chestT: 0, stuckLoad: 0, tumble: 0
};
function newItem(wid) { const w = ARMAS[wid]; return { k: 'w', w: wid, mag: w.melee ? 0 : w.mag, res: w.melee ? 0 : w.mag * 4 }; }
function resetLoadout() { me.inv = [{ k: 'w', w: PICO, mag: 0, res: 0 }, newItem(ARMA_INICIAL), null, null, null, null]; me.sel = 1; me.wood = 60; }
resetLoadout();
const curItem = () => me.inv[me.sel];

// ═══════════════════════ OBJETIVOS / IMPACTOS ═══════════════════════
// cada objetivo: { id, p (pies), s escala, hs escala de cabeza, cr agachado }
function forTargets(fn) {
  if (me.alive) fn({ id: PID, p: me.body.p, s: me.scale, hs: me.hs, cr: me.crouch || me.slideT > 0, me: true });
  for (const a of ACT.values()) if (a.alive) fn({ id: a.id, p: a.p, s: a.scale, hs: a.hs, cr: a.cr, a });
}
const _tc = new THREE.Vector3();
const tCenter = (t, out) => (out || _tc).set(t.p.x, t.p.y + (t.cr ? 0.55 : 0.75) * t.s, t.p.z);
// el robot de YEFREE tiene la cabeza grande: el centro queda a ~1,32 m y crece desde el cuello con los cabezones
const tHead = (t, out) => (out || _tc).set(t.p.x, t.p.y + ((t.cr ? 0.78 : 1.01) + 0.31 * t.hs) * t.s, t.p.z);
function segSphere(o, d, len, c, r) { const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z, b = ox * d.x + oy * d.y + oz * d.z, cc = ox * ox + oy * oy + oz * oz - r * r, disc = b * b - cc; if (disc < 0) return -1; const t = -b - Math.sqrt(disc); return t >= 0 && t <= len ? t : (cc < 0 ? 0 : -1); }
function segBox(o, d, len, x0, y0, z0, x1, y1, z1) { let t0 = 0, t1 = len; const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z], lo = [x0, y0, z0], hi = [x1, y1, z1]; for (let a = 0; a < 3; a++) { if (Math.abs(dd[a]) < 1e-9) { if (oo[a] < lo[a] || oo[a] > hi[a]) return -1; continue; } let ta = (lo[a] - oo[a]) / dd[a], tb = (hi[a] - oo[a]) / dd[a]; if (ta > tb) { const q = ta; ta = tb; tb = q; } if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return -1; } return t0; }
const _hc = new THREE.Vector3();
function segTargets(o, d, len, skip, skipSet) {
  let best = null;
  forTargets(t => {
    if (t.id === skip || (skipSet && skipSet.has(t.id))) return;
    const s = t.s, hr = 0.36 * s * t.hs; tHead(t, _hc);
    let th = segSphere(o, d, len, _hc, hr);
    const top = t.p.y + (t.cr ? 0.78 : 1.01) * s, w = 0.36 * s;
    let tb = segBox(o, d, len, t.p.x - w, t.p.y, t.p.z - w, t.p.x + w, top, t.p.z + w);
    let tt = -1, head = false; if (th >= 0 && (tb < 0 || th <= tb + 0.05)) { tt = th; head = true; } else if (tb >= 0) tt = tb;
    if (tt >= 0 && (!best || tt < best.t)) best = { t: tt, id: t.id, head, tgt: t };
  });
  return best;
}
function posOf(id) { if (id === PID) return me.body.p; const a = ACT.get(id); return a ? a.p : null; }
function nameOf(id) { if (id === PID) return user.name; const a = ACT.get(id); if (a) return a.name; return { storm: 'la tormenta', lava: 'la lava', void: 'el vacío', meteor: 'un meteorito', omae: 'Kenshiro', gas: 'un pedo' }[id] || '???'; }

// ═══════════════════════ PROYECTILES ═══════════════════════
const PROJ = [];
const PGEO = { tracer: new THREE.BoxGeometry(0.035, 0.035, 1.4), ball: new THREE.SphereGeometry(0.09, 8, 6), big: new THREE.SphereGeometry(0.2, 10, 8), rocket: new THREE.CylinderGeometry(0.07, 0.09, 0.6, 8), arrow: new THREE.BoxGeometry(0.03, 0.03, 0.7), chick: new THREE.SphereGeometry(0.16, 8, 6), beam: new THREE.CylinderGeometry(0.04, 0.04, 1, 6, 1, true), flame: new THREE.SphereGeometry(0.22, 6, 5), boomer: new THREE.BoxGeometry(0.45, 0.03, 0.1) };
PGEO.rocket.rotateX(Math.PI / 2); PGEO.beam.rotateX(Math.PI / 2); PGEO.beam.translate(0, 0, 0.5);
const PMAT = {}, BUBBLE_MAT = new THREE.MeshBasicMaterial({ color: 0x9ae8ff, transparent: true, opacity: 0.5 }); const pmat = (c, add) => { const k = c + (add ? 'a' : ''); if (!PMAT[k]) PMAT[k] = new THREE.MeshBasicMaterial({ color: c, transparent: !!add, opacity: add ? 0.9 : 1, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !add }); return PMAT[k]; };
const PV = {
  tracer: () => new THREE.Mesh(PGEO.tracer, pmat(0xfff2a0, true)), ball: c => new THREE.Mesh(PGEO.ball, pmat(c || 0x3dc7ff)), bubble: () => new THREE.Mesh(PGEO.big, BUBBLE_MAT),
  rocket: () => new THREE.Mesh(PGEO.rocket, pmat(0x5a6a4a)), grenade: () => new THREE.Mesh(PGEO.ball, pmat(0x2f4a2f)), melon: () => new THREE.Mesh(PGEO.big, pmat(0x3ea33a)), fartball: () => new THREE.Mesh(PGEO.big, pmat(0x7aa33a)),
  arrow: () => new THREE.Mesh(PGEO.arrow, pmat(0x8a5a24)), carrot: () => new THREE.Mesh(PGEO.arrow, pmat(0xff8a1f)), water: () => new THREE.Mesh(PGEO.ball, pmat(0x22c3ff)), snow: () => new THREE.Mesh(PGEO.ball, pmat(0xffffff)),
  goo: () => new THREE.Mesh(PGEO.ball, pmat(0xffe14d)), popcorn: () => new THREE.Mesh(PGEO.ball, pmat(0xfff6d5)), heart: () => new THREE.Mesh(PGEO.ball, pmat(0xff5ab4)), bread: () => new THREE.Mesh(PGEO.arrow, pmat(0xd9a35a)),
  sock: () => new THREE.Mesh(PGEO.ball, pmat(0xeeeeee)), noodle: () => new THREE.Mesh(PGEO.arrow, pmat(0xf5d76e)), flame: () => new THREE.Mesh(PGEO.flame, pmat(0xff7a1f, true)), boomerang: () => new THREE.Mesh(PGEO.boomer, pmat(0xd98a3a)),
  chicken: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(PGEO.chick, pmat(0xffe14d))); const h = new THREE.Mesh(PGEO.ball, pmat(0xffe14d)); h.position.set(0, 0.12, -0.15); g.add(h); const b = new THREE.Mesh(PGEO.ball, pmat(0xff7a1f)); b.scale.set(0.6, 0.4, 0.8); b.position.set(0, 0.11, -0.25); g.add(b); return g; }
};
const _dir = new THREE.Vector3(), _seg = new THREE.Vector3(), _tmp = new THREE.Vector3(), _tmp2 = new THREE.Vector3();
// o: { own, loc, wi, w (def), p, d, thr }
function spawnProj(o) {
  const w = o.w; let spd = w.spd, grv = w.grv || 0, pv = w.pv || 'tracer', life = w.life || 1, bnc = w.bnc || 0, exp = w.exp || 0, sp = w.sp || null, boom = sp === 'boomerang';
  if (!o.thr) {
    if (on('water')) { pv = 'water'; spd = Math.min(spd, 75); grv = 9; sp = 'water'; exp = 0; life = Math.max(life, 1.3); }
    if (on('chicken')) { pv = 'chicken'; spd = Math.min(spd, 90); grv = Math.max(grv, 4); life = Math.max(life, 1.5); }
    if (on('explosive') && !exp) exp = 2.4;
    if (on('boomerang')) { spd = Math.min(spd, 55); life = 3.2; boom = true; grv = 0; }
  }
  if (pv === 'beam' && !boom && !on('water') && !on('chicken')) { beamShot(o, w, sp); return; }
  const pr = { own: o.own, loc: o.loc, wi: o.wi, w, p: o.p.clone(), v: o.d.clone().multiplyScalar(spd), spd, grv, life, bnc, exp, sp, pv, t: 0, dist: 0, boom, back: false, hit: new Set(), mesh: null, thr: o.thr || null, split: false };
  const mk = PV[pv] || PV.tracer; pr.mesh = pv === 'ball' ? PV.ball(w.a) : mk(); if (pv === 'tracer') pr.mesh.scale.z = clamp(spd / 250, 0.6, 2.5);
  pr.mesh.position.copy(pr.p); scene.add(pr.mesh); PROJ.push(pr); return pr;
}
function removeProj(i) { const pr = PROJ[i]; scene.remove(pr.mesh); PROJ.splice(i, 1); }
// rayo instantáneo (cañones de riel, láseres)
function beamShot(o, w, sp) {
  const d = o.d, p = o.p, maxL = w.rng || 300, wh = M.ray(p, d, maxL); let L = wh ? wh.t : maxL; const hitSet = new Set();
  for (let k = 0; k < (w.pierce ? 4 : 1); k++) { const h = segTargets(p, d, L, o.own, hitSet); if (!h) break; hitSet.add(h.id); if (o.loc) dealHit(o.own, h, w, o.wi, sp, d); _tmp.copy(d).multiplyScalar(h.t).add(p); burst(_tmp, 10, h.head ? 0xffe14d : 0xffffff, 6, 0.3); if (!w.pierce) { L = h.t; break; } }
  if (wh && o.loc && wh.kind === 'build') damageBuildNet(wh.ref, w.dmg * 0.8);
  const m = new THREE.Mesh(PGEO.beam, new THREE.MeshBasicMaterial({ color: sp === 'confetti' ? 0xff3df0 : w.b || 0x9ae8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(p); m.scale.set(1.6, 1.6, L); m.lookAt(_tmp.copy(d).add(p)); scene.add(m); FXM.push({ m, t: 0, dur: 0.25, kind: 'beam' });
  _tmp.copy(d).multiplyScalar(L).add(p); burst(_tmp, 8, w.b || 0x9ae8ff, 5, 0.3); if (sp === 'confetti') burst(_tmp, 20, 'rainbow', 6, 1, 'bits');
}
// daño de un impacto directo (lo decide quien disparó)
function dealHit(own, h, w, wi, sp, dir) {
  let dmg = w.dmg * (h.head ? (w.hd || 1.5) : 1);
  if (on('golden') && w.r != null) dmg *= RAREZAS[5].m / RAREZAS[w.r].m;
  if (on('headshot')) dmg = h.head ? dmg * 1.5 : 0;
  if (on('sudden')) dmg *= 4;
  const imp = EVA.get('impostor'); if (imp && on('impostor') && imp.tg === own) dmg *= 2;
  if (own !== PID) { const a = ACT.get(own); if (a && a.isBot) dmg *= 0.55; }
  let kb = (w.kb || 1);
  if (sp === 'water' || on('water')) { dmg = Math.min(dmg, w.dmg < 10 ? w.dmg : 0); kb = Math.max(kb, 7); sp = sp || 'water'; }
  if (on('nuke')) { dmg = 0; kb = 26; sp = 'nuke'; }
  const kv = [dir.x * kb, Math.max(0.15, dir.y + 0.25) * kb * 0.6, dir.z * kb];
  if (sp === 'lifesteal' && dmg > 0) heal(own, dmg * 0.35);
  localDamage(own, h.id, dmg, kv, h.head, wi, sp);
}
function heal(id, n) { if (id === PID) { me.hp = Math.min(100, me.hp + n); } else { const a = ACT.get(id); if (a && a.sim) a.sim.hp = Math.min(100, a.sim.hp + n); } }
function updateProjectiles(dt) {
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const pr = PROJ[i]; pr.t += dt;
    if (pr.t > pr.life) { if (pr.exp || pr.thr) explode(pr.p, pr.exp || 3, pr.w.dmg, pr.w.kb, pr.own, pr.wi, pr.loc, pr.sp); else if (pr.pv === 'water') splash(pr.p); removeProj(i); continue; }
    pr.v.y -= pr.grv * dt;
    if (pr.boom) { if (!pr.back && pr.dist > 10) { pr.back = true; pr.hit.clear(); } if (pr.back) { const op = posOf(pr.own); if (op) { _tmp.set(op.x, op.y + 1.2, op.z).sub(pr.p); const L = _tmp.length(); if (L < 0.8) { removeProj(i); continue; } _tmp.multiplyScalar(pr.spd / L); pr.v.lerp(_tmp, Math.min(1, dt * 5)); } } }
    if (pr.sp === 'homing' && pr.t > 0.3) { let best = null, bd = 45; forTargets(t => { if (t.id === pr.own) return; const c = tCenter(t, _tmp2); const d = c.distanceTo(pr.p); if (d < bd) { bd = d; best = c.clone(); } }); if (best) { best.sub(pr.p).normalize().multiplyScalar(pr.spd); pr.v.lerp(best, Math.min(1, dt * 2.2)); } }
    if (pr.sp === 'split' && !pr.split && pr.t > 0.12) { pr.split = true; for (const a of [-0.1, 0.1]) { _dir.copy(pr.v).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, a); spawnProj({ own: pr.own, loc: pr.loc, wi: pr.wi, w: Object.assign({}, pr.w, { sp: null }), p: pr.p, d: _dir }); } }
    _seg.copy(pr.v).multiplyScalar(dt); const len = _seg.length(); if (len < 1e-6) continue; _dir.copy(_seg).multiplyScalar(1 / len);
    const wh = M.ray(pr.p, _dir, len);
    const skip = (pr.boom && pr.back) || pr.t > 0.6 ? null : pr.own;
    const th = segTargets(pr.p, _dir, wh ? wh.t : len, skip, pr.hit);
    if (th) {
      _tmp.copy(_dir).multiplyScalar(th.t).add(pr.p);
      if (pr.loc && !pr.thr) dealHit(pr.own, th, pr.w, pr.wi, pr.sp, _dir);
      impactFx(_tmp, pr, th.head);
      if (pr.exp || pr.thr) { explode(_tmp, pr.exp || 3, pr.w.dmg, pr.w.kb, pr.own, pr.wi, pr.loc, pr.sp); removeProj(i); continue; }
      pr.hit.add(th.id); if (!pr.boom) { removeProj(i); continue; }
    }
    if (wh) {
      _tmp.copy(_dir).multiplyScalar(wh.t).add(pr.p);
      if (pr.loc && wh.kind === 'build' && !pr.exp) damageBuildNet(wh.ref, pr.w.dmg * (pr.w.pel > 1 ? 0.6 : 1));
      if (pr.bnc > 0 || pr.boom) { pr.bnc--; const n = wh.n, dv = pr.v.x * n[0] + pr.v.y * n[1] + pr.v.z * n[2]; pr.v.x -= 2 * dv * n[0]; pr.v.y -= 2 * dv * n[1]; pr.v.z -= 2 * dv * n[2]; pr.v.multiplyScalar(pr.thr ? 0.55 : 0.85); pr.p.copy(_tmp).addScaledVector(_dir, -0.05); if (pr.pv === 'bubble' || pr.pv === 'ball') synth({ t: 'boing', f: 500 }, 0.12, pr.p); continue; }
      if (pr.exp) { explode(_tmp, pr.exp, pr.w.dmg, pr.w.kb, pr.own, pr.wi, pr.loc, pr.sp); removeProj(i); continue; }
      impactFx(_tmp, pr, false, wh.n); removeProj(i); continue;
    }
    pr.p.add(_seg); pr.dist += len; pr.mesh.position.copy(pr.p);
    if (pr.pv === 'boomerang') pr.mesh.rotation.y += dt * 25; else { _tmp.copy(pr.p).add(pr.v); pr.mesh.lookAt(_tmp); }
    if (pr.pv === 'rocket' && Math.random() < 0.7) PPuff.emit(pr.p.x, pr.p.y, pr.p.z, 0, 0.5, 0, 0.75, 0.75, 0.75, 0.8, -0.5);
    if (pr.pv === 'water' && Math.random() < 0.5) PBits.emit(pr.p.x, pr.p.y, pr.p.z, 0, 0, 0, 0.3, 0.7, 1, 0.3, 6);
    if (pr.pv === 'flame') { pr.mesh.scale.setScalar(1 + pr.t * 4); PSpark.emit(pr.p.x, pr.p.y, pr.p.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, 1, 0.45, 0.1, 0.3, -2); }
  }
}
function splash(p) { burst(p, 12, 0x5ad0ff, 4, 0.5, 'bits'); }
function impactFx(p, pr, head, n) {
  if (pr.pv === 'water' || pr.sp === 'water') { splash(p); return; }
  if (pr.sp === 'confetti') burst(p, 14, 'rainbow', 5, 0.9, 'bits');
  if (pr.pv === 'chicken') { synth({ t: 'honk', f: 520 }, 0.35, p); burst(p, 10, 0xffe14d, 4, 0.6, 'bits'); }
  burst(p, head ? 10 : 6, head ? 0xffe14d : 0xffd9a0, 5, 0.25);
}

// ═══════════════════════ EXPLOSIONES Y NUBES ═══════════════════════
const GAS = [];
function explode(p, R, dmg, kb, own, wi, loc, sp) {
  const pos = p.clone(), conf = sp === 'confetti';
  if (sp === 'launch') { fxSphere(pos, R, 0x3dff8a, 0.4, 0.5); synth({ t: 'boing', f: 200 }, 0.6, pos); }
  else if (sp === 'fart') { for (let i = 0; i < 18; i++) PPuff.emit(pos.x + (Math.random() - 0.5) * 2, pos.y + Math.random(), pos.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.4, (Math.random() - 0.5) * 2, 0.45, 0.65, 0.2, 3, -0.3); playRand(['fart1', 'fart3', 'fartRev'], { pos, vol: 0.9 }); GAS.push({ p: pos, r: R, t: 0, dur: 4.5, own, wi, loc }); }
  else { fxSphere(pos, R, conf ? 0xff3df0 : 0xffa53d, 0.45, 0.75); burst(pos, 26, conf ? 'rainbow' : 0xffb14d, 12, 0.6); for (let i = 0; i < 10; i++) PPuff.emit(pos.x, pos.y, pos.z, (Math.random() - 0.5) * 6, Math.random() * 3, (Math.random() - 0.5) * 6, 0.35, 0.35, 0.35, 1.4, -0.6); synth({ t: 'boom', f: 90 }, 0.8, pos); if (conf) { burst(pos, 40, 'rainbow', 8, 1.6, 'bits'); play('party', { pos, vol: 0.7 }); } }
  const dc = camera.position.distanceTo(pos); if (dc < R * 4) shake = Math.max(shake, (1 - dc / (R * 4)) * 0.6);
  if (!loc) return;
  forTargets(t => {
    const c = tCenter(t, _tmp2), d = c.distanceTo(pos); if (d > R + 0.6 * t.s) return; if (!M.lineOfSight(pos, c)) return;
    const f = clamp(1 - d / (R + 0.6 * t.s), 0.15, 1); _tmp.copy(c).sub(pos); if (_tmp.lengthSq() < 1e-4) _tmp.set(0, 1, 0); _tmp.normalize();
    if (sp === 'launch') { localDamage(own, t.id, 0, [_tmp.x * 6, 24, _tmp.z * 6], false, wi, 'launch'); return; }
    let dm = dmg * f * (t.id === own ? 0.35 : 1); if (on('sudden')) dm *= 4; if (on('nuke')) dm = 0; if (on('water')) dm = 0;
    const k = (on('nuke') ? 26 : kb) * f; localDamage(own, t.id, dm, [_tmp.x * k, Math.max(0.4, _tmp.y) * k * 0.8 + 3, _tmp.z * k], false, wi, sp === 'fart' ? null : sp);
  });
  for (const b of [...M.builds.values()]) { const cx = (b.col.x0 + b.col.x1) / 2, cy = (b.col.y0 + b.col.y1) / 2, cz = (b.col.z0 + b.col.z1) / 2; if (Math.hypot(cx - pos.x, cy - pos.y, cz - pos.z) < R + 2.2) damageBuildNet(b.id, Math.max(60, dmg * 1.2)); }
}
function updateGas(dt) {
  for (let i = GAS.length - 1; i >= 0; i--) {
    const g = GAS[i]; g.t += dt; if (g.t > g.dur) { GAS.splice(i, 1); continue; }
    if (Math.random() < 0.35) PPuff.emit(g.p.x + (Math.random() - 0.5) * g.r * 1.6, g.p.y + Math.random() * 1.5, g.p.z + (Math.random() - 0.5) * g.r * 1.6, 0, 0.3, 0, 0.45, 0.65, 0.2, 1.6, -0.2);
    if (me.alive && me.body.p.distanceTo(g.p) < g.r + 0.5) hurtMe(9 * dt, null, g.own === PID ? 'gas' : g.own, false, g.wi, null, true);
    if (isHost) for (const a of ACT.values()) if (a.sim && a.alive && a.p.distanceTo(g.p) < g.r + 0.5) hurtBot(a, 9 * dt, null, g.own, false, g.wi, null);
  }
}

// ═══════════════════════ DAÑO ═══════════════════════
let hitFlash = 0, shake = 0, dmgDirA = null, dmgDirT = 0;
function localDamage(fromId, toId, dmg, kb, head, wi, sp) {
  if (toId === PID) { hurtMe(dmg, kb, fromId, head, wi, sp); return; }
  const a = ACT.get(toId); if (!a || !a.alive) return;
  if (a.sim) hurtBot(a, dmg, kb, fromId, head, wi, sp);
  else send({ t: 'hit', to: toId, fr: fromId, dm: r2(dmg), kb: kb ? kb.map(r2) : null, hd: head ? 1 : 0, w: wi, sp: sp || null });
  if (fromId === PID) hitFeedback(a, dmg, head, sp);
}
function hitFeedback(a, dmg, head, sp) {
  const hm = $('hitm'); hm.className = 'on' + (head ? ' head' : ''); clearTimeout(hitFeedback.t); hitFeedback.t = setTimeout(() => { hm.className = ''; }, 140);
  if (sp === 'heal') { dmgNum(a.p, '+15', '#4fd35a'); return; }
  if (dmg <= 0.05) { dmgNum(a.p, sp === 'water' ? '💦' : sp === 'nuke' ? '☢️' : '0', '#9ae8ff'); synth({ t: 'hit' }, 0.25); return; }
  const shield = a.sh > 0; dmgNum(a.p, Math.round(dmg), head ? '#ffe14d' : shield ? '#7ac8ff' : '#ffffff', head);
  synth({ t: head ? 'head' : shield ? 'shield' : 'hit' }, 0.35); if (head && Math.random() < 0.25) play('omg', { vol: 0.45 });
}
function applySpecial(b, sp, fromPos, state) {
  if (sp === 'freeze') state.frozenT = Math.max(state.frozenT || 0, 1.2);
  else if (sp === 'tiny') state.tinyT = 4;
  else if (sp === 'slow') state.slowT = 2.2;
  else if (sp === 'fire') { state.burnT = 3; }
  else if (sp === 'boing') { b.v.y = Math.max(b.v.y, 17); b.ground = false; state.tumble = 1.2; }
  else if (sp === 'launch') { b.ground = false; state.tumble = 1.5; }
  else if (sp === 'pull' && fromPos) { _tmp.subVectors(fromPos, b.p); _tmp.y = 0; const L = _tmp.length(); if (L > 1.5) { _tmp.multiplyScalar(Math.min(14, L * 1.4) / L); b.v.x = _tmp.x; b.v.z = _tmp.z; b.v.y = Math.max(b.v.y, 5); b.ground = false; } }
  else if (sp === 'nuke') { state.tumble = 2; b.ground = false; }
}
function hurtMe(dmg, kb, fromId, head, wi, sp, env) {
  if (!me.alive) return; if (me.prot > 0 && !env) return;
  if (sp === 'heal') { me.hp = Math.min(100, me.hp + 15); burst(_tmp.copy(me.body.p).setY(me.body.p.y + 1), 8, 0x4fd35a, 3, 0.6, 'bits'); return; }
  if (kb) { me.body.v.x += kb[0]; me.body.v.y = Math.max(me.body.v.y, kb[1] > 0 ? kb[1] : me.body.v.y) + (kb[1] > 3 ? 0 : 0); me.body.v.z += kb[2]; if (Math.hypot(kb[0], kb[2]) > 5 || kb[1] > 5) { me.body.ground = false; me.slideT = 0; } if (Math.hypot(kb[0], kb[1], kb[2]) > 18) { me.tumble = 1.2; if (Math.random() < 0.5) play('whatHell', { vol: 0.5 }); } }
  if (sp) applySpecial(me.body, sp, posOf(fromId), me);
  if (fromId && fromId !== PID && !env) { me.lastHitBy = fromId; me.lastHitT = nowS(); const fp = posOf(fromId); if (fp) { dmgDirA = Math.atan2(fp.x - me.body.p.x, fp.z - me.body.p.z); dmgDirT = 1.2; } }
  if (dmg <= 0) return;
  if (me.sh > 0) { const s = Math.min(me.sh, dmg); me.sh -= s; dmg -= s; }
  me.hp -= dmg; hitFlash = Math.min(1, hitFlash + 0.35);
  if (me.hp <= 0) { me.hp = 0; const credit = (fromId === 'storm' || fromId === 'lava' || fromId === 'gas' || fromId === 'meteor') && me.lastHitBy && nowS() - me.lastHitT < 8 ? me.lastHitBy : fromId; dieMe(credit || 'void', wi, head, fromId); }
}
function dieMe(killer, wi, head, cause) {
  if (!me.alive) return; me.alive = false; me.deaths++; me.streak = 0; me.deadT = round.ph === 'warmup' ? 2.5 : 4.5; me.killer = killer; me.specT = 0;
  me.useT = 0; if (me.useSnd) { me.useSnd.stop(); me.useSnd = null; } me.build = false; M.showGhost(null); mouse.l = false;
  let nem = false; if (killer && killer !== PID && ACT.has(killer)) { me.nem[killer] = (me.nem[killer] || 0) + 1; for (const k in me.nem) if (k !== killer) me.nem[k] = 0; if (me.nem[killer] === 3) nem = true; }
  // soltar el botín
  const drops = []; const best = me.inv.slice(1).filter(i => i && i.k === 'w').sort((a, b) => ARMAS[b.w].r - ARMAS[a.w].r)[0];
  if (best) drops.push({ k: 'w', w: best.w, mag: best.mag }); const cons = me.inv.find(i => i && i.k === 'c'); if (cons) drops.push({ k: 'c', c: cons.id, n: cons.n }); drops.push({ k: 'a' });
  dropItems(drops, me.body.p);
  const d = { t: 'kill', k: killer, v: PID, w: wi, hd: head ? 1 : 0, c: cause || null, nem: nem ? 1 : 0 }; send(d); onKill(d, true);
}
function respawnMe() {
  resetLoadout(); me.hp = 100; me.sh = round.ph === 'warmup' ? 50 : 0; me.alive = true; me.frozenT = me.slowT = me.tinyT = me.burnT = 0; me.tumble = 0;
  const sp = spawnPoint(); me.body.p.set(sp.x, 72, sp.z); me.body.v.set(0, 0, 0); me.freefall = true; me.glide = false; me.body.ground = false; me.prot = 99;
  me.yaw = Math.atan2(sp.x, sp.z); me.pitch = -0.6; me.reloadT = 0; me.fireCD = 0.3; me.ads = 0; me.killer = null;
  synth({ t: 'glide' }, 0.4);
}
function spawnPoint() {
  const st = stormNow(); for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * Math.min(st.r * 0.8, HALF * 0.85); const x = st.cx + Math.cos(a) * r, z = st.cz + Math.sin(a) * r; if (Math.abs(x) < HALF - 4 && Math.abs(z) < HALF - 4) return { x, z }; }
  return { x: (Math.random() - 0.5) * 60, z: (Math.random() - 0.5) * 60 };
}

// ═══════════════════════ BOTÍN (piso, cofres, caídas) ═══════════════════════
const LOOT = new Map(), PICKED = new Set(); let dropN = 0;
const beamGeo = new THREE.CylinderGeometry(0.05, 0.12, 5, 8, 1, true); beamGeo.translate(0, 2.5, 0);
const beamTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); return new THREE.CanvasTexture(c); })();
const lootRingGeo = new THREE.RingGeometry(0.35, 0.55, 32); lootRingGeo.rotateX(-Math.PI / 2);
const ammoGeo = new THREE.BoxGeometry(0.45, 0.3, 0.3), ammoMat = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.6, metalness: 0.3 });
// haces, aros y munición: un lote para cada cosa en vez de mallas y materiales por objeto
const LOTE_HAZ = new Lote(scene, beamGeo, new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 128, { color: true, orden: 1 });
const LOTE_ARO = new Lote(scene, lootRingGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }), 128, { color: true, orden: 1 });
const LOTE_MUN = new Lote(scene, ammoGeo, ammoMat, 128, { sombra: true });
const RAR_COL = RAREZAS.map(r => new THREE.Color(r.hex)), lootMx = new THREE.Matrix4();
function drawLoot() {
  LOTE_HAZ.vaciar(); LOTE_ARO.vaciar(); LOTE_MUN.vaciar();
  for (const l of LOOT.values()) {
    if (l.k === 'a') { if (l.m.visible) LOTE_MUN.poner(lootMx.makeRotationY(l.m.rotation.y).setPosition(l.p.x, l.p.y + l.m.position.y, l.p.z)); continue; }
    LOTE_HAZ.poner(lootMx.makeTranslation(l.p.x, l.p.y, l.p.z), RAR_COL[l.rar]); LOTE_ARO.poner(lootMx.makeTranslation(l.p.x, l.p.y + 0.04, l.p.z), RAR_COL[l.rar]);
  }
  LOTE_HAZ.listo(); LOTE_ARO.listo(); LOTE_MUN.listo();
}
function spawnLoot(it) {
  if (LOOT.has(it.id) || PICKED.has(it.id)) return; const g = new THREE.Group();
  let rar = 0, m;
  if (it.k === 'w') { m = armaMundo(it.w); m.scale.setScalar(1.35); m.rotation.y = Math.PI / 2; rar = ARMAS[it.w].r; }
  else if (it.k === 'c') { m = consumibleMundo(it.c); m.scale.setScalar(1.5); rar = (consPorId(it.c) || {}).r || 0; }
  else m = new THREE.Object3D(); // la munición se dibuja por lote en drawLoot
  m.position.y = 0.5; g.add(m);
  g.position.set(it.p[0], it.p[1], it.p[2]); scene.add(g);
  LOOT.set(it.id, { id: it.id, k: it.k, w: it.w, c: it.c, n: Math.max(1, it.n | 0), mag: it.mag == null ? it.mag : it.mag | 0, p: g.position, g, m, vy: 0, rar });
}
function removeLoot(id) { const l = LOOT.get(id); if (!l) return; scene.remove(l.g); LOOT.delete(id); PICKED.add(id); }
function clearLoot() { for (const id of [...LOOT.keys()]) { const l = LOOT.get(id); scene.remove(l.g); } LOOT.clear(); PICKED.clear(); }
function updateLoot(dt) {
  for (const l of LOOT.values()) {
    const gy = M.groundAt(l.p.x, l.p.z, 0.3, l.p.y + 0.3); if (l.p.y > gy + 0.01) { l.vy -= 25 * dt; l.p.y = Math.max(gy, l.p.y + l.vy * dt); if (l.p.y === gy) l.vy = 0; }
    if (l.p.y < -40) { removeLoot(l.id); continue; }
    // el botín lejano no se dibuja (el haz de luz sí, para encontrarlo)
    const far = l.p.distanceToSquared(camera.position) > 3600; if (l.m.visible === far) l.m.visible = !far; if (far) continue;
    l.m.rotation.y += dt * 1.5; l.m.position.y = 0.5 + Math.sin(frameT * 2 + l.p.x) * 0.08;
  }
  drawLoot();
}
function dropItems(list, at) {
  const out = list.map((it, k) => { const a = Math.random() * Math.PI * 2, r = 0.8 + k * 0.5; return Object.assign({ id: PID + '_' + (dropN++), p: [r2(at.x + Math.cos(a) * r), r2(at.y + 1), r2(at.z + Math.sin(a) * r)] }, it); });
  out.forEach(spawnLoot); if (out.length) send({ t: 'drop', it: out });
}
function lootFromSeed(seed, prefix, at, n, bonus) {
  const R = mulberry(seed), out = [];
  for (let k = 0; k < n; k++) {
    const a = R() * Math.PI * 2, r = 0.7 + R() * 1.2, p = [r2(at.x + Math.cos(a) * r), r2(at.y + 0.6), r2(at.z + Math.sin(a) * r)];
    const kind = k === 0 ? 'w' : k === 1 ? 'c' : 'a';
    if (kind === 'w') { const w = sortearArma(R, bonus); out.push({ id: prefix + k, k: 'w', w, mag: ARMAS[w].mag, p }); }
    else if (kind === 'c') { const c = sortearConsumible(R); out.push({ id: prefix + k, k: 'c', c, n: Math.min(3, consPorId(c).st), p }); }
    else out.push({ id: prefix + k, k: 'a', p });
  }
  return out;
}
function spawnFloorLoot(seed) {
  const R = mulberry(seed * 7 + 3); let k = 0;
  for (let i = 0; i < 34; i++) {
    const x = (R() - 0.5) * (HALF * 2 - 12), z = (R() - 0.5) * (HALF * 2 - 12), y = M.groundAt(x, z, 0.3, 40); if (y < -1) continue;
    const kind = R(); const p = [r2(x), r2(y + 0.2), r2(z)], id = 'f' + seed + '_' + (k++);
    if (kind < 0.55) { const w = sortearArma(R, 0); spawnLoot({ id, k: 'w', w, mag: ARMAS[w].mag, p }); } else if (kind < 0.8) { const c = sortearConsumible(R); spawnLoot({ id, k: 'c', c, n: 1, p }); } else spawnLoot({ id, k: 'a', p });
  }
}
// cofres
const CH_M = { wood: new THREE.MeshStandardMaterial({ color: 0x9a5f2e, roughness: 0.7 }), band: new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: 1, roughness: 0.25 }), glow: new THREE.MeshStandardMaterial({ color: 0xffd66b, emissive: 0xffc23a, emissiveIntensity: 2.2 }), dark: new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.8 }) };
let CHL = null; // [cuerpos, tapas]: todos los cofres del mapa en dos llamadas de dibujo
const CHEST = M.chests.map((c, i) => {
  const g = new THREE.Group(), add = (geo, m, x, y, z, par) => { const ms = new THREE.Mesh(geo, m); ms.position.set(x, y, z); (par || g).add(ms); return ms; };
  add(new THREE.BoxGeometry(1.2, 0.56, 0.8), CH_M.wood, 0, 0.28, 0); for (const x of [-0.5, 0.5]) add(new THREE.BoxGeometry(0.08, 0.6, 0.84), CH_M.band, x, 0.3, 0); add(new THREE.BoxGeometry(1.24, 0.06, 0.84), CH_M.band, 0, 0.04, 0);
  add(new THREE.BoxGeometry(1.1, 0.04, 0.7), CH_M.glow, 0, 0.57, 0);
  const lid = new THREE.Group(); lid.position.set(0, 0.58, 0.4);
  const lg = new THREE.CylinderGeometry(0.42, 0.42, 1.2, 14, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); lg.rotateX(Math.PI / 2); add(lg, CH_M.wood, 0, 0, -0.4, lid);
  for (const x of [-0.5, 0.5]) { const bg = new THREE.CylinderGeometry(0.44, 0.44, 0.08, 14, 1, false, 0, Math.PI); bg.rotateZ(Math.PI / 2); bg.rotateX(Math.PI / 2); add(bg, CH_M.band, x, 0, -0.4, lid); }
  add(new THREE.BoxGeometry(0.18, 0.22, 0.06), CH_M.band, 0, -0.02, -0.83, lid); add(new THREE.BoxGeometry(0.06, 0.08, 0.02), CH_M.dark, 0, -0.04, -0.865, lid);
  if (!CHL) CHL = [g, lid].map(o => { const p = o.position.clone(); o.position.set(0, 0, 0); const geo = compactar(o).children[0].geometry; o.position.copy(p); return new Lote(scene, geo, MAT_LOTE, M.chests.length, { sombra: true, recibe: true }); });
  g.clear(); g.add(lid); lid.clear(); // desde aquí solo guardan la posición; se dibujan por lote
  g.position.set(c.x, c.y, c.z); g.rotation.y = Math.atan2(-c.x, -c.z); g.updateMatrixWorld(true); CHL[0].poner(g.matrixWorld);
  return { i, p: g.position, g, lid, cnt: 0, open: false, closeAt: 0 };
});
CHL[0].listo();
function drawChests() { CHL[1].vaciar(); for (const c of CHEST) { c.lid.updateWorldMatrix(false, false); CHL[1].poner(c.lid.matrixWorld); } CHL[1].listo(); }
drawChests();
function openChestLocal(ci) { const c = CHEST[ci]; if (!c || c.open) return; const cn = c.cnt + 1; send({ t: 'chest', ci, cn }); applyChest(ci, cn); }
function applyChest(ci, cn) {
  const c = CHEST[ci]; if (!c || cn <= c.cnt) return; c.cnt = cn; c.open = true; c.closeAt = nowS() + 32;
  synth({ t: 'pick' }, 0.4, c.p); burst(_tmp.copy(c.p).setY(c.p.y + 0.8), 16, 0xffd24d, 4, 0.7);
  lootFromSeed(hashStr(round.sd + ':' + ci + ':' + cn), 'c' + round.n + '_' + ci + '_' + cn + '_', c.p, 3, 0.7).forEach(spawnLoot);
  me.wood = Math.min(999, me.wood + (posOf(PID).distanceTo(c.p) < 4 ? 25 : 0));
}
function updateChests(dt) { const t = nowS(); for (const c of CHEST) { c.lid.rotation.x = lerp(c.lid.rotation.x, c.open ? -1.9 : 0, Math.min(1, dt * 8)); if (c.open && t > c.closeAt) c.open = false; if (!c.open && Math.random() < dt * 2) PSpark.emit(c.p.x + (Math.random() - 0.5), c.p.y + 0.7, c.p.z + (Math.random() - 0.5), 0, 1.2, 0, 1, 0.85, 0.3, 0.7, 0); } drawChests(); }

// ═══════════════════════ CONSTRUCCIÓN ═══════════════════════
const BTYPES = ['wall', 'ramp', 'floor'], BNAMES = { wall: '🧱 Pared', ramp: '📐 Rampa', floor: '⬛ Piso' };
let buildN = 0;
function placeBuild(plan, free) {
  if (!plan || M.pieceTaken(plan)) return false; if (!free && me.wood < 10) { toast('Te falta madera 🪵 (golpea paredes y objetos con el cuerpo a cuerpo)'); return false; }
  const id = PID + 'b' + (buildN++), p = Object.assign({ id, by: PID }, plan);
  if (!M.addBuild(p)) return false; if (!free) me.wood -= 10; send({ t: 'bld', id, ty: p.ty, cx: p.cx, cz: p.cz, l: p.l, rot: p.rot }); synth({ t: 'build' }, 0.5); return true;
}
function damageBuildNet(id, dm) { if (!M.builds.has(id)) return; const dead = M.damageBuild(id, dm); send({ t: dead ? 'bdel' : 'bdm', id, dm: r2(dm) }); if (dead) synth({ t: 'build' }, 0.4); }
function instantFort() {
  const cx = Math.floor(me.body.p.x / CELL), cz = Math.floor(me.body.p.z / CELL), l = Math.max(0, Math.round(me.body.p.y / CELL));
  for (let rot = 0; rot < 4; rot++) placeBuild({ ty: 'wall', cx, cz, l, rot }, true);
  placeBuild({ ty: 'floor', cx, cz, l: l + 1, rot: 0 }, true); toast('🏰 ¡Fuerte instantáneo! Rompe una pared para salir.');
}

// ═══════════════════════ ACTORES REMOTOS ═══════════════════════
function getActor(id, name, col, isBot) {
  let a = ACT.get(id);
  if (!a) {
    a = { id, name: String(name || '???').slice(0, 22), isBot, col: col || 0, av: makeAvatar(String(name || '???').slice(0, 22), col || 0, isBot), p: new THREE.Vector3(0, -100, 0), tp: new THREE.Vector3(), lp: new THREE.Vector3(), yaw: 0, tyaw: 0, pitch: 0, w: ARMA_INICIAL, cs: null, fl: 0, alive: true, hp: 100, sh: 0, k: 0, d: 0, last: nowS(), scale: 1, hs: 1, cr: false, own: false, sim: null, spd: 0, fresh: true };
    ACT.set(id, a);
  }
  return a;
}
function removeActor(id) { const a = ACT.get(id); if (!a) return; avDispose(a.av); ACT.delete(id); }
function angLerp(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
function updateActors(dt) {
  const t = nowS(), gscale = on('giants') ? 2.4 : on('tiny') ? 0.45 : 1, hs = on('bighead') ? 3 : 1;
  for (const a of [...ACT.values()]) {
    if (!a.sim) {
      if (t - a.last > 5) { removeActor(a.id); continue; }
      if (a.fresh || a.p.distanceTo(a.tp) > 8) { a.p.copy(a.tp); a.fresh = false; } else a.p.lerp(a.tp, Math.min(1, dt * 14));
      a.yaw = angLerp(a.yaw, a.tyaw, Math.min(1, dt * 14));
    }
    const fl = a.fl; a.cr = !!(fl & 1) || !!(fl & 2);
    a.scale = gscale * (fl & 1024 ? 0.5 : 1); a.hs = hs;
    a.spd = dt > 0 ? Math.hypot(a.p.x - a.lp.x, a.p.z - a.lp.z) / dt : 0; a.lp.copy(a.p);
    const av = a.av; av.root.visible = a.alive; if (!a.alive) continue;
    av.root.position.copy(a.p); av.root.rotation.y = a.yaw; av.scale = a.scale; av.hs = a.hs;
    avSetWeapon(av, a.cs ? -1 : effWid(a.w), a.cs ? 'c:' + a.cs : wlook(a.w));
    const imp = EVA.get('impostor'), om = EVA.get('omae');
    avSetMark(av, on('omae') && om.tg === a.id ? 'お前はもう死んでいる' : on('impostor') && imp.tg === a.id ? '🔪 IMPOSTOR' : (round.ad === a.id && t < round.au) ? '👑 ADMIN' : '', on('impostor') && imp.tg === a.id ? '#ff3d3d' : '#ffe14d');
    if (fl & 32) av.tumble = 0;
    if (a.sim && a.sim.tumble > 0) av.tumble = Math.max(av.tumble, 0.1);
    avAnimate(av, dt, { spd: a.spd, ground: !(fl & 4) && !(fl & 128), crouch: !!(fl & 1), slide: !!(fl & 2), glide: !!(fl & 4), dance: !!(fl & 8) || on('dance'), pitch: a.pitch, fire: !!(fl & 256), freefall: !!(fl & 128) }, t);
    av.tag.visible = camera.position.distanceTo(a.p) < 45 || on('impostor');
  }
}

// ═══════════════════════ BOTS (los simula el anfitrión de la sala) ═══════════════════════
const BOT_NAMES = ['Bot Pepinillo', 'xX_NoobMaster_Xx', 'Tío Chancla', 'Abuela Sniper', 'Sr. Pato', 'Pollo Loco', 'Robotín 3000', 'Admin Falso', 'Sir Lagsalot', 'Doña Granada', 'El Campero', 'Capitán Tostada'];
let botSeq = 0;
function botWeapon() { for (let i = 0; i < 20; i++) { const w = sortearArma(Math.random, 0.25), d = ARMAS[w]; if (d.sp === 'heal' || w === PISTOLA_JUGUETE || d.cat === 'flame') continue; if (d.melee && Math.random() < 0.7) continue; return w; } return ARMA_INICIAL; }
function makeBotSim(a) {
  a.sim = { body: { p: a.p, v: new THREE.Vector3(), r: 0.4, h: 1.8, ground: false }, hp: a.hp || 100, sh: 0, w: a.w >= 0 ? a.w : botWeapon(), mag: 0, rl: 0, fireCD: 0, burst: 0, tgt: null, think: 0, strafe: 1, strafeT: 0, goal: new THREE.Vector3(), diff: 0.35 + Math.random() * 0.5, deadT: 0, frozenT: 0, slowT: 0, tinyT: 0, burnT: 0, tumble: 0, react: 0, spin: 0, glide: false, freefall: false, lastHit: null, lastHitT: 0, prot: 0, jumpT: 0, yawV: a.yaw };
  a.sim.mag = ARMAS[a.sim.w].mag; return a.sim;
}
function addBot() {
  const used = new Set([...ACT.values()].filter(a => a.isBot).map(a => a.name)); const name = BOT_NAMES.find(n => !used.has(n)) || ('Bot ' + botSeq);
  const id = 'b' + PID.slice(1, 4) + (botSeq++); const a = getActor(id, name, (hashStr(name) % 12), true); a.fresh = false; makeBotSim(a); respawnBot(a); return a;
}
function respawnBot(a) {
  const s = a.sim, sp = spawnPoint(); s.body.p.set(sp.x, 55 + Math.random() * 15, sp.z); s.body.v.set(0, 0, 0); s.hp = 100; s.sh = round.ph === 'warmup' ? 50 : 0; s.w = botWeapon(); s.mag = ARMAS[s.w].mag; s.rl = 0;
  s.freefall = true; s.glide = false; s.frozenT = s.slowT = s.tinyT = s.burnT = s.tumble = 0; s.prot = 99; s.tgt = null; a.alive = true; a.hp = 100; a.sh = s.sh; a.w = s.w; a.yaw = Math.random() * 6;
}
function manageBots() {
  if (!isHost || !started) return;
  const humans = 1 + [...ACT.values()].filter(a => !a.isBot).length, want = clamp(6 - humans, 0, 5), bots = [...ACT.values()].filter(a => a.isBot);
  if (bots.length < want) addBot(); else if (bots.length > want) removeActor(bots[bots.length - 1].id);
}
function botTarget(a) {
  const s = a.sim; let best = null, bd = 1e9; const w = wdef(s.w), maxR = w.melee ? 40 : Math.min(140, (w.rng || 80) * 1.3);
  forTargets(t => {
    if (t.id === a.id) return; const d = t.p.distanceTo(a.p); if (d > maxR) return;
    const pr = (t.id === s.lastHit && nowS() - s.lastHitT < 5) ? 0.4 : 1, sc = d * pr; if (sc >= bd) return;
    _tmp.set(a.p.x, a.p.y + 1.5, a.p.z); if (!M.lineOfSight(_tmp, tCenter(t, _tmp2))) return; bd = sc; best = t.id;
  });
  return best;
}
function updateBot(a, dt) {
  const s = a.sim, b = s.body;
  if (!a.alive) { s.deadT -= dt; if (s.deadT <= 0 && round.ph !== 'end') respawnBot(a); return; }
  for (const k of ['frozenT', 'slowT', 'tinyT', 'burnT', 'tumble', 'react']) if (s[k] > 0) s[k] -= dt;
  if (s.burnT > 0) hurtBot(a, 7 * dt, null, s.lastHit, false, -1, null, true);
  a.fl = (s.glide ? 4 : 0) | (s.freefall ? 128 : 0) | (s.tinyT > 0 ? 1024 : 0) | (s.frozenT > 0 ? 32 : 0);
  const sc = a.scale, frozen = s.frozenT > 0 || on('dance') || on('freeze') || meetingFreeze > 0;
  // decidir
  s.think -= dt; if (s.think <= 0) {
    s.think = 0.22 + Math.random() * 0.15; const nt = botTarget(a); if (nt !== s.tgt) { s.tgt = nt; s.react = 0.35 * (1.2 - s.diff); }
    if (!s.tgt && (b.p.distanceTo(s.goal) < 4 || Math.random() < 0.02)) { const c = CHEST[Math.floor(Math.random() * CHEST.length)]; s.goal.set(c.p.x + (Math.random() - 0.5) * 10, 0, c.p.z + (Math.random() - 0.5) * 10); }
  }
  const st = stormNow(); if (Math.hypot(b.p.x - st.cx, b.p.z - st.cz) > st.r - 6) s.goal.set(st.cx, 0, st.cz);
  let mx = 0, mz = 0, tYaw = s.yawV, tPitch = 0; const tg = s.tgt ? ACT.get(s.tgt) || (s.tgt === PID && me.alive ? { p: me.body.p, alive: true, scale: me.scale, cr: me.crouch } : null) : null;
  const w = wdef(s.w);
  if (tg && tg.alive !== false) {
    const dx = tg.p.x - b.p.x, dz = tg.p.z - b.p.z, dh = Math.hypot(dx, dz) || 1; tYaw = Math.atan2(-dx, -dz); tPitch = Math.atan2(tg.p.y + 1 - (b.p.y + 1.5), dh);
    const want = w.melee ? 1.5 : w.pel > 1 ? 6 : w.cat === 'sniper' || w.cat === 'dmr' ? 32 : 16;
    const fwd = dh > want + 3 ? 1 : dh < want - 3 ? -0.6 : 0; s.strafeT -= dt; if (s.strafeT <= 0) { s.strafeT = 0.5 + Math.random() * 1.1; s.strafe = Math.random() < 0.5 ? -1 : 1; }
    mx = (dx / dh) * fwd + (-dz / dh) * s.strafe * 0.8; mz = (dz / dh) * fwd + (dx / dh) * s.strafe * 0.8;
    if (b.ground && Math.random() < dt * 0.5) b.v.y = 9.2;
  } else {
    const dx = s.goal.x - b.p.x, dz = s.goal.z - b.p.z, dh = Math.hypot(dx, dz) || 1; mx = dx / dh; mz = dz / dh; tYaw = Math.atan2(-mx, -mz);
  }
  if (Math.abs(b.p.x) > HALF - 5 || Math.abs(b.p.z) > HALF - 5) { const dh = Math.hypot(b.p.x, b.p.z) || 1; mx = -b.p.x / dh; mz = -b.p.z / dh; }
  if (frozen) { mx = mz = 0; }
  s.yawV = angLerp(s.yawV, tYaw, Math.min(1, dt * (4 + s.diff * 6))); a.yaw = s.yawV; a.tyaw = a.yaw; a.pitch = lerp(a.pitch, tPitch, Math.min(1, dt * 6));
  // física
  const ice = on('ice'), spd = 7 * (s.slowT > 0 ? 0.5 : 1) * (on('speed') ? 1.8 : 1) * (on('knives') ? 2 : 1) * Math.sqrt(sc);
  if (s.freefall || s.glide) {
    const gy = M.groundAt(b.p.x, b.p.z, 0.4, b.p.y + 0.1); if (s.freefall && b.p.y - gy < 26) { s.freefall = false; s.glide = true; }
    b.v.y = s.freefall ? -30 : -5.5; b.v.x = lerp(b.v.x, mx * 13, Math.min(1, dt * 3)); b.v.z = lerp(b.v.z, mz * 13, Math.min(1, dt * 3));
  } else {
    const acc = (b.ground ? (ice ? 6 : 60) : 18) * dt; b.v.x += clamp(mx * spd - b.v.x, -acc, acc); b.v.z += clamp(mz * spd - b.v.z, -acc, acc);
    b.v.y -= gravNow() * dt; if (b.hitWall && b.ground) b.v.y = 9.2;
  }
  moveBody(b, dt); if (b.ground && (s.glide || s.freefall)) { s.glide = s.freefall = false; s.prot = 1; } if (b.ground && s.prot > 1) s.prot = 1; if (s.prot > 0 && s.prot <= 1) s.prot -= dt;
  bodyPads(b, s);
  // ambiente
  if (b.p.y < -25) { botDie(a, s.lastHit && nowS() - s.lastHitT < 8 ? s.lastHit : 'void', -1, false, 'void'); return; }
  if (Math.hypot(b.p.x - st.cx, b.p.z - st.cz) > st.r) hurtBot(a, st.dps * dt, null, 'storm', false, -1, null, true);
  if (on('lava') && b.ground && b.p.y < 0.8) { hurtBot(a, 12 * dt, null, 'lava', false, -1, null, true); b.v.y = 9; b.ground = false; }
  // disparar
  s.fireCD -= dt; if (s.rl > 0) { s.rl -= dt; if (s.rl <= 0) s.mag = ARMAS[s.w].mag; }
  if (w.spin) s.spin = tg ? Math.min(1, s.spin + dt / w.spin) : Math.max(0, s.spin - dt);
  if (tg && !frozen && s.react <= 0 && s.fireCD <= 0 && s.rl <= 0 && Math.abs(angLerp(a.yaw, tYaw, 1) - a.yaw) < 0.3 && (!w.spin || s.spin >= 1) && round.ph !== 'end') botFire(a, tg, w);
}
function botFire(a, tg, w) {
  const s = a.sim; _tmp.set(a.p.x, a.p.y + 1.5 * a.scale, a.p.z);
  if (w.melee) { const d = tg.p.distanceTo(a.p); if (d > w.rng * a.scale + 0.6) return; s.fireCD = 60 / w.rpm; _dir.set(-Math.sin(a.yaw), 0, -Math.cos(a.yaw)); dealHit(a.id, { id: tg.id || PID, head: false }, w, effWid(s.w), w.sp, _dir); synth(w.snd, 0.5, a.p); return; }
  if (s.mag <= 0) { s.rl = w.rl * 1.2; return; }
  s.mag--; s.fireCD = 60 / w.rpm * (w.burst ? 1.8 : 1) + (1 - s.diff) * 0.08;
  const aimHead = Math.random() < s.diff * 0.3, ty = tg.p.y + (aimHead ? 1.6 : 1.0) * (tg.scale || 1);
  _dir.set(tg.p.x - _tmp.x, ty - _tmp.y, tg.p.z - _tmp.z).normalize();
  const err = (1 - s.diff) * 0.07 + 0.012, seed = (Math.random() * 1e9) | 0, R = mulberry(seed);
  _dir.x += (R() - 0.5) * err * 2; _dir.y += (R() - 0.5) * err * 2; _dir.z += (R() - 0.5) * err * 2; _dir.normalize();
  _tmp.addScaledVector(_dir, 0.6);
  const ewi = effWid(s.w); for (let k = 0; k < w.pel; k++) spawnProj({ own: a.id, loc: true, wi: ewi, w, p: _tmp, d: spreadDir(_dir, w.spr, R) });
  synth(on('water') ? { t: 'spray', f: 900 } : on('chicken') ? { t: 'honk', f: 520 } : w.snd, 0.45, a.p);
  shotQ.push([r2(_tmp.x), r2(_tmp.y), r2(_tmp.z), r3(_dir.x), r3(_dir.y), r3(_dir.z), s.w, w.pel, seed, a.id]);
  a.fl |= 256;
}
function hurtBot(a, dmg, kb, fromId, head, wi, sp, env) {
  const s = a.sim; if (!s || !a.alive) return; if (s.prot > 0 && !env) return;
  if (sp === 'heal') { s.hp = Math.min(100, s.hp + 15); a.hp = s.hp; return; }
  if (kb) { s.body.v.x += kb[0]; s.body.v.y = Math.max(s.body.v.y, kb[1]); s.body.v.z += kb[2]; if (Math.hypot(kb[0], kb[1], kb[2]) > 8) { s.body.ground = false; s.tumble = 1; } }
  if (sp) applySpecial(s.body, sp, posOf(fromId), s);
  if (fromId && fromId !== a.id && !env) { s.lastHit = fromId; s.lastHitT = nowS(); if (!s.tgt || Math.random() < 0.6) s.tgt = fromId; }
  if (dmg <= 0) return; if (s.sh > 0) { const q = Math.min(s.sh, dmg); s.sh -= q; dmg -= q; } s.hp -= dmg; a.hp = s.hp; a.sh = s.sh;
  if (s.hp <= 0) { const credit = (fromId === 'storm' || fromId === 'lava' || fromId === 'meteor' || fromId === 'gas') && s.lastHit && nowS() - s.lastHitT < 8 ? s.lastHit : fromId; botDie(a, credit, wi, head, fromId); }
}
function botDie(a, killer, wi, head, cause) {
  if (!a.alive) return; a.alive = false; a.sim.deadT = round.ph === 'warmup' ? 2.5 : 4.5; a.d++; a.av.root.visible = false;
  if (Math.random() < 0.45) dropItems([{ k: 'w', w: a.sim.w, mag: ARMAS[a.sim.w].mag }], a.p);
  const d = { t: 'kill', k: killer, v: a.id, w: wi, hd: head ? 1 : 0, c: cause || null }; send(d); onKill(d, true);
}
function updateBots(dt) { if (!isHost) return; for (const a of ACT.values()) if (a.sim) updateBot(a, dt); }

// ═══════════════════════ RONDAS, TORMENTA Y ANFITRIÓN ═══════════════════════
const PH_DUR = { warmup: 12, live: 180, end: 14 };
const round = { n: 0, ph: 'warmup', end: nowS() + PH_DUR.warmup, sd: (Math.random() * 1e6) | 0, ad: null, an: '', au: 0, wn: '', wi: null };
const NOISE_GLSL = 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p*=2.1;a*=.5;}return v;}';
const FXU = { uT: { value: 0 } };
const stormMesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 240, 96, 1, true), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: FXU,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform float uT; varying vec3 vW; ' + NOISE_GLSL + ' void main(){ float a = atan(vW.z, vW.x); vec2 p = vec2(a*9.0, vW.y*0.05 - uT*0.35); float n = fbm(p + vec2(0.0, fbm(p*1.7 + uT*0.1))); float bolt = smoothstep(0.985, 1.0, vn(vec2(a*40.0, uT*3.0))) * step(0.5, fract(uT*0.7)); vec3 c = mix(vec3(0.38,0.12,0.78), vec3(0.95,0.7,1.0), smoothstep(0.45,0.8,n)) + bolt*vec3(1.0); float al = 0.18 + smoothstep(0.35,0.85,n)*0.42 + bolt*0.6; gl_FragColor = vec4(c, al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
stormMesh.position.y = 40; stormMesh.visible = false; scene.add(stormMesh);
function stormNow() {
  const R0 = 128; let r = R0, dps = 0, cx = 0, cz = 0;
  if (round.ph === 'live') {
    const el = PH_DUR.live - (round.end - nowS()), R = mulberry(round.sd); cx = (R() - 0.5) * 36; cz = (R() - 0.5) * 36;
    if (el < 60) r = R0; else if (el < 100) r = lerp(R0, 60, (el - 60) / 40); else if (el < 125) r = 60; else r = lerp(60, 13, Math.min(1, (el - 125) / 45));
    dps = el < 125 ? 3 : 7;
  }
  if (on('storm')) { r = Math.min(r, 24); dps = Math.max(dps, 6); }
  return { cx, cz, r, dps };
}
function updateStorm() { const s = stormNow(); stormMesh.position.x = s.cx; stormMesh.position.z = s.cz; stormMesh.scale.set(s.r, 1, s.r); stormMesh.visible = s.r < 125; }
function roundInfo() { const t = nowS(); return { n: round.n, ph: round.ph, rl: r2(Math.max(0, round.end - t)), sd: round.sd, ad: round.ad, an: round.an, au: r2(Math.max(0, round.au - t)), wn: round.wn, wi: round.wi }; }
// el anfitrión es quien lleva MÁS tiempo en la sala (así nadie que recién entra le quita las rondas ni los bots)
let hostId = null, joinedAt = 0;
function computeHost() {
  const c = []; if (nowS() > hostGrace) c.push({ id: PID, j: joinedAt });
  for (const a of ACT.values()) if (!a.isBot && nowS() - a.last < 4 && a.jat != null) c.push({ id: a.id, j: a.jat });
  c.sort((x, y) => (Math.abs(x.j - y.j) < 0.75 ? (x.id < y.id ? -1 : 1) : x.j - y.j));
  hostId = c.length ? c[0].id : (nowS() > hostGrace ? PID : null); const h = hostId === PID;
  if (h && !isHost) { for (const a of ACT.values()) if (a.isBot && !a.sim) { makeBotSim(a); a.sim.hp = a.hp; } }
  if (!h && isHost) { for (const a of [...ACT.values()]) if (a.sim) removeActor(a.id); }
  isHost = h;
}
function scoreList() {
  const L = [{ id: PID, n: user.name, k: me.kills, d: me.deaths, me: true, bot: false }];
  for (const a of ACT.values()) L.push({ id: a.id, n: a.name, k: a.k, d: a.d, bot: a.isBot });
  return L.sort((x, y) => y.k - x.k || x.d - y.d);
}
function hostRound() {
  if (!isHost) return; const t = nowS();
  if (round.n === -1) { round.n = 0; round.ph = 'none'; setPhase('warmup', true); round.end = t + PH_DUR.warmup; return; }
  if (t < round.end) return;
  if (round.ph === 'warmup') { setPhase('live'); round.end = t + PH_DUR.live; if (round.ad) round.au = t + 60; }
  else if (round.ph === 'live') { const top = scoreList()[0]; round.wn = top && top.k > 0 ? top.n : ''; round.wi = top && top.k > 0 ? top.id : null; setPhase('end'); round.end = t + PH_DUR.end; }
  else { round.n++; round.sd = (Math.random() * 1e6) | 0; round.ad = round.wi; round.an = round.wn; round.au = 0; setPhase('warmup'); round.end = t + PH_DUR.warmup; }
}
function adoptRound(r) {
  const t = nowS();
  // llega por la red pública: los números se fuerzan a número para que nadie cuele HTML en el marcador
  r = Object.assign({}, r, { n: r.n | 0, sd: r.sd | 0, rl: Number(r.rl) || 0, au: Number(r.au) || 0 });
  // quien entra a una sala ya empezada: adopta la ronda tal cual, con el botín del piso de esa ronda
  if (round.n === -1) { round.n = r.n; round.ph = r.ph; round.sd = r.sd; round.end = t + r.rl; round.ad = r.ad; round.an = r.an || ''; round.au = r.au > 0 ? t + r.au : 0; round.wn = r.wn || ''; round.wi = r.wi || null; spawnFloorLoot(round.sd); if (round.ph === 'end') showResults(); return; }
  round.sd = r.sd; round.ad = r.ad; round.an = r.an || ''; round.wn = r.wn || ''; round.wi = r.wi || null;
  round.au = r.au > 0 ? t + r.au : 0; const nend = t + r.rl;
  if (r.n !== round.n || r.ph !== round.ph) { const newRound = r.n !== round.n; round.n = r.n; round.end = nend; setPhase(r.ph, newRound); }
  else if (Math.abs(nend - round.end) > 1.2) round.end = nend;
}
let roundCoins = 0;
function setPhase(ph, forceNew) {
  const prev = round.ph; round.ph = ph;
  if (ph === 'warmup' && (prev !== 'warmup' || forceNew)) {
    me.kills = 0; me.deaths = 0; me.streak = 0; me.nem = {}; roundCoins = 0; for (const a of ACT.values()) { if (a.sim) { a.k = 0; a.d = 0; } }
    M.clearBuilds(); clearLoot(); for (const c of CHEST) { c.cnt = 0; c.open = false; } spawnFloorLoot(round.sd);
    for (const id of [...EVA.keys()]) stopEvent(id, true);
    if (started) { respawnMe(); for (const a of ACT.values()) if (a.sim) respawnBot(a); }
    hideResults(); bannerBig('🔫', 'CALENTAMIENTO', 'Busca armas y prepárate. La ronda empieza en segundos.', 2600);
  }
  if (ph === 'live' && prev !== 'live') {
    play('amongReveal', { vol: 0.7 }); bannerBig('⚔️', '¡A PELEAR!', round.an ? '👑 ' + round.an + ' es el ADMIN de esta ronda durante 60 s' : 'Todos contra todos · 3 minutos', 3000);
    if (round.ad === PID) { toast('👑 ¡Ganaste la ronda pasada! Eres ADMIN 60 s: pulsa P para trolear', 5000); play('drip', { vol: 0.7 }); }
    lastDirector = nowS();
  }
  if (ph === 'end' && prev !== 'end') showResults();
}

// ═══════════════════════ RED (MQTT) ═══════════════════════
const TR = 'yefree/global/rivals/';
let mq = null, netOK = false, pingT = 0, evSyncT = 0, shotQ = [];
const SCAN = new Map();
function netConnect() {
  if (!window.mqtt) { console.warn('MQTT no disponible: modo sin conexión con bots'); return; }
  try {
    mq = mqtt.connect('wss://broker.emqx.io:8084/mqtt', { clientId: 'rv_' + Math.random().toString(16).slice(2), reconnectPeriod: 4000, keepalive: 30, clean: true });
    mq.on('connect', () => { netOK = true; mq.subscribe(TR + 'all/e', { qos: 0 }); if (ROOM) subRoom(); else mq.subscribe(TR + '+/s', { qos: 0 }); });
    mq.on('close', () => { netOK = false; }); mq.on('offline', () => { netOK = false; });
    mq.on('message', onMsg);
  } catch (e) { console.warn('MQTT falló', e); }
}
function subRoom() { try { mq.unsubscribe(TR + '+/s'); } catch (e) { } mq.subscribe(TR + ROOM + '/s', { qos: 0 }); mq.subscribe(TR + ROOM + '/e', { qos: 0 }); }
function send(d, global) { if (!mq || !netOK || !ROOM) return; d.i = PID; try { mq.publish(global ? TR + 'all/e' : TR + ROOM + '/e', JSON.stringify(d), { qos: 0 }); } catch (e) { } }
function onMsg(topic, payload) {
  let d; try { d = JSON.parse(payload.toString()); } catch (e) { return; } if (!d || d.i === PID) return;
  if (!ROOM) { const m = /^yefree\/global\/rivals\/([^/]+)\/s$/.exec(topic); if (m && m[1] !== 'all' && d.n) { let r = SCAN.get(m[1]); if (!r) SCAN.set(m[1], r = new Map()); r.set(d.i, { n: String(d.n), t: nowS() }); lobbyRooms(); } return; }
  if (topic === TR + ROOM + '/s') onPing(d); else if (topic === TR + ROOM + '/e') onEvent(d, false); else if (topic === TR + 'all/e') onEvent(d, true);
}
function flagsMe() { return (me.crouch ? 1 : 0) | (me.slideT > 0 ? 2 : 0) | (me.glide ? 4 : 0) | (me.danceT > 0 ? 8 : 0) | (!me.alive ? 16 : 0) | (me.frozenT > 0 ? 32 : 0) | (me.ads > 0.5 ? 64 : 0) | (me.freefall ? 128 : 0) | (mouse.l && me.alive ? 256 : 0) | (me.build ? 512 : 0) | (me.tinyT > 0 ? 1024 : 0); }
function netTick(rdt) {
  pingT -= rdt; if (pingT > 0) return; pingT = 0.1;
  if (!ROOM || !mq || !netOK) { shotQ.length = 0; return; }
  const it = curItem(), d = { i: PID, ag: r2(nowS() - joinedAt), n: user.name, o: user.own ? 1 : 0, c: myColor, p: [r2(me.body.p.x), r2(me.body.p.y), r2(me.body.p.z)], y: r3(me.yaw), pi: r3(me.pitch), w: it && it.k === 'w' ? it.w : -1, f: flagsMe(), h: Math.round(me.hp), s: Math.round(me.sh), k: me.kills, d: me.deaths };
  if (it && it.k === 'c') d.cs = it.id;
  if (shotQ.length) { d.sh = shotQ.slice(0, 40); shotQ = []; }
  if (isHost) {
    d.hb = 1; d.r = roundInfo();
    d.b = [...ACT.values()].filter(a => a.sim).map(a => [a.id, a.name, r2(a.p.x), r2(a.p.y), r2(a.p.z), r3(a.yaw), r3(a.pitch), a.sim.w, a.alive ? a.fl : (a.fl | 16), Math.round(a.sim.hp), Math.round(a.sim.sh), a.k, a.d, a.col]);
    for (const a of ACT.values()) if (a.sim) a.fl &= ~256;
    evSyncT -= 0.1; if (evSyncT <= 0) { evSyncT = 1; const t = nowS(); d.ea = [...EVA.entries()].filter(([, e]) => e.end - t > 1.5).map(([id, e]) => [id, r2(e.end - t), e.tg || null, e.sd || 0, e.by || '']); }
  }
  try { mq.publish(TR + ROOM + '/s', JSON.stringify(d), { qos: 0 }); } catch (e) { }
}
function onPing(d) {
  if (!d.p) return; const a = getActor(d.i, d.n, d.c, false); a.last = nowS(); if (d.ag != null) { const est = nowS() - d.ag; if (a.jat == null || Math.abs(a.jat - est) > 1.5) a.jat = est; } a.own = !!d.o; a.tp.set(d.p[0], d.p[1], d.p[2]); a.tyaw = d.y; a.pitch = d.pi; a.w = d.w; a.cs = d.cs || null; a.fl = d.f; a.alive = !(d.f & 16); a.hp = d.h; a.sh = d.s; a.k = d.k | 0; a.d = d.d | 0;
  if (d.sh) remoteShots(d.sh, d.i);
  if (d.hb && !isHost && (d.i === hostId || !hostId || round.n === -1)) {
    if (d.r) adoptRound(d.r);
    if (d.b && !isHost) { const seen = new Set(); for (const b of d.b) { const ba = getActor(b[0], b[1], b[13], true); seen.add(b[0]); ba.last = nowS(); ba.tp.set(b[2], b[3], b[4]); ba.tyaw = b[5]; ba.pitch = b[6]; ba.w = b[7]; ba.fl = b[8]; ba.alive = !(b[8] & 16); ba.hp = b[9]; ba.sh = b[10]; ba.k = b[11] | 0; ba.d = b[12] | 0; } for (const a2 of [...ACT.values()]) if (a2.isBot && !a2.sim && !seen.has(a2.id)) removeActor(a2.id); }
    if (d.ea) adoptEvents(d.ea);
  }
}
function spreadDir(d, spr, R) { const out = d.clone(); if (spr > 0) { out.x += (R() - 0.5) * spr * 2; out.y += (R() - 0.5) * spr * 2; out.z += (R() - 0.5) * spr * 2; out.normalize(); } return out; }
function remoteShots(list, owner) {
  for (const s of list) {
    const own = s[9] || owner, p = new THREE.Vector3(s[0], s[1], s[2]), d0 = new THREE.Vector3(s[3], s[4], s[5]), R = mulberry(s[8] | 0);
    if (s[6] <= -2) { const c = CONSUMIBLES[-s[6] - 2]; if (c && THROWS[c.throw]) spawnProj({ own, loc: false, wi: -1, w: THROWS[c.throw], p, d: d0, thr: c.throw }); continue; }
    const w = wdef(s[6]); for (let k = 0; k < (s[7] || 1); k++) spawnProj({ own, loc: false, wi: effWid(s[6]), w, p, d: k === 0 && s[7] === 1 ? d0 : spreadDir(d0, w.spr * 0.8, R) });
    synth(on('water') ? { t: 'spray', f: 900 } : on('chicken') ? { t: 'honk', f: 520 } : w.snd, 0.45, p); PSpark.emit(p.x, p.y, p.z, 0, 0, 0, 1, 0.8, 0.4, 0.06, 0);
  }
}
function onEvent(d, global) {
  switch (d.t) {
    case 'hit': if (d.to === PID) hurtMe(d.dm, d.kb, d.fr, d.hd, d.w, d.sp); else if (isHost) { const a = ACT.get(d.to); if (a && a.sim) hurtBot(a, d.dm, d.kb, d.fr, d.hd, d.w, d.sp); } break;
    case 'kill': onKill(d, false); break;
    case 'drop': (d.it || []).forEach(spawnLoot); break;
    case 'pick': removeLoot(d.id); break;
    case 'chest': applyChest(d.ci, d.cn); break;
    case 'bld': M.addBuild({ id: d.id, ty: d.ty, cx: d.cx, cz: d.cz, l: d.l, rot: d.rot, by: d.i }); break;
    case 'bdm': M.damageBuild(d.id, d.dm); break;
    case 'bdel': M.removeBuild(d.id); break;
    case 'chat': chatAdd(d.n, d.m, d.o); break;
    case 'evt': startEvent(d, false); break;
    case 'evoff': stopEvent(d.e); break;
    case 'mbox': mysteryOpened(d.k, d.i, d.r); break;
  }
}

// ═══════════════════════ JUGADOR LOCAL ═══════════════════════
let meetingFreeze = 0, buildCD = 0, padSnd = 0, lavaSnd = 0;
me.danceT = 0;
function gravNow() { return 26 * (on('bighead') ? 0.32 : on('zerog') ? 0.14 : 1); }
function bodyPads(b, s) { for (const pd of M.pads) if (b.ground && Math.abs(b.p.x - pd.x) < 1.7 && Math.abs(b.p.z - pd.z) < 1.7 && b.p.y < 0.6) { b.v.y = 30; b.ground = false; s.padded = true; if (s === me) synth({ t: 'pad' }, 0.6); else synth({ t: 'pad' }, 0.4, b.p); } if (s.padded && b.v.y < 0) { s.padded = false; s.glide = true; } }
// mueve con sub-pasos para no atravesar paredes finas cuando el juego va a pocos FPS
function moveBody(b, dt) { const sp = Math.max(Math.abs(b.v.x), Math.abs(b.v.z), Math.abs(b.v.y) * 0.5), n = Math.min(8, Math.max(1, Math.ceil(sp * dt / 0.4))); let hw = false; for (let i = 0; i < n; i++) { M.move(b, dt / n); hw = hw || b.hitWall; } b.hitWall = hw; }
function approach(v, t, a) { return v < t ? Math.min(t, v + a) : Math.max(t, v - a); }
function updateMe(dt) {
  const b = me.body; const dec = k => { if (me[k] > 0) me[k] = Math.max(0, me[k] - dt); };
  ['frozenT', 'slowT', 'tinyT', 'burnT', 'dashCD', 'slideCD', 'landT', 'fireCD', 'burstT', 'melee', 'danceT', 'tumble', 'pickT'].forEach(dec);
  me.scale = (on('giants') ? 2.4 : on('tiny') ? 0.45 : 1) * (me.tinyT > 0 ? 0.5 : 1); me.hs = on('bighead') ? 3 : 1;
  if (me.slideT > 0) me.slideT -= dt;
  b.h = (me.slideT > 0 ? 1.0 : me.crouch ? 1.2 : 1.8) * me.scale; b.r = 0.4 * Math.min(1.8, me.scale);
  me.kickP *= Math.max(0, 1 - dt * 10); me.bloom = Math.max(0, me.bloom - dt * 0.12);
  // mirar
  const z = me.ads > 0.5 ? (wdef((curItem() || {}).w).zoom || 60) / 80 : 1, k = 0.0022 * sens * z;
  if (uiOpen !== 'admin' && uiOpen !== 'pause') { me.yaw -= lookDX * k; me.pitch -= lookDY * k * (on('drunk') ? -1 : 1); }
  lookDX = lookDY = 0; me.pitch = clamp(me.pitch, -1.52, 1.52);
  if (!me.alive) return;
  const frozen = me.frozenT > 0 || on('freeze') || on('dance') || me.danceT > 0 || meetingFreeze > 0 || round.ph === 'end';
  // entrada de movimiento
  let ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + TJ.x, iz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + TJ.y;
  if (on('drunk')) ix = -ix; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  if (frozen) { ix = iz = 0; }
  const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), wx = ix * cy - iz * sy, wz = -ix * sy - iz * cy;
  const sprint = (keys.shift || (MOBILE && Math.hypot(TJ.x, TJ.y) > 0.92)) && iz > 0.3 && me.ads < 0.5 && !me.crouch;
  me.crouch = !!(keys.c || keys.control) && !sprint && b.ground && me.slideT <= 0 && !frozen;
  const hs = Math.hypot(b.v.x, b.v.z);
  if (!frozen && tap.slide && b.ground && hs > 6.5 && me.slideCD <= 0) { me.slideT = 0.75; me.slideCD = 1; const s = Math.max(hs, 13.5) / (hs || 1); b.v.x *= s; b.v.z *= s; synth({ t: 'dash' }, 0.3); }
  if (!frozen && tap.dash && me.dashCD <= 0 && (b.ground || me.airDash) && !me.freefall) {
    let dx = wx, dz = wz; if (Math.hypot(dx, dz) < 0.1) { dx = -sy; dz = -cy; } const L = Math.hypot(dx, dz); b.v.x = dx / L * 16; b.v.z = dz / L * 16; b.v.y = Math.max(b.v.y, 2.5);
    me.dashCD = 2; if (!b.ground) me.airDash = false; synth({ t: 'dash' }, 0.45); if (on('fart')) playRand(['fart1', 'fart2'], { vol: 0.8 });
  }
  if (!frozen && tap.jump) {
    if (me.freefall) { me.freefall = false; me.glide = true; synth({ t: 'glide' }, 0.3); }
    else if (b.ground) {
      b.v.y = 9.2 * Math.sqrt(me.scale) * (on('fart') ? 1.35 : 1); b.ground = false; if (me.slideT > 0) me.slideT = 0;
      if (me.landT > 0 && hs > 7) { const s = Math.min(15.5, hs + 0.7) / hs; b.v.x *= s; b.v.z *= s; }
      if (on('fart')) { playRand(['fart1', 'fart2', 'fart3'], { vol: 0.8 }); PPuff.emit(b.p.x, b.p.y, b.p.z, 0, -1, 0, 0.45, 0.65, 0.2, 1, -0.2); me.airJumps = 1; } else synth({ t: 'jump' }, 0.12);
    } else if (on('fart') && me.airJumps > 0) { me.airJumps--; b.v.y = 10; playRand(['fart1', 'fart3', 'fartRev'], { vol: 0.9 }); for (let i = 0; i < 6; i++) PPuff.emit(b.p.x, b.p.y, b.p.z, (Math.random() - 0.5) * 2, -2, (Math.random() - 0.5) * 2, 0.45, 0.65, 0.2, 1.2, -0.2); }
  }
  // integrar
  if (me.freefall || me.glide) {
    const gy = M.groundAt(b.p.x, b.p.z, 0.4, b.p.y + 0.1); if (me.freefall && b.p.y - gy < 28) { me.freefall = false; me.glide = true; synth({ t: 'glide' }, 0.3); }
    const hsp = me.freefall ? 18 : 13; b.v.x = lerp(b.v.x, wx * hsp, Math.min(1, dt * 3)); b.v.z = lerp(b.v.z, wz * hsp, Math.min(1, dt * 3)); b.v.y = me.freefall ? -32 : (b.v.y > 0 ? b.v.y - gravNow() * dt : -5.5);
  } else {
    const spd = (sprint ? 10.5 : me.crouch ? 3.8 : 7.2) * (me.slowT > 0 ? 0.5 : 1) * (on('speed') ? 1.8 : 1) * (on('knives') ? 2 : 1) * (me.ads > 0.5 ? 0.65 : 1) * (me.useT > 0 ? 0.55 : 1) * Math.sqrt(me.scale);
    const tx = wx * spd, tz = wz * spd;
    if (me.slideT > 0) { const f = 1 - dt * 0.9; b.v.x *= f; b.v.z *= f; b.v.x += wx * 4 * dt; b.v.z += wz * 4 * dt; }
    else if (b.ground) { const a = (on('ice') ? 5 : 75) * dt; if (me.landT > 0 && hs > spd && !frozen) { /* ventana de bunny hop: no frenar */ } else { b.v.x = approach(b.v.x, tx, a); b.v.z = approach(b.v.z, tz, a); } }
    else { const wl = Math.hypot(tx, tz); if (wl > 0.01) { const dx = tx / wl, dz = tz / wl, cur = b.v.x * dx + b.v.z * dz, add = wl - cur; if (add > 0) { const ac = Math.min(add, 24 * dt * wl); b.v.x += dx * ac; b.v.z += dz * ac; } } }
    b.v.y -= gravNow() * dt;
  }
  moveBody(b, dt);
  if (b.ground && !me.wasGround) { me.landT = 0.14; me.airDash = true; me.airJumps = on('fart') ? 1 : 0; if (me.glide || me.freefall) { me.glide = me.freefall = false; } if (me.prot > 50) me.prot = 1.2; }
  me.wasGround = b.ground; if (me.prot > 0 && me.prot < 50) me.prot = Math.max(0, me.prot - dt);
  bodyPads(b, me);
  // ambiente
  const st = stormNow(), outside = Math.hypot(b.p.x - st.cx, b.p.z - st.cz) > st.r; me.inStorm = outside;
  if (b.p.y < -25) { dieMe(me.lastHitBy && nowS() - me.lastHitT < 8 ? me.lastHitBy : 'void', -1, false, 'void'); return; }
  if (outside && st.dps > 0) hurtMe(st.dps * dt, null, 'storm', false, -1, null, true);
  if (on('lava') && b.ground && b.p.y < 0.8) { hurtMe(12 * dt, null, 'lava', false, -1, null, true); b.v.y = 9; b.ground = false; me.burnT = Math.max(me.burnT, 0.5); if ((lavaSnd -= dt) <= 0) { lavaSnd = 1.5; play(Math.random() < 0.5 ? 'fahh' : 'auugh', { vol: 0.6 }); } burst(b.p, 6, 0xff6a1f, 4, 0.4); }
  if (me.burnT > 0 && !on('lava')) hurtMe(6 * dt, null, me.lastHitBy || 'lava', false, -1, null, true);
  if (!me.alive) return;
  // acciones
  if (frozen) { me.ads = approach(me.ads, 0, dt * 8); return; }
  doActions(dt);
}
function selectSlot(i) { if (i === me.sel || i < 0 || i > 5) return; me.sel = i; me.reloadT = 0; me.burst = 0; me.spin = 0; cancelUse(); me.build = false; M.showGhost(null); me.fireCD = Math.max(me.fireCD, 0.18); }
function cancelUse() { if (me.useT > 0) { me.useT = 0; if (me.useSnd) { me.useSnd.stop(); me.useSnd = null; } } }
function doActions(dt) {
  if (tap.slot >= 0) selectSlot(tap.slot);
  if (wheel !== 0) { if (me.build) me.bty = (me.bty + (wheel > 0 ? 1 : 2)) % 3; else { let i = me.sel; for (let n = 0; n < 6; n++) { i = (i + (wheel > 0 ? 1 : 5)) % 6; if (me.inv[i]) break; } selectSlot(i); } wheel = 0; }
  if (tap.build) { me.build = !me.build; cancelUse(); if (!me.build) M.showGhost(null); else toast(BNAMES[BTYPES[me.bty]] + ' · Q o rueda: cambiar pieza · clic: construir', 2200); }
  if (tap.piece) { if (!me.build) me.build = true; me.bty = (me.bty + 1) % 3; }
  if (tap.reload) startReload();
  if (tap.use) interact();
  const it = curItem();
  // recarga
  if (me.reloadT > 0) { me.reloadT -= dt; if (me.reloadT <= 0 && it && it.k === 'w') { const w = ARMAS[it.w], need = w.mag - it.mag, take = Math.min(need, it.res); it.mag += take; it.res -= take; synth({ t: 'reload' }, 0.4); } }
  // usar consumible
  if (me.useT > 0) { me.useT -= dt; if (!it || it.k !== 'c' || it.id !== me.useId) cancelUse(); else if (me.useT <= 0) finishUse(it); }
  me.ads = approach(me.ads, (mouse.r && !me.build && it && it.k === 'w' && !wdef(it.w).melee && me.slideT <= 0 && me.reloadT <= 0) ? 1 : 0, dt * 8);
  if (me.build) {
    buildCD -= dt; const plan = M.planBuild(BTYPES[me.bty], me.body.p, me.yaw, me.pitch);
    M.showGhost(plan && !M.pieceTaken(plan) ? plan : null);
    if ((mouse.lHit || (mouse.l && buildCD <= 0)) && plan) { if (placeBuild(plan)) buildCD = 0.16; }
  } else tryFire(dt, it);
  mouse.lHit = false;
}
function startReload() { const it = curItem(); if (!it || it.k !== 'w') return; const w = ARMAS[it.w]; if (w.melee || it.mag >= w.mag || it.res <= 0 || me.reloadT > 0) return; me.reloadT = me.reloadMax = w.rl; me.burst = 0; synth({ t: 'reload' }, 0.35); }
function startUse(c, it) {
  if (c.hp && !c.sh && me.hp >= (c.maxHp || 100)) { toast(me.hp >= 100 ? 'Ya tienes la vida al máximo' : 'Esto solo cura hasta ' + c.maxHp); return; }
  if (c.sh && !c.hp && me.sh >= (c.maxSh || 100)) { toast(me.sh >= 100 ? 'Ya tienes el escudo al máximo' : 'Esto solo llena el escudo hasta ' + c.maxSh); return; }
  me.useT = me.useMax = c.use; me.useId = c.id; me.reloadT = 0; if (c.snd) me.useSnd = play(c.snd, { vol: 0.8, loop: c.use > 2.5 });
}
function finishUse(it) {
  const c = consPorId(it.id); if (c.hp) me.hp = Math.min(c.maxHp || 100, Math.max(me.hp, me.hp + c.hp)); if (c.sh) me.sh = Math.min(c.maxSh || 100, Math.max(me.sh, me.sh + c.sh));
  if (me.useSnd) { me.useSnd.stop(200); me.useSnd = null; } synth({ t: 'pick' }, 0.3); it.n--; if (it.n <= 0) me.inv[me.sel] = null;
}
function eyePos(out) { return (out || new THREE.Vector3()).set(me.body.p.x, me.body.p.y + me.body.h - 0.18 * me.scale, me.body.p.z); }
const _fwd = new THREE.Vector3(), _eye = new THREE.Vector3(), _rt = new THREE.Vector3();
function aimDir(out) { const cp = Math.cos(me.pitch); return out.set(-Math.sin(me.yaw) * cp, Math.sin(me.pitch), -Math.cos(me.yaw) * cp); }
function tryFire(dt, it) {
  if (!it) return;
  if (it.k === 'c') { const c = consPorId(it.id); if (!mouse.lHit) return; if (c.throw === 'fuerte') { instantFort(); it.n--; if (it.n <= 0) me.inv[me.sel] = null; return; } if (c.throw) { throwItem(c, it); return; } if (me.useT <= 0) startUse(c, it); return; }
  const w = wdef(it.w), base = ARMAS[it.w]; if (me.reloadT > 0) return;
  if (w.melee) { if (mouse.l && me.fireCD <= 0) meleeAttack(w, it); return; }
  if (w.spin) { me.spin = mouse.l ? Math.min(1, me.spin + dt / w.spin) : Math.max(0, me.spin - dt * 2); if (mouse.l && me.spin < 1) return; }
  if (me.burst > 0) { if (me.burstT <= 0) { if (it.mag > 0) fireShot(w, it); me.burst--; me.burstT = 60 / w.rpm; if (me.burst <= 0) me.fireCD = w.bdl || 0.3; } return; }
  const want = w.auto ? mouse.l : mouse.lHit; if (!want || me.fireCD > 0) return;
  if (it.mag <= 0) { if (it.res > 0) startReload(); else { synth({ t: 'empty' }, 0.5); me.fireCD = 0.25; toast('Sin munición: busca cajas verdes 🟩 o cambia de arma'); } return; }
  if (w.burst && base.burst) { me.burst = w.burst; me.burstT = 0; return; }
  fireShot(w, it);
}
function fireShot(w, it) {
  it.mag--; me.fireCD = 60 / w.rpm; me.prot = 0;
  eyePos(_eye); aimDir(_fwd); _rt.set(Math.cos(me.yaw), 0, -Math.sin(me.yaw));
  const origin = _eye.clone().addScaledVector(_fwd, 0.4).addScaledVector(_rt, me.ads > 0.5 ? 0 : 0.12).add(new THREE.Vector3(0, -0.08, 0));
  const b = me.body, moving = Math.hypot(b.v.x, b.v.z) > 2.5;
  let spr = lerp(w.spr, w.ads, me.ads) * (moving ? 1.35 : 1) * (b.ground ? 1 : 1.7) * (me.crouch ? 0.8 : 1) + me.bloom; if (w.pel > 1) spr = lerp(w.spr, w.ads, me.ads);
  const seed = (Math.random() * 1e9) | 0, R = mulberry(seed), ewi = effWid(it.w);
  // apuntar al punto de la mira (no al cañón) para que la bala vaya donde miras
  const far = M.ray(_eye, _fwd, 400), aimPt = _eye.clone().addScaledVector(_fwd, far ? far.t : 400), d0 = aimPt.sub(origin).normalize();
  for (let k = 0; k < w.pel; k++) spawnProj({ own: PID, loc: true, wi: ewi, w, p: origin, d: k === 0 && w.pel === 1 ? spreadDir(d0, spr, R) : spreadDir(d0, spr, R) });
  shotQ.push([r2(origin.x), r2(origin.y), r2(origin.z), r3(d0.x), r3(d0.y), r3(d0.z), it.w, w.pel, seed]);
  me.bloom = Math.min(w.spr * 1.2, me.bloom + w.spr * 0.22);
  const kick = clamp(w.dmg * w.pel / 900, 0.004, 0.06) * (me.crouch ? 0.7 : 1); me.pitch += kick * 0.55; me.kickP += kick * 0.6; vmKick = Math.min(1, vmKick + 0.4 + kick * 6);
  synth(on('water') ? { t: 'spray', f: 900 } : on('chicken') ? { t: 'honk', f: 520 } : w.snd, 0.5);
  muzzleT = 0.05;
}
function throwItem(c, it) {
  const t = THROWS[c.throw]; eyePos(_eye); aimDir(_fwd); _fwd.y += 0.15; _fwd.normalize();
  spawnProj({ own: PID, loc: true, wi: -1, w: t, p: _eye.clone().addScaledVector(_fwd, 0.5), d: _fwd.clone(), thr: c.throw });
  shotQ.push([r2(_eye.x), r2(_eye.y), r2(_eye.z), r3(_fwd.x), r3(_fwd.y), r3(_fwd.z), -(CONS_IDX[c.id] + 2), 1, 0]);
  synth(t.snd, 0.4); it.n--; if (it.n <= 0) me.inv[me.sel] = null; me.fireCD = 0.5; me.prot = 0;
}
function meleeAttack(w, it) {
  me.fireCD = 60 / w.rpm; me.melee = 0.28; me.prot = 0; synth(w.snd, 0.5);
  eyePos(_eye); aimDir(_fwd); const range = w.rng * Math.max(1, me.scale); let best = null;
  forTargets(t => { if (t.id === PID) return; const c = tCenter(t, _tmp2), d = c.distanceTo(_eye); if (d > range + 0.5 * t.s) return; _tmp.copy(c).sub(_eye).normalize(); if (_tmp.dot(_fwd) < (w.giant ? 0.4 : 0.6)) return; if (!M.lineOfSight(_eye, c)) return; if (!best || d < best.d) best = { t, d }; });
  if (best) {
    const hh = segTargets(_eye, _fwd, range + 1, PID); const head = !!(hh && hh.id === best.t.id && hh.head);
    _dir.copy(_fwd); _dir.y = Math.max(_dir.y, 0.15); dealHit(PID, { id: best.t.id, head }, w, effWid(it.w), w.sp, _dir);
    tCenter(best.t, _tmp); burst(_tmp, 12, 0xffe14d, 6, 0.3); if (Math.random() < 0.5) play('punch', { vol: 0.6 });
  } else { const h = M.ray(_eye, _fwd, range); if (h) { _tmp.copy(_fwd).multiplyScalar(h.t).add(_eye); burst(_tmp, 6, 0xd9b07a, 4, 0.3, 'bits'); if (h.kind === 'build') damageBuildNet(h.ref, 55); else me.wood = Math.min(999, me.wood + 6); synth({ t: 'build' }, 0.35); } }
}
function interact() {
  const p = me.body.p; let best = null, bd = 2.6;
  for (const l of LOOT.values()) { if (l.k === 'a') continue; const d = Math.hypot(l.p.x - p.x, l.p.z - p.z); if (d < bd && Math.abs(l.p.y - p.y) < 2.2) { bd = d; best = l; } }
  if (best) { takeLoot(best); return; }
  for (const c of CHEST) if (!c.open && c.p.distanceTo(p) < 2.8) { openChestLocal(c.i); return; }
  if (mbox && !mbox.opened && mbox.p.distanceTo(p) < 2.8) { openMystery(); return; }
}
function takeLoot(l) {
  if (l.k === 'w') {
    const w = ARMAS[l.w], item = { k: 'w', w: l.w, mag: l.mag != null ? Math.min(w.mag, l.mag) : w.mag, res: w.melee ? 0 : w.mag * 4 };
    if (w.melee) { const old = me.inv[0]; me.inv[0] = item; if (old && old.w !== PICO) dropItems([{ k: 'w', w: old.w, mag: 0 }], me.body.p); selectSlot(0); }
    else { let s = me.inv.findIndex((x, i) => i > 0 && !x); if (s < 0) { s = me.sel > 0 ? me.sel : 1; const old = me.inv[s]; dropItems([old.k === 'w' ? { k: 'w', w: old.w, mag: old.mag } : { k: 'c', c: old.id, n: old.n }], me.body.p); } me.inv[s] = item; me.sel = s; me.reloadT = 0; }
    if (w.r >= 4) play('drip', { vol: 0.6 }); toast('Tomaste ' + w.n + ' (' + RAREZAS[w.r].n + ')');
  } else {
    const c = consPorId(l.c); let s = me.inv.findIndex((x, i) => i > 0 && x && x.k === 'c' && x.id === l.c && x.n < c.st);
    if (s >= 0) me.inv[s].n = Math.min(c.st, me.inv[s].n + l.n); else { s = me.inv.findIndex((x, i) => i > 0 && !x); if (s < 0) { s = me.sel > 0 ? me.sel : 1; const old = me.inv[s]; dropItems([old.k === 'w' ? { k: 'w', w: old.w, mag: old.mag } : { k: 'c', c: old.id, n: old.n }], me.body.p); } me.inv[s] = { k: 'c', id: l.c, n: l.n }; }
    toast('Tomaste ' + c.e + ' ' + c.n);
  }
  synth({ t: 'pick' }, 0.45); removeLoot(l.id); send({ t: 'pick', id: l.id });
}
function autoPickAmmo() {
  const p = me.body.p; for (const l of LOOT.values()) { if (l.k !== 'a') continue; if (Math.hypot(l.p.x - p.x, l.p.z - p.z) < 1.6 && Math.abs(l.p.y - p.y) < 2) { for (const it of me.inv) if (it && it.k === 'w' && !ARMAS[it.w].melee) it.res += ARMAS[it.w].mag * 2; me.wood = Math.min(999, me.wood + 15); synth({ t: 'pick' }, 0.3); toast('+ Munición y 🪵 madera'); removeLoot(l.id); send({ t: 'pick', id: l.id }); } }
}
function emote() { if (!me.alive || round.ph === 'end') return; me.danceT = 3.2; synth({ t: 'chord', f: 330 }, 0.3); }

// ═══════════════════════ ADMIN ABUSE: EVENTOS ═══════════════════════
const EVENTOS = {
  water: { n: '¡ARMAS DE AGUA!', e: '💦', d: 'Todas las armas disparan agua: 0 de daño, pero empujan muchísimo.', du: 15, snd: 'trombone', loop: true },
  boomerang: { n: 'BALAS BOOMERANG', e: '🪃', d: 'Las balas vuelan 10 m y vuelven hacia quien disparó.', du: 15, snd: 'alien' },
  bighead: { n: 'CABEZONES + GRAVEDAD LUNAR', e: '🧠', d: 'Cabezas gigantes imposibles de fallar y saltos lunares.', du: 15, snd: 'galaxy' },
  knives: { n: 'SOLO CUCHILLOS GIGANTES', e: '🔪', d: 'Adiós armas de fuego: cuchillos del tamaño de un edificio y velocidad x2.', du: 15, snd: 'punch' },
  drunk: { n: 'CONTROLES BORRACHOS', e: '🥴', d: 'Pantalla inclinada, colores locos, A/D y el ratón invertidos.', du: 10, snd: 'brainFart' },
  upside: { n: 'MUNDO AL REVÉS', e: '🙃', d: 'La cámara está de cabeza.', du: 8, snd: 'whatHell' },
  nuke: { n: 'EMPUJE NUCLEAR', e: '☢️', d: 'Los disparos no quitan vida: mandan a volar fuera de la arena.', du: 15, snd: 'sicko' },
  tbc: { n: 'TO BE CONTINUED', e: '⏸️', d: 'Cada eliminación congela el tiempo... To Be Continued.', du: 30, snd: null },
  meteors: { n: 'LLUVIA DE METEORITOS', e: '☄️', d: '¡Mira arriba! Los círculos rojos marcan dónde caen.', du: 14, snd: 'shock' },
  lava: { n: '¡EL PISO ES LAVA!', e: '🌋', d: 'El suelo quema: sube a las plataformas o construye.', du: 15, snd: 'fahh' },
  ice: { n: 'PISO DE HIELO', e: '🧊', d: 'Todo resbala.', du: 15, snd: 'okay' },
  speed: { n: 'SPEEDRUN', e: '⚡', d: 'Velocidad x1.8 para todos.', du: 15, snd: 'speedrun', music: true },
  giants: { n: 'TODOS GIGANTES', e: '🦣', d: 'Todos miden más del doble.', du: 15, snd: 'alien' },
  tiny: { n: 'MINI-YO', e: '🐜', d: 'Todos se encogen.', du: 15, snd: 'babyLaugh' },
  freeze: { n: '¡CONGELADOS!', e: '🥶', d: 'Nadie se mueve por 3 segundos.', du: 3, snd: 'djstop' },
  slowmo: { n: 'CÁMARA LENTA', e: '🐌', d: 'El tiempo va más lento.', du: 8, snd: 'oofSlow' },
  blackout: { n: 'APAGÓN', e: '🔦', d: 'Se cortó la luz... algo te observa.', du: 15, snd: 'musicBox', music: true },
  meeting: { n: '¡REUNIÓN DE EMERGENCIA!', e: '📢', d: 'Todos a la Torre del Admin, congelados 3 s... ¡y a pelear!', du: 4, snd: 'amongYell' },
  impostor: { n: 'HAY UN IMPOSTOR', e: '🔪', d: 'Un jugador hace el doble de daño. Elimínalo y ganas +2 puntos.', du: 25, snd: 'amongReveal', tg: true },
  omae: { n: 'OMAE WA MOU SHINDEIRU', e: '👊', d: 'Alguien ya está muerto... y aún no lo sabe.', du: 5, snd: 'omae', tg: true },
  dance: { n: 'BAILE OBLIGATORIO', e: '🕺', d: 'Todos a bailar. Nadie dispara.', du: 5, snd: 'gangnam' },
  fart: { n: 'PEDO-PROPULSIÓN', e: '💨', d: 'Cada salto es un pedo propulsor. ¡Doble salto!', du: 15, snd: 'fart3' },
  mystery: { n: 'CAJA MISTERIOSA', e: '🎁', d: 'Apareció una caja dorada. ¿Arma mítica... o explosión?', du: 25, snd: 'doNotOpen' },
  lootrain: { n: 'LLUVIA DE LEGENDARIAS', e: '🌟', d: 'Caen armas legendarias y míticas del cielo.', du: 0, snd: 'drip' },
  err404: { n: 'ERROR 404: ARMAS NO ENCONTRADAS', e: '🧸', d: 'Todas las armas son pistolas de juguete.', du: 12, snd: 'error' },
  explosive: { n: 'TODO EXPLOTA', e: '💥', d: 'Cada bala explota al impactar.', du: 12, snd: 'fahh' },
  chicken: { n: 'BALAS DE POLLO', e: '🐔', d: 'Todas las armas disparan pollos de goma.', du: 12, snd: 'party' },
  storm: { n: 'TORMENTA RELÁMPAGO', e: '🌀', d: 'La tormenta se cierra de golpe.', du: 15, snd: 'scary' },
  zerog: { n: 'GRAVEDAD CERO', e: '🪐', d: 'Flotas con cada salto.', du: 12, snd: 'haaa' },
  golden: { n: 'TODO DORADO', e: '👑', d: 'Todas las armas pegan como míticas.', du: 15, snd: 'jojo', music: true },
  headshot: { n: 'SOLO TIROS A LA CABEZA', e: '🎯', d: 'Al cuerpo no hace daño; a la cabeza, x1.5.', du: 15, snd: 'omg' },
  sudden: { n: 'MUERTE SÚBITA', e: '💀', d: 'Todo hace x4 de daño.', du: 10, snd: 'bottomText' },
  buffet: { n: 'BUFFET LIBRE', e: '🍔', d: 'Todos curados al máximo y lluvia de hamburguesas.', du: 0, snd: 'nom' },
  susto: { n: 'SUSTO MISTERIOSO', e: '👁️', d: '...no mires atrás.', du: 0, snd: null }
};
const recentEnd = {};
let mbox = null;
const lavaMesh = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2, 1, 1), new THREE.ShaderMaterial({ uniforms: FXU, transparent: true,
  vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform float uT; varying vec2 vU; ' + NOISE_GLSL + ' void main(){ vec2 p = vU*0.12; float n = fbm(p + vec2(uT*0.05, -uT*0.03) + fbm(p*2.0 - uT*0.08)); vec3 c = mix(vec3(0.55,0.05,0.0), vec3(1.6,0.55,0.05), smoothstep(0.35,0.7,n)); c = mix(c, vec3(2.2,1.6,0.4), smoothstep(0.72,0.9,n)); gl_FragColor = vec4(c, 0.93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); lavaMesh.rotation.x = -Math.PI / 2; lavaMesh.position.y = 0.4; lavaMesh.visible = false; scene.add(lavaMesh);
const flashlight = new THREE.SpotLight(0xfff2d0, 0, 45, 0.45, 0.5, 1.2); camera.add(flashlight); flashlight.position.set(0, 0, 0); const flT = new THREE.Object3D(); flT.position.set(0, 0, -5); camera.add(flT); flashlight.target = flT;
const METEORS = [], METEOR_GEO = new THREE.DodecahedronGeometry(1.3, 0), METEOR_MAT = new THREE.MeshLambertMaterial({ color: 0x5a3a2a, emissive: 0xff5a1a, emissiveIntensity: 0.6 });
function startEvent(d, silent) {
  const def = EVENTOS[d.e]; if (!def) return; const t = nowS(), du = d.du != null ? +d.du : def.du;
  const ex = EVA.get(d.e); if (ex && ex.end > t) { ex.end = Math.max(ex.end, t + du); if (!silent) toast(def.e + ' ' + def.n + ' · ¡más tiempo!'); return; }
  const rec = { end: t + du, tg: d.tg || null, sd: d.sd || 1, by: d.by || '', t0: t, snd: null, snd2: null, idx: 0 };
  if (du > 0) EVA.set(d.e, rec);
  if (!silent && d.e !== 'susto') { bannerBig(def.e, def.n, def.d + (d.by ? '  ·  por ' + d.by : ''), 2700); synth({ t: 'alert' }, 0.3); if (d.by && Math.random() < 0.3) playRand(MISTERIO, { vol: 0.55 }); }
  else if (silent && du > 0) toast(def.e + ' Evento en curso: ' + def.n, 2500);
  if (def.snd && !silent) rec.snd = play(def.snd, { vol: def.music ? 0.6 : 0.85, loop: !!def.loop || (!!def.music && du > 9), music: !!def.music, noslow: true });
  const R = mulberry(rec.sd);
  switch (d.e) {
    case 'lava': lavaMesh.visible = true; lavaMesh.position.y = -3; break;
    case 'blackout': if (!silent) rec.snd2 = play('hallway', { vol: 0.5, loop: true, music: true, noslow: true }); break;
    case 'meeting': { meetingFreeze = 3; const ids = [PID, ...[...ACT.values()].map(a => a.id)].sort(); const place = (id, b) => { const i = ids.indexOf(id), a = i / ids.length * Math.PI * 2; b.p.set(Math.cos(a) * 5.5, 5.2, Math.sin(a) * 5.5); b.v.set(0, 0, 0); }; if (me.alive) { place(PID, me.body); me.freefall = me.glide = false; me.yaw = Math.atan2(me.body.p.x, me.body.p.z); } if (isHost) for (const a of ACT.values()) if (a.sim && a.alive) { place(a.id, a.sim.body); a.sim.freefall = a.sim.glide = false; } break; }
    case 'omae': rec.stage = 0; if (d.tg === PID) { toast('👊 お前はもう死んでいる... (ya estás muerto)', 3000); } break;
    case 'dance': me.danceT = du; break;
    case 'impostor': if (d.tg === PID) { toast('🔪 ¡ERES EL IMPOSTOR! Haces el doble de daño. Todos te buscan.', 4000); } break;
    case 'mystery': { if (mbox) removeMystery(); let x = 0, z = 0, y = 0; for (let i = 0; i < 20; i++) { x = (R() - 0.5) * HALF * 1.4; z = (R() - 0.5) * HALF * 1.4; y = M.groundAt(x, z, 0.5, 30); if (y > -1) break; } const g = new THREE.Group(); const bx = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshLambertMaterial({ color: 0x9a3dff, emissive: 0x5a1aaa, emissiveIntensity: 0.7 })); bx.position.y = 0.7; g.add(bx); const q = textSprite('?', '#ffe14d', 1.6); q.position.y = 2.3; g.add(q); const bm = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); bm.scale.set(3, 6, 3); g.add(bm); g.position.set(x, y, z); scene.add(g); mbox = { p: g.position, g, bx, opened: false, sd: rec.sd }; break; }
    case 'lootrain': for (let k = 0; k < 9; k++) { const x = (R() - 0.5) * HALF * 1.5, z = (R() - 0.5) * HALF * 1.5; let w; do { w = Math.floor(R() * N_ARMAS); } while (ARMAS[w].r < 4 || w === PISTOLA_JUGUETE); spawnLoot({ id: 'lr' + rec.sd + '_' + k, k: 'w', w, mag: ARMAS[w].mag, p: [r2(x), 45 + k * 3, r2(z)] }); } break;
    case 'buffet': if (me.alive) { me.hp = 100; me.sh = Math.max(me.sh, 100); } if (isHost) for (const a of ACT.values()) if (a.sim) { a.sim.hp = 100; a.sim.sh = 100; } for (let k = 0; k < 8; k++) { const x = (R() - 0.5) * HALF, z = (R() - 0.5) * HALF; spawnLoot({ id: 'bf' + rec.sd + '_' + k, k: 'c', c: 'hamburguesa', n: 1, p: [r2(x), 40, r2(z)] }); } break;
    case 'susto': setTimeout(() => jumpscare(true), 400 + R() * 1500); break;
  }
}
function stopEvent(id, silent) {
  const rec = EVA.get(id); if (!rec) return; EVA.delete(id); recentEnd[id] = nowS();
  if (rec.snd) rec.snd.stop(500); if (rec.snd2) rec.snd2.stop(500);
  if (id === 'lava') lavaMesh.visible = false;
  if (id === 'blackout' && !silent) jumpscare(false);
  if (id === 'dance') me.danceT = 0;
  if (id === 'mystery' && mbox && !mbox.opened) removeMystery();
}
function adoptEvents(list) { const t = nowS(); for (const [id, rl, tg, sd, by] of list) { if (on(id) || (recentEnd[id] && t - recentEnd[id] < 3)) continue; startEvent({ e: id, du: rl, tg, sd, by }, true); } }
function removeMystery() { if (!mbox) return; scene.remove(mbox.g); mbox = null; }
function openMystery() { if (!mbox || mbox.opened) return; const k = mulberry(mbox.sd + 99)() < 0.5 ? 'mythic' : 'boom'; send({ t: 'mbox', k }); mysteryOpened(k, PID); }
function mysteryOpened(k, who) {
  if (!mbox || mbox.opened) return; mbox.opened = true; const p = mbox.p.clone(), sd = mbox.sd; removeMystery(); const r = EVA.get('mystery'); if (r) { EVA.delete('mystery'); if (r.snd) r.snd.stop(300); }
  if (k === 'boom') { explode(p.clone().setY(p.y + 0.7), 6, 0, 0, 'meteor', -1, false, 'confetti'); play('harhar', { vol: 0.8 }); if (who === PID) hurtMe(60, [0, 20, 0], 'meteor', false, -1, 'boing', true); if (isHost) { const a = ACT.get(who); if (a && a.sim) hurtBot(a, 60, [0, 20, 0], 'meteor', false, -1, 'boing', true); } toast('🎁 ' + nameOf(who) + ' abrió la caja... ¡y EXPLOTÓ! 💥', 3000); }
  else { const pool = ARMAS.filter(w => w.r === 5); const w = pool[Math.floor(mulberry(sd + 7)() * pool.length)].i; spawnLoot({ id: 'mb' + sd, k: 'w', w, mag: ARMAS[w].mag, p: [r2(p.x), r2(p.y + 1), r2(p.z)] }); burst(p, 40, 'rainbow', 8, 1.4, 'bits'); if (who === PID) play('drip', { vol: 0.8 }); toast('🎁 ' + nameOf(who) + ' sacó un arma MÍTICA: ' + ARMAS[w].n, 3000); }
}
function spawnMeteor(R) {
  let x = (R() - 0.5) * HALF * 1.7, z = (R() - 0.5) * HALF * 1.7;
  if (R() < 0.45) { const ids = [PID, ...[...ACT.keys()]].sort(), tid = ids[Math.floor(R() * ids.length)], tp = posOf(tid); if (tp) { x = tp.x + (R() - 0.5) * 6; z = tp.z + (R() - 0.5) * 6; } }
  const y = Math.max(0, M.groundAt(x, z, 0.5, 30)), ring = fxRing(new THREE.Vector3(x, y, z), 4.5, 0xff2a2a, 1.5);
  const rock = new THREE.Mesh(METEOR_GEO, METEOR_MAT); rock.position.set(x + 10, y + 65, z - 6); scene.add(rock);
  METEORS.push({ rock, ring, x, y, z, t: 0 });
}
function updateMeteors(dt) {
  for (let i = METEORS.length - 1; i >= 0; i--) {
    const m = METEORS[i]; m.t += dt; const k = Math.min(1, m.t / 1.4); m.rock.position.set(m.x + 10 * (1 - k), m.y + 65 * (1 - k), m.z - 6 * (1 - k)); m.rock.rotation.x += dt * 4;
    if (Math.random() < 0.8) PPuff.emit(m.rock.position.x, m.rock.position.y, m.rock.position.z, 0, 0, 0, 0.5, 0.3, 0.2, 0.8, -0.5);
    if (k >= 1) {
      const p = new THREE.Vector3(m.x, m.y + 0.5, m.z); scene.remove(m.rock); m.ring.material.opacity = 0; METEORS.splice(i, 1);
      explode(p, 4.5, 0, 0, 'meteor', -1, false, null);
      if (me.alive) { const d = me.body.p.distanceTo(p); if (d < 5.2) { _tmp.copy(me.body.p).sub(p).setY(0).normalize(); hurtMe(45 * (1 - d / 5.2) + 10, [_tmp.x * 10, 14, _tmp.z * 10], 'meteor', false, -1, null, false); } }
      if (isHost) for (const a of ACT.values()) if (a.sim && a.alive) { const d = a.p.distanceTo(p); if (d < 5.2) { _tmp.copy(a.p).sub(p).setY(0).normalize(); hurtBot(a, 45 * (1 - d / 5.2) + 10, [_tmp.x * 10, 14, _tmp.z * 10], 'meteor', false, -1, null, false); } }
    }
  }
}
function tickEvents(rdt) {
  const t = nowS();
  for (const [id, rec] of [...EVA.entries()]) {
    if (t > rec.end) { stopEvent(id); continue; }
    if (id === 'meteors') { const R = mulberry(rec.sd * 31 + rec.idx); while (t - rec.t0 > rec.idx * 0.42 && rec.idx < 60) { spawnMeteor(mulberry(rec.sd * 131 + rec.idx * 7)); rec.idx++; } void R; }
    if (id === 'omae') {
      const e = t - rec.t0, tp = posOf(rec.tg);
      if (tp && Math.random() < 0.6) PSpark.emit(tp.x + (Math.random() - 0.5), tp.y + Math.random() * 2, tp.z + (Math.random() - 0.5), 0, 2, 0, 1, 0.2, 0.2, 0.5, 0);
      if (rec.stage === 0 && e > 2.6) { rec.stage = 1; if (tp) floatText(tp, 'NANI?!', '#ff3d3d'); }
      if (rec.stage === 1 && e > 3.4) {
        rec.stage = 2; if (tp) { explode(tp.clone().setY(tp.y + 1), 4, 0, 0, 'omae', -1, false, null); burst(tp, 60, 0xff3d3d, 12, 1.2); }
        if (rec.tg === PID) hurtMe(75, [0, 26, 0], 'omae', false, -1, 'launch', true);
        if (isHost) { const a = ACT.get(rec.tg); if (a && a.sim) hurtBot(a, 75, [0, 26, 0], 'omae', false, -1, 'launch', true); }
      }
    }
    if (id === 'lava') lavaMesh.position.y = Math.min(0.45, -3 + (t - rec.t0) * 3);
  }
  if (meetingFreeze > 0) meetingFreeze -= rdt;
  // tiempo (cámara lenta y To Be Continued)
  let ts = on('slowmo') ? 0.4 : 1;
  if (tbc) { const e = t - tbc.t0; if (e < 2.6) ts = 0.22; else if (e < 6.4) { ts = 0.0005; if (!tbc.frozen) { tbc.frozen = true; document.body.classList.add('sepia'); $('tbc').classList.add('on'); } } else { endTBC(); } }
  TS = lerp(TS, ts, Math.min(1, rdt * (tbc ? 12 : 4))); if (Math.abs(TS - ts) < 0.002) TS = ts;
  const dk = on('drunk'), bk = on('blackout'); if (document.body.classList.contains('drunk') !== dk) document.body.classList.toggle('drunk', dk); if (document.body.classList.contains('dark') !== bk) document.body.classList.toggle('dark', bk);
  // apagón
  const dark = on('blackout'), k3 = Math.min(1, rdt * 3); hemi.intensity = lerp(hemi.intensity, dark ? 0.04 : HEMI_I, k3); sun.intensity = lerp(sun.intensity, dark ? 0 : SUN_I, k3);
  renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, dark ? 0.55 : 1.0, k3); flashlight.intensity = dark ? 14 : 0;
  scene.fog.color.lerpColors(FOG_COL, new THREE.Color(0x030308), dark ? 1 : 0); scene.fog.near = dark ? 4 : 110; scene.fog.far = dark ? 36 : 460; sky.visible = !dark; cloudSea.visible = !dark; if (ENV) { const want = dark ? ENV_DARK : ENV; if (scene.environment !== want) scene.environment = want; } scene.background = dark ? scene.fog.color : null;
}
let tbc = null;
function startTBC() { if (tbc) return; tbc = { t0: nowS(), frozen: false, snd: play('tbc', { vol: 0.95, noslow: true, late: true }) }; }
function endTBC() { if (!tbc) return; if (tbc.snd) tbc.snd.stop(600); tbc = null; document.body.classList.remove('sepia'); $('tbc').classList.remove('on'); }
function jumpscare(quick) {
  const el = $('scare'); el.classList.add('on'); play(quick ? 'susto' : (Math.random() < 0.5 ? 'fnafScream' : 'fnafScream2'), { vol: 0.9, noslow: true }); if (!quick) play('fnafScream2', { vol: 0.4, noslow: true }); shake = 1;
  setTimeout(() => el.classList.remove('on'), quick ? 900 : 1300);
}
// quién puede usar el panel
function soloRoom() { return ![...ACT.values()].some(a => !a.isBot); }
function adminRole() { if (user.own) return 'owner'; if (round.ad === PID && nowS() < round.au) return 'winner'; if (soloRoom()) return 'practice'; return null; }
let adminCD = 0;
function pickRandomTarget() { const ids = []; if (me.alive) ids.push(PID); for (const a of ACT.values()) if (a.alive) ids.push(a.id); return ids[Math.floor(Math.random() * ids.length)] || PID; }
function fireEvent(id, opts, global) {
  const def = EVENTOS[id]; if (!def) return; opts = opts || {};
  const d = { t: 'evt', e: id, du: def.du * (opts.mult || 1), sd: (Math.random() * 1e9) | 0, by: opts.by || '', tg: def.tg ? (opts.tg && opts.tg !== 'rand' ? opts.tg : pickRandomTarget()) : null };
  startEvent(d, false); send(Object.assign({}, d), !!global);
}
let lastDirector = nowS();
function director() {
  if (!isHost || round.ph !== 'live' || !started) return; const t = nowS();
  const ownerHere = user.own || [...ACT.values()].some(a => a.own && !a.isBot), adminOn = round.ad && t < round.au;
  if (adminOn && /^b/.test(round.ad)) { if (t - lastDirector > 9) { lastDirector = t; fireEvent(randomEventId(), { by: round.an + ' 🤖 (admin bot)' }); } return; }
  if (ownerHere || adminOn) { lastDirector = t; return; }
  if (t - lastDirector >= 25) { lastDirector = t; fireEvent(randomEventId(), { by: 'Director Caótico 🎬' }); }
}
function randomEventId() { const pool = Object.keys(EVENTOS).filter(k => !on(k) && (k !== 'susto' || Math.random() < 0.4) && (k !== 'meeting' || Math.random() < 0.6)); return pool[Math.floor(Math.random() * pool.length)]; }

// ═══════════════════════ MUERTES Y FEED ═══════════════════════
const DEATH_POOL = ['oof', 'wilhelm', 'auugh', 'fahh', 'bruh', 'oofSlow', 'whatHell', 'okay'];
const deathHist = [];
// elige el sonido de una muerte: si sonó en cualquiera de las 4 muertes anteriores, no puede volver a salir
function deathSound(pref) {
  let c = pref && !deathHist.includes(pref) ? pref : null;
  if (!c) { const pool = DEATH_POOL.filter(x => !deathHist.includes(x)); c = pool[Math.floor(Math.random() * pool.length)] || DEATH_POOL[0]; }
  deathHist.push(c); while (deathHist.length > 4) deathHist.shift(); return c;
}
function onKill(d, local) {
  const k = d.k, v = d.v, wi = d.w, kn = nameOf(k), vn = nameOf(v);
  const w = wi != null && wi >= 0 ? ARMAS[wi] : null;
  feedAdd(kn, w ? iconImg('w', wi, 'fi') : (d.c === 'void' ? '🕳️' : d.c === 'storm' ? '🌀' : d.c === 'lava' ? '🌋' : d.c === 'meteor' ? '☄️' : d.c === 'omae' ? '👊' : '💀'), vn, d.hd, k === PID || v === PID);
  const vp = posOf(v); if (vp) { burst(_tmp.copy(vp).setY(vp.y + 1), 22, 0xffffff, 5, 0.7, 'puff'); burst(_tmp, 18, 'rainbow', 6, 1.2, 'bits'); const ds = deathSound(d.c === 'void' ? 'auughLong' : (k === v ? 'babyLaugh' : null)); if (v !== PID) play(ds, { pos: vp.clone(), vol: 0.9, range: 70 }); else play(ds, { vol: 0.85 }); }
  const va = ACT.get(v); if (va && !va.sim) { va.alive = false; va.av.root.visible = false; }
  const imp = EVA.get('impostor');
  if (k === PID && v !== PID) {
    const bonus = imp && on('impostor') && imp.tg === v ? 2 : 0; me.kills += 1 + bonus; me.streak++; roundCoins += 3;
    bannerKill('ELIMINASTE A ' + vn.toUpperCase() + (bonus ? ' (+2 IMPOSTOR)' : ''), d.hd); synth({ t: 'ding' }, 0.45);
    if (d.hd) play('omg', { vol: 0.55 });
    if (me.streak === 3) { toast('🔥 ¡TRIPLE ELIMINACIÓN!'); play('omg', { vol: 0.7 }); }
    if (me.streak === 5) { toast('👑 ¡RACHA LEGENDARIA! 5 seguidas'); play('jojo', { vol: 0.6, music: true }); }
    if (d.nem) { toast('😈 ¡Eres el NÉMESIS de ' + vn + '!', 3000); play('nemesis', { vol: 0.8 }); }
  }
  if (isHost) { const ka = ACT.get(k); if (ka && ka.sim && v !== k) { ka.k += 1 + (imp && on('impostor') && imp.tg === v ? 2 : 0); } }
  if (v === PID && d.nem) { toast('😈 ' + kn + ' es tu NÉMESIS (te eliminó 3 veces seguidas)', 3500); play('nemesis', { vol: 0.8 }); }
  if (on('tbc') && (k === PID || v === PID) && k !== v) startTBC();
}

// ═══════════════════════ CÁMARA Y ARMA EN MANO ═══════════════════════
let vmKick = 0, muzzleT = 0, vmKey = '', vmMesh = null, roll = 0;
const muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })); vmScene.add(muzzleFlash); muzzleFlash.visible = false;
let meAv = null, tpCam = false;
function updateCamera(rdt) {
  const b = me.body, t = nowS();
  if (!meAv) { meAv = makeAvatar(user.name, myColor, false); meAv.tag.visible = false; }
  tpCam = me.alive && (me.danceT > 0 || on('dance') || (tbc && tbc.frozen));
  if (!me.alive) {
    // cámara de espectador: mira a quien te eliminó
    me.specT += rdt; const kp = me.killer ? posOf(me.killer) : null, base = b.p;
    const target = kp && me.killer !== PID ? kp : base; const a = t * 0.3;
    camera.position.lerp(_tmp.set(target.x + Math.cos(a) * 7, target.y + 4.5, target.z + Math.sin(a) * 7), Math.min(1, rdt * 3)); camera.lookAt(target.x, target.y + 1.2, target.z);
    meAv.root.visible = false; return;
  }
  const eh = b.h - 0.18 * me.scale;
  if (tpCam) {
    const a = me.yaw + Math.PI, r = 4.2 * Math.max(1, me.scale); camera.position.set(b.p.x - Math.sin(me.yaw) * -r, b.p.y + eh + 0.8, b.p.z - Math.cos(me.yaw) * -r);
    camera.lookAt(b.p.x, b.p.y + 1.2 * me.scale, b.p.z); void a;
    meAv.root.visible = true; meAv.root.position.copy(b.p); meAv.root.rotation.y = me.yaw; meAv.scale = me.scale; meAv.hs = me.hs;
    const it = curItem(); avSetWeapon(meAv, it && it.k === 'w' ? effWid(it.w) : -1, it && it.k === 'c' ? 'c:' + it.id : it ? wlook(it.w) : '');
    avAnimate(meAv, rdt, { spd: Math.hypot(b.v.x, b.v.z), ground: b.ground, dance: true, pitch: 0 }, t);
  } else {
    meAv.root.visible = false;
    camera.position.set(b.p.x, b.p.y + eh, b.p.z);
    let r = 0; if (on('drunk')) r = Math.sin(t * 1.3) * 0.28 + Math.sin(t * 2.7) * 0.08; if (on('upside')) r += Math.PI; if (me.slideT > 0) r += 0.06; if (me.tumble > 0) r += Math.sin(t * 20) * 0.4;
    roll = lerp(roll, r, Math.min(1, rdt * 6)); camera.rotation.set(me.pitch + me.kickP, me.yaw, roll);
  }
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake * 0.4; camera.position.y += (Math.random() - 0.5) * shake * 0.4; shake = Math.max(0, shake - rdt * 2); }
  const it = curItem(), w = it && it.k === 'w' ? wdef(it.w) : null, sprinting = keys.shift && Math.hypot(b.v.x, b.v.z) > 9;
  let fov = 80 + (sprinting ? 5 : 0) + (me.slideT > 0 ? 8 : 0) + (me.glide || me.freefall ? 6 : 0);
  if (w && me.ads > 0) fov = lerp(fov, w.zoom || 60, me.ads);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = lerp(camera.fov, fov, Math.min(1, rdt * 14)); camera.updateProjectionMatrix(); }
}
// brazos del robot de YEFREE sujetando el arma (derecho en la empuñadura, izquierdo adelante en armas largas)
const _q = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
const VM_MAT = new Map(); // materiales del brazo en primera persona: algo más mates para que no encandilen tan cerca de la cámara
function placeArm(parent, side, grip, shoulderOff, S) {
  const A = brazoRobot(side, SUITS[myColor]), h = A.hand;
  A.group.traverse(o => { if (!o.isMesh) return; let m = VM_MAT.get(o.material.uuid); if (!m) { m = o.material.clone(); m.envMapIntensity = 0.45; if (!m.emissiveIntensity || m.emissiveIntensity < 1) m.color.multiplyScalar(0.78); m.roughness = Math.max(m.roughness, 0.45); VM_MAT.set(o.material.uuid, m); } o.material = m; }); _va.copy(h).normalize(); _vb.copy(shoulderOff).multiplyScalar(-1).normalize();
  _q.setFromUnitVectors(_va, _vb); A.group.quaternion.copy(_q); A.group.scale.setScalar(S); A.group.position.copy(grip).sub(h.clone().multiplyScalar(S).applyQuaternion(_q)); parent.add(A.group);
}
function addVmArms(g, it) {
  if (!robotListo()) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.5), amat(SUITS[myColor])); sl.position.set(0.04, -0.12, 0.28); sl.rotation.x = 0.25; g.add(sl); return; }
  const w = it.k === 'w' ? ARMAS[effWid(it.w)] : null, mu = g.userData.muzzle || [0, 0.05, -0.4];
  placeArm(g, 'armL', new THREE.Vector3(0.0, -0.05, 0.03), new THREE.Vector3(0.2, -0.36, 0.46), 0.95);
  const twoHand = w && !w.melee && !['pistol', 'revolver'].includes(w.cat);
  if (twoHand) placeArm(g, 'armR', new THREE.Vector3(-0.01, mu[1] - 0.07, Math.max(mu[2] * 0.55, -0.46)), new THREE.Vector3(-0.62, -0.42, 0.3), 0.95);
  else if (w && ['pistol', 'revolver'].includes(w.cat)) placeArm(g, 'armR', new THREE.Vector3(-0.035, -0.06, 0.02), new THREE.Vector3(-0.3, -0.38, 0.4), 0.95);
}
function updateViewmodel(rdt) {
  const it = curItem(), t = nowS();
  let key = 'none'; if (me.build) key = 'build'; else if (it) key = it.k === 'w' ? 'w' + effWid(it.w) + wlook(it.w) : 'c' + it.id;
  if (key !== vmKey) {
    vmKey = key; if (vmMesh) { vmRoot.remove(vmMesh); vmMesh = null; }
    if (it && !me.build) {
      vmMesh = new THREE.Group(); let m;
      if (it.k === 'w') { const ew = effWid(it.w); m = modeloArma(THREE, ew); const lk = wlook(it.w); if (lk === 'water') plasticize(m); else if (lk === 'gold') goldify(m); if (lk === 'giant') { m.scale.setScalar(2.6); m.position.set(0.1, 0.25, 0.3); } vmMesh.userData.muzzle = m.userData.muzzle; vmMesh.userData.spin = m.getObjectByName('spin'); vmMesh.userData.melee = ARMAS[ew].melee; }
      else { m = modeloConsumible(THREE, it.id); m.scale.setScalar(1.4); m.position.set(0, 0.02, -0.05); }
      vmMesh.add(m);
      addVmArms(vmMesh, it);
      vmMesh.scale.setScalar(0.82); vmRoot.add(vmMesh);
    }
  }
  const vis = !!vmMesh && me.alive && !tpCam;
  const w = it && it.k === 'w' ? wdef(it.w) : null, scoped = w && me.ads > 0.92 && (w.zoom || 60) <= 32;
  vmRoot.visible = vis && !scoped; $('scope').classList.toggle('on', !!scoped && me.alive && !tpCam);
  if (!vis) { muzzleFlash.visible = false; return; }
  const b = me.body, sp = Math.hypot(b.v.x, b.v.z), bob = b.ground ? Math.min(1, sp / 8) : 0.2, ph = t * (sp > 9 ? 13 : 10);
  const melee = vmMesh.userData.melee, hip = melee ? [0.3, -0.3, -0.55] : [0.24, -0.23, -0.5], mu = vmMesh.userData.muzzle || [0, 0.05, -0.5], ads = [0, -0.1 - mu[1], -0.36];
  const k = me.ads; vmKick = Math.max(0, vmKick - rdt * 7);
  vmRoot.position.set(lerp(hip[0], ads[0], k) + Math.cos(ph) * 0.012 * bob * (1 - k * 0.8), lerp(hip[1], ads[1], k) + Math.abs(Math.sin(ph)) * 0.014 * bob * (1 - k * 0.8) - (me.slideT > 0 ? 0.05 : 0), lerp(hip[2], ads[2], k) + vmKick * 0.06);
  let rx = vmKick * 0.12, ry = 0.07 * (1 - k), rz = 0;
  if (me.reloadT > 0) { const p = 1 - me.reloadT / me.reloadMax; rx -= Math.sin(p * Math.PI) * 0.7; rz += Math.sin(p * Math.PI) * 0.3; }
  if (me.useT > 0) { const p = 1 - me.useT / me.useMax; vmRoot.position.y += Math.sin(Math.min(1, p * 3) * Math.PI / 2) * 0.12; rx += 0.6 * Math.min(1, p * 3); }
  if (me.melee > 0) { const p = 1 - me.melee / 0.28; ry = Math.sin(p * Math.PI) * 1.1; rx = -Math.sin(p * Math.PI) * 0.6; rz = -Math.sin(p * Math.PI) * 0.5; }
  if (melee && me.melee <= 0) { ry = -0.35; rx = 0.15; }
  vmRoot.rotation.set(rx, ry, rz);
  if (vmMesh.userData.spin) vmMesh.userData.spin.rotation.z += rdt * (me.spin * 40 + 1);
  muzzleT -= rdt; muzzleFlash.visible = muzzleT > 0 && !melee; if (muzzleFlash.visible) { muzzleFlash.position.set(vmRoot.position.x + mu[0], vmRoot.position.y + mu[1], vmRoot.position.z + mu[2]); muzzleFlash.scale.setScalar(1 + Math.random() * 1.5); }
}

// ═══════════════════════ ÍCONOS (silueta real de cada arma) ═══════════════════════
const ICONS = new Map(), ICONQ = []; let iconR = null, iconScene = null, iconCam = null;
function iconOf(kind, id) { const key = kind + ':' + id; const v = ICONS.get(key); if (v !== undefined) return v; if (!ICONQ.includes(key)) ICONQ.push(key); return null; }
function renderIcon(key) {
  try {
    if (!iconR) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; iconR = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }); iconR.outputColorSpace = THREE.SRGBColorSpace; iconR.toneMapping = THREE.ACESFilmicToneMapping; iconScene = new THREE.Scene(); iconScene.environment = new THREE.PMREMGenerator(iconR).fromScene(new RoomEnvironment(), 0.04).texture; iconR.toneMappingExposure = 1.35; iconScene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6)); const dl = new THREE.DirectionalLight(0xffffff, 3.2); dl.position.set(2, 3, 1); iconScene.add(dl); const rl = new THREE.DirectionalLight(0xbfdcff, 2.4); rl.position.set(1, 1, -3); iconScene.add(rl); iconCam = new THREE.PerspectiveCamera(20, 2, 0.01, 40); }
    const [kind, id] = key.split(':'), m = kind === 'w' ? modeloArma(THREE, +id) : modeloConsumible(THREE, id); iconScene.add(m);
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), tv = Math.tan(THREE.MathUtils.degToRad(10));
    const d = Math.max(sz.y / 2 / tv, sz.z / 2 / (tv * 2)) * 1.12 + sz.x / 2 + 0.05; iconCam.position.set(c.x + d, c.y + d * 0.06, c.z + d * 0.04); iconCam.lookAt(c);
    iconR.setClearColor(0x000000, 0); iconR.clear(); iconR.render(iconScene, iconCam); const url = iconR.domElement.toDataURL('image/png'); iconScene.remove(m); ICONS.set(key, url);
    document.querySelectorAll('img[data-ik="' + key + '"]').forEach(im => { im.src = url; im.classList.add('ok'); });
  } catch (e) { ICONS.set(key, ''); }
}
function processIcons(n) { for (let i = 0; i < n && ICONQ.length; i++) renderIcon(ICONQ.shift()); }
const iconImg = (kind, id, cls) => { const u = iconOf(kind, id); return '<img class="ico ' + (cls || '') + (u ? ' ok' : '') + '" data-ik="' + kind + ':' + id + '" src="' + (u || 'data:image/gif;base64,R0lGODlhAQABAAAAACw=') + '" alt="">'; };

// ═══════════════════════ INTERFAZ ═══════════════════════
function toast(t, ms) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), ms || 2000); }
function bannerBig(e, t, d, ms) { $('bn-e').textContent = e; $('bn-t').textContent = t; $('bn-d').textContent = d || ''; const b = $('banner'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(bannerBig.t); bannerBig.t = setTimeout(() => b.classList.remove('on'), ms || 2500); }
function bannerKill(t, head) { const b = $('bkill'); b.textContent = (head ? '🎯 ' : '💀 ') + t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(bannerKill.t); bannerKill.t = setTimeout(() => b.classList.remove('on'), 1800); }
function feedAdd(k, icon, v, hd, mine) {
  const el = document.createElement('div'); el.className = 'fd' + (mine ? ' mine' : ''); el.innerHTML = '<b>' + esc(k) + '</b> <span>' + icon + (hd ? '🎯' : '') + '</span> <b>' + esc(v) + '</b>';
  const f = $('feed'); f.prepend(el); while (f.children.length > 6) f.lastChild.remove(); setTimeout(() => el.remove(), 6500);
}
const DN = [];
function dmgNum(p, txt, col, big, life) { const el = document.createElement('div'); el.className = 'dn' + (big ? ' big' : ''); el.textContent = txt; el.style.color = col; $('dmgs').appendChild(el); DN.push({ el, p: new THREE.Vector3(p.x, p.y + 2.1 + Math.random() * 0.4, p.z), t: 0, life: life || 0.9, x: (Math.random() - 0.5) * 30 }); }
function floatText(p, txt, col) { dmgNum(p, txt, col, true, 2); }
const _pv = new THREE.Vector3();
function updateDN(rdt) {
  const W = innerWidth, Hh = innerHeight;
  for (let i = DN.length - 1; i >= 0; i--) { const d = DN[i]; d.t += rdt; if (d.t > d.life) { d.el.remove(); DN.splice(i, 1); continue; } _pv.copy(d.p).project(camera); if (_pv.z > 1) { d.el.style.opacity = 0; continue; } d.el.style.opacity = 1 - d.t / d.life; d.el.style.transform = 'translate(' + ((_pv.x + 1) / 2 * W + d.x * d.t) + 'px,' + ((1 - _pv.y) / 2 * Hh - d.t * 50) + 'px) translate(-50%,-50%)'; }
}
const mmC = $('minimap'), mmX = mmC.getContext('2d');
function drawMinimap() {
  const S = mmC.width, k = S / (HALF * 2 + 24), X = x => S / 2 + x * k, Z = z => S / 2 + z * k; mmX.clearRect(0, 0, S, S);
  mmX.fillStyle = '#1b2a44'; mmX.fillRect(0, 0, S, S); mmX.fillStyle = '#4cb85a'; mmX.fillRect(X(-HALF), Z(-HALF), HALF * 2 * k, HALF * 2 * k);
  mmX.fillStyle = '#8a6bff'; mmX.fillRect(X(-9), Z(-9), 18 * k, 18 * k); mmX.fillStyle = '#4f8fe6'; mmX.fillRect(X(-37), Z(-6), 14 * k, 12 * k); mmX.fillRect(X(23), Z(-6), 14 * k, 12 * k);
  for (const c of CHEST) if (!c.open) { mmX.fillStyle = '#ffc93d'; mmX.fillRect(X(c.p.x) - 2, Z(c.p.z) - 2, 4, 4); }
  for (const p of M.pads) { mmX.fillStyle = '#3dff8a'; mmX.beginPath(); mmX.arc(X(p.x), Z(p.z), 3, 0, 7); mmX.fill(); }
  if (mbox) { mmX.fillStyle = '#d07aff'; mmX.beginPath(); mmX.arc(X(mbox.p.x), Z(mbox.p.z), 5, 0, 7); mmX.fill(); }
  const st = stormNow(); if (st.r < 125) { mmX.save(); mmX.beginPath(); mmX.rect(0, 0, S, S); mmX.arc(X(st.cx), Z(st.cz), st.r * k, 0, Math.PI * 2, true); mmX.fillStyle = 'rgba(160,64,255,.45)'; mmX.fill('evenodd'); mmX.restore(); mmX.strokeStyle = '#fff'; mmX.lineWidth = 1.5; mmX.beginPath(); mmX.arc(X(st.cx), Z(st.cz), st.r * k, 0, 7); mmX.stroke(); }
  if (on('impostor')) { const ip = posOf(EVA.get('impostor').tg); if (ip) { mmX.fillStyle = '#ff3d3d'; mmX.beginPath(); mmX.arc(X(ip.x), Z(ip.z), 4, 0, 7); mmX.fill(); } }
  const p = me.body.p, a = Math.atan2(-Math.cos(me.yaw), -Math.sin(me.yaw)); mmX.save(); mmX.translate(X(p.x), Z(p.z)); mmX.rotate(a); mmX.fillStyle = '#fff'; mmX.beginPath(); mmX.moveTo(7, 0); mmX.lineTo(-5, -5); mmX.lineTo(-2, 0); mmX.lineTo(-5, 5); mmX.closePath(); mmX.fill(); mmX.restore();
}
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const HC = {}; const setC = (id, cls, v) => { const k = id + '.' + cls; v = !!v; if (HC[k] !== v) { HC[k] = v; $(id).classList.toggle(cls, v); } }; const setT = (id, v) => { if (HC[id] !== v) { HC[id] = v; $(id).textContent = v; } }, setH = (id, v) => { if (HC[id] !== v) { HC[id] = v; $(id).innerHTML = v; } }, setS = (id, prop, v) => { const k = id + prop; if (HC[k] !== v) { HC[k] = v; $(id).style[prop] = v; } };
let mmT = 0, evT = 0;
function updateHUD(rdt) {
  const t = nowS(), it = curItem();
  setS('hpfill', 'width', clamp(me.hp, 0, 100) + '%'); setT('hptxt', Math.ceil(me.hp)); setS('shfill', 'width', clamp(me.sh, 0, 100) + '%'); setT('shtxt', Math.ceil(me.sh));
  setT('wood', '🪵 ' + me.wood);
  let mag = '', res = '', nm = '';
  if (me.build) { nm = BNAMES[BTYPES[me.bty]] + ' · 10 🪵'; mag = '🏗️'; }
  else if (it && it.k === 'w') { const w = wdef(it.w), base = ARMAS[it.w]; nm = (effWid(it.w) !== it.w ? w.n + ' (evento)' : base.n); if (w.melee || effWid(it.w) !== it.w) { mag = '∞'; } else { mag = it.mag; res = '/ ' + it.res; } }
  else if (it) { const c = consPorId(it.id); nm = c.e + ' ' + c.n; mag = 'x' + it.n; }
  setT('ammo-mag', String(mag)); setT('ammo-res', res); if (MOBILE) setT('tb-ammo', mag === '∞' || mag === '🏗️' ? '' : String(mag)); setT('ammo-name', nm); setS('ammo-name', 'color', it && it.k === 'w' ? RAREZAS[ARMAS[it.w].r].c : it ? RAREZAS[(consPorId(it.id) || {}).r || 0].c : '#fff');
  const sig = me.sel + '|' + me.inv.map(x => x ? (x.k === 'w' ? x.w + ':' + x.mag : x.id + ':' + x.n) : '-').join(',');
  if (HC.hot !== sig) { HC.hot = sig; $('hotbar').innerHTML = me.inv.map((x, i) => { let ic = '', cls = '', sub = ''; if (x && x.k === 'w') { const w = ARMAS[x.w]; ic = iconImg('w', x.w); cls = 'r' + w.r; sub = w.melee ? '' : x.mag; } else if (x) { const c = consPorId(x.id); ic = iconImg('c', x.id); cls = 'r' + c.r; sub = '×' + x.n; } return '<div class="slot ' + cls + (i === me.sel ? ' sel' : '') + '" data-s="' + i + '"><span class="k">' + (i + 1) + '</span><span class="ic">' + ic + '</span><span class="sub">' + esc(sub) + '</span></div>'; }).join(''); }
  // progreso (recarga / consumible)
  let pg = 0, pgt = ''; if (me.reloadT > 0) { pg = 1 - me.reloadT / me.reloadMax; pgt = 'Recargando'; } else if (me.useT > 0) { pg = 1 - me.useT / me.useMax; pgt = 'Usando ' + (consPorId(me.useId) || {}).n; }
  setC('prog', 'on', pg > 0); if (pg > 0) { setS('prog-fill', 'width', (pg * 100).toFixed(0) + '%'); setT('prog-txt', pgt); }
  // ronda
  setT('ph-name', round.ph === 'warmup' ? 'CALENTAMIENTO' : round.ph === 'live' ? 'EN JUEGO' : 'FIN DE RONDA'); setT('ph-time', fmt(round.end - t));
  const st = stormNow(), el = PH_DUR.live - (round.end - t), shrinking = round.ph === 'live' && ((el > 60 && el < 100) || el > 125);
  setT('stormwarn', me.inStorm && me.alive ? '⚠️ ¡ESTÁS EN LA TORMENTA! Ve al círculo' : shrinking ? '🌀 La tormenta se está cerrando' : (round.ph === 'live' && el > 45 && el < 60) ? '🌀 La tormenta empieza en ' + Math.ceil(60 - el) + ' s' : '');
  setS('stormov', 'opacity', me.inStorm && me.alive ? '0.45' : '0'); void st;
  const adm = adminRole(); setT('admhint', adm === 'owner' ? '👑 P: panel de admin' : adm === 'winner' ? '👑 Eres ADMIN ' + Math.ceil(round.au - t) + ' s · P' : adm === 'practice' ? '🎛️ P: panel (práctica)' : '');
  // marcador mini
  if ((evT -= rdt) <= 0) {
    evT = 0.25; const L = scoreList(), myR = L.findIndex(x => x.me) + 1;
    setH('lead', L.slice(0, 3).map((x, i) => '<div class="' + (x.me ? 'me' : '') + '">' + ['🥇', '🥈', '🥉'][i] + ' ' + esc(x.n) + (x.bot ? ' 🤖' : '') + ' <b>' + esc(x.k) + '</b></div>').join('') + (myR > 3 ? '<div class="me">#' + myR + ' ' + esc(user.name) + ' <b>' + me.kills + '</b></div>' : '') + '<div class="rm">Sala ' + esc(ROOM || '—') + ' · ' + L.length + ' jugadores' + (isHost ? ' · anfitrión' : '') + (netOK ? '' : ' · sin conexión') + '</div>');
    setH('evlist', [...EVA.entries()].filter(([, e]) => e.end > t).map(([id, e]) => { const d = EVENTOS[id], tot = e.end - e.t0, p = clamp((e.end - t) / tot, 0, 1); return '<div class="ev"><span>' + d.e + ' ' + esc(d.n) + '</span><i style="width:' + (p * 100).toFixed(0) + '%"></i></div>'; }).join(''));
    // aviso de interacción
    let pr = ''; if (me.alive && !me.build) { const p = me.body.p; let best = null, bd = 2.6; for (const l of LOOT.values()) { if (l.k === 'a') continue; const d = Math.hypot(l.p.x - p.x, l.p.z - p.z); if (d < bd && Math.abs(l.p.y - p.y) < 2.2) { bd = d; best = l; } }
      const key = MOBILE ? '✋' : 'E'; if (best) { if (best.k === 'w') { const w = ARMAS[best.w]; pr = key + ': Recoger <b style="color:' + RAREZAS[w.r].c + '">' + esc(w.n) + '</b> · ' + RAREZAS[w.r].n + ' · ' + catName(w.cat) + (w.d ? '<br><small>' + esc(w.d) + '</small>' : ''); } else { const c = consPorId(best.c); pr = key + ': Recoger ' + c.e + ' <b>' + esc(c.n) + '</b> <small>' + esc(c.d) + '</small>'; } }
      else if (CHEST.some(c => !c.open && c.p.distanceTo(p) < 2.8)) pr = key + ': Abrir cofre 🎁'; else if (mbox && !mbox.opened && mbox.p.distanceTo(p) < 2.8) pr = key + ': Abrir la CAJA MISTERIOSA ❓'; }
    setH('prompt', pr); setC('prompt', 'on', !!pr);
  }
  // espectador
  setC('spect', 'on', !me.alive && started); if (!me.alive) { const kw = me.killer; setH('spect', '💀 Te eliminó <b>' + esc(nameOf(kw)) + '</b><br><small>' + (round.ph === 'end' ? 'Fin de la ronda' : 'Reapareces cayendo del cielo en ' + Math.max(0, Math.ceil(me.deadT)) + ' s') + '</small>'); }
  // mira
  const w = it && it.k === 'w' ? wdef(it.w) : null; let gap = 6; if (w && !w.melee) { const spr = lerp(w.spr, w.ads, me.ads) + me.bloom; gap = 5 + spr * (innerHeight / 2) / Math.tan(camera.fov * Math.PI / 360); }
  const gs = Math.min(60, gap).toFixed(0) + 'px'; if (HC.gap !== gs) { HC.gap = gs; $('cross').style.setProperty('--g', gs); } setC('cross', 'hide', !me.alive || tpCam || (w && me.ads > 0.92 && (w.zoom || 60) <= 32));
  setC('cross', 'melee', !!(w && w.melee) || me.build);
  setC('buildbar', 'on', me.build); if (me.build) setH('buildbar', BTYPES.map((b, i) => '<span class="' + (i === me.bty ? 'on' : '') + '">' + BNAMES[b] + '</span>').join('') + '<small>Q / rueda: cambiar · B: salir</small>');
  // pantalla roja y dirección del daño
  hitFlash = Math.max(0, hitFlash - rdt * 1.6); setS('vig', 'opacity', Math.min(0.85, hitFlash * 0.7 + (me.alive && me.hp < 35 ? (35 - me.hp) / 35 * 0.45 : 0)).toFixed(2));
  dmgDirT -= rdt; setS('dmgdir', 'opacity', dmgDirT > 0 ? Math.min(1, dmgDirT).toFixed(2) : '0'); if (dmgDirT > 0 && dmgDirA != null) { const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw), dx = Math.sin(dmgDirA), dz = Math.cos(dmgDirA); $('dmgdir').style.transform = 'translate(-50%,-50%) rotate(' + Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz) + 'rad)'; }
  setC('prot', 'on', me.alive && me.prot > 0); if (me.prot > 0) setT('prot', me.prot > 50 ? '🪂 Cayendo: invulnerable · ESPACIO abre el planeador' : '🛡️ Protección de aparición');
  if ((mmT -= rdt) <= 0) { mmT = 0.1; drawMinimap(); }
  updateDN(rdt);
  if ($('board').classList.contains('on')) renderBoard();
  if (uiOpen === 'admin' && (adminRefresh -= rdt) <= 0) { adminRefresh = 0.5; renderAdminActive(); }
}
$('hotbar').addEventListener('pointerdown', e => { const s = e.target.closest('.slot'); if (s) { e.preventDefault(); selectSlot(Number(s.dataset.s)); } });
function showBoard(v) { $('board').classList.toggle('on', v); if (v) renderBoard(); }
function renderBoard() {
  const L = scoreList(); setH('board-body', '<table><tr><th>#</th><th>Jugador</th><th>Elim.</th><th>Muertes</th></tr>' + L.map((x, i) => { const a = ACT.get(x.id), own = x.me ? user.own : a && a.own; return '<tr class="' + (x.me ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + (own ? '👑 ' : '') + esc(x.n) + (x.bot ? ' 🤖' : '') + (round.ad === x.id && nowS() < round.au ? ' <span class="tagadm">ADMIN</span>' : '') + '</td><td>' + esc(x.k) + '</td><td>' + esc(x.d) + '</td></tr>'; }).join('') + '</table><p>Sala ' + esc(ROOM || '—') + ' · Ronda ' + esc(round.n + 1) + ' · Los bots rellenan hasta 6 combatientes.</p>');
}
// ── panel de admin ──
let adminRefresh = 0;
function toggleAdmin(v) {
  const want = v == null ? uiOpen !== 'admin' : v;
  if (want) { const role = adminRole(); if (!role) { toast('👑 El panel es solo para el administrador, el ganador de la ronda anterior (60 s) o si juegas solo con bots.', 3500); return; } uiOpen = 'admin'; if (document.exitPointerLock) document.exitPointerLock(); renderAdmin(role); $('admin').classList.add('on'); }
  else { $('admin').classList.remove('on'); if (uiOpen === 'admin') uiOpen = null; }
}
function renderAdmin(role) {
  setH('adm-role', role === 'owner' ? 'Administrador' : role === 'winner' ? 'Ganador de la ronda · ' + Math.ceil(round.au - nowS()) + ' s' : 'Modo práctica (solo con bots)');
  $('adm-glob-l').classList.toggle('hide', role !== 'owner');
  const sel = $('adm-tg'), prev = sel.value; const opts = [['rand', '🎲 Al azar'], [PID, '🙋 Yo (' + user.name + ')']].concat([...ACT.values()].map(a => [a.id, (a.isBot ? '🤖 ' : '👤 ') + a.name]));
  sel.innerHTML = opts.map(([v, n]) => '<option value="' + esc(v) + '">' + esc(n) + '</option>').join(''); if (opts.some(o => o[0] === prev)) sel.value = prev;
  $('adm-grid').innerHTML = Object.entries(EVENTOS).filter(([k]) => k !== 'susto' || role === 'owner').map(([k, d]) => '<button data-ev="' + k + '" title="' + esc(d.d) + '"><span>' + d.e + '</span>' + esc(d.n) + (d.tg ? ' 🎯' : '') + '</button>').join('');
  $('adm-grid').querySelectorAll('[data-ev]').forEach(b => b.onclick = () => {
    const r = adminRole(); if (!r) { toggleAdmin(false); toast('Se acabó tu tiempo de admin 👑'); return; }
    if (r !== 'owner' && nowS() < adminCD) { toast('Espera ' + Math.ceil(adminCD - nowS()) + ' s para el siguiente evento'); return; } if (r !== 'owner') adminCD = nowS() + 5;
    fireEvent(b.dataset.ev, { by: user.name + (r === 'owner' ? ' 👑' : r === 'winner' ? ' (ganador)' : ''), tg: $('adm-tg').value, mult: Number($('adm-mult').value) || 1 }, r === 'owner' && $('adm-glob').checked);
  });
  renderAdminActive();
}
function renderAdminActive() {
  const t = nowS(), act = [...EVA.entries()].filter(([, e]) => e.end > t);
  $('adm-active').innerHTML = act.length ? act.map(([id, e]) => '<span class="chip">' + EVENTOS[id].e + ' ' + esc(EVENTOS[id].n) + ' · ' + Math.ceil(e.end - t) + ' s <button data-off="' + id + '">✕</button></span>').join('') : '<span class="muted">Ningún evento activo.</span>';
  $('adm-active').querySelectorAll('[data-off]').forEach(b => b.onclick = () => { const r = adminRole(); if (!r) return; stopEvent(b.dataset.off); send({ t: 'evoff', e: b.dataset.off }, r === 'owner' && $('adm-glob').checked); renderAdminActive(); });
}
$('adm-x').onclick = () => toggleAdmin(false);
// ── chat ──
function openChat() { if (!started) return; uiOpen = 'chat'; $('chatbox').classList.add('on'); if (document.exitPointerLock) document.exitPointerLock(); setTimeout(() => $('chatin').focus(), 20); }
function closeChat() { $('chatbox').classList.remove('on'); $('chatin').blur(); if (uiOpen === 'chat') uiOpen = null; }
$('chatin').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const m = $('chatin').value.trim().slice(0, 120); $('chatin').value = ''; if (m) { chatAdd(user.name, m, user.own); send({ t: 'chat', n: user.name, m, o: user.own ? 1 : 0 }); } closeChat(); } else if (e.key === 'Escape') closeChat(); });
function chatAdd(n, m, own) { const el = document.createElement('div'); el.innerHTML = '<b' + (own ? ' class="own"' : '') + '>' + (own ? '👑 ' : '') + esc(n) + ':</b> ' + esc(m); const L = $('chatlog'); L.appendChild(el); while (L.children.length > 7) L.firstChild.remove(); setTimeout(() => el.classList.add('old'), 9000); }
// ── pausa ──
function setPause(v) {
  if (!started) return; if (v) { if (uiOpen === 'admin') toggleAdmin(false); uiOpen = 'pause'; $('pause').classList.add('on'); if (document.exitPointerLock && locked) document.exitPointerLock(); }
  else { $('pause').classList.remove('on'); if (uiOpen === 'pause') uiOpen = null; if (!MOBILE && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } } }
}
$('p-res').onclick = () => setPause(false);
// calidad gráfica: en el vestíbulo se aplica al instante, en partida al volver a entrar
$('lb-q').value = QUALITY; $('p-q').value = QUALITY;
$('lb-q').onchange = e => { LS.set('rv_quality', e.target.value); const u = new URL(location.href); u.searchParams.delete('q'); location.replace(u.toString()); };
$('p-q').onchange = e => { LS.set('rv_quality', e.target.value); $('p-qn').textContent = 'se aplica al volver a entrar'; };
$('p-sens').value = sens; $('p-sens').oninput = e => { sens = Number(e.target.value); LS.set('rv_sens', sens); };
$('p-vol').value = AC.vol; $('p-vol').oninput = e => { AC.vol = Number(e.target.value); LS.set('rv_vol', AC.vol); if (AC.master) AC.master.gain.value = AC.vol; };
function exitGame() { try { if (IN_FRAME) { window.parent.postMessage({ t: 'm3d_exit' }, location.origin === 'null' ? '*' : location.origin); return; } } catch (e) { } location.href = 'mundo3d.html'; }
$('p-exit').onclick = exitGame; $('lb-exit').onclick = exitGame;
$('p-arm').onclick = () => openArmory(); $('lb-armory').onclick = () => openArmory();
$('p-help').onclick = () => $('help').classList.add('on'); $('lb-help').onclick = () => $('help').classList.add('on'); $('help-x').onclick = () => $('help').classList.remove('on');
// ── arsenal ──
let armF = -1;
function openArmory() { $('armory').classList.add('on'); renderArmory(); }
$('arm-x').onclick = () => $('armory').classList.remove('on');
$('arm-q').oninput = renderArmory;
function renderArmory() {
  $('arm-chips').innerHTML = '<button data-r="-1" class="' + (armF === -1 ? 'on' : '') + '">Todas (' + N_ARMAS + ')</button>' + RAREZAS.map((R, i) => '<button data-r="' + i + '" class="' + (armF === i ? 'on' : '') + '" style="--rc:' + R.c + '">' + R.n + '</button>').join('');
  $('arm-chips').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { armF = Number(b.dataset.r); renderArmory(); });
  const q = $('arm-q').value.trim().toLowerCase();
  const L = ARMAS.filter(w => (armF < 0 || w.r === armF) && (!q || (w.n + ' ' + catName(w.cat) + ' ' + (w.d || '')).toLowerCase().includes(q))).sort((a, b) => b.r - a.r || a.cat.localeCompare(b.cat));
  $('arm-list').innerHTML = L.map(w => '<div class="arm r' + w.r + '"><span class="ae">' + iconImg('w', w.i, 'big') + '</span><div><b style="color:' + RAREZAS[w.r].c + '">' + esc(w.n) + '</b> <small>' + RAREZAS[w.r].n + ' · ' + catName(w.cat) + '</small><br><small>Daño ' + w.dmg + (w.pel > 1 ? '×' + w.pel : '') + ' · ' + (w.melee ? 'cuerpo a cuerpo' : 'cargador ' + w.mag) + ' · DPS ~' + w.dps + (w.exp ? ' · explosiva' : '') + (w.bnc ? ' · rebota' : '') + '</small>' + (w.d ? '<br><i>' + esc(w.d) + '</i>' : '') + '</div></div>').join('') || '<p class="muted">Nada con ese nombre.</p>';
  $('arm-count').textContent = L.length + ' armas';
}
// ── resultados ──
function showResults() {
  const L = scoreList(), win = round.wn, iWon = round.wi === PID;
  const coins = Math.min(60, roundCoins + (iWon ? 15 : 0) + 3);
  setH('res-t', win ? (iWon ? '🏆 ¡GANASTE LA RONDA!' : '🏆 Ganó ' + esc(win)) : 'Fin de la ronda');
  setH('res-sub', win ? '👑 ' + esc(win) + ' será el ADMIN durante el primer minuto de la próxima ronda' : 'Nadie eliminó a nadie... ¿en serio?');
  setH('res-tab', '<tr><th>#</th><th>Jugador</th><th>Elim.</th><th>Muertes</th></tr>' + L.slice(0, 10).map((x, i) => '<tr class="' + (x.me ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + esc(x.n) + (x.bot ? ' 🤖' : '') + '</td><td>' + esc(x.k) + '</td><td>' + esc(x.d) + '</td></tr>').join(''));
  setH('res-coins', IN_FRAME ? '+' + coins + ' 🪙 para tu cuenta YEFREE' : 'Entra desde el Mundo 3D de YEFREE para ganar monedas');
  const cred = ['Dirigido por ' + (win || 'nadie'), 'Producido por ' + (round.an || 'el Director Caótico'), 'Guion: un pollo de goma', 'Efectos especiales: ' + N_ARMAS + ' armas ridículas', 'Ningún pato fue lastimado en esta ronda'];
  setH('res-credits', cred.map(c => '<div>' + esc(c) + '</div>').join(''));
  $('results').classList.add('on'); play('credits', { vol: 0.75, music: true, noslow: true }); if (iWon) play('challenge', { vol: 0.8 });
  if (IN_FRAME && coins > 0) { try { window.parent.postMessage({ t: 'm3d_reward', n: coins, src: 'rivals' }, location.origin === 'null' ? '*' : location.origin); } catch (e) { } }
  if (document.exitPointerLock && locked) document.exitPointerLock();
}
function hideResults() { $('results').classList.remove('on'); }

// ═══════════════════════ VESTÍBULO / ENTRAR ═══════════════════════
// las salas de grupo (empiezan con «g») no se muestran ni se eligen solas
const GRUPO = SALA_GRUPO && 'g' + SALA_GRUPO;
function lobbyRooms() {
  const t = nowS(), rooms = [...SCAN.entries()].filter(([r]) => GRUPO ? r === GRUPO : r[0] !== 'g').map(([r, m]) => ({ r, list: [...m.values()].filter(x => t - x.t < 4) })).filter(x => x.list.length);
  const n = rooms.reduce((a, r) => a + r.list.length, 0);
  if (GRUPO) { $('lb-friend').classList.add('hide'); $('lb-rooms').innerHTML = '👥 <b>Sala de tu grupo</b>: ' + (rooms.length ? 'ya están ' + rooms[0].list.map(x => esc(x.n)).join(', ') : netOK ? 'todavía no entra nadie. Toca JUGAR y los demás llegan a la misma.' : 'conectando…'); return; }
  $('lb-rooms').innerHTML = rooms.length ? '🟢 <b>' + n + '</b> jugando ahora en ' + rooms.length + ' sala' + (rooms.length > 1 ? 's' : '') + ': ' + rooms.slice(0, 4).map(r => esc(r.list.map(x => x.n).slice(0, 4).join(', ')) + (r.list.length > 4 ? '…' : '')).join(' · ') : (netOK ? '⚪ No hay nadie ahora: crearás una sala nueva con bots.' : (window.mqtt ? 'Conectando…' : '⚠️ Sin conexión: jugarás solo contra bots.'));
}
setInterval(() => { if (!started) lobbyRooms(); }, 1000);
let hostGrace = 0;
function joinGame() {
  if (started) return; audioInit(); const t = nowS(), friend = $('lb-friend').value.trim().toLowerCase();
  const rooms = [...SCAN.entries()].map(([r, m]) => ({ r, list: [...m.values()].filter(x => t - x.t < 4) })).filter(x => x.list.length);
  let pick = null;
  if (GRUPO) { const f = rooms.find(r => r.r === GRUPO); if (f && f.list.length >= 12) { toast('La sala de tu grupo está llena (12)'); return; } pick = GRUPO; }
  else if (friend) { const f = rooms.find(r => r.list.some(x => x.n.toLowerCase() === friend) || r.list.some(x => x.n.toLowerCase().includes(friend))); if (f && f.list.length < 12) pick = f.r; else if (f) toast('La sala de ' + friend + ' está llena (12)'); else toast('No encontré a "' + friend + '" jugando ahora · te pongo en otra sala', 3000); }
  if (!pick) { const open = rooms.filter(r => r.r[0] !== 'g' && r.list.length < 10).sort((a, b) => b.list.length - a.list.length); if (open[0]) pick = open[0].r; }
  const existing = !!pick && (!GRUPO || rooms.some(r => r.r === GRUPO)); ROOM = pick || ('a' + (1000 + Math.floor(Math.random() * 9000)));
  if (mq && netOK) subRoom();
  started = true; $('lobby').classList.add('hide'); $('hud').classList.remove('hide'); document.body.classList.add('playing');
  joinedAt = nowS();
  if (existing) { isHost = false; hostGrace = nowS() + 2.5; hostId = null; round.n = -1; respawnMe(); }
  else { isHost = true; hostGrace = 0; round.n = 0; round.ph = 'none'; round.end = nowS() + PH_DUR.warmup; setPhase('warmup', true); round.end = nowS() + PH_DUR.warmup; }
  play('intro', { vol: 0.35, music: true, noslow: true });
  if (!MOBILE && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
  toast(MOBILE ? 'Joystick para moverte · arrastra a la derecha para mirar' : 'Clic para capturar el ratón · Esc: menú · P: panel admin', 3500);
}
// el robot de YEFREE se carga antes de dejar entrar (si tarda demasiado, se juega con los muñecos de respaldo)
let robotGate = true; const lbPlay = $('lb-play'); lbPlay.textContent = 'CARGANDO ROBOTS…'; lbPlay.classList.add('wait');
function openGate() { if (!robotGate) return; robotGate = false; lbPlay.textContent = 'JUGAR'; lbPlay.classList.remove('wait'); }
function swapAvatars() {
  for (const a of ACT.values()) { const o = a.av; if (!o || o.robot) continue; const n = makeAvatar(a.name, a.col, a.isBot); n.root.position.copy(o.root.position); n.root.rotation.y = o.root.rotation.y; n.root.visible = o.root.visible; n.scale = o.scale; n.hs = o.hs; avDispose(o); a.av = n; }
  if (meAv && !meAv.robot) { avDispose(meAv); meAv = null; } vmKey = '';
}
cargarRobot('robot.glb?v=' + VERSION, 'robot-lite.glb?v=' + VERSION).then(ok => { if (ok) swapAvatars(); openGate(); });
setTimeout(openGate, 9000);
lbPlay.onclick = () => { if (!robotGate) joinGame(); };
$('lb-friend').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !robotGate) joinGame(); });
$('lb-ver').textContent = 'v' + VERSION + ' · ' + N_ARMAS + ' armas · ' + Object.keys(EVENTOS).length + ' eventos';
if (qs.get('friend')) $('lb-friend').value = qs.get('friend');

// ═══════════════════════ BUCLE PRINCIPAL ═══════════════════════
let last = performance.now(), errOnce = false, hostT = 0;
function frame() {
  requestAnimationFrame(frame); const now = performance.now(), rdt = Math.min(0.1, (now - last) / 1000); last = now; frameT += rdt;
  try {
    if (started) {
      const dt = rdt * TS;
      tickEvents(rdt); updateMe(dt); if (me.alive) autoPickAmmo();
      updateActors(dt); updateBots(dt); updateProjectiles(dt); updateGas(dt); updateMeteors(dt); updateLoot(dt); updateChests(rdt); M.tickBuilds(rdt);
      updateFXM(dt); PSpark.update(dt); PBits.update(dt); PPuff.update(dt);
      hostT -= rdt; if (hostT <= 0) { hostT = 0.5; computeHost(); manageBots(); }
      hostRound(); director(); updateStorm();
      if (!me.alive) { me.deadT -= rdt; if (me.deadT <= 0 && round.ph !== 'end') respawnMe(); }
      netTick(rdt); updateCamera(rdt); updateViewmodel(rdt); updateHUD(rdt);
    } else { const t = now / 1000; camera.position.set(Math.cos(t * 0.04) * 92, 34 + Math.sin(t * 0.1) * 4, Math.sin(t * 0.04) * 92); camera.lookAt(0, 6, 0); updateFXM(rdt); }
    const tt = now / 1000; FXU.uT.value = tt; M.update(tt); seaTex.offset.set(tt * 0.004, tt * 0.002); for (const c of CLOUDS) { c.a += c.w * rdt; c.sp.position.x = Math.cos(c.a) * c.r; c.sp.position.z = Math.sin(c.a) * c.r; }
    if (Q.shadow) updateSun(); processIcons(started ? 1 : 3);
  } catch (e) { if (!errOnce) { errOnce = true; console.error('Error en el bucle:', e); } }
  for (const k in tap) tap[k] = k === 'slot' ? -1 : false; mouse.lHit = false;
  if (NORENDER) return; // solo para pruebas automáticas (?norender=1)
  if (window.__rvCam) { const c = window.__rvCam; camera.position.fromArray(c.p); camera.lookAt(c.t[0], c.t[1], c.t[2]); if (c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); } } // solo pruebas
  const showVm = started && vmRoot.visible && me.alive && !window.__rvCam;
  if (composer) { vmScene.visible = showVm; composer.render(); }
  else { renderer.clear(); renderer.render(scene, camera); if (showVm) { renderer.clearDepth(); renderer.render(vmScene, vmCam); } }
}
setupTouch(); netConnect(); lobbyRooms(); requestAnimationFrame(frame);
if (IN_FRAME) { try { window.parent.postMessage({ t: 'm3d_ready' }, location.origin === 'null' ? '*' : location.origin); } catch (e) { } }
window.__rv = { me, ACT, EVA, round, M, PROJ, LOOT, CHEST, ARMAS, EVENTOS, startEvent, stopEvent, fireEvent, joinGame, hurtMe, spawnLoot, takeLoot, setPhase, onKill, scoreList, get isHost() { return isHost; }, get ROOM() { return ROOM; }, get TS() { return TS; }, get started() { return started; }, get tbc() { return tbc; }, get mbox() { return mbox; }, openMystery, adminRole, toggleAdmin, selectSlot, keys, mouse, tap, PID, deathSound, deathHist, ICONS, get camera() { return camera; }, get renderer() { return renderer; } };
