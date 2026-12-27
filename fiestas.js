// Fiestas de temporada del mundo 2D: cada mes cambia la decoración y hay un regalo gratis en la Plaza que no vuelve.
// Los dibujos están en fiestas-dibujos.js. Este archivo decide las fechas, entrega el regalo y pinta el panel.
//
// Edición = 'AAAA-MM'. El regalo es un accesorio con id 'f' + edición (f2026-12) que se guarda en cust.owned, así que viaja con la cuenta
// y se une como cualquier otro accesorio. Cada año el regalo del mes sale con otros colores: el de una edición pasada no se puede volver a conseguir.
// El admin puede cambiar la decoración desde Eventos: G.cfg.events.fiesta = 'auto' | 'off' | '1'…'12'. El regalo siempre es el del mes real.
const Fiestas = (function () {
    const D = FiestasDibujos.F, PRIMERA = 2026 * 12 + 11; // diciembre de 2026 (meses contados desde el año 0)
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const COLORES = [['#3a8cff', '#ffe14a'], ['#22b56a', '#ffb3d9'], ['#9a63d1', '#7dffcf'], ['#ff7a2f', '#fff4df'], ['#e8453a', '#8ec5ff']];
    const $ = id => document.getElementById(id);
    let desfase = 0, previa = 0, puesta = '', aviso = '', cerca = false;

    // ---- Fechas ----
    const ahora = () => new Date(Date.now() + desfase);
    const deNum = n => ({ anio: Math.floor(n / 12), mes: n % 12 + 1, num: n, id: 'f' + Math.floor(n / 12) + '-' + String(n % 12 + 1).padStart(2, '0') });
    const hoy = () => { const d = ahora(); return deNum(d.getFullYear() * 12 + d.getMonth()); };
    const deId = id => { const m = typeof id === 'string' && /^f(20\d\d)-(0[1-9]|1[0-2])$/.exec(id); if (!m) return null; const n = m[1] * 12 + (m[2] - 1); return n >= PRIMERA ? deNum(n) : null; };
    const diasQuedan = () => { const d = ahora(); return Math.ceil((new Date(d.getFullYear(), d.getMonth() + 1, 1) - d) / 86400000); };
    const ajuste = () => { const v = String(((G.cfg || {}).events || {}).fiesta || 'auto'); return v === 'off' || D[v] ? v : 'auto'; };
    // La hora la da el servidor de la página: así adelantar el reloj no abre regalos futuros ni devuelve los pasados
    async function reloj() { try { const r = await fetch('version.json?h=' + Date.now(), { method: 'HEAD', cache: 'no-store' }), s = Date.parse(r.headers.get('date')); if (r.ok && s) desfase = Math.abs(s - Date.now()) > 600000 ? s - Date.now() : 0; } catch (e) { } }

    // Mes que se dibuja (0 = sin fiesta). Si el admin enciende Halloween, manda Halloween; si lo apaga, octubre queda sin fiesta.
    function mes() {
        if (previa) return previa;
        const a = ajuste(); if (a === 'off') return 0; if (HALLO()) return 10;
        const m = a === 'auto' ? hoy().mes : Number(a); return m === 10 && ((G.cfg || {}).events || {}).halloween === 'off' ? 0 : m;
    }
    const hayRegalo = () => !previa && ajuste() !== 'off' && !cust.owned.includes(hoy().id);

    // ---- Regalos: son accesorios ----
    const nombre = e => D[e.mes].regalo.n + ' ' + e.anio;
    function colores(e) { const k = e.num - PRIMERA < 12 ? 0 : Math.floor((e.num - PRIMERA) / 12); return k ? COLORES[(k - 1 + e.mes) % COLORES.length] : D[e.mes].regalo.col; }
    function pinta(c, e, x, y) { const r = D[e.mes].regalo, [a, b] = colores(e), o = OUT; OUT = '#14305c'; c.save(); c.translate(x, y + (r.flota && !SETT.lowfx ? Math.sin(animFrameCounter * .07) * 3 : 0)); r.d(c, a, b); c.restore(); OUT = o; }
    const minis = {};
    function mini(e, oculto) {
        const k = e.id + (oculto ? '?' : ''); if (minis[k]) return minis[k]; const cv = document.createElement('canvas'), r = D[e.mes].regalo; cv.width = cv.height = 120; const c = cv.getContext('2d');
        c.translate(60, 60); c.scale(2.1, 2.1); pinta(c, e, -(r.cx || 0), -(r.cy || 0)); if (oculto) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#1560a8'; c.fillRect(0, 0, 120, 120); }
        return minis[k] = cv.toDataURL();
    }
    const _dh = drawHatAccessory; drawHatAccessory = function (c, h, x, y) { const e = deId(h); if (!e) return _dh(c, h, x, y); pinta(c, e, x, y + 6); };
    const _lock = cust.lock.bind(cust); cust.lock = function (h) { return deId(h) ? (this.ownerOK || this.owned.includes(h) ? null : 'Gratis en la Plaza') : _lock(h); };
    // La lista de accesorios solo muestra los regalos que tienes y el de este mes
    function sincroniza() {
        for (let i = HATS.length - 1; i >= 0; i--) if (deId(HATS[i][0])) HATS.splice(i, 1);
        const L = cust.owned.filter(deId); if (ajuste() !== 'off' && !L.includes(hoy().id)) L.push(hoy().id);
        L.sort().forEach(id => { const e = deId(id); HATS.push([id, `<img src="${mini(e)}" alt="" class="w-7 h-7 mx-auto">`, nombre(e)]); });
    }
    const _render = cust.render.bind(cust); cust.render = function () { sincroniza(); _render(); };

    function recoge() {
        const e = hoy(); if (!currentUserKey || !hayRegalo()) return;
        cust.owned.push(e.id); cust.tx['o:' + e.id] = 0; saveUserData(); sfx('badge'); cust.render(); boton(); abre(true);
    }
    function pon(id) { if (!deId(id) || cust.lock(id)) return; cust.hat(player.hat === id ? 'none' : id); saveUserData(); panel(); }

    // ---- Mapa ----
    function sitios(w, h, FT, room) {
        const s = Math.max(.6, Math.min(1.15, w / 900, h / 560)), p = room !== 'centro', y = FT + (h - FT) * (p ? .24 : .42), k = p ? s : s * .85, a = p ? .2 : .16;
        return { s, izq: { x: w * a, y, s: k }, der: { x: w * (1 - a), y, s: k }, regalo: { x: w * .7, y: h * .85 } };
    }
    function pieza(c, p, fn, k, e) { c.save(); c.translate(p.x, p.y); c.scale(p.s * (k || 1), p.s * (k || 1)); fn(c, 0, e); c.restore(); }
    function fijo(c, room, w, h, FT, m) {
        const f = D[m], S = sitios(w, h, FT, room), fuera = room === 'plaza' || room === 'centro', e = { mes: m, anio: hoy().anio + (m < hoy().mes ? 1 : 0) };
        FiestasDibujos.cinta(c, w, fuera ? Math.min(FT * .22, 46) : 4, m, Math.max(.7, Math.min(1, w / 700)));
        if (fuera) { pieza(c, S.izq, f.izq, 1, e); pieza(c, S.der, f.der, 1, e); }
        const y = room === 'plaza' ? h * .84 : room === 'centro' ? h * .86 : FT + (h - FT) * .3; if (f.chico) [w * .09, w * .91].forEach(x => pieza(c, { x, y, s: S.s }, f.chico, fuera ? 1 : .85, e));
    }
    const _sala = drawRoomScene; drawRoomScene = function (c, room, w, h, t) {
        const m = mes(), clave = m + '|' + hoy().anio;
        if (clave !== puesta) { puesta = clave; TEMA = m ? D[m].tema : {}; ['plaza', 'centro'].forEach(r => delete _bg[r]); Object.keys(_bg).forEach(k => { if (k.startsWith('fiesta_')) delete _bg[k]; }); boton(); }
        _sala(c, room, w, h, t); if (!m) { cerca = false; return; }
        const FT = Math.round(h * .32), S = sitios(w, h, FT, room), quieto = SETT.lowfx, o = OUT; OUT = '#16335e'; c.save();
        c.drawImage(cachedBG('fiesta_' + room, w, h, b => fijo(b, room, w, h, FT, m)), 0, 0);
        if (!quieto && (room === 'plaza' || room === 'centro')) D[m].vivo(c, w, h, FT, t, S.izq, S.der, room);
        if (m === 10 && !HALLO()) drawHalloween(c, room, w, h, t);
        if (room === 'plaza' && currentUserKey && hayRegalo()) {
            FiestasDibujos.cofre(c, S.regalo.x, S.regalo.y, hoy().mes, quieto ? 0 : t);
            const d = Math.hypot(player.x - S.regalo.x, player.y - S.regalo.y + 14); if (d < 44 && player.isMoving && !cerca && !fcTutorialStep && !Misiones.abierto() && !Misiones.caza() && $('main-home-menu').classList.contains('hidden')) { cerca = true; setTimeout(recoge, 0); } else if (d > 60) cerca = false;
        }
        c.restore(); OUT = o;
    };
    function irAlRegalo() {
        cierra(); $('main-home-menu').classList.add('hidden'); if (currentTab !== 'mundo' || currentRoom !== 'plaza') switchRoom('plaza');
        const w = canvas.width, h = canvas.height, p = sitios(w, h, Math.round(h * .32)).regalo; player.targetX = p.x; player.targetY = p.y - 14;
    }

    // ---- Botón y panel ----
    function boton() {
        let b = $('btn-fiesta'); const m = mes();
        if (!b) { const mapa = document.querySelector('#view-mundo [onclick="openMapModal()"]'); if (!mapa) return; b = document.createElement('button'); b.id = 'btn-fiesta'; b.className = 'cp-button relative px-3 py-1 rounded-xl text-xs font-display font-extrabold text-[#442200]'; b.setAttribute('aria-label', 'Fiesta del mes'); b.onclick = () => abre(false); mapa.after(b); }
        b.classList.toggle('hidden', !m); if (!m) return;
        b.innerHTML = D[m].ic + '<span class="hidden sm:inline"> Fiesta</span>' + (currentUserKey && hayRegalo() ? '<span class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border-2 border-white"></span>' : '');
    }
    function ventana() {
        let v = $('fiesta-modal'); if (v) return v; v = document.createElement('div'); v.id = 'fiesta-modal'; v.className = 'fixed inset-0 bg-black/75 backdrop-blur-sm z-[10001] hidden flex items-center justify-center p-4';
        v.innerHTML = '<div class="cp-box w-full max-w-md max-h-full overflow-y-auto rounded-3xl p-4 sm:p-5" role="dialog" aria-modal="true" aria-labelledby="fiesta-titulo"><div class="flex justify-between items-center gap-2 border-b-2 border-[#002244] pb-2"><h3 id="fiesta-titulo" class="font-display font-black text-xl text-[#ffcc00]"></h3><button data-f="cierra" aria-label="Cerrar" class="text-white font-black text-lg px-2">✕</button></div><div id="fiesta-cuerpo"></div></div>';
        v.addEventListener('click', ev => { const b = ev.target.closest('[data-f]'); if (ev.target === v || (b && b.dataset.f === 'cierra')) cierra(); else if (b && b.dataset.f === 'ir') irAlRegalo(); else if (b && b.dataset.f === 'pon') pon(b.dataset.v); });
        document.body.appendChild(v); return v;
    }
    let nuevo = false;
    function abre(recien) { nuevo = !!recien; ventana().classList.remove('hidden'); panel(); }
    function cierra() { nuevo = false; ventana().classList.add('hidden'); }
    function album() {
        // Temporadas de 12 meses desde la primera fiesta, la más nueva arriba
        const h = hoy(), t = Math.max(0, Math.floor((h.num - PRIMERA) / 12)); let s = '';
        for (let k = t; k >= 0; k--) {
            s += `<p class="text-xs font-bold text-cyan-200 mt-3 mb-1.5">Álbum · temporada ${k + 1}</p><div class="grid grid-cols-4 gap-1.5">`;
            for (let i = 0; i < 12; i++) {
                const e = deNum(PRIMERA + k * 12 + i), mio = cust.owned.includes(e.id), es = mio ? (player.hat === e.id ? 'Puesto' : 'Tuyo') : e.num === h.num ? '¡Ahora!' : e.num < h.num ? 'Ya se fue' : 'Pronto', T = mio ? 'button' : 'div';
                s += `<${T} ${mio ? `data-f="pon" data-v="${e.id}" title="${nombre(e)}"` : ''} class="rounded-xl p-1 text-center ${mio && player.hat === e.id ? 'bg-[#ffcc00] text-[#442200]' : e.num === h.num ? 'bg-[#0077cc] text-white' : 'bg-[#003366] text-white'} ${!mio && e.num < h.num ? 'opacity-50' : ''}"><img src="${mini(e, !mio && e.num !== h.num)}" alt="${mio || e.num === h.num ? nombre(e) : ''}" class="w-10 h-10 mx-auto"><div class="text-[10px] font-black capitalize leading-tight">${MESES[e.mes - 1]}</div><div class="text-[10px] font-semibold leading-tight">${es}</div></${T}>`;
            }
            s += '</div>';
        }
        return s;
    }
    function panel() {
        const m = mes() || hoy().mes, h = hoy(), mio = cust.owned.includes(h.id), q = diasQuedan(), f = D[m];
        $('fiesta-titulo').textContent = f.ic + ' ' + f.n;
        const estado = previa ? 'Vista previa: solo la ves tú.' : ajuste() === 'off' ? 'Ahora mismo no hay fiesta.' : mio ? 'Es tuyo para siempre. Nadie podrá conseguirlo cuando termine el mes.' : `Está en la Plaza Nevada. ${q <= 1 ? '¡Hoy es el último día!' : 'Quedan ' + q + ' días.'} Después no vuelve.`;
        const accion = previa || ajuste() === 'off' ? '' : mio ? `<button data-f="pon" data-v="${h.id}" class="cp-button text-[#442200] font-display font-black text-sm px-4 py-1.5 rounded-xl">${player.hat === h.id ? 'Quitármelo' : 'Ponérmelo'}</button>` : '<button data-f="ir" class="cp-button-green text-white font-display font-black text-sm px-4 py-1.5 rounded-xl">Ir por el regalo</button>';
        $('fiesta-cuerpo').innerHTML = `<p class="text-sm text-white mt-2">${f.lema}</p><div class="flex items-center gap-3 mt-3 bg-[#002b55] rounded-2xl p-3"><img src="${mini(h)}" alt="" class="w-20 h-20 shrink-0"><div class="min-w-0"><p class="text-xs font-bold text-cyan-200">${nuevo && mio ? '¡Regalo conseguido!' : 'Regalo gratis de ' + MESES[h.mes - 1]}</p><p class="font-display font-black text-lg text-[#ffcc00] leading-tight">${nombre(h)}</p><p class="text-xs text-white mt-0.5 mb-2">${estado}</p>${accion}</div></div>${album()}`;
    }

    // ---- Panel del admin: pestaña Eventos ----
    const _adm = admRender; admRender = function () {
        _adm.apply(this, arguments); if (!ADM.draft || ADM.tab !== 'eventos') return;
        const v = String(ADM.draft.events.fiesta || 'auto'), op = (x, n, a) => `<option value="${x}" ${x === a ? 'selected' : ''}>${n}</option>`, L = a => Object.keys(D).map(k => op(k, `${MESES[k - 1][0].toUpperCase() + MESES[k - 1].slice(1)}: ${D[k].n}`, a)).join('');
        const d = document.createElement('div'); d.className = 'mb-4'; d.innerHTML = `<p class="adm-h">🎉 Fiesta de temporada</p><div class="grid gap-2"><select id="adm-fiesta" class="adm-in" aria-label="Fiesta para todos">${op('auto', 'Automática (la del mes)', v)}${op('off', 'Apagada: sin decoración ni regalo', v)}${L(v)}</select><div class="adm-sm">Cambia la decoración para todos. El regalo gratis siempre es el del mes en curso.</div><label class="adm-sm" for="adm-previa">👀 Vista previa: solo la ves tú y se quita al recargar</label><select id="adm-previa" class="adm-in">${op('0', 'Sin vista previa', String(previa))}${L(String(previa))}</select></div>`;
        $('adm-body').prepend(d);
        $('adm-fiesta').onchange = ev => { ADM.draft.events.fiesta = ev.target.value; admLive(false); }; $('adm-previa').onchange = ev => { previa = Number(ev.target.value); };
    };

    // ---- Avisos ----
    const _imn = initMQTTNetwork; initMQTTNetwork = function () {
        setTimeout(() => { const k = currentUserKey + hoy().id; if (!currentUserKey || fcTutorialStep || aviso === k || !mes() || !hayRegalo()) return; aviso = k; cust.toast(`${D[hoy().mes].ic} ¡Hay un regalo gratis en la Plaza!`, 5000); }, 9000);
        return _imn.apply(this, arguments);
    };
    reloj(); setInterval(() => { reloj(); }, 600000); setInterval(boton, 1500);
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('fiesta-modal') && !$('fiesta-modal').classList.contains('hidden')) cierra(); });
    sincroniza(); boton();
    return { mes, abre, cierra, recoge, hoy, previa: m => { previa = D[m] ? Number(m) : 0; } };
})();
