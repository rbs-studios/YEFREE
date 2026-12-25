// Perihelio · catálogo de piezas (diseños propios: motores = volcanes, tanques = ríos, cabinas = aves) y cohetes listos para volar
// Medidas en metros, kilos y newtons. y = eje largo del cohete, hacia arriba.
const M = (F, isp, sl, gim, min, n, rb, x = {}) => ({ F, isp, sl, gim, min, n, rb, arr: .7, tipo: 'liq', ...x }); // empuje al vacío, impulso específico (vacío y nivel del mar), giro de tobera, aceleración mínima, toberas, radio de salida
export const CATS = [['mando', 'Mando'], ['tanque', 'Tanques'], ['motor', 'Motores'], ['separa', 'Separación'], ['aero', 'Aerodinámica'], ['tierra', 'Aterrizaje'], ['util', 'Equipo']];
export const RHO_COMB = 960; // kg por m³ de tanque
const P = [
  // ── mando ──
  { id: 'colibri', n: 'Cabina Colibrí', cat: 'mando', d: 1.9, dt: .8, l: 2.1, m: 1250, trip: 1, sas: 6e3, rcs: 60, mono: 40, ener: 60, abl: 130, tmax: 1500, tb: 2700, tol: 12, forma: 'capsula', desc: 'Para una persona. Trae escudo térmico, giroscopios y propulsores de giro.' },
  { id: 'quetzal', n: 'Cabina Quetzal', cat: 'mando', d: 3.9, dt: 1.3, l: 3.3, m: 5200, trip: 4, sas: 3.5e4, rcs: 420, mono: 160, ener: 220, abl: 700, tmax: 1550, tb: 2900, tol: 12, forma: 'capsula', desc: 'Para cuatro personas. Aguanta un regreso desde la Luna.' },
  { id: 'tucan', n: 'Módulo lunar Tucán', cat: 'mando', d: 3.2, dt: 1.25, l: 2.6, m: 2100, trip: 2, sas: 1.4e4, rcs: 300, mono: 180, ener: 160, tmax: 900, tol: 9, forma: 'lunar', desc: 'Cabina liviana para mundos sin aire. No sirve para volver a la Tierra: no tiene escudo.' },
  { id: 'luciernaga', n: 'Sonda Luciérnaga', cat: 'mando', d: 1.25, l: .4, m: 95, trip: 0, sas: 1.2e3, rcs: 18, mono: 12, ener: 90, tmax: 1100, tol: 12, forma: 'sonda', desc: 'Cerebro sin tripulación. Pequeño, liviano y obediente.' },
  { id: 'harpia', n: 'Nave Harpía', cat: 'mando', d: 9, dt: 1.6, l: 17, m: 33000, trip: 12, sas: 9e5, rcs: 9000, mono: 2500, ener: 1500, abl: 5200, tmax: 1700, tb: 2080, flap: 7000, tol: 10, forma: 'proa', desc: 'Punta enorme con cabina para doce personas. Su costado oscuro resiste el fuego de la reentrada.' },
  { id: 'nido', n: 'Módulo Nido', cat: 'mando', d: 4.2, l: 7, m: 8200, trip: 6, sas: 2.5e4, rcs: 500, mono: 300, ener: 900, tmax: 850, tol: 7, forma: 'cilindro', sinproa: true, desc: 'Un cuarto con ventanas para armar tu propia estación espacial.' },
  // ── tanques: el largo se cambia con el deslizador ──
  { id: 'grijalva', n: 'Tanque Grijalva', cat: 'tanque', d: 1.25, l: 3, var: [.5, 14, .5], tq: 1, tol: 9, tmax: 950, desc: 'Diámetro 1,25 m. Para sondas, etapas pequeñas y naves ligeras.' },
  { id: 'usumacinta', n: 'Tanque Usumacinta', cat: 'tanque', d: 2.5, l: 5, var: [.75, 26, .5], tq: 1, tol: 9, tmax: 950, desc: 'Diámetro 2,5 m. El tamaño justo para casi todo.' },
  { id: 'orinoco', n: 'Tanque Orinoco', cat: 'tanque', d: 3.7, l: 9, var: [1, 38, 1], tq: 1, tol: 9, tmax: 950, desc: 'Diámetro 3,7 m, como los cohetes que llevan personas a la órbita.' },
  { id: 'parana', n: 'Tanque Paraná', cat: 'tanque', d: 5.4, l: 12, var: [1.5, 45, 1.5], tq: 1, tol: 9, tmax: 950, desc: 'Diámetro 5,4 m. Para cohetes que van a la Luna.' },
  { id: 'amazonas', n: 'Tanque Amazonas', cat: 'tanque', d: 9, l: 20, var: [2, 60, 2], tq: 1, tol: 9, tmax: 1050, desc: 'Diámetro 9 m. El más grande de todos.' },
  { id: 'xenon', n: 'Tanque de xenón', cat: 'tanque', d: 1.25, l: 1, m: 90, tq: 0, xen: 900, tol: 9, tmax: 950, desc: 'Gas para el motor de plasma Aurora.' },
  // ── motores ──
  { id: 'izalco', n: 'Motor Izalco', cat: 'motor', d: 1.25, l: 1.5, m: 390, motor: M(245e3, 311, 272, 5, .4, 1, .42), tol: 8, tmax: 1500, desc: 'Pequeño y potente para despegar cohetes livianos.' },
  { id: 'popo', n: 'Motor Popo', cat: 'motor', d: 2.5, l: 2.6, m: 980, motor: M(1.02e6, 314, 284, 5, .4, 1, .7), tol: 8, tmax: 1500, desc: 'Motor de despegue mediano. Empuja unas 100 toneladas.' },
  { id: 'cotopaxi', n: 'Motor Cotopaxi', cat: 'motor', d: 2.5, l: 3.4, m: 1950, motor: M(2.65e6, 350, 325, 8, .35, 1, .95), tol: 8, tmax: 1550, desc: 'Metano y oxígeno a mucha presión: el mejor empuje para su tamaño.' },
  { id: 'paricutin', n: 'Racimo Paricutín ×9', cat: 'motor', d: 3.7, l: 2.8, m: 5600, motor: M(8.35e6, 312, 284, 5, .05, 9, .5), tol: 8, tmax: 1500, desc: 'Nueve motores juntos. Si quieres despegar con mucha carga, empieza por aquí.' },
  { id: 'tupungato', n: 'Racimo Tupungato ×5', cat: 'motor', d: 5.4, l: 5.2, m: 13500, motor: M(2.05e7, 330, 300, 6, .1, 5, 1.05), tol: 8, tmax: 1500, desc: 'Cinco motores gigantes para cohetes lunares.' },
  { id: 'ojos', n: 'Racimo Ojos del Salado ×33', cat: 'motor', d: 9, l: 4, m: 58000, motor: M(8.2e7, 350, 327, 7, .03, 33, .62), tol: 8, tmax: 1550, desc: 'Treinta y tres motores a la vez: el despegue más fuerte del juego.' },
  { id: 'colima', n: 'Motor de vacío Colima', cat: 'motor', d: 2.5, l: 3.6, m: 620, motor: M(9.6e5, 349, 95, 4, .35, 1, 1.15), tol: 7, tmax: 1500, desc: 'Tobera grande para el espacio. Casi no empuja a nivel del mar.' },
  { id: 'cotopaxiv', n: 'Motores de vacío Cotopaxi ×6', cat: 'motor', d: 9, l: 5, m: 13800, motor: M(1.53e7, 378, 300, 6, .03, 6, 1.15), tol: 8, tmax: 1550, desc: 'Seis motores para mover la nave Harpía entre planetas.' },
  { id: 'villarrica', n: 'Motor Villarrica', cat: 'motor', d: 2.5, l: 2.9, m: 310, motor: M(1.6e5, 455, 110, 4, .2, 1, 1.0), tol: 7, tmax: 1300, desc: 'Hidrógeno: poco empuje pero gasta poquísimo. Ideal para la última etapa.' },
  { id: 'pacaya', n: 'Motor de descenso Pacaya', cat: 'motor', d: 1.25, l: 1.05, m: 165, motor: M(4.7e4, 318, 160, 7, .08, 1, .42, { arr: .25 }), tol: 9, tmax: 1300, desc: 'Se regula del 8 al 100 %: hecho para posarse con suavidad.' },
  { id: 'irazu', n: 'Motor de descenso Irazú', cat: 'motor', d: 2.5, l: 1.7, m: 420, motor: M(1.9e5, 324, 170, 7, .06, 1, .75, { arr: .25 }), tol: 9, tmax: 1300, desc: 'Como el Pacaya, pero para naves pesadas.' },
  { id: 'sajama', n: 'Motor nuclear Sajama', cat: 'motor', d: 2.5, l: 5.2, m: 3600, motor: M(2.6e5, 905, 380, 3, .3, 1, .95, { tipo: 'nuc', arr: 2.5 }), tol: 7, tmax: 1600, desc: 'Un reactor calienta el gas. Rinde casi el triple que un motor normal.' },
  { id: 'aurora', n: 'Motor de plasma Aurora', cat: 'motor', d: 1.25, l: 1, m: 240, motor: M(900, 4800, 40, 1, .1, 1, .38, { tipo: 'plasma', arr: 1.5, ener: 9 }), tol: 7, tmax: 1100, desc: 'Empuja muy poquito durante muchísimo tiempo. Necesita xenón y energía de paneles.' },
  { id: 'ocelote', n: 'Propulsor sólido Ocelote', cat: 'motor', d: 1.25, dt: .15, l: 8.5, m: 1250, sol: 10500, lat: 1, motor: M(6.1e5, 278, 249, 0, 1, 1, .5, { tipo: 'sol', arr: .12 }), tol: 9, tmax: 1300, forma: 'solido', desc: 'Se enciende y ya no se apaga. Perfecto a los lados del cohete.' },
  { id: 'jaguar', n: 'Propulsor sólido Jaguar', cat: 'motor', d: 3, dt: .35, l: 23, m: 14500, sol: 142000, lat: 1, motor: M(4.6e6, 280, 252, 3, 1, 1, 1.35, { tipo: 'sol', arr: .12 }), tol: 9, tmax: 1300, forma: 'solido', desc: 'Un gigante de combustible sólido. Ponlos en pareja.' },
  // ── separación ──
  { id: 'corte', n: 'Separador', cat: 'separa', d: 2.5, l: .35, m: 60, sepv: 1, auto: 1, tol: 9, tmax: 1100, desc: 'Corta el cohete en dos. Toma el diámetro de la pieza de arriba y cubre su motor.' },
  { id: 'cortelado', n: 'Separador lateral', cat: 'separa', d: .5, l: 1.6, m: 45, seph: 1, lado: 1, saca: .28, tol: 9, tmax: 1100, desc: 'Sostiene propulsores a los costados y los suelta cuando se vacían.' },
  { id: 'capullo', n: 'Cofia Capullo', cat: 'separa', d: 3.7, l: .5, m: 380, cofia: 1, auto: 1, tol: 7, tmax: 1200, desc: 'Cubre la carga durante la subida. Pon la carga encima: la cofia crece sola a su medida.' },
  // ── aerodinámica ──
  { id: 'punta', n: 'Punta aerodinámica', cat: 'aero', d: 2.5, l: 3, m: 110, auto: 1, prop: 1.35, tol: 7, tmax: 1700, forma: 'ojiva', solo: 'arriba', desc: 'Corta el aire. Se ajusta al diámetro de la pieza de abajo.' },
  { id: 'adaptador', n: 'Adaptador', cat: 'aero', d: 3.7, dt: 2.5, l: 2, m: 170, auto: 2, tol: 9, tmax: 1000, forma: 'cono', desc: 'Une dos diámetros distintos con una forma suave.' },
  { id: 'viga', n: 'Estructura de celosía', cat: 'aero', d: 1.25, l: 3, var: [.5, 14, .5], m: 140, tol: 10, tmax: 1300, forma: 'viga', desc: 'Armazón metálico liviano para separar piezas o armar estaciones.' },
  { id: 'aleta', n: 'Aleta Mantarraya', cat: 'aero', d: .1, l: 3, m: 120, lado: 1, aleta: { S: 3.6, b: 1.7 }, tol: 7, tmax: 1300, esc: 1, desc: 'Mantiene la punta hacia adelante. Usa tres o cuatro abajo del cohete.' },
  { id: 'timon', n: 'Aleta móvil Pez Vela', cat: 'aero', d: .1, l: 3, m: 170, lado: 1, aleta: { S: 3.2, b: 1.7, mov: 18 }, tol: 7, tmax: 1300, esc: 1, desc: 'Aleta que gira para ayudarte a dirigir dentro del aire.' },
  { id: 'rejilla', n: 'Aleta de rejilla', cat: 'aero', d: .2, l: 1.4, m: 190, lado: 1, rejilla: { S: 2.4 }, tol: 7, tmax: 1800, desc: 'Se abre al bajar y guía la caída de una etapa.' },
  { id: 'caparazon', n: 'Escudo térmico Caparazón', cat: 'aero', d: 3.7, l: .35, m: 220, auto: 1, abl: 600, tmax: 1700, tb: 3000, tol: 10, forma: 'escudo', desc: 'Se quema de a poco para que tu nave no se queme. Ponlo mirando hacia adelante al entrar en una atmósfera.' },
  // ── aterrizaje ──
  { id: 'flamenco', n: 'Pata Flamenco', cat: 'tierra', d: .25, l: 2.2, m: 75, lado: 1, pata: { largo: 2.5, abre: 1.6, k: 1 }, tol: 12, tmax: 1200, desc: 'Pata plegable para módulos y sondas. Pon tres o más.' },
  { id: 'garza', n: 'Pata Garza', cat: 'tierra', d: .5, l: 7.5, m: 480, lado: 1, pata: { largo: 8.6, abre: 6.2, k: 1 }, tol: 12, tmax: 1300, desc: 'Pata grande de fibra de carbono para aterrizar etapas enteras.' },
  { id: 'medusa', n: 'Paracaídas Medusa', cat: 'tierra', d: 1.1, l: .75, m: 130, para: { cda: 780, rapido: 28 }, sirve: 'arriba', tol: 10, tmax: 900, forma: 'domo', solo: 'arriba', esc: 1, desc: 'Va en la punta. Se abre a medias arriba y completo cerca del suelo. Solo funciona donde hay aire.' },
  { id: 'medusalado', n: 'Paracaídas lateral', cat: 'tierra', d: .55, l: 1.2, m: 110, lado: 1, para: { cda: 620, rapido: 22 }, tol: 10, tmax: 900, desc: 'Paracaídas para poner a los costados de cargas pesadas.' },
  // ── equipo ──
  { id: 'girasol', n: 'Panel solar Girasol', cat: 'util', d: .15, l: 1.6, m: 45, lado: 1, panel: { S: 6, largo: 3.2, ancho: 1.3 }, tol: 6, tmax: 700, desc: 'Se despliega y da energía. Rinde más cerca del Sol.' },
  { id: 'mariposa', n: 'Panel solar Mariposa', cat: 'util', d: .3, l: 3, m: 260, lado: 1, panel: { S: 42, largo: 13, ancho: 2.8 }, tol: 6, tmax: 700, desc: 'Alas enormes para estaciones y motores de plasma.' },
  { id: 'brasa', n: 'Generador Brasa', cat: 'util', d: .4, l: 1.1, m: 60, lado: 1, rtg: 1.2, tol: 9, tmax: 1500, desc: 'Da energía con calor nuclear. Sirve lejos del Sol, donde los paneles no alcanzan.' },
  { id: 'avispa', n: 'Propulsores Avispa', cat: 'util', d: .3, l: .4, m: 35, lado: 1, rcsf: 440, tol: 9, tmax: 1300, desc: 'Chorritos para girar y para acoplarte moviéndote de lado.' },
  { id: 'gas', n: 'Tanque de gas', cat: 'util', d: 1.25, l: .6, m: 60, auto: 1, mono: 320, tol: 9, tmax: 950, desc: 'Más gas para los propulsores de giro.' },
  { id: 'abrazo', n: 'Puerto Abrazo', cat: 'util', d: 1.25, l: .45, m: 90, puerto: 1, tol: 9, tmax: 1000, desc: 'Une dos naves en órbita. Acércate despacio y de frente.' },
  { id: 'cocuyo', n: 'Reflector Cocuyo', cat: 'util', d: .25, l: .3, m: 12, lado: 1, luz: 1, tol: 9, tmax: 900, desc: 'Luz para ver el suelo cuando aterrizas de noche.' },
  { id: 'alebrije', n: 'Instrumentos Alebrije', cat: 'util', d: .4, l: .6, m: 40, lado: 1, ciencia: 1, tol: 9, tmax: 1000, desc: 'Cámara y sensores. Permiten completar misiones de ciencia.' },
  { id: 'rueda', n: 'Rueda Correcaminos', cat: 'util', d: .9, l: .9, m: 55, lado: 1, rueda: { r: .45, par: 900 }, tol: 14, tmax: 1000, desc: 'Rueda con motor. Pon cuatro y tendrás un explorador.' }
];
P.push({ id: 'astro', n: 'Astronauta', cat: 'astro', d: .55, l: 1.95, m: 150, trip: 1, tol: 1e9, tmax: 1e9, forma: 'domo', oculta: 1 }, { id: 'roca', n: 'Meteorito', cat: 'roca', d: 74, l: 74, m: 2.6e8, tol: 1e9, tmax: 1e9, forma: 'domo', oculta: 1 }); // no salen en el taller
export const PIEZA = {}; P.forEach(p => { PIEZA[p.id] = p; }); export const LISTA = P.filter(p => !p.oculta);
export const COLORES = [['#eef0f2', 'Blanco'], ['#17191d', 'Negro'], ['#b9bec6', 'Aluminio'], ['#c8541f', 'Naranja'], ['#c42b2b', 'Rojo'], ['#1f5fbf', 'Azul'], ['#1d8f6d', 'Verde agua'], ['#e2b21c', 'Amarillo'], ['#5a4bb0', 'Morado'], ['#d9a7b8', 'Rosa'], ['#8a5a34', 'Cobre'], ['#d9cdb8', 'Crema']];

// la estación que ya está en órbita (no se arma en el taller, pero usa las mismas piezas)
export const ESTACION = { nombre: 'Estación Cenote', raiz: () => { const n = (k, o = {}) => ({ k, ...o }), ala = (a, y) => ({ n: n('mariposa'), s: 2, y, a }); const c = n('nido', { c: 0, lad: [{ n: n('avispa'), s: 4, y: 0, a: 45 }, { n: n('cocuyo'), s: 2, y: .4, a: 20 }] }), v1 = n('viga', { l: 5, c: 2, lad: [ala(0, .22), ala(0, -.3)] }), n2 = n('nido', { c: 2, lad: [{ n: n('avispa'), s: 4, y: 0, a: 45 }] }), v2 = n('viga', { l: 5, c: 2, lad: [ala(0, .3), ala(0, -.22)] }), g = n('gas', { d: 2.5 }); c.aba = v1; v1.aba = n2; n2.aba = v2; v2.aba = n('nido', { c: 0 }); v2.aba.aba = g; g.aba = n('abrazo'); c.arr = n('abrazo'); return c; } };

// masa seca y combustible según largo y diámetro
export function medidas(nodo) { // nodo del diseño → { d, dt, l, m, comb, tipoComb }
  const t = PIEZA[nodo.k], k = nodo.e || 1, l = (t.var ? limitaVar(nodo.l ?? t.l, t.var) : t.auto && t.prop ? (nodo.d || t.d) * t.prop : t.l) * (t.esc ? k : 1), d = t.auto ? (nodo.d || t.d) : t.d, dt = t.auto === 2 ? (nodo.dt || t.dt) : t.dt; let m = t.m || 0, comb = 0, xen = 0, abl = t.abl || 0, mono = t.mono || 0;
  if (t.tq) { const v = Math.PI / 4 * d * d * l; comb = v * RHO_COMB * .93; m = comb * .042 + d * d * 28; } if (t.xen) xen = t.xen; if (t.sol) comb = t.sol;
  if (t.auto && !t.tq) { const s = d / t.d; m *= Math.pow(s, 2); abl *= s * s; mono *= s * s; } if (t.id === 'viga') m = 45 * l; if (nodo.los) m += Math.PI * d * l * .5 * 9; if (t.esc) m *= k * k;
  return { d, dt: dt ?? d, l, m, comb, xen, abl, mono };
}
const limitaVar = (v, r) => Math.min(r[1], Math.max(r[0], Math.round(v / r[2]) * r[2]));

// ───── diseños listos ─────
// nodo: k pieza · l largo · c color · arr pieza encima · aba pieza debajo · lad [{ n nodo, a ángulo, y altura (−.5 a .5), s cuántas alrededor }]
const n = (k, o = {}) => ({ k, ...o }), pila = (...L) => { for (let i = 0; i < L.length - 1; i++) L[i].aba = L[i + 1]; return L[0]; }, lad = (nodo, s, y, a = 0, x = {}) => ({ n: nodo, s, y, a, ...x });
export const LISTOS = [
  { id: 'chinchorro', nombre: 'Chinchorro I', desc: 'Pequeño y sencillo: dos etapas y una cabina para una persona. Perfecto para llegar a la órbita por primera vez.', raiz: () => { const r = pila(n('colibri', { c: 0 }), n('corte'), n('grijalva', { l: 2.5, c: 0 }), n('pacaya'), n('corte'), n('usumacinta', { l: 5, c: 0 }), n('colima'), n('corte'), n('usumacinta', { l: 11, c: 0, lad: [lad(n('aleta', { e: 1 }), 4, -.36)] }), n('popo')); r.arr = n('medusa'); r.aba.aba.lad = [lad(n('girasol'), 2, 0, 90)]; return r; } },
  { id: 'costamaya', nombre: 'Costa Maya 9', desc: 'Nueve motores abajo y uno de vacío arriba. Lleva cuatro personas a la órbita y sobra para jugar.', raiz: () => { const r = pila(n('quetzal', { c: 0 }), n('corte'), n('orinoco', { l: 2, c: 2 }), n('irazu'), n('corte'), n('orinoco', { l: 9, c: 0 }), n('colima'), n('corte'), n('orinoco', { l: 34, c: 0, lad: [lad(n('garza'), 4, -.42, 45), lad(n('rejilla'), 4, .47, 45)] }), n('paricutin')); r.arr = n('medusa', { e: 1.5 }); r.aba.aba.lad = [lad(n('mariposa'), 2, 0, 90), lad(n('avispa'), 4, .3, 45)]; return r; } },
  { id: 'tulum', nombre: 'Tulum', desc: 'Hermana de la Costa Maya 9 con un Puerto Abrazo en la punta: para visitar estaciones y unirse a otras naves.', raiz: () => { const r = pila(n('quetzal', { c: 0, lad: [lad(n('medusalado'), 3, -.02, 60)] }), n('corte'), n('orinoco', { l: 2, c: 2 }), n('irazu'), n('corte'), n('orinoco', { l: 9, c: 0 }), n('colima'), n('corte'), n('orinoco', { l: 34, c: 0, lad: [lad(n('garza'), 4, -.42, 45), lad(n('rejilla'), 4, .47, 45)] }), n('paricutin')); r.arr = n('abrazo'); r.aba.aba.lad = [lad(n('mariposa'), 2, 0, 0), lad(n('avispa'), 4, .1, 45)]; return r; } },
  { id: 'kukulkan', nombre: 'Kukulkán lunar', desc: 'Para pisar la Luna y volver: tres etapas, módulo de servicio y un módulo lunar con patas.', raiz: () => { const r = pila(n('quetzal', { c: 2 }), n('corte'), n('orinoco', { l: 6, c: 2 }), n('irazu'), n('corte'), n('orinoco', { l: 8, c: 0 }), n('colima'), n('corte'), n('parana', { l: 10.5, c: 0 }), n('cotopaxi', {}), n('corte'), n('parana', { l: 33, c: 0, lad: [lad(n('aleta', { e: 1.6 }), 4, -.44)] }), n('tupungato')); r.arr = n('medusa', { e: 1.5 }); r.aba.aba.lad = [lad(n('mariposa'), 2, 0, 90), lad(n('avispa'), 4, .35, 45), lad(n('garza', {}), 4, -.2, 45)]; return r; } },
  { id: 'harpia', nombre: 'Harpía pesada', desc: 'El cohete más grande: 33 motores abajo y una nave de nueve metros que puede llegar a Marte.', raiz: () => { const r = pila(n('harpia', { c: 2 }), n('amazonas', { l: 26, c: 2, los: 1, lad: [lad(n('garza'), 6, -.44, 30)] }), n('cotopaxiv'), n('corte'), n('amazonas', { l: 52, c: 2, lad: [lad(n('rejilla'), 4, .47, 45)] }), n('ojos')); return r; } },
  { id: 'viajera', nombre: 'Viajera', desc: 'Una sonda sin tripulación con motor nuclear para conocer los planetas gigantes.', raiz: () => { const c = n('luciernaga'); c.arr = n('abrazo'); const r = pila(c, n('grijalva', { l: 2, c: 3 }), n('pacaya'), n('corte'), n('usumacinta', { l: 11, c: 0 }), n('sajama'), n('corte'), n('orinoco', { l: 13, c: 0 }), n('colima'), n('corte'), n('orinoco', { l: 36, c: 0, lad: [{ n: Object.assign(n('cortelado'), { fue: Object.assign(n('jaguar', { c: 0 }), {}) }), a: 0, y: -.1, s: 2 }] }), n('paricutin')); r.aba.lad = [lad(n('brasa'), 1, 0, 0), lad(n('alebrije'), 1, .2, 180), lad(n('flamenco'), 4, -.1, 45)]; return r; } },
  { id: 'explorador', nombre: 'Explorador Correcaminos', desc: 'Un carrito con ruedas para manejar por la base o llevarlo a otros mundos.', raiz: () => { const c = n('luciernaga'); c.lad = []; c.aba = n('gas', { d: 1.25, lad: [lad(n('rueda'), 4, -.2, 45), lad(n('brasa'), 1, 0, 0), lad(n('cocuyo'), 1, .2, 90), lad(n('alebrije'), 1, .2, 270)] }); return c; } }
];
