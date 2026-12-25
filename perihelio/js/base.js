// Perihelio · matemática en doble precisión (vectores como arreglos [x,y,z]) y utilidades comunes
export const TAU = Math.PI * 2, RAD = Math.PI / 180, DEG = 180 / Math.PI;
export const limita = (v, a, b) => v < a ? a : v > b ? b : v;
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = limita((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const vuelta = a => { a %= TAU; return a < 0 ? a + TAU : a; };           // ángulo en [0, 2π)
export const vueltaPi = a => { a = vuelta(a); return a > Math.PI ? a - TAU : a; }; // ángulo en (-π, π]

export const V = {
  c: a => [a[0], a[1], a[2]],
  mas: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  menos: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  por: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  suma: (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],       // a + b·k
  agrega: (a, b, k = 1) => { a[0] += b[0] * k; a[1] += b[1] * k; a[2] += b[2] * k; return a; }, // en el lugar
  punto: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  largo: a => Math.hypot(a[0], a[1], a[2]),
  largo2: a => a[0] * a[0] + a[1] * a[1] + a[2] * a[2],
  norma: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  mezcla: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  angulo: (a, b) => { const c = V.cruz(a, b); return Math.atan2(V.largo(c), V.punto(a, b)); },
  sin: (a, n) => { const k = V.punto(a, n); return [a[0] - n[0] * k, a[1] - n[1] * k, a[2] - n[2] * k]; }, // quita la parte a lo largo de n (unitario)
  perp: a => { const n = Math.abs(a[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; return V.norma(V.cruz(a, n)); }
};
export const azarDir = () => { let a, d; do { a = [Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1]; d = V.largo2(a); } while (d > 1 || d < .01); return V.por(a, 1 / Math.sqrt(d)); }; // hacia cualquier lado, parejo
// cuaterniones [x,y,z,w]
export const Q = {
  uno: () => [0, 0, 0, 1],
  eje: (n, a) => { const s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; },
  por: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  inv: q => [-q[0], -q[1], -q[2], q[3]],
  norma: q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; },
  gira: (q, v) => { const x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; },
  desgira: (q, v) => Q.gira([-q[0], -q[1], -q[2], q[3]], v),
  entre: (a, b) => { // rotación más corta de a hacia b (unitarios)
    const d = V.punto(a, b); if (d < -0.999999) return Q.eje(V.perp(a), Math.PI); const c = V.cruz(a, b); return Q.norma([c[0], c[1], c[2], 1 + d]);
  },
  base: (x, y, z) => { // de una base ortonormal (columnas) a cuaternión
    const t = x[0] + y[1] + z[2]; let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
    return Q.norma(q);
  },
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
    if (d > .9995) return Q.norma([a[0] + (b[0] * s - a[0]) * t, a[1] + (b[1] * s - a[1]) * t, a[2] + (b[2] * s - a[2]) * t, a[3] + (b[3] * s - a[3]) * t]);
    const o = Math.acos(d), k = Math.sin(o), p = Math.sin((1 - t) * o) / k, r = Math.sin(t * o) / k * s; return [a[0] * p + b[0] * r, a[1] * p + b[1] * r, a[2] * p + b[2] * r, a[3] * p + b[3] * r];
  }
};
// generador repetible
export const azar = semilla => { let a = (semilla >>> 0) || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ───── textos ─────
export const num = (v, d = 0) => { const s = Math.abs(v).toFixed(d), [e, f] = s.split('.'); return (v < 0 && Number(s) !== 0 ? '−' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : ''); };
export const UA = 149597870700;
export function distTxt(m) {
  const a = Math.abs(m); if (!isFinite(m)) return '—';
  if (a < 1000) return num(m, a < 10 ? 1 : 0) + ' m'; if (a < 1e5) return num(m / 1e3, a < 1e4 ? 2 : 1) + ' km'; if (a < 1e9) return num(m / 1e3) + ' km';
  if (a < 3e10) return num(m / 1e9, 2) + ' M km'; return num(m / UA, a < UA * 10 ? 3 : 2) + ' UA';
}
export function velTxt(v) { const a = Math.abs(v); if (!isFinite(v)) return '—'; return a < 1000 ? num(v, a < 10 ? 1 : 0) + ' m/s' : num(v / 1000, 2) + ' km/s'; }
export function tiempoTxt(s, corto) {
  if (!isFinite(s)) return '—'; const n = s < 0 ? '−' : ''; s = Math.abs(s); const a = Math.floor(s / 31557600), d = Math.floor(s % 31557600 / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), g = Math.floor(s % 60), p = x => String(x).padStart(2, '0');
  if (a) return n + a + (a === 1 ? ' año ' : ' años ') + d + ' d'; if (d) return n + d + ' d ' + h + ' h' + (corto ? '' : ' ' + p(m) + ' min'); if (h) return n + h + ':' + p(m) + ':' + p(g); return n + p(m) + ':' + p(g);
}
export function fechaTxt(t, hora) { // t = segundos desde J2000 (1 de enero de 2000, 12:00 TT ≈ UTC para el juego)
  const f = new Date(946728000000 + t * 1000), M = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; if (isNaN(f)) return '—';
  return f.getUTCDate() + ' ' + M[f.getUTCMonth()] + ' ' + f.getUTCFullYear() + (hora ? ' ' + String(f.getUTCHours()).padStart(2, '0') + ':' + String(f.getUTCMinutes()).padStart(2, '0') : '');
}
export const escapa = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// guardado local tolerante a fallos
export const G = {
  lee(k, d) { try { const v = localStorage.getItem('perihelio_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  pon(k, v) { try { localStorage.setItem('perihelio_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
