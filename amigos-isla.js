/* YEFREE · une amigos.js con la isla (index.html). Va después del código principal porque usa sus funciones. */
(() => {
    const V = () => cust.friends || [], cuantos = () => { const L = Object.values(Amigos.datos().L).map(f => cust.norm(f.n)); return L.length + V().filter(n => !L.includes(cust.norm(n))).length; };
    const premia = () => { const n = cuantos(); if (n >= 3) cust.award('amigo'); if (n >= 10) cust.award('mejorAmigo'); };
    cust.amigosN = cuantos;
    const vaIsla = w => () => { document.getElementById('main-home-menu').classList.add('hidden'); if (w.c) teleportToIgloo(w.c); else if (ROOM_NAMES[w.r]) switchRoom(w.r); };
    const partes = n => { const m = /^(\S+)\s+(.+)$/.exec(n); return m && !/\w/.test(m[1]) ? { e: m[1], n: m[2] } : { e: '🎮', n }; };
    const juegos = () => M3D_BUILTIN.map(b => b[0]).concat(((G.cfg || {}).games3d || []).map(g => 'c_' + String(g.id).replace(/[^\w-]/g, ''))).filter(id => id !== 'caos').map(id => ({ id, ...partes(m3dName(id)) })).filter(g => g.n);
    Amigos.prepara({
        tema: 'isla', hay: () => !!currentUserKey, red: () => mqttClient, guarda: () => saveUserData(), yo: () => ({ n: player.name, co: player.color }), donde: () => ({ l: 'isla', r: currentRoom, c: currentTab === 'casa' ? currentIglooHost : '' }), filtra: filterText,
        cerca: () => Object.values(remotePlayers).map(p => ({ c: p.ac, n: String(p.name || '').slice(0, 24), co: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '' })), juegos, juego: id => juegos().find(g => g.id === id), abre: j => goMundo3D(j.id, 0, j.seed),
        ocupado: () => ['mg-modal', 'mg-play'].every(i => !document.getElementById(i).classList.contains('hidden')) || fcTutorialStep > 0 || !document.getElementById('pesca').classList.contains('hidden') || !!Misiones.abierto() || !!Misiones.caza(), ir: w => w.l === 'isla' && !(w.c ? currentTab === 'casa' && cust.norm(w.c) === cust.norm(currentIglooHost) : currentTab === 'mundo' && w.r === currentRoom) ? vaIsla(w) : null,
        invitado: () => !/^yefree_account_/.test(currentUserKey || ''), total: premia, viejos: V, quitaViejo: n => { cust.friends = V().filter(x => x !== n); saveUserData(); }, cambia() { }
    });
    cust.addFriend = n => { n = String(n || '').trim(); if (n) Amigos.porNombre(n); else Amigos.abre('agrega'); };
    const red = initMQTTNetwork; initMQTTNetwork = function () { const r = red.apply(this, arguments); mqttClient.on('connect', () => Amigos.conectado()); mqttClient.on('message', (t, p) => Amigos.llega(t, p)); Amigos.entra(); return r; };
    const cambia = switchTab; switchTab = function () { const r = cambia.apply(this, arguments); Amigos.pulso(); return r; };
})();
