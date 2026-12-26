/* YEFREE Kart · lo que hay en el garaje. Todos los karts suman 15 puntos: comprar cambia el estilo, no da ventaja.
   vel velocidad máxima · ace aceleración · gir giro · tod fuera del camino y en el hielo · pes peso en los choques */
export const KARTS = {
  clasico: { n: 'Clásico', precio: 0, e: [3, 3, 3, 3, 3], t: 'Parejo en todo. Ideal para aprender.' },
  trineo: { n: 'Trineo Polar', precio: 150, e: [3, 3, 2, 5, 2], t: 'Se ríe de la nieve y del hielo.' },
  buggy: { n: 'Buggy Playero', precio: 250, e: [2, 4, 4, 4, 1], t: 'Liviano y ágil, con jaula antivuelco.' },
  montacargas: { n: 'Montacargas', precio: 350, e: [4, 1, 2, 3, 5], t: 'Pesado. Al que choca, lo manda lejos.' },
  balon: { n: 'Golazo GT', precio: 500, e: [3, 4, 5, 1, 2], t: 'Dobla como nadie. Nació en la cancha.' },
  cohete: { n: 'Perihelio X', precio: 700, e: [5, 2, 2, 2, 4], t: 'El más rápido en las rectas.' },
  ovni: { n: 'OVNI', precio: 900, e: [4, 3, 4, 3, 1], t: 'Flota, brilla y nadie sabe quién lo construyó.' }
};
export const RUEDAS = {
  calle: { n: 'De calle', precio: 0, m: [0, 0, 0, 0, 0], t: 'Las de siempre.' },
  barro: { n: 'Todo terreno', precio: 80, m: [-.5, 0, 0, 1, -.5], t: 'Más agarre fuera del camino, menos velocidad.' },
  dona: { n: 'Donas', precio: 120, m: [-.5, .5, .5, -.5, 0], t: 'Con glaseado y chispitas.' },
  pizza: { n: 'Pizzas', precio: 160, m: [0, -.5, 1, -.5, 0], t: 'Recién salidas de la Pizzería YEFREE.' },
  neon: { n: 'Neón', precio: 300, m: [.5, .5, -.5, -.5, 0], t: 'Se ven a tres curvas de distancia.' },
  saturno: { n: 'Aros de Saturno', precio: 400, m: [.5, -.5, 0, .5, -.5], t: 'Un planeta en cada rueda.' }
};
export const COLORES = ['#ffb82e', '#ff4757', '#ff6bd6', '#8b5cff', '#2f7bff', '#25c8f0', '#23c66b', '#a6e22e', '#ff7a1a', '#f5f7fb', '#30343f', '#c08bff'];
export const ESTAD = ['Velocidad', 'Aceleración', 'Giro', 'Todo terreno', 'Peso'];
export const propio = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const equipo = (k, r) => { const e = (propio(KARTS, k) ? KARTS[k] : KARTS.clasico).e, m = (propio(RUEDAS, r) ? RUEDAS[r] : RUEDAS.calle).m; return e.map((x, i) => x + m[i]); };
export const BOTS = ['Lunita', 'Kiko', 'Pixel', 'Copito', 'Nube', 'Tuerca', 'Mango', 'Chispa', 'Bit', 'Coco', 'Rayo', 'Pipo', 'Gala', 'Zumbi', 'Trueno', 'Mora'];
