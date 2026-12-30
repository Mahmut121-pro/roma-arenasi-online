// Gladyatör modeli: ikili dosyayı açar, iskeleti ve malzemeleri kurar.
import * as THREE from 'three';
import { qmul, qrot, qnorm, qaxis, add, sub, mul, dot, cross, norm, len, clamp } from './fizik.js';

export const TX = new THREE.TextureLoader();
export function doku(yol, srgb, o = {}) {
  return new Promise((ok, no) => TX.load(yol, t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = o.an || 4; if (o.tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.boyut && t.image.width > o.boyut) { const c = document.createElement('canvas'); c.width = o.boyut; c.height = Math.round(t.image.height * o.boyut / t.image.width); c.getContext('2d').drawImage(t.image, 0, 0, c.width, c.height); t.image = c; } t.needsUpdate = true; ok(t); }, undefined, no));
}
export async function ikili(yol) { const r = await fetch(yol); if (!r.ok) throw new Error(yol + ' ' + r.status); const s = (await r.text()).trim(), b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
export function ac(buf) {
  const n = new DataView(buf).getUint32(0, true), js = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o0 = 4 + n; const geo = {};
  for (const p of js.par) {
    let o = o0 + p.ofs; const q = new Uint16Array(buf, o, p.n * 3), P = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p.lo[k] + q[i * 3 + k] / 65535 * (p.hi[k] - p.lo[k]);
    o += p.n * 6; o += (4 - p.n * 6 % 4) % 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o, p.n * 4), 4, true)); o += p.n * 4; g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, o, p.n * 2), 2, true)); o += p.n * 4;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, o, p.n * 4), 4)); o += p.n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, o, p.n * 4), 4, true)); o += p.n * 4; g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, p.i), 1)); geo[p.ad] = g;
  }
  js.geo = geo; return js;
}
// ortak ışık yamaları: arena gölgesi (güneş görünürlüğü) ve tende yumuşak ışık geçişi
export const ortak = { uGolge: { value: null }, uGB: { value: new THREE.Vector2(1, 1) } };
export function tenMalzeme(ten, N) {
  const m = new THREE.MeshStandardMaterial({ map: ten, normalMap: N, normalScale: new THREE.Vector2(1.15, 1.15), roughness: 1, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec4 tN = texture2D( normalMap, vNormalMapUv ); float roughnessFactor = clamp( tN.b, 0.05, 1. );')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN; mapN.xy = ( tN.xy * 2.0 - 1.0 ) * normalScale; mapN.z = sqrt( max( 0.05, 1.0 - dot( mapN.xy, mapN.xy ) ) ); normal = normalize( tbn * mapN );')
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
      void RE_Direct_Ten( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
        float d = dot( geometryNormal, directLight.direction ); vec3 w = vec3( .34, .12, .05 ); vec3 irr = max( vec3( 0. ), ( d + w ) / ( ( 1. + w ) * ( 1. + w ) ) ) * directLight.color;
        reflectedLight.directSpecular += saturate( d ) * directLight.color * ( BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ) + .35 * BRDF_GGX_K( directLight.direction, geometryViewDir, geometryNormal ) );
        reflectedLight.directDiffuse += irr * BRDF_Lambert( material.diffuseColor );
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Ten`)
      .replace('#include <common>', `#include <common>
      float BRDF_GGX_K( vec3 l, vec3 v, vec3 n ) { vec3 h = normalize( l + v ); float a = .30, nh = saturate( dot( n, h ) ), d = nh * nh * ( a * a - 1. ) + 1.; return .04 * a * a / ( 3.1416 * d * d ) * .25 / max( .2, saturate( dot( n, v ) ) ); }`);
  }; m.customProgramCacheKey = () => 'ten'; return m;
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _1 = new THREE.Vector3(1, 1, 1), _0 = new THREE.Vector3(1e-5, 1e-5, 1e-5);
export class Model {
  constructor(js, tk) {
    this.js = js; this.ad = js.ad; const K = this.K = js.kemik.map(k => k[0]); this.ix = {}; K.forEach((k, i) => this.ix[k] = i); this.par = js.kemik.map(k => k[1] ? this.ix[k[1]] : -1); this.H = js.kemik.map(k => k[2]); this.T = js.kemik.map(k => k[3]);
    this.sira = []; const git = p => K.forEach((k, i) => { if (this.par[i] === p && !['silah', 'kalkan'].includes(k)) { this.sira.push(i); git(i); } }); git(-1);
    this.R = K.map(() => [0, 0, 0, 1]); this.P = this.H.map(h => [...h]); this.boy = js.boy;
    this.bones = K.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); const inv = this.H.map((h, i) => new THREE.Matrix4().makeTranslation(...(K[i] === 'silah' || K[i] === 'kalkan' ? [0, 0, 0] : h.map(x => -x))));
    this.sk = new THREE.Skeleton(this.bones, inv); this.g = new THREE.Group(); this.m = {};
    for (const n in js.geo) { const s = new THREE.SkinnedMesh(js.geo[n], n === 'ten' ? tk.ten : tk.tz); s.bindMode = THREE.DetachedBindMode; s.bind(this.sk, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; this.g.add(s); this.m[n] = s; }
    this.yaz();
  }
  yaz() { const g = this.gizli; this.bones.forEach((b, i) => b.matrixWorld.compose(_p.fromArray(this.P[i]), _q.fromArray(this.R[i]), g && g[this.K[i]] ? _0 : _1)); }
}
const bellek = {}, hazir = {};
export function yukle(ad, kalite = 2, ilerle = () => { }) { return bellek[ad] ||= getir(ad, kalite, ilerle).then(x => (hazir[ad] = x)).catch(e => { delete bellek[ad]; throw e; }); }
async function getir(ad, kalite, ilerle) {
  const b = kalite > 1 ? 2048 : 1024, k = kalite ? 2048 : 1024, j = p => p.then(x => (ilerle(), x));
  const [buf, ten, tN, tz, zN, zO] = await Promise.all([j(ikili(`model/${ad}.bin.txt`)), j(doku(`doku/${ad}_ten.webp`, 1, { boyut: k })), j(doku(`doku/${ad}_tenN.webp`, 0, { boyut: b })), j(doku(`doku/${ad}_tz.webp`, 1, { boyut: k })), j(doku(`doku/${ad}_tzN.webp`, 0, { boyut: b })), j(doku(`doku/${ad}_tzO.webp`, 0, { boyut: 1024 }))]);
  const js = ac(buf), tk = { ten: tenMalzeme(ten, tN), tz: new THREE.MeshStandardMaterial({ map: tz, normalMap: zN, aoMap: zO, roughnessMap: zO, metalnessMap: zO, roughness: 1, metalness: 1, side: THREE.DoubleSide, envMapIntensity: 1.15 }) };
  return { js, tk, yeni: () => new Model(js, tk) };
}
export function birak(ad) { const b = hazir[ad]; if (!b) return; delete hazir[ad]; for (const m of Object.values(b.tk)) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } for (const n in b.js.geo) b.js.geo[n].dispose(); delete bellek[ad]; }
