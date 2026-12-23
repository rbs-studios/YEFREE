// ═══════════════════════════════════════════════════════════════════════
//  RIVALS: CAOS TOTAL — el robot de YEFREE como personaje jugable
//  Carga robot.glb una vez, une sus 49 piezas por extremidad y material
//  y crea robots con articulaciones. Cada robot es UNA sola malla: las seis
//  articulaciones mueven sus vértices como huesos.
// ═══════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hornear, fundir, materialVertices } from './arena-lote.js?v=2026.12.23-a';

// misma clasificación de piezas que usa el Mundo 3D
const WHITE = new Set([0, 6, 3, 2, 1, 8, 4, 14, 30, 27, 19, 24, 25, 34, 12, 13, 40]), VISOR = new Set([18, 16]), EYES = new Set([42, 44]), GOLD = new Set([5, 7, 47, 48]), ANT = new Set([41, 43]);
export const PIV = { armL: [-0.22, 0.56, 0], armR: [0.22, 0.56, 0], legL: [-0.09, 0.36, 0], legR: [0.09, 0.36, 0], head: [0, 0.56, 0], torso: [0, 0, 0] };
let TPL = null;
const MAT = {
  white: new THREE.MeshStandardMaterial({ color: 0xeef1f6, roughness: 0.36, metalness: 0.05 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x2a2d38, roughness: 0.42, metalness: 0.4 }),
  visor: new THREE.MeshStandardMaterial({ color: 0x07080d, roughness: 0.05, metalness: 0.5 }),
  ant: new THREE.MeshStandardMaterial({ color: 0x3d4150, roughness: 0.4, metalness: 0.5 })
};
const ACC = new Map(), EYE = new Map();
function accent(c) { if (!ACC.has(c)) ACC.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.55 })); return ACC.get(c); }
function eyeMat(c) { if (!EYE.has(c)) EYE.set(c, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2.4, roughness: 0.3 })); return EYE.get(c); }

export function robotListo() { return !!TPL; }
// une las piezas del GLB por extremidad y material
function preparar(gltf) {
  gltf.scene.updateMatrixWorld(true);
  const buckets = {}; // grupo|tipo → geometrías
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const idx = parseInt((o.name.match(/(\d+)$/) || (o.parent && o.parent.name.match(/(\d+)$/)) || [0, -1])[1]);
    o.geometry.computeBoundingBox(); const c = o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
    let grp = 'torso';
    if (Math.abs(c.x) > 0.19 && c.y < 0.66) grp = c.x < 0 ? 'armL' : 'armR'; else if (c.y < 0.37 && Math.abs(c.x) > 0.03) grp = c.x < 0 ? 'legL' : 'legR'; else if (c.y >= 0.6) grp = 'head';
    const kind = EYES.has(idx) ? 'eye' : GOLD.has(idx) ? 'acc' : VISOR.has(idx) ? 'visor' : ANT.has(idx) ? 'ant' : WHITE.has(idx) ? 'white' : 'dark';
    // el GLB trae atributos intercalados: se copian a búferes simples (solo posición y normal) para poder fusionarlos
    const src = o.geometry, g = new THREE.BufferGeometry(), flat = at => { const out = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { out[i * 3] = at.getX(i); out[i * 3 + 1] = at.getY(i); out[i * 3 + 2] = at.getZ(i); } return new THREE.BufferAttribute(out, 3); };
    g.setAttribute('position', flat(src.attributes.position)); if (src.attributes.normal) g.setAttribute('normal', flat(src.attributes.normal)); if (src.index) g.setIndex(new THREE.BufferAttribute(new Uint32Array(src.index.array), 1));
    g.applyMatrix4(o.matrixWorld); const pv = PIV[grp]; g.translate(-pv[0], -pv[1], -pv[2]);
    if (!g.attributes.normal) g.computeVertexNormals();
    (buckets[grp + '|' + kind] = buckets[grp + '|' + kind] || []).push(g);
  });
  const groups = {};
  for (const key in buckets) {
    const [grp, kind] = key.split('|'), list = buckets[key], allIdx = list.every(g => g.index);
    const geo = mergeGeometries(allIdx ? list : list.map(g => g.index ? g.toNonIndexed() : g), false); list.forEach(g => g.dispose());
    (groups[grp] = groups[grp] || []).push({ kind, geo });
  }
  // centro de la mano (para empuñar armas y para el brazo en primera persona)
  const hand = side => { const v = new THREE.Vector3(); let n = 0, minY = Infinity; for (const p of groups[side] || []) { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i++) minY = Math.min(minY, a.getY(i)); } for (const p of groups[side] || []) { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i += 3) if (a.getY(i) < minY + 0.11) { v.x += a.getX(i); v.y += a.getY(i); v.z += a.getZ(i); n++; } } return n ? v.multiplyScalar(1 / n) : new THREE.Vector3(0, -0.42, 0.08); };
  const r = { cuerpo: cuerpoEntero(groups), handL: hand('armL'), handR: hand('armR') };
  r.groups = { armL: groups.armL, armR: groups.armR }; // sueltos solo hacen falta los brazos de la primera persona
  return r;
}
const cargar = url => new Promise(res => new GLTFLoader().load(url, g => { try { res(preparar(g)); } catch (e) { console.warn('No pude preparar ' + url, e); res(null); } }, undefined, e => { console.warn('No pude cargar ' + url, e); res(null); }));
// primero la versión liviana (~20 mil triángulos, carga rápido y se usa de lejos);
// después, en segundo plano, la completa (90 mil) para los robots que están cerca
export function cargarRobot(url, urlLite) {
  if (!urlLite) return cargar(url).then(t => { if (t) TPL = { lite: t, full: t, handL: t.handL, handR: t.handR }; return !!t; });
  return cargar(urlLite).then(lite => {
    if (lite) TPL = { lite, full: null, handL: lite.handL, handR: lite.handR };
    const fullP = cargar(url).then(full => { if (full) { if (!TPL) TPL = { lite: full, full, handL: full.handL, handR: full.handR }; else TPL.full = full; } return !!full; });
    return lite ? true : fullP;
  });
}
function meshesFor(grp, acc, eye, set) {
  const g = new THREE.Group();
  for (const p of (set.groups[grp] || [])) { const m = new THREE.Mesh(p.geo, p.kind === 'acc' ? accent(acc) : p.kind === 'eye' ? eyeMat(eye) : MAT[p.kind]); m.castShadow = true; m.receiveShadow = true; m.userData.kind = p.kind; g.add(m); }
  return g;
}
const JOINTS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];
// funde las seis partes en una geometría; aTinte marca lo que toma el color del jugador (1) o de los ojos (2)
function cuerpoEntero(groups) {
  const geos = [];
  JOINTS.forEach((j, hueso) => {
    for (const p of groups[j] || []) {
      const mat = p.kind === 'acc' ? accent(0xffffff) : p.kind === 'eye' ? eyeMat(0xffffff) : MAT[p.kind];
      const g = hornear(p.geo, mat, new THREE.Matrix4().makeTranslation(...PIV[j])), n = g.attributes.position.count;
      const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = hueso; sw[i * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
      g.setAttribute('aTinte', new THREE.BufferAttribute(new Float32Array(n).fill(p.kind === 'acc' ? 1 : p.kind === 'eye' ? 2 : 0), 1));
      geos.push(g);
    }
  });
  return fundir(geos);
}
const PIEL = new Map();
function piel(acc, eye) {
  const k = acc + '|' + eye;
  if (!PIEL.has(k)) PIEL.set(k, materialVertices(null, {
    uniforms: { uAcc: { value: new THREE.Color(acc) }, uEye: { value: new THREE.Color(eye) } },
    cabecera: 'attribute float aTinte; uniform vec3 uAcc, uEye;\n',
    codigo: ' if (aTinte > 1.5) { vColor *= uEye; vEm *= uEye; } else if (aTinte > 0.5) vColor *= uAcc;\n'
  }));
  return PIEL.get(k);
}
// caja de visibilidad holgada: cubre los brazos estirados y el evento de cabezones (cabeza ×3)
const ESFERA = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.9);
// robot completo (mira hacia +z, mide 1 unidad): devuelve sus articulaciones y setLod(0 cerca | 1 lejos)
export function crearRobot(acc, eye) {
  const root = new THREE.Group(), J = {}, cur = { acc, eye };
  for (const k of JOINTS) { const piv = new THREE.Bone(); piv.position.fromArray(PIV[k]); root.add(piv); J[k] = piv; }
  const esq = new THREE.Skeleton(JOINTS.map(k => J[k]), JOINTS.map(k => new THREE.Matrix4().makeTranslation(-PIV[k][0], -PIV[k][1], -PIV[k][2])));
  const malla = new THREE.SkinnedMesh(TPL.lite.cuerpo, piel(acc, eye)); malla.bind(esq, new THREE.Matrix4()); malla.boundingSphere = ESFERA; malla.castShadow = malla.receiveShadow = true; root.add(malla);
  malla.onBeforeRender = () => esq.update(); // al salir de la zona con sombras, three.js dejaría el esqueleto un cuadro atrasado
  let lod = 1; const pintar = () => { malla.material = piel(cur.acc, cur.eye); };
  return {
    root, J,
    setLod(l) { if (!TPL.full) l = 1; if (l === lod) return; lod = l; malla.geometry = (l === 0 ? TPL.full : TPL.lite).cuerpo; },
    get lod() { return lod; },
    setAccent(c) { cur.acc = c; pintar(); },
    setEye(c) { cur.eye = c; pintar(); },
    dispose() { esq.dispose(); }
  };
}
// sólo un brazo (para verlo en primera persona); devuelve { group, hand } en unidades del robot
export function brazoRobot(side, acc) { const g = meshesFor(side, acc, 0xffb82e, TPL.full || TPL.lite); g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); return { group: g, hand: (side === 'armL' ? TPL.handL : TPL.handR).clone() }; }
