// Misiones secretas de Infonito (mundo 2D): lugares para investigar, acertijos, persecuciones, cuaderno y guardado.
// La historia está en misiones-casos.js. Se carga al final de index.html porque se engancha a sus funciones.
//
// Guardado: nada nuevo en el archivo de la cuenta. El avance son textos en cust.stats.agente ('r' = reclutado, '0.on' = caso abierto,
// '0.2' = paso hecho, '0.fin' = caso cerrado) y cada pago único queda como un código cobrado ('AGENTE:0' en redeemedCodes y cust.tx).
// Las dos cosas ya se unen bien entre dispositivos en mergeSaves.
const Misiones = (() => {
    const { LUGARES, SALAS, GENTE, CASOS, ROBOS, NOMBRES, RASGO, D, PAPELES, letra } = MisionesCasos;
    const PREMIO_DIA = 25, CERCA = 62, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
    const boton = (t, f, c) => { const b = el('button', 'ag-b ' + (c || ''), t); b.type = 'button'; b.onclick = f; return b; };
    const mezcla = (L, r) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };

    // ===================== AVANCE =====================
    const lista = () => Array.isArray(cust.stats.agente) ? cust.stats.agente : (cust.stats.agente = []);
    const tiene = k => lista().includes(k), marca = k => { if (!tiene(k)) { lista().push(k); saveUserData(); } };
    const recluta = () => tiene('r'), cerrados = () => CASOS.filter((_, i) => tiene(i + '.fin')).length;
    const hoy = () => ymd(new Date()), diaHecho = () => (Array.isArray(cust.stats.agdia) ? cust.stats.agdia : []).includes(hoy());
    let enDia = false, dia = null, ayudas = 0, ayudaDe = '';     // enDia = sigue el caso exprés y no la historia
    const claveDia = () => 'yefree_agdia_' + currentUserKey;
    // Números propios de cada cuenta, siempre los mismos: así nadie puede copiar la clave de un amigo
    const cifras = () => { const n = cyrb53('agente:' + currentUserKey); return [n % 9 + 1, Math.floor(n / 9) % 5 + 3, Math.floor(n / 45) % 5 + 4]; };

    // El caso exprés: tres lugares al azar, un testigo en cada uno y seis sospechosos
    function creaDia() {
        const d = hoy(), r = rnd(cyrb53('expres:' + d + currentUserKey) % 2147483646 + 1); for (let i = 0; i < 5; i++) r();
        const salas = mezcla(Object.keys(SALAS), r).slice(0, 3), sitios = salas.map(s => { const L = Object.keys(LUGARES).filter(k => LUGARES[k].s === s); return L[Math.floor(r() * L.length)]; });
        const cual = k => RASGO[k][Math.floor(r() * RASGO[k].length)], otro = (k, v) => { let x; do x = cual(k); while (x === v); return x; };
        const m = { hat: cual('hat'), col: cual('col'), lleva: cual('lleva') }, nom = mezcla(NOMBRES, r);
        // cada inocente comparte dos rasgos con el culpable, o uno: hacen falta las tres pistas
        const gente = [m, { ...m, hat: otro('hat', m.hat) }, { ...m, col: otro('col', m.col) }, { ...m, lleva: otro('lleva', m.lleva) }, { ...m, hat: otro('hat', m.hat), col: otro('col', m.col) }, { ...m, col: otro('col', m.col), lleva: otro('lleva', m.lleva) }].map((x, i) => ({ id: 'x' + i, n: nom[i], hat: x.hat[0], col: x.col[0], lleva: x.lleva[0], r: `Es ${x.col[1]}. Trae ${x.hat[1]} y ${x.lleva[1]}.` }));
        const robo = ROBOS[Math.floor(r() * ROBOS.length)], pistas = [`Es de color ${m.col[1]}`, `Traía ${m.hat[1]}`, `Se fue con ${m.lleva[1]}`];
        const dice = ['Una cámara vieja grabó una mancha de color.', 'Un testigo que pasaba por aquí lo vio de lejos.', 'Alguien dejó caer un papelito con un dibujo.'];
        const p = sitios.map((k, i) => ({ go: LUGARES[k].g, donde: k, ayuda: [`Está en ${SALAS[LUGARES[k].s]}.`, `Es ${LUGARES[k].n}, en ${SALAS[LUGARES[k].s]}.`], di: [['nota', dice[i]], ['nota', pistas[i] + '.']], item: [['lupa', 'oreja', m.lleva[0]][i], 'Pista ' + (i + 1), pistas[i] + '.'] }));
        p.push({ tipo: 'acusa', go: `Ya tienes las tres pistas. ¿Quién se llevó ${robo}?`, quien: 'x0', lista: mezcla(gente, r), pistas, no: {}, ayuda: ['Compara las tres pistas con cada ficha. Solo una persona las cumple todas.', `Es ${gente[0].n}.`], tras: [['nota', `${gente[0].n} confiesa y devuelve ${robo}.`], ['inf', 'Caso exprés cerrado. Mañana roban otra cosa, así es esta isla.']] });
        let n = 0; try { const g = JSON.parse(localStorage.getItem(claveDia()) || 'null'); if (g && g.d === d) n = Math.max(0, Math.min(3, Number(g.n) || 0)); } catch (e) { }
        return { d, de: currentUserKey, n, t: 'Caso exprés de hoy', sub: `Se llevaron ${robo}.`, r: PREMIO_DIA, p };
    }
    const elDia = () => { if (!dia || dia.d !== hoy() || dia.de !== currentUserKey) dia = creaDia(); return dia; };

    // Lo que el jugador está resolviendo ahora: { c: caso, i: número de caso (-1 = exprés), n: paso } o null
    function actual() {
        if (!currentUserKey || !recluta()) return null;
        if (enDia) { if (diaHecho()) enDia = false; else { const c = elDia(); return { c, i: -1, n: c.n }; } }
        const i = CASOS.findIndex((_, k) => !tiene(k + '.fin')); if (i < 0 || !tiene(i + '.on')) return null;
        const n = CASOS[i].p.findIndex((_, k) => !tiene(i + '.' + k)); return { c: CASOS[i], i, n: n < 0 ? CASOS[i].p.length - 1 : n };
    }
    function pagar(clave, n) { const k = 'AGENTE:' + clave; if (redeemedCodes.includes(k)) return false; redeemedCodes.push(k); cust.tx['c:' + k] = n; coins += n; updateDisplays(); saveUserData(); return true; }

    // ===================== DIBUJO EN EL MUNDO =====================
    // Los personajes son el robot de siempre, teñido. Para usar un sprite propio, pon img (quieto) e imgc (corriendo) en GENTE:
    // mismo formato que sprite.png, 4 columnas × 3 filas mirando a la derecha.
    const hojas = {}, imgs = {};
    function hoja(g, corre) {
        const src = corre ? g.imgc || g.img : g.img, k = (src || g.col) + (corre ? 1 : 0); if (hojas[k]) return hojas[k];
        let im = corre ? walkSpriteSheet : idleSpriteSheet; if (src) im = imgs[src] || (imgs[src] = Object.assign(new Image(), { src }));
        if (!im.complete || !im.naturalWidth) return null;
        const T = 128, c = document.createElement('canvas'); c.width = T * 12; c.height = T; const x = c.getContext('2d'), fw = im.naturalWidth / 4, fh = im.naturalHeight / 3;
        const pinta = () => { for (let i = 0; i < 12; i++) x.drawImage(im, (i % 4) * fw, Math.floor(i / 4) * fh, fw, fh, i * T, 0, T, T); };
        pinta(); if (!src) { x.globalCompositeOperation = 'multiply'; x.fillStyle = g.col; x.fillRect(0, 0, c.width, T); x.globalCompositeOperation = 'destination-in'; const m = document.createElement('canvas'); m.width = c.width; m.height = T; const y = m.getContext('2d'); for (let i = 0; i < 12; i++) y.drawImage(im, (i % 4) * fw, Math.floor(i / 4) * fh, fw, fh, i * T, 0, T, T); x.drawImage(m, 0, 0); }
        return hojas[k] = c;
    }
    function robot(c, g, x, y, s, izq, corre) {
        const H = hoja(g, corre), f = Math.floor(animFrameCounter / (corre ? 4 : 6)) % 12; c.save(); c.translate(x, y); if (izq) c.scale(-1, 1);
        if (H) c.drawImage(H, f * 128, 0, 128, 128, -s / 2, -s / 2, s, s); else { c.fillStyle = g.col || '#888'; c.beginPath(); c.arc(0, 0, s * .27, 0, 7); c.fill(); }
        if (g.hat && !g.img) { c.scale(s / 75, s / 75); drawHatAccessory(c, g.hat, 1, g.hat === 'glasses' ? -24 : -17); } c.restore();
    }
    function infonito(c, x, y, s) { const im = infonitoSpriteSheet; if (!infonitoLoaded || !im.naturalWidth) return; const fw = im.naturalWidth / 4, fh = im.naturalHeight / 3, f = Math.floor(animFrameCounter / 8) % 12; c.drawImage(im, (f % 4) * fw, Math.floor(f / 4) * fh, fw, fh, x - s / 2, y - s / 2, s, s); }
    const cajaPos = (w, h) => [w * .7, h * .46];
    function dibujaCaja(c, w, h, t) {
        const [x, y] = cajaPos(w, h), a = recluta() ? 0 : Math.sin(t * .5) * (t % 150 < 26 ? 2.5 : 0), sube = recluta() ? 0 : Math.sin(t * .04) * 4;
        c.save(); c.translate(x + a, y); ell(c, 0, 20, 40, 9, 'rgba(20,50,90,.22)', 'rgba(0,0,0,0)', 1);
        poly(c, [-34, -12, -26, -20, 26, -20, 34, -12], '#5a3a1e');
        c.save(); c.beginPath(); c.rect(-40, -90, 80, 80); c.clip(); infonito(c, 0, -14 + sube, 96); c.restore();
        box(c, -34, -12, 68, 32, '#c98f52', '#4a2c14', 3); box(c, -5, -11, 10, 30, '#e2b67c', 'rgba(0,0,0,0)', 1); poly(c, [-34, -12, -46, -3, -40, 2, -30, -8], '#b67c42'); poly(c, [34, -12, 46, -3, 40, 2, 30, -8], '#b67c42');
        c.fillStyle = '#4a2c14'; c.font = '800 9px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.fillText('FRÁGIL', -19, 10); c.fillText('SHHH', 19, 10);
        if (!recluta()) globo(c, 0, -74 + Math.sin(t * .08) * 2, '¡Psst! Tú…'); c.restore();
    }
    function globo(c, x, y, tx) { c.font = '800 13px "Baloo 2",sans-serif'; const a = c.measureText(tx).width + 20; c.beginPath(); c.roundRect(x - a / 2, y - 14, a, 24, 10); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#14305c'; c.stroke(); c.fillStyle = '#14305c'; c.textAlign = 'center'; c.fillText(tx, x, y + 3); }

    // Lugares de esta sala donde ahora se puede hacer algo: [{ k, x, y, tx }]
    function sitios(w, h) {
        const FT = Math.round(h * .32), L = [], a = actual(); if (caza) return L;
        if (currentRoom === 'plaza') { const [x, y] = cajaPos(w, h); L.push({ k: '@caja', x, y: y + 40, tx: recluta() ? '💬 Hablar con Infonito' : '📦 Mirar la caja' }); }
        if (!recluta()) return L;
        Object.keys(GENTE).forEach(k => { const g = GENTE[k]; if (g.s === currentRoom) { const [x, y] = g.pos(w, h); L.push({ k: '@' + k, x, y, tx: '💬 Hablar con ' + g.n }); } });
        if (a && !CASOS_TIPO(a)) Object.keys(LUGARES).forEach(k => { const l = LUGARES[k]; if (l.s !== currentRoom) return; const [x, y] = l.pos(w, h, FT); L.push({ k, x, y: y || h * .38, tx: '🔍 Investigar ' + l.n }); });
        return L;
    }
    const CASOS_TIPO = a => a.c.p[a.n].tipo;
    let cerca = null;
    function dibuja(c, w, h, t) {
        if (!currentUserKey) return; const o = OUT; OUT = '#16335e';
        if (currentRoom === 'plaza') dibujaCaja(c, w, h, t);
        if (recluta()) Object.values(GENTE).forEach(g => { if (g.s !== currentRoom) return; const [x, y] = g.pos(w, h); robot(c, g, x, y, 75, x > player.x); c.save(); c.font = '800 12px "Baloo 2",sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#14305c'; c.strokeText(g.n, x, y - 46); c.fillStyle = '#ffe9a8'; c.fillText(g.n, x, y - 46); c.restore(); });
        const L = sitios(w, h), px = player.x, py = player.y + 20; cerca = null; let mejor = CERCA;
        L.forEach(s => {
            const d = Math.hypot(s.x - px, s.y - py); if (d < mejor) { mejor = d; cerca = s; }
            if (s.k[0] !== '@' && d < 190) { const q = (SETT.lowfx ? 1 : .6 + .4 * Math.sin(t * .12 + s.x)) * Math.min(1, (190 - d) / 70); c.save(); c.globalAlpha = q; c.translate(s.x, s.y); c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3 : 9, a = i * Math.PI / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffe14a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#6b4300'; c.stroke(); c.restore(); }
        });
        if (cerca && !abierto) { c.save(); c.beginPath(); c.ellipse(cerca.x, cerca.y + (cerca.k[0] === '@' ? 32 : 0), 26, 9, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = '#ffcc00'; c.stroke(); c.restore(); }
        if (caza) mueveCaza(c, w, h, t); OUT = o; pintaBoton();
    }

    // ===================== PERSECUCIÓN =====================
    let caza = null;
    const HUYE = { plaza: 'donde el agua baila', discoteca: 'donde el piso cambia de color', cafeteria: 'donde huele a café', centro: 'donde venden ropa y pizza' };
    function empiezaCaza(p) { if (caza && caza.p === p) return; caza = { p, g: GENTE[p.quien], i: 0, x: 0, y: 0, listo: false, dash: 0, espera: 90, humo: [], dx: 1, dy: 0 }; pintaAviso(); }
    function humo(x, y) { for (let i = 0; i < 12; i++) caza.humo.push({ x, y, a: i * .52, t: 0 }); }
    function mueveCaza(c, w, h, t) {
        const z = caza; z.humo = z.humo.filter(f => (f.t += PASOS) < 26); z.humo.forEach(f => { c.globalAlpha = 1 - f.t / 26; dot(c, f.x + Math.cos(f.a) * f.t * 2, f.y + Math.sin(f.a) * f.t * 1.4, 5 + f.t * .5, '#d7dbe8', '#7c84a0', 1.5); c.globalAlpha = 1; });
        if (z.p.ruta[z.i] !== currentRoom) { z.listo = false; return; }
        const x0 = 40, x1 = w - 40, y0 = Math.max(h * .36, 90), y1 = h - 40;
        if (!z.listo) { z.listo = true; z.x = player.x < w / 2 ? w * .8 : w * .2; z.y = h * .6; z.espera = 40; humo(z.x, z.y); }
        let dx, dy, d, corre = false; const mide = () => { dx = z.x - player.x; dy = z.y - player.y; d = Math.hypot(dx, dy) || 1; }; mide();
        for (let paso = 0; paso < PASOS; paso++) if (z.espera > 0) z.espera--;
        else if (!abierto) {
            if (d < 230) {
                // huye del jugador, resbala por los bordes y a veces da un acelerón
                let ux = dx / d, uy = dy / d; const lx = z.x < x0 + 30 ? 1 : z.x > x1 - 30 ? -1 : 0, ly = z.y < y0 + 25 ? 1 : z.y > y1 - 25 ? -1 : 0;
                if (lx) { ux = lx * .35; uy = Math.abs(dy) > 12 ? Math.sign(dy) : (z.y > (y0 + y1) / 2 ? -1 : 1); } if (ly) { uy = ly * .35; if (!lx) ux = Math.abs(dx) > 12 ? Math.sign(dx) : (z.x > w / 2 ? -1 : 1); }
                const m = Math.hypot(ux, uy) || 1; z.dx += (ux / m - z.dx) * .25; z.dy += (uy / m - z.dy) * .25; if (d < 95 && z.dash <= -110) z.dash = 14; z.dash--;
                const v = z.p.v * (z.dash > 0 ? 1.7 : 1); z.x += z.dx * v; z.y += z.dy * v; corre = true;
            }
            z.x = Math.max(x0, Math.min(x1, z.x)); z.y = Math.max(y0, Math.min(y1, z.y)); mide();
        }
        c.save(); ell(c, z.x, z.y + 34, 20, 6, 'rgba(0,0,0,.3)', 'rgba(0,0,0,0)', 1); if (z.p.quien === 'sombra') { c.shadowColor = '#b18cff'; c.shadowBlur = glow(14); } robot(c, z.g, z.x, z.y, 78, corre ? z.dx < 0 : z.x > player.x, corre); c.restore();
        if (z.p.quien === 'sombra') [-1, 1].forEach(k => dot(c, z.x + (corre ? z.dx < 0 : z.x > player.x ? 1 : 0) * -14 + 7 + k * 4, z.y - 12, 2.6, '#fff', '#b18cff', 1));
        if (z.espera <= 0 && !abierto && d < 40) {
            humo(z.x, z.y); sfx('splat'); z.i++; z.listo = false;
            if (z.i >= z.p.ruta.length) { const p = z.p; caza = null; pintaAviso(); resuelto(p); } else { cust.toast('💨 ¡Se escapó! Huyó a ' + HUYE[z.p.ruta[z.i]] + '.', 4200); pintaAviso(); }
        }
    }
    // Franja de arriba durante la persecución
    function pintaAviso() { const a = $('ag-aviso'); if (!a) return; a.style.display = caza && currentTab === 'mundo' ? 'block' : 'none'; if (caza) a.textContent = `🏃 ${caza.g.n.split(',')[0]}: ${caza.i} de ${caza.p.ruta.length} toques. Está ${HUYE[caza.p.ruta[caza.i]]}.`; }

    // ===================== VENTANAS =====================
    let abierto = '', escribe = null, sigue = null;       // abierto: '' | 'habla' | 'ventana'
    const caja = el('div', 'cp-box'), ventana = el('div'), accion = el('button', 'cp-button-green'), aviso = el('div'), casos = el('button', 'cp-button');
    let voz = true; try { voz = localStorage.getItem('yefree_agente_voz') !== '0'; } catch (e) { }
    const calla = () => { clearInterval(escribe); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
    function cierra() { calla(); abierto = ''; sigue = null; caja.style.display = ventana.style.display = 'none'; ventana.innerHTML = ''; clearInterval(cierra.t); clearTimeout(cierra.s); }

    // Conversación: líneas [quién, texto], luego botones de respuesta o fin
    function habla(lineas, fin, ops) {
        cierra(); abierto = 'habla'; caja.style.display = 'flex'; let i = -1; const cv = $('ag-cara'), x = cv.getContext('2d'), tx = $('ag-tx'), pie = $('ag-pie');
        const cara = () => { const q = lineas[Math.max(0, i)][0], g = GENTE[q]; x.clearRect(0, 0, 160, 160); if (q === 'inf') infonito(x, 80, 96, 176); else if (q === 'nota') { x.save(); x.scale(2.1, 2.1); x.translate(6, 6); D.lupa(x); x.restore(); } else robot(x, g, 80, 92, 158, false); };
        const pone = () => {
            const [q, t] = lineas[i], ult = i === lineas.length - 1; let n = 0; calla(); $('ag-quien').textContent = GENTE[q].n; tx.textContent = ''; pie.innerHTML = '';
            escribe = setInterval(() => { n += 2; tx.textContent = t.slice(0, n); cara(); }, 22);
            if (q === 'inf' && voz && SFX.on) speakInfonito(t.replace(/[«»*]/g, ''));
            if (ult && ops) ops.forEach(([l, f], k) => pie.append(boton(l, () => { cierra(); f(); }, k ? '' : 'si'))); else pie.append(boton(ult ? 'Listo' : 'Seguir ▶', sigue, 'si'));
        };
        sigue = () => { if (abierto !== 'habla') return; if (tx.textContent.length < lineas[Math.max(0, i)][1].length && i >= 0) { const t = lineas[i][1]; clearInterval(escribe); tx.textContent = t; escribe = setInterval(cara, 60); return; } if (i < lineas.length - 1) { i++; pone(); } else if (!ops) { cierra(); fin && fin(); } };
        sigue();
    }
    // Ventana central. Devuelve el cuerpo donde cada acertijo pone lo suyo
    function abre(titulo, clase) {
        cierra(); abierto = 'ventana'; ventana.style.display = 'flex'; const f = el('div', 'ag-carpeta ' + (clase || '')), cab = el('div', 'ag-cab', `<h3>${titulo}</h3>`), cu = el('div', 'ag-cuerpo'); f.setAttribute('role', 'dialog'); f.setAttribute('aria-label', titulo.replace(/<[^>]+>/g, ''));
        const x = boton('✕', cierra, 'x'); x.setAttribute('aria-label', 'Cerrar'); cab.append(x); f.append(cab, cu); ventana.append(f); return cu;
    }
    const icono = (it, s) => { const c = el('canvas'); c.width = c.height = 128; c.style.width = c.style.height = (s || 56) + 'px'; const x = c.getContext('2d'), k = String(it), n = /^cifra\d$/.test(k) ? cifras()[+k[5]] : ''; x.scale(2, 2); const o = OUT; OUT = '#3a2416'; (n === '' ? D[k] || D.lupa : D.cifra)(x, n); OUT = o; return c; };
    const falla = (e, t) => { sfx('miss'); const m = e.querySelector('.ag-msg'); if (m) m.textContent = t; const f = ventana.querySelector('.ag-carpeta'); f.classList.remove('no'); void f.offsetWidth; f.classList.add('no'); };
    const msg = t => el('p', 'ag-msg', t || '');

    // ===================== ACERTIJOS =====================
    const PRUEBAS = {
        // Rueda de letras: correr el abecedario hasta que se lea (y, en el difícil, darle la vuelta)
        cifra(p, ok) {
            const e = abre('Mensaje cifrado'), corre = (t, k) => t.replace(/[A-Z]/g, l => String.fromCharCode((l.charCodeAt(0) - 65 + k + 26) % 26 + 65)), vuelta = t => [...t].reverse().join(''), base = corre(p.espejo ? vuelta(p.txt) : p.txt, p.s);
            let k = 0, esp = false; const sale = el('div', 'ag-cifra'), num = el('b', 'ag-num'), fila = el('div', 'ag-fila'), pon = () => { let t = corre(base, -k); if (esp) t = vuelta(t); sale.textContent = t; num.textContent = k; r.value = k; };
            const r = el('input'); r.type = 'range'; r.min = 0; r.max = 25; r.setAttribute('aria-label', 'Letras que corre la rueda'); r.oninput = () => { k = +r.value; pon(); };
            const m = d => () => { k = (k + d + 26) % 26; sfx('hit'); pon(); }; fila.append(boton('◀', m(-1)), num, boton('▶', m(1))); if (p.espejo) fila.append(boton('🪞 Al revés', () => { esp = !esp; sfx('hit'); pon(); }));
            e.append(el('p', '', p.espejo ? 'Corre las letras y dale la vuelta al mensaje hasta que se pueda leer.' : 'Corre las letras hasta que se pueda leer.'), sale, fila, r, msg(), boton('¡Ya se lee!', () => k === p.s && esp === !!p.espejo ? ok() : falla(e, 'Todavía parece trabalenguas. Sigue girando.'), 'si ancho')); pon();
        },
        // Repetir la melodía en cuatro botones
        melodia(p, ok) {
            const e = abre('La melodía'), sec = Array.from({ length: p.n }, () => Math.floor(Math.random() * 4)), g = el('div', 'ag-pads'), m = msg('Escucha…'); for (let i = 1; i < p.n; i++) if (sec[i] === sec[i - 1]) sec[i] = (sec[i] + 1) % 4;
            let pos = -1; const luz = i => { sfx('q' + i); const b = g.children[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 330); };
            ['Rosa', 'Azul', 'Amarillo', 'Verde'].forEach((n, i) => { const b = boton('', () => { if (pos < 0) return; luz(i); if (sec[pos] !== i) { pos = -1; falla(e, 'Esa no era. Escucha otra vez.'); cierra.s = setTimeout(toca, 1100); } else if (++pos === p.n) { pos = -1; m.textContent = '¡Perfecto!'; cierra.s = setTimeout(ok, 600); } else m.textContent = `${pos} de ${p.n}`; }, 'pad p' + i); b.setAttribute('aria-label', n); g.append(b); });
            const toca = () => { pos = -1; m.textContent = 'Escucha…'; let i = 0; clearInterval(cierra.t); cierra.t = setInterval(() => { if (i < p.n) luz(sec[i++]); else { clearInterval(cierra.t); pos = 0; m.textContent = 'Tu turno: repítela.'; } }, 620); };
            e.append(el('p', '', 'Mira las luces y repite la melodía en el mismo orden.'), g, m, boton('🔁 Oír otra vez', () => { clearTimeout(cierra.s); toca(); }, 'ancho')); toca();
        },
        // Linterna de luz ultravioleta: el dedo o el ratón descubre la tinta invisible
        luz(p, ok) {
            const e = abre('Tinta invisible'), n = p.txt || String(cifras()[p.cifra]), c = el('canvas', 'ag-luz'), W = 600, H = 340; c.width = W; c.height = H; const x = c.getContext('2d'), q = document.createElement('canvas'); q.width = W; q.height = H; const y = q.getContext('2d'), r = rnd(cyrb53(n + currentUserKey) % 9999 + 1);
            y.fillStyle = '#3a2580'; y.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) letra(y, '✶+~○△'[i % 5], r() * W, r() * H, 18 + r() * 16, 'rgba(177,140,255,.4)'); y.shadowColor = '#7dffcf'; y.shadowBlur = 16; const a = p.txt ? W / 2 : 90 + r() * 420, b = p.txt ? H / 2 : 80 + r() * 180; letra(y, n, a, b, p.txt ? 68 : 110, '#b6ffe4');
            const pinta = (mx, my) => { x.fillStyle = '#120c26'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.arc(mx, my, 74, 0, 7); x.clip(); x.drawImage(q, 0, 0); x.restore(); x.beginPath(); x.arc(mx, my, 74, 0, 7); x.strokeStyle = '#b18cff'; x.lineWidth = 5; x.stroke(); };
            c.style.touchAction = 'none'; const mv = v => { const o = c.getBoundingClientRect(); pinta((v.clientX - o.left) * W / o.width, (v.clientY - o.top) * H / o.height); v.preventDefault(); }; c.onpointermove = c.onpointerdown = mv; pinta(-30, H + 10); x.fillStyle = '#d9c6ff'; letra(x, 'Mueve la linterna por aquí', W / 2, H / 2, 32, '#d9c6ff');
            const f = el('div', p.op ? 'ag-ops' : 'ag-teclas'); (p.op || '123456789'.split('')).forEach((t, i) => f.append(boton(t, () => (p.op ? i === p.ok : t === n) ? ok() : falla(e, 'Mira otra vez con la linterna.'))));
            e.append(c, el('p', '', p.op ? '¿Dónde es la reunión?' : '¿Qué número viste?'), msg(), f);
        },
        // Contar los guiños del farol
        destellos(p, ok) {
            const e = abre('El farol que cuenta'), n = cifras()[p.cifra], c = el('canvas', 'ag-luz'); c.width = 600; c.height = 300; const x = c.getContext('2d'); let on = false;
            const pinta = () => { const o = OUT; OUT = '#07132c'; x.fillStyle = gr(x, 0, 0, 0, 300, ['#0a1a3f', '#27407f']); x.fillRect(0, 0, 600, 300); x.fillStyle = '#e6f2fb'; x.fillRect(0, 250, 600, 50); if (on) { x.fillStyle = rg(x, 300, 90, 190, 'rgba(255,241,168,.85)', 'rgba(255,241,168,0)'); x.fillRect(100, 0, 400, 300); } box(x, 292, 96, 16, 160, '#2d3a50', '#07132c', 4); box(x, 270, 248, 60, 14, '#2d3a50', '#07132c', 4); dot(x, 300, 90, 34, on ? '#fff1a8' : '#56627c', '#07132c', 5); OUT = o; };
            const toca = () => { let i = 0; on = false; pinta(); clearInterval(cierra.t); cierra.t = setInterval(() => { on = !on; if (on) sfx('q1'); pinta(); if (++i >= n * 2) clearInterval(cierra.t); }, 480); }, f = el('div', 'ag-teclas');
            '123456789'.split('').forEach(t => f.append(boton(t, () => +t === n ? ok() : falla(e, 'No. Míralo otra vez y cuenta con calma.')))); e.append(c, boton('🔁 Que parpadee otra vez', toca, 'ancho'), el('p', '', '¿Cuántas veces se encendió?'), msg(), f); toca();
        },
        // Contar los búhos escondidos: parpadean, así que hay que mirar un rato
        cuenta(p, ok) {
            const e = abre('Los que miran desde el bosque'), n = cifras()[p.cifra], c = el('canvas', 'ag-luz'); c.width = 600; c.height = 320; const x = c.getContext('2d'), r = rnd(cyrb53('buho' + currentUserKey) % 9999 + 1), hue = mezcla([[70, 90], [165, 190], [250, 80], [330, 205], [420, 95], [520, 170], [105, 250], [440, 250], [560, 70], [270, 160]], r).slice(0, n).map(([a, b]) => [a, b, 90 + r() * 90, r() * 200]);
            let t = 0; const pinta = () => { t++; const o = OUT; OUT = '#07132c'; x.fillStyle = gr(x, 0, 0, 0, 320, ['#081530', '#16335e']); x.fillRect(0, 0, 600, 320); for (let i = 0; i < 9; i++) { const a = 20 + i * 70, b = 330 - (i % 3) * 22; [['#0f3a2c', 0], ['#134a37', -80], ['#185a43', -150]].forEach(([k, d], j) => poly(x, [a - 78 + j * 16, b + d, a + 78 - j * 16, b + d, a, b + d - 120], k)); } hue.forEach(([a, b, v, f]) => { if ((t + f) % (v + 24) > v) return; [-13, 13].forEach(k => { dot(x, a + k, b, 11, '#ffe14a', '#07132c', 3); dot(x, a + k + Math.sin(t * .03 + f) * 3, b, 4.5, '#07132c', '#07132c', 1); }); poly(x, [a - 4, b + 8, a + 4, b + 8, a, b + 16], '#ff9f33'); }); OUT = o; };
            cierra.t = setInterval(pinta, 33); pinta(); const f = el('div', 'ag-teclas'); '123456789'.split('').forEach(k => f.append(boton(k, () => +k === n ? ok() : falla(e, 'Algunos parpadean. Cuéntalos otra vez.')))); e.append(c, el('p', '', '¿Cuántos búhos hay? Cada uno tiene dos ojos.'), msg(), f);
        },
        // Caja fuerte
        caja(p, ok) {
            const e = abre('Caja fuerte', 'metal'), clave = p.clave === 'reves' ? cifras().reverse().join('') : p.clave; let t = ''; const v = el('div', 'ag-visor'), pon = () => v.textContent = t.padEnd(clave.length, '•').split('').join(' '), f = el('div', 'ag-teclas');
            const pulsa = k => { if (k === '⌫') t = t.slice(0, -1); else if (t.length < clave.length) { t += k; sfx('hit'); } pon(); if (t.length === clave.length) { if (t === clave) cierra.s = setTimeout(ok, 350); else cierra.s = setTimeout(() => { t = ''; pon(); falla(e, 'Clave incorrecta. La caja se ríe de ti.'); }, 350); } };
            '123456789⌫0'.split('').forEach(k => f.append(boton(k, () => pulsa(k)))); f.classList.add('tres'); e.append(el('p', 'ag-nota', p.nota)); const mios = p.clave === 'reves' ? el('p', '', 'Tus números, en el orden en que los encontraste: <b>' + cifras().join(' · ') + '</b>') : null; if (mios) e.append(mios); e.append(v, msg(), f); pon(); e.pulsa = pulsa; teclas = k => /^\d$/.test(k) ? pulsa(k) : k === 'Backspace' && pulsa('⌫');
        },
        // Papel roto: nueve pedazos, se cambian de a dos
        rompe(p, ok) {
            const e = abre('Junta los pedazos'), q = document.createElement('canvas'); q.width = q.height = 300; const y = q.getContext('2d'), o = OUT; OUT = '#3a2416'; PAPELES[p.dib](y); OUT = o; let L; do L = mezcla([0, 1, 2, 3, 4, 5, 6, 7, 8], Math.random); while (L.filter((v, i) => v === i).length > 1);
            let sel = -1; const g = el('div', 'ag-rompe'), pon = () => [...g.children].forEach((b, i) => { b.classList.toggle('on', i === sel); const c = b.firstChild, x = c.getContext('2d'); x.clearRect(0, 0, 100, 100); x.drawImage(q, L[i] % 3 * 100, Math.floor(L[i] / 3) * 100, 100, 100, 0, 0, 100, 100); });
            for (let i = 0; i < 9; i++) { const b = boton('', () => { if (sel < 0) sel = i; else { [L[sel], L[i]] = [L[i], L[sel]]; sel = -1; sfx('hit'); } pon(); if (sel < 0 && L.every((v, k) => v === k)) { g.classList.add('listo'); sfx('buy'); cierra.s = setTimeout(ok, 1500); } }), c = el('canvas'); b.setAttribute('aria-label', 'Pedazo ' + (i + 1)); c.width = c.height = 100; b.append(c); g.append(b); }
            e.append(el('p', '', 'Toca dos pedazos para cambiarlos de lugar.'), g); pon();
        },
        elige(p, ok) { habla([['inf', p.q]], null, p.op.map((t, i) => [t, () => habla(p.res[i], ok)])); }
    };
    let teclas = null;

    function acusa(p) {
        const e = abre('¿Quién fue?', 'ancha'); e.append(el('p', '', p.go), el('ul', 'ag-pistas', p.pistas.map(t => `<li>${t}</li>`).join('')), msg()); const g = el('div', 'ag-gente');
        p.lista.forEach(x => {
            const k = typeof x === 'string' ? x : x.id, s = typeof x === 'string' ? GENTE[x] : x, b = boton('', () => { if (k === p.quien) resuelto(p); else { b.disabled = true; falla(e, `${s.n.split(',')[0]}: «${(p.no || {})[k] || 'Tengo coartada: estaba en la pizzería.'}»`); e.scrollTop = 0; } }, 'ficha'), c = el('canvas'); c.width = 200; c.height = 170; const y = c.getContext('2d'); y.fillStyle = '#e9d3a6'; y.fillRect(0, 0, 200, 170); [40, 80, 120].forEach(h => { y.fillStyle = 'rgba(74,42,18,.18)'; y.fillRect(0, h, 200, 3); }); robot(y, s, 100, 98, 150); if (s.lleva) { y.save(); y.translate(128, 100); D[s.lleva](y); y.restore(); }
            b.append(c, el('b', '', esc(s.n)), el('small', '', s.r)); g.append(b);
        }); e.append(g);
    }

    // ===================== CÓMO AVANZA UN CASO =====================
    function llega(s) {
        if (abierto) return; const a = actual(), p = a && a.c.p[a.n];
        if (s.k === '@caja' && !recluta()) return invita();
        if (p && p.donde === s.k) {
            const f = p.pide || {}; if (f.hat && player.hat !== f.hat) return habla([['inf', `Alto. Así no engañas a nadie. Te falta algo en la cabeza: ${(HATS.find(x => x[0] === f.hat) || [])[2]}.`]], null, [['👕 Cambiarme', () => { cust.tab = 'accesorios'; openCustomizerModal(); }], ['Ahora no', () => { }]]);
            if (f.emote && player.emote !== f.emote) return habla([['inf', 'La ropa está bien. Ahora falta el movimiento. Baila, sin vergüenza.']], null, [['💃 Bailar', () => { doEmote(f.emote); setTimeout(() => { if (!abierto && currentTab === 'mundo' && actual() && actual().c.p[actual().n] === p) llega(s); }, 1500); }], ['Me da pena', () => { }]]);
            return habla(p.di, () => p.prueba ? prueba(p, p.prueba, () => p.prueba2 ? habla(p.tras, () => prueba(p, p.prueba2, () => resuelto(p, p.tras2))) : resuelto(p)) : resuelto(p));
        }
        if (s.k === '@caja') return cuaderno();
        if (s.k[0] === '@') { const g = GENTE[s.k.slice(1)]; return habla([[s.k.slice(1), g.charla[Math.floor(Math.random() * g.charla.length)]]]); }
        habla([['nota', LUGARES[s.k].d]]);
    }
    function prueba(p, d, bien) { teclas = null; PRUEBAS[d.t](d, () => { sfx('badge'); cierra(); teclas = null; bien(); }); }
    function resuelto(p, tras) {
        const a = actual(); if (!a || a.c.p[a.n] !== p) { cierra(); return; }
        const fin = a.n === a.c.p.length - 1; cierra(); ayudas = 0;
        if (a.i < 0) { if (!fin) { a.c.n++; try { localStorage.setItem(claveDia(), JSON.stringify({ d: a.c.d, n: a.c.n })); } catch (e) { } } } else marca(a.i + '.' + a.n);
        const luego = () => fin ? termina(a) : hallazgo(p, () => { const b = actual(); if (b && CASOS_TIPO(b) === 'caza') empiezaCaza(b.c.p[b.n]); else if (b && CASOS_TIPO(b) === 'acusa') acusa(b.c.p[b.n]); else cuaderno(); });
        tras = tras || p.tras; tras ? habla(tras, luego) : luego();
    }
    function hallazgo(p, f) { const e = abre('Nueva prueba', 'chica'), it = p.item; sfx('buy'); e.append(icono(it[0], 112), el('b', 'ag-gran', it[1]), el('p', '', it[2]), boton('Guardar en el cuaderno', () => { cierra(); f(); }, 'si ancho')); }
    function termina(a) {
        let monto = a.c.r, dado;
        if (a.i < 0) { const L = (Array.isArray(cust.stats.agdia) ? cust.stats.agdia : []).slice(-2); if (diaHecho()) return; L.push(hoy()); cust.stats.agdia = L; coins += monto; updateDisplays(); saveUserData(); enDia = false; dado = true; }
        else { marca(a.i + '.fin'); dado = pagar(a.i, monto); if (a.i === 0) cust.award('agente'); if (cerrados() === CASOS.length) cust.award('leyenda'); }
        const e = abre('Caso cerrado', 'chica'), it = a.c.p[a.c.p.length - 1].item; confettiTrigger(); sfx('badge');
        e.append(icono(it ? it[0] : 'lupa', 112), el('b', 'ag-gran', a.c.t), el('p', '', a.c.fin || 'Buen trabajo, agente.')); if (dado) e.append(el('div', 'ag-pago', `+${monto} 🪙`)); if (a.i === CASOS.length - 1) e.append(el('p', '', 'Desbloqueaste el sombrero de Detective y un tablero de pistas para tu cabaña.')); e.append(boton('Ver el cuaderno', cuaderno, 'si ancho')); pintaCasos();
    }
    function invita() {
        habla([['inf', '¡Psst! Tú. Sí, tú, el robot con cara de no tener supervisor.'], ['inf', 'En esta isla están desapareciendo cosas y me las descuentan a MÍ. Carlos no ayuda: volvió a fingir demencia.'], ['inf', 'Así que fundé una agencia secreta en esta caja. No hay sueldo fijo, pero hay casos, monedas y una placa. ¿Entras?']], null,
            [['🕵️ Acepto', () => { marca('r'); pintaCasos(); abreCaso(0); }], ['Ahora no', () => { }]]);
    }
    function abreCaso(i) { enDia = false; ayudas = 0; if (tiene(i + '.on')) return cuaderno(); habla(CASOS[i].ini, () => { marca(i + '.on'); const b = actual(); if (b && CASOS_TIPO(b) === 'acusa') acusa(b.c.p[b.n]); else cuaderno(); }); }

    // ===================== CUADERNO =====================
    function cuaderno() {
        const e = abre('Cuaderno de agente', 'ancha'), a = actual(), nc = cerrados(), sig = CASOS.findIndex((_, i) => !tiene(i + '.fin'));
        const vb = boton(voz ? '🔊 Voz de Infonito' : '🔇 Voz de Infonito', () => { voz = !voz; try { localStorage.setItem('yefree_agente_voz', voz ? '1' : '0'); } catch (x) { } calla(); vb.textContent = voz ? '🔊 Voz de Infonito' : '🔇 Voz de Infonito'; }, 'mini');
        if (a) {
            const p = a.c.p[a.n], clave = a.i + '.' + a.n; if (ayudaDe !== clave) { ayudaDe = clave; ayudas = 0; }
            const go = caza ? `¡Persigue a ${caza.g.n.split(',')[0]}! Está ${HUYE[caza.p.ruta[caza.i]]}.` : p.go;
            const f = el('section', 'ag-hoy', `<small>${a.i < 0 ? 'Caso exprés' : 'Caso ' + (a.i + 1)} · paso ${a.n + 1} de ${a.c.p.length}</small><h4>${a.c.t}</h4><p class="ag-pista">${go}</p>`), ay = el('div', 'ag-ayuda'), pon = () => { ay.innerHTML = p.ayuda.slice(0, ayudas).map(t => `<p>💡 ${t}</p>`).join(''); ba.style.display = ayudas >= p.ayuda.length ? 'none' : ''; ba.textContent = ayudas ? '💡 Dímelo directo' : '💡 Pedir ayuda'; }, fila = el('div', 'ag-fila'), ba = boton('', () => { ayudas++; pon(); });
            if (p.tipo === 'acusa') fila.append(boton('👉 Señalar a alguien', () => acusa(p), 'si')); else if (p.tipo === 'caza' && !caza) fila.append(boton('🏃 Empezar a perseguir', () => { cierra(); empiezaCaza(p); }, 'si')); else fila.append(boton('🗺️ Ir al mapa', () => { cierra(); openMapModal(); }, 'si')); fila.append(ba); f.append(ay, fila); pon(); e.append(f);
            const L = a.c.p.slice(0, a.n).map(x => x.item); if (L.length) { const g = el('div', 'ag-items'); L.forEach(it => { const n = /^cifra\d$/.test(it[0]) ? ' ' : '', b = el('div', 'ag-item'); b.append(icono(it[0], 48), el('div', '', `<b>${it[1]}</b><small>${it[2]}${n}</small>`)); g.append(b); }); e.append(el('h4', '', 'Pruebas'), g); }
        } else if (sig >= 0) { const c = CASOS[sig]; e.append(el('section', 'ag-hoy', `<small>Caso ${sig + 1}</small><h4>${c.t}</h4><p class="ag-pista">${c.sub}</p>`)); e.lastChild.append(boton('📂 Abrir el caso', () => abreCaso(sig), 'si')); }
        else e.append(el('section', 'ag-hoy', '<h4>Resolviste todos los casos</h4><p class="ag-pista">Infonito está orgulloso. Mañana habrá otro caso exprés.</p>'));
        if (nc) {
            const d = elDia(), h = diaHecho(), f = el('div', 'ag-caso' + (h ? ' ok' : ''), `<div><b>⚡ ${d.t}</b><small>${h ? 'Resuelto. Vuelve mañana por otro.' : d.sub + ' Paga ' + d.r + ' 🪙.'}</small></div>`);
            if (!h) f.append(boton(enDia ? 'Volver a la historia' : d.n ? 'Seguir' : 'Investigar', () => { enDia = !enDia; ayudas = 0; if (caza) { caza = null; pintaAviso(); } cuaderno(); })); if (!(enDia && sig < 0)) e.append(el('h4', '', 'Todos los días'), f);
        }
        e.append(el('h4', '', `Archivo: ${nc} de ${CASOS.length} casos`)); CASOS.forEach((c, i) => { const f = tiene(i + '.fin'), l = i <= sig || f || sig < 0; e.append(el('div', 'ag-caso' + (f ? ' ok' : l ? '' : ' no'), `<div><b>${f ? '✔' : l ? '📂' : '🔒'} ${l ? c.t : 'Caso ' + (i + 1)}</b><small>${f ? c.fin : l ? c.sub : 'Cierra el caso anterior para abrirlo.'}</small></div><span>${c.r} 🪙</span>`)); }); e.append(vb);
    }

    // ===================== PANTALLA =====================
    function pintaBoton() { const v = !!cerca && !abierto && currentTab === 'mundo'; if (pintaBoton.v !== (v && cerca.tx)) { pintaBoton.v = v && cerca.tx; accion.style.display = v ? 'block' : 'none'; if (v) accion.innerHTML = cerca.tx + '<kbd>E</kbd>'; } }
    function pintaCasos() { casos.style.display = currentUserKey && recluta() ? '' : 'none'; pintaAviso(); }
    (function monta() {
        caja.id = 'ag-habla'; caja.innerHTML = '<canvas id="ag-cara" width="160" height="160"></canvas><div class="ag-lado"><b id="ag-quien"></b><p id="ag-tx"></p><div id="ag-pie"></div></div>'; ventana.id = 'ag-ventana'; accion.id = 'ag-accion'; aviso.id = 'ag-aviso'; aviso.className = 'cp-box'; aviso.setAttribute('role', 'status');
        document.body.append(ventana, caja); const zona = canvas.parentElement; zona.append(accion, aviso); accion.onclick = () => cerca && llega(cerca);
        casos.className = 'cp-button px-3 py-1 rounded-xl text-xs font-display font-extrabold text-[#442200]'; casos.id = 'ag-casos'; casos.innerHTML = '🕵️<span> Casos</span>'; casos.title = 'Cuaderno de agente'; casos.setAttribute('aria-label', 'Cuaderno de agente'); casos.onclick = cuaderno; document.querySelector('[onclick="openMapModal()"]').after(casos); caja.style.display = ventana.style.display = accion.style.display = casos.style.display = 'none'; pintaAviso();
        ventana.addEventListener('click', v => { if (v.target === ventana) cierra(); });
        window.addEventListener('keydown', v => {
            if (isTyping(v.target) && v.target.type !== 'range') return; const k = v.key;
            if (abierto) { if (k === 'Escape' && !(abierto === 'habla')) { cierra(); return; } if (abierto === 'habla' && (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') && !v.repeat) { if (v.target.tagName === 'BUTTON' && caja.contains(v.target) && k !== 'e') return; v.preventDefault(); sigue && sigue(); return; } if (teclas) teclas(k); return; }
            if ((k === 'e' || k === 'E') && cerca && currentTab === 'mundo' && $('main-home-menu').classList.contains('hidden')) { v.preventDefault(); llega(cerca); }
        });
    })();

    // ===================== ENGANCHES CON EL JUEGO =====================
    const _dr = drawRoomScene; drawRoomScene = function (c, room, w, h, t) { _dr.apply(this, arguments); if (c === ctx) dibuja(c, w, h, t); };
    const _mv = updatePlayerMovement; updatePlayerMovement = function () { if (abierto) { ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].forEach(k => keys[k] = false); player.targetX = player.x; player.targetY = player.y; } return _mv.apply(this, arguments); };
    const _st = switchTab; switchTab = function () { _st.apply(this, arguments); if (abierto) cierra(); cerca = null; pintaBoton(); pintaCasos(); };
    const _cm = clearMemoryState; clearMemoryState = function () { cierra(); caza = null; enDia = false; dia = null; _cm.apply(this, arguments); pintaCasos(); };
    const _ld = loadUserData; loadUserData = function () { _ld.apply(this, arguments); pintaCasos(); };
    // Insignias, sombrero y mueble de premio (el mueble está en cabana-muebles.js)
    Object.assign(BADGES, { agente: { name: 'Agente Secreto', icon: '🕵️', color: '#ffd98a', how: 'Cierra el primer caso de Infonito. Búscalo en su caja, en la Plaza Nevada.' }, leyenda: { name: 'Leyenda Secreta', icon: '🔎', color: '#c7a6ff', how: 'Cierra los 6 casos secretos de Infonito.' } });
    ACHP.leyenda = () => [cerrados(), CASOS.length];
    HATS.push(['detective', '🕵️', 'Detective']); HAT_LOCK.detective = 'leyenda';
    const _ha = drawHatAccessory; drawHatAccessory = function (c, h, x, y) {
        if (h !== 'detective') return _ha(c, h, x, y); const o = OUT; OUT = '#14305c'; c.save(); ell(c, x, y, 21, 5, '#8a6a45', '#14305c', 2); c.beginPath(); c.moveTo(x - 13, y - 1); c.quadraticCurveTo(x - 13, y - 17, x - 5, y - 15); c.quadraticCurveTo(x, y - 12, x + 5, y - 15); c.quadraticCurveTo(x + 13, y - 17, x + 13, y - 1); c.closePath(); c.fillStyle = '#a3805a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#14305c'; c.stroke(); box(c, x - 13, y - 6, 26, 5, '#3a2a4a', '#14305c', 1.5); c.restore(); OUT = o;
    };
    return { cuaderno, actual, cierra, llega, cifras, elDia, abierto: () => abierto, caza: () => caza, cerca: () => cerca };
})();
