// Menghitung peluang High Alert untuk setiap kota x bulan (memakai cuaca rata-rata historis kota itu)
// dan menyiapkan bentuk provinsi untuk peta. Hasil: public/data/dashboard.json dan public/data/peta.json.
// Bentuk provinsi: paket npm @svg-maps/indonesia (Victor Cazanave, CC BY 4.0). Jalankan: npm run data:dash
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { probability } from '../api/_lib/model.js';

const R = JSON.parse(readFileSync(new URL('../public/data/regions.json', import.meta.url), 'utf8'));
const KEYS = ['curah_hujan_mm', 'suhu_rata2_c', 'suhu_max_c', 'suhu_min_c', 'kelembaban_persen', 'hujan_akumulasi_7d_mm', 'hari_kering_berturut'];

const cities = [];
for (const [prov, d] of Object.entries(R.data)) {
  for (const [city, c] of Object.entries(d.cities)) {
    const months = [];
    for (let m = 1; m <= 12; m++) {
      const src = c.months?.[m] || c.avg;
      const p = probability({ province: prov, city, month: m, freq_bencana: c.freq, ...Object.fromEntries(KEYS.map((k) => [k, src[k]])) });
      months.push(Math.round(p * 1000));
    }
    cities.push([prov, city, months]);
  }
}
writeFileSync(new URL('../public/data/dashboard.json', import.meta.url), JSON.stringify({ unit: 'permil', cities }));

const require = createRequire(import.meta.url);
const map = (await import(require.resolve('@svg-maps/indonesia'))).default;
const ID = { ac: 'ACEH', ba: 'BALI', bt: 'BANTEN', be: 'BENGKULU', go: 'GORONTALO', ja: 'JAMBI', jb: 'JAWA BARAT', jt: 'JAWA TENGAH', ji: 'JAWA TIMUR', kb: 'KALIMANTAN BARAT', ks: 'KALIMANTAN SELATAN', kt: 'KALIMANTAN TENGAH', ki: 'KALIMANTAN TIMUR', kr: 'KEPULAUAN RIAU', la: 'LAMPUNG', ma: 'MALUKU', mu: 'MALUKU UTARA', nb: 'NUSA TENGGARA BARAT', nt: 'NUSA TENGGARA TIMUR', pa: 'PAPUA', pb: 'PAPUA BARAT', ri: 'RIAU', sr: 'SULAWESI BARAT', sn: 'SULAWESI SELATAN', st: 'SULAWESI TENGAH', sg: 'SULAWESI TENGGARA', sa: 'SULAWESI UTARA', sb: 'SUMATERA BARAT', ss: 'SUMATERA SELATAN', su: 'SUMATERA UTARA' };
const items = map.locations.map((l) => ({ name: l.name, key: ID[l.id.replace('id-', '')] || null, d: l.path }));
writeFileSync(new URL('../public/data/peta.json', import.meta.url), JSON.stringify({ viewBox: map.viewBox, attribution: 'Bentuk provinsi: svg-maps/indonesia, Victor Cazanave, CC BY 4.0', items }));
console.log('ok', cities.length, 'kota;', items.filter((i) => i.key).length, 'provinsi berdata dari', items.length);
