/* Golazo · animaciones y esqueleto (sin three.js: también corre fuera del navegador para probar partidos)
   Animaciones: Gameplay Football (dominio público) y CMU mocap (mocap.cs.cmu.edu, NSF EIA-0196217). */
import { lim, mez, suave, qMul, qMulInv, qMez, qRot, qRotInv, qEje, qNorm } from './golazo-mate.js';

// ───────── partes del cuerpo (las mismas para la animación y para la física) ─────────
export const PELVIS=0,VIENTRE=1,PECHO=2,CABEZA=3,BRAZOI=4,ANTEI=5,BRAZOD=6,ANTED=7,MUSLOI=8,PIERNAI=9,PIEI=10,MUSLOD=11,PIERNAD=12,PIED=13,NP=14;
export const PADRE=[-1,0,1,2,2,4,2,6,0,8,9,0,11,12];
const ESPEJO=[0,1,2,3,6,7,4,5,11,12,13,8,9,10];
const D13=[0,-1,-2,2,3,4,5,6,7,8,9,10,11,12];   // de qué parte del clip sale cada una (-1 y -2: mitades del torso)

export async function descomprime(url,avance){
  const r=await fetch(url); if(!r.ok) throw new Error('No se pudo cargar '+url+' ('+r.status+')');
  let b=await r.arrayBuffer(); const u=new Uint8Array(b);
  if(u[0]===0x1f&&u[1]===0x8b){
    if(typeof DecompressionStream!=='undefined') b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    else { const f=await import('three/addons/libs/fflate.module.js'); const s=f.gunzipSync(u); b=s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength); }
  }
  avance&&avance(); return b;
}
export function cabecera(b){ const n=new DataView(b).getUint32(4,true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),8+n]; }
export const TIPO={uint16:Uint16Array,int16:Int16Array,uint8:Uint8Array,int8:Int8Array};

// ───────── animaciones ─────────
export const CLIP=Object.create(null);
let FQ=null, FR=null;   // todos los cuadros: rotaciones (14×4) y raíz (3)
export function leerAnim(b){
  const [h,o]=cabecera(b), n=h.n, q=new Int16Array(b,o,n*52), r=new Int16Array(b,o+n*104,n*3);
  const Q=new Int16Array(n*52), Rr=new Int16Array(n*3);
  for(let c=0;c<52;c++){ let a=0; for(let i=0;i<n;i++){ a=(a+q[c*n+i])<<16>>16; Q[i*52+c]=a; } }
  for(let c=0;c<3;c++){ let a=0; for(let i=0;i<n;i++){ a=(a+r[c*n+i])<<16>>16; Rr[i*3+c]=a; } }
  FQ=new Float32Array(n*NP*4); FR=new Float32Array(n*3); const I=[0,0,0,1];
  for(let i=0;i<n;i++){
    for(let p=0;p<NP;p++){ const s=D13[p], d=(i*NP+p)*4;
      if(s>=0){ for(let k=0;k<4;k++) FQ[d+k]=Q[i*52+s*4+k]/32767; qNorm(FQ,d); }
      else { const m=[0,1,2,3].map(k=>Q[i*52+4+k]/32767); qMez(FQ,d,I,0,m,0,.5); } }
    for(let k=0;k<3;k++) FR[i*3+k]=Rr[i*3+k]/4000;
  }
  for(const [nom,nc,,,ini] of h.clips){ const g={lado45:45,corre45:45,lado135:135,lado45i:-45,corre45i:-45,lado135i:-135}[nom]; if(g){ const r=[0,0,0,1]; qEje(r,0,0,1,0,g*Math.PI/180); for(let i=0;i<nc;i++) qMul(FQ,(ini+i)*NP*4,r,0,FQ,(ini+i)*NP*4); } }
  for(const [nom,nc,dt,lazo,ini,t] of h.clips) CLIP[nom]={nom,n:nc,dt,lazo,ini,dur:(nc-1)*dt,toque:t.map(a=>({t:a[0],x:a[1],y:a[2],z:a[3],parte:a[4]})),avance:[FR[(ini+nc-1)*3]-FR[ini*3],FR[(ini+nc-1)*3+2]-FR[ini*3+2]]};
}
export class Pose{ constructor(){ this.q=new Float32Array(NP*4); this.r=new Float32Array(3); for(let i=0;i<NP;i++) this.q[i*4+3]=1; }
  copia(p){ this.q.set(p.q); this.r.set(p.r); return this; } }
/** cuadro del clip en el tiempo t. En los de paso (lazo) t es la fase 0..1 del ciclo completo. */
export function muestra(o,c,t,esp){
  let f; if(c.lazo){ t-=Math.floor(t); if(t>=.5){ t-=.5; esp=!esp; } f=t*2*(c.n-1); } else f=lim(t/c.dt,0,c.n-1);
  const a=Math.min(Math.floor(f),c.n-1), b=Math.min(a+1,c.n-1), u=f-a, A=(c.ini+a)*NP*4, B=(c.ini+b)*NP*4, q=o.q;
  if(esp) for(let p=0;p<NP;p++){ const s=ESPEJO[p]*4, d=p*4; qMez(q,d,FQ,A+s,FQ,B+s,u); q[d+1]*=-1; q[d+2]*=-1; }
  else for(let p=0;p<NP;p++) qMez(q,p*4,FQ,A+p*4,FQ,B+p*4,u);
  const x=(c.ini+a)*3,y=(c.ini+b)*3; o.r[0]=mez(FR[x],FR[y],u)*(esp?-1:1); o.r[1]=mez(FR[x+1],FR[y+1],u); o.r[2]=mez(FR[x+2],FR[y+2],u); return o;
}
/** paso de costado: lado +1 hacia la izquierda del jugador, -1 hacia la derecha */
export function muestraLado(o,nom,fase,lado){ let f=fase-Math.floor(fase); const dos=f>=.5; if(dos) f-=.5; const c=CLIP[(lado>0)!==dos?nom:nom+'i'], t=f*2*(c.n-1), a=Math.min(Math.floor(t),c.n-1), b=Math.min(a+1,c.n-1),u=t-a,A=(c.ini+a)*NP*4,B=(c.ini+b)*NP*4,q=o.q; if(dos) for(let p=0;p<NP;p++){ const s=ESPEJO[p]*4,d=p*4; qMez(q,d,FQ,A+s,FQ,B+s,u); q[d+1]*=-1; q[d+2]*=-1; } else for(let p=0;p<NP;p++) qMez(q,p*4,FQ,A+p*4,FQ,B+p*4,u); o.r[0]=o.r[2]=0; o.r[1]=mez(FR[(c.ini+a)*3+1],FR[(c.ini+b)*3+1],u); return o; }
export function raizClip(o,c,t,esp){ const f=lim(t/c.dt,0,c.n-1),a=Math.floor(f),b=Math.min(a+1,c.n-1),u=f-a,x=(c.ini+a)*3,y=(c.ini+b)*3; o[0]=mez(FR[x],FR[y],u)*(esp?-1:1); o[1]=mez(FR[x+1],FR[y+1],u); o[2]=mez(FR[x+2],FR[y+2],u); return o; }
export function mezclaPose(o,a,b,t){ for(let p=0;p<NP*4;p+=4) qMez(o.q,p,a.q,p,b.q,p,t); for(let k=0;k<3;k++) o.r[k]=mez(a.r[k],b.r[k],t); return o; }
/** mezcla por partes: w[p] = cuánto manda b en cada parte */
export function mezclaPartes(o,a,b,w){ for(let p=0;p<NP;p++) qMez(o.q,p*4,a.q,p*4,b.q,p*4,w[p]); return o; }

// ───────── esqueleto por variante ─────────
export class Esqueleto{
  constructor(v,H){
    const J=n=>v.j[H.indexOf(n)], D=(a,b)=>{ const x=J(a),y=J(b); return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]); }, R=(a,b)=>{ const x=J(a),y=J(b); return [x[0]-y[0],x[1]-y[1],x[2]-y[2]]; };
    this.id=v.id; this.sexo=v.sexo; this.alto=v.alto; this.o=new Float32Array(NP*3);
    const o=(p,a)=>this.o.set(a,p*3); o(PELVIS,J('pelvis')); o(VIENTRE,R('vientre','pelvis')); o(PECHO,R('pecho','vientre')); o(CABEZA,R('cuello','pecho'));
    o(BRAZOI,R('brazoI','pecho')); o(ANTEI,[0,-D('brazoI','anteI'),0]); o(BRAZOD,R('brazoD','pecho')); o(ANTED,[0,-D('brazoD','anteD'),0]);
    o(MUSLOI,R('musloI','pelvis')); o(PIERNAI,[0,-D('musloI','piernaI'),0]); o(PIEI,[0,-D('piernaI','pieI'),0]); o(MUSLOD,R('musloD','pelvis')); o(PIERNAD,[0,-D('musloD','piernaD'),0]); o(PIED,[0,-D('piernaD','pieD'),0]);
    this.cuello=new Float32Array(R('cabeza','cuello')); this.antebrazo=D('anteI','manoI'); this.mano=D('manoI','dedosI'); this.clavI=R('claviI','pecho'); this.clavD=R('claviD','pecho'); this.hombroI=R('brazoI','claviI'); this.hombroD=R('brazoD','claviD');
    this.pierna=-(this.o[PIERNAI*3+1]+this.o[PIEI*3+1]); this.tobillo=this.o[1]+this.o[MUSLOI*3+1]-this.pierna;   // alto del tobillo con las piernas rectas
    // datos de enlace: inversa de la rotación y posición de cada hueso de la malla
    this.nh=H.length; this.bj=new Float32Array(H.length*3); this.bq=new Float32Array(H.length*4); v.j.forEach((a,i)=>this.bj.set(a,i*3)); v.q.forEach((a,i)=>{ this.bq.set([-a[0],-a[1],-a[2],a[3]],i*4); });
    const pu=J('puntaI'),pi=J('pieI'); this.punta=[pu[0]-pi[0],pu[1]-pi[1],pu[2]-pi[2]]; this.largoPie=Math.hypot(this.punta[0],this.punta[2]);
  }
}
/** cinemática directa: pose local → posiciones (P) y rotaciones (R) en el mundo. (x,z,rumbo) = jugador en la cancha; esc = estatura */
const _q=new Float32Array(8), _v=new Float32Array(6);
export function directa(E,pose,x,y,z,rumbo,esc,P,R){
  const o=E.o; qEje(_q,0,0,1,0,rumbo); qMul(R,0,_q,0,pose.q,0); const k=esc*E.pierna/.86, s=Math.sin(rumbo),c=Math.cos(rumbo), rx=pose.r[0]*k,rz=pose.r[2]*k;
  P[0]=x+rx*c+rz*s; P[1]=y+(o[1])*esc+pose.r[1]*k; P[2]=z-rx*s+rz*c;
  for(let p=1;p<NP;p++){ const a=PADRE[p]; qMul(R,p*4,R,a*4,pose.q,p*4); qRot(_v,0,R,a*4,o[p*3]*esc,o[p*3+1]*esc,o[p*3+2]*esc); P[p*3]=P[a*3]+_v[0]; P[p*3+1]=P[a*3+1]+_v[1]; P[p*3+2]=P[a*3+2]+_v[2]; }
}
/** al revés: rotaciones del mundo → pose local (para volver del ragdoll a la animación) */
export function aLocal(E,P,R,x,y,z,rumbo,esc,pose){
  qEje(_q,0,0,1,0,rumbo); qMulInv(pose.q,0,_q,0,R,0); const k=esc*E.pierna/.86,s=Math.sin(rumbo),c=Math.cos(rumbo),dx=P[0]-x,dz=P[2]-z; pose.r[0]=(dx*c-dz*s)/k; pose.r[2]=(dx*s+dz*c)/k; pose.r[1]=(P[1]-y-E.o[1]*esc)/k;
  for(let p=1;p<NP;p++) qMulInv(pose.q,p*4,R,PADRE[p]*4,R,p*4);
}
/** cinemática inversa de dos huesos: lleva el extremo (tobillo o muñeca) a (tx,ty,tz) girando a (muslo) y b (pierna). fuerza 0..1 */
const _i=new Float32Array(24);
export function inversa(E,P,R,a,b,c,tx,ty,tz,esc,fuerza,signo,largo2){
  const A=a*3,Bb=b*3, l1=-E.o[Bb+1]*esc, l2=(largo2||-E.o[c*3+1])*esc, i=_i;
  // posición actual del extremo
  qRot(i,0,R,b*4,0,-l2,0); const ex=P[Bb]+i[0],ey=P[Bb+1]+i[1],ez=P[Bb+2]+i[2]; tx=mez(ex,tx,fuerza);ty=mez(ey,ty,fuerza);tz=mez(ez,tz,fuerza);
  let dx=tx-P[A],dy=ty-P[A+1],dz=tz-P[A+2], d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6; const mx=(l1+l2)*.9995; const dd=Math.min(d,mx); dx/=d;dy/=d;dz/=d;
  // plano de flexión: el eje de bisagra actual (X de la pierna)
  qRot(i,3,R,b*4,1,0,0); let hx=i[3],hy=i[4],hz=i[5]; const q=hx*dx+hy*dy+hz*dz; hx-=q*dx;hy-=q*dy;hz-=q*dz; let hl=Math.sqrt(hx*hx+hy*hy+hz*hz); if(hl<1e-4) return; hx/=hl;hy/=hl;hz/=hl;
  const ca=lim((l1*l1+dd*dd-l2*l2)/(2*l1*dd),-1,1), aa=Math.acos(ca)*signo, cb=lim((l1*l1+l2*l2-dd*dd)/(2*l1*l2),-1,1), ab=(Math.PI-Math.acos(cb))*signo;
  // muslo: -Y apunta a la dirección girada -aa alrededor de h
  const s=Math.sin(-aa),co=Math.cos(-aa), ux=dx*co+(hy*dz-hz*dy)*s, uy=dy*co+(hz*dx-hx*dz)*s, uz=dz*co+(hx*dy-hy*dx)*s;
  base(R,a*4,hx,hy,hz,-ux,-uy,-uz); P[Bb]=P[A]+ux*l1;P[Bb+1]=P[A+1]+uy*l1;P[Bb+2]=P[A+2]+uz*l1;
  const s2=Math.sin(ab),c2=Math.cos(ab), wx=ux*c2+(hy*uz-hz*uy)*s2, wy=uy*c2+(hz*ux-hx*uz)*s2, wz=uz*c2+(hx*uy-hy*ux)*s2;
  base(R,b*4,hx,hy,hz,-wx,-wy,-wz); if(c>=0){ P[c*3]=P[Bb]+wx*l2;P[c*3+1]=P[Bb+1]+wy*l2;P[c*3+2]=P[Bb+2]+wz*l2; }
}
/** cuaternión desde los ejes X e Y */
export function base(o,k,xx,xy,xz,yx,yy,yz){ const zx=xy*yz-xz*yy,zy=xz*yx-xx*yz,zz=xx*yy-xy*yx, tr=xx+yy+zz; let x,y,z,w,s;
  if(tr>0){ s=Math.sqrt(tr+1)*2; w=s/4;x=(yz-zy)/s;y=(zx-xz)/s;z=(xy-yx)/s; } else if(xx>yy&&xx>zz){ s=Math.sqrt(1+xx-yy-zz)*2; w=(yz-zy)/s;x=s/4;y=(yx+xy)/s;z=(zx+xz)/s; } else if(yy>zz){ s=Math.sqrt(1+yy-xx-zz)*2; w=(zx-xz)/s;x=(yx+xy)/s;y=s/4;z=(zy+yz)/s; } else { s=Math.sqrt(1+zz-xx-yy)*2; w=(xy-yx)/s;x=(zx+xz)/s;y=(zy+yz)/s;z=s/4; }
  o[k]=x;o[k+1]=y;o[k+2]=z;o[k+3]=w; qNorm(o,k); }

// ───────── huesos de la malla (27) a partir de las 14 partes ─────────
export const HP=new Float32Array(27*3), HQ=new Float32Array(27*4), _t=new Float32Array(16), ID=new Float32Array([0,0,0,1]);
const pq=(d,R,s)=>{ HQ[d*4]=R[s*4];HQ[d*4+1]=R[s*4+1];HQ[d*4+2]=R[s*4+2];HQ[d*4+3]=R[s*4+3]; }, pp=(d,P,s)=>{ HP[d*3]=P[s*3];HP[d*3+1]=P[s*3+1];HP[d*3+2]=P[s*3+2]; };
function mueve(d,base,q,x,y,z){ qRot(_v,0,HQ,q*4,x,y,z); HP[d*3]=HP[base*3]+_v[0];HP[d*3+1]=HP[base*3+1]+_v[1];HP[d*3+2]=HP[base*3+2]+_v[2]; }
/** torsión de la parte alrededor de su eje largo repartida: o = padre · swing · torsión^f */
function reparte(d,R,pa,p,f){ qMulInv(_t,0,R,pa*4,R,p*4); let y=_t[1],w=_t[3]; const l=Math.sqrt(y*y+w*w); if(l<1e-4){ pq(d,R,p); return; } y/=l;w/=l; if(w<0){y=-y;w=-w;} const an=2*Math.atan2(y,w)*(f-1); qEje(_t,4,0,1,0,an); qMul(HQ,d*4,R,p*4,_t,4); }
/** calcula las matrices de piel. mano: [izq,der] con -1 abierta, 0 relajada, 1 puño. */
export function huesos(E,P,R,esc,mano,M,piso){
  const o=E.o; pp(0,P,PELVIS);pq(0,R,PELVIS); pp(1,P,VIENTRE);pq(1,R,VIENTRE); pp(2,P,PECHO);pq(2,R,PECHO);
  pp(3,P,CABEZA); qMez(HQ,12,R,PECHO*4,R,CABEZA*4,.45); pq(4,R,CABEZA); mueve(4,3,3,E.cuello[0]*esc,E.cuello[1]*esc,E.cuello[2]*esc);
  for(let L=0;L<2;L++){ const s=L?-1:1, br=L?BRAZOD:BRAZOI, an=br+1, h=5+L*6, cl=L?E.clavD:E.clavI, ho=L?E.hombroD:E.hombroI;
    // la clavícula sube cuando el brazo pasa de la horizontal
    qRot(_v,0,R,br*4,0,-1,0); qRotInv(_v,3,R,PECHO*4,_v[0],_v[1],_v[2]); const el=suave(-.25,1,_v[4])*.42, ad=lim(_v[5],-1,1)*.10; qEje(_t,0,0,0,1,s*el); qEje(_t,4,0,1,0,-s*ad); qMul(_t,8,_t,0,_t,4); qMul(HQ,h*4,HQ,8,_t,8);
    qRot(_v,0,HQ,8,cl[0]*esc,cl[1]*esc,cl[2]*esc); HP[h*3]=HP[6]+_v[0];HP[h*3+1]=HP[7]+_v[1];HP[h*3+2]=HP[8]+_v[2];
    reparte(h+1,R,PECHO,br,.35); mueve(h+1,h,h,ho[0]*esc,ho[1]*esc,ho[2]*esc); pq(h+2,R,br); mueve(h+2,h+1,h+1,0,o[an*3+1]*.45*esc,0);
    pq(h+3,R,an); mueve(h+3,h+1,h+1,0,o[an*3+1]*esc,0); const m=mano[L];
    qEje(_t,0,1,0,0,m<0?.18*m:0); qMul(HQ,(h+4)*4,R,an*4,_t,0); mueve(h+4,h+3,h+3,0,-E.antebrazo*esc,0);
    qEje(_t,0,0,0,1,s*(m<0?m*.55:m*1.15)); qMul(HQ,(h+5)*4,HQ,(h+4)*4,_t,0); mueve(h+5,h+4,h+4,0,-E.mano*esc,0); }
  for(let L=0;L<2;L++){ const mu=L?MUSLOD:MUSLOI, h=17+L*5; reparte(h,R,PELVIS,mu,.4); pp(h,P,mu); pq(h+1,R,mu); mueve(h+1,h,h+1,0,o[(mu+1)*3+1]*.42*esc,0); pq(h+2,R,mu+1);pp(h+2,P,mu+1); pq(h+3,R,mu+2);pp(h+3,P,mu+2);
    mueve(h+4,h+3,h+3,E.punta[0]*(L?-1:1)*esc,E.punta[1]*esc,E.punta[2]*esc);
    // los dedos del pie se doblan al despegar el talón
    qRot(_v,0,R,(mu+2)*4,0,0,1); const cae=-_v[1], cerca=1-suave(.03,.12,HP[(h+4)*3+1]-piso); qEje(_t,0,1,0,0,-lim(cae>0?Math.asin(Math.min(cae,1))*cerca:0,0,.9)); qMul(HQ,(h+4)*4,HQ,(h+3)*4,_t,0); }
  for(let i=0;i<27;i++){ qMul(_t,0,HQ,i*4,E.bq,i*4); const x=_t[0],y=_t[1],z=_t[2],w=_t[3],m=i*16, bx=E.bj[i*3],by=E.bj[i*3+1],bz=E.bj[i*3+2];
    const a=(1-2*(y*y+z*z))*esc,b=2*(x*y+z*w)*esc,c=2*(x*z-y*w)*esc,d=2*(x*y-z*w)*esc,e=(1-2*(x*x+z*z))*esc,f=2*(y*z+x*w)*esc,g=2*(x*z+y*w)*esc,h=2*(y*z-x*w)*esc,k=(1-2*(x*x+y*y))*esc;
    M[m]=a;M[m+1]=b;M[m+2]=c;M[m+3]=0;M[m+4]=d;M[m+5]=e;M[m+6]=f;M[m+7]=0;M[m+8]=g;M[m+9]=h;M[m+10]=k;M[m+11]=0; M[m+12]=HP[i*3]-(a*bx+d*by+g*bz);M[m+13]=HP[i*3+1]-(b*bx+e*by+h*bz);M[m+14]=HP[i*3+2]-(c*bx+f*by+k*bz);M[m+15]=1; }
}
/** posición de las manos y la cabeza ya calculadas en la última llamada a huesos() */
export const punto=(h,o)=>{ o[0]=HP[h*3];o[1]=HP[h*3+1];o[2]=HP[h*3+2]; return o; };

