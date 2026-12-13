// Penyimpanan di browser (localStorage). Tidak ada server database: data hanya ada di perangkat ini.
function read(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
const K = { reports: 'siaga.laporan.v1', history: 'siaga.riwayat.v1', draft: 'siaga.draf.v1' };

export const reports = {
  all: () => read(K.reports, []),
  add(r) { const all = reports.all(); all.unshift(r); return write(K.reports, all.slice(0, 200)); },
  remove(id) { return write(K.reports, reports.all().filter((r) => r.id !== id)); },
  clear() { return write(K.reports, []); },
};
export const history = {
  all: () => read(K.history, []),
  add(h) { const all = history.all().filter((x) => !(x.province === h.province && x.city === h.city && x.month === h.month)); all.unshift(h); return write(K.history, all.slice(0, 8)); },
  clear() { return write(K.history, []); },
};
export const draft = {
  get() { try { return JSON.parse(localStorage.getItem(K.draft)) || null; } catch { return null; } },
  set(v) { write(K.draft, v); },
  clear() { try { localStorage.removeItem(K.draft); } catch { /* abaikan */ } },
};
export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
