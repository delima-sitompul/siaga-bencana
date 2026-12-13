import { loadDashboard, loadPeta, engine } from '../lib/data.js';
import { esc, $, titleCase, BULAN, LEVEL } from '../lib/ui.js';

export const title = 'Dasbor';
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const f1 = (x) => (x * 100).toFixed(1).replace('.', ',');
const f0 = (x) => Math.round(x * 100);

// Kelas warna peta menurut rata-rata provinsi (bukan ambang model; ini ringkasan visual).
const BINS = [
  { max: 0.10, fill: 'var(--map-lo)', label: 'di bawah 10%' },
  { max: 0.19, fill: 'var(--normal)', label: '10–19%' },
  { max: 0.25, fill: 'var(--waspada)', label: '19–25%' },
  { max: Infinity, fill: 'var(--siaga)', label: '25% ke atas' },
];
const binOf = (v) => BINS.find((b) => v < b.max);

export async function render(root, query) {
  const [D, P, M] = await Promise.all([loadDashboard(), loadPeta(), engine()]);
  const th = M.THRESHOLDS;
  const cities = D.cities.map(([prov, city, m]) => ({ prov, city, p: m.map((x) => x / 1000) }));
  const provName = Object.fromEntries(P.items.filter((i) => i.key).map((i) => [i.key, i.name]));
  const nowMonth = new Date().getMonth() + 1;
  const qm = Number(query?.get('bulan'));
  const st = { month: qm >= 1 && qm <= 12 ? qm : nowMonth, prov: null, sel: null };

  root.innerHTML = `
  <div class="wrap dash">
    <div class="dash-head">
      <div><div class="kicker">Hasil model · cuaca rata-rata historis</div><h1 id="h1"></h1></div>
      <div class="chips" id="chips" role="group" aria-label="Pilih bulan">${BLN.map((b, i) => `<button class="chip" type="button" data-m="${i + 1}" aria-pressed="false">${b}</button>`).join('')}</div>
    </div>
    <div class="what"><div class="kicker">Apa ini?</div><p>Halaman ini menilai <b>tingkat siaga</b> tiap kota di setiap bulan, dari cuaca, lokasi, dan riwayat jumlah bencana. Ini <b>bukan ramalan</b> kapan bencana terjadi dan bukan peringatan resmi. <a href="#/tentang">Cara kerja dan batasan →</a></p></div>
    <div class="kpis" id="kpis"></div>
    <div class="dash-grid">
      <section class="card" aria-labelledby="mh">
        <div class="panel-head"><h2 id="mh">Rata-rata per provinsi</h2><span class="sub">Warna = rata-rata peluang High Alert kota-kotanya</span></div>
        <svg class="map-svg" id="map" viewBox="${P.viewBox}" role="group" aria-label="Peta Indonesia per provinsi">${P.items.map((it, i) => `<path data-i="${i}" d="${it.d}" ${it.key ? 'class="has" tabindex="0" role="button"' : 'class="none"'}><title>${esc(it.name)}${it.key ? '' : ' (tidak ada dalam data)'}</title></path>`).join('')}</svg>
        <p class="map-tip" id="tip" aria-live="polite"></p>
        <div class="legend">${BINS.map((b) => `<span><i style="background:${b.fill}"></i>${b.label}</span>`).join('')}<span><i style="background:var(--map-none)"></i>tidak ada dalam data</span></div>
        <div class="prov-rank"><h3>Provinsi dengan rata-rata tertinggi</h3><div id="provrank"></div></div>
      </section>
      <section class="card" aria-labelledby="rh">
        <div class="panel-head"><h2 id="rh"></h2><button class="reset" id="reset" type="button" hidden>Semua provinsi</button></div>
        <ol class="rank" id="rank"></ol>
      </section>
    </div>
    <section class="card curve-panel" aria-labelledby="ch">
      <div class="curve-top">
        <div><h2 id="ch" style="margin:0"></h2><div class="sub" style="font-size:.82rem;color:var(--muted)">Peluang High Alert per bulan, memakai cuaca rata-rata kota itu</div></div>
        <div class="pick"><label for="city">Pilih kota atau kabupaten</label><select id="city"></select></div>
      </div>
      <svg class="curve-svg" id="curve" viewBox="0 0 720 240" role="img"></svg>
      <div class="curve-legend"><span><i style="border-color:var(--waspada)"></i>batas Waspada ${f0(th.waspada)}%</span><span><i style="border-color:var(--siaga)"></i>batas Siaga tinggi ${f0(th.siaga)}%</span></div>
      <p class="curve-cap" id="cap"></p>
      <div class="dash-cta"><span class="muted" style="font-size:.9rem">Punya data cuaca yang lebih baru? Masukkan sendiri di halaman Prediksi.</span><a class="btn" id="go" href="#/prediksi">Cek kota Anda</a></div>
    </section>
    <p class="fine">Peta dan peringkat memakai cuaca rata-rata historis tiap kota per bulan, bukan cuaca hari ini dan bukan kejadian nyata. Keluaran model, bukan peringatan resmi. Ikuti BMKG dan BPBD. ${esc(P.attribution)}.</p>
  </div>`;

  const sel = $('#city', root);
  sel.innerHTML = [...new Set(cities.map((c) => c.prov))].sort().map((pv) => `<optgroup label="${esc(titleCase(pv))}">${cities.filter((c) => c.prov === pv).sort((a, b) => a.city.localeCompare(b.city)).map((c) => `<option value="${esc(c.prov)}|${esc(c.city)}">${esc(titleCase(c.city))}</option>`).join('')}</optgroup>`).join('');

  const at = (c) => c.p[st.month - 1];
  const rankedAll = () => [...cities].sort((a, b) => at(b) - at(a));

  function drawMap() {
    const byProv = {};
    for (const c of cities) (byProv[c.prov] ??= []).push(at(c));
    const mean = Object.fromEntries(Object.entries(byProv).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]));
    root.querySelectorAll('#map path.has').forEach((el) => {
      const it = P.items[+el.dataset.i];
      el.style.fill = binOf(mean[it.key]).fill;
      el.classList.toggle('sel', st.prov === it.key);
      el.setAttribute('aria-label', `${it.name}: rata-rata ${f1(mean[it.key])}%`);
    });
    drawMap.mean = mean;
    const top5 = Object.entries(mean).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const mx = Math.max(...top5.map((x) => x[1]), 0.01);
    $('#provrank', root).innerHTML = top5.map(([k, v]) => `<button type="button" data-prov="${esc(k)}" ${st.prov === k ? 'aria-current="true"' : ''}><span>${esc(titleCase(k))}</span><span class="bar"><i style="width:${(v / mx * 100).toFixed(0)}%;background:${binOf(v).fill}"></i></span><span class="v">${f1(v)}%</span></button>`).join('');
  }

  function tipFor(i) {
    const it = P.items[i];
    $('#tip', root).innerHTML = it.key
      ? `<b>${esc(it.name)}</b>: rata-rata ${f1(drawMap.mean[it.key])}% dari ${cities.filter((c) => c.prov === it.key).length} kota. Klik untuk melihat peringkat provinsi ini.`
      : `<b>${esc(it.name)}</b>: tidak ada dalam data, jadi tidak dinilai.`;
  }
  const tipDefault = () => { $('#tip', root).textContent = 'Arahkan atau ketuk sebuah provinsi untuk melihat rata-ratanya.'; };

  function drawKpis() {
    const n = { siaga: 0, waspada: 0, normal: 0 };
    for (const c of cities) n[M.levelOf(at(c))]++;
    $('#kpis', root).innerHTML = `
      <div class="kpi s"><b>${n.siaga}</b><span>kota Siaga tinggi</span></div>
      <div class="kpi w"><b>${n.waspada}</b><span>kota Waspada</span></div>
      <div class="kpi n"><b>${n.normal}</b><span>kota Normal</span></div>
      <div class="kpi"><b>${cities.length}</b><span>kota dan kabupaten dinilai</span></div>`;
  }

  function drawRank() {
    const list = rankedAll().filter((c) => !st.prov || c.prov === st.prov).slice(0, 10);
    $('#rh', root).textContent = st.prov ? `Tertinggi di ${titleCase(st.prov)}, ${BULAN[st.month - 1]}` : `10 kota tertinggi, ${BULAN[st.month - 1]}`;
    $('#reset', root).hidden = !st.prov;
    $('#rank', root).innerHTML = list.map((c, i) => {
      const lv = M.levelOf(at(c));
      const on = st.sel && st.sel.prov === c.prov && st.sel.city === c.city;
      return `<li><button type="button" data-k="${esc(c.prov)}|${esc(c.city)}" ${on ? 'aria-current="true"' : ''}><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="c">${esc(titleCase(c.city))}<small>${esc(titleCase(c.prov))} · ${LEVEL[lv].label}</small></span><span class="p ${lv}">${f1(at(c))}%</span></button></li>`;
    }).join('');
  }

  function drawCurve() {
    const c = cities.find((x) => x.prov === st.sel.prov && x.city === st.sel.city);
    sel.value = `${c.prov}|${c.city}`;
    $('#ch', root).textContent = `${titleCase(c.city)}, 12 bulan`;
    const W = Math.max(320, Math.min(720, Math.round($('#curve', root).parentElement.clientWidth - 44) || 720)), H = 240, L = 38, T = 22, B = 30, iw = W - L - 8, ih = H - T - B;
    const max = Math.max(...c.p);
    const ymax = Math.max(0.5, Math.min(1, Math.ceil(max * 10) / 10));
    const y = (v) => T + ih - (v / ymax) * ih;
    const bw = iw / 12;
    let g = '';
    for (const v of [0, ymax / 2, ymax]) g += `<line class="gl" x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${f0(v)}%</text>`;
    c.p.forEach((v, i) => {
      const lv = M.levelOf(v), x = L + i * bw + bw * 0.16, w = bw * 0.68, h = Math.max(2, ih * (v / ymax));
      g += `<rect x="${x.toFixed(1)}" y="${(T + ih - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="var(--${lv})" ${i + 1 === st.month ? 'stroke="var(--ink)" stroke-width="2"' : ''}><title>${BULAN[i]}: ${f1(v)}% (${LEVEL[lv].label})</title></rect>`;
      g += `<text class="val" x="${(x + w / 2).toFixed(1)}" y="${(T + ih - h - 5).toFixed(1)}" text-anchor="middle">${f0(v)}</text>`;
      g += `<text x="${(x + w / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle" ${i + 1 === st.month ? 'style="fill:var(--ink);font-weight:700"' : ''}>${BLN[i]}</text>`;
    });
    for (const [v, cl, lab] of [[th.waspada, 'waspada', 'Waspada'], [th.siaga, 'siaga', 'Siaga']]) {
      if (v <= ymax) g += `<line class="th" x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--${cl})"/>`;
    }
    const svg = $('#curve', root);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('aria-label', `Peluang High Alert ${titleCase(c.city)} per bulan, tertinggi ${f1(max)} persen`);
    svg.innerHTML = g;
    const hi = c.p.indexOf(max), lo = c.p.indexOf(Math.min(...c.p));
    $('#cap', root).textContent = `Tertinggi ${BULAN[hi]} (${f1(c.p[hi])}%), terendah ${BULAN[lo]} (${f1(c.p[lo])}%). Bulan ${BULAN[st.month - 1]} diberi garis tepi.`;
    $('#go', root).href = `#/prediksi?provinsi=${encodeURIComponent(c.prov)}&kota=${encodeURIComponent(c.city)}&bulan=${st.month}`;
  }

  function drawAll() {
    $('#h1', root).textContent = `Peta risiko bulan ${BULAN[st.month - 1]}`;
    root.querySelectorAll('#chips .chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.m === st.month)));
    drawMap(); drawKpis(); drawRank(); drawCurve();
  }

  const pick = (k) => { const [prov, city] = k.split('|'); st.sel = { prov, city }; };
  const top = rankedAll()[0];
  st.sel = { prov: top.prov, city: top.city };
  tipDefault();

  $('#chips', root).addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    st.month = +b.dataset.m;
    history.replaceState(null, '', `#/?bulan=${st.month}`);
    drawAll();
  });
  $('#provrank', root).addEventListener('click', (e) => {
    const b = e.target.closest('button[data-prov]'); if (!b) return;
    st.prov = st.prov === b.dataset.prov ? null : b.dataset.prov; drawMap(); drawRank();
  });
  const map = $('#map', root);
  const hit = (e) => e.target.closest('path.has');
  map.addEventListener('mouseover', (e) => { const p = hit(e); if (p) tipFor(+p.dataset.i); });
  map.addEventListener('focusin', (e) => { const p = hit(e); if (p) tipFor(+p.dataset.i); });
  map.addEventListener('mouseleave', tipDefault);
  const toggle = (p) => { const k = P.items[+p.dataset.i].key; st.prov = st.prov === k ? null : k; drawMap(); drawRank(); tipFor(+p.dataset.i); };
  map.addEventListener('click', (e) => { const p = hit(e); if (p) toggle(p); });
  map.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && hit(e)) { e.preventDefault(); toggle(hit(e)); } });
  $('#reset', root).addEventListener('click', () => { st.prov = null; drawMap(); drawRank(); });
  $('#rank', root).addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    pick(b.dataset.k); drawRank(); drawCurve();
    $('#ch', root).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  sel.addEventListener('change', () => { pick(sel.value); drawRank(); drawCurve(); });
  drawAll();
  let lastW = 0;
  const onResize = () => { const w = $('#curve', root)?.parentElement.clientWidth || 0; if (Math.abs(w - lastW) > 30) { lastW = w; drawCurve(); } };
  lastW = $('#curve', root).parentElement.clientWidth;
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}
