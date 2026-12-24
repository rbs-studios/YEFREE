/* Golazo · matemática de vectores y cuaterniones sobre arreglos planos (sin crear objetos en cada cuadro) */
export const PI=Math.PI, TAU=Math.PI*2, RAD=Math.PI/180;
export const lim=(v,a,b)=>v<a?a:v>b?b:v, mez=(a,b,t)=>a+(b-a)*t, suave=(a,b,x)=>{ const t=lim((x-a)/(b-a),0,1); return t*t*(3-2*t); };
/** acerca a → b con un ritmo r (por segundo), igual a cualquier cantidad de cuadros por segundo */
export const amort=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
export const angDif=(a,b)=>{ let d=(b-a)%TAU; if(d>PI) d-=TAU; if(d<-PI) d+=TAU; return d; };
export const hip2=(x,z)=>Math.sqrt(x*x+z*z);
/** azar con semilla: la misma jugada se narra y se ve igual en todos los equipos */
export function azar(s){ s|=0; return ()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=(t+Math.imul(t^t>>>7,61|t))^t; return ((t^t>>>14)>>>0)/4294967296; }; }
// ── cuaterniones [x,y,z,w] en arreglos con desplazamiento ──
export function qMul(o,k,a,i,b,j){ const ax=a[i],ay=a[i+1],az=a[i+2],aw=a[i+3],bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];
  o[k]=aw*bx+ax*bw+ay*bz-az*by; o[k+1]=aw*by-ax*bz+ay*bw+az*bx; o[k+2]=aw*bz+ax*by-ay*bx+az*bw; o[k+3]=aw*bw-ax*bx-ay*by-az*bz; }
/** o = conj(a)·b */
export function qMulInv(o,k,a,i,b,j){ const ax=-a[i],ay=-a[i+1],az=-a[i+2],aw=a[i+3],bx=b[j],by=b[j+1],bz=b[j+2],bw=b[j+3];
  o[k]=aw*bx+ax*bw+ay*bz-az*by; o[k+1]=aw*by-ax*bz+ay*bw+az*bx; o[k+2]=aw*bz+ax*by-ay*bx+az*bw; o[k+3]=aw*bw-ax*bx-ay*by-az*bz; }
export function qNorm(q,i){ const x=q[i],y=q[i+1],z=q[i+2],w=q[i+3],l=1/(Math.sqrt(x*x+y*y+z*z+w*w)||1); q[i]=x*l;q[i+1]=y*l;q[i+2]=z*l;q[i+3]=w*l; }
/** mezcla rápida (nlerp) por el camino corto */
export function qMez(o,k,a,i,b,j,t){ let s=a[i]*b[j]+a[i+1]*b[j+1]+a[i+2]*b[j+2]+a[i+3]*b[j+3]<0?-t:t; const u=1-t;
  const x=a[i]*u+b[j]*s,y=a[i+1]*u+b[j+1]*s,z=a[i+2]*u+b[j+2]*s,w=a[i+3]*u+b[j+3]*s,l=1/(Math.sqrt(x*x+y*y+z*z+w*w)||1); o[k]=x*l;o[k+1]=y*l;o[k+2]=z*l;o[k+3]=w*l; }
/** rota el vector (x,y,z) con q[i] y lo deja en o[k] */
export function qRot(o,k,q,i,x,y,z){ const a=q[i],b=q[i+1],c=q[i+2],w=q[i+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x); o[k]=x+w*tx+b*tz-c*ty; o[k+1]=y+w*ty+c*tx-a*tz; o[k+2]=z+w*tz+a*ty-b*tx; }
export function qRotInv(o,k,q,i,x,y,z){ const a=-q[i],b=-q[i+1],c=-q[i+2],w=q[i+3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x); o[k]=x+w*tx+b*tz-c*ty; o[k+1]=y+w*ty+c*tx-a*tz; o[k+2]=z+w*tz+a*ty-b*tx; }
export function qEje(o,k,x,y,z,ang){ const s=Math.sin(ang/2); o[k]=x*s;o[k+1]=y*s;o[k+2]=z*s;o[k+3]=Math.cos(ang/2); }
/** rotación más corta que lleva a→b (unitarios) */
export function qArco(o,k,ax,ay,az,bx,by,bz){ let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,w=1+ax*bx+ay*by+az*bz; if(w<1e-5){ if(Math.abs(ax)>.6){x=-az;y=0;z=ax;}else{x=0;y=az;z=-ay;} w=0; } const l=1/Math.sqrt(x*x+y*y+z*z+w*w); o[k]=x*l;o[k+1]=y*l;o[k+2]=z*l;o[k+3]=w*l; }
/** pasa de rotación a vector (eje·ángulo) */
export function qVec(o,k,q,i){ let x=q[i],y=q[i+1],z=q[i+2],w=q[i+3]; if(w<0){x=-x;y=-y;z=-z;w=-w;} const s=Math.sqrt(x*x+y*y+z*z); if(s<1e-7){o[k]=x*2;o[k+1]=y*2;o[k+2]=z*2;return;} const a=2*Math.atan2(s,w)/s; o[k]=x*a;o[k+1]=y*a;o[k+2]=z*a; }
