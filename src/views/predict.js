import { loadRegions, predict } from '../lib/data.js';
import { esc, $, titleCase, pct, num, BULAN, LEVEL, levelBadge, toast } from '../lib/ui.js';
import { gaugeSvg } from '../lib/gauge.js';
import { history } from '../lib/store.js';

export const title = 'Prediksi';

const FIELDS = [
  ['curah_hujan_mm', 'Curah hujan harian', 'mm', 'Hujan pada hari yang dinilai'],
  ['hujan_akumulasi_7d_mm', 'Akumulasi hujan 7 hari', 'mm', 'Total hujan satu pekan terakhir'],
  ['suhu_rata2_c', 'Suhu rata-rata', '°C', ''],
  ['suhu_max_c', 'Suhu maksimum', '°C', ''],
  ['suhu_min_c', 'Suhu minimum', '°C', ''],
  ['kelembaban_persen', 'Kelembaban', '%', 'Kelembaban udara relatif'],
  ['hari_kering_berturut', 'Hari kering berturut-turut', 'hari', 'Hari tanpa hujan sampai hari ini'],
];

export async function render(root) {
  const R = await loadRegions();
  const provs = Object.keys(R.data).sort();
  root.innerHTML = `
  <div class="wrap">
    <div class="page-head"><div class="kicker">Prediksi</div><h1>Prediksi tingkat siaga</h1>
      <p>Pilih lokasi dan bulan. Nilai cuaca terisi dari rata-rata historis kota tersebut; ubah bila Anda punya data yang lebih baru.</p></div>
    <div class="predict-grid">
      <form class="card" id="f" novalidate>
        <div id="formerr" role="alert"></div>
        <fieldset><legend>Lokasi dan waktu</legend>
          <div class="row2">
            <div class="field"><label for="province">Provinsi</label>
              <select id="province" name="province" required><option value="">Pilih provinsi…</option>${provs.map((p) => `<option value="${esc(p)}">${esc(titleCase(p))}</option>`).join('')}</select></div>
            <div class="field"><label for="city">Kota / kabupaten</label>
              <select id="city" name="city" required disabled><option value="">Pilih provinsi dulu</option></select></div>
          </div>
          <div class="field"><label for="month">Bulan</label>
            <select id="month" name="month">${BULAN.map((b, i) => `<option value="${i + 1}">${b}</option>`).join('')}</select></div>
          <div class="info-chip" id="freqinfo" hidden></div>
        </fieldset>
        <fieldset><legend>Kondisi cuaca</legend>
          <div class="row2">${FIELDS.map(([k, l, u, h]) => `
            <div class="field"><label for="${k}">${l}</label>
              <div class="unit-wrap"><input id="${k}" name="${k}" inputmode="decimal" autocomplete="off" required><span class="unit">${u}</span></div>
              ${h ? `<div class="hint">${h}</div>` : ''}<div class="err" data-err="${k}"></div></div>`).join('')}
          </div>
        </fieldset>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
          <button class="btn" type="submit" id="go">Prediksi sekarang</button>
          <button class="btn ghost" type="button" id="reset">Isi ulang dari rata-rata kota</button>
        </div>
      </form>
      <div class="result-col">
        <div class="card" id="result"><div class="empty-result"><div class="eyebrow" style="justify-content:center">Hasil</div>Hasil prediksi akan muncul di sini setelah Anda memilih lokasi dan menekan <b>Prediksi sekarang</b>.</div></div>
        <div class="card" id="hist-card" hidden><div class="eyebrow">Riwayat di perangkat ini</div><ul class="history" id="hist"></ul>
          <button class="btn ghost small" id="clearhist" style="margin-top:12px">Hapus riwayat</button></div>
      </div>
    </div>
  </div>`;

  const f = $('#f', root), sp = $('#province', root), sc = $('#city', root), sm = $('#month', root);
  const cityData = () => R.data[sp.value]?.cities[sc.value];

  function fillCities() {
    const d = R.data[sp.value];
    sc.disabled = !d;
    sc.innerHTML = d ? `<option value="">Pilih kota atau kabupaten…</option>` + Object.keys(d.cities).sort().map((c) => `<option value="${esc(c)}">${esc(titleCase(c))}</option>`).join('') : '<option value="">Pilih provinsi dulu</option>';
  }
  function autofill() {
    const c = cityData();
    const info = $('#freqinfo', root);
    if (!c) { info.hidden = true; return; }
    const src = c.months?.[sm.value] || c.avg;
    for (const [k] of FIELDS) $('#' + k, root).value = num(src[k], 1);
    info.hidden = false;
    info.innerHTML = `<span aria-hidden="true">ⓘ</span><span>Nilai cuaca diisi dari rata-rata ${esc(titleCase(sc.value))} pada bulan ${BULAN[sm.value - 1]} (${c.months?.[sm.value] ? `${c.months[sm.value].n} hari data` : 'rata-rata semua bulan, data bulan ini tidak ada'}). Riwayat bencana kota ini: <b>${c.freq}</b> kejadian dalam data, ikut diperhitungkan otomatis.</span>`;
  }
  sp.addEventListener('change', () => { fillCities(); autofill(); });
  sc.addEventListener('change', autofill);
  sm.addEventListener('change', autofill);
  $('#reset', root).addEventListener('click', autofill);

  function showErrors(fields = {}, msg = '') {
    $('#formerr', root).innerHTML = msg ? `<div class="alert-box">${esc(msg)}</div>` : '';
    root.querySelectorAll('[data-err]').forEach((el) => { const m = fields[el.dataset.err]; el.textContent = m || ''; $('#' + el.dataset.err, root).setAttribute('aria-invalid', m ? 'true' : 'false'); });
    for (const k of ['province', 'city']) $('#' + k, root).setAttribute('aria-invalid', fields[k] ? 'true' : 'false');
    const first = Object.keys(fields)[0];
    if (first) $('#' + first, root)?.focus();
  }

  function renderResult(r, input) {
    const L = LEVEL[r.level];
    const maxAbs = Math.max(...r.factors.map((x) => Math.abs(x.delta)), 0.01);
    $('#result', root).innerHTML = `
      <div class="eyebrow">Hasil · ${esc(titleCase(input.city))}, ${BULAN[input.month - 1]}</div>
      ${gaugeSvg(r.probability, r.thresholds, `Probabilitas High Alert ${pct(r.probability, 1)}, tingkat ${L.label}`)}
      <div class="level-title ${r.level}">${L.label}</div>
      <div class="prob">Probabilitas High Alert ${pct(r.probability, 1)}</div>
      <div class="thr"><span class="badge normal">Normal &lt; ${pct(r.thresholds.waspada)}</span><span class="badge waspada">Waspada ${pct(r.thresholds.waspada)}–${pct(r.thresholds.siaga)}</span><span class="badge siaga">Siaga ≥ ${pct(r.thresholds.siaga)}</span></div>
      <p>${esc(r.recommendation)}</p>
      ${r.knownLocation ? '' : '<div class="note-box">Lokasi ini tidak dikenal model; riwayat wilayah tidak dipakai.</div>'}
      <h3 style="margin-top:18px">Apa yang menggeser angkanya?</h3>
      <p class="muted" style="font-size:.88rem">Tiap kelompok masukan diganti dengan nilai rata-rata data latih. Selisihnya menunjukkan seberapa besar kelompok itu menaikkan (merah) atau menurunkan (hijau) probabilitas.</p>
      <div>${r.factors.map((x) => `<div class="factor"><span>${esc(x.label)}</span><span class="fbar" aria-hidden="true"><i class="${x.delta >= 0 ? 'up' : 'down'}" style="width:${(Math.abs(x.delta) / maxAbs * 50).toFixed(1)}%"></i></span><span class="v">${x.delta >= 0 ? '+' : '−'}${(Math.abs(x.delta) * 100).toFixed(1).replace('.', ',')} poin</span></div>`).join('')}</div>
      <p class="muted" style="font-size:.84rem;margin-top:14px">Model dilatih pada data historis dan lemah mendeteksi kejadian langka. Ini alat belajar, bukan peringatan dini resmi.</p>`;
  }

  function renderHistory() {
    const h = history.all();
    $('#hist-card', root).hidden = !h.length;
    $('#hist', root).innerHTML = h.map((x, i) => `<li><button type="button" data-i="${i}"><span>${esc(titleCase(x.city))} · ${BULAN[x.month - 1]}</span>${levelBadge(x.level)}</button></li>`).join('');
  }
  $('#hist', root).addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const x = history.all()[+b.dataset.i]; if (!x) return;
    sp.value = x.province; fillCities(); sc.value = x.city; sm.value = x.month;
    for (const [k] of FIELDS) $('#' + k, root).value = num(x.input[k], 1);
    f.requestSubmit();
  });
  $('#clearhist', root).addEventListener('click', () => { history.clear(); renderHistory(); });

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('#go', root);
    const c = cityData();
    const body = { province: sp.value, city: sc.value, month: sm.value, freq_bencana: c?.freq ?? 0 };
    for (const [k] of FIELDS) body[k] = $('#' + k, root).value.trim();
    btn.disabled = true; btn.textContent = 'Menghitung…';
    $('#result', root).innerHTML = '<div class="skeleton" style="height:120px"></div><div class="skeleton" style="margin-top:12px;width:60%"></div>';
    try {
      const r = await predict(body);
      showErrors();
      renderResult(r, { city: body.city, month: +body.month });
      history.add({ province: body.province, city: body.city, month: +body.month, level: r.level, p: r.probability, input: Object.fromEntries(FIELDS.map(([k]) => [k, Number(String(body[k]).replace(',', '.'))])) });
      renderHistory();
      $('#result', root).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (err) {
      $('#result', root).innerHTML = '<div class="empty-result">Belum ada hasil. Periksa isian di sebelah kiri.</div>';
      showErrors(err.fields, Object.keys(err.fields || {}).length ? 'Ada isian yang perlu diperbaiki.' : err.message);
      toast('Prediksi gagal', 'err');
    } finally { btn.disabled = false; btn.textContent = 'Prediksi sekarang'; }
  });

  // Pra-isi dari tautan dasbor (#/prediksi?provinsi=...&kota=...&bulan=...)
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  if (q.get('provinsi') && R.data[q.get('provinsi')]) {
    sp.value = q.get('provinsi'); fillCities();
    if (R.data[sp.value].cities[q.get('kota')]) sc.value = q.get('kota');
    const bm = Number(q.get('bulan')); if (bm >= 1 && bm <= 12) sm.value = String(bm);
    autofill();
  }
  renderHistory();
}
