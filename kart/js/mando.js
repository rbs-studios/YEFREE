/* YEFREE Kart · teclado, mando de consola y pantalla táctil. Todos llenan el mismo k.ctl que usan los bots. */
import { lim } from './mate.js';
const $ = i => document.getElementById(i);
export class Mando {
  constructor(X) {
    this.X = X; this.t = new Set(); this.usa = 0; this.det = false; this.giroT = 0; this.salT = false; this.frT = false; this.tactil = matchMedia('(pointer:coarse)').matches; this.pads = {}; this.atras = false; const J = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, Tab: 1 };
    addEventListener('keydown', e => { if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (!X.jugando()) return; if (J[e.code]) e.preventDefault(); if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.repeat) return; this.usaTactil(false); this.t.add(e.code); if (['KeyE', 'ShiftLeft', 'ShiftRight', 'Enter', 'KeyX'].includes(e.code)) { this.usa = 1; this.det = this.t.has('ArrowDown') || this.t.has('KeyS'); } if (e.code === 'KeyQ') { this.usa = 1; this.det = true; } if (e.code === 'Escape' || e.code === 'KeyP') X.pausa(); });
    addEventListener('keyup', e => this.t.delete(e.code)); addEventListener('blur', () => { this.t.clear(); this.giroT = 0; this.salT = this.frT = false; });
    // ── táctil: el pulgar izquierdo dobla desde donde se apoya; a la derecha, derrape, objeto y freno
    const zona = $('t-giro'), perilla = $('t-per'), base = $('t-base'); let id = null, x0 = 0; const mueve = e => { const R = 58; let x = e.clientX - x0; if (Math.abs(x) > R * 1.35) { x0 += x - Math.sign(x) * R * 1.35; base.style.left = x0 + 'px'; x = Math.sign(x) * R * 1.35; } const g = lim(x / R, -1, 1); this.giroT = Math.abs(g) < .08 ? 0 : Math.sign(g) * Math.pow(Math.abs(g), 1.25); perilla.style.transform = `translate(-50%,-50%) translateX(${lim(x, -R, R)}px)`; };
    zona.addEventListener('pointerdown', e => { if (id !== null) return; this.usaTactil(true); id = e.pointerId; zona.setPointerCapture(id); x0 = e.clientX; base.style.left = x0 + 'px'; base.style.top = lim(e.clientY, 60, innerHeight - 50) + 'px'; base.classList.add('on'); mueve(e); }); zona.addEventListener('pointermove', e => { if (e.pointerId === id) mueve(e); }); const deja = e => { if (e.pointerId !== id) return; id = null; this.giroT = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; perilla.style.transform = 'translate(-50%,-50%)'; }; zona.addEventListener('pointerup', deja); zona.addEventListener('pointercancel', deja);
    const boton = (i, a, b) => { const el = $(i); el.addEventListener('pointerdown', e => { e.preventDefault(); this.usaTactil(true); el.setPointerCapture(e.pointerId); el.classList.add('ap'); el._y = e.clientY; a(e); }); const f = e => { if (!el.classList.contains('ap')) return; el.classList.remove('ap'); b(e, el._y); }; el.addEventListener('pointerup', f); el.addEventListener('pointercancel', f); };
    boton('t-der', () => this.salT = true, () => this.salT = false); boton('t-fre', () => this.frT = true, () => this.frT = false); boton('t-obj', () => { }, (e, y) => { this.usa = 1; this.det = e.clientY - y > 24; });
    addEventListener('contextmenu', e => { if (X.jugando()) e.preventDefault(); });
  }
  usaTactil(v) { if (this.tactil !== v) { this.tactil = v; document.body.classList.toggle('tactil', v); } }
  limpia() { this.t.clear(); this.usa = 0; this.giroT = 0; this.salT = this.frT = false; }
  /** llena c con lo que está apretado ahora */
  lee(c, auto) {
    const T = this.t, h = (...L) => L.some(k => T.has(k)); let g = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0), ac = h('ArrowUp', 'KeyW'), fr = h('ArrowDown', 'KeyS'), sa = h('Space'); this.atras = h('KeyC');
    const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected && p.axes.length > 1) : null; if (gp) { const b = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .3), x = gp.axes[0]; if (Math.abs(x) > .14) g = lim((x - Math.sign(x) * .14) / .8, -1, 1); if (b(14)) g = -1; if (b(15)) g = 1; ac = ac || b(0) || b(7) && !b(5); fr = fr || b(1) || b(6); sa = sa || b(5) || b(4); this.atras = this.atras || b(3) || b(11); const u = b(2); if (u && !this.pads.u) { this.usa = 1; this.det = gp.axes[1] > .5 || b(13); } this.pads.u = u; const st = b(9); if (st && !this.pads.st) this.X.pausa(); this.pads.st = st; if (g || ac || fr || sa || u) this.usaTactil(false); }
    if (this.tactil) { g = g || this.giroT; sa = sa || this.salT; fr = fr || this.frT; ac = ac || !fr; } else if (auto && !fr) ac = true;
    c.giro = g; c.acel = ac ? 1 : 0; c.freno = fr ? 1 : 0; c.salto = !!sa; if (this.usa) { c.usa = true; c.detras = this.det; this.usa = 0; } return c;
  }
}
