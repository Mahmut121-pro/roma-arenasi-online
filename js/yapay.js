// Rakip aklı: mesafe tutar, açık arar, hamleni görünce gerçek bir insan kadar gecikerek tepki verir.
const R = Math.random;
export class Akil {
  constructor(d, a) { this.d = d; this.a = a; this.t = 0; this.sal = 1.1 + R() * .6; this.yon = R() < .5 ? 1 : -1; this.yt = 1; this.blT = 0; this.gor = null; this.bask = 0; this.agT = 5 + R() * 3; this.ist = 2.4; }
  adim(dt, oyun) {
    const d = this.d, r = d.rakip, a = this.a, S = d.S; this.t += dt; this.sal -= dt; this.yt -= dt; this.blT -= dt; this.agT -= dt; if (!d.ayakta || !r) { d.mv = [0, 0]; return; } const m = Math.hypot(r.x - d.x, r.z - d.z), er = S.erim * d.s;
    if (!r.ayakta) { d.isB = false; const u = m < 2.6 ? -.5 : 0; d.mv = [this.yon * .35, u]; return; }
    // tehdidi gör
    const e = r.eylem; if (r.hal === 'vur' && e && e.f === 'kur' && this.gor !== e) { this.gor = e; const uz = m < r.S.erim * r.s + .75; if (uz) { const z = R(), g = a.ref * (.75 + R() * .5); this.tep = z < a.blok ? 'b' : z < a.blok + a.kac ? 'k' : null; this.tepT = g; this.tepU = e; if (d.hal === 'vur' && R() < .7) this.tep = null; } }
    if (this.tep) { this.tepT -= dt; if (this.tepT <= 0) { if (this.tep === 'b' && (d.kal || d.cift)) { d.isB = true; this.blT = .35 + R() * .4; const u = this.tepU.u; d.savun = [-u[0] * -1 * .9 * (R() < .85 ? 1 : -1), -u[1] * .9]; } else if (this.tep === 'k') d.kac(R() < .5 ? 1 : -1, R() < .5 ? -.6 : .1); this.tep = null; } }
    if (this.blT <= 0 && d.isB) { d.isB = false; if (R() < .35 + a.sal * .4 && m < er + .5) this.sal = Math.min(this.sal, .06); }
    // mesafe
    if (this.yt <= 0) { this.yt = .8 + R() * 1.6; if (R() < .45) this.yon *= -1; this.ist = er * (R() < a.sal ? .92 : 1.35) + R() * .35 + (d.nefes < .3 ? .9 : 0); if (R() < .12) this.yon = 0; }
    if (r.S.erim * r.s > er * 1.25 && this.ist > er * .85) this.ist = er * (.72 + R() * .15); const f = m - this.ist; let mz = f > .15 ? Math.min(1, f * 1.6) : f < -.25 ? Math.max(-1, f * 1.8) : 0; d.kos = m > 4.5 ? 1 : 0; d.mv = [this.yon * (m < 5 ? .62 : .2), mz];
    // ağ
    if (d.o.ag && this.agT <= 0 && m > 2.3 && m < 5.5 && d.hal === 'hazir') { this.agT = 8 + R() * 5; oyun.agAt(d, r); this.sal = 1.0; return; }
    // kalabalıkta sıra bekle: aynı kişiye aynı anda herkes saldırmaz
    if (oyun.sira && this.sal <= 0 && !oyun.sira(d)) { this.sal = .25 + R() * .35; this.ist = er + .9 + R() * .5; this.yt = .6; return; }
    // saldırı
    if (this.sal <= 0 && d.hal === 'hazir' && !d.isB && m < er + .85 && d.nefes > .18) {
      if (r.blok > .6) this.bask += .35; else this.bask *= .6; if (m < 1.5 && (this.bask > .8 || (r.isB && R() < .25)) && R() < .7) { this.bask = 0; if (d.tekme()) { this.sal = .5; return; } }
      this.hamle(m, er); const zor = r.hal === 'sendele' ? .4 : 1; this.sal = ((1.55 - a.sal) * (.55 + R() * .9)) * zor + .25; if (R() < a.zin) this.sal = Math.min(this.sal, S.kur + S.vur + .06), this.zin = 1;
    } else if (this.sal <= 0 && this.zin && d.hal === 'vur' && d.eylem.f !== 'kur') { this.hamle(m, er); this.zin = R() < this.a.zin * .5; this.sal = .5 + R() * .8 * (1.4 - a.sal); }
    // aldatma
    if (d.hal === 'vur' && d.eylem.f === 'kur' && d.eylem.ald && d.eylem.t > d.eylem.kur * .7) { d.hal = 'hazir'; d.eylem = null; this.sal = .12 + R() * .2; }
  }
  hamle(m, er) {
    const d = this.d, a = this.a, S = d.S, sap = R() < (S.mizrak ? .72 : m > er * .95 ? .5 : .26); let u; const p = [[1, -.1], [-1, -.1], [.8, -.8], [-.8, -.8], [.1, -1], [.8, .55], [-.75, .5]]; const r = d.rakip; if (r.blok > .4 && r.savun) u = p[R() * p.length | 0]; else u = p[(R() * (a.sal > .7 ? 7 : 5)) | 0]; if (d.vur(sap ? 'sap' : 'sav', sap ? null : u, R() < .12 * a.sal ? 1.35 : 1) && d.eylem) { d.eylem.yuk = [1.45, 1.2, .8][R() * 3 | 0] * d.s; if (R() < a.ald && !this.zin) d.eylem.ald = true; }
  }
}
