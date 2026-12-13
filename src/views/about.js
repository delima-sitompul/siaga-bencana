import { loadRegions, engine } from '../lib/data.js';
import { pct } from '../lib/ui.js';

export const title = 'Tentang model';

const TIM = [
  ['Muhammad Fadhil Habibi', 'Full-stack web developer'],
  ['Syayyiqul Hanif M', 'Full-stack web developer'],
  ['Tua Delima Sitompul', 'Data scientist: pembersihan dan pra-pemrosesan data sebelum masuk ke model'],
  ['Irfan Yudhistira', 'Data scientist'],
  ['Firdaus Akmal Budiman', 'AI engineer'],
];

export async function render(root) {
  const [R, M] = await Promise.all([loadRegions(), engine()]);
  const a = R.metrics.test_metrics_selected_threshold, b = R.metrics.test_metrics_best_f1_threshold;
  const th = M.THRESHOLDS;
  const n = (x) => x.toLocaleString('id-ID');
  const row = (name, m) => `<tr><td>${name}</td><td class="n">${m.threshold.toFixed(2).replace('.', ',')}</td><td class="n">${pct(m.accuracy, 1)}</td><td class="n">${pct(m.precision_high_alert, 1)}</td><td class="n">${pct(m.recall_high_alert, 1)}</td><td class="n">${pct(m.f1_high_alert, 1)}</td></tr>`;
  root.innerHTML = `
  <div class="wrap about">
    <div class="kicker">Tentang model</div>
    <h1>Cara kerja dan batasan</h1>
    <p class="lead">Siaga Bencana menilai <b>tingkat siaga</b> sebuah kota di bulan tertentu. Ia tidak meramalkan kapan atau di mana bencana akan terjadi. Berikut dari mana angkanya datang, seberapa bisa dipercaya, dan apa yang belum bisa dilakukannya.</p>

    <div class="grid3">
      <div class="card step"><div class="num">1 · DATA</div><h3>Riwayat dan cuaca</h3><p>${n(R.rows)} baris: satu kota di satu bulan, dengan cuaca, nama kota, bulan, dan riwayat jumlah bencana. Riwayat kejadian dari BNPB, cuaca dari NASA POWER.</p><p class="tag">${R.cities} kota dan kabupaten · ${Object.keys(R.data).length} provinsi</p></div>
      <div class="card step"><div class="num">2 · MODEL</div><h3>Jaringan saraf tabular</h3><p>Memakai 10 angka (hujan, suhu, kelembaban, bulan, dan lainnya) ditambah provinsi dan kota. Hasilnya satu angka: peluang High Alert.</p><p class="tag">Keras · 3 lapis tersembunyi</p></div>
      <div class="card step"><div class="num">3 · HASIL</div><h3>Tiga tingkat siaga</h3><p>Peluang diterjemahkan ke Normal, Waspada, atau Siaga tinggi, supaya mudah dibaca tanpa memahami angkanya.</p><p class="tag">Ambang ${th.waspada.toFixed(2).replace('.', ',')} dan ${th.siaga.toFixed(2).replace('.', ',')}</p></div>
    </div>

    <div class="grid2">
      <div class="card"><h2>Arti tiap tingkat</h2>
        <p class="muted" style="font-size:.9rem;margin:4px 0 10px">Label pelatihan: High Alert bila <span class="mono">risk_score &gt; 0,35</span> di dataset, sekitar ${pct(R.hi_share)} baris.</p>
        <div class="levels">
          <div><i style="background:var(--normal)"></i><b>Normal</b><span class="r">di bawah ${pct(th.waspada)}</span><span class="d">Peluang High Alert rendah</span></div>
          <div><i style="background:var(--waspada)"></i><b>Waspada</b><span class="r">${pct(th.waspada)} sampai ${pct(th.siaga)}</span><span class="d">Perlu diperhatikan; menangkap lebih banyak kasus tetapi lebih sering salah alarm</span></div>
          <div><i style="background:var(--siaga)"></i><b>Siaga tinggi</b><span class="r">${pct(th.siaga)} ke atas</span><span class="d">Peluang tinggi; lebih jarang salah, tetapi banyak kasus terlewat</span></div>
        </div></div>
      <div class="card"><h2>Asal label</h2>
        <p style="color:var(--ink2);margin-top:8px">Skor risiko dibentuk tim dari data BNPB dan cuaca NASA POWER, lewat pembersihan data, analisis eksplorasi, dan rekayasa fitur. Model lalu belajar menebak apakah skor sebuah kota dan bulan melewati 0,35.</p>
        <p class="muted" style="font-size:.9rem">Rumus rinci skor tidak didokumentasikan di repositori proyek asli.</p></div>
    </div>

    <div class="kicker">Angka yang jujur</div>
    <div class="grid3" style="margin-bottom:10px">
      <div class="card stat"><b>${pct(a.accuracy, 1)}</b><div class="l">Akurasi pada data uji</div><p>Menebak &ldquo;Normal&rdquo; terus saja sudah benar ${pct(R.metrics.majority_baseline_accuracy, 1)}. Selisihnya tipis, jadi akurasi saja tidak cukup untuk menilai.</p></div>
      <div class="card stat"><b style="color:var(--siaga-t)">${pct(a.recall_high_alert, 1)}</b><div class="l">Kasus High Alert tertangkap, ambang ${a.threshold.toFixed(2).replace('.', ',')}</div><p>Dari yang ditandai Siaga tinggi, ${pct(a.precision_high_alert, 1)} memang High Alert. Jarang salah alarm, tetapi banyak yang terlewat.</p></div>
      <div class="card stat"><b style="color:var(--waspada-t)">${pct(b.recall_high_alert, 0)}</b><div class="l">Kasus tertangkap, ambang ${b.threshold.toFixed(2).replace('.', ',')}</div><p>Lebih banyak tertangkap, tetapi hanya ${pct(b.precision_high_alert, 0)} tanda yang benar. Karena itu ada tingkat Waspada di tengah.</p></div>
    </div>
    <p class="muted" style="font-size:.88rem;margin:0 0 30px">Dihitung pada ${n(R.metrics.split_sizes.test)} baris data uji yang tidak dipakai saat pelatihan. Dalam uji sensitivitas, hasil model lebih ditentukan oleh kota, bulan, dan kelembaban daripada curah hujan.</p>

    <div class="card" style="margin-bottom:30px"><h2>Dua ambang dibandingkan</h2>
      <div class="tablewrap"><table class="t"><thead><tr><th>Ambang</th><th class="n">Nilai</th><th class="n">Akurasi</th><th class="n">Presisi</th><th class="n">Recall</th><th class="n">F1</th></tr></thead><tbody>
        ${row('Asli capstone (Siaga tinggi)', a)}${row('Terbaik untuk F1 (Waspada)', b)}</tbody></table></div></div>

    <div class="grid2">
      <div class="card"><h2>Batasan</h2><ul class="limits">
        <li>Bukan peringatan dini resmi. Untuk keputusan nyata, ikuti BMKG dan BPBD.</li>
        <li>Peta dan peringkat memakai <b>cuaca rata-rata historis</b> per bulan, bukan cuaca hari ini.</li>
        <li>Dataset tidak punya kolom tanggal, hanya bulan, jadi model tidak melihat kejadian harian.</li>
        <li>DKI Jakarta, DI Yogyakarta, Kalimantan Utara, dan Bangka Belitung tidak ada di data, jadi tidak dinilai.</li>
        <li>Laporan lapangan tersimpan hanya di browser Anda, tanpa akun dan tanpa server database.</li></ul></div>
      <div class="card"><h2>Tim</h2>
        <p class="muted" style="font-size:.9rem;margin:2px 0 8px">Capstone Coding Camp DBS Foundation 2026, tim CC26-PSU385. Peran menurut dokumen rencana proyek.</p>
        <div class="team">${TIM.map(([nm, rl]) => `<div><span class="nm">${nm}</span><span class="rl">${rl}</span></div>`).join('')}</div>
        <p class="muted" style="font-size:.85rem;margin:12px 0 0;border-top:1px solid var(--line);padding-top:12px">Aplikasi asli: <a href="https://github.com/naththexplorer/SmartPredictionSystemDicodingxDBS" rel="noopener">github.com/naththexplorer/SmartPredictionSystemDicodingxDBS</a>. Pada aplikasi asli, grafik dasbor dan peta memakai data contoh atas saran advisor karena backend belum terhubung. Rancangan ulang oleh Delima ini menampilkan keluaran model sungguhan.</p></div>
    </div>

    <div class="card"><h2>Detail teknis</h2>
      <dl class="kv"><dt>Masukan numerik</dt><dd>curah hujan, suhu rata-rata/maks/min, kelembaban, hujan 7 hari, hari kering berturut-turut, bulan, kuartal, frekuensi bencana kota</dd>
        <dt>Masukan kategori</dt><dd>provinsi (embedding 6 dimensi), kota (embedding 20 dimensi)</dd>
        <dt>Arsitektur</dt><dd>Normalisasi, lalu Dense 128, 64, 32 (ReLU), keluaran sigmoid</dd>
        <dt>Di aplikasi ini</dt><dd>Bobot Keras yang sama dijalankan ulang dalam JavaScript, langsung di browser Anda (tanpa TensorFlow dan tanpa server). Hasilnya dicocokkan dengan 25 prediksi tersimpan dari versi asli, selisih terbesar 0,00005.</dd></dl></div>
  </div>`;
}
