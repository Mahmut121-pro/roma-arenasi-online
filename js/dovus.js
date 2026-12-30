// Dövüş kuralları: kaç kişi olursa olsun aynı. Vuruşu vuranın ekranı görür, sonucuna vurulanın sahibi karar verir.
import { Vurus } from './carpis.js';
import { lerp3, clamp, norm } from './fizik.js';
const YER = { kafa: 'Kafaya', govde: 'Göğse', karin: 'Karına', kolR: 'Kola', kolL: 'Kola', uylukL: 'Bacağa', uylukR: 'Bacağa', baldirL: 'Baldıra', baldirR: 'Baldıra' };
const KAT = { kafa: 1.5, govde: 1, karin: 1.1, kolR: .62, kolL: .62, uylukL: .78, uylukR: .78, baldirL: .62, baldirR: .62 };
const RENK = { provocator: [.50, .07, .06], tiro: [.60, .42, .20], thraex: [.07, .22, .27], hoplomachus: [.72, .50, .20], murmillo: [.06, .22, .10], secutor: [.12, .10, .10] };
const v3 = a => a.map(x => +x.toFixed(3));
export class Dovus {
  constructor(c) { this.c = c; this.D = []; this.yay = null; this.ag = null; this.bitti = false; this.izin = 1; }
  // ---------- kadro ----------
  ekle(d, o) { // o: {id, takim, sahip, yerel, oyuncu, isim}
    Object.assign(d, o); d.uzak = !o.yerel; d.iz = new Vurus(); d.dinle = (n, k, x) => this.olay(n, k, x); this.D.push(d); return d;
  }
  bul(id) { return this.D.find(d => d.id === id); }
  dusman(d) { return this.D.filter(r => r.takim !== d.takim); }
  ayaktakiler(t) { return this.D.filter(d => d.takim === t && !d.oluyor); }
  hedefSec(d, dt) { // en yakın ayakta düşman; durmadan değiştirmesin
    const r = d.rakip; d.hedT = (d.hedT || 0) - dt; if (r && !r.oluyor && !r.gitti && d.hedT > 0) return; d.hedT = .25; let en = null, em = 1e9;
    for (const q of this.D) { if (q.takim === d.takim || q.oluyor || q.gitti) continue; let m = Math.hypot(q.x - d.x, q.z - d.z); if (q === r) m -= d.oyuncu ? 1.1 : .6; if (q.rag) m += 2; if (d.oyuncu && d.mv && Math.hypot(...d.mv) > .4) { const y = d.don([d.mv[0], 0, d.mv[1]]), l = Math.hypot(q.x - d.x, q.z - d.z) || 1; m -= .9 * (y[0] * (q.x - d.x) + y[2] * (q.z - d.z)) / l; } if (m < em) { em = m; en = q; } }
    if (en !== r) { d.rakip = en || r; }
  }
  sira(d) { let n = 0; for (const q of this.D) if (q !== d && q.akil && q.rakip === d.rakip && !q.oluyor && (q.hal === 'vur' || q.hal === 'tekme')) n++; return n < this.izin; }
  // ---------- olaylar ----------
  olay(n, d, x) {
    const c = this.c, { ses, efekt, pan } = c, b = c.ben(); if (n === 'basla') { const e = d.eylem; if (!d.uzak) this.gonder({ k: 'e', i: d.id, t: e.tip, u: v3(e.u), g: e.guc }); return; }
    if (n === 'savur') ses.rast('savur', 3, d === b ? .55 : .36, pan([d.x, 1, d.z]));
    if (n === 'adim') { const h = x[4]; ses.rast('adim', 4, (.10 + Math.min(.22, h * .09)) * (d === b ? 1 : .6), pan(x)); efekt.ayakIz(x, x[3], x[5]); if (h > 1.2) efekt.tozAt(x, Math.min(1, h * .28), h > 2.5 ? 3 : 2); }
    if (n === 'kac') { efekt.tozAt([d.x, 0, d.z], 1, 6); ses.rast('adim', 4, .5, 0); ses.rast('savur', 3, .2, 0); if (!d.uzak) this.gonder({ k: 'k', i: d.id, y: v3(d.kacY) }); }
    if (n === 'tekmeBasla' && !d.uzak) this.gonder({ k: 't', i: d.id });
    if (n === 'tekme' && !d.uzak) this.tekmeAra(d);
    if (n === 'yere') { const t = c.zaman(); if (t - (d.yrT || 0) > .13) { d.yrT = t; if (x.n === 'silah' || x.n === 'kalkan' || x.n === 'silah2') ses.rast(x.n === 'kalkan' ? 'kalkan' : 'celik', 3, clamp(x.v * .06, .05, .35), pan(x.p)); else { ses.rast('dusus', 2, clamp(x.v * .16, .1, .8), pan(x.p)); efekt.tozAt(x.p, clamp(x.v * .34, .4, 1.6), 8); efekt.kumAt(x.p, [0, 0, 0], clamp(x.v * .22, .2, .8), 6); if (x.v > 2) c.sars(.25); } } }
  }
  gonder(m) { this.yay && this.yay(m); }
  // ---------- vuruşu bul (vuranın ekranı) ----------
  ara(d) {
    if (this.bitti) return; const h = d.iz.dene(d, this.dusman(d)); if (!h) return; const g = h.r, e = d.eylem, S = d.S, delik = S.delik && Math.random() < S.delik;
    if (h.tur === 'vucut' && g.blok > .5 && g.ayakta && g.hal === 'hazir' && !delik) { h.etkin = true; h.tur = 'kalkan'; }
    if (h.tur === 'vucut' && g.dokunulmaz > 0) return; e.vurdu = true; const G = d.o.guc || 1, sap = e.tip === 'sap'; let m;
    if (h.tur === 'kalkan') { // kalkana / silaha geldi
      const tam = !!h.etkin && g.blokT < (g.oyuncu ? .26 : .12), z = (h.etkin ? S.sar : S.sar * .55) * e.guc * G; m = { k: 'v', a: d.id, b: g.id, t: 'k', e: h.etkin ? 1 : 0, m: tam ? 1 : 0, z, sz: (sap ? S.bat : S.kes) * G * e.guc };
    } else {
      const mes = Math.hypot(g.x - d.x, g.z - d.z), z = g.o.zirh[h.n] || 1, uz = clamp(.72 + h.s * .4, .7, 1.1), ham = (sap ? S.bat : S.kes) * (e.guc > 1 ? 1.55 : 1) * KAT[h.n] * uz * G * (.9 + Math.random() * .2) * (g.hal === 'sendele' ? 1.35 : 1) * (S.mizrak && mes < 1.35 ? .45 : 1);
      m = { k: 'v', a: d.id, b: g.id, t: 'v', n: h.n, h: ham, z, g: clamp(ham / 24, .5, 1.7), ag: e.guc > 1 ? 1 : 0, sn: g.hal === 'sendele' ? 1 : 0 };
    }
    m.p = v3(h.p); m.y = v3(h.yon); this.gonder(m); this.vurus(m);
  }
  tekmeAra(d) {
    let g = null, em = 1.55 * d.s; for (const q of this.dusman(d)) { if (!q.ayakta || q.dokunulmaz > 0) continue; const dx = q.x - d.x, dz = q.z - d.z, m = Math.hypot(dx, dz); if (m < em && (Math.cos(d.yaw) * dz + Math.sin(d.yaw) * dx) / m > .6) { em = m; g = q; } } if (!g || this.bitti) return;
    const y = [(g.x - d.x) / em, .1, (g.z - d.z) / em], zay = g.denge < .42 || g.hal === 'sendele', m = { k: 'v', a: d.id, b: g.id, t: 't', y: v3(y), p: v3([g.x, 1.0, g.z]), d: zay ? 1 : 0, bl: g.blok > .4 ? 1 : 0, h: 3 * (d.o.guc || 1) }; this.gonder(m); this.vurus(m);
  }
  // ---------- vuruşu uygula (herkesin ekranı) ----------
  vurus(m) {
    const d = this.bul(m.a), g = this.bul(m.b); if (!d || !g || g.oluyor) return; const c = this.c, { ses, efekt, pan } = c, b = c.ben(), mac = c.mac(), P = m.p, y = m.y, kal = c.kal, yakin = d === b || g === b;
    if (m.t === 'k') {
      const cel = !g.kal; d.sek(1); ses.rast(cel ? 'celik' : 'kalkan', cel ? 4 : 3, .8, pan(P)); if (!cel) ses.rast('celik', 4, .22, pan(P)); efekt.kivilcim(P, y, kal ? 16 : 10, .8); g.kSar = 1; g.vx += y[0] * .7; g.vz += y[2] * .7; g.yay.gv[0] -= 1.2; g.yay.pv[2] -= .5; if (yakin) c.sars(.16);
      if (m.m) { d.gec({}, 'sendele'); d.denge = Math.max(.15, d.denge - .30); d.yay.gv[0] -= 5; d.yay.kv[0] -= 5; d.vx -= y[0] * 1.6; d.vz -= y[2] * 1.6; c.yavas(.30, .34); c.cosk(.35); ses.cal('hey', .7); efekt.kivilcim(P, y, 18, 1.2); if (g === b) { c.soz('Tam zamanında!', 'Açıldı, vur'); c.titre(35); mac.tam++; } else if (d === b) c.soz('Karşıladı'); return; }
      if (g === b) c.titre(18); if (d === b && m.e) mac.karsi++; if (g.uzak) return;
      const kor = (g.kal || { kor: .6 }).kor; g.nefes = Math.max(0, g.nefes - m.z / 190); g.denge -= m.z / 100 * .62; if (m.e) g.can = Math.max(1, g.can - m.sz * (1 - kor));
      if (g.kal) { g.kalCan -= m.z * (m.e ? 1 : .5); if (g.kalCan <= 0) { const q = { k: 'q', i: g.id, y: m.y }; this.gonder(q); this.kir(q); return; } }
      if (g.denge <= 0) { g.denge = .5; const s = { k: 's', i: g.id, s: 'sendele', x: 1, o: { yon: y, guc: .4 }, c: g.can, d: .5 }; g.gec({}, 'sendele'); this.gonder(s); this.sonuc(s, d); }
      return;
    }
    if (m.t === 't') {
      ses.cal('tekme', .9, .95 + Math.random() * .1, pan(P)); if (g.kal) ses.rast('kalkan', 3, .4, 0); efekt.tozAt([g.x, 0, g.z], .8, 5); if (yakin) c.sars(.3); c.cosk(.15); g.vx += y[0] * 3.2; g.vz += y[2] * 3.2; if (g.uzak) return;
      return this.karar(g, d, { yon: y, guc: m.d ? 1.35 : .8, yer: 'karin', hasar: m.h, sars: m.bl ? 62 : 34, agir: true, dus: !!m.d, p: P, tk: 1 });
    }
    const hs = m.h * m.z, ag = m.ag || (m.n === 'kafa' && m.h > 28); if (m.z < 1) { ses.rast('celik', 4, .8, pan(P)); efekt.kivilcim(P, y, kal ? 22 : 12, 1.1); if (m.z < .5) d.sek(.6); } ses.rast('govde', 3, m.z < 1 ? .45 : .95, pan(P)); efekt.ter(P, y, kal ? 10 : 5); efekt.kumAt(P, y, .5 + m.g * .3, kal ? 7 : 4); if (m.n.includes('baldir')) efekt.kumAt([P[0], .05, P[2]], y, .7, 8);
    if (yakin) { c.dur(.045 + m.g * .025); c.sars(.22 + m.g * .22); } c.cosk(.10 + m.g * .12); if (d === b) { mac.isabet++; mac.hasar += hs; c.titre(25); c.soz(m.ag ? 'Ağır darbe' : YER[m.n] || '', m.z < .5 ? 'Zırh yumuşattı' : '', .75); } if (g === b) { c.titre(45); mac.yedi++; } if (m.g > 1.1) ses.cal('ooo', .4);
    if (!g.uzak) this.karar(g, d, { yon: y, guc: m.g, yer: m.n, hasar: hs, sars: m.h * (m.z < 1 ? 1 : .9), agir: !!ag, p: P });
  }
  karar(g, d, o) { const s = g.darbe(o), m = { k: 's', i: g.id, a: d ? d.id : null, s, o: { yon: v3(o.yon), guc: +o.guc.toFixed(2), yer: o.yer, agir: o.agir ? 1 : 0, dus: o.dus ? 1 : 0, p: o.p && v3(o.p), tk: o.tk }, c: +g.can.toFixed(1), d: +g.denge.toFixed(2) }; this.gonder(m); this.sonuc(m, d); }
  // sonuç: söz, ses, ağır çekim; uzaktaki dövüşçüye de durumu burada geçer
  sonuc(m, d) {
    const g = this.bul(m.i); if (!g) return; d = d || this.bul(m.a); const c = this.c, b = c.ben(), o = m.o; if (g.uzak && !(g.oluyor && m.s === 'oldu')) g.uzakDarbe(o, m.s, m.c, m.d);
    if (m.x) { c.soz(g === b ? 'Dengen bozuldu' : g === (b && b.rakip) ? 'Dengesi bozuldu' : ''); return; }
    if (m.s === 'dustu') { if (g === b) c.soz('Yerdesin'); else if (d === b) c.soz('Yere serildi'); c.ses.cal('hey', .85); if (g === b || d === b) { c.yavas(.45, .5); c.titre(50); } } else if (m.s === 'sendele' && d === b) c.soz('Sendeledi');
    if (m.s === 'oldu') { c.cosk(.5); c.ses.cal('hey', .9); if (d === b) c.titre(90); g.olT = 0; c.dustu(g, d); }
  }
  kir(m) { const g = this.bul(m.i); if (!g || !g.kal) return; const c = this.c, K = g.kalK, k = g.kal; if (K) c.kirik.sac(K, k, m.y || [0, 0, 1], RENK[g.ad] || [.5, .3, .2]); g.kalkanKir(); g.gec({}, 'sendele'); g.senT = .6; c.ses.rast('kalkan', 3, 1, 0); c.ses.cal('tekme', .7, .8); c.ses.cal('ooo', .6); c.cosk(.3); c.sars(.4); if (g === c.ben()) { c.soz('Kalkanın kırıldı', 'Kılıcınla karşıla'); c.titre(70); } else if (g === c.ben().rakip) c.soz('Kalkanı kırıldı'); }
  // ---------- ağ ----------
  agAt(d, r) { const g = r || d.rakip; if (!g || this.ag) return; const m = { k: 'a', i: d.id, h: v3([g.x + g.vx * .25, 0, g.z + g.vz * .25]) }; this.gonder(m); this.agBas(m); }
  agBas(m) { const d = this.bul(m.i); if (!d) return; this.ag = { t: 0, a: [d.x, 1.5, d.z], b: m.h, k: null, d }; d.yay.gv[0] += 4; d.yay.gv[1] += 5; this.c.ses.rast('savur', 3, .6, 0); if (d.takim !== this.c.ben().takim) this.c.soz('Ağ!', 'Yana kaç', .7); }
  agYakala(m) { const g = this.bul(m.i), A = this.ag, c = this.c; if (!g || !A) return; A.k = g; A.kt = 0; g.hal = 'ag'; g.t = 0; g.senT = g.agda = 1.5; g.eylem = null; g.sira = null; g.isB = false; if (g === c.ben()) { c.soz('Ağdasın', 'Hızlı hızlı dokun', 1.4); c.titre(80); } c.ses.cal('ooo', .7); c.cosk(.3); }
  agAdim(dt) {
    const A = this.ag, E = this.c.efekt; if (!A) return; A.t += dt; const S = .62; if (!A.k) {
      const k = Math.min(1, A.t / S), p = lerp3(A.a, [A.b[0], .9, A.b[2]], k); p[1] += Math.sin(k * Math.PI) * 1.1; E.agCiz(p, .3 + 1.15 * k, 0); E.agm.rotation.y += dt * 5; if (k < 1) return;
      for (const g of this.D) if (!g.uzak && g.takim !== A.d.takim && g.ayakta && g.dokunulmaz <= 0 && Math.hypot(g.x - A.b[0], g.z - A.b[2]) < .95) { const m = { k: 'aq', i: g.id }; this.gonder(m); this.agYakala(m); return; }
      if (A.t > S + (this.yay ? .25 : 0)) { A.k = 'yer'; A.kt = 0; E.tozAt(A.b, .8, 6); } return; }
    A.kt += dt; if (A.k === 'yer') { E.agCiz([A.b[0], .03, A.b[2]], 1.4, 0); if (A.kt > 2.5) this.agSil(); return; } const g = A.k, h = g.m.P[g.J.head]; E.agCiz([h[0], h[1] + .16, h[2]], 1.45, 1); if (g.hal !== 'ag') this.agSil();
  }
  agSil() { if (this.ag) { this.ag = null; if (this.c.efekt.agm) this.c.efekt.agm.visible = false; } }
  // ---------- her kare ----------
  adim(dt, serbest) {
    for (const d of this.D) if (!d.uzak && !d.oluyor) this.hedefSec(d, dt);
    if (serbest) { for (const d of this.D) if (d.akil && !d.uzak && !d.oluyor) d.akil.adim(dt, this); for (const d of [...this.D]) if (!d.uzak) this.ara(d); }
    for (const d of this.D) { const kalkti = d.hal; if (d.uzak) this.kaydir(d, dt); d.adim(dt); if (!d.uzak && kalkti === 'dustu' && d.hal === 'kalk') this.gonder({ k: 'u', i: d.id, x: +d.x.toFixed(2), z: +d.z.toFixed(2) }); this.sinirla(d); if (d.oluyor) { d.olT = (d.olT || 0) + dt; if (d.batsin) { d.bat = (d.bat || 0) + dt * .22; if (d.bat > .55) d.gitti = true; } } }
    this.ayir(); this.agAdim(dt); this.it();
  }
  sinirla(d) { if (d.rag) return; const R = Math.hypot(d.x / 14.5, d.z / 12.5); if (R > 1) { d.x /= R; d.z /= R; } }
  ayir() { const D = this.D; for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) { const a = D[i], b = D[j]; if (!a.ayakta || !b.ayakta) continue; const dx = b.x - a.x, dz = b.z - a.z, m = Math.hypot(dx, dz) || .01, en = (a.takim === b.takim ? .70 : .80) * (a.s + b.s) / 2; if (m < en) { const k = (en - m) / 2 / m; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } } }
  it() { for (const a of this.D) { if (!a.ayakta) continue; for (const b of this.D) if (b.rag && Math.hypot(b.x - a.x, b.z - a.z) < 1.5) b.rag.it(a.x, a.z, a.vx, a.vz); } }
  // ---------- ağdan gelen ----------
  durum(d) { const r = d.rakip; return [d.id, +d.x.toFixed(2), +d.z.toFixed(2), +d.yaw.toFixed(2), +d.vx.toFixed(2), +d.vz.toFixed(2), +d.mv[0].toFixed(2), +d.mv[1].toFixed(2), d.isB ? 1 : 0, d.savun ? +d.savun[0].toFixed(1) : 0, d.savun ? +d.savun[1].toFixed(1) : 0, Math.ceil(d.can), +d.nefes.toFixed(2), +d.denge.toFixed(2), r ? r.id : -1, d.kos || 0]; }
  durumAl(a) { const d = this.bul(a[0]); if (!d || !d.uzak || !a.slice(1).every(Number.isFinite)) return; d.ist = { x: a[1], z: a[2], yaw: a[3], vx: a[4], vz: a[5], t: 0 }; d.mv = [clamp(a[6], -1, 1), clamp(a[7], -1, 1)]; d.isB = !!a[8]; d.savun = [a[9], a[10]]; if (!d.oluyor) { d.can = clamp(a[11], 1, d.canM); d.nefes = clamp(a[12], 0, 1); d.denge = clamp(a[13], 0, 1); } d.rakip = this.bul(a[14]) || d.rakip; d.kos = a[15]; }
  kaydir(d, dt) { // uzaktaki dövüşçüyü gerçek yerine yumuşakça çek
    const s = d.ist; if (!s || d.rag || d.hal === 'cokus') return; s.t += dt; const t = Math.min(.25, s.t + .06), ex = s.x + s.vx * t - d.x, ez = s.z + s.vz * t - d.z, m = Math.hypot(ex, ez), k = m > 2.5 ? 1 : Math.min(1, dt * 7); d.x += ex * k; d.z += ez * k; let e = s.yaw - d.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > .5) d.yaw += e * Math.min(1, dt * 5);
  }
  al(m) { // başka ekrandan gelen olay
    const d = m.i != null ? this.bul(m.i) : null;
    if (m.k === 'e') { if (!d || !d.uzak || d.rag || d.oluyor) return; d.hal = 'hazir'; d.eylem = null; d.vurBasla({ tip: m.t === 'sap' ? 'sap' : 'sav', u: norm([+m.u[0] || 0, +m.u[1] || 0, 0]), guc: clamp(+m.g || 1, .5, 1.8) }); }
    else if (m.k === 'k') { if (d && d.uzak && !d.rag && !d.oluyor) { d.hal = 'hazir'; d.nefes = Math.max(.3, d.nefes); d.kac(+m.y[0] || 0, +m.y[1] || 0); } }
    else if (m.k === 't') { if (d && d.uzak && !d.rag && !d.oluyor) { d.hal = 'hazir'; d.nefes = Math.max(.3, d.nefes); d.tekme(); } }
    else if (m.k === 'v') this.vurus(m); else if (m.k === 's') this.sonuc(m); else if (m.k === 'q') this.kir(m); else if (m.k === 'a') this.agBas(m); else if (m.k === 'aq') this.agYakala(m);
    else if (m.k === 'u') { if (d && d.uzak && d.hal === 'dustu' && d.rag) { d.kalkBas(); d.ist && Object.assign(d.ist, { x: m.x, z: m.z }); } }
    else if (m.k === 'd') { if (d) this.dirilt(d, m.x, m.z); }
  }
  dirilt(d, x, z) { d.sifirla(x, z, Math.atan2(-x, -z)); d.can = d.canM * .5; d.dokunulmaz = 1.5; d.olT = 0; d.bat = 0; d.gitti = false; d.batsin = false; this.c.efekt.tozAt([x, 0, z], 1.4, 12); }
}
