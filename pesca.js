// Laguna Helada: minijuego de pesca tranquilo del mundo 2D, con álbum de especies y peces para el acuario de la cabaña.
// Los dibujos y los muebles están en pesca-peces.js. Se carga después de index.html y se engancha a sus funciones, sin cambiarlas.
//
// Guardado (campo "pesca" de la cuenta): c = { especie: [cuántos, récord en cm] } · a = peces elegidos para el acuario (null = automático)
const Pesca = (function () {
    const { PECES, K, RAREZAS, pinta, foto, limpia, LIN, E, R, P, L, Q, V, brillo } = PescaPeces, PI = Math.PI, TOTAL = PECES.length, MAX_ACUARIO = 8;
    const ZONAS = ['Orilla', 'Aguas medias', 'Aguas hondas'], PREMIOS = [[3, 'acuario', 'Acuario'], [12, 'acuario_grande', 'Acuario gigante'], [TOTAL, 'carpa_oro', 'Monumento a la Carpa']];
    // Probabilidad de cada rareza según el cebo. El cebo se paga solo cuando un pez pica.
    const CEBOS = [
        { n: 'Miga de pan', p: 0, prob: { c: 70, p: 24, r: 5.5, l: .5 } },
        { n: 'Gusano brillante', p: 8, prob: { c: 46, p: 37, r: 14.5, l: 2.5 } },
        { n: 'Cebo dorado', p: 30, prob: { c: 10, p: 36, r: 43, l: 11 } }
    ];
    // Qué tanto pelea cada rareza: seg = segundos recogiendo, tira = fuerza de los tirones
    const FUERZA = { c: { seg: 2.4, tira: .45 }, p: { seg: 3.4, tira: .55 }, r: { seg: 4.6, tira: .65 }, l: { seg: 6.5, tira: .78 } };
    const DIA = 360000; // un día completo de la laguna dura 6 minutos
    const $ = id => document.getElementById(id), lim = (v, a, b) => Math.max(a, Math.min(b, v)), azar = (a, b) => a + Math.random() * (b - a), entero = (v, tope) => { v = Math.floor(Number(v)); return v > 0 ? Math.min(v, tope) : 0; };

    // ===================== GUARDADO =====================
    let D = { c: {}, a: null };
    function lee(d) {
        const r = { c: {}, a: null }; if (!d || typeof d !== 'object') return r; const c = d.c && typeof d.c === 'object' ? d.c : {};
        PECES.forEach(p => { const v = Object.prototype.hasOwnProperty.call(c, p.id) && c[p.id]; if (Array.isArray(v) && entero(v[0], 1e6)) r.c[p.id] = [entero(v[0], 1e6), entero(v[1], p.cm[1]) || p.cm[0]]; });
        if (Array.isArray(d.a)) r.a = limpia(d.a, MAX_ACUARIO).filter(id => r.c[id]); return r;
    }
    // Al unir dos guardados no se pierde ninguna especie ni récord. El acuario es el del guardado más nuevo.
    function une(x, y, masNuevo) {
        const a = lee(x), b = lee(y), r = { c: {}, a: null }; PECES.forEach(({ id }) => { const p = a.c[id], q = b.c[id]; if (p || q) r.c[id] = [Math.max(p ? p[0] : 0, q ? q[0] : 0), Math.max(p ? p[1] : 0, q ? q[1] : 0)]; });
        r.a = (masNuevo === 'y' ? b : a).a || a.a || b.a; return r;
    }
    const tengo = id => !!D.c[id], especies = () => PECES.filter(p => tengo(p.id)).length;
    // Peces que se ven en el acuario: los elegidos o, si no hay elección, los más raros
    const acuario = () => D.a || PECES.filter(p => tengo(p.id)).sort((a, b) => 'lrpc'.indexOf(a.r) - 'lrpc'.indexOf(b.r)).slice(0, MAX_ACUARIO).map(p => p.id);

    const _cargar = cust.load; cust.load = function (d) { D = lee(d && d.pesca); return _cargar.apply(this, arguments); }; // primero lo de pesca: cargar puede guardar
    const _reset = cust.reset; cust.reset = function () { D = { c: {}, a: null }; if (abierta) cierra(); return _reset.apply(this, arguments); };
    const _guardar = saveUserData; saveUserData = function () {
        _guardar.apply(this, arguments);
        try { if (currentUserKey) { const d = JSON.parse(localStorage.getItem(currentUserKey)); d.pesca = D; localStorage.setItem(currentUserKey, JSON.stringify(d)); } } catch (e) { }
    };
    const _unir = mergeSaves; mergeSaves = function (a, b, forzarB) { const r = _unir.apply(this, arguments); if (a && b) r.pesca = une(a.pesca, b.pesca, forzarB || (b.savedAt || 0) > (a.savedAt || 0) ? 'y' : 'x'); return r; };

    Object.assign(BADGES, { maestroPesca: { name: 'Leyenda de la Laguna', icon: '🐉', color: '#7dffcf', how: 'Completa el álbum de la Laguna Helada.' } });
    ACHP.maestroPesca = () => [especies(), TOTAL];

    function premia() {
        const n = especies(), L = PREMIOS.filter(([m, id]) => n >= m && Cabana.regala('m:pesca' + m, [id])); if (n >= TOTAL) cust.award('maestroPesca'); if (!L.length) return null;
        saveUserData(); return L[L.length - 1][2];
    }

    // ===================== ESTADO =====================
    const S = { fase: 'quieto', t: 0, cebo: 0, x: 0, y: 0, z: 0, pez: null, cm: 0, prog: 0, ten: 0, tiron: 0, prox: 0, hold: false, tocada: 0, espera: 0, sx: 0, sy: 0 };
    let abierta = false, raf = 0, ultimo = 0, reloj = 0, dadas = 0, puntos = 0, primera = true, verAlbum = false; const cv = document.createElement('canvas'), c = cv.getContext('2d');
    const v = { s: 1, W: 0, H: 0, sup: 0, fon: 0, mx: 150 }, ondas = [], gotas = [], fondoPeces = [];
    const hora = () => (Date.now() / DIA) % 1, esNoche = () => hora() >= .5;
    function oscuro() { const h = hora(), q = (a, b) => lim((h - a) / (b - a), 0, 1); return h < .1 ? 1 - q(0, .06) : h < .9 ? q(.46, .54) : 1; }

    // ---- Interfaz ----
    const caja = document.createElement('div'); caja.id = 'pesca'; caja.className = 'hidden'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-label', 'Laguna Helada');
    caja.innerHTML = `<div class="pes-top"><button data-pes="sale" class="cp-button pes-b">← Salir</button><span id="pes-hora" class="pes-chip"></span><span id="pes-saldo" class="pes-chip oro"></span><button data-pes="album" class="cp-button pes-b">📖 Álbum <b id="pes-n"></b></button></div>
        <p id="pes-pista" role="status"></p><div id="pes-cebos"></div>
        <div id="pes-carta" class="hidden"></div>
        <div id="pes-album" class="hidden"><div class="cp-box pes-libro"><div class="pes-cab"><h3>📖 Álbum de la Laguna</h3><button data-pes="album" class="cp-button pes-b" aria-label="Cerrar álbum">✕</button></div><div id="pes-meta"></div><div id="pes-fichas"></div><div class="pes-pie"><span id="pes-acu"></span><button data-pes="cabana" class="cp-button-green pes-b v">🏡 Poner mi acuario</button></div></div></div>`;
    caja.prepend(cv); document.body.appendChild(caja);

    let pistaTxt = ''; function pista(t) { if (t !== pistaTxt) { pistaTxt = t; $('pes-pista').textContent = t; } }
    // Los cebos también son dibujos, no emojis
    const dibCebo = [
        g => { Q(g, [8, 20, 4, 6, 20, 8, 36, 0, 42, 14, 48, 26, 36, 34, 18, 42, 8, 32, 4, 26, 8, 20], V(g, 4, 38, '#f7d9a0', '#d9a05a'), LIN, 2.4); [[18, 18], [28, 14], [33, 23], [22, 28]].forEach(([x, y]) => E(g, x, y, 2, 1.6, '#b9793f', 0)); },
        g => { brillo(g, 24, 20, 24, '150,255,170', .7); Q(g, [8, 28, 14, 10, 22, 20, 30, 32, 40, 12], null, LIN, 12, true); Q(g, [8, 28, 14, 10, 22, 20, 30, 32, 40, 12], null, '#6ee58a', 7, true); E(g, 39, 12, 2, 2.4, LIN, 0); },
        g => { brillo(g, 24, 20, 25, '255,215,90', .8); const p = []; for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? 7.5 : 16; p.push(24 + Math.cos(a) * q, 20 + Math.sin(a) * q); } P(g, p, V(g, 4, 36, '#fff0a0', '#ffb81f'), LIN, 2.4); [20, 28].forEach(x => E(g, x, 19, 1.7, 2.3, LIN, 0)); }
    ].map(f => { const k = document.createElement('canvas'); k.width = 96; k.height = 80; const g = k.getContext('2d'); g.scale(2, 2); f(g); return k.toDataURL(); });
    function pintaUI() {
        $('pes-saldo').textContent = coins + ' 🪙'; $('pes-n').textContent = especies() + '/' + TOTAL; $('pes-hora').textContent = esNoche() ? '🌙 Noche' : '☀️ Día';
        $('pes-cebos').innerHTML = CEBOS.map((b, i) => `<button data-pes="cebo" data-v="${i}" class="pes-cebo ${S.cebo === i ? 'on' : ''}" aria-pressed="${S.cebo === i}"><img src="${dibCebo[i]}" alt=""><span><b>${b.n}</b><small>${b.p ? b.p + ' 🪙 si pica' : 'Gratis'}</small></span></button>`).join('');
        $('pes-cebos').classList.toggle('off', S.fase !== 'quieto');
    }
    const PISTAS = { quieto: 'Toca el agua donde quieras pescar. Más abajo viven peces distintos.', vuela: '', espera: 'Shhh… espera a que un pez se acerque.', ronda: 'Algo se acerca. No toques todavía…', pica: '¡Picó! ¡Toca ya!', lucha: 'Mantén pulsado para recoger. Suelta cuando el pez tire.', carta: '' };
    function fase(f) { S.fase = f; S.t = 0; S.hold = false; pista(PISTAS[f]); pintaUI(); }

    // ===================== JUEGO =====================
    function elige(z, cebo) {
        const n = esNoche(), L = PECES.filter(p => (p.z === z || p.z < 0) && (!p.h || (p.h === 'n') === n)), prob = CEBOS[cebo].prob, r = {}; L.forEach(p => { r[p.r] = r[p.r] || []; r[p.r].push(p); });
        const saca = (ops, peso) => { let q = Math.random() * ops.reduce((s, o) => s + peso(o), 0); return ops.find(o => (q -= peso(o)) < 0) || ops[ops.length - 1]; };
        return saca(r[saca(Object.keys(r), k => prob[k])], p => tengo(p.id) ? 1 : 2.2); // los que faltan salen un poco más
    }
    const medida = p => Math.round(p.cm[0] + (p.cm[1] - p.cm[0]) * Math.pow(Math.random(), 1.7));
    const punta = () => [v.mx + 52, v.sup - 92 - (S.fase === 'lucha' ? -14 - S.ten * 16 : S.fase === 'pica' ? -18 : 0) + Math.sin(reloj * 1.3) * 1.5];
    function lanza(x, y) {
        S.x = lim(x, v.mx + 40, v.W - 26); S.y = lim(y, v.sup + 34, v.fon - 16); S.z = Math.min(2, Math.floor((S.y - v.sup) / (v.fon - v.sup) * 3)); [S.sx, S.sy] = punta(); S.espera = azar(2.2, 6); S.pez = null; sfx('throw'); fase('vuela');
    }
    function pica() {
        const b = CEBOS[S.cebo]; if (b.p && coins < b.p) { S.cebo = 0; cust.toast('🪙 No te alcanza para ese cebo: usas miga de pan'); } // pudo gastar en otro lado
        S.pez = elige(S.z, S.cebo); S.cm = medida(S.pez); S.lado = S.x > (v.W + v.mx) / 2 ? -1 : 1; S.nib = 0; fase('ronda'); S.dura = azar(2, 3.4);
    }
    function anzuelo() { // empieza la lucha: aquí se gasta el cebo
        const p = CEBOS[S.cebo].p; if (p && coins >= p) { coins -= p; updateDisplays(); saveUserData(); } S.prog = .08; S.ten = .25; S.tiron = 0; S.prox = azar(.9, 1.6); sfx('hit'); fase('lucha');
    }
    function escapa(txt) { sfx('miss'); fase('quieto'); pista(txt); salpica(S.fx || S.x, v.sup, 5); }
    function atrapa() {
        const p = S.pez, r = RAREZAS[p.r], nuevo = !tengo(p.id), e = D.c[p.id] || [0, 0], marca = !nuevo && S.cm > e[1]; D.c[p.id] = [e[0] + 1, Math.max(e[1], S.cm)];
        if (nuevo && D.a && D.a.length < MAX_ACUARIO) D.a.push(p.id); const gana = Math.round((r.monedas + (nuevo ? r.nuevo : 0)) * gMult()); coins += gana; updateDisplays();
        if (primera) { primera = false; cust.qadd('games'); } cust.qadd('score', gana); saveUserData(); puntos += { c: 4, p: 6, r: 10, l: 20 }[p.r]; if (++dadas % 5 === 0) pase();
        const premio = premia(); salpica(v.mx + 40, v.sup, 16); sfx(nuevo ? 'badge' : 'splash'); fase('carta');
        const k = $('pes-carta'); k.innerHTML = `<div class="pes-tarj" style="--r:${r.col}"><em>${nuevo ? '¡Especie nueva!' : marca ? '¡Tu récord!' : r.n}</em><img src="${foto(p.id)}" alt=""><h3>${p.n}</h3><p class="pes-dat"><b>${medidaTxt(S.cm)}</b><b>${r.n}</b><b>+${gana} 🪙</b></p><p>${p.txt}</p>${premio ? `<p class="pes-premio">🎁 Ganaste un mueble: <b>${premio}</b>. Está en el baúl de tu cabaña.</p>` : ''}<button data-pes="sigue" class="cp-button-green pes-b v">Seguir pescando</button></div>`; k.classList.remove('hidden'); k.querySelector('button').focus({ preventScroll: true });
    }
    const medidaTxt = n => n >= 100 ? (n / 100).toFixed(2).replace('.', ',') + ' m' : n + ' cm';
    function pase() { if (puntos) { try { window.Pase?.suma(Math.min(50, puntos), 'pesca'); } catch (e) { } puntos = 0; } }
    function sigue() { $('pes-carta').classList.add('hidden'); fase('quieto'); }

    function abajo(x, y) {
        if (S.fase === 'quieto') { if (y > v.sup + 6 && x > v.mx - 10) lanza(x, y); else pista('Toca el agua, no el hielo.'); }
        else if (S.fase === 'espera') { sfx('throw'); if (y > v.sup + 6 && x > v.mx - 10) lanza(x, y); else fase('quieto'); }
        else if (S.fase === 'ronda') escapa('Muy pronto: se asustó. Espera a que la boya se hunda.');
        else if (S.fase === 'pica') { anzuelo(); S.hold = true; }
        else if (S.fase === 'lucha') S.hold = true;
    }
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const b = cv.getBoundingClientRect(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } abajo((e.clientX - b.left) / b.width * v.W, (e.clientY - b.top) / b.height * v.H); });
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { S.hold = false; })); window.addEventListener('blur', () => { S.hold = false; });
    // Con la laguna abierta el teclado es suyo: el robot no camina por detrás
    ['keydown', 'keyup'].forEach(n => window.addEventListener(n, e => {
        if (!abierta) return; if (e.key === 'Tab') return; e.stopImmediatePropagation(); const enBoton = e.target.closest && e.target.closest('#pesca button');
        if (n === 'keydown' && e.key === 'Escape') { if (verAlbum) album(false); else if (S.fase === 'carta') sigue(); else cierra(); return; }
        if (e.key !== ' ' && e.key !== 'Enter' || verAlbum || S.fase === 'carta' || (enBoton && S.fase === 'quieto')) return; e.preventDefault();
        if (n === 'keyup') S.hold = false; else if (!e.repeat) abajo(S.x > v.mx ? S.x : (v.W + v.mx) / 2, S.y > v.sup ? S.y : (v.sup + v.fon) / 2);
    }, true));

    function pasa(dt) {
        reloj += dt; S.t += dt; ondas.forEach(o => o.t += dt); while (ondas.length && ondas[0].t > 1.3) ondas.shift(); gotas.forEach(g => { g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 620 * dt; g.t += dt; }); while (gotas.length && gotas[0].t > 1) gotas.shift();
        if (S.fase === 'vuela' && S.t > .95) fase('espera'); else if (S.fase === 'vuela' && S.t > .45 && !S.mojo) { S.mojo = 1; salpica(S.x, v.sup, 7); sfx('splash'); } if (S.fase !== 'vuela') S.mojo = 0;
        if (S.fase === 'espera' && S.t > S.espera) pica();
        else if (S.fase === 'ronda') { const n = S.t / S.dura; if ((n > .6 && S.nib < 1) || (n > .8 && S.nib < 2)) { S.nib++; S.tocada = .3; ondas.push({ x: S.x, t: 0 }); } if (n >= 1) { fase('pica'); salpica(S.x, v.sup, 8); sfx('splash'); S.vent = { c: 1.5, p: 1.4, r: 1.3, l: 1.3 }[S.pez.r]; } }
        else if (S.fase === 'pica' && S.t > S.vent) escapa('Se llevó el bocado. ¡A la próxima!');
        else if (S.fase === 'lucha') {
            const f = FUERZA[S.pez.r]; if (S.tiron > 0) { S.tiron -= dt; if (S.tiron <= 0) S.prox = azar(.9, 2); } else if ((S.prox -= dt) <= 0) { S.tiron = azar(.55, 1.05); if (S.hold) sfx('miss'); }
            const t = S.tiron > 0; if (S.hold) { S.ten += (t ? f.tira : .13) * dt; S.prog += (t ? .25 : 1) / f.seg * dt; } else { S.ten -= .75 * dt; S.prog -= (t ? .09 : .03) * dt; } S.ten = Math.max(0, S.ten); S.prog = lim(S.prog, .02, 1);
            pista(t ? '¡Está tirando! ¡Suelta!' : PISTAS.lucha); if (S.prog >= 1) atrapa(); else if (S.ten >= 1) escapa('¡Uy, se soltó! Suelta el hilo cuando el pez tire.');
        }
        S.tocada = Math.max(0, S.tocada - dt);
        fondoPeces.forEach(p => { p.x += p.v * dt; if (p.x < v.mx - 120 && p.v < 0 || p.x > v.W + 90) Object.assign(p, naceFondo(p.z, p.v < 0 ? v.W + 80 : v.mx - 110, -Math.sign(p.v) < 0 ? 1 : -1)); });
        if (reloj - (pasa.ui || 0) > 1 || reloj < (pasa.ui || 0)) { pasa.ui = reloj; const h = esNoche() ? '🌙 Noche' : '☀️ Día'; if ($('pes-hora').textContent !== h) pintaUI(); }
    }
    function salpica(x, y, n) { ondas.push({ x, t: 0 }); if (SETT.lowfx) return; for (let i = 0; i < n; i++) gotas.push({ x, y, vx: azar(-70, 70), vy: azar(-210, -90), t: 0 }); }
    function naceFondo(z, x, dir) { const L = PECES.filter(p => p.z === z && p.id !== 'bota' && p.id !== 'cangrejo' && p.r !== 'l' && (!p.h || esNoche())), alto = (v.fon - v.sup) / 3; return { z, x, y: v.sup + alto * z + azar(28, alto - 8), id: L[Math.floor(Math.random() * L.length)].id, v: dir * azar(12, 30), e: azar(.3, .48) + z * .06, f: azar(0, 6) }; }

    // ===================== DIBUJO =====================
    const capas = {};
    function mide() {
        const w = caja.clientWidth, h = caja.clientHeight, q = Math.min(SETT.lowfx ? 1 : 2, window.devicePixelRatio || 1); if (!w || !h) return; const W = Math.round(w * q), H = Math.round(h * q); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
        const s = Math.min(H / 600, W / 400); v.s = s; v.W = W / s; v.H = H / s; v.mx = v.W < 560 ? 104 : 168; const pie = $('pes-cebos').offsetHeight * q / s; v.sup = Math.max(190, Math.min(v.H * .4, 330)); v.fon = Math.max(v.sup + 170, v.H - pie - 26);
        if (S.x) { S.x = lim(S.x, v.mx + 40, v.W - 26); S.y = lim(S.y, v.sup + 34, v.fon - 16); }
        delete capas.d; delete capas.n; fondoPeces.length = 0; const n = v.W > 700 ? 4 : 2; for (let z = 0; z < 3; z++) for (let i = 0; i < n; i++) fondoPeces.push(naceFondo(z, azar(v.mx, v.W), Math.random() < .5 ? 1 : -1));
    }
    const alea = s => () => (s = s * 16807 % 2147483647) / 2147483647;
    function pino(g, x, y, s, n) { for (let i = 0; i < 3; i++) P(g, [x - (26 - i * 6) * s, y - i * 17 * s, x, y - (34 + i * 17) * s, x + (26 - i * 6) * s, y - i * 17 * s], n ? ['#123a4c', '#17465a', '#1d5468'][i] : ['#1f7a5a', '#2a8f69', '#38a57a'][i], n ? '#0c2036' : LIN, 2.4); P(g, [x - 8 * s, y - 55 * s, x, y - 68 * s, x + 8 * s, y - 55 * s, x + 2 * s, y - 58 * s], n ? '#b9cdf0' : '#fff', 0); }
    // Lo que no se mueve se dibuja una vez para el día y otra para la noche
    function escena(n) {
        const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height; const g = k.getContext('2d'); g.scale(v.s, v.s); const { W, H, sup, fon, mx } = v, r = alea(41);
        g.fillStyle = n ? V(g, 0, sup, '#0b1440', '#223a7d', '#5a6fb5') : V(g, 0, sup, '#4aa8f5', '#a5dcff', '#fff1d8'); g.fillRect(0, 0, W, sup + 4);
        if (n) { for (let i = 0; i < 90; i++) E(g, r() * W, r() * sup * .8, .6 + r() * 1.2, .6 + r() * 1.2, `rgba(255,255,255,${.4 + r() * .6})`, 0); brillo(g, W * .74, sup * .27, 70, '255,246,207', .5); E(g, W * .74, sup * .27, 22, 22, '#fff6cf', 0); [[-7, -5, 5], [6, 6, 4], [5, -9, 2.6]].forEach(([a, b, q]) => E(g, W * .74 + a, sup * .27 + b, q, q, '#ecdca4', 0)); }
        else { brillo(g, W * .74, sup * .3, 110, '255,240,170', .9); E(g, W * .74, sup * .3, 25, 25, '#fff3b0', 0); for (let i = 0; i < 4; i++) { const x = r() * W, y = sup * (.12 + r() * .35); [[-26, 5, 22], [0, 0, 28], [27, 5, 21]].forEach(([a, b, q]) => E(g, x + a, y + b, q, q * .5, 'rgba(255,255,255,.85)', 0)); } }
        const monte = (n0, base, alto, col, nieve) => { for (let i = 0; i <= n0; i++) { const x = W * i / n0 + (r() - .5) * 40, h = alto * (.65 + r() * .5), a = W / n0 * .85; P(g, [x - a, base, x, base - h, x + a, base], col, 0); P(g, [x - a * .28, base - h * .72, x, base - h, x + a * .28, base - h * .72, x + a * .1, base - h * .78, x - a * .06, base - h * .68], nieve, 0); } };
        const nm = Math.max(3, Math.round(W / 210)); monte(nm, sup, sup * .5, n ? '#33508f' : '#9dc3ea', n ? '#a9bfe8' : '#fff'); monte(nm + 1, sup, sup * .3, n ? '#26407a' : '#7aa9da', n ? '#8fa9dd' : '#f3faff');
        E(g, W * .55, sup + 6, W * .65, 26, n ? '#8fa7d8' : '#f2f9ff', 0); for (let x = mx + 60; x < W; x += 46 + r() * 60) pino(g, x, sup - 8 - r() * 8, .55 + r() * .4, n);
        // cabañita al otro lado del lago
        const cx = W * (W < 560 ? .86 : .87), cy = sup - 6; R(g, cx - 26, cy - 30, 52, 30, 2, n ? '#5a3a2c' : '#a4683a', n ? '#0c2036' : LIN, 2.4); P(g, [cx - 35, cy - 28, cx, cy - 56, cx + 35, cy - 28], n ? '#b9cdf0' : '#fff', n ? '#0c2036' : LIN, 2.4); R(g, cx - 18, cy - 22, 13, 12, 1, n ? '#ffd76b' : '#bfe8ff', n ? '#0c2036' : LIN, 2); R(g, cx + 4, cy - 23, 12, 23, 1, '#5a3417', n ? '#0c2036' : LIN, 2); if (n) brillo(g, cx - 12, cy - 16, 30, '255,215,107', .55);
        // agua
        g.fillStyle = n ? V(g, sup, H, '#2f62a8', '#173a7a', '#0a1c4a', '#061233') : V(g, sup, H, '#6fd3f7', '#2f9fe0', '#1a66b5', '#0d3a7d'); g.fillRect(0, sup, W, H - sup);
        const a3 = (fon - sup) / 3; [1, 2].forEach(i => { g.setLineDash([3, 11]); L(g, [mx - 20, sup + a3 * i, W, sup + a3 * i], 'rgba(255,255,255,.22)', 2); g.setLineDash([]); });
        // rocas a los lados y fondo de arena
        const roca = n ? ['#1c2f5e', '#24396e'] : ['#2c5a94', '#3a6cab']; [[W + 10, .62, 70], [W + 6, .85, 100]].forEach(([x, k2, q], i) => E(g, x, sup + (fon - sup) * k2, q * .6, q * .7, roca[i], n ? '#0a1838' : '#1b3f73', 3)); [[mx - 80, .5, 78], [mx - 90, .8, 118]].forEach(([x, k2, q], i) => E(g, x, sup + (fon - sup) * k2, q * .75, q * .8, roca[i], n ? '#0a1838' : '#1b3f73', 3));
        g.beginPath(); g.moveTo(-5, H + 5); g.lineTo(-5, fon + 6); for (let x = 0; x <= W + 40; x += 40) g.quadraticCurveTo(x - 20, fon + 2 + Math.sin(x * .021) * 7, x, fon + 8 + Math.sin(x * .021 + .6) * 7); g.lineTo(W + 45, H + 5); g.closePath(); g.fillStyle = n ? V(g, fon, H, '#4a5a8c', '#25305c') : V(g, fon, H, '#e8cf97', '#a98a5c'); g.fill(); g.strokeStyle = n ? '#0a1838' : LIN; g.lineWidth = 3; g.stroke();
        for (let i = 0; i < W / 34; i++) E(g, r() * W, fon + 18 + r() * (H - fon), 2 + r() * 3, 1.5 + r() * 2, n ? 'rgba(20,28,64,.6)' : 'rgba(120,86,40,.45)', 0);
        const cofre = [mx + (W - mx) * .3, fon + 10]; g.save(); g.translate(...cofre); g.rotate(-.12); R(g, -20, -20, 40, 22, 3, n ? '#5a3a2c' : '#9a5f33', LIN, 2.4); R(g, -21, -32, 42, 14, 6, n ? '#6b4634' : '#b9793f', LIN, 2.4); R(g, -4, -24, 8, 10, 2, '#ffc933', LIN, 2); g.restore();
        [[.62, '#ff7a8a'], [.68, '#ffb04a'], [.9, '#c98bff']].forEach(([k2, q]) => { const x = mx + (W - mx) * k2; [-12, 0, 12].forEach(a => { L(g, [x, fon + 12, x + a, fon - 14 + Math.abs(a) * .8], LIN, 9); L(g, [x, fon + 12, x + a, fon - 14 + Math.abs(a) * .8], n ? PescaPeces.tono(q, -.35) : q, 5); }); });
        // orilla de hielo donde se sienta el robot
        P(g, [-6, sup - 18, mx - 8, sup - 18, mx + 6, sup - 8, mx, sup + 14, mx - 16, sup + 24, mx - 34, sup + 58, mx - 62, sup + 40, mx - 84, sup + 86, -6, sup + 70], n ? V(g, sup - 18, sup + 80, '#c9dbfa', '#5d82c4') : V(g, sup - 18, sup + 80, '#ffffff', '#8fcdf0'), n ? '#0c2036' : LIN, 3); L(g, [12, sup + 6, mx - 22, sup + 4], n ? 'rgba(80,110,170,.6)' : 'rgba(120,180,225,.8)', 3); L(g, [20, sup + 26, mx - 58, sup + 22], n ? 'rgba(80,110,170,.6)' : 'rgba(120,180,225,.8)', 3);
        E(g, mx * .34, sup - 20, mx * .46, 9, n ? '#dbe7ff' : '#fff', 0); R(g, 8, sup - 44, 25, 25, 3, n ? '#35588f' : '#4a8fd6', n ? '#0c2036' : LIN, 2.6); E(g, 20.5, sup - 44, 12.5, 4, n ? '#1b2f5a' : '#26538a', n ? '#0c2036' : LIN, 2.4); g.beginPath(); g.arc(20.5, sup - 42, 14, PI, 0); g.strokeStyle = '#8b98b0'; g.lineWidth = 2.4; g.stroke();
        g.font = '800 13px "Baloo 2",sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.62)'; ZONAS.forEach((t, i) => g.fillText(t, W - 12, sup + a3 * i + 24));
        return k;
    }
    function aurora(k) {
        if (k <= 0) return; c.save(); c.globalAlpha = k * .55; c.globalCompositeOperation = 'lighter'; [['94,240,170', .16, 0], ['110,140,255', .26, 2], ['235,120,220', .1, 4]].forEach(([q, y, f]) => { const y0 = v.sup * y, h = v.sup * .34; c.beginPath(); const N = 16, pt = i => [v.W * i / N, y0 + Math.sin(i * .7 + reloj * .25 + f) * 14 + Math.sin(i * .31 - reloj * .12 + f) * 16]; for (let i = 0; i <= N; i++) c.lineTo(...pt(i)); for (let i = N; i >= 0; i--) { const [x, z] = pt(i); c.lineTo(x, z + h); } c.closePath(); const g = c.createLinearGradient(0, y0 - 20, 0, y0 + h + 20); g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(.3, `rgba(${q},.5)`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fill(); }); c.restore();
    }
    function hilo(x0, y0, x1, y1, tenso) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + (tenso ? 0 : 26), x1, y1); c.strokeStyle = S.ten > .75 && S.fase === 'lucha' ? '#ffb0a0' : 'rgba(255,255,255,.95)'; c.lineWidth = 1.8; c.stroke(); }
    function gancho(x, y) { c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x, y + 1); c.arc(x - 4.5, y + 1, 4.5, 0, PI * .9); c.strokeStyle = LIN; c.lineWidth = 5; c.lineCap = 'round'; c.stroke(); c.strokeStyle = '#e6edf7'; c.lineWidth = 2.4; c.stroke(); E(c, x - 4.5, y + 5, 4, 3.6, ['#e8b56b', '#6ee58a', '#ffd23e'][S.cebo], LIN, 1.6); if (S.cebo && !SETT.lowfx) brillo(c, x - 4, y + 4, 22, S.cebo > 1 ? '255,215,90' : '150,255,170', .55); }
    function boya(x, y) { c.save(); c.translate(x, y); L(c, [0, -8, 0, -17], LIN, 5); L(c, [0, -8, 0, -17], '#ffe14a', 2.4); E(c, 0, 0, 9, 9, '#fff', LIN, 2.6); c.beginPath(); c.arc(0, 0, 9, PI, 0); c.closePath(); c.fillStyle = '#f0453a'; c.fill(); c.strokeStyle = LIN; c.lineWidth = 2.6; c.stroke(); c.restore(); }
    function dibuja() {
        const { s, W, H, sup, fon, mx } = v, k = oscuro(), calma = SETT.lowfx, T = calma ? 0 : reloj; c.setTransform(1, 0, 0, 1, 0, 0);
        if (k < 1) c.drawImage(capas.d || (capas.d = escena(false)), 0, 0); if (k > 0) { c.globalAlpha = k; c.drawImage(capas.n || (capas.n = escena(true)), 0, 0); c.globalAlpha = 1; } c.setTransform(s, 0, 0, s, 0, 0);
        aurora(k);
        // rayos de luz, algas y peces de fondo
        if (!calma) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = mx + (W - mx) * (i + .5) / 5 + Math.sin(T * .3 + i) * 16, g = c.createLinearGradient(0, sup, 0, sup + (fon - sup) * .8); g.addColorStop(0, `rgba(190,235,255,${(.15 - k * .09)})`); g.addColorStop(1, 'rgba(190,235,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 10, sup); c.lineTo(x + 16, sup); c.lineTo(x + 66, fon); c.lineTo(x - 2, fon); c.fill(); } c.restore(); }
        for (let i = 0; i < W / 90; i++) { const x = mx - 60 + i * 90 + (i * 37 % 40), h = 30 + (i * 53 % 46), w = Math.sin(T * .9 + i) * 7, p = [x, fon + 12, x + w, fon - h * .4, x + w * .4, fon - h]; Q(c, p, null, k > .5 ? '#0d2b3c' : '#14543f', 8, true); Q(c, p, null, k > .5 ? '#1f6a5c' : i % 2 ? '#3fae74' : '#2f9466', 4.5, true); }
        fondoPeces.forEach(p => { const a = .34 * lim((p.x - mx - 10) / 60, 0, 1); if (!a) return; c.globalAlpha = a; pinta(c, p.id, p.x, p.y + Math.sin(T + p.f) * 4, p.e, p.v, T * 3 + p.f, s, '#062447'); c.globalAlpha = 1; }); if (!calma) for (let i = 0; i < 12; i++) { const y = fon - (T * 22 + i * 61) % (fon - sup); E(c, mx + ((i * 173) % (W - mx)) + Math.sin(T + i) * 5, y, 1.5 + i % 3, 1.5 + i % 3, 'rgba(255,255,255,.35)', 0); }

        // hilo, boya, anzuelo y pez
        const [px, py] = punta(), f = S.fase; let hx = S.x, hy = S.y, bx = S.x, by = sup, hay = true;
        if (f === 'vuela') { const q = Math.min(1, S.t / .45); hx = S.sx + (S.x - S.sx) * q; hy = S.sy + (sup - S.sy) * q - Math.sin(q * PI) * 90; bx = hx; by = hy; if (S.t > .45) { hy = sup + (S.y - sup) * Math.min(1, (S.t - .45) / .5); by = sup; } }
        else if (f === 'lucha') { const q = S.prog; hx = S.x + (mx + 30 - S.x) * q + Math.sin(T * 5) * 5 * (S.tiron > 0 ? 2.4 : 1); hy = S.y + (sup + 22 - S.y) * q + Math.cos(T * 4) * 4; }
        else if (f === 'quieto' || f === 'carta') { hay = false; hx = px + Math.sin(T * 1.2) * 4; hy = py + 46; }
        S.fx = hx;
        if (f === 'ronda') { const n = S.t / S.dura, q = 1 - Math.pow(1 - Math.min(1, n / .55), 2), x = S.x - S.lado * (34 + (1 - q) * 330) - S.lado * (S.tocada ? -8 : 0), x2 = lim(x, S.lado > 0 ? -90 : S.x, S.lado > 0 ? S.x : W + 90); c.globalAlpha = Math.min(.8, .25 + q * .6); pinta(c, S.pez.id, x2 - 0, S.y + 6 + Math.sin(T * 2) * 4 * (1 - q), .5, S.lado, T * 7, s, '#04182f'); c.globalAlpha = 1; }
        if (f === 'pica') pinta(c, S.pez.id, hx - S.lado * 26, hy + 6 + Math.sin(T * 18) * 4, .52, S.lado, T * 16, s, '#04182f');
        if (f === 'lucha') { const a = S.tiron > 0 ? 1 : -1; c.save(); c.translate(hx, hy + 6); c.rotate(Math.sin(T * 9) * .16); const q = lim((S.prog - .35) * 2, 0, 1); if (q < 1) pinta(c, S.pez.id, a * -24, 0, .55, a > 0 ? 1 : -1, T * (S.tiron > 0 ? 20 : 9), s, '#04182f'); if (q > 0) { c.globalAlpha = q; pinta(c, S.pez.id, a * -24, 0, .55, a > 0 ? 1 : -1, T * (S.tiron > 0 ? 20 : 9), s); c.globalAlpha = 1; } c.restore(); }
        // superficie: olas, ondas y gotas
        c.beginPath(); for (let x = mx - 6; x <= W + 12; x += 12) c.lineTo(x, sup + Math.sin(x * .05 + T * 1.6) * 2.2); c.strokeStyle = k > .5 ? 'rgba(200,220,255,.75)' : 'rgba(255,255,255,.95)'; c.lineWidth = 3.4; c.stroke();
        ondas.forEach(o => E(c, o.x, sup + 1, 8 + o.t * 46, 2 + o.t * 7, null, `rgba(255,255,255,${.8 * (1 - o.t / 1.3)})`, 2.4)); gotas.forEach(g => { if (g.y < sup + 4) E(c, g.x, g.y, 3, 3.6, '#d8f3ff', 'rgba(29,43,74,.5)', 1.2); });
        // robot y mascota pescando
        const ry = sup - 52, e = 1.25, voltea = player.facingLeft, anda = player.isMoving; player.facingLeft = false; player.isMoving = false; c.save(); c.translate(mx * .32, ry + 14); renderYefito(c, 0, Math.sin(T * 1.6) * 3); c.restore(); c.save(); c.translate(mx - 42, ry); c.scale(e, e); renderRobot(c, 0, 0); c.restore(); player.facingLeft = voltea; player.isMoving = anda;
        const mano = [mx - 20, ry + 16]; c.lineCap = 'round'; [[LIN, 8], ['#c98a4b', 4.4]].forEach(([q, w]) => { c.beginPath(); c.moveTo(mano[0] - 12, mano[1] + 9); c.quadraticCurveTo(mx + 26, sup - 78, px, py); c.strokeStyle = q; c.lineWidth = w; c.stroke(); }); E(c, mano[0] + 2, mano[1] - 1, 6, 6, '#e2574c', LIN, 2.4); const gi = f === 'lucha' && S.hold ? T * 14 : 0; L(c, [mano[0] + 2, mano[1] - 1, mano[0] + 2 + Math.cos(gi) * 9, mano[1] - 1 + Math.sin(gi) * 9], LIN, 3);
        if (hay) { if (f === 'lucha') hilo(px, py, hx, hy, true); else { const hund = f === 'pica' ? 15 + Math.sin(T * 20) * 3 : S.tocada ? 6 : Math.sin(T * 1.6 + bx * .05) * 1.6; hilo(px, py, bx, by + hund - 16, f === 'pica'); if (hy > by + 4) { L(c, [bx, by + hund + 8, hx, hy - 8], 'rgba(255,255,255,.6)', 1.5); } if (f !== 'pica') gancho(hx, hy); c.save(); if (f === 'pica') { c.beginPath(); c.rect(0, 0, W, H); c.globalAlpha = .75; } boya(bx, by + hund); c.restore(); } } else { hilo(px, py, hx, hy - 9, true); gancho(hx, hy); }
        if (f === 'pica') { const q = 1 + Math.sin(T * 16) * .1; c.save(); c.translate(S.x, sup - 46); c.scale(q, q); c.font = '800 46px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 11; c.strokeStyle = LIN; c.strokeText('!', 0, 14); c.fillStyle = '#ffe14a'; c.fillText('!', 0, 14); c.restore(); }
        if (f === 'lucha') barras();
    }
    function barras() {
        const w = Math.min(320, v.W - 40), x = (v.W - w) / 2, y = v.H - 66, t = S.tiron > 0, barra = (yy, k, col, txt) => { R(c, x, yy, w, 22, 11, 'rgba(6,24,52,.82)', '#fff', 2.5); if (k > .02) { c.save(); c.beginPath(); c.roundRect(x + 3, yy + 3, w - 6, 16, 8); c.clip(); c.fillStyle = col; c.fillRect(x + 3, yy + 3, (w - 6) * k, 16); c.restore(); } c.font = '800 13px "Baloo 2",sans-serif'; c.textAlign = 'left'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(6,24,52,.9)'; c.strokeText(txt, x + 12, yy + 15.5); c.fillStyle = '#fff'; c.fillText(txt, x + 12, yy + 15.5); };
        barra(y, S.prog, '#46c46e', 'Pez'); barra(y + 28, S.ten, S.ten > .75 ? '#f0453a' : S.ten > .5 ? '#ff9a3c' : '#ffd23e', t ? '¡Suelta!' : 'Hilo');
        pinta(c, S.pez.id, x + 3 + (w - 6) * S.prog, y + 11, .3, 1, reloj * 8, v.s, '#ffffff');
    }
    function ciclo(ahora) { if (!abierta) return; raf = requestAnimationFrame(ciclo); const dt = Math.min(.05, ultimo ? (ahora - ultimo) / 1000 : 0); ultimo = ahora; if (!v.W) mide(); if (!v.W || verAlbum) return; if (S.fase !== 'carta') pasa(dt); else reloj += dt; dibuja(); }

    // ===================== ÁLBUM =====================
    const dondeTxt = p => (p.z < 0 ? 'Cualquier zona' : ZONAS[p.z]) + (p.h === 'n' ? ' · de noche' : p.h === 'd' ? ' · de día' : '');
    function album(on) {
        verAlbum = on === undefined ? !verAlbum : on; $('pes-album').classList.toggle('hidden', !verAlbum); S.hold = false; ultimo = 0; if (!verAlbum) { pintaUI(); return; }
        const g = premia(); if (g) cust.toast('🎁 Mueble nuevo: ' + g, 4000); pintaAlbum();
    }
    function pintaAlbum() {
        const n = especies(), A = acuario();
        $('pes-meta').innerHTML = `<div class="pes-barra"><i style="width:${n / TOTAL * 100}%"></i><span>${n} de ${TOTAL} especies</span></div><div class="pes-premios">${PREMIOS.map(([m, , t]) => `<span class="${n >= m ? 'ok' : ''}">${n >= m ? '✔' : m + ' ·'} ${t}</span>`).join('')}</div>`;
        $('pes-fichas').innerHTML = PECES.map(p => { const e = D.c[p.id], r = RAREZAS[p.r], on = A.includes(p.id); return `<div class="pes-f ${e ? '' : 'no'}" style="--r:${r.col}"><i>${r.n}</i><img src="${foto(p.id, !e)}" alt=""><b>${e ? p.n : '¿?'}</b><small>${e ? `Récord ${medidaTxt(e[1])} · ${e[0]} pescado${e[0] > 1 ? 's' : ''}` : dondeTxt(p)}</small>${e ? `<button data-pes="pon" data-v="${p.id}" class="${on ? 'on' : ''}" aria-pressed="${on}">${on ? '✔ En el acuario' : 'Poner en acuario'}</button>` : ''}</div>`; }).join('');
        $('pes-acu').textContent = n >= PREMIOS[0][0] ? `En tu acuario: ${A.length} de ${MAX_ACUARIO}` : `Atrapa ${PREMIOS[0][0]} especies y ganas un acuario`; caja.querySelector('[data-pes=cabana]').classList.toggle('hidden', n < PREMIOS[0][0]);
    }
    function pon(id) {
        if (!tengo(id)) return; const A = acuario().slice(), i = A.indexOf(id); if (i >= 0) A.splice(i, 1); else if (A.length >= MAX_ACUARIO) { cust.toast(`Tu acuario está lleno: caben ${MAX_ACUARIO} peces. Saca uno primero.`); return; } else A.push(id);
        D.a = A; sfx(i >= 0 ? 'miss' : 'coin'); saveUserData(); pintaAlbum(); caja.querySelector(`[data-pes=pon][data-v=${id}]`)?.focus({ preventScroll: true });
    }

    // ===================== ABRIR Y CERRAR =====================
    function abre() {
        if (abierta) return; window.medirJuego?.('juego_2d', 'laguna'); mgClose(); abierta = true; primera = true; dadas = 0; ultimo = 0; if (document.activeElement) document.activeElement.blur(); Object.keys(keys).forEach(k => { keys[k] = false; }); player.targetX = player.x; player.targetY = player.y;
        caja.classList.remove('hidden'); $('pes-carta').classList.add('hidden'); verAlbum = false; $('pes-album').classList.add('hidden'); fase('quieto'); mide(); cancelAnimationFrame(raf); raf = requestAnimationFrame(ciclo);
    }
    function cierra() { if (!abierta) return; abierta = false; cancelAnimationFrame(raf); caja.classList.add('hidden'); S.fase = 'quieto'; S.hold = false; pase(); }
    const ACC = {
        sale: cierra, album: () => album(), sigue, pon, cebo(i) { i = Number(i); if (S.fase !== 'quieto' || !CEBOS[i]) return; if (coins < CEBOS[i].p) { cust.toast('🪙 Te faltan ' + (CEBOS[i].p - coins) + ' monedas'); return; } S.cebo = i; sfx('q' + i); pintaUI(); },
        cabana() { cierra(); teleportToMyIgloo(); Cabana.edita(); }
    };
    caja.addEventListener('click', e => { const b = e.target.closest('[data-pes]'); if (b && Object.prototype.hasOwnProperty.call(ACC, b.dataset.pes)) ACC[b.dataset.pes](b.dataset.v); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (abierta) mide(); }).observe(caja);
    // Con la laguna en pantalla no hace falta dibujar el mundo que queda tapado
    const _mundo = renderWorld; renderWorld = function () { if (!abierta) _mundo.apply(this, arguments); }; const _casa = renderIgloo; renderIgloo = function () { if (!abierta) _casa.apply(this, arguments); };

    return { abre, cierra, acuario, limpia: L => limpia(L, MAX_ACUARIO), une, lee, datos: () => D, estado: S, vista: v, elige, avanza(dt, mudo) { pasa(dt); if (!mudo) dibuja(); } };
})();
