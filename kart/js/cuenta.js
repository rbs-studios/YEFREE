/* YEFREE Kart · monedas y garaje. Las compras las hace el Mundo 3D, que es quien tiene el guardado; aquí solo se piden.
   Fuera del Mundo 3D se puede correr con lo que viene gratis. */
import { KARTS, RUEDAS, COLORES, propio } from './garaje.js';
export const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const HO = (() => { try { return JSON.parse(sessionStorage.getItem('yefree_handoff') || 'null'); } catch (e) { return null; } })();
export const enMarco = window.parent !== window;
const avisa = m => { if (enMarco) try { parent.postMessage(m, location.origin); } catch (e) { } };
export const Cuenta = {
  nombre: String(HO && HO.name || LS.get('m3d_guest_name', 'Invitado')).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Invitado',
  monedas: 0, quedan: 0, tiene: new Set(), lista: false, oye: null, pide: null,
  inicia(alCambiar) { this.oye = alCambiar; addEventListener('message', e => { if (e.origin !== location.origin || e.source !== parent || !e.data || typeof e.data !== 'object') return; const d = e.data; if (d.t !== 'm3d_cuenta') return; this.lista = true; this.monedas = Math.max(0, Math.floor(+d.coins || 0)); this.quedan = Math.max(0, Math.floor(+d.left || 0)); this.tiene = new Set((Array.isArray(d.owned) ? d.owned : []).filter(x => typeof x === 'string')); if (this.pide) { const p = this.pide; this.pide = null; p(d.ok === undefined ? this.tiene.has(d.item) : !!d.ok); } this.oye(); }); avisa({ t: 'm3d_cuenta?', src: 'kart' }); },
  es(tipo, id) { const T = tipo === 'kart' ? KARTS : RUEDAS; return propio(T, id) && (T[id].precio === 0 || this.tiene.has(tipo + ':' + id)); },
  compra(tipo, id) { if (!enMarco || !this.lista || this.pide) return Promise.resolve(false); return new Promise(ok => { this.pide = ok; avisa({ t: 'm3d_buy', src: 'kart', item: tipo + ':' + id, price: (tipo === 'kart' ? KARTS : RUEDAS)[id].precio }); setTimeout(() => { if (this.pide === ok) { this.pide = null; ok(false); } }, 4000); }); },
  premia(n) { avisa({ t: 'm3d_reward', n, src: 'kart' }); if (enMarco) setTimeout(() => avisa({ t: 'm3d_cuenta?', src: 'kart' }), 150); },
  listo() { avisa({ t: 'm3d_ready' }); }, sal() { if (enMarco) avisa({ t: 'm3d_exit' }); else location.href = 'mundo3d.html'; },
  /** el kart elegido; si falta algo (otra cuenta, otro navegador) vuelve a lo gratis */
  equipo() { const e = LS.get('kart_equipo', {}) || {}; return { kart: this.es('kart', e.kart) ? e.kart : 'clasico', ruedas: this.es('rueda', e.ruedas) ? e.ruedas : 'calle', color: COLORES.includes(e.color) ? e.color : COLORES[1] }; },
  elige(o) { LS.set('kart_equipo', { ...(LS.get('kart_equipo', {}) || {}), ...o }); }
};
const red = (() => { try { return !!(JSON.parse(localStorage.getItem('yefree-settings') || '{}') || {}).lowfx; } catch (e) { return false; } })();
export const Ajustes = Object.assign({ musica: .7, efectos: .9, mudo: !!LS.get('m3d_muted', false), calidad: 'auto', auto: true, temblor: !red, fps: false, dif: .6, vueltas: 3, pista: 'nieve' }, LS.get('kart_ajustes', {}) || {});
export const guarda = () => { LS.set('kart_ajustes', Ajustes); };
export const pocoEfecto = red;
