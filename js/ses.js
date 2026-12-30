// Ses: hazır üretilmiş kısa kayıtlar + kalabalık katmanları. İlk dokunuşta açılır, iPhone sessizdeyken de çalar.
const AD = ['celik0', 'celik1', 'celik2', 'celik3', 'kalkan0', 'kalkan1', 'kalkan2', 'govde0', 'govde1', 'govde2', 'savur0', 'savur1', 'savur2', 'adim0', 'adim1', 'adim2', 'adim3', 'dusus0', 'dusus1', 'tekme', 'ugultu', 'tezahurat', 'ooo', 'hey', 'boru', 'zafer', 'yenik', 'davul'];
export class Ses {
  constructor() { this.ac = null; this.ses = true; this.muzik = true; this.b = {}; this.ham = {}; this.son = {}; }
  yukle(ilerle) { return Promise.all(AD.map(a => fetch(`ses/${a}.mp3`).then(r => r.arrayBuffer()).then(b => { this.ham[a] = b; ilerle && ilerle(); }).catch(() => ilerle && ilerle()))); }
  baslat() {
    if (this.ac) { if (this.ac.state !== 'running') this.ac.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    // eski iPhone'larda sessiz anahtarını aşmak için sessiz bir medya öğesi
    try { const n = 8000, u = new Uint8Array(44 + n), d = new DataView(u.buffer), w = (o, s) => { for (let i = 0; i < s.length; i++) u[o + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); u.fill(128, 44); const a = this.el = new Audio(URL.createObjectURL(new Blob([u], { type: 'audio/wav' }))); a.loop = true; a.setAttribute('playsinline', ''); a.play().catch(() => { }); } catch (e) { }
    const a = this.ac = new C(); a.resume && a.resume().catch(() => { }); this.ana = a.createGain(); this.ana.gain.value = this.ses ? .9 : 0; const k = a.createDynamicsCompressor(); k.threshold.value = -13; k.ratio.value = 4; k.attack.value = .004; k.release.value = .16; this.ana.connect(k); k.connect(a.destination); this.mz = a.createGain(); this.mz.gain.value = 0; this.mz.connect(this.ana); this.kg = a.createGain(); this.kg.gain.value = .30; this.kf = a.createBiquadFilter(); this.kf.type = 'lowpass'; this.kf.frequency.value = 1500; this.kg.connect(this.kf); this.kf.connect(this.ana);
    for (const n in this.ham) { const h = this.ham[n]; new Promise((ok, no) => { const p = a.decodeAudioData(h, ok, no); p && p.catch && p.catch(() => { }); }).then(b => { this.b[n] = b; if (n === 'ugultu') this.dongu(b, .1, 6, this.kg); if (n === 'davul') this.dongu(b, .1, .52 * 8, this.mz); if (this.bekle === n) { this.bekle = null; this.cal(n, .7); } }).catch(() => { }); } this.ham = {};
  }
  dongu(b, s, u, hed) { const q = this.ac.createBufferSource(); q.buffer = b; q.loop = true; q.loopStart = s; q.loopEnd = s + u; q.connect(hed); q.start(0, s); }
  cal(n, g = 1, hiz = 1, pan = 0, gec = 0) { const a = this.ac; if (!a || !this.b[n]) { if (n === 'boru') this.bekle = n; return; } const s = a.createBufferSource(), v = a.createGain(); s.buffer = this.b[n]; s.playbackRate.value = hiz; v.gain.value = g; s.connect(v); if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); v.connect(p); p.connect(this.ana); } else v.connect(this.ana); s.start(a.currentTime + gec); }
  rast(n, k, g, pan) { let i; do i = Math.random() * k | 0; while (k > 1 && i === this.son[n]); this.son[n] = i; this.cal(n + i, g * (.85 + Math.random() * .3), .93 + Math.random() * .14, pan); }
  coskunluk(c) { if (!this.ac) return; const t = this.ac.currentTime; this.kg.gain.setTargetAtTime(.26 + c * .75, t, .25); this.kf.frequency.setTargetAtTime(1300 + c * 5200, t, .3); }
  davul(g) { if (!this.ac) return; this.mz.gain.setTargetAtTime(this.muzik ? g : 0, this.ac.currentTime, .5); }
  ac_kapa(v) { this.ses = v; if (this.ac) this.ana.gain.setTargetAtTime(v ? .9 : 0, this.ac.currentTime, .03); if (this.el) this.el.muted = !v; }
  uyu(v) { if (!this.ac) return; if (v) this.ac.suspend().catch(() => { }); else this.ac.resume().catch(() => { }); if (this.el) v ? this.el.pause() : this.el.play().catch(() => { }); }
}
