/* Torre de Robots · sonido. Los efectos se fabrican en el momento con osciladores y ruido; la música son canciones que YEFREE ya
   tenía, y se acelera cuando el derrumbe se acerca a la cima. */
export class Sonido {
  constructor(aj) { this.aj = aj; this.ctx = null; this.mus = null; this.cual = ''; this.ult = {}; }
  /** los navegadores solo dejan sonar después de un toque o una tecla */
  activa() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => { }); if (this.mus && this.mus.paused && this.cual && !document.hidden && !this.aj.mudo) this.mus.play().catch(() => { }); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { this.ctx = new A(); } catch (e) { return; }
    const c = this.ctx, li = c.createDynamicsCompressor(); li.threshold.value = -10; li.ratio.value = 10; this.sal = c.createGain(); this.sal.connect(li); li.connect(c.destination); const b = this.ruido = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.volumen(); if (this.quiere) this.musica(this.quiere);
  }
  volumen() { if (this.sal) this.sal.gain.value = this.aj.mudo ? 0 : this.aj.vFx; if (this.mus) { this.mus.volume = this.aj.mudo ? 0 : this.aj.vMus * 0.5; if (this.aj.mudo) this.mus.pause(); else if (this.ctx && this.cual) this.mus.play().catch(() => { }); } }
  musica(cual) { this.quiere = cual; if (!this.ctx) return; if (!this.mus) { this.mus = new Audio(); this.mus.loop = true; } if (this.cual !== cual) { this.cual = cual; this.mus.src = cual; } this.mus.playbackRate = 1; this.volumen(); }
  ritmo(v) { if (this.mus && Math.abs(this.mus.playbackRate - v) > 0.01) this.mus.playbackRate = v; }
  calla() { if (this.mus) this.mus.pause(); if (this.ctx) this.ctx.suspend().catch(() => { }); }
  tono(f0, f1, dur, v = 0.2, tipo = 'triangle', des = 0) { const c = this.ctx, t = c.currentTime + des, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.sal); o.start(t); o.stop(t + dur + 0.02); }
  soplo(f0, f1, dur, v = 0.2, q = 1, tipo = 'bandpass') { const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.ruido; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f); f.connect(g); g.connect(this.sal); s.start(t, Math.random()); s.stop(t + dur + 0.02); }
  /** v: 1 si es de tu robot, menos si pasa lejos */
  toca(k, v = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || this.aj.mudo || v < 0.04) return; const t = this.ctx.currentTime; if (t - (this.ult[k] || -9) < 0.045) return; this.ult[k] = t; const T = (a, b, d, w, q, e) => this.tono(a, b, d, w * v, q, e);
    if (k === 'salta') T(300, 620, 0.16, 0.13, 'square'); else if (k === 'cae') this.soplo(300, 90, 0.12, 0.35 * v, 0.8, 'lowpass'); else if (k === 'resorte') { T(180, 900, 0.32, 0.26); T(190, 960, 0.3, 0.1, 'square'); }
    else if (k === 'empuja') this.soplo(500, 2200, 0.16, 0.3 * v, 1.2); else if (k === 'golpe') { this.soplo(900, 120, 0.2, 0.7 * v, 0.7, 'lowpass'); T(240, 60, 0.22, 0.4, 'sine'); } else if (k === 'capsula') [660, 880, 1320].forEach((f, i) => T(f, f, 0.14, 0.15, 'triangle', i * 0.06));
    else if (k === 'cohete') { this.soplo(200, 2600, 0.7, 0.5 * v, 0.8); T(120, 700, 0.6, 0.18, 'sawtooth'); } else if (k === 'escudo') { T(420, 840, 0.4, 0.2, 'sine'); T(630, 1260, 0.4, 0.13, 'sine', 0.05); } else if (k === 'bloquea') T(1300, 900, 0.2, 0.22); else if (k === 'globo') T(280, 560, 0.35, 0.22, 'sine');
    else if (k === 'onda') { this.soplo(1400, 60, 0.6, 0.9 * v, 0.6, 'lowpass'); T(160, 35, 0.6, 0.5, 'sine'); } else if (k === 'fuera') { T(700, 110, 0.75, 0.24, 'sawtooth'); } else if (k === 'rescate') [523, 659, 784, 1046].forEach((f, i) => T(f, f, 0.16, 0.16, 'square', i * 0.07));
    else if (k === 'cuenta') T(440, 440, 0.16, 0.3, 'square'); else if (k === 'ya') T(880, 880, 0.45, 0.3, 'square'); else if (k === 'gana') [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => T(f, f, i === 6 ? 0.7 : 0.18, 0.26, 'square', i * 0.12)); else if (k === 'pierde') [440, 392, 330].forEach((f, i) => T(f, f * 0.97, 0.26, 0.2, 'triangle', i * 0.18));
    else if (k === 'cima') [330, 440, 554, 659].forEach((f, i) => T(f, f, 0.5, 0.2, 'sawtooth', i * 0.1)); else if (k === 'derrumbe') this.soplo(160, 50, 0.9, 0.55 * v, 0.7, 'lowpass'); else if (k === 'boton') T(520, 700, 0.07, 0.12, 'square');
  }
}
