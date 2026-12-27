// Premios propios de la Temporada 1 (Aurora) del pase: accesorios, muebles, pared, suelo, estela e insignia.
// Se carga después del script principal de index.html. Los dibujos usan los pinceles de cabana-muebles.js; qué premio va en cada nivel está en pase-datos.js.
const PasePremios = (function () {
    const { R, E, P, L, V, tono, estrella, azar, LIN } = CabanaMuebles.pinceles, { M, PAREDES, SUELOS, ANCHO, ALTO, PISO } = CabanaMuebles;
    const VERDE = '#5ff2c0', CIAN = '#6fd8ff', LILA = '#a48bff', HIELO = '#bfe9ff';

    // ---- Accesorios: x, y = punto alto de la cabeza ----
    const SOMBREROS = {
        antena: { n: 'Antena de robot', e: '📡', nivel: 3, d(c, x, y) { y += 5; L(c, [x, y + 2, x, y - 17], '#14305c', 5); L(c, [x, y + 2, x, y - 17], '#c9d4e2', 2.2); R(c, x - 8, y - 1, 16, 6, 3, '#8fa3bf', '#14305c', 2); const q = .5 + .5 * Math.sin(Date.now() / 260); E(c, x, y - 20, 5.5, 5.5, q > .5 ? VERDE : '#2fae86', '#14305c', 2); E(c, x - 1.6, y - 21.6, 1.5, 1.5, '#fff', 0); [8, 12].forEach(r => { c.beginPath(); c.arc(x, y - 20, r, -.7, .7); c.moveTo(x - r * .765, y - 20 - r * .644); c.arc(x, y - 20, r, Math.PI + .7, Math.PI - .7, true); c.strokeStyle = VERDE; c.lineWidth = 1.6; c.stroke(); }); } },
        orejeras: { n: 'Orejeras polares', e: '🧸', nivel: 8, d(c, x, y) { c.beginPath(); c.arc(x, y + 15, 21, Math.PI * 1.06, Math.PI * 1.94); c.strokeStyle = '#14305c'; c.lineWidth = 7; c.stroke(); c.strokeStyle = LILA; c.lineWidth = 3.5; c.stroke(); [-1, 1].forEach(s => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; E(c, x + s * 21 + Math.cos(a) * 5, y + 16 + Math.sin(a) * 6.5, 3.6, 3.6, '#fff', '#14305c', 1.8); } E(c, x + s * 21, y + 16, 6, 7.5, '#fff', 0); E(c, x + s * 21, y + 16, 3, 4, '#d9ccff', 0); }); } },
        casco: { n: 'Casco espacial', e: '👩‍🚀', nivel: 22, d(c, x, y) { y += 5; c.beginPath(); c.arc(x, y + 13, 27, Math.PI * .84, Math.PI * .16); c.closePath(); c.fillStyle = 'rgba(150,225,255,.26)'; c.fill(); c.strokeStyle = '#14305c'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#eef6ff'; c.lineWidth = 2.4; c.stroke(); R(c, x - 25, y + 24, 50, 7, 3.5, '#eef6ff', '#14305c', 2); [-14, 0, 14].forEach((d, i) => E(c, x + d, y + 27.5, 1.8, 1.8, [VERDE, '#ffcc00', LILA][i], 0)); c.beginPath(); c.arc(x, y + 14, 19, Math.PI * 1.12, Math.PI * 1.4); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke(); } },
        corona_hielo: { n: 'Corona de hielo', e: '❄️', nivel: 30, d(c, x, y) { y += 6; [[-13, 13, -.28], [13, 13, .28], [-7, 19, -.12], [7, 19, .12], [0, 26, 0]].forEach(([d, h, a]) => { c.save(); c.translate(x + d, y + 1); c.rotate(a); P(c, [-4.6, 0, -3.8, -h * .7, 0, -h, 3.8, -h * .7, 4.6, 0], V(c, -h, 0, '#f4fdff', '#77c8f5'), '#14305c', 1.8); L(c, [-1.2, -2, -1.2, -h * .68], 'rgba(255,255,255,.9)', 1.2); c.restore(); }); R(c, x - 18, y - 2, 36, 7, 3, LILA, '#14305c', 2); [-10, 0, 10].forEach((d, i) => E(c, x + d, y + 1.5, 2.1, 2.1, i === 1 ? '#fff' : VERDE, 0)); const t = Date.now() / 500, q = Math.abs(Math.sin(t)); estrella(c, x + 9, y - 19, 2 + 3 * q, '#fff', 0); } }
    };
    Object.keys(SOMBREROS).forEach(h => HATS.push([h, SOMBREROS[h].e, SOMBREROS[h].n]));
    const _dhPase = drawHatAccessory;
    drawHatAccessory = function (c, h, x, y) { if (!Object.prototype.hasOwnProperty.call(SOMBREROS, h)) return _dhPase(c, h, x, y); c.save(); SOMBREROS[h].d(c, x, y); c.restore(); };
    const _lockPase = cust.lock.bind(cust);
    cust.lock = function (h) { return Object.prototype.hasOwnProperty.call(SOMBREROS, h) && !this.ownerOK && !this.owned.includes(h) ? 'Pase · nivel ' + SOMBREROS[h].nivel : _lockPase(h); };

    // ---- Insignia ----
    BADGES.aurora = { name: 'Leyenda Aurora', icon: '🌌', color: VERDE, how: 'Llega al nivel 30 del Pase Aurora (hasta el 31 de marzo de 2027).' };

    // ---- Muebles ----
    const mueble = (id, n, nivel, k, w, h, col, d, x) => { M[id] = Object.assign({ id, n, cat: 'premios', p: 0, k, w, h, col, d, como: 'Pase Aurora, nivel ' + nivel }, x); };
    // Cortinas de luz: las comparten la pared, el proyector y el fondo del pase
    function aurora(c, x, y, w, h, t, a) {
        c.save(); c.globalCompositeOperation = 'lighter'; const n = Math.max(24, Math.round(w / 5)), q = w / n;
        [[VERDE, 0, 1], [CIAN, 2.1, .8], [LILA, 4.4, .9]].forEach(([col, f, k], j) => { for (let i = 0; i < n; i++) { const u = i / n * 6.3, y0 = y + h * (.12 + j * .1) + Math.sin(u * 1.3 + f + t) * h * .12 + Math.sin(u * 2.9 - t * .7 + f) * h * .05, l = h * k * (.42 + .22 * Math.sin(u * 2.3 + f * 2 + t * .8)), v = parseInt(col.slice(1), 16), rgb = `${v >> 16},${v >> 8 & 255},${v & 255}`, g = c.createLinearGradient(0, y0, 0, y0 + l); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.22, `rgba(${rgb},${a * (.6 + .4 * Math.sin(u * 4 + f + t * 1.4))})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x + i * q, y0, q, l); } });
        c.restore();
    }
    mueble('farol_aurora', 'Farol de aurora', 5, 'f', 62, 134, ['#56708f', '#c98a50', '#9b6be0'], (c, k) => {
        P(c, [-22, 0, 22, 0, 15, -12, -15, -12], tono(k, -.2)); R(c, -5, -62, 10, 52, 3, V(c, -62, -10, tono(k, .2), k)); R(c, -20, -68, 40, 9, 3, k);
        P(c, [-18, -68, -24, -108, 24, -108, 18, -68], V(c, -108, -68, '#24346e', '#3a6f9e')); P(c, [-28, -108, 0, -130, 28, -108], tono(k, .1)); E(c, 0, -132, 4, 4, '#ffc933', LIN, 2);
    }, { luz: [0, -88, 95], a(c, t) { c.save(); c.beginPath(); c.moveTo(-16, -70); c.lineTo(-21, -106); c.lineTo(21, -106); c.lineTo(16, -70); c.clip(); aurora(c, -24, -114, 48, 56, t * .03, .85); c.restore(); L(c, [0, -69, 0, -107], LIN, 2.5); } });
    mueble('oso_polar', 'Oso polar gigante', 12, 'f', 128, 138, ['#e2574c', '#9b6be0', '#2f7fd6'], (c, k) => {
        const B = '#f6fbff', S = '#cfe0f0'; [-1, 1].forEach(s => { E(c, s * 40, -14, 23, 15, V(c, -30, 0, B, S)); E(c, s * 44, -13, 10, 8, '#a9bfd6', 0); }); E(c, 0, -44, 46, 42, V(c, -86, -2, B, S)); E(c, 0, -36, 26, 25, '#fff', 0);
        [-1, 1].forEach(s => { E(c, s * 31, -122, 12, 12, B); E(c, s * 31, -121, 6, 6, '#ffc3d4', 0); c.save(); c.translate(s * 42, -58); c.rotate(s * .5); E(c, 0, 0, 13, 24, V(c, -24, 24, B, S)); c.restore(); });
        E(c, 0, -100, 40, 33, V(c, -132, -68, '#fff', '#e4eff9')); E(c, 0, -90, 17, 13, '#fff', '#a9bfd6', 2); E(c, 0, -96, 6.5, 4.5, LIN, 0); L(c, [-6, -86, 0, -83, 6, -86], LIN, 2.5); [-1, 1].forEach(s => { E(c, s * 16, -106, 4, 5, LIN, 0); E(c, s * 16 - 1.2, -108, 1.4, 1.4, '#fff', 0); E(c, s * 26, -95, 5, 3, 'rgba(255,140,170,.55)', 0); });
        R(c, -34, -77, 68, 13, 6, k); R(c, 12, -72, 15, 34, 4, tono(k, -.1)); [-60, -50].forEach(y => L(c, [14, y, 25, y], tono(k, .45), 3));
    });
    mueble('mini_iglu', 'Iglú luminoso', 17, 'm', 58, 38, ['#cdeafd', '#d9ccff', '#c7f7e6'], (c, k) => {
        c.beginPath(); c.arc(-4, 0, 24, Math.PI, 0); c.closePath(); fin(c, V(c, -26, 0, '#fff', k)); [-8, -16].forEach(y => { const a = Math.sqrt(576 - y * y); L(c, [-4 - a + 2, y, -4 + a - 2, y], tono(k, -.25), 1.4); }); [[-16, -8, -16, 0], [6, -8, 6, 0], [-8, -16, -8, -8], [-4, -23, -4, -16]].forEach(p => L(c, p, tono(k, -.25), 1.4));
        c.beginPath(); c.arc(15, 0, 11, Math.PI, 0); c.closePath(); fin(c, k); c.beginPath(); c.arc(16, 0, 7, Math.PI, 0); c.closePath(); fin(c, '#ffcf6b', LIN, 2);
    }, { luz: [14, -6, 60] });
    mueble('proyector', 'Proyector de auroras', 25, 'f', 104, 150, ['#3a4a78', '#9b6be0', '#2fae86'], (c, k) => {
        [-26, 0, 26].forEach(x => L(c, [0, -20, x, -2], LIN, 7)); [-26, 0, 26].forEach(x => L(c, [0, -20, x, -2], '#8fa3bf', 3)); E(c, 0, -34, 24, 21, V(c, -55, -13, tono(k, .25), tono(k, -.2))); E(c, 0, -50, 13, 6, '#dffcff', LIN, 2.5); E(c, 0, -50, 7, 3, VERDE, 0); [-9, 0, 9].forEach((x, i) => E(c, x, -30, 2.6, 2.6, ['#ff6b6b', '#ffc933', VERDE][i], 0));
    }, { luz: [0, -70, 110], a(c, t) { c.save(); c.beginPath(); c.moveTo(-10, -52); c.lineTo(-50, -148); c.lineTo(50, -148); c.lineTo(10, -52); c.clip(); aurora(c, -52, -156, 104, 118, t * .025, .95); c.restore(); } });
    mueble('trono_hielo', 'Trono de hielo', 28, 'f', 132, 172, ['#8fd3f7', '#b9a5ff', '#8ff0cd'], (c, k) => {
        [[-50, 104, 17, -.16], [50, 104, 17, .16], [-30, 142, 19, -.08], [30, 142, 19, .08], [0, 168, 23, 0]].forEach(([x, h, w, a]) => { c.save(); c.translate(x * .8, -8); c.rotate(a); P(c, [-w, 0, -w * .9, -h * .82, 0, -h, w * .9, -h * .82, w, 0], V(c, -h, 0, '#f6fdff', k)); P(c, [-w * .55, -4, -w * .5, -h * .78, -1, -h * .92, -1, -4], 'rgba(255,255,255,.4)', 0); c.restore(); });
        R(c, -36, -58, 72, 24, 8, tono(k, -.3)); R(c, -30, -108, 60, 54, 12, tono(k, -.38)); R(c, -40, -40, 80, 40, 5, V(c, -40, 0, tono(k, .35), tono(k, -.12))); [-52, 34].forEach(x => { R(c, x, -66, 18, 66, 6, V(c, -66, 0, '#eefaff', tono(k, -.05))); E(c, x + 9, -68, 11, 9, tono(k, .5)); }); L(c, [-28, -30, 10, -30], 'rgba(255,255,255,.8)', 3); estrella(c, 0, -84, 12, '#ffc933', LIN);
    }, { luz: [0, -90, 90], a(c, t) { const q = Math.abs(Math.sin(t * .05)); estrella(c, 24, -138, 3 + 5 * q, '#fff', 0); estrella(c, -34, -110, 3 + 5 * (1 - q), '#fff', 0); } });
    function fin(c, f, s, w) { c.fillStyle = f; c.fill(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = s || LIN; c.lineWidth = w || 3; c.stroke(); }

    // ---- Pared y suelo (con "como" no se venden: ver cabana.js) ----
    const cielo = (c, w, h, s) => { c.fillStyle = V(c, 0, h, '#0d1440', '#2a3f86'); c.fillRect(0, 0, w, h); const r = azar(s || 31); for (let i = 0; i < w / 7; i++) { const q = .6 + r() * 1.1; E(c, r() * w, r() * h * .8, q, q, `rgba(255,255,255,${.35 + r() * .6})`, 0); } };
    PAREDES.aurora = { id: 'aurora', n: 'Cielo de aurora', p: 1, como: 'Pase Aurora, nivel 10', d(c) {
        c.save(); c.beginPath(); c.rect(0, 0, ANCHO, PISO); c.clip(); cielo(c, ANCHO, PISO); aurora(c, 0, 8, ANCHO, 210, 1.7, .5);
        [['#223a72', 0, 62], ['#1a2c5c', 90, 40]].forEach(([f, d, h]) => { const r = azar(d + 7), p = [0, PISO]; for (let x = -d; x <= ANCHO + 160; x += 80) p.push(x, PISO - h * (.35 + r() * .8), x + 40, PISO - h * .2); p.push(ANCHO + 160, PISO); P(c, p, f, 0); }); c.restore();
    } };
    SUELOS.lago = { id: 'lago', n: 'Lago congelado', p: 1, como: 'Pase Aurora, nivel 20', d(c) {
        c.save(); c.beginPath(); c.rect(0, PISO, ANCHO, ALTO - PISO); c.clip(); c.fillStyle = V(c, PISO, ALTO, '#5fa9d6', '#bfe9fb'); c.fillRect(0, PISO, ANCHO, ALTO - PISO); aurora(c, 0, PISO - 10, ANCHO, 260, 3.1, .16);
        const r = azar(41); for (let i = 0; i < 24; i++) { const x = r() * ANCHO, y = PISO + 15 + r() * 320, l = 40 + r() * 130; L(c, [x, y, x + l, y - l * .07], 'rgba(255,255,255,.4)', 2 + r() * 5); }
        for (let i = 0; i < 9; i++) { let x = r() * ANCHO, y = PISO + 20 + r() * 300, a = r() * 6.3; const p = [x, y]; for (let j = 0; j < 5; j++) { a += (r() - .5) * 1.3; x += Math.cos(a) * 34; y += Math.sin(a) * 15; p.push(x, y); } L(c, p, 'rgba(255,255,255,.8)', 2); L(c, [p[4], p[5], p[4] + 26, p[5] - 12], 'rgba(255,255,255,.65)', 1.5); } c.restore();
    } };

    // ---- Estela: cinta de luz detrás del robot al caminar ----
    function estela(c, pts, ahora) {
        c.save(); c.lineCap = 'butt'; [[VERDE, -9], [CIAN, 0], [LILA, 9]].forEach(([col, d], j) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], k = 1 - (ahora - b.t) / 900; if (k <= 0) continue; const o = q => Math.sin(q.t / 130 + j * 2) * 5; c.globalAlpha = k * .75; c.strokeStyle = col; c.lineWidth = 2 + 7 * k; c.beginPath(); c.moveTo(a.x, a.y + 14 + d + o(a)); c.lineTo(b.x, b.y + 14 + d + o(b)); c.stroke(); } }); c.restore();
    }
    return { SOMBREROS, aurora, cielo, estela };
})();
