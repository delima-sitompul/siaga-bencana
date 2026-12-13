import { loadRegions } from '../lib/data.js';
import { esc, $, titleCase, toast, confirmDialog } from '../lib/ui.js';
import { reports, newId } from '../lib/store.js';

export const title = 'Laporan';
const CATS = ['Banjir', 'Tanah longsor', 'Angin kencang', 'Kekeringan', 'Gelombang tinggi', 'Lainnya'];
const fmtDate = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

export async function render(root) {
  const R = await loadRegions();
  const provs = Object.keys(R.data).sort();
  root.innerHTML = `
  <div class="wrap">
    <div class="page-head"><div class="kicker">Laporan</div><h1>Catatan laporan lapangan</h1>
      <p>Catat kejadian yang Anda lihat. Laporan <b>hanya disimpan di browser perangkat ini</b>, tidak dikirim ke server dan tidak terlihat orang lain. Untuk pelaporan resmi, hubungi BPBD setempat.</p></div>
    <div class="reports-grid">
      <form class="card" id="rf" novalidate>
        <h2>Laporan baru</h2>
        <div class="field"><label for="t">Judul</label><input id="t" maxlength="80" required placeholder="Contoh: Genangan di jalan utama"><div class="err" data-e="t"></div></div>
        <div class="field"><label for="c">Jenis kejadian</label><select id="c">${CATS.map((c) => `<option>${c}</option>`).join('')}</select></div>
        <div class="row2">
          <div class="field"><label for="p">Provinsi</label><select id="p"><option value="">(opsional)</option>${provs.map((p) => `<option value="${esc(p)}">${esc(titleCase(p))}</option>`).join('')}</select></div>
          <div class="field"><label for="k">Kota / kabupaten</label><select id="k" disabled><option value="">(opsional)</option></select></div>
        </div>
        <div class="field"><label for="d">Keterangan</label><textarea id="d" maxlength="500" required placeholder="Apa yang terjadi, di mana, sejak kapan?"></textarea><div class="hint"><span id="cnt">0</span>/500 karakter</div><div class="err" data-e="d"></div></div>
        <button class="btn" type="submit">Simpan laporan</button>
      </form>
      <section>
        <div class="toolbar">
          <select id="fc" aria-label="Saring jenis"><option value="">Semua jenis</option>${CATS.map((c) => `<option>${c}</option>`).join('')}</select>
          <input id="fq" type="search" placeholder="Cari judul atau keterangan" aria-label="Cari laporan">
          <button class="btn ghost small" id="exp" type="button">Unduh JSON</button>
        </div>
        <div id="list"></div>
      </section>
    </div>
  </div>`;
  const sp = $('#p', root), sk = $('#k', root);
  sp.addEventListener('change', () => {
    const d = R.data[sp.value];
    sk.disabled = !d;
    sk.innerHTML = '<option value="">(opsional)</option>' + (d ? Object.keys(d.cities).sort().map((c) => `<option value="${esc(c)}">${esc(titleCase(c))}</option>`).join('') : '');
  });
  $('#d', root).addEventListener('input', (e) => { $('#cnt', root).textContent = e.target.value.length; });

  function draw() {
    const cat = $('#fc', root).value, q = $('#fq', root).value.trim().toLowerCase();
    const list = reports.all().filter((r) => (!cat || r.category === cat) && (!q || (r.title + ' ' + r.description).toLowerCase().includes(q)));
    $('#list', root).innerHTML = list.length ? list.map((r) => `
      <article class="report"><header><h3>${esc(r.title)}</h3><span class="badge plain">${esc(r.category)}</span></header>
        <p>${esc(r.description)}</p>
        <footer><span>${esc(fmtDate(r.createdAt))}${r.city ? ' · ' + esc(titleCase(r.city)) : r.province ? ' · ' + esc(titleCase(r.province)) : ''}</span>
          <span class="actions"><button class="btn danger small" data-del="${esc(r.id)}" type="button">Hapus</button></span></footer></article>`).join('')
      : `<div class="card empty-result">${reports.all().length ? 'Tidak ada laporan yang cocok dengan saringan.' : 'Belum ada laporan. Laporan yang Anda simpan akan muncul di sini.'}</div>`;
  }
  $('#fc', root).addEventListener('change', draw);
  $('#fq', root).addEventListener('input', draw);
  $('#list', root).addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (await confirmDialog('Hapus laporan ini dari perangkat? Tindakan ini tidak bisa dibatalkan.')) { reports.remove(b.dataset.del); draw(); toast('Laporan dihapus'); }
  });
  $('#exp', root).addEventListener('click', () => {
    const all = reports.all();
    if (!all.length) return toast('Belum ada laporan untuk diunduh');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }));
    a.download = 'laporan-siaga-bencana.json'; a.click(); URL.revokeObjectURL(a.href);
  });
  $('#rf', root).addEventListener('submit', (e) => {
    e.preventDefault();
    const t = $('#t', root).value.trim(), d = $('#d', root).value.trim();
    const errs = {};
    if (t.length < 3) errs.t = 'Judul minimal 3 karakter.';
    if (d.length < 10) errs.d = 'Keterangan minimal 10 karakter.';
    root.querySelectorAll('[data-e]').forEach((el) => { el.textContent = errs[el.dataset.e] || ''; $('#' + el.dataset.e, root).setAttribute('aria-invalid', errs[el.dataset.e] ? 'true' : 'false'); });
    if (Object.keys(errs).length) return $('#' + Object.keys(errs)[0], root).focus();
    const ok = reports.add({ id: newId(), title: t, category: $('#c', root).value, province: sp.value, city: sk.value, description: d, createdAt: Date.now() });
    if (!ok) return toast('Penyimpanan browser penuh atau dinonaktifkan', 'err');
    e.target.reset(); $('#cnt', root).textContent = '0'; sk.disabled = true;
    draw(); toast('Laporan disimpan di perangkat ini');
  });
  draw();
}
