import './styles.css';
import { $, $$, initTheme } from './lib/ui.js';

const routes = {
  '/': () => import('./views/home.js'),
  '/prediksi': () => import('./views/predict.js'),
  '/laporan': () => import('./views/reports.js'),
  '/tentang': () => import('./views/about.js'),
};
let cleanup = null;
let token = 0;

async function render() {
  const path = (location.hash.replace(/^#/, '').split('?')[0]) || '/';
  if (path === '/peta') { location.replace('#/'); return; } // halaman peta lama kini bagian dari dasbor
  const loader = routes[path] || routes['/'];
  const my = ++token;
  const main = $('#main');
  if (cleanup) { try { cleanup(); } catch { /* abaikan */ } cleanup = null; }
  $$('#nav a').forEach((a) => (a.dataset.route === (routes[path] ? path : '/') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  main.innerHTML = '<div class="wrap" style="padding:40px 24px"><div class="skeleton" style="width:40%;height:34px"></div><div class="skeleton" style="margin-top:14px;width:70%"></div></div>';
  try {
    const mod = await loader();
    if (my !== token) return;
    main.innerHTML = '';
    cleanup = (await mod.render(main, new URLSearchParams(location.hash.split('?')[1] || ''))) || null;
    document.title = (mod.title ? mod.title + ' · ' : '') + 'Siaga Bencana';
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
    if (my === token) main.innerHTML = '<div class="wrap" style="padding:40px 24px"><div class="alert-box">Halaman gagal dimuat. Periksa koneksi lalu muat ulang.</div></div>';
  }
}
initTheme();
window.addEventListener('hashchange', render);
render();
