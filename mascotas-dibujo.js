// Mascotas robot del mundo 2D: cómo se dibuja cada una, la comida y sus muebles para la cabaña.
// Todo está dibujado con código, salvo Yefito, que usa yefito-sprite.png. La lógica está en mascotas.js.
//
// Cada mascota se dibuja mirando a la derecha, con el origen en el suelo entre sus patas, en una caja de unos 60 × 60.
// o = { t: cuadro de animación, v: velocidad de 0 a 1, d: dormida, f: feliz, s: triste }
const MascotasDibujo = (function () {
    const LIN = '#232a3d', PI = Math.PI, sin = Math.sin, cos = Math.cos;
    const tono = (hex, n) => { const v = parseInt(hex.slice(1), 16), q = i => { const k = (v >> i) & 255; return Math.max(0, Math.min(255, Math.round(k + (n > 0 ? 255 - k : k) * n))); }; return `rgb(${q(16)},${q(8)},${q(0)})`; };

    // ---- Pinceles ----
    const fin = (c, f, s, w) => { if (f) { c.fillStyle = f; c.fill(); } if (s !== 0) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = s || LIN; c.lineWidth = w || 2.2; c.stroke(); } };
    const E = (c, x, y, rx, ry, f, s, w, g) => { c.beginPath(); c.ellipse(x, y, rx, ry, g || 0, 0, PI * 2); fin(c, f, s, w); };
    const R = (c, x, y, w, h, r, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, r); fin(c, f, s, lw); };
    const P = (c, p, f, s, w) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); fin(c, f, s, w); };
    // Curva suave: M x y, luego grupos de 4 (control y destino)
    const Q = (c, p, f, s, w, abre) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); if (!abre) c.closePath(); fin(c, f, s, w); };
    // Tubo con borde (patas, colas, antenas)
    const T = (c, p, col, w) => { Q(c, p, null, LIN, w + 3.6, true); Q(c, p, null, col, w, true); };
    const luz = (c, y0, y1, col, n) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, tono(col, .35)); g.addColorStop(.45, col); g.addColorStop(1, tono(col, n || -.2)); return g; };
    const brillo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

    // Pantalla oscura con ojos encendidos: la expresión de todas las mascotas
    function cara(c, x, y, w, h, K, o, r) {
        R(c, x - w / 2, y - h / 2, w, h, r || h * .42, '#0e1526'); c.save(); c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, r || h * .42); c.clip();
        c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.ellipse(x - w * .2, y - h * .5, w * .5, h * .4, 0, 0, 7); c.fill(); c.restore();
        const e = w * .21, k = K.ojo, cx = x + w * .05; c.strokeStyle = c.fillStyle = k; c.lineCap = 'round'; c.lineWidth = 2;
        for (const s of [-1, 1]) {
            const q = cx + s * e; c.beginPath();
            if (o.d || o.t % 190 < 7) { c.moveTo(q - 2.6, y + .5); c.quadraticCurveTo(q, y + (o.d ? 2.6 : .5), q + 2.6, y + .5); c.stroke(); }
            else if (o.f) { c.arc(q, y + 1.2, 2.8, PI * 1.08, PI * 1.92); c.stroke(); }
            else { c.ellipse(q, y - .3, 2.1, h * .2, 0, 0, 7); c.fill(); if (o.s) { c.strokeStyle = '#0e1526'; c.lineWidth = 3; c.beginPath(); c.moveTo(q - 4, y - h * .2 + (s < 0 ? 1.6 : -1.6)); c.lineTo(q + 4, y - h * .2 + (s < 0 ? -1.6 : 1.6)); c.stroke(); c.strokeStyle = k; c.lineWidth = 2; } }
        }
        if (!o.d) { c.lineWidth = 1.4; c.beginPath(); if (o.s) c.arc(cx, y + h * .4, 2.2, PI * 1.15, PI * 1.85); else c.arc(cx, y + h * .16, o.f ? 2.8 : 2, .25, PI - .25); c.stroke(); }
    }
    // Pata que camina. f = fase; dormida, queda recogida
    const pata = (c, x, y, f, o, K, atras) => { const p = o.t * .32 + f, dx = o.d ? 3 : sin(p) * 6 * o.v, dy = o.d ? -1 : -Math.max(0, cos(p)) * 4 * o.v; T(c, [x, y, x + dx * .2, (y + dy) / 2, x + dx, dy - 4], atras ? '#454e63' : '#5b657c', 4); R(c, x + dx - 4.5, dy - 6, 10, 6, 3, atras ? tono(K.acc, -.25) : K.acc, LIN, 2); };
    const oreja = (c, x, y, r, col) => { E(c, x, y, r, r, col); E(c, x, y, r * .5, r * .5, '#3b4459', 0); };

    // ---- Colores: carcasa, detalle y luz de los ojos ----
    const COL = [['Cielo', '#f3f6fb', '#36b0ff', '#6fe3ff'], ['Miel', '#f5f4ee', '#ffb01a', '#ffe06a'], ['Menta', '#eaf7f1', '#27bd86', '#7dffcf'], ['Chicle', '#fff0f6', '#ff66a8', '#ffb0da'], ['Lava', '#f7eeea', '#f5512f', '#ffb277'], ['Uva', '#f0ebfd', '#8557ee', '#cdb0ff'], ['Noche', '#46506a', '#1fc7e6', '#86f5ff'], ['Oro', '#ffd968', '#d8860b', '#fff2a8']].map(([n, cas, acc, ojo]) => ({ n, cas, acc, ojo }));

    // ---- Mascotas ----
    const X = {};
    const nueva = (id, n, tipo, p, ci, gorro, d, x) => { X[id] = Object.assign({ id, n, tipo, p, ci, gorro, d, sube: 0 }, x); };

    nueva('yefito', 'Yefito', 'Robot con alas', 0, 0, [0, -44], null, { sube: 5, fav: 'helado', dice: 'Tu primer compañero. Siempre está contigo y no cuesta nada.' });

    nueva('bit', 'Bit', 'Perrito robot', 150, 1, [14, -48], (c, K, o) => {
        const b = o.d ? 7 : -Math.abs(sin(o.t * .32)) * 2 * o.v, w = o.d ? 0 : sin(o.t * (o.f ? .5 : .16)) * (o.s ? 1 : 5);
        c.save(); c.translate(0, b); T(c, [-19, -25, -27, -29, -27 + w, -40], '#5b657c', 3); E(c, -27 + w, -41, 3.6, 3.6, K.ojo); c.restore();
        if (!o.d) { pata(c, -9, -14 + b, 2.6, o, K, true); pata(c, 13, -14 + b, 0, o, K, true); }
        c.save(); c.translate(0, b); R(c, -22, -29, 38, 20, 9, luz(c, -29, -9, K.cas)); R(c, -11, -29, 12, 20, 2, K.acc, LIN, 1.8); E(c, -5, -19, 3, 3, '#fff', 0); c.restore();
        pata(c, -15, -12 + b, 0, o, K); pata(c, 8, -12 + b, 2.6, o, K);
        c.save(); c.translate(0, b + (o.d ? 5 : sin(o.t * .06) * .7 + (o.s ? 4 : 0)));
        R(c, 7, -24, 12, 5, 2.5, K.acc, LIN, 1.8); R(c, -2, -49, 33, 27, 11, luz(c, -49, -22, K.cas)); R(c, 25, -36, 10, 11, 5, tono(K.cas, -.05)); E(c, 33.5, -33.5, 2.8, 2.4, LIN, 0);
        cara(c, 15, -36, 23, 16, K, o); c.save(); c.translate(1, -47); c.rotate(o.s ? .1 : .32 + sin(o.t * .32) * .18 * o.v); R(c, -6, -2, 10, 20, 5, K.acc); c.restore();
        if (o.f && !o.d) Q(c, [27, -25, 27, -18, 30, -18, 33, -18, 33, -25], '#ff7f9b', LIN, 1.6); c.restore();
    }, { fav: 'galleta', dice: 'Mueve la antena cuando te ve. Le encantan las galletas de tuerca.' });

    nueva('data', 'Data', 'Gata robot', 150, 5, [13, -49], (c, K, o) => {
        const b = o.d ? 7 : -Math.abs(sin(o.t * .32)) * 1.5 * o.v, w = sin(o.t * .07) * (o.d ? 1 : 5);
        c.save(); c.translate(0, b); if (o.d) T(c, [-16, -13, -30, -6, -14, -5, -2, -4, 6, -7], K.acc, 4.5); else { T(c, [-17, -24, -34, -24, -28, -38, -24 + w, -50, -32 + w, -54], K.acc, 4.5); E(c, -32 + w, -54, 3, 3, K.ojo); } c.restore();
        if (!o.d) { pata(c, -9, -14 + b, 2.6, o, K, true); pata(c, 12, -14 + b, 0, o, K, true); }
        c.save(); c.translate(0, b); Q(c, [-20, -12, -23, -30, -6, -29, 6, -27, 15, -28, 20, -18, 15, -10, 0, -7, -20, -12], luz(c, -29, -8, K.cas)); [-11, -4, 3].forEach(x => Q(c, [x, -28, x + 2, -23, x, -19], null, K.acc, 2.4, true)); c.restore();
        pata(c, -14, -12 + b, 0, o, K); pata(c, 8, -12 + b, 2.6, o, K);
        c.save(); c.translate(0, b + (o.d ? 6 : sin(o.t * .05) * .7 + (o.s ? 3 : 0)));
        const g = o.s ? .28 : 0; [[1, -1], [24, 1]].forEach(([x, s]) => { c.save(); c.translate(x, -41); c.rotate(s * g); P(c, [-6, 0, s * 2 - 1, -17, 7, -2], luz(c, -17, 0, K.cas)); P(c, [-2.5, -3, s * 2 - .6, -11, 3.5, -4], K.acc, 0); c.restore(); });
        E(c, 13, -34, 17.5, 13.5, luz(c, -48, -20, K.cas)); cara(c, 15, -34, 24, 15, K, o); P(c, [23, -27.5, 27, -27.5, 25, -25], K.acc, LIN, 1.4);
        [[-1, -29, -7], [0, -25, -5], [29, -29, 7], [28, -25, 5]].forEach(([x, y, d]) => Q(c, [x, y, x + d / 2, y - .5, x + d, y + (y > -27 ? 1.5 : -1)], null, LIN, 1.3, true)); c.restore();
    }, { fav: 'helado', dice: 'Curiosa y elegante. Hace como que no te sigue, pero siempre llega.' });

    nueva('pingo', 'Pingo', 'Pingüino robot', 300, 0, [3, -52], (c, K, o) => {
        const g = o.d ? 0 : sin(o.t * .3) * .1 * o.v, b = o.d ? 3 : 0, al = o.d ? .1 : .35 + sin(o.t * (o.f ? .5 : .3)) * (o.f ? .5 : .3) * Math.max(o.v, o.f ? 1 : 0);
        [-1, 1].forEach(s => { const p = Math.max(0, sin(o.t * .3 + (s > 0 ? PI : 0))) * 4 * o.v; E(c, s * 8 + 2, -3 - p, 7.5, 3.6, '#ff9d2e'); });
        c.save(); c.translate(0, -4 + b); c.rotate(g); c.save(); c.translate(17, -27); c.rotate(-al); E(c, 1, 9, 4.5, 12, tono(K.acc, -.2)); c.restore();
        Q(c, [-18, -14, -20, -48, 2, -49, 23, -48, 20, -14, 18, 1, 1, 1, -17, 1, -18, -14], luz(c, -49, 0, K.acc)); Q(c, [-8, -12, -10, -30, 5, -31, 18, -30, 17, -12, 15, -2, 4, -2, -7, -2, -8, -12], K.cas, 0);
        E(c, 5, -12, 4, 4, '#dfe6f0', LIN, 1.6); c.fillStyle = K.ojo; c.fillRect(3.6, -14.5, 2.8, 5); cara(c, 5, -34, 25, 16, K, o); P(c, [13, -28, 24, -25.5, 13, -23], '#ff9d2e', LIN, 1.8);
        c.save(); c.translate(-15, -27); c.rotate(al); E(c, -1, 10, 5, 13, K.acc); c.restore(); T(c, [1, -48, 0, -54, -3, -56], '#5b657c', 2); E(c, -3, -57, 2.8, 2.8, K.ojo); c.restore();
    }, { fav: 'helado', dice: 'Camina de lado a lado y aplaude con las aletas. Nació en la Plaza Nevada.' });

    nueva('resorte', 'Resorte', 'Conejo robot', 300, 3, [6, -44], (c, K, o) => {
        const s = o.d ? 0 : Math.abs(sin(o.t * .2)) * o.v, y = o.d ? 5 : -s * 15, q = o.s ? .9 : .12 + s * .55;
        const muelle = (x, h) => { for (let i = 0; i < 3; i++) Q(c, [x - 5, -4 - h * i / 3, x, -2 - h * (i + .5) / 3, x + 5, -4 - h * (i + .5) / 3], null, i % 2 ? '#5b657c' : '#7d879c', 2.6, true); };
        if (!o.d) { muelle(-8, 9 - y); muelle(9, 9 - y); } [-9, 9].forEach(x => R(c, x - 6, -6 + (o.d ? 0 : y * .35), 15, 6, 3, K.acc, LIN, 2));
        c.save(); c.translate(0, y - 3); E(c, -19, -15, 5.5, 5.5, '#fff'); E(c, -1, -18, 18, 14.5, luz(c, -33, -4, K.cas)); E(c, -3, -13, 6, 5, tono(K.acc, .55), 0);
        [[-2, -1], [8, 0]].forEach(([x, i]) => { c.save(); c.translate(x, -40); c.rotate(-q + i * .14 + sin(o.t * .06 + i) * .04); R(c, -4.5, -27, 9, 29, 4.5, luz(c, -27, 0, K.cas)); R(c, -1.8, -22, 3.6, 18, 1.8, K.acc, 0); c.restore(); });
        E(c, 8, -32, 16.5, 13.5, luz(c, -46, -19, K.cas)); cara(c, 11, -32, 22, 15, K, o); R(c, 13, -21, 3.2, 4.6, 1, '#fff', LIN, 1.3); R(c, 16.2, -21, 3.2, 4.6, 1, '#fff', LIN, 1.3); c.restore();
    }, { fav: 'galleta', dice: 'Tiene muelles en vez de patas: no camina, rebota.' });

    nueva('solar', 'Solar', 'Tortuga robot', 450, 2, [28, -38], (c, K, o) => {
        const m = o.d ? 5 : -Math.abs(sin(o.t * .22)) * 1.2 * o.v, ca = o.d ? -11 : o.s ? -3 : sin(o.t * .05); if (!o.d) { pata(c, -13, -11, 2.6, o, K, true); pata(c, 13, -11, 0, o, K, true); }
        c.save(); c.translate(0, m); T(c, [-24, -11, -30, -10, -32, -7], K.cas, 3); c.save(); c.translate(ca, o.d ? 3 : o.s ? 5 : 0); T(c, [12, -14, 20, -14, 24, -20], tono(K.cas, -.15), 7); R(c, 14, -38, 27, 22, 10, luz(c, -38, -16, K.cas)); cara(c, 29, -27, 20, 14, K, o); c.restore();
        R(c, -26, -16, 47, 8, 4, tono(K.cas, -.1)); Q(c, [-25, -14, -27, -43, -2, -43, 22, -43, 21, -14], luz(c, -43, -14, K.acc)); c.save(); c.beginPath(); c.moveTo(-23, -15); c.quadraticCurveTo(-24, -41, -2, -41); c.quadraticCurveTo(20, -41, 19, -15); c.clip();
        [[-19, -36], [-8, -36], [3, -36], [-19, -25.5], [-8, -25.5], [3, -25.5]].forEach(([x, y], i) => { R(c, x, y, 9.5, 9, 2, '#1b3f8f', '#dfeaff', 1.2); c.fillStyle = 'rgba(255,255,255,' + (.18 + .3 * Math.max(0, sin(o.t * .04 - i * .6))) + ')'; c.fillRect(x + 1, y + 1, 7.5, 3); }); c.restore(); c.restore();
        pata(c, -18, -9 + m, 0, o, K); pata(c, 9, -9 + m, 2.6, o, K);
    }, { fav: 'bateria', lenta: true, dice: 'Carga energía con su caparazón: se cansa la mitad que las demás.' });

    nueva('zumbi', 'Zumbi', 'Abeja dron', 600, 1, [11, -41], (c, K, o) => {
        const a = o.d ? .2 : sin(o.t * 1.3) * .5; [[-6, -1], [2, 1]].forEach(([x, s]) => { c.save(); c.translate(x, -33); c.rotate(-.35 + s * .3 + a * s); c.globalAlpha *= .82; E(c, -3, -11, 7, 13, '#d8f4ff', LIN, 1.8); Q(c, [-3, -2, -4, -11, -3, -21], null, 'rgba(80,140,190,.6)', 1.2, true); c.restore(); });
        P(c, [-24, -21, -33, -18, -24, -15], '#8d97ab'); c.save(); c.beginPath(); c.ellipse(-3, -19, 23, 14.5, 0, 0, 7); c.fillStyle = luz(c, -34, -5, K.acc); c.fill(); c.clip(); c.fillStyle = '#2c3347'; [-19, -8].forEach(x => { c.beginPath(); c.ellipse(x, -19, 3.6, 17, .1, 0, 7); c.fill(); }); c.restore(); E(c, -3, -19, 23, 14.5, null);
        [-9, 1].forEach(x => T(c, [x, -6, x + 1, -3, x + 3 - 4 * o.v, -1], '#5b657c', 2)); [[7, -2], [15, 2]].forEach(([x, d], i) => { T(c, [x, -33, x + d, -42, x + d * 2.4 + 2, -45 + sin(o.t * .15 + i)], '#5b657c', 1.8); E(c, x + d * 2.4 + 2, -46 + sin(o.t * .15 + i), 2.7, 2.7, K.ojo); });
        E(c, 13, -23, 14.5, 13.5, luz(c, -37, -9, K.cas)); cara(c, 16, -23, 20, 14, K, o);
    }, { sube: 17, fav: 'pizza', dice: 'Vuela en zigzag y nunca pincha. Vigila las monedas desde el aire.' });

    nueva('pulpix', 'Pulpix', 'Pulpo robot', 800, 5, [3, -56], (c, K, o) => {
        [-15, -8, 0, 8, 15].forEach((x, i) => { const a = sin(o.t * .1 + i * 1.1) * (o.d ? 1 : 3 + 3 * o.v), z = -o.v * 6; T(c, [x, -20, x * 1.25 + a, -9, x * 1.15 + z - a, -1 - (i % 2) * 3], i % 2 ? tono(K.acc, -.18) : K.acc, 5.2); });
        Q(c, [-20, -22, -24, -54, 2, -55, 27, -54, 22, -22, 20, -14, 1, -14, -18, -14, -20, -22], luz(c, -55, -14, K.acc)); R(c, -20, -25, 42, 8, 4, K.cas); [-13, -4, 5, 14].forEach((x, i) => E(c, x, -21, 2, 2, (o.t / 14 | 0) % 4 === i ? K.ojo : '#5b657c', 0));
        E(c, -11, -44, 4.5, 3, 'rgba(255,255,255,.5)', 0, 1, -.6); cara(c, 4, -36, 30, 18, K, o); oreja(c, -19, -34, 4.6, K.cas);
    }, { sube: 8, fav: 'pizza', dice: 'Flota sobre cinco tentáculos. Dicen que toca cinco instrumentos a la vez.' });

    nueva('chispa', 'Chispa', 'Dragón robot', 1200, 4, [15, -54], (c, K, o) => {
        const a = o.d ? 1 : sin(o.t * .22) * .55, w = sin(o.t * .08) * 4, ala = (x, s, col) => { c.save(); c.translate(x, -31); c.scale(1, s); c.rotate(-.2 + a); Q(c, [0, 0, -8, -22, -26, -25, -21, -18, -24, -12, -17, -13, -16, -5, -9, -7, 0, 0], col); [[-26, -25], [-24, -12], [-16, -5]].forEach(p => Q(c, [0, 0, p[0] * .4, p[1] * .7, p[0], p[1]], null, LIN, 1.4, true)); c.restore(); };
        T(c, [-10, -13, -26, -8, -30, -18 + w], K.cas, 6); P(c, [-35, -18 + w, -30, -30 + w, -25, -18 + w], K.acc); ala(0, .9, tono(K.acc, -.25)); [-5, 8].forEach(x => { R(c, x - 4, -9, 10, 8, 4, tono(K.cas, -.12)); });
        Q(c, [-14, -14, -15, -34, 2, -34, 17, -34, 16, -14, 13, -3, 1, -3, -12, -3, -14, -14], luz(c, -34, -3, K.cas)); [-24, -18, -12].forEach((y, i) => R(c, 3 - i, y, 11, 5, 2.5, tono(K.acc, .3), LIN, 1.4)); T(c, [8, -23, 15, -21, 17 + w * .3, -17], K.cas, 3.6); ala(-6, 1, K.acc);
        P(c, [1, -49, -5, -62, 8, -53], '#ffe9b0'); P(c, [15, -53, 14, -65, 23, -52], '#ffe9b0'); R(c, -5, -54, 34, 25, 11, luz(c, -54, -29, K.cas)); R(c, 22, -41, 13, 11, 5, tono(K.cas, .05)); E(c, 31, -38, 1.3, 1.3, LIN, 0); cara(c, 12, -42, 22, 15, K, o); P(c, [-6, -45, -13, -49, -6, -38], K.acc);
        if (o.f && !o.d) { const f = 7 + sin(o.t * .7) * 2.5; Q(c, [36, -38, 40, -42, 36 + f * 1.9, -36, 40, -30, 36, -33], '#ff8a1f', 0); Q(c, [36, -37, 39, -39, 36 + f, -36, 39, -33, 36, -34], '#ffe36b', 0); }
    }, { sube: 13, fav: 'pizza', dice: 'Escupe chispas de pura alegría. Es la mascota más difícil de conseguir.' });

    nueva('bu', 'Bú', 'Fantasma holograma', 0, 6, [2, -53], (c, K, o) => {
        const f = i => sin(o.t * .12 + i) * 2.4; c.save(); c.globalAlpha *= .8 + sin(o.t * .09) * .08; const g = c.createLinearGradient(0, -52, 0, 0); g.addColorStop(0, tono(K.ojo, .5)); g.addColorStop(.6, K.ojo); g.addColorStop(1, K.acc);
        Q(c, [-19, -8 + f(0), -23, -51, 2, -52, 26, -51, 22, -8 + f(3), 17, 2 + f(1), 12, -6, 7, 3 + f(2), 1, -5, -5, 3 + f(3), -10, -6, -15, 2 + f(4), -19, -8 + f(0)], g, tono(K.acc, -.45)); c.globalAlpha *= .35; for (let y = -46; y < -6; y += 5) { c.fillStyle = '#fff'; c.fillRect(-16, y + (o.t * .12) % 5, 34, 1.1); } c.restore();
        c.save(); c.globalAlpha *= .85; [[-20, 1], [23, -1]].forEach(([x, s], i) => E(c, x + s * 1, -22 + f(i * 2), 5, 4, K.ojo, tono(K.acc, -.45), 2, s * .5)); c.restore(); cara(c, 4, -33, 27, 17, K, o);
    }, { sube: 9, fav: 'bateria', req: 'racha7', como: 'Entra 7 días seguidos', dice: 'Un holograma tímido. Solo aparece ante quien vuelve cada día.' });

    // Yefito: mismo dibujo de siempre. Dormido se le cierra el ojo.
    function yefito(c, img, o) {
        const w = img.naturalWidth / 4, h = img.naturalHeight / 3, n = o.d ? 4 : Math.floor(o.t / 4) % 12, k = 55 / .8, s = k / w; if (!w) return; c.save(); if (o.d) { c.translate(-4, -13); c.rotate(-1.15); } else c.translate(0, -31); c.drawImage(img, n % 4 * w, Math.floor(n / 4) * h, w, h, -k / 2, -k / 2, k, k);
        if (o.d) { const x = (268 - 192) * s, y = (146 - 192) * s; E(c, x, y - .6, 3.6, 5.6, '#0a1c45', 0); Q(c, [x - 2.6, y - .5, x, y + 2.2, x + 2.6, y - .5], null, '#6fe3ff', 1.8, true); } c.restore();
    }

    // ---- Comida ----
    const COMIDA = {
        galleta: { n: 'Galleta de tuerca', p: 5, h: 20, m: 0, d: c => { P(c, [-15, 0, -7.5, -13, 7.5, -13, 15, 0, 7.5, 13, -7.5, 13], luz(c, -13, 13, '#d99a52')); E(c, 0, 0, 5, 5, '#7a4a22'); [[-9, -4], [8, -6], [6, 8], [-6, 8], [-1, -9]].forEach(([x, y]) => E(c, x, y, 1.7, 1.7, '#5a3417', 0)); } },
        bateria: { n: 'Batería fresca', p: 12, h: 45, m: 0, d: c => { R(c, -4, -16, 8, 5, 1.5, '#c9d4e2'); R(c, -9, -12, 18, 27, 4, luz(c, -12, 15, '#35c46a')); R(c, -9, -12, 18, 7, 3, '#2c3347'); P(c, [2, -4, -5, 5, -1, 5, -2, 12, 5, 3, 1, 3], '#ffe36b', LIN, 1.4); } },
        helado: { n: 'Helado de aceite', p: 15, h: 30, m: 25, d: c => { P(c, [-8, 0, 8, 0, 0, 17], '#e0a25a'); E(c, 0, -3, 10, 8, '#8fd8ff'); E(c, 0, -10, 7.5, 6.5, '#ff9ac8'); E(c, 1, -16.5, 2.6, 2.6, '#f5512f', LIN, 1.6); } },
        pizza: { n: 'Pizza eléctrica', p: 25, h: 80, m: 15, d: c => { Q(c, [-14, -10, 0, -17, 14, -10, 9, 4, 0, 16, -9, 4, -14, -10], '#ffd25a'); Q(c, [-15, -10, 0, -19, 15, -10, 14, -5, 0, -12, -13, -5, -15, -10], '#c9813a'); [[-4, -4], [5, -3], [0, 5]].forEach(([x, y]) => E(c, x, y, 2.8, 2.8, '#e8453a', LIN, 1.3)); } }
    };
    const corazon = (c, x, y, s, col) => { c.save(); c.translate(x, y); c.scale(s, s); Q(c, [0, 6, -9, 0, -6, -5, -3, -8, 0, -3, 3, -8, 6, -5, 9, 0, 0, 6], col, '#fff', 1.6); c.restore(); };
    const pelota = (c, x, y, r, g) => { c.save(); c.translate(x, y); c.rotate(g || 0); E(c, 0, 0, r, r, '#ff5b5b'); Q(c, [-r, 0, 0, -r * .7, r, 0], null, '#fff', r * .28, true); Q(c, [-r, 0, 0, r * .7, r, 0], null, '#ffd23f', r * .22, true); E(c, 0, 0, r, r, null); c.restore(); };

    // ---- Muebles para la cabaña. cama = altura a la que se acuesta la mascota ----
    const telas = ['#36b0ff', '#ff66a8', '#27bd86', '#ffb01a', '#8557ee'];
    const mueble = (id, n, p, w, h, col, d, x) => { CabanaMuebles.M[id] = Object.assign({ id, n, cat: 'mascotas', p, k: 'f', w, h, col, d }, x); };
    mueble('masc_cama', 'Camita', 45, 92, 34, telas, (c, k) => { E(c, 0, -13, 46, 19, luz(c, -32, 6, k)); E(c, 2, -17, 34, 11, tono(k, -.35)); E(c, 2, -14, 32, 9, '#fff6e2', 0); [-34, -12, 12, 34].forEach(x => Q(c, [x, 2, x * 1.02, -3, x * .96, -7], null, tono(k, -.35), 1.8, true)); R(c, -11, -4, 22, 9, 3, '#fff'); [-5, 0, 5].forEach(x => E(c, x, .5, 1.5, 1.5, k, 0)); }, { cama: 11 });
    mueble('masc_carga', 'Base de carga', 90, 88, 30, telas, (c, k) => { E(c, 0, -7, 44, 14, '#5b657c'); E(c, 0, -12, 40, 12, luz(c, -24, 0, '#e8edf5')); E(c, 0, -13, 29, 8, '#16203a'); E(c, 0, -13, 24, 6, null, k, 3); P(c, [3, -18, -7, -12, -1, -12, -3, -8, 7, -14, 1, -14], '#ffe36b', 0); }, { cama: 13, luz: [0, -16, 70], a: (c, t, k) => { const q = (t * .012) % 1; c.save(); c.globalAlpha = 1 - q; c.beginPath(); c.ellipse(0, -13 - q * 26, 24 * (1 - q * .2), 6, 0, 0, 7); c.strokeStyle = k; c.lineWidth = 3; c.stroke(); c.restore(); } });
    mueble('masc_casita', 'Casita de robot', 0, 116, 112, telas, (c, k) => { R(c, -50, -70, 100, 70, 5, luz(c, -70, 0, '#e9eef6')); [-48, 42].forEach(x => [-62, -10].forEach(y => E(c, x + 3, y, 2, 2, '#8d97ab', 0))); P(c, [-50, -64, 0, -100, 50, -64], '#dfe6f0', 0); P(c, [-58, -66, 0, -108, 58, -66, 52, -58, 0, -96, -52, -58], k); c.beginPath(); c.moveTo(-28, 0); c.lineTo(-28, -30); c.arc(0, -30, 28, PI, 0); c.lineTo(28, 0); c.closePath(); fin(c, '#2b2140', LIN, 3); E(c, 0, -3, 26, 7, '#fff0cf', 0); R(c, -15, -80, 30, 13, 4, '#fff0cf'); corazon(c, 0, -73.5, .7, k); }, { cama: 4, como: 'Lleva una mascota al nivel 5' });
    mueble('masc_plato', 'Plato de tuercas', 25, 54, 26, telas, (c, k) => { [[-10, -16], [2, -19], [12, -15], [-2, -13]].forEach(([x, y]) => { P(c, [x - 6, y, x - 3, y - 5, x + 3, y - 5, x + 6, y, x + 3, y + 5, x - 3, y + 5], '#d99a52', LIN, 1.8); E(c, x, y, 2, 2, '#7a4a22', 0); }); P(c, [-20, -14, 20, -14, 27, 0, -27, 0], luz(c, -14, 0, k)); R(c, -9, -10, 18, 6, 3, '#fff', 0); });
    mueble('masc_pelota', 'Pelota de goma', 20, 30, 30, ['#ff5b5b'], c => pelota(c, 0, -14, 14, .3));
    mueble('masc_juegos', 'Torre de juegos', 110, 110, 130, telas, (c, k) => { R(c, -52, -10, 104, 10, 4, luz(c, -10, 0, k)); [[-30, -62], [28, -100]].forEach(([x, y]) => { R(c, x - 7, y, 14, -y - 10, 2, '#e6d2a8'); for (let i = y + 6; i < -12; i += 7) Q(c, [x - 7, i, x, i + 4, x + 7, i], null, '#b9935a', 2, true); }); R(c, -52, -70, 46, 11, 5, luz(c, -70, -59, k)); R(c, 4, -112, 48, 11, 5, luz(c, -112, -101, k)); Q(c, [44, -101, 45, -86, 43, -74], null, LIN, 2, true); pelota(c, 43, -67, 7, 0); });
    CabanaMuebles.CATS.splice(-1, 0, ['mascotas', 'Mascotas']);

    // Dibuja una mascota apoyada en (x, y). o además lleva: izq, aura, gorro, img (Yefito), truco { k, p }, bajo (sin efectos), alza
    function pinta(c, id, ci, x, y, o) {
        const m = X[id], K = COL[ci] || COL[m.ci], t = o.t, tr = o.truco, z = (o.esc || 1) * .8; let sube = o.d ? 0 : m.sube + (m.sube ? sin(t * .08) * 3 : 0), gx = o.izq ? -1 : 1, giro = 0; sube *= .8;
        if (tr) { const p = tr.p; if (tr.k === 'giro') { gx *= Math.cos(p * PI * 4); sube += sin(p * PI) * 6; } else if (tr.k === 'voltereta') { giro = p * PI * 2; sube += sin(p * PI) * 38; } else { giro = sin(p * PI * 10) * .22; sube += Math.abs(sin(p * PI * 10)) * 9; } }
        c.save(); c.translate(x, y); if (!o.sinSombra) { c.fillStyle = 'rgba(20,30,60,.2)'; c.beginPath(); c.ellipse(0, 0, 19 * z / .8 * (1 - Math.min(.5, sube / 80)), 5 * z / .8, 0, 0, 7); c.fill(); }
        c.translate(0, -sube); if (o.aura && o.aura !== 'none' && !o.bajo) { c.save(); c.globalAlpha = .5; brillo(c, 0, -21 * z / .8, 36 * z / .8, o.aura); c.restore(); }
        if (Math.abs(gx) < .08) gx = .08; c.scale(z, z); c.translate(0, -26); c.rotate(giro); c.translate(0, 26); c.scale(gx, 1);
        if (o.d && m.sube) c.translate(0, 3); if (m.d) m.d(c, K, o); else yefito(c, o.img, o);
        if (o.gorro && o.gorro !== 'none') { const [a, b] = m.gorro; c.save(); c.translate(a, b + (o.d && !m.sube ? 12 : 0)); c.scale(.8, .8); drawHatAccessory(c, o.gorro, 0, 0); c.restore(); }
        c.restore();
        if (tr && tr.k === 'fuegos' && !o.bajo) for (let j = 0; j < 3; j++) { const p = tr.p * 1.6 - j * .3; if (p < 0 || p > 1) continue; for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = 34 * Math.sqrt(p); c.globalAlpha = 1 - p; c.fillStyle = `hsl(${j * 110 + i * 12},95%,62%)`; c.beginPath(); c.arc(x + (j - 1) * 30 + cos(a) * r, y - 88 - j % 2 * 18 + sin(a) * r + p * p * 14, 2.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
        if (o.d) for (let i = 0; i < 3; i++) { const p = ((o.bajo ? 40 + i * 50 : t) * .007 + i / 3) % 1; c.save(); c.globalAlpha = sin(p * PI); c.font = `800 ${8 + p * 7}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = LIN; c.strokeText('z', x + 16 + p * 12 + sin(p * 6) * 3, y - 34 - p * 26); c.fillStyle = '#fff'; c.fillText('z', x + 16 + p * 12 + sin(p * 6) * 3, y - 34 - p * 26); c.restore(); }
    }
    return { X, COL, COMIDA, pinta, corazon, pelota, LIN };
})();
