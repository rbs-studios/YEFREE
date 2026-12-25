/* Escondite Caótico · las reglas. Quien dirige la sala llama a paso() y decide; el resto recibe el estado y lo muestra.
   No usa gráficos ni navegador: se puede jugar una partida entera en Node. */
import { OBJ, IDX } from './escondite-objetos.js';
import { hacerMapa, MAPAS, azar } from './escondite-mapas.js';
import { Mundo, lim, rayoObjeto } from './escondite-mundo.js';
import { pensar } from './escondite-bots.js';

export const MAXJ=12, ROBOT_H=1.42, OJOS=1.22, VEL_ESC=4.7, VEL_OBJ=4.15, VEL_BUS=5, ENERGIA=100, T_ESC=30, T_FIN=9, MAX_CAMBIOS=3, MAX_SEN=2;
export const COLORES=['#35c4ff','#ff5a5f','#ffc13b','#5fd06f','#b06bff','#ff8a3d','#ff7ad9','#2fd3c0','#f2f2f2','#8fa3ff','#c6e04a','#d98a5b'];
export const NOMBRES=['Copito','Nube','Pixel','Lunita','Kiko','Tornillo','Mango','Churro','Bipbip','Canela','Turbo','Pepino','Galleta','Rayito','Tofu','Chispa'];
/** los eventos caóticos: a = quién sale ganando, solo para mostrar el color del cartel */
export const CAOS=[
  {id:'baile',n:'¡Baile obligatorio!',d:'Nadie puede quedarse quieto',t:6,e:'🕺'},
  {id:'poltergeist',n:'¡Muebles embrujados!',d:'Los objetos del mapa saltan solos',t:11,e:'👻'},
  {id:'apagon',n:'¡Apagón!',d:'Solo quedan las linternas',t:14,e:'🔦'},
  {id:'mezcla',n:'¡Cambio de disfraz!',d:'Los escondidos son otra cosa ahora',t:3,e:'🎭'},
  {id:'gigantes',n:'¡Disfraces gigantes!',d:'Todo lo escondido creció',t:11,e:'🎈'},
  {id:'mini',n:'¡Se encogieron!',d:'Los escondidos son diminutos',t:12,e:'🐜'},
  {id:'luna',n:'¡Gravedad lunar!',d:'Salta y no bajes nunca',t:14,e:'🌙'},
  {id:'estornudo',n:'¡Aaachís!',d:'A todos les dio un estornudo',t:3,e:'🤧'},
  {id:'intercambio',n:'¡Cambio de lugar!',d:'Los escondidos intercambian su sitio',t:3,e:'🔀'},
  {id:'patines',n:'¡Piso enjabonado!',d:'Frenar no es una opción',t:13,e:'🧼'},
  {id:'chismoso',n:'¡El chismoso!',d:'Una luz delata a un escondido',t:4,e:'👆'},
  {id:'hielo',n:'¡Buscadores congelados!',d:'Es el momento de cambiar de sitio',t:5,e:'🧊'}];
export const SILBOS=['silbido','pato','pedorreta','beso','timbre','gallina'];

export const buscadoresPara=n=>n<=4?1:n<=8?2:3;
export const radioDe=j=>j.k<0||j.rol==='bus'?.28:Math.min(.42,OBJ[j.k].r*j.esc);
export const altoDe=j=>j.k<0||j.rol==='bus'?ROBOT_H:Math.max(.25,Math.min(1.9,OBJ[j.k].h*j.esc));
export function jugadorNuevo(o){ return {id:o.id,nombre:o.nombre,color:o.color||COLORES[0],bot:!!o.bot,s:o.s||0,rol:'esc',k:-1,x:0,y:0,z:0,g:0,m:0,vx:0,vy:0,vz:0,fijo:false,esc:1,suelo:true,vida:3,en:ENERGIA,mareo:0,hall:false,tHall:0,pts:0,camb:MAX_CAMBIOS,sen:MAX_SEN,silb:0,tSil:0,tTiro:0,tRad:0,prisa:0,veces:0,sobre:0,halla:0,ent:{x:0,z:0,salta:false},pref:o.pref||'',ia:null}; }

export class Juego{
  constructor(c){ this.c={mapa:'pizzeria',semilla:1,rondas:3,dur:150,dif:.5,caos:true,...c}; this.J=[]; this.ev=[]; this.r=azar(this.c.semilla^0x9e3779b9); this.ronda=0; this.fase='espera'; this.t=0; this.T=0; this.sen=[]; this.caos=null; this.tCaos=30; this.ultCaos=[]; this.manda=true; this.nSen=0; this.cargaMapa(this.c.mapa,this.c.semilla); }
  cargaMapa(id,sem){ if(this.mapa&&this.mapa.id===id&&this.mapa.semilla===sem) return; this.mapa=hacerMapa(id,sem); this.mundo=new Mundo(this.mapa); this.tipos=[...new Set(this.mapa.props.map(p=>p.k))].filter(k=>OBJ[k].disfraz); }
  por(id){ return this.J.find(j=>j.id===id); }
  di(e){ this.ev.push(e); }
  get escondidos(){ return this.J.filter(j=>j.rol==='esc'&&!j.hall); }
  get buscadores(){ return this.J.filter(j=>j.rol==='bus'); }
  agrega(o){ const usados=new Set(this.J.map(j=>j.s)); let s=0; while(usados.has(s)) s++; const j=jugadorNuevo({...o,s}); if(!o.color||this.J.some(q=>q.color===o.color)) j.color=COLORES.find(c=>!this.J.some(q=>q.color===c))||COLORES[s%COLORES.length]; this.J.push(j); return j; }
  llena(n){ const L=NOMBRES.filter(x=>!this.J.some(j=>j.nombre===x)); while(this.J.length<Math.min(MAXJ,n)) this.agrega({id:'bot'+this.J.length+Math.floor(this.r()*1e6).toString(36),nombre:L.splice(Math.floor(this.r()*L.length),1)[0]||'Bot',bot:true}); }

  // ── rondas
  empieza(){ this.ronda=0; for(const j of this.J){ j.pts=0; j.veces=0; j.halla=0; } this.nuevaRonda(); }
  nuevaRonda(){ this.ronda++; const orden=MAPAS.map(m=>m[0]), base=this.c.mapa==='todos'?0:-1; const id=base<0?this.c.mapa:orden[(this.c.semilla+this.ronda)%3]; this.cargaMapa(id,(this.c.semilla+this.ronda*7919)>>>0); this.fase='esconder'; this.t=T_ESC; this.T=0; this.sen=[]; this.caos=null; this.tCaos=24+this.r()*8; this.tSilbo=30;
    // buscan primero quienes menos veces buscaron; la preferencia desempata
    const L=this.J.map(j=>({j,v:j.veces*10+(j.pref==='bus'?-15:j.pref==='esc'?15:0)+this.r()*5})).sort((a,b)=>a.v-b.v).map(q=>q.j), nb=buscadoresPara(this.J.length); const N=this.mapa.nacen.slice().sort(()=>this.r()-.5);
    L.forEach((j,i)=>{ const b=i<nb; Object.assign(j,{rol:b?'bus':'esc',k:-1,vx:0,vy:0,vz:0,fijo:false,esc:1,vida:3,en:ENERGIA,mareo:0,hall:false,tHall:0,camb:99,sen:MAX_SEN,silb:0,tSil:0,tTiro:0,tRad:0,prisa:0,sobre:0,halla:0,ini:b?'bus':'esc',suelo:true,m:0,ia:null}); if(b) j.veces++; const [x,z]=b?this.mapa.nacen[0]:N[i%N.length]; const a=this.r()*6.3; j.x=x+Math.cos(a)*(b?i*.8:.5); j.z=z+Math.sin(a)*(b?i*.8:.5); j.y=0; j.g=this.r()*6.3; });
    this.di({t:'ronda',n:this.ronda}); }
  /** gente que llega con la ronda empezada: toma el lugar de un bot */
  reemplaza(o){ const b=this.J.filter(j=>j.bot).sort((a,q)=>(a.hall?1:0)-(q.hall?1:0))[0]; if(b){ b.id=o.id; b.nombre=o.nombre; b.bot=false; b.ia=null; b.pref=o.pref||''; b.ent.x=b.ent.z=0; return b; } if(this.J.length>=MAXJ) return null; const j=this.agrega(o); const n=this.mapa.nacen[1]; j.x=n[0]; j.z=n[1]; j.rol=this.fase==='buscar'?'bus':'esc'; j.ini=j.rol; return j; }
  /** alguien se va: un bot sigue en su lugar */
  sale(id){ const j=this.por(id); if(!j) return; if(this.fase==='espera'){ this.J.splice(this.J.indexOf(j),1); return; } j.id='bot'+j.s+Math.floor(Math.random()*1e6).toString(36); j.bot=true; j.ia=null; j.nombre=NOMBRES.find(n=>!this.J.some(q=>q.nombre===n))||'Bot'; }

  /** avanza el juego. mio: quien juega en este equipo (se mueve aparte) */
  paso(dt){ this.T+=dt; this.t=Math.max(0,this.t-dt); for(const j of this.J){ j.prisa=Math.max(0,j.prisa-dt); j.tSil=Math.max(0,j.tSil-dt); j.tTiro=Math.max(0,j.tTiro-dt); j.tRad=Math.max(0,j.tRad-dt); if(j.mareo>0){ j.mareo=Math.max(0,j.mareo-dt); if(!j.mareo&&this.manda) j.en=55; } }
    if(this.caos){ this.caos.r-=dt; if(this.caos.r<=0) this.finCaos(); } if(!this.manda) return;
    if(this.fase==='esconder'){ if(this.t<=0){ this.fase='buscar'; this.t=this.c.dur; for(const j of this.J){ j.camb=MAX_CAMBIOS; if(j.rol==='esc'&&j.k<0&&j.bot) j.k=this.tipos[Math.floor(this.r()*this.tipos.length)]; } this.di({t:'buscar'}); } }
    else if(this.fase==='buscar'){ for(const j of this.J){ if(j.rol==='esc'&&!j.hall){ j.sobre+=dt; j.pts+=dt; } else if(j.rol==='bus'&&!j.mareo) j.en=Math.min(ENERGIA,j.en+dt*2.2); else if(j.hall&&j.rol==='esc'){ j.tHall-=dt; if(j.tHall<=0){ j.rol='bus'; j.k=-1; j.esc=1; j.en=ENERGIA; j.fijo=false; j.ia=null; this.di({t:'contagio',i:j.s}); } } }
      if(this.c.caos){ this.tCaos-=dt; if(this.tCaos<=0&&this.t>12){ this.tCaos=26+this.r()*12; this.lanzaCaos(); } } this.tSilbo-=dt; if(this.tSilbo<=0){ this.tSilbo=30; this.di({t:'silbatazo'}); for(const j of this.escondidos) this.silba(j,true); }
      if(!this.escondidos.length) this.acaba('bus'); else if(this.t<=0) this.acaba('esc'); }
    else if(this.fase==='fin'){ if(this.t<=0){ if(this.ronda<this.c.rondas) this.nuevaRonda(); else { this.fase='podio'; this.t=20; this.di({t:'podio'}); } } }
    if(this.fase==='esconder'||this.fase==='buscar') for(const j of this.J) if(j.bot){ pensar(this,j,dt); this.fisica(j,dt); } }
  acaba(g){ this.fase='fin'; this.t=T_FIN; this.gana=g; if(this.caos) this.finCaos(); for(const j of this.J) if(j.rol==='esc'&&!j.hall) j.pts+=60; this.di({t:'fin',g}); }
  /** monedas de una ronda: hasta 20 */
  monedas(j){ let n=j.ini==='esc'?Math.floor(j.sobre/12)+(j.rol==='esc'&&!j.hall?6:0)+Math.min(4,j.silb):3; n+=j.halla*4; return Math.min(20,n); }

  // ── movimiento
  quieto(j){ return this.fase==='esconder'&&j.rol==='bus'||j.mareo>0||this.caos&&this.caos.id==='hielo'&&j.rol==='bus'||j.hall&&j.rol==='esc'||this.fase!=='esconder'&&this.fase!=='buscar'; }
  fisica(j,dt){ const e=j.ent, c=this.caos&&this.caos.id, para=this.quieto(j); let x=para?0:e.x,z=para?0:e.z; const l=Math.hypot(x,z); if(l>1){ x/=l;z/=l; } if(l>.12&&j.fijo) j.fijo=false; const v=(j.rol==='bus'?VEL_BUS:j.k<0?VEL_ESC:VEL_OBJ)*(j.prisa>0?1.5:1), ag=c==='patines'?1.5:j.suelo?13:5, k=1-Math.exp(-ag*dt); j.vx+=(x*v-j.vx)*k; j.vz+=(z*v-j.vz)*k; if(l<.05&&c!=='patines'&&Math.hypot(j.vx,j.vz)<.08) j.vx=j.vz=0; if(e.salta&&j.suelo&&!para){ j.vy=c==='luna'?7:6.1; j.suelo=false; j.fijo=false; } e.salta=false; j.choco=false; if(!j.fijo||!j.suelo) this.mundo.mueve(j,dt,radioDe(j),altoDe(j),c==='luna'?6:17); }

  // ── acciones. Devuelven si se pudo
  puedeCambiar(j){ return j.rol==='esc'&&!j.hall&&(this.fase==='esconder'||this.fase==='buscar'&&j.camb>0); }
  disfraza(j,k,g){ if(!this.puedeCambiar(j)||!OBJ[k]||!OBJ[k].disfraz||j.k===k) return false; j.k=k; j.g=g===undefined?j.g:g; j.vida=OBJ[k].vida; if(this.fase==='buscar') j.camb--; this.di({t:'disfraz',i:j.s,k}); return true; }
  silba(j,forzado){ if(j.rol!=='esc'||j.hall||this.fase!=='buscar'||!forzado&&j.tSil>0) return false; const s=Math.floor(this.r()*SILBOS.length); if(!forzado){ j.tSil=6; const d=Math.min(...this.buscadores.map(b=>Math.hypot(b.x-j.x,b.z-j.z))); const n=d<7?12:d<14?7:3; j.pts+=n; j.silb++; this.di({t:'silbo',i:j.s,s,n}); } else this.di({t:'silbo',i:j.s,s,n:0}); this.oye(j); return true; }
  /** los bots buscadores van hacia lo que oyen */
  oye(j){ for(const b of this.J) if(b.bot&&b.rol==='bus'&&b.ia){ const d=Math.hypot(b.x-j.x,b.z-j.z); if(d<17){ const e=1+d*.17; b.ia.pista=[j.x+(this.r()-.5)*e,j.z+(this.r()-.5)*e]; b.ia.tPista=7; } } }
  senuelo(j){ if(j.rol!=='esc'||j.hall||j.k<0||j.sen<=0||this.fase!=='esconder'&&this.fase!=='buscar') return false; j.sen--; const a=j.g; this.sen.push({id:++this.nSen,k:j.k,x:j.x,y:j.y,z:j.z,g:a,de:j.s,esc:1}); this.di({t:'senuelo',i:j.s,x:j.x,z:j.z}); return true; }
  radar(j){ if(j.rol!=='bus'||j.tRad>0||this.fase!=='buscar'||j.mareo>0) return false; j.tRad=18; let d=1e9; for(const e of this.escondidos) d=Math.min(d,Math.hypot(e.x-j.x,e.z-j.z)); this.di({t:'radar',i:j.s,n:d<5?3:d<10?2:d<18?1:0}); return true; }
  /** qué hay delante de un disparo: escondidos, señuelos, muros u objetos */
  apunta(j,o,d,max=26){ const m=this.mundo.rayo(o,d,max); let r={que:m.que,i:m.i,t:m.t,p:m.p}; for(const e of this.J){ if(e===j||e.rol!=='esc'||e.hall) continue; let t; if(e.k<0){ const ex=e.x-o[0],ez=e.z-o[2]; t=cilindro(o,d,e.x,e.y,e.z,.36,ROBOT_H,r.t); } else t=rayoObjeto(o,d,e,e.esc*1.06,r.t); if(t>=0&&t<r.t) r={que:'jugador',i:e.s,t}; } for(const s of this.sen){ const t=rayoObjeto(o,d,s,1,r.t); if(t>=0&&t<r.t) r={que:'senuelo',i:s.id,t}; } r.p=[o[0]+d[0]*r.t,o[1]+d[1]*r.t,o[2]+d[2]*r.t]; return r; }
  /** un disparo de confeti ya apuntado. Aquí se comprueba y se cobra */
  tira(j,r){ if(j.rol!=='bus'||this.fase!=='buscar'||this.quieto(j)||j.tTiro>.07) return false; j.tTiro=.32; const e={t:'tiro',i:j.s,p:r.p,q:r.que}; if(Math.hypot(r.p[0]-j.x,r.p[2]-j.z)>29) return false;
    if(r.que==='jugador'){ const v=this.J.find(q=>q.s===r.i); if(!v||v.rol!=='esc'||v.hall) return false; if(Math.hypot(v.x-r.p[0],v.z-r.p[2])>3.2){ this.di({...e,q:'aire'}); return true; } v.vida--; v.prisa=3; v.fijo=false; e.v=v.s; this.di(e); j.en=Math.min(ENERGIA,j.en+6); if(v.bot&&v.ia) v.ia.susto=true; if(v.vida<=0) this.halla(j,v); return true; }
    if(r.que==='senuelo'){ const n=this.sen.findIndex(s=>s.id===r.i); if(n<0) return false; const s=this.sen.splice(n,1)[0]; e.s=s.id; this.di(e); const d=this.J.find(q=>q.s===s.de); if(d) d.pts+=20; this.gasta(j,18); return true; }
    if(r.que==='objeto') e.o=r.i; this.di(e); this.gasta(j,r.que==='objeto'?9:3); return true; }
  gasta(j,n){ j.en-=n; if(j.en<=0){ j.en=0; j.mareo=4; this.di({t:'mareo',i:j.s}); } }
  halla(j,v){ v.hall=true; v.tHall=3.5; v.vida=0; v.vx=v.vz=0; j.pts+=50; j.halla++; j.en=ENERGIA; this.di({t:'hallado',i:v.s,por:j.s,quedan:this.escondidos.length}); }

  // ── caos
  lanzaCaos(id){ const L=CAOS.filter(c=>!this.ultCaos.includes(c.id)&&(c.id!=='intercambio'||this.escondidos.length>1)); const c=id?CAOS.find(q=>q.id===id):L[Math.floor(this.r()*L.length)]; if(!c||this.fase!=='buscar') return; this.ultCaos.push(c.id); if(this.ultCaos.length>5) this.ultCaos.shift(); if(this.caos) this.finCaos(); const e={t:'caos',id:c.id,s:Math.floor(this.r()*1e6)}, H=this.escondidos;
    if(c.id==='mezcla') e.L=H.map(j=>[j.s,this.tipos[Math.floor(this.r()*this.tipos.length)]]); if(c.id==='chismoso'){ const v=H[Math.floor(this.r()*H.length)]; e.i=v?v.s:-1; } if(c.id==='intercambio'){ const P=H.map(j=>[j.x,j.y,j.z]); e.L=H.map((j,i)=>[j.s,...P[(i+1)%P.length]]); } this.aplicaCaos(e); this.di(e); if(c.id==='estornudo') for(const j of H) this.oye(j); if(c.id==='chismoso'&&e.i>=0) this.oye(this.J.find(q=>q.s===e.i)); }
  aplicaCaos(e){ const c=CAOS.find(q=>q.id===e.id); if(!c) return; if(this.caos) this.finCaos(); this.caos={id:c.id,r:c.t,s:e.s,i:e.i}; const J=s=>this.J.find(q=>q.s===s); if(c.id==='gigantes'||c.id==='mini'){ for(const j of this.J) if(j.rol==='esc') j.esc=c.id==='mini'?.5:1.55; } if(c.id==='mezcla') for(const [s,k] of e.L||[]){ const j=J(s); if(j&&OBJ[k]&&!j.hall){ j.k=k; j.vida=OBJ[k].vida; } } if(c.id==='intercambio') for(const [s,x,y,z] of e.L||[]){ const j=J(s); if(j){ j.x=x;j.y=y;j.z=z;j.vx=j.vy=j.vz=0; j.salto=true; if(j.ia) j.ia.meta=null; } } if(c.id==='baile') for(const j of this.J) if(j.rol==='esc') j.fijo=false; }
  finCaos(){ const c=this.caos; this.caos=null; if(c&&(c.id==='gigantes'||c.id==='mini')) for(const j of this.J) j.esc=1; }

  // ── lo que viaja por la red
  estado(){ return {ro:this.ronda,f:this.fase,t:Math.round(this.t*10)/10,m:this.mapa.id,ms:this.mapa.semilla,g:this.gana||'',ca:this.caos?{id:this.caos.id,r:Math.round(this.caos.r*10)/10,s:this.caos.s,i:this.caos.i}:null,sen:this.sen.map(s=>[s.id,s.k,r2(s.x),r2(s.y),r2(s.z),r2(s.g),s.de]),J:this.J.map(j=>[j.id,j.nombre,j.color,j.bot?1:0,j.s,j.rol==='bus'?1:0,j.k,j.vida,Math.round(j.en),r2(j.mareo),j.hall?1:0,Math.round(j.pts),j.camb,j.sen,j.silb,Math.round(j.sobre),j.halla,j.ini==='bus'?1:0,j.veces,j.esc,r2(j.x),r2(j.y),r2(j.z),r2(j.g)])}; }
  /** aplica un estado ya revisado por escondite-red.js. mio: id de quien juega aquí */
  aplica(e,mio){ this.cargaMapa(e.m,e.ms); const nueva=this.ronda!==e.ro||this.fase==='espera'||(this.fase==='podio'||this.fase==='fin')&&e.f==='esconder'; this.ronda=e.ro; this.fase=e.f; if(Math.abs(this.t-e.t)>.5||nueva) this.t=e.t; this.gana=e.g; if(!e.ca){ if(this.caos) this.finCaos(); } else if(!this.caos||this.caos.id!==e.ca.id){ this.caos={...e.ca}; } this.sen=e.sen.map(s=>({id:s[0],k:s[1],x:s[2],y:s[3],z:s[4],g:s[5],de:s[6],esc:1})); this.nSen=Math.max(this.nSen,...e.sen.map(s=>s[0]),0);
    const V=[]; for(const q of e.J){ let j=this.J.find(p=>p.s===q.s); const nuevo=!j; if(!j) j=jugadorNuevo(q); const antes=j.rol, propio=q.id===mio, {k,x,y,z,g,...r}=q; Object.assign(j,r); if(nueva||nuevo||propio&&!j.mio) Object.assign(j,{x,y,z,g,vx:0,vy:0,vz:0,fijo:false,red:null}); j.mio=propio;
      // mi disfraz lo cambio yo al instante; si la sala insiste en otro, gana la sala
      if(!propio||nueva||nuevo||antes!==j.rol||j.hall) j.k=k; else if(k!==j.k){ j.dif=(j.dif||0)+1; if(j.dif>3){ j.k=k; j.dif=0; } } else j.dif=0; V.push(j); } this.J=V; return nueva; }
  /** un suceso que mandó quien dirige la sala: cambia lo justo, el resto llega con el estado */
  recibe(e,mio){ const J=s=>this.J.find(q=>q.s===s), j=J(e.i); if(e.t==='disfraz'){ if(j&&j.id!==mio&&OBJ[e.k]) j.k=e.k; } else if(e.t==='hallado'){ if(j){ j.hall=true; j.tHall=3.5; j.vx=j.vz=0; } } else if(e.t==='mareo'){ if(j){ j.mareo=4; j.en=0; } } else if(e.t==='contagio'){ if(j){ j.rol='bus'; j.k=-1; j.esc=1; j.fijo=false; } } else if(e.t==='tiro'){ const v=J(e.v); if(v){ v.vida=Math.max(0,v.vida-1); v.prisa=3; v.fijo=false; } if(e.s) this.sen=this.sen.filter(s=>s.id!==e.s); } else if(e.t==='caos') this.aplicaCaos(e); else if(e.t==='buscar'){ this.fase='buscar'; this.t=this.c.dur; for(const q of this.J) q.camb=MAX_CAMBIOS; } }
}
const r2=v=>Math.round(v*100)/100;
export function cilindro(o,d,x,y,z,r,h,max){ return rayoCil(o,d,x,y,z,r,h,max); }
function rayoCil(o,d,cx,cy,cz,r,h,max){ const x=o[0]-cx,z=o[2]-cz,a=d[0]*d[0]+d[2]*d[2]; if(a<1e-6) return -1; const b=x*d[0]+z*d[2],c=x*x+z*z-r*r,D=b*b-a*c; if(D<0) return -1; const t=Math.max(0,(-b-Math.sqrt(D))/a); if(t>max||c>0&&b>0) return -1; const y=o[1]+d[1]*t; return y>=cy&&y<=cy+h?t:-1; }
export { OBJ, IDX, MAPAS };
