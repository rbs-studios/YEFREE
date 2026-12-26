/* Escondite Caótico · los bots. Escondidos: eligen un objeto parecido a los que hay cerca, se pegan a él y huyen si los
   descubren. Buscadores: recorren el mapa, van hacia los ruidos y sospechan de lo que se mueve o de lo que está de más. */
import { OBJ } from './escondite-objetos.js';
import { angDif, lim } from './escondite-mundo.js';

export function pensar(G,j,dt){ if(!j.ia) j.ia={cam:null,meta:null,t:G.r()*.5,espera:.5+G.r()*2.5,sos:{},giro:j.g,tScan:0,traba:0}; const a=j.ia; a.t-=dt; j.rol==='bus'?busca(G,j,a,dt):esconde(G,j,a,dt); }

/** sigue el camino guardado. Devuelve true al llegar */
function anda(G,j,a,dt,cerca=.35){ const e=j.ent; e.x=e.z=0; if(!a.cam||!a.cam.length) return true; const [x,z]=a.cam[0], dx=x-j.x,dz=z-j.z,d=Math.hypot(dx,dz); if(d<(a.cam.length>1?.42:cerca)){ a.cam.shift(); a.traba=0; return !a.cam.length; } e.x=dx/d;e.z=dz/d; j.g+=angDif(j.g,Math.atan2(dx,dz))*Math.min(1,dt*9);
  const v=Math.hypot(j.vx,j.vz); if(v<.7){ a.traba+=dt; if(a.traba>.45&&j.suelo) e.salta=true; if(a.traba>1.5){ a.traba=0; const f=a.cam[a.cam.length-1]; a.cam=G.mundo.camino(j.x,j.z,f[0],f[1]); a.fallos=(a.fallos||0)+1; if(a.fallos>2){ a.cam=null; a.meta=null; a.fallos=0; return true; } } } else a.traba=0; return false; }
const va=(G,j,a,x,z)=>{ a.cam=G.mundo.camino(j.x,j.z,x,z); a.traba=0; return !!a.cam; };

// ───────── escondidos ─────────
/** un buen escondite: junto a un objeto igual, lejos de los buscadores */
function sitio(G,j,cerca){ const P=G.mapa.props, B=G.buscadores; let m=null,mp=-1e9; for(let n=0;n<26;n++){ const p=P[Math.floor(G.r()*P.length)], o=OBJ[p.k]; if(!o.disfraz||o.chico||p.y>.01) continue; const q=.55+Math.max(o.w,o.d)*(.62+G.r()*.5), a=Math.round(G.r()*4)*Math.PI/2+p.g, x=p.x+Math.sin(a)*q,z=p.z+Math.cos(a)*q; if(!G.mundo.libre(x,z)) continue; const dY=Math.hypot(x-j.x,z-j.z); if(cerca&&dY>16) continue; let s=G.r()*5-dY*.12+(o.w*o.d>1.2?-3:0)+(o.h>1.6?-1:0); if(G.fase==='buscar') s+=Math.min(12,...B.map(b=>Math.hypot(b.x-x,b.z-z)))*.7; for(const e of G.escondidos) if(e!==j&&Math.hypot(e.x-x,e.z-z)<3) s-=4; if(s>mp){ mp=s; m={k:p.k,x,z,g:p.g+(G.r()<.3?Math.PI/2:0)}; } } return m; }
function esconde(G,j,a,dt){ const e=j.ent; if(j.hall){ e.x=e.z=0; return; } if(a.espera>0&&G.fase==='esconder'){ a.espera-=dt; return; }
  if(!a.meta){ a.meta=sitio(G,j,G.fase==='buscar'); a.quieto=false; if(!a.meta) return; if(!va(G,j,a,a.meta.x,a.meta.z)){ a.meta=null; return; } }
  const B=G.buscadores, cb=Math.min(99,...B.map(b=>Math.hypot(b.x-j.x,b.z-j.z)));
  if(!a.quieto){ const ll=anda(G,j,a,dt,.22), m=a.meta; if(!m) return; const falta=Math.hypot(m.x-j.x,m.z-j.z); if(j.k!==m.k&&(falta<4||G.fase==='buscar')) if(!G.disfraza(j,m.k)&&G.fase==='buscar'&&j.k<0) j.k=m.k; if(ll){ a.quieto=true; j.g=m.g; j.vx=j.vz=0; j.fijo=true; a.t=6+G.r()*14; a.sil=8+G.r()*22; if(G.r()<.3&&G.fase==='esconder'&&j.sen>0&&G.senuelo(j)){ j.sen=0; a.meta=null; a.quieto=false; j.fijo=false; } } return; }
  e.x=e.z=0; if(a.susto){ a.susto=false; a.meta=huye(G,j); a.quieto=!a.meta; if(a.meta){ j.fijo=false; va(G,j,a,a.meta.x,a.meta.z); } return; }
  if(G.fase!=='buscar') return; const c=G.caos&&G.caos.id; if(c==='baile') j.fijo=false; else if(!j.fijo&&Math.hypot(j.vx,j.vz)<.05) j.fijo=true;
  a.sil-=dt; if(a.sil<0){ a.sil=16+G.r()*26; if(cb>6||G.r()<.25) G.silba(j); }
  if(a.t<0){ a.t=9+G.r()*16; if(cb>13&&G.r()<.35||c==='hielo'&&G.r()<.7){ a.meta=null; j.fijo=false; } } }
function huye(G,j){ const B=G.buscadores; let m=null,mp=-1e9; for(let n=0;n<14;n++){ const p=sitio(G,j,true); if(!p) continue; const s=Math.min(...B.map(b=>Math.hypot(b.x-p.x,b.z-p.z)))-Math.hypot(p.x-j.x,p.z-j.z)*.3; if(s>mp){ mp=s; m=p; } } if(m&&j.camb<=0) m.k=j.k; return m; }

// ───────── buscadores ─────────
function busca(G,j,a,dt){ const e=j.ent; e.x=e.z=0; if(G.quieto(j)||G.fase!=='buscar'){ return; } const D=G.c.dif;
  a.tPista=Math.max(0,(a.tPista||0)-dt);
  // sospecha de cada escondido que tiene a la vista
  a.tScan-=dt; if(a.tScan<=0){ a.tScan=.2; for(const v of G.escondidos){ const dx=v.x-j.x,dz=v.z-j.z,d=Math.hypot(dx,dz), osc=G.caos&&G.caos.id==='apagon'; let s=a.sos[v.s]||0; const cono=Math.abs(angDif(j.g,Math.atan2(dx,dz))); if(d<(osc?7:15)&&cono<(d<2.5?1.6:.85)&&G.mundo.ve(j.x,j.y+1.2,j.z,v.x,v.y+Math.min(1,OBJ[Math.max(0,v.k)].h*.7),v.z)){ const mov=Math.hypot(v.vx,v.vz); let q=(v.k<0?3.2:mov>.6?1.5:0)*(1-d/22)+(.022+.075*D)*Math.max(.25,1-d/9)*(v.esc>1.2?5:1); if(a.tPista>0&&d<5) q+=.1+.22*D; if(G.caos&&G.caos.id==='baile') q+=.3*D; s+=q*.2*(.7+D*.6); } else s-=.2*(s>1?.12:.03); if(v.prisa>0&&s>.6) s=Math.max(s,1.1); a.sos[v.s]=lim(s,0,1.8); } }
  let v=null,ms=1; for(const q of G.escondidos){ const s=a.sos[q.s]||0; if(s>=ms){ ms=s; v=q; } }
  if(v){ // lo descubrió: se acerca y dispara
    const dx=v.x-j.x,dz=v.z-j.z,d=Math.hypot(dx,dz); j.g+=angDif(j.g,Math.atan2(dx,dz))*Math.min(1,dt*(5+D*5)); if(d>5.5){ if(!a.cam||a.t<0||!a.caza){ a.caza=true; a.t=.7; va(G,j,a,v.x,v.z); } const g=j.g; anda(G,j,a,dt); if(d<12) j.g=g+angDif(g,Math.atan2(dx,dz))*Math.min(1,dt*8); } a.tir=(a.tir||.5)-dt; if(d<13&&a.tir<0&&Math.abs(angDif(j.g,Math.atan2(dx,dz)))<.2&&j.en>16){ a.tir=.45+G.r()*.45+(1-D)*.45; dispara(G,j,v,d,D); } return; }
  a.caza=false; if(a.tPista>0&&a.pista){ if(a.ultP!==a.pista){ a.ultP=a.pista; va(G,j,a,a.pista[0],a.pista[1]); } if(anda(G,j,a,dt,.8)) mira(G,j,a,dt,D); return; }
  if(a.mirar>0){ a.mirar-=dt; mira(G,j,a,dt,D); return; }
  if(!a.cam||!a.cam.length){ const p=G.mundo.punto(G.r); let m=p,md=0; for(let n=0;n<5;n++){ const q=G.mundo.punto(G.r), f=Math.min(...(a.vis||[]).map(w=>Math.hypot(w[0]-q[0],w[1]-q[1])),20); if(f>md){ md=f; m=q; } } (a.vis=a.vis||[]).push(m); if(a.vis.length>7) a.vis.shift(); va(G,j,a,m[0],m[1]); }
  if(anda(G,j,a,dt,.6)) a.mirar=1.4+G.r()*1.8; }
/** mira alrededor y de vez en cuando le dispara a un mueble inocente */
function mira(G,j,a,dt,D){ j.ent.x=j.ent.z=0; j.g+=dt*1.7*(j.s%2?1:-1); a.prueba=(a.prueba===undefined?2:a.prueba)-dt; if(a.prueba<0){ a.prueba=2.5+G.r()*4; if(j.en>45){ const o=[j.x,j.y+1.2,j.z],d=[Math.sin(j.g),-.13,Math.cos(j.g)],l=Math.hypot(...d); const r=G.apunta(j,o,d.map(q=>q/l),12); if(r.que==='objeto'||r.que==='senuelo'||r.que==='jugador') G.tira(j,r); } } }
function dispara(G,j,v,d,D){ const h=v.k<0?.8:Math.min(1.3,OBJ[v.k].h*v.esc*.5), f=.05+(1-D)*.09+Math.hypot(v.vx,v.vz)*.012; const o=[j.x,j.y+1.2,j.z], t=[v.x-o[0]+(G.r()-.5)*f*d*2,v.y+h-o[1]+(G.r()-.5)*f*d,v.z-o[2]+(G.r()-.5)*f*d*2],l=Math.hypot(...t); G.tira(j,G.apunta(j,o,t.map(q=>q/l))); }
