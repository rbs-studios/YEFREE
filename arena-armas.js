// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — catálogo de armas, rarezas, consumibles y modelos
//  17 tipos base × 6 rarezas + armas especiales con nombre propio.
// ═══════════════════════════════════════════════════════════════════════

export const RAREZAS = [
  { n: 'Común', c: '#b9c0ca', hex: 0xb9c0ca, m: 1.00, rl: 1.00, sp: 1.00 },
  { n: 'Poco común', c: '#4fd35a', hex: 0x4fd35a, m: 1.06, rl: 0.95, sp: 0.93 },
  { n: 'Raro', c: '#3aa0ff', hex: 0x3aa0ff, m: 1.12, rl: 0.90, sp: 0.86 },
  { n: 'Épico', c: '#b04dff', hex: 0xb04dff, m: 1.19, rl: 0.85, sp: 0.80 },
  { n: 'Legendario', c: '#ffae2e', hex: 0xffae2e, m: 1.27, rl: 0.80, sp: 0.74 },
  { n: 'Mítico', c: '#ff3d6e', hex: 0xff3d6e, m: 1.36, rl: 0.74, sp: 0.68 }
];

// dmg por bala · rpm disparos/min · mag cargador · rl recarga (s) · spr dispersión de cadera · ads dispersión apuntando
// pel perdigones · spd velocidad proyectil (m/s) · grv gravedad del proyectil · life vida (s) · kb empuje · hd multiplicador cabeza
// zoom fov al apuntar · auto · burst · exp radio de explosión · bnc rebotes · pv tipo de proyectil visible · snd sonido sintetizado
const BASE = {
  pistol: { n: 'Pistola', e: '🔫', dmg: 24, rpm: 380, mag: 14, rl: 1.3, spr: 0.022, ads: 0.008, spd: 330, rng: 90, kb: 1.5, hd: 2, zoom: 58, snd: { t: 'pew', f: 920 } },
  revolver: { n: 'Revólver', e: '🤠', dmg: 50, rpm: 115, mag: 6, rl: 2.1, spr: 0.03, ads: 0.004, spd: 380, rng: 110, kb: 4, hd: 2.2, zoom: 50, snd: { t: 'bang', f: 260 } },
  smg: { n: 'Subfusil', e: '💨', dmg: 15, rpm: 800, mag: 30, rl: 1.9, spr: 0.05, ads: 0.032, spd: 300, rng: 60, kb: 0.8, hd: 1.75, zoom: 62, auto: true, snd: { t: 'pew', f: 1300 } },
  ar: { n: 'Rifle de asalto', e: '🪖', dmg: 30, rpm: 560, mag: 30, rl: 2.2, spr: 0.036, ads: 0.01, spd: 360, rng: 130, kb: 1.2, hd: 1.8, zoom: 48, auto: true, snd: { t: 'bang', f: 520 } },
  burst: { n: 'Rifle de ráfaga', e: '🎯', dmg: 29, rpm: 950, mag: 24, rl: 2.3, spr: 0.03, ads: 0.008, spd: 360, rng: 130, kb: 1.2, hd: 1.9, zoom: 48, burst: 3, bdl: 0.36, snd: { t: 'pew', f: 700 } },
  shotgun: { n: 'Escopeta táctica', e: '💥', dmg: 10, pel: 9, rpm: 120, mag: 8, rl: 4.2, spr: 0.1, ads: 0.075, spd: 260, rng: 30, kb: 2.5, hd: 1.6, zoom: 66, snd: { t: 'bang', f: 160 } },
  pump: { n: 'Escopeta de corredera', e: '🧨', dmg: 12, pel: 10, rpm: 58, mag: 5, rl: 4.6, spr: 0.085, ads: 0.065, spd: 260, rng: 26, kb: 5, hd: 1.8, zoom: 66, snd: { t: 'boom', f: 120 } },
  sniper: { n: 'Francotirador', e: '🔭', dmg: 105, rpm: 34, mag: 1, rl: 2.5, spr: 0.07, ads: 0, spd: 650, grv: 3, rng: 400, kb: 6, hd: 2.5, zoom: 18, snd: { t: 'bang', f: 140 } },
  dmr: { n: 'Rifle de tirador', e: '🎖️', dmg: 46, rpm: 200, mag: 10, rl: 2.4, spr: 0.04, ads: 0.003, spd: 500, rng: 250, kb: 2, hd: 2.1, zoom: 32, snd: { t: 'bang', f: 340 } },
  lmg: { n: 'Ametralladora ligera', e: '🔩', dmg: 24, rpm: 700, mag: 80, rl: 4.2, spr: 0.06, ads: 0.03, spd: 340, rng: 120, kb: 1, hd: 1.6, zoom: 52, auto: true, snd: { t: 'bang', f: 420 } },
  minigun: { n: 'Minigun', e: '🌀', dmg: 15, rpm: 1350, mag: 150, rl: 5, spr: 0.075, ads: 0.06, spd: 330, rng: 90, kb: 0.8, hd: 1.5, zoom: 62, auto: true, spin: 0.55, snd: { t: 'pew', f: 1600 } },
  rocket: { n: 'Lanzacohetes', e: '🚀', dmg: 95, rpm: 42, mag: 1, rl: 2.8, spr: 0.01, ads: 0.004, spd: 46, rng: 200, kb: 16, hd: 1, zoom: 52, exp: 5, pv: 'rocket', life: 5, snd: { t: 'boom', f: 90 } },
  grenade: { n: 'Lanzagranadas', e: '💣', dmg: 72, rpm: 80, mag: 6, rl: 3.1, spr: 0.015, ads: 0.008, spd: 30, grv: 20, rng: 80, kb: 12, hd: 1, zoom: 56, exp: 4.5, bnc: 2, pv: 'grenade', life: 2.2, fuse: true, snd: { t: 'pop', f: 200 } },
  crossbow: { n: 'Ballesta', e: '🏹', dmg: 72, rpm: 60, mag: 1, rl: 1.4, spr: 0.012, ads: 0.002, spd: 120, grv: 6, rng: 200, kb: 3, hd: 2.2, zoom: 36, pv: 'arrow', snd: { t: 'thwack', f: 300 } },
  rail: { n: 'Cañón de riel', e: '⚡', dmg: 88, rpm: 48, mag: 4, rl: 2.6, spr: 0.004, ads: 0, spd: 2400, rng: 400, kb: 5, hd: 2, zoom: 30, pierce: true, pv: 'beam', snd: { t: 'laser', f: 600 } },
  flame: { n: 'Lanzallamas', e: '🔥', dmg: 5, rpm: 1500, mag: 100, rl: 3.6, spr: 0.16, ads: 0.13, spd: 24, rng: 11, kb: 0.4, hd: 1, zoom: 64, auto: true, pv: 'flame', life: 0.45, sp: 'fire', snd: { t: 'spray', f: 300 } },
  melee: { n: 'Cuchillo', e: '🔪', dmg: 38, rpm: 150, mag: 0, rl: 0, spr: 0, ads: 0, spd: 0, rng: 2.8, kb: 3, hd: 1.5, zoom: 70, melee: true, snd: { t: 'thwack', f: 500 } }
};
export const CATEGORIAS = Object.keys(BASE);
const CAT_NAMES = Object.fromEntries(CATEGORIAS.map(k => [k, BASE[k].n]));
export const catName = k => CAT_NAMES[k] || k;

// paletas por categoría (cuerpo / detalle)
const PAL = {
  pistol: [0x3a3f4a, 0x22252c], revolver: [0x6b4a2b, 0x9aa3ad], smg: [0x2e3440, 0x4c566a], ar: [0x3b4a3a, 0x1f2a20], burst: [0x2f3b52, 0x16202e],
  shotgun: [0x4a3022, 0x2a2a2a], pump: [0x5a3a25, 0x262626], sniper: [0x2d3b2d, 0x111611], dmr: [0x3f3a2e, 0x1c1a14], lmg: [0x3a3a32, 0x1a1a14],
  minigun: [0x4a4f57, 0x24272c], rocket: [0x4b5b3a, 0x2a321f], grenade: [0x3b4652, 0x1e252c], crossbow: [0x6b4a2b, 0x2a2016], rail: [0x23324a, 0x0c1424],
  flame: [0x8a2e1e, 0x2a2a2a], melee: [0x9aa3ad, 0x3a2a1c]
};

// ───── armas especiales con nombre propio (todas son variantes jugables con su propio efecto) ─────
// sk = "skin" del modelo 3D · sp = efecto especial al impactar · pv = proyectil visible · a/b = colores
const ESPECIALES = [
  ['Pistola de Agua Turbo', 'pistol', 2, { dmg: 6, kb: 9, sp: 'water', pv: 'water', spd: 60, grv: 9, sk: 'water', a: 0x22c3ff, b: 0xff8a1f, snd: { t: 'spray', f: 900 }, d: 'Casi no hace daño, pero empuja muchísimo.' }],
  ['Escopeta Chancla', 'pump', 3, { kb: 16, sk: 'chancla', a: 0xff5ab4, b: 0xffffff, snd: { t: 'bonk', f: 300 }, d: 'El poder de mamá en tus manos. Empuje brutal.' }],
  ['Rifle Baguette', 'dmr', 3, { sk: 'baguette', a: 0xd9a35a, b: 0x8a5a24, pv: 'bread', snd: { t: 'pop', f: 500 }, d: 'Dispara pancitos. Huele delicioso.' }],
  ['Lanza-Pollos', 'rocket', 4, { sk: 'chicken', pv: 'chicken', sp: 'confetti', a: 0xffe14d, b: 0xff7a1f, snd: { t: 'honk', f: 520 }, d: 'Cohetes con forma de pollo de goma. Hacen "¡CUAC!" al explotar.' }],
  ['Sartén Legendaria', 'melee', 4, { dmg: 55, kb: 10, sp: 'boing', sk: 'pan', a: 0x2a2a2a, b: 0x8a5a24, snd: { t: 'bonk', f: 220 }, d: '¡BONK! Manda a volar a quien golpees.' }],
  ['Pez Espada', 'melee', 3, { dmg: 46, rng: 3.6, sk: 'fish', a: 0x5ab4ff, b: 0xe0f4ff, snd: { t: 'squeak', f: 700 }, d: 'Un pez. Con espada. Más alcance que un cuchillo.' }],
  ['Desatascador Táctico', 'melee', 2, { dmg: 30, sp: 'pull', sk: 'plunger', a: 0xd2232a, b: 0x8a5a24, snd: { t: 'pop', f: 260 }, d: 'Atrae al enemigo hacia ti. ¡Plop!' }],
  ['Bazuca de Confeti', 'rocket', 3, { dmg: 60, sp: 'confetti', a: 0xff3df0, b: 0x3dc7ff, snd: { t: 'pop', f: 380 }, d: 'Explota en una lluvia de confeti (y dolor).' }],
  ['Minigun de Burbujas', 'minigun', 3, { dmg: 9, spd: 28, grv: -1, bnc: 3, pv: 'bubble', life: 2.2, sk: 'water', a: 0x9ae8ff, b: 0xff78c8, snd: { t: 'pop', f: 1400 }, d: 'Burbujas lentas que rebotan por todas partes.' }],
  ['Francotirador Fideo', 'sniper', 4, { sk: 'noodle', a: 0xf5d76e, b: 0xc0392b, snd: { t: 'boing', f: 300 }, d: 'Un spaghetti al dente de largo alcance.' }],
  ['Ballesta de Zanahoria', 'crossbow', 2, { pv: 'carrot', a: 0xff8a1f, b: 0x3ea33a, snd: { t: 'thwack', f: 420 }, d: 'Dispara zanahorias. Buenas para la vista.' }],
  ['Lanzallamas de Salsa Picante', 'flame', 4, { dmg: 7, a: 0xd2232a, b: 0x3ea33a, d: 'Salsa picante a presión. Quema un buen rato.' }],
  ['Rifle del Pato', 'ar', 3, { sk: 'duck', a: 0xffe14d, b: 0xff7a1f, snd: { t: 'quack', f: 500 }, d: 'Cada disparo es un "cuac".' }],
  ['Subfusil Arcoíris', 'smg', 3, { sp: 'confetti', a: 0xff3df0, b: 0x3dff8a, snd: { t: 'pew', f: 1700 }, d: 'Tiros de colores. Muy festivo.' }],
  ['Revólver Vaquero Espacial', 'revolver', 4, { pv: 'beam', a: 0x8a5cff, b: 0x3dfff0, snd: { t: 'laser', f: 900 }, d: 'Yeehaw intergaláctico.' }],
  ['Láser Gatito', 'rail', 4, { sk: 'cat', a: 0xff9ad5, b: 0xffffff, snd: { t: 'meow', f: 700 }, d: 'Miau. Atraviesa a varios enemigos.' }],
  ['Cañón de Pedos', 'grenade', 3, { dmg: 40, sp: 'fart', pv: 'fartball', a: 0x7aa33a, b: 0x4a3a22, snd: { t: 'fart', f: 90 }, d: 'Deja una nube verde que hace daño un rato. Huele fatal.' }],
  ['Escopeta Boing', 'shotgun', 3, { dmg: 7, sp: 'boing', kb: 4, a: 0x3dff8a, b: 0xff3df0, snd: { t: 'boing', f: 200 }, d: 'Lanza a tus enemigos hacia el cielo.' }],
  ['Congelador 3000', 'smg', 4, { dmg: 11, sp: 'freeze', pv: 'snow', a: 0xbfefff, b: 0x3aa0ff, snd: { t: 'laser', f: 1500 }, d: 'Congela por un momento a quien toques.' }],
  ['Encogedor', 'pistol', 4, { dmg: 14, sp: 'tiny', pv: 'beam', a: 0x8a5cff, b: 0xffe14d, snd: { t: 'laser', f: 1800 }, d: 'Achica al enemigo unos segundos.' }],
  ['Martillo Hinchable', 'melee', 3, { dmg: 22, kb: 14, sp: 'boing', sk: 'squeakhammer', a: 0xff3d3d, b: 0xffe14d, snd: { t: 'squeak', f: 500 }, d: '¡Piiip! Poco daño, mucho vuelo.' }],
  ['Guante de Boxeo con Resorte', 'melee', 4, { dmg: 40, kb: 22, rng: 3.4, sk: 'glove', a: 0xd2232a, b: 0xffffff, snd: { t: 'bonk', f: 160 }, d: 'El clásico de los dibujos animados.' }],
  ['Bumerán', 'crossbow', 3, { dmg: 48, sp: 'boomerang', pv: 'boomerang', spd: 34, grv: 0, life: 2.4, sk: 'boomerang', a: 0xd98a3a, b: 0x8a3a1a, snd: { t: 'thwack', f: 260 }, d: 'Va y vuelve. Cuidado con tu propia cara.' }],
  ['Pistola Sanadora', 'pistol', 2, { dmg: 0, sp: 'heal', a: 0xff78c8, b: 0xffffff, snd: { t: 'pop', f: 1100 }, d: 'Cura a quien le disparas. Sí, también a tus enemigos.' }],
  ['Rifle Vampiro', 'ar', 4, { sp: 'lifesteal', a: 0x5a0a1a, b: 0xd2232a, snd: { t: 'bang', f: 380 }, d: 'Te devuelve vida con cada impacto.' }],
  ['Imán Gigante', 'shotgun', 3, { dmg: 8, sp: 'pull', a: 0xd2232a, b: 0xb9c0ca, snd: { t: 'laser', f: 200 }, d: 'Atrae a los enemigos hacia ti.' }],
  ['Lanzador de Sandías', 'grenade', 3, { dmg: 80, pv: 'melon', a: 0x3ea33a, b: 0xff4d6a, snd: { t: 'pop', f: 160 }, d: 'Sandías explosivas. Jugosas.' }],
  ['Rifle de Rebote', 'ar', 3, { bnc: 2, pv: 'ball', a: 0x3dc7ff, b: 0xffe14d, d: 'Las balas rebotan en las paredes.' }],
  ['Misil Teledirigido del Abuelo', 'rocket', 4, { spd: 26, sp: 'homing', life: 7, a: 0x8a7a6a, b: 0xd9c9a9, d: 'Lento pero persigue al enemigo más cercano.' }],
  ['Divisor Triple', 'dmr', 4, { sp: 'split', pv: 'ball', a: 0x3dff8a, b: 0x1a3a2a, d: 'Cada bala se divide en tres.' }],
  ['Pistola de Pegamento', 'pistol', 2, { dmg: 12, sp: 'slow', pv: 'goo', spd: 70, grv: 8, a: 0xffe14d, b: 0xff8a1f, snd: { t: 'pop', f: 300 }, d: 'Deja lentos a los enemigos.' }],
  ['Escopeta de Palomitas', 'shotgun', 2, { pv: 'popcorn', sp: 'confetti', a: 0xd2232a, b: 0xfff6d5, snd: { t: 'pop', f: 900 }, d: 'Palomitas a quemarropa.' }],
  ['Ballesta Cupido', 'crossbow', 4, { sp: 'pull', pv: 'heart', a: 0xff78c8, b: 0xffffff, d: '¡Flechazo! Trae al enemigo hacia ti.' }],
  ['Bate de Béisbol Cósmico', 'melee', 4, { dmg: 50, kb: 18, sk: 'bat', a: 0x2a1a5a, b: 0x9ae8ff, snd: { t: 'bonk', f: 260 }, d: '¡Jonrón fuera de la arena!' }],
  ['Katana de Plátano', 'melee', 3, { dmg: 34, rpm: 240, sk: 'banana', a: 0xffe14d, b: 0x6b4a2b, snd: { t: 'thwack', f: 700 }, d: 'Rapidísima y potasio incluido.' }],
  ['Ametralladora de Gomitas', 'lmg', 3, { bnc: 1, pv: 'ball', a: 0xff3df0, b: 0x3dff8a, snd: { t: 'pop', f: 800 }, d: 'Gomitas de colores a toda velocidad.' }],
  ['Cañón de Nieve', 'shotgun', 4, { sp: 'freeze', pv: 'snow', a: 0xffffff, b: 0x3aa0ff, d: 'Perdigones de nieve que congelan.' }],
  ['Rayo Disco', 'rail', 3, { sp: 'confetti', a: 0xff3df0, b: 0xffe14d, d: 'Rayo láser con fiesta incluida.' }],
  ['Fuegos Artificiales', 'rocket', 4, { sp: 'confetti', bnc: 1, a: 0x3dc7ff, b: 0xff3d3d, d: 'Rebota una vez y estalla en colores.' }],
  ['Pistola de Burbujas', 'pistol', 1, { dmg: 10, bnc: 3, spd: 26, grv: -1, life: 2.2, pv: 'bubble', sp: 'slow', sk: 'water', a: 0x9ae8ff, b: 0xff78c8, snd: { t: 'pop', f: 1300 }, d: 'Burbujas lentas que ralentizan.' }],
  ['Revólver Dorado', 'revolver', 5, { dmg: 78, sk: 'gold', a: 0xffcc33, b: 0xfff2b3, d: 'Brilla tanto como el daño que hace.' }],
  ['Rifle "El Admin"', 'ar', 5, { dmg: 40, sp: 'confetti', sk: 'gold', a: 0x111111, b: 0xffcc33, d: 'El arma personal del administrador.' }],
  ['Escopeta del Abuelo', 'pump', 4, { dmg: 15, kb: 8, a: 0x6b4a2b, b: 0x8a7a6a, d: '"En mis tiempos las escopetas pegaban así."' }],
  ['Francotirador Pepinillo', 'sniper', 3, { sk: 'pickle', pv: 'ball', a: 0x5a8a2a, b: 0x9ac83a, d: 'Pepinillo de precisión.' }],
  ['Minigun Turbo Spaghetti', 'minigun', 4, { pv: 'noodle', a: 0xf5d76e, b: 0xc0392b, d: 'Una lluvia de fideos.' }],
  ['Sniper Bola de Nieve', 'sniper', 4, { sp: 'freeze', pv: 'snow', a: 0xffffff, b: 0x9ae8ff, d: 'Un tiro, un muñeco de nieve.' }],
  ['Granadas Saltarinas', 'grenade', 4, { bnc: 5, a: 0xff3df0, b: 0xffe14d, snd: { t: 'boing', f: 300 }, d: 'Rebotan cinco veces antes de explotar.' }],
  ['Tostadora Lanzapanes', 'smg', 3, { pv: 'bread', sk: 'toaster', a: 0xc0c6cc, b: 0xd9a35a, snd: { t: 'pop', f: 650 }, d: 'Tostadas a 800 por minuto.' }],
  ['Pistola de Pinball', 'pistol', 3, { bnc: 4, pv: 'ball', a: 0xc0c6cc, b: 0xff3d3d, snd: { t: 'boing', f: 900 }, d: 'Las balas rebotan como en el pinball.' }],
  ['Escoba Mágica', 'melee', 3, { dmg: 36, rng: 3.4, sk: 'broom', a: 0x8a5a24, b: 0xd9a35a, d: 'Barre a los enemigos fuera del mapa.' }],
  ['Taco de Billar', 'melee', 2, { dmg: 32, rng: 3.8, kb: 8, sk: 'cue', a: 0x6b4a2b, b: 0x3aa0ff, d: 'Bola ocho, a la tronera.' }],
  ['Paraguas de Combate', 'melee', 3, { dmg: 34, sk: 'umbrella', a: 0xd2232a, b: 0x222222, d: 'Por si llueven balas.' }],
  ['Láser de Discoteca', 'smg', 4, { pv: 'beam', sp: 'confetti', a: 0xff3df0, b: 0x3dfff0, snd: { t: 'laser', f: 1100 }, d: 'Pew pew con luces de colores.' }],
  ['Cañón de Calcetines', 'lmg', 3, { pv: 'sock', a: 0xffffff, b: 0xd2232a, snd: { t: 'pop', f: 420 }, d: 'Calcetines sucios a toda velocidad. Asqueroso.' }],
  ['Rifle Tsunami', 'ar', 4, { dmg: 8, kb: 7, sp: 'water', pv: 'water', spd: 70, grv: 8, sk: 'water', a: 0x22c3ff, b: 0xffe14d, snd: { t: 'spray', f: 600 }, d: 'Un muro de agua que empuja.' }],
  ['Granizo', 'minigun', 4, { sp: 'freeze', pv: 'snow', a: 0xbfefff, b: 0x3aa0ff, d: 'Granizo que congela.' }],
  ['Lanzadardos de Sueño', 'dmr', 3, { sp: 'slow', pv: 'arrow', a: 0x8a5cff, b: 0xffffff, d: 'Los enemigos quedan atontados y lentos.' }],
  ['Escopeta Kaboom', 'shotgun', 4, { dmg: 9, exp: 1.6, a: 0x2a2a2a, b: 0xff3d3d, d: 'Cada perdigón explota un poquito.' }],
  ['Pistola de Juguete', 'pistol', 0, { dmg: 1, sp: 'confetti', sk: 'toy', a: 0xffe14d, b: 0xff8a1f, snd: { t: 'honk', f: 700 }, d: 'Totalmente inofensiva. Hace "¡MOC!"' }],
  ['Martillo del Ban', 'melee', 5, { dmg: 90, kb: 24, rng: 4, rpm: 70, sp: 'boing', sk: 'banhammer', a: 0x2a2a2a, b: 0xff3d3d, snd: { t: 'boom', f: 80 }, d: '¡BANEADO! El arma más temida del servidor.' }],
  ['Guitarra Eléctrica', 'melee', 4, { dmg: 44, kb: 12, sk: 'guitar', a: 0xd2232a, b: 0x111111, snd: { t: 'chord', f: 220 }, d: 'Un solo de guitarra en la cara del enemigo.' }],
  ['Trompeta de Guerra', 'shotgun', 3, { dmg: 6, kb: 14, sk: 'trumpet', a: 0xffcc33, b: 0xfff2b3, snd: { t: 'honk', f: 260 }, d: '¡PRRRRR! Empuja con la fuerza del jazz.' }],
  ['Pistola de Gelatina', 'pistol', 2, { bnc: 2, sp: 'slow', pv: 'goo', a: 0x3dff8a, b: 0xff3df0, snd: { t: 'boing', f: 600 }, d: 'Gelatina rebotona y pegajosa.' }],
  ['Cañón de Riel Dorado', 'rail', 5, { dmg: 120, sk: 'gold', a: 0xffcc33, b: 0xffffff, d: 'Atraviesa todo a su paso.' }],
  ['Subfusil del Caos', 'smg', 5, { dmg: 20, sp: 'confetti', bnc: 1, a: 0xff3d6e, b: 0x111111, d: 'Mítico. Rebota y hace fiesta.' }]
];

// ───── generación del catálogo ─────
function mkWeapon(base, catKey, r, over) {
  const R = RAREZAS[r], o = over || {};
  const w = Object.assign({}, base, o);
  w.cat = catKey; w.r = r;
  const bumpDmg = o.dmg == null; // las especiales con daño fijo no escalan
  w.dmg = Math.round((o.dmg != null ? o.dmg : base.dmg) * (bumpDmg ? R.m : 1) * 10) / 10;
  w.rl = Math.round((o.rl != null ? o.rl : base.rl) * R.rl * 100) / 100;
  w.spr = (o.spr != null ? o.spr : base.spr) * R.sp; w.ads = (o.ads != null ? o.ads : base.ads) * R.sp;
  w.pel = w.pel || 1; w.grv = w.grv || 0; w.life = w.life || (w.melee ? 0 : Math.min(3, (w.rng || 100) / Math.max(1, w.spd) + 0.08));
  if (w.pv === 'beam' && w.spd < 900) w.spd = 1400;
  w.a = o.a != null ? o.a : PAL[catKey][0]; w.b = o.b != null ? o.b : PAL[catKey][1];
  w.snd = o.snd || base.snd;
  return w;
}
export const ARMAS = [];
for (const k of CATEGORIAS) for (let r = 0; r < 6; r++) {
  const w = mkWeapon(BASE[k], k, r, null);
  const fem = /^(Pistola|Escopeta|Ametralladora|Minigun|Ballesta)/.test(BASE[k].n);
  w.n = BASE[k].n + ' ' + (fem ? ['común', 'poco común', 'rara', 'épica', 'legendaria', 'mítica'] : ['común', 'poco común', 'raro', 'épico', 'legendario', 'mítico'])[r]; w.base = true; w.d = '';
  if (k === 'melee') { w.n = ['Cuchillo oxidado', 'Cuchillo de cocina', 'Machete', 'Hacha de bombero', 'Espada pirata', 'Katana mítica'][r]; w.sk = ['knife', 'knife', 'machete', 'axe', 'sword', 'sword'][r]; }
  ARMAS.push(w);
}
for (const [n, cat, r, o] of ESPECIALES) { const w = mkWeapon(BASE[cat], cat, r, o); w.n = n; w.d = o.d || ''; w.esp = true; ARMAS.push(w); }
ARMAS.forEach((w, i) => { w.i = i; w.dps = w.melee ? Math.round(w.dmg * w.rpm / 60) : Math.round(w.dmg * w.pel * Math.min(w.rpm, w.burst ? w.rpm : w.rpm) / 60); });
export const N_ARMAS = ARMAS.length;
export const armaPorNombre = n => ARMAS.find(w => w.n === n);
// armas "de sistema" usadas por eventos y el inicio
export const ARMA_INICIAL = ARMAS.findIndex(w => w.cat === 'pistol' && w.r === 0 && w.base);
export const PICO = ARMAS.findIndex(w => w.cat === 'melee' && w.r === 0 && w.base);
export const PISTOLA_JUGUETE = ARMAS.findIndex(w => w.n === 'Pistola de Juguete');

// sorteo de botín ponderado por rareza (bonus sube la probabilidad de lo raro)
const PESOS = [38, 28, 18, 10, 5, 1.2];
export function sortearArma(rand, bonus) {
  const b = bonus || 0, ws = PESOS.map((p, i) => p * Math.pow(1 + b, i)), tot = ws.reduce((a, c) => a + c, 0);
  let x = rand() * tot, r = 0; for (; r < 5; r++) { if (x < ws[r]) break; x -= ws[r]; }
  const pool = ARMAS.filter(w => w.r === r && w.i !== PISTOLA_JUGUETE);
  return pool[Math.floor(rand() * pool.length)].i;
}

// ───── consumibles (ocupan casillas, se apilan) ─────
export const CONSUMIBLES = [
  { id: 'venda', n: 'Vendas', e: '🩹', r: 0, use: 2.0, hp: 15, maxHp: 75, st: 15, d: '+15 de vida (hasta 75).' },
  { id: 'hamburguesa', n: 'Hamburguesa', e: '🍔', r: 2, use: 2.4, hp: 50, st: 3, snd: 'nom', d: '+50 de vida. ¡Ñam!' },
  { id: 'miniescudo', n: 'Mini escudo', e: '🧃', r: 1, use: 1.4, sh: 25, maxSh: 50, st: 6, snd: 'drink', d: '+25 de escudo (hasta 50).' },
  { id: 'escudo', n: 'Poción de escudo', e: '🧪', r: 2, use: 3.0, sh: 50, st: 3, snd: 'drink', d: '+50 de escudo.' },
  { id: 'gloglo', n: 'Jarra Gloglo', e: '🏺', r: 4, use: 5.0, hp: 100, sh: 100, st: 1, snd: 'drink', d: 'Vida y escudo al máximo.' },
  { id: 'granada', n: 'Granada', e: '💣', r: 1, throw: 'granada', st: 6, d: 'Lánzala y explota a los 2 s.' },
  { id: 'granpedo', n: 'Granada de pedo', e: '💨', r: 2, throw: 'pedo', st: 4, d: 'Una nube verde que hace daño.' },
  { id: 'boing', n: 'Granada impulsora', e: '🟢', r: 3, throw: 'boing', st: 3, d: 'Lanza por los aires a todos los que toque (a ti también).' },
  { id: 'fuerte', n: 'Fuerte instantáneo', e: '🏰', r: 4, throw: 'fuerte', st: 2, d: 'Te construye una torre alrededor al instante.' }
];
export const consPorId = id => CONSUMIBLES.find(c => c.id === id);
export function sortearConsumible(rand) {
  const ws = [22, 9, 18, 10, 2, 14, 7, 5, 3], tot = ws.reduce((a, c) => a + c, 0); let x = rand() * tot;
  for (let i = 0; i < ws.length; i++) { if (x < ws[i]) return CONSUMIBLES[i].id; x -= ws[i]; } return 'venda';
}

// ═══════════════════════ modelos 3D procedurales ═══════════════════════
const MATC = new Map();
function mat(THREE, c, emi) {
  const k = c + '|' + (emi || 0); if (MATC.has(k)) return MATC.get(k);
  const m = new THREE.MeshLambertMaterial({ color: c, emissive: emi ? c : 0x000000, emissiveIntensity: emi || 0 }); MATC.set(k, m); return m;
}
const GEO = new Map();
function boxG(THREE, w, h, d) { const k = 'b' + w + ',' + h + ',' + d; if (!GEO.has(k)) GEO.set(k, new THREE.BoxGeometry(w, h, d)); return GEO.get(k); }
function cylG(THREE, r1, r2, h, s) { const k = 'c' + r1 + ',' + r2 + ',' + h + ',' + (s || 10); if (!GEO.has(k)) GEO.set(k, new THREE.CylinderGeometry(r1, r2, h, s || 10)); return GEO.get(k); }
function sphG(THREE, r, s) { const k = 's' + r + ',' + (s || 10); if (!GEO.has(k)) GEO.set(k, new THREE.SphereGeometry(r, s || 10, Math.max(6, (s || 10) - 2))); return GEO.get(k); }

const CACHE = new Map();
export function modeloArma(THREE, wi) {
  if (CACHE.has(wi)) { const c = CACHE.get(wi).clone(); c.userData = Object.assign({}, CACHE.get(wi).userData); return c; }
  const w = ARMAS[wi], g = new THREE.Group(), A = w.a, B = w.b, R = RAREZAS[w.r];
  const B_ = (sx, sy, sz, c, x, y, z, rx, emi) => { const m = new THREE.Mesh(boxG(THREE, sx, sy, sz), mat(THREE, c, emi)); m.position.set(x, y, z); if (rx) m.rotation.x = rx; g.add(m); return m; };
  const C_ = (r1, r2, h, c, x, y, z, axis, emi, seg) => { const m = new THREE.Mesh(cylG(THREE, r1, r2, h, seg), mat(THREE, c, emi)); m.position.set(x, y, z); if (axis === 'z') m.rotation.x = Math.PI / 2; else if (axis === 'x') m.rotation.z = Math.PI / 2; g.add(m); return m; };
  const S_ = (r, c, x, y, z, sx, sy, sz, emi) => { const m = new THREE.Mesh(sphG(THREE, r), mat(THREE, c, emi)); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); g.add(m); return m; };
  let len = 0.5, my = 0.05;
  const sk = w.sk || '';
  if (w.melee) {
    len = 0.9; my = 0;
    if (sk === 'pan') { C_(0.02, 0.02, 0.36, B, 0, 0, -0.16, 'z'); const d = C_(0.17, 0.15, 0.04, A, 0, 0, -0.48); d.rotation.x = Math.PI / 2; }
    else if (sk === 'fish') { S_(0.12, A, 0, 0, -0.45, 0.7, 0.9, 2.6); C_(0.004, 0.012, 0.5, B, 0, 0.02, -0.95, 'z'); B_(0.02, 0.18, 0.12, A, 0, 0, -0.08); S_(0.025, 0x111111, 0.07, 0.04, -0.68); }
    else if (sk === 'plunger') { C_(0.018, 0.018, 0.7, B, 0, 0, -0.3, 'z'); const c = C_(0.1, 0.06, 0.12, A, 0, 0, -0.7, 'z'); c.rotation.x = -Math.PI / 2; }
    else if (sk === 'squeakhammer') { C_(0.02, 0.02, 0.6, B, 0, 0, -0.25, 'z'); C_(0.11, 0.11, 0.3, A, 0, 0, -0.6, 'x'); }
    else if (sk === 'glove') { C_(0.015, 0.015, 0.4, 0x999999, 0, 0, -0.2, 'z'); S_(0.13, A, 0, 0, -0.5, 1, 0.9, 1.2); B_(0.12, 0.08, 0.1, B, 0, -0.02, -0.36); }
    else if (sk === 'bat') { C_(0.065, 0.022, 0.85, A, 0, 0, -0.38, 'z', 0.3); }
    else if (sk === 'banana') { for (let i = 0; i < 6; i++) { const s = B_(0.05, 0.05, 0.16, A, 0, Math.sin(i * 0.35) * 0.12, -0.1 - i * 0.14); s.rotation.x = -i * 0.12; } }
    else if (sk === 'broom') { C_(0.016, 0.016, 0.9, A, 0, 0, -0.35, 'z'); const b = C_(0.04, 0.13, 0.3, B, 0, 0, -0.9, 'z'); b.rotation.x = -Math.PI / 2; }
    else if (sk === 'cue') { C_(0.012, 0.022, 1.2, A, 0, 0, -0.5, 'z'); C_(0.013, 0.013, 0.03, B, 0, 0, -1.1, 'z'); }
    else if (sk === 'umbrella') { C_(0.014, 0.014, 0.8, B, 0, 0, -0.35, 'z'); const c = C_(0.03, 0.16, 0.5, A, 0, 0, -0.55, 'z'); c.rotation.x = -Math.PI / 2; }
    else if (sk === 'banhammer') { C_(0.03, 0.03, 0.9, 0x6b4a2b, 0, 0, -0.38, 'z'); B_(0.5, 0.26, 0.26, A, 0, 0, -0.85); B_(0.52, 0.06, 0.28, B, 0, 0, -0.85, 0, 0.6); }
    else if (sk === 'guitar') { B_(0.05, 0.05, 0.5, 0x3a2a1c, 0, 0, -0.2); S_(0.16, A, 0, 0, -0.6, 1, 0.35, 1.25); B_(0.04, 0.08, 0.09, B, 0, 0, 0.06); }
    else if (sk === 'axe') { C_(0.022, 0.022, 0.7, 0x6b4a2b, 0, 0, -0.3, 'z'); B_(0.03, 0.22, 0.14, 0xd2232a, 0, 0.08, -0.62); }
    else if (sk === 'machete') { B_(0.03, 0.09, 0.14, 0x2a2a2a, 0, 0, -0.02); B_(0.01, 0.08, 0.6, 0xb9c0ca, 0, 0.01, -0.38); }
    else if (sk === 'sword') { B_(0.03, 0.04, 0.16, B, 0, 0, 0); B_(0.16, 0.03, 0.03, 0xffcc33, 0, 0, -0.09); B_(0.012, 0.06, 0.8, w.r >= 5 ? 0xff3d6e : 0xd8dde3, 0, 0, -0.5, 0, w.r >= 5 ? 0.5 : 0); }
    else { B_(0.03, 0.05, 0.12, 0x2a2016, 0, 0, 0); B_(0.01, 0.05, 0.28, 0xc8ced6, 0, 0.005, -0.2); }
  } else if (sk === 'baguette' || sk === 'noodle' || sk === 'pickle') {
    len = 0.95; C_(sk === 'noodle' ? 0.02 : 0.055, sk === 'noodle' ? 0.02 : 0.05, 0.95, A, 0, 0.05, -0.4, 'z');
    B_(0.05, 0.12, 0.06, B, 0, -0.04, 0.02); if (sk === 'baguette') for (let i = 0; i < 4; i++) B_(0.07, 0.012, 0.04, 0xf0d29a, 0, 0.1, -0.1 - i * 0.2);
  } else if (sk === 'chicken') {
    len = 0.7; S_(0.17, A, 0, 0.05, -0.25, 0.9, 0.9, 1.6); S_(0.09, A, 0, 0.2, -0.55); B_(0.05, 0.03, 0.08, B, 0, 0.19, -0.66); B_(0.04, 0.12, 0.06, 0x6b4a2b, 0, -0.1, 0.0);
  } else if (sk === 'duck') {
    len = 0.75; B_(0.07, 0.1, 0.55, A, 0, 0.05, -0.25); S_(0.07, A, 0, 0.12, -0.55); B_(0.05, 0.02, 0.08, B, 0, 0.1, -0.64); B_(0.05, 0.13, 0.06, B, 0, -0.05, 0.02);
  } else if (sk === 'cat') {
    len = 0.75; B_(0.1, 0.12, 0.6, A, 0, 0.05, -0.25); C_(0.04, 0.04, 0.25, B, 0, 0.05, -0.65, 'z', 0.6);
    const e1 = C_(0, 0.04, 0.07, A, -0.035, 0.14, -0.1); e1.rotation.z = 0.2; const e2 = C_(0, 0.04, 0.07, A, 0.035, 0.14, -0.1); e2.rotation.z = -0.2; B_(0.05, 0.12, 0.06, A, 0, -0.06, 0.03);
  } else if (sk === 'toaster') {
    len = 0.45; B_(0.16, 0.16, 0.3, A, 0, 0.05, -0.15); B_(0.03, 0.03, 0.18, B, -0.035, 0.14, -0.15); B_(0.03, 0.03, 0.18, B, 0.035, 0.14, -0.15); B_(0.05, 0.12, 0.06, 0x2a2a2a, 0, -0.06, 0.02);
  } else if (sk === 'trumpet') {
    len = 0.7; C_(0.02, 0.02, 0.5, A, 0, 0.05, -0.25, 'z', 0.2); const c = C_(0.03, 0.13, 0.2, A, 0, 0.05, -0.6, 'z', 0.2); c.rotation.x = -Math.PI / 2; B_(0.04, 0.08, 0.04, B, 0, 0.11, -0.2);
  } else if (sk === 'boomerang') {
    len = 0.3; const b1 = B_(0.3, 0.025, 0.07, A, -0.08, 0.04, -0.15); b1.rotation.y = 0.6; const b2 = B_(0.3, 0.025, 0.07, A, 0.08, 0.04, -0.15); b2.rotation.y = -0.6;
  } else {
    // ── modelos base por categoría ──
    const c = w.cat, gold = sk === 'gold', toy = sk === 'toy', water = sk === 'water';
    const Am = gold ? 0xffcc33 : A, Bm = gold ? 0xfff2b3 : B;
    const grip = (z) => { const m = B_(0.05, 0.13, 0.065, Bm, 0, -0.06, z || 0.02); m.rotation.x = 0.25; };
    if (c === 'pistol' || c === 'revolver') {
      len = c === 'revolver' ? 0.42 : 0.32; B_(0.06, 0.08, len, Am, 0, 0.04, -len / 2 + 0.05); grip(0.02);
      if (c === 'revolver') C_(0.045, 0.045, 0.08, Bm, 0, 0.03, -0.06, 'z', 0, 8);
      if (water || toy) { B_(0.07, 0.09, 0.1, Bm, 0, 0.12, -0.05); C_(0.015, 0.015, 0.05, toy ? 0xff8a1f : Bm, 0, 0.04, -len, 'z'); }
    } else if (c === 'smg') { len = 0.48; B_(0.07, 0.1, 0.42, Am, 0, 0.05, -0.16); B_(0.045, 0.16, 0.06, Bm, 0, -0.06, -0.12); grip(0.04); C_(0.018, 0.018, 0.1, Bm, 0, 0.06, -0.4, 'z'); }
    else if (c === 'ar' || c === 'burst' || c === 'dmr') {
      len = 0.82; B_(0.07, 0.11, 0.5, Am, 0, 0.05, -0.2); C_(0.02, 0.02, 0.34, Bm, 0, 0.06, -0.6, 'z'); B_(0.06, 0.1, 0.22, Am, 0, 0.03, 0.15); const m = B_(0.05, 0.16, 0.07, Bm, 0, -0.07, -0.15); m.rotation.x = -0.25; grip(0.03);
      if (w.r >= 3 || c === 'dmr') C_(0.025, 0.025, 0.2, 0x111111, 0, 0.14, -0.15, 'z');
      if (water) B_(0.08, 0.12, 0.16, Bm, 0, 0.16, -0.05);
    } else if (c === 'shotgun' || c === 'pump') {
      len = 0.86; C_(0.035, 0.035, 0.6, Bm, 0, 0.07, -0.42, 'z'); B_(0.08, 0.1, 0.3, Am, 0, 0.04, -0.05); B_(0.06, 0.09, 0.26, Am, 0, 0.02, 0.2); B_(0.07, 0.06, 0.16, Am, 0, 0.02, -0.42); grip(0.06);
      if (sk === 'chancla') { B_(0.14, 0.03, 0.3, Am, 0, 0.13, -0.2, 0, 0.2); B_(0.02, 0.06, 0.02, 0xffffff, 0, 0.16, -0.25); }
    } else if (c === 'sniper') { len = 1.15; B_(0.07, 0.1, 0.6, Am, 0, 0.04, -0.15); C_(0.02, 0.02, 0.55, Bm, 0, 0.06, -0.72, 'z'); C_(0.035, 0.035, 0.32, 0x111111, 0, 0.15, -0.12, 'z'); B_(0.06, 0.12, 0.26, Am, 0, 0.0, 0.25); grip(0.05); }
    else if (c === 'lmg') { len = 0.95; B_(0.1, 0.13, 0.6, Am, 0, 0.05, -0.2); C_(0.03, 0.03, 0.45, Bm, 0, 0.06, -0.7, 'z'); B_(0.14, 0.14, 0.16, Bm, 0.05, -0.06, -0.15); B_(0.07, 0.11, 0.24, Am, 0, 0.03, 0.18); grip(0.06); }
    else if (c === 'minigun') { len = 0.85; B_(0.16, 0.16, 0.32, Am, 0, 0.0, 0.05); const sp = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const b = new THREE.Mesh(cylG(THREE, 0.018, 0.018, 0.6, 6), mat(THREE, Bm)); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.4); sp.add(b); } sp.name = 'spin'; g.add(sp); B_(0.06, 0.14, 0.08, Bm, 0, -0.12, 0.1); my = 0; }
    else if (c === 'rocket') { len = 0.95; C_(0.085, 0.085, 0.95, Am, 0, 0.08, -0.25, 'z'); C_(0.1, 0.085, 0.1, Bm, 0, 0.08, -0.72, 'z'); B_(0.04, 0.06, 0.08, Bm, 0, 0.19, -0.2); grip(0.0); my = 0.08; }
    else if (c === 'grenade') { len = 0.6; C_(0.05, 0.05, 0.4, Bm, 0, 0.07, -0.35, 'z'); C_(0.09, 0.09, 0.12, Am, 0, 0.05, -0.08, 'z', 0, 8); B_(0.06, 0.08, 0.2, Am, 0, 0.02, 0.15); grip(0.04); my = 0.07; }
    else if (c === 'crossbow') { len = 0.65; B_(0.06, 0.07, 0.6, Am, 0, 0.04, -0.2); B_(0.6, 0.03, 0.04, Bm, 0, 0.06, -0.48); grip(0.06); }
    else if (c === 'rail') { len = 0.95; B_(0.09, 0.12, 0.55, Am, 0, 0.05, -0.15); for (let i = 0; i < 3; i++) C_(0.05, 0.05, 0.05, Bm, 0, 0.05, -0.5 - i * 0.12, 'z', 0.8); C_(0.022, 0.022, 0.4, Am, 0, 0.05, -0.7, 'z'); grip(0.05); }
    else if (c === 'flame') { len = 0.75; B_(0.08, 0.1, 0.45, Am, 0, 0.04, -0.2); C_(0.07, 0.07, 0.22, Bm, 0, -0.06, -0.1, 'z'); C_(0.03, 0.05, 0.2, 0x2a2a2a, 0, 0.05, -0.52, 'z'); grip(0.05); }
    // franja brillante de la rareza
    if (w.r >= 2 && !toy) B_(0.075, 0.016, Math.min(0.3, len * 0.4), R.hex, 0, 0.1 + (c === 'minigun' ? 0.02 : 0), -len * 0.25, 0, 0.7);
  }
  g.userData.muzzle = [0, my, -len - 0.02];
  g.userData.len = len;
  CACHE.set(wi, g);
  const out = g.clone(); out.userData = Object.assign({}, g.userData); return out;
}

// modelo de un consumible (para el piso y la mano)
export function modeloConsumible(THREE, id) {
  const g = new THREE.Group(); const c = consPorId(id) || CONSUMIBLES[0];
  const col = { venda: 0xf5f0e0, hamburguesa: 0xd9a35a, miniescudo: 0x3aa0ff, escudo: 0x3aa0ff, gloglo: 0x2266ff, granada: 0x3b6b3a, granpedo: 0x7aa33a, boing: 0x3dff8a, fuerte: 0x8a5a24 }[c.id] || 0xffffff;
  if (c.id === 'hamburguesa') { g.add(new THREE.Mesh(cylG(THREE, 0.12, 0.13, 0.06, 12), mat(THREE, 0xd9a35a))); const m = new THREE.Mesh(cylG(THREE, 0.13, 0.13, 0.04, 12), mat(THREE, 0x5a3218)); m.position.y = 0.05; g.add(m); const t = new THREE.Mesh(sphG(THREE, 0.13, 12), mat(THREE, 0xd9a35a)); t.scale.y = 0.55; t.position.y = 0.1; g.add(t); }
  else if (c.throw) { const s = new THREE.Mesh(sphG(THREE, 0.1, 10), mat(THREE, col, c.id === 'boing' ? 0.5 : 0)); g.add(s); const p = new THREE.Mesh(cylG(THREE, 0.02, 0.02, 0.06, 6), mat(THREE, 0x888888)); p.position.y = 0.11; g.add(p); }
  else { const b = new THREE.Mesh(cylG(THREE, 0.07, 0.08, 0.22, 10), mat(THREE, col, 0.35)); g.add(b); const t = new THREE.Mesh(cylG(THREE, 0.03, 0.03, 0.05, 8), mat(THREE, 0xeeeeee)); t.position.y = 0.13; g.add(t); }
  return g;
}
