// Validasi masukan dan penyusunan respons prediksi, dipakai bersama oleh browser dan fungsi server.
export const LIMITS = {
  curah_hujan_mm: [0, 500, 'Curah hujan harian'],
  suhu_rata2_c: [5, 45, 'Suhu rata-rata'],
  suhu_max_c: [5, 50, 'Suhu maksimum'],
  suhu_min_c: [0, 40, 'Suhu minimum'],
  kelembaban_persen: [0, 100, 'Kelembaban'],
  hujan_akumulasi_7d_mm: [0, 1500, 'Akumulasi hujan 7 hari'],
  hari_kering_berturut: [0, 120, 'Hari kering berturut-turut'],
  month: [1, 12, 'Bulan'],
};

/** Mengembalikan { value } yang sudah dibersihkan atau { errors: {field: pesan} }. */
export function validatePrediction(body, knownLocation) {
  const errors = {};
  const value = {};
  const b = body && typeof body === 'object' ? body : {};
  for (const [k, [lo, hi, label]] of Object.entries(LIMITS)) {
    const raw = b[k];
    const n = typeof raw === 'string' ? Number(raw.replace(',', '.')) : raw;
    if (raw === undefined || raw === null || raw === '' || !Number.isFinite(n)) errors[k] = `${label} wajib diisi dengan angka.`;
    else if (n < lo || n > hi) errors[k] = `${label} harus antara ${lo} dan ${hi}.`;
    else value[k] = n;
  }
  value.month = Math.round(value.month);
  for (const k of ['province', 'city']) {
    const s = typeof b[k] === 'string' ? b[k].trim().toUpperCase() : '';
    if (!s) errors[k] = k === 'province' ? 'Pilih provinsi.' : 'Pilih kota atau kabupaten.';
    else value[k] = s;
  }
  if (!errors.suhu_min_c && !errors.suhu_max_c && value.suhu_min_c > value.suhu_max_c)
    errors.suhu_min_c = 'Suhu minimum tidak boleh lebih tinggi dari suhu maksimum.';
  if (!errors.suhu_rata2_c && !errors.suhu_min_c && !errors.suhu_max_c &&
      (value.suhu_rata2_c < value.suhu_min_c - 0.5 || value.suhu_rata2_c > value.suhu_max_c + 0.5))
    errors.suhu_rata2_c = 'Suhu rata-rata harus berada di antara suhu minimum dan maksimum.';
  if (Object.keys(errors).length) return { errors };
  value.freq_bencana = Number.isFinite(Number(b.freq_bencana)) ? Number(b.freq_bencana) : 0;
  value.known = knownLocation(value.province, value.city);
  return { value };
}

const REKOMENDASI = {
  normal: 'Risiko normal. Tetap pantau prakiraan cuaca dari BMKG dan laporan di wilayah Anda.',
  waspada: 'Waspada. Kondisi di atas batas peringatan dini model. Periksa saluran air, siapkan tas siaga, dan pantau informasi BMKG/BPBD setempat.',
  siaga: 'Siaga tinggi. Model menandai wilayah ini pada tingkat risiko tertinggi. Pastikan jalur dan tempat evakuasi diketahui dan ikuti arahan BPBD setempat.',
};

/** Hasil lengkap untuk satu masukan yang sudah divalidasi. */
export function buildResult(model, value) {
  const p = model.probability(value, { unknownLocation: !value.known });
  const level = model.levelOf(p);
  return {
    ok: true,
    probability: +p.toFixed(4),
    level,
    riskLevel: p >= model.THRESHOLDS.siaga ? 'High Alert' : 'Normal Risk',
    thresholds: model.THRESHOLDS,
    recommendation: REKOMENDASI[level],
    knownLocation: value.known,
    factors: model.factors(value, p).map((f) => ({ ...f, delta: +f.delta.toFixed(4) })),
  };
}
