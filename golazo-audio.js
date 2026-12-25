/* Golazo · sonido: golpes, silbato, red, gritos de los jugadores y la hinchada, que sube y baja con el partido.
   Los clips son MP3 cortos pegados en un solo archivo (golazo/sonido.bin); sonido.json dice dónde está cada uno. */
import { lim, mez } from './golazo-mate.js';

/** archivo con muchos MP3 pegados: baja solo el rango que hace falta y decodifica cada clip cuando va a sonar */
export class Paquete{
  constructor(son,nombre,tope=110){ this.son=son; this.nombre=nombre; this.tope=tope; this.ix=null; this.tr=[]; this.todo=null; this.buf=new Map(); this.pide=null; }
  indice(v){ if(this.pide) return this.pide; this.v=v; return this.pide=fetch(`golazo/${this.nombre}.json?v=${v}`).then(r=>{ if(!r.ok) throw new Error(this.nombre+' '+r.status); return r.json(); }).then(ix=>this.ix=ix).catch(e=>{ this.pide=null; console.warn('sin sonido:',e.message||e); return null; }); }
  async trae(a,b){ if(this.todo||this.tr.some(t=>t.a<=a&&t.b>=b)) return; const r=await fetch(`golazo/${this.nombre}.bin?v=${this.v}`,{headers:{Range:`bytes=${a}-${b-1}`}}); if(!r.ok) throw new Error(this.nombre+' '+r.status); const d=await r.arrayBuffer(); if(r.status===206) this.tr.push({a,b,d}); else { this.todo=d; this.tr=[]; } }
  bytes(f){ const a=f[0],b=a+f[1]; if(this.todo) return this.todo.slice(a,b); const t=this.tr.find(t=>t.a<=a&&t.b>=b); return t?t.d.slice(a-t.a,b-t.a):null; }
  /** {au buffer, ini segundo en que empieza de verdad (el MP3 trae un poco de silencio), dur} */
  async clip(f){ const k=f[0]; let c=this.buf.get(k); if(c){ this.buf.delete(k); this.buf.set(k,c); return c; } const d=this.bytes(f); if(!d) return null; const au=await this.son.ctx.decodeAudioData(d), x=au.getChannelData(0); let i=0; while(i<x.length&&Math.abs(x[i])<.012) i++; c={au,ini:Math.max(0,i/au.sampleRate-.006),dur:f[2]/1000}; this.buf.set(k,c); if(this.buf.size>this.tope) this.buf.delete(this.buf.keys().next().value); return c; }
}

const VAR={patada:3,toque:3,bote:2,caida:2,paso:3}, GRITOS={pide:['pasala','aca','sola'],dolor:['ay','uf'],bien:['bien']};
export class Sonido{
  constructor(aj){ this.aj=aj; this.ctx=null; this.pk=new Paquete(this,'sonido',90); this.cl=new Map(); this.calor=0; this.n=0; this.ulti={}; this.oye={x:0,z:0,d:30}; this.cantoT=12; this.canto=0; this.duck=1; this.local=''; this.R=Math.random; }
  /** los navegadores solo dejan sonar después de un toque o una tecla */
  activa(){ if(this.ctx){ if(this.ctx.state!=='running'&&!document.hidden) this.ctx.resume().catch(()=>{}); return; } const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; let c; try{ c=this.ctx=new AC({latencyHint:'interactive'}); }catch(e){ return; }
    const g=()=>c.createGain(); this.master=g(); const li=c.createDynamicsCompressor(); li.threshold.value=-7; li.knee.value=5; li.ratio.value=12; li.attack.value=.003; li.release.value=.16; this.master.connect(li); li.connect(c.destination); this.amb=g(); this.baja=g(); this.amb.connect(this.baja); this.baja.connect(this.master); this.fx=g(); this.fx.connect(this.master); this.voz=g(); this.voz.connect(this.master); this.volumen(); c.resume&&c.resume().catch(()=>{}); this.carga(); }
  volumen(){ if(!this.ctx) return; const t=this.ctx.currentTime,a=this.aj; this.master.gain.setTargetAtTime(a.mudo?0:1,t,.03); this.amb.gain.setTargetAtTime(a.vAmb*.85,t,.05); this.fx.gain.setTargetAtTime(a.vFx*1.0,t,.05); this.voz.gain.setTargetAtTime(a.vNar*1.35,t,.05); }
  async carga(){ const ix=await this.pk.indice(1); if(!ix) return; try{ await this.pk.trae(0,ix.t); await Promise.all(Object.keys(ix.c).map(async k=>{ const c=await this.pk.clip(ix.c[k]); if(c) this.cl.set(k,c); })); this.ambiente(); }catch(e){ console.warn('sin sonido:',e.message||e); } }
  /** la hinchada: el mismo murmullo dos veces, desfasado, uno a cada lado, para que envuelva */
  ambiente(){ if(this.lz||!this.cl.has('murmullo')) return; const c=this.ctx, lz=(k,pan,des)=>{ const q=this.cl.get(k), L=this.pk.ix.l[k], s=c.createBufferSource(), g=c.createGain(); s.buffer=q.au; s.loop=true; s.loopStart=.12; s.loopEnd=.12+L; g.gain.value=0; s.connect(g); if(c.createStereoPanner){ const p=c.createStereoPanner(); p.pan.value=pan; g.connect(p); p.connect(this.amb); } else g.connect(this.amb); s.start(0,.12+des*L); return g; }; this.lz={m:[lz('murmullo',-.75,0),lz('murmullo',.75,.47)],a:[lz('aliento',-.7,.1),lz('aliento',.7,.6)],c:[lz('canto',0,0)]}; }
  /** suena un clip. v volumen, x/z lugar en la cancha (sin lugar: en todo el estadio) */
  toca(k,v=1,x,z,o={}){ const c=this.ctx; if(!c||c.state!=='running'||this.aj.mudo||v<.012||this.n>22) return; const nom=VAR[k]?k+Math.floor(this.R()*VAR[k]):k, q=this.cl.get(nom); if(!q) return; const t=c.currentTime; if(o.cada){ if(t-(this.ulti[k]||-9)<o.cada) return; this.ulti[k]=t; } const s=c.createBufferSource(), g=c.createGain(); s.buffer=q.au; s.playbackRate.value=(o.vel||1)*(o.fijo?1:.95+this.R()*.1); let pan=0; if(x!==undefined){ const dx=x-this.oye.x,dz=(z||0)-this.oye.z,d=Math.hypot(dx,dz,this.oye.d); v*=lim(1.25/(1+d/26),.12,1); pan=lim(dx/34,-.8,.8); } g.gain.value=v; s.connect(g); let f=g; if(c.createStereoPanner&&pan){ const p=c.createStereoPanner(); p.pan.value=pan; g.connect(p); f=p; } f.connect(o.amb?this.amb:this.fx); this.n++; s.onended=()=>{ this.n--; }; s.start(t+(o.en||0),q.ini,q.dur+.05); }
  grito(tipo,j,v=.55){ const L=GRITOS[tipo], b=L[Math.floor(this.R()*L.length)], k='g_'+b+'_'+[1,3,7,8,9][(j.i*3+j.num)%5]; this.toca(k,v,j.x,j.z,{cada:.7}); }
  /** baja un poco a la hinchada mientras habla el relator */
  agacha(s){ if(!this.ctx) return; const t=this.ctx.currentTime,g=this.baja.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.62,t,.08); g.setTargetAtTime(1,t+s,.35); }
  partido(M,cfg){ this.calor=.15; this.canto=0; this.cantoT=9; this.demo=cfg.modo==='demo'; this.solo=cfg.modo==='entreno'; this.local=cfg.clubs?cfg.clubs[0]:''; this.visita=cfg.clubs?cfg.clubs[1]:''; }
  hincha(eq,v=.9){ this.toca('club_'+(eq?this.visita:this.local),v*(eq?.6:1),undefined,0,{amb:true,fijo:true,cada:3}); }
  /** cada cuadro: la tensión sigue a la pelota y mueve a la tribuna */
  paso(dt,M,cam){ if(!this.lz||!M) return; const c=this.ctx,t=c.currentTime; if(cam){ this.oye.x=cam.foco.x;this.oye.z=cam.foco.z;this.oye.d=lim(cam.pos.distanceTo(cam.foco)*.8,4,44); } const b=M.balon.p, juega=M.fase==='juego', cerca=juega?lim((Math.abs(b[0])-M.c.L*.2)/(M.c.L*.3),0,1):0; const meta=M.fase==='gol'?1:juega?.16+cerca*.5+(M.tiroVivo?.3:0):.2; this.calor=mez(this.calor,meta,1-Math.exp(-dt*(meta>this.calor?1.4:.45)));
    this.tA=(this.tA||0)-dt; if(this.tA>0) return; this.tA=.12; const h=this.calor, e=this.solo?.25:this.demo?.5:1, pon=(g,v)=>g.gain.setTargetAtTime(v*e,t,.25); for(const g of this.lz.m) pon(g,.34+.2*h); for(const g of this.lz.a) pon(g,Math.max(0,h-.22)*.75);
    this.cantoT-=.12; if(this.cantoT<0){ this.canto=this.canto?0:1; this.cantoT=this.canto?9+this.R()*9:14+this.R()*20; if(!this.canto&&juega&&this.R()<.5&&!this.solo&&!this.demo) this.hincha(this.R()<.72?0:1,.6); } pon(this.lz.c[0],this.canto&&!this.solo&&(juega||M.fase==='parada')?.30*(1-h*.5):0);
    const j=this.sigo; if(j&&j.modo==='libre'&&j.vel>1.2&&this.oye.d<14){ const p=Math.floor(((j.fase||0)%1)*2); if(p!==this.pie){ this.pie=p; this.toca('paso',.10+j.vel*.018,j.x,j.z); } } }
  suceso(e,M,demo){ if(!this.ctx||!this.cl.size) return; const j=e.j>=0?M.jugs[e.j]:null, casa=j&&j.eq===0, k=demo?.45:1, T=(n,v,o={})=>this.toca(n,v*k,e.x!==undefined?e.x:j?j.x:undefined,e.z!==undefined?e.z:j?j.z:0,o), H=(n,v,o={})=>this.toca(n,v*k,undefined,0,{amb:true,...o}), R=this.R;
    switch(e.t){
      case 'golpe': e.f>10?T('patada',lim(.35+e.f/30,.3,1.1),{cada:.05,vel:lim(1.12-e.f/160,.9,1.1)}):T('toque',lim(.2+e.f/18,.2,.75),{cada:.05}); break; case 'toquecito': T('toque',.26,{cada:.12}); break;
      case 'bote': if(e.que==='piso') T('bote',lim(e.f/11,.08,.8),{cada:.07}); else if(e.que==='red') T('red',lim(e.f/9,.35,1),{cada:.4}); else T('valla',lim(e.f/12,.2,1),{cada:.15}); break;
      case 'palo': T('palo',1.1,{fijo:true}); H('uh',.95,{cada:1.5,en:.08}); this.calor=1; break;
      case 'tiro': if(e.f>.5) this.calor=Math.max(this.calor,.75); break;
      case 'atajada': T('guantes',e.tiro?1:.55); if(e.tiro&&(e.f>.4||e.est>.8)){ H(casa?'aplauso':'uh',casa?.75:.8,{cada:1.5,en:.15}); if(j&&R()<.4) this.grito('bien',j,.4); } break;
      case 'afuera': if(e.cerca) H('uh',.95,{cada:1.5}); break; case 'bloqueo': T('choque',.7); break;
      case 'barre': T('barrida',.75); break; case 'desliza': T('barrida',.5,{vel:.9}); break; case 'barrida': T('choque',.5); break;
      case 'caida': T('caida',lim(.45+(e.f||0)*.5,.4,1)); if(j&&R()<.45&&e.por!=='tumba') this.grito('dolor',j,.5); break; case 'tropieza': T('caida',.6); break;
      case 'choque': T('choque',lim(e.f/11,.2,.75),{cada:.2}); break; case 'cara': T('choque',1); H('uh',.7,{cada:1.5}); if(j) this.grito('dolor',j,.7); break;
      case 'pide': if(j) this.grito('pide',j,.6); break; case 'regate': if(e.cae||casa&&R()<.55) H('ole',.85,{cada:2}); break;
      case 'inicio': case 'segundo': H('silbato_largo',.8,{fijo:true}); if(!demo) this.toca('club_'+this.local,.8,undefined,0,{amb:true,fijo:true,en:1.6}); break; case 'medio': case 'fin': case 'alargue': case 'aPenales': this.toca('silbato_fin',.8*k,undefined,0,{fijo:true}); if(e.t==='fin'&&e.gana>=0){ H('gol',.8,{en:.9,fijo:true}); H('aplauso',.8,{en:3.5}); } break;
      case 'falta': this.toca(e.pen?'silbato_largo':'silbato',.8*k,undefined,0,{fijo:true}); if(j&&!casa) H('silbidos',.75,{en:.25,cada:3}); else if(e.pen) H('uh',.8,{en:.2}); break; case 'armado': if(e.tipo==='penal'||e.tipo==='libre') this.toca('silbato',.6*k,undefined,0,{fijo:true,en:.5}); break;
      case 'corner': H('aplauso',.4,{cada:3}); if(!demo&&R()<.7) this.toca('club_'+(e.eq?this.visita:this.local),e.eq?.45:.7,undefined,0,{amb:true,fijo:true,en:.6,cada:3}); break;
      case 'gol': case 'golE':{ const v=e.t==='golE'?.6:e.eq===0?1.15:.62; H('gol',v,{fijo:true}); H('gol',v*.6,{fijo:true,en:.13,vel:.93}); if(e.eq===0||e.t==='golE') H('aplauso',.7,{en:3}); this.calor=1; if(!demo&&e.t==='gol'){ this.toca('silbato',.55,undefined,0,{fijo:true,en:1.1}); this.toca('club_'+(e.eq?this.visita:this.local),e.eq?.6:.95,undefined,0,{amb:true,fijo:true,en:5.2}); } break; }
      case 'tandaRes': if(e.ok) H('gol',e.eq===0?.95:.5,{fijo:true}); else { H('uh',.95); if(e.eq===1) H('aplauso',.7,{en:.7}); } break;
      case 'celebra': if(j&&R()<.35) this.grito('bien',j,.35); break; } }
  oculta(si){ if(!this.ctx) return; if(si) this.ctx.suspend&&this.ctx.suspend().catch(()=>{}); else this.ctx.resume&&this.ctx.resume().catch(()=>{}); }
}
