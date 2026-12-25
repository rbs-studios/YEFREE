/* Golazo · jugador: carrera con inercia, mezcla de animaciones, acciones, caídas ragdoll y levantadas.
   Lo usan el partido (quien manda la jugada) y la pantalla (quien la mira por internet). */
import { PI, TAU, lim, mez, suave, amort, angDif, qMul, qMez, qRot, qRotInv, qEje, qNorm, qMulInv } from './golazo-mate.js';
import { NP, CLIP, Pose, muestra, muestraLado, raizClip, mezclaPose, directa, aLocal, inversa, PELVIS, VIENTRE, PECHO, CABEZA, BRAZOI, BRAZOD, ANTEI, ANTED, MUSLOI, PIERNAI, PIEI, MUSLOD, PIERNAD, PIED } from './golazo-anim.js';
import { Ragdoll, capsulas } from './golazo-fisica.js';

const PASO=[[1.23,1.334,'camina'],[3.2,2.316,'trota'],[5.25,2.52,'corre'],[7,3.36,'sprint']], PASOB=[[1.23,1.334,'camina'],[3.5,1.68,'conduce'],[5.25,2.52,'corre'],[7,3.36,'sprint']];
const pa=new Pose(),pb=new Pose(),pc=new Pose(),_q=new Float32Array(16),_v=new Float32Array(12),_rz=[0,0,0];
export const VEL={camina:1.6,trota:4.6,sprint:7.3};

export class Jugador{
  constructor(o,E){
    this.id=o.id; this.nombre=o.nombre; this.eq=o.eq; this.num=o.num; this.rol=o.rol||'MED'; this.asp=o.asp; this.E=E; this.esc=o.asp.esc||1; this.bot=!!o.bot; this.hab=o.hab||.7; this.zurdo=!!o.zurdo;
    this.x=0;this.z=0;this.vx=0;this.vz=0;this.rumbo=0;this.fase=Math.random();this.modo='libre';this.acc=null;this.est=1;this.barro=0;
    this.P=new Float32Array(NP*3);this.R=new Float32Array(NP*4);this.P0=new Float32Array(NP*3);this.R0=new Float32Array(NP*4);this.C=new Float32Array(NP*6);this.C0=new Float32Array(NP*6); for(let i=0;i<NP;i++) this.R[i*4+3]=this.R0[i*4+3]=1;
    this.pose=new Pose(); this.vieja=new Pose(); this.fund=1; this.tf=.15; this.ax=0;this.az=0; this.golpeX=0;this.golpeZ=0;this.gvx=0;this.gvz=0; this.miraY=0;this.miraP=0; this.ojo=null; this.mano=[0,0]; this.toque=null; this.conBalon=false; this.tenso=0; this.sem=Math.random()*9; this.rag=null; this.t=0; this.enSuelo=0; this.obs=null; this.vis=0;
    this.stats={goles:0,asist:0,tiros:0,arco:0,pases:0,buenos:0,quites:0,atajadas:0,faltas:0,caidas:0}; this.amarilla=0; this.roja=false;
  }
  get vel(){ return Math.sqrt(this.vx*this.vx+this.vz*this.vz); }
  pon(x,z,r){ this.x=x;this.z=z;this.vx=this.vz=0;this.rumbo=r;this.modo='libre';this.acc=null;this.rag=null;this.toque=null;this.fund=1;this.golpeX=this.golpeZ=this.gvx=this.gvz=0;this.enSuelo=0; this.anima(0); this.P0.set(this.P);this.R0.set(this.R);this.C0.set(this.C); }
  /** guarda la postura actual para fundirla con la siguiente */
  funde(t){ this.vieja.copia(this.pose); qEje(_q,0,0,1,0,this.rumbo); qMul(this.vieja.q,0,_q,0,this.pose.q,0); this.fund=0; this.tf=t; }
  /** carrera: dx,dz dirección deseada (0..1), v rapidez deseada; mira = rumbo fijo opcional */
  corre(dt,dx,dz,v,mira,agil=1){
    const m=Math.hypot(dx,dz); let tx=0,tz=0; if(m>.05){ tx=dx/m*v*Math.min(1,m);tz=dz/m*v*Math.min(1,m); }
    const ex=tx-this.vx,ez=tz-this.vz,e=Math.hypot(ex,ez), va=this.vel, frena=tx*this.vx+tz*this.vz<va*va*.6, amax=(frena?13.5:mez(12,5.2,lim(va/7.2,0,1)))*agil*mez(.82,1,this.est); const k=e>1e-4?Math.min(1,amax*dt/e):0; const ox=this.vx,oz=this.vz; this.vx+=ex*k;this.vz+=ez*k; this.ax=amort(this.ax,(this.vx-ox)/Math.max(dt,1e-4),9,dt);this.az=amort(this.az,(this.vz-oz)/Math.max(dt,1e-4),9,dt);
    this.x+=this.vx*dt;this.z+=this.vz*dt; const s=this.vel; let obj=mira!==undefined&&mira!==null?mira:s>.35?Math.atan2(this.vx,this.vz):m>.05?Math.atan2(dx,dz):this.rumbo; if(mira==null&&s>.35&&m>.05&&s<2.4) obj=Math.atan2(dx,dz); const d=angDif(this.rumbo,obj), g=(s>5?7.5:11)*agil; this.rumbo+=lim(d*Math.min(1,14*dt),-g*dt,g*dt); }
  /** empieza una acción con un clip. o: {esp, t, vel(ritmo), giro (rumbo final), hasta (cuándo termina de girar), warp:[x,z] (corrimiento hasta el contacto), tc, tipo, datos, funde} */
  actua(nom,o={}){ const c=CLIP[nom]; if(!c) throw new Error('clip '+nom); this.funde(o.funde??.1); this.modo='accion'; this.acc={c,nom,t:o.t||0,vel:o.vel||1,esp:!!o.esp,r0:this.rumbo,dr:o.giro!==undefined?angDif(this.rumbo,o.giro):0,hasta:o.hasta||.15,wx:0,wz:0,w:o.warp||null,tc:o.tc??(c.toque[0]?c.toque[0].t:9),tipo:o.tipo||'',d:o.datos||null,hecho:false,fin:o.fin||c.dur,av:o.av??1,k:this.esc*this.E.pierna/.86}; this.acc.vf=this.vel; return this.acc; }
  /** avanza la acción; devuelve 'contacto' justo al tocar, 'fin' al terminar */
  sigue(dt){ const a=this.acc; if(!a) return 'fin'; const t0=a.t,t1=Math.min(a.fin,a.t+dt*a.vel); raizClip(_rz,a.c,t0,a.esp); const x0=_rz[0],z0=_rz[2]; raizClip(_rz,a.c,t1,a.esp); let dx=(_rz[0]-x0)*a.av*a.k,dz=(_rz[2]-z0)*a.av*a.k; const g=a.r0+a.dr*suave(0,a.hasta,t0), s=Math.sin(g),c=Math.cos(g); let mx=dx*c+dz*s,mz=-dx*s+dz*c; if(a.w&&a.tc>0){ const u=suave(0,a.tc,t1)-suave(0,a.tc,t0); mx+=a.w[0]*u;mz+=a.w[1]*u; }
    this.x+=mx;this.z+=mz; if(dt>0){ this.vx=mx/dt;this.vz=mz/dt; } this.rumbo=a.r0+a.dr*suave(0,a.hasta,t1); a.t=t1; let r=null; if(!a.hecho&&t1>=a.tc){ a.hecho=true; r='contacto'; } if(t1>=a.fin-1e-5) r=r||'fin'; return r; }
  /** termina la acción y vuelve a correr conservando el envión */
  suelta(t=.17){ const a=this.acc; if(a){ this.funde(t); const f=this.giroPose(); this.rumbo+=f; const v=Math.min(this.vel,7.5); if(v>.3&&a.nom.slice(0,3)!=='at_'){ } this.acc=null; } this.modo='libre'; }
  giroPose(){ const q=this.pose.q; return Math.atan2(2*(q[3]*q[1]+q[0]*q[2]),1-2*(q[0]*q[0]+q[1]*q[1])); }
  /** golpe suave: el torso se sacude sin caer */
  sacude(fx,fz){ this.gvx+=fx;this.gvz+=fz; }
  /** cae como muñeco. golpes=[[parte,jx,jy,jz],…] en N·s */
  tumba(golpes,fuerza=.55,dur=0){ if(this.modo==='ragdoll'){ for(const g of golpes) this.rag.empuja(...g); this.tr=Math.max(0,this.tr-.3); return; } const r=this.rag=new Ragdoll(this.E,this.esc); r.entra(this.P,this.R,this.P0,this.R0,this.dtAnt||1/60); for(const g of golpes) r.empuja(...g); this.modo='ragdoll'; this.acc=null; this.tr=0; this.fr=fuerza; this.durR=dur; this.posR=new Pose().copia(this.pose); this.toque=null; this.stats.caidas++; }
  /** paso del ragdoll. Devuelve true cuando ya puede levantarse */
  cae(dt,n=8){ const r=this.rag; this.tr+=dt; const f=this.fr*(this.tr<.5?1:Math.max(.12,1-(this.tr-.5)*2.4)); r.paso(dt,n,this.posR,f,this.obs); r.sale(this.P,this.R); const vx=r.v[0],vz=r.v[2]; this.x=this.P[0];this.z=this.P[2];this.vx=vx;this.vz=vz; if(r.x[1]<.45) this.barro=Math.min(1,this.barro+dt*.11*Math.min(4,Math.hypot(vx,vz))); this.enSuelo=r.x[1]<.4?this.enSuelo+dt:0; return this.tr>Math.max(.75,this.durR)&&(r.rapidez()<.45||this.tr>3.2+this.durR)&&r.x[1]<.55; }
  levanta(){ // elige cómo pararse según hacia dónde mira el pecho
    const R=this.R,P=this.P; qRot(_v,0,R,PECHO*4,0,0,1); const boca=_v[1]>=0, nom=boca?'arriba_esp':'arriba_fre', c=CLIP[nom]; muestra(pa,c,0,false); pa.r[0]=pa.r[2]=0; directa(this.E,pa,0,0,0,0,this.esc,_PP,_RR); const a0=Math.atan2(_PP[CABEZA*3]-_PP[0],_PP[CABEZA*3+2]-_PP[2]), a1=Math.atan2(P[CABEZA*3]-P[0],P[CABEZA*3+2]-P[2]); this.rumbo=a1-a0; this.x=P[0];this.z=P[2]; aLocal(this.E,P,R,this.x,0,this.z,this.rumbo,this.esc,this.pose); this.rag=null; this.actua(nom,{funde:.42,vel:.92,tipo:'levanta'}); this.vx=this.vz=0; }
  // ───────── postura del cuadro ─────────
  loco(o,dt){
    const v=this.vel, B=this.conBalon?PASOB:PASO, del=v>.3?angDif(this.rumbo,Math.atan2(this.vx,this.vz)):0, ad=Math.abs(del); let largo;
    // hacia adelante: dos clips vecinos según la rapidez
    const quieto=this.alerta?'alerta':this.conBalon?'con_balon':'parado'; let i=0; while(i<2&&v>B[i+1][0]) i++; const [v0,l0,c0]=B[i],[v1,l1,c1]=B[i+1], u=lim((v-v0)/(v1-v0),0,1); largo=mez(l0,l1,u);
    if(v<B[0][0]){ const w=suave(.05,B[0][0]*.9,v); muestra(pa,CLIP[quieto],0,false); muestra(pb,CLIP[c0],this.fase,false); mezclaPose(o,pa,pb,w); largo=mez(.8,l0,w); this.respira(o,1-w); }
    else { muestra(pa,CLIP[c0],this.fase,false); if(u>.01){ muestra(pb,CLIP[c1],this.fase,false); mezclaPose(o,pa,pb,u); } else o.copia(pa); }
    if(ad>.3&&v>.3){ const l=del>0?1:-1, rap=lim((v-3.8)/1.2,0,1); const w45=ad<PI*.25?suave(.2,PI*.25,ad):1; muestraLado(pa,'lado45',this.fase,l); if(rap>0){ muestraLado(pb,'corre45',this.fase,l); mezclaPose(pa,pa,pb,rap); } let ll=mez(1.68,2.42,rap); if(ad>PI*.25){ const w=suave(PI*.3,PI*.7,ad); muestraLado(pb,'lado135',this.fase,l); mezclaPose(pa,pa,pb,w); ll=mez(ll,1.68,w); } const w=w45*suave(.2,1.6,v); mezclaPose(o,o,pa,w); largo=mez(largo,ll*mez(.6,1,lim(v/3,0,1)),w); }
    this.fase+=v*dt/(largo*this.esc*this.E.pierna/.86); if(this.fase>1) this.fase-=Math.floor(this.fase); o.r[0]=o.r[2]=0;
    // inclinación hacia la aceleración y en las curvas
    const s=Math.sin(this.rumbo),c=Math.cos(this.rumbo), al=this.ax*c-this.az*s, af=this.ax*s+this.az*c; qEje(_q,0,1,0,0,lim(af*.021,-.2,.2)); qEje(_q,4,0,0,1,lim(-al*.026,-.27,.27)); qMul(_q,8,_q,0,_q,4); qMul(o.q,0,_q,8,o.q,0);
  }
  respira(o,w){ const t=this.t+this.sem, a=Math.sin(t*1.7)*.018*w*(1.6-this.est*.6), b=Math.sin(t*.53)*.03*w; qEje(_q,0,1,0,0,a); qMul(o.q,PECHO*4,o.q,PECHO*4,_q,0); qEje(_q,0,0,0,1,b); qMul(o.q,VIENTRE*4,o.q,VIENTRE*4,_q,0); qEje(_q,0,0,0,1,.05*w+a); qMul(o.q,BRAZOI*4,o.q,BRAZOI*4,_q,0); qEje(_q,0,0,0,1,-.05*w-a); qMul(o.q,BRAZOD*4,o.q,BRAZOD*4,_q,0); }
  /** calcula P y R (mundo). dt=0 solo recalcula */
  anima(dt){
    this.P0.set(this.P);this.R0.set(this.R);this.C0.set(this.C); this.dtAnt=dt||this.dtAnt||1/60; this.t+=dt; const o=this.pose;
    if(this.modo==='ragdoll'&&this.rag){ aLocal(this.E,this.P,this.R,this.x,0,this.z,this.rumbo,this.esc,o); this.mano[0]=amort(this.mano[0],.15,8,dt);this.mano[1]=amort(this.mano[1],.15,8,dt); capsulas(this.E,this.P,this.R,this.esc,this.C); return; }
    const a=this.acc; if(a){ muestra(o,a.c,a.t,a.esp); o.r[0]=o.r[2]=0; } else this.loco(o,dt);
    // fundido con la postura anterior
    if(this.fund<1){ this.fund=Math.min(1,this.fund+dt/this.tf); const u=this.fund*this.fund*(3-2*this.fund); qEje(_q,0,0,1,0,-this.rumbo); const V=this.vieja; qMul(_q,4,_q,0,V.q,0); qMez(o.q,0,_q,4,o.q,0,u); for(let p=1;p<NP;p++) qMez(o.q,p*4,V.q,p*4,o.q,p*4,u); o.r[1]=mez(V.r[1],o.r[1],u); }
    // sacudida: resorte amortiguado que dobla el torso
    if(this.gvx||this.gvz||this.golpeX||this.golpeZ){ for(const [g,v] of[['golpeX','gvx'],['golpeZ','gvz']]){ this[v]+=(-this[g]*130-this[v]*13)*dt; this[g]=lim(this[g]+this[v]*dt,-.75,.75); if(Math.abs(this[g])<.002&&Math.abs(this[v])<.02) this[g]=this[v]=0; } const s=Math.sin(this.rumbo),c=Math.cos(this.rumbo), lx=this.golpeX*c-this.golpeZ*s, lz=this.golpeX*s+this.golpeZ*c; for(const [p,k] of[[VIENTRE,.45],[PECHO,.55],[CABEZA,-.35]]){ qEje(_q,0,1,0,0,lz*k); qEje(_q,4,0,0,1,-lx*k); qMul(_q,8,_q,0,_q,4); qMul(o.q,p*4,_q,8,o.q,p*4); } qEje(_q,0,0,0,1,Math.abs(lx)*.8+Math.abs(lz)*.5); qMul(o.q,BRAZOI*4,_q,0,o.q,BRAZOI*4); qEje(_q,0,0,0,1,-Math.abs(lx)*.8-Math.abs(lz)*.5); qMul(o.q,BRAZOD*4,_q,0,o.q,BRAZOD*4); }
    // la cabeza sigue el balón
    if(this.ojo){ const dx=this.ojo[0]-this.x,dz=this.ojo[2]-this.z,d=Math.hypot(dx,dz); let y=angDif(this.rumbo+(a?this.giroPose():0),Math.atan2(dx,dz)),p=Math.atan2(this.ojo[1]-1.6,Math.max(.6,d)); const w=a?(a.tipo==='levanta'||a.tipo==='celebra'||a.tipo==='barrida'||a.nom.startsWith('at_')?0:.35):1; if(Math.abs(y)>2.1) y=0; y=lim(y,-1.15,1.15)*w;p=lim(p,-.75,.5)*w; this.miraY=amort(this.miraY,y,7,dt);this.miraP=amort(this.miraP,p,7,dt); } else { this.miraY=amort(this.miraY,0,5,dt);this.miraP=amort(this.miraP,0,5,dt); }
    if(Math.abs(this.miraY)+Math.abs(this.miraP)>.01){ qEje(_q,0,0,1,0,this.miraY*.28); qMul(o.q,PECHO*4,o.q,PECHO*4,_q,0); qEje(_q,0,0,1,0,this.miraY*.62); qEje(_q,4,1,0,0,-this.miraP*.6); qMul(_q,8,_q,0,_q,4); qMez(_q,12,o.q,CABEZA*4,_ID,0,.5*Math.min(1,Math.abs(this.miraY))); qMul(o.q,CABEZA*4,_q,8,_q,12); }
    if(this.brazos) this.brazos(o);
    directa(this.E,o,this.x,0,this.z,this.rumbo,this.esc,this.P,this.R); this.pies(dt);
    if(this.manosA) this.agarra(this.manosA);
    capsulas(this.E,this.P,this.R,this.esc,this.C); const pu=a&&(a.tipo==='celebra'&&/puno|rodillas|fest/.test(a.nom))?1:this.vel>4?.55:.12; this.mano[0]=amort(this.mano[0],this.manosA?-.6:pu,8,dt);this.mano[1]=amort(this.mano[1],this.manosA?-.6:pu,8,dt);
  }
  /** pies: que no se entierren y que el que toca el balón llegue a él */
  pies(dt){ const E=this.E,P=this.P,R=this.R,e=this.esc, min=E.tobillo*e;
    if(this.toque&&!this.acc){ const q=this.toque; q.t+=dt; const w=q.t<.16?Math.sin(lim((q.t+.05)/.21,0,1)*PI):0; if(q.t>.16) this.toque=null; else if(w>0){ const izq=q.izq, s=Math.sin(this.rumbo),c=Math.cos(this.rumbo); const m=izq?MUSLOI:MUSLOD; const bx=q.b[0]-s*.20-(izq?-1:1)*c*.03,bz=q.b[2]-c*.20+(izq?-1:1)*s*.03; if(Math.hypot(bx-P[m*3],bz-P[m*3+2])<.95) inversa(E,P,R,m,m+1,m+2,bx,Math.max(min+.015,q.b[1]-.02),bz,e,w*.85,1); } }
    for(const p of[PIEI,PIED]){ const k=p*3; // punta del pie por debajo del pasto
      qRot(_v,0,R,p*4,E.punta[0]*(p===PIED?-1:1)*e,(-E.tobillo+.012)*e,E.punta[2]*e); qRot(_v,3,R,p*4,0,(-E.tobillo+.012)*e,-.05*e); const b=Math.min(P[k+1]+_v[1],P[k+1]+_v[4]); if(b<-.004&&P[1]>.42*e){ inversa(E,P,R,p-2,p-1,p,P[k],P[k+1]-b,P[k+2],e,1,1); } } }
  /** lleva las dos manos hacia un punto (el arquero con el balón) */
  agarra(b){ const E=this.E,P=this.P,R=this.R,e=this.esc; for(const [m,l] of[[BRAZOI,1],[BRAZOD,-1]]){ qRot(_v,0,R,PECHO*4,l*.105,-.02,-.02); inversa(E,P,R,m,m+1,-1,b[0]+_v[0],b[1]+_v[1],b[2]+_v[2],e,.95,-1,E.antebrazo+.05); } }
  manoPos(l,o){ const p=l?ANTED:ANTEI,k=p*3; qRot(_v,0,this.R,p*4,0,-(this.E.antebrazo+.09)*this.esc,0); o[0]=this.P[k]+_v[0];o[1]=this.P[k+1]+_v[1];o[2]=this.P[k+2]+_v[2]; return o; }
  frente(o){ qRot(o,0,this.R,PECHO*4,0,0,1); return o; }
}
const _PP=new Float32Array(NP*3),_RR=new Float32Array(NP*4),_ID=new Float32Array([0,0,0,1]);
