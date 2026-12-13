import { esc } from './ui.js';
const CX = 150, CY = 150, R = 118;
const pt = (p, r = R) => { const a = Math.PI * (1 - p); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
const arc = (p1, p2, r = R) => { const [x1, y1] = pt(p1, r), [x2, y2] = pt(p2, r); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };

/** Pengukur setengah lingkaran: skala 0–100% dengan tiga zona sesuai ambang model. Warna mengikuti tema lewat variabel CSS. */
export function gaugeSvg(p, th, label) {
  const [nx, ny] = pt(Math.min(Math.max(p, 0), 1), R - 16);
  const seg = (a, b, c) => `<path d="${arc(a, b)}" fill="none" stroke="var(--${c})" stroke-width="20"/>`;
  return `<svg class="gauge" viewBox="0 0 300 175" role="img" aria-label="${esc(label)}">
    ${seg(0.003, th.waspada - 0.003, 'normal')}${seg(th.waspada + 0.003, th.siaga - 0.003, 'waspada')}${seg(th.siaga + 0.003, 0.997, 'siaga')}
    <line class="needle" x1="${CX}" y1="${CY}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke-width="4" stroke-linecap="round"/>
    <circle class="hub" cx="${CX}" cy="${CY}" r="9"/>
    <text x="22" y="170">0%</text><text x="256" y="170">100%</text>
  </svg>`;
}
