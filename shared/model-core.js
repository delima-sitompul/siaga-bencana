// Inferensi model "High Alert" tanpa TensorFlow, dipakai bersama oleh browser dan fungsi server.
// Arsitektur (dari capstone): Normalization(10 fitur numerik) + Embedding(provinsi, 6) + Embedding(kota, 20)
// -> Dense128 -> Dense64 -> Dense32 -> sigmoid. Bobot diekspor ke public/data/model.json oleh scripts/build-data.py.

function dense(x, { w, b }, relu) {
  const out = new Array(b.length);
  for (let j = 0; j < b.length; j++) {
    let s = b[j];
    for (let i = 0; i < x.length; i++) s += x[i] * w[i][j];
    out[j] = relu ? (s > 0 ? s : 0) : s;
  }
  return out;
}

export function createModel(M) {
  const FEATURES = M.features;
  const THRESHOLDS = { waspada: M.threshold_f1, siaga: M.threshold_selected };
  const provIndex = new Map(M.provinces.map((p, i) => [p, i]));
  const cityIndex = new Map(M.cities.map((c, i) => [c, i]));
  const knownLocation = (province, city) => provIndex.has(province) && cityIndex.has(city);

  /** Probabilitas High Alert (0–1). `input` memuat fitur numerik + province + city. */
  function probability(input, { unknownLocation = false } = {}) {
    const row = { ...input, quarter: Math.floor((Number(input.month) - 1) / 3) + 1 };
    const x = FEATURES.map((f, i) => (Number(row[f]) - M.norm.mean[i]) / Math.max(Math.sqrt(M.norm.var[i]), 1e-7));
    const pi = unknownLocation ? 0 : provIndex.get(row.province) ?? 0;
    const ci = unknownLocation ? 0 : cityIndex.get(row.city) ?? 0;
    let h = [...x, ...M.prov_emb[pi], ...M.city_emb[ci]];
    h = dense(h, M.layers[0], true);
    h = dense(h, M.layers[1], true);
    h = dense(h, M.layers[2], true);
    const z = dense(h, M.layers[3], false)[0];
    return 1 / (1 + Math.exp(-z));
  }

  function levelOf(p) {
    if (p >= THRESHOLDS.siaga) return 'siaga';
    if (p >= THRESHOLDS.waspada) return 'waspada';
    return 'normal';
  }

  const mean = (name) => M.norm.mean[FEATURES.indexOf(name)];
  const GROUPS = [
    { key: 'lokasi', label: 'Lokasi dan riwayat wilayah', apply: (r) => ({ ...r, __unknown: true }) },
    { key: 'bulan', label: 'Bulan', apply: (r) => ({ ...r, month: Math.round(mean('month')) }) },
    { key: 'kelembaban', label: 'Kelembaban', apply: (r) => ({ ...r, kelembaban_persen: mean('kelembaban_persen') }) },
    { key: 'suhu', label: 'Suhu', apply: (r) => ({ ...r, suhu_rata2_c: mean('suhu_rata2_c'), suhu_max_c: mean('suhu_max_c'), suhu_min_c: mean('suhu_min_c') }) },
    { key: 'hujan', label: 'Curah hujan harian', apply: (r) => ({ ...r, curah_hujan_mm: mean('curah_hujan_mm') }) },
    { key: 'hujan7', label: 'Akumulasi hujan 7 hari', apply: (r) => ({ ...r, hujan_akumulasi_7d_mm: mean('hujan_akumulasi_7d_mm') }) },
    { key: 'kering', label: 'Hari kering berturut-turut', apply: (r) => ({ ...r, hari_kering_berturut: mean('hari_kering_berturut') }) },
  ];

  /** Seberapa besar tiap kelompok masukan menggeser probabilitas dibanding kondisi rata-rata data latih. */
  function factors(input, p) {
    return GROUPS.map((g) => {
      const alt = g.apply(input);
      return { key: g.key, label: g.label, delta: p - probability(alt, { unknownLocation: !!alt.__unknown }) };
    }).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }

  return { FEATURES, THRESHOLDS, knownLocation, probability, levelOf, factors };
}
