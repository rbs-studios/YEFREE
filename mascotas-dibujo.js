// Mascotas robot del mundo 2D: Yefito, Bit y Data, con sus hojas de animación, la comida y sus muebles para la cabaña.
// Las mascotas usan imágenes; la comida y los muebles están dibujados con código. La lógica está en mascotas.js.
//
// Las hojas miran a la derecha y tienen cuadros cuadrados, de izquierda a derecha y de arriba abajo.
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
    const luz = (c, y0, y1, col, n) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, tono(col, .35)); g.addColorStop(.45, col); g.addColorStop(1, tono(col, n || -.2)); return g; };
    const brillo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

    // ---- Mascotas ----
    // quieta y anda = { src: hoja, n: cuadros, col: columnas, r: refrescos por cuadro }   k = tamaño del cuadro y pie = altura del suelo dentro de él (de 0 a 1)
    // ojos = dónde taparlos cuando duerme: [x, y, ancho, alto] sobre 384   gorro = parte de arriba de la cabeza [quieta x, y, andando x, y]
    const X = {};
    const nueva = (id, n, tipo, p, x) => { X[id] = Object.assign({ id, n, tipo, p, sube: 0 }, x); [X[id].quieta, X[id].anda].forEach(h => { if (!h.img) { h.img = new Image(); h.img.src = h.src; } }); };
    const alas = { src: 'yefito-sprite.png', n: 12, col: 4, r: 4 };
    nueva('yefito', 'Yefito', 'Robot con alas', 0, { quieta: alas, anda: alas, k: 69, pie: .95, sube: 5, dormida: 4, tumba: true, ojos: [[268, 146, 20, 31]], visor: '#0a1c45', luz: '#6fe3ff', gorro: [0, -44, 0, -44], fav: 'helado', dice: 'Tu primer compañero. Siempre está contigo y no cuesta nada.' });
    nueva('bit', 'Bit', 'Perrito robot', 150, { quieta: { src: 'bit-quieto.png', n: 8, col: 8, r: 8 }, anda: { src: 'bit-camina.png', n: 12, col: 4, r: 4 }, k: 74, pie: .902, dormida: 0, ojos: [[282, 118, 13, 25], [316, 116, 8, 24]], visor: '#2b0f03', luz: '#ffc21a', gorro: [13, -51, 13, -48], fav: 'galleta', dice: 'Mueve su cola luminosa cuando te ve. Le encantan las galletas de tuerca.' });
    nueva('data', 'Data', 'Gata robot', 150, { quieta: { src: 'data-quieta.png', n: 6, col: 6, r: 9 }, anda: { src: 'data-corre.png', n: 12, col: 4, r: 4 }, k: 74, pie: .902, dormida: 0, ojos: [[302, 132, 14, 26], [338, 134, 8, 20]], visor: '#07021a', luz: '#e3b8ff', gorro: [14, -52, 16, -40], fav: 'pizza', dice: 'Curiosa y elegante. Hace como que no te sigue, pero siempre llega.' });

    // o = { t: cuadro de animación, v: velocidad de 0 a 1, d: dormida }
    function cuerpo(c, m, o) {
        const h = !o.d && o.v > .1 ? m.anda : m.quieta, w = h.img.naturalWidth / h.col, k = m.k, n = o.d ? m.dormida : Math.floor(o.t / h.r) % h.n; if (!w) return; c.save();
        if (o.d && m.tumba) { c.translate(-4, -13); c.rotate(-1.15); c.translate(0, k / 2); } else { c.translate(0, k * (1 - m.pie)); if (o.d) c.scale(1.03, .9 + sin(o.t * .04) * .012); }
        c.imageSmoothingQuality = 'high'; c.drawImage(h.img, n % h.col * w, Math.floor(n / h.col) * w, w, w, -k / 2, -k, k, k);
        if (o.d) m.ojos.forEach(([x, y, a, b]) => { const s = k / 384; x = x * s - k / 2; y = y * s - k; E(c, x, y, a * s, b * s, m.visor, 0); Q(c, [x - a * s * .8, y, x, y + 2.6, x + a * s * .8, y], null, m.luz, 1.5, true); }); c.restore();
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

    // Dibuja una mascota apoyada en (x, y). o además lleva: izq, aura, gorro, truco { k, p }, bajo (sin efectos), esc (tamaño), sinSombra
    function pinta(c, id, x, y, o) {
        const m = X[id], t = o.t, tr = o.truco, z = (o.esc || 1) * .8; let sube = o.d ? 0 : m.sube + (m.sube ? sin(t * .08) * 3 : 0), gx = o.izq ? -1 : 1, giro = 0; sube *= .8;
        if (tr) { const p = tr.p; if (tr.k === 'giro') { gx *= cos(p * PI * 4); sube += sin(p * PI) * 6; } else if (tr.k === 'voltereta') { giro = p * PI * 2; sube += sin(p * PI) * 38; } else { giro = sin(p * PI * 10) * .22; sube += Math.abs(sin(p * PI * 10)) * 9; } }
        c.save(); c.translate(x, y); if (!o.sinSombra) { c.fillStyle = 'rgba(20,30,60,.2)'; c.beginPath(); c.ellipse(0, 0, 19 * z / .8 * (1 - Math.min(.5, sube / 80)), 5 * z / .8, 0, 0, 7); c.fill(); }
        c.translate(0, -sube); if (o.aura && o.aura !== 'none' && !o.bajo) { c.save(); c.globalAlpha = .5; brillo(c, 0, -21 * z / .8, 36 * z / .8, o.aura); c.restore(); }
        if (Math.abs(gx) < .08) gx = .08; c.scale(z, z); c.translate(0, -26); c.rotate(giro); c.translate(0, 26); c.scale(gx, 1);
        cuerpo(c, m, o);
        if (o.gorro && o.gorro !== 'none') { const i = o.v > .1 ? 2 : 0; c.save(); c.translate(m.gorro[i], m.gorro[i + 1]); c.scale(.8, .8); drawHatAccessory(c, o.gorro, 0, 0); c.restore(); }
        c.restore();
        if (tr && tr.k === 'fuegos' && !o.bajo) for (let j = 0; j < 3; j++) { const p = tr.p * 1.6 - j * .3; if (p < 0 || p > 1) continue; for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = 34 * Math.sqrt(p); c.globalAlpha = 1 - p; c.fillStyle = `hsl(${j * 110 + i * 12},95%,62%)`; c.beginPath(); c.arc(x + (j - 1) * 30 + cos(a) * r, y - 88 - j % 2 * 18 + sin(a) * r + p * p * 14, 2.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
        if (o.d) for (let i = 0; i < 3; i++) { const p = ((o.bajo ? 40 + i * 50 : t) * .007 + i / 3) % 1; c.save(); c.globalAlpha = sin(p * PI); c.font = `800 ${8 + p * 7}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = LIN; c.strokeText('z', x + 16 + p * 12 + sin(p * 6) * 3, y - 34 - p * 26); c.fillStyle = '#fff'; c.fillText('z', x + 16 + p * 12 + sin(p * 6) * 3, y - 34 - p * 26); c.restore(); }
    }
    return { X, COMIDA, pinta, corazon, pelota, LIN };
})();
