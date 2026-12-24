/* Golazo · el relator y su comentarista. Escuchan los sucesos reales del partido (los mismos que mueven el marcador) y
   deciden qué decir: cada frase tiene urgencia, fecha de vencimiento y una comprobación justo antes de hablar, para que
   nunca cuenten algo que ya no es verdad. Una jugada importante interrumpe a otra menor.
   La voz sale de golazo/voz.bin (frases y nombres grabados por separado que aquí se unen). */
import { lim, hip2 } from './golazo-mate.js';
import { A, B, PERSONAS, CLUB_VOZ, CIFRAS } from './golazo-textos.js';
import { BOTS_M, BOTS_F } from './golazo-equipos.js';
import { FESTEJOS } from './golazo-partido.js';
import { Paquete } from './golazo-audio.js';

export const NOMBRES_VOZ=[...new Set([...PERSONAS,...BOTS_M,...BOTS_F])].sort((a,b)=>a.localeCompare(b,'es'));
const plano=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const LLANO=NOMBRES_VOZ.map(n=>[plano(n),n]).sort((a,b)=>b[0].length-a[0].length), DIRECTO=new Map(LLANO);
const OTRAS=new Map(Object.entries({thiago:'Tiago',theo:'Leo',nicolas:'Nicolás',nico:'Nico',katalina:'Catalina',kata:'Cata',kristian:'Cristian',cristhian:'Cristian',christian:'Cristian',cristofer:'Cristóbal',michael:'Miguel',jhon:'Juan',john:'Juan',joseph:'José',mathias:'Matías',matthias:'Matías',mathi:'Mati',mathew:'Mateo',matthew:'Mateo',benyamin:'Benjamín',benyi:'Benja',benji:'Benja',sebas:'Seba',bastian:'Bastián',brian:'Brayan',bryan:'Brayan',dilan:'Dylan',eric:'Erik',isra:'Isaac',izan:'Iván',noah:'Noa',joel:'Joaco',joa:'Joaco',jk:'Joaquín',maxito:'Maxi',maximo:'Máximo',martu:'Martina',sofia:'Sofía',sophie:'Sofi',sophia:'Sofía',emily:'Emilia',emy:'Emma',cony:'Coni',pancha:'Francisca',vicky:'Vicky',viki:'Vicky',xime:'Ximena',oliver:'Óliver',captain:'Capitán',king:'Rey',queen:'Reina',wolf:'Lobo',dragon:'Dragón',tiger:'Tigre',shark:'Tiburón',cat:'Gato',fox:'Zorro',bear:'Oso',star:'Estrella',shadow:'Sombra',ghost:'Fantasma',boss:'Jefe',eagle:'Águila',penguin:'Pingüino',pinguin:'Pingüino',guest:'Invitado',jugador:'Invitado',profesor:'Profe'}));
/** nombre grabado que más se parece a un nombre de usuario ("xX_joaco2012" → Joaco) */
export function nombreVoz(u){ const s=plano(String(u||'').replace(/([a-zñáéíóú])([A-ZÑÁÉÍÓÚ])/g,'$1 $2')); const pr=x=>DIRECTO.get(x)||OTRAS.get(x);
  if(pr(s)) return pr(s); const leet=s.replace(/0/g,'o').replace(/1/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t');
  for(const q of[s,leet]){ const ps=q.split(/[^a-zñ]+/).filter(x=>x.length>1).sort((a,b)=>b.length-a.length); for(const p of ps) if(pr(p)) return pr(p); for(const p of ps) for(const [l,n] of LLANO) if(l.length>3&&p.startsWith(l)) return n; const j=q.replace(/[^a-zñ]/g,''); if(pr(j)) return pr(j); for(const [l,n] of LLANO) if(l.length>4&&j.includes(l)) return n; }
  return 'Capitán'; }

// ───────── frases: de texto con marcas a trozos de voz y a subtítulo ─────────
/** "¡Le quitó la pelota|<j!>" → [{tx}, {v:'j',fm:'g'}]. fm: c sigue la frase, f la cierra, g gritado, p "para Fulano" */
export function trocea(f){ const L=f.split('|'); return L.map((s,i)=>{ const m=/^(¡?)<(para )?(\w+)(!?)>([,.]?)$/.exec(s); if(!m) return s[0]==='@'?{esp:s.slice(1)}:{tx:s}; return {v:m[3],ab:m[1],pt:m[5],fm:m[2]?'p':m[4]?'g':i===L.length-1||m[5]==='.'?'f':'c'}; }); }
/** el subtítulo, con los nombres de usuario verdaderos */
export function escribe(tr,nom){ let r='', ab=0; const cierra=()=>{ if(ab>0){ r+='!'; ab=0; } };
  tr.forEach((s,i)=>{ let t=s.esp?'¡GOOOOOL!':s.tx?s.tx:(s.fm==='p'?'para ':'')+nom(s.v)+(s.pt||''); if(s.ab) { cierra(); t='¡'+t+'!'; } else if(s.tx&&/^[¡¿]/.test(t)) cierra(); const fin=/[.!?:]$/.test(r); if(r&&(fin||!r)&&s.v===undefined&&/^[a-zñáéíóú]/.test(t)&&/[.!?]$/.test(r)) t=t[0].toUpperCase()+t.slice(1); if(r&&s.fm==='p'&&/[.!?]$/.test(r)) t='P'+t.slice(1); r+=(r?' ':'')+t; if(!s.ab&&s.tx) ab=(t.split('¡').length>t.split('!').length&&!/!$/.test(t))?1:/!$/.test(t)?0:ab; });
  cierra(); r=r.replace(/([¡¿.!?] ?)([a-zñáéíóú])/g,(m,a,b)=>/[.!?] $/.test(a)?a+b.toUpperCase():m); r=r[0]==='¡'||r[0]==='¿'?r[0]+r[1].toUpperCase()+r.slice(2):r[0].toUpperCase()+r.slice(1); return /[.!?]$/.test(r)?r:r+'.'; }
const LARGO=s=>s.esp?3.2:.16+(s.tx?s.tx.length*.052:s.fm==='p'?.62:.48);
const ANIMO=[.10,.07,.05,.045];

// ───────── voz grabada ─────────
/** frases y nombres: al empezar baja las frases y después, por rangos, solo los nombres que están en la cancha */
export class Voz extends Paquete{
  constructor(son){ super(son,'voz'); this.src=[]; }
  async carga(){ const ix=await this.indice(1); if(ix) await this.trae(0,ix.fr).catch(e=>console.warn('sin voz grabada:',e.message||e)); }
  async nombres(L){ await this.carga(); if(!this.ix) return; const q=[...new Set(L)].map(n=>this.ix.n[n]).filter(Boolean).map(x=>[x[0][0],x[x.length-1][0]+x[x.length-1][1]]); await Promise.all(q.map(([a,b])=>this.trae(a,b).catch(()=>{}))); }
  ficha(s,q,nom){ const ix=this.ix; if(!ix) return null; if(s.esp) return ix.e[s.esp]||null; if(s.tx) return (q==='B'?ix.b:ix.a)[s.tx]||null; const n=nom(s.v); if(typeof n==='number') return ix.c[n]||null; const f=ix.n[n]; return f?f['cfgp'.indexOf(s.fm)]:null; }
  dura(tr,q,nom,an){ let t=0; for(const s of tr){ const f=this.ficha(s,q,nom); t+=(f?f[2]/1000:LARGO(s))+ANIMO[an]; } return t; }
  /** agenda los trozos uno tras otro; devuelve cuándo empieza cada uno */
  async dice(tr,q,nom,an){ const S=this.son,c=S.ctx; if(!c||c.state!=='running'||!this.ix) return false; const mio=this.turno=(this.turno||0)+1; const cl=await Promise.all(tr.map(s=>{ const f=this.ficha(s,q,nom); return f?this.clip(f).catch(()=>null):null; })); if(mio!==this.turno) return true; if(!cl.some(Boolean)) return false; let t=c.currentTime+.02; const g=c.createGain(); g.connect(S.voz); this.gan=g; this.src=[]; tr.forEach((s,i)=>{ const k=cl[i]; if(!k) return; const n=c.createBufferSource(); n.buffer=k.au; n.connect(g); n.start(t,k.ini,k.dur+.05); this.src.push(n); t+=k.dur+ANIMO[an]*(/[.!?:]$/.test(s.tx||'')?1.6:1)*(tr[i+1]&&tr[i+1].fm==='p'?.6:1); }); S.agacha(t-c.currentTime); return true; }
  corta(f=.06){ this.turno=(this.turno||0)+1; const c=this.son.ctx; if(!c||!this.gan) return; const g=this.gan.gain,t=c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(0,t+f); for(const s of this.src){ try{ s.stop(t+f+.01); }catch(e){} } this.src=[]; this.gan=null; }
}
/** voz del navegador (speechSynthesis): dice cualquier nombre, pero suena distinta en cada aparato */
class VozNav{ constructor(aj){ this.aj=aj; } get hay(){ return typeof speechSynthesis!=='undefined'; }
  voces(){ const v=speechSynthesis.getVoices().filter(x=>/^es/i.test(x.lang)); const n=x=>(/-(CL|MX|US|419|AR|CO)/i.test(x.lang)?2:0)+(/natural|online|premium|enhanced|google/i.test(x.name)?1.5:0); v.sort((a,b)=>n(b)-n(a)); return v; }
  dice(tx,q,an,fin){ if(!this.hay) return false; const V=this.voces(), u=new SpeechSynthesisUtterance(tx.replace(/GO+L/,'Gooool')); u.lang=V[0]?V[0].lang:'es-MX'; const v=q==='B'?V[1]||V[0]:V[0]; if(v) u.voice=v; u.rate=q==='B'?1.12:[1.2,1.28,1.36,1.38][an]; u.pitch=q==='B'?.8:[1,1.06,1.18,1.32][an]; u.volume=lim(this.aj.vNar*1.1,0,1); u.onend=u.onerror=fin; speechSynthesis.speak(u); return true; }
  corta(){ if(this.hay) speechSynthesis.cancel(); } }

// ───────── qué decir ─────────
/** nombre grabado con el que se llama a cada jugador */
const oral=j=>DIRECTO.get(plano(j.voz||''))||nombreVoz(j.nombre);
const LARGA=22, est0=()=>({goles:0,tiros:0,pases:0,ok:0,quites:0,regates:0,caidas:0,tCaida:-9,saltos:[],ata:0,quieto:0,paso:0,dist:0});
export class Narrador{
  constructor(aj,son,linea){ this.aj=aj; this.son=son; this.linea=linea; this.voz=new Voz(son); this.nav=new VozNav(aj); this.bolsa=new Map(); this.R=Math.random; this.cero(); }
  cero(){ this.t=0; this.act=null; this.cola=[]; this.libre=-9; this.M=null; this.s=[]; this.tq=[0,0]; this.pos=[0,0]; this.dicho=new Map(); this.nomb={i:-1,t:-9}; this.tB=-20; this.tiro=null; this.mudez=0; this.ult=[]; this.mini=0; this.tMarc=0; this.conB=null; this.pv=null; this.barre=null; this.asi=-1; this.calma=3; this.guion=false; this.trasGol=''; this.canta=false; }
  partido(M,cfg,cl){ this.calla(); this.cero(); this.M=M; this.cfg=cfg; this.s=M.jugs.map(est0); this.cn=cl.map(c=>CLUB_VOZ[c.id]||c.corto); this.nv=M.jugs.map(oral); if(cfg.modo==='demo'){ this.M=null; return; }
    if(this.aj.voz==='grabada') this.voz.nombres([...this.nv,...this.cn]); const P=M.jugs.filter(j=>j.persona), y=P.length?P[Math.floor(this.R()*P.length)]:null;
    if(cfg.modo==='entreno'){ this.di('entreno',{p:3,cad:6}); return; } if(cfg.modo==='penales'){ this.di('penalesSolo',{p:5,cad:6}); this.di('holaPen',{q:'B',p:4,cad:8}); return; }
    this.guion=true; const pre={fases:['previa'],cad:9,espera:cfg.enLinea?1.2:0}; this.di('hola_'+(cfg.hora||'noche'),{p:8,...pre}); if(this.R()<.62) this.di('duelo',{p:7,v:{c0:'c0',c1:'c1'},...pre}); if(y) this.di(y.rol==='ARQ'?'presentaArq':'presenta',{p:6,v:{y:y.i},...pre}); this.di('hola',{q:'B',p:5,...pre}); }
  /** alguien entró a mitad del partido: a esa persona también hay que nombrarla */
  refresca(){ const M=this.M; if(!M) return; const a=this.nv; this.nv=M.jugs.map(oral); if(this.aj.voz==='grabada') this.voz.nombres(this.nv.filter((n,i)=>n!==a[i])); }
  // ── utilidades
  nom(v){ const M=this.M; if(v==='c0'||v==='c1') return M.equipos&&M.equipos[+v[1]].corto||this.cn[+v[1]]; return v; }
  /** valor de una marca: para la voz, el nombre grabado; para el subtítulo, el verdadero */
  valor(l,k,oido){ const x=l.v[k]; if(x===undefined) return oido?'':'?'; if(typeof x==='string') return this.cn[+x[1]]; if('nm'.includes(k[0])&&k.length<3&&k!=='n') return oido?x:String(CIFRAS[x]||x); const j=this.M.jugs[x]; return oido?this.nv[x]:j?j.nombre:'?'; }
  /** propone una frase. o:{q voz,p urgencia,cad vence,v marcas,vale comprobación,fases,desde} */
  di(g,o={}){ const D=(o.q==='B'?B:A)[g]; if(!D) return; const l={g,q:o.q||'A',p:o.p||1,v:o.v||{},t:this.t,cad:o.cad||1,vale:o.vale,fases:o.fases,desde:this.t+(o.espera||0),gol:o.gol,an:D[0],imp:o.imp}; if(this.cola.some(x=>x.g===g&&x.q===l.q)) this.cola=this.cola.filter(x=>x.g!==g||x.q!==l.q); this.cola.push(l); if(this.cola.length>12) this.cola.sort((a,b)=>b.p-a.p).length=12; }
  /** frase del grupo que lleve más tiempo sin sonar */
  frase(l){ const L=(l.q==='B'?B:A)[l.g][1], k=l.q+l.g; let b=this.bolsa.get(k); const sirve=f=>trocea(f).every(s=>s.v===undefined||l.v[s.v]!==undefined); const op=L.map((f,i)=>i).filter(i=>sirve(L[i])); if(!op.length) return null; if(!b||!b.some(i=>op.includes(i))){ const u=this.dicho.get(k); b=op.slice().sort(()=>this.R()-.5); if(b.length>1&&b[b.length-1]===u) b.reverse(); } const i=b.filter(x=>op.includes(x)).pop(); this.bolsa.set(k,b.filter(x=>x!==i)); this.dicho.set(k,i); return L[i]; }
  habla(l){ const f=this.frase(l); if(!f) return false; const tr=trocea(f), oye=k=>this.valor(l,k,true), lee=k=>this.valor(l,k,false), tx=escribe(tr,lee), m=this.aj.voz; const d=this.voz.dura(tr,l.q,oye,l.an); this.act={l,t0:this.t,fin:this.t+d,tr,tx}; if(l.q==='B') this.tB=this.t+d; const nj=tr.filter(s=>s.v&&typeof l.v[s.v]==='number'&&!'nm'.includes(s.v[0])); if(nj.length) this.nomb={i:l.v[nj[nj.length-1].v],t:this.t+d};
    this.linea&&this.linea({quien:l.q,txt:tx,gol:!!l.gol,ms:Math.max(1500,d*1000+900)}); if(this.oir) this.oir(l,tx,d); if(this.aj.mudo) return true;
    if(m==='grabada') this.voz.dice(tr,l.q,oye,l.an); else if(m==='navegador'){ const a=this.act; a.fin=this.t+d*1.7+.5; this.nav.dice(tx,l.q,l.an,()=>{ if(this.act===a) a.fin=Math.min(a.fin,this.t+.05); }); } return true; }
  corta(f){ if(!this.act) return; this.act=null; this.libre=this.t; this.voz.corta(f); this.nav.corta(); }
  calla(){ this.cola=[]; this.corta(.05); }
  pausa(si){ if(si) this.corta(.05); }
  cambiaVoz(){ this.corta(.05); if(this.aj.voz==='grabada') this.voz.carga().then(()=>{ if(this.M) this.voz.nombres([...this.nv,...this.cn]); }); }
  /** muestra cómo va a sonar tu nombre */
  async prueba(n){ this.corta(.03); const r=DIRECTO.get(plano(n||''))||nombreVoz(n), tr=trocea('¡Le pega de lejos|<j!>'); if(this.aj.voz==='navegador'){ this.nav.dice('¡Le pega de lejos '+(n||r)+'!','A',3,()=>{}); return; } if(this.aj.voz!=='grabada'||this.aj.mudo) return; await this.voz.nombres([r]); this.voz.dice(tr,'A',()=>r,3); }

  // ── reloj: decide qué suena ahora
  paso(dt,M){ if(!this.M||M!==this.M) return; this.t+=dt; const t=this.t; if(this.act&&t>=this.act.fin){ this.act=null; this.libre=t; } this.mira(dt); 
    this.cola=this.cola.filter(l=>t-l.t<=l.cad&&(!l.fases||l.fases.includes(M.fase))); let m=null; for(const l of this.cola){ if(l.desde>t) continue; if(!m||l.p>m.p||l.p===m.p&&l.t>m.t) m=l; }
    if(!m){ if(!this.act&&M.fase==='juego'&&t-this.libre>this.calma) this.ameniza(); return; }
    if(this.act){ const a=this.act.l; if(!(m.p>=3&&m.p>=a.p+1||a.q==='B'&&m.q==='A'&&m.p>=2&&M.fase==='juego')) return; if(m.vale&&!m.vale()) { this.cola.splice(this.cola.indexOf(m),1); return; } this.corta(m.p>=4?.05:.09); }
    else if(t-this.libre<(m.p>=4?0:m.p>=3?.05:m.p>=2?.14:.3)) return;
    this.cola.splice(this.cola.indexOf(m),1); if(m.vale&&!m.vale()) return; if(this.habla(m)) this.calma=2.4+this.R()*2.6; }
  /** lleva la cuenta de lo que hace cada persona */
  mira(dt){ const M=this.M; if(M.fase!=='juego'||M.tanda) return; const o=M.dueno||M.manos; if(o) this.pos[o.eq]+=dt; for(const j of M.jugs){ if(!this.humano(j)) continue; const s=this.s[j.i], v=j.fuera?9:j.vel; s.dist+=v*dt; s.quieto=v<.3&&j.modo==='libre'?s.quieto+dt:0; s.paso=v>.3&&v<2.3?s.paso+dt:v>=2.3?Math.max(0,s.paso-dt*3):s.paso; }
    // jugada con la pelota: carrera, duda o marca encima
    const d=M.dueno, c=this.conB; if(!d||d.rol==='ARQ'){ this.conB=null; return; } if(!c||c.i!==d.i){ this.conB={i:d.i,t:0,x:d.x,z:d.z,l:0,n:0}; return; } c.t+=dt; c.l=d.vel<2.1?c.l+dt:0; if(this.act||c.n>1||c.t<.9) return; const av=(d.x-c.x)*M.lado(d.eq), H=this.humano(d), prob=H?1:.4, cerca=M.jugs.filter(q=>q.eq!==d.eq&&!q.fuera&&hip2(q.x-d.x,q.z-d.z)<2.4).length, arco=hip2(M.arcoX(d.eq)-d.x,d.z), sig=()=>this.M.dueno===d; const pon=(g,p)=>{ c.n++; if(this.R()<prob) this.di(g,{p,v:{j:d.i},cad:.7,vale:sig}); };
    if(d.vel>4.2&&av>4&&arco<M.c.areaL+3&&av>5) pon('corridaArco',2.6); else if(cerca>1&&c.t>1.1) pon('acoso',1.6); else if(d.vel>4.8&&av>7){ const libre=!M.jugs.some(q=>q.eq!==d.eq&&!q.fuera&&(q.x-d.x)*M.lado(d.eq)>0&&hip2(q.x-d.x,q.z-d.z)<7); pon(libre?'corridaLibre':'corrida',1.7); } else if(c.l>2.6&&!cerca) pon('lento',1.2); }
  humano(j){ return j.persona&&(!j.bot||!!j.remoto)||j.i===this.M.manual; }
  /** momentos de calma: datos ciertos del partido, nunca relleno inventado */
  ameniza(){ const M=this.M,m=M.marcador,min=M.modo==='partido'&&M.minuto?M.minuto():0, tot=this.pos[0]+this.pos[1], C=[], ya=(k,s)=>this.t-(this.dicho.get('t_'+k)??-999)>s; const p=(k,g,o,s=70,w=1)=>{ if(ya(k,s)) C.push({k,g,o,w}); };
    if(M.modo==='partido'&&M.tiempo<3){ const dif=Math.abs(m[0]-m[1]), pier=m[0]<m[1]?0:1; if(min>=84){ p('poco','poco',{},200,4); if(dif===1) p('pocoP','pocoPierde',{v:{e:'c'+pier}},200,5); }
      const q=Math.floor(min/5)*5; if(q!==this.mini&&min-q<1.4&&CIFRAS[q]&&q>5){ C.push({k:'min'+q,g:'minuto',o:{v:{m:q}},w:2.2}); } if(this.t-this.tMarc>(m[0]+m[1]?55:95)) p('marc','marcador',{v:{c0:'c0',n0:m[0],c1:'c1',n1:m[1]}},50,3);
      if(tot>45){ const r=this.pos[0]/tot; if(r>.6||r<.4) p('dom','dominio',{v:{e:'c'+(r>.6?0:1)},b:'dominio'},110,1.6); else if(!dif&&min>14) p('par','parejo',{b:'parejo'},130); } if(min>14&&!this.tq[0]&&!this.tq[1]) p('st','sinTiros',{},140,1.6); for(const e of[0,1]) if(this.tq[e]>=5&&this.tq[e]>=this.tq[1-e]*2) p('mt'+e,'muchosTiros',{v:{e:'c'+e}},120,1.4); p('hin','hinchada',{},150,.5); if(this.t-this.tB>26) p('con','consejo',{q:'B'},120,.7); }
    for(const j of M.jugs){ const s=this.s[j.i], v={y:j.i,g:j.i}; if(j.rol==='ARQ'&&s.ata>=3) p('aq'+j.i,'arqFigura',{v},120,1.6); if(!this.humano(j)) continue; const y=(k,g,c,seg,w)=>{ if(c) p(k+j.i,g,{v,vale:()=>!j.fuera},seg,w); };
      y('ca','yoCansado',j.est<.16,60,3); y('qu','yoQuieto',s.quieto>7&&M.dueno!==j&&j.rol!=='ARQ',40,5); y('pa','yoCamina',s.paso>11&&j.rol!=='ARQ',60,4); y('sa','yoSalta',s.saltos.filter(x=>this.t-x<7).length>3,60,6); y('cd','yoCaidas',s.caidas>2&&this.t-s.tCaida<5,60,5); y('go','yoGoleador',s.goles>1,90,2.6); y('ug','yoUnGol',s.goles===1,90,1.6); y('re','yoRegates',s.regates>2,110,2); y('qt','yoQuites',s.quites>2,110,2); y('ps','yoPases',s.pases>5&&s.ok/s.pases>.78,120,2); y('ti','yoTiros',s.tiros>2&&!s.goles,100,2); }
    if(!C.length){ this.calma=1.5+this.R()*2; return; } let r=this.R()*C.reduce((a,c)=>a+c.w,0), c=C[0]; for(const x of C){ r-=x.w; if(r<=0){ c=x; break; } } this.dicho.set('t_'+c.k,this.t); if(c.g==='minuto') this.mini=c.o.v.m; if(c.g==='marcador') this.tMarc=this.t; this.di(c.g,{p:1,cad:.6,fases:['juego'],...c.o}); if(c.o.b&&this.R()<.5) this.di(c.o.b,{q:'B',p:.9,cad:4,fases:['juego']}); this.calma=3+this.R()*3; }

  // ── sucesos
  suceso(e){ const M=this.M; if(!M) return; const J=M.jugs, j=e.j>=0?J[e.j]:null, a=e.a>=0?J[e.a]:null, s=j?this.s[j.i]:null, H=j&&this.humano(j), Ha=a&&this.humano(a), R=this.R, v={j:e.j}, t=this.t, juego=['juego'], azar=p=>R()<p; if(a) v.a=a.i;
    const tiene=()=>{ const o=M.dueno||M.manos; return !!o&&o===j; }, suyo=()=>{ const o=M.dueno||M.manos; return !o||o.eq===j.eq; }, mas=H||Ha?.4:0, calmo=M.fase==='juego'; const analisis=(g,p,o={})=>{ if(t-this.tB>(o.siempre?2:9)&&azar(o.pr??.5)) this.di(g,{q:'B',p,cad:o.cad||3.2,fases:o.fases,espera:.1}); };
    if(['intercepta','recupera','roba','quite','barrida','lateral','corner','meta','atajada','falta','bloqueo','despeje','tiro'].includes(e.t)) this.pv=null;
    switch(e.t){
      case 'inicio': if(M.modo==='partido'){ this.cola=[]; this.di('arranca',{p:5,cad:2}); } break;
      case 'pase':{ s.pases++; if(!calmo||M.tanda) break; const sigue=this.nomb.i===j.i&&t-this.nomb.t<1.6, D=e.D||0, pv=this.pv={}, va=n=>()=>this.pv===pv&&this.t-t<n, vale=va(.55); if(!a) { if(e.centro) this.di('centro',{p:2.8,v,cad:.8}); break; } const at=(e.av||0)<-5;
        if(e.tipo==='cabeza'){ this.di('paseCabeza',{p:1.8+mas,v,cad:.6,vale}); break; } if(e.tipo==='centro'||e.centro){ this.di('centro',{p:2.8+mas,v,cad:.8,vale:va(.8)}); break; } if(a.rol==='ARQ'){ this.di('paseArq',{p:1.2+mas,v,cad:.7,vale}); break; }
        if(e.prof||(e.av||0)>13&&D>14){ this.di('paseFondo',{p:2.3+mas,v,cad:.8,vale:va(.8)}); break; } if(e.tipo==='globo'){ this.di('globo',{p:1.8+mas,v,cad:.8,vale:va(.8)}); break; }
        if(!azar(H||Ha?.94:.62)) break; if(sigue){ this.di('paseSigue',{p:1.4+mas,v,cad:.6,vale}); break; } this.di(D>LARGA?'paseLargo':at?'paseAtras':'pase',{p:1.4+mas,v,cad:.6,vale}); break; }
      case 'recibe':{ const q=e.de>=0?this.s[e.de]:null; if(q) q.ok++; if(!calmo) break; const nombrado=this.nomb.i===j.i&&t-this.nomb.t<1.9; if(e.solo&&e.arco<M.c.areaL+7&&e.arco>0){ this.di('recibeArco',{p:2.7+mas,v,cad:.6,vale:tiene}); break; } if(e.solo&&azar(H?.5:.2)&&!nombrado){ this.di('recibeLibre',{p:1.5+mas,v,cad:.6,vale:tiene}); break; } if(nombrado||!azar(H?.75:.4)) break; this.di('recibe',{p:1.1+mas,v,cad:.55,vale:tiene}); break; }
      case 'controla': if(calmo&&e.parte==='pecho'&&azar(H?.9:.6)) this.di('pecho',{p:1.7+mas,v,cad:.6,vale:tiene}); break;
      case 'intercepta': s.quites++; if(calmo) this.di('intercepta',{p:2+mas,v,cad:1,vale:suyo}); break;
      case 'recupera': if(calmo&&azar(H?.7:.35)) this.di('recupera',{p:1.1+mas,v,cad:.7,vale:tiene}); break;
      case 'quite': case 'roba': s.quites++; if(!calmo) break; this.di(a&&(H||Ha||azar(.4))&&azar(.55)?'quiteA':'quite',{p:2.5+mas,v,cad:1.1,vale:suyo}); break;
      case 'aguanta': if(calmo&&azar(H?.6:.3)) this.di('aguanta',{p:1.3+mas,v,cad:.7,vale:tiene}); break;
      case 'larga': if(calmo&&azar(H?.45:.15)) this.di('larga',{p:1.3,v,cad:.6,vale:()=>!tiene()}); break;
      case 'barre': this.barre={j:j.i,t}; break;
      case 'barrida': this.barre=null; s.quites++; if(calmo) this.di('barrida',{p:3+mas,v,cad:1.2}); break;
      case 'arrolla': this.barre=null; this.di('arrolla',{p:3.1+mas,v,cad:1.4}); analisis('caida',2.4); break;
      case 'regate': if(e.cae){ s.regates++; this.di('quiebra',{p:3.6+mas,v,cad:1.6}); analisis('quiebra',2.8,{pr:.75,siempre:1}); } else if(e.a>=0){ s.regates++; this.di('regate',{p:2.9+mas,v,cad:1.1}); } else if(azar(H?.6:.3)) this.di('finta',{p:1.6+mas,v,cad:.8,vale:tiene}); break;
      case 'finta': if(calmo&&azar(H?.6:.25)) this.di('finta',{p:1.6+mas,v,cad:.8,vale:tiene}); break;
      case 'caida':{ s.caidas++; s.tCaida=t; if(e.por==='tumba'||!calmo&&M.fase!=='parada') break; const f=e.f||0; if(!(H||azar(.5))||t-(this.dicho.get('t_ca')??-99)<(H?4:9)) break; this.dicho.set('t_ca',t); this.di(f>.85?'caidaFuerte':'caida',{p:2.4+mas+(f>.85?.4:0),v,cad:1.3}); analisis('caida',1.9,{pr:.35}); break; }
      case 'choque': if(calmo&&e.f>5&&(H||Ha)&&azar(.5)) this.di('choque',{p:2+mas,v,cad:.8}); break;
      case 'tropieza': if(azar(H||Ha?.9:.5)){ this.di('tropieza',{p:2.6+mas,v,cad:1.2}); analisis('tropieza',2.1,{pr:.5}); } break;
      case 'piscinazo': if(e.area||H){ this.di(e.cerca?'piscinaCerca':'piscinazo',{p:2.8+mas,v,cad:1.6}); analisis('piscina',2.4,{pr:.6}); } break;
      case 'cara': this.di('cara',{p:3.4+mas,v,cad:1.4}); analisis('cara',2.8,{pr:.7,siempre:1}); break;
      case 'fallo': if(e.tipo==='tiro'||H){ if(!azar(H?.75:.25)||M.fase!=='juego') break; this.di('fallo',{p:2.2+mas,v,cad:.9}); analisis('fallo',1.8,{pr:.4}); } break;
      case 'desliza': if(calmo&&H){ this.di('desliza',{p:2.1,v,cad:1}); analisis('desliza',1.8,{pr:.5}); } break;
      case 'pide': if(H&&calmo&&!tiene()&&t-(this.dicho.get('t_pi')??-99)>22){ this.dicho.set('t_pi',t); this.di('pide',{p:1.8,v,cad:1.2,vale:()=>!tiene()}); } break;
      case 'salto': if(H) s.saltos=[...s.saltos.filter(x=>t-x<8),t]; break;
      case 'despeje': if(calmo) this.di('despeje',{p:2+mas,v,cad:.8}); break;
      case 'tiro':{ s.tiros++; this.tq[j.eq]++; this.tiro={j:j.i,t,dist:e.dist,como:e.como,pd:e.pd}; if(M.tanda) break; const lejos=e.dist>M.c.areaL+7, vuelo=e.dist/(8+22*(e.f||.5)); if(vuelo<.32&&azar(.6)) break; const g=e.como==='chilena'?'chilena':e.como==='palomita'?'palomita':e.como==='cabeza'?'cabeza':e.como==='volea'?'volea':lejos?'tiroLejos':e.como==='colocado'?'tiroColocado':'tiro'; this.di(g,{p:4+mas*.5,v,cad:.5,vale:()=>!!this.tiro&&this.tiro.t===t}); break; }
      case 'bloqueo': this.tiro=null; if(calmo) this.di('bloqueo',{p:3.4+mas,v,cad:.9}); break;
      case 'atajada':{ const T=this.tiro; this.tiro=null; v.g=j.i; if(M.tanda) break; if(e.tiro){ s.ata++; const dificil=e.est>1.05||e.f>.62; if(e.tipo==='cuerpo') this.di('atajadaCuerpo',{p:4.6+mas,v,cad:1.4}); else if(dificil||e.tipo==='desvia') this.di('atajada',{p:4.7+mas,v,cad:1.4}); else this.di('atrapa',{p:3.4+mas,v,cad:1.2}); if(dificil) analisis(e.est>1.05?'atajada':'atajadaCentro',3.2,{pr:.7,siempre:1}); } else if(e.tipo==='recoge'&&azar(H?.8:.45)) this.di('recoge',{p:1.4+mas,v,cad:.8}); else if(e.tipo==='atrapa'&&azar(.6)) this.di('atrapa',{p:2+mas,v,cad:.9}); break; }
      case 'sele': this.di('sele',{p:4.4,v,cad:.8}); break;
      case 'palo': if(M.tanda) break; this.di(e.que==='palo'?'palo':'travesano',{p:5,v,cad:1.2}); analisis('palo',3.4,{pr:.8,siempre:1}); break;
      case 'afuera': this.tiro=null; if(M.tanda) break; if(e.cerca){ this.di('cerca',{p:4.4+mas,v,cad:1.4}); analisis('cerca',3,{pr:.6}); } else if(e.alto){ this.di('alto',{p:3.8+mas,v,cad:1.4}); analisis('alto',3,{pr:.6}); } else { this.di('lejos',{p:3.2+mas,v,cad:1.4}); analisis('lejos',2.6,{pr:.4}); } break;
      case 'saqueArq': break;
      case 'falta':{ this.barre=null; v.j=j.i; if(e.pen){ this.di('penal',{p:6,v,cad:3}); analisis('penal',5,{pr:.9,siempre:1,cad:7}); } else { this.di('falta',{p:3.8+mas,v,cad:1.8}); if(!e.tarj) analisis('falta',3,{pr:.5}); } if(e.tarj===1) this.di('amarilla',{p:4.9,cad:5,espera:.3,fases:['parando','parada']}); if(e.tarj>1) this.di('roja',{p:5.2,cad:5,espera:.3,fases:['parando','parada']}); if(e.tarj) analisis('faltaDura',4,{pr:.7,siempre:1,cad:6}); break; }
      case 'vuelve': this.di('vuelve',{p:1.6,v,cad:3}); break;
      case 'corner': this.di('corner',{p:2.7,v:{e:'c'+e.eq},cad:3.2}); break;
      case 'lateral': if(azar(.6)) this.di('lateral',{p:1.7,v:{e:'c'+e.eq},cad:2}); break;
      case 'meta': if(azar(.4)) this.di('meta',{p:1.4,cad:2.6}); break;
      case 'armado': this.guion=false; if(e.tipo==='saque'&&this.canta&&M.modo==='partido'){ this.canta=false; this.tMarc=t; this.di('marcador',{p:3.2,v:{c0:'c0',n0:lim(M.marcador[0],0,15),c1:'c1',n1:lim(M.marcador[1],0,15)},cad:5,fases:['parada','juego']}); } else if(M.tanda||e.tipo==='penal'){ const g=M.arquero&&M.arquero(1-j.eq); this.di('vaPenal',{p:4,v:{j:j.i,...(g?{g:g.i}:{})},cad:3,vale:()=>M.fase==='parada'||!!(M.tanda&&M.tanda.vivo)}); } else if(e.tipo==='falta'&&hip2(M.arcoX(j.eq)-j.x,j.z)<24) this.di('tiroLibre',{p:2.8+mas,v,cad:3,fases:['parada']}); break;
      case 'gol': this.goles(e,j,v,H); break;
      case 'golE': this.tiro=null; this.di(e.como==='chilena'?'golChilena':'gol',{p:9,v,cad:1.5,gol:true}); break;
      case 'repe':{ // el comentarista analiza mientras se ve la jugada
        const f=['repe','parada']; if(azar(.75)) this.di('repeticion',{p:5.4,cad:2.5}); if(this.trasGol) this.di(this.trasGol,{q:'B',p:5.3,cad:9,espera:.2,fases:f}); this.trasGol=''; if(this.asi>=0&&azar(.8)) this.di('asistencia',{p:5.2,v:{s:this.asi},cad:10,espera:4.4,fases:['repe']}); break; }
      case 'celebra':{ const n=FESTEJOS[e.n]?FESTEJOS[e.n][0]:'', g=A['cel_'+n]?'cel_'+n:'celebra', fest=['gol','repe','fin'].includes(M.fase); if(!fest){ if(H&&M.fase==='juego'&&!M.tanda&&azar(.8)) this.di('celebraNada',{p:1.9,v,cad:1.2}); break; } if(!H&&!(M.festeja&&M.festeja.j===j.i)) break; if(M.fase==='repe') break; this.di(g,{p:6.4+mas,v,cad:3,fases:['gol','fin']}); analisis('celebra',5.6,{pr:.45,siempre:1,cad:5,fases:['gol','fin']}); break; }
      case 'medio': this.cola=[]; this.canta=false; this.di('medio',{p:7,cad:3}); this.di('marcador',{p:6.5,v:{c0:'c0',n0:lim(e.m[0],0,15),c1:'c1',n1:lim(e.m[1],0,15)},cad:7}); this.di(e.m[0]===e.m[1]?'medioEmpate':'medioGana',{q:'B',p:6,cad:9}); this.tMarc=t; break;
      case 'segundo': this.di(e.tiempo>2?'oro':'segundo',{p:6,cad:3}); break;
      case 'alargue': case 'aPenales': this.cola=[]; this.di('empateFinal',{p:7,cad:3}); if(e.t==='aPenales') this.di('penalesYa',{p:6,cad:7}); break;
      case 'tanda': break;
      case 'tandaRes':{ this.tiro=null; const g=J[e.arq]; v.g=e.arq; this.cola=[]; this.di(e.ok?'penGol':e.como==='atajada'?'penAtaja':e.como==='palo'?'palo':'penFuera',{p:7,v,cad:2,gol:!!e.ok}); if(!e.ok) analisis(e.como==='atajada'?'penAtaja':'penFuera',5,{pr:.6,siempre:1}); void g; break; }
      case 'fin':{ this.cola=[]; const gana=e.gana, d=Math.abs(e.m[0]-e.m[1]), P=J.filter(q=>q.persona&&q.eq===gana), y=P.length?P[Math.floor(R()*P.length)]:null; if(e.pen){ this.di('finTanda',{p:9,v:{e:'c'+gana},cad:3}); } else if(gana>=0) this.di('finGana',{p:9,v:{e:'c'+gana},cad:3}); else this.di('finEmpate',{p:9,cad:3}); if(!e.pen) this.di('marcador',{p:8.5,v:{c0:'c0',n0:lim(e.m[0],0,15),c1:'c1',n1:lim(e.m[1],0,15)},cad:7}); if(y&&azar(.6)) this.di('finYo',{p:8,v:{y:y.i},cad:9}); if(e.mejor>=0) this.di('finFigura',{p:7.5,v:{f:e.mejor},cad:12}); this.di(e.pen?'finTanda':d>2?'finGoleada':'finCerrado',{q:'B',p:7,cad:15}); break; }
    } if(this.barre&&t-this.barre.t>.9){ const b=this.barre; this.barre=null; if(calmo&&J[b.j]&&this.humano(J[b.j])) this.di('barridaNada',{p:2.1,v:{j:b.j},cad:1}); } }
  /** el gol: grito, cómo queda el partido, y después el análisis */
  goles(e,j,v,H){ this.cola=[]; const M=this.M,m=e.m||M.marcador,mio=m[e.eq],su=m[1-e.eq],T=this.tiro; this.tiro=null; this.tMarc=this.t; this.asi=e.asi; this.canta=true; const ev={e:'c'+e.eq}, f=['gol','repe','parada']; if(e.propia||!j){ this.di('golContra',{p:9,cad:2,gol:true}); this.trasGol='golContra'; this.asi=-1; }
    else { const s=this.s[j.i]; s.goles++; const lejos=e.dist>M.c.areaL+7, g=e.como==='chilena'||e.como==='palomita'?'golChilena':e.como==='penal'?'golPenal':e.falta?'golFalta':e.como==='cabeza'?'golCabeza':e.como==='volea'?'golVolea':lejos?'golLejos':'gol'; this.di(g==='golChilena'&&e.como==='palomita'?'golCabeza':g,{p:9,v,cad:2,gol:true}); const n=s.goles; if(n>1) this.di(n===2?'doblete':n===3?'triplete':'poker',{p:7.6,v,cad:9,fases:f});
      const b=g==='golPenal'?'golPenal':g==='golFalta'?'golFalta':g==='golChilena'?'golLujo':g==='golCabeza'?'golCabeza':lejos?'golLejos':T&&T.pd<1.3?'golPresion':e.dist<7?'golCerca':T&&T.pd>3.5?'golSolo':'golOtro'; this.trasGol=b; }
    const min=e.min||0, g=M.golOro||M.tiempo>2?'ganaOro':min>=86&&mio-su<=1&&mio>=su?'agonico':mio+su===1?'abre':mio===su?'empata':mio-su===1?'pasaArriba':mio>su?(mio-su>=4?'golea':'aumenta'):'descuenta'; this.di(g,{p:8,v:ev,cad:8,fases:f}); }
}
