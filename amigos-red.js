/* YEFREE · amigos y grupos: identidad, mensajes cifrados y estado. No toca la pantalla (eso es amigos.js).
   El servidor MQTT es público y cualquiera puede escribir con cualquier nombre. Por eso aquí nadie se reconoce por el nombre:
   · Cada cuenta tiene un par de llaves (ECDH P-256). El código de amigo son 12 letras sacadas de la llave pública.
   · Entre dos personas la llave de cifrado sale de sus dos pares: solo ellas pueden escribir o leer (AES-GCM autentica).
   · Cada mensaje nombra la sesión de quien lo recibe y lleva un número que solo sube: uno viejo grabado no sirve.
   Las amistades se guardan con la cuenta (campo "am" del guardado). El grupo vive en la pestaña (sessionStorage). */
const AmigosRed = (() => {
    'use strict';
    const BASE = 'yefree/amigos/v1/', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAX_AMIGOS = 60, MAX_GRUPO = 8, VIVE = 90000, PIERDE = 100000;
    // juegos con salas y cuántas personas caben. Los demás se abren a la vez, pero cada quien juega su partida.
    const CON_SALA = { kart: 8, torre: 12, escondite: 12, impostor: 8, golazo: 14, rivals: 12, party: 4 };
    const enc = new TextEncoder(), dec = new TextDecoder(), CURVA = { name: 'ECDH', namedCurve: 'P-256' };
    const codOk = c => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{12}$/.test(c), idOk = s => typeof s === 'string' && /^[A-Za-z0-9]{6,16}$/.test(s);
    const limpiaCod = t => { const m = /[?&]amigo=([A-Za-z0-9-]+)/.exec(String(t || '')); return String(m ? m[1] : t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); };
    const bonito = c => String(c || '').replace(/(.{4})(?=.)/g, '$1-');
    const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
    const azar = (n, abc = ABC) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
    const b64 = u => { let s = ''; for (const x of new Uint8Array(u)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    const de64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    const color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffcc00', obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, num = v => Number.isFinite(+v) ? +v : 0;
    const disponible = () => !!(globalThis.crypto && crypto.subtle);
    async function codigoDe(raw) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', raw)).slice(0, 12), b => ABC[b & 31]).join(''); }

    // ---------- lo que se guarda con la cuenta ----------
    // k llave, c código, t cuándo se creó · L amigos, P pedidos, E solicitudes recibidas, B bloqueados, Q borrados, N rechazados sin avisar
    const vacio = () => ({ k: null, c: '', t: 0, L: {}, P: {}, E: {}, B: {}, Q: {}, N: {}, cerca: 1 });
    /** Deja un guardado (puede venir de otra versión, de una copia o de la nube) en forma segura. */
    function limpia(d) {
        const r = vacio(), k = obj(obj(d).k); d = obj(d);
        if (k.kty === 'EC' && k.crv === 'P-256' && [k.x, k.y, k.d].every(v => typeof v === 'string' && v.length < 60) && codOk(d.c)) { r.k = { kty: 'EC', crv: 'P-256', x: k.x, y: k.y, d: k.d }; r.c = d.c; r.t = num(d.t); }
        const pasa = (de, a, max, f) => { for (const c of Object.keys(obj(de)).filter(codOk).slice(-max)) if (c !== r.c) { const v = f(de[c]); if (v) a[c] = v; } };
        const ficha = v => { v = obj(v); return { n: txt(v.n, 24) || 'Alguien', p: typeof v.p === 'string' && /^[\w-]{87}$/.test(v.p) ? v.p : '', co: color(v.co), t: num(v.t) }; };
        pasa(d.L, r.L, MAX_AMIGOS, v => { const f = ficha(v); return f.p ? f : null; }); pasa(d.P, r.P, 30, ficha); pasa(d.E, r.E, 30, v => { const f = ficha(v); return f.p ? f : null; });
        pasa(d.B, r.B, 200, v => txt(v, 24) || 'Alguien'); pasa(d.Q, r.Q, 80, num); pasa(d.N, r.N, 80, num); r.cerca = d.cerca === 0 ? 0 : 1; return r;
    }
    /** Une lo guardado en dos dispositivos. forzado: b es una copia importada a mano sobre a. */
    function une(a, b, forzado) {
        a = limpia(a); b = limpia(b); if (!a.k) return b; if (!b.k) return a; const n = x => Object.keys(x.L).length;
        // manda la identidad más antigua; al importar, la de aquí, salvo que esté recién hecha y la copia ya tenga amigos
        const m = forzado ? (!n(a) && n(b) ? b : a) : (a.t || 9e15) <= (b.t || 9e15) ? a : b, o = m === a ? b : a, r = limpia(m), misma = a.c === b.c;
        for (const c in o.Q) r.Q[c] = Math.max(r.Q[c] || 0, o.Q[c]); for (const k of ['B', 'N']) for (const c in o[k]) if (!r[k][c]) r[k][c] = o[k][c];
        if (misma) { for (const c in o.L) if (!r.L[c] || r.L[c].t < o.L[c].t) r.L[c] = o.L[c]; }
        else for (const c in o.L) if (!r.L[c] && c !== r.c) r.P[c] = o.L[c]; // esa amistad se hizo con la otra llave: hay que volver a pedirla
        for (const k of misma ? ['P', 'E'] : ['P']) for (const c in o[k]) if (!r[k][c] && c !== r.c) r[k][c] = o[k][c];
        for (const c in r.L) if (r.B[c] || r.Q[c] >= r.L[c].t) delete r.L[c]; for (const k of ['P', 'E']) for (const c in r[k]) if (r.L[c] || r.B[c] || r.Q[c] >= r[k][c].t) delete r[k][c];
        return limpia(r);
    }

    // ---------- el corazón ----------
    /** X: { manda(tema, texto) → promesa, escucha(tema), deja(tema), guarda(datos), yo() → {n, co}, donde() → {l, r, c, g}, filtra(t),
             lee(), escribe(v) (el grupo de esta pestaña), cambia(), avisa(tipo, datos) } */
    class Nucleo {
        constructor(X) { this.X = X; this.A = vacio(); this.V = new Map(); this.llaves = new Map(); this.G = null; this.I = new Map(); this.envie = new Map(); this.va = false; this.cola = Promise.resolve(); this.entrada = Promise.resolve(); this.enCola = 0; this.cupo = new Map(); this.nuevos = []; this.adios = new Map(); this.sesE = new Map(); this.pidio = new Map(); this.dijoNo = {}; this.visto = {}; this.espG = null; this.ultE = ''; this.gen = 0; }
        get yo() { return this.A.c; }
        guarda() { this.X.guarda(this.A); this.X.cambia(); }
        /** Prende la conexión con lo guardado (o con una identidad nueva). */
        async enciende(A) {
            this.apaga(); const gen = ++this.gen; A = limpia(A); let par = null, pub = '';
            if (A.k) try { const raw = new Uint8Array(65); raw[0] = 4; raw.set(de64(A.k.x), 1); raw.set(de64(A.k.y), 33); if (await codigoDe(raw) !== A.c) throw 0; par = await crypto.subtle.importKey('jwk', A.k, CURVA, false, ['deriveBits']); pub = b64(raw); } catch (e) { A.k = null; }
            if (!A.k) { // cuenta nueva: se crea su llave
                const k = await crypto.subtle.generateKey(CURVA, true, ['deriveBits']), raw = await crypto.subtle.exportKey('raw', k.publicKey), j = await crypto.subtle.exportKey('jwk', k.privateKey);
                A.k = { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d }; A.c = await codigoDe(raw); A.t = Date.now(); par = k.privateKey; pub = b64(raw);
            }
            if (gen !== this.gen) return false;
            this.A = A; this.priv = par; this.pub = pub; this.s = azar(10); this.q = 0; this.va = true; this.regreso = this.tTic = Date.now(); this.tHola = this.tEstoy = 0; this.buzon = BASE + A.c;
            const g = this.X.lee() || {}; this.tab = idOk(g.tab) ? g.tab : azar(8); this.G = g.de === A.c ? this.grupoOk(g.G) : null; if (this.G) { this.G.v = num(g.G.v); for (const m of this.G.M) this.visto[m.c] = Date.now(); } this.recuerda();
            this.X.escucha(this.buzon); this.guarda(); this.reloj = setInterval(() => this.tic(), 5000); this.tic(); return true;
        }
        apaga() { this.gen++; if (this.va) { this.despide(); this.X.deja(this.buzon); } this.va = false; clearInterval(this.reloj); clearTimeout(this.tPulso); for (const m of [this.V, this.llaves, this.I, this.envie, this.adios, this.sesE, this.pidio]) m.clear(); this.G = null; this.espG = null; this.dijoNo = {}; this.visto = {}; this.ultE = ''; this.cola = Promise.resolve(); }
        /** Al (re)conectar: todos se vuelven a saludar. */
        conectado() { if (!this.va) return; this.X.escucha(this.buzon); this.tHola = this.tEstoy = 0; this.pidio.clear(); this.tic(); }
        recuerda() { this.X.escribe({ de: this.yo, tab: this.tab, G: this.G }); }

        // ---------- cifrado ----------
        async llave(c, p) {
            const v = this.llaves.get(c); if (v) return v; const raw = de64(p); if (raw.length !== 65 || await codigoDe(raw) !== c) throw new Error('la llave no es de ese código');
            const otra = await crypto.subtle.importKey('raw', raw, CURVA, false, []), bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: otra }, this.priv, 256), hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
            const k = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('yefree-amigos-v1'), info: enc.encode([c, this.yo].sort().join('·')) }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            if (this.llaves.size > 200) this.llaves.clear(); this.llaves.set(c, k); return k;
        }
        async sobre(c, p, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(this.yo + '>' + c) }, await this.llave(c, p), enc.encode(JSON.stringify(o))); return JSON.stringify({ v: 1, de: this.yo, pk: this.pub, iv: b64(iv), d: b64(d) }); }
        /** La llave pública de alguien, si ya la conocemos. */
        pubDe(c) { const A = this.A, m = this.G && this.G.M.find(x => x.c === c); return A.L[c]?.p || A.E[c]?.p || A.P[c]?.p || m?.p || ''; }
        /** Manda un mensaje cifrado a una persona. ps: a qué sesiones suyas va dirigido (si no, a todas las que estén vivas). */
        di(c, o, ps, p) {
            const gen = this.gen; p = p || this.pubDe(c); if (!p || !this.va) return Promise.resolve(false); ps = ps || this.sesiones(c).map(x => x.s); if (!ps.length && o.t !== 'hola') return Promise.resolve(false);
            o = JSON.parse(JSON.stringify(o)); // la foto es de ahora, aunque se cifre un instante después
            const tarea = this.cola.then(async () => { if (gen !== this.gen) return false; const s = await this.sobre(c, p, { ...o, s: this.s, q: ++this.q, ps: ps.slice(0, 6) }); return gen === this.gen ? this.X.manda(BASE + c, s) : false; }).catch(e => { console.warn('amigos: no se pudo enviar', e && e.message); return false; });
            this.cola = tarea.then(() => { }); return tarea;
        }
        claro(c, t) { this.X.manda(BASE + c, JSON.stringify({ v: 1, de: this.yo, pk: this.pub, t, s: this.s })); }

        // ---------- quién está ----------
        sesiones(c) { const V = this.V.get(c), t = Date.now(); return V ? [...V.values()].filter(x => t - x.v < VIVE).sort((a, b) => b.v - a.v) : []; }
        /** Dónde está alguien, o null si no está conectado. */
        esta(c) { const L = this.sesiones(c); return L.find(x => x.gr && this.G && x.gr === this.G.g) || L[0] || null; }
        contactos() { const S = new Set(Object.keys(this.A.L)); if (this.G) for (const m of this.G.M) if (m.c !== this.yo) S.add(m.c); return [...S].filter(c => !this.A.B[c]); }
        lugar(w) { w = obj(w); return { l: w.l === '3d' ? '3d' : 'isla', r: txt(w.r, 24), c: txt(w.c, 24), g: txt(w.g, 40) }; }
        estado() { const y = this.X.yo(); return { n: txt(y.n, 24), co: color(y.co), w: this.lugar(this.X.donde()), tab: this.tab, gr: this.G ? this.G.g : '' }; }
        nombre(n) { return txt(this.X.filtra(txt(n, 24)), 24) || 'Alguien'; }
        anota(c, o) {
            const e = obj(o.e); let V = this.V.get(c); if (!V) this.V.set(c, V = new Map()); const tab = idOk(e.tab) ? e.tab : o.s, nueva = !V.has(o.s);
            for (const [s, x] of V) if (s !== o.s && x.tab === tab) V.delete(s); // la misma pestaña cambió de página
            if (nueva && V.size >= 6) V.delete([...V.values()].sort((a, b) => a.v - b.v)[0].s);
            const x = { s: o.s, q: o.q, v: Date.now(), tab, n: this.nombre(e.n), co: color(e.co), gr: idOk(e.gr) ? e.gr : '', w: this.lugar(e.w) }; V.set(o.s, x);
            const f = this.A.L[c]; if (f && (f.n !== x.n || f.co !== x.co)) { f.n = x.n; f.co = x.co; this.guarda(); }
            const m = this.G && this.G.M.find(q => q.c === c); if (m) { m.n = x.n; m.co = x.co; if (x.gr === this.G.g) this.visto[c] = Date.now(); }
            this.X.cambia(); return nueva;
        }
        /** Avisa enseguida de un cambio de lugar, nombre o grupo. */
        pulso() { if (!this.va) return; clearTimeout(this.tPulso); this.tPulso = setTimeout(() => { if (JSON.stringify(this.estado()) !== this.ultE) this.saluda(); }, 700); }
        saluda() { this.tEstoy = Date.now(); const e = this.estado(); this.ultE = JSON.stringify(e); for (const c of this.contactos()) if (this.sesiones(c).length) { this.di(c, { t: 'estoy', e }); this.preparaAdios(c); } }
        // el "adiós" se cifra por adelantado: al cerrar la página ya no da tiempo
        async preparaAdios(c) { const gen = this.gen, ps = this.sesiones(c).map(x => x.s); try { const s = await this.sobre(c, this.pubDe(c), { t: 'adios', s: this.s, q: 1e12, ps }); if (gen === this.gen) this.adios.set(c, s); } catch (e) { } }
        despide() { for (const [c, s] of this.adios) try { this.X.manda(BASE + c, s); } catch (e) { } this.adios.clear(); }

        tic() {
            if (!this.va) return; const t = Date.now(); if (t - this.tTic > 60000) this.regreso = t; this.tTic = t;
            for (const [c, V] of this.V) { for (const [s, x] of V) if (t - x.v > VIVE) V.delete(s); if (!V.size) this.V.delete(c); }
            if (JSON.stringify(this.estado()) !== this.ultE || t - this.tEstoy > 25000) this.saluda();
            if (t - this.tHola > 60000) { this.tHola = t; const e = this.estado(); for (const c of this.contactos()) if (!this.sesiones(c).length) this.di(c, { t: 'hola', e }); for (const c in this.A.P) if (!this.pidio.has(c) || t - this.pidio.get(c) > 180000) this.claro(c, 'q'); }
            else for (const c in this.A.P) if (!this.pidio.has(c) && t - this.A.P[c].t < 60000) this.claro(c, 'q'); // recién pedida: puede que la otra persona esté terminando de conectarse
            for (const [c, i] of this.I) if (t - i.t > 120000) this.I.delete(c); for (const [c, x] of this.envie) if (t - x > 120000) this.envie.delete(c);
            this.cuidaGrupo(t); this.X.cambia();
        }

        // ---------- lo que llega ----------
        /** Devuelve true si el mensaje era de aquí. Los mensajes se atienden de uno en uno y en orden. */
        llega(tema, datos) {
            if (typeof tema !== 'string' || !tema.startsWith(BASE)) return false; if (!this.va || tema !== this.buzon || datos.length > 7000 || this.enCola > 60) return true; const gen = this.gen;
            this.enCola++; this.entrada = this.entrada.then(() => gen === this.gen ? this.abre(typeof datos === 'string' ? datos : dec.decode(datos)) : 0).catch(() => { }).finally(() => { this.enCola--; }); return true;
        }
        async abre(texto) {
            const m = JSON.parse(texto), de = m && m.de, t = Date.now(), gen = this.gen; if (!m || m.v !== 1 || !codOk(de) || de === this.yo || this.A.B[de] || typeof m.pk !== 'string' || m.pk.length !== 87) return;
            // cupo por persona, y cupo aparte para desconocidos: nadie puede tener ocupado al navegador
            const conocido = !!this.pubDe(de) || !!this.A.P[de], u = this.cupo.get(de); if (!u || t - u.t > 10000) { if (this.cupo.size > 300) this.cupo.clear(); this.cupo.set(de, { t, n: 1 }); } else if (++u.n > 40) return;
            if (!conocido) { this.nuevos = this.nuevos.filter(x => t - x < 60000); if (this.nuevos.length >= 60) return; this.nuevos.push(t); }
            const k = await this.llave(de, m.pk); if (gen !== this.gen) return;
            if (m.t) { if (!idOk(m.s)) return; if (m.t === 'q') this.claro(de, 'y'); else if (m.t === 'y' && this.A.P[de]) { this.A.P[de].p = m.pk; this.pidio.set(de, t); this.di(de, { t: 'pide', e: this.estado() }, [m.s], m.pk); } return; }
            const o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(m.iv), additionalData: enc.encode(de + '>' + this.yo) }, k, de64(m.d))));
            if (gen !== this.gen || !o || !idOk(o.s) || !Number.isFinite(o.q)) return; const mio = Array.isArray(o.ps) && o.ps.includes(this.s), antes = this.V.get(de)?.get(o.s);
            if (o.t === 'hola') { // único mensaje que no nombra mi sesión: solo sirve para contestar
                if (this.contactos().includes(de)) this.di(de, { t: 'estoy', e: this.estado(), r: 1 }, [o.s], m.pk); if (this.A.Q[de] && !this.A.L[de] && !this.A.P[de]) this.di(de, { t: 'borra' }, [o.s], m.pk); return;
            }
            if (!mio || antes && o.q <= antes.q) return; if (antes) antes.q = o.q; this.atiende(de, o, m.pk, t);
        }
        atiende(de, o, pk, t) {
            const A = this.A, amigo = !!A.L[de];
            switch (o.t) {
                case 'estoy': { if (!this.contactos().includes(de)) return; const nueva = this.anota(de, o); if (o.r) this.di(de, { t: 'estoy', e: this.estado() }, [o.s], pk); if (nueva) { this.preparaAdios(de); if (this.dirijo && this.G.M.some(m => m.c === de)) this.difunde([de]); } return; }
                case 'adios': { const V = this.V.get(de); if (V) V.delete(o.s); this.X.cambia(); return; }
                case 'pide': {
                    const e = obj(o.e), f = { n: this.nombre(e.n), co: color(e.co), p: pk, t };
                    if (amigo) { this.di(de, { t: 'acepta', e: this.estado() }, [o.s], pk); return; } if (A.N[de]) { delete A.N[de]; this.di(de, { t: 'borra' }, [o.s], pk); this.guarda(); return; }
                    if (A.P[de]) { if (this.hazAmigo(de, f)) this.di(de, { t: 'acepta', e: this.estado() }, [o.s], pk); return; }
                    if (Object.keys(A.E).length >= 30 && !A.E[de]) return; const nueva = !A.E[de]; A.E[de] = f; this.sesE.set(de, o.s); this.guarda(); if (nueva) this.X.avisa('pide', { c: de, n: f.n }); return;
                }
                case 'acepta': { if (!A.P[de]) return; const e = obj(o.e); this.hazAmigo(de, { n: this.nombre(e.n), co: color(e.co), p: pk, t }); return; }
                case 'borra': { if (!amigo && !A.P[de]) return; delete A.L[de]; delete A.P[de]; if (!(this.G && this.G.M.some(m => m.c === de))) this.V.delete(de); this.guarda(); return; }
                case 'inv': {
                    if (!amigo || !idOk(o.g) || this.G && this.G.g === o.g) return; const x = this.I.get(de); if (x && t - x.t < 15000 || t - (this.dijoNo[de] || 0) < 45000) return;
                    this.I.set(de, { g: o.g, t, k: Math.max(1, Math.min(MAX_GRUPO, num(o.k) | 0)) }); this.X.avisa('inv', { c: de, n: A.L[de].n }); this.X.cambia(); return;
                }
                case 'si': {
                    if (!this.dirijo || o.g !== this.G.g || !this.envie.has(de) || !amigo) return; this.envie.delete(de); if (this.G.M.some(m => m.c === de)) { this.difunde([de]); return; } if (this.G.M.length >= MAX_GRUPO) { this.di(de, { t: 'lleno', g: o.g }); return; }
                    this.G.M.push({ c: de, p: pk, n: A.L[de].n, co: A.L[de].co }); this.visto[de] = t; this.sube(); this.X.avisa('entra', { n: A.L[de].n }); return;
                }
                case 'no': { if (amigo && this.envie.delete(de)) { this.X.avisa('no', { n: A.L[de].n }); this.X.cambia(); } return; }
                case 'lleno': { if (this.espG && this.espG.c === de) { this.espG = null; this.X.avisa('lleno', {}); this.X.cambia(); } return; }
                case 'sale': { if (this.dirijo && o.g === this.G.g) this.saca(de); return; }
                case 'gr': this.llegaGrupo(de, o, t, pk);
            }
        }

        // ---------- amigos ----------
        /** ¿Ya tengo a otra persona con ese nombre? Sirve para avisar de imitaciones. */
        mismoNombre(c, n) { const k = String(n).toLowerCase(); return Object.keys(this.A.L).some(x => x !== c && this.A.L[x].n.toLowerCase() === k); }
        hazAmigo(c, f) { const A = this.A; if (Object.keys(A.L).length >= MAX_AMIGOS) { this.X.avisa('muchos', {}); return false; } for (const k of ['P', 'E', 'Q', 'N']) delete A[k][c]; A.L[c] = { n: f.n, co: f.co, p: f.p, t: Date.now() }; this.guarda(); this.X.avisa('amigo', { c, n: f.n }); this.di(c, { t: 'hola', e: this.estado() }); return true; }
        /** Pide amistad con un código. Devuelve '' o por qué no se pudo. */
        pide(c, n) {
            const A = this.A; if (!this.va) return 'Todavía no hay conexión. Prueba en unos segundos.'; if (!codOk(c)) return 'El código tiene 12 letras y números, como ABCD-EFGH-JK23.'; if (c === this.yo) return 'Ese es tu propio código.'; if (A.L[c]) return A.L[c].n + ' ya está en tu lista de amigos.';
            if (A.B[c]) return 'Bloqueaste a esa persona. Desbloquéala primero.'; if (A.E[c]) { this.acepta(c); return ''; } if (Object.keys(A.L).length >= MAX_AMIGOS) return 'Tu lista está llena (' + MAX_AMIGOS + ' amigos).'; if (!A.P[c] && Object.keys(A.P).length >= 30) return 'Tienes demasiadas solicitudes sin responder. Cancela alguna.';
            A.P[c] = { n: txt(n, 24) || 'Código ' + bonito(c), p: '', co: '#8fb7e6', t: Date.now() }; delete A.Q[c]; delete A.N[c]; this.guarda(); this.claro(c, 'q'); return '';
        }
        cancela(c) { delete this.A.P[c]; this.guarda(); }
        acepta(c) { const f = this.A.E[c], s = this.sesE.get(c); if (f && this.hazAmigo(c, f) && s) this.di(c, { t: 'acepta', e: this.estado() }, [s], f.p); }
        rechaza(c) { const f = this.A.E[c], s = this.sesE.get(c); if (!f) return; delete this.A.E[c]; if (s) this.di(c, { t: 'borra' }, [s], f.p); this.A.N[c] = Date.now(); this.guarda(); }
        quita(c) { const f = this.A.L[c]; if (!f) return; this.di(c, { t: 'borra' }, null, f.p); delete this.A.L[c]; this.A.Q[c] = Date.now(); this.I.delete(c); this.envie.delete(c); this.guarda(); }
        bloquea(c) { const A = this.A, f = A.L[c] || A.E[c]; if (!f) return; if (this.G && this.G.M.some(m => m.c === c)) { if (this.dirijo) this.expulsa(c); else this.sal(); } this.quita(c); delete A.E[c]; delete A.P[c]; A.B[c] = f.n; this.V.delete(c); this.guarda(); }
        desbloquea(c) { delete this.A.B[c]; this.guarda(); }

        // ---------- grupos ----------
        get dirijo() { return !!this.G && this.G.l === this.yo; }
        /** Un grupo que llegó por la red o de sessionStorage, comprobado campo por campo. */
        grupoOk(g) {
            g = obj(g); if (!idOk(g.g) || !codOk(g.l) || !Array.isArray(g.M)) return null; const M = [], ya = new Set();
            for (const m of g.M.slice(0, MAX_GRUPO)) if (m && codOk(m.c) && !ya.has(m.c) && typeof m.p === 'string' && /^[\w-]{87}$/.test(m.p)) { ya.add(m.c); M.push({ c: m.c, p: m.p, n: this.nombre(m.n), co: color(m.co) }); }
            if (!ya.has(g.l)) return null; const j = obj(g.j), k = num(j.k) | 0, ok = k > 0 && typeof j.id === 'string' && /^[\w-]{1,40}$/.test(j.id) && /^[A-HJ-NP-Z2-9]{5}$/.test(j.sala);
            return { g: g.g, l: g.l, ep: num(g.ep) | 0, v: 0, M, j: ok ? { k, id: j.id, sala: j.sala, seed: Math.max(1, Math.min(999999, num(j.seed) | 0)), fin: j.fin ? 1 : 0, t: num(j.t) } : null };
        }
        /** Invita a un amigo (y arma el grupo si no hay). Devuelve '' o por qué no se pudo. */
        invita(c) {
            if (!this.A.L[c]) return 'Solo puedes invitar a tus amigos.'; if (this.G && !this.dirijo) return 'Solo quien dirige el grupo puede invitar.'; if (!this.sesiones(c).length) return this.A.L[c].n + ' no está en línea.';
            if (!this.G) { const y = this.X.yo(); this.visto = {}; this.G = { g: azar(10), l: this.yo, ep: 1, v: 0, M: [{ c: this.yo, p: this.pub, n: txt(y.n, 24) || 'Alguien', co: color(y.co) }], j: null }; this.recuerda(); this.pulso(); }
            if (this.G.M.some(m => m.c === c)) return this.A.L[c].n + ' ya está en tu grupo.'; if (this.G.M.length >= MAX_GRUPO) return 'El grupo está lleno (' + MAX_GRUPO + ' personas).';
            this.envie.set(c, Date.now()); this.di(c, { t: 'inv', g: this.G.g, k: this.G.M.length }); this.X.cambia(); return '';
        }
        aceptaGrupo(c) { const i = this.I.get(c); if (!i) return; this.I.delete(c); if (this.G) this.sal(); this.espG = { g: i.g, c, t: Date.now() }; this.di(c, { t: 'si', g: i.g }); this.X.cambia(); }
        noGracias(c) { const i = this.I.get(c); if (!i) return; this.I.delete(c); this.dijoNo[c] = Date.now(); this.di(c, { t: 'no', g: i.g }); this.X.cambia(); }
        /** Manda la lista oficial del grupo. d: hace cuánto se abrió el juego (los relojes de cada equipo no coinciden). */
        difunde(a) { const G = this.G; if (!G) return Promise.resolve(); const j = G.j && { ...G.j, t: 0, d: Date.now() - G.j.t }; return Promise.all(G.M.filter(m => m.c !== this.yo && (!a || a.includes(m.c))).map(m => this.di(m.c, { t: 'gr', G: { g: G.g, l: G.l, ep: G.ep, M: G.M, j } }))); }
        sube() { this.G.ep++; this.recuerda(); this.X.cambia(); this.pulso(); return this.difunde(); }
        saca(c) { const m = this.G.M.find(x => x.c === c); if (!m) return; this.G.M = this.G.M.filter(x => x.c !== c); this.X.avisa('sale', { n: m.n }); return this.sube(); }
        expulsa(c) { const G = this.G; if (!this.dirijo || c === this.yo || !G.M.some(m => m.c === c)) return; this.di(c, { t: 'gr', G: { g: G.g, l: G.l, ep: G.ep + 1, M: G.M.filter(x => x.c !== c), j: null } }); this.saca(c); }
        pasa(c) { if (!this.dirijo || c === this.yo || !this.G.M.some(m => m.c === c)) return; this.G.l = c; this.sube(); }
        sal() {
            const G = this.G; if (!G) return Promise.resolve(); let p;
            if (this.dirijo) { const r = G.M.filter(m => m.c !== this.yo), h = r.find(m => this.sesiones(m.c).length) || r[0]; if (h) { G.l = h.c; G.M = r; G.ep++; p = this.difunde(); } } else p = this.di(G.l, { t: 'sale', g: G.g });
            this.G = null; this.envie.clear(); this.recuerda(); this.X.cambia(); this.pulso(); return Promise.resolve(p);
        }
        /** Quien dirige abre un juego para todo el grupo. Espera a que el aviso salga antes de cambiar de página. */
        async lanza(id, seed) { if (!this.dirijo) return null; const G = this.G; G.j = { k: (G.j ? G.j.k : 0) + 1, id, sala: azar(5), seed: Math.max(1, seed | 0), fin: 0, t: Date.now() }; G.v = G.j.k; const j = { ...G.j }; await Promise.race([this.sube(), new Promise(r => setTimeout(r, 1500))]); return j; }
        termina() { if (this.dirijo && this.G.j && !this.G.j.fin) { this.G.j.fin = 1; this.sube(); } }
        llegaGrupo(de, o, t, pk) {
            const N = this.grupoOk(o.G); if (!N) return; const G = this.G, dentro = N.M.some(m => m.c === this.yo), d = N.j ? Math.max(0, num(o.G.j.d)) : 0; if (N.j) N.j.t = t - d;
            if (!G || G.g !== N.g) { if (!this.espG || this.espG.g !== N.g || this.espG.c !== de || N.l !== de || !dentro) return; this.espG = null; if (G) this.sal(); this.G = N; this.visto = {}; for (const m of N.M) this.visto[m.c] = t; this.X.avisa('dentro', { n: this.A.L[de]?.n || '' }); this.tHola = 0; setTimeout(() => this.tic(), 0); }
            else {
                // relevo: quien dirigía desapareció y sigue otra persona (o quien vuelve soy yo, y ya me relevaron)
                const vivo = c => t - (this.visto[c] || 0) < 80000, releva = de !== G.l && N.l === de && N.ep > G.ep && G.M.some(m => m.c === de) && (G.l === this.yo ? !dentro && t - this.regreso < 120000 : !vivo(G.l));
                if (!(de === G.l && G.l !== this.yo && N.ep >= G.ep) && !releva) { if (this.dirijo && N.l === de && N.ep < G.ep) this.di(de, { t: 'gr', G: { g: G.g, l: G.l, ep: G.ep, M: G.M, j: null } }, [o.s], pk); return; }
                if (!dentro) { this.G = null; this.recuerda(); this.X.avisa('fuera', {}); this.X.cambia(); this.pulso(); return; }
                N.v = G.v; this.G = N; for (const m of N.M) if (!G.M.some(x => x.c === m.c)) { this.visto[m.c] = t; this.X.avisa('entra', { n: m.n }); this.di(m.c, { t: 'hola', e: this.estado() }, null, m.p); }
                if (N.l !== G.l) this.X.avisa('lider', { n: N.l === this.yo ? '' : N.M.find(m => m.c === N.l).n });
            }
            this.visto[de] = t; const J = this.G.j; if (J && J.k > this.G.v) { this.G.v = J.k; if (!J.fin) this.X.avisa('va', { ...J, viejo: d > 20000 }); } else if (J && J.fin) this.X.avisa('fin', {});
            this.recuerda(); this.X.cambia(); this.pulso();
        }
        /** Si alguien se cayó hace rato sale del grupo; si fue quien dirige, sigue la siguiente persona de la lista. */
        cuidaGrupo(t) {
            if (this.espG && t - this.espG.t > 20000) { this.espG = null; this.X.avisa('tarde', {}); } const G = this.G; if (!G || t - this.regreso < 30000) return; const ido = c => t - (this.visto[c] || 0) > PIERDE;
            if (this.dirijo) { for (const m of G.M.slice()) if (m.c !== this.yo && ido(m.c)) this.saca(m.c); }
            else if (ido(G.l)) { const sigue = G.M.find(m => m.c !== G.l && (m.c === this.yo || !ido(m.c))); if (sigue && sigue.c === this.yo) { G.M = G.M.filter(m => m.c !== G.l); G.l = this.yo; this.X.avisa('lider', { n: '' }); this.sube(); } }
        }
    }
    return { Nucleo, limpia, une, vacio, codOk, limpiaCod, bonito, disponible, CON_SALA, MAX_GRUPO, MAX_AMIGOS, BASE };
})();
