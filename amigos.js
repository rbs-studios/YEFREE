/* YEFREE · pantalla de amigos y grupos, la misma en la isla (index.html) y en el Mundo 3D (mundo3d.html).
   Cada página le pasa un adaptador con Amigos.prepara(X). La parte de red y cifrado está en amigos-red.js. */
const Amigos = (() => {
    'use strict';
    const R = AmigosRed, SS = 'yefree_grupo', ENTRA = 'yefree_grupo_entra', ENLACE = 'yefree_amigo_link', $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const SALAS = { plaza: 'Plaza Nevada', discoteca: 'Discoteca', cafeteria: 'Cafetería', centro: 'Centro' };
    const lee = (k, d) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } }, escribe = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    /* X: { tema, hay(), red(), guarda(datos), yo(), donde(), filtra(t), cerca(), juegos(), juego(id), abre(j), ocupado(), ir(w) → función o null, invitado(),
            total(n), viejos(), quitaViejo(n), cambia() } */
    let X = null, N = null, dato = R.vacio(), enLinea = false, pest = 'amigos', menuDe = '', seguro = '', dicho = '', pide = 0;
    try { const c = R.limpiaCod(new URLSearchParams(location.search).get('amigo')); if (R.codOk(c)) { escribe(ENLACE, c); const q = new URLSearchParams(location.search); q.delete('amigo'); history.replaceState(null, '', location.pathname + (q.size || q.toString() ? '?' + q : '')); } } catch (e) { }

    // ---------- encendido ----------
    function prepara(x) { X = x; if (document.body) arma(); else addEventListener('DOMContentLoaded', arma); }
    function nucleo() {
        const n = new R.Nucleo({
            manda: (t, s) => new Promise(ok => { const c = X.red(); if (!c || !c.connected) { ok(false); return; } c.publish(t, s, { qos: 1 }, e => ok(!e)); setTimeout(ok, 4000, false); }),
            escucha: t => { const c = X.red(); if (c && c.connected) c.subscribe(t, { qos: 1 }); }, deja: t => { const c = X.red(); if (c && c.connected) c.unsubscribe(t); },
            guarda: a => { if (n !== N) return; dato = a; X.guarda(a); X.total(Object.keys(a.L).length); }, yo: () => X.yo(), donde: () => X.donde(), filtra: t => X.filtra(t),
            lee: () => lee(SS, null), escribe: v => { if (n === N) escribe(SS, v); }, cambia: () => { if (n === N) pinta(); }, avisa: (t, d) => { if (n === N) avisa(t, d); }
        }); return n;
    }
    /** Hay cuenta y conexión: enciende. Se puede llamar otra vez al cambiar de cuenta o al importar una copia. */
    async function entra() {
        if (!X || !R.disponible() || !X.hay()) return; enLinea = true; if (N) N.apaga(); const n = N = nucleo(); try { if (!await n.enciende(dato) || n !== N) return; } catch (e) { console.warn('amigos:', e); return; }
        const c = lee(ENLACE, ''); if (R.codOk(c)) { escribe(ENLACE, null); if (c !== n.yo && !n.A.L[c]) banda({ k: 'link', t: '👋 Te invitaron a ser amigos', d: 'Código ' + R.bonito(c), ms: 60000, b: [['Enviar solicitud', () => pideA(c)], ['Ahora no']] }); }
        X.cambia(); pinta();
    }
    function carga(d) { dato = R.limpia(d); if (enLinea) entra(); }
    function reinicia() { dato = R.vacio(); if (X && X.hay()) { if (N) N.apaga(); } else { enLinea = false; if (N) { const n = N; n.sal().then(() => n.apaga()); } cierra(); quitaBandas(); } N = null; }
    const datos = () => N && N.va ? N.A : dato, listo = () => !!(N && N.va);
    addEventListener('pagehide', () => { if (N) N.despide(); }); addEventListener('pageshow', e => { if (e.persisted && enLinea) entra(); });

    // ---------- avisos ----------
    const bandas = new Map();
    /** Aviso con botones arriba de todo. o: {k (uno por clave), t título, d detalle, ms, b [[texto, función]], cuenta: segundos, al: función al acabar la cuenta} */
    function banda(o) {
        quitaBanda(o.k); const e = document.createElement('div'); e.className = 'am-banda'; e.setAttribute('role', 'status'); e.innerHTML = '<div class="am-bt"><b></b><span></span></div><div class="am-bb"></div>'; e.querySelector('b').textContent = o.t; const s = e.querySelector('span'); s.textContent = o.d || '';
        (o.b || []).forEach(([t, f], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = i ? 'am-b2' : 'am-b1'; b.textContent = t; b.onclick = () => { quitaBanda(o.k); if (f) f(); }; e.querySelector('.am-bb').append(b); });
        $('am-bandas').append(e); const v = { e }; bandas.set(o.k, v); while (bandas.size > 3) quitaBanda(bandas.keys().next().value);
        if (o.cuenta) { let n = o.cuenta; const p = () => { s.textContent = (o.d ? o.d + ' · ' : '') + 'Entras en ' + n + ' s'; }; p(); v.i = setInterval(() => { if (--n > 0) p(); else { quitaBanda(o.k); o.al(); } }, 1000); } else v.i = setTimeout(() => quitaBanda(o.k), o.ms || 4200);
    }
    function quitaBanda(k) { const v = bandas.get(k); if (!v) return; clearInterval(v.i); clearTimeout(v.i); v.e.remove(); bandas.delete(k); }
    function quitaBandas() { for (const k of [...bandas.keys()]) quitaBanda(k); }
    let nToast = 0; const toast = (t, d) => banda({ k: 'toast' + (nToast++ % 2), t, d });
    function avisa(t, d) {
        if (t === 'pide') banda({ k: 'pide', t: '👋 ' + d.n + ' quiere ser tu amigo', d: N.mismoNombre(d.c, d.n) ? '⚠️ Ya tienes otro amigo con ese nombre' : 'Código ' + R.bonito(d.c), ms: 20000, b: [['Ver', () => abre('amigos')], ['Luego']] });
        else if (t === 'amigo') toast('🤝 ' + d.n + ' y tú ya son amigos'); else if (t === 'muchos') toast('Tu lista de amigos está llena');
        else if (t === 'inv') banda({ k: 'inv' + d.c, t: '👥 ' + d.n + ' te invita a su grupo', d: 'Entrarán juntos a los juegos', ms: 60000, b: [['Unirme', () => { N.aceptaGrupo(d.c); }], ['Ahora no', () => N.noGracias(d.c)]] });
        else if (t === 'dentro') { for (const k of [...bandas.keys()]) if (k.startsWith('inv')) quitaBanda(k); toast('👥 Ya estás en el grupo' + (d.n ? ' de ' + d.n : '')); } else if (t === 'entra') toast('👥 ' + d.n + ' entró al grupo'); else if (t === 'sale') toast(d.n + ' salió del grupo'); else if (t === 'no') toast(d.n + ' no puede unirse ahora');
        else if (t === 'lleno') toast('Ese grupo ya está lleno'); else if (t === 'tarde') toast('Ese grupo ya no está', 'Pide que te inviten otra vez'); else if (t === 'fuera') { quitaBanda('va'); toast('Ya no estás en el grupo'); } else if (t === 'lider') toast(d.n ? '👑 Ahora ' + d.n + ' dirige el grupo' : '👑 Ahora tú diriges el grupo'); else if (t === 'fin') quitaBanda('va');
        else if (t === 'va') {
            if (d.viejo) return; const g = X.juego(d.id), quien = (N.G.M.find(m => m.c === N.G.l) || {}).n; if (!g) { toast('Tu grupo entró a un juego que aquí no aparece', 'Recarga la página para tener la última versión'); return; }
            const va = () => entraJuego(d, 0); banda({ k: 'va', t: quien + ' abre ' + g.n, d: R.CON_SALA[d.id] ? 'Con tu grupo' : 'Cada quien juega su partida', b: X.ocupado() ? [['Entrar', va], ['Ahora no']] : [['Entrar ya', va], ['No voy']], cuenta: X.ocupado() ? 0 : 5, al: va, ms: 60000 });
        }
    }

    // ---------- juegos en grupo ----------
    function entraJuego(j, crea) { quitaBanda('va'); cierra(); escribe(ENTRA, { id: j.id, sala: j.sala, crea, t: Date.now() }); X.abre(j); }
    /** Quien dirige abre un juego para todos. */
    async function juega(id, seed) {
        if (!dirige() || Date.now() - pide < 2500) return; const n = N.G.M.length, max = R.CON_SALA[id]; if (max && n > max) { toast('En este juego caben ' + max + ' y ustedes son ' + n); return; }
        pide = Date.now(); const j = await N.lanza(id, seed || 1); if (j) entraJuego(j, 1);
    }
    /** La dirección del juego, con la sala del grupo si se está entrando en grupo. */
    function direccion(id, url) { const e = lee(ENTRA, null); escribe(ENTRA, null); if (!e || e.id !== id || Date.now() - e.t > 120000 || !R.CON_SALA[id] || !/^[A-HJ-NP-Z2-9]{5}$/.test(e.sala)) return url; return url + (url.includes('?') ? '&' : '?') + 'sala=' + e.sala + '&grupo=1' + (e.crea ? '&crea=1' : ''); }
    const dirige = () => !!(listo() && N.dirijo && N.G.M.length > 1), salio = () => { if (listo()) N.termina(); };

    // ---------- pantalla ----------
    function arma() {
        const d = document.createElement('div'); d.id = 'am'; d.className = 'am-' + X.tema; d.innerHTML = '<div id="am-bandas"></div><div id="am-fondo" hidden><section id="am-caja" role="dialog" aria-modal="true" aria-label="Amigos y grupo" tabindex="-1"><header><h2>Amigos</h2><button type="button" data-a="cierra" aria-label="Cerrar">✕</button></header>' +
            '<nav role="tablist"></nav><p id="am-dicho" role="status"></p><div id="am-cuerpo"></div><div id="am-agrega"><h3>Tu código</h3><div id="am-mio"></div><h3><label for="am-cod">Agregar con un código</label></h3><form id="am-form"><input id="am-cod" maxlength="90" placeholder="ABCD-EFGH-JK23" autocomplete="off" spellcheck="false"><button class="am-b1">Enviar</button></form><div id="am-mas"></div></div></section></div>';
        document.body.append(d); const f = $('am-fondo'); f.addEventListener('click', e => { if (e.target === f) cierra(); else { const b = e.target.closest('[data-a]'); if (b) toca(b.dataset.a, b.dataset.c || '', b); } });
        d.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') cierra(); }); $('am-form').onsubmit = e => { e.preventDefault(); const i = $('am-cod'); if (pideA(R.limpiaCod(i.value))) i.value = ''; };
        document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-am]'); if (b) abre(b.dataset.am === 'abre' ? '' : b.dataset.am); }); setInterval(() => { if (abierto()) pinta(); }, 2000); pinta();
    }
    const abierto = () => { const f = $('am-fondo'); return !!f && !f.hidden; };
    let volver = null;
    function abre(p) { if (!$('am-fondo')) return; pest = p || (Object.keys(datos().E).length || !(N && N.G) ? 'amigos' : 'grupo'); dicho = menuDe = seguro = ''; if (!abierto()) volver = document.activeElement; $('am-fondo').hidden = false; $('am').classList.add('am-abre'); pintaYa(); $('am-caja').focus(); }
    function cierra() { if (!abierto()) return; $('am-fondo').hidden = true; $('am').classList.remove('am-abre'); if (volver && volver.isConnected) volver.focus({ preventScroll: true }); volver = null; }
    const dice = t => { dicho = t; pinta(); };
    function pideA(c, n) { if (!listo()) { dice(aviso0() || 'Conectando…'); return false; } const e = N.pide(c, n); if (e) { abierto() ? dice(e) : toast(e); return false; } if (!N.A.L[c]) { const t = 'Solicitud enviada. Si no está en línea, le llegará cuando ambos estén conectados.'; abierto() ? dice(t) : toast('Solicitud enviada', 'Le llega cuando ambos estén conectados'); } return true; }
    /** /amigo nombre: solo sirve con alguien que esté conectado y visible. */
    function porNombre(n) { const L = gente().filter(p => norm(p.n) === norm(n) && norm(n)); if (L.length === 1) pideA(L[0].c, L[0].n); else if (L.length) { abre('agrega'); dice('Hay varias personas con ese nombre. Compara el código antes de agregar.'); } else toast('No veo a ' + String(n).slice(0, 16) + ' en línea', 'Pídele su código de amigo'); }
    function gente() { const ya = new Set(), yo = datos().c; return X.cerca().filter(p => R.codOk(p.c) && p.c !== yo && !datos().B[p.c] && !ya.has(p.c) && ya.add(p.c)); }
    async function copia(t, dicho2) { try { await navigator.clipboard.writeText(t); dice(dicho2); } catch (e) { dice('No se pudo copiar solo. Cópialo a mano: ' + t); } }
    const enlace = () => location.origin + location.pathname.replace(/[^/]*$/, '') + '?amigo=' + datos().c;
    function toca(a, c) {
        const doble = a + c; if ((a === 'quita' || a === 'bloquea' || a === 'sal') && seguro !== doble) { seguro = doble; pinta(); return; } seguro = ''; if (a !== 'menu') dicho = '';
        if (a === 'cierra') { cierra(); return; } if (a === 'pest') { pest = c; menuDe = ''; } else if (a === 'menu') menuDe = menuDe === c ? '' : c; else if (a === 'copia') { copia(R.bonito(datos().c), 'Código copiado.'); return; } else if (a === 'enlace') { copia(enlace(), 'Enlace copiado. Pásalo a quien quieras agregar.'); return; }
        else if (a === 'viejo') { X.quitaViejo(c); } else if (!listo()) { dicho = 'Conectando…'; }
        else if (a === 'acepta') N.acepta(c); else if (a === 'rechaza') N.rechaza(c); else if (a === 'cancela') N.cancela(c); else if (a === 'quita') { N.quita(c); menuDe = ''; } else if (a === 'bloquea') { N.bloquea(c); menuDe = ''; } else if (a === 'libera') N.desbloquea(c);
        else if (a === 'invita') dicho = N.invita(c); else if (a === 'unir') { N.aceptaGrupo(c); quitaBanda('inv' + c); } else if (a === 'nogra') { N.noGracias(c); quitaBanda('inv' + c); } else if (a === 'saca') N.expulsa(c); else if (a === 'pasa') N.pasa(c); else if (a === 'sal') N.sal(); else if (a === 'juega') { juega(c); return; }
        else if (a === 'sigue') { const j = N.G && N.G.j; if (j && X.juego(j.id)) entraJuego(j, 0); return; } else if (a === 'agrega') { const p = gente().find(x => x.c === c); pideA(c, p && p.n); return; } else if (a === 'cerca') { N.A.cerca = N.A.cerca ? 0 : 1; N.guarda(); }
        else if (a === 'ir') { const s = N.esta(c), f = s && X.ir(s.w); if (f) { cierra(); f(); } return; } pinta();
    }
    const aviso0 = () => !R.disponible() ? 'Este navegador no permite usar amigos aquí. Abre YEFREE con https en un navegador actual.' : '';
    function donde(w) { if (w.l === '3d') { const g = w.g && X.juego(w.g); return g ? 'Jugando ' + g.n : 'En el Mundo 3D'; } return w.c ? 'En la cabaña de ' + w.c : SALAS[w.r] ? 'En ' + SALAS[w.r] : 'En la isla'; }
    const cara = (f, en) => '<span class="am-cara" style="--c:' + esc(f.co) + '">' + esc((f.n || '?')[0].toUpperCase()) + (en ? '<i></i>' : '') + '</span>', bt = (a, c, t, k = 'am-b2') => '<button type="button" class="' + k + '" data-a="' + a + '" data-c="' + esc(c) + '">' + t + '</button>';
    const fila = (f, en, det, bs, extra = '') => '<li><div class="am-fila">' + cara(f, en) + '<div class="am-q"><b>' + esc(f.n) + '</b><small>' + det + '</small></div><div class="am-bs">' + bs + '</div></div>' + extra + '</li>', lista = L => '<ul>' + L.join('') + '</ul>', cod = c => '<code>' + R.bonito(c) + '</code>';
    function amigos() { const A = datos(); return Object.keys(A.L).map(c => ({ c, ...A.L[c], s: listo() ? N.esta(c) : null })).sort((a, b) => !!b.s - !!a.s || a.n.localeCompare(b.n)); }
    function htmlAmigos() {
        const A = datos(), L = amigos(), G = N && N.G; let h = '';
        const E = Object.keys(A.E); if (E.length) h += '<h3>Quieren ser tus amigos</h3>' + lista(E.map(c => fila(A.E[c], 0, cod(c) + (N && N.mismoNombre(c, A.E[c].n) ? '<em>⚠️ Ya tienes otro amigo con ese nombre. No es la misma persona.</em>' : ''), bt('acepta', c, 'Aceptar', 'am-b1') + bt('rechaza', c, 'No'), '<div class="am-menu">' + bt('bloquea', c, seguro === 'bloquea' + c ? '¿Seguro? Bloquear' : 'Bloquear', 'am-b3') + '</div>')));
        const I = N ? [...N.I] : []; if (I.length) h += '<h3>Te invitan a su grupo</h3>' + lista(I.map(([c, i]) => fila(A.L[c] || { n: '?' }, 1, i.k === 1 ? 'Grupo nuevo' : 'Son ' + i.k, bt('unir', c, 'Unirme', 'am-b1') + bt('nogra', c, 'No'))));
        if (L.length) h += '<h3>Tus amigos <span>' + L.filter(f => f.s).length + ' en línea de ' + L.length + '</span></h3>' + lista(L.map(f => {
            const en = G && G.M.some(m => m.c === f.c), espera = N && N.envie.has(f.c); let b = ''; if (f.s) { if (X.ir(f.s.w)) b += bt('ir', f.c, 'Ir'); b += en ? '<span class="am-et">En tu grupo</span>' : espera ? '<span class="am-et">Invitado</span>' : !G || N.dirijo ? bt('invita', f.c, 'Invitar', 'am-b1') : ''; }
            return fila(f, f.s, f.s ? esc(donde(f.s.w)) : 'Sin conexión', b + '<button type="button" class="am-pt" data-a="menu" data-c="' + f.c + '" aria-label="Más opciones de ' + esc(f.n) + '" aria-expanded="' + (menuDe === f.c) + '">⋯</button>', menuDe === f.c ? '<div class="am-menu">' + cod(f.c) + bt('quita', f.c, seguro === 'quita' + f.c ? '¿Seguro? Quitar' : 'Quitar', 'am-b3') + bt('bloquea', f.c, seguro === 'bloquea' + f.c ? '¿Seguro? Bloquear' : 'Bloquear', 'am-b3') + '</div>' : '');
        }));
        else if (!E.length) h += '<div class="am-vacio"><b>Todavía no tienes amigos aquí</b><p>Pásale tu código a alguien o agrega a quien esté conectado. Verás dónde está y podrán entrar juntos a los juegos.</p>' + bt('pest', 'agrega', 'Agregar amigos', 'am-b1') + '</div>';
        const V = X.viejos().filter(n => !L.some(f => norm(f.n) === norm(n))); if (V.length) h += '<h3>De tu lista anterior</h3><p class="am-nota">Se guardaban solo por el nombre. Pídeles su código para verlos en línea e invitarlos.</p>' + lista(V.map(n => { const p = gente().find(x => norm(x.n) === norm(n)); return fila({ n, co: '#8fb7e6' }, 0, p ? 'Hay alguien con ese nombre en línea' : 'Sin confirmar', (p && !A.P[p.c] ? bt('agrega', p.c, 'Agregar', 'am-b1') : '') + '<button type="button" class="am-pt" data-a="viejo" data-c="' + esc(n) + '" aria-label="Quitar a ' + esc(n) + '">✕</button>'); }));
        return h;
    }
    function htmlGrupo() {
        const G = N && N.G, L = amigos().filter(f => f.s); if (!G) return '<div class="am-vacio"><b>Arma tu grupo</b><p>Invita a tus amigos en línea. Cuando abras un juego, entran todos contigo a la misma sala.</p></div>' + (N && N.I.size ? htmlInv() : '') + (L.length ? lista(L.map(f => fila(f, 1, esc(donde(f.s.w)), N.envie.has(f.c) ? '<span class="am-et">Invitado</span>' : bt('invita', f.c, 'Invitar', 'am-b1')))) : '<p class="am-nota">Ahora no hay amigos en línea.</p>');
        const d = N.dirijo, j = G.j && !G.j.fin ? G.j : null, gj = j && X.juego(j.id); let h = '';
        if (j && gj && !d) h += '<div class="am-ahora"><div><small>Tu grupo está en</small><b>' + esc(gj.n) + '</b></div>' + bt('sigue', '', 'Entrar', 'am-b1') + '</div>';
        h += '<h3>Tu grupo <span>' + G.M.length + ' de ' + R.MAX_GRUPO + '</span></h3>' + lista(G.M.map(m => { const yo = m.c === N.yo, s = yo ? null : N.esta(m.c); return fila(m, yo || s, (m.c === G.l ? '👑 Dirige · ' : '') + (yo ? 'Tú' : s ? esc(donde(s.w)) : 'Volviendo…'), d && !yo ? bt('pasa', m.c, 'Que dirija') + bt('saca', m.c, 'Sacar', 'am-b3') : ''); }));
        const F = L.filter(f => !G.M.some(m => m.c === f.c)); if (d && F.length && G.M.length < R.MAX_GRUPO) h += '<h3>Invitar</h3>' + lista(F.map(f => fila(f, 1, esc(donde(f.s.w)), N.envie.has(f.c) ? '<span class="am-et">Invitado</span>' : bt('invita', f.c, 'Invitar', 'am-b1'))));
        if (d && G.M.length > 1) { const J = X.juegos().map(g => ({ ...g, max: R.CON_SALA[g.id] || 0 })).sort((a, b) => !!b.max - !!a.max), t = g => '<button type="button" class="am-juego" data-a="juega" data-c="' + esc(g.id) + '"' + (g.max && G.M.length > g.max ? ' disabled' : '') + '>' + (g.img ? '<img src="' + esc(g.img) + '" alt="">' : '<i>' + esc(g.e) + '</i>') + '<b>' + esc(g.n) + '</b>' + (g.max && G.M.length > g.max ? '<small>Caben ' + g.max + '</small>' : '') + '</button>'; h += '<h3>Entrar juntos a la misma sala</h3><div class="am-juegos">' + J.filter(g => g.max).map(t).join('') + '</div><h3>Abrir a la vez, cada quien su partida</h3><div class="am-juegos">' + J.filter(g => !g.max).map(t).join('') + '</div>'; }
        else if (!d) h += '<p class="am-nota">Cuando quien dirige abra un juego, te llevamos con un aviso de 5 segundos. Puedes decir que no.</p>'; else h += '<p class="am-nota">Cuando alguien acepte, podrás elegir a qué juego entran.</p>';
        return h + '<div class="am-fin">' + bt('sal', '', seguro === 'sal' ? '¿Seguro? Salir' : G.M.length > 1 ? 'Salir del grupo' : 'Deshacer el grupo', 'am-b3') + '</div>';
    }
    const htmlInv = () => lista([...N.I].map(([c]) => fila(datos().L[c] || { n: '?' }, 1, 'Te invita a su grupo', bt('unir', c, 'Unirme', 'am-b1') + bt('nogra', c, 'No'))));
    function htmlMas() {
        const A = datos(), C = gente().filter(p => !A.L[p.c] && !A.E[p.c]).slice(0, 20), P = Object.keys(A.P), B = Object.keys(A.B); let h = '<h3>Conectados ahora</h3>' + (C.length ? '<p class="am-nota">Cualquiera puede ponerse el mismo nombre. Si conoces a la persona, compara el código.</p>' + lista(C.map(p => fila({ n: p.n, co: p.co || '#8fb7e6' }, 1, cod(p.c), A.P[p.c] ? '<span class="am-et">Enviada</span>' : bt('agrega', p.c, 'Agregar', 'am-b1')))) : '<p class="am-nota">Ahora no hay nadie más a quien agregar.</p>');
        if (P.length) h += '<h3>Solicitudes enviadas</h3>' + lista(P.map(c => fila(A.P[c], 0, cod(c), bt('cancela', c, 'Cancelar')))); if (B.length) h += '<h3>Bloqueados</h3>' + lista(B.map(c => fila({ n: A.B[c], co: '#777777' }, 0, cod(c), bt('libera', c, 'Desbloquear'))));
        return h + '<label class="am-op"><input type="checkbox" data-a="cerca"' + (A.cerca ? ' checked' : '') + '> Que otras personas conectadas puedan enviarme solicitudes sin tener mi código</label>';
    }
    const visto = {}; function pon(id, h) { if (visto[id] === h) return; visto[id] = h; const e = $(id), f = document.activeElement, k = f && e.contains(f) && f.dataset ? [f.dataset.a, f.dataset.c] : null; e.innerHTML = h; if (k && k[0]) { const b = [...e.querySelectorAll('[data-a]')].find(x => x.dataset.a === k[0] && x.dataset.c === k[1]); if (b) b.focus({ preventScroll: true }); } }
    let cita = 0; function pinta() { if (cita || !X) return; cita = 1; setTimeout(() => { cita = 0; pintaYa(); }, 30); }
    function pintaYa() {
        if (!$('am')) return; const A = datos(), nE = Object.keys(A.E).length + (N ? N.I.size : 0), nG = N && N.G ? N.G.M.length : 0;
        for (const b of document.querySelectorAll('.am-globo')) { b.hidden = !nE && !nG; b.textContent = nE || nG; b.classList.toggle('am-gr', !nE); b.title = nE ? nE + ' por responder' : 'En un grupo de ' + nG; } X.cambia(); if (!abierto()) return;
        const c = $('am-caja').querySelector('nav'), h = [['amigos', 'Amigos', nE], ['grupo', 'Grupo', nG], ['agrega', 'Agregar', 0]].map(([k, t, n]) => '<button type="button" role="tab" aria-selected="' + (pest === k) + '" data-a="pest" data-c="' + k + '">' + t + (n ? ' <span>' + n + '</span>' : '') + '</button>').join(''); if (visto.nav !== h) { visto.nav = h; c.innerHTML = h; }
        const av = dicho || aviso0() || (!listo() ? 'Conectando…' : ''); $('am-dicho').textContent = av; $('am-dicho').hidden = !av; $('am-cuerpo').hidden = pest === 'agrega'; $('am-agrega').hidden = pest !== 'agrega';
        if (pest === 'agrega') { pon('am-mio', A.c ? '<code class="am-gran">' + R.bonito(A.c) + '</code><div class="am-dos">' + bt('copia', '', 'Copiar código') + bt('enlace', '', 'Copiar enlace') + '</div>' + (X.invitado() ? '<p class="am-nota">Estás como invitado: este código y tus amigos se pierden al salir. Con una cuenta se quedan contigo.</p>' : '') : '<p class="am-nota">Creando tu código…</p>'); pon('am-mas', htmlMas()); }
        else pon('am-cuerpo', pest === 'grupo' ? htmlGrupo() : htmlAmigos());
    }
    return {
        prepara, entra, carga, reinicia, datos, une: R.une, abre, cierra, porNombre, juega, direccion, dirige, salio, amigos, donde: s => donde(s.w), CON_SALA: R.CON_SALA,
        llega: (t, p) => N ? N.llega(t, p) : t.startsWith(R.BASE), conectado: () => { if (N) N.conectado(); }, pulso: () => { if (N) N.pulso(); },
        /** El código que se muestra a los demás conectados, si la persona lo permite. */
        visible: () => listo() && N.A.cerca ? N.A.c : '', grupo: () => N && N.G ? N.G.M.length : 0, get N() { return N; }
    };
})();
