// Seviyeler: kim çıkar, kaç dalga gelir, ne kadar zor. z: 0 (acemi) .. 1 (usta)
import { RAKIP } from './kadro.js';
const AD = { tiro: 'Tiro', thraex: 'Thraex', hoplomachus: 'Hoplomachus', retiarius: 'Retiarius', murmillo: 'Murmillo', secutor: 'Secutor', dimachaerus: 'Dimachaerus' };
const USTA = Object.fromEntries(RAKIP.map(r => [r.k, r]));
const T = 'tiro', X = 'thraex', H = 'hoplomachus', N = 'retiarius', M = 'murmillo', S = 'secutor', D = 'dimachaerus';
// [zorluk, dalgalar, ustanın türü]
const L = [
  [0, [[T]]], [.04, [[T]]], [.08, [[X]]], [.06, [[T], [T]]], [.16, [[X]], X],
  [.13, [[H]]], [.18, [[X], [T]]], [.08, [[T, T]]], [.22, [[H]]], [.28, [[H]], H],
  [.24, [[N]]], [.16, [[X, T]]], [.30, [[N], [T]]], [.24, [[H], [X]]], [.38, [[N]], N],
  [.32, [[M]]], [.24, [[T, T], [X]]], [.38, [[M]]], [.30, [[X, X]]], [.48, [[M]], M],
  [.42, [[S]]], [.34, [[N, T], [M]]], [.44, [[S]]], [.30, [[T, T], [X, H]]], [.58, [[S]], S],
  [.52, [[D]]], [.32, [[S, H]]], [.30, [[X, N], [M]]], [.52, [[T, T], [D]]], [.72, [[D]], D],
];
export const BOLUM = [
  { ad: 'Talim avlusu', tema: { sis: [.80, .66, .48], yog: .0058, isik: 1, gunes: [1, .90, .74], poz: .92 } },
  { ad: 'Capua', tema: { sis: [.72, .70, .64], yog: .0050, isik: 1.05, gunes: [1, .95, .86], poz: .95 } },
  { ad: 'Pompei', tema: { sis: [.72, .58, .42], yog: .0150, isik: .80, gunes: [1, .82, .62], poz: .94 } },
  { ad: 'Antakya', tema: { sis: [.86, .62, .40], yog: .0080, isik: 1.05, gunes: [1, .74, .48], poz: .90 } },
  { ad: 'Kartaca', tema: { sis: [.86, .68, .44], yog: .0230, isik: .86, gunes: [1, .84, .60], poz: .98 } },
  { ad: 'Roma', tema: { sis: [.70, .46, .36], yog: .0068, isik: .96, gunes: [1, .62, .38], poz: .88 } },
];
const SOZ = ['Yavaş ve acemi. Isınmak için iyi.', 'Sağ tarafta kaydır, kılıcın o yöne insin.', 'Vuruşu kalkanınla karşıla, sonra dön.', 'Biri düşünce öteki kapıdan çıkar.', '', 'Mızrağın içine gir, dibinde zayıf kalır.', 'İki rakip arka arkaya.', 'İkisi birden geliyor. Birini öbürünün önüne al.', 'Yana kaç, sonra yaklaş.', '', 'Ağ açılınca yana kaç.', 'Önce acemiyi düşür.', 'Kalkanı yok, durma vur.', 'Mızrak gider, eğri kılıç gelir.', '', 'Kalkanı büyük. Üst üste vur, kalkan kırılsın.', 'Önce iki acemi, sonra Thraex.', 'Tekme at, dengesi bozulsun.', 'İki eğri kılıç, iki yandan.', '', 'Bacaklarına çalış.', 'Ağdan kurtul, duvarı yık.', 'Hızlıdır, kalkanını erken indirme.', 'Dört rakip, iki dalga.', '', 'İki kılıç üst üste gelir.', 'Kısa kılıç yakından, mızrak uzaktan.', 'Üç ayrı silah.', 'Aceminin ardından usta çıkar.', ''];
export const zorluk = (z, k) => ({ ref: .56 - .32 * z, blok: Math.min(.72, .12 + .56 * z) * (k === N ? .3 : 1), kac: .02 + .26 * z + (k === N ? .16 : 0), sal: .26 + .50 * z, zin: .04 + .50 * z, ald: Math.max(0, z - .3) * .4, hiz: .78 + .28 * z, guc: .38 + .60 * z });
export const SEVIYE = L.map(([z, dalga, usta], i) => ({
  no: i + 1, bolum: i / 5 | 0, usta: usta || null, z, ad: usta ? USTA[usta].ad : dalga.length > 1 || dalga[0].length > 1 ? dalga.map(d => d.map(k => AD[k]).join(' ve ')).join(', ') : AD[dalga[0][0]], soz: usta ? USTA[usta].soz : SOZ[i],
  dalga: dalga.map(d => d.map(k => ({ k, ad: usta ? USTA[usta].ad : AD[k], can: .70 + .42 * z + (usta ? .06 : 0), akil: zorluk(z, k) }))),
}));
// takım büyüdükçe her dalgaya destek gelir
export function takimIcin(s, n) {
  if (n < 2) return s.dalga; const ek = n - 1;
  return s.dalga.map(d => { const v = d.map(r => ({ ...r, can: r.can * (1 + .12 * ek) })), t = Math.min(4, d.length + ek); while (v.length < t) { const b = d[v.length % d.length], k = v.length % 2 && s.no > 5 ? 'thraex' : 'tiro'; v.push(s.usta && v.length ? { k, ad: AD[k], can: .75, akil: zorluk(s.z * .6, k) } : { ...b, can: b.can }); } return v; });
}
export function sonsuzDalga(n, rast = Math.random) { const z = Math.min(.95, .22 + n * .05), A = [T, X, H, N, M, S, D], k = A[Math.min(6, rast() * Math.min(7, 3 + n * .5) | 0)], u = USTA[k]; return { no: 0, bolum: (n / 3 | 0) % 6, usta: null, z, ad: u.ad, soz: u.soz, dalga: [[{ k, ad: u.ad, can: .72 + .45 * z, akil: zorluk(z, k) }]] }; }
export const eskiSira = s => [1, 2, 6, 11, 16, 21, 26, 30][Math.max(0, Math.min(7, s | 0))];
