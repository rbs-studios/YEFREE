// Pase de temporada en el mundo 2D: suma puntos, entrega premios y dibuja la ventana del pase.
// Las cuentas están en pase-datos.js y los premios propios de la temporada en pase-premios.js. Se carga al final de index.html.
//
// Para que otro juego 2D sume puntos: window.Pase?.suma(puntos, 'id_del_juego'). Los minijuegos que terminan con mgEnd ya suman solos.
window.Pase = (function () {
    const D = PaseDatos, $ = id => document.getElementById(id), tiene = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
    let e = D.lee(null), sel = 0, dijo = '', raf = 0;
    const nv = () => D.nivel(e.xp), cobrado = (t, n) => tiene(cust.tx, D.clave(t, n));
    const porCobrar = () => { const L = []; for (let n = 1; n <= nv(); n++) if (!cobrado(e.t, n)) L.push(n); return L; };
    const fechaFin = t => { const d = new Date(D.cierra(t) - 1); return d.getDate() + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][d.getMonth()]; };

    // ===================== GUARDADO =====================
    const _load = cust.load.bind(cust); cust.load = function (d) { e = D.lee(d && d.pase); _load(d); pinta(); };
    const _reset = cust.reset.bind(cust); cust.reset = function () { e = D.lee(null); _reset(); pinta(); };
    const _save = saveUserData; saveUserData = function () {
        _save.apply(this, arguments);
        try { if (currentUserKey) { const d = JSON.parse(localStorage.getItem(currentUserKey)); d.pase = e; localStorage.setItem(currentUserKey, JSON.stringify(d)); } } catch (x) { }
    };
    // Las monedas de un premio están en tx ('p:temporada:nivel'): se suman las que solo cobró el otro guardado
    const _merge = mergeSaves; mergeSaves = function (a, b, f) {
        const r = _merge.apply(this, arguments); if (!a || !b || !r) return r; r.pase = D.une(a.pase, b.pase); if (!r.pase) delete r.pase; r.tx = r.tx || {};
        [a, b].forEach(x => Object.keys(x.tx || {}).forEach(k => { if (k.startsWith('p:') && !tiene(r.tx, k)) { r.tx[k] = Number(x.tx[k]) || 0; r.coins += r.tx[k]; } })); return r;
    };

    // ===================== PUNTOS =====================
    function suma(n, juego) {
        if (!currentUserKey) return 0; e = D.lee(e); const r = D.suma(e, n, juego); if (!r.gan) return 0; saveUserData(); pinta(); aviso(r); return r.gan;
    }
    const _fin = mgEnd; mgEnd = function (s, r) { _fin.apply(this, arguments); r = Number(r) || 0; suma(r > 0 ? 15 + Math.min(35, r) : 5, r > 0 ? '2d:' + MG.id : ''); };
    const _cobra = cust.claim; cust.claim = function (i) { const x = this.daily().list[i], antes = x && x.claimed; _cobra.apply(this, arguments); if (x && !antes && x.claimed) suma(50); };
    const _racha = streakCheck; streakCheck = function () { const antes = cust.streak.last; _racha.apply(this, arguments); if (cust.streak.last !== antes) suma(40); };

    let tA = 0, acum = 0;
    function aviso(r) {
        const a = $('pase-aviso'); if (!a) return; acum = a.classList.contains('on') ? acum + r.gan : r.gan;
        a.innerHTML = `<span class="pase-anillo" style="--p:${avance()}"><span>${nv()}</span></span><span>${r.sube ? `<b>¡Nivel ${r.sube} del pase!</b><small>Tienes un premio por cobrar</small>` : `<b>+${acum} puntos de pase</b><small>${r.bono ? 'Incluye ' + r.bono + ' por jugar algo distinto hoy' : e.h >= D.TOPE_DIA ? 'Llegaste al tope de hoy' : falta()}</small>`}</span>`;
        if (abierto()) return; a.classList.add('on'); clearTimeout(tA); tA = setTimeout(() => a.classList.remove('on'), r.sube ? 4500 : 2600); if (r.sube) { sfx('badge'); confettiTrigger(); }
    }
    const avance = () => { const n = nv(); return n >= D.NIVELES ? 100 : Math.floor((e.xp - D.hasta(n)) / D.costo(n + 1) * 100); };
    const falta = () => nv() >= D.NIVELES ? 'Completaste el pase' : `Faltan ${D.hasta(nv() + 1) - e.xp} para el nivel ${nv() + 1}`;

    // ===================== PREMIOS =====================
    function info(p, t, n) {
        if (p.k === 'monedas') return { n: p.n + ' monedas', d: 'Van directo a tu cuenta.' };
        if (p.k === 'sorpresa') { const g = cust.tx['m:pase:' + t + ':' + n]; return g ? { n: Cabana.nombreMueble(g[0]), d: 'Tu mueble sorpresa. Está en el baúl de tu cabaña.' } : { n: 'Mueble sorpresa', d: 'Un mueble al azar para tu cabaña.' }; }
        if (p.k === 'mueble') return { n: Cabana.nombreMueble(p.id), d: 'Mueble para tu cabaña. Solo se consigue en este pase.' };
        if (p.k === 'pared') return { n: CabanaMuebles.PAREDES[p.id].n, d: 'Pared para tu cabaña. Se pone en Decorar, Paredes.' };
        if (p.k === 'suelo') return { n: CabanaMuebles.SUELOS[p.id].n, d: 'Suelo para tu cabaña. Se pone en Decorar, Suelos.' };
        if (p.k === 'estela') return { n: 'Estela de aurora', d: 'Dejas una cinta de luz al caminar. Todos la ven.' };
        const h = PasePremios.SOMBREROS[p.id]; return p.insignia ? { n: h.n, d: 'El premio mayor. Trae también la insignia ' + BADGES[p.insignia].name + '.' } : { n: h.n, d: 'Accesorio para tu robot. Solo se consigue en este pase.' };
    }
    // Entrega un premio una sola vez, aunque el guardado venga de otro equipo
    function entrega(t, n) {
        if (cobrado(t, n)) return false; const p = D.premios(t)[n - 1], c = D.clave(t, n), m = 'm:pase:' + t + ':' + n; cust.tx[c] = 0;
        const unico = id => { if (!cust.owned.includes(id)) cust.owned.push(id); if (!tiene(cust.tx, 'o:' + id)) cust.tx['o:' + id] = 0; };
        if (p.k === 'monedas') { coins += p.n; cust.tx[c] = p.n; }
        else if (p.k === 'sorpresa') { const L = Object.values(CabanaMuebles.M).filter(x => x.p >= p.a && x.p <= p.b); Cabana.regala(m, [L[Math.floor(Math.random() * L.length)].id]); }
        else if (p.k === 'mueble') Cabana.regala(m, [p.id]);
        else if (p.k === 'estela') { unico('estela:' + p.id); e.es = 1; }
        else unico(p.k === 'hat' ? p.id : p.k + ':' + p.id);
        if (p.insignia) cust.award(p.insignia);
        return true;
    }
    function cobra(lista) {
        const hechos = lista.filter(n => n <= nv() && entrega(e.t, n)); if (!hechos.length) return; updateDisplays(); saveUserData(); cust.render(); sfx(hechos.length > 1 ? 'badge' : 'coin');
        const monedas = hechos.reduce((s, n) => s + (Number(cust.tx[D.clave(e.t, n)]) || 0), 0), otros = hechos.filter(n => D.premios(e.t)[n - 1].k !== 'monedas');
        sel = hechos[hechos.length - 1]; dijo = hechos.length > 1 ? 'Cobraste ' + hechos.length + ' premios: ' + [monedas ? monedas + ' monedas' : ''].concat(otros.map(n => info(D.premios(e.t)[n - 1], e.t, n).n)).filter(Boolean).join(', ') + '.' : ''; pinta();
    }
    // Al cambiar de temporada, lo que no se cobró llega solo
    function cierraViejas() {
        if (!currentUserKey) return; const t0 = e.t; e = D.lee(e); if (e.t !== t0) pinta(); if (!e.pend.length) return;
        let n = 0; e.pend.forEach(x => { for (let i = 1; i <= D.nivel(x.xp); i++) if (entrega(x.t, i)) n++; }); e.pend = []; updateDisplays(); saveUserData(); cust.render(); pinta();
        if (n) cust.toast('🎁 Terminó la temporada: recibiste ' + n + (n === 1 ? ' premio que no habías cobrado' : ' premios que no habías cobrado'), 6000);
    }
    setInterval(cierraViejas, 4000);

    const estela = () => e.es && cust.owned.includes('estela:aurora') ? 'aurora' : '';
    // Qué se puede hacer con un premio ya cobrado: [texto del botón, acción]
    function uso(p) {
        if (p.k === 'hat') return player.hat === p.id ? ['Quitármelo', () => cust.hat('none')] : ['Ponérmelo', () => cust.hat(p.id)];
        if (p.k === 'estela') return estela() ? ['Quitármela', () => { e.es = 0; }] : ['Ponérmela', () => { e.es = 1; }];
        if (['mueble', 'sorpresa', 'pared', 'suelo'].includes(p.k)) return ['Ir a decorar', () => { cierra(); $('main-home-menu').classList.add('hidden'); if (currentTab !== 'casa' || currentIglooHost !== player.name) teleportToMyIgloo(); Cabana.edita(); }];
        return null;
    }

    // ===================== DIBUJO DE LOS PREMIOS =====================
    function robot(c, hat, x, y, s) {
        c.save(); c.translate(x, y); c.scale(s, s); if (idleLoaded && idleSpriteSheet.naturalWidth) { const w = idleSpriteSheet.width / SPRITE_COLS, h = idleSpriteSheet.height / SPRITE_ROWS; c.drawImage(idleSpriteSheet, 0, 0, w, h, -37.5, -37.5, 75, 75); } if (hat) drawHatAccessory(c, hat, 0, -25); c.restore();
    }
    function dibuja(cv, p, t, n) {
        const c = cv.getContext('2d'), W = 88, H = 84; cv.width = W * 2; cv.height = H * 2; c.scale(2, 2); c.imageSmoothingQuality = 'high'; const g = p.k === 'sorpresa' && cust.tx['m:pase:' + t + ':' + n];
        if (p.k === 'hat') robot(c, p.id, W / 2, 54, 1.02);
        else if (p.k === 'estela') { const a = Date.now(), q = []; for (let i = 0; i < 16; i++) q.push({ x: 2 + i * 3, y: 46 + Math.sin(i / 3) * 5, t: a - (16 - i) * 52 }); PasePremios.estela(c, q, a); robot(c, '', 60, 46, .78); }
        else if (p.k === 'monedas') { const k = p.n >= 80 ? 3 : p.n >= 50 ? 2 : 1, { E } = CabanaMuebles.pinceles; for (let j = 0; j < k; j++) { const x = W / 2 + (j - (k - 1) / 2) * 25, m = 3 + (j === 1 || k === 1 ? 2 : 0); for (let i = 0; i < m; i++) { E(c, x, 74 - i * 7, 15, 7, '#d98a00', '#5a3400', 2.2); E(c, x, 71.5 - i * 7, 15, 7, '#ffd23c', '#5a3400', 2.2); } E(c, x, 71.5 - (m - 1) * 7, 9, 3.8, '#ffe98a', '#d98a00', 1.5); } }
        else if (p.k === 'pared' || p.k === 'suelo') { const marco = () => { c.beginPath(); c.roundRect(6, 14, 76, 64, 8); }; marco(); c.save(); c.clip(); const s = .3; if (p.k === 'pared') { c.scale(s, s); c.translate(-330, 40); CabanaMuebles.PAREDES[p.id].d(c); } else { c.scale(s, s); c.translate(-330, -CabanaMuebles.PISO + 30); CabanaMuebles.SUELOS[p.id].d(c); } c.restore(); marco(); c.strokeStyle = '#eef8ff'; c.lineWidth = 3; c.stroke(); }
        else {
            const m = CabanaMuebles.M[p.k === 'mueble' ? p.id : g ? g[0] : 'regalo'], col = m.col[p.k === 'sorpresa' && !g ? 3 : 0], s = Math.min(1.15, 80 / m.w, 76 / m.h); c.translate(W / 2, m.k === 'c' ? 4 : m.k === 'p' || m.k === 'r' ? H - 3 - m.h * s / 2 : H - 3); c.scale(s, s); m.d(c, col); if (m.a) m.a(c, 40, col);
        }
    }

    // ===================== VENTANA =====================
    const FUENTES = [['Minijuegos 2D', '20 a 50'], ['Partidas del Mundo 3D', '20 a 80'], ['Cada misión del día', '50'], ['Entrar cada día', '40'], ['Cada juego distinto del día', '+30, hasta 5']];
    function monta() {
        const v = document.createElement('div'); v.id = 'pase-modal'; v.className = 'hidden'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-labelledby', 'pase-tit');
        v.innerHTML = `<div class="pase-caja"><canvas id="pase-cielo" aria-hidden="true"></canvas><div class="pase-dentro">
            <header><div><h3 id="pase-tit"></h3><p id="pase-fin"></p></div><button data-pase="cierra" class="pase-x" aria-label="Cerrar">✕</button></header>
            <div class="pase-av"><strong id="pase-nivel"></strong><div><div class="pase-barra"><i></i></div><p id="pase-falta"></p></div><button data-pase="todo" id="pase-todo" class="cp-button"></button></div>
            <div id="pase-pista"></div>
            <div id="pase-det" aria-live="polite"></div>
            <div class="pase-como"><p id="pase-hoy"></p><ul>${FUENTES.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul></div>
        </div></div>`;
        document.body.appendChild(v); const a = document.createElement('div'); a.id = 'pase-aviso'; a.setAttribute('role', 'status'); document.body.appendChild(a);
        v.addEventListener('click', x => { if (x.target === v) cierra(); });
    }
    const abierto = () => !$('pase-modal').classList.contains('hidden');
    function abre() {
        if (!currentUserKey) return; e = D.lee(e); const L = porCobrar(); sel = L[0] || Math.min(D.NIVELES, nv() + 1); dijo = ''; $('pase-modal').classList.remove('hidden'); $('pase-aviso').classList.remove('on'); $('pase-pista').innerHTML = ''; pinta();
        const o = $('pase-pista').querySelector(`[data-v="${sel}"]`); if (o) $('pase-pista').scrollLeft = o.offsetLeft - $('pase-pista').clientWidth / 2 + o.offsetWidth / 2; cancelAnimationFrame(raf); cielo();
    }
    function cierra() { $('pase-modal').classList.add('hidden'); cancelAnimationFrame(raf); }
    let uc = 0;
    function cielo(t) {
        if (!abierto()) return; if (!SETT.lowfx) raf = requestAnimationFrame(cielo); if (t && t - uc < 60) return; uc = t || 0;
        const c = $('pase-cielo'), w = c.clientWidth >> 1, h = c.clientHeight >> 1; if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); PasePremios.cielo(g, w, h, 17); PasePremios.aurora(g, 0, 0, w, Math.min(h, 230), (t || 0) / 4200, .42);
    }
    function pinta() {
        const n = nv(), L = porCobrar(); document.querySelectorAll('[data-pase="abre"] .pase-nv').forEach(x => { x.textContent = n; }); document.querySelectorAll('[data-pase="abre"]').forEach(b => { const a = b.matches('.pase-anillo') ? b : b.querySelector('.pase-anillo'); a.style.setProperty('--p', avance()); a.classList.toggle('hay', !!L.length); if (a === b) b.setAttribute('aria-label', `${D.nombre(e.t)}, nivel ${n}` + (L.length ? ', premios por cobrar' : '')); });
        document.querySelectorAll('.pase-nombre').forEach(x => { x.textContent = D.nombre(e.t); }); document.querySelectorAll('.pase-sub').forEach(x => { x.textContent = L.length ? (L.length === 1 ? '1 premio por cobrar' : L.length + ' premios por cobrar') : 'Gratis. ' + falta(); });
        if (!$('pase-modal') || !abierto()) return; const dias = Math.max(1, Math.ceil((D.cierra(e.t) - Date.now()) / 864e5));
        $('pase-tit').textContent = D.nombre(e.t); $('pase-fin').textContent = `Gratis para todos. Termina el ${fechaFin(e.t)}${dias <= 14 ? (dias === 1 ? ' (último día)' : ` (quedan ${dias} días)`) : ''}.`;
        $('pase-nivel').textContent = 'Nivel ' + n; document.querySelector('.pase-barra i').style.width = avance() + '%'; $('pase-falta').textContent = falta() + (n < D.NIVELES ? ' (' + (e.xp - D.hasta(n)) + ' de ' + D.costo(n + 1) + ')' : ''); $('pase-todo').textContent = 'Cobrar todo (' + L.length + ')'; $('pase-todo').style.visibility = L.length > 1 ? '' : 'hidden';
        $('pase-hoy').textContent = e.h >= D.TOPE_DIA ? 'Llegaste al tope de hoy: ' + D.TOPE_DIA + ' puntos. Mañana sigues.' : `Hoy llevas ${e.h} de ${D.TOPE_DIA} puntos. Subes jugando a lo que quieras:`;
        const P = D.premios(e.t), pista = $('pase-pista'), firma = i => (cobrado(e.t, i) ? 'c' : i <= n ? 'l' : 'b');
        if (pista.children.length !== P.length || pista.dataset.t !== String(e.t)) { pista.dataset.t = e.t; pista.innerHTML = P.map((p, i) => `<button data-pase="ve" data-v="${i + 1}" style="--alto:${46 + i * 1.5}px"><canvas></canvas><span class="bloque">${i + 1}</span></button>`).join(''); }
        P.forEach((p, i) => { const b = pista.children[i], f = firma(i + 1), k = f + (idleLoaded ? 1 : 0); b.className = 'pase-n ' + { c: 'cobrado', l: 'listo', b: 'cerrado' }[f] + (sel === i + 1 ? ' sel' : ''); b.setAttribute('aria-label', `Nivel ${i + 1}: ${info(p, e.t, i + 1).n}, ${{ c: 'cobrado', l: 'listo para cobrar', b: 'bloqueado' }[f]}`); if (b.dataset.k !== k) { b.dataset.k = k; dibuja(b.firstElementChild, p, e.t, i + 1); } });
        const p = P[sel - 1], o = info(p, e.t, sel), f = firma(sel), u = f === 'c' ? uso(p) : null;
        $('pase-det').innerHTML = `<div><b>${esc(o.n)}</b><p>${esc(dijo || o.d)}</p></div>` + (f === 'l' ? `<button data-pase="cobra" data-v="${sel}" class="cp-button">Cobrar</button>` : f === 'b' ? `<span class="pase-pide">Se abre en el nivel ${sel}</span>` : u ? `<button data-pase="usa" class="cp-button-green">${u[0]}</button>` : '<span class="pase-pide">Ya es tuyo</span>');
    }
    const ACC = {
        abre, cierra, ve(v) { sel = Number(v); dijo = ''; pinta(); }, cobra: v => { dijo = ''; cobra([Number(v)]); }, todo: () => cobra(porCobrar()),
        usa() { const u = uso(D.premios(e.t)[sel - 1]); if (!u) return; u[1](); sfx('coin'); saveUserData(); pinta(); }
    };
    document.addEventListener('click', x => { const b = x.target.closest && x.target.closest('[data-pase]'); if (b && tiene(ACC, b.dataset.pase)) ACC[b.dataset.pase](b.dataset.v); });
    document.addEventListener('keydown', x => { if (x.key === 'Escape' && abierto()) cierra(); });

    // ===================== ESTELA =====================
    const rastros = new WeakMap();
    function deja(c, quien, x, y) {
        const t = Date.now(); let q = rastros.get(quien); if (!q) rastros.set(quien, q = []); const u = q[q.length - 1]; if (u && Math.hypot(x - u.x, y - u.y) > 130) q.length = 0;
        if (!q.length || Math.hypot(x - u.x, y - u.y) > 4) q.push({ x, y, t }); while (q.length && t - q[0].t > 900) q.shift(); if (q.length > 1) PasePremios.estela(c, q, t);
    }
    const _yo = renderRobot; renderRobot = function (c, x, y) { if (estela()) deja(c, player, x, y); _yo.apply(this, arguments); };
    const _otro = renderRemoteRobot; renderRemoteRobot = function (c, p) { if (p.es === 'aurora') deja(c, p, p.x, p.y); _otro.apply(this, arguments); };

    monta(); pinta();
    return { suma, estela, abre, cierra, estado: () => JSON.parse(JSON.stringify(e)) };
})();
