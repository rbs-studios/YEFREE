// Mascotas robot del mundo 2D: adoptar, alimentar, jugar, niveles y trucos; te siguen por el mapa y duermen en tu cabaña.
// index.html y cabana.js llaman a estas funciones; los dibujos están en mascotas-dibujo.js.
//
// Guardado (campo "masc" de la cuenta):
//   l = { id: { n: nombre, c: color, h: comida, m: ánimo, e: energía, x: cariño } }   con = la que te acompaña ('' = ninguna; las demás están en casa)
//   at = cuándo se calculó el estado   dia = último día en que una mascota te trajo monedas
// Adoptar es una compra única: va en cust.owned como "pet:id", con su precio en cust.tx, igual que el resto de la tienda.
const Mascotas = (function () {
    const { X, COL, COMIDA, pinta, corazon, pelota, LIN } = MascotasDibujo;
    // Cambios por hora: [comida, ánimo, energía]. Nunca se enferman ni se van: con hambre solo se ponen tristes.
    const CONTIGO = [-8, -5, -25], EN_CASA = [-2.5, -1.5, 50], NIVEL_MAX = 10, ORO = COL.length - 1;
    const TRUCOS = [[2, 'giro', 'Giro', 1100], [4, 'voltereta', 'Voltereta', 900], [6, 'baile', 'Baile', 2600], [8, 'fuegos', 'Fuegos artificiales', 2400]];

    const $ = id => document.getElementById(id), tiene = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const num = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? lim(v, a, b) : d; };
    const limpiaN = (n, id) => String(typeof n === 'string' ? n : '').replace(/[<>&"'`\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 12) || X[id].n;
    const nace = id => ({ n: X[id].n, c: X[id].ci, h: 80, m: 80, e: 100, x: 0 });
    const vacio = () => ({ con: 'yefito', at: Date.now(), dia: '', l: { yefito: nace('yefito') } });

    let S = vacio(), sel = 'yefito', nuevoC = 0, listo = 0, bola = null, truco = null, nTruco = 0, vel = 0, avisada = '', tCaricia = 0, tJuego = 0, regaloA = 0;
    const efectos = [];

    // ===================== DATOS =====================
    const minimo = n => 25 * n * (n - 1) / 2, nivel = x => { let n = 1; while (n < NIVEL_MAX && x >= minimo(n + 1)) n++; return n; };
    function una(id, d) { const a = nace(id); if (!d || typeof d !== 'object') return a; a.n = limpiaN(d.n, id); a.x = Math.floor(num(d.x, 0, 1e6, 0)); a.c = Math.floor(num(d.c, 0, ORO, a.c)); if (a.c === ORO && nivel(a.x) < NIVEL_MAX) a.c = X[id].ci; ['h', 'm', 'e'].forEach(k => a[k] = num(d[k], 0, 100, 80)); return a; }
    // Lee un guardado: solo valen las mascotas que están en owned (y Yefito, que es de todos)
    function lee(d, owned) {
        const c = d && d.masc && typeof d.masc === 'object' ? d.masc : {}, r = vacio(), L = Array.isArray(owned) ? owned : []; r.l = {};
        Object.keys(X).forEach(id => { if (id === 'yefito' || L.includes('pet:' + id)) r.l[id] = una(id, tiene(c.l, id) ? c.l[id] : null); });
        r.at = Math.min(Date.now(), num(c.at, 0, 1e15, Date.now())); r.dia = typeof c.dia === 'string' ? c.dia.slice(0, 10) : ''; r.con = c.con === '' || tiene(r.l, c.con) ? c.con : 'yefito'; return r;
    }
    const enCama = id => Object.keys(S.l).filter(k => k !== S.con).indexOf(id) < Cabana.camas();
    // Pasa el tiempo. Mientras no juegas, todas descansan en casa.
    function avanza(fuera) {
        const h = Math.max(0, Date.now() - S.at) / 36e5; S.at = Date.now(); if (!h) return;
        Object.keys(S.l).forEach(id => { const a = S.l[id], va = id === S.con && !fuera, q = va ? CONTIGO : EN_CASA, ke = va ? (X[id].lenta ? .5 : 1) : enCama(id) ? 2 : 1; a.h = lim(a.h + q[0] * h, 0, 100); a.m = lim(a.m + q[1] * h, 0, 100); a.e = lim(a.e + q[2] * ke * h, 0, 100); });
    }
    function reinicia() { S = vacio(); sel = 'yefito'; bola = truco = null; avisada = ''; regaloA = Date.now() + 25000; }
    function carga(d) { reinicia(); S = lee(d, d.owned); avanza(true); sel = S.con || 'yefito'; }
    const datos = () => { avanza(); const r = { con: S.con, at: S.at, dia: S.dia, l: {} }; Object.keys(S.l).forEach(id => { const a = S.l[id]; r.l[id] = { n: a.n, c: a.c, x: a.x, h: Math.round(a.h * 10) / 10, m: Math.round(a.m * 10) / 10, e: Math.round(a.e * 10) / 10 }; }); return r; };
    // Une dos guardados: el estado es el más reciente y el cariño, el mayor. Los precios ya los ajusta settleMerge con owned y tx.
    function une(r, base, other) {
        const A = lee(base, r.owned), B = lee(other, r.owned), ta = Number(base.masc && base.masc.at) || 0, tb = Number(other.masc && other.masc.at) || 0, N = tb > ta ? B : A, V = N === A ? B : A, cn = (N === A ? base : other).masc || {};
        const l = {}; Object.keys(N.l).forEach(id => { l[id] = Object.assign({}, tiene(cn.l, id) ? N.l[id] : V.l[id], { x: Math.max(N.l[id].x, V.l[id].x) }); }); r.masc = { con: N.con, at: Math.max(ta, tb) || Date.now(), dia: A.dia > B.dia ? A.dia : B.dia, l };
    }
    const guarda = () => { saveUserData(); Cabana.avisaRed(); panel(); }, mia = () => S.l[S.con] || null, triste = a => a.h < 25 || a.m < 20;

    // ===================== CUIDAR =====================
    function carino(id, n) {
        const a = S.l[id], antes = nivel(a.x); a.x += n; const ya = nivel(a.x); if (ya === antes) return;
        const t = TRUCOS.find(q => q[0] > antes && q[0] <= ya); confettiTrigger(); sfx('badge'); cust.toast(`⭐ ${a.n} subió al nivel ${ya}` + (t ? ` y aprendió un truco: ${t[2]}` : ya === NIVEL_MAX ? ' y ya puede ser de oro' : ''), 5000);
        if (ya >= 5 && Cabana.regala('m:masc5', ['masc_casita'])) setTimeout(() => cust.toast('🎁 Ganaste la Casita de robot. Está en el baúl de tu cabaña.', 5000), 5200);
        if (ya >= NIVEL_MAX) cust.award('entrenador');
    }
    function brota(id, t) { if (id === S.con) efectos.push({ t, n: 0, x: Math.random() * 16 - 8 }); escena.push({ t, n: 0, x: Math.random() * 40 - 20 }); }
    function come(k) {
        const a = S.l[sel], f = COMIDA[k]; if (!a || !f) return; avanza(); if (a.h >= 95) { cust.toast(`${a.n} ya está lleno. Dale de comer más tarde.`); return; }
        if (coins < f.p) { cust.toast('🪙 Te faltan ' + (f.p - coins) + ' monedas'); return; } const fav = X[sel].fav === k;
        coins -= f.p; updateDisplays(); a.h = Math.min(100, a.h + f.h); a.m = Math.min(100, a.m + f.m + (fav ? 10 : 0)); listo = Date.now() + 2600; brota(sel, k); if (fav) brota(sel, 'amor'); sfx('buy'); carino(sel, Math.round(f.h / 5) + (fav ? 5 : 2)); cust.qadd('masc'); guarda();
    }
    function cansada(a) { if (a.e >= 12) return false; cust.toast(`${a.n} no tiene energía. Mándala a dormir a tu cabaña.`); return true; }
    function juega() {
        const a = S.l[sel]; if (!a) return; if (sel !== S.con) { cust.toast(`${a.n} está en casa. Pídele que te acompañe para jugar.`); return; } if (cansada(a) || bola) return;
        if (Date.now() < tJuego) { cust.toast(`${a.n} está recuperando el aliento…`); return; } tJuego = Date.now() + 12000; cierra(); const d = player.facingLeft ? -1 : 1, [x0, y0, x1, y1] = zona(); let tx = player.x + d * 190; if (tx < x0 || tx > x1) tx = player.x - d * 190;
        bola = { x: player.x, y: player.y + 10, ax: player.x, ay: player.y + 10, bx: lim(tx, x0, x1), by: lim(player.y + 26 + Math.random() * 60 - 30, y0, y1), n: 0, f: 0 }; sfx('throw');
    }
    function finJuego() { bola = null; const a = mia(); if (!a) return; const sube = a.m < 99; a.m = Math.min(100, a.m + 18); a.h = Math.max(0, a.h - 3); a.e = Math.max(0, a.e - 5); listo = Date.now() + 2600; brota(S.con, 'amor'); sfx('emote'); if (sube) carino(S.con, 6); cust.qadd('masc'); guarda(); }
    function acaricia(id) { const a = S.l[id]; if (!a) return; listo = Date.now() + 1800; brota(id, 'amor'); sfx('emote'); if (Date.now() < tCaricia) return; tCaricia = Date.now() + 30000; const sube = a.m < 99; a.m = Math.min(100, a.m + 6); if (sube) carino(id, 2); guarda(); }
    function hazTruco(k) {
        const a = S.l[sel], q = TRUCOS.find(t => t[1] === k); if (!a || !q || nivel(a.x) < q[0]) return; if (sel !== S.con) { cust.toast(`${a.n} está en casa. Pídele que te acompañe para hacer trucos.`); return; } if (cansada(a) || truco) return;
        a.e = Math.max(0, a.e - 1); truco = { k, t0: Date.now(), ms: q[3] }; nTruco = (nTruco + 1) % 90; listo = Date.now() + q[3]; sfx('emote'); panel();
    }
    function acompana(id) { avanza(); if (id && !S.l[id]) return; if (id && cansada(S.l[id])) return; const antes = mia(); S.con = id; bola = truco = null; efectos.length = 0; if (id) { activePet.x = player.x - 40; activePet.y = player.y + 26; sfx('emote'); cust.toast(`${S.l[id].n} viene contigo`); } else if (antes) { sfx('miss'); cust.toast(`${antes.n} se fue a dormir a tu cabaña`); } guarda(); }
    function adopta() {
        const id = sel, m = X[id]; if (!m || S.l[id]) return; const e = $('masc-nombre'), n = filterText(limpiaN(e && e.value, id));
        if (m.req ? !cust.has(m.req) : coins < m.p) { cust.toast(m.req ? '🔒 ' + m.como : '🪙 Te faltan ' + (m.p - coins) + ' monedas'); return; }
        coins -= m.p; cust.owned.push('pet:' + id); cust.tx['o:pet:' + id] = -m.p; S.l[id] = Object.assign(nace(id), { n, c: nuevoC }); if (e) e.value = n; updateDisplays(); confettiTrigger(); sfx('badge');
        if (Object.keys(S.l).length >= 4) cust.award('refugio'); const cama = Cabana.regala('m:masc', ['masc_cama']); acompana(id); cust.toast(`🎉 ¡Adoptaste a ${n}!` + (cama ? ' Te regalamos una camita: está en el baúl de tu cabaña.' : ''), 5500);
    }
    const hoy = () => ymd(new Date()), hayRegalo = () => { const a = mia(); return !!a && currentUserKey && S.dia !== hoy() && Date.now() > regaloA && a.h >= 50 && a.m >= 50; };
    function cobra() { const a = mia(), n = 10 + nivel(a.x) * 2; S.dia = hoy(); coins += n; updateDisplays(); listo = Date.now() + 2600; brota(S.con, 'moneda'); brota(S.con, 'amor'); sfx('coin'); cust.toast(`🎁 ${a.n} encontró ${n} monedas para ti. Vuelve mañana por más.`, 4500); carino(S.con, 5); guarda(); }

    setInterval(() => {
        avanza(); if (!currentUserKey) return; panel(true); const a = mia(); if (!a) return;
        if (a.e <= 0) { cust.toast(`😴 ${a.n} se quedó sin energía y se fue a dormir a tu cabaña`, 4500); S.con = ''; bola = truco = null; guarda(); return; }
        const enJuego = $('main-home-menu').classList.contains('hidden') && $('auth-overlay').classList.contains('hidden'); if (enJuego && a.h < 25 && avisada !== S.con) { avisada = S.con; cust.toast(`${a.n} tiene hambre. Dale de comer con el botón 🐾`, 5000); }
    }, 5000);

    // ===================== SEGUIRTE POR EL MAPA =====================
    const zona = () => currentTab === 'casa' ? [40, CabanaMuebles.PISO + 14, CabanaMuebles.ANCHO - 40, CabanaMuebles.ALTO - 8] : [35, canvas.height * .3 + 26, canvas.width - 35, canvas.height - 8];
    function sigue() {
        const p = activePet; let gx = player.x + (player.facingLeft ? 42 : -42), gy = player.y + 26, k = .1, max = 9;
        if (bola) {
            bola.n++; const q = Math.min(1, bola.n / 34); if (!bola.f) { bola.x = bola.ax + (bola.bx - bola.ax) * q; bola.y = bola.ay + (bola.by - bola.ay) * q - Math.abs(Math.sin(q * Math.PI * 2)) * 46 * (1 - q * .5); }
            if (!bola.f) { gx = bola.bx; gy = bola.by; if (q >= 1 && Math.hypot(p.x - gx, p.y - gy) < 16) bola.f = 1; } else { gx = player.x + (p.x < player.x ? -34 : 34); bola.x = p.x + (p.izq ? -20 : 20); bola.y = p.y - 12; if (Math.hypot(p.x - gx, p.y - gy) < 14) finJuego(); } max = 5.5; k = .16;
            if (bola && bola.n > 600) bola = null;
        }
        let dx = (gx - p.x) * k, dy = (gy - p.y) * k; const d = Math.hypot(dx, dy); if (Math.hypot(gx - p.x, gy - p.y) > 420) { p.x = gx; p.y = gy; dx = dy = 0; } else { if (d > max) { dx *= max / d; dy *= max / d; } p.x += dx; p.y += dy; }
        const v = Math.min(1, Math.hypot(dx, dy) / 2.2); vel += ((v > .12 ? Math.max(.35, v) : 0) - vel) * .25; if (Math.abs(dx) > .5) p.izq = dx < 0; else if (vel < .1) p.izq = player.facingLeft;
    }
    const estilo = (o, a) => Object.assign({ t: animFrameCounter, img: yefitoSpriteSheet, bajo: SETT.lowfx, s: triste(a) }, o);
    const pasoTruco = q => { if (!q) return null; const p = (Date.now() - q.t0) / q.ms; return p < 1 ? { k: q.k, p } : null; };
    function letrero(c, n, x, y) { c.save(); c.font = '800 10px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#14305c'; c.strokeText(n, x, y); c.fillStyle = '#d5f1ff'; c.fillText(n, x, y); c.restore(); }
    // Globo de pensamiento: qué necesita
    function globo(c, x, y, fn) { c.save(); y += Math.sin(animFrameCounter * .08) * 2; c.fillStyle = '#fff'; c.strokeStyle = LIN; c.lineWidth = 2; [[x - 6, y + 17, 2.2], [x - 3, y + 12.5, 3]].forEach(([a, b, r]) => { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); c.stroke(); }); c.beginPath(); c.arc(x + 2, y, 12, 0, 7); c.fill(); c.stroke(); c.translate(x + 2, y); c.scale(.52, .52); fn(c); c.restore(); }
    const paquete = c => { c.lineWidth = 3; c.strokeStyle = LIN; c.fillStyle = '#ff5fa8'; c.beginPath(); c.roundRect(-13, -7, 26, 20, 3); c.fill(); c.stroke(); c.fillStyle = '#ffe14a'; c.fillRect(-3, -6, 6, 18); c.beginPath(); c.ellipse(-6, -11, 6, 4, .5, 0, 7); c.ellipse(6, -11, 6, 4, -.5, 0, 7); c.fill(); c.stroke(); };
    const alto = id => 46 + X[id].sube * .8;
    function dibujaEfectos(c, L, x, y, s) { for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (++e.n > 70) { L.splice(i, 1); continue; } const p = e.n / 70; c.save(); c.globalAlpha = 1 - p * p; c.translate(x + e.x * s, y - p * 34 * s); if (e.t === 'amor') { corazon(c, 0, 0, s * .9, '#ff4f7e'); } else { c.scale(.6 * s, .6 * s); if (e.t === 'moneda') { c.fillStyle = '#ffd23f'; c.strokeStyle = LIN; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 12, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#b97a00'; c.fillRect(-2, -6, 4, 12); } else COMIDA[e.t].d(c); } c.restore(); } }
    // La mascota que te acompaña
    function propia(c, x, y) {
        const a = mia(); if (!a) return; const id = S.con; truco = truco && Date.now() - truco.t0 < truco.ms ? truco : null;
        pinta(c, id, a.c, x, y, estilo({ v: vel, izq: activePet.izq, f: Date.now() < listo || (a.h > 60 && a.m > 85), aura: activePet.aura, gorro: activePet.hat, truco: pasoTruco(truco) }, a)); letrero(c, a.n, x, y + 14); if (bola) pelota(c, bola.x, bola.y - 7, 7, bola.x * .12);
        dibujaEfectos(c, efectos, x, y - alto(id), 1); const g = y - alto(id) - 16, gx = x - (activePet.izq ? -14 : 14);
        if (hayRegalo()) globo(c, gx, g, paquete); else if (a.h < 25) globo(c, gx, g, COMIDA[X[id].fav].d); else if (a.e < 15) globo(c, gx, g, COMIDA.bateria.d); else if (a.m < 20) globo(c, gx, g, q => pelota(q, 0, 0, 13, 0));
    }
    function previa(c, x, y) { const a = mia(); if (a) pinta(c, S.con, a.c, x, y, estilo({ v: 0, izq: true, f: a.m > 60, aura: activePet.aura, gorro: activePet.hat, sinSombra: true }, a)); }
    // Tocar a tu mascota en el mapa: recoger su regalo o acariciarla
    function toca(x, y) { const a = mia(); if (!a || Math.abs(x - activePet.x) > 26 || y > activePet.y + 8 || y < activePet.y - alto(S.con) - 6) return false; if (hayRegalo()) cobra(); else acaricia(S.con); return true; }

    // ===================== LAS DE LOS DEMÁS =====================
    // Viaja con tu posición: [mascota, color, nombre, está triste, truco + número]
    const red = () => { const a = mia(); return a ? [S.con, a.c, a.n, triste(a) ? 1 : 0, pasoTruco(truco) ? truco.k + ':' + nTruco : ''] : []; };
    function deRed(p) {
        if (p._pm === p.pm && p._ma) return p._ma; const r = p.pm; p._pm = r; if (r === undefined) return p._ma = { id: 'yefito', c: 0, n: '', s: 0 }; // versión anterior del juego: siempre Yefito
        if (!Array.isArray(r) || !tiene(X, r[0])) return p._ma = { id: '' }; const t = typeof r[4] === 'string' ? r[4] : ''; if (t !== p._mt) { p._mt = t; const q = TRUCOS.find(k => k[1] === t.split(':')[0]); if (q) p._tr = { k: q[1], t0: Date.now(), ms: q[3] }; }
        return p._ma = { id: r[0], c: Math.floor(num(r[1], 0, ORO, 0)), n: filterText(limpiaN(r[2], r[0])), s: r[3] ? 1 : 0 };
    }
    function remota(c, p) {
        const m = deRed(p); if (!m.id || p.petx == null) return; const dx = p.petx - (p._px == null ? p.petx : p._px), dy = p.pety - (p._py == null ? p.pety : p._py); p._px = p.petx; p._py = p.pety; const v = Math.min(1, Math.hypot(dx, dy) / 2.2); p._pv = (p._pv || 0) + ((v > .12 ? Math.max(.35, v) : 0) - (p._pv || 0)) * .25; if (Math.abs(dx) > .4) p._pi = dx < 0; else if (p._pv < .1) p._pi = p.facingLeft;
        const tr = pasoTruco(p._tr); pinta(c, m.id, m.c, p.petx, p.pety, { t: animFrameCounter + 40, img: yefitoSpriteSheet, bajo: SETT.lowfx, v: p._pv, izq: p._pi, s: m.s, f: !!tr, aura: /^#[0-9a-f]{3,8}$/i.test(p.pa) ? p.pa : 'none', gorro: p.ph, truco: tr }); if (m.n) letrero(c, m.n, p.petx, p.pety + 14);
    }

    // ===================== EN LA CABAÑA =====================
    // Las que no te acompañan están en casa: [mascota, color, nombre, dormida]. Se envía a las visitas junto con la decoración.
    const noche = () => { const h = new Date().getHours(); return h >= 21 || h < 8; };
    const enCasa = () => Object.keys(S.l).filter(id => id !== S.con).map(id => [id, S.l[id].c, S.l[id].n, S.l[id].e < 99 || noche() ? 1 : 0]);
    const limpia = L => { const v = {}; return (Array.isArray(L) ? L : []).slice(0, Object.keys(X).length).filter(a => Array.isArray(a) && tiene(X, a[0]) && !v[a[0]] && (v[a[0]] = 1)).map(a => [a[0], Math.floor(num(a[1], 0, ORO, 0)), filterText(limpiaN(a[2], a[0])), a[3] ? 1 : 0]); };
    const PISO_CASA = [[250, 520], [700, 540], [360, 560], [600, 480], [150, 460], [820, 470], [480, 560], [300, 440], [660, 420], [90, 550]];
    // Cada una ocupa una cama; si no alcanzan, duerme en el suelo de la primera habitación
    function sitios(casa, cuarto) {
        const M = CabanaMuebles.M, camas = []; casa.rooms.forEach((r, n) => r.it.forEach(i => { if (M[i[0]].cama) camas.push([n, i[1], i[2], M[i[0]].cama]); })); let s = 0;
        return (casa.ms || []).map((a, j) => { const b = camas[j]; if (b) return { a, n: b[0], x: b[1], y: b[2], z: b[3] }; const q = PISO_CASA[s++ % PISO_CASA.length]; return { a, n: 0, x: q[0], y: q[1], z: 0 }; }).filter(q => q.n === cuarto);
    }
    const dibujaEnCasa = (c, casa, cuarto) => sitios(casa, cuarto).map(({ a, x, y, z }, j) => [y + .2, () => { pinta(c, a[0], a[1], x, y - z, { t: animFrameCounter + j * 37, img: yefitoSpriteSheet, bajo: SETT.lowfx, v: 0, d: a[3], f: !a[3], sinSombra: z > 0 }); letrero(c, a[2], x, y + 15); }]);
    // Tocar a una que está en casa: la tuya abre su ficha
    function tocaEnCasa(x, y, casa, cuarto, esMia) { if (toca(x, y)) return true; const q = sitios(casa, cuarto).find(q => Math.abs(x - q.x) < 28 && y < q.y + 6 && y > q.y - q.z - alto(q.a[0])); if (!q) return false; if (esMia) abre(q.a[0]); else { cust.toast(`${q.a[2]} ${q.a[3] ? 'está durmiendo. ¡Shhh!' : 'te saluda'}`); } return true; }

    // ===================== PANEL =====================
    const escena = [], minis = {}; let tl = 0;
    const mini = (k, w, h, fn) => { if (minis[k]) return minis[k]; const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); fn(g); return minis[k] = c.toDataURL(); };
    const miniMasc = (id, ci) => { if (id === 'yefito' && !yefitoSpriteSheet.naturalWidth) return ''; return mini(id + ci, 64, 56, g => pinta(g, id, ci, 31, 52, { t: 60, v: 0, img: yefitoSpriteSheet, sinSombra: true, bajo: true, esc: .95 - X[id].sube * .012 })); };
    const miniComida = k => mini('c' + k, 38, 38, g => { g.translate(19, 19); COMIDA[k].d(g); });
    function crea() {
        if ($('masc-modal')) return; const d = document.createElement('div'); d.id = 'masc-modal'; d.className = 'hidden';
        d.innerHTML = `<div class="cp-box masc-caja" role="dialog" aria-label="Mascotas"><div class="masc-cab"><h3>🐾 Mascotas robot</h3><span id="masc-saldo"></span><button data-masc="cierra" aria-label="Cerrar">✕</button></div><div id="masc-tira"></div><div class="masc-cuerpo"><div class="masc-izq"><canvas id="masc-lienzo" width="640" height="440"></canvas><div id="masc-ficha"></div></div><div id="masc-der"></div></div></div>`;
        document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) cierra(); });
        $('masc-lienzo').addEventListener('click', () => { if (S.l[sel]) acaricia(sel); });
    }
    const abierto = () => { const m = $('masc-modal'); return !!m && !m.classList.contains('hidden'); };
    function abre(id) { crea(); elige(id && tiene(X, id) ? id : S.con || sel); $('masc-modal').classList.remove('hidden'); $('emote-pop').classList.add('hidden'); $('badge-toast').style.opacity = 0; panel(); cancelAnimationFrame(tl); anima(); const b = document.querySelector('#masc-tira .on'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    function cierra() { if (!abierto()) return; renombra(); $('masc-modal').classList.add('hidden'); cancelAnimationFrame(tl); }
    function elige(id) { renombra(); sel = id; nuevoC = X[id].ci; escena.length = 0; }
    function renombra() { const e = $('masc-nombre'), a = S.l[sel]; if (!e || !a || e.dataset.id !== sel) return; const n = filterText(limpiaN(e.value, sel)); if (n !== a.n) { a.n = n; saveUserData(); Cabana.avisaRed(); } }
    function anima() {
        tl = requestAnimationFrame(anima); const c = $('masc-lienzo').getContext('2d'), a = S.l[sel], t = SETT.lowfx ? 60 : animFrameCounter, d = !!a && sel !== S.con, n = d || noche();
        c.setTransform(2, 0, 0, 2, 0, 0); const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, n ? '#101c4c' : '#4fb4f5'); g.addColorStop(1, n ? '#3b5aa8' : '#d3f0ff'); c.fillStyle = g; c.fillRect(0, 0, 320, 220);
        if (n) for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,255,255,${.4 + .4 * Math.sin(t * .04 + i)})`; c.fillRect((i * 73) % 320, (i * 41) % 110, 2, 2); }
        c.fillStyle = n ? '#5f7fc4' : '#a9d8f2'; c.beginPath(); c.moveTo(0, 165); [[50, 105], [95, 150], [150, 88], [215, 150], [262, 112], [320, 160], [320, 220], [0, 220]].forEach(p => c.lineTo(...p)); c.fill(); c.fillStyle = n ? '#c4d5f5' : '#f6fbff'; c.beginPath(); c.ellipse(160, 210, 230, 56, 0, 0, 7); c.fill();
        if (a) { const q = pasoTruco(sel === S.con ? truco : null); pinta(c, sel, a.c, 156, 192, estilo({ t, v: 0, d, f: Date.now() < listo || (a.h > 60 && a.m > 60), aura: d ? 'none' : activePet.aura, gorro: d ? 'none' : activePet.hat, truco: q, esc: 2.1 }, a)); dibujaEfectos(c, escena, 156, 85, 2); }
        else pinta(c, sel, nuevoC, 156, 192, { t, v: 0, f: true, img: yefitoSpriteSheet, esc: 2.1, bajo: SETT.lowfx });
    }
    let huella = '';
    // suave = refresco periódico: no toca nada si no hay cambios visibles ni mientras escribes el nombre
    function panel(suave) {
        if (!abierto()) return; if (!S.l[sel] && !tiene(X, sel)) sel = 'yefito'; const a = S.l[sel], m = X[sel], h = JSON.stringify([sel, S.con, coins, nuevoC, Object.keys(S.l), a && [a.c, a.x, Math.round(a.h), Math.round(a.m), Math.round(a.e)], cust.badges.length]); if (suave && (h === huella || document.activeElement === $('masc-nombre'))) return; huella = h;
        $('masc-saldo').textContent = coins + ' 🪙'; const tira = $('masc-tira'), sx = tira.scrollLeft, orden = Object.keys(X).filter(id => S.l[id]).concat(Object.keys(X).filter(id => !S.l[id]));
        tira.innerHTML = orden.map(id => { const s = S.l[id], q = X[id]; return `<button data-masc="ver" data-v="${id}" class="${id === sel ? 'on' : ''} ${s ? 'mia' : ''}"><img src="${miniMasc(id, s ? s.c : q.ci)}" alt=""><b>${esc(s ? s.n : q.n)}</b><small>${s ? (id === S.con ? 'Contigo' : 'En casa') : q.req ? 'Premio' : q.p + ' 🪙'}</small></button>`; }).join(''); tira.scrollLeft = sx;
        const col = a ? a.c : nuevoC, nv = a ? nivel(a.x) : 1, viejo = $('masc-nombre'), escrito = viejo && viejo.dataset.id === sel ? viejo.value : a ? a.n : m.n, foco = viejo && document.activeElement === viejo;
        const colores = sel === 'yefito' ? '' : `<div class="masc-col">${COL.map((k, i) => { const no = i === ORO && nv < NIVEL_MAX; return `<button data-masc="color" data-v="${i}" class="${i === col ? 'on' : ''}" ${no ? 'disabled' : ''} title="${no ? 'Oro: nivel 10' : k.n}" aria-label="${no ? 'Oro, se gana en el nivel 10' : k.n}" style="background:linear-gradient(135deg,${k.cas} 50%,${k.acc} 50%)"></button>`; }).join('')}</div>`;
        $('masc-ficha').innerHTML = `<label class="masc-nom"><span>Nombre</span><input id="masc-nombre" data-id="${sel}" maxlength="12" autocomplete="off" value="${esc(escrito)}"></label>${colores}`; if (foco) $('masc-nombre').focus();
        const der = $('masc-der'), sy = der.scrollTop;
        if (!a) {
            const puede = m.req ? cust.has(m.req) : coins >= m.p, falta = m.req ? m.como : 'Te faltan ' + (m.p - coins) + ' 🪙';
            der.innerHTML = `<h4>${m.tipo}</h4><p>${m.dice}</p><div class="masc-dato"><img src="${miniComida(m.fav)}" alt=""><span>Su comida favorita es <b>${COMIDA[m.fav].n}</b></span></div><p class="masc-nota">Ponle nombre, elige su color y llévala contigo. Si tiene hambre se pone triste, pero nunca se va.</p><button data-masc="adopta" class="cp-button-green masc-gran" ${puede ? '' : 'disabled'}>${puede ? (m.req ? 'Adoptar gratis' : `Adoptar por ${m.p} 🪙`) : falta}</button>`; return;
        }
        const barra = (n, v, k) => `<div class="masc-bar"><span>${n}</span><i><u style="width:${v}%;background:${v < 25 ? '#ff5b5b' : k}"></u></i><em>${Math.round(v)}</em></div>`, va = sel === S.con, sig = nv < NIVEL_MAX ? minimo(nv + 1) : 0, de = minimo(nv);
        der.innerHTML = `<div class="masc-niv"><b>Nivel ${nv}</b><i><u style="width:${sig ? (a.x - de) / (sig - de) * 100 : 100}%"></u></i><small>${sig ? `${a.x - de} / ${sig - de} de cariño` : '¡Nivel máximo!'}</small></div>${barra('Comida', a.h, '#ff9f3c')}${barra('Ánimo', a.m, '#4fdc84')}${barra('Energía', a.e, '#45c8ff')}`
            + `<div class="masc-com">${Object.keys(COMIDA).map(k => { const f = COMIDA[k]; return `<button data-masc="come" data-v="${k}" class="${coins < f.p || a.h >= 95 ? 'pobre' : ''}">${m.fav === k ? '<mark>Favorita</mark>' : ''}<img src="${miniComida(k)}" alt=""><b>${f.n}</b><small>${f.p} 🪙</small></button>`; }).join('')}</div>`
            + (va ? `<div class="masc-fila"><button data-masc="juega" class="cp-button">Lanzar pelota</button><button data-masc="caricia" class="cp-button">Acariciar</button></div><div class="masc-fila tr">${TRUCOS.map(([n, k, t]) => `<button data-masc="truco" data-v="${k}" ${nv < n ? 'disabled' : ''}>${t}${nv < n ? `<small>Nivel ${n}</small>` : ''}</button>`).join('')}</div>` : `<p class="masc-nota">${a.e < 99 ? `Está durmiendo en tu cabaña y recupera energía${enCama(sel) ? ' el doble de rápido en su cama' : '. Con una cama descansa el doble de rápido'}.` : 'Está en tu cabaña, con la batería llena.'}</p>`)
            + `<div class="masc-fila"><button data-masc="${va ? 'casa' : 'conmigo'}" class="${va ? 'masc-azul' : 'cp-button-green'} masc-gran">${va ? 'Mandar a dormir a la cabaña' : 'Que me acompañe'}</button></div><div class="masc-fila"><button data-masc="cabana" class="masc-link">Ir a mi cabaña</button><button data-masc="muebles" class="masc-link">Camas y juguetes</button></div>`; der.scrollTop = sy;
    }
    const ACC = {
        abre() { closeCustomizerModal(); abre(); }, cierra, ver: v => { if (tiene(X, v)) { elige(v); $('masc-der').scrollTop = 0; panel(); } }, come, juega, truco: hazTruco, adopta, caricia: () => acaricia(sel), conmigo: () => acompana(sel), casa: () => acompana(''),
        color: v => { v = Number(v); const a = S.l[sel]; if (v === ORO && !(a && nivel(a.x) >= NIVEL_MAX)) return; if (a) { a.c = v; guarda(); } else { nuevoC = v; panel(); } }, cabana() { cierra(); teleportToMyIgloo(); }, muebles() { cierra(); Cabana.abreTienda('mascotas'); }
    };
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-masc]'); if (b && !b.disabled && tiene(ACC, b.dataset.masc)) ACC[b.dataset.masc](b.dataset.v); });
    document.addEventListener('change', e => { if (e.target.id === 'masc-nombre' && S.l[sel]) { renombra(); panel(); } });
    document.addEventListener('keydown', e => { if (!abierto()) return; if (e.key === 'Escape') cierra(); else if (e.key === 'Enter' && e.target.id === 'masc-nombre') e.target.blur(); });

    return { reinicia, carga, datos, une, sigue, propia, previa, remota, toca, tocaEnCasa, dibujaEnCasa, enCasa, limpia, red, abre, nombre: () => (mia() || S.l.yefito).n, cuantas: () => Object.keys(S.l).length - 1, mejorNivel: () => Math.max(...Object.values(S.l).map(a => nivel(a.x))) };
})();
