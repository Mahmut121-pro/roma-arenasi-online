// Online parti: 5 haneli şifreyle bul, sonra doğrudan konuş. İsim, sohbet, kişisel bilgi yok.
const SURUM = 1, BUZ = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const HATA = { yok: 'Bu şifreyle açık parti yok. Şifreyi bir daha kontrol et.', dolu: 'Parti dolu. En fazla 4 kişi girebilir.', surer: 'Partide şu an dövüş var. Bitince yeniden dene.', 'dolu-kod': 'Bu şifreyi başka bir parti kullanıyor. Başka 5 rakam yaz.', kod: 'Şifre 5 rakam olmalı.', ag: 'Bağlanamadım. İnternetini kontrol edip yeniden dene.', kur: 'Arkadaşına ulaşılamadı. İkiniz de başka bir Wi-Fi ile deneyin.', surum: 'Oyunun sürümü farklı. İkiniz de sayfayı yenileyin.', yetki: 'Parti kapandı.' };
const bekle = ms => new Promise(r => setTimeout(r, ms)), hata = k => Object.assign(new Error(k), { kod: HATA[k] ? k : 'ag' });
// ---------- yol 1: buluşma noktası + doğrudan bağlantı ----------
class Rtc {
  constructor() { this.es = new Map(); this.kurucu = false; this.kapandi = false; this.mesaj = this.ayrildi = this.katildi = () => { }; this.kapi = ''; }
  static async var_() { if (typeof RTCPeerConnection === 'undefined') return false; try { const r = await fetch('api/parti', { cache: 'no-store' }); return r.ok && (await r.json()).parti === 1; } catch (e) { return false; } }
  async iste(b) { let r; try { r = await fetch('api/parti', { method: 'POST', body: JSON.stringify({ kod: this.kod, ...b }) }); } catch (e) { throw hata('ag'); } if (!r.ok) throw hata('ag'); const j = await r.json(); if (j.h) throw hata(j.h); return j; }
  pc() { return new RTCPeerConnection({ iceServers: BUZ }); }
  async topla(p) { if (p.iceGatheringState !== 'complete') await Promise.race([new Promise(r => p.addEventListener('icegatheringstatechange', () => p.iceGatheringState === 'complete' && r())), bekle(2200)]); return p.localDescription.sdp; }
  bagla(id, p, g, h) {
    const e = { id, p, g, h, son: performance.now() }; const al = ev => { e.son = performance.now(); let m; try { m = JSON.parse(ev.data); } catch (x) { return; } if (m && m.k !== 'nabiz') this.mesaj(id, m); }; g.onmessage = h.onmessage = al; const kop = () => this.kopar(id); g.onclose = kop; p.addEventListener('connectionstatechange', () => { if (p.connectionState === 'failed' || p.connectionState === 'closed') kop(); }); this.es.set(id, e); return e;
  }
  kopar(id) { const e = this.es.get(id); if (!e) return; this.es.delete(id); try { e.p.close(); } catch (x) { } if (!this.kapandi) this.ayrildi(id); }
  nabiz() { clearInterval(this.nz); this.nz = setInterval(() => { this.yolla({ k: 'nabiz' }, 1); const t = performance.now(); for (const e of [...this.es.values()]) if (t - e.son > 12000) this.kopar(e.id); }, 1000); }
  async kur(kod) { this.kod = kod; this.kurucu = true; this.ben = 0; this.t = (await this.iste({ op: 'kur' })).t; this.dinleDongu(); this.nabiz(); }
  async dinleDongu() { let ht = 0; while (!this.kapandi) { try { const { l } = await this.iste({ op: 'bekle', t: this.t, d: this.kapi }); ht = 0; for (const o of l) this.kabul(o); } catch (e) { if (e.kod === 'yetki') break; if (++ht > 20) break; } await bekle(this.ara || (this.kapi === 'surer' ? 9000 : 1500)); } }
  async kabul({ n, sdp }) {
    let id = 1; while (this.es.has(id) || (this.sira_ && this.sira_.has(id))) id++; if (id > 3 || this.kapi) return this.iste({ op: 'cevap', t: this.t, n }).catch(() => { }); (this.sira_ ||= new Set()).add(id); const p = this.pc();
    try { const K = {}; const ac = new Promise((ok, no) => { p.ondatachannel = e => { K[e.channel.label] = e.channel; if (K.g && K.h) { const a = () => K.g.readyState === 'open' && ok(); K.g.onopen = a; a(); } }; setTimeout(no, 14000, hata('kur')); }); await p.setRemoteDescription({ type: 'offer', sdp }); await p.setLocalDescription(await p.createAnswer()); await this.iste({ op: 'cevap', t: this.t, n, sdp: await this.topla(p) }); await ac; this.bagla(id, p, K.g, K.h); this.yolla({ k: 'no', no: id, s: SURUM }, 0, id); this.katildi(id); } catch (e) { p.close(); } finally { this.sira_.delete(id); }
  }
  async gir(kod) {
    this.kod = kod; const p = this.pc(), g = p.createDataChannel('g'), h = p.createDataChannel('h', { ordered: false, maxRetransmits: 0 });
    try {
      await p.setLocalDescription(await p.createOffer()); const { n } = await this.iste({ op: 'gir', sdp: await this.topla(p) }); let c = null; for (let i = 0; i < 24 && !c; i++) { await bekle(600); const r = await this.iste({ op: 'sonuc', n }); if (r.sdp) c = r.sdp; } if (!c) throw hata('yok');
      const no = new Promise((ok, no_) => { g.onmessage = e => { const m = JSON.parse(e.data); if (m.k === 'no') m.s === SURUM ? ok(m.no) : no_(hata('surum')); }; setTimeout(no_, 13000, hata('kur')); }); await p.setRemoteDescription({ type: 'answer', sdp: c }); this.ben = await no; this.bagla(0, p, g, h); this.nabiz();
    } catch (e) { p.close(); throw e.kod ? e : hata('kur'); }
  }
  yolla(m, hizli, kime) { const s = JSON.stringify(m); for (const e of this.es.values()) { if (kime != null ? e.id !== kime : e.id === m._d) continue; const k = hizli ? e.h : e.g; if (k.readyState !== 'open' || (hizli && k.bufferedAmount > 6000)) continue; try { k.send(s); } catch (x) { } } }
  at(id) { this.yolla({ k: 'cik' }, 0, id); setTimeout(() => this.kopar(id), 150); }
  kapat() { if (this.kapandi) return; this.yolla({ k: this.kurucu ? 'kapandi' : 'gitti' }); this.kapandi = true; clearInterval(this.nz); if (this.kurucu && this.t) this.iste({ op: 'kapat', t: this.t }).catch(() => { }); setTimeout(() => { for (const e of this.es.values()) e.p.close(); this.es.clear(); }, 200); }
}
// ---------- yol 3: sunucusuz sayfa (GitHub Pages): tarayıcıları ücretsiz PeerJS bulutu buluşturur, dövüş yine doğrudan akar ----------
const PJ = 'wss://0.peerjs.com/peerjs', PO = 'roma-arenasi-online-', rasgele = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
class Pj extends Rtc {
  constructor() { super(); this.ara = 250; this.gelen = []; this.yanit = null; this.jet = rasgele(); }
  static var_() { return typeof RTCPeerConnection !== 'undefined' && typeof WebSocket !== 'undefined'; }
  ac(kim) {
    this.kim = kim; return new Promise((ok, no) => {
      const w = this.ws = new WebSocket(`${window.__pj || PJ}?key=peerjs&id=${kim}&token=${this.jet}&version=1.5.4`); let acik = false; const sure = setTimeout(() => { no(hata('ag')); w.close(); }, 9000);
      w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === 'OPEN') { acik = true; clearTimeout(sure); clearInterval(this.kalp); this.kalp = setInterval(() => this.gon({ type: 'HEARTBEAT' }), 5000); ok(); } else if (m.type === 'ID-TAKEN') { clearTimeout(sure); no(hata('dolu-kod')); w.close(); } else if (m.type === 'OFFER' && this.kurucu && m.payload && typeof m.payload.sdp === 'string' && m.payload.sdp.length < 12000 && this.gelen.length < 6) this.gelen.push({ n: String(m.src), sdp: m.payload.sdp }); else if (m.type === 'ANSWER' && !this.kurucu) this.yanit = m.payload || {}; else if (m.type === 'EXPIRE' && !this.kurucu) this.yanit = { h: 'yok' }; };
      w.onerror = () => { clearTimeout(sure); no(hata('ag')); }; w.onclose = () => { clearInterval(this.kalp); if (acik && this.kurucu && !this.kapandi) setTimeout(() => { if (!this.kapandi) this.ac(kim).catch(() => { }); }, 2500); };
    });
  }
  gon(m) { try { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); } catch (e) { } }
  async iste(b) {
    if (b.op === 'kur') { await this.ac(PO + this.kod); return { t: 1 }; }
    if (b.op === 'bekle') return { l: this.gelen.splice(0) };
    if (b.op === 'cevap') { this.gon({ type: 'ANSWER', dst: b.n, payload: b.sdp ? { sdp: b.sdp } : { h: this.kapi || 'dolu' } }); return {}; }
    if (b.op === 'gir') { await this.ac(PO + rasgele()); this.gon({ type: 'OFFER', dst: PO + this.kod, payload: { sdp: b.sdp } }); return { n: 1 }; }
    if (b.op === 'sonuc') { const y = this.yanit; if (!y) return {}; if (typeof y.sdp === 'string') return { sdp: y.sdp }; throw hata(y.h); }
    if (b.op === 'kapat') { this.ws && this.ws.close(); } return {};
  }
  async gir(kod) { try { await super.gir(kod); } finally { setTimeout(() => this.ws && this.ws.close(), 500); } }
  async kur(kod) { try { await super.kur(kod); } catch (e) { this.ws && this.ws.close(); throw e; } }
}
// ---------- yol 2: claude.ai sayfasının kendi odası (hesabı olan davetliler) ----------
class Oda {
  constructor(R) { this.R = R; this.no = new Map(); this.gor = new Map(); this.kurucu = false; this.kapandi = false; this.mesaj = this.ayrildi = this.katildi = () => { }; this.kapi = ''; this.kuy = []; this.sn = 0; this.durum = null; this.ben = -1; }
  static async var_() { try { const u = window.claude && window.claude.use; if (!u) return null; return await Promise.race([u('room'), bekle(9000).then(() => null)]); } catch (e) { return null; } }
  async ac(kod) { try { this.o = await this.R.join('parti-' + kod); } catch (e) { throw hata('ag'); } this.bens = null; this.birak = this.o.onPeers(c => this.bak(c), () => this.kop()); await bekle(1900); }
  bak({ peers, left }) {
    for (const p of peers) { if (p.sameTab) { this.bens = p.peer; continue; } const d = p.presence || {}; if (this.kurucu) { if (d.i === 1 && !this.no.has(p.peer)) { let id = 1; while ([...this.no.values()].includes(id)) id++; if (id > 3 || this.kapi) { (this.ret ||= {})[p.peer] = this.kapi || 'dolu'; this.yay(); continue; } this.no.set(p.peer, id); this.yay(); this.katildi(id); } } else if (d.h === 1) { this.ev = p.peer; const r = d.r && d.r[this.bens]; if (r) this.red = r; for (const k in d.u || {}) this.no.set(k, d.u[k]); this.no.set(p.peer, 0); const b = d.u && d.u[this.bens]; if (b) this.ben = b; }
      const id = this.no.get(p.peer); if (id == null || !d.q) continue; const s = this.gor.get(p.peer) ?? -1; let e = s; for (const [n, m] of d.q) if (n > s) { e = Math.max(e, n); if (m.kime == null || m.kime === this.ben) this.mesaj(id, m); } this.gor.set(p.peer, e); if (d.d && d.d !== this.gor.get(p.peer + 'd')) { this.gor.set(p.peer + 'd', d.d); this.mesaj(id, d.d); } }
    for (const p of left) { const id = this.no.get(p.peer); if (id == null) continue; this.no.delete(p.peer); if (!this.kapandi) this.ayrildi(id); }
  }
  kop() { if (!this.kapandi) { this.kapandi = true; this.ayrildi(0); } }
  yay() { const t = performance.now(); this.kuy = this.kuy.filter(x => t - x.t < 1500).slice(-24); const u = {}; if (this.kurucu) for (const [k, v] of this.no) u[k] = v; let q = this.kuy.map(x => [x.n, x.m]); while (q.length && JSON.stringify(q).length > 2600) q.shift(); this.o.presence({ h: this.kurucu ? 1 : null, i: this.kurucu ? null : 1, u: this.kurucu ? u : null, r: this.ret || null, q, d: this.durum }).catch(() => { }); }
  async kur(kod) { this.kurucu = true; this.ben = 0; await this.ac(kod); if (this.o.peers().some(p => !p.sameTab && p.presence.h === 1)) { this.kapandi = true; this.birak(); this.o.leave(); throw hata('dolu-kod'); } this.yay(); }
  async gir(kod) { await this.ac(kod); if (!this.ev) { this.kapandi = true; this.birak(); this.o.leave(); throw hata('yok'); } this.yay(); for (let i = 0; i < 30 && this.ben < 0; i++) { if (this.red) break; await bekle(250); } if (this.ben < 0) { this.kapandi = true; this.birak(); this.o.leave(); throw hata(this.red || 'kur'); } }
  yolla(m, hizli, kime) { if (this.kapandi && m.k !== 'kapandi' && m.k !== 'gitti') return; if (hizli) this.durum = m; else this.kuy.push({ n: ++this.sn, t: performance.now(), m: kime != null ? { ...m, kime } : m }); this.yay(); }
  at(id) { this.yolla({ k: 'cik' }, 0, id); }
  kapat() { if (this.kapandi) return; this.yolla({ k: this.kurucu ? 'kapandi' : 'gitti' }); this.kapandi = true; setTimeout(() => { this.birak && this.birak(); this.o && this.o.leave().catch(() => { }); }, 400); }
}
let yol; // hangi yol açık? {tur, yeni}
export const yolBul = () => yol ||= (async () => { if (/\.github\.io$/.test(location.hostname) && Pj.var_()) return { tur: 'pj', yeni: () => new Pj() }; if (await Rtc.var_()) return { tur: 'rtc', yeni: () => new Rtc() }; const R = await Oda.var_(); if (R) return { tur: 'oda', yeni: () => new Oda(R) }; if (!window.claude && !/claude/.test(location.hostname) && Pj.var_()) return { tur: 'pj', yeni: () => new Pj() }; yol = null; return null; })();
// ---------- parti ----------
export class Parti {
  constructor(o) { this.o = o; this.uye = []; this.mod = 'vs'; this.esli = false; this.sev = 1; this.skor = {}; this.no = 0; this.kapandi = false; }
  async baslat(kod, kurucu, glad) {
    const y = await yolBul(); if (!y) throw Object.assign(new Error('yolyok'), { kod: 'yolyok' }); const A = this.A = y.yeni(); this.kod = kod; this.kurucu = kurucu; this.mesh = y.tur === 'oda';
    A.mesaj = (d, m) => this.al(d, m); A.katildi = id => { this.uye.push({ id, glad: 'provocator', hazir: 0 }); this.lobi(); }; A.ayrildi = id => this.ayrildi(id);
    if (kurucu) { await A.kur(kod); this.no = 0; this.uye = [{ id: 0, glad, hazir: 1 }]; } else { await A.gir(kod); this.no = A.ben; this.uye = this.uye.length ? this.uye : [{ id: this.no, glad, hazir: 0 }]; this.yolla({ k: 'ben', glad, hazir: 0 }); } this.o.degisti();
  }
  get ben() { return this.uye.find(u => u.id === this.no); }
  yolla(m, hizli) { this.A && this.A.yolla(m, hizli); }
  lobi() { if (!this.kurucu) return; this.A.kapi = this.dovuste ? 'surer' : this.uye.length >= 4 ? 'dolu' : ''; this.yolla({ k: 'lobi', u: this.uye, mod: this.mod, esli: this.esli, sev: this.sev, skor: this.skor }); this.o.degisti(); }
  sec(glad, hazir) { const b = this.ben; if (!b) return; b.glad = glad; b.hazir = hazir; if (this.kurucu) this.lobi(); else { this.yolla({ k: 'ben', glad, hazir }); this.o.degisti(); } }
  ayrildi(id) { if (this.kapandi) return; if (!this.kurucu && id === 0) return this.bitir('Partiyi kuran ayrıldı, parti kapandı.'); const v = this.uye.some(u => u.id === id); this.uye = this.uye.filter(u => u.id !== id); if (v) this.o.ayrildi(id); if (this.kurucu) this.yolla({ k: 'ayrildi', i: id }); this.lobi(); this.o.degisti(); }
  bitir(s) { if (this.kapandi) return; this.kapandi = true; this.A && this.A.kapat(); this.o.kapandi(s || ''); }
  al(kim, m) {
    if (!m || typeof m.k !== 'string') return; if (this.kurucu) {
      if (m.k === 'ben') { const u = this.uye.find(u => u.id === kim); if (u) { u.glad = this.o.gecerli(m.glad) ? m.glad : 'provocator'; u.hazir = m.hazir ? 1 : 0; this.lobi(); } return; } if (m.k === 'gitti') return this.mesh ? this.ayrildi(kim) : this.A.kopar(kim);
      if (!this.mesh) this.A.yolla({ ...m, _d: kim, _f: kim }, m.k === 'p'); // yıldız: kuran öbürlerine aktarır
    } else {
      if (kim === 0 && m.k === 'lobi') { this.uye = m.u.slice(0, 4); this.mod = m.mod; this.esli = !!m.esli; this.sev = m.sev; this.skor = m.skor || {}; return this.o.degisti(); } if (kim === 0 && m.k === 'kapandi') return this.bitir('Partiyi kuran çıktı, parti kapandı.'); if (kim === 0 && m.k === 'cik') return this.bitir('Partiden çıkarıldın.'); if (kim === 0 && m.k === 'ayrildi') return this.o.ayrildi(m.i); if (!this.mesh && m._f != null) kim = m._f;
    }
    this.o.mesaj(kim, m);
  }
}
