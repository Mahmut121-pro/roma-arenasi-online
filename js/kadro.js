// Gladyatörler: kim, neyle dövüşür, ne kadar zor
export const TUR = {
  provocator: { tur: 'Provocator', silah: 'gladius', kalkan: { tip: 'scutum', g: .58, h: .86, kor: .92 }, migfer: 1, zirh: { kafa: .42, govde: .55, kolR: .6, baldirL: .5 }, can: 100, yuru: 2.25 },
  tiro: { tur: 'Tiro', silah: 'gladius', kalkan: { tip: 'parma', g: .43, h: .43, kor: .78 }, zirh: {}, can: 72, yuru: 2.0 },
  thraex: { tur: 'Thraex', silah: 'sica', kalkan: { tip: 'parma', g: .43, h: .53, kor: .80 }, migfer: 1, zirh: { kafa: .42, kolR: .6, baldirL: .4, baldirR: .4, uylukL: .8, uylukR: .8 }, can: 92, yuru: 2.45 },
  hoplomachus: { tur: 'Hoplomachus', silah: 'hasta', kalkan: { tip: 'parma', g: .51, h: .51, kor: .80 }, migfer: 1, zirh: { kafa: .42, kolR: .6, baldirL: .4, baldirR: .4 }, can: 92, yuru: 2.2 },
  retiarius: { tur: 'Retiarius', silah: 'trident', kalkan: null, zirh: { kolL: .4 }, can: 88, yuru: 2.7, ag: 1 },
  murmillo: { tur: 'Murmillo', silah: 'gladius', kalkan: { tip: 'scutum', g: .68, h: 1.04, kor: .95 }, migfer: 1, zirh: { kafa: .38, kolR: .4, baldirL: .5 }, can: 118, yuru: 1.95 },
  secutor: { tur: 'Secutor', silah: 'gladius', kalkan: { tip: 'scutum', g: .68, h: 1.04, kor: .95 }, migfer: 1, zirh: { kafa: .34, kolR: .55, baldirL: .5 }, can: 124, yuru: 2.25 },
  dimachaerus: { tur: 'Dimachaerus', silah: 'sica', cift: 1, kalkan: null, migfer: 1, zirh: { kafa: .38, govde: .8, karin: .8, kolR: .4, kolL: .4, baldirL: .4, baldirR: .4 }, can: 165, yuru: 2.5 },
};
// akil: refleks (sn), blok ve kaçış isabeti, saldırganlık, zincir, aldatma
export const RAKIP = [
  { ad: 'Celer', k: 'tiro', soz: 'İlk kez kuma çıkıyor. Elleri titriyor ama kılıcı keskin.', akil: { ref: .42, blok: .30, kac: .05, sal: .45, zin: .15, ald: 0, hiz: .84, guc: .62 }, odul: 60 },
  { ad: 'Skorpus', k: 'thraex', soz: 'Eğri kılıcıyla kalkanın arkasına uzanır. Çevresinde dön.', akil: { ref: .34, blok: .42, kac: .16, sal: .60, zin: .34, ald: .10, hiz: .94, guc: .74 }, odul: 90 },
  { ad: 'Kleon', k: 'hoplomachus', soz: 'Mızrağı uzundur. İçine girersen çaresiz kalır.', akil: { ref: .33, blok: .42, kac: .20, sal: .46, zin: .20, ald: .14, hiz: .92, guc: .66 }, odul: 120 },
  { ad: 'Nereus', k: 'retiarius', soz: 'Kalkanı yok ama ağı var. Ağ açılınca yana kaç.', akil: { ref: .28, blok: .10, kac: .50, sal: .62, zin: .30, ald: .18, hiz: 1.0, guc: .84 }, odul: 150 },
  { ad: 'Brutan', k: 'murmillo', soz: 'Yürüyen duvar. Tekmeyle kalkanını düşür, sonra vur.', akil: { ref: .27, blok: .66, kac: .04, sal: .55, zin: .36, ald: .20, hiz: .92, guc: 1.0 }, odul: 190 },
  { ad: 'Umbra', k: 'secutor', soz: 'Kovalayan. Miğferi kaygandır, bacaklarına çalış.', akil: { ref: .23, blok: .64, kac: .16, sal: .74, zin: .50, ald: .28, hiz: 1.05, guc: 1.05 }, odul: 240 },
  { ad: 'Aurelio', k: 'dimachaerus', soz: 'Primus Palus. İki kılıç, yirmi altı zafer, hiç yenilgi.', akil: { ref: .18, blok: .74, kac: .34, sal: .82, zin: .62, ald: .34, hiz: 1.10, guc: 1.32 }, odul: 400 },
];
