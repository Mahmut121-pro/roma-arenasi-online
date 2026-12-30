// Arena: ışığı pişmiş taş, kum zemini, seyirciler, gökyüzü.
import * as THREE from 'three';
import { doku, ikili, ortak } from './karakter.js';
export const GUNES = { renk: new THREE.Color(1, .90, .74), guc: 4.2, yon: new THREE.Vector3() };
// bütün ışıklı malzemelere arenanın gölge haritasını ekle
const C = THREE.ShaderChunk; if (!C.lights_fragment_begin.includes('gunesV')) C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef ARENA_GOLGE\n directLight.color *= gunesV( vDunya );\n#endif');
export function golgeli(m, ek) {
  const on = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.defines = { ...m.defines, ARENA_GOLGE: 1 }; m.onBeforeCompile = (s, r) => {
    on && on(s, r); s.uniforms.uGolge = ortak.uGolge; s.uniforms.uGunY = { value: GUNES.yon }; s.uniforms.uKB = ortak.uKB;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunya;').replace('#include <project_vertex>', '#include <project_vertex>\nvDunya = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vDunya; uniform sampler2D uGolge; uniform vec3 uGunY; uniform float uKB; float gunesV( vec3 p ) { vec2 q = p.xz - uGunY.xz / uGunY.y * p.y; return texture2D( uGolge, vec2( q.x / uKB * .5 + .5, -q.y / uKB * .5 + .5 ) ).r; }`); ek && ek(s);
  }; m.customProgramCacheKey = () => key + 'golge' + (ek ? 'k' : ''); return m;
}
const sis = `#include <fog_pars_fragment>`;
export async function arenaKur(r, sahne, kal, ilerle) {
  const J = p => p.then(x => (ilerle(), x)); const D = (n, s, o) => J(doku(`doku/${n}.webp`, s, o)), t = { tekrar: 1, an: kal ? 8 : 4 }, bk = kal > 1 ? 2048 : 1024;
  const ad = ['tas', 'mermer', 'pano', 'tugla', 'ahsap', 'bez', 'kiremit']; const [buf, I, kI, kG, kum, kumN, halk, gok, ...T] = await Promise.all([J(ikili('model/arena.bin.txt')), D('arenaI', 0, { boyut: 2048 }), D('kumI', 0), D('kumG', 0), D('kum', 1, t), D('kumN', 0, t), D('halk', 1, { boyut: bk }), D('gok', 1), ...ad.map(n => D(n, 1, { ...t, boyut: kal ? 1024 : 512 }))]);
  const n = new DataView(buf).getUint32(0, true), js = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o0 = 4 + n; GUNES.yon.fromArray(js.gunes); ortak.uGolge.value = kG; ortak.uKB = { value: js.kb }; const g = new THREE.Group(), zaman = { value: 0 }, coskU = { value: 0 }; sahne.add(g); I.anisotropy = 2;
  const duz = { bronz: [.62, .42, .14], koyu: [.02, .016, .013], kirmizi: [.42, .025, .02] };
  for (const p of js.par) {
    let o = o0 + p.ofs; const q = new Uint16Array(buf, o, p.n * 4), P = new Float32Array(p.n * 3); for (let i = 0; i < p.n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = p.lo[k] + q[i * 4 + k] / 65535 * (p.hi[k] - p.lo[k]); o += p.n * 8; const u = new Uint16Array(buf, o, p.n * 2), U = new Float32Array(p.n * 2); for (let i = 0; i < p.n; i++) for (let k = 0; k < 2; k++) U[i * 2 + k] = p.ul[k] + u[i * 2 + k] / 65535 * (p.uh[k] - p.ul[k]); o += p.n * 4;
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('uv1', new THREE.BufferAttribute(new Uint16Array(buf, o, p.n * 2), 2, true)); o += p.n * 4; G.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, p.i), 1));
    const k = ad.indexOf(p.ad), bez = p.ad === 'bez' || p.ad === 'kirmizi'; const M = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), m: { value: k >= 0 ? T[k] : null }, L: { value: I }, c: { value: new THREE.Color(...(duz[p.ad] || [1, 1, 1])) }, z: zaman }, defines: { ...(k >= 0 ? { DOKU: 1 } : {}), ...(bez ? { BEZ: 1 } : {}), ...(p.ad === 'bronz' ? { BRONZ: 1 } : {}) }, fog: true, side: bez || p.ad === 'bronz' || p.ad === 'ahsap' ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: `attribute vec2 uv1; uniform float z; varying vec2 a, b; varying vec3 w;
      #include <fog_pars_vertex>
      void main() { a = uv; b = uv1; vec3 p = position;
      #ifdef BEZ
        float h = smoothstep( 8., 22., p.y ); p.y += sin( z * 1.1 + p.x * .35 + p.z * .28 ) * .16 * h; p.xz += sin( z * 1.7 + p.y * 1.3 + p.x ) * .03;
      #endif
        w = p; vec4 mvPosition = modelViewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
      fragmentShader: `uniform sampler2D m, L; uniform vec3 c; varying vec2 a, b; varying vec3 w; #include <common>
      #include <fog_pars_fragment>
      void main() { vec3 k = c;
      #ifdef DOKU
        k *= texture2D( m, a ).rgb;
      #endif
        vec3 l = texture2D( L, b ).rgb; l = l * l * 3.; 
      #ifdef BRONZ
        vec3 n = normalize( cross( dFdx( w ), dFdy( w ) ) ), v = normalize( cameraPosition - w ), r = reflect( -v, n ); k = k * l * 1.3 + k * ( .5 + 1.5 * smoothstep( -.2, .9, r.y ) ) * .55; gl_FragColor = vec4( k, 1. );
      #else
        gl_FragColor = vec4( k * l, 1. );
      #endif
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      }` }); M.fragmentShader = M.fragmentShader.replace('; #include <common>', ';\n#include <common>'); const h = new THREE.Mesh(G, M); h.frustumCulled = false; g.add(h);
  }
  // kum
  kum.repeat.set(1, 1); const kb = js.kb, ZG = new THREE.CircleGeometry(1, 64); ZG.rotateX(-Math.PI / 2); ZG.scale(js.A0 + .3, 1, js.B0 + .3); const zp = ZG.attributes.position, zu = ZG.attributes.uv; for (let i = 0; i < zp.count; i++) zu.setXY(i, zp.getX(i) / 3.4, -zp.getZ(i) / 3.4);
  const KM = golgeli(new THREE.MeshStandardMaterial({ map: kum, normalMap: kumN, normalScale: new THREE.Vector2(.9, .9), roughness: .96, metalness: 0, envMapIntensity: 0 }), s => { s.uniforms.uAmb = { value: kI }; s.fragmentShader = s.fragmentShader.replace('uniform sampler2D uGolge;', 'uniform sampler2D uGolge, uAmb;').replace('#include <map_fragment>', `vec2 q1 = vMapUv, q2 = mat2( .80, .60, -.60, .80 ) * vMapUv * .31; vec3 k1 = texture2D( map, q1 ).rgb, k2 = texture2D( map, q2 ).rgb; diffuseColor.rgb *= k1 * k2 * 1.55; float cz = texture2D( map, vMapUv * .07 ).g; diffuseColor.rgb *= ( .80 + .46 * cz ) * vec3( .95, .985, 1.09 );`).replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n vec3 am = texture2D( uAmb, vec2( vDunya.x / uKB * .5 + .5, -vDunya.z / uKB * .5 + .5 ) ).rgb; irradiance += am * am * 2. * 3.14159;`); });
  const zem = new THREE.Mesh(ZG, KM); zem.receiveShadow = true; g.add(zem);
  // seyirciler
  const hn = Math.floor(js.halk * (kal ? 1 : .8)), hp = new Float32Array(buf.slice(o0 + js.halkOfs, o0 + js.halkOfs + js.halk * 12)), hd = new Uint8Array(buf, o0 + js.halkOfs + js.halk * 12, js.halk * 4); const HG = new THREE.InstancedBufferGeometry(); HG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); HG.setIndex([0, 1, 2, 0, 2, 3]); HG.setAttribute('yer', new THREE.InstancedBufferAttribute(hp, 3)); HG.setAttribute('v', new THREE.InstancedBufferAttribute(hd, 4)); HG.instanceCount = hn;
  const HM = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: halk }, z: zaman, k: coskU, gr: { value: GUNES.renk.clone().multiplyScalar(GUNES.guc / Math.PI * 1.05) } }, fog: true, vertexShader: `attribute vec3 yer; attribute vec4 v; uniform float z, k; varying vec2 a; varying vec3 i;
    #include <fog_pars_vertex>
    void main() { float r = v.w / 255., s = fract( r * 17.3 ), e = step( r * .92 + .08, k + .10 * step( .93, fract( r * 7.7 + z * .021 ) ) ); float hz = 1.6 + s * 2.4; float tk = step( .5, fract( z * hz + s ) ); float kr = mix( step( .80, fract( z * ( .09 + s * .12 ) + r * 5. ) ) * tk, 2. + step( .5, fract( z * hz * .55 + s ) ), e );
      float y = s > .5 ? 1. : -1.; a = vec2( ( v.z + .5 + position.x * y * .96 ) * 170. / 2048., 1. - ( kr + 1. - position.y * .985 - .005 ) * .25 ); vec3 d = cameraPosition - yer; vec2 sg = normalize( vec2( d.z, -d.x ) ); float bo = .93 + .14 * fract( r * 31. ); vec3 p = yer; p.xz += sg * position.x * 1.527 * bo; p.y += ( position.y * 2.3 - .05 ) * bo - .42 * ( 1. - e ) + e * abs( sin( z * hz * 2.6 + r * 9. ) ) * .16 * smoothstep( .3, .9, k );
      i = vec3( v.x / 255., v.y / 255., .80 + .40 * fract( r * 57. ) ); vec4 mvPosition = viewMatrix * vec4( p, 1. ); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`, fragmentShader: `uniform sampler2D t; uniform vec3 gr; varying vec2 a; varying vec3 i;
    #include <common>
    #include <fog_pars_fragment>
    void main() { vec4 q = texture2D( t, a, -.6 ); if ( q.a < .42 ) discard; vec3 l = gr * i.x + vec3( .40, .40, .43 ) * i.y; gl_FragColor = vec4( q.rgb * q.rgb * 0. + q.rgb * l * i.z * .62, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }` }); const hm = new THREE.Mesh(HG, HM); hm.frustumCulled = false; g.add(hm);
  // gökyüzü
  gok.wrapS = THREE.RepeatWrapping; gok.generateMipmaps = false; gok.minFilter = THREE.LinearFilter; const SG = new THREE.SphereGeometry(180, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2 + .1); const SM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: gok }, g: { value: GUNES.yon } }, vertexShader: 'varying vec3 p; void main() { p = position; gl_Position = projectionMatrix * vec4( ( viewMatrix * vec4( position, 0. ) ).xyz, 1. ); }', fragmentShader: `uniform sampler2D t; uniform vec3 g; varying vec3 p; void main() { vec3 d = normalize( p ); float e = asin( clamp( d.y, 0., 1. ) ) / 1.5708; vec3 c = texture2D( t, vec2( atan( d.z, d.x ) / 6.28318 * 2., e ) ).rgb * 1.25; float s = max( 0., dot( d, g ) ); c += vec3( 1., .85, .6 ) * ( pow( s, 1800. ) * 40. + pow( s, 60. ) * .8 + pow( s, 8. ) * .22 ); gl_FragColor = vec4( c, 1. );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); const sk = new THREE.Mesh(SG, SM); sk.frustumCulled = false; sk.renderOrder = -1; g.add(sk);
  return { g, js, hm, zaman, cosk: coskU, kum: zem, adim(dt, c) { zaman.value += dt; coskU.value += (c - coskU.value) * Math.min(1, dt * (c > coskU.value ? 5 : .9)); } };
}
export async function yansima(r) { // sahnenin kendi ışığından ortam yansıması
  const im = await new Promise((k, n) => { const i = new Image(); i.onload = () => k(i); i.onerror = n; i.src = 'doku/yansima.png'; }), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, h = new Uint16Array(c.width * c.height * 4), H = THREE.DataUtils.toHalfFloat; for (let y = 0; y < c.height; y++) for (let q = 0; q < c.width; q++) { const s = (y * c.width + (q + c.width / 4) % c.width) * 4, e = ((c.height - 1 - y) * c.width + q) * 4; for (let k = 0; k < 3; k++) { const v = d[s + k] / 255; h[e + k] = H(v * v * 8); } h[e + 3] = H(1); }
  const t = new THREE.DataTexture(h, c.width, c.height, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.LinearSRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const p = new THREE.PMREMGenerator(r), e = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return e;
}
