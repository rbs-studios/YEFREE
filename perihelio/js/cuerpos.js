// Perihelio · catálogo del sistema solar a escala real y posición de cada cuerpo en el tiempo
// Fuentes: elementos medios de JPL (E. M. Standish) para los planetas, hojas de datos de NASA/JPL para lunas y cuerpos menores, polos y rotaciones de la UAI.
import { V, Q, TAU, RAD, UA, vuelta } from './base.js';

const D = 86400, SIGLO = 36525 * D;
// Época de los elementos: se congelan en la fecha en que empieza el juego y desde ahí son órbitas de Kepler puras.
export const T0 = 851472000; // 25-12-2026 12:00 (segundos desde J2000)
const T = T0 / SIGLO;

// planetas: a, e, i, L, ϖ, Ω en J2000 y su cambio por siglo
const PL = {
  mercurio: [[.38709927, .20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [.00000037, .00001906, -.00594749, 149472.67411175, .16047689, -.12534081]],
  venus: [[.72333566, .00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [.00000390, -.00004107, -.00078890, 58517.81538729, .00268329, -.27769418]],
  tierra: [[1.00000261, .01671123, -.00001531, 100.46457166, 102.93768193, 0], [.00000562, -.00004392, -.01294668, 35999.37244981, .32327364, 0]],
  marte: [[1.52371034, .09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [.00001847, .00007882, -.00813131, 19140.30268499, .44441088, -.29257343]],
  jupiter: [[5.20288700, .04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-.00011607, -.00013253, -.00183714, 3034.74612775, .21252668, .20469106]],
  saturno: [[9.53667594, .05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-.00125060, -.00050991, .00193609, 1222.49362201, -.41897216, -.28867794]],
  urano: [[19.18916464, .04725744, .77263783, 313.23810451, 170.95427630, 74.01692503], [-.00196176, -.00004397, -.00242939, 428.48202785, .40805281, .04240589]],
  neptuno: [[30.06992276, .00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [.00026291, .00005105, .00035372, 218.45945325, -.32241464, -.00508664]],
  pluton: [[39.48211675, .24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684], [-.00031596, .00005170, .00004818, 145.20780515, -.04062942, -.01183482]]
};
const plan = k => { const [a, b] = PL[k], v = a.map((x, i) => x + b[i] * T); return { a: v[0] * UA, e: v[1], i: v[2] * RAD, O: v[5] * RAD, w: (v[4] - v[5]) * RAD, M: vuelta((v[3] - v[4]) * RAD) }; };
// cuerpos menores: a (UA), e, i, Ω, ω (grados) y paso por el perihelio (segundos desde J2000)
const menor = (a, e, i, O, w, tp) => { a *= UA; const n = Math.sqrt(1.32712440018e20 / (a * a * a)); return { a, e, i: i * RAD, O: O * RAD, w: w * RAD, M: vuelta(n * (T0 - tp)) }; };
// lunas: a (km), e, i (grados, sobre el ecuador del planeta), y ángulos de arranque
const luna = (a, e, i, O = 0, w = 0, M = 0) => ({ a: a * 1e3, e, i: i * RAD, O: O * RAD, w: w * RAD, M: M * RAD });
const jd = (a, m, d) => (Date.UTC(a, m - 1, d) - 946728000000) / 1000;

// r = radio (m) · mu = GM · rot = días por vuelta (negativo: al revés) · polo = [ascensión, declinación] · W0 = meridiano en J2000
// v = datos de dibujo: tipo de terreno, albedo, atmósfera, etc.
const C = [
  { id: 'sol', n: 'Sol', tipo: 'estrella', r: 695700e3, mu: 1.32712440018e20, rot: 25.38, polo: [286.13, 63.87], W0: 84.18, color: '#ffd76a', dato: 'La estrella en el centro de todo. Su superficie está a unos 5.500 °C.' },
  { id: 'mercurio', n: 'Mercurio', tipo: 'planeta', p: 'sol', r: 2439.4e3, mu: 2.2031868551e13, orb: plan('mercurio'), rot: 58.6462, polo: [281.0103, 61.4155], W0: 329.5988, color: '#a79c92', dato: 'El planeta más pequeño y el más cercano al Sol. De día llega a 430 °C y de noche baja a −180 °C.' },
  { id: 'venus', n: 'Venus', tipo: 'planeta', p: 'sol', r: 6051.8e3, mu: 3.24858592e14, orb: plan('venus'), rot: -243.0185, polo: [272.76, 67.16], W0: 160.20, color: '#e6c78c', atm: { p0: 9.2e6, T0: 737, H: 15900, alto: 250e3, M: .04345, g: 1.29, Hv: 5600 }, dato: 'Bajo sus nubes de ácido sulfúrico la presión aplasta como a 900 metros bajo el mar.' },
  { id: 'tierra', n: 'Tierra', tipo: 'planeta', p: 'sol', r: 6371.0084e3, mu: 3.986004418e14, orb: plan('tierra'), rot: .99726968, polo: [0, 90], W0: 190.147, color: '#5b9bff', atm: { p0: 101325, T0: 288.15, H: 8500, alto: 140e3, M: .0289644, g: 1.4, estandar: true }, dato: 'Nuestro hogar. Para quedarse en órbita baja hay que ir a unos 7,8 km por segundo.' },
  { id: 'luna', n: 'Luna', tipo: 'luna', p: 'tierra', r: 1737.4e3, mu: 4.9028001e12, color: '#c9c6c0', fija: true, orb: { a: 384399e3, e: .0549, i: 5.145 * RAD, O: vuelta((125.0445479 - 1934.1362891 * T) * RAD), w: vuelta((83.3532465 + 4069.0137287 * T - 125.0445479 + 1934.1362891 * T) * RAD), M: vuelta((134.9633964 + 477198.8675055 * T) * RAD) }, ecl: true, dato: 'Está a 384.400 km. Su gravedad es seis veces menor que la nuestra.' },
  { id: 'marte', n: 'Marte', tipo: 'planeta', p: 'sol', r: 3389.5e3, mu: 4.2828375e13, orb: plan('marte'), rot: 1.02595676, polo: [317.681, 52.887], W0: 176.630, color: '#d9784a', atm: { p0: 636, T0: 214, H: 11100, alto: 125e3, M: .04334, g: 1.29, Hv: 11100 }, dato: 'El planeta rojo tiene el volcán más alto que conocemos: el Monte Olimpo, de unos 22 km.' },
  { id: 'fobos', n: 'Fobos', tipo: 'luna', p: 'marte', r: 11.08e3, forma: [13.0, 11.4, 9.1], mu: 7.087e5, orb: luna(9376, .0151, 1.075, 80, 40, 190), fija: true, color: '#8d8074', dato: 'Da tres vueltas a Marte por día y cada siglo se acerca casi dos metros.' },
  { id: 'deimos', n: 'Deimos', tipo: 'luna', p: 'marte', r: 6.2e3, forma: [7.8, 6.0, 5.1], mu: 9.615e4, orb: luna(23463, .0003, 1.788, 200, 100, 60), fija: true, color: '#a39484', dato: 'Es tan pequeña que un salto fuerte casi alcanza para salir de ella.' },
  { id: 'jupiter', n: 'Júpiter', tipo: 'gaseoso', p: 'sol', r: 69911e3, req: 71492e3, rpo: 66854e3, mu: 1.26686534e17, orb: plan('jupiter'), rot: .41354, polo: [268.0566, 64.4953], W0: 284.95, color: '#d8a77a', atm: { p0: 1e5, T0: 165, H: 27000, alto: 700e3, M: .00222, g: 1.43, gas: true }, dato: 'En él cabrían más de 1.300 Tierras. Su Gran Mancha Roja es una tormenta de siglos.' },
  { id: 'io', n: 'Ío', tipo: 'luna', p: 'jupiter', r: 1821.5e3, mu: 5.9599155e12, orb: luna(421800, .0041, .036, 0, 0, 20), fija: true, color: '#e8d36a', dato: 'El lugar con más volcanes activos del sistema solar.' },
  { id: 'europa', n: 'Europa', tipo: 'luna', p: 'jupiter', r: 1560.8e3, mu: 3.2027121e12, orb: luna(671100, .0094, .466, 40, 70, 140), fija: true, color: '#d9cbb4', dato: 'Bajo su hielo hay un océano con más agua que todos los de la Tierra.' },
  { id: 'ganimedes', n: 'Ganimedes', tipo: 'luna', p: 'jupiter', r: 2631.2e3, mu: 9.8878328e12, orb: luna(1070400, .0013, .177, 90, 10, 250), fija: true, color: '#a89c8c', dato: 'La luna más grande de todas: supera en tamaño a Mercurio.' },
  { id: 'calisto', n: 'Calisto', tipo: 'luna', p: 'jupiter', r: 2410.3e3, mu: 7.1792834e12, orb: luna(1882700, .0074, .192, 150, 60, 330), fija: true, color: '#7d7266', dato: 'Uno de los suelos con más cráteres que se conocen.' },
  { id: 'saturno', n: 'Saturno', tipo: 'gaseoso', p: 'sol', r: 58232e3, req: 60268e3, rpo: 54364e3, mu: 3.79312062e16, orb: plan('saturno'), rot: .44401, polo: [40.589, 83.537], W0: 38.90, color: '#e8d3a2', atm: { p0: 1e5, T0: 134, H: 59500, alto: 1000e3, M: .00207, g: 1.45, gas: true }, anillos: [74.5e6, 140.3e6], dato: 'Sus anillos miden 280.000 km de lado a lado y apenas unos metros de grosor.' },
  { id: 'mimas', n: 'Mimas', tipo: 'luna', p: 'saturno', r: 198.2e3, mu: 2.5035e9, orb: luna(185539, .0196, 1.574, 0, 30, 75), fija: true, color: '#c9c6c2', dato: 'Su cráter Herschel ocupa un tercio de la luna entera.' },
  { id: 'encelado', n: 'Encélado', tipo: 'luna', p: 'saturno', r: 252.1e3, mu: 7.2104e9, orb: luna(238042, .0047, .009, 20, 0, 200), fija: true, color: '#f0f4f8', dato: 'Lanza chorros de agua al espacio desde su polo sur.' },
  { id: 'tetis', n: 'Tetis', tipo: 'luna', p: 'saturno', r: 531.1e3, mu: 4.121e10, orb: luna(294672, .0001, 1.091, 50, 20, 290), fija: true, color: '#d8d5cf', dato: 'Está hecha casi solo de hielo de agua.' },
  { id: 'dione', n: 'Dione', tipo: 'luna', p: 'saturno', r: 561.4e3, mu: 7.3116e10, orb: luna(377415, .0022, .028, 70, 0, 100), fija: true, color: '#c8c4bd', dato: 'Tiene acantilados de hielo de cientos de metros.' },
  { id: 'rea', n: 'Rea', tipo: 'luna', p: 'saturno', r: 763.8e3, mu: 1.5394e11, orb: luna(527068, .0013, .333, 10, 90, 10), fija: true, color: '#c2bdb4', dato: 'La segunda luna más grande de Saturno.' },
  { id: 'titan', n: 'Titán', tipo: 'luna', p: 'saturno', r: 2574.73e3, mu: 8.978137e12, orb: luna(1221870, .0288, .306, 30, 180, 160), fija: true, color: '#e0a24a', atm: { p0: 146700, T0: 93.7, H: 20500, alto: 600e3, M: .02734, g: 1.4, Hv: 40000 }, dato: 'La única luna con una atmósfera espesa. Tiene lagos y lluvia de metano.' },
  { id: 'japeto', n: 'Jápeto', tipo: 'luna', p: 'saturno', r: 734.5e3, mu: 1.2051e11, orb: luna(3560854, .0283, 15.47, 100, 270, 40), fija: true, color: '#9a8c7a', dato: 'Tiene una mitad clara y otra oscura, y una cordillera justo en el ecuador.' },
  { id: 'urano', n: 'Urano', tipo: 'gaseoso', p: 'sol', r: 25362e3, req: 25559e3, rpo: 24973e3, mu: 5.7939513e15, orb: plan('urano'), rot: -.71833, polo: [257.311, -15.175], W0: 203.81, color: '#a8dfe6', atm: { p0: 1e5, T0: 76, H: 27700, alto: 500e3, M: .00264, g: 1.45, gas: true }, anillos: [37.8e6, 51.2e6], dato: 'Gira acostado: sus polos pasan 42 años de día y 42 de noche.' },
  { id: 'miranda', n: 'Miranda', tipo: 'luna', p: 'urano', r: 235.8e3, mu: 4.3e9, orb: luna(129900, .0013, 4.338, 0, 0, 120), fija: true, color: '#a5a3a0', dato: 'Tiene el acantilado más alto conocido: Verona Rupes, de unos 20 km.' },
  { id: 'ariel', n: 'Ariel', tipo: 'luna', p: 'urano', r: 578.9e3, mu: 8.343e10, orb: luna(190900, .0012, .041, 0, 0, 260), fija: true, color: '#b8b3ad', dato: 'La luna más brillante de Urano.' },
  { id: 'umbriel', n: 'Umbriel', tipo: 'luna', p: 'urano', r: 584.7e3, mu: 8.54e10, orb: luna(266000, .0039, .128, 0, 0, 30), fija: true, color: '#7f7d7a', dato: 'La más oscura de las lunas grandes de Urano.' },
  { id: 'titania', n: 'Titania', tipo: 'luna', p: 'urano', r: 788.9e3, mu: 2.269e11, orb: luna(436300, .0011, .079, 0, 0, 310), fija: true, color: '#9d958c', dato: 'La luna más grande de Urano, con cañones enormes.' },
  { id: 'oberon', n: 'Oberón', tipo: 'luna', p: 'urano', r: 761.4e3, mu: 2.053e11, orb: luna(583500, .0014, .068, 0, 0, 80), fija: true, color: '#94897e', dato: 'La más lejana de las lunas grandes de Urano.' },
  { id: 'neptuno', n: 'Neptuno', tipo: 'gaseoso', p: 'sol', r: 24622e3, req: 24764e3, rpo: 24341e3, mu: 6.83509997e15, orb: plan('neptuno'), rot: .67125, polo: [299.36, 43.46], W0: 253.18, color: '#7fb4e6', atm: { p0: 1e5, T0: 72, H: 20000, alto: 450e3, M: .00264, g: 1.45, gas: true }, dato: 'Tiene los vientos más rápidos: hasta 2.000 km/h.' },
  { id: 'triton', n: 'Tritón', tipo: 'luna', p: 'neptuno', r: 1353.4e3, mu: 1.428495e12, orb: luna(354759, .000016, 156.885, 60, 0, 20), fija: true, color: '#d9c9c4', atm: { p0: 1.4, T0: 38, H: 14000, alto: 100e3, M: .028, g: 1.4, Hv: 14000 }, dato: 'Gira al revés que su planeta y tiene géiseres de nitrógeno.' },
  { id: 'pluton', n: 'Plutón', tipo: 'planeta', p: 'sol', r: 1188.3e3, mu: 8.696138e11, orb: plan('pluton'), rot: -6.387230, polo: [132.993, -6.163], W0: 302.695, color: '#d6bfa3', atm: { p0: 1.0, T0: 44, H: 50000, alto: 200e3, M: .028, g: 1.4, Hv: 30000 }, dato: 'Su llanura en forma de corazón es de hielo de nitrógeno.' },
  { id: 'caronte', n: 'Caronte', tipo: 'luna', p: 'pluton', r: 606e3, mu: 1.0588e11, orb: luna(19591, .0002, .08, 0, 0, 0), fija: true, color: '#a49c94', dato: 'Es tan grande que Plutón y Caronte giran uno alrededor del otro.' },
  { id: 'ceres', n: 'Ceres', tipo: 'asteroide', p: 'sol', r: 469.7e3, mu: 6.26284e10, orb: menor(2.76566, .07858, 10.588, 80.260, 73.42, jd(2027, 11, 15)), rot: .3780907, polo: [291.418, 66.764], W0: 170.65, color: '#8b8680', dato: 'El objeto más grande del cinturón de asteroides. Sus puntos brillantes son sales.' },
  { id: 'vesta', n: 'Vesta', tipo: 'asteroide', p: 'sol', r: 262.7e3, forma: [286.3, 278.6, 223.2], mu: 1.728828e10, orb: menor(2.36153, .08991, 7.1440, 103.809, 151.67, jd(2025, 8, 20)), rot: .2225887, polo: [309.031, 42.235], W0: 285.39, color: '#b5ab9d', dato: 'Muchos meteoritos que caen a la Tierra salieron de aquí.' },
  { id: 'eros', n: 'Eros', tipo: 'asteroide', p: 'sol', r: 8.42e3, forma: [17.2, 5.6, 5.6], mu: 4.463e5, orb: menor(1.45815, .22275, 10.828, 304.29, 178.90, jd(2026, 11, 30)), rot: .2195, polo: [11.35, 17.22], W0: 326.07, color: '#a98f76', dato: 'El primer asteroide en el que se posó una sonda, en 2001.' },
  { id: 'bennu', n: 'Bennu', tipo: 'asteroide', p: 'sol', r: 245, forma: [.283, .271, .249], mu: 4.89, orb: menor(1.12639, .20372, 6.0349, 2.0609, 66.223, jd(2026, 10, 12)), rot: .1790042, polo: [85.65, -60.17], W0: 0, color: '#6a6764', dato: 'Un montón de rocas de 490 metros. Una sonda trajo muestras de él en 2023.' },
  { id: 'encke', n: 'Cometa Encke', tipo: 'cometa', p: 'sol', r: 2.4e3, forma: [3.2, 2.2, 2.0], mu: 9.2e2, orb: menor(2.2152, .8483, 11.78, 334.57, 186.54, jd(2027, 2, 10)), rot: .4583, polo: [200, 20], W0: 0, color: '#9fd9d0', dato: 'Vuelve cada 3,3 años, menos que casi cualquier otro cometa brillante.' },
  { id: 'chury', n: 'Cometa 67P', tipo: 'cometa', p: 'sol', r: 1.65e3, forma: [2.4, 1.6, 1.5], mu: 6.66e2, orb: menor(3.4628, .6409, 7.0402, 50.136, 12.799, jd(2028, 4, 9)), rot: .5167, polo: [69.6, 64.0], W0: 0, color: '#8a8f92', dato: 'Con forma de patito de goma. En 2014 se posó en él la sonda Philae.' },
  { id: 'halley', n: 'Cometa Halley', tipo: 'cometa', p: 'sol', r: 5.5e3, forma: [7.6, 4.1, 4.1], mu: 1.47e4, orb: menor(17.834, .96714, 162.26, 58.42, 111.33, jd(1986, 2, 9)), rot: 2.2, polo: [320, 30], W0: 0, color: '#bfe3ff', dato: 'Se ve desde la Tierra cada 76 años. Volverá en 2061.' }
];
export const CUERPOS = C, POR = {}; C.forEach((c, i) => { c.i = i; POR[c.id] = c; c.hijos = []; });
for (const c of CUERPOS) { c.N = ({ sol: 'el ', tierra: 'la ', luna: 'la ' }[c.id] || '') + c.n; if (c.tipo === 'cometa') c.N = 'el ' + c.n.replace('Cometa', 'cometa'); const x = c.N.startsWith('el ') ? c.N.slice(3) : ''; c.dN = x ? 'del ' + x : 'de ' + c.N; c.aN = x ? 'al ' + x : 'a ' + c.N; } // el nombre dentro de una frase: la Luna, del Sol, a Marte

// ascensión y declinación → vector en el marco del juego
const EPS = 23.4392911 * RAD;
export function radec(ra, dec) { const a = ra * RAD, d = dec * RAD, x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d), ye = y * Math.cos(EPS) + z * Math.sin(EPS), ze = -y * Math.sin(EPS) + z * Math.cos(EPS); return [x, ze, -ye]; }

C.forEach(c => {
  c.g = c.mu / (c.r * c.r); if (c.p) { c.padre = POR[c.p]; c.padre.hijos.push(c); }
  if (c.polo) {
    // polo, y cruce del ecuador del cuerpo con el ecuador terrestre (ascensión = α+90°), de donde se mide W
    const z = radec(c.polo[0], c.polo[1]), nodo = radec(c.polo[0] + 90, 0); c.ejeY = V.norma(z); c.ejeX = V.norma(V.sin(nodo, c.ejeY)); c.ejeN = V.cruz(c.ejeX, c.ejeY); // base fija: X, Y(polo), Z = X×Y
    c.giro = TAU / (c.rot * D); c.W = c.W0 * RAD;
    if (c.id === 'tierra') c.W = 190.147 * RAD;
  }
});
C.forEach(c => {
  if (!c.orb) return; const o = c.orb, mu = c.padre.mu + c.mu; o.n = Math.sqrt(mu / (o.a * o.a * o.a)); o.T = TAU / o.n;
  // plano de referencia: eclíptica (planetas y Luna) o ecuador del planeta (demás lunas)
  let X = [1, 0, 0], Y = [0, 1, 0]; if (c.tipo === 'luna' && !c.ecl) { Y = c.padre.ejeY; X = c.padre.ejeX; if (c.p === 'urano') Y = V.por(Y, 1); }
  const Z = V.cruz(X, Y), marco = v => [X[0] * v[0] + Y[0] * v[1] + Z[0] * v[2], X[1] * v[0] + Y[1] * v[1] + Z[1] * v[2], X[2] * v[0] + Y[2] * v[1] + Z[2] * v[2]];
  const cO = Math.cos(o.O), sO = Math.sin(o.O), cw = Math.cos(o.w), sw = Math.sin(o.w), ci = Math.cos(o.i), si = Math.sin(o.i);
  // (xe, ye, ze) → (xe, ze, -ye)
  const P = [cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si], R = [-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si];
  o.P = marco([P[0], P[2], -P[1]]); o.Q = marco([R[0], R[2], -R[1]]); o.h = V.norma(V.cruz(o.P, o.Q)); o.b = o.a * Math.sqrt(1 - o.e * o.e);
  if (c.fija) { c.ejeY = c.id === 'luna' || c.p !== 'neptuno' ? o.h : o.h; c.rot = o.T / D; c.giro = o.n; }
  c.soi = Math.max(o.a * Math.pow(c.mu / c.padre.mu, .4), c.r * 3); if (o.e > .3) c.soi = Math.max(c.soi * (1 - o.e), c.r * 3);
});
POR.sol.soi = 1e15;
// caída directa en miniaturas: orden de más cercano a más lejano por sistema
export function anomaliaE(M, e) { M = vuelta(M); let E = e < .8 ? M : Math.PI; for (let i = 0; i < 40; i++) { const f = E - e * Math.sin(E) - M, d = f / (1 - e * Math.cos(E)); E -= limitaPaso(d); if (Math.abs(d) < 1e-13) break; } return E; }
const limitaPaso = d => d > 1 ? 1 : d < -1 ? -1 : d;
// posición y velocidad respecto del cuerpo padre
export function relativa(c, t) {
  const o = c.orb; if (!o) return { p: [0, 0, 0], v: [0, 0, 0] }; const E = anomaliaE(o.M + o.n * (t - T0), o.e), ce = Math.cos(E), se = Math.sin(E), x = o.a * (ce - o.e), y = o.b * se, k = o.n / (1 - o.e * ce), vx = -o.a * se * k, vy = o.b * ce * k;
  return { p: [o.P[0] * x + o.Q[0] * y, o.P[1] * x + o.Q[1] * y, o.P[2] * x + o.Q[2] * y], v: [o.P[0] * vx + o.Q[0] * vy, o.P[1] * vx + o.Q[1] * vy, o.P[2] * vx + o.Q[2] * vy] };
}
export function posRel(c, t) {
  const o = c.orb; if (!o) return [0, 0, 0]; const E = anomaliaE(o.M + o.n * (t - T0), o.e), x = o.a * (Math.cos(E) - o.e), y = o.b * Math.sin(E); return [o.P[0] * x + o.Q[0] * y, o.P[1] * x + o.Q[1] * y, o.P[2] * x + o.Q[2] * y];
}
// respecto del Sol
export function absoluta(c, t) { const r = { p: [0, 0, 0], v: [0, 0, 0] }; while (c && c.orb) { const q = relativa(c, t); V.agrega(r.p, q.p); V.agrega(r.v, q.v); c = c.padre; } return r; }
export function posAbs(c, t) { const r = [0, 0, 0]; while (c && c.orb) { V.agrega(r, posRel(c, t)); c = c.padre; } return r; }
// orientación: cuaternión que lleva del marco fijo del cuerpo al inercial
export function orientacion(c, t) {
  if (c.fija) { // la cara de siempre mira al planeta: longitud 0 hacia el padre
    const p = posRel(c, t), Y = c.ejeY, X = V.norma(V.sin([-p[0], -p[1], -p[2]], Y)); return Q.base(X, Y, V.cruz(X, Y));
  }
  if (!c.ejeY) return Q.uno(); const w = c.W + c.giro * t, cw = Math.cos(w), sw = Math.sin(w), X0 = c.ejeX, Z0 = c.ejeN; // girar hacia el este: de X hacia -Z
  const X = [X0[0] * cw - Z0[0] * sw, X0[1] * cw - Z0[1] * sw, X0[2] * cw - Z0[2] * sw]; return Q.base(X, c.ejeY, V.cruz(X, c.ejeY));
}
export const velGiro = c => c.ejeY ? V.por(c.ejeY, c.giro || 0) : [0, 0, 0]; // vector de rotación
export const latlon = (la, lo) => [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];
export const aLatLon = p => { const r = Math.hypot(p[0], p[1], p[2]) || 1; return [Math.asin(p[1] / r), Math.atan2(-p[2], p[0])]; };

// ───── aire ─────
// Tierra: atmósfera estándar de 1976 hasta 86 km y una cola exponencial hasta 140 km
const EST = [[0, 288.15, -.0065, 101325], [11000, 216.65, 0, 22632.06], [20000, 216.65, .001, 5474.889], [32000, 228.65, .0028, 868.0187], [47000, 270.65, 0, 110.9063], [51000, 270.65, -.0028, 66.93887], [71000, 214.65, -.002, 3.95642], [84852, 186.946, 0, .3734]];
const Rg = 8.314462618;
export function aire(c, h) { // → { p: presión, d: densidad, T: temperatura, s: velocidad del sonido }
  const A = c.atm; if (!A || h >= A.alto) return NADA; let p, T;
  if (A.estandar) {
    const z = 6356766 * h / (6356766 + h); let k = EST[0]; for (const e of EST) if (z >= e[0]) k = e; const dz = z - k[0]; T = k[1] + k[2] * dz;
    if (z < 84852) p = k[2] ? k[3] * Math.pow(k[1] / T, 9.80665 * A.M / (Rg * k[2])) : k[3] * Math.exp(-9.80665 * A.M * dz / (Rg * k[1]));
    else { T = z < 91000 ? 186.946 : 186.946 + Math.min(1, (z - 91000) / 49000) * 370; p = .3734 * Math.exp(-(z - 84852) / (z < 100000 ? 5900 : 6600)); }
  } else { T = A.gas ? A.T0 * (1 + .1 * Math.max(0, h) / A.alto) : A.T0 * (c.id === 'venus' ? Math.max(.27, 1 - h / 88000) : c.id === 'titan' ? .8 + .2 * Math.abs(1 - h / 40000) : Math.max(.6, 1 - h / 180000)); p = A.p0 * Math.exp(-h / A.H); if (c.id === 'venus') p = A.p0 * Math.pow(Math.max(.02, 1 - h / 95000), 5.4) * (h > 60000 ? Math.exp(-(h - 60000) / 9000) : 1); }
  const fin = A.alto * .92, f = h > fin ? 1 - (h - fin) / (A.alto - fin) : 1; p *= f; const d = p * A.M / (Rg * T); return { p, d, T, s: Math.sqrt(A.g * Rg * T / A.M) };
}
const NADA = { p: 0, d: 0, T: 3, s: 300 };
