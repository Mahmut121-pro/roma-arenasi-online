// Kırılan kalkanın tahtaları: yere saçılır, seker, durur.
import * as THREE from 'three';
import { doku } from './karakter.js';
import { qrot, qmul, qnorm, add, clamp } from './fizik.js';
const N = 72, _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _r = new THREE.Color();
export class Kirik {
  constructor(sahne, malz) {
    this.L = []; this.i = 0; this.m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), malz, N); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.m.count = 0; sahne.add(this.m);
  }
  static async yap(sahne, golgeli) { const t = await doku('doku/ahsap.webp', 1, { boyut: 512 }), m = new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); golgeli(m); return new Kirik(sahne, m); }
  temizle() { this.L.length = 0; this.i = 0; this.m.count = 0; }
  sac(K, kal, yon, renk) { // K: kalkanın yeri ve dönüşü
    const uz = kal.tip === 'scutum', n = uz ? 7 : 6, w = kal.g / n, sat = 2;
    for (let i = 0; i < n; i++) for (let j = 0; j < sat; j++) {
      const x = -kal.g / 2 + w * (i + .5), h0 = uz ? kal.h : 2 * Math.sqrt(Math.max(.01, (kal.g / 2) ** 2 - x * x)), h = h0 / sat * (.75 + Math.random() * .35), y = (j - .5) * h0 / sat, r = [x, y, .04], d = qrot(K.q, r);
      this.koy({ p: add(K.p, d), q: qnorm([...K.q]), s: [w * .94, h, .016 + Math.random() * .008], v: [d[0] * 5 + yon[0] * (1 + Math.random() * 2.2) + (Math.random() - .5), 1.2 + Math.random() * 2.6 + d[1] * 3, d[2] * 5 + yon[2] * (1 + Math.random() * 2.2) + (Math.random() - .5)], w: [0, 1, 2].map(() => (Math.random() - .5) * 18), c: j ^ (i & 1) ? renk : [.80, .66, .48] });
    }
    this.koy({ p: [...K.p], q: [...K.q], s: [.13, .13, .05], v: [yon[0] * 2, 3, yon[2] * 2], w: [9, 4, -7], c: [.9, .72, .36] });
  }
  koy(o) { o.t = 0; o.d = 0; const i = this.i++ % N; this.L[i] = o; this.m.count = this.L.length; this.m.setColorAt(i, _r.setRGB(...o.c)); this.m.instanceColor.needsUpdate = true; this.yaz(i); }
  yaz(i) { const o = this.L[i]; this.m.setMatrixAt(i, _m.compose(_p.fromArray(o.p), _q.fromArray(o.q), _s.fromArray(o.s))); this.m.instanceMatrix.needsUpdate = true; }
  adim(dt) {
    for (let i = 0; i < this.L.length; i++) {
      const o = this.L[i]; if (o.d) continue; o.t += dt; o.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) o.p[k] += o.v[k] * dt;
      const d = qmul([o.w[0], o.w[1], o.w[2], 0], o.q); o.q = qnorm(o.q.map((a, k) => a + d[k] * dt / 2));
      const a = [0, 1, 2].map(k => { const e = [0, 0, 0]; e[k] = o.s[k] / 2; return Math.abs(qrot(o.q, e)[1]); }), alt = a[0] + a[1] + a[2];
      if (o.p[1] < alt) { o.p[1] = alt; if (o.v[1] < 0) o.v[1] *= -.28; o.v[0] *= .6; o.v[2] *= .6; o.w = o.w.map(x => x * .55); const z = qrot(o.q, [0, 0, 1]), h = z[1] < 0 ? -1 : 1, k = 14 * dt * 60 * .06; o.w[0] += -z[2] * h * -k * 4; o.w[2] += z[0] * h * -k * -4 * -1; // yassı yüzüne devrilir
        if (o.t > 1.1 && Math.hypot(...o.v) < .5) { const ek = [z[2] * h, 0, -z[0] * h], l = Math.hypot(...ek), ac = Math.acos(clamp(z[1] * h, -1, 1)); if (l > .001) { const s = Math.sin(-ac / 2 * Math.min(1, dt * 14)) / l; o.q = qnorm(qmul([ek[0] * s, 0, ek[2] * s, Math.cos(ac / 2 * Math.min(1, dt * 14))], o.q)); } if (ac < .04 || o.t > 3) { o.d = 1; } } }
      this.yaz(i);
    }
  }
}
