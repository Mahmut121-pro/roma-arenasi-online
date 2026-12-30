// Düşüş: vücut o anki duruşundan fizik cisimlerine devredilir. Kaslar bir anda değil, sırayla gevşer.
import { World, Body, Point, Muscle, WORLD, capI, add, sub, mul, dot, cross, len, norm, lerp3, clamp, qmul, qconj, qrot, qslerp, qbasis, qaxis, qlog, qnorm } from './fizik.js';
const m3v = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
class Sinir { // çerçeveli açı sınırı
  constructor(A, B, fa, fb, lo, hi) { this.A = A; this.B = B; this.fa = fa; this.fb = fb; this.lo = lo; this.hi = hi; this.on = true; this.rows = []; }
  prep(h) { const { A, B, lo, hi } = this, qa = qmul(A.q, this.fa), r = qlog(qmul(qconj(qa), qmul(B.q, this.fb))); this.rows.length = 0; const w = 6.2832 * 32, a1 = 4 + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2), s = [w / a1, a2 * a3, a3]; for (let i = 0; i < 3; i++) { const o = r[i] > hi[i] ? r[i] - hi[i] : r[i] < lo[i] ? r[i] - lo[i] : 0; if (!o) continue; const e = [0, 0, 0]; e[i] = o > 0 ? 1 : -1; const n = qrot(qa, e), K = dot(n, m3v(A.iW, n)) + dot(n, m3v(B.iW, n)); this.rows.push({ n, k: 1 / K, c: Math.min(Math.abs(o), .4), a: 0, s }); } }
  solve(bias) { for (const r of this.rows) { const { A, B } = this, w = dot(r.n, B.w) - dot(r.n, A.w), [rate, ms, is] = bias ? r.s : [0, 1, 0]; const n = Math.min(0, r.a - r.k * ms * (w + rate * r.c) - is * r.a), P = n - r.a; r.a = n; A.aimp(r.n, -P); B.aimp(r.n, P); } }
}
const KM = { // cisim: [kemik, uç kemiği, kütle, yarıçap]
  uylukL: ['thigh_l', 'calf_l', 8, .075], uylukR: ['thigh_r', 'calf_r', 8, .075], baldirL: ['calf_l', 'foot_l', 4, .052], baldirR: ['calf_r', 'foot_r', 4, .052], ustkolL: ['upperarm_l', 'lowerarm_l', 2.6, .05], ustkolR: ['upperarm_r', 'lowerarm_r', 2.6, .05], onkolL: ['lowerarm_l', 'hand_l', 2.2, .044], onkolR: ['lowerarm_r', 'hand_r', 2.2, .044],
};
export class Ragdoll {
  constructor(d, o, son) {
    const W = this.W = new World(); W.sub = 7; this.t = 0; this.son = son; this.durgun = false; this.uyku = false; this.duT = 0; this.d0 = {};  const M = d.m, J = d.J, H = M.H, R = M.R, P = M.P, s = d.s; this.d = d; this.o_ = o; this.b = {}; this.ofs = {}; const c = (a, b, r) => ({ a, b, r: r * s });
    const mk = (ad, kemik, mer, m, I, caps, x = {}) => { const j = J[kemik], b = W.addBody(new Body({ name: ad, p: [0, 0, 0], m, I, caps, owner: this, drag: .25, adrag: 1.1, ...x })); b.q = [...R[j]]; b.p = add(P[j], qrot(R[j], sub(mer, H[j]))); this.b[ad] = b; this.ofs[ad] = { j, mer }; b.upd(); return b; };
    const pv = H[J.pelvis], g = lerp3(H[J.spine_03], H[J.neck_01], .35), kf = add(H[J.head], [0, .07 * s, .02 * s]);
    mk('pelvis', 'pelvis', pv, 13, capI(13, .24, .13, 0), [c([-.075 * s, -.02, 0], [.075 * s, -.02, 0], .115)]); mk('gogus', 'spine_03', g, 27, capI(27, .40, .15, 1), [c([-.11 * s, .06 * s, 0], [.11 * s, .06 * s, 0], .115), c([0, -.15 * s, .0], [0, 0, .01], .125)]); mk('kafa', 'head', kf, 5.5, capI(5.5, .16, .11, 1), [c([0, -.03, 0], [0, .035, 0], d.o.migfer ? .135 : .105)]);
    this.fr = {};
    for (const n in KM) { const [k, u, m, r] = KM[n], a = H[J[k]], b = H[J[u]], mer = lerp3(a, b, .5), L = len(sub(b, a)), dy = norm(sub(a, b)); const ust = n.includes('uyluk') || n.includes('baldir'), y = n.slice(-1).toLowerCase(), U = ust ? [H[J['thigh_' + y]], H[J['calf_' + y]], H[J['foot_' + y]]] : [H[J['upperarm_' + y]], H[J['lowerarm_' + y]], H[J['hand_' + y]]]; let hx = norm(cross(sub(U[1], U[0]), sub(U[2], U[1]))); if (!ust) hx = mul(hx, -1); const z = norm(cross(hx, dy)); this.fr[n] = qbasis(cross(dy, z), dy, z); const q = L * .40; mk(n, k, mer, m, capI(m, L, r * 1.4, 1), [c(mul(dy, q), mul(dy, n.includes('onkol') ? -L * .62 : -q), r)], { fric: ust ? .5 : .6 }); }
    for (const y of 'lr') { const n = 'ayak' + y.toUpperCase(), a = H[J['foot_' + y]]; mk(n, 'foot_' + y, add(a, [0, -.03, .05 * s]), 1.6, [.009, .009, .005], [c([0, -.005, -.08 * s], [0, -.012, .11 * s], .034)], { fric: .8 }); }
    const b = this.b, C = n => this.ofs[n].mer, Jn = (A, B, at) => W.addCon(new Point(b[A], b[B], sub(at, C(A)), sub(at, C(B)))), I = [0, 0, 0, 1], F = n => this.fr[n] || I, Li = (A, B, lo, hi) => W.addCon(new Sinir(b[A], b[B], F(A), F(B), lo, hi));
    this.K = {}; const Ks = (A, B, max, hz = 4) => { const m = W.addCon(new Muscle(b[A], b[B], { hz, zeta: 1, max })); m.qt = qmul(qconj(b[A].q), b[B].q); m.m0 = max; this.K[B] = m; };
    Jn('pelvis', 'gogus', lerp3(H[J.spine_01], H[J.spine_02], .6)); Jn('gogus', 'kafa', H[J.neck_01]); Li('pelvis', 'gogus', [-.35, -.6, -.4], [.9, .6, .4]); Li('gogus', 'kafa', [-.55, -1, -.5], [.7, 1, .5]); Ks('pelvis', 'gogus', 150); Ks('gogus', 'kafa', 22, 5);
    for (const y of 'LR') { const l = y.toLowerCase(), L = y === 'L'; Jn('gogus', 'ustkol' + y, H[J['upperarm_' + l]]); Jn('ustkol' + y, 'onkol' + y, H[J['lowerarm_' + l]]); Jn('pelvis', 'uyluk' + y, H[J['thigh_' + l]]); Jn('uyluk' + y, 'baldir' + y, H[J['calf_' + l]]); Jn('baldir' + y, 'ayak' + y, H[J['foot_' + l]]);
      Li('pelvis', 'uyluk' + y, [-1.9, -.6, L ? -.35 : -.8], [.45, .6, L ? .8 : .35]); Li('uyluk' + y, 'baldir' + y, [-.03, -.12, -.06], [2.3, .12, .06]); Li('baldir' + y, 'ayak' + y, [-.6, -.3, -.3], [.75, .3, .3]); Li('ustkol' + y, 'onkol' + y, [-2.4, -1.5, -.25], [.03, 1.5, .25]); Li('gogus', 'ustkol' + y, [-2.7, -1.4, L ? -.7 : -2.4], [.9, 1.4, L ? 2.4 : .7]);
      Ks('gogus', 'ustkol' + y, 34, 3); Ks('ustkol' + y, 'onkol' + y, 22, 3); Ks('pelvis', 'uyluk' + y, 120, 4); Ks('uyluk' + y, 'baldir' + y, 105, 4); Ks('baldir' + y, 'ayak' + y, 26, 4); }
    for (const [A, B] of [['uylukL', 'uylukR'], ['baldirL', 'baldirR'], ['gogus', 'onkolL'], ['gogus', 'onkolR'], ['pelvis', 'onkolL'], ['pelvis', 'onkolR'], ['uylukL', 'onkolL'], ['uylukR', 'onkolR'], ['uylukL', 'baldirR'], ['uylukR', 'baldirL'], ['gogus', 'uylukL'], ['gogus', 'uylukR'], ['ayakL', 'ayakR']]) W.pair(b[A], b[B], { mu: .3 });
    // silah ve kalkan ayrı cisimler
    this.es = []; const S = d.S; if (d.silK) { const L0 = S.mizrak ? -.75 : -.08, L1 = S.uz + (S.mizrak ? .1 : 0), m = S.mizrak ? 1.9 : 1.1, mer = (L0 + L1) / 2; const B = W.addBody(new Body({ name: 'silah', kind: 'silah', p: add(d.silK.p, qrot(d.silK.q, [0, mer, 0])), m, I: capI(m, L1 - L0, .02), caps: [{ a: [0, L0 - mer, 0], b: [0, L1 - mer, 0], r: .014 }, { a: [-.035, .06 - mer, 0], b: [.035, .06 - mer, 0], r: .012 }], fric: .6, adrag: .8 })); B.q = [...d.silK.q]; B.upd(); this.es.push({ B, k: 'silah', o: [0, -mer, 0], el: this.tut('R', B, d.silK) }); }
    if (d.kalK && (d.kal || d.cift)) { if (d.cift) { const B = W.addBody(new Body({ name: 'silah2', kind: 'silah', p: add(d.kalK.p, qrot(d.kalK.q, [0, .24, 0])), m: 1.1, I: capI(1.1, .65, .02), caps: [{ a: [0, -.32, 0], b: [0, .32, 0], r: .014 }], fric: .6 })); B.q = [...d.kalK.q]; B.upd(); this.es.push({ B, k: 'kalkan', o: [0, -.24, 0], el: this.tut('L', B, d.kalK) }); }
      else { const k = d.kal, a = k.g / 2 - .02, h = k.h / 2 - .02, z = .05, m = k.tip === 'scutum' ? 6 : 3, caps = k.tip === 'scutum' ? [-1, 0, 1].map(x => ({ a: [x * a, -h, z - Math.abs(x) * .10], b: [x * a, h, z - Math.abs(x) * .10], r: .018 })) : [{ a: [-a, 0, z], b: [a, 0, z], r: .018 }, { a: [0, -h, z], b: [0, h, z], r: .018 }, { a: [-a * .7, -h * .7, z], b: [a * .7, h * .7, z], r: .018 }, { a: [-a * .7, h * .7, z], b: [a * .7, -h * .7, z], r: .018 }, { a: [0, 0, z], b: [0, 0, z + .10], r: .03 }]; const B = W.addBody(new Body({ name: 'kalkan', kind: 'silah', p: [...d.kalK.p], m, I: [m * h * h * .4, m * a * a * .5, m * (a * a + h * h) * .35], caps, fric: .6, adrag: 1.2 })); B.q = [...d.kalK.q]; B.upd(); this.es.push({ B, k: 'kalkan', o: [0, 0, 0], el: this.tut('L', B, d.kalK) }); for (const n of ['uylukL', 'baldirL', 'baldirR', 'uylukR', 'pelvis']) W.pair(b[n], B, { mu: .3 }); } }
    // hızlar: yürüyüş + darbe
    const v0 = [d.vx, 0, d.vz], dn = o.yon || [0, 0, 1], gu = o.guc || 1; for (const n in b) { b[n].v = [...v0]; } for (const e of this.es) e.B.v = [...v0]; const vur = (n, k) => { const B = b[n]; B.v = add(B.v, mul([dn[0], Math.max(-.2, dn[1]) + .10, dn[2]], k)); };
    // darbe, değdiği yerdeki parçaya ve oradan dönme olarak girer
    const kf2 = o.yer === 'kafa', bc = /uyluk|baldir/.test(o.yer || ''), kr = o.yer === 'karin', yan = Math.random() < .5 ? -1 : 1;
    vur('gogus', gu * (kf2 ? .9 : kr ? .5 : 1.7)); vur('kafa', gu * (kf2 ? 3.4 : 1.4)); vur('pelvis', gu * (bc ? .3 : kr ? 1.9 : 1.0));
    if (bc) { vur(o.yer, gu * 3.4); const e = o.yer.replace('uyluk', 'baldir'); if (b[e]) vur(e, gu * 3.0); }
    if (/kol/.test(o.yer || '')) { const y = o.yer.slice(-1); vur('ustkol' + y, gu * 3); b.gogus.w = add(b.gogus.w, [0, (y === 'L' ? -1 : 1) * 3.2 * gu * Math.sign(dn[2] * Math.cos(d.yaw) + dn[0] * Math.sin(d.yaw) || 1), 0]); }
    b.gogus.w = add(b.gogus.w, [dn[2] * gu * 1.4 + (Math.random() - .5), yan * (kf2 ? 3.2 : 1.6) * gu * (.5 + Math.random()), -dn[0] * gu * 1.4]); if (kr) { const s0 = Math.cos(d.yaw), s1 = Math.sin(d.yaw); b.gogus.w = add(b.gogus.w, [s0 * 2.6, 0, -s1 * 2.6]); } // karnına yiyen öne katlanır
    if (o.dus) { vur('pelvis', gu * 1.1); vur('gogus', gu * 1.0); for (const n of ['uylukL', 'uylukR', 'baldirL', 'baldirR']) b[n].v[1] += gu * .8; }
    if (o.p) for (const n of ['gogus', 'pelvis', 'kafa']) { const B = b[n], r = sub(o.p, B.p); if (len(r) < .5) B.w = add(B.w, mul(cross(r, [dn[0], 0, dn[2]]), gu * 5)); }
    this.yer = o.yer; this.birinci = Math.random() < .5 ? 'L' : 'R'; W.onFloor = (B, c) => { if (d.dinle && c.vn < -1.1) d.dinle('yere', d, { n: B.name, v: -c.vn, p: c.pt }); }; for (const y of 'lr') this.d0[y.toUpperCase()] = norm(sub(H[J['lowerarm_' + y]], H[J['upperarm_' + y]])); this.rel = {}; for (const y of 'lr') this.rel[y] = qmul(qconj(R[J['lowerarm_' + y]]), R[J['hand_' + y]]);
  }
  tut(y, B, k) { const l = y.toLowerCase(), b = this.b['onkol' + y]; const lb = qrot(qconj(b.q), sub(k.p, b.p)), lB = qrot(qconj(B.q), sub(k.p, B.p)); const c = this.W.addCon(new Point(b, B, lb, lB, { hz: 40 })), m = this.W.addCon(new Muscle(b, B, { hz: 4, zeta: 1, max: 9 })); m.qt = qmul(qconj(b.q), B.q); const f = this.o_ && this.o_.agir; return { c, m, t: f ? .02 : .28 + Math.random() * .5, f }; }
  adim(dt) {
    this.t += dt; const t = this.t, K = this.K, son = this.son, kf = this.yer === 'kafa'; const set = (n, k) => { const m = K[n]; if (!m) return; m.max = m.m0 * Math.max(0, k); m.on = m.max > .3; };
    // önce bir diz çözülür, sonra öteki; gövde ve kollar geç gevşer
    const f = (a, b) => 1 - clamp((t - a) / (b - a), 0, 1), h = son ? 1 : 1.0, ik = this.birinci === 'L' ? 'R' : 'L'; const b0 = kf ? .55 : .85;
    for (const [y, g] of [[this.birinci, 0], [ik, kf ? .06 : .16]]) { set('uyluk' + y, b0 * f(g, g + .30)); set('baldir' + y, b0 * f(g, g + .22)); set('ayak' + y, f(g, g + .3)); }
    set('gogus', (kf ? .5 : 1) * f(.10, son ? .75 : 1.1) + .03); set('kafa', (kf ? .2 : 1) * f(.15, .9) + (son ? .04 : .35)); for (const y of 'LR') { set('ustkol' + y, .9 * f(.05, son ? .7 : 1.3) + (son ? .015 : .15)); set('onkol' + y, .9 * f(.05, son ? .8 : 1.4) + (son ? .015 : .15)); }
    // refleks: düşerken eller yere uzanır, düşüşü yumuşatmaya çalışır
    const G = this.b.gogus, yk = qrot(G.q, [0, 1, 0]), eg = Math.hypot(yk[0], yk[2]); this.tut_ = 0;
    if (!kf && eg > .22 && G.p[1] > .32 && t < 1.4) for (const y of 'LR') {
      const B = this.b['ustkol' + y], d = qrot(B.q, this.d0[y]), sg = qrot(G.q, [y === 'L' ? 1 : -1, 0, 0]), h = norm([yk[0] / eg * .9 + sg[0] * .55, -.95, yk[2] / eg * .9 + sg[2] * .55]), ek = cross(d, h), l = len(ek); if (l < 1e-3) continue;
      const ac = Math.atan2(l, dot(d, h)), m = K['ustkol' + y]; m.qt = qmul(qconj(G.q), qmul(qaxis(mul(ek, 1 / l), Math.min(ac, 1.2)), B.q)); m.max = m.m0 * (son ? .75 : 1.3); m.on = true; const n = K['onkol' + y]; n.max = n.m0 * .8; n.on = true;
    }
    for (const e of this.es) if (e.el && t > e.el.t && son) { if (e.el.f) { const D = this.o_.yon; e.B.v = add(e.B.v, [D[0] * 1.8, 2.6, D[2] * 1.8]); e.B.w = add(e.B.w, [(Math.random() - .5) * 16, (Math.random() - .5) * 10, (Math.random() - .5) * 16]); } e.el.c.on = e.el.m.on = false; e.el = null; }
    this.W.step(Math.min(dt, 1 / 30)); let v = 0; for (const n in this.b) v = Math.max(v, len(this.b[n].v)); this.durgun = v < .9; this.duT = v < .35 ? this.duT + dt : 0; if (son && this.duT > .7) this.uyku = true; if (t > 3.2) { for (const B of this.W.bodies) { B.drag = 3; B.adrag = 5; } }
  }
  oku(d) {
    const M = d.m, J = d.J, H = M.H; const yz = (ad, j) => { const b = this.b[ad], o = this.ofs[ad]; M.R[j] = [...b.q]; M.P[j] = add(b.p, qrot(b.q, sub(H[j], o.mer))); };
    yz('pelvis', J.pelvis); yz('gogus', J.spine_03); d.fk(J.spine_01, qslerp(M.R[J.pelvis], M.R[J.spine_03], .33)); d.fk(J.spine_02, qslerp(M.R[J.pelvis], M.R[J.spine_03], .68)); yz('gogus', J.spine_03); yz('kafa', J.head); const kp = M.P[J.head]; d.fk(J.neck_01, qslerp(M.R[J.spine_03], M.R[J.head], .45)); M.P[J.head] = kp;
    for (const y of 'lr') { const Yy = y.toUpperCase(); d.fk(J['clavicle_' + y], M.R[J.spine_03]); yz('ustkol' + Yy, J['upperarm_' + y]); yz('onkol' + Yy, J['lowerarm_' + y]); d.fk(J['hand_' + y], qmul(M.R[J['lowerarm_' + y]], this.rel[y])); yz('uyluk' + Yy, J['thigh_' + y]); yz('baldir' + Yy, J['calf_' + y]); yz('ayak' + Yy, J['foot_' + y]); }
    d.etek(1 / 60); for (const e of this.es) { M.R[J[e.k]] = [...e.B.q]; M.P[J[e.k]] = add(e.B.p, qrot(e.B.q, e.o)); }
  }
  it(x, z, vx, vz) { // ayakta biri yerdekine çarparsa vücut itilir
    let e = 0; for (const n in this.b) { const B = this.b[n], dx = B.p[0] - x, dz = B.p[2] - z, m = Math.hypot(dx, dz); if (m > .30 || B.p[1] > .6) continue; const h = Math.hypot(vx, vz), k = Math.min(1.4, h * .9) * (1 - m / .34); if (h < .4) continue; B.v[0] += (vx / h * .7 + dx / (m + .05) * .5) * k * .5; B.v[2] += (vz / h * .7 + dz / (m + .05) * .5) * k * .5; e = 1; }
    if (e) { this.uyku = false; this.duT = 0; for (const B of this.W.bodies) { B.drag = .25; B.adrag = 1.1; } }
  }
  birak() { this.W.bodies.length = 0; this.W.cons.length = 0; }
}
