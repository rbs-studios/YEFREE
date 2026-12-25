// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — lotes: dibujar lo mismo con muchas menos piezas
//  Cada malla con su material es una llamada de dibujo. Aquí se funden las
//  piezas de un modelo en una sola malla que guarda en cada vértice el color,
//  la rugosidad, el metal y el brillo que antes tenía cada material.
// ═══════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Capa que solo ve la pasada de sombras (ver soloSombras): ahí van las siluetas
// fundidas de los modelos que en pantalla todavía necesitan varias mallas.
const CAPA_SOMBRA = 1;
export function soloSombras(renderer) {
  const sm = renderer.shadowMap, orig = sm.render;
  sm.render = function (luces, escena, camara) { camara.layers.enable(CAPA_SOMBRA); orig.call(sm, luces, escena, camara); camara.layers.disable(CAPA_SOMBRA); };
}

// material PBR que lee sus parámetros de cada vértice: color · aRM (rugosidad, metal) · aEm (luz propia)
export function materialVertices(params, extraVertice) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true }, params));
  m.onBeforeCompile = sh => {
    if (extraVertice) Object.assign(sh.uniforms, extraVertice.uniforms);
    sh.vertexShader = 'attribute vec2 aRM; attribute vec3 aEm; varying vec2 vRM; varying vec3 vEm;\n' + (extraVertice ? extraVertice.cabecera : '') + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vRM = aRM; vEm = aEm;\n' + (extraVertice ? extraVertice.codigo : ''));
    sh.fragmentShader = 'varying vec2 vRM; varying vec3 vEm;\n' + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vEm;');
  };
  m.customProgramCacheKey = () => 'lote' + (extraVertice ? extraVertice.codigo : '');
  return m;
}
export const MAT_LOTE = materialVertices();

const relleno = (n, vals) => { const k = vals.length, a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) a[i] = vals[i % k]; return new THREE.BufferAttribute(a, k); };
// copia la geometría (solo posición y normal) y le escribe el material en los vértices
export function hornear(geo, mat, matriz) {
  let g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position.clone()); if (geo.attributes.normal) g.setAttribute('normal', geo.attributes.normal.clone()); if (geo.index) g.setIndex(geo.index.clone());
  if (mat.flatShading) { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); } else if (!g.attributes.normal) g.computeVertexNormals();
  if (matriz) g.applyMatrix4(matriz);
  const n = g.attributes.position.count, c = mat.color, e = mat.emissive, k = mat.emissiveIntensity;
  g.setAttribute('color', relleno(n, [c.r, c.g, c.b])); g.setAttribute('aRM', relleno(n, [mat.roughness, mat.metalness])); g.setAttribute('aEm', relleno(n, [e.r * k, e.g * k, e.b * k]));
  return g;
}
export function fundir(geos) {
  const juntas = geos.every(g => g.index) ? geos : geos.map(g => g.index ? g.toNonIndexed() : g);
  const r = mergeGeometries(juntas, false); geos.forEach(g => g.dispose()); return r;
}
const fundible = m => m.isMeshStandardMaterial && !m.map && !m.transparent && !m.vertexColors && m.side === THREE.FrontSide;

// Devuelve un grupo que se ve igual que "origen" con las mallas mínimas: una con todo lo que no lleva
// textura, una por cada material con textura o vidrio y, si quedó más de una, una silueta para la sombra.
export function compactar(origen, sombra) {
  const salida = new THREE.Group(), lisas = [], silueta = [], inv = new THREE.Matrix4(), rel = new THREE.Matrix4();
  origen.updateMatrixWorld(true); inv.copy(origen.matrixWorld).invert();
  origen.traverse(o => {
    if (!o.isMesh) return; rel.multiplyMatrices(inv, o.matrixWorld);
    if (fundible(o.material)) lisas.push(hornear(o.geometry, o.material, rel));
    else { const m = new THREE.Mesh(o.geometry, o.material); rel.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = o.receiveShadow; salida.add(m); }
    if (sombra) { const p = new THREE.BufferGeometry(); p.setAttribute('position', o.geometry.attributes.position.clone()); if (o.geometry.index) p.setIndex(o.geometry.index.clone()); p.applyMatrix4(rel); silueta.push(p); }
  });
  if (lisas.length) { const m = new THREE.Mesh(fundir(lisas), MAT_LOTE); m.receiveShadow = true; salida.add(m); }
  if (sombra && salida.children.length === 1) { salida.children[0].castShadow = true; silueta.forEach(g => g.dispose()); }
  else if (sombra && silueta.length) { const m = new THREE.Mesh(fundir(silueta), MAT_LOTE); m.castShadow = true; m.layers.set(CAPA_SOMBRA); salida.add(m); }
  return salida;
}

// Muchas copias de una misma malla en una sola llamada; crece solo si hace falta.
export class Lote {
  constructor(escena, geo, mat, cupo, o) { this.escena = escena; this.o = o || {}; this.n = 0; this.crear(geo, mat, cupo); }
  crear(geo, mat, cupo) {
    const m = new THREE.InstancedMesh(geo, mat, cupo); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0;
    m.castShadow = !!this.o.sombra; m.receiveShadow = !!this.o.recibe; m.renderOrder = this.o.orden || 0; if (this.o.color) m.setColorAt(0, new THREE.Color());
    this.cupo = cupo; this.malla = m; this.escena.add(m);
  }
  vaciar() { this.n = 0; }
  poner(matriz, color) {
    if (this.n >= this.cupo) { const v = this.malla; this.crear(v.geometry, v.material, this.cupo * 2); this.malla.instanceMatrix.array.set(v.instanceMatrix.array); if (v.instanceColor) this.malla.instanceColor.array.set(v.instanceColor.array); this.escena.remove(v); v.dispose(); }
    this.malla.setMatrixAt(this.n, matriz); if (color) this.malla.setColorAt(this.n, color); this.n++;
  }
  listo() { const m = this.malla; m.count = this.n; m.visible = this.n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
