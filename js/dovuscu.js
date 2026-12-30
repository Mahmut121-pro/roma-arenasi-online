// Dövüşçü: hazır animasyon yok. Ayaklar basar, gövde burulur, eller silahı taşır; hepsi ters kinematikle her karede hesaplanır.
import { add, sub, mul, mad, dot, cross, len, norm, lerp3, clamp, qmul, qconj, qaxis, qrot, qnorm, qslerp, qbasis, qlog } from './fizik.js';
import { Ragdoll } from './ragdoll.js';
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], PI = Math.PI;
export const yum = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const git = (a, b, k) => a + (b - a) * k;
const qexp = v => { const l = len(v); return l < 1e-6 ? [0, 0, 0, 1] : qaxis(mul(v, 1 / l), l); };
const taban = (d, n) => { const y = norm(d), z = norm(cross(n, y)); return qbasis(cross(y, z), y, z); }; // Y=d, X~n
export const SILAH = {
  gladius: { ad: 'Gladius', uz: .58, dip: .06, erim: 1.42, kur: .21, vur: .150, top: .30, kes: 21, bat: 25, nef: 13, sar: 26 },
  sica: { ad: 'Sica', uz: .52, dip: .06, erim: 1.38, kur: .175, vur: .135, top: .25, kes: 19, bat: 17, nef: 11, sar: 22, delik: .22 },
  hasta: { ad: 'Hasta', uz: 1.42, dip: .75, erim: 2.10, kur: .27, vur: .165, top: .36, kes: 14, bat: 25, nef: 14, sar: 26, mizrak: 1 },
  trident: { ad: 'Üç dişli', uz: 1.32, dip: .70, erim: 2.0, kur: .30, vur: .175, top: .38, kes: 17, bat: 27, nef: 15, sar: 32, mizrak: 1, iki: 1 },
};
export class Dovuscu {
  constructor(model, o) {
    this.m = model; this.o = o; this.s = model.boy / 1.81; this.S = SILAH[o.silah]; this.kal = null; this.cift = !!o.cift; const J = this.J = {}; model.K.forEach((k, i) => J[k] = i);
    const H = model.H, K = model.js.kavra; this.el = {};
    for (const s of ['r', 'l']) { const k = K[s], e = norm(k.e), f = norm(mad(k.f, e, -dot(k.f, e))); this.el[s] = { m: sub(k.m, H[J['hand_' + s]]), q: qconj(qbasis(f, e, cross(f, e))) }; }
    this.uz = {}; for (const [a, b, c] of [['upperarm', 'lowerarm', 'hand'], ['thigh', 'calf', 'foot']]) for (const s of 'lr') { const A = H[J[a + '_' + s]], B = H[J[b + '_' + s]], C = H[J[c + '_' + s]], d0 = sub(B, A), d1 = sub(C, B), n = norm(cross(d0, d1)); this.uz[a + s] = { L1: len(d0), L2: len(d1), q0: qconj(taban(d0, n)), q1: qconj(taban(d1, n)) }; }
    this.ayH = H[J.foot_r][1]; this.sifirla(0, 0, 0);
  }
  sifirla(x, z, yaw) {
    if (this.rag) { this.rag.birak(); this.rag = null; } this.kal = this.o.kalkan || null; this.kalCan = this.kal ? (this.kal.tip === 'scutum' ? 150 : 105) * (this.o.kalkanK || 1) : 0; this.m.gizli = {}; this.bat = 0; this.cok_ = null;
    this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = 0; this.can = this.canM = this.o.can || 100; this.nefes = 1; this.denge = 1; this.hal = 'hazir'; this.t = 0; this.blok = 0; this.blokT = 9; this.isB = false; this.mv = [0, 0]; this.kos = 0; this.sira = null; this.eylem = null; this.zaman = Math.random() * 9;
    this.yay = { g: [0, 0, 0], gv: [0, 0, 0], k: [0, 0, 0], kv: [0, 0, 0], p: [0, 0, 0], pv: [0, 0, 0] }; this.etk = [0, 0, 0, 0]; this.alc = 0; this.rag = null; this.kar = null; this.korH = 0; this.dokunulmaz = 0; this.agda = 0; this.kombo = 0; this.elde = true; this.yorgun = 0;
    this.ay = { l: this.ayakYeni('l'), r: this.ayakYeni('r') }; this.sh = null; this.kh = null; this.izSil = true; this.silK = null; this.bakis = [0, 1.6 * this.s, 4]; this.poz(0.016);
  }
  ayakYeni(s) { const p = this.durus(s); return { p, y: this.yaw + this.ayYaw(s), bas: true, t: 0, h: 0 }; }
  don(v) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; } // yerel -> dünya yönü
  yer(v) { const d = this.don(v); return [d[0] + this.x, d[1], d[2] + this.z]; }
  ayYaw(s) { return s === 'l' ? .20 : -.72; }
  durus(s) { const k = this.s, g = this.genis || 0; if (this.hal === 'dinlen' || this.hal === 'selam' || this.hal === 'zafer') return this.yer(s === 'l' ? [.13 * k, 0, .09 * k] : [-.15 * k, 0, -.08 * k]); return this.yer(s === 'l' ? [.15 * k, 0, (.23 + g * .10) * k] : [-.17 * k, 0, -(.25 + g * .12) * k]); }
  get ayakta() { return !this.rag && this.hal !== 'oldu' && this.hal !== 'cokus'; }
  get oluyor() { return this.hal === 'oldu' || this.hal === 'cokus'; }
  get mesgul() { return ['vur', 'kac', 'tekme', 'sendele', 'dustu', 'kalk', 'oldu', 'ag', 'cokus'].includes(this.hal); }
  // ---------- komutlar ----------
  vur(tip, u, guc = 1) { // u: savuruş yönü (dövüşçü çerçevesi: +x sol, +y yukarı)
    const c = { tip, u: u ? norm([u[0], u[1], 0]) : [0, 0, 0], guc }; if (!this.ayakta || this.o.kilit) return false;
    if (this.hal === 'vur') { if (this.eylem.f !== 'kur') { this.sira = c; return true; } return false; }
    if (this.mesgul) return false; return this.vurBasla(c);
  }
  vurBasla(c) {
    if (this.uzak) this.nefes = Math.max(.3, this.nefes); if (this.nefes < .06) { this.yorgun = .6; return false; } const S = this.S, h = this.o.hiz || 1; this.nefes = Math.max(0, this.nefes - S.nef / 100 * (this.o.nefesK || 1)); this.hal = 'vur'; this.t = 0; this.kombo = this.sonVur && this.zaman - this.sonVur < .9 ? this.kombo + 1 : 0; this.isB = false;
    const yk = this.nefes < .15 ? 1.35 : 1; this.eylem = { ...c, f: 'kur', t: 0, kur: S.kur * (c.guc > 1 ? 1.7 : 1) * yk / h, vur: S.vur * yk / Math.sqrt(h), top: S.top / h, bas: this.sh ? { p: [...this.sh.p], q: [...this.sh.q] } : null, vurdu: false, el: this.cift && this.kombo % 2 ? 'l' : 'r' }; if (this.eylem.el === 'l') this.eylem.bas = this.kh && { p: [...this.kh.p], q: [...this.kh.q] }; this.dinle && this.dinle('basla', this); return true;
  }
  kac(dx, dz) { if (!this.ayakta || (this.mesgul && !(this.hal === 'vur' && this.eylem.f === 'top')) || this.nefes < .1) return false; const l = Math.hypot(dx, dz); if (l < .2) { dx = 0; dz = -1; } else { dx /= l; dz /= l; } this.hal = 'kac'; this.t = 0; this.nefes -= .16; this.dokunulmaz = .24; this.kacY = [dx, dz]; const d = this.don([dx, 0, dz]), v = 5.0; this.vx = d[0] * v; this.vz = d[2] * v; this.sira = null; this.dinle && this.dinle('kac', this); return true; }
  tekme() { if (!this.ayakta || this.mesgul || this.nefes < .12) return false; this.hal = 'tekme'; this.t = 0; this.nefes -= .15; this.tk = false; this.dinle && this.dinle('tekmeBasla', this); return true; }
  // ---------- darbe alma ----------
  tepki(o) { // yaylar ve savrulma: her ekranda aynı görünür
    const Yy = this.yay, l = this.don2(o.yon), g = o.guc, k = o.yer === 'kafa' ? 1 : .55;
    Yy.kv[0] += l[2] * g * 9 * k; Yy.kv[1] += l[0] * g * 7 * k; Yy.kv[2] -= l[0] * g * 8 * k; Yy.gv[0] += l[2] * g * 5; Yy.gv[1] += l[0] * g * 6; Yy.gv[2] -= l[0] * g * 4; Yy.pv[0] += l[0] * g * .8; Yy.pv[1] -= g * .7; Yy.pv[2] += l[2] * g * .8;
    this.vx += o.yon[0] * g * 1.5; this.vz += o.yon[2] * g * 1.5; this.sonDarbe = o;
  }
  darbe(o) { // {yon:[x,y,z] dünya, guc, yer:'kafa'|'govde'|..., hasar, sars, dus} ; yalnız dövüşçünün sahibi karar verir
    this.tepki(o); this.can = Math.max(0, this.can - (o.hasar || 0)); this.denge -= (o.sars || 0) / 100; let s = 'acidi';
    if (this.can <= 0) s = 'oldu'; else if (o.dus || (this.denge <= 0 && o.agir)) { this.denge = .5; s = 'dustu'; } else if (this.denge <= 0) { this.denge = .55; s = 'sendele'; }
    else if ((o.hasar || 0) > (this.o.dayan ?? 9) && !(this.hal === 'vur' && this.eylem.f === 'vur')) s = 'irkil';
    this.gec(o, s); return s;
  }
  uzakDarbe(o, s, can, denge) { this.tepki(o); this.can = can; this.denge = denge; this.gec(o, s); } // sonucu başka ekrandan gelen dövüşçü
  gec(o, s) {
    if (s === 'oldu') { this.can = 0; this.eylem = null; this.sira = null; this.isB = false; const t = o.agir && (o.dus || o.guc > 1.25) ? 0 : { kafa: .10 + Math.random() * .12, karin: .62, govde: .46, kolL: .42, kolR: .42 }[o.yer] ?? .24; this.cok_ = { o, t, yon: o.yon, v: clamp(o.guc, .5, 1.6) }; if (t < .05) this.dus(o, true); else { this.hal = 'cokus'; this.t = 0; } }
    else if (s === 'dustu') this.dus(o, false);
    else if (s === 'sendele') { this.hal = 'sendele'; this.t = 0; this.senT = .95; this.eylem = null; this.sira = null; this.isB = false; }
    else if (s === 'irkil' && !this.rag) { this.hal = 'sendele'; this.t = 0; this.senT = .30; this.eylem = null; this.sira = null; }
  }
  kalkanKir() { if (!this.kal) return false; this.kal = null; this.kalK = this.cift ? this.kalK : null; this.m.gizli.kalkan = 1; this.blok = 0; return true; }
  don2(d) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; }
  dus(o, son) { this.hal = son ? 'oldu' : 'dustu'; this.t = 0; this.eylem = null; this.sira = null; this.isB = false; this.rag = new Ragdoll(this, o, son); }
  // ---------- her kare ----------
  adim(dt) {
    this.zaman += dt; this.t += dt; this.dokunulmaz -= dt; this.yorgun -= dt; this.blokT += dt; const r = this.rakip, h = this.hal;
    if (h === 'cokus') { // vurulan önce ayakta kalmaya çalışır, birkaç adım sendeler, sonra dizleri boşalır
      const c = this.cok_, k = clamp(this.t / c.t, 0, 1); if (k >= 1) { const o = c.o; this.dus({ ...o, guc: o.guc * .55, sure: 1 }, true); return; }
      const w = this.don([Math.sin(this.zaman * 9) * .5, 0, 0]), hz = c.v * 1.5 * (1 - k * .5); this.vx += (c.yon[0] * hz + w[0] - this.vx) * Math.min(1, dt * 7); this.vz += (c.yon[2] * hz + w[2] - this.vz) * Math.min(1, dt * 7); this.x += this.vx * dt; this.z += this.vz * dt; this.blok *= Math.exp(-9 * dt); this.yaylar(dt); this.poz(dt); return;
    }
    if (this.rag) { if (this.rag.uyku && this.hal === 'oldu') { if (this.bat) this.batir(); return; } this.rag.adim(dt); this.rag.oku(this); const p = this.m.P[this.J.pelvis]; this.x = p[0]; this.z = p[2]; this.vx = this.vz = 0; if (h === 'dustu' && this.t > (this.o.kalkma || 1.25) && this.rag.durgun) { this.kalkBas(); } this.silahKonum(); return; }
    if (h === 'sendele' && this.t > this.senT) { this.hal = 'hazir'; } if (h === 'ag' && this.t > this.agda) this.hal = 'hazir'; if (h === 'kac' && this.t > .40) this.hal = 'hazir'; if (h === 'kalk' && this.t > 1.25) { this.hal = 'hazir'; this.kar = null; }
    if (h === 'tekme') { if (this.t > .19 && !this.tk) { this.tk = true; this.dinle && this.dinle('tekme', this); } if (this.t > .62) this.hal = 'hazir'; }
    if (h === 'vur') this.vurAdim(dt);
    const serb = this.hal === 'hazir'; const b = this.isB && (serb) && this.nefes > .02 ? 1 : 0; if (b && this.blok < .3 && !this.blokB) { this.blokT = 0; } this.blokB = b; this.blok += (b - this.blok) * Math.min(1, dt * (b ? 17 : 10));
    this.nefes = clamp(this.nefes + dt * (this.hal === 'vur' || this.hal === 'kac' ? 0 : b ? .10 : .27) * (this.o.nefesD || 1), 0, 1); this.denge = Math.min(1, this.denge + dt * (b ? .06 : .13));
    // yürüme
    const sp = (this.o.yuru || 2.15) * this.s, mx = this.mv[0], mz = this.mv[1]; let kk = serb ? 1 - .45 * this.blok : h === 'vur' ? .30 : h === 'sendele' ? .10 : 0; if (this.nefes < .1) kk *= .75; const d = this.don([mx * sp * .92 * kk, 0, mz * (mz > 0 ? sp * (1.12 + .75 * this.kos) : sp * .82) * kk]); const iv = h === 'kac' ? 2.4 : h === 'sendele' ? 4.2 : 8.5; this.vx += (d[0] - this.vx) * Math.min(1, dt * iv); this.vz += (d[2] - this.vz) * Math.min(1, dt * iv); this.x += this.vx * dt; this.z += this.vz * dt;
    if (r && !['dustu', 'oldu', 'cokus'].includes(this.hal) && this.hal !== 'zafer' && this.hal !== 'dinlen') { let e = Math.atan2(r.x - this.x, r.z - this.z) - this.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const tr = (h === 'vur' && this.eylem ? (this.eylem.f === 'kur' ? 3.2 : 1.0) : h === 'sendele' ? 1.2 : 5.5); this.yaw += clamp(e * 9, -tr, tr) * dt; }
    this.yaylar(dt); this.poz(dt);
    if (this.kar) { const k = yum(this.t / .62); if (k < 1) this.harman(this.kar, k); else this.kar = null; this.silahKonum(); }
    this.m.yaz && 0;
  }
  batir() { this.rag.oku(this); const P = this.m.P; for (let i = 0; i < P.length; i++) P[i] = [P[i][0], P[i][1] - this.bat, P[i][2]]; this.m.yaz(); }
  yaylar(dt) { const y = this.yay; for (const [a, v, K, D] of [['g', 'gv', 130, 15], ['k', 'kv', 170, 15], ['p', 'pv', 120, 16]]) for (let i = 0; i < 3; i++) { y[v][i] += (-K * y[a][i] - D * y[v][i]) * dt; y[a][i] = clamp(y[a][i] + y[v][i] * dt, -.75, .75); } }
  vurAdim(dt) {
    const e = this.eylem; e.t += dt;
    if (e.f === 'kur' && e.t >= e.kur) { e.f = 'vur'; e.t -= e.kur; this.dinle && this.dinle('savur', this); this.izSil = true; const r = this.rakip; if (r) { const ux = Math.sin(this.yaw), uz = Math.cos(this.yaw), m = Math.hypot(r.x - this.x, r.z - this.z), ist = clamp(m - this.S.erim * .80 * this.s, 0, e.tip === 'sap' ? .95 : .70); this.vx = ux * ist * 5.6; this.vz = uz * ist * 5.6; } }
    if (e.f === 'vur' && e.t >= e.vur) { e.f = 'top'; e.t = 0; this.sonVur = this.zaman; this.dinle && this.dinle('bitti', this); }
    if (e.f === 'top') { if (this.sira && e.t > e.top * .22) { const c = this.sira; this.sira = null; if (this.vurBasla(c)) return; } if (e.t >= e.top) { this.hal = 'hazir'; this.eylem = null; } }
  }
  sek(k = 1) { const e = this.eylem; if (!e) return; e.f = 'top'; e.t = 0; e.sek = k; e.sekF = this.faz; this.sonVur = this.zaman; } // silah kalkana çarptı, geri teper
  // ---------- duruş hesabı ----------
  silahHedef(el = 'r') { // {p,q} dövüşçü çerçevesinde
    const s = this.s, S = this.S, z = this.zaman, sg = el === 'r' ? 1 : -1, nf = Math.sin(z * 1.9) * .008 + (1 - this.nefes) * Math.sin(z * 5.2) * .012; let p, yn, kn; const b = this.blok;
    if (S.mizrak) { const it = S.iki ? 0 : 1; p = lerp3([-.30, (it ? 1.22 : 1.02) + nf, it ? .02 : -.10], [-.28, (it ? 1.32 : 1.18), .02], b); yn = lerp3([.10, it ? -.06 : .16, 1], [.55, .55, .75], S.iki ? b : 0); kn = [0, -1, 0]; }
    else { const kl = this.cift || !this.kal; p = lerp3([-.31, 1.10 + nf, .24], [-.33, 1.16, .06], b * (kl ? 0 : 1)); yn = lerp3([.16, .42, .90], [.10, .62, .78], b); kn = [.15, -.9, .4]; if (kl) { p = lerp3(p, [-.10, 1.34, .40], b); yn = lerp3(yn, [.75, .66, .10], b); if (el === 'l') { p = lerp3([-.24, 1.02 + nf, .42], [-.08, 1.24, .46], b); yn = lerp3([.22, .50, .84], [.75, .66, .12], b); } } }
    if (this.hal === 'zafer' || this.hal === 'selam') { const k = yum(this.t * 1.6); if (el === 'r' || this.hal === 'zafer') { p = lerp3(p, [-.36, 1.98 + Math.sin(z * 5) * .03, .12], k); yn = lerp3(yn, [-.10, 1, .12], k); } }
    if (this.hal === 'dinlen') { p = [-.40, .90 + nf, .06]; yn = [-.16, -.62, .72]; kn = [0, -.7, -.7]; }
    if (this.hal === 'cokus') { const k = yum(this.t / this.cok_.t * 1.6); p = lerp3(p, [-.46, .82, .10], k); yn = lerp3(yn, [-.45, -.35, .8], k); }
    if (this.hal === 'sendele' || this.hal === 'ag') { const k = yum(Math.min(this.t * 7, (this.senT || 1) * 5 - this.t * 5)); p = lerp3(p, [-.52, 1.02, .10], k); yn = lerp3(yn, [-.5, .5, .7], k); }
    let P = mul(p, s), y = norm(yn), k = norm(mad(kn, y, -dot(kn, y))); if (sg < 0) { P[0] *= -1; y = [-y[0], y[1], y[2]]; k = [-k[0], k[1], k[2]]; } return { p: P, q: qbasis(k, y, cross(k, y)) };
  }
  savurPoz(e, f) { // f: -1.95 (kurma) .. +1.5 (devam)
    const s = this.s, u = e.u, sg = e.el === 'l' ? -1 : 1, S = this.S;
    if (e.tip === 'sap') { const k = f, h = e.yuk ?? 1.25; const p = lerp3(S.mizrak ? [-.33, 1.24, -.36] : [-.36, 1.12, -.12], S.mizrak ? [-.10, 1.30, .62] : [-.06, 1.30, .72], k), y = norm([.05 + .06 * (1 - k), (h - 1.28) * .5 * k + .04, 1]), kn = [0, -1, 0], x = norm(mad(kn, y, -dot(kn, y))); return { p: [p[0] * s * sg, p[1] * s, p[2] * s], q: qbasis(x, y, cross(x, y)) }; }
    const uz = S.mizrak ? .80 : 1, a = f * uz, ps = a * .74, F = [0, -.06, 1], c = [-.13 * sg, 1.27, .06], R = S.mizrak ? .40 : .49;
    let p = add(c, mul(add(mul(F, Math.cos(ps)), mul(u, Math.sin(ps))), R)); p[2] = Math.max(p[2], -.12); if (a < -.6 && Math.abs(p[0]) < .2) p[0] += (-.16 * sg) * yum((-a - .6)); 
    const y = norm(add(mul(F, Math.cos(a)), mul(u, Math.sin(a)))), t = norm(add(mul(F, -Math.sin(a)), mul(u, Math.cos(a)))), x = norm(mad(t, y, -dot(t, y))); return { p: mul(p, s), q: qbasis(x, y, cross(x, y)) };
  }
  silahAn(el = 'r') { // eylemle birlikte anlık silah pozu + faz
    const g = this.silahHedef(el), e = this.eylem; this.faz = 0; if (this.hal !== 'vur' || !e || e.el !== el) return g; const A = -1.95, B = 1.45, kar = (a, b, k) => ({ p: lerp3(a.p, b.p, k), q: qslerp(a.q, b.q, k) }); const sap = e.tip === 'sap', bas = sap ? 0 : A * (e.guc > 1 ? 1.12 : 1), son = sap ? 1 : B;
    if (e.f === 'kur') { const k = yum(e.t / e.kur), h = this.savurPoz(e, bas); this.faz = bas * k; e.k = -k; return kar(e.bas || g, h, k); }
    if (e.f === 'vur') { const k = clamp(e.t / e.vur, 0, 1), q = k < .5 ? 2 * k * k * .92 + k * .08 : 1 - (1 - k) * (1 - k) * 1.6 - .0 * k; const f = bas + (son - bas) * clamp(q, 0, 1); this.faz = f; e.k = -1 + 2 * clamp(q, 0, 1); return this.savurPoz(e, f); }
    const k = yum((e.t / e.top - .10) / .90); if (e.sek) { const f = e.sekF - .75 * e.sek * Math.sin(Math.min(1, e.t / .16) * PI / 2) * (sap ? .5 : 1); this.faz = f * (1 - k); e.k = (sap ? .3 : f / 1.6) * (1 - k); return kar(this.savurPoz(e, sap ? Math.max(0, f) : f), g, k); }
    const f = son + (sap ? 0 : .22) * Math.sin(Math.min(1, e.t / .12) * PI / 2); this.faz = f * (1 - k); e.k = 1 - k; return kar(this.savurPoz(e, sap ? 1 - .1 * k : f), g, k);
  }
  kalkanHedef() {
    const s = this.s, z = this.zaman, b = this.blok, g = this.kal, u = this.savun || [0, 0]; if (!g) return null; const uzun = g.tip === 'scutum', K = this.eylem ? this.eylem.k || 0 : 0; let p = uzun ? [.20, 1.02, .40] : [.22, 1.16, .44], n = uzun ? [.16, .02, 1] : [.22, .06, 1];
    p = lerp3(p, uzun ? [.03 + u[0] * .10, 1.14 + u[1] * .13, .47] : [.0 + u[0] * .24, 1.24 + u[1] * .27, .56], b); n = lerp3(n, [u[0] * .25, u[1] * .30 + .04, 1], b); p[1] += Math.sin(z * 1.9 + .6) * .006;
    if (this.hal === 'vur') { const v = Math.max(0, K); p = add(p, [.08 * K + .16 * v, -.05 * K, -.24 * v]); n = add(n, [1.05 * v, 0, 0]); } if (this.hal === 'tekme') { const k = Math.sin(clamp(this.t / .5, 0, 1) * PI); p = add(p, [.12 * k, .05 * k, -.08 * k]); }
    if (this.hal === 'sendele' || this.hal === 'ag') { const k = yum(Math.min(this.t * 7, (this.senT || 1) * 5 - this.t * 5)); p = lerp3(p, [.50, .95, .12], k); n = lerp3(n, [.9, .1, .5], k); } if (this.hal === 'cokus') { const k = yum(this.t / this.cok_.t * 1.4); p = lerp3(p, [.46, .72, .10], k); n = lerp3(n, [.9, .3, .4], k); } if (['zafer', 'dinlen', 'selam'].includes(this.hal)) { const k = this.hal === 'dinlen' ? 1 : yum(this.t * 1.6); p = lerp3(p, uzun ? [.44, .80, .06] : [.46, .90, .06], k); n = lerp3(n, [1, 0, .45], k); }
    const kk = this.kSar || 0; p[2] -= kk * .12; n = add(n, [0, kk * .2, 0]); const N = norm(n), up = norm(mad([.0, 1, 0], N, -N[1])); return { p: mul(p, s), q: qbasis(cross(up, N), up, N) };
  }
  poz(dt) {
    const M = this.m, J = this.J, R = M.R, P = M.P, H = M.H, s = this.s, e = this.eylem, y = this.yay, Q = qaxis(Y, this.yaw), z = this.zaman; const sil = this.silahAn('r'), sl2 = this.cift ? this.silahAn('l') : null, fz = this.hal === 'vur' && e ? e.k || 0 : 0; if (this.hal === 'vur' && e) { /* faz son el içindir */ }
    const u = e ? e.u : [0, 0, 0], sap = e && e.tip === 'sap', kay = 1 - Math.min(1, Math.abs(fz)); this.kSar = Math.max(0, (this.kSar || 0) - dt * 5);
    // hedef gövde açıları: [öne eğilme, burulma, yana yatma]
    let tw = -.30, bel = [.13, 0, 0], pw = -.42, cok = .075; const nf = Math.sin(z * 1.9) * .012 * (1 + 2.5 * (1 - this.nefes));
    if (this.hal === 'vur') { if (sap) { tw += fz < 0 ? -.35 * -fz : .75 * fz; bel[0] += .18 * Math.max(0, fz); pw += .30 * fz; cok += .05 * Math.max(0, fz); } else { const sg = e.el === 'l' ? .8 : 1; tw += .78 * fz * u[0] * sg + (.25 * Math.max(0, fz)); pw += .34 * clamp(fz * 1.3 + .15, -1, 1) * u[0]; bel[0] += -.34 * fz * u[1] + .05; bel[2] += -.16 * fz * u[0]; cok += .045 * (1 - kay) + .06 * Math.max(0, -u[1] * fz); } }
    bel[0] += .10 * this.blok; cok += .055 * this.blok; pw += .10 * this.blok;
    if (this.hal === 'kac') { const k = Math.sin(clamp(this.t / .38, 0, 1) * PI); cok += .17 * k; bel[0] += .30 * k * this.kacY[1] + .12 * k; bel[2] += -.38 * k * this.kacY[0]; }
    if (this.hal === 'tekme') { const k = Math.sin(clamp(this.t / .5, 0, 1) * PI); bel[0] -= .38 * k; tw += .35 * k; pw += .55 * k; }
    if (this.hal === 'sendele') { const k = clamp((this.senT - this.t) * 4, 0, 1) * Math.min(1, this.t * 9); cok += .09 * k; bel[0] += (Math.sin(z * 7) * .10 + .05) * k; bel[2] += Math.sin(z * 5.1) * .16 * k; }
    if (this.hal === 'cokus') { const c = this.cok_, k = yum(this.t / c.t), l = this.don2(c.yon), krn = c.o.yer === 'karin' || c.o.yer === 'govde'; cok += .30 * k * k; bel[0] += krn ? .62 * k : .25 * l[2] * k; bel[2] += -.30 * l[0] * k + Math.sin(z * 8) * .10 * k; tw += l[0] * .25 * k; }
    if (this.hal === 'ag') { cok += .10; bel[0] += .2 + Math.sin(z * 9) * .07; bel[2] += Math.sin(z * 11) * .09; }
    if (this.hal === 'zafer') { bel[0] -= .22; tw = 0; pw = 0; cok = .01; } if (this.hal === 'selam') { tw = .05; pw = -.1; cok = .02; bel[0] = 0; } if (this.hal === 'dinlen') { tw = -.10; pw = -.16; cok = .012; bel[0] = .02; }
    if (this.hal === 'kalk') cok += .40 * (1 - yum((this.t - .45) / .7)); this.dm = this.dm || [tw, ...bel, pw, cok]; const hd = [tw, ...bel, pw, cok], kk = Math.min(1, dt * (this.hal === 'vur' ? 30 : 11)); for (let i = 0; i < 6; i++) this.dm[i] += (hd[i] - this.dm[i]) * kk; [tw, bel[0], bel[1], bel[2], pw, cok] = this.dm;
    // ayaklar
    this.genis = clamp(cok * 5 - .3, 0, 1) + (sap ? Math.max(0, fz) : 0) * .8; this.ayaklar(dt); const A = this.ay; const ad = Math.hypot(A.l.p[0] - A.r.p[0], A.l.p[2] - A.r.p[2]), hiz = Math.hypot(this.vx, this.vz); const orX = (A.l.p[0] + A.r.p[0]) / 2, orZ = (A.l.p[2] + A.r.p[2]) / 2; const f1 = Math.sin(this.yaw), f3 = Math.cos(this.yaw);
    let px = git(this.x, orX, .35), pz = git(this.z, orZ, .35); const lr = this.don([y.p[0], 0, y.p[2]]); px += lr[0] * .25; pz += lr[2] * .25; if (this.hal === 'vur') { const k = (sap ? .16 : .10) * Math.max(0, fz) - .06 * Math.max(0, -fz); px += f1 * k; pz += f3 * k; }
    const U = this.uz.thighl, bacak = U.L1 + U.L2; let ph = H[J.pelvis][1] - cok * 1.55 * s - ad * ad * .10 + (A.l.h + A.r.h) * .22 + y.p[1] * .15 + nf * .4 - Math.min(.03, hiz * .012); const yoH = Math.sqrt(Math.max(.05, (bacak * .992) ** 2 - Math.min(.55, ad * .56) ** 2)) + this.ayH - (H[J.thigh_l][1] - H[J.pelvis][1]); ph = Math.min(ph, yoH);
    const lv = this.don2([this.vx, 0, this.vz]); const eg = [clamp(lv[2] * .045, -.12, .16), 0, clamp(-lv[0] * .035, -.1, .1)];
    R[J.pelvis] = qmul(Q, qmul(qaxis(Y, pw), qexp([bel[0] * .35 + eg[0] + y.g[0] * .25, 0, bel[2] * .4 + eg[2]]))); P[J.pelvis] = [px, ph, pz];
    const gq = qmul(Q, qmul(qaxis(Y, pw + tw * .9 + y.g[1] * .8), qexp([bel[0] + eg[0] * 1.2 + y.g[0] + nf, 0, bel[2] + eg[2] + y.g[2]]))); this.fk(J.spine_01, qslerp(R[J.pelvis], gq, .33)); this.fk(J.spine_02, qslerp(R[J.pelvis], gq, .68)); this.fk(J.spine_03, gq);
    // baş: rakibe bak
    const r = this.rakip; let bk = this.hal === 'zafer' || !r ? this.yer([Math.sin(z * .5) * 3, 4.2, 6]) : [r.m.P[r.J.head][0], r.m.P[r.J.head][1] - .06 - (r.rag ? .0 : .05), r.m.P[r.J.head][2]]; this.bakis = lerp3(this.bakis, bk, Math.min(1, dt * 7)); const hp = add(P[J.spine_03], qrot(gq, sub(H[J.head], H[J.spine_03]))), dn = qrot(qconj(gq), norm(sub(this.bakis, hp))); let ya = Math.atan2(dn[0], dn[2]), pi = -Math.asin(clamp(dn[1], -1, 1)); ya = clamp(ya, -1.15, 1.15); pi = clamp(pi, -.55, .6);
    const kq = qmul(gq, qmul(qaxis(Y, ya + y.k[1]), qexp([pi + y.k[0] + .05, 0, y.k[2]]))); this.fk(J.neck_01, qslerp(gq, kq, .45)); this.fk(J.head, kq);
    // kollar
    const kh = this.cift ? sl2 : this.S.iki ? null : this.kalkanHedef(), dn_ = h => h && { p: this.yer(h.p), q: qmul(Q, h.q) }; let sw = dn_(sil), kw = dn_(kh); const on = lerp3([px, 0, pz], [this.x, 0, this.z], 1); const kd = [px - this.x, 0, pz - this.z]; for (const h of [sw, kw]) if (h) { h.p = add(h.p, mul(kd, .8)); h.p[1] += (ph - H[J.pelvis][1]) * .75 + y.p[1] * .1; const g3 = this.don([y.g[1] * .25, 0, y.g[0] * .30]); h.p = add(h.p, g3); }
    if (this.S.iki) { const d = qrot(sw.q, Y), sp = add(P[J.spine_03], qrot(gq, sub(H[J.upperarm_l], H[J.spine_03]))); let g = add(sw.p, mul(d, .52 * s)); const l = len(sub(g, sp)); if (l > .56 * s) g = add(sw.p, mul(d, .36 * s)); kw = { p: g, q: qmul(sw.q, [0, 0, 0, 1]) }; }
    sw = this.kol('r', sw, gq); if (kw) kw = this.kol('l', kw, gq); else this.kol('l', { p: this.yer([.30 * s, 1.06 * s + this.blok * .12, (.26 + .1 * this.blok) * s]), q: qmul(Q, qaxis(X, .9)) }, gq);
    this.sh = sil; this.kh = sl2; this.silK = sw; this.kalK = this.cift || this.kal ? kw : null; this.silahYaz();
    // bacaklar
    for (const k of 'lr') { const a = A[k]; let t = [a.p[0], this.ayH + a.h, a.p[2]], yw = a.y, pt = a.h * 1.6; if (this.hal === 'tekme' && k === 'r') { const q = this.t < .19 ? yum(this.t / .19) : 1 - yum((this.t - .24) / .32); const h = this.yer([-.02, .98 * s, .82 * s]), c = this.yer([-.12, .75 * s, .12]); t = q < .5 ? lerp3(t, c, q * 2) : lerp3(c, h, q * 2 - 1); if (this.t > .24) t = lerp3([a.p[0], this.ayH, a.p[2]], h, q); pt = -.75 * q; yw = git(yw, this.yaw, q); } this.bacak(k, t, yw, pt); }
    this.etek(dt); M.yaz();
  }
  fk(b, q) { const M = this.m, p = M.par[b]; M.R[b] = q; M.P[b] = add(M.P[p], qrot(M.R[p], sub(M.H[b], M.H[p]))); }
  iki(ad, k, a, b, c, hed, kutup) { // iki kemikli ters kinematik
    const M = this.m, U = this.uz[ad + k], A = M.P[a]; let t = sub(hed, A), L = len(t); const D = Math.min(L, (U.L1 + U.L2) * .997); t = mul(t, 1 / (L || 1)); const cs = clamp((U.L1 * U.L1 + D * D - U.L2 * U.L2) / (2 * U.L1 * D), -1, 1), pl = norm(mad(kutup, t, -dot(kutup, t))), B = add(A, add(mul(t, U.L1 * cs), mul(pl, U.L1 * Math.sqrt(1 - cs * cs)))), C = add(A, mul(t, D)), d0 = sub(B, A), d1 = sub(C, B); let n = cross(d0, d1); n = len(n) < 1e-5 ? cross(d0, pl) : n; n = norm(n); if (dot(n, cross(pl, t)) * -1 < 0 && 0) n = mul(n, -1);
    M.R[a] = qmul(taban(d0, n), U.q0); M.R[b] = qmul(taban(d1, n), U.q1); M.P[b] = B; M.P[c] = C; return C;
  }
  kol(k, h, gq) {
    const M = this.m, J = this.J, E = this.el[k], sg = k === 'l' ? 1 : -1, cl = J['clavicle_' + k], ua = J['upperarm_' + k], la = J['lowerarm_' + k], ha = J['hand_' + k]; const Rh = qmul(h.q, E.q); let bil = sub(h.p, qrot(Rh, E.m));
    // köprücük: kol yukarı/ileri uzanınca omuz da gider
    const om = add(M.P[J.spine_03], qrot(gq, sub(M.H[ua], M.H[J.spine_03]))), d = qrot(qconj(gq), sub(bil, om)), yk = clamp(d[1] * .7 + .12, -.1, .42), il = clamp(d[2] * .55 - .1, -.18, .30); this.fk(cl, qmul(gq, qexp([0, -sg * il, sg * yk]))); this.fk(ua, M.R[cl]);
    const kt = qrot(gq, norm([sg * (.75 + Math.max(0, d[1])), -.75, -.55])); const C = this.iki('upperarm', k, ua, la, ha, bil, kt); M.R[ha] = Rh; const kay = sub(C, bil);
    // ön kol burulması
    const dl = norm(sub(C, M.P[la])), rel = qmul(Rh, qconj(M.R[la])); let tw = 2 * Math.atan2(dot([rel[0], rel[1], rel[2]], dl), rel[3]); if (tw > PI) tw -= 2 * PI; if (tw < -PI) tw += 2 * PI; tw = clamp(tw, -2.4, 2.4); M.R[la] = qmul(qaxis(dl, tw * .55), M.R[la]); return { p: add(h.p, kay), q: h.q };
  }
  bacak(k, t, yw, pt) { const M = this.m, J = this.J, sg = k === 'l' ? 1 : -1; this.fk(J['thigh_' + k], M.R[J.pelvis]); const f = [Math.sin(yw), 0, Math.cos(yw)], pl = add(f, mul(this.don([sg, 0, 0]), .18)); this.iki('thigh', k, J['thigh_' + k], J['calf_' + k], J['foot_' + k], t, pl); M.R[J['foot_' + k]] = qmul(qaxis(Y, yw - sg * .10), qaxis(X, pt)); }
  ayaklar(dt) {
    const hz = Math.hypot(this.vx, this.vz), s = this.s; for (const k of 'lr') {
      const a = this.ay[k], o = this.ay[k === 'l' ? 'r' : 'l'], id = this.durus(k), on = .17; const hx = id[0] + this.vx * on, hz_ = id[2] + this.vz * on, yy = this.yaw + this.ayYaw(k) * (hz > 2.6 ? .4 : 1);
      if (a.bas) { const d = Math.hypot(hx - a.p[0], hz_ - a.p[2]); let dy = yy - a.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const es = (hz > .25 ? .15 : .11) * s; if ((d > es || Math.abs(dy) > .55) && o.bas && !(this.hal === 'tekme' && k === 'l') && (a.oncelik || d >= Math.hypot(this.durus(k === 'l' ? 'r' : 'l')[0] + this.vx * on - o.p[0], this.durus(k === 'l' ? 'r' : 'l')[2] + this.vz * on - o.p[2]) - .04)) { a.bas = false; a.t = 0; a.f = [...a.p]; a.fy = a.y; a.sr = clamp(.30 - hz * .045, .15, .30); a.yk = clamp(.045 + d * .13, .05, .17) * s; } }
      else { a.t += dt / a.sr; const q = yum(a.t); a.p[0] = git(a.f[0], hx + this.vx * a.sr * (1 - q) * .3, q); a.p[2] = git(a.f[2], hz_ + this.vz * a.sr * (1 - q) * .3, q); let dy = yy - a.fy; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.y = a.fy + dy * q; a.h = Math.sin(Math.min(1, a.t) * PI) * a.yk; if (a.t >= 1) { a.bas = true; a.h = 0; this.dinle && this.dinle('adim', this, [a.p[0], 0, a.p[2], a.y, hz, k]); } }
    }
  }
  etek(dt) { // kumaş sarkaçları: bacak ittirir, hız geride bırakır
    const M = this.m, J = this.J, qi = qconj(M.R[J.pelvis]), a = k => { const d = qrot(qi, norm(sub(M.P[J['calf_' + k]], M.P[J['thigh_' + k]]))); return Math.atan2(d[2], -d[1]); }, l = a('l'), r = a('r'), v = qrot(qi, [this.vx, 0, this.vz]), g = qrot(qi, [0, -1, 0]), ag = Math.atan2(g[2], -g[1]); const E = this.etk; let hf = Math.max(ag - v[2] * .05, Math.max(l, r) * .50 + .02), hb = Math.min(ag - v[2] * .07, Math.min(l, r) * .55 - .02);
    E[1] += ((hf - E[0]) * 190 - E[1] * 13) * dt; E[0] += E[1] * dt; if (E[0] < Math.max(l, r) * .42) { E[0] = Math.max(l, r) * .42; E[1] = Math.max(0, E[1]); } E[3] += ((hb - E[2]) * 170 - E[3] * 12) * dt; E[2] += E[3] * dt; E[0] = clamp(E[0], -.3, 1.7); E[2] = clamp(E[2], -1.4, .4); this.fk(J.etek_on, qmul(M.R[J.pelvis], qaxis(X, -E[0]))); this.fk(J.etek_ar, qmul(M.R[J.pelvis], qaxis(X, -E[2])));
  }
  silahYaz() { const M = this.m, J = this.J; if (this.silK && this.elde) { M.P[J.silah] = this.silK.p; M.R[J.silah] = this.silK.q; } if (this.kalK && this.elde) { M.P[J.kalkan] = this.kalK.p; M.R[J.kalkan] = this.kalK.q; } }
  silahKonum() { const M = this.m, J = this.J; this.silK = { p: M.P[J.silah], q: M.R[J.silah] }; if (this.kal || this.cift) this.kalK = { p: M.P[J.kalkan], q: M.R[J.kalkan] }; M.yaz(); }
  namlu(el = 'r') { const k = el === 'r' ? this.silK : this.kalK; return [add(k.p, qrot(k.q, [0, this.S.dip, 0])), add(k.p, qrot(k.q, [0, this.S.uz, 0]))]; }
  kopya() { return { R: this.m.R.map(q => [...q]), P: this.m.P.map(p => [...p]) }; }
  kalkBas() { this.kar = this.kopya(); this.rag.birak(); this.rag = null; this.hal = 'kalk'; this.t = 0; const p = this.m.P[this.J.pelvis]; this.x = p[0]; this.z = p[2]; const r = this.rakip; if (r) this.yaw = Math.atan2(r.x - this.x, r.z - this.z); this.ay = { l: this.ayakYeni('l'), r: this.ayakYeni('r') }; this.denge = .8; this.dm = null; this.elde = true; for (const k in this.yay) this.yay[k] = [0, 0, 0]; this.dokunulmaz = .9; }
  harman(K, k) { // yerden kalkarken ragdoll duruşundan karış
    const M = this.m, J = this.J; const R = M.R.map((q, i) => qslerp(K.R[i], q, k)), pp = lerp3(K.P[J.pelvis], M.P[J.pelvis], k), sP = [M.P[J.silah], M.P[J.kalkan]]; M.R = R; M.P[J.pelvis] = pp; for (const i of M.sira) if (i !== J.pelvis) this.fk(i, R[i]); M.P[J.silah] = lerp3(K.P[J.silah], sP[0], k); M.P[J.kalkan] = lerp3(K.P[J.kalkan], sP[1], k); M.R[J.silah] = R[J.silah]; M.R[J.kalkan] = R[J.kalkan]; M.yaz();
  }
  // vücut kapsülleri (darbe için)
  kapsul() {
    const P = this.m.P, J = this.J, s = this.s, h = P[J.head], hq = this.m.R[J.head]; return [
      { n: 'kafa', a: add(h, qrot(hq, [0, .02 * s, .02 * s])), b: add(h, qrot(hq, [0, .10 * s, .03 * s])), r: .115 * s }, { n: 'govde', a: P[J.spine_02], b: lerp3(P[J.spine_03], P[J.neck_01], .7), r: .165 * s }, { n: 'karin', a: P[J.pelvis], b: P[J.spine_02], r: .15 * s },
      { n: 'kolR', a: P[J.upperarm_r], b: P[J.lowerarm_r], r: .06 * s }, { n: 'kolR', a: P[J.lowerarm_r], b: P[J.hand_r], r: .05 * s }, { n: 'kolL', a: P[J.upperarm_l], b: P[J.lowerarm_l], r: .06 * s }, { n: 'kolL', a: P[J.lowerarm_l], b: P[J.hand_l], r: .05 * s },
      { n: 'uylukL', a: P[J.thigh_l], b: P[J.calf_l], r: .085 * s }, { n: 'uylukR', a: P[J.thigh_r], b: P[J.calf_r], r: .085 * s }, { n: 'baldirL', a: P[J.calf_l], b: P[J.foot_l], r: .06 * s }, { n: 'baldirR', a: P[J.calf_r], b: P[J.foot_r], r: .06 * s }];
  }
}
