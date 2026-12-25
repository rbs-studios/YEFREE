/* Golazo · cámaras: transmisión de TV, tercera persona, táctica, presentación y repeticiones en cámara lenta. */
import * as THREE from 'three';
import { lim, mez, amort, angDif, hip2, suave } from './golazo-mate.js';
import { NP } from './golazo-anim.js';
export const VISTAS=['tv','jugador','alta','baja']; export const VISTA_NOM={tv:'Transmisión',jugador:'Detrás del jugador',alta:'Táctica',baja:'A ras del campo'};
export class Camara{
  constructor(cam){ this.cam=cam; this.foco=new THREE.Vector3(); this.pos=new THREE.Vector3(0,15,40); this.fov=30; this.yaw=0; this.vista='tv'; this.tiembla=0; this.corte=true; this.m=new THREE.Vector3(); }
  /** ángulo con el que se interpretan las flechas */
  giro(){ return this.vista==='jugador'?this.yaw:Math.PI; }
  sacudida(f){ this.tiembla=Math.min(1,Math.max(this.tiembla,f)); }
  sigue(dt,o){ // o:{b:[x,y,z], v:[…], c:cancha, j:jugador controlado, lado, fase, movil}
    const {b,v,c}=o, A=c.A,L=c.L, k=this.corte?1e3:1, F=this.foco,P=this.pos; let tx,tz,ty,px,py,pz,fv, r=4.2, rp=3.4; const ancho=this.cam.aspect;
    if(this.vista==='tv'||this.vista==='alta'){ const alta=this.vista==='alta', ad=lim(v[0]*.42,-7,7); let fx=b[0]+ad, fz=b[2]+lim(v[2]*.2,-2,2); if(o.j&&o.fase==='juego'){ fx=mez(fx,o.j.x,.16); fz=mez(fz,o.j.z,.16); } const mx=L/2-(alta?14:9.5)*Math.min(1.25,ancho/1.6); fx=lim(fx,-mx,mx); tx=fx;ty=.5;tz=lim(fz*.62-(alta?0:1),-A*.33,A*.36); const cerca=suave(L*.22,L*.46,Math.abs(b[0])); px=fx*(alta?1:.90);py=(alta?27:14.2)-cerca*(alta?0:1.4);pz=A/2+(alta?15:18.5)-cerca*2.4; fv=(alta?32:23.4)-cerca*1.6; if(ancho<1.25) fv*=mez(1.5,1.12,lim((ancho-.5)/.75,0,1)); else if(ancho<1.7) fv*=mez(1.12,1,(ancho-1.25)/.45); if(o.movil) fv*=.90; r=3.3; rp=2.8; }
    else if(this.vista==='jugador'&&o.j){ const j=o.j, gx=o.lado*L/2, obj=Math.atan2(mez(gx,b[0],.45)-j.x,mez(0,b[2],.6)-j.z), h=hip2(b[0]-j.x,b[2]-j.z)>1.5?Math.atan2(b[0]-j.x,b[2]-j.z):obj; const d=angDif(obj,h), quiere=obj+lim(d,-1.1,1.1)*.55; this.yaw+=angDif(this.yaw,quiere)*(this.corte?1:1-Math.exp(-2.1*dt)); const s=Math.sin(this.yaw),q=Math.cos(this.yaw); tx=j.x+s*4.5;ty=1.15;tz=j.z+q*4.5; px=j.x-s*5.4;py=2.75;pz=j.z-q*5.4; fv=52*(ancho<1?1.25:1); r=9; rp=8; }
    else { tx=b[0]+lim(v[0]*.25,-4,4);ty=.9;tz=b[2]*.8; px=lim(b[0]*.75,-L/2,L/2);py=1.9;pz=A/2+3.4; fv=34; r=4;rp=2.2; }
    F.x=amort(F.x,tx,r*k,dt);F.y=amort(F.y,ty,r*k,dt);F.z=amort(F.z,tz,r*k,dt); P.x=amort(P.x,px,rp*k,dt);P.y=amort(P.y,py,rp*k,dt);P.z=amort(P.z,pz,rp*k,dt); this.fov=amort(this.fov,fv,2.4*k,dt); this.corte=false; this.pon(P,F,this.fov,dt); }
  pon(P,F,fov,dt){ const c=this.cam; c.position.copy(P); if(this.tiembla>0){ this.tiembla=Math.max(0,this.tiembla-dt*1.8); const t=performance.now()*.03,a=this.tiembla*this.tiembla*.35; c.position.x+=Math.sin(t*1.7)*a;c.position.y+=Math.sin(t*2.3+1)*a; } if(c.position.y<.12) c.position.y=.12; c.up.set(0,1,0); c.lookAt(F); if(Math.abs(c.fov-fov)>.01){ c.fov=fov; c.updateProjectionMatrix(); } }
  /** giro lento por el estadio para el menú y la presentación */
  paseo(t,c,dt){ const a=t*.055+.6, R=mez(26,40,.5+.5*Math.sin(t*.09)); this.m.set(Math.sin(a)*R*1.15,7+5*Math.sin(t*.07+1),Math.cos(a)*R*.72); this.foco.set(Math.sin(t*.06)*6,1.1,0); this.pon(this.m,this.foco,40,dt); this.pos.copy(this.m); this.corte=true; }
  cerca(o,ang,dist,alto,fov,dt,y=1.15){ this.m.set(o.x+Math.sin(ang)*dist,alto,o.z+Math.cos(ang)*dist); this.foco.set(o.x,y,o.z); this.pon(this.m,this.foco,fov,dt); this.corte=true; }
}
/** grabadora circular para las repeticiones: postura de todos y balón 30 veces por segundo */
export class Grabadora{
  constructor(n,seg=9){ this.n=n; this.max=Math.round(seg*30); this.q=[]; this.ac=0; }
  graba(dt,cs,b){ this.ac+=dt; if(this.ac<1/30) return; this.ac%=1/30; let f; if(this.q.length>=this.max){ f=this.q.shift(); } else f={P:new Float32Array(this.n*NP*3),R:new Float32Array(this.n*NP*4),v:new Uint8Array(this.n),b:new Float32Array(7)}; cs.forEach((c,i)=>{ if(i>=this.n) return; f.v[i]=c.grupo.visible?1:0; f.P.set(c.P,i*NP*3);f.R.set(c.R,i*NP*4); }); f.b.set([b.position.x,b.position.y,b.position.z,b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w]); this.q.push(f); }
  limpia(){ this.q.length=0; }
  copia(){ const q=this.q.map(f=>({P:f.P.slice(),R:f.R.slice(),v:f.v.slice(),b:f.b.slice()})); return q; }
}
/** director de repeticiones: dos tomas de la misma jugada */
export class Repeticion{
  constructor(cuadros,info,c){ this.q=cuadros; this.i=info; this.c=c; this.t=0; this.toma=0; const n=cuadros.length; this.gol=Math.max(0,n-1-Math.round((info.despues||1.1)*30)); this.tomas=[{a:Math.max(0,this.gol-95),z:Math.min(n-1,this.gol+22),tipo:'lado'},{a:Math.max(0,this.gol-52),z:Math.min(n-1,this.gol+30),tipo:info.palo?'arco':Math.random()<.5?'arco':'jugador'}]; this.f=this.tomas[0].a; this.fin=false; this.pc=new THREE.Vector3(); this.pf=new THREE.Vector3(); this.corte=true; }
  paso(dt){ const T=this.tomas[this.toma]; const falta=this.gol-this.f, lento=falta<34&&falta>-12?.34:falta<=-12?.6:.95; this.f+=dt*30*lento*(this.toma?0.85:1); if(this.f>=T.z){ this.toma++; if(this.toma>=this.tomas.length){ this.toma--; this.f=T.z; this.fin=true; } else { this.f=this.tomas[this.toma].a; this.corte=true; } } }
  pone(cs,b){ const i=Math.min(this.q.length-1,Math.floor(this.f)),k=Math.min(this.q.length-1,i+1),u=this.f-i,a=this.q[i],z=this.q[k]; cs.forEach((c,n)=>{ if(n*NP*3>=a.P.length) return; c.grupo.visible=!!a.v[n]; const p=n*NP*3,q=n*NP*4; for(let m=0;m<NP*3;m++) c.P[m]=a.P[p+m]+(z.P[p+m]-a.P[p+m])*u; for(let m=0;m<NP;m++){ const s=q+m*4; let d=0; for(let w=0;w<4;w++) d+=a.R[s+w]*z.R[s+w]; const sg=d<0?-1:1; let l=0; for(let w=0;w<4;w++){ const v=a.R[s+w]*(1-u)+z.R[s+w]*u*sg; c.R[m*4+w]=v; l+=v*v; } l=1/Math.sqrt(l||1); for(let w=0;w<4;w++) c.R[m*4+w]*=l; } }); b.position.set(a.b[0]+(z.b[0]-a.b[0])*u,a.b[1]+(z.b[1]-a.b[1])*u,a.b[2]+(z.b[2]-a.b[2])*u); b.quaternion.set(a.b[3],a.b[4],a.b[5],a.b[6]).slerp(_q.set(z.b[3],z.b[4],z.b[5],z.b[6]),u); this.bola=b.position; }
  /** nadie pegado a la lente */
  aparta(p,cs,r){ for(const c of cs){ if(!c.grupo.visible) continue; const dx=p.x-c.P[0],dz=p.z-c.P[2],d=hip2(dx,dz)||.01; if(d<r){ p.x+=dx*(r-d)/d; p.z+=dz*(r-d)/d; } } }
  /** de qué lado de la espalda se ve al que patea sin que otro lo tape */
  libre(T){ let m=.55,mc=1e9; for(const g of[.55,-.55,.95,-.95,.2]){ let c=Math.abs(g-.55)*.3; for(let f=T.a;f<this.gol-8;f+=6){ const q=this.q[f],n0=this.i.j*NP*3,x=q.P[n0],z=q.P[n0+2],a=Math.atan2(this.i.gx-x,-z)+g,cx=x-Math.sin(a)*4.6,cz=z-Math.cos(a)*4.6; for(let n=0;n<q.v.length;n++){ if(n===this.i.j||!q.v[n]) continue; const px=q.P[n*NP*3],pz=q.P[n*NP*3+2],d=hip2(px-cx,pz-cz),u=((px-cx)*(x-cx)+(pz-cz)*(z-cz))/21.2; if(d<2.6) c+=2.6-d; if(u>.05&&u<.95&&hip2(px-cx-(x-cx)*u,pz-cz-(z-cz)*u)<.75) c+=1; } } if(c<mc){ mc=c; m=g; } } return m; }
  camara(cam,cs,dt){ const T=this.tomas[this.toma], b=this.bola, s=Math.sign(this.i.gx)||1, L=this.c.L/2; const j=cs[this.i.j]; let P=_p,F=_f, fov=38, alto=0; const antes=this.f<this.gol-26; F.set(b.x,Math.max(.5,b.y),b.z);
    if(T.tipo==='lado'){ const lz=(this.i.z0||1)>0?1:-1; P.set(mez(this.i.x0??b.x,this.i.gx,.38),1.5,lz*Math.min(this.c.A/2+2,Math.abs(this.i.z0||0)+11)); if(antes&&j){ const q=hip2(b.x-j.P[0],b.z-j.P[2]); F.set(j.P[0],1,j.P[2]); F.lerp(b,.45*lim(1.6-q/7,0,1)); alto=4.2+lim(q,0,7)*.28; } else alto=j&&this.f<this.gol-6?5.4:5.0; }
    else if(T.tipo==='arco'){ P.set(this.i.gx+s*4.9,5.1,(b.z>0?-1:1)*2.2); if(antes&&j){ F.set(j.P[0],1,j.P[2]); F.lerp(b,.4); alto=5.4; } else { F.lerp(_z.set(this.i.gx-s*4,.8,b.z*.6),.25); alto=this.f<this.gol-6?6.4:5.6; } }
    else if(j){ const x=j.P[0],z=j.P[2], a=Math.atan2(this.i.gx-x,-z); if(T.ang===undefined) T.ang=this.libre(T); P.set(x-Math.sin(a+T.ang)*4.6,1.25,z-Math.cos(a+T.ang)*4.6); F.set(x,1,z).lerp(b,this.f>this.gol-16?.7:.35); fov=44; }
    this.aparta(P,cs,2.7); const k=this.corte?1:1-Math.exp(-6*dt); this.pc.lerp(P,this.corte?1:1-Math.exp(-2.2*dt)); this.aparta(this.pc,cs,1.9); this.pf.lerp(F,k); if(alto){ alto=Math.max(alto,4.4/cam.cam.aspect); fov=lim(Math.atan(alto/2/Math.max(3,this.pc.distanceTo(this.pf)))*360/Math.PI,9,46); } this.fv=this.corte||!this.fv?fov:mez(this.fv,fov,1-Math.exp(-3*dt)); this.corte=false; cam.pon(this.pc,this.pf,this.fv,dt); }
}
const _q=new THREE.Quaternion(),_p=new THREE.Vector3(),_f=new THREE.Vector3(),_z=new THREE.Vector3();
