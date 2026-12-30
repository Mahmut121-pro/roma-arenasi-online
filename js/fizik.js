// Fizik çekirdeği: rijit cisimler, eklemler, kas sürücüleri ve kapsül çarpışmaları.
// Yöntem: küçük alt adımlar + yumuşak kısıtlar (TGS-soft). Hem tarayıcıda hem node'da çalışır.

// ---------- küçük vektör / dörtlü yardımcıları ----------
export const V = (x = 0, y = 0, z = 0) => [x, y, z];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

export const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = q => [-q[0], -q[1], -q[2], q[3]];
export const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
export const qaxis = (ax, a) => { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; };
export const qrot = (q, v) => {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export const qlog = q => { // dörtlü -> dönme vektörü (kısa yol)
  const s = q[3] < 0 ? -1 : 1, x = q[0] * s, y = q[1] * s, z = q[2] * s, w = Math.min(1, q[3] * s);
  const l = Math.hypot(x, y, z); if (l < 1e-7) return [2 * x, 2 * y, 2 * z];
  const k = 2 * Math.atan2(l, w) / l; return [x * k, y * k, z * k];
};
export const qslerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
  return qnorm([a[0] + (b[0] * s - a[0]) * t, a[1] + (b[1] * s - a[1]) * t, a[2] + (b[2] * s - a[2]) * t, a[3] + (b[3] * s - a[3]) * t]);
};
// üç dik eksenden (sütunlar) dörtlü
export const qbasis = (X, Y, Z) => {
  const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2], t = m00 + m11 + m22;
  let s;
  if (t > 0) { s = .5 / Math.sqrt(t + 1); return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, .25 / s]; }
  if (m00 > m11 && m00 > m22) { s = 2 * Math.sqrt(1 + m00 - m11 - m22); return [.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  if (m11 > m22) { s = 2 * Math.sqrt(1 + m11 - m00 - m22); return [(m01 + m10) / s, .25 * s, (m12 + m21) / s, (m02 - m20) / s]; }
  s = 2 * Math.sqrt(1 + m22 - m00 - m11); return [(m02 + m20) / s, (m12 + m21) / s, .25 * s, (m10 - m01) / s];
};
// Y ekseni y yönüne baksın, X ekseni x'e olabildiğince yakın olsun
export const qlookY = (y, x) => { const Y = norm(y); let Z = cross(x, Y); if (len(Z) < 1e-4) Z = cross([Y[1], Y[2], Y[0]], Y); Z = norm(Z); return qbasis(cross(Y, Z), Y, Z); };

function inv3(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C, k = D ? 1 / D : 0;
  return [A * k, (c * h - b * i) * k, (b * f - c * e) * k, B * k, (a * i - c * g) * k, (c * d - a * f) * k, C * k, (b * g - a * h) * k, (a * e - b * d) * k];
}
const m3v = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

// ---------- cisim ----------
export class Body {
  constructor(o) {
    this.name = o.name; this.p = [...o.p]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.rest = [...o.p]; this.caps = o.caps || []; // {a,b,r} yerel
    this.owner = o.owner; this.kind = o.kind || 'vucut'; this.drag = o.drag ?? .4; this.adrag = o.adrag ?? 1.2;
    this.setMass(o.m, o.I); this.fric = o.fric ?? .8; this.off = false;
  }
  setMass(m, I) { this.m = m; this.im = m ? 1 / m : 0; this.I = I; this.iI = I.map(x => x ? 1 / x : 0); this.upd(); }
  upd() { // dünya ters eylemsizliği
    const q = this.q, X = qrot(q, [1, 0, 0]), Y = qrot(q, [0, 1, 0]), Z = qrot(q, [0, 0, 1]), [a, b, c] = this.iI, r = this.iW || (this.iW = new Array(9));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = X[i] * X[j] * a + Y[i] * Y[j] * b + Z[i] * Z[j] * c;
  }
  pt(l) { return add(this.p, qrot(this.q, l)); }
  velAt(w) { const r = sub(w, this.p); return add(this.v, cross(this.w, r)); }
  imp(P, r) { // dürtü uygula
    const k = this.im, v = this.v; v[0] += P[0] * k; v[1] += P[1] * k; v[2] += P[2] * k;
    const t = m3v(this.iW, cross(r, P)), w = this.w; w[0] += t[0]; w[1] += t[1]; w[2] += t[2];
  }
  aimp(L, s) { const t = m3v(this.iW, L), w = this.w; w[0] += t[0] * s; w[1] += t[1] * s; w[2] += t[2] * s; }
}
export const WORLD = new Body({ name: 'dunya', p: [0, 0, 0], m: 0, I: [0, 0, 0] });

// kapsül yaklaşık eylemsizliği (uzun eksen: 0=x 1=y 2=z)
export const capI = (m, L, r, ax = 1) => { const a = m * (L * L / 12 + r * r / 3 + .02 * r), b = m * r * r * .6; const I = [a, a, a]; I[ax] = b; return I; };

function soft(hz, zeta, h) { const w = 6.2832 * hz, a1 = 2 * zeta + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2); return [w / a1, a2 * a3, a3]; }

// ---------- nokta eklemi / nokta sürücüsü ----------
export class Point {
  constructor(A, B, la, lb, o = {}) { this.A = A; this.B = B; this.la = la; this.lb = lb; this.hz = o.hz ?? 90; this.zeta = o.zeta ?? 2; this.max = o.max ?? Infinity; this.acc = [0, 0, 0]; this.on = true; this.vt = [0, 0, 0]; }
  prep(h) {
    const { A, B } = this; this.s = soft(this.hz, this.zeta, h); this.h = h;
    const a = this.ra = qrot(A.q, this.la), b = this.rb = qrot(B.q, this.lb), k = A.im + B.im;
    const K = [k, 0, 0, 0, k, 0, 0, 0, k];
    for (const [r, I] of [[a, A.iW], [b, B.iW]]) { // K -= [r]x I [r]x
      const S = [0, -r[2], r[1], r[2], 0, -r[0], -r[1], r[0], 0], T = new Array(9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) T[i * 3 + j] = S[i * 3] * I[j] + S[i * 3 + 1] * I[3 + j] + S[i * 3 + 2] * I[6 + j];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K[i * 3 + j] -= T[i * 3] * S[j] + T[i * 3 + 1] * S[3 + j] + T[i * 3 + 2] * S[6 + j];
    }
    this.K = inv3(K); this.C = sub(add(B.p, b), add(A.p, a));
    const P = this.acc; A.imp([-P[0], -P[1], -P[2]], a); B.imp(P, b);
  }
  solve(bias) {
    const { A, B, ra, rb, acc } = this, [rate, ms, is] = bias ? this.s : [0, 1, 0];
    const va = add(A.v, cross(A.w, ra)), vb = add(B.v, cross(B.w, rb)), C = this.C, t = this.vt;
    const d = m3v(this.K, [vb[0] - va[0] - t[0] + rate * C[0], vb[1] - va[1] - t[1] + rate * C[1], vb[2] - va[2] - t[2] + rate * C[2]]);
    let n = [acc[0] - ms * d[0] - is * acc[0], acc[1] - ms * d[1] - is * acc[1], acc[2] - ms * d[2] - is * acc[2]];
    const m = this.max * this.h; if (m < Infinity) { const l = len(n); if (l > m) n = mul(n, m / l); }
    const P = sub(n, acc); this.acc = n; A.imp([-P[0], -P[1], -P[2]], ra); B.imp(P, rb);
  }
}
// ---------- açısal kas ----------
export class Muscle {
  constructor(A, B, o = {}) { this.A = A; this.B = B; this.qt = [0, 0, 0, 1]; this.hz = o.hz ?? 5; this.zeta = o.zeta ?? 1; this.max = o.max ?? 50; this.acc = [0, 0, 0]; this.on = true; this.wt = [0, 0, 0]; }
  prep(h) {
    const { A, B } = this; this.s = soft(this.hz, this.zeta, h); this.h = h;
    const K = new Array(9); for (let i = 0; i < 9; i++) K[i] = A.iW[i] + B.iW[i]; this.K = inv3(K);
    this.C = qlog(qmul(B.q, qconj(qmul(A.q, this.qt)))); A.aimp(this.acc, -1); B.aimp(this.acc, 1);
  }
  solve(bias) {
    if (!bias) return; // kas zaten yumuşak, gevşetme turuna girmez
    const { A, B, acc, C, wt } = this, [rate, ms, is] = this.s;
    const d = m3v(this.K, [B.w[0] - A.w[0] - wt[0] + rate * C[0], B.w[1] - A.w[1] - wt[1] + rate * C[1], B.w[2] - A.w[2] - wt[2] + rate * C[2]]);
    let n = [acc[0] - ms * d[0] - is * acc[0], acc[1] - ms * d[1] - is * acc[1], acc[2] - ms * d[2] - is * acc[2]];
    const m = this.max * this.h, l = len(n); if (l > m) n = mul(n, m / l);
    const P = sub(n, acc); this.acc = n; A.aimp(P, -1); B.aimp(P, 1);
  }
}
// ---------- açı sınırı (dönme vektörü eksen eksen) ----------
export class Limit {
  constructor(A, B, lo, hi) { this.A = A; this.B = B; this.lo = lo; this.hi = hi; this.on = true; this.rows = []; }
  prep(h) {
    const { A, B, lo, hi } = this, r = qlog(qmul(qconj(A.q), B.q)); this.rows.length = 0; const s = soft(40, 2, h);
    for (let i = 0; i < 3; i++) {
      const o = r[i] > hi[i] ? r[i] - hi[i] : r[i] < lo[i] ? r[i] - lo[i] : 0; if (!o) continue;
      const e = [0, 0, 0]; e[i] = o > 0 ? 1 : -1; const n = qrot(A.q, e), K = dot(n, m3v(A.iW, n)) + dot(n, m3v(B.iW, n));
      this.rows.push({ n, k: 1 / K, c: Math.min(Math.abs(o), .5), a: 0, s });
    }
  }
  solve(bias) {
    for (const r of this.rows) {
      const { A, B } = this, w = dot(r.n, B.w) - dot(r.n, A.w), [rate, ms, is] = bias ? r.s : [0, 1, 0];
      const n = Math.min(0, r.a - r.k * ms * (w + rate * r.c) - is * r.a), P = n - r.a; r.a = n; A.aimp(r.n, -P); B.aimp(r.n, P);
    }
  }
}
// ---------- iki doğru parçasının en yakın noktaları ----------
export function segseg(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r); let s, t;
  if (a < 1e-9 && e < 1e-9) s = t = 0;
  else if (a < 1e-9) { s = 0; t = clamp(f / e, 0, 1); }
  else {
    const c = dot(d1, r);
    if (e < 1e-9) { t = 0; s = clamp(-c / a, 0, 1); }
    else { const b = dot(d1, d2), D = a * e - b * b; s = D > 1e-9 ? clamp((b * f - c * e) / D, 0, 1) : .5; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } }
  }
  return [s, t, mad(p1, d1, s), mad(p2, d2, t)];
}

export class World {
  constructor() { this.bodies = []; this.cons = []; this.pairs = []; this.g = -9.81; this.sub = 8; this.time = 0; this.onHit = null; this.floor = 0; this.ring = 0; this.contacts = []; this.memo = new Map(); }
  addBody(b) { this.bodies.push(b); return b; }
  addCon(c) { this.cons.push(c); return c; }
  // çarpışacak cisim çiftleri: {A,B,mu,e,ev}
  pair(A, B, o = {}) { const p = { A, B, mu: o.mu ?? .4, e: o.e ?? 0, ev: !!o.ev, thin: !!o.thin, last: -9, n: null, on: true }; this.pairs.push(p); return p; }
  step(dt) {
    for (const b of this.bodies) if (b.br === undefined) b.br = Math.max(...b.caps.map(c => Math.max(len(c.a), len(c.b)) + c.r));
    for (const P of this.pairs) { const a = P.A, b = P.B, dx = a.p[0] - b.p[0], dy = a.p[1] - b.p[1], dz = a.p[2] - b.p[2], r = a.br + b.br + .06 + (Math.hypot(a.v[0], a.v[1], a.v[2]) + Math.hypot(b.v[0], b.v[1], b.v[2]) + len(a.w) * a.br * .3) * dt; P.yak = dx * dx + dy * dy + dz * dz < r * r; if (!P.yak) P.n = null; }
    const h = dt / this.sub; for (let i = 0; i < this.sub; i++) this.substep(h); }
  substep(h) {
    this.time += h; const B = this.bodies;
    for (const b of B) {
      if (b.off) continue; const k = 1 / (1 + h * b.drag), kw = 1 / (1 + h * b.adrag);
      b.v[1] += this.g * h; b.v[0] *= k; b.v[1] *= k; b.v[2] *= k; b.w[0] *= kw; b.w[1] *= kw; b.w[2] *= kw; b.upd();
    }
    this.collide(h);
    const C = this.cons, K = this.contacts;
    for (const c of C) if (c.on) c.prep(h);
    for (let it = 0; it < 3; it++) { for (const c of C) if (c.on) c.solve(true); for (const c of K) this.solveContact(c, h, true); }
    for (const b of B) {
      if (b.off) continue; const w = b.w, wl = len(w); if (wl > 60) { w[0] *= 60 / wl; w[1] *= 60 / wl; w[2] *= 60 / wl; }
      b.p[0] += b.v[0] * h; b.p[1] += b.v[1] * h; b.p[2] += b.v[2] * h;
      const q = b.q, d = qmul([w[0], w[1], w[2], 0], q); b.q = qnorm([q[0] + d[0] * h / 2, q[1] + d[1] * h / 2, q[2] + d[2] * h / 2, q[3] + d[3] * h / 2]);
    }
    for (const c of C) if (c.on) c.solve(false); for (const c of K) this.solveContact(c, h, false);
  }
  mk(A, B, n, pt, sep, mu, e) { // n: A'dan B'ye itme yönü (B'yi n yönünde iter)
    const ra = sub(pt, A.p), rb = sub(pt, B.p), rel = sub(add(B.v, cross(B.w, rb)), add(A.v, cross(A.w, ra))), vn = dot(rel, n);
    const kn = d => { const a = cross(ra, d), b = cross(rb, d); return 1 / (A.im + B.im + dot(a, m3v(A.iW, a)) + dot(b, m3v(B.iW, b))); };
    let t = mad(rel, n, -vn); if (len(t) < 1e-5) t = cross(n, [n[1], n[2], n[0]]); t = norm(t); const u = cross(n, t);
    const c = { A, B, n, t, u, ra, rb, sep, mu, k: kn(n), kt: kn(t), ku: kn(u), a: 0, at: 0, au: 0, vb: vn < -1 ? -e * vn : 0, vn, rel, pt }; this.contacts.push(c); return c;
  }
  solveContact(c, h, bias) {
    const { A, B, ra, rb, n } = c; let rel = sub(add(B.v, cross(B.w, rb)), add(A.v, cross(A.w, ra)));
    let tgt = c.vb; if (c.sep > 0) tgt = -c.sep / h; else if (bias) tgt = Math.max(tgt, Math.min(2.5, -c.sep * 40));
    let a = Math.max(0, c.a - c.k * (dot(rel, n) - tgt)), P = a - c.a; c.a = a; let I = mul(n, P); A.imp([-I[0], -I[1], -I[2]], ra); B.imp(I, rb);
    rel = sub(add(B.v, cross(B.w, rb)), add(A.v, cross(A.w, ra))); const m = c.mu * c.a;
    a = clamp(c.at - c.kt * dot(rel, c.t), -m, m); P = a - c.at; c.at = a; const b = clamp(c.au - c.ku * dot(rel, c.u), -m, m), Q = b - c.au; c.au = b;
    I = [c.t[0] * P + c.u[0] * Q, c.t[1] * P + c.u[1] * Q, c.t[2] * P + c.u[2] * Q]; A.imp([-I[0], -I[1], -I[2]], ra); B.imp(I, rb);
  }
  collide(h) {
    const K = this.contacts; K.length = 0;
    for (const b of this.bodies) {
      if (b.off) continue; b._c = b.caps.map(c => [b.pt(c.a), b.pt(c.b), c.r]);
      if (b.nofloor) continue;
      for (const [p, q, r] of b._c) for (const e of (p === q || (p[0] === q[0] && p[1] === q[1] && p[2] === q[2])) ? [p] : [p, q]) {
        const s = e[1] - r - this.floor; if (s < .02) { const c = this.mk(WORLD, b, [0, 1, 0], [e[0], e[1] - r, e[2]], s, b.fric, b.kind === 'silah' ? .25 : 0); if (s < 0 && c.vn < -1.2 && this.onFloor) this.onFloor(b, c); }
        if (this.ring) { const d = Math.hypot(e[0], e[2]); if (d > this.ring - r) this.mk(WORLD, b, [-e[0] / d, 0, -e[2] / d], e, this.ring - r - d, .3, 0); }
      }
    }
    for (const P of this.pairs) {
      const { A, B } = P; if (!P.on || !P.yak || A.off || B.off) continue;
      let best = null;
      for (const ca of A._c) for (const cb of B._c) {
        const [s, t, x, y] = segseg(ca[0], ca[1], cb[0], cb[1]); const d = sub(y, x), l = len(d), R = ca[2] + cb[2];
        let n = l > 1e-6 ? mul(d, 1 / l) : [0, 1, 0], sep = l - R;
        if (P.thin) { // ince kılıç kılıca: birbirinin içinden geçmesin
          const inn = s > .001 && s < .999 && t > .001 && t < .999;
          if (inn && P.n && this.time - P.nt < h * 1.5 && dot(d, P.n) < 0 && l < .3) { n = P.n; sep = dot(d, n) - R; }
          if (inn) { P.n = n; P.nt = this.time; } else P.n = null;
        }
        const pred = P.thin || P.ev ? .015 : 0;
        if (sep < pred && (!best || sep < best.sep)) best = { sep, n, x, y, ra: ca[2], s, t };
      }
      if (!best) continue;
      const pt = mad(best.x, best.n, best.ra), c = this.mk(A, B, best.n, pt, best.sep, P.mu, P.e);
      if (P.ev) { if (this.time - P.last > .09 && c.vn < -.6 && this.onHit) this.onHit({ A, B, c, pt, n: best.n, vn: -c.vn, rel: c.rel, s: best.s, t: best.t, pair: P }); P.last = this.time; }
    }
  }
}
