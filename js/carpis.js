// Silah nereye değdi? Namlu yörüngesi önce kalkana, sonra vücut kapsüllerine karşı denenir.
import { add, sub, mul, dot, cross, len, norm, lerp3, clamp, qrot, qconj, segseg } from './fizik.js';
export function kalkanTest(d, a, b, k = .94) { // a-b parçası kalkan yüzünü deliyor mu
  const K = d.kalK, g = d.kal; if (!K || !g || !d.elde) return null; const q = qconj(K.q), A = qrot(q, sub(a, K.p)), B = qrot(q, sub(b, K.p)), z = .05; if ((A[2] - z) * (B[2] - z) > 0) return null; const t = (A[2] - z) / (A[2] - B[2] || 1e-6), x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; if (g.tip === 'scutum' || g.g !== g.h ? Math.abs(x) < g.g / 2 * k && Math.abs(y) < g.h / 2 * k : Math.hypot(x, y) < g.g / 2 * k) return lerp3(a, b, t); return null;
}
export class Vurus { // bir savuruş boyunca izler
  constructor() { this.o = null; this.e = null; }
  dene(d, H) { // H: vurulabilecek bütün dövüşçüler; ilk değeni döndürür
    const e = d.eylem; if (!e || e.f !== 'vur' || e.vurdu) { this.o = null; return null; }
    const [a, b] = d.namlu(e.el); if (this.e !== e) { this.e = e; this.o = null; } const o = this.o || [a, b]; this.o = [a, b];
    const yak = H.filter(r => !r.oluyor && Math.hypot(r.x - d.x, r.z - d.z) < 3.4).map(r => ({ r, K: r.kapsul() })), n = 5, hiz = sub(b, o[1]);
    for (let i = 1; i <= n; i++) for (const { r, K } of yak) {
      const A = lerp3(o[0], a, i / n), B = lerp3(o[1], b, i / n), p = kalkanTest(r, A, B, r.blok > .5 ? 1.06 : .86); if (p) return { r, tur: 'kalkan', p, yon: norm(hiz), etkin: r.blok > .5 };
      let en = null; for (const c of K) { const [s, , x, y] = segseg(A, B, c.a, c.b), m = len(sub(x, y)) - c.r - .025; if (m < 0 && (!en || m < en.m)) en = { m, c, x, y, s }; }
      if (en) return { r, tur: 'vucut', n: en.c.n, p: lerp3(en.x, en.y, .4), yon: norm(add(norm(hiz), mul(norm([r.x - d.x, 0, r.z - d.z]), .55))), s: en.s };
    } return null;
  }
}
