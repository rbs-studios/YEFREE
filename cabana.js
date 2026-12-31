// La cabaña del mundo 2D (antes, el iglú): habitaciones, modo decorar, tienda, premios, guardado y visitas.
// index.html llama a estas funciones; los dibujos están en cabana-muebles.js.
//
// Guardado (campo "cab" de la cuenta):
//   own  = cuántos tienes de cada mueble (colocados + en el baúl)   pd = monedas pagadas por cada mueble
//   at = cuándo cambiaste la decoración   ant = { at, rooms }: la decoración que quedó fuera al unir dos guardados (se recupera en Habitaciones)
//   rooms = [{ t: tipo, w: pared, f: suelo, s: forma, it: [[mueble, x, y, girado, color], …] }, …]   pub = se puede visitar
// Paredes, suelos, formas y habitaciones extra son compras únicas: van en cust.owned ("pared:x", "suelo:x", "forma:x", "cuarto:n").
// Los muebles regalados quedan anotados en cust.tx como listas, para que unir dos guardados no los duplique ni los pierda.
const Cabana = (function () {
    const { ANCHO, ALTO, PISO, M, PAREDES, SUELOS, FORMAS, CATS } = CabanaMuebles;
    const MAX_SALA = 30, MAX_IGUAL = 40, CUARTOS = [150, 250, 400, 600, 800], MAX_CUARTOS = CUARTOS.length + 1, PIES = 34;
    const TIPOS = { sala: 'Sala', dormitorio: 'Dormitorio', cocina: 'Cocina', bano: 'Baño', juegos: 'Sala de juegos', estudio: 'Estudio', musica: 'Sala de música', jardin: 'Jardín de invierno', fiesta: 'Sala de fiestas', secreta: 'Habitación secreta' };
    const CAPAS = { w: [PAREDES, 'pared', 'troncos'], f: [SUELOS, 'suelo', 'tablas'], s: [FORMAS, 'forma', 'clasica'] };
    // Insignia → mueble de premio
    const PREMIOS = { pescador: 'pez_trofeo', trineo: 'trineo_deco', pizzero: 'horno_pizza', guerrero: 'muneco', bailarin: 'cabina_dj', melomano: 'gramola', explorador: 'globo', explorador3d: 'telescopio', polifacetico: 'copa', decorador: 'arana', racha7: 'estatua', halloween: 'calabaza', leyenda: 'tablero_pistas' };
    const INICIO = [['alfombra_redonda', 480, 430, 0, 1], ['ventana', 480, 118, 0, 0], ['sillon', 480, 372, 0, 0], ['mesita', 610, 330, 0, 0], ['planta', 800, 318, 0, 0]];

    const tiene = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k), num = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
    const $ = id => document.getElementById(id), norm = n => cust.norm(n), lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const vacia = () => ({ t: 'sala', w: 'troncos', f: 'tablas', s: 'clasica', it: [] });

    let S = { pub: true, own: {}, pd: {}, rooms: [vacia()], at: 0, ant: null }, foto = '';
    let cuarto = 0, armada = false;                  // habitación que se ve; armada = ya salió de la zona de la puerta
    const ed = { on: false, sel: -1, tab: 'baul', prev: null, cat: 'sala' };
    const visitas = {};                              // cabañas de otros: nombre → { rooms, pub, t }
    const vista = { s: 1, x: 0, y: 0, ancho: ANCHO, pan: 0 };

    // ===================== DATOS =====================
    // Mantiene cada mueble dentro de su sitio: pared, suelo o techo
    function ajusta(m, x, y) {
        const a = m.w / 2;
        if (m.k === 'p') return [lim(x, 112 + a, 848 - a), lim(y, m.h / 2 + 20, PISO - 14 - m.h / 2)];
        if (m.k === 'c') return [lim(x, 60, ANCHO - 60), 14];
        if (m.k === 'r') return [lim(x, a - 10, ANCHO - a + 10), lim(y, PISO + m.h / 2 + 6, ALTO - m.h / 2 + 6)];
        return [lim(x, Math.min(a, 60), ANCHO - Math.min(a, 60)), lim(y, m.k === 'm' ? 90 : PISO + 10, ALTO - 8)];
    }
    function mueble(a) {
        if (!Array.isArray(a) || !tiene(M, a[0])) return null; const m = M[a[0]], [x, y] = ajusta(m, num(a[1], 0, ANCHO, 480), num(a[2], 0, ALTO, 400));
        return [m.id, Math.round(x), Math.round(y), a[3] && !m.fijo ? 1 : 0, Math.floor(num(a[4], 0, m.col.length - 1, 0))];
    }
    // Sirve para lo guardado y para lo que llega por la red: solo deja pasar valores conocidos
    function sala(r) {
        r = r && typeof r === 'object' ? r : {}; const v = vacia(); if (tiene(TIPOS, r.t)) v.t = r.t;
        Object.keys(CAPAS).forEach(k => { if (tiene(CAPAS[k][0], r[k])) v[k] = r[k]; }); v.it = (Array.isArray(r.it) ? r.it : []).slice(0, MAX_SALA).map(mueble).filter(Boolean); return v;
    }
    function cuentas(o, tope) { const r = {}; if (o && typeof o === 'object') Object.keys(o).forEach(id => { const n = Math.floor(num(o[id], 0, tope, 0)); if (n && tiene(M, id)) r[id] = n; }); return r; }
    const suma = (o, id, n) => { o[id] = (tiene(o, id) ? o[id] : 0) + n; };
    const regalados = tx => { const r = {}; Object.keys(tx || {}).forEach(k => { if (Array.isArray(tx[k])) tx[k].forEach(id => { if (tiene(M, id)) suma(r, id, 1); }); }); return r; };
    // Lee un guardado, nuevo o antiguo (los muebles-emoji del iglú, en "furn", pasan a muebles dibujados)
    function lee(d) {
        const c = d && d.cab && typeof d.cab === 'object' ? d.cab : {}, r = { pub: c.pub !== false, own: cuentas(c.own, 999), pd: cuentas(c.pd, 1e7), rooms: (Array.isArray(c.rooms) ? c.rooms : []).slice(0, MAX_CUARTOS).map(sala), at: num(c.at, 0, 1e15, 0), ant: null };
        if (c.ant && Array.isArray(c.ant.rooms) && c.ant.rooms.length) r.ant = { at: num(c.ant.at, 0, 1e15, 0), rooms: c.ant.rooms.slice(0, MAX_CUARTOS).map(sala) };
        if (!r.rooms.length) r.rooms.push(vacia());
        (Array.isArray(d && d.furn) ? d.furn : []).slice(0, 40).forEach(f => { if (!f || typeof f !== 'object') return; const id = CabanaMuebles.deEmoji(f.e); suma(r.own, id, 1); if (r.rooms[0].it.length < MAX_SALA) r.rooms[0].it.push(mueble([id, num(f.x, 0, 1, .5) * ANCHO, PISO + num(f.y, 0, 1, .5) * (ALTO - PISO), 0, 0])); });
        return r;
    }
    // Quita lo que no es tuyo: más muebles de los que tienes o paredes sin comprar
    function cuadra(e, owned) {
        const n = Object.assign({}, e.own), L = Array.isArray(owned) ? owned : []; const total = Math.min(MAX_CUARTOS, 1 + L.filter(x => /^cuarto:\d$/.test(x)).length);
        e.rooms.length = Math.min(e.rooms.length, total); while (e.rooms.length < total) e.rooms.push(Object.assign(vacia(), { t: Object.keys(TIPOS)[e.rooms.length] }));
        e.rooms.forEach(r => { r.it = r.it.filter(i => { if (!(tiene(n, i[0]) && n[i[0]] > 0)) return false; n[i[0]]--; return true; }); Object.keys(CAPAS).forEach(k => { const [cat, pre, base] = CAPAS[k]; if (cat[r[k]].p && !L.includes(pre + ':' + r[k])) r[k] = base; }); });
        return e;
    }
    const huella = () => JSON.stringify([S.pub, S.rooms]);
    function reinicia() { S = { pub: true, own: {}, pd: {}, rooms: [vacia()], at: 0, ant: null }; cuarto = 0; ed.on = false; ed.sel = -1; ed.prev = null; inicio(); foto = huella(); }
    // También se usa al traer cambios de otra pestaña o equipo: si la decoración es la misma, no te mueve de lo que estabas haciendo
    function carga(d) { const era = foto; S = cuadra(lee(d), d.owned); inicio(); foto = huella(); if (foto !== era) { cuarto = Math.min(cuarto, S.rooms.length - 1); ed.sel = -1; ed.prev = null; } premios(true); }
    const datos = () => { const h = huella(); if (h !== foto) { foto = h; S.at = Date.now(); } const r = { v: 1, pub: S.pub, own: S.own, pd: S.pd, rooms: S.rooms, at: S.at }; if (S.ant) r.ant = S.ant; return r; };
    // Sin tocar: vacía o con los cinco muebles del principio
    const intacta = R => R.length === 1 && Object.keys(CAPAS).every(k => R[0][k] === CAPAS[k][2]) && (!R[0].it.length || JSON.stringify(R[0].it) === JSON.stringify(INICIO));
    function recupera() { if (!S.ant) return; const a = S.ant; S.ant = { at: S.at, rooms: S.rooms }; S.rooms = a.rooms; cuadra(S, cust.owned); cuarto = 0; ed.sel = -1; ed.prev = null; sfx('coin'); guarda(); titulo(); pinta(); cust.toast('Volvió tu otra decoración. Con el mismo botón puedes cambiar de nuevo.'); }
    function inicio() { if (regala('m:inicio', INICIO.map(i => i[0]))) INICIO.forEach(i => S.rooms[0].it.length < MAX_SALA && S.rooms[0].it.push(i.slice())); }
    // Une dos guardados. r es el resultado que va armando mergeSaves; devuelve las monedas que hay que sumar (o restar) a las de base.
    function une(r, base, other, forzado) {
        const A = lee(base), B = lee(other), ga = regalados(base.tx), gb = regalados(other.tx), own = {}, pd = {}; let dif = 0;
        Object.keys(other.tx || {}).forEach(k => { if (Array.isArray(other.tx[k]) && !tiene(r.tx, k)) r.tx[k] = other.tx[k]; }); const gr = regalados(r.tx);
        Object.keys(M).forEach(id => {
            const n = Math.max((A.own[id] || 0) - (ga[id] || 0), (B.own[id] || 0) - (gb[id] || 0), 0) + (gr[id] || 0); if (n) own[id] = n;
            const p = Math.max(A.pd[id] || 0, B.pd[id] || 0); if (p) pd[id] = p; dif -= p - (A.pd[id] || 0);
        });
        // Vale la decoración que se cambió más tarde, no el guardado más nuevo: una pestaña vieja también guarda. Al importar una copia, la de la copia.
        // Los guardados de antes no tienen fecha: una cabaña sin tocar no le gana a una decorada y, si no, decide savedAt.
        const ia = intacta(A.rooms), ib = intacta(B.rooms), nuevo = !base.cab || !other.cab ? !base.cab && !!other.cab : forzado ? false : A.at !== B.at ? B.at > A.at : ia !== ib ? ia : (other.savedAt || 0) > (base.savedAt || 0);
        const L = nuevo ? B : A, V = nuevo ? A : B, q = x => JSON.stringify(x), ant = q(V.rooms) !== q(L.rooms) && !intacta(V.rooms) ? { at: V.at, rooms: V.rooms } : [L.ant, V.ant].find(x => x && q(x.rooms) !== q(L.rooms));
        r.cab = { v: 1, pub: L.pub, own, pd, rooms: L.rooms, at: forzado ? Date.now() : L.at }; if (ant) r.cab.ant = ant; r.furn = []; return dif;
    }
    const enUso = id => S.rooms.reduce((s, r) => s + r.it.filter(i => i[0] === id).length, 0), libres = id => (S.own[id] || 0) - enUso(id), puestos = () => S.rooms.reduce((s, r) => s + r.it.length, 0);
    const compro = k => cust.owned.includes(k), nombreMueble = id => tiene(M, id) ? M[id].n : 'Mueble';

    // ===================== REGALOS Y PREMIOS =====================
    // Cada regalo tiene una clave única: así nunca se entrega dos veces
    function regala(clave, ids) { ids = ids.filter(id => tiene(M, id)); if (tiene(cust.tx, clave) || !ids.length) return false; cust.tx[clave] = ids; ids.forEach(id => suma(S.own, id, 1)); return true; }
    const idsRegalo = g => Array.from({ length: Math.min(10, Math.max(1, Number(g.qty) || 1)) }, () => tiene(M, g.mb) ? g.mb : CabanaMuebles.deEmoji(g.value));
    function aviso(t, ms) { setTimeout(() => cust.toast(t, 5000), ms || 0); }
    function premios(callado) {
        const n = Object.keys(PREMIOS).filter(b => cust.badges.includes(b) && regala('m:' + b, [PREMIOS[b]])); if (!n.length) return;
        aviso(n.length === 1 ? `🎁 Premio para tu cabaña: ${nombreMueble(PREMIOS[n[0]])}. Está en tu baúl.` : `🎁 Ganaste ${n.length} muebles por tus insignias. Están en el baúl de tu cabaña.`, 3400);
        if (!callado) guarda(); pinta();
    }
    // Mueble sorpresa: por cobrar las 3 misiones del día o por cada 7 días de racha
    function sorpresa(clave, min, max, motivo) { const L = Object.values(M).filter(m => m.p >= min && m.p <= max), id = L[Math.floor(Math.random() * L.length)].id; if (!regala('m:' + clave, [id])) return; aviso(`🎁 ${motivo}: ${nombreMueble(id)}. Está en el baúl de tu cabaña.`, 3400); guarda(); pinta(); }
    setInterval(() => { if (currentUserKey) premios(); }, 2500);

    function guarda() { saveUserData(); if (puestos() >= 8) cust.award('decorador'); avisaRed(); }

    // ===================== COMPRAS =====================
    function paga(p) { if (coins < p) { cust.toast('🪙 Te faltan ' + (p - coins) + ' monedas'); return false; } coins -= p; updateDisplays(); sfx('buy'); return true; }
    function compraMueble(id) {
        const m = M[id]; if (!m || !m.p) return; if ((S.own[id] || 0) >= MAX_IGUAL) { cust.toast(`Ya tienes ${MAX_IGUAL} iguales`); return; }
        if (!paga(m.p)) return; suma(S.own, id, 1); suma(S.pd, id, m.p); guarda(); cust.toast(`🛍️ ${m.n}: está en tu baúl`); pinta();
    }
    function compraUnico(k, p) { if (compro(k) || !paga(p)) return false; cust.owned.push(k); cust.tx['o:' + k] = -p; return true; }

    // ===================== QUIÉN Y DÓNDE =====================
    const mia = () => currentIglooHost === player.name, visita = () => visitas[norm(currentIglooHost)], casa = () => mia() ? S : visita() || null;
    const conMascotas = () => ({ rooms: casa().rooms, ms: mia() ? Mascotas.enCasa() : casa().ms }), camas = () => S.rooms.reduce((s, r) => s + r.it.filter(i => M[i[0]].cama).length, 0);
    function actual() { const c = casa(); if (!c || !c.rooms.length) return null; if (cuarto >= c.rooms.length) cuarto = 0; return c.rooms[cuarto]; }
    function ponJugador(x, y) { player.x = player.targetX = x; player.y = player.targetY = y; activePet.x = x - 35; activePet.y = y + 26; armada = false; }
    function entra() { cuarto = 0; if (ed.on) edita(false); ponJugador(130, 330); if (!mia()) pide(); titulo(); talla(); }
    function sale() { if (ed.on) edita(false); }
    function vaCuarto(i, x) { const c = casa(); if (!c || i < 0 || i >= c.rooms.length) return; cuarto = i; ed.sel = -1; ed.prev = null; vista.pan = 0; if (x) ponJugador(x, 320); titulo(); pinta(); }
    // Límites del jugador y paso por las puertas
    function mueve() {
        player.x = lim(player.x, 34, ANCHO - 34); player.y = lim(player.y, PISO - 20, ALTO - 38); if (ed.on) return;
        const c = casa(), cerca = player.y < PISO - 10, izq = cerca && Math.abs(player.x - 75) < 32, der = cerca && Math.abs(player.x - 885) < 32 && c && cuarto < c.rooms.length - 1;
        if (!izq && !der) { armada = true; return; } if (!armada) return; armada = false;
        if (der) vaCuarto(cuarto + 1, 130); else if (cuarto > 0) vaCuarto(cuarto - 1, 830); else { ponJugador(200, 200); switchRoom('plaza'); }
    }
    function titulo() {
        const n = currentIglooHost, t = $('igloo-owner-title'); if (!t) return; t.textContent = mia() ? '🏠 Mi cabaña' : '🏠 Cabaña de ' + n;
        const r = actual(), p = $('cab-donde'); if (p) p.textContent = r ? TIPOS[r.t] + ' · ' + (cuarto + 1) + ' de ' + casa().rooms.length : 'Llegando…';
        ['btn-toggle-public', 'btn-edit-igloo', 'cab-btn-tienda'].forEach(i => $(i) && $(i).classList.toggle('hidden', !mia())); $('cab-btn-volver').classList.toggle('hidden', mia());
        $('btn-toggle-public').textContent = S.pub ? '🌐 Pública' : '🔒 Privada'; $('btn-edit-igloo').textContent = ed.on ? '✔ Listo' : '🛠️ Decorar';
    }
    function publica() { S.pub = !S.pub; guarda(); emite(); titulo(); cust.toast(S.pub ? '🌐 Tu cabaña se puede visitar' : '🔒 Nadie puede visitar tu cabaña'); }

    // ===================== VISITAS (por el mismo canal del multijugador) =====================
    const manda = o => { if (mqttClient && mqttClient.connected) mqttClient.publish(MQTT_TOPIC_POS, JSON.stringify(Object.assign({ id: playerId }, o)), { qos: 0 }); };
    let tEmite = 0, uEmite = 0, uPide = 0, tEntra = 0;
    function emite() { clearTimeout(tEmite); tEmite = 0; uEmite = Date.now(); manda({ cab: S.pub ? { h: player.name, pub: 1, rooms: S.rooms, ms: Mascotas.enCasa(), pz: Pesca.acuario() } : { h: player.name, pub: 0 } }); }
    const programa = () => { if (!tEmite) tEmite = setTimeout(emite, Math.max(60, 700 - (Date.now() - uEmite))); };
    function avisaRed() { if (Object.values(remotePlayers).some(p => p.currentTab === 'casa' && p.currentIglooHost === player.name)) programa(); }
    function pide() { uPide = Date.now(); if (!visita()) tEntra = uPide; manda({ cabq: currentIglooHost }); }
    // La decoración viaja aparte de la posición: solo cuando alguien la pide o cuando cambia con visitas dentro
    function red(d) {
        if (d.cabq) { if (norm(d.cabq) === norm(player.name) && currentUserKey) programa(); return; }
        const c = d.cab, p = remotePlayers[d.id]; if (!c || typeof c !== 'object' || !p || norm(p.name) !== norm(c.h)) return;
        const k = norm(c.h); visitas[k] = { pub: !!c.pub, t: Date.now(), ms: Mascotas.limpia(c.ms), pz: Pesca.limpia(c.pz), rooms: c.pub ? (Array.isArray(c.rooms) ? c.rooms : []).slice(0, MAX_CUARTOS).map(sala) : [] };
        if (c.pub && !visitas[k].rooms.length) visitas[k].rooms.push(vacia()); if (currentTab === 'casa' && k === norm(currentIglooHost)) { titulo(); revisa(); }
    }
    function revisa() {
        if (currentTab !== 'casa' || mia()) return; const v = visita();
        if (v && !v.pub) { const n = currentIglooHost; delete visitas[norm(n)]; teleportToMyIgloo(); cust.toast('🔒 La cabaña de ' + n + ' es privada'); return; }
        if (!v && Date.now() - tEntra > 9000) { const n = currentIglooHost; teleportToMyIgloo(); cust.toast('No se pudo entrar: ' + n + ' no está en YEFREE ahora'); return; }
        if (Date.now() - uPide > (v ? 12000 : 1800)) pide();
    }
    setInterval(revisa, 900);
    const estado = () => ({ cr: currentTab === 'casa' ? cuarto : 0, cp: S.pub ? 1 : 0 });
    const conmigo = p => p.currentTab === 'casa' && p.currentIglooHost === currentIglooHost && (p.cr || 0) === cuarto;
    function directorio() {
        const L = $('igloo-list-container'), vistos = { [norm(player.name)]: 1 }; let h = fila(player.name, 'Tu cabaña', true);
        function fila(n, t, abre) { return `<div class="cab-fila"><div class="min-w-0"><b>${esc(n)}</b><small>${t}</small></div>${abre ? `<button data-cab="visita" data-v="${esc(n)}" class="cp-button cab-b">Visitar</button>` : ''}</div>`; }
        Object.values(remotePlayers).forEach(p => { const k = norm(p.name); if (!p.name || vistos[k] || p.cp === undefined) return; vistos[k] = 1; h += fila(p.name, p.cp ? '🟢 En línea' : '🔒 Privada', !!p.cp); });
        L.innerHTML = h + (Object.keys(vistos).length < 2 ? '<p class="text-xs text-cyan-200 text-center py-2">Ahora no hay nadie más en línea. Se pueden visitar las cabañas de quienes están jugando.</p>' : '');
    }

    // ===================== DIBUJO =====================
    const nube = {}; let nubeS = 0, fondoC = null, fondoK = '';
    function talla() { const c = iglooCanvas, p = c.parentElement; if (!p || !p.clientWidth) return; const q = Math.min(2, window.devicePixelRatio || 1), w = Math.round(p.clientWidth * q), h = Math.round(p.clientHeight * q); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
    function encuadra() {
        const W = iglooCanvas.width, H = iglooCanvas.height, s = Math.min(H / ALTO, W / 460); vista.s = s; vista.ancho = W / s; vista.y = (H - ALTO * s) * .42;
        if (vista.ancho >= ANCHO) { vista.x = (vista.ancho - ANCHO) / -2; vista.pan = 0; return; }
        const c = (ed.on ? vista.foco : player.x) - vista.ancho / 2; const izq = ed.on ? -14 : -62 * W / iglooCanvas.clientWidth / s; // hueco para que los botones flotantes no tapen la puerta
        vista.x += (lim(c, izq, ANCHO + 14 - vista.ancho) - vista.x) * (ed.on ? 1 : .15);
    }
    // Cada mueble se dibuja una vez a la escala de la pantalla y después se copia
    const caja = m => { const a = m.w / 2; return m.k === 'c' ? [-a, 0, a, m.h] : m.k === 'p' || m.k === 'r' ? [-a, -m.h / 2, a, m.h / 2] : [-a, -m.h, a, 2]; };
    function copia(m, ci) {
        if (nubeS !== vista.s) { Object.keys(nube).forEach(k => delete nube[k]); nubeS = vista.s; } const k = m.id + ci; if (nube[k]) return nube[k];
        const [x0, y0, x1, y1] = caja(m), P = 22, c = document.createElement('canvas'), s = vista.s; c.width = Math.ceil((x1 - x0 + P * 2) * s); c.height = Math.ceil((y1 - y0 + P * 2) * s);
        const g = c.getContext('2d'); g.scale(s, s); g.translate(P - x0, P - y0); m.d(g, m.col[ci]); return nube[k] = { c, x: x0 - P, y: y0 - P, w: c.width / s, h: c.height / s };
    }
    function pone(c, i, t) {
        const m = M[i[0]], o = copia(m, i[4]); c.save(); c.translate(i[1], i[2]);
        if (m.k === 'f' || (m.k === 'm' && i[2] > PISO)) { c.fillStyle = 'rgba(24,20,48,.2)'; c.beginPath(); c.ellipse(0, -1, m.w * .54, m.k === 'm' ? 5 : 9, 0, 0, 7); c.fill(); }
        if (m.luz && !SETT.lowfx) CabanaMuebles.halo(c, i[3] ? -m.luz[0] : m.luz[0], m.luz[1], m.luz[2], '255,214,130', .26);
        if (i[3]) c.scale(-1, 1); c.drawImage(o.c, o.x, o.y, o.w, o.h); if (m.a) m.a(c, t, m.col[i[4]], mia() ? Pesca.acuario() : (visita() || {}).pz); c.restore(); // el último dato son los peces del acuario
    }
    // Mesa, repisa o mueble donde se apoya una cosa pequeña
    const apoyo = (r, i) => r.it.find(f => M[f[0]].sup && f !== i && Math.abs(i[1] - f[1]) < M[f[0]].w / 2 && Math.abs(i[2] - (f[2] + M[f[0]].sup + 2)) < 3);
    function orden(r) { return r.it.filter(i => 'fm'.includes(M[i[0]].k)).map(i => { const a = M[i[0]].k === 'm' && apoyo(r, i); return [a ? a[2] + .5 : i[2], i]; }).sort((a, b) => a[0] - b[0]); }
    function fondo(r, n) {
        const k = [r.w, r.f, r.s, cuarto, n, vista.s, casa().rooms.map(x => x.t)].join(); if (k === fondoK) return fondoC; fondoK = k; fondoC = fondoC || document.createElement('canvas'); fondoC.width = Math.ceil(ANCHO * vista.s); fondoC.height = Math.ceil(ALTO * vista.s);
        const c = fondoC.getContext('2d'); c.scale(vista.s, vista.s); SUELOS[r.f].d(c); PAREDES[r.w].d(c); FORMAS[r.s].d(c);
        const g = c.createLinearGradient(0, PISO, 0, PISO + 40); g.addColorStop(0, 'rgba(30,20,50,.28)'); g.addColorStop(1, 'rgba(30,20,50,0)'); c.fillStyle = g; c.fillRect(0, PISO + 2, ANCHO, 40);
        const letrero = (x, t) => { c.font = '800 15px "Baloo 2",sans-serif'; c.textAlign = 'center'; const w = c.measureText(t).width + 18, q = lim(x, w / 2 + 6, ANCHO - w / 2 - 6); c.beginPath(); c.roundRect(q - w / 2, 46, w, 23, 6); c.fillStyle = '#fff0cf'; c.fill(); c.strokeStyle = '#1d2b4a'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#5a3417'; c.fillText(t, q, 63); };
        CabanaMuebles.puerta(c, 75, cuarto === 0); letrero(75, cuarto ? TIPOS[casa().rooms[cuarto - 1].t] : 'Salida'); if (cuarto < n - 1) { CabanaMuebles.puerta(c, 885, false); letrero(885, TIPOS[casa().rooms[cuarto + 1].t]); }
        return fondoC;
    }
    // Afuera: noche nevada, techo y paredes de troncos (se ve en pantallas muy anchas o muy altas)
    function afuera(c, W, H, t) {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e1d4a'); g.addColorStop(.75, '#4a6cb8'); g.addColorStop(1, '#8fb0e4'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.save(); c.scale(vista.s, vista.s); c.translate(-vista.x, vista.y / vista.s); const a = -vista.x - 60, b = ANCHO + 700, q = (p, f) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = f; c.fill(); };
        for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect((i * 137) % 2200 - 620, -((i * 71) % 420) + 330, 2.2, 2.2); }
        c.fillStyle = '#eaf4ff'; c.fillRect(Math.min(a, -700), 560, b + 1400, 900); [-150, -260, -400, 1105, 1220, 1350].forEach((x, i) => { const y = 575 + i % 3 * 16, z = 1 + i % 2 * .35; for (let k = 0; k < 3; k++) q([x - (52 - k * 11) * z, y - k * 42 * z, x, y - (78 + k * 42) * z, x + (52 - k * 11) * z, y - k * 42 * z], ['#1c5c4c', '#23705a', '#2b8469'][k]); q([x - 14 * z, y - 138 * z, x, y - 162 * z, x + 14 * z, y - 138 * z], '#fff'); });
        q([-70, 4, 480, -190, 1030, 4], '#7a4a28'); q([-92, 8, -60, -14, 480, -206, 1020, -14, 1052, 8, 1010, 0, 480, -178, -50, 0], '#f7fbff'); c.fillStyle = '#6e4022'; c.fillRect(-20, -2, ANCHO + 40, ALTO + 10); c.fillStyle = '#76839a'; c.fillRect(-28, ALTO + 2, ANCHO + 56, 18); c.restore();
        if (!SETT.lowfx) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 97 * vista.s * 3 + Math.sin(t * .02 + i) * 12) % W, (t * (.5 + i % 4 * .25) + i * 53) % H, 1.5 + i % 3, 0, 7); c.fill(); } }
    }
    function dibuja() {
        const c = iglooCtx, W = iglooCanvas.width, H = iglooCanvas.height, t = SETT.lowfx ? 0 : animFrameCounter; encuadra(); afuera(c, W, H, t); let r = actual();
        c.save(); c.translate(0, vista.y); c.scale(vista.s, vista.s); c.translate(-vista.x, 0);
        if (!r) { c.fillStyle = '#3a2a22'; c.fillRect(0, 0, ANCHO, ALTO); c.fillStyle = '#ffe9c4'; c.font = '800 24px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('Llegando a la cabaña de ' + currentIglooHost + '…', lim(vista.x + vista.ancho / 2, 0, ANCHO), 300); c.restore(); return; }
        if (ed.prev) r = Object.assign({}, r, { [ed.prev.k]: ed.prev.id });
        c.beginPath(); c.rect(0, 0, ANCHO, ALTO); c.save(); c.clip(); c.drawImage(fondo(r, casa().rooms.length), 0, 0, ANCHO, ALTO);
        const de = k => r.it.filter(i => M[i[0]].k === k); de('r').forEach(i => pone(c, i, t));
        if (!SETT.lowfx) de('c').forEach(i => { if (M[i[0]].disco) for (let j = 0; j < 14; j++) { const a = t * .012 + j * .9; c.fillStyle = `hsla(${j * 47 + t}, 95%, 70%, .3)`; c.beginPath(); c.ellipse(i[1] + Math.cos(a) * (90 + j * 26), 430 + Math.sin(a * 1.3 + j) * 130, 20, 9, 0, 0, 7); c.fill(); } });
        de('p').forEach(i => pone(c, i, t));
        // muebles y personajes, de atrás hacia adelante
        const L = orden(r).map(([y, i]) => [y, () => pone(c, i, t)]).concat(Mascotas.dibujaEnCasa(c, conMascotas(), cuarto));
        Object.values(remotePlayers).forEach(p => { if (conmigo(p)) L.push([p.y + PIES, () => { Mascotas.remota(c, p); renderRemoteRobot(c, p); }]); });
        L.push([player.y + PIES, () => { if (ed.on) c.globalAlpha = .45; Mascotas.propia(c, activePet.x, activePet.y); renderRobot(c, player.x, player.y); c.globalAlpha = 1; }]);
        L.sort((a, b) => a[0] - b[0]).forEach(x => x[1]()); de('c').forEach(i => pone(c, i, t)); c.restore();
        SNOWF.draw(c, 'casa', ANCHO, ALTO); renderSpeechBubble(c, player.x, player.y, player.speech);
        const i = ed.on && !ed.prev && r.it[ed.sel]; if (i) { const [x0, y0, x1, y1] = caja(M[i[0]]); c.save(); c.setLineDash([9, 6]); c.lineDashOffset = -animFrameCounter * .4; c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 5; c.beginPath(); c.roundRect(i[1] + x0 - 8, i[2] + y0 - 8, x1 - x0 + 16, y1 - y0 + 16, 10); c.stroke(); c.restore(); }
        c.restore();
    }

    // ===================== TOQUES EN LA HABITACIÓN =====================
    function controles(cv) {
        const donde = e => { const b = cv.getBoundingClientRect(), q = cv.width / b.width; return [((e.clientX - b.left) * q) / vista.s + vista.x, ((e.clientY - b.top) * q - vista.y) / vista.s]; }; let ag = null;
        cv.addEventListener('pointerdown', e => {
            const r = actual(); if (!r) return; e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const [x, y] = donde(e);
            if (!ed.on) { if (Mascotas.tocaEnCasa(x, y, conMascotas(), cuarto, mia())) return; const p = y > 70 && y < PISO + 10 && (Math.abs(x - 75) < 46 ? 75 : Math.abs(x - 885) < 46 && cuarto < casa().rooms.length - 1 ? 885 : 0); player.targetX = p || lim(x, 34, ANCHO - 34); player.targetY = p ? PISO - 20 : lim(y - PIES * .6, PISO - 6, ALTO - 38); return; }
            if (ed.prev) return; cv.setPointerCapture(e.pointerId); const n = toca(r, x, y);
            if (n < 0) { ag = { pan: e.clientX, foco: vista.foco }; if (ed.sel >= 0) { ed.sel = -1; pinta(); } return; }
            const i = r.it[n]; if (ed.sel !== n) { ed.sel = n; pinta(); }
            ag = { i, dx: i[1] - x, dy: i[2] - y, hijos: M[i[0]].sup ? r.it.filter(j => M[j[0]].k === 'm' && apoyo(r, j) === i).map(j => [j, j[1] - i[1], j[2] - i[2]]) : [] };
        });
        cv.addEventListener('pointermove', e => {
            if (!ag) return; const r = actual(); if (!r || !ed.on) { ag = null; return; }
            if (ag.pan !== undefined) { const q = cv.width / cv.getBoundingClientRect().width; vista.foco = lim(ag.foco - (e.clientX - ag.pan) * q / vista.s, vista.ancho / 2, ANCHO - vista.ancho / 2); return; }
            const [x, y] = donde(e); mueveA(r, ag.i, x + ag.dx, y + ag.dy); ag.hijos.forEach(([j, a, b]) => { j[1] = ag.i[1] + a; j[2] = ag.i[2] + b; }); ag.fue = 1;
        });
        const fin = () => { if (ag && ag.fue) guarda(); ag = null; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
        if (window.ResizeObserver) new ResizeObserver(talla).observe(cv.parentElement);
    }
    function toca(r, x, y) {
        const en = i => { const [a, b, c, d] = caja(M[i[0]]), g = M[i[0]].k === 'm' ? 8 : 0; return x > i[1] + a - g && x < i[1] + c + g && y > i[2] + b - g && y < i[2] + d + g; }, de = k => r.it.filter(i => M[i[0]].k === k).reverse();
        const i = de('c').concat(orden(r).map(o => o[1]).reverse(), de('p'), de('r')).find(en); return i ? r.it.indexOf(i) : -1;
    }
    function mueveA(r, i, x, y) {
        const m = M[i[0]]; [x, y] = ajusta(m, x, y);
        if (m.k === 'm') { // se pega a la mesa que tenga debajo; si no hay, va al suelo
            const f = r.it.filter(f => M[f[0]].sup && Math.abs(x - f[1]) < M[f[0]].w / 2 - 4 && y > f[2] + M[f[0]].sup - 45 && y < f[2] - 6).sort((a, b) => b[2] - a[2])[0]; y = f ? f[2] + M[f[0]].sup + 2 : Math.max(y, PISO + 10);
        }
        i[1] = Math.round(x); i[2] = Math.round(y);
    }
    function caen(r, i) { const L = r.it.filter(j => M[j[0]].k === 'm' && apoyo(r, j) === i); return () => L.forEach(j => mueveA(r, j, j[1], Math.max(i[2], PISO + 10))); }

    // ===================== MODO DECORAR =====================
    function edita(on) {
        if (on && !mia()) return; ed.on = on; ed.sel = -1; ed.prev = null; ed.tab = 'baul'; vista.foco = lim(player.x, vista.ancho / 2, Math.max(vista.ancho / 2, ANCHO - vista.ancho / 2));
        document.body.classList.toggle('cab-editando', on); $('cab-cajon').classList.toggle('hidden', !on); titulo(); pinta(); talla();
    }
    function coloca(id) {
        const r = actual(), m = M[id]; if (!r || !m || libres(id) < 1) return; if (r.it.length >= MAX_SALA) { cust.toast(`Esta habitación está llena (${MAX_SALA} muebles). Usa otra o guarda alguno.`); return; }
        const cx = lim(vista.x + vista.ancho / 2, 0, ANCHO), i = mueble([id, cx, m.k === 'p' ? 110 : 420, 0, 0]); for (let k = 0; k < 12 && r.it.some(j => Math.abs(j[1] - i[1]) < 26 && Math.abs(j[2] - i[2]) < 26); k++) { const [x, y] = ajusta(m, cx + [60, -60, 120, -120, 180, -180][k % 6], m.k === 'p' ? 110 : 420 + (k > 5 ? 70 : 0)); i[1] = Math.round(x); i[2] = Math.round(y); }
        r.it.push(i); ed.sel = r.it.length - 1; sfx('coin'); guarda(); pinta();
    }
    function quita() { const r = actual(), i = r && r.it[ed.sel]; if (!i) return; const f = caen(r, i); r.it.splice(ed.sel, 1); f(); ed.sel = -1; sfx('miss'); guarda(); pinta(); }
    window.addEventListener('keydown', e => { if (ed.on && ed.sel >= 0 && (e.key === 'Delete' || e.key === 'Backspace') && !isTyping(e.target)) { e.preventDefault(); quita(); } });

    // Miniaturas
    const minis = {};
    function mini(k, w, h, fn) { if (minis[k]) return minis[k]; const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2); fn(g); return minis[k] = c.toDataURL(); }
    const miniMueble = (id, ci) => mini('m' + id + (ci || 0), 84, 66, g => { const m = M[id], [x0, y0, x1, y1] = caja(m), s = Math.min(1, 76 / (x1 - x0), 58 / (y1 - y0)); g.translate(42 - (x0 + x1) / 2 * s, 33 - (y0 + y1) / 2 * s); g.scale(s, s); m.d(g, m.col[ci || 0]); if (m.a) m.a(g, 40, m.col[ci || 0]); });
    const miniCapa = (k, id) => mini(k + id, 84, 60, g => { const s = k === 's' ? .0875 : .3; g.scale(s, s); if (k === 'f') g.translate(-340, -PISO - 60); else if (k === 'w') g.translate(-340, -30); if (k === 's') { SUELOS.tablas.d(g); PAREDES.troncos.d(g); } CAPAS[k][0][id].d(g); });

    const ficha = (acc, v, img, txt, pie, cl) => `<button data-cab="${acc}" data-v="${v}" class="cab-ficha ${cl || ''}"><img src="${img}" alt=""><b>${txt}</b>${pie ? `<small>${pie}</small>` : ''}</button>`;
    function pinta() {
        if (!$('cab-cajon')) return; if (!$('furniture-shop-modal').classList.contains('hidden')) tienda(); if (!ed.on) return; const r = actual(); if (!r) return; if (ed.sel >= r.it.length) ed.sel = -1;
        const T = [['baul', '📦 Baúl'], ['w', '🧱 Paredes'], ['f', '🟫 Suelos'], ['cuartos', '🚪 Habitaciones']], tira = $('cab-tira'), tab0 = tira.dataset.t, x0 = tira.scrollLeft;
        $('cab-pest').innerHTML = T.map(([k, n]) => `<button data-cab="tab" data-v="${k}" class="${ed.tab === k ? 'on' : ''}">${n}</button>`).join('');
        const i = r.it[ed.sel], m = i && M[i[0]], p = ed.prev; let h;
        if (p) { const o = CAPAS[p.k][0][p.id]; h = `<span>👀 Vista previa: <b>${o.n}</b></span><button data-cab="comprar-capa" class="cp-button cab-b">Comprar · ${o.p} 🪙</button><button data-cab="sin-previa" class="cab-g">Cancelar</button>`; }
        else if (m) h = `<b>${m.n}</b>${m.fijo ? '' : '<button data-cab="gira" class="cab-g">↔ Girar</button>'}${m.col.length > 1 ? '<button data-cab="color" class="cab-g">🎨 Color</button>' : ''}<button data-cab="quita" class="cab-g">📦 Guardar</button>`;
        else h = '<span>Toca un mueble para moverlo, girarlo o cambiarle el color.' + (vista.ancho < ANCHO ? ' Desliza el suelo para ver el resto.' : '') + '</span>'; $('cab-sel').innerHTML = h;
        if (ed.tab === 'baul') { const L = Object.keys(M).filter(id => libres(id) > 0); h = ficha('tienda', '', miniMueble('regalo', 1), 'Tienda', 'Más muebles', 'oro') + L.map(id => ficha('coloca', id, miniMueble(id), M[id].n, 'Tienes ' + libres(id))).join('') + (L.length ? '' : '<p>Tu baúl está vacío. Compra muebles en la tienda o gánalos con insignias, misiones y tu racha.</p>'); }
        else if (ed.tab === 'cuartos') {
            const n = S.rooms.length, L = CUARTOS.map((q, j) => j + 2).filter(j => !compro('cuarto:' + j)), pr = CUARTOS[n - 1];
            h = `<div class="cab-col"><small>Habitación</small><div class="cab-num">${S.rooms.map((x, j) => `<button data-cab="cuarto" data-v="${j}" class="${j === cuarto ? 'on' : ''}">${j + 1}</button>`).join('')}${L.length ? `<button data-cab="nuevo-cuarto" class="mas">+ Nueva · ${pr} 🪙</button>` : ''}</div><select id="cab-tipo" aria-label="Tipo de habitación">${Object.keys(TIPOS).map(t => `<option value="${t}" ${r.t === t ? 'selected' : ''}>${TIPOS[t]}</option>`).join('')}</select>${S.ant ? '<button data-cab="recupera" class="cab-g">↩ Recuperar la otra decoración</button>' : ''}</div>` + capas('s', r);
        } else h = capas(ed.tab, r);
        tira.innerHTML = h; tira.dataset.t = ed.tab; if (tab0 !== ed.tab) tira.scrollLeft = tira.scrollTop = 0; else tira.scrollLeft = x0;
    }
    function capas(k, r) { const [cat, pre] = CAPAS[k]; return Object.values(cat).map(o => { const mio = !o.p || compro(pre + ':' + o.id), on = ed.prev && ed.prev.k === k ? ed.prev.id === o.id : r[k] === o.id; return ficha('capa', k + ':' + o.id, miniCapa(k, o.id), o.n, r[k] === o.id ? 'Puesta' : mio ? 'Tuya' : o.como ? '🔒 ' + o.como : o.p + ' 🪙', on ? 'on' : ''); }).join(''); }
    function eligeCapa(k, id) { const r = actual(), [cat, pre] = CAPAS[k]; if (!r || !tiene(cat, id)) return; ed.sel = -1; if (r[k] === id) ed.prev = null; else if (!cat[id].p || compro(pre + ':' + id)) { ed.prev = null; r[k] = id; sfx('coin'); guarda(); } else if (cat[id].como) cust.toast('🔒 ' + cat[id].n + ': ' + cat[id].como); else ed.prev = { k, id }; pinta(); }

    // ---- Tienda ----
    function abreTienda(cat) { if (CATS.some(k => k[0] === cat)) ed.cat = cat; $('furniture-shop-modal').classList.remove('hidden'); tienda(); }
    function tienda() {
        $('cab-cats').innerHTML = CATS.map(([k, n]) => `<button data-cab="cat" data-v="${k}" class="${ed.cat === k ? 'on' : ''}">${n}</button>`).join(''); $('cab-saldo').textContent = coins + ' 🪙';
        $('cab-nota').textContent = ed.cat === 'premios' ? 'Los premios no se compran: se ganan jugando.' : 'Cobra las 3 misiones del día y te llevas un mueble sorpresa gratis.';
        $('cab-tienda').innerHTML = Object.values(M).filter(m => m.cat === ed.cat).map(m => { const n = S.own[m.id] || 0; return `<div class="cab-prod ${m.p || n ? '' : 'falta'}"><img src="${miniMueble(m.id)}" alt=""><b>${m.n}</b><small>${m.p ? (n ? 'Tienes ' + n : '&nbsp;') : m.como}</small>${m.p ? `<button data-cab="compra" data-v="${m.id}" class="cp-button cab-b ${coins < m.p ? 'pobre' : ''}">${m.p} 🪙</button>` : `<em>${n ? '✔ Lo tienes' : '🔒 Por ganar'}</em>`}</div>`; }).join('');
    }
    const cierraTienda = () => $('furniture-shop-modal').classList.add('hidden');

    const ACC = {
        visita: v => teleportToIgloo(v), tab: v => { ed.tab = v; ed.prev = null; pinta(); }, cat: v => { ed.cat = v; tienda(); $('cab-tienda').scrollTop = 0; }, tienda: abreTienda, compra: compraMueble, coloca, recupera,
        capa: v => eligeCapa(...v.split(':')), 'sin-previa': () => { ed.prev = null; pinta(); }, quita, cuarto: v => vaCuarto(Number(v)),
        'comprar-capa'() { const p = ed.prev; if (!p) return; const [cat, pre] = CAPAS[p.k]; if (!compraUnico(pre + ':' + p.id, cat[p.id].p)) return; ed.prev = null; actual()[p.k] = p.id; guarda(); pinta(); },
        'nuevo-cuarto'() { const n = S.rooms.length, j = CUARTOS.map((q, k) => k + 2).find(k => !compro('cuarto:' + k)); if (!j || !compraUnico('cuarto:' + j, CUARTOS[n - 1])) return; S.rooms.push(Object.assign(vacia(), { t: Object.keys(TIPOS)[n] })); guarda(); vaCuarto(n, 130); cust.toast('🚪 ¡Habitación nueva! Entra y sale por las puertas.'); },
        gira() { const i = actual().it[ed.sel]; if (i) { i[3] = i[3] ? 0 : 1; guarda(); } }, color() { const i = actual().it[ed.sel]; if (i) { i[4] = (i[4] + 1) % M[i[0]].col.length; guarda(); } },
        decorar() { cierraTienda(); if (!mia() || currentTab !== 'casa') teleportToMyIgloo(); if (!ed.on) edita(true); else { ed.tab = 'baul'; pinta(); } }
    };
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cab]'); if (b && tiene(ACC, b.dataset.cab)) ACC[b.dataset.cab](b.dataset.v); });
    document.addEventListener('change', e => { if (e.target.id === 'cab-tipo' && tiene(TIPOS, e.target.value)) { actual().t = e.target.value; e.target.blur(); guarda(); titulo(); } });

    const opciones = () => CATS.map(([k, n]) => `<optgroup label="${n}">${Object.values(M).filter(m => m.cat === k).map(m => `<option value="${m.id}">${m.n}</option>`).join('')}</optgroup>`).join('');
    return { reinicia, carga, datos, une, regala, idsRegalo, sorpresa, puestos, camas, avisaRed, entra, sale, mueve, titulo, publica, red, estado, directorio, talla, dibuja, controles, edita: () => edita(!ed.on), abreTienda, cierraTienda, opciones, nombreMueble, visible: p => conmigo(p), cuarto: () => cuarto };
})();
