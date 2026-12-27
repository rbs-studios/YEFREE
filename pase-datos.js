// Pase de temporada: cuentas puras (temporadas, niveles, puntos y lista de premios). Lo usan index.html y mundo3d.html.
//
// Guardado (campo "pase" de la cuenta): { t: temporada, xp: puntos, d: día, h: puntos de hoy, j: [juegos de hoy], es: estela puesta, pend: [{ t, xp }] }
//   pend = temporadas ya cerradas; pase.js entrega lo que quedó sin cobrar y las quita.
// Un premio está cobrado si cust.tx tiene su clave (ver clave()). Así, al unir dos guardados, nunca se cobra dos veces.
//
// TEMPORADA NUEVA: son trimestres (T1 = hasta marzo de 2027, T2 = abril a junio de 2027…) y cambian solas.
// Una temporada que no esté en TEMAS usa PREMIOS_BASE (monedas y muebles sorpresa). Para darle premios propios, añade su número a TEMAS.
const PaseDatos = (function () {
    const NIVELES = 30, TOPE_DIA = 900, BONO = 30, JUEGOS_BONO = 5;
    const costo = n => 100 + 22 * (n - 1); // puntos para pasar del nivel n-1 al n
    const hasta = n => 100 * n + 11 * n * (n - 1), TOTAL = hasta(NIVELES); // puntos totales para llegar al nivel n
    const nivel = xp => { let n = 0; while (n < NIVELES && xp >= hasta(n + 1)) n++; return n; };

    const mon = n => ({ k: 'monedas', n }), sor = (a, b) => ({ k: 'sorpresa', a, b }), hat = id => ({ k: 'hat', id }), mue = id => ({ k: 'mueble', id });
    const TEMAS = {
        1: {
            nombre: 'Aurora', premios: [
                mon(30), sor(10, 60), hat('antena'), mon(40), mue('farol_aurora'), mon(40), sor(10, 60), hat('orejeras'), mon(50), { k: 'pared', id: 'aurora' },
                mon(50), mue('oso_polar'), sor(40, 120), mon(60), { k: 'estela', id: 'aurora' }, mon(60), mue('mini_iglu'), sor(40, 120), mon(70), { k: 'suelo', id: 'lago' },
                mon(70), hat('casco'), sor(60, 200), mon(80), mue('proyector'), mon(80), sor(60, 200), mue('trono_hielo'), mon(100), { k: 'hat', id: 'corona_hielo', insignia: 'aurora' }
            ]
        }
    };
    const PREMIOS_BASE = Array.from({ length: NIVELES }, (_, i) => { const n = i + 1; return n % 10 === 0 ? mon(100) : n % 3 === 0 ? sor(20 + n * 2, 60 + n * 5) : mon(20 + Math.floor(n / 5) * 10); });
    const premios = t => TEMAS[t] ? TEMAS[t].premios : PREMIOS_BASE;
    const nombre = t => TEMAS[t] ? 'Pase ' + TEMAS[t].nombre : 'Pase de temporada';
    const clave = (t, n) => 'p:' + t + ':' + n;

    const temporada = f => Math.max(1, (f.getFullYear() - 2027) * 4 + Math.floor(f.getMonth() / 3) + 1);
    const cierra = t => new Date(2027, t * 3, 1); // primer instante de la temporada siguiente, en hora local
    const dia = f => f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0');
    const ent = (v, max) => { v = Math.floor(Number(v)); return v > 0 ? Math.min(v, max) : 0; };

    // Lee lo guardado (o nada) y lo pone al día: temporada nueva, día nuevo
    function lee(p, f) {
        f = f || new Date(); p = p && typeof p === 'object' && !Array.isArray(p) ? p : {}; const hoy = temporada(f), t = ent(p.t, 9999) || hoy;
        const e = { t, xp: ent(p.xp, TOTAL), d: dia(f), h: 0, j: [], es: p.es ? 1 : 0, pend: (Array.isArray(p.pend) ? p.pend : []).filter(x => x && ent(x.t, 9999) && ent(x.xp, TOTAL)).slice(-8).map(x => ({ t: ent(x.t, 9999), xp: ent(x.xp, TOTAL) })) };
        if (p.d === e.d) { e.h = ent(p.h, TOPE_DIA); e.j = (Array.isArray(p.j) ? p.j : []).filter(x => typeof x === 'string').slice(0, 40); }
        if (hoy > t) { if (nivel(e.xp)) e.pend.push({ t, xp: e.xp }); e.t = hoy; e.xp = 0; } // si el reloj va atrasado, se queda en la temporada más nueva
        return e;
    }
    // Suma puntos. juego (opcional) da el bono de "juego distinto de hoy". Cambia e y devuelve lo que de verdad se sumó.
    function suma(e, n, juego) {
        n = ent(n, 200); if (!n) return { gan: 0, bono: 0, sube: 0 }; const antes = nivel(e.xp); let bono = 0;
        if (juego && e.j.length < JUEGOS_BONO && !e.j.includes(juego)) { e.j.push(juego); bono = BONO; }
        const gan = Math.min(n + bono, TOPE_DIA - e.h, TOTAL - e.xp); e.h += gan; e.xp += gan; const ahora = nivel(e.xp);
        return { gan, bono, sube: ahora > antes ? ahora : 0 };
    }
    // Une el pase de dos guardados: se queda con lo mejor de cada uno, sin sumar puntos dos veces
    function une(a, b, f) {
        if (!a || !b) return a || b; a = lee(a, f); b = lee(b, f); const [m, o] = a.t >= b.t ? [a, b] : [b, a], pend = {};
        a.pend.concat(b.pend, a.t !== b.t ? [{ t: o.t, xp: o.xp }] : []).forEach(x => { pend[x.t] = Math.max(pend[x.t] || 0, x.xp); });
        return { t: m.t, xp: a.t === b.t ? Math.max(a.xp, b.xp) : m.xp, d: m.d, h: Math.max(a.h, b.h), j: Array.from(new Set(a.j.concat(b.j))), es: a.es || b.es ? 1 : 0, pend: Object.keys(pend).filter(t => pend[t]).map(t => ({ t: Number(t), xp: pend[t] })) };
    }
    return { NIVELES, TOPE_DIA, BONO, JUEGOS_BONO, TOTAL, costo, hasta, nivel, premios, nombre, clave, temporada, cierra, lee, suma, une };
})();
