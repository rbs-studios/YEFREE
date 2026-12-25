/* Golazo · física: balón (rebote, efecto, roce), postes, red de tela y muñeco ragdoll con músculos.
   No usa three.js, así la misma física corre en el navegador y en las pruebas. */
import { lim, mez, qMul, qRot, qRotInv, qNorm, qVec, qMulInv } from './golazo-mate.js';
import { NP, PADRE, PELVIS, VIENTRE, PECHO, CABEZA, BRAZOI, ANTEI, BRAZOD, ANTED, MUSLOI, PIERNAI, PIEI, MUSLOD, PIERNAD, PIED } from './golazo-anim.js';

export const RB=.11, MB=.43, G=9.81, ARCO={ancho:7.32,alto:2.44,poste:.06,fondo:2.0,fondoAlto:.95};
const _a=new Float64Array(12);

// ───────── balón ─────────
export class Balon{
  constructor(){ this.p=[0,RB,0]; this.v=[0,0,0]; this.w=[0,0,0]; this.q=new Float32Array([0,0,0,1]); this.golpes=[]; this.enRed=0; this.quieto=0; }
  pon(x,y,z){ this.p[0]=x;this.p[1]=Math.max(RB,y);this.p[2]=z; this.v[0]=this.v[1]=this.v[2]=0; this.w[0]=this.w[1]=this.w[2]=0; this.enRed=0; }
  vel(){ const v=this.v; return Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]); }
  copia(b){ for(let i=0;i<3;i++){ this.p[i]=b.p[i];this.v[i]=b.v[i];this.w[i]=b.w[i]; } this.enRed=b.enRed; return this; }
  /** un paso corto. cancha: {L,A} largo y ancho. Devuelve golpes en this.golpes: {t:'piso'|'palo'|'travesano'|'red'|'valla', f} */
  paso(dt,cancha){
    const p=this.p,v=this.v,w=this.w, s=Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]), k=(s>14?.0105:.0125)*s, m=.0048;
    const ax=-k*v[0]+m*(w[1]*v[2]-w[2]*v[1]), ay=-G-k*v[1]+m*(w[2]*v[0]-w[0]*v[2]), az=-k*v[2]+m*(w[0]*v[1]-w[1]*v[0]);
    v[0]+=ax*dt;v[1]+=ay*dt;v[2]+=az*dt; p[0]+=v[0]*dt;p[1]+=v[1]*dt;p[2]+=v[2]*dt;
    const d=Math.exp(-.25*dt); w[0]*=d;w[1]*=d;w[2]*=d;
    if(p[1]<=RB){ p[1]=RB; const vn=-v[1];
      if(vn>.55){ const e=vn>9?.52:.64-.012*vn; v[1]=vn*e; this.roce(.42*vn*(1+e)); this.golpes.push({t:'piso',f:vn}); }
      else { v[1]=0; const h=Math.hypot(v[0],v[2]); if(h>1e-3){ const f=Math.max(0,h-(.75+.095*h)*dt)/h; v[0]*=f;v[2]*=f; if(h<.06){v[0]=v[2]=0;} }
        // rueda: el giro sigue al avance
        const r=1-Math.exp(-14*dt), wx=v[2]/RB, wz=-v[0]/RB; w[0]+=(wx-w[0])*r; w[2]+=(wz-w[2])*r; w[1]*=Math.exp(-1.2*dt); } }
    this.arcos(cancha,dt); this.vallas(cancha); this.gira(dt);
  }
  roce(maxImp){ // roce con el piso: cambia avance por giro
    const v=this.v,w=this.w, sx=v[0]+w[2]*RB, sz=v[2]-w[0]*RB, s=Math.hypot(sx,sz); if(s<1e-4) return; const j=Math.min(maxImp,s/(1+2.5))/s, dx=-sx*j,dz=-sz*j; v[0]+=dx;v[2]+=dz; w[2]+=dx*2.5/RB; w[0]-=dz*2.5/RB; }
  gira(dt){ const w=this.w,a=Math.sqrt(w[0]*w[0]+w[1]*w[1]+w[2]*w[2]); if(a<1e-3) return; const h=a*dt/2,s=Math.sin(h)/a; _q4[0]=w[0]*s;_q4[1]=w[1]*s;_q4[2]=w[2]*s;_q4[3]=Math.cos(h); qMul(this.q,0,_q4,0,this.q,0); qNorm(this.q,0); }
  palo(ax,ay,az,bx,by,bz,r,t){ const p=this.p,v=this.v, dx=bx-ax,dy=by-ay,dz=bz-az, u=lim(((p[0]-ax)*dx+(p[1]-ay)*dy+(p[2]-az)*dz)/(dx*dx+dy*dy+dz*dz),0,1); let nx=p[0]-ax-dx*u,ny=p[1]-ay-dy*u,nz=p[2]-az-dz*u; const l=Math.sqrt(nx*nx+ny*ny+nz*nz); if(l>=RB+r||l<1e-6) return false; nx/=l;ny/=l;nz/=l; const o=RB+r-l; p[0]+=nx*o;p[1]+=ny*o;p[2]+=nz*o; const vn=v[0]*nx+v[1]*ny+v[2]*nz; if(vn<0){ const j=-(1.68)*vn; v[0]+=nx*j;v[1]+=ny*j;v[2]+=nz*j; if(vn<-1.2) this.golpes.push({t,f:-vn}); } return true; }
  arcos(c,dt){ const p=this.p,v=this.v; if(Math.abs(p[0])<c.L/2-.6||Math.abs(p[2])>ARCO.ancho/2+3){ if(this.enRed) this.enRed=0; return; }
    const s=p[0]>0?1:-1, gx=s*c.L/2, W=ARCO.ancho/2+ARCO.poste, H=ARCO.alto+ARCO.poste, r=ARCO.poste;
    this.palo(gx,0,-W,gx,H,-W,r,'palo'); this.palo(gx,0,W,gx,H,W,r,'palo'); this.palo(gx,H,-W,gx,H,W,r,'travesano');
    // red: planos elásticos. x local hacia adentro del arco
    const x=(p[0]-gx)*s, h=p[1], z=p[2]; if(x<-.05||x>4.2){ this.enRed=0; return; }
    const df=ARCO.fondo+(ARCO.fondoAlto-ARCO.fondo)*Math.min(h,H)/H, al=Math.atan2(ARCO.fondo-ARCO.fondoAlto,H), ca=Math.cos(al), sa=Math.sin(al), dentro=x<df+.02+(this.enRed>0?1.2:0)&&Math.abs(z)<W+(this.enRed>0?1:0)&&h<H+(this.enRed>0?1:0);
    if(this.enRed===0) this.enRed=x<df&&Math.abs(z)<W&&h<H?1:-1;
    const muelle=(pen,nx,ny,nz)=>{ if(pen<=0) return; pen=Math.min(pen,1.1); const vn=v[0]*s*nx+v[1]*ny+v[2]*nz, a=(vn>0?-620*pen-17*vn:-70*pen-16*vn)*dt, a2=vn>0?Math.max(a,-vn-1.5*pen):a; v[0]+=a2*nx*s; v[1]+=a2*ny; v[2]+=a2*nz; const f=Math.exp(-5*dt); v[0]*=f;v[2]*=f;v[1]*=f; if(vn>3) this.golpes.push({t:'red',f:vn}); };
    if(this.enRed>0){ muelle((x-df)*ca+RB*.6,ca,sa,0); muelle(Math.abs(z)-W+RB*.6,0,0,Math.sign(z)); if(x<ARCO.fondoAlto+.4) muelle(h-H+RB*.6,0,1,0); }
    else if(dentro===false){ // por fuera: costado, fondo o techo
      const px=x>0&&x<df?RB-(Math.abs(z)-W):0; if(h<H&&px>0&&px<.6&&x>.05) muelle(px,0,0,-Math.sign(z)); if(Math.abs(z)<W&&h<H){ const q=RB-(x-df)*ca; if(q>0&&q<.6) muelle(q,-ca,-sa,0); } if(Math.abs(z)<W&&x<ARCO.fondoAlto+.2&&x>.05){ const q=RB-(h-H); if(q>0&&q<.5) muelle(q,0,-1,0); } }
  }
  vallas(c){ // publicidad alrededor de la cancha: el balón no se pierde en las gradas
    const p=this.p,v=this.v, X=c.L/2+c.bx-RB, Z=c.A/2+c.bz-RB; if(p[1]>9) return; if(p[1]>1.0&&Math.abs(p[0])<X+1.4&&Math.abs(p[2])<Z+1.4) return;
    if(Math.abs(p[0])>X&&Math.abs(p[0])<X+2.5&&p[1]<1.0){ const s=Math.sign(p[0]); p[0]=s*X; if(v[0]*s>0){ if(v[0]*s>2) this.golpes.push({t:'valla',f:v[0]*s}); v[0]*=-.45; } }
    if(Math.abs(p[2])>Z&&Math.abs(p[2])<Z+2.5&&p[1]<1.0){ const s=Math.sign(p[2]); p[2]=s*Z; if(v[2]*s>0){ if(v[2]*s>2) this.golpes.push({t:'valla',f:v[2]*s}); v[2]*=-.45; } }
    if(Math.abs(p[0])>X+1.4){ p[0]=Math.sign(p[0])*(X+1.4); v[0]*=-.3; v[2]*=.6; } if(Math.abs(p[2])>Z+1.4){ p[2]=Math.sign(p[2])*(Z+1.4); v[2]*=-.3; v[0]*=.6; } }
}
const _q4=new Float32Array(4);
/** dónde estará el balón dentro de t segundos (sin jugadores): devuelve posiciones cada 1/30 s */
const _fb=new Balon(); export function prediccion(b,cancha,seg,cada=1/30,out=[]){ _fb.copia(b); _fb.golpes.length=0; out.length=0; const n=Math.round(seg/cada); for(let i=0;i<=n;i++){ out.push([_fb.p[0],_fb.p[1],_fb.p[2]]); _fb.paso(cada/2,cancha); _fb.paso(cada/2,cancha); } _fb.golpes.length=0; return out; }

// ───────── red de tela ─────────
export class RedArco{
  constructor(lado,cancha){ this.s=lado; this.gx=lado*cancha.L/2; const W=ARCO.ancho/2+ARCO.poste, H=ARCO.alto+ARCO.poste, F=ARCO.fondo, FA=ARCO.fondoAlto, idx=new Map(), P=[], fijo=[], uv=[], tri=[], ar=[];
    const pt=(x,y,z,f,u,v)=>{ const k=Math.round(x*500)+'_'+Math.round(y*500)+'_'+Math.round(z*500)+'_'+(u<-50?1:u>50?2:0); let i=idx.get(k); if(i===undefined){ i=P.length/3; idx.set(k,i); P.push(this.gx+x*lado,y,z); fijo.push(f?0:1); uv.push(u<-50?u+100:u>50?u-100:u,v); } else if(f) fijo[i]=0; return i; };
    const malla=(nu,nv,f)=>{ const g=[]; for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) g.push(f(i/nu,j/nv,i,j)); const at=(i,j)=>g[j*(nu+1)+i]; for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++){ if(i<nu) ar.push(at(i,j),at(i+1,j)); if(j<nv) ar.push(at(i,j),at(i,j+1)); if(i<nu&&j<nv) tri.push(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j),at(i+1,j+1),at(i,j+1)); } };
    const perf=t=>{ const a=FA,b=Math.hypot(F-FA,H),d=t*(a+b); if(d<=a) return [d,H-.05*Math.sin(d/a*Math.PI),d]; const k=(d-a)/b; return [FA+(F-FA)*k,H*(1-k),d]; };
    malla(26,14,(u,t,i,j)=>{ const q=perf(t); return pt(q[0],q[1],mez(-W,W,u),j===0||j===14||((i===0||i===26)&&j===4),mez(-W,W,u),q[2]); });
    // costados: comparten el borde de atrás con el fondo por cercanía (amarres)
    this.amarre=[]; for(const s of[-1,1]) malla(6,10,(u,t,i,j)=>{ const y=H*(1-t), d=F+(FA-F)*y/H, x=u*d; return pt(x,y,s*W,i===0||j===10||(j===0),s*100+x,y); });
    this.p=new Float32Array(P); this.a=new Float32Array(P); this.r=new Float32Array(P); this.f=new Uint8Array(fijo); this.uv=new Float32Array(uv); this.idx=tri; this.n=fijo.length; this.ar=new Uint16Array(ar); this.l=new Float32Array(ar.length/2); for(let i=0;i<this.l.length;i++){ const a=ar[i*2]*3,b=ar[i*2+1]*3; this.l[i]=Math.hypot(P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2])*1.012; }
    // unir costuras entre costado y fondo
    const ini=27*15; for(let i=ini;i<this.n;i++){ if(!fijo[i]) continue; let mj=-1,md=.24; for(let j=0;j<ini;j++){ if(!fijo[j]) continue; const d=Math.hypot(P[i*3]-P[j*3],P[i*3+1]-P[j*3+1],P[i*3+2]-P[j*3+2]); if(d<md){md=d;mj=j;} } if(mj>=0) this.amarre.push(i,mj,md); }
    this.activa=0; this.cambio=true; for(let i=0;i<90;i++) this.paso(1/60,null); this.r.set(this.p); this.activa=0; }
  paso(dt,b){
    const gx=this.gx,s=this.s; let cerca=false; if(b){ const x=(b.p[0]-gx)*s; cerca=x>-.3&&x<4&&Math.abs(b.p[2])<5&&b.p[1]<3.4&&b.enRed!==0; if(cerca) this.activa=1.6; } else this.activa=1;
    if(this.activa<=0) return; this.activa-=dt; this.cambio=true; const p=this.p,a=this.a,f=this.f,n=this.n, da=Math.exp(-1.9*dt), g=-6*dt*dt;
    for(let i=0;i<n;i++){ if(!f[i]) continue; const k=i*3; for(let c=0;c<3;c++){ const x=p[k+c]; p[k+c]=x+(x-a[k+c])*da+(c===1?g:0); a[k+c]=x; } }
    const empuja=()=>{ if(!cerca) return; const bx=b.p[0],by=b.p[1],bz=b.p[2], x=(bx-gx)*s, H=ARCO.alto+.06, W=ARCO.ancho/2+.06, df=ARCO.fondo+(ARCO.fondoAlto-ARCO.fondo)*Math.min(by,H)/H, sg=b.enRed>0?1:-1, al=Math.atan2(ARCO.fondo-ARCO.fondoAlto,H);
      const d1=((x-df)*Math.cos(al))*sg, d2=(Math.abs(bz)-W)*sg, d3=(by-H)*sg; let nx,ny,nz; if(d1>=d2&&d1>=d3){ nx=s*Math.cos(al)*sg;ny=Math.sin(al)*sg;nz=0; if(d1<-.2) return; } else if(d2>=d3){ nx=0;ny=0;nz=Math.sign(bz)*sg; if(d2<-.2) return; } else { nx=0;ny=sg;nz=0; if(d3<-.2) return; }
      for(let i=0;i<n;i++){ if(!f[i]) continue; const k=i*3, dx=p[k]-bx,dy=p[k+1]-by,dz=p[k+2]-bz, h=dx*nx+dy*ny+dz*nz; if(h<-1.4||h>RB) continue; const r2=dx*dx+dy*dy+dz*dz-h*h; if(r2>.1024) continue; const q=RB*(1-r2/.1024)+.01-(r2/.1024)*.10; if(h<q){ p[k]+=nx*(q-h);p[k+1]+=ny*(q-h);p[k+2]+=nz*(q-h); } } };
    const ar=this.ar,l=this.l,am=this.amarre; for(let it=0;it<5;it++){ empuja(); for(let e=0;e<l.length;e++){ const i=ar[e*2],j=ar[e*2+1], w=f[i]+f[j]; if(!w) continue; const A=i*3,B=j*3,dx=p[B]-p[A],dy=p[B+1]-p[A+1],dz=p[B+2]-p[A+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz); if(d<=l[e]||d<1e-6) continue; const k=(d-l[e])/d/w; if(f[i]){ p[A]+=dx*k;p[A+1]+=dy*k;p[A+2]+=dz*k; } if(f[j]){ p[B]-=dx*k;p[B+1]-=dy*k;p[B+2]-=dz*k; } }
      for(let e=0;e<am.length;e+=3){ const A=am[e]*3,B=am[e+1]*3, dx=p[B]-p[A],dy=p[B+1]-p[A+1],dz=p[B+2]-p[A+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),q=am[e+2]; if(d<=q) continue; const k=(d-q)/d/2; p[A]+=dx*k;p[A+1]+=dy*k;p[A+2]+=dz*k; p[B]-=dx*k;p[B+1]-=dy*k;p[B+2]-=dz*k; } }
    for(let i=0;i<n;i++) if(f[i]&&p[i*3+1]<.01) p[i*3+1]=.01;
  }
}

// ───────── ragdoll ─────────
const MASA=[11,10,18,5.5,2.1,1.9,2.1,1.9,8,3.6,1.2,8,3.6,1.2], INER=[.14,.11,.26,.035,.021,.024,.021,.024,.135,.07,.012,.135,.07,.012];
/** límites de cada articulación respecto de su padre: [xmin,xmax,zmin,zmax,torsión] en radianes */
const LIMITE=[null,[-.3,.55,-.3,.3,.3],[-.35,.6,-.35,.35,.4],[-.65,.75,-.55,.55,1.0],[-2.8,.95,-.55,2.5,1.3],[-2.45,.0,-.12,.12,.9],[-2.8,.95,-2.5,.55,1.3],[-2.45,.0,-.12,.12,.9],[-2.05,.5,-.4,.85,.6],[0,2.45,-.05,.05,.12],[-.5,.8,-.35,.35,.35],[-2.05,.5,-.85,.4,.6],[0,2.45,-.05,.05,.12],[-.5,.8,-.35,.35,.35]];
const MUSC=[0,300,300,55,70,36,70,36,230,150,34,230,150,34];
/** cápsulas del cuerpo para chocar con el balón: por parte, extremos A y B y radio */
export const RADIOC=[.125,.125,.14,.115,.052,.047,.052,.047,.082,.06,.05,.082,.06,.05];
export function capsulas(E,P,R,esc,o){ const pon=(p,k,x,y,z)=>{ qRot(_a,0,R,p*4,x*esc,y*esc,z*esc); o[p*6+k]=P[p*3]+_a[0];o[p*6+k+1]=P[p*3+1]+_a[1];o[p*6+k+2]=P[p*3+2]+_a[2]; };
  pon(0,0,.07,-.02,0);pon(0,3,-.07,-.02,0); pon(1,0,.03,.05,0);pon(1,3,-.03,.05,0); pon(2,0,.08,.15,-.01);pon(2,3,-.08,.15,-.01); const c=E.cuello; pon(3,0,c[0],c[1]+.05,c[2]+.015);pon(3,3,c[0],c[1]+.10,c[2]+.02);
  for(const p of[4,6,8,11]){ pon(p,0,0,0,0); const h=(p+1)*3; o[p*6+3]=P[h];o[p*6+4]=P[h+1];o[p*6+5]=P[h+2]; } for(const p of[5,7]){ pon(p,0,0,0,0); pon(p,3,0,-E.antebrazo-.09,0); } for(const p of[9,12]){ pon(p,0,0,0,0); const h=(p+1)*3; o[p*6+3]=P[h];o[p*6+4]=P[h+1];o[p*6+5]=P[h+2]; }
  for(const p of[10,13]){ pon(p,0,0,-E.tobillo+.045,-.035); pon(p,3,E.punta[0]*(p===13?-1:1),-E.tobillo+.045,E.punta[2]); } return o; }

const _r=new Float64Array(24), _qa=new Float64Array(16);
export class Ragdoll{
  constructor(E,esc=1){ this.E=E; this.esc=esc; const n=NP; this.x=new Float64Array(n*3); this.v=new Float64Array(n*3); this.q=new Float64Array(n*4); this.w=new Float64Array(n*3); this.x0=new Float64Array(n*3); this.q0=new Float64Array(n*4); this.im=MASA.map(m=>1/m); this.iI=INER.map((i,k)=>1/(i*esc*esc*(k>3?1.35:1.1)));
    const o=E.o, c=this.c=[[0,0,0],[0,o[PECHO*3+1]/2,0],[0,.13,-.01],[E.cuello[0],E.cuello[1]+.06,E.cuello[2]+.01]]; for(const p of[4,5,6,7,8,9]) c[p]=null; const L=p=>-o[(p+1)*3+1]; c[4]=[0,-L(4)/2,0];c[5]=[0,-(E.antebrazo+.08)/2,0];c[6]=[0,-L(6)/2,0];c[7]=[0,-(E.antebrazo+.08)/2,0];c[8]=[0,-L(8)*.45,0];c[9]=[0,-L(9)*.45,0];c[10]=[E.punta[0]*.35,-.03,E.punta[2]*.35];c[11]=[0,-L(11)*.45,0];c[12]=[0,-L(12)*.45,0];c[13]=[-E.punta[0]*.35,-.03,E.punta[2]*.35];
    this.ja=[];this.jb=[]; for(let p=0;p<n;p++){ c[p]=c[p].map(v=>v*esc); if(p){ const a=PADRE[p]; this.ja[p]=[o[p*3]*esc-c[a][0],o[p*3+1]*esc-c[a][1],o[p*3+2]*esc-c[a][2]]; this.jb[p]=c[p].map(v=>-v); } }
    // esferas de contacto: [parte, x,y,z (desde el centro de masa), radio]
    const e=esc, S=this.S=[], s=(p,x,y,z,r)=>S.push([p,x*e-c[p][0],y*e-c[p][1],z*e-c[p][2],r*e]); s(0,.085,-.03,-.005,.115);s(0,-.085,-.03,-.005,.115); s(1,0,.05,0,.118); s(2,.095,.17,-.01,.12);s(2,-.095,.17,-.01,.12);s(2,0,.06,.005,.125); s(3,E.cuello[0],E.cuello[1]+.085,E.cuello[2]+.01,.108);
    for(const p of[4,6]) s(p,0,-L(p),0,.05); for(const p of[5,7]) s(p,0,-E.antebrazo-.06,0,.045); for(const p of[8,11]) s(p,0,-L(p),.005,.066); for(const p of[9,12]) s(p,0,-L(p)*.97,0,.05); for(const p of[10,13]){ s(p,0,-E.tobillo+.036,-.045,.036); s(p,E.punta[0]*(p===13?-1:1),-E.tobillo+.03,E.punta[2]*1.12,.03); }
    // pares que no deben atravesarse
    this.pares=[[11,12],[13,14],[9,0],[9,2],[10,1],[10,2],[9,5],[10,5],[7,2],[8,2],[13,12],[14,11],[9,3],[10,4],[9,6],[10,6]]; this.mu=.62; this.t=0; this.nMusc=1; this.golpe=0; }
  /** entra en ragdoll desde la animación. P0,R0 = pose del paso anterior, dt entre ambas */
  entra(P,R,P0,R0,dt){ for(let p=0;p<NP;p++){ const i=p*3,j=p*4,c=this.c[p]; qRot(_r,0,R,j,c[0],c[1],c[2]); qRot(_r,3,R0,j,c[0],c[1],c[2]); for(let k=0;k<3;k++){ this.x[i+k]=P[i+k]+_r[k]; this.v[i+k]=lim((P[i+k]+_r[k]-P0[i+k]-_r[3+k])/dt,-14,14); } for(let k=0;k<4;k++) this.q[j+k]=R[j+k];
      // velocidad angular = 2·(q·conj(q0))/dt
      const a=R,b=R0, bx=-b[j],by=-b[j+1],bz=-b[j+2],bw=b[j+3]; let x=a[j+3]*bx+a[j]*bw+a[j+1]*bz-a[j+2]*by,y=a[j+3]*by-a[j]*bz+a[j+1]*bw+a[j+2]*bx,z=a[j+3]*bz+a[j]*by-a[j+1]*bx+a[j+2]*bw,w=a[j+3]*bw-a[j]*bx-a[j+1]*by-a[j+2]*bz; const s=(w<0?-2:2)/dt; this.w[i]=lim(x*s,-18,18);this.w[i+1]=lim(y*s,-18,18);this.w[i+2]=lim(z*s,-18,18); } this.t=0; this.golpe=0; }
  /** impulso (N·s) sobre una parte, en un punto del mundo o en su centro */
  empuja(p,jx,jy,jz,px,py,pz){ const i=p*3,m=this.im[p]; this.v[i]+=jx*m;this.v[i+1]+=jy*m;this.v[i+2]+=jz*m; if(px!==undefined){ const rx=px-this.x[i],ry=py-this.x[i+1],rz=pz-this.x[i+2],k=this.iI[p]; this.w[i]+=(ry*jz-rz*jy)*k;this.w[i+1]+=(rz*jx-rx*jz)*k;this.w[i+2]+=(rx*jy-ry*jx)*k; } }
  rota(p,x,y,z){ const q=this.q,j=p*4,a=q[j],b=q[j+1],c=q[j+2],w=q[j+3]; q[j]=a+.5*(x*w+y*c-z*b);q[j+1]=b+.5*(y*w+z*a-x*c);q[j+2]=c+.5*(z*w+x*b-y*a);q[j+3]=w-.5*(x*a+y*b+z*c); const l=1/Math.sqrt(q[j]*q[j]+q[j+1]*q[j+1]+q[j+2]*q[j+2]+q[j+3]*q[j+3]); q[j]*=l;q[j+1]*=l;q[j+2]*=l;q[j+3]*=l; }
  /** avanza dt. pose = postura que buscan los músculos; fuerza 0..1; obs = obstáculos [{x,z,r,h}] y postes */
  paso(dt,n,pose,fuerza,obs){
    const h=dt/n,x=this.x,v=this.v,q=this.q,w=this.w,x0=this.x0,q0=this.q0,im=this.im,iI=this.iI,S=this.S; this.t+=dt; this.golpe=0;
    for(let it=0;it<n;it++){
      x0.set(x);q0.set(q); for(let p=0;p<NP;p++){ const i=p*3; v[i+1]-=G*h; x[i]+=v[i]*h;x[i+1]+=v[i+1]*h;x[i+2]+=v[i+2]*h; this.rota(p,w[i]*h,w[i+1]*h,w[i+2]*h); }
      for(let p=1;p<NP;p++) this.junta(p,h,pose,fuerza);
      for(let p=1;p<NP;p++) this.ancla(p);
      // piso
      for(let k=0;k<S.length;k++){ const s=S[k],p=s[0],i=p*3; qRot(_r,0,q,p*4,s[1],s[2],s[3]); const y=x[i+1]+_r[1]-s[4]; if(y>=0) continue; const rx=_r[0],ry=_r[1]-s[4]*.6,rz=_r[2], wn=im[p]+iI[p]*(rz*rz+rx*rx), l=-y/wn; x[i+1]+=im[p]*l; this.rota(p,-rz*l*iI[p],0,rx*l*iI[p]);
        qRot(_r,3,q0,p*4,s[1],s[2],s[3]); const dx=x[i]+_r[0]-x0[i]-_r[3], dz=x[i+2]+_r[2]-x0[i+2]-_r[5], d=Math.sqrt(dx*dx+dz*dz); if(d>1e-7){ const tope=this.mu*-y, f=Math.min(1,tope/d), tx=-dx*f,tz=-dz*f, nx=tx/(d*f),nz=tz/(d*f), cx=ry*nz,cy=rz*nx-rx*nz,cz=-ry*nx, wt=im[p]+iI[p]*(cx*cx+cy*cy+cz*cz), lt=d*f/wt; x[i]+=im[p]*lt*nx; x[i+2]+=im[p]*lt*nz; this.rota(p,cx*lt*iI[p],cy*lt*iI[p],cz*lt*iI[p]); }
        const vy=-v[i+1]; if(vy>this.golpe&&p<4) this.golpe=vy; }
      if(it%2===0){ for(const [a,b] of this.pares) this.par(S[a],S[b]); if(obs) for(const o of obs) this.obst(o); }
      const ih=1/h; for(let p=0;p<NP;p++){ const i=p*3,j=p*4; for(let k=0;k<3;k++) v[i+k]=(x[i+k]-x0[i+k])*ih; const ax=q[j],ay=q[j+1],az=q[j+2],aw=q[j+3],bx=-q0[j],by=-q0[j+1],bz=-q0[j+2],bw=q0[j+3]; const s=(aw*bw-ax*bx-ay*by-az*bz<0?-2:2)*ih; w[i]=(aw*bx+ax*bw+ay*bz-az*by)*s;w[i+1]=(aw*by-ax*bz+ay*bw+az*bx)*s;w[i+2]=(aw*bz+ax*by-ay*bx+az*bw)*s; }
      // amortiguación entre huesos vecinos y del aire
      const da=1-Math.exp(-(7+16*fuerza)*h), g=Math.exp(-.35*h), gl=Math.exp(-.12*h); for(let p=1;p<NP;p++){ const i=p*3,a=PADRE[p]*3,wa=iI[PADRE[p]],wb=iI[p],s=da/(wa+wb); for(let k=0;k<3;k++){ const d=(w[i+k]-w[a+k])*s; w[i+k]-=d*wb; w[a+k]+=d*wa; } } for(let i=0;i<NP*3;i++){ w[i]=lim(w[i]*g,-26,26); v[i]=lim(v[i]*gl,-22,22); }
    } }
  junta(p,h,pose,f){ const a=PADRE[p],q=this.q,iI=this.iI,wa=iI[a],wb=iI[p],W=wa+wb, L=LIMITE[p]; // rel = conj(qa)·qb
    qMulInv(_qa,0,q,a*4,q,p*4); let rx=_qa[0],ry=_qa[1],rz=_qa[2],rw=_qa[3]; if(rw<0){rx=-rx;ry=-ry;rz=-rz;rw=-rw;} let tl=Math.sqrt(ry*ry+rw*rw), ty=tl>1e-6?ry/tl:0, tw=tl>1e-6?rw/tl:1; // giro sobre el eje largo
    let ta=2*Math.atan2(ty,tw); if(ta>Math.PI) ta-=2*Math.PI; const sx=rx*tw+rz*ty,sz=rz*tw-rx*ty,sw=tl, sn=Math.sqrt(sx*sx+sz*sz), an=2*Math.atan2(sn,sw), kk=sn>1e-6?an/sn:2; let vx=sx*kk,vz=sz*kk; const cx=lim(vx,L[0],L[1]),cz=lim(vz,L[2],L[3]),ct=lim(ta,-L[4],L[4]);
    if(cx!==vx||cz!==vz||ct!==ta){ const m=Math.sqrt(cx*cx+cz*cz),si=m>1e-6?Math.sin(m/2)/m:.5,co=Math.cos(m/2),s2=Math.sin(ct/2),c2=Math.cos(ct/2),ex=cx*si,ez=cz*si; _qa[4]=ex*c2-ez*s2;_qa[5]=co*s2;_qa[6]=ez*c2+ex*s2;_qa[7]=co*c2; this.hacia(a,p,wa,wb,W,.75); }
    if(pose&&f>0){ const K=MUSC[p]*f, k=W/(W+1/(K*h*h)); const P=pose.q,j=p*4; _qa[4]=P[j];_qa[5]=P[j+1];_qa[6]=P[j+2];_qa[7]=P[j+3]; this.hacia(a,p,wa,wb,W,k); } }
  /** gira a y p para que la rotación relativa se acerque a _qa[4..7] */
  hacia(a,p,wa,wb,W,k){ const q=this.q; qMul(_qa,8,q,a*4,_qa,4); const j=p*4, bx=-q[j],by=-q[j+1],bz=-q[j+2],bw=q[j+3],ax=_qa[8],ay=_qa[9],az=_qa[10],aw=_qa[11]; let s=aw*bw-ax*bx-ay*by-az*bz<0?-2:2; s*=k/W; const ex=(aw*bx+ax*bw+ay*bz-az*by)*s,ey=(aw*by-ax*bz+ay*bw+az*bx)*s,ez=(aw*bz+ax*by-ay*bx+az*bw)*s; this.rota(p,ex*wb,ey*wb,ez*wb); this.rota(a,-ex*wa,-ey*wa,-ez*wa); }
  ancla(p){ const a=PADRE[p],x=this.x,q=this.q,A=a*3,B=p*3,ja=this.ja[p],jb=this.jb[p]; qRot(_r,0,q,a*4,ja[0],ja[1],ja[2]); qRot(_r,3,q,p*4,jb[0],jb[1],jb[2]); this.une(a,p,_r[0],_r[1],_r[2],_r[3],_r[4],_r[5],0); }
  /** lleva los puntos xa+ra y xb+rb a distancia ≤0 (min=0) o ≥min */
  une(a,b,ax,ay,az,bx,by,bz,min){ const x=this.x,A=a*3,B=b*3; let dx=x[B]+bx-x[A]-ax,dy=x[B+1]+by-x[A+1]-ay,dz=x[B+2]+bz-x[A+2]-az; const d=Math.sqrt(dx*dx+dy*dy+dz*dz); if(d<1e-9||(min&&d>=min)) return; dx/=d;dy/=d;dz/=d; const im=this.im,iI=this.iI, ux=ay*dz-az*dy,uy=az*dx-ax*dz,uz=ax*dy-ay*dx, vx=by*dz-bz*dy,vy=bz*dx-bx*dz,vz=bx*dy-by*dx, W=im[a]+im[b]+iI[a]*(ux*ux+uy*uy+uz*uz)+iI[b]*(vx*vx+vy*vy+vz*vz), l=(d-min)/W; x[A]+=dx*l*im[a];x[A+1]+=dy*l*im[a];x[A+2]+=dz*l*im[a]; x[B]-=dx*l*im[b];x[B+1]-=dy*l*im[b];x[B+2]-=dz*l*im[b]; this.rota(a,ux*l*iI[a],uy*l*iI[a],uz*l*iI[a]); this.rota(b,-vx*l*iI[b],-vy*l*iI[b],-vz*l*iI[b]); }
  par(s,t){ qRot(_r,0,this.q,s[0]*4,s[1],s[2],s[3]); qRot(_r,3,this.q,t[0]*4,t[1],t[2],t[3]); this.une(s[0],t[0],_r[0],_r[1],_r[2],_r[3],_r[4],_r[5],(s[4]+t[4])*.92); }
  /** obstáculo vertical (poste u otro jugador de pie) */
  obst(o){ const x=this.x,S=this.S; if(Math.abs(x[0]-o.x)>1.6||Math.abs(x[2]-o.z)>1.6) return; for(let k=0;k<S.length;k++){ const s=S[k],p=s[0],i=p*3; qRot(_r,0,this.q,p*4,s[1],s[2],s[3]); const y=x[i+1]+_r[1]; if(y>o.h) continue; let dx=x[i]+_r[0]-o.x,dz=x[i+2]+_r[2]-o.z; const d=Math.sqrt(dx*dx+dz*dz),m=s[4]+o.r; if(d>=m||d<1e-6) continue; dx/=d;dz/=d; const rx=_r[0],ry=_r[1],rz=_r[2],cx=ry*dz,cy=rz*dx-rx*dz,cz=-ry*dx,W=this.im[p]+this.iI[p]*(cx*cx+cy*cy+cz*cz),l=(m-d)*(o.k||1)/W; x[i]+=dx*l*this.im[p];x[i+2]+=dz*l*this.im[p]; this.rota(p,cx*l*this.iI[p],cy*l*this.iI[p],cz*l*this.iI[p]); } }
  /** escribe la pose del mundo: origen de cada articulación y rotación */
  sale(P,R){ for(let p=0;p<NP;p++){ const i=p*3,j=p*4,c=this.c[p]; qRot(_r,0,this.q,j,c[0],c[1],c[2]); for(let k=0;k<3;k++) P[i+k]=this.x[i+k]-_r[k]; for(let k=0;k<4;k++) R[j+k]=this.q[j+k]; } }
  rapidez(){ const v=this.v; return Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2])*.5+Math.sqrt(v[6]*v[6]+v[7]*v[7]+v[8]*v[8])*.5; }
  /** error máximo de las articulaciones (para las pruebas) */
  error(){ let m=0; for(let p=1;p<NP;p++){ const a=PADRE[p]; qRot(_r,0,this.q,a*4,...this.ja[p]); qRot(_r,3,this.q,p*4,...this.jb[p]); m=Math.max(m,Math.hypot(this.x[p*3]+_r[3]-this.x[a*3]-_r[0],this.x[p*3+1]+_r[4]-this.x[a*3+1]-_r[1],this.x[p*3+2]+_r[5]-this.x[a*3+2]-_r[2])); } return m; }
}

/** choque del balón con un cuerpo. C = cápsulas, C0 = cápsulas del paso anterior. Devuelve {parte, f, nx,ny,nz} o null */
export function choque(b,C,C0,dt,rad,reb=.42,ignora=0){
  const p=b.p,v=b.v; let mejor=null; for(let i=0;i<NP;i++){ if(ignora>>i&1) continue; const k=i*6,ax=C[k],ay=C[k+1],az=C[k+2],dx=C[k+3]-ax,dy=C[k+4]-ay,dz=C[k+5]-az,L=dx*dx+dy*dy+dz*dz,u=L>1e-8?lim(((p[0]-ax)*dx+(p[1]-ay)*dy+(p[2]-az)*dz)/L,0,1):0; let nx=p[0]-ax-dx*u,ny=p[1]-ay-dy*u,nz=p[2]-az-dz*u; const d=Math.sqrt(nx*nx+ny*ny+nz*nz),R=RADIOC[i]*rad+RB; if(d>=R||d<1e-6) continue; nx/=d;ny/=d;nz/=d;
    const w=1-u,vx=((ax-C0[k])*w+(C[k+3]-C0[k+3])*u)/dt,vy=((ay-C0[k+1])*w+(C[k+4]-C0[k+4])*u)/dt,vz=((az-C0[k+2])*w+(C[k+5]-C0[k+5])*u)/dt; const vn=(v[0]-vx)*nx+(v[1]-vy)*ny+(v[2]-vz)*nz; if(!mejor||R-d>mejor.pen) mejor={parte:i,pen:R-d,nx,ny,nz,f:-vn,vx,vy,vz}; }
  if(!mejor) return null; const m=mejor; p[0]+=m.nx*m.pen;p[1]=Math.max(RB,p[1]+m.ny*m.pen);p[2]+=m.nz*m.pen; if(m.f>0){ const j=(1+reb)*m.f; v[0]+=m.nx*j;v[1]+=m.ny*j;v[2]+=m.nz*j; // roce
    const rx=v[0]-m.vx,ry=v[1]-m.vy,rz=v[2]-m.vz,q=rx*m.nx+ry*m.ny+rz*m.nz; const f=.18; v[0]-=(rx-q*m.nx)*f;v[1]-=(ry-q*m.ny)*f;v[2]-=(rz-q*m.nz)*f; for(let k=0;k<3;k++) b.w[k]*=.6; } return m; }
