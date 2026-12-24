/* Golazo · cuerpos visibles de los jugadores: malla, piel, uniforme, pelo y materiales.
   Mallas y pieles: MakeHuman (CC0). */
import * as THREE from 'three';
import { NP, CLIP, descomprime, cabecera, TIPO, leerAnim, Esqueleto, huesos, HP, HQ } from './golazo-anim.js';
const matCabeza=(o,E,esc)=>{ const x=HQ[16],y=HQ[17],z=HQ[18],w=HQ[19]; return o.compose(new THREE.Vector3(HP[12],HP[13],HP[14]),new THREE.Quaternion(x,y,z,w),new THREE.Vector3(esc,esc,esc)); };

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
let faltan=0, avisan=[]; const llego=()=>{ if(--faltan<=0){ avisan.forEach(f=>f()); avisan=[]; } };
/** espera pieles, caras y peinados antes de mostrar la cancha; con tope, por si la conexión es mala */
export const texturasListas=(ms=6000)=>faltan>0?new Promise(ok=>{ avisan.push(ok); setTimeout(ok,ms); }):Promise.resolve();
export function textura(u,srgb=true){ if(TX[u]) return TX[u]; faltan++; const t=TL.load(u,()=>{ llego(); if(CAL.tex<1024&&t.image.width>CAL.tex){ const c=document.createElement('canvas'); c.width=c.height=CAL.tex; c.getContext('2d').drawImage(t.image,0,0,CAL.tex,CAL.tex); t.image=c; t.needsUpdate=true; } },undefined,llego); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=CAL.aniso; return TX[u]=t; }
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
  // cuello (los puños los pinta el sombreador, siguiendo el borde de la manga)
  x.fillStyle=k.c3||k.c2; x.lineWidth=13; x.strokeStyle=k.c3||k.c2; x.beginPath(); x.ellipse(214,8,50,72,0,0,Math.PI); x.stroke(); zona(552,0,112,40,()=>{ x.beginPath(); x.ellipse(608,6,52,28,0,0,Math.PI); x.stroke(); });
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
  const g=k.guante||'#7dff4a'; x.fillStyle=g; x.fillRect(0,774,304,250); zona(0,776,304,248,()=>{ x.fillStyle='#f4f6fb'; x.beginPath(); x.ellipse(205,830,90,70,.4,0,7); x.fill(); }); x.fillStyle=osc(g,.45); x.fillRect(368,974,60,50);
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
// luz suave desde la cámara para los planos cercanos: así la cara del goleador no queda a oscuras (cuesta menos que otra lámpara)
export const luzRelleno={value:0};
const RELL='reflectedLight.directDiffuse+=diffuseColor.rgb*uRell*vec3(1.,.97,.93)*(.2+.8*saturate(dot(normal,normalize(normalize(vViewPosition)+vec3(.30,.42,0.)))));';
const comunVS='attribute vec4 extra;varying vec2 vEx;varying float vParte,vPuno;uniform vec3 uViento;uniform float uT;\n', comunFS='varying vec2 vEx;varying float vParte,vPuno;uniform vec4 uPuno;\n';
export function matPiel(tex){
  const m=new THREE.MeshStandardMaterial({map:tex,normalMap:textura('golazo/piel-normal.jpg',false),normalScale:new THREE.Vector2(.26,.26),roughness:.6,metalness:0,envMapIntensity:.8});
  m.onBeforeCompile=s=>{ s.vertexShader='attribute vec4 extra;varying float vAo;varying float vOjo;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvAo=extra.x;vOjo=step(.05,extra.z)*step(extra.z,.12);').replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed-=normalize(objectNormal)*extra.y*.009;'); // la piel tapada se mete bajo la ropa
    s.fragmentShader='varying float vAo;varying float vOjo;uniform float uSudor,uRell;\n'+s.fragmentShader.replace('#include <lights_physical_pars_fragment>',luzPiel)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor-uSudor*.20,.08,vOjo);')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=vAo*vAo;reflectedLight.directDiffuse*=mix(vec3(1.),mix(vec3(.80,.62,.55),vec3(.85),vOjo),1.-vAo);'+RELL.replace('uRell*','uRell*(.35+.65*vAo)*')); s.uniforms.uSudor=m.userData.sudor; s.uniforms.uRell=luzRelleno; };
  m.userData.sudor={value:0}; m.customProgramCacheKey=()=>'piel'; return m; }
export function matTela(tex,dorsal,o={}){
  const m=new THREE.MeshStandardMaterial({map:tex||blanco(),normalMap:textura('golazo/kit-normal.jpg',false),normalScale:new THREE.Vector2(1.1,1.1),roughness:.80,metalness:0,side:THREE.DoubleSide,envMapIntensity:.7}); if(o.color) m.color.set(o.color);
  const u=m.userData.u={uDorsal:{value:dorsal},uBarro:{value:0},uTela:{value:tela()},uViento:{value:new THREE.Vector3()},uT:relojTela,uRell:luzRelleno,uSem:{value:Math.random()*9},uPuno:{value:new THREE.Vector4(0,0,0,0)}}; if(o.puno){ const c=new THREE.Color(o.puno); u.uPuno.value.set(c.r,c.g,c.b,1); }
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.vertexShader=comunVS+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvEx=extra.xy;vParte=extra.z*255./20.;vPuno=extra.w*step(5.5,vParte)*step(vParte,6.5);')
      .replace('#include <skinning_vertex>','#include <skinning_vertex>\n{ vec3 nn=normalize(objectNormal); bool tela=vParte>5.5; float su=tela?extra.y*extra.y:0., mete=tela?(vParte>6.5&&vParte<7.5?extra.w*.010:0.):extra.y*.008; float o1=sin(uT*13.+position.y*26.+position.x*17.), o2=sin(uT*21.+position.x*31.-position.z*23.); vec3 dv=uViento*su*(.75+.25*o1)+vec3(o2,0.,o1)*su*length(uViento)*.16; dv-=nn*min(dot(dv,nn),0.)*.94; transformed+=dv-nn*mete; }'); // el viento infla la tela hacia afuera, nunca la mete en el cuerpo
    s.fragmentShader=comunFS+'uniform sampler2D uDorsal,uTela;uniform float uBarro,uSem,uRell;float gR(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gR(i),gR(i+vec2(1,0)),f.x),mix(gR(i+vec2(0,1)),gR(i+vec2(1,1)),f.x),f.y);}\n'
      +s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      { vec2 a=vec2(vMapUv.x,1.-vMapUv.y)*1024.; vec4 d=vec4(0.);
        if(vParte<6.5&&vParte>5.5){ if(a.x>427.){ vec2 q=(a-vec2(518.,118.))/vec2(180.,200.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,1.-q.y)); }
          else { vec2 q=(a-vec2(122.,176.))/vec2(58.,58.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,(1.-q.y)*.8)); } }
        else if(vParte>6.5&&vParte<7.5){ vec2 q=(a-vec2(534.,664.))/vec2(66.,66.); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) d=texture2D(uDorsal,vec2(q.x,(1.-q.y)*.8)); }
        if(uPuno.w>.5&&vPuno>.2){ float aw=fwidth(vPuno)*.8+.004; diffuseColor.rgb=mix(diffuseColor.rgb,uPuno.rgb*.92,smoothstep(.66-aw,.66+aw,vPuno)); }
        diffuseColor.rgb=mix(diffuseColor.rgb,d.rgb/max(d.a,.001)*.94,d.a);
        float te=vParte<7.5&&vParte>5.5?texture2D(uTela,vMapUv*46.).r:.76; diffuseColor.rgb*=.86+te*.19;
        if(uBarro>0.){ vec2 h=a*vec2(1.,.55); float g=gN(a*.55+uSem)*.5+gN(a*1.3)*.5, n=gN(h*.017+uSem*7.)*.50+gN(h*.052+uSem*3.)*.30+gN(h*.17+uSem)*.20, z=vParte>6.5?.07:0.; float b=smoothstep(.73-uBarro*.34-z,.98-uBarro*.30-z,n+(g-.5)*.16)*(.62+.38*g); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.42,.24)+mix(vec3(.050,.034,.014),vec3(.022,.040,.010),smoothstep(.35,.7,gN(a*.03+uSem))),b*.80); }
        if(!gl_FrontFacing) diffuseColor.rgb*=.42; }`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vParte>8.5?.42:roughnessFactor;')
      .replace('#include <aomap_fragment>','{ float ao=vEx.x; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directDiffuse*=mix(1.,.72,1.-ao); float bo=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); reflectedLight.indirectDiffuse+=diffuseColor.rgb*bo*.12*(vParte<8.5?1.:0.); '+RELL.replace('uRell*','uRell*(.45+.55*ao)*')+' }'); };
  m.customProgramCacheKey=()=>'tela'; return m; }
export function matPelo(id,color){ const e=CUERPO.pelo[id]; const m=new THREE.MeshStandardMaterial({map:textura('golazo/pelo-'+id+'.webp'),color,roughness:.72,metalness:0,envMapIntensity:.55,side:e.alfa?THREE.DoubleSide:THREE.FrontSide,alphaTest:e.alfa?.42:0});
  if(e.alfa) m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{ s.uniforms.uRell=luzRelleno; s.fragmentShader='uniform float uRell;\n'+s.fragmentShader.replace('#include <aomap_fragment>',RELL); if(e.alfa) s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>','diffuseColor.a=smoothstep(.30,.30+max(fwidth(diffuseColor.a),.08)*1.6,diffuseColor.a); if(diffuseColor.a<.02) discard;'); };
  m.customProgramCacheKey=()=>e.alfa?'pelo':'pelo2'; return m; }

// ───────── esqueleto de three sin objetos por hueso ─────────
export class PielGPU extends THREE.Skeleton{ constructor(n){ const b=[],inv=[]; for(let i=0;i<n;i++){ b.push(new THREE.Bone()); inv.push(new THREE.Matrix4()); } super(b,inv); } update(){ if(this.boneTexture) this.boneTexture.needsUpdate=true; } }

/** Cuerpo visible de un jugador. aspecto: {var,piel,pelo,colorPelo,esc} */
export class Cuerpo{
  constructor(asp,equipo){
    this.asp=asp; this.E=CUERPO.esq[asp.var]; this.esc=asp.esc||1; this.P=new Float32Array(NP*3); this.R=new Float32Array(NP*4); for(let i=0;i<NP;i++) this.R[i*4+3]=1; this.mano=[0,0]; this.piso=0;
    this.piel=new PielGPU(27); this.grupo=new THREE.Group(); this.grupo.matrixAutoUpdate=false; const a=CUERPO.geo[asp.var], g=this.geo=new THREE.BufferGeometry(); for(const k in a) if(k!=='idx') g.setAttribute(k,a[k]); g.setIndex(a.idx);
    this.mPiel=matPiel(textura('golazo/piel-'+asp.piel+'.jpg')); this.dorsal=pintarDorsal(equipo.num??'',equipo.nombre,equipo.tinta||'#fff',equipo.borde||'rgba(0,0,0,.0)'); this.mTela=matTela(equipo.tex,this.dorsal,{puno:equipo.puno}); this.arquero=!!equipo.arquero;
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
