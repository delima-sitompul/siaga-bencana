const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENT[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const titleCase = (s) => String(s).toLowerCase().replace(/(^|[\s/-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/ (Dan|Di|Ke|Dari) /g, (m) => m.toLowerCase());
export const pct = (x, d = 0) => (x * 100).toFixed(d).replace('.', ',') + '%';
export const num = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');
export const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const LEVEL = {
  normal: { label: 'Normal' },
  waspada: { label: 'Waspada' },
  siaga: { label: 'Siaga tinggi' },
};

/** Mode gelap atau terang: pilihan disimpan di browser, bawaannya mengikuti sistem. */
export function initTheme() {
  const root = document.documentElement;
  const btn = document.getElementById('theme');
  const sync = () => btn?.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  sync();
  btn?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('siaga.tema', root.dataset.theme); } catch { /* abaikan */ }
    sync();
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#0a141f' : '#f3f6fa');
  });
}

export function toast(msg, kind = '') {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

/** Dialog konfirmasi bawaan <dialog>, pengganti confirm(). */
export function confirmDialog(message, okLabel = 'Ya, hapus') {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.innerHTML = `<p style="margin:0;font-weight:500"></p><div class="btns"><button class="btn ghost small" value="no">Batal</button><button class="btn danger small" value="yes"></button></div>`;
    d.querySelector('p').textContent = message;
    d.querySelector('.danger').textContent = okLabel;
    d.addEventListener('click', (e) => {
      const v = e.target?.value;
      if (v) d.close(v);
    });
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes'); d.remove(); });
    document.body.appendChild(d);
    d.showModal();
  });
}

export function levelBadge(level) {
  return `<span class="badge ${level}">${esc(LEVEL[level].label)}</span>`;
}
