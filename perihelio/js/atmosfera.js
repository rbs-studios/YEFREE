// Perihelio · atmósferas físicas: dispersión de Rayleigh, polvo o neblina, ozono, dispersión múltiple (tablas) y luz del Sol sobre suelo y naves
import { V, limita } from './base.js';
import { POR } from './cuerpos.js';

// coeficientes por kilómetro: R Rayleigh (escala HR) · M polvo que dispersa / E extinción del polvo (escala HM), g adelanto · O absorción con centro y ancho · capa: nubes que tapan (base, techo, extinción, borde)
export const AIRES = {
  tierra: { alto: 100, R: [.005802, .013558, .0331], HR: 8, M: [.0032, .0032, .0032], E: [.0036, .0036, .0036], HM: 1.25, g: [.78, .78, .78], O: [.00065, .001881, .000085], oz: [25, 15], suelo: .12 },
  marte: { alto: 90, R: [.00012, .00026, .0005], HR: 11, M: [.0212, .0178, .0121], E: [.0218, .0204, .0178], HM: 11, g: [.62, .68, .8], O: [0, 0, 0], oz: [25, 15], suelo: .2 },
  venus: { alto: 110, R: [.012, .03, .07], HR: 15.9, M: [.0016, .0014, .0009], E: [.0017, .0017, .0017], HM: 9, g: [.6, .6, .6], O: [.0002, .0012, .0052], oz: [30, 30], suelo: .12, capa: [49, 68, .85, 3], cc: [.9992, .994, .962], ct: [.2, .108, .036] },
  titan: { alto: 320, R: [.0003, .0007, .0017], HR: 21, M: [.0218, .0149, .0062], E: [.0224, .0184, .0150], HM: 48, g: [.55, .52, .5], O: [0, 0, 0], oz: [25, 15], suelo: .1 },
  triton: { alto: 60, R: [.0000045, .000007, .000013], HR: 14, M: [.0000085, .00001, .000014], E: [.0000085, .00001, .000014], HM: 9, g: [.4, .4, .4], O: [0, 0, 0], oz: [25, 15], suelo: .6 },
  pluton: { alto: 160, R: [.000008, .000013, .000026], HR: 40, M: [.00001, .000014, .000024], E: [.00001, .000014, .000024], HM: 30, g: [.5, .5, .5], O: [0, 0, 0], oz: [25, 15], suelo: .5 },
  jupiter: { alto: 260, R: [.00042, .00062, .00098], HR: 27, M: [.004, .0036, .0028], E: [.0042, .0042, .0042], HM: 14, g: [.6, .6, .6], O: [0, 0, 0], oz: [25, 15], suelo: .5 },
  saturno: { alto: 420, R: [.00026, .00036, .00055], HR: 59, M: [.003, .0027, .002], E: [.0031, .0031, .0031], HM: 30, g: [.6, .6, .6], O: [0, 0, 0], oz: [25, 15], suelo: .5 },
  urano: { alto: 260, R: [.001, .0024, .0055], HR: 28, M: [.0014, .0018, .002], E: [.0026, .0019, .002], HM: 20, g: [.6, .6, .6], O: [.0016, .0002, 0], oz: [30, 60], suelo: .5 },
  neptuno: { alto: 220, R: [.0011, .0026, .0061], HR: 20, M: [.001, .0014, .0018], E: [.0024, .0016, .0018], HM: 16, g: [.6, .6, .6], O: [.0022, .0004, 0], oz: [30, 50], suelo: .4 }
};
// ───── GLSL del medio y de las tablas ─────
export const GLSL_AIRE = `
#define PI 3.14159265359
uniform float uRk, uTk, uHR, uHM; uniform vec3 uBR, uBM, uBE, uBO, uGm, uCapaC; uniform vec2 uOz; uniform vec4 uCapa;
void medio(float h, out vec3 sR, out vec3 sM, out vec3 ext){ h = max(h, 0.); float a = exp(-h/uHR), b = exp(-h/uHM); sR = uBR*a; sM = uBM*b; ext = sR + uBE*b + uBO*max(0., 1.-abs(h-uOz.x)/uOz.y); if(uCapa.z > 0.){ float k = smoothstep(uCapa.x-uCapa.w, uCapa.x+uCapa.w, h)*(1.-smoothstep(uCapa.y-uCapa.w, uCapa.y+uCapa.w, h)); sM += uCapaC*uCapa.z*k; ext += uCapa.z*k; } }
vec2 esfera(vec3 o, vec3 d, float r){ float b = dot(o,d), c = dot(o,o)-r*r, q = b*b-c; if(q < 0.) return vec2(1e9,-1e9); q = sqrt(q); return vec2(-b-q, -b+q); }
float fR(float c){ return .0596831*(1.+c*c); }
vec3 fM(float c, vec3 g){ vec3 g2 = g*g; return .1193662*(1.-g2)*(1.+c*c)/((2.+g2)*pow(max(1.+g2-2.*g*c, 1e-4), vec3(1.5))); }
`;
const TABLA_T = GLSL_AIRE + `in vec2 uv; layout(location=0) out vec4 o;
void main(){ float H = sqrt(uTk*uTk-uRk*uRk), rho = H*uv.y, r = sqrt(rho*rho+uRk*uRk), d0 = uTk-r, d1 = rho+H, d = d0+uv.x*(d1-d0), mu = d <= 0. ? 1. : clamp((H*H-rho*rho-d*d)/(2.*r*d), -1., 1.); vec3 t = vec3(0.); float n = 48., dt = d/n; for(float i=0.;i<n;i++){ float s = (i+.5)*dt, h = sqrt(r*r+s*s+2.*r*mu*s)-uRk; vec3 a,b,e; medio(h,a,b,e); t += e*dt; } o = vec4(exp(-t), 1.); }`;
export const GLSL_TRANS = `
uniform sampler2D tTrans, tMulti, tIrr; uniform float uAng;
vec3 trans(float h, float mu){ float r = uRk+max(h,0.), H = sqrt(uTk*uTk-uRk*uRk), rho = sqrt(max(0., r*r-uRk*uRk)), d = max(0., -r*mu+sqrt(max(0., r*r*(mu*mu-1.)+uTk*uTk))), d0 = uTk-r, d1 = rho+H; return texture(tTrans, vec2((d-d0)/max(d1-d0,1e-4), rho/H)*vec2(255./256.,63./64.)+vec2(.5/256.,.5/64.)).rgb; }
float horizonte(float h, float mu){ float r = uRk/(uRk+max(h,0.)); float mh = -sqrt(max(0., 1.-r*r)); return smoothstep(-uAng*1.2, uAng*1.2, mu-mh); }
vec3 multi(float h, float mu){ return texture(tMulti, vec2(mu*.5+.5, h/(uTk-uRk))*(31./32.)+.5/32.).rgb; }
`;
const TABLA_M = GLSL_AIRE + GLSL_TRANS + `in vec2 uv; uniform float uAlb; uniform vec3 uCapaT; layout(location=0) out vec4 o;
void main(){ vec2 q = clamp((uv-.5/32.)*32./31., 0., 1.); float ms = q.x*2.-1., h = max(q.y*(uTk-uRk), .001), r = uRk+h; vec3 S = vec3(sqrt(max(0.,1.-ms*ms)), ms, 0.), O = vec3(0.,r,0.), L = vec3(0.), F = vec3(0.);
  for(int i=0;i<8;i++) for(int j=0;j<8;j++){ float a = (float(i)+.5)*.785398, ct = 1.-2.*(float(j)+.5)/8., st = sqrt(1.-ct*ct); vec3 d = vec3(st*cos(a), ct, st*sin(a)); vec2 g = esfera(O,d,uRk), t = esfera(O,d,uTk); float m = g.x > 0. && g.x < 1e8 ? g.x : t.y; vec3 T = vec3(1.), l = vec3(0.), f = vec3(0.); float n = 24., s0 = 0.;
    for(float k=0.;k<n;k++){ float s1 = m*pow((k+1.)/n, 1.5), s = (s0+s1)*.5, dt = s1-s0; s0 = s1; vec3 p = O+d*s; float R = length(p), hh = R-uRk, mu = dot(p,S)/R; vec3 a1,b1,e; medio(hh,a1,b1,e); vec3 sc = a1+b1, Te = exp(-e*dt), I = (vec3(1.)-Te)/max(e,vec3(1e-9)); l += T*sc*I*trans(hh,mu)*horizonte(hh,mu)*(.25/PI); f += T*sc*I; T *= Te; }
    if(g.x > 0. && g.x < 1e8){ vec3 p = O+d*m; float mu = dot(normalize(p),S); l += T*trans(0.,mu)*horizonte(0.,mu)*max(mu,0.)*uAlb/PI; } L += l/64.; F += f/64.; }
  o = vec4(L*4.*PI/4./PI/(vec3(1.)-min(F, vec3(.985))), 1.);
  if(uCapa.z > 0.){ float x = (h-uCapa.x+uCapa.w)/(uCapa.y-uCapa.x+uCapa.w*2.), m0 = pow(clamp((ms+.09)/1.09,0.,1.), 1.4); vec3 M = uCapaT*m0/PI*(1.+3.*clamp(x,0.,1.)); o.rgb = mix(max(M,o.rgb), o.rgb, smoothstep(.5,.95,x)); } } // bajo una capa de nubes espesa llega luz difusa teñida, sin Sol directo`;
// avance por el aire: devuelve luz añadida y transmitancia; dt crece con la distancia cuando la cámara está dentro
export const GLSL_MARCHA = `
vec3 marcha(vec3 O, vec3 d, float t0, float t1, vec3 S, float n, float pot, float azar, out vec3 T, float corte, float Tc){
  T = vec3(1.); vec3 L = vec3(0.); float c = dot(d,S), fr = fR(c), s0 = 0., len = t1-t0; vec3 fm = fM(c,uGm);
  for(float k=0.;k<n;k++){ float s1 = len*pow((k+1.)/n, pot), dt = s1-s0, s = t0+s0+dt*azar; s0 = s1; vec3 p = O+d*s; float R = length(p), h = R-uRk, mu = dot(p,S)/R; vec3 a,b,e; medio(h,a,b,e); vec3 Te = exp(-e*dt), I = (vec3(1.)-Te)/max(e,vec3(1e-9)), li = (a*fr+b*fm)*trans(h,mu)*horizonte(h,mu)*eclipse(p) + (a+b)*multi(h,mu); L += T*li*I*(s > corte ? Tc : 1.); T *= Te; }
  return L; }
`;
const TABLA_I = GLSL_AIRE + GLSL_TRANS + `float eclipse(vec3 p){ return 1.; }
` + GLSL_MARCHA + `in vec2 uv; layout(location=0) out vec4 o;
void main(){ float ms = clamp((uv.x-.5/64.)*64./63.,0.,1.)*1.3-.3, h = clamp((uv.y-.5/16.)*16./15.,0.,1.); h = h*h*(uTk-uRk)+.001; vec3 S = vec3(sqrt(max(0.,1.-ms*ms)), ms, 0.), O = vec3(0.,uRk+h,0.), E = vec3(0.); for(int i=0;i<10;i++) for(int j=0;j<6;j++){ float a = (float(i)+.5)*.628318, ct = sqrt((float(j)+.5)/6.), st = sqrt(1.-ct*ct); vec3 d = vec3(st*cos(a), ct, st*sin(a)), T; E += marcha(O, d, 0., esfera(O,d,uTk).y, S, 20., 1.6, .5, T, 1e9, 1.)*PI/60.; } o = vec4(E, 1.); }`;

// ───── luz sobre superficies ─────
export const GLSL_LUZ = GLSL_AIRE + GLSL_TRANS + `
uniform vec3 uSol, uSolE, uCen, uDif, uDifE, uTenue, uSuT; uniform float uR0; uniform int uAire; uniform vec4 uEcl[3]; uniform vec4 uSomN; uniform mat4 uSomM; uniform sampler2DShadow tSomN; uniform samplerCube tNub; uniform mat3 uNubR; uniform vec4 uNubP; uniform highp sampler3D tVol; uniform vec3 uBaseN; uniform highp sampler3D tSonda; uniform mat3 uCieM; uniform vec4 uFue[2]; uniform vec3 uFueC[2]; uniform vec4 uFocP[4]; uniform vec3 uFocD[4]; uniform int uFocN; vec3 gOla = vec3(0.); float gRug = .1;
// luz del cielo en una dirección: mapa octaédrico con el cenit en el centro, así la costura queda bajo el suelo; cada capa es más borrosa (4 y 5: luz difusa)
vec2 aOcta(vec3 v){ v /= abs(v.x)+abs(v.y)+abs(v.z); return (v.z < 0. ? (1.-abs(v.yx))*vec2(v.x < 0. ? -1. : 1., v.y < 0. ? -1. : 1.) : v.xy)*.5+.5; }
vec3 cieloD(vec3 d, float l){ return textureLod(tSonda, vec3(aOcta(uCieM*d), (min(l,5.)+.5)/6.), 0.).rgb; }
// fracción del disco solar que deja ver otro cuerpo
float eclipseM(vec3 P){ float v = 1.; for(int i=0;i<3;i++){ if(uEcl[i].w <= 0.) continue; vec3 q = uEcl[i].xyz-P; float d = length(q), b = dot(q,uSol); if(b <= 0.) continue; float a = uEcl[i].w/d, th = length(q-uSol*b)/d; v *= mix(max(0., 1.-a*a/(uAng*uAng)), 1., smoothstep(abs(a-uAng), a+uAng, th)); } return v; }
float eclipse(vec3 p){ return 1.; }
vec2 arriba(vec3 P){ vec3 q = P-uCen; float r = length(q); return vec2(r-uR0, dot(q,uSol)/r); }
float sombraNube(vec3 P){ if(uNubP.x <= 0.) return 1.; vec3 q = P-uCen; float r = length(q), R = uR0+2300.; if(r > R) return 1.; float b = dot(q,uSol), t = -b+sqrt(max(0.,b*b-r*r+R*R)); vec3 k = uNubR*(q+uSol*t)*.001; float c = textureLod(tNub, k, 0.).r, kb = smoothstep(330., 90., length(k-uBaseN*uRk)); if(kb > 0.) c = mix(c, clamp(uNubP.y + (textureLod(tVol, k/67.+.37, 0.).b-.5)*1.15, 0., .8), kb); if(c < .05) return 1.; vec3 e = k + vec3(uNubP.z*.006,0.,uNubP.z*.003); float s = textureLod(tVol, e/8.7, 0.).r*.62 + textureLod(tVol, e/3.1+.37, 0.).r*.38, um = 1.-smoothstep(.05,.95,c)*.86; return exp(-clamp((s*1.18-um*.72)/.3,0.,1.)*mix(1.6,3.2,c)); }
vec3 solEn(vec3 P){ vec3 E = uSolE*eclipseM(P); vec2 a = arriba(P); if(uAire == 1) return E*trans(a.x*.001, a.y)*horizonte(a.x*.001, a.y)*sombraNube(P); float r = uR0/(uR0+max(a.x,0.)); return E*smoothstep(-uAng, uAng, a.y+sqrt(max(0.,1.-r*r))); }
vec3 cieloE(vec3 P, vec3 n){ if(uAire == 0) return vec3(0.); vec2 a = arriba(P); float h = a.x*.001; vec3 u = normalize(P-uCen); return uSolE*texture(tIrr, vec2(clamp((a.y+.3)/1.3,0.,1.)*63./64.+.5/64., sqrt(clamp(h/(uTk-uRk),0.,1.))*15./16.+.5/16.)).rgb*(.55+.45*dot(n,u)); }
float sombraNave(vec3 P){ if(uSomN.x <= 0.) return 1.; vec4 q = uSomM*vec4(P,1.); vec3 c = q.xyz*.5+.5; if(any(lessThan(c,vec3(.002))) || any(greaterThan(c,vec3(.998)))) return 1.; float s = 0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) s += texture(tSomN, vec3(c.xy+vec2(x,y)*uSomN.y, c.z-uSomN.z)); return s/9.; }
float ggx(float nh, float a){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float visG(float nl, float nv, float a){ float k = a*.5; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
// luz del fuego de los motores y de los focos de la base
vec3 fuegoE(vec3 P, vec3 n){ vec3 E = vec3(0.); for(int i=0;i<2;i++){ if(uFueC[i].r+uFueC[i].g+uFueC[i].b <= 0.) continue; vec3 q = uFue[i].xyz-P; float d2 = dot(q,q), l = sqrt(d2); E += uFueC[i]*max(0.,dot(n,q)/l*.85+.15)/(d2+uFue[i].w*uFue[i].w); }
  for(int i=0;i<uFocN;i++){ vec3 q = uFocP[i].xyz-P; float d2 = dot(q,q); q /= sqrt(d2); E += vec3(1.,.965,.89)*(uFocP[i].w*max(0.,dot(n,q)*.94+.06)*smoothstep(.5,.9,-dot(q,uFocD[i]))/(d2+30.)); } return E; } // también los focos de la base
vec3 luzSuelo(vec3 P, vec3 vw, vec3 up, vec3 n, vec3 al, float agua, vec2 so, float bri){
  vec3 E = solEn(P); float so1 = so.x*sombraNave(P), m0 = max(dot(n,uSol),0.), mv = max(dot(n,vw),.03); vec3 dif = uDifE*max(dot(n,uDif),0.) + uSuT*(.5+.5*dot(n,vw)); // uSuT: luz de las estrellas
  if(uAire == 0){ float ca = clamp(dot(vw,uSol),-1.,1.), a = acos(ca), L = clamp(1.-a*.55,0.,1.), f = mix(m0, 1.7*m0/(m0+mv), L)*(1.+.55*exp(-a/.11)); return al/PI*(E*f*so1 + dif*so.y + uSolE*1.2e-5 + fuegoE(P,n)); }
  vec3 S = cieloE(P,n)*so.y, c = al/PI*(E*m0*so1 + S + dif + fuegoE(P,n)); if(agua < .02) return c;
  // agua: brillo del Sol, reflejo del cielo y color del fondo
  vec3 na = gOla, h = normalize(uSol+vw); float nv = max(dot(na,vw),.03), nl = max(dot(na,uSol),0.), rg = gRug, F = .02+.98*pow(1.-nv,5.)/(1.+rg*9.); vec3 R = reflect(-vw,na); float ru = dot(R,up), rm = .04+rg*1.7; if(ru < rm) R = normalize(R+up*(rm-ru)); /* con oleaje, el mar lejano refleja cielo más alto */ vec3 cw = al/PI*(E*max(dot(up,uSol),0.)*so1+S)*.92*(1.-F) + cieloD(R, 1.+rg*7.)*F; float a2 = max(rg*rg,.0009), Fh = .02+.98*pow(1.-max(dot(h,vw),0.),5.); cw += E*so1*nl*ggx(max(dot(na,h),0.),a2)*visG(max(nl,.03),nv,a2)*Fh; return mix(c, cw, agua); }
`;

// ───── tablas en JavaScript ─────
export class Aires {
  constructor(mo) { this.mo = mo; const T = 'out vec2 uv;\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p*2.-1., 1., 1.); }'; this.pT = mo.prog('aire-trans', T, TABLA_T); this.pM = mo.prog('aire-multi', T, TABLA_M); this.pI = mo.prog('aire-irr', T, TABLA_I); this.m = new Map(); }
  de(id) { // tablas de un mundo (se calculan una vez)
    const A = AIRES[id]; if (!A) return null; let t = this.m.get(id); if (t) return t; const mo = this.mo, R = POR[id].r / 1000, u = { uRk: R, uTk: R + A.alto, uHR: A.HR, uHM: A.HM, uBR: A.R, uBM: A.M, uBE: A.E, uBO: A.O, uGm: A.g, uOz: A.oz, uCapa: A.capa || [0, 0, 0, 0], uCapaC: A.cc || [0, 0, 0], uAng: .0047 }; const n = (w, h) => mo.tex({ w, h, f: 'rgba16f' }); t = { A, u, trans: n(256, 64), multi: n(32, 32), irr: n(64, 16) }; mo.est({});
    const hace = (tx, p, x) => { const F = mo.marco([tx]); mo.en(F); mo.usa(p, { ...u, ...x }); mo.llena(); mo.borraMarco(F); }; hace(t.trans, this.pT, {}); hace(t.multi, this.pM, { tTrans: t.trans, tMulti: null, uAlb: A.suelo, uCapaT: A.ct || [0, 0, 0] }); hace(t.irr, this.pI, { tTrans: t.trans, tMulti: t.multi }); t.un = { ...u, tTrans: t.trans, tMulti: t.multi, tIrr: t.irr }; this.m.set(id, t); return t;
  }
}
// transmitancia calculada en el procesador (para luces y exposición)
export function transCPU(id, h, mu) { const A = AIRES[id]; if (!A) return [1, 1, 1]; const R = POR[id].r / 1000, r = R + Math.max(h / 1000, 0), T = R + A.alto; if (r >= T && mu >= 0) return [1, 1, 1]; if (mu < 0 && r * Math.sqrt(1 - mu * mu) < R) return [0, 0, 0]; const q = r * r * (mu * mu - 1) + T * T; if (q < 0) return [1, 1, 1]; const L = -r * mu + Math.sqrt(q), n = 24, t = [0, 0, 0]; for (let i = 0; i < n; i++) { const s = (i + .5) / n * L, hh = Math.max(0, Math.sqrt(r * r + s * s + 2 * r * mu * s) - R), a = Math.exp(-hh / A.HR), b = Math.exp(-hh / A.HM), o = Math.max(0, 1 - Math.abs(hh - A.oz[0]) / A.oz[1]), c = A.capa && hh > A.capa[0] && hh < A.capa[1] ? A.capa[2] : 0; for (let k = 0; k < 3; k++) t[k] += (A.R[k] * a + A.E[k] * b + A.O[k] * o + c) * L / n; } return t.map(x => Math.exp(-x)); }
