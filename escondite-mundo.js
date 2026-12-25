/* Escondite Caótico · mundo físico sin gráficos: choques, disparos, línea de vista y caminos para los bots. */
import { OBJ } from './escondite-objetos.js';
import { azar } from './escondite-mapas.js';

export const lim=(v,a,b)=>v<a?a:v>b?b:v, angDif=(a,b)=>{ let d=(b-a)%(Math.PI*2); if(d>Math.PI) d-=Math.PI*2; if(d<-Math.PI) d+=Math.PI*2; return d; };
const CEL=2, PASO_ALTO=.3, NAV=.5;
/** caja orientada: rayo contra un objeto con giro g. Devuelve la distancia o -1 */
export function rayoObjeto(o,d,p,esc,max){ const q=OBJ[p.k], c=Math.cos(p.g), s=Math.sin(p.g), rx=o[0]-p.x, rz=o[2]-p.z; const lo=[rx*c-rz*s,o[1]-p.y,rx*s+rz*c], ld=[d[0]*c-d[2]*s,d[1],d[0]*s+d[2]*c]; return rayoCaja(lo,ld,[(q.cx-q.w/2)*esc,0,(q.cz-q.d/2)*esc],[(q.cx+q.w/2)*esc,q.h*esc,(q.cz+q.d/2)*esc],max); }
export function rayoCaja(o,d,a,b,max){ let t0=0,t1=max; for(let k=0;k<3;k++){ if(Math.abs(d[k])<1e-9){ if(o[k]<a[k]||o[k]>b[k]) return -1; continue; } let u=(a[k]-o[k])/d[k],v=(b[k]-o[k])/d[k]; if(u>v){ const w=u;u=v;v=w; } if(u>t0) t0=u; if(v<t1) t1=v; if(t0>t1) return -1; } return t0; }

export class Mundo{
  constructor(m){ this.m=m; this.cajas=[]; this.reja=new Map(); this.marca=0;
    for(const w of m.muros) this.mete({x0:w.x0,x1:w.x1,z0:w.z0,z1:w.z1,y0:w.y0,y1:w.y1,muro:true,tapa:w.y1>1.5,i:-1});
    m.props.forEach((p,i)=>{ const o=OBJ[p.k], c=Math.abs(Math.cos(p.g)), s=Math.abs(Math.sin(p.g)), hx=(o.w*c+o.d*s)/2, hz=(o.w*s+o.d*c)/2, dx=o.cx*Math.cos(p.g)+o.cz*Math.sin(p.g), dz=-o.cx*Math.sin(p.g)+o.cz*Math.cos(p.g); p.radio=Math.max(hx,hz);
      // la caja que estorba al caminar es algo menor que la que se ve: así se pasa rozando sin trabarse
      const f=o.id==='arbol-navidad'?.5:o.f==='arbol'?.42:o.id==='muneco-nieve'?.62:o.f==='farol'?.6:.9; this.mete({x0:p.x+dx-hx*f,x1:p.x+dx+hx*f,z0:p.z+dz-hz*f,z1:p.z+dz+hz*f,y0:p.y,y1:p.y+o.h,muro:false,tapa:o.h>1.5&&!['farol','lampara','globos','arbol'].includes(o.f),i,blando:o.chico||p.y>.01&&o.w<.6}); }); }
  mete(b){ b.v=0; this.cajas.push(b); for(let x=Math.floor((b.x0-1)/CEL);x<=Math.floor((b.x1+1)/CEL);x++) for(let z=Math.floor((b.z0-1)/CEL);z<=Math.floor((b.z1+1)/CEL);z++){ const k=x*1000+z; let L=this.reja.get(k); if(!L) this.reja.set(k,L=[]); L.push(b); } }
  cerca(x,z){ return this.reja.get(Math.floor(x/CEL)*1000+Math.floor(z/CEL))||[]; }
  toca(b,x,y,z,r,h){ return !b.blando&&x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&y+PASO_ALTO<b.y1&&y+h>b.y0; }
  /** mueve un cuerpo {x,y,z,vx,vy,vz,suelo}. Si ya estaba metido en algo, puede salir pero no entrar más */
  mueve(j,dt,r,h,grav=17){ const L=this.cerca(j.x,j.z), pasos=Math.ceil(Math.hypot(j.vx,j.vz)*dt/.18)||1, q=dt/pasos; for(let n=0;n<pasos;n++){ for(const e of ['x','z']){ const v=e==='x'?j.vx:j.vz; if(!v) continue; const a=j[e], b=a+v*q; let nx=e==='x'?b:j.x,nz=e==='z'?b:j.z, choca=null; for(const c of L){ if(this.toca(c,nx,j.y,nz,r,h)&&!this.toca(c,j.x,j.y,j.z,r,h)){ choca=c; break; } if(this.toca(c,j.x,j.y,j.z,r,h)){ const m=e==='x'?(c.x0+c.x1)/2:(c.z0+c.z1)/2; if(Math.abs(b-m)<Math.abs(a-m)){ choca=c; break; } } } if(choca){ j.choco=true; if(e==='x') j.vx=0; else j.vz=0; } else j[e]=b; } }
    const W=this.m.w/2-.25-r, D=this.m.d/2-.25-r; j.x=lim(j.x,-W,W); j.z=lim(j.z,-D,D);
    let piso=0,techo=99; for(const c of L){ if(c.blando||!(j.x+r*.8>c.x0&&j.x-r*.8<c.x1&&j.z+r*.8>c.z0&&j.z-r*.8<c.z1)) continue; if(c.y1<=j.y+PASO_ALTO) piso=Math.max(piso,c.y1); else if(c.y0>=j.y+h-.05) techo=Math.min(techo,c.y0); }
    j.vy-=grav*dt; let y=j.y+j.vy*dt; if(y+h>techo&&j.vy>0){ y=techo-h; j.vy=0; } if(y<=piso){ y=piso; j.vy=0; j.suelo=true; } else if(j.suelo&&j.vy<=0&&j.y-piso<PASO_ALTO){ y=piso; j.vy=0; } else j.suelo=y<=piso+.001; j.y=y; }
  /** primer choque de un rayo con muros, piso y objetos del mapa */
  rayo(o,d,max,sinObjetos){ let t=max,que='nada',i=-1; if(d[1]<0){ const u=-o[1]/d[1]; if(u<t){ t=u; que='piso'; } } for(const w of this.m.muros){ const u=rayoCaja(o,d,[w.x0,w.y0,w.z0],[w.x1,w.y1,w.z1],t); if(u>=0&&u<t){ t=u; que='muro'; } } if(!sinObjetos) this.m.props.forEach((p,k)=>{ const ex=p.x-o[0],ez=p.z-o[2],u0=ex*d[0]+ez*d[2]; if(u0<-3||u0>t+3||ex*ex+ez*ez-u0*u0>(p.radio+.3)**2*1.6+(1-d[0]*d[0]-d[2]*d[2])*900) return; const u=rayoObjeto(o,d,p,1,t); if(u>=0&&u<t){ t=u; que='objeto'; i=k; } }); return {t,que,i,p:[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t]}; }
  /** cuánto puede alejarse la cámara sin meterse en un muro, un mueble alto o el techo */
  camara(o,d,max){ let t=max; for(const c of this.cajas){ if(!c.tapa||o[0]>c.x0&&o[0]<c.x1&&o[2]>c.z0&&o[2]<c.z1) continue; const u=rayoCaja(o,d,[c.x0-.12,c.y0,c.z0-.12],[c.x1+.12,c.y1+.1,c.z1+.12],t); if(u>=0&&u<t) t=u; } if(d[1]>0) for(const c of this.m.techos){ const u=(c.y-.2-o[1])/d[1], x=o[0]+d[0]*u,z=o[2]+d[2]*u; if(u>=0&&u<t&&x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1) t=u; } return t; }
  /** ¿se ven dos puntos? Tapan los muros y los objetos altos */
  ve(ax,ay,az,bx,by,bz){ const d=[bx-ax,by-ay,bz-az],l=Math.hypot(...d); if(l<.01) return true; d[0]/=l;d[1]/=l;d[2]/=l; const o=[ax,ay,az]; for(const c of this.cajas){ if(!c.tapa) continue; if(bx>c.x0&&bx<c.x1&&bz>c.z0&&bz<c.z1) continue; const u=rayoCaja(o,d,[c.x0,c.y0,c.z0],[c.x1,c.y1,c.z1],l-.1); if(u>=0) return false; } return true; }

  // ── caminos
  nav(){ if(this.N) return this.N; const nx=Math.round(this.m.w/NAV),nz=Math.round(this.m.d/NAV),L=new Uint8Array(nx*nz); for(let i=0;i<nx;i++) for(let k=0;k<nz;k++){ const x=(i+.5)*NAV-this.m.w/2,z=(k+.5)*NAV-this.m.d/2, W=this.m.w/2-.6,D=this.m.d/2-.6; L[i*nz+k]=Math.abs(x)<W&&Math.abs(z)<D&&!this.cerca(x,z).some(c=>this.toca(c,x,0,z,.31,1.35))?1:0; }
    // solo sirve la zona conectada con los puntos de salida
    const ok=new Uint8Array(nx*nz), cola=[]; this.N={nx,nz,L:ok}; const N={nx,nz,L}; const [sx,sz]=this.m.nacen[0]; const s=this.celda(sx,sz,N); if(s>=0){ cola.push(s); ok[s]=1; } while(cola.length){ const c=cola.pop(),i=Math.floor(c/nz),k=c%nz; for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const u=i+a,v=k+b; if(u<0||v<0||u>=nx||v>=nz) continue; const q=u*nz+v; if(L[q]&&!ok[q]){ ok[q]=1; cola.push(q); } } } return this.N; }
  celda(x,z,N=this.nav()){ const i=Math.floor((x+this.m.w/2)/NAV),k=Math.floor((z+this.m.d/2)/NAV); let m=-1,md=1e9; for(let r=0;r<=5&&m<0;r++) for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++){ if(Math.max(Math.abs(a),Math.abs(b))!==r) continue; const u=i+a,v=k+b; if(u<0||v<0||u>=N.nx||v>=N.nz) continue; const q=u*N.nz+v; if(N.L[q]&&a*a+b*b<md){ md=a*a+b*b; m=q; } } return m; }
  centro(c){ const N=this.nav(); return [(Math.floor(c/N.nz)+.5)*NAV-this.m.w/2,(c%N.nz+.5)*NAV-this.m.d/2]; }
  libre(x,z){ const N=this.nav(),i=Math.floor((x+this.m.w/2)/NAV),k=Math.floor((z+this.m.d/2)/NAV); return i>=0&&k>=0&&i<N.nx&&k<N.nz&&!!N.L[i*N.nz+k]; }
  recta(a,b){ const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.22); for(let i=1;i<n;i++){ const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n; if(!this.libre(x,z)) return false; } return true; }
  camino(ax,az,bx,bz){ const N=this.nav(),s=this.celda(ax,az),g=this.celda(bx,bz); if(s<0||g<0) return null; const nz=N.nz, G=new Float32Array(N.nx*nz).fill(1e9),V=new Int32Array(N.nx*nz).fill(-1), gi=Math.floor(g/nz),gk=g%nz, H=c=>{ const a=Math.abs(Math.floor(c/nz)-gi),b=Math.abs(c%nz-gk); return Math.max(a,b)+.41*Math.min(a,b); };
    // montículo binario
    const M=[],F=[]; const mete=(c,f)=>{ let i=M.length; M.push(c);F.push(f); while(i){ const p=i-1>>1; if(F[p]<=f) break; M[i]=M[p];F[i]=F[p]; i=p; } M[i]=c;F[i]=f; }, saca=()=>{ const r=M[0],c=M.pop(),f=F.pop(),n=M.length; if(n){ let i=0; for(;;){ let h=i*2+1; if(h>=n) break; if(h+1<n&&F[h+1]<F[h]) h++; if(F[h]>=f) break; M[i]=M[h];F[i]=F[h]; i=h; } M[i]=c;F[i]=f; } return r; };
    G[s]=0; mete(s,H(s)); let n=0; while(M.length&&n++<9000){ const c=saca(); if(c===g) break; const i=Math.floor(c/nz),k=c%nz; for(let a=-1;a<=1;a++) for(let b=-1;b<=1;b++){ if(!a&&!b) continue; const u=i+a,v=k+b; if(u<0||v<0||u>=N.nx||v>=nz) continue; const q=u*nz+v; if(!N.L[q]||a&&b&&(!N.L[i*nz+v]||!N.L[u*nz+k])) continue; const w=G[c]+(a&&b?1.414:1); if(w<G[q]){ G[q]=w; V[q]=c; mete(q,w+H(q)); } } }
    if(s!==g&&V[g]<0) return null; const P=[]; for(let c=g;c>=0;c=V[c]) P.push(this.centro(c)); P.reverse(); const R=[]; let a=[ax,az],i=0; while(i<P.length){ let k=Math.min(P.length-1,i+14); while(k>i&&!this.recta(a,P[k])) k--; R.push(P[k]); a=P[k]; i=k+1; } return R; }
  punto(r){ const N=this.nav(); for(let t=0;t<200;t++){ const c=Math.floor(r()*N.L.length); if(N.L[c]) return this.centro(c); } return this.m.nacen[0].slice(); }
}
export { azar };
