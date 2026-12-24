/* Golazo · cuerpos de los jugadores: malla, piel, uniforme, pelo, animación y paso de la pose a los huesos.
   Mallas y pieles: MakeHuman (CC0). Animaciones: Gameplay Football (dominio público) y CMU mocap. */
import * as THREE from 'three';
import { lim, mez, suave, qMul, qMulInv, qMez, qRot, qRotInv, qEje, qNorm } from './golazo-mate.js';

// ───────── partes del cuerpo (las mismas para la animación y para la física) ─────────
export const PELVIS=0,VIENTRE=1,PECHO=2,CABEZA=3,BRAZOI=4,ANTEI=5,BRAZOD=6,ANTED=7,MUSLOI=8,PIERNAI=9,PIEI=10,MUSLOD=11,PIERNAD=12,PIED=13,NP=14;
export const PADRE=[-1,0,1,2,2,4,2,6,0,8,9,0,11,12];
const ESPEJO=[0,1,2,3,6,7,4,5,11,12,13,8,9,10];
const D13=[0,-1,-2,2,3,4,5,6,7,8,9,10,11,12];   // de qué parte del clip sale cada una (-1 y -2: mitades del torso)

async function descomprime(url,avance){
  const r=await fetch(url); if(!r.ok) throw new Error('No se pudo cargar '+url+' ('+r.status+')');
  let b=await r.arrayBuffer(); const u=new Uint8Array(b);
  if(u[0]===0x1f&&u[1]===0x8b){
    if(typeof DecompressionStream!=='undefined') b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    else { const f=await import('three/addons/libs/fflate.module.js'); const s=f.gunzipSync(u); b=s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength); }
  }
  avance&&avance(); return b;
}
function cabecera(b){ const n=new DataView(b).getUint32(4,true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))),8+n]; }
const TIPO={uint16:Uint16Array,int16:Int16Array,uint8:Uint8Array,int8:Int8Array};

// ───────── animaciones ─────────
export const CLIP=Object.create(null);
let FQ=null, FR=null;   // todos los cuadros: rotaciones (14×4) y raíz (3)
function leerAnim(b){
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
const HP=new Float32Array(27*3), HQ=new Float32Array(27*4), _t=new Float32Array(16), ID=new Float32Array([0,0,0,1]);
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
export const matCabeza=(o,E,esc)=>{ const x=HQ[16],y=HQ[17],z=HQ[18],w=HQ[19]; return o.compose(new THREE.Vector3(HP[12],HP[13],HP[14]),new THREE.Quaternion(x,y,z,w),new THREE.Vector3(esc,esc,esc)); };

// ───────── carga de mallas ─────────
export const CUERPO={ variantes:[], esq:{}, geo:{}, pelos:[], pelo:{}, ajuste:{} };
export async function cargarCuerpos(avance){
  const [a,b,c]=await Promise.all([descomprime('golazo/jugadores.bin',avance),descomprime('golazo/anim.bin',avance),descomprime('golazo/pelos.bin',avance)]); leerAnim(b);
  const [h,o]=cabecera(a), sec=(H,B,O,n)=>{ const [t,off,len]=H.secciones[n]; return new TIPO[t](B,O+off,len); };
  const idx=new THREE.BufferAttribute(sec(h,a,o,'indices'),1), uv=new THREE.BufferAttribute(sec(h,a,o,'uv'),2,true), si=new THREE.BufferAttribute(sec(h,a,o,'huesosI'),4), sw=new THREE.BufferAttribute(sec(h,a,o,'pesos'),4,true), ex=new THREE.BufferAttribute(sec(h,a,o,'extra'),4,true);
  CUERPO.H=h.huesos; CUERPO.grupos=h.grupos;
  for(const v of h.variantes){ const p=sec(h,a,o,'pos_'+v.id), n=sec(h,a,o,'nor_'+v.id), P=new Float32Array(p.length); for(let i=0;i<p.length;i++) P[i]=p[i]/32767*v.escala;
    CUERPO.variantes.push(v.id); CUERPO.esq[v.id]=new Esqueleto(v,h.huesos); CUERPO.geo[v.id]={position:new THREE.BufferAttribute(P,3),normal:new THREE.BufferAttribute(n,3,true),uv,skinIndex:si,skinWeight:sw,extra:ex,idx}; }
  const [k,ko]=cabecera(c); CUERPO.ajuste=k.ajuste;
  for(const e of k.estilos){ const g=new THREE.BufferGeometry(), p=sec(k,c,ko,e.id+'_p'), P=new Float32Array(p.length); for(let i=0;i<p.length;i++) P[i]=p[i]/32767*e.e; g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(sec(k,c,ko,e.id+'_n'),3,true)); g.setAttribute('uv',new THREE.BufferAttribute(sec(k,c,ko,e.id+'_u'),2,true)); g.setIndex(new THREE.BufferAttribute(sec(k,c,ko,e.id+'_i'),1)); CUERPO.pelo[e.id]={g,...e}; CUERPO.pelos.push(e.id); }
}
// ───────── texturas ─────────
const TL=new THREE.TextureLoader(), TX={}; export const CAL={tex:1024,aniso:4};
export function textura(u,srgb=true){ if(TX[u]) return TX[u]; const t=TL.load(u,()=>{ if(CAL.tex<1024&&t.image.width>CAL.tex){ const c=document.createElement('canvas'); c.width=c.height=CAL.tex; c.getContext('2d').drawImage(t.image,0,0,CAL.tex,CAL.tex); t.image=c; t.needsUpdate=true; } }); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=CAL.aniso; return TX[u]=t; }
let _tela=null;
/** tejido de punto de la camiseta: se repite muchas veces y da el detalle de cerca */
function tela(){ if(_tela) return _tela; const n=64,c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'), d=x.createImageData(n,n); for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const u=(i%8)/8,v=((j+(Math.floor(i/8)%2)*4)%8)/8, h=Math.exp(-((u-.5)**2+(v-.5)**2)*14), k=(j*n+i)*4, l=198+h*-86+(Math.sin(i*1.9+j*.7)*5); d.data[k]=d.data[k+1]=d.data[k+2]=l; d.data[k+3]=255; } x.putImageData(d,0,0); _tela=new THREE.CanvasTexture(c); _tela.wrapS=_tela.wrapT=THREE.RepeatWrapping; _tela.anisotropy=CAL.aniso; return _tela; }

// ───────── uniformes: se pintan en un lienzo sobre el atlas ─────────
export const PATRONES=['liso','rayas','aros','mitad','banda','franja','degradado','puntos','rombos','manga'];
const osc=(c,k)=>{ const x=new THREE.Color(c); x.multiplyScalar(k); return '#'+x.getHexString(); };
const imgs={}; const img=u=>imgs[u]||(imgs[u]=new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=()=>no(new Error(u)); i.src=u; }));
export const Contraste=c=>{ const x=new THREE.Color(c); return x.r*.3+x.g*.59+x.b*.11>.32?'#10131c':'#ffffff'; };
/** k: {patron,c1,c2,c3,short,medias,botin,botin2,guante,lema} */
export async function pintarUniforme(k){
  const som=await img('golazo/kit-sombra.jpg'), n=Math.min(1024,CAL.tex*1), c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d'); x.scale(n/1024,n/1024); x.fillStyle=k.c1; x.fillRect(0,0,1024,1024);
  const zona=(a,b,w,h,f)=>{ x.save(); x.beginPath(); x.rect(a,b,w,h); x.clip(); f(); x.restore(); }, torso=f=>{ zona(0,0,427,516,()=>f(217,0)); zona(427,0,368,516,()=>f(608,1)); }, mangas=f=>{ zona(795,0,229,153,()=>f(912,0)); zona(795,153,229,152,()=>f(902,150)); };
  const P=k.patron;
  if(P==='rayas') torso((cx)=>{ x.fillStyle=k.c2; for(let i=-6;i<=6;i++) if(i%2) x.fillRect(cx+i*34-17,0,34,516); });
  else if(P==='aros') { torso(()=>{ x.fillStyle=k.c2; for(let y=150;y<516;y+=92) x.fillRect(0,y,1024,46); }); mangas((cx,y0)=>{ x.fillStyle=k.c2; x.fillRect(795,y0+62,229,28); }); }
  else if(P==='mitad') { torso((cx,b)=>{ x.fillStyle=k.c2; if(b) x.fillRect(427,0,cx-427,516); else x.fillRect(cx,0,427-cx,516); }); zona(795,0,229,153,()=>{ x.fillStyle=k.c2; x.fillRect(795,0,229,153); }); }
  else if(P==='banda') torso((cx,b)=>{ x.fillStyle=k.c2; x.beginPath(); const s=b?-1:1; x.moveTo(cx-s*190,60); x.lineTo(cx-s*105,60); x.lineTo(cx+s*215,470); x.lineTo(cx+s*130,470); x.fill(); });
  else if(P==='franja') torso(()=>{ x.fillStyle=k.c2; x.fillRect(0,226,1024,78); x.fillStyle=k.c3||k.c1; x.fillRect(0,222,1024,5); x.fillRect(0,303,1024,5); });
  else if(P==='degradado') { torso(()=>{ const g=x.createLinearGradient(0,170,0,500); g.addColorStop(0,k.c1); g.addColorStop(1,k.c2); x.fillStyle=g; x.fillRect(0,0,1024,516); }); }
  else if(P==='puntos') torso((cx)=>{ x.fillStyle=k.c2; for(let j=0;j<24;j++) for(let i=-14;i<=14;i++){ const r=Math.max(0,(j-6)/24)*9; x.beginPath(); x.arc(cx+i*18+(j%2)*9,j*21+20,r,0,7); x.fill(); } });
  else if(P==='rombos') torso((cx)=>{ x.fillStyle=k.c2; x.globalAlpha=.85; for(let j=-1;j<12;j++) for(let i=-6;i<=6;i++) if((i+j)%2){ const X=cx+i*36,Y=j*48+20; x.beginPath(); x.moveTo(X,Y); x.lineTo(X+36,Y+48); x.lineTo(X,Y+96); x.lineTo(X-36,Y+48); x.fill(); } x.globalAlpha=1; });
  else if(P==='manga') mangas((cx,y0)=>{ x.fillStyle=k.c2; x.fillRect(795,y0,229,153); });
  // cuello, puños y costados
  x.fillStyle=k.c3||k.c2; x.lineWidth=13; x.strokeStyle=k.c3||k.c2; x.beginPath(); x.ellipse(214,8,50,72,0,0,Math.PI); x.stroke(); zona(552,0,112,40,()=>{ x.beginPath(); x.ellipse(608,6,52,28,0,0,Math.PI); x.stroke(); });
  mangas((cx,y0)=>{ x.beginPath(); x.lineWidth=11; x.arc(cx,y0+260,152,Math.PI*1.12,Math.PI*1.88); x.stroke(); });
  // lema y escudo
  const tinta=Contraste(P==='franja'?k.c2:k.c1); x.fillStyle=tinta; x.textAlign='center'; x.textBaseline='middle'; x.font='900 44px "Arial Black",Impact,Arial,sans-serif'; const w=x.measureText(k.lema||'YEFREE').width; x.save(); x.translate(217,262); x.scale(Math.min(1,190/w),1); if(P==='rayas'||P==='mitad'||P==='rombos'||P==='puntos'){ x.lineWidth=9; x.strokeStyle=Contraste(tinta)==='#ffffff'?'#ffffff':'#10131c'; x.strokeStyle=k.c1; x.strokeText(k.lema||'YEFREE',0,0); } x.fillText(k.lema||'YEFREE',0,0); x.restore();
  escudo(x,284,206,20,k); 
  // short
  x.fillStyle=k.short; x.fillRect(0,516,664,258); x.fillStyle=k.c3||k.c1; x.fillRect(163,516,11,258); x.fillRect(498,516,11,258); x.fillRect(0,752,664,7); escudo(x,100,712,13,k);
  // medias
  x.fillStyle=k.medias; x.fillRect(795,305,229,211); x.fillStyle=k.c3||k.c2; x.fillRect(795,312,229,9); x.fillRect(795,340,229,7);
  // botines
  const b1=k.botin||'#15171f', b2=k.botin2||'#ffffff'; x.fillStyle=b1; x.fillRect(664,516,360,288); x.fillStyle=b2; for(const s of[-1,1]){ x.beginPath(); x.moveTo(844+s*44,600); x.quadraticCurveTo(844+s*110,640,844+s*146,560); x.lineTo(844+s*160,585); x.quadraticCurveTo(844+s*112,690,844+s*40,640); x.fill(); } x.fillStyle=osc(b1,.55); x.fillRect(822,560,44,110); x.fillStyle='#f3f4f7'; for(let i=0;i<7;i++) x.fillRect(824,602+i*17,40,5);
  x.fillStyle=osc(b2,.9); x.fillRect(664,804,360,106); x.fillStyle=osc(b1,.7); for(let i=0;i<9;i++) x.fillRect(676+i*38,804,14,106); x.fillStyle='#d9dbe2'; x.fillRect(304,974,62,50);
  // guantes
  const g=k.guante||'#7dff4a'; x.fillStyle=g; x.fillRect(0,774,304,250); x.fillStyle='#f4f6fb'; x.beginPath(); x.ellipse(205,830,90,70,.4,0,7); x.fill(); x.fillStyle=osc(g,.45); x.fillRect(368,974,60,50);
  // sombra de arrugas y costuras
  x.globalCompositeOperation='multiply'; x.filter='none'; x.drawImage(som,0,0,1024,1024); x.globalCompositeOperation='source-over';
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=CAL.aniso; return t;
}
function escudo(x,cx,cy,r,k){ x.save(); x.translate(cx,cy); x.scale(r/20,r/20); x.beginPath(); x.moveTo(-17,-19); x.quadraticCurveTo(0,-26,17,-19); x.lineTo(17,2); x.quadraticCurveTo(14,18,0,25); x.quadraticCurveTo(-14,18,-17,2); x.closePath(); x.fillStyle=k.c2||'#fff'; x.fill(); x.lineWidth=3; x.strokeStyle='#ffd23d'; x.stroke(); x.fillStyle=Contraste(k.c2||'#fff'); x.font='900 22px Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText((k.sigla||'Y')[0],0,1); x.restore(); }
let _blanco=null; const blanco=()=>{ if(!_blanco){ const c=document.createElement('canvas'); c.width=c.height=4; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,4,4); _blanco=new THREE.CanvasTexture(c); } return _blanco; };
/** número y nombre: textura chica por jugador que el sombreador pega sobre pecho, espalda y short */
export function pintarDorsal(num,nombre,color,borde){ const c=document.createElement('canvas'); c.width=256; c.height=256; const x=c.getContext('2d'); x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.fillStyle=color; x.strokeStyle=borde;
  const n=String(nombre||'').toUpperCase().slice(0,14); if(n){ x.font='900 34px "Arial Black",Impact,Arial,sans-serif'; const w=x.measureText(n).width; x.save(); x.translate(128,26); x.scale(Math.min(1,236/w),1); x.lineWidth=5; x.strokeText(n,0,0); x.fillText(n,0,0); x.restore(); }
  x.font='900 200px Impact,"Arial Black",Arial,sans-serif'; const w=x.measureText(String(num)).width; x.save(); x.translate(128,150); x.scale(Math.min(1,216/w),1); x.lineWidth=12; x.strokeText(String(num),0,6); x.fillText(String(num),0,6); x.restore();
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=CAL.aniso; return t; }

// ───────── materiales ─────────
const luzPiel=THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;','float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = pow( saturate( ( dot( geometryNormal, directLight.direction ) + vec3(.30,.10,.05) ) / vec3(1.30,1.10,1.05) ), vec3(1.15,1.05,1.) ) * directLight.color;');
export const relojTela={value:0};
const comunVS='attribute vec4 extra;varying vec2 vEx;varying float vParte;uniform vec3 uViento;uniform float uT;\n', comunFS='varying vec2 vEx;varying float vParte;\n';
export function matPiel(tex){
  const m=new THREE.MeshStandardMaterial({map:tex,normalMap:textura('golazo/piel-normal.jpg',false),normalScale:new THREE.Vector2(.7,.7),roughness:.62,metalness:0,envMapIntensity:.8});
  m.onBeforeCompile=s=>{ s.vertexShader='attribute vec4 extra;varying float vAo;varying float vOjo;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvAo=extra.x;vOjo=step(.05,extra.z)*step(extra.z,.12);');
    s.fragmentShader='varying float vAo;varying float vOjo;uniform float uSudor;\n'+s.fragmentShader.replace('#include <lights_physical_pars_fragment>',luzPiel)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor-uSudor*.20,.08,vOjo);')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=vAo*vAo;reflectedLight.directDiffuse*=mix(vec3(1.),vec3(.80,.62,.55),1.-vAo);'); s.uniforms.uSudor=m.userData.sudor; };
  m.userData.sudor={value:0}; m.customProgramCacheKey=()=>'piel'; return m; }
export function matTela(tex,dorsal,o={}){
  const m=new THREE.MeshStandardMaterial({map:tex||blanco(),normalMap:textura('golazo/kit-normal.jpg',false),normalScale:new THREE.Vector2(1.1,1.1),roughness:.80,metalness:0,side:THREE.DoubleSide,envMapIntensity:.7}); if(o.color) m.color.set(o.color);
  const u=m.userData.u={uDorsal:{value:dorsal},uBarro:{value:0},uTela:{value:tela()},uViento:{value:new THREE.Vector3()},uT:relojTela,uSem:{value:Math.random()*9}};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.vertexShader=comunVS+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEx=extra.xy;vParte=extra.z*255./20.;')
      .replace('#include <skinning_vertex>','#include <skinning_vertex>\n{ float su=extra.y*extra.y; float o1=sin(uT*13.+position.y*26.+position.x*17.), o2=sin(uT*21.+position.x*31.-position.z*23.); transformed+=uViento*su*(.75+.25*o1)+vec3(o2,0.,o1)*su*length(uViento)*.16; }');
    s.fragmentShader=comunFS+'uniform sampler2D uDorsal,uTela;uniform float uBarro,uSem;float gR(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gR(i),gR(i+vec2(1,0)),f.x),mix(gR(i+vec2(0,1)),gR(i+vec2(1,1)),f.x),f.y);}\n'
      +s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      { vec2 a=vec2(vMapUv.x,1.-vMapUv.y)*1024.; vec4 d=vec4(0.);
        if(vParte<6.5&&vParte>5.5){ if(a.x>427.){ vec2 q=(a-vec2(518.,118.))/vec2(180.,200.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,1.-q.y)); }
          else { vec2 q=(a-vec2(122.,176.))/vec2(58.,58.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,(1.-q.y)*.8)); } }
        else if(vParte>6.5&&vParte<7.5){ vec2 q=(a-vec2(534.,664.))/vec2(66.,66.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,(1.-q.y)*.8)); }
        diffuseColor.rgb=mix(diffuseColor.rgb,d.rgb/max(d.a,.001)*.94,d.a);
        float te=vParte<7.5&&vParte>5.5?texture2D(uTela,vMapUv*46.).r:.76; diffuseColor.rgb*=.86+te*.19;
        if(uBarro>0.){ float n=gN(a*.022+uSem*7.)*.62+gN(a*.09+uSem*3.)*.38, z=vParte>6.5?.10:0.; float b=smoothstep(.80-uBarro*.42-z,.92-uBarro*.30-z,n); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.105,.075,.035),vec3(.07,.12,.03),gN(a*.05)),b*.82); }
        if(!gl_FrontFacing) diffuseColor.rgb*=.42; }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vParte>8.5?.42:roughnessFactor;')
      .replace('#include <aomap_fragment>','{ float ao=vEx.x; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=mix(1.,.72,1.-ao); float bo=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*bo*.12*(vParte<8.5?1.:0.); }'); };
  m.customProgramCacheKey=()=>'tela'; return m; }
export function matPelo(id,color){ const e=CUERPO.pelo[id]; const m=new THREE.MeshStandardMaterial({map:textura('golazo/pelo-'+id+'.webp'),color,roughness:.52,metalness:0,envMapIntensity:.9,side:e.alfa?THREE.DoubleSide:THREE.FrontSide,alphaTest:e.alfa?.42:0}); return m; }

// ───────── esqueleto de three sin objetos por hueso ─────────
export class PielGPU extends THREE.Skeleton{ constructor(n){ const b=[],inv=[]; for(let i=0;i<n;i++){ b.push(new THREE.Bone()); inv.push(new THREE.Matrix4()); } super(b,inv); } update(){ if(this.boneTexture) this.boneTexture.needsUpdate=true; } }

/** Cuerpo visible de un jugador. aspecto: {var,piel,pelo,colorPelo,esc} */
export class Cuerpo{
  constructor(asp,equipo){
    this.asp=asp; this.E=CUERPO.esq[asp.var]; this.esc=asp.esc||1; this.P=new Float32Array(NP*3); this.R=new Float32Array(NP*4); for(let i=0;i<NP;i++) this.R[i*4+3]=1; this.mano=[0,0]; this.piso=0;
    this.piel=new PielGPU(27); this.grupo=new THREE.Group(); this.grupo.matrixAutoUpdate=false; const a=CUERPO.geo[asp.var], g=this.geo=new THREE.BufferGeometry(); for(const k in a) if(k!=='idx') g.setAttribute(k,a[k]); g.setIndex(a.idx);
    this.mPiel=matPiel(textura('golazo/piel-'+asp.piel+'.jpg')); this.dorsal=pintarDorsal(equipo.num??'',equipo.nombre,equipo.tinta||'#fff',equipo.borde||'rgba(0,0,0,.0)'); this.mTela=matTela(equipo.tex,this.dorsal); this.arquero=!!equipo.arquero;
    this.mManga=matTela(null,this.dorsal,{color:equipo.manga||'#222'}); this.mManga.normalMap=null;
    const M=this.malla=new THREE.SkinnedMesh(g,[this.mPiel,this.mTela,this.mManga]); M.bindMode='detached'; M.bind(this.piel,new THREE.Matrix4()); M.castShadow=M.receiveShadow=true; M.matrixAutoUpdate=false; M.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1.25); this.grupo.add(M);
    if(asp.pelo&&CUERPO.pelo[asp.pelo]){ const e=CUERPO.pelo[asp.pelo]; this.ePelo=e; const h=new THREE.BufferGeometry(); for(const k of['position','normal','uv']) h.setAttribute(k,e.g.getAttribute(k)); h.setIndex(e.g.index); h.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.1,0),.35); this.gPelo=h; const p=this.pelo=new THREE.Mesh(h,matPelo(asp.pelo,asp.colorPelo||'#2a1b12')); p.castShadow=true; p.receiveShadow=true; p.matrixAutoUpdate=false; const t=CUERPO.ajuste[asp.var]; this.mAj=new THREE.Matrix4().set(t[0],0,0,t[1], 0,t[2],0,t[3], 0,0,t[4],t[5], 0,0,0,1); this.grupo.add(p); }
    this.lod=-1; this.nivel(0);
  }
  nivel(l){ if(l===this.lod) return; this.lod=l; const g=CUERPO.grupos[l], G=this.geo; G.clearGroups(); const r=(a,b,m)=>{ const i=g[a][0], f=g[b][0]+g[b][1]; if(f>i) G.addGroup(i,f-i,m); };
    if(this.arquero){ r('cabeza','piernas',0); r('brazos','brazos',2); r('guantes','tacos',1); } else { r('cabeza','manos',0); r('camiseta','tacos',1); }
    if(this.pelo){ const e=this.ePelo.lod[l]; this.gPelo.setDrawRange(e[0],e[1]); } }
  /** pasa P y R (mundo) a la GPU */
  actualiza(){ const M=this.piel.boneMatrices; huesos(this.E,this.P,this.R,this.esc,this.mano,M,this.piso); const c=this.malla.boundingSphere.center; c.set(this.P[0],this.P[1],this.P[2]);
    if(this.pelo){ matCabeza(this.pelo.matrix,this.E,this.esc).multiply(this.mAj); this.pelo.matrixWorldNeedsUpdate=true; } }
  libera(){ this.geo.dispose(); this.gPelo&&this.gPelo.dispose(); this.pelo&&this.pelo.material.dispose(); this.mPiel.dispose(); this.mTela.dispose(); this.mManga.dispose(); this.dorsal.dispose(); this.piel.dispose(); }
}
