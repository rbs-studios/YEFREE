// Laguna Helada: catálogo de peces (dibujados con código) y los muebles de pesca para la cabaña.
// Este archivo solo sabe dibujar; el juego, el álbum y el guardado están en pesca.js.
//
// Cada pez mira a la derecha y cabe en una caja de 130 × 100 con el centro en (0, 0).
// f es la fase de la animación, de 0 a 2π: los movimientos usan múltiplos enteros de f para repetirse sin saltos.
// z = zona donde vive (0 orilla · 1 media · 2 honda · -1 todas) · h = 'd' solo de día, 'n' solo de noche
const PescaPeces = (function () {
    const LIN = '#1d2b4a', PI = Math.PI, BLA = '#ffffff', ORO = '#ffc933';
    const RAREZAS = {
        c: { n: 'Común', col: '#7fb2d9', monedas: 2, nuevo: 10 },
        p: { n: 'Poco común', col: '#46b574', monedas: 4, nuevo: 15 },
        r: { n: 'Raro', col: '#9a63d1', monedas: 10, nuevo: 30 },
        l: { n: 'Legendario', col: '#f0a81e', monedas: 40, nuevo: 100 }
    };

    // ---- Pinceles ----
    const tono = (hex, n) => { const v = parseInt(hex.slice(1), 16), q = i => { const a = (v >> i) & 255; return Math.max(0, Math.min(255, Math.round(a + (n > 0 ? (255 - a) * n : a * n)))); }; return '#' + ((1 << 24) + (q(16) << 16) + (q(8) << 8) + q(0)).toString(16).slice(1); };
    const fin = (c, f, s, w) => { if (f) { c.fillStyle = f; c.fill(); } if (s !== 0) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = s || LIN; c.lineWidth = w || 3; c.stroke(); } };
    const E = (c, x, y, rx, ry, f, s, w) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, PI * 2); fin(c, f, s, w); };
    const R = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); fin(c, f, s, lw); };
    const P = (c, p, f, s, w) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); fin(c, f, s, w); };
    const L = (c, p, s, w) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); fin(c, null, s, w); };
    // Curva suave: [x, y,  (cx, cy, x, y)…]
    const Q = (c, p, f, s, w, abierta) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); if (!abierta) c.closePath(); fin(c, f, s, w); };
    const V = (c, y0, y1, ...k) => { const g = c.createLinearGradient(0, y0, 0, y1); k.forEach((q, i) => g.addColorStop(i / (k.length - 1), q)); return g; };
    const H = (c, x0, x1, ...k) => { const g = c.createLinearGradient(x0, 0, x1, 0); k.forEach((q, i) => g.addColorStop(i / (k.length - 1), q)); return g; };
    const brillo = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const estrella = (c, x, y, r, f, s) => { const p = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } P(c, p, f, s === undefined ? 0 : s, 2); };
    const ojo = (c, x, y, r, malo) => { E(c, x, y, r, r, BLA, LIN, 2.2); E(c, x + r * .28, y, r * .52, r * .6, LIN, 0); E(c, x + r * .45, y - r * .3, r * .2, r * .2, BLA, 0); if (malo) L(c, [x - r, y - r * 1.05, x + r * 1.1, y - r * .45], LIN, 3); };
    const boca = (c, x, y, w, t) => { c.beginPath(); if (t === 'mal') c.arc(x, y + w * .7, w, PI * 1.2, PI * 1.75); else c.arc(x, y - w * .5, w, PI * .25, PI * .8); fin(c, null, LIN, 2.4); };

    // Pez "normal": medidas (l largo, a alto), colores, tipo de cola y de aleta, y un dibujo recortado al cuerpo
    function pez(c, f, o) {
        const l = o.l || 46, a = o.a || 24, w = Math.sin(f), al = o.aleta || tono(o.col, -.15);
        c.save(); c.translate(-l + 5, 0); c.scale(1 - .16 * Math.abs(w), 1); c.rotate(w * .1); // cola
        const T = { horca: [0, 0, -8, -4, -25, -21, -15, -2, -17, 0, -15, 2, -25, 21, -8, 4, 0, 0], redonda: [2, -5, -14, -22, -24, -13, -29, 0, -24, 13, -14, 22, 2, 5], luna: [0, 0, -9, -8, -23, -29, -15, 0, -13, 0, -15, 0, -23, 29, -9, 8, 0, 0], velo: [2, -5, -18, -30, -36, -22, -26, -6, -36, 2, -26, 12, -34, 26, -14, 24, 2, 5] }[o.cola || 'horca'];
        Q(c, T, V(c, -22, 22, tono(al, .25), al)); [-7, 7].forEach(y => L(c, [-5, y * .35, -16, y * 1.4], tono(al, -.25), 1.6)); c.restore();
        const D = { baja: [-a * .8, -a * .72, -a * .2, -a * 1.7, a * .75, -a * .8], alta: [-a * .9, -a * .6, -a * 1, -a * 2.1, -a * .1, -a * 1.75, a * .35, -a * 1.5, a * .8, -a * .75], punta: [-a * .3, -a * .8, -a * .7, -a * 1.75, -a * .75, -a * 1.75, a * .1, -a * 1.3, a * .45, -a * .85] }[o.dorso || 'baja'];
        Q(c, D, al); if (o.dorso === 'alta') Q(c, [-a * .7, a * .6, -a * .9, a * 1.9, -a * .3, a * 1.7, a * .2, a * 1.3, a * .5, a * .8], al); else Q(c, [-a * .7, a * .7, -a * .8, a * 1.35, -a * .5, a * 1.4, a * .1, a * 1.2, a * .15, a * .85], al);
        const cuerpo = () => { c.beginPath(); c.moveTo(l, 1); c.bezierCurveTo(l * .8, -a * 1.05, -l * .1, -a * 1.35, -l, -4); c.lineTo(-l, 5); c.bezierCurveTo(-l * .1, a * 1.35, l * .8, a * 1.05, l, 1); c.closePath(); };
        cuerpo(); c.fillStyle = V(c, -a, a, tono(o.col, .12), o.col, o.panza || tono(o.col, .5)); c.fill();
        if (o.patron) { c.save(); cuerpo(); c.clip(); o.patron(c, l, a); c.restore(); }
        c.save(); cuerpo(); c.clip(); Q(c, [-l * .5, -a * .62, l * .1, -a * 1.05, l * .55, -a * .5], null, 'rgba(255,255,255,.45)', 4, true); c.restore(); cuerpo(); fin(c, null);
        c.save(); c.translate(l * .1, a * .3); c.rotate(.25 + Math.sin(f * 2) * .22); Q(c, [0, -4, -14, -8, -19, 2, -12, 10, 0, 5], tono(al, .15), LIN, 2.4); c.restore(); // aleta de adelante
        Q(c, [l * .4, -a * .55, l * .26, 0, l * .38, a * .5], null, tono(o.col, -.3), 2, true);
        ojo(c, l * .62, -a * .22, o.ojo || 6.5, o.malo); boca(c, l * .84, a * .3, 5, o.malo ? 'mal' : '');
    }
    const escamas = (c, l, a, col) => { for (let x = -l; x < l * .35; x += 10) for (let y = -a, i = 0; y < a; y += 7, i++) { c.beginPath(); c.arc(x + (i % 2) * 5, y, 5, -PI * .45, PI * .45); fin(c, null, col, 1.4); } };
    // Cuerpo largo y ondulado (anguila, dragón): dibuja una línea gruesa que se afina hacia la cola
    function serpiente(c, f, x0, x1, amp, g0, g1, col, n) {
        const N = 34, pt = i => { const k = i / N; return [x0 + (x1 - x0) * k, Math.sin(k * n + f) * amp * (.35 + k * .65), g0 + (g1 - g0) * k * k]; };
        [[3, () => LIN], [0, col]].forEach(([m, q]) => { for (let i = N; i >= 0; i--) { const [x, y, r] = pt(i); c.fillStyle = q(i / N); c.beginPath(); c.arc(x, y, Math.max(1, r) + m, 0, 7); c.fill(); } }); return pt;
    }

    const PECES = [], K = {};
    const nuevo = (id, n, r, z, h, cm, txt, d) => { K[id] = { id, n, r, z, h, cm, txt, d }; PECES.push(K[id]); };

    // ---- Orilla ----
    nuevo('sardina', 'Sardina saltarina', 'c', 0, '', [9, 22], 'Siempre viaja en grupo, menos hoy.', (c, f) => pez(c, f, { l: 48, a: 15, col: '#8fb4d6', panza: '#eef7ff', aleta: '#5f87b5', ojo: 5.5, patron: (c, l) => { c.fillStyle = '#3f6ea6'; c.fillRect(-l, -20, l * 2, 13); for (let x = -34; x < 24; x += 11) E(c, x, -1, 2.2, 2.2, '#3f6ea6', 0); } }));
    nuevo('copito', 'Pez copito', 'c', 0, '', [6, 15], 'Se derrite de cariño, pero solo un poquito.', (c, f) => pez(c, f, { l: 34, a: 29, col: '#cfeaff', panza: '#ffffff', aleta: '#8ecbf5', cola: 'redonda', ojo: 8, patron: c => { c.save(); c.translate(-8, 2); for (let i = 0; i < 6; i++) { c.rotate(PI / 3); L(c, [0, 0, 0, -14], '#5aa9e0', 2.6); L(c, [-4, -12, 0, -8, 4, -12], '#5aa9e0', 2.2); } c.restore(); } }));
    nuevo('trucha', 'Trucha arcoíris', 'c', 0, '', [20, 58], 'Dice que el arcoíris lo inventó ella.', (c, f) => pez(c, f, { l: 50, a: 20, col: '#7f9f5c', panza: '#fdf3dc', aleta: '#d9805a', patron: (c, l) => { ['#ff6f91', '#ffb35c', '#ffe26b', '#7ddf8f', '#6fc4ff'].forEach((q, i) => { c.fillStyle = q; c.fillRect(-l, -4 + i * 2.6, l * 2, 2.7); }); [[-32, -9], [-20, -13], [-8, -10], [4, -15], [16, -11], [-14, -18], [-28, -4]].forEach(([x, y]) => E(c, x, y, 1.9, 1.9, '#3b4a2a', 0)); } }));
    nuevo('bota', 'Bota vieja', 'c', 0, '', [24, 31], 'No es un pez, pero nadie se lo ha dicho.', (c, f) => {
        c.save(); c.rotate(-.1 + Math.sin(f) * .05); Q(c, [-24, -36, -22, -10, -26, 26, -26, 34, -18, 34, 20, 36, 40, 33, 48, 24, 40, 14, 26, 4, 10, 4, 6, -10, 8, -38, -8, -42, -24, -36], V(c, -40, 34, '#a9703f', '#7a4a26'));
        Q(c, [-26, 27, 8, 33, 44, 26, 48, 38, 40, 38, 8, 42, -26, 38], '#3a2a2a'); E(c, -8, -38, 16, 5, '#4a2d18'); [-22, -10, 2].forEach((y, i) => { L(c, [-6 + i * 2, y, 8 + i * 4, y - 3], '#ffe9c4', 3); }); Q(c, [8, -22, 22, -30, 18, -18, 14, -12, 8, -20], null, '#ffe9c4', 2.6, true);
        R(c, -18, 6, 15, 14, 3, '#5ec48a', LIN, 2); L(c, [-14, 13, -7, 13], '#fff', 1.8); ojo(c, 24, 14, 5.5); ojo(c, 35, 17, 5); c.restore();
        [0, 1].forEach(i => E(c, 18 + i * 9, -44 - i * 4 - Math.sin(f + i) * 3, 3 - i, 3 - i, 'rgba(255,255,255,.6)', '#8ecbf5', 1.4));
    });
    nuevo('cangrejo', 'Cangrejo con bufanda', 'p', 0, '', [8, 19], 'Camina de lado para que no le vean la espalda.', (c, f) => {
        const w = Math.sin(f) * 4; [-1, 1].forEach(s => { [0, 1, 2].forEach(i => L(c, [s * 24, 12 + i * 4, s * (40 + i * 2), 8 + i * 10 + (i % 2 ? w : -w) * .6, s * (44 - i * 2), 24 + i * 6], '#c63d32', 5)); L(c, [s * 26, 2, s * 44, -12 + w * .5], LIN, 9); L(c, [s * 26, 2, s * 44, -12 + w * .5], '#e8584a', 5); c.save(); c.translate(s * 46, -22 + w * .5); c.scale(s, 1); c.rotate(Math.sin(f) * .15); Q(c, [-10, 6, -16, -14, 2, -20, -2, -10, 4, -6, 10, -12, 14, -16, 20, 0, 8, 10, 0, 14, -10, 6], '#f0695a'); c.restore(); });
        [-9, 9].forEach(x => L(c, [x, -12, x, -28], LIN, 6)); E(c, 0, 6, 33, 22, V(c, -14, 28, '#ff8a75', '#dc4537')); [[-16, -2], [14, -5], [20, 4]].forEach(([x, y]) => E(c, x, y, 2.6, 2.6, '#ffc3b3', 0)); [-9, 9].forEach(x => ojo(c, x, -29, 6.5)); boca(c, 0, 3, 7);
        Q(c, [-27, 14, 0, 27, 27, 14, 28, 24, 26, 24, 0, 36, -26, 24, -28, 22, -27, 14], '#4aa3ea'); [-14, 0, 14].forEach(x => L(c, [x, 20, x + 1, 28], '#fff', 3)); Q(c, [14, 26, 24, 34, 20, 46, 12, 47, 8, 45, 10, 34, 6, 27], '#4aa3ea');
    });
    nuevo('globo', 'Pez globo', 'p', 0, '', [10, 28], 'Se infla cuando le cuentan un chisme.', (c, f) => {
        const r = 31 + Math.sin(f) * 2; Q(c, [-r + 2, -6, -r - 14, -18, -r - 18, -8, -r - 14, 0, -r - 18, 9, -r - 14, 18, -r + 2, 7], '#e8a13a'); for (let i = 0; i < 18; i++) { const a = i * PI / 9 + .17; P(c, [Math.cos(a - .1) * r, Math.sin(a - .1) * r, Math.cos(a) * (r + 10), Math.sin(a) * (r + 10), Math.cos(a + .1) * r, Math.sin(a + .1) * r], '#fff2c9', LIN, 2.2); }
        E(c, 0, 0, r, r, V(c, -r, r, '#ffc54a', '#ffd98a', '#fffbee')); [[-14, -17], [-2, -22], [-20, -6], [-7, -10], [9, -23]].forEach(([x, y], i) => E(c, x, y, 3.6 - i % 2, 3 - i % 2, '#c47a1d', 0)); c.save(); c.translate(-5, 7); c.rotate(Math.sin(f * 2) * .3); Q(c, [2, -5, -14, -10, -15, 2, -10, 10, 2, 5], '#f0b04a', LIN, 2.4); c.restore(); ojo(c, 13, -8, 8); E(c, 25, 7, 4.5, 5, '#e8785a', LIN, 2.4); E(c, 10, 6, 4, 2.6, 'rgba(255,120,110,.5)', 0);
    });
    nuevo('payaso', 'Pez payaso', 'p', 0, '', [7, 14], 'Sabe un solo chiste y lo cuenta siempre.', (c, f) => { pez(c, f, { l: 42, a: 23, col: '#ff8126', panza: '#ff9d4a', aleta: '#ff9a3d', cola: 'redonda', ojo: 7, patron: c => [[14, 9], [-12, 11], [-36, 7]].forEach(([x, w]) => { R(c, x - w / 2, -36, w, 72, 3, BLA, LIN, 2.6); }) }); E(c, 45, 0, 5.5, 5.5, '#ff3b4e', LIN, 2.2); });
    nuevo('pizza', 'Pez pizza', 'r', 0, '', [18, 40], 'Se escapó del horno de la Pizzería YEFREE.', (c, f) => {
        const w = Math.sin(f); c.save(); c.translate(-30, 0); c.scale(1 - .15 * Math.abs(w), 1); c.rotate(w * .1); Q(c, [2, -4, -12, -20, -26, -18, -18, 0, -26, 18, -12, 20, 2, 4], '#58b368'); c.restore(); Q(c, [-12, -26, -4, -44, 14, -22], '#58b368');
        Q(c, [-34, -28, -20, -36, -12, -32, 30, -22, 52, 0, 30, 22, -12, 32, -20, 36, -34, 28, -44, 0, -34, -28], '#d98f45'); Q(c, [-26, -24, 24, -18, 45, 0, 24, 18, -26, 24, -34, 0, -26, -24], '#ffd45c', '#e09a2f', 2.4);
        [[-14, -12, 7], [-10, 13, 7.5], [10, 9, 5.5], [-26, 1, 5]].forEach(([x, y, r]) => { E(c, x, y, r, r, '#dc4537', '#a52a22', 2); E(c, x - 2, y - 2, 1.5, 1.5, '#ff8a75', 0); }); [[2, -13], [-2, 4], [16, 0]].forEach(([x, y], i) => { c.save(); c.translate(x, y); c.rotate(i); Q(c, [-5, 0, 0, -5, 5, 0, 0, 5, -5, 0], '#3f9b54', 0); c.restore(); });
        Q(c, [14, 17, 16, 32, 19, 31, 22, 30, 21, 15], '#ffd45c', '#e09a2f', 2); ojo(c, 23, -7, 7); boca(c, 35, 5, 5);
    });

    // ---- Aguas medias ----
    nuevo('atun', 'Atún veloz', 'c', 1, '', [40, 120], 'Llega tarde a todo, pero muy rápido.', (c, f) => { [-14, 0, 14].forEach((y, i) => L(c, [-66 + Math.cos(f + i) * 4, y, -78 + Math.cos(f + i) * 4, y], 'rgba(255,255,255,.75)', 2.5)); pez(c, f, { l: 50, a: 22, col: '#3d62a8', panza: '#e6eefb', aleta: '#ffcf3d', cola: 'luna', dorso: 'punta', patron: (c, l) => { c.fillStyle = '#25427d'; c.fillRect(-l, -30, l * 2, 17); } }); });
    nuevo('cebra', 'Pez cebra', 'c', 1, '', [12, 26], '¿Azul con rayas blancas o blanco con rayas azules?', (c, f) => pez(c, f, { l: 42, a: 22, col: '#ffffff', panza: '#eaf2ff', aleta: '#ffd23e', cola: 'redonda', patron: c => { for (let x = -38; x < 24; x += 13) Q(c, [x, -30, x + 9, 0, x, 30, x + 3, 30, x + 6, 30, x + 15, 0, x + 6, -30], '#33508f', 0); } }));
    nuevo('angel', 'Pez ángel', 'c', 1, '', [11, 24], 'Tiene aureola, pero se porta más o menos.', (c, f) => { pez(c, f, { l: 32, a: 26, col: '#ffe07a', panza: '#fff6d3', aleta: '#f7a8c9', dorso: 'alta', ojo: 6.5, patron: c => [-16, 4].forEach(x => R(c, x, -34, 6, 68, 2, '#f08bb8', 0)) }); c.save(); c.translate(20, -31 + Math.sin(f) * 1.5); E(c, 0, 0, 13, 4.5, null, LIN, 6); E(c, 0, 0, 13, 4.5, null, '#ffe14a', 3); c.restore(); });
    nuevo('caballito', 'Caballito de mar', 'p', 1, '', [6, 18], 'Relincha bajito para no asustar a nadie.', (c, f) => {
        c.save(); c.translate(-2, Math.sin(f) * 2); const w = Math.sin(f * 3) * 4; Q(c, [-15, -4, -32 - w, -12, -30 - w, 0, -34 - w, 12, -14, 10], '#ffd98a');
        const cu = [4, -22, -22, -6, -12, 14, -4, 26, -6, 32, -10, 44, 4, 42, 12, 38, 6, 33]; Q(c, cu, null, LIN, 22, true); Q(c, cu, null, LIN, 12, true); Q(c, [4, -22, -22, -6, -12, 14], null, LIN, 27, true); Q(c, cu, null, '#ff9d5c', 9, true); Q(c, [4, -22, -22, -6, -12, 14, -5, 25, -6, 30], null, '#ff9d5c', 16, true); Q(c, [4, -22, -22, -6, -12, 14], null, '#ff9d5c', 21, true); Q(c, [6, -16, -10, -4, -6, 14], null, '#ffd0a3', 7, true); [-12, -3, 6, 15].forEach(y => L(c, [-16 + Math.abs(y - 4) * .2, y, -4, y + 2], '#e07c3a', 2));
        [[-6, -40], [-14, -32], [-19, -21]].forEach(([x, y]) => P(c, [x - 4, y + 5, x - 7, y - 6, x + 5, y - 1], '#ff7a4a', LIN, 2.2)); Q(c, [18, -34, 36, -32, 36, -26, 36, -20, 20, -22], '#ffad73'); E(c, 7, -30, 15, 13, V(c, -43, -17, '#ffb67e', '#ff9d5c')); R(c, 18, -31.5, 8, 8, 0, '#ffad73', 0); ojo(c, 10, -32, 6); c.restore();
    });
    nuevo('medusa', 'Medusa luminosa', 'p', 1, 'n', [12, 45], 'Trabaja de lámpara en el turno de noche.', (c, f) => {
        brillo(c, 0, -8, 56, '190,140,255', .5); const p = Math.sin(f) * 3; [-20, -10, 0, 10, 20].forEach((x, i) => { const s = Math.sin(f + i) * 6; Q(c, [x, 0, x + s, 16, x - s * .5, 28, x - s, 38, x + s * .6, 46], null, LIN, 6.5, true); Q(c, [x, 0, x + s, 16, x - s * .5, 28, x - s, 38, x + s * .6, 46], null, i % 2 ? '#ff9fe0' : '#c7a3ff', 3.2, true); });
        Q(c, [-32 - p, 2, -34, -42 - p, 0, -42 - p, 34, -42 - p, 32 + p, 2, 24, 10, 16, 3, 8, 11, 0, 4, -8, 11, -16, 3, -24, 10, -32 - p, 2], V(c, -40, 8, '#f3dcff', '#b98cff')); [[-14, -24, 5], [2, -31, 4], [17, -21, 3.5]].forEach(([x, y, r]) => E(c, x, y, r, r * .8, '#fff', 0)); ojo(c, -7, -8, 5.5); ojo(c, 9, -8, 5.5); boca(c, 1, 0, 4);
    });
    nuevo('manta', 'Mantarraya', 'r', 1, '', [80, 240], 'Vuela bajo el agua y lo sabe.', (c, f) => {
        const w = Math.sin(f) * 10; Q(c, [-26, 0, -48, 6 + w * .5, -64, -4 - w * .3], null, LIN, 7, true); Q(c, [-26, 0, -48, 6 + w * .5, -64, -4 - w * .3], null, '#4a6aa8', 3, true);
        Q(c, [30, -8, 14, -16, -2, -40 - w, -14, -42 - w, -18, -36 - w, -18, -14, -32, 0, -18, 14, -18, 36 + w, -14, 42 + w, -2, 40 + w, 14, 16, 30, 8, 36, 0, 30, -8], V(c, -40, 40, '#5f82c6', '#3c5c9c', '#5f82c6')); [[-6, -20], [-10, 20], [2, -14], [0, 15], [-18, -3], [-10, 6], [-6, -7]].forEach(([x, y], i) => E(c, x, y, 3.4 - i % 3 * .7, 3 - i % 3 * .7, '#cfe2ff', 0)); [-1, 1].forEach(s => { Q(c, [28, s * 7, 42, s * 14, 46, s * 5, 38, s * 8, 32, s * 3], '#5f82c6', LIN, 2.6); ojo(c, 22, s * 9, 5); }); Q(c, [32, -3, 28, 0, 32, 3], null, LIN, 2.2, true);
    });
    nuevo('disco', 'Pez discoteca', 'r', 1, 'n', [15, 33], 'Donde va él, hay fiesta.', (c, f) => {
        for (let i = 0; i < 6; i++) { const a = i * PI / 3 + f / 1; brillo(c, Math.cos(a) * 42, Math.sin(a) * 34, 15, ['255,80,180', '90,220,255', '255,220,80'][i % 3], .75); }
        const w = Math.sin(f); c.save(); c.translate(-28, 0); c.scale(1 - .16 * Math.abs(w), 1); Q(c, [0, -5, -14, -26, -28, -20, -18, 0, -28, 20, -14, 26, 0, 5], '#ff5fc0'); c.restore(); Q(c, [-12, -26, 0, -46, 16, -24], '#5fd6ff'); Q(c, [-12, 26, -4, 42, 12, 26], '#5fd6ff');
        E(c, 0, 0, 31, 29, V(c, -29, 29, '#f2f6ff', '#9aa8cc')); c.save(); c.beginPath(); c.ellipse(0, 0, 31, 29, 0, 0, 7); c.clip(); for (let j = -3; j <= 3; j++) for (let i = -4; i <= 4; i++) { const q = (i * 5 + j * 3 + Math.floor(f / PI * 4)) & 7; c.fillStyle = ['#ff8fd6', '#ffffff', '#a9ecff', '#c3cde6', '#ffe58a', '#dfe6f7', '#b9a3ff', '#aab6d6'][q]; c.fillRect(i * 8.4 - 3.6, j * 8.4 - 3.6, 7.2, 7.2); } c.restore(); E(c, 0, 0, 31, 29, null); R(c, 4, -15, 28, 12, 4, '#1a1440', LIN, 2); L(c, [10, -11, 15, -7], '#ff8fd6', 2.4); L(c, [21, -11, 26, -7], '#7df3ff', 2.4); boca(c, 19, 7, 6);
    });
    nuevo('robot', 'Pez robot', 'r', 1, '', [20, 38], 'Primo lejano de los robots de YEFREE. Funciona con sopa.', (c, f) => {
        const w = Math.sin(f); c.save(); c.translate(-34, 0); c.scale(1 - .3 * Math.abs(w), 1); P(c, [0, -4, -8, -4, -22, -20, -26, -20, -26, 20, -22, 20, -8, 4, 0, 4], '#8b98b0'); L(c, [-19, -12, -19, 12], '#5d6a84', 2.4); c.restore();
        L(c, [2, -22, 2, -36], LIN, 3); E(c, 2, -38, 4.5, 4.5, Math.sin(f * 2) > 0 ? '#ff4b4b' : '#ffb0a8', LIN, 2.4); R(c, -36, -23, 74, 46, 16, V(c, -23, 23, '#ffe37a', '#f2b51f')); R(c, -36, -4, 40, 8, 2, '#e09a12', 0); [[-28, -14], [-28, 14], [-2, -14], [-2, 14]].forEach(([x, y]) => E(c, x, y, 2.4, 2.4, '#8a5f0c', 0)); R(c, 6, -16, 28, 24, 8, '#16243f', LIN, 2.4); [14, 26].forEach(x => E(c, x, -5, 3.4, 4.6, '#7df3ff', 0)); L(c, [14, 14, 18, 17, 22, 14, 26, 17, 30, 14], LIN, 2.2);
        c.save(); c.translate(-10, 4); c.rotate(w * .3); R(c, -14, -3, 16, 10, 4, '#8b98b0', LIN, 2.4); c.restore(); R(c, -20, -31, 12, 9, 2, '#8b98b0', LIN, 2.4);
    });

    // ---- Aguas hondas ----
    nuevo('bacalao', 'Bacalao gruñón', 'c', 2, '', [35, 95], 'No está enojado. Bueno, sí.', (c, f) => { pez(c, f, { l: 47, a: 25, col: '#8a9a6b', panza: '#f0ead2', aleta: '#6c7a50', cola: 'redonda', malo: true, ojo: 7.5, patron: c => [[-30, -8, 6], [-14, -15, 7], [4, -11, 5], [-20, 3, 5], [-4, 0, 4], [10, -20, 5]].forEach(([x, y, r]) => E(c, x, y, r, r * .7, '#66744a', 0)) }); L(c, [37, 14, 35, 23], LIN, 3); });
    nuevo('calamar', 'Calamar tímido', 'c', 2, '', [15, 60], 'Si lo miras mucho, tinta.', (c, f) => {
        const w = i => Math.sin(f + i) * 5; [-14, -8, -2, 4, 10].forEach((y, i) => { const p = [-8, y, -28, y + w(i), -40, y * 1.4 - w(i) * .5, -50, y * 1.8 - w(i), -56, y * 1.8 + w(i)]; Q(c, p, null, LIN, 9, true); Q(c, p, null, i % 2 ? '#f59ab5' : '#ffb3c7', 5, true); });
        P(c, [30, -8, 52, -24, 58, 0, 52, 24, 30, 8], '#f59ab5'); Q(c, [-12, -16, 20, -24, 56, 0, 20, 24, -12, 16, -20, 0, -12, -16], V(c, -20, 20, '#ffd0dd', '#ff9fba')); [[20, -8], [30, 4], [16, 8], [36, -4]].forEach(([x, y]) => E(c, x, y, 2.6, 2.6, '#f2769a', 0)); ojo(c, -4, -6, 6.5); ojo(c, -4, 9, 6.5); E(c, 6, 2, 4, 2.6, 'rgba(240,70,110,.5)', 0);
    });
    nuevo('anguila', 'Anguila eléctrica', 'p', 2, '', [60, 180], 'Carga celulares por un módico precio.', (c, f) => {
        const pt = serpiente(c, f, 34, -58, 13, 11, 3, k => ['#37c0c9', '#2ca5b5'][Math.floor(k * 12) % 2], 7); [6, 14, 22, 29].forEach(i => { const [x, y, r] = pt(i); E(c, x, y + r * .4, 2, 1.6, '#e9ffb0', 0); }); const [x, y] = pt(0); E(c, x + 5, y, 16, 13, V(c, y - 13, y + 13, '#5fdde0', '#2ca5b5')); ojo(c, x + 9, y - 4, 5.5); boca(c, x + 15, y + 5, 5);
        [[-34, -26], [2, 28], [28, -30]].forEach(([a, b], i) => { if (Math.sin(f * 2 + i * 2) > -.3) P(c, [a, b - 9, a + 7, b - 9, a + 2, b - 1, a + 8, b - 1, a - 3, b + 11, a, b + 2, a - 6, b + 2], '#ffe14a', LIN, 2); });
    });
    nuevo('linterna', 'Pez linterna', 'p', 2, 'n', [14, 48], 'Perdió las llaves hace tres años y sigue buscando.', (c, f) => {
        const b = Math.sin(f) * 3; brillo(c, 44, -34 + b, 34, '255,240,140', .85); const w = Math.sin(f); c.save(); c.translate(-32, 0); c.scale(1 - .16 * Math.abs(w), 1); Q(c, [0, -5, -14, -22, -22, -10, -26, 0, -22, 10, -14, 22, 0, 5], '#5a4a86'); c.restore(); Q(c, [-20, -20, -14, -40, -4, -26, 2, -38, 10, -24], '#5a4a86');
        Q(c, [12, -24, 16, -52, 34, -46, 42, -44, 44, -36 + b], null, LIN, 4, true); E(c, 44, -33 + b, 7, 7, '#fff3a0'); Q(c, [38, 2, 34, -30, 0, -30, -26, -26, -36, 0, -28, 28, 2, 29, 32, 30, 38, 10, 24, 14, 14, 8, 22, 0, 38, 2], V(c, -30, 30, '#7d69b3', '#4d3d78')); [[17, 8, 1], [23, 6, 1], [30, 4, 1], [19, 11, -1], [26, 13, -1], [33, 12, -1]].forEach(([x, y, s]) => P(c, [x - 3, y, x + 3, y, x, y + s * 7], '#fff', LIN, 1.5)); ojo(c, 14, -10, 8.5); [[-14, -10], [-20, 4], [-6, 14]].forEach(([x, y]) => E(c, x, y, 2.6, 2.6, '#a994e0', 0));
    });
    nuevo('pulpo', 'Pulpo DJ', 'r', 2, '', [30, 110], 'Ocho brazos, ocho discos, cero descansos.', (c, f) => {
        [-34, -24, -13, -4, 5, 14, 24, 34].forEach((x, i) => { const w = Math.sin(f + i) * 5, p = [x * .6, 10, x + w, 24, x * 1.1, 32, x * 1.2 - w, 42, x * 1.4 + w, 40]; Q(c, p, null, LIN, 12, true); Q(c, p, null, i % 2 ? '#e0559a' : '#ef6fae', 7.5, true); });
        E(c, 0, -10, 29, 28, V(c, -38, 18, '#ff94c8', '#e0559a')); E(c, -12, -26, 6, 4, 'rgba(255,255,255,.55)', 0); c.beginPath(); c.arc(0, -12, 31, PI * 1.08, PI * 1.92); fin(c, null, LIN, 8); c.beginPath(); c.arc(0, -12, 31, PI * 1.08, PI * 1.92); fin(c, null, '#3fd0ff', 3.6); [-30, 30].forEach(x => R(c, x - 6, -18, 12, 20, 5, '#3fd0ff')); ojo(c, -9, -8, 7); ojo(c, 11, -8, 7); boca(c, 1, 5, 6);
        [[-46, 34, 1], [47, 34, -1]].forEach(([x, y, s]) => { c.save(); c.translate(x, y); c.rotate(f * s); E(c, 0, 0, 12, 12, '#222a44'); E(c, 0, 0, 7.5, 7.5, null, '#4a5680', 1.5); E(c, 0, 0, 4, 4, '#ffd23e', 0); L(c, [0, -10, 0, -6], '#8b98c0', 2); c.restore(); });
    });

    // ---- Legendarios ----
    nuevo('carpa', 'Carpa dorada', 'l', -1, '', [60, 130], 'Cumple deseos, siempre que sean pequeños.', (c, f) => {
        brillo(c, 0, 0, 62, '255,215,90', .6); pez(c, f, { l: 46, a: 25, col: '#ffb81f', panza: '#fff0a8', aleta: '#ff8f1f', cola: 'velo', dorso: 'alta', ojo: 7, patron: (c, l, a) => escamas(c, l, a, '#e38a0c') }); Q(c, [40, 5, 50, 10, 46, 20], null, '#e38a0c', 2.6, true); P(c, [15, -27, 13, -39, 20, -33, 26, -42, 30, -32, 37, -36, 33, -23], '#ffe14a', LIN, 2.4); E(c, 25, -29, 2.4, 2.4, '#ff4b6e', 0); [[-34, -30], [34, 28], [-8, 36]].forEach(([x, y], i) => estrella(c, x, y, 5 + 2.5 * Math.sin(f + i * 2), '#fff6c2'));
    });
    nuevo('narval', 'Narval de cristal', 'l', 2, 'd', [180, 420], 'Su cuerno atrapa el sol y lo guarda para la noche.', (c, f) => {
        brillo(c, 0, 0, 62, '150,230,255', .55); const w = Math.sin(f) * 5; Q(c, [-40, 2, -50, -4 + w, -62, -16 + w, -54, 0 + w, -58, 2 + w, -56, 4 + w, -62, 18 + w, -48, 8 + w, -38, 8], '#8fd6f2'); Q(c, [-4, 16, -14, 34, -20, 32, -14, 22, -12, 14], '#8fd6f2');
        P(c, [30, -13, 64, -36, 35, -5], H(c, 30, 64, '#fff3b8', '#ffffff')); [[37, -15], [44, -20], [51, -25]].forEach(([x, y]) => L(c, [x - 1, y - 2, x + 2, y + 4], '#e0b84a', 2)); Q(c, [40, 2, 38, -24, 8, -24, -26, -22, -46, 4, -20, 24, 10, 22, 38, 20, 40, 2], V(c, -24, 22, '#c9f1ff', '#9adcf7', '#ffffff')); c.save(); c.globalAlpha = .75; P(c, [-18, -14, -4, -20, 2, -8, -12, -2], '#e9fbff', '#7cc8e8', 1.6); P(c, [2, -20, 16, -19, 12, -7, 2, -8], '#b3e8fb', '#7cc8e8', 1.6); P(c, [-30, -6, -18, -14, -12, -2, -24, 4], '#a5e0f6', '#7cc8e8', 1.6); c.restore();
        ojo(c, 24, -4, 6.5); boca(c, 32, 5, 6); E(c, 18, 6, 4, 2.6, 'rgba(255,140,170,.5)', 0); [[-28, -30], [10, 32], [56, 8]].forEach(([x, y], i) => { const r = 5 + 2.5 * Math.sin(f + i * 2); P(c, [x, y - r, x + r * .3, y - r * .3, x + r, y, x + r * .3, y + r * .3, x, y + r, x - r * .3, y + r * .3, x - r, y, x - r * .3, y - r * .3], '#fff', 0); });
    });
    nuevo('dragon', 'Dragón de la aurora', 'l', 2, 'n', [300, 900], 'Dicen que la aurora del cielo es su reflejo.', (c, f) => {
        brillo(c, 0, 0, 64, '110,255,200', .45); const A = [[94, 240, 170], [80, 205, 240], [165, 130, 255], [255, 125, 205]], mez = k => { const q = k * 2.999, i = Math.floor(q), z = q - i, a = A[i], b = A[i + 1]; return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * z))})`; };
        const N = 34, on = i => Math.sin(i / N * 9 + f) * 17 * (.35 + i / N * .65); for (let i = 3; i < 32; i += 3) { const x = 30 - 88 * i / N, y = on(i); P(c, [x + 5, y - 6, x - 3, y - 19 + i * .25, x - 5, y - 5], '#ffe58a', LIN, 2); } const pt = serpiente(c, f, 30, -58, 17, 11, 3, mez, 9); for (let i = 2; i < 30; i += 3) { const [x, y, r] = pt(i); E(c, x, y + r * .45, r * .5, r * .28, 'rgba(255,255,255,.6)', 0); } { const [x, y] = pt(N); Q(c, [x, y - 2, x - 12, y - 14, x - 10, y, x - 12, y + 14, x, y + 2], '#ff9fe0', LIN, 2.4); }
        const [x, y] = pt(0); c.save(); c.translate(x + 6, y); [-1, 1].forEach(s => Q(c, [-4, -9, -8 + s * 5, -24, -14 + s * 7, -30, -2 + s * 6, -22, 3 + s * 2, -10], '#fff0b8', LIN, 2.2)); [[-14, -6], [-17, 3], [-13, 11]].forEach(([a, b]) => P(c, [a + 6, b - 5, a - 9, b - 1, a + 6, b + 5], '#ff9fe0', LIN, 2)); Q(c, [-12, -10, 4, -17, 14, -8, 30, -8, 30, 2, 30, 11, 12, 11, -8, 15, -14, 2, -14, -6, -12, -10], V(c, -14, 13, '#a5ffd6', '#4fd6a0')); [-1, 1].forEach(s => Q(c, [26, 3, 34, 6 + s * 8 + Math.sin(f) * 3, 42, s * 9 + 4], null, '#ffe58a', 2.4, true)); E(c, 25, -3, 1.7, 1.4, LIN, 0); ojo(c, 7, -4, 6); boca(c, 20, 4, 6); c.restore();
    });

    // ---- Copias ya dibujadas (para no repetir todo el dibujo en cada cuadro) ----
    const FASES = 10, guardadas = new Map();
    function copia(id, f, esc, sombra) {
        const k = Math.floor((((f / (PI * 2)) % 1) + 1) % 1 * FASES), e = Math.round(esc * 20) / 20 || .05, q = id + '|' + k + '|' + e + (sombra || ''); let c = guardadas.get(q); if (c) return c;
        if (guardadas.size > 700) guardadas.clear(); c = document.createElement('canvas'); c.width = Math.ceil(160 * e); c.height = Math.ceil(130 * e); const g = c.getContext('2d'); g.scale(e, e); g.translate(80, 65); K[id].d(g, k / FASES * PI * 2);
        if (sombra) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = sombra; g.fillRect(0, 0, c.width, c.height); } guardadas.set(q, c); return c;
    }
    // res = píxeles de pantalla por unidad; esc = tamaño; dir = 1 derecha, -1 izquierda
    function pinta(c, id, x, y, esc, dir, f, res, sombra) { const i = copia(id, f, Math.min(4, esc * (res || 1)), sombra); c.save(); c.translate(x, y); c.scale(dir < 0 ? -1 : 1, 1); c.drawImage(i, -80 * esc, -65 * esc, 160 * esc, 130 * esc); c.restore(); }
    const fotos = {}; function foto(id, sombra) { const k = id + (sombra ? 1 : 0); return fotos[k] || (fotos[k] = copia(id, .6, 1.4, sombra ? '#0b2f56' : '').toDataURL()); }

    // ===================== MUEBLES PARA LA CABAÑA =====================
    // Se agregan al catálogo de cabana-muebles.js. Los acuarios reciben en a() la lista de peces de su dueño.
    const DEMO = ['copito', 'payaso', 'trucha'];
    // Peces nadando dentro de un rectángulo de agua
    function nadan(c, t, L0, x, y, w, h, esc) {
        const lista = (L0 && L0.length ? L0 : DEMO).slice(0, 8); c.save(); c.beginPath(); c.roundRect(x, y, w, h, 3); c.clip(); const res = c.getTransform().a;
        lista.forEach((id, i) => {
            const g = K[id].r === 'l' ? 1.25 : 1, a = t * .008 + i * PI * 2 / lista.length + .4, m = w / 2 - 62 * esc * g, px = x + w / 2 + Math.sin(a) * m, filas = Math.min(lista.length, 4), py = y + h * (.2 + .55 * ((i * 3 % filas) + (i > 3 ? .95 : .4)) / filas) + Math.sin(t * .03 + i * 2) * 2.5; // al dar la vuelta el pez se ve de frente un momento
            const d = Math.cos(a), an = Math.max(.25, Math.min(1, Math.abs(d) * 4)); c.save(); c.translate(px, py); c.scale(an, 1); pinta(c, id, 0, 0, esc * g, d, t * .1 + i, Math.abs(res) || 1); c.restore();
        });
        c.restore();
    }
    function agua(c, t, x, y, w, h, n) { for (let i = 0; i < n; i++) { const q = (t * .45 + i * 23) % h; E(c, x + w * (.15 + (i * 37 % 70) / 100) + Math.sin(q * .15 + i) * 2, y + h - q, 1.6 + i % 2, 1.6 + i % 2, 'rgba(255,255,255,.65)', 0); } }
    const alga = (c, x, y, h, t, col) => { const s = Math.sin(t * .04 + x) * 5; Q(c, [x, y, x + s, y - h * .5, x + s * .5, y - h], null, col, 4.5, true); Q(c, [x + 7, y, x + 7 + s, y - h * .3, x + 8 + s, y - h * .6], null, tono(col, .2), 4, true); };
    if (typeof CabanaMuebles !== 'undefined') {
        const M = CabanaMuebles.M, col = ['#7d4a26', '#26324d', '#eef2f7', '#2f7fd6'], pon = (id, n, k, w, h, cl, como, d, x) => { M[id] = Object.assign({ id, n, cat: 'premios', p: 0, k, w, h, col: cl, como, d }, x); };
        const mueble = (c, k, w, h) => { R(c, -w / 2, -h, w, h, 4, V(c, -h, 0, tono(k, .12), tono(k, -.15))); const n = Math.round(w / 62), q = (w - 12) / n; for (let i = 0; i < n; i++) { R(c, -w / 2 + 6 + i * q + 2, -h + 7, q - 4, h - 14, 3, tono(k, .1), tono(k, -.4), 2); E(c, -w / 2 + 6 + (i + .5) * q, -h / 2, 2.8, 2.8, ORO, LIN, 1.5); } };
        pon('acuario', 'Acuario', 'f', 158, 128, col, 'Atrapa 3 especies en la Laguna Helada', (c, k) => {
            mueble(c, k, 150, 40); R(c, -76, -120, 152, 80, 5, V(c, -120, -40, '#a5ebff', '#3aa6e0', '#1f74bd')); Q(c, [-74, -42, -74, -52, -50, -52, -20, -56, 10, -50, 50, -46, 74, -52, 75, -48, 74, -42], '#f2d08a', LIN, 2); E(c, 42, -50, 11, 8, '#8b98b0', LIN, 2); E(c, 54, -47, 7, 5, '#a9b5c9', LIN, 2); R(c, -79, -127, 158, 11, 4, '#39465f');
        }, { sup: -122, luz: [0, -80, 110], a(c, t, k, peces) { alga(c, -58, -50, 40, t, '#2f9466'); alga(c, 24, -50, 28, t, '#43b581'); nadan(c, t, peces, -73, -115, 146, 72, .27); agua(c, t, -70, -114, 140, 62, 5); L(c, [-66, -108, -66, -78], 'rgba(255,255,255,.55)', 4); } });
        pon('acuario_grande', 'Acuario gigante', 'f', 262, 190, col, 'Atrapa 12 especies en la Laguna Helada', (c, k) => {
            mueble(c, k, 252, 42); R(c, -127, -180, 254, 138, 6, V(c, -180, -42, '#a5ebff', '#2f9be0', '#14538f')); Q(c, [-125, -44, -125, -58, -90, -56, -40, -64, 0, -54, 60, -46, 125, -60, 126, -52, 125, -44], '#f2d08a', LIN, 2);
            R(c, 58, -84, 34, 30, 2, '#c9b18a', LIN, 2); [52, 84].forEach(x => { R(c, x, -96, 14, 42, 2, '#dcc59c', LIN, 2); P(c, [x - 3, -96, x + 7, -110, x + 17, -96], '#e2574c', LIN, 2); }); c.beginPath(); c.roundRect(68, -72, 14, 18, [7, 7, 0, 0]); fin(c, '#3a4a6a', LIN, 2); [[-100, '#ff7a8a'], [-86, '#ffb04a']].forEach(([x, q]) => { [-9, 0, 9].forEach(a => { L(c, [x, -56, x + a * .8, -76 + Math.abs(a)], LIN, 8); L(c, [x, -56, x + a * .8, -76 + Math.abs(a)], q, 4.5); }); }); R(c, -131, -189, 262, 13, 5, '#39465f');
        }, { sup: -184, luz: [0, -110, 170], a(c, t, k, peces) { alga(c, -58, -60, 64, t, '#2f9466'); alga(c, 28, -52, 48, t, '#43b581'); alga(c, 108, -54, 58, t, '#2f9466'); nadan(c, t, peces, -123, -174, 246, 126, .42); agua(c, t, -118, -172, 236, 116, 9); L(c, [-114, -164, -114, -118], 'rgba(255,255,255,.55)', 5); L(c, [-103, -164, -103, -146], 'rgba(255,255,255,.45)', 4); } });
        pon('carpa_oro', 'Monumento a la Carpa', 'f', 124, 154, ['#2f7fd6', '#9a63d1', '#43b581'], 'Completa el álbum de la Laguna Helada', (c, k) => {
            brillo(c, 0, -104, 62, '255,214,90', .5); R(c, -46, -14, 92, 14, 3, V(c, -14, 0, tono(k, .2), tono(k, -.2))); R(c, -36, -46, 72, 34, 3, V(c, -46, -12, tono(k, .15), k)); R(c, -42, -54, 84, 10, 3, tono(k, .3)); R(c, -22, -39, 44, 18, 3, ORO, LIN, 2); c.fillStyle = LIN; c.font = '800 13px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('24 / 24', 0, -25.5); L(c, [-4, -54, -6, -76], LIN, 9); L(c, [-4, -54, -6, -76], ORO, 5); c.save(); c.translate(6, -102); c.rotate(-.18); c.scale(.95, .95); K.carpa.d(c, .9); c.restore();
        }, { fijo: 1 });
    }

    const limpia = (L, n) => Array.isArray(L) ? Array.from(new Set(L.filter(id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(K, id)))).slice(0, n || 8) : [];
    return { PECES, K, RAREZAS, pinta, foto, limpia, LIN, E, R, P, L, Q, V, brillo, tono };
})();
