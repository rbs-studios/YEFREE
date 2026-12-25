// Perihelio · terreno: losetas de una esfera‑cubo que se hornean en la tarjeta gráfica con el relieve real más el detalle inventado
import { V, Q, limita, suave } from './base.js';
import { POR } from './cuerpos.js';
import { CARAS, GIROS, GLSL_RELIEVE, Terreno, escalas, SUELO, TX, FIN, MEDIO, pesoOct, pesoCra, caraDe } from './relieve.js';
import { imagen, pixeles, TRI } from './gl.js';
import { GLSL_LUZ } from './atmosfera.js';
const G = TX + 5, GR = 32; // lado de la textura (orillas incluidas) y cuadros de la malla
const URL_B = new URL('../', import.meta.url).href;

// ───── mapas de un mundo ─────
export class Mapa {
  constructor(mo, id, meta, op = {}) { this.mo = mo; this.id = id; this.c = POR[id]; this.meta = meta; this.op = op; this.suelo = new Terreno(id, meta); this.E = this.suelo.E; this.ver = 0; this.uso = 0; this.basto = null; this.finos = []; this.cubo = null; this.raices = null; this.listo = false; this.pide(); }
  async pide() {
    const m = this.meta, mo = this.mo, id = this.id; const quizas = p => p.catch(e => { console.warn('mapa', id, e.message); return null; });
    if (m.lo !== undefined) { const im = await quizas(imagen(URL_B + `alturas/${id}.webp`)); if (im) { const d = pixeles(im, 4), n = im.width * im.height, a = new Uint16Array(n), b = new Uint8Array(n); for (let i = 0; i < n; i++) { a[i] = d[i * 4] << 8 | d[i * 4 + 1]; b[i] = d[i * 4 + 2]; } this.basto = mo.tex({ w: im.width, h: im.height, f: 'rgba8', data: new Uint8Array(d.buffer), filtro: 'cerca' }); this.suelo.basto = { a, b }; this.limites(); } }
    this.listo = true; this.ver++; if (m.m) { const w = Math.min(m.m, this.op.maxColor || 4096); const imgs = await Promise.all([0, 1, 2, 3, 4, 5].map(f => quizas(imagen(URL_B + `mapas/${id}-${f}.webp`, w < m.m ? { resizeWidth: w, resizeHeight: w, resizeQuality: 'high' } : {})))); if (imgs.every(Boolean)) { this.cubo = mo.cubo({ w, imgs, f: 'srgba8' }); this.ver++; imgs.forEach(i => i.close && i.close()); } }
  }
  fino(f) { // cara de relieve fino en la tarjeta gráfica; null mientras no llega
    if (!this.meta.n) return null; let F = this.finos[f]; if (F) return F.t && !F.no ? F : null; F = this.finos[f] = { t: null };
    imagen(URL_B + `alturas/${this.id}-${f}.webp`).then(im => { if (this.muerto || F.no) { im.close && im.close(); return; } Object.assign(F, this.mo.tex({ w: im.width, h: im.height, f: 'r8', img: im, mips: true, filtro: 'cerca' })); F.img = im; this.ver++; F.listo = true; }).catch(e => { console.warn('relieve', this.id, f, e.message); setTimeout(() => { if (this.finos[f] === F && !F.no) this.finos[f] = undefined; }, 12000); }); return null;
  }
  choque(f) { const F = this.finos[f]; if (F && F.no) return true; if (F && F.img && !this.suelo.fino[f]) { this.suelo.fino[f] = pixeles(F.img, 1); this.suelo.memo.clear(); } return !!this.suelo.fino[f] || !this.meta.n; } // pasa a memoria la cara bajo la nave
  renuncia(f) { if (this.suelo.fino[f] || !this.meta.n) return; (this.finos[f] ||= { t: null }).no = true; this.ver++; } // no llegó a tiempo: ahí se queda el relieve grueso, para que el suelo no salte con la nave encima
  perdona() { this.finos.forEach((F, f) => { if (F && F.no) { this.mo.borra(F); this.finos[f] = undefined; } }); }
  limites() { // mínimos y máximos por nivel del mapa basto
    const { a } = this.suelo.basto, E = this.E, k = (E.hi - E.lo) / 65535; this.lim = CARAS.map((_, f) => { const ox = f % 3 * 260 + 2, oy = (f / 3 | 0) * 260 + 2, N = []; let n = 64, mi = new Float32Array(n * n).fill(1e9), ma = new Float32Array(n * n).fill(-1e9); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const v = E.lo + a[(oy + y) * 780 + ox + x] * k, i = (y >> 2) * n + (x >> 2); if (v < mi[i]) mi[i] = v; if (v > ma[i]) ma[i] = v; } N[6] = [mi, ma]; for (let l = 5; l >= 0; l--) { const m = n / 2, a2 = new Float32Array(m * m).fill(1e9), b2 = new Float32Array(m * m).fill(-1e9); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y >> 1) * m + (x >> 1), j = y * n + x; a2[i] = Math.min(a2[i], mi[j]); b2[i] = Math.max(b2[i], ma[j]); } N[l] = [a2, b2]; mi = a2; ma = b2; n = m; } return N; });
  }
  suelta() { this.muerto = true; const mo = this.mo; mo.borra(this.basto); mo.borra(this.cubo); this.finos.forEach(f => f && mo.borra(f)); }
}

// ───── un nodo del árbol ─────
class Nodo {
  constructor(m, f, l, i, j) {
    this.m = m; this.f = f; this.l = l; this.i = i; this.j = j; const F = CARAS[f], k = Math.pow(2, -l), s = -1 + (2 * i + 1) * k, t = -1 + (2 * j + 1) * k; this.k = k; this.s = s; this.t = t; this.c0 = [F.C[0] + s * F.U[0] + t * F.V[0], F.C[1] + s * F.U[1] + t * F.V[1], F.C[2] + s * F.U[2] + t * F.V[2]]; this.L0 = V.largo(this.c0); this.n0 = V.por(this.c0, 1 / this.L0); this.capa = -1; this.uso = 0; this.ver = -1; this.h = null; this.sol = null;
    this.lado = MEDIO * m.c.r * k; this.mide();
  }
  // altura del suelo en la loseta y radio de la esfera que la contiene. Se repite cuando llega el relieve fino de esa cara
  mide() {
    const { m, f, l, i, j, k } = this, F = CARAS[f], R = m.c.r, E = m.E; this.fina = !!m.suelo.fino[f]; let a = E.lo, b = E.hi; if (m.lim) { if (l <= 6) { const L = m.lim[f][l], q = j * (1 << l) + i; a = L[0][q]; b = L[1][q]; const z = Math.min(E.res * .8, this.lado * .3); a -= z; b += z; } else { const h = m.suelo.altura(this.n0, this.lado / 6), z = this.lado * .45 + 1 + (m.meta.n && !this.fina ? E.res * .8 : 0); a = h - z; b = h + z; } } if (m.id === 'tierra') { a = Math.max(0, a); b = Math.max(1, b); } this.a = a; this.b = b; const hc = (a + b) / 2, half = Math.max(b - a, 1) / 2; this.p = V.por(this.n0, R + hc);
    // radio de la esfera que lo contiene
    let r = 0; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const d = V.norma([this.c0[0] + k * (x * F.U[0] + y * F.V[0]), this.c0[1] + k * (x * F.U[1] + y * F.V[1]), this.c0[2] + k * (x * F.U[2] + y * F.V[2])]); r = Math.max(r, V.dist(V.por(d, R + hc), this.p)); } this.rad = Math.hypot(r, half); this.ang = Math.min(Math.PI, r / R * 1.02);
  }
  hijos() { if (!this.h) this.h = [0, 1, 2, 3].map(q => { const n = new Nodo(this.m, this.f, this.l + 1, this.i * 2 + (q & 1), this.j * 2 + (q >> 1)); n.padre = this; return n; }); return this.h; }
}

// ───── GLSL del horno ─────
const HORNO_H = GLSL_RELIEVE + `
uniform vec3 uU, uV, uC0; uniform float uM, uR; uniform vec4 uAlt; // lo, hi, residuo, rugosidad
uniform sampler2D tBasto, tFino, tBa, tBb; uniform ivec2 iB, iF, oB; uniform vec2 fB, fF; uniform float kF; uniform int uMip, uTierra; uniform vec4 uS1, uS2; // S1: bloques, erosión, cráteres, fuerza
uniform int nO, nC; uniform ivec3 iO[18]; uniform vec3 fO[18]; uniform vec4 pO[18]; uniform float rO[18]; uniform ivec3 iC[14]; uniform vec3 fC[14]; uniform vec4 pC[14]; uniform float qC[14];
uniform vec3 uE, uN; uniform vec4 uB; // base: posición del centro de la loseta (este, norte), activa, —
layout(location=0) out float oH; layout(location=1) out vec4 oX;
float sig;
float mapa(vec2 ds){
  vec2 x = fB + ds*128.; ivec2 i = iB + ivec2(floor(x)); vec2 f = fract(x); vec4 wx = bsp(f.x), wy = bsp(f.y); float h = 0., r = 0.;
  for(int b=0;b<4;b++) for(int a=0;a<4;a++){ ivec2 q = clamp(i + ivec2(a-1,b-1), ivec2(0), ivec2(259)); vec4 c = texelFetch(tBasto, oB + q, 0); float w = wx[a]*wy[b]; h += (floor(c.r*255.+.5)*256. + floor(c.g*255.+.5))*w; r += c.b*w; }
  h = uAlt.x + h/65535.*(uAlt.y-uAlt.x); sig = r*r*uAlt.w;
  if(kF > 0.){ vec2 y = fF + ds*kF; i = iF + ivec2(floor(y)); f = fract(y); wx = bsp(f.x); wy = bsp(f.y); float q = 0.; ivec2 S = textureSize(tFino, uMip) - 1; for(int b=0;b<4;b++) for(int a=0;a<4;a++){ float v = (texelFetch(tFino, clamp(i+ivec2(a-1,b-1), ivec2(0), S), uMip).r*255.-128.)/127.; q += v*abs(v)*wx[a]*wy[b]; } h += q*uAlt.z; }
  return h; }
vec2 crater(vec3 n, vec3 dn, ivec3 i0, vec3 f0, vec4 p, int gi, uint s, float den){ // p: R/L, L, peso, profundidad
  mat3 M = GIRO[gi]; vec3 nq = M*n, x = f0 + M*dn*p.x, b = floor(x - .5); vec2 o = vec2(0.);
  for(int e=0;e<8;e++){ vec3 c = b + vec3(e&1, (e>>1)&1, e>>2); ivec3 q = i0 + ivec3(c); uint a = hh(q, s), a2 = hh(q, s+57u); float ex = clamp((den-float(a2&1023u)/1024.)*12.,0.,1.); if(ex <= 0.) continue;
    vec3 d = c + vec3(a&1023u, (a>>10)&1023u, (a>>20)&1023u)/1024. - x; float pn = dot(d,nq), t2 = dot(d,d)-pn*pn, de = pn + t2/(2.*p.x); if(abs(de) >= .5) continue; float r = .25/sqrt(1.+3.*float((a2>>10)&1023u)/1024.), X = sqrt(max(0.,t2))/r; if(X >= 2.) continue; float f1 = float((a2>>20)&1023u)/1024., f = .16+.84*f1*f1, P = .38*r*p.y*f*p.w*ex, B = P*.34; o.x += X < 1. ? -P+(P+B)*pow(X,2.3) : B*pow(2.-X,3.); o.y += max(0.,f1-.72)*3.5*ex*pow(1.-X*.5,1.5); }
  return o; }
void main(){
  vec2 px = floor(gl_FragCoord.xy), ds = ((px-2.)/${TX}.-.5)*2.*uM; vec3 d = ds.x*uU + ds.y*uV; float c2 = dot(uC0,uC0), L0 = sqrt(c2), e = (2.*dot(uC0,d)+dot(d,d))/c2, s1 = sqrt(1.+e); vec3 dn = (d - uC0*(e/(1.+s1)))/(L0*s1), n = uC0/L0 + dn;
  float h0 = mapa(ds), masc = 1.; if(uTierra == 1) masc = smoothstep(.5,14.,h0);
  float h = 0., br = 0.; vec3 g = vec3(0.); vec2 var = vec2(0.);
  for(int i=0;i<nO;i++){ mat3 M = GIRO[i&3]; vec4 r = ruido(iO[i], fO[i]+M*(dn*pO[i].x), 17u+uint(i)); if(i==2) var.x = r.x; if(i==min(nO-1,6)) var.y = r.x; float v = r.x, rd = rO[i]*clamp(sig/60.,0.,1.); vec3 gr = r.yzw;
    if(rd > 0.){ float a = sqrt(v*v+.008); gr *= 1.-rd + rd*(-2.6*v/a); v = mix(v, 1.-2.6*a, rd); } if(uS1.x > 0.){ float a = sqrt(v*v+.004); gr *= 1.-uS1.x + uS1.x*(1.7*v/a); v = mix(v, 1.7*a-.5, uS1.x); }
    float A = length(vec2(sig*pO[i].y, pO[i].z))*pO[i].w*masc; g += (gr*M)*(A*pO[i].x/uR); float c = dot(g,n); h += A*v/(1.+uS1.y*4.*(dot(g,g)-c*c)); }
  float al = smoothstep(.05,.3,sig/max(uAlt.w,1e-6)); for(int i=0;i<nC;i++){ vec2 c = crater(n, dn, iC[i], fC[i], pC[i], (i+1)&3, 101u+uint(i), uS1.z*mix(qC[i],1.,al)); h += c.x*pC[i].z*masc; br += c.y*pC[i].z; }
  float agua = 0.;
  if(uTierra == 1){ h = max(h0,0.) + (h0 > .2 ? max(h, -h0*.8) : 0.);
    if(uB.z > 0.){ // alrededores de la base: mapa de satélite con la costa de verdad
      vec2 b = uB.xy + uR*vec2(dot(dn,uE),dot(dn,uN)); float D = length(b), k = 1.-smoothstep(38000.,50000.,D); if(k > 0.){ float al = D < 10100. ? texture(tBa, vec2(.5,.5)+vec2(b.x,-b.y)/20480.).a : texture(tBb, vec2(.5)+vec2(b.x,-b.y)/102400.).a; float w = clamp((1.-al)/.6,0.,1.), tie = smoothstep(.62,.3,w); vec4 r1 = nO > 6 ? ruido(iO[6], fO[6]+GIRO[2]*(dn*pO[6].x), 23u) : vec4(0.); float hz = tie*(2.6 + r1.x*.9*smoothstep(700.,1500.,D)); hz = mix(3., hz, smoothstep(520.,900.,D)); if(D < 520.) hz = 3.; h = mix(h, hz, k); agua = mix(0., 1.-tie, k); if(D < 900.) agua = 0.; } } }
  else h += h0;
  oH = h; oX = vec4(clamp(br,0.,1.), var*.5+.5, uTierra == 1 ? agua : clamp(sig/uAlt.w,0.,1.)); }`;
const HORNO_C = `
uniform sampler2D tH, tX, tBa, tBb, tBc; uniform samplerCube tCol; uniform vec3 uU, uV, uC0, uE, uN, uTono; uniform float uM, uR, uLod; uniform vec4 uCol, uB, uRango, uCon; uniform int uTierra, uHayCol;
layout(location=0) out vec4 oH; layout(location=1) out vec4 oP; layout(location=2) out vec4 oC;
float H(ivec2 p){ return texelFetch(tH, clamp(p, ivec2(0), ivec2(${G - 1})), 0).r; }
float comp(float s){ return sign(s)*sqrt(min(abs(s),2.)*.5)*.5+.5; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy); float h = H(p), k = 2.*uM/${TX}.; ivec2 a = max(p-1, ivec2(0)), b = min(p+1, ivec2(${G - 1})); float hs = (H(ivec2(b.x,p.y))-H(ivec2(a.x,p.y)))/(float(b.x-a.x)*k), ht = (H(ivec2(p.x,b.y))-H(ivec2(p.x,a.y)))/(float(b.y-a.y)*k);
  vec2 ds = ((vec2(p)-2.)/${TX}.-.5)*2.*uM; vec3 c = uC0 + ds.x*uU + ds.y*uV; float L = length(c); vec3 n = c/L, Ps = (uU - n*dot(n,uU))*uR/L, Pt = (uV - n*dot(n,uV))*uR/L; float E = dot(Ps,Ps), F = dot(Ps,Pt), Gm = dot(Pt,Pt), D = E*Gm-F*F; vec3 g = Ps*((Gm*hs-F*ht)/D) + Pt*((E*ht-F*hs)/D), T1 = normalize(Ps), T2 = cross(n,T1); float sx = dot(g,T1), sy = dot(g,T2), sl = length(vec2(sx,sy));
  vec4 X = texelFetch(tX, p, 0); vec3 col = uTono; float al = 1.; if(uHayCol == 1){ vec4 q = textureLod(tCol, n, uLod); col = q.rgb; al = q.a; } col *= uCol.x; float agua = 0., v1 = X.g*2.-1., v2 = X.b*2.-1.;
  if(uTierra == 1){ agua = clamp((1.-al)/.6,0.,1.); 
    if(uB.z > 0.){ vec3 c0n = normalize(uC0), dn; float c2 = dot(uC0,uC0), L0 = sqrt(c2); vec3 d = ds.x*uU+ds.y*uV; float e = (2.*dot(uC0,d)+dot(d,d))/c2, s1 = sqrt(1.+e); dn = (d-uC0*(e/(1.+s1)))/(L0*s1); vec2 q = uB.xy + uR*vec2(dot(dn,uE),dot(dn,uN)); float R = length(q); vec2 w = vec2(q.x,-q.y); float lp = max(0., log2(uR*k*.7/10.)); vec4 z = textureLod(tBc, .5+w/655360., lp-6.); float kc = 1.-smoothstep(200000.,300000.,max(abs(q.x),abs(q.y))); vec3 cb = z.rgb; float ab = z.a; float kb = 1.-smoothstep(42000.,50000.,max(abs(q.x),abs(q.y))); if(kb > 0.){ z = textureLod(tBb, .5+w/102400., lp-2.32); cb = mix(cb, z.rgb, kb); ab = mix(ab, z.a, kb); } float ka = 1.-smoothstep(8600.,10000.,max(abs(q.x),abs(q.y))); if(ka > 0.){ z = textureLod(tBa, .5+w/20480., lp); cb = mix(cb, z.rgb, ka); ab = mix(ab, z.a, ka); } col = mix(col, cb*mix(.66,.36,smoothstep(12000.,110000.,R)), kc); agua = mix(agua, clamp((1.-ab)/.6,0.,1.), kc); if(R < 45000.) agua = max(agua*step(.05,X.a), X.a); if(R < 900.) agua = 0.; }
    float tie = 1.-agua, sn = abs(n.y), lin = 5300.*pow(1.-smoothstep(.38,1.,sn), .8), alta = uB.z > 0. ? 0. : smoothstep(lin-140., lin+260., h + v1*260. + v2*120. - max(0.,sl-.55)*900.)*tie; col = mix(col, vec3(.74,.78,.84)*(1.+.08*v2), alta); float nieve = smoothstep(.35,.6,min(col.r,col.b)); // nieve por encima de la línea de cada latitud
     float ver = clamp((col.g-max(col.r,col.b))*18.,0.,1.); vec3 roca = vec3(.21,.18,.15)*(1.+.35*v2); float pen = smoothstep(.45,.95,sl)*tie*(1.-nieve*.6); col = mix(col, max(col*.75, roca*(.5+dot(col,vec3(1.)))), pen*.75); col *= 1.+tie*uCol.z*(.35*v1+.5*v2)*(1.-nieve*.8); col = mix(col, col*vec3(.86,1.02,.8), ver*tie*.35*max(0.,v2)); }
  else { if(uCon.w > 0.) col = uCon.rgb*pow(max(col, vec3(1e-3))/uCon.rgb, vec3(uCon.w)); /* contraste del mapa: en las fotos de órbita las zonas oscuras de Marte resaltan más */ col *= 1. + uCol.y*X.r; col *= 1. + uCol.z*(.5*v1+.6*v2); float pen = smoothstep(.35,.9,sl); col *= 1. + uCol.w*pen; }
  float hq = clamp((h-uRango.x)/(uRango.y-uRango.x),0.,1.)*16777215.; vec3 by = vec3(floor(hq/65536.), floor(mod(hq,65536.)/256.), floor(mod(hq,256.))); oH = vec4(by/255., 1.); oP = vec4(comp(sx), comp(sy), clamp(.5 + X.r*.5, 0., 1.), agua > .5 ? 0. : 1.); oC = vec4(sqrt(clamp(col,0.,1.)), agua); }`;
const HORNO_S = `
uniform sampler2DArray tAlt; uniform sampler2DArray tSom; uniform vec3 uU, uV, uC0, uSun; uniform vec4 uL0, uL1, uL2, uRango, uSol; uniform float uM, uR, uTex; uniform int uPadre;
layout(location=0) out vec4 o;
float H1(int c, ivec2 p){ vec3 b = floor(texelFetch(tAlt, ivec3(clamp(p, ivec2(0), ivec2(${G - 1})), c), 0).rgb*255.+.5); return uRango.x + (b.x*65536.+b.y*256.+b.z)/16777215.*(uRango.y-uRango.x); }
float Hb(int c, vec2 u){ vec2 x = u*${TX}.+2.; ivec2 i = ivec2(floor(x)); vec2 f = fract(x); return mix(mix(H1(c,i),H1(c,i+ivec2(1,0)),f.x), mix(H1(c,i+ivec2(0,1)),H1(c,i+1),f.x), f.y); }
bool dentro(vec2 u){ return all(greaterThan(u, vec2(-.012))) && all(lessThan(u, vec2(1.012))); }
float alt(vec2 u){ if(dentro(u)) return Hb(int(uL0.x), u); vec2 q = uL1.yz + u*uL1.w; if(uL1.x >= 0. && dentro(q)) return Hb(int(uL1.x), q); q = uL2.yz + u*uL2.w; if(uL2.x >= 0. && dentro(q)) return Hb(int(uL2.x), q); return -1e9; }
void main(){
  vec2 u = (floor(gl_FragCoord.xy)-2.)/${TX}.; float h = alt(u); float vis = 1., tx = uTex, x = tx*1.2;
  // la altura del Sol y hacia dónde queda cambian de un lado a otro de la loseta: vista de lejos, una loseta abarca muchos grados
  vec3 cc = uC0+(u.x*2.-1.)*uM*uU+(u.y*2.-1.)*uM*uV; float L0 = length(cc); vec3 nn = cc/L0; float el = dot(uSun,nn); vec3 S = uSun-nn*el; float sl = max(length(S), 1e-4); S /= sl; vec3 Ps = (uU-nn*dot(nn,uU))/L0, Pt = (uV-nn*dot(nn,uV))/L0; float E = dot(Ps,Ps), F = dot(Ps,Pt), G2 = dot(Pt,Pt), a0 = dot(S,Ps), b0 = dot(S,Pt), tg = el/sl; vec2 dir = vec2(G2*a0-F*b0, E*b0-F*a0)/(E*G2-F*F)*uSol.x;
  float esc = 1./(tx*${TX}.); if(tg < 3.){ for(int i=0;i<26;i++){ float a = alt(u + dir*(x*esc)); if(a < -1e8) break; float ray = h + tx*.12 + x*tg + x*x/(2.*uR), w = max(uSol.y*x, tx*.35); vis = min(vis, clamp(.5 + (ray-a)/w, 0., 1.)); if(vis <= 0.) break; x *= 1.34; } }
  float ao = 0.; for(int i=0;i<8;i++){ float an = float(i)*.785398+.3; vec2 d = vec2(cos(an),sin(an)); float m = 0.; for(int j=1;j<4;j++){ float r = tx*float(j*j)*1.6; m = max(m, (alt(u+d*r*esc)-h)/r); } ao += 1.-m/sqrt(1.+m*m); } ao = clamp(ao/8.,0.,1.);
  if(uPadre >= 0){ vec2 q = uL1.yz + u*uL1.w; vec2 s = texture(tSom, vec3((q*${TX}.+2.5)/${G}., float(uPadre))).rg; vis = min(vis, smoothstep(.0,.9,s.r)); ao *= mix(1., s.g, .7); }
  o = vec4(vis, ao, 0., 1.); }`;

// ───── GLSL del dibujo ─────
export const GLSL_LOSETA_V = `
layout(location=0) in vec3 g; layout(location=1) in vec4 ia; layout(location=2) in vec4 ib; layout(location=3) in vec4 ic; layout(location=4) in vec4 id;
uniform mat4 uVP; uniform mat3 uRot; uniform vec3 uCU[6], uCV[6]; uniform float uR; uniform vec2 uRango; uniform sampler2DArray tAlt;
out vec3 vP, vN; out vec2 vU; flat out vec4 vI; flat out vec4 vA; flat out vec3 vT; out float vK;
float H(ivec2 p, int c){ if(fract(ib.w) > .25) p = ivec2(id.yz*${GR * 4}.) + p*${TX / GR / 2} + 2; else p = p*${TX / GR} + 2; vec3 b = floor(texelFetch(tAlt, ivec3(p, c), 0).rgb*255.+.5); return uRango.x + (b.x*65536.+b.y*256.+b.z)/16777215.*(uRango.y-uRango.x); }
vec3 lugar(vec2 q, float h, vec3 U, vec3 W, out vec3 n){ vec2 ds = (q/${GR}.-.5)*2.*ia.w; vec3 d = ds.x*U + ds.y*W; float c2 = dot(ib.xyz,ib.xyz), L0 = sqrt(c2), e = (2.*dot(ib.xyz,d)+dot(d,d))/c2, s1 = sqrt(1.+e); vec3 dn = (d - ib.xyz*(e/(1.+s1)))/(L0*s1); n = ib.xyz/L0 + dn; return ia.xyz + uR*dn + n*h; }
void main(){ int f = int(ic.x), c = int(ib.w); vec3 U = uCU[f], W = uCV[f], n; ivec2 p = ivec2(g.xy), pe = p - (p & 1); float h = H(p,c); vec3 P = lugar(g.xy, h, U, W, n); float k = clamp((length(P)-ic.y)/(ic.z-ic.y), 0., 1.); vec2 q = g.xy;
  if(k > 0. && p != pe){ h = mix(h, H(pe,c), k); q = mix(g.xy, vec2(pe), k); P = lugar(q, h, U, W, n); }
  P -= n*(g.z*ic.w); vP = uRot*P; vN = uRot*n; vU = q/${GR}.; vI = vec4(ib.w, ic.x, id.x, id.w); vA = id; vK = k; vT = uRot*U; gl_Position = uVP*vec4(vP, 1.); }`;
export const GLSL_LOSETA_F = GLSL_LUZ + `
in vec3 vP, vN; in vec2 vU; flat in vec4 vI; flat in vec4 vA; flat in vec3 vT; in float vK; uniform sampler2DArray tPen, tCol, tSom; uniform sampler2D tMicro, tCopas; uniform vec4 uMat; uniform float uTexFin, uT; uniform int uAgua; uniform samplerCube tLuces;
layout(location=0) out vec4 o;
vec2 dec(vec2 c){ vec2 v = c*2.-1.; return sign(v)*v*v*2.; }
void main(){
  float ca = floor(vI.x); vec2 q = ((vI.x > ca ? vA.yz + vU*.5 : vU)*${TX}.+2.5)/${G}.; float d = length(vP); vec3 vw = -vP/d; vec4 p = texture(tPen, vec3(q, ca)), c = texture(tCol, vec3(q, ca)); vec2 so = texture(tSom, vec3(q, ca)).rg;
  if(vK > 0. && vA.x >= 0. && vI.x == ca){ vec2 qp = ((vA.yz + vU*.5)*${TX}.+2.5)/${G}.; p = mix(p, texture(tPen, vec3(qp, vA.x)), vK); c = mix(c, texture(tCol, vec3(qp, vA.x)), vK); so = mix(so, texture(tSom, vec3(qp, vA.x)).rg, vK); }
  vec3 n0 = normalize(vN), T1 = normalize(vT - n0*dot(n0,vT)), T2 = cross(n0,T1); vec2 s = dec(p.xy); vec3 al = c.rgb*c.rgb; float agua = c.a, rug = 1.;
  float kd = 1.-smoothstep(uTexFin*60., uTexFin*900., d); if(kd > 0. && agua < .5){ vec2 m = vU*vI.w; vec4 a = texture(tMicro, m), b = texture(tMicro, m*5.17+.31), e = texture(tMicro, m*.23+.7); float k2 = 1.-smoothstep(uTexFin*12., uTexFin*150., d); s += uMat.x*kd*((a.xy-.5)*1.1 + (b.xy-.5)*1.3*k2 + (e.xy-.5)*.7); al *= 1. + uMat.y*kd*((a.z-.5)*.9+(b.z-.5)*k2+(e.z-.5)*.8); }
  if(uAgua == 1 && agua < .3 && d < 26000.){ float vd = al.g/max(max(al.r,al.b),1e-4), k = smoothstep(1.12,1.5,vd)*smoothstep(.2,.1,al.g)*(1.-smoothstep(9000.,26000.,d))*(1.-agua*3.), ce = smoothstep(90.,330.,d); if(k*(1.-ce) > .01){ /* de cerca es pasto y matorral */ vec2 m = vU*vI.w; vec4 a = texture(tMicro, m*.11+.2), b = texture(tMicro, m*.71+.6), e = texture(tMicro, m*3.3); float f = (a.z-.5)*1.5+(b.z-.5)*1.1+(e.z-.5)*.8*(1.-smoothstep(20.,110.,d)); s += (1.-ce)*k*((b.xy-.5)*1.2+(e.xy-.5)*.9); al *= mix(vec3(1.), max(vec3(.25),1.+f*vec3(1.15,1.,.8))*vec3(1.62,.93,1.62)*pow(clamp(.062/dot(al,vec3(.25,.65,.1)),.6,4.),.55), k*(1.-ce)); } k *= ce; if(k > .01){ // copas de los árboles
    float zz = floor(fract(vI.y)*32.); vec2 m = (vU*vI.w + vec2(floor(zz/4.), mod(zz,4.))*16.)/64.; vec4 a = texture(tCopas, m), b = texture(tCopas, m.yx+vec2(.37,.61)); float z = a.z > b.z*.93 ? 1. : 0.; vec4 t = mix(b, a, z); vec2 e = (t.xy-.5)*5.; if(z < .5) e = e.yx; s = mix(s, s*.4+e, k); al *= mix(vec3(1.), vec3(.3+1.05*t.z)*mix(vec3(.72,.8,.7), vec3(1.3,1.18,1.12), t.w), k); } }
  vec3 n = normalize(n0 - T1*s.x - T2*s.y);
  if(agua > .02){ vec2 m = vU*vI.w; float x = length(dFdx(m))+length(dFdy(m)); vec2 w = (texture(tMicro, m*.047+vec2(uT*.0061,uT*.0043)).xy-.5)*.3 + (texture(tMicro, m*.19-vec2(uT*.011,-uT*.008)).xy-.5)*.75 + (texture(tMicro, m*.67+vec2(uT*.016,uT*.031)).yx-.5)*.8 + (texture(tMicro, m*2.3+vec2(-uT*.06,uT*.05)).xy-.5)*.5; float or = smoothstep(.98,.6,agua); w *= .2*(1.-.5*or); gOla = normalize(n0 - T1*w.x - T2*w.y); gRug = mix(.05,.23,smoothstep(.4,60.,x)); }
  vec3 L = luzSuelo(vP, vw, n0, n, al, agua, so, p.z); if(uAgua == 1 && uNubP.x > 0.){ float mu = dot(n0,uSol), no = 1.-smoothstep(-.14,.02,mu); if(no > 0.){ vec3 qk = uNubR*(vP-uCen)*.001; float e = texture(tLuces, qk).r; e = pow(e, 2.6); vec3 v1 = textureLod(tVol, qk/61., 0.).rgb, v2 = textureLod(tVol, qk/19., 0.).rgb; e *= .12 + 2.2*smoothstep(.36,.72,v1.b)*smoothstep(.2,.65,v2.r) + 5.*smoothstep(.62,.8,v2.b*.6+v1.r*.5); float gr = d < 60000. ? mix(.25+1.5*step(.8, fract(sin(dot(floor(vU*vI.w*1.7), vec2(12.9898,78.233)))*43758.5453)), 1., smoothstep(8000.,60000.,d)) : 1.; L += vec3(1.,.68,.36)*e*no*.05*gr*sombraNube(vP); } }
  o = vec4(L, min(d*.001, 6.4e4)); }`;

// de lejos caben más losetas: ahí se pide más detalle
const masK = l => l < 3 ? 2.2 : l < 5 ? 1.6 : l < 7 ? 1.25 : 1;
// ───── gestor de losetas ─────
export class Losetas {
  constructor(mo, { n = 320, K = 2.1, porCuadro = 4 } = {}) {
    this.fK = 1; /* baja sola si no caben las losetas que hacen falta */ this.mo = mo; const g = mo.g; n = Math.min(n, mo.maxCapas); this.n = n; this.K = K; this.porCuadro = porCuadro; this.cuadro = 0; this.libres = [...Array(n).keys()].reverse(); this.duenos = new Array(n).fill(null); this.cola = []; const o = { w: G, h: G, n };
    this.alt = mo.arr({ ...o, f: 'rgba8', filtro: 'cerca' }); this.pen = mo.arr({ ...o, f: 'rgba8' }); this.col = mo.arr({ ...o, f: 'rgba8' }); this.som = mo.arr({ ...o, f: 'rgba8' });
    this.tH = mo.tex({ w: G, h: G, f: mo.f32 ? 'r32f' : 'r16f', filtro: 'cerca' }); this.tX = mo.tex({ w: G, h: G, f: 'rgba8', filtro: 'cerca' }); this.f1 = mo.marco([this.tH, this.tX]); this.f2 = mo.capas([this.alt, this.pen, this.col]); this.f3 = mo.capas([this.som]);
    const TRIV = 'void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2.-1., 1., 1.); }'; this.pH = mo.prog('horno-altura', TRIV, HORNO_H); this.pC = mo.prog('horno-color', TRIV, HORNO_C); this.pS = mo.prog('horno-sombra', TRIV, HORNO_S); this.pD = mo.prog('terreno', GLSL_LOSETA_V, GLSL_LOSETA_F);
    // malla con faldas
    const vs = [], ix = [], N = GR + 1, id = (x, y) => y * N + x; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) vs.push(x, y, 0); for (let y = 0; y < GR; y++) for (let x = 0; x < GR; x++) { const a = id(x, y), b = id(x + 1, y), c = id(x, y + 1), d = id(x + 1, y + 1); ix.push(a, c, b, b, c, d); } const borde = []; for (let i = 0; i < GR; i++) borde.push([i, 0]); for (let i = 0; i < GR; i++) borde.push([GR, i]); for (let i = GR; i > 0; i--) borde.push([i, GR]); for (let i = GR; i > 0; i--) borde.push([0, i]); const b0 = vs.length / 3; borde.forEach(([x, y]) => vs.push(x, y, 1)); borde.forEach(([x, y], i) => { const j = (i + 1) % borde.length, a = id(x, y), b = id(borde[j][0], borde[j][1]); ix.push(a, b, b0 + i, b, b0 + j, b0 + i); });
    this.max = 700; this.inst = new Float32Array(this.max * 16); this.bi = mo.buf(this.inst, g.ARRAY_BUFFER, g.DYNAMIC_DRAW); const at = [1, 2, 3, 4].map((q, i) => ({ n: q, k: 4, b: this.bi, paso: 64, off: i * 16, div: 1 })); this.malla = mo.malla({ attrs: [{ n: 0, k: 3, d: new Float32Array(vs) }, ...at], idx: new Uint16Array(ix) }); this.CU = new Float32Array(CARAS.flatMap(c => c.U)); this.CV = new Float32Array(CARAS.flatMap(c => c.V)); this.micro = micro(mo); this.copas = copas(mo); this.base = null;
  }
  // elige las losetas visibles. cam: posición de la cámara fija al cuerpo; pl: planos del cono de visión (normal hacia dentro, por el origen)
  elige(m, cam, pl, { K = this.K, lmax = 99, vecino = 0 } = {}) { // vecino: metros alrededor de la cámara que se hornean aunque queden a su espalda, para poder girar la vista sin huecos
    const L = []; K *= this.fK; if (!m.listo) return L; if (!m.raices) m.raices = CARAS.map((_, f) => new Nodo(m, f, 0, 0, 0)); m.uso = this.cuadro; const R = m.c.r, D = V.largo(cam), u = V.por(cam, 1 / D), Rb = R + this.fondo(m, u, D - R), hz = Math.acos(limita(Rb / D, -1, 1)), tope = Math.min(lmax, m.E.lmax);
    const tapa = n => n.l > 0 && Math.acos(limita(V.punto(u, n.n0), -1, 1)) - n.ang > hz + Math.acos(limita(Rb / (R + Math.max(n.b, 0) + 1), -1, 1)) + .002, atras = n => { const q = V.menos(n.p, cam); for (const p of pl) if (V.punto(q, p) < -n.rad) return true; return false; };
    // baja por el árbol. Un hijo que todavía no está horneado se dibuja «prestado», con el cuarto que le toca de la textura de su padre: así nunca hay huecos ni hace falta hornear lo que no se ve
    const ve = n => { n.uso = this.cuadro; if (n.fina !== !!m.suelo.fino[n.f] && n.l > 6) n.mide(); n.d = Math.max(0, V.dist(cam, n.p) - n.rad); if (n.capa < 0) { this.cola.push(n); return; } if (n.ver !== m.ver) this.cola.push(n); if (tapa(n)) return; const oc = n.oc = atras(n); if (oc && n.d > vecino) return;
      if (n.l >= tope || n.d >= K * masK(n.l) * n.lado) { if (!oc) L.push(n); return; }
      for (const c of n.hijos()) { if (c.capa >= 0) { ve(c); continue; } c.d = Math.max(0, V.dist(cam, c.p) - c.rad); if (tapa(c)) continue; c.oc = oc || atras(c); if (c.oc && c.d > vecino) continue; c.uso = this.cuadro; this.cola.push(c); if (!c.oc) L.push(c); } };
    for (const r of m.raices) ve(r); return L;
  }
  // la altura más baja del suelo alrededor de la cámara: lo que tapa el horizonte. Con el mínimo de todo el mundo se dibujaría mucho terreno que no se ve
  fondo(m, u, alto) {
    if (m.id === 'tierra') return 0; const glo = Math.min(0, m.E.lo * .6); if (!m.lim || alto > m.c.r * .05) return glo; const c = m.fon; if (c && V.punto(c.u, u) > 1 - 2e-6) return c.v; let v = 1e9; const X = V.perp(u), Y = V.cruz(u, X), ver = d => { const [f, s, t] = caraDe(d), i = limita((s * .5 + .5) * 64 | 0, 0, 63), j = limita((t * .5 + .5) * 64 | 0, 0, 63); v = Math.min(v, m.lim[f][6][0][j * 64 + i]); }; ver(u); for (const a of [.02, .042, .064, .086]) for (let k = 0; k < 12; k++) { const q = k * Math.PI / 6 + a * 20; ver(V.norma(V.mas(u, V.mas(V.por(X, Math.cos(q) * a), V.por(Y, Math.sin(q) * a))))); } v = Math.max(glo, v - (m.E.rug || 10) * 3 - 30); m.fon = { u: u.slice(), v }; return v;
  }
  capaLibre() { if (this.libres.length) return this.libres.pop(); let b = -1, bu = Infinity; for (let i = 0; i < this.n; i++) { const d = this.duenos[i]; if (d.uso < this.cuadro - 1 && d.uso - d.l * .001 < bu) { bu = d.uso - d.l * .001; b = i; } } if (b >= 0) { const d = this.duenos[b]; d.capa = -1; d.ver = -1; } return b; }
  hornea(solDe, max = this.porCuadro) { // solDe(m) → dirección del Sol fija al cuerpo
    const C = this.cola; this.cola = []; if (!C.length) { this.pend = 0; return this.refresca(solDe, Math.max(1, max >> 1)); } C.sort((a, b) => (a.capa < 0 ? 0 : 1) - (b.capa < 0 ? 0 : 1) || (a.oc ? 1.6 : 0) + a.l * .15 + Math.log2(1 + a.d / a.lado) - (b.oc ? 1.6 : 0) - b.l * .15 - Math.log2(1 + b.d / b.lado)); let k = 0, sin = 0; const vis = new Set(); for (const n of C) { if (k >= max) break; if (vis.has(n)) continue; vis.add(n); if (n.capa < 0) { if (sin) continue; const c = this.capaLibre(); if (c < 0) { sin = 1; continue; } n.capa = c; this.duenos[c] = n; } this.cuece(n, solDe(n.m)); k++; } this.pend = C.length - k; if (sin) this.fK = Math.max(.4, this.fK * .96); else if (this.fK < 1 && this.cuadro % 8 === 0) { let q = this.libres.length; for (const d of this.duenos) if (d && d.uso < this.cuadro - 1) q++; if (q > this.n * .2) this.fK = Math.min(1, this.fK * 1.02); } return k;
  }
  refresca(solDe, max) { let k = 0; const cos = .99999; for (let i = 0; i < this.n && k < max; i++) { const j = this.ci = ((this.ci || 0) + 1) % this.n, n = this.duenos[j]; if (!n || n.uso < this.cuadro - 1 || !n.sol) continue; const s = solDe(n.m); if (V.punto(s, n.sol) < cos) { this.sombra(n, s); k++; } } return k; }
  cuece(n, sol) {
    const mo = this.mo, g = mo.g, m = n.m, E = m.E, F = CARAS[n.f], d = n.lado / TX, S = SUELO[m.id], oct = E.oct.filter(o => pesoOct(o.L, d) > 0), cra = E.cra.filter(c => pesoCra(c.L, d) > 0), R = E.R; mo.est({}); mo.en(this.f1);
    const iO = new Int32Array(54), fO = new Float32Array(54), pO = new Float32Array(72), rO = new Float32Array(18), iC = new Int32Array(42), fC = new Float32Array(42), pC = new Float32Array(56), qC = new Float32Array(14); const pone = (o, k, I, W) => { const M = GIROS[o.M], q = R / o.L; for (let a = 0; a < 3; a++) { const x = (M[a * 3] * n.n0[0] + M[a * 3 + 1] * n.n0[1] + M[a * 3 + 2] * n.n0[2]) * q, fl = Math.floor(x); I[k * 3 + a] = fl; W[k * 3 + a] = x - fl; } };
    oct.forEach((o, k) => { pone(o, k, iO, fO); pO.set([R / o.L, o.a, o.m, pesoOct(o.L, d)], k * 4); rO[k] = o.rd; }); cra.forEach((c, k) => { pone(c, k, iC, fC); pC.set([R / c.L, c.L, pesoCra(c.L, d), c.p], k * 4); qC[k] = c.q; });
    const xb = (n.s * .5 + .5) * 256 + 1.5, yb = (n.t * .5 + .5) * 256 + 1.5, fi = m.meta.n ? m.fino(n.f) : null, N = m.meta.n || 0, dif = Math.log2(N / TX) - n.l, mip = Math.max(0, Math.round(dif)); let kF = 0, xf = 0, yf = 0; if (fi && mip <= 2) { const e = Math.pow(2, -mip); xf = ((n.s * .5 + .5) * N + 2) * e - .5; yf = ((n.t * .5 + .5) * N + 2) * e - .5; kF = N * .5 * e; }
    const tierra = m.id === 'tierra', B = tierra ? this.zonaBase(n) : null, bu = B ? { tBa: this.base.a, tBb: this.base.b, tBc: this.base.c, uE: this.base.E, uN: this.base.N, uB: [B[0], B[1], 1, 0] } : { uB: [0, 0, 0, 0], uE: [0, 0, 0], uN: [0, 0, 0] }; const com = { uU: F.U, uV: F.V, uC0: n.c0, uM: n.k, uR: R, uTierra: tierra ? 1 : 0, ...bu };
    mo.usa(this.pH, { ...com, uAlt: [E.lo, E.hi, E.res, E.rug || 1], tBasto: m.basto, tFino: fi, iB: [Math.floor(xb), Math.floor(yb)], fB: [xb - Math.floor(xb), yb - Math.floor(yb)], oB: [n.f % 3 * 260, (n.f / 3 | 0) * 260], iF: [Math.floor(xf), Math.floor(yf)], fF: [xf - Math.floor(xf), yf - Math.floor(yf)], kF, uMip: mip, uS1: [S.bl, S.ero, S.cr, 1], nO: oct.length, nC: cra.length, iO, fO, pO, rO, iC, fC, pC, qC }); mo.llena();
    if (!m.rango) { const z = (E.rug || 10) * 6 + (E.res || 0) + 30; m.rango = [E.lo - z, E.hi + z]; } mo.capa(this.f2, n.capa); const w = m.cubo ? m.cubo.w : 1; mo.usa(this.pC, { ...com, tH: this.tH, tX: this.tX, tCol: m.cubo, uHayCol: m.cubo ? 1 : 0, uLod: Math.max(0, Math.log2(w / (TX * Math.pow(2, n.l)))), uCol: [m.cubo ? m.meta.esc : 1, S.fres, S.var, m.id === 'marte' ? -.18 : .12], uCon: m.id === 'marte' && m.cubo ? [.3 * m.meta.esc, .152 * m.meta.esc, .076 * m.meta.esc, 1.55] : [1, 1, 1, 0], uTono: TONO[m.id] || [.1, .1, .1], uRango: [...m.rango, 0, 0] }); mo.llena(); n.ver = m.ver; this.sombra(n, sol); if (n.h) n.h.forEach(h => { if (h.capa >= 0) h.sol = h.sol && [0, 0, 0]; });
  }
  zonaBase(n) { const b = this.base; if (!b || !b.a) return null; const p = V.por(V.menos(n.n0, b.u), n.m.c.r), x = V.punto(p, b.E), y = V.punto(p, b.N); return V.largo(p) - n.rad * 1.1 > 330000 ? null : [x, y]; }
  sombra(n, sol) {
    const mo = this.mo, F = CARAS[n.f], m = n.m;
    const p = n.padre, pp = p && p.padre, rel = (q, e) => { const s = Math.pow(2, n.l - q.l); return [q.capa, (n.i - q.i * s) / s, (n.j - q.j * s) / s, 1 / s]; }; mo.est({}); mo.capa(this.f3, n.capa); // no se puede leer la misma textura que se escribe: la sombra del padre se omite si coincide
    mo.usa(this.pS, { tAlt: this.alt, tSom: null, uPadre: -1, uU: F.U, uV: F.V, uC0: n.c0, uSun: sol, uL0: [n.capa, 0, 0, 1], uL1: p && p.capa >= 0 ? rel(p) : [-1, 0, 0, 1], uL2: pp && pp.capa >= 0 ? rel(pp) : [-1, 0, 0, 1], uRango: [...m.rango, 0, 0], uSol: [n.lado / m.c.r / (2 * n.k), m.anchoSol || .0093, 0, 0], uM: n.k, uR: m.c.r, uTex: n.lado / TX }); mo.llena(); n.sol = sol.slice();
  }
  // dibuja una lista ya elegida
  dibuja(m, L, cam, { VP, rot, luz, func, dMin = 0, dMax = Infinity, prog = this.pD, extra = {} }) {
    const g = this.mo.g, I = this.inst, K = this.K * this.fK; let k = 0; for (const n of L) { if (k >= this.max || n.d > dMax || V.dist(cam, n.p) + n.rad < dMin) continue; const o = V.menos(V.por(n.n0, m.c.r), cam), d1 = K * masK(n.l - 1) * n.lado * 2, ex = m.E.lmax - n.l > 1 ? 0 : Math.pow(2, m.E.lmax - n.l) * 16, p = n.padre, hay = p && p.capa >= 0, presta = n.capa < 0; if (presta && !hay) continue; I.set([o[0], o[1], o[2], n.k, n.c0[0], n.c0[1], n.c0[2], presta ? p.capa + .5 : n.capa, n.f + (((n.i * ex >> 4) & 3) * 4 + ((n.j * ex >> 4) & 3) + .5) / 32, n.l ? d1 * .72 : 1e30, n.l ? d1 : 2e30, Math.max(n.lado * .03, 2), hay ? p.capa : -1, (n.i & 1) * .5, (n.j & 1) * .5, Math.pow(2, m.E.lmax - n.l) * 16], k * 16); k++; }
    if (!k) return 0; g.bindBuffer(g.ARRAY_BUFFER, this.bi); g.bufferSubData(g.ARRAY_BUFFER, 0, I.subarray(0, k * 16)); const mt = MICRO[m.id] || [.32, .25]; this.mo.usa(prog, { uVP: VP, uRot: rot, uCU: this.CU, uCV: this.CV, uR: m.c.r, uRango: m.rango, tAlt: this.alt, tPen: this.pen, tCol: this.col, tSom: this.som, tMicro: this.micro, tCopas: this.copas, uMat: [mt[0], mt[1], 0, 0], uTexFin: m.c.r * MEDIO / Math.pow(2, m.E.lmax) / TX, uAgua: m.id === 'tierra' ? 1 : 0, uT: this.tiempo || 0, ...luz, ...extra }); this.mo.pinta(this.malla, k); return k;
  }
  olvida(m) { for (let i = 0; i < this.n; i++) { const d = this.duenos[i]; if (d && d.m === m) { d.capa = -1; this.duenos[i] = null; this.libres.push(i); } } m.raices = null; }
}
const TONO = { eros: [.2, .165, .13], bennu: [.042, .043, .046], encke: [.045, .043, .042], chury: [.062, .056, .05], halley: [.042, .04, .038] };
const MICRO = { luna: [.42, .3], mercurio: [.42, .3], tierra: [.2, .3], bennu: [.55, .3], marte: [.3, .22], europa: [.2, .1], encelado: [.22, .06], io: [.3, .2], titan: [.25, .15] };
// textura de grano fino que se repite: pendiente (rg), tono (b)
function micro(mo) {
  const n = 256, h = new Float32Array(n * n), al = (() => { let s = 12345; return () => (s = Math.imul(s ^ (s >>> 13), 1274126177) + 7919 | 0, ((s >>> 8) & 65535) / 65536); })(); for (let o = 2; o <= 6; o++) { const m = 1 << o, r = new Float32Array(m * m).map(al), A = Math.pow(.62, o - 2); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * m, Y = y / n * m, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), k = (p, q) => r[(q % m) * m + p % m]; h[y * n + x] += A * ((k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v - .5); } }
  for (let q = 0; q < 420; q++) { const cx = al() * n, cy = al() * n, r = 1.4 + Math.pow(al(), 4) * 9, e = r * .05; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x, y) / r; if (d < 1) { const k = ((Math.round(cy) + y + n) % n) * n + (Math.round(cx) + x + n) % n; h[k] += e * Math.sqrt(1 - d * d); } } } // piedritas
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = (a, b) => h[((y + b + n) % n) * n + (x + a + n) % n], i = (y * n + x) * 4; d[i] = limita(128 + (q(1, 0) - q(-1, 0)) * 620, 0, 255); d[i + 1] = limita(128 + (q(0, 1) - q(0, -1)) * 620, 0, 255); d[i + 2] = limita(128 + h[y * n + x] * 170, 0, 255); d[i + 3] = 255; } return mo.tex({ w: n, h: n, f: 'rgba8', data: d, mips: true, wrap: 'repite', aniso: 4 });
}
// copas de árboles vistas desde arriba: pendiente (rg), altura (b), tono de cada copa (a). Se repite por loseta fina
function copas(mo) {
  const N = 512, g = mo.g, T = mo.tex({ w: N, h: N, f: 'rgba8', mips: true, wrap: 'repite', aniso: 4 }), P = mo.prog('copas', TRI, `in vec2 uv; layout(location=0) out vec4 o; const float C = 17.; vec3 z3(vec2 p, float s){ p = mod(p, C); vec3 q = fract(vec3(p.xyx+s)*vec3(.1031,.1030,.0973)); q += dot(q, q.yxz+33.33); return fract((q.xxy+q.yzz)*q.zyx); }
vec2 alto(vec2 u){ vec2 p = u*C, i = floor(p), f = p-i; float m = 0., t = .5; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) for(int k=0;k<2;k++){ vec2 e = vec2(x,y); vec3 r = z3(i+e, float(k)*17.+3.); vec3 r2 = z3(i+e, float(k)*17.+9.); vec2 d = e+r.xy-f; float R = mix(.42,.86,r.z*r.z), l = length(d)/R; l += .13*sin(atan(d.y,d.x)*5.+r2.x*6.3)*l + .07*sin(atan(d.y,d.x)*11.+r2.z*6.3)*l; float h = l < 1. ? (.42+.58*r2.y)*(.35+.65*sqrt(1.-l*l)) : 0.; if(h > m){ m = h; t = r2.z; } } return vec2(m, t); }
void main(){ float e = 1.3/${N}.; vec2 a = alto(uv); float b = alto(uv+vec2(e,0.)).x, c = alto(uv+vec2(0.,e)).x; vec2 g = vec2(b-a.x, c-a.x)/e/C*.62; o = vec4(clamp(g/5.+.5,0.,1.), a.x, a.y); }`);
  const f = mo.marco([T]); mo.est({}); mo.en(f); mo.usa(P); mo.llena(); mo.mips(T); return T;
}
// mapas de satélite alrededor de la base
export async function cargaBase(mo, los, la, lo) { const u = [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)], E = V.norma(V.cruz([0, 1, 0], u)), N = V.cruz(u, E), b = los.base = { u, E, N }; const [a, c, d] = await Promise.all(['base-a', 'base-b', 'base-c'].map(k => imagen(URL_B + `mapas/${k}.webp`))); const T = im => mo.tex({ w: im.width, h: im.height, f: 'srgba8', img: im, mips: true, aniso: 4 }); b.b = T(c); b.c = T(d); b.a = T(a); b.img = { a, b: c }; return b; }
