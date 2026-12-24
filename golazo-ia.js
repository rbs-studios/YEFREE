/* Golazo · inteligencia de los jugadores que no maneja una persona. Solo decide: mueve j.ent y da órdenes al partido. */
import { PI, lim, mez, angDif, hip2 } from './golazo-mate.js';
import { ARCO } from './golazo-fisica.js';

const va=(j,x,z,rap,cerca=.35)=>{ const e=j.ent, dx=x-j.x,dz=z-j.z,d=Math.hypot(dx,dz); if(d<cerca){ e.dx=e.dz=0; return d; } const m=Math.min(1,d/1.3); e.dx=dx/d*m;e.dz=dz/d*m; e.sprint=rap>1&&d>2; e.camina=rap<1; return d; };
const mira=(j,x,z)=>{ j.ent.mira=Math.atan2(x-j.x,z-j.z); };
/** qué tan buena es la posición para tirar: ángulo que se ve del arco y rivales en el medio */
export function chance(M,eq,x,z){ const gx=M.arcoX(eq), dx=Math.abs(gx-x); if(dx<.4) return 0; const a=Math.abs(Math.atan2(ARCO.ancho/2-z,dx)-Math.atan2(-ARCO.ancho/2-z,dx)), d=hip2(dx,z); return lim(a/1.15,0,1)*lim(1.25-d/30,.05,1); }

/** análisis por equipo, 10 veces por segundo: quién llega antes a cada balón */
function analiza(M){ const A=M.an; if(A&&M.t-A.t<.1&&A.f===M.fase&&!M.anNuevo) return A; M.anNuevo=false; const r={t:M.t,f:M.fase,lle:[],mejor:[null,null],seg:[null,null],marca:new Map()}; for(const j of M.jugs){ if(j.fuera||j.modo==='ragdoll'||j.modo==='accion'&&j.acc&&j.acc.tipo==='levanta'){ r.lle[j.i]={t:9,x:M.balon.p[0],z:M.balon.p[2],y:0}; continue; } const l=M.llega(j,j.rol==='ARQ'?2.1:1.0); r.lle[j.i]=l; const m=r.mejor[j.eq]; if(!m||l.t<r.lle[m.i].t){ r.seg[j.eq]=m; r.mejor[j.eq]=j; } else if(!r.seg[j.eq]||l.t<r.lle[r.seg[j.eq].i].t) r.seg[j.eq]=j; }
  // marcas: cada defensor con el rival más cercano a su zona, sin repetir
  for(const e of[0,1]){ const mios=M.jugs.filter(j=>j.eq===e&&!j.fuera&&j.rol!=='ARQ'), riv=M.jugs.filter(j=>j.eq!==e&&!j.fuera&&j.rol!=='ARQ').sort((a,b)=>(b.x-a.x)*M.lado(1-e)); const libre=new Set(mios); for(const k of riv){ let m=null,md=1e9; for(const j of libre){ const c=M.casa(j), d=hip2(j.x-k.x,j.z-k.z)+.35*hip2(c[0]-k.x,c[1]-k.z); if(d<md){md=d;m=j;} } if(m){ libre.delete(m); r.marca.set(m,k); } } } return M.an=r; }

export function piensa(M,j,dt){
  const e=j.ent,b=M.balon,I=j.ia; e.dx=e.dz=0;e.sprint=e.camina=false;e.mira=null; I.t-=dt; if(I.recibe>0) I.recibe-=dt; if(j.modo==='ragdoll') return; const f=M.fase;
  if(f==='gol') return festejo(M,j,dt); if(f==='fin'){ if(j.modo==='libre'&&!I.fin){ I.fin=1; const g=M.marcador[j.eq]-M.marcador[1-j.eq]; if(M.R()<.75) I.espera=.4+M.R()*1.6; I.que=g>0?'c':g<0?'l':''; } if(I.fin===1&&(I.espera-=dt)<0&&j.modo==='libre'){ I.fin=2; if(I.que==='c') M.celebra(j,Math.floor(M.R()*12)); else if(I.que==='l') j.actua('lamento',{tipo:'celebra',funde:.3}); } return; }
  if(f==='medio'||f==='repe'||f==='previa'){ mira(j,b.p[0],b.p[2]); return; }
  if(f==='parando'){ const v=j.vel; if(v>1){ e.dx=j.vx/v*.3;e.dz=j.vz/v*.3; } if(M.tf<.05&&M.R()<.3&&M.parada.tipo==='meta'&&j.modo==='libre'&&M.ult===j) j.actua('lamento',{tipo:'celebra',funde:.25}); return; }
  if(f==='parada') return enSaque(M,j,dt);
  const A=analiza(M); if(j.rol==='ARQ') return arquero(M,j,dt,A); if(j.modo!=='libre'){ return; }
  if(M.modo==='entreno'&&entrena(M,j,dt,A)) return;
  if(M.dueno===j) return conBalon(M,j,dt,A);
  const ow=M.dueno||M.manos, l=A.lle[j.i];
  if(!ow){ // balón suelto
    const mio=A.mejor[j.eq]===j, ot=A.mejor[1-j.eq], lo=ot?A.lle[ot.i].t:9, pase=I.recibe>0&&M.paseVivo&&M.paseVivo.a===j.i; aereo(M,j,A);
    if(mio||pase||A.seg[j.eq]===j&&l.t<1.1&&lo<l.t&&M.ult&&M.ult.eq!==j.eq){ const apura=lo<l.t+.9||l.t>1; va(j,l.x,l.z,apura?2:1,.12); if(l.t<.35&&j.vel<2) mira(j,b.p[0],b.p[2]); return; }
    return posicion(M,j,dt,A,M.ult?M.ult.eq===j.eq:false); }
  if(ow.eq===j.eq) return posicion(M,j,dt,A,true); return defiende(M,j,dt,A,ow); }

/** entrenamiento: el compañero siempre devuelve el balón y el rival solo estorba, para practicar pases, regates y quites con calma */
function entrena(M,j,dt,A){ const yo=M.jugs.find(k=>!k.bot), ow=M.dueno||M.manos, I=j.ia, b=M.balon, s=M.lado(j.eq); if(!yo) return false;
  if(j.eq===yo.eq){ if(M.dueno===j){ I.ped=(I.ped||0)+dt; mira(j,yo.x,yo.z); if(I.ped>(yo.pide>0?.3:.9)&&yo.modo==='libre'){ M.orden(j,M.alto?'globo':'pase',{a:yo.i,f:.45}); I.ped=0; } return true; } I.ped=0; if(ow&&ow.eq!==j.eq){ const c=M.casa(j); va(j,c[0],c[1],1,1); mira(j,b.p[0],b.p[2]); return true; } return false; }
  if(M.dueno===j){ I.ped=(I.ped||0)+dt; if(yo.pide>0&&I.ped>.8||I.ped>9){ I.ped=0; M.repon(.15); return true; } I.des=(I.des||0)-dt; if(I.des<=0){ I.des=1.6+M.R()*1.4; I.px=(M.R()-.5)*M.c.L*.4; I.pz=(M.R()-.5)*M.c.A*.5; } va(j,I.px,I.pz,.5,.6); return true; } I.des=I.ped=0;
  if(!ow&&!M.paseVivo&&!M.tiroVivo) return false; const q=ow||yo; va(j,lim(q.x-s*4.5,-M.c.L/2+3,M.c.L/2-3),q.z*.8,1,1); mira(j,b.p[0],b.p[2]); return true; }

/** balones altos: cabezazo, volea o chilena si están a tiro */
function aereo(M,j,A){ if(j.cola||j.ia.aer>M.t) return; const b=M.balon; if(b.p[1]<.7&&b.v[1]<2.5) return; const p=M.predEn(.42), d=hip2(p[0]-j.x,p[2]-j.z); if(d>1.7||p[1]<.75||p[1]>2.35) return; j.ia.aer=M.t+.35; const gx=M.arcoX(j.eq), dg=hip2(gx-j.x,j.z), R=M.R; if(dg<17*M.c.k+4&&chance(M,j.eq,j.x,j.z)>.16){ M.orden(j,'tiro',{f:.4+R()*.3,z:(R()<.5?-1:1)*(1.5+R()*1.7),y:.4+R()*1.5}); return; } const propio=hip2(-gx-j.x,j.z); const riv=M.cercano(1-j.eq,j.x,j.z).d; if(p[1]>1.35&&(riv<2.2||propio<15)) M.orden(j,propio<18?'globo':'pase',{f:.5,dx:M.lado(j.eq),dz:(R()-.5)*1.2}); }

/** margen en metros con que un pase llega antes que el rival mejor parado (negativo: se lo cortan) */
function margen(M,j,x,z){ const dx=x-j.x,dz=z-j.z,L2=dx*dx+dz*dz||1,L=Math.sqrt(L2); let m=9; for(const k of M.jugs){ if(k.eq===j.eq||k.fuera||k.modo==='ragdoll') continue; const kx=k.x+k.vx*.3,kz=k.z+k.vz*.3,u=((kx-j.x)*dx+(kz-j.z)*dz)/L2; if(u<=0||u>1.04) continue; const w=Math.min(u,.86), d=hip2(kx-j.x-dx*u,kz-j.z-dz*u)-.55-Math.max(0,w*L/12-.12)*3.1; if(d<m) m=d; } return m; }

/** el mejor rincón para tirar: lejos del arquero y con el camino libre de piernas */
function rincon(M,j,gx){ const arq=M.arquero(1-j.eq); let r=null; for(const z of[-3,-1.7,1.7,3]){ const dx=gx-j.x,dz=z-j.z,L2=dx*dx+dz*dz||1; let li=3; for(const k of M.jugs){ if(k.eq===j.eq||k.fuera||k.modo==='ragdoll'||k===arq) continue; const u=((k.x-j.x)*dx+(k.z-j.z)*dz)/L2; if(u<.02||u>.95) continue; li=Math.min(li,hip2(k.x-j.x-dx*u,k.z-j.z-dz*u)); } const v=Math.min(li,1.1)*.8+(arq?Math.min(4,Math.abs(z-arq.z))*.13:.4); if(!r||v>r.v) r={z,li,v}; } return r; }

function conBalon(M,j,dt,A){
  const e=j.ent,I=j.ia,R=M.R,s=M.lado(j.eq),gx=M.arcoX(j.eq),dg=hip2(gx-j.x,j.z), dif=M.dif; if(I.dir===undefined||I.nuevo!==j.dueT){ I.nuevo=j.dueT; I.dir=Math.atan2(s,0); I.t=.12+(1-dif)*.22; I.vueltas=0; }
  if(I.t<=0){ I.t=.10+(1-dif)*.14+R()*.05; I.vueltas++; const c=M.cercano(1-j.eq,j.x,j.z), pres=c.d, propio=hip2(-gx-j.x,j.z), ch=chance(M,j.eq,j.x,j.z);
    // rival adelante
    let ad=9; for(const k of M.jugs){ if(k.eq===j.eq||k.fuera||k.modo==='ragdoll') continue; const dx=k.x-j.x,dz=k.z-j.z,d=Math.hypot(dx,dz); if(d<ad&&(dx*Math.sin(I.dir)+dz*Math.cos(I.dir))/d>.45) ad=d; }
    const ri=rincon(M,j,gx), lin=ri.li, vT=ch*lim((lin-.1)/.75,.12,1)*(pres<1.0?.72:1)+(dg<8*M.c.k+2?.25:0); let mv=.34-I.vueltas*.004,mk=null,mt='pase';
    if(vT>.215+(1-dif)*.05-(I.vueltas>14?.05:0)&&dg<27*M.c.k+3||dg<6||dg<29*M.c.k+3&&dg>11&&pres>1.7&&lin>.8&&R()<.07){ const z=ri.z+(R()-.5)*1.1, lejos=dg>15*M.c.k; M.orden(j,'tiro',{f:lim(.35+dg*.021+R()*.16,.35,.9),z:z,y:R()<.55?.25+R()*.5:1.2+R()*1.0,col:!lejos&&R()<.45?1:0}); if(!j.cola||j.modo==='accion') return; }
    const kd=.30+lim(ad/9,0,1)*.42-(pres<1.6?.26:pres<2.6?.1:0)+(dg<20?.05:0); // seguir conduciendo
    for(const k of M.jugs){ if(k===j||k.eq!==j.eq||k.fuera||k.modo==='ragdoll') continue; const kx=k.x+k.vx*.5,kz=k.z+k.vz*.5,d=hip2(kx-j.x,kz-j.z); if(d<3.5||d>38) continue; const l=margen(M,j,kx,kz), cr=M.cercano(1-j.eq,kx,kz).d, av=(kx-j.x)*s; let v=.16+lim(av,-14,18)*.012+Math.min(cr,6)*.04+chance(M,j.eq,kx,kz)*.75-d*.005+(k.bot?0:.10)+(k.pide>0?.35:0)+(k.rol==='ARQ'?-.35:0)-(I.vueltas<3&&pres>3?.12:0); let t='pase'; for(const q of M.jugs){ if(q.eq===j.eq||q.fuera||q.modo==='ragdoll') continue; const qx=q.x+q.vx*.25-j.x,qz=q.z+q.vz*.25-j.z,qd=Math.hypot(qx,qz); if(qd<2.3&&(qx*(kx-j.x)+qz*(kz-j.z))/(qd*d||1)>.72){ v-=.34; break; } } if(l<.35){ if(d>12&&cr>2.6&&dif>.4){ t='globo'; v-=.18; } else v-=.10+.30*lim((.35-l)/1.3,0,1.2); } if(Math.abs(j.z)>M.c.A*.24&&dg<20*M.c.k+4&&Math.abs(kz)<9&&hip2(gx-kx,kz)<13){ t='centro'; v+=.14; } v+=(R()-.5)*(.05+.12*(1-dif)); if(v>mv){ mv=v;mk=k;mt=t; } }
    if(mk&&(mv>kd||I.vueltas>40&&pres<4)){ M.orden(j,mt,{a:mk.i,f:.5}); if(j.modo==='accion') return; }
    if(propio<14*M.c.k+3&&pres<1.9&&R()<.5){ M.orden(j,'globo',{f:.7,dx:s,dz:Math.sign(j.z)*.7}); if(j.modo==='accion') return; }
    if(pres<2.1&&ad<2.6&&R()<.10+.12*dif) M.orden(j,'regate',{dx:Math.sin(I.dir+(R()<.5?-.8:.8)),dz:Math.cos(I.dir)});
    // rumbo con más espacio
    let mp=-9,md=I.dir; const obj=Math.atan2(gx-j.x,-j.z*.55); for(const g of[0,.4,-.4,.8,-.8,1.25,-1.25,1.9,-1.9]){ const d=obj+g,sx=Math.sin(d),cz=Math.cos(d); let p=1-Math.abs(g)*.26; for(const k of M.jugs){ if(k===j||k.fuera) continue; const dx=k.x+k.vx*.35-j.x,dz=k.z+k.vz*.35-j.z,q=dx*sx+dz*cz; if(q<-.5||q>7.5) continue; const l=Math.abs(dx*cz-dz*sx); if(l<2.2) p-=(1-l/2.2)*(1-q/8)*(k.eq===j.eq?.35:1.15); } const x=j.x+sx*4.5,z=j.z+cz*4.5; if(Math.abs(z)>M.c.A/2-1) p-=.5+(Math.abs(z)-M.c.A/2+1)*.3; if(Math.abs(x)>M.c.L/2-1) p-=.6; p-=Math.abs(angDif(j.rumbo,d))*.07; if(p>mp){mp=p;md=d;} } I.dir=md; I.sprint=ad>5.5&&j.est>.25&&pres>1.4||pres<2.2&&ad>4&&j.est>.3; I.mag=ad<2?.62:1; }
  e.dx=Math.sin(I.dir)*(I.mag||1);e.dz=Math.cos(I.dir)*(I.mag||1); e.sprint=!!I.sprint; }

function posicion(M,j,dt,A,ataca){ // con el equipo atacando (o balón propio en el aire)
  const c=M.c,s=M.lado(j.eq),b=M.balon,I=j.ia,R=M.R; let [x,z]=M.casa(j); const bu=b.p[0]*s/(c.L/2),bw=b.p[2]/(c.A/2); let u=x*s/(c.L/2); u=u*.72+bu*.50+(ataca?.16:-.06); if(j.rol==='DEF') u=Math.min(u,ataca?.25:.0); if(j.rol==='DEL') u=lim(u,-.2,.84); u=lim(u,-.86,.86); z=z*(ataca?1.05:.8)+bw*c.A/2*(ataca?.12:.28); x=u*s*c.L/2;
  if(ataca){ const ow=M.dueno||M.manos; I.des=(I.des||0)-dt; if(I.des<=0||!I.px){ I.des=.9+R()*1.1; let mp=-9; for(let i=0;i<7;i++){ const qx=lim(x+(R()-.42)*s*(j.rol==='DEF'?7:14),-c.L/2+2,c.L/2-2),qz=lim(z+(R()-.5)*13,-c.A/2+1.5,c.A/2-1.5), cr=M.cercano(1-j.eq,qx,qz).d, comp=M.cercano(j.eq,qx,qz,j).d, l=ow?M.linea(ow,j,qx,qz):2; const p=Math.min(cr,6)*.16+Math.min(l,3)*.2+Math.min(comp,8)*.08-hip2(qx-x,qz-z)*.035+(j.rol!=='DEF'?chance(M,j.eq,qx,qz)*1.1:0)-hip2(qx-j.x,qz-j.z)*.015; if(p>mp){mp=p;I.px=qx;I.pz=qz;} } I.pique=j.rol!=='DEF'&&ow&&R()<.42&&j.est>.35; if(I.pique){ I.px=lim(j.x+s*13,-c.L/2+3,c.L/2-3); I.pz=lim(j.z*.7+(R()-.5)*6,-c.A/2+2,c.A/2-2); } } x=I.px;z=I.pz; }
  const d=va(j,x,z,I.pique&&ataca?2:hip2(x-j.x,z-j.z)>11?2:hip2(x-j.x,z-j.z)>1.6?1:.5,1.0); if(d<3&&!I.pique||d<1) mira(j,b.p[0],b.p[2]); }

function defiende(M,j,dt,A,ow){
  const c=M.c,s=M.lado(j.eq),b=M.balon,I=j.ia,R=M.R,mg=-M.arcoX(j.eq), bx=b.p[0],bz=b.p[2]; const orden=M.jugs.filter(k=>k.eq===j.eq&&k.rol!=='ARQ'&&!k.fuera&&k.modo==='libre').sort((p,q)=>hip2(p.x-bx,p.z-bz)+((p.x-bx)*s>1?4:0)-hip2(q.x-bx,q.z-bz)-((q.x-bx)*s>1?4:0)), n=orden.indexOf(j), d=hip2(bx-j.x,bz-j.z), propio=hip2(mg-bx,bz);
  if(M.manos===ow){ return posicion(M,j,dt,A,false); }
  if(n===0||(n===1&&propio<17*c.k&&d<7)){ const ax=mg-ow.x,az=-ow.z*.6,l=Math.hypot(ax,az)||1; const lejos=d>3.2, tr=lim(d/6.5,0,.8); let x=ow.x+ow.vx*tr+ax/l*(lejos?1.5:.75),z=ow.z+ow.vz*tr+az/l*(lejos?1.5:.75); if(n===1){ x+=ax/l*1.2; z+=(j.z>ow.z?1:-1)*1.6; } const od0=hip2(bx-ow.x,bz-ow.z); if(d<2.4&&n===0){ I.entra=(I.entra||0)-dt; if(od0>.95||I.entra>0){ x=bx+b.v[0]*.15;z=bz+b.v[2]*.15; } else { x=ow.x+ow.vx*.28+ax/l*1.25;z=ow.z+ow.vz*.28+az/l*1.25; } } va(j,x,z,d>2.6||ow.vel>4.6?2:1,.2); if(d<4&&ow.vel<3.2) mira(j,bx,bz);
    I.q=(I.q||0)-dt; if(I.q<=0&&j.pausa<=0){ I.q=.14+(1-M.dif)*.22; const od=hip2(bx-ow.x,bz-ow.z), enArea=M.area(j.x,j.z,j.eq), detras=Math.cos(angDif(ow.rumbo,j.rumbo))>.5; if(d<1.65&&b.p[1]<.6){ const p=(.09+.27*M.dif)*(od>.65?1.7:1)*(detras?.22:1); if(R()<p){ I.entra=.4; M.orden(j,'quita',{}); I.q=.9; } } else if(d<3.2&&d>1.4&&j.vel>3.9&&!enArea&&j.amarilla===0&&!detras&&R()<.10+.09*M.dif){ M.orden(j,'barrida',{}); I.q=2.2; } } return; }
  const k=A.marca.get(j); let [x,z]=M.casa(j); const bu=bx*s/(c.L/2); x=lim((x*s/(c.L/2))*.7+bu*.42-.10,-.88,.6)*s*c.L/2; z=z*.75+bz*.3; if(k){ const ax=mg-k.x,az=-k.z,l=Math.hypot(ax,az)||1, w=(k.x*-s>(-c.L*.1)?.75:.4); x=mez(x,k.x+k.vx*.3+ax/l*1.9,w);z=mez(z,k.z+k.vz*.3+az/l*1.9,w); } if((x-bx)*s>0&&n<4) x=mez(x,bx-s*3,.6); const q=va(j,x,z,hip2(x-j.x,z-j.z)>6||(j.x-bx)*s>2?2:1,.8); if(q<4) mira(j,bx,bz); }

// ───────── arquero ─────────
function arquero(M,j,dt,A){
  const b=M.balon,c=M.c,s=M.lado(j.eq),mg=-M.arcoX(j.eq),I=j.ia,e=j.ent,R=M.R,dif=M.dif;
  if(M.manos===j){ if(j.modo!=='libre') return; I.esp=(I.esp??(1.0+R()*1.1))-dt; const borde=mg+s*(c.areaL-1.6); if(I.esp>.35&&Math.abs(j.x-borde)>1){ va(j,borde,j.z*.8,1,.6); } else e.mira=Math.atan2(s,0); if(I.esp<=0){ I.esp=undefined; let m=null,mp=-9; for(const k of M.jugs){ if(k===j||k.eq!==j.eq||k.fuera||k.modo==='ragdoll') continue; const cr=M.cercano(1-j.eq,k.x,k.z).d,d=hip2(k.x-j.x,k.z-j.z),p=Math.min(cr,7)*.2-d*.008+(k.x-j.x)*s*.012+(k.bot?0:.35)+(k.pide>0?.5:0)+R()*.25-(M.linea(j,k,k.x,k.z)<1.2?.35:0); if(p>mp){mp=p;m=k;} } const D=m?hip2(m.x-j.x,m.z-j.z):20; M.orden(j,D>24?'globo':'lanza',{a:m?m.i:undefined,f:.6,dx:s,dz:0}); } return; }
  I.esp=undefined; if(j.modo!=='libre') return;
  if(M.dueno===j){ I.dir=undefined; let m=null,mp=-9; for(const k of M.jugs){ if(k===j||k.eq!==j.eq||k.fuera) continue; const p=Math.min(M.cercano(1-j.eq,k.x,k.z).d,6)*.2+Math.min(M.linea(j,k,k.x,k.z),3)*.2-hip2(k.x-j.x,k.z-j.z)*.01; if(p>mp){mp=p;m=k;} } const pr=M.cercano(1-j.eq,j.x,j.z).d; if(m&&(j.dueT<M.t-.4||pr<4)) M.orden(j,pr<3?'globo':'pase',{a:m.i,f:.6}); e.dx=s*.4; return; }
  // ¿va al arco?
  const p=M.predice(), sale=(j.x-mg)*s; let pel=null; if((M.tiroVivo||b.vel()>7)&&(b.p[0]-mg)*s>-.2&&b.v[0]*s<0){ for(let i=1;i<p.length;i++){ if((p[i][0]-mg)*s<=0){ const u=(p[i-1][0]-mg)*s/((p[i-1][0]-p[i][0])*s||1), z=mez(p[i-1][2],p[i][2],u), y=mez(p[i-1][1],p[i][1],u); if(Math.abs(z)<ARCO.ancho/2+.5&&y<ARCO.alto+.45) pel={t:(i-1+u)/30,z,y}; break; } } }
  if(pel){ if(I.tv!==M.tiroVivo||I.tvT===undefined){ I.tv=M.tiroVivo; const cerca=M.tiroVivo?lim(1-M.tiroVivo.dist/22,0,1):0; I.tvT=M.t+(.10+(1-dif)*.17)*(.8+R()*.5)+cerca*.03; const pen=M.penalEn&&M.t-M.penalEn.t<3; I.lee=!pen||R()<.2+.22*dif; I.falso=R()<.5?-1:1; }
    if(M.t>=I.tvT){ if(!I.lee){ M.vuela(j,{dx:0,dz:I.falso,fijo:1},false); I.lee=true; return; } // cruza el plano del arquero
      let tk=pel.t, zk=pel.z; for(let i=1;i<p.length;i++) if((p[i][0]-j.x)*s<=.45){ tk=i/30;zk=p[i][2]; break; } const lat=zk-j.z; if(tk<.44&&M.vuela(j,{},true)) return; if(Math.abs(lat)>.15&&Math.abs(lat)<4){ e.dz=Math.sign(lat)*Math.min(1,Math.abs(lat)*1.4); e.sprint=Math.abs(lat)>1.2; } e.mira=Math.atan2(b.p[0]-j.x,b.p[2]-j.z); return; } e.mira=Math.atan2(b.p[0]-j.x,b.p[2]-j.z); return; } else I.tvT=undefined;
  const l=A.lle[j.i], riv=A.mejor[1-j.eq], comp=A.mejor[j.eq], lr=riv?A.lle[riv.i].t:9, ow=M.dueno, db=hip2(b.p[0]-j.x,b.p[2]-j.z), distArco=hip2(b.p[0]-mg,b.p[2]);
  if(!ow&&!M.manos&&M.area(l.x,l.z,j.eq)&&l.t<lr-.05&&!(M.ult&&M.ult.eq===j.eq&&M.ult!==j&&M.paseVivo&&comp!==j)){ va(j,l.x,l.z,2,.15); if(b.p[1]>1.2||b.v[1]>2||b.vel()>8){ const q=M.predEn(.3); if(hip2(q[0]-j.x,q[2]-j.z)<1.8) M.vuela(j,{},true); } return; }
  if(ow&&ow.eq!==j.eq&&M.area(b.p[0],b.p[2],j.eq)){ const solo=hip2(ow.x-mg,ow.z)<hip2((M.cercano(j.eq,ow.x,ow.z,j).j||j).x-mg,(M.cercano(j.eq,ow.x,ow.z,j).j||j).z)+1; if(solo||db<4){ va(j,b.p[0]+b.v[0]*.12,b.p[2]+b.v[2]*.12,db>3?2:1,.2); mira(j,b.p[0],b.p[2]); const od=hip2(b.p[0]-ow.x,b.p[2]-ow.z); if(db<2.4&&(od>.6||db<1.5)&&R()<dt*(3+5*dif)){ j.actua('at_frente_t',{tipo:'ataja',giro:Math.atan2(b.p[0]-j.x,b.p[2]-j.z),hasta:.1,vel:1.1,tc:.19,datos:{lx:0,y:.1},funde:.08}); } return; } }
  // colocarse en la línea balón–arco
  const f=distArco>40?.0:1, sal=lim(1.0+distArco*.055,1.0,distArco>45?5.2:3.0), ax=b.p[0]-mg,az=b.p[2],L=Math.hypot(ax,az)||1; let x=mg+ax/L*sal,z=az/L*sal*1.15*f+b.p[2]*.02; z=lim(z,-ARCO.ancho/2+.7,ARCO.ancho/2-.7); if((x-mg)*s<.5) x=mg+s*.5; const d=va(j,x,z,hip2(x-j.x,z-j.z)>4?2:1,.18); if(d<5) mira(j,b.p[0],b.p[2]); }

function enSaque(M,j,dt){ const P=M.parada,b=M.balon,e=j.ent; if(!P||P.j===j) return; if(j.modo!=='libre') return; mira(j,b.p[0],b.p[2]); if(P.tipo==='saque'||P.tipo==='penal') return; if(P.tipo==='lateral'||P.tipo==='meta'){ const I=j.ia; if(j.rol!=='ARQ'){ I.des=(I.des||0)-dt; if(I.des<=0){ I.des=1+M.R(); const c=M.casa(j); I.px=mez(j.x,c[0]*.6+P.x*.4,.6)+(M.R()-.5)*5; I.pz=mez(j.z,c[1]*.7+P.z*.35,.6)+(M.R()-.5)*5; if(hip2(I.px-P.x,I.pz-P.z)<4){ I.px=j.x;I.pz=j.z; } } if(I.px!==undefined) va(j,lim(I.px,-M.c.L/2+1,M.c.L/2-1),lim(I.pz,-M.c.A/2+1,M.c.A/2-1),.5,.8); } } }

function festejo(M,j,dt){ const F=M.festeja,I=j.ia,R=M.R; if(!F||j.modo!=='libre') return; const e=j.ent; if(!I.festejo||I.festejo.m!==M.marcador[0]*50+M.marcador[1]) I.festejo={m:M.marcador[0]*50+M.marcador[1],t:0,f:.5+R()*.9,h:0,n:Math.floor(R()*12),dz:R()<.5?-1:1}; const S=I.festejo; S.t+=dt; const gx=M.arcoX(F.eq);
  const otra=()=>{ S.q=(S.q||0)+dt; if(S.q>.35&&(S.k|0)<2&&S.t<5.4){ S.k=(S.k|0)+1; S.q=0; M.celebra(j,[10,4,8,11,1,2][Math.floor(R()*6)]); } }; // que nadie se quede parado
  if(j.eq===F.eq){ if(j.i===F.j){ if(S.t<1.5) va(j,gx-Math.sign(gx)*2,(j.z>=0?1:-1)*(M.c.A/2-3),2); else if(!S.h){ S.h=1; M.celebra(j,S.n); } else otra(); } else { const a=M.jugs[F.j]; if(j.rol==='ARQ'){ if(S.t>.4&&!S.h){ S.h=1; M.celebra(j,10); } return; } if(a&&!S.h){ const d=hip2(a.x-j.x,a.z-j.z); if(d>2.2+S.f){ va(j,a.x,a.z,2,1.6); } else { S.h=1; M.celebra(j,[10,2,4,8,11,6][S.n%6]); } } else if(!S.h&&S.t>S.f){ S.h=1; M.celebra(j,S.n); } else if(S.h) otra(); } }
  else if(!S.h&&S.t>S.f){ S.h=1; if(R()<.55) j.actua('lamento',{tipo:'celebra',funde:.3}); } else if(S.t>2.4){ const c=M.casa(j); va(j,c[0]*.6,c[1],.5,1.5); } }

/** ayuda para quien juega: si no toca las flechas, su jugador sale a buscar el pase que le mandaron */
export function asiste(M,j,dt){ const e=j.ent; if(M.fase!=='juego'||j.modo!=='libre'||M.dueno||M.manos||Math.hypot(e.dx,e.dz)>.12) return; const A=analiza(M), pv=M.paseVivo, l=A.lle[j.i]; if(l&&(pv&&pv.a===j.i&&l.t<2.6||A.mejor[j.eq]===j&&l.t<.8&&M.ult&&M.ult!==j)){ va(j,l.x,l.z,1,.15); if(l.t<.4) mira(j,M.balon.p[0],M.balon.p[2]); } }
export const analisis=analiza;
