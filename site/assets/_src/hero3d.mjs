// Генератор изометрической сцены для первого экрана: node assets/_src/hero3d.mjs -> assets/_src/hero-3d.svg
// Затем сцена растеризуется в WebP (assets/hero-3d.webp).
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const A = 90, B = 52, D = 64, G = 1.5, X0 = 250, Y0 = 84;
const P = (pts) => pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');

function cube(cx, cy, s, c, icon = '') {
  const a = A * s, b = B * s, d = D * s;
  const top = [[cx, cy - b], [cx + a, cy], [cx, cy + b], [cx - a, cy]];
  const left = [[cx - a, cy], [cx, cy + b], [cx, cy + b + d], [cx - a, cy + d]];
  const right = [[cx + a, cy], [cx, cy + b], [cx, cy + b + d], [cx + a, cy + d]];
  const k = 100;
  return `<g stroke-linejoin="round">
<polygon points="${P(left)}" fill="${c.left}"/><polygon points="${P(right)}" fill="${c.right}"/>
<polygon points="${P(top)}" fill="${c.top}" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>
<path d="M${cx - a},${cy}L${cx},${cy + b}L${cx + a},${cy}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
${icon ? `<g transform="matrix(${a / k} ${b / k} ${-a / k} ${b / k} ${cx} ${cy})">${icon}</g>` : ''}
</g>`;
}

const icons = {
  site: `<g fill="none" stroke="#1599F5" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><rect x="-32" y="-26" width="64" height="52" rx="8"/><path d="M-32 -10h64"/><path d="M-20 4h26M-20 15h40" stroke-opacity=".6"/></g>`,
  seo: `<g fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><circle cx="-6" cy="-6" r="22"/><path d="M10 10l22 22"/></g>`,
  ads: `<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><circle r="30" stroke-opacity=".6"/><circle r="15"/></g><circle r="5" fill="#fff"/>`,
  tg: `<path d="M-34 -2l68 -26-18 62-24-18-12 11-3-18 40-34-50 28z" fill="#1599F5"/>`
};

const col = {
  site: { top: '#F7FBFF', left: '#BFDDF3', right: '#97C2E3' },
  seo: { top: '#3CB0FA', left: '#1599F5', right: '#0B72C0' },
  ads: { top: '#63D3DF', left: '#2BB7C9', right: '#1E93A3' },
  tg: { top: '#EAF4FC', left: '#C2DAEE', right: '#9DBFDC' },
  link: { top: '#C6E6FB', left: '#86C6F0', right: '#5FAFE2' }
};

const pos = (i, j) => [X0 + (i - j) * A * G, Y0 + (i + j) * B * G];
const items = [
  { i: 0, j: 0, k: 'site', s: 1 }, { i: 1, j: 0, k: 'seo', s: 1 },
  { i: 0, j: 1, k: 'ads', s: 1 }, { i: 1, j: 1, k: 'tg', s: 1 }
];
const links = [[0.5, 0], [0, 0.5], [1, 0.5], [0.5, 1]];
const bridgeS = 0.42;

const order = [
  ...items.map(o => ({ ...o, z: o.i + o.j, type: 'c' })),
  ...links.map(([i, j]) => ({ i, j, z: i + j, type: 'l' }))
].sort((p, q) => p.z - q.z || (p.type === 'l' ? 1 : -1));

let body = '';
for (const o of order) {
  const [cx, cy] = pos(o.i, o.j);
  if (o.type === 'c') body += cube(cx, cy, 1, col[o.k], icons[o.k]);
  else body += cube(cx, cy + D * (1 - bridgeS) - 6, bridgeS, col.link);
}

const [sx, sy] = pos(0.5, 0.5);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 440" width="500" height="440">
<defs><filter id="b" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="16"/></filter></defs>
<ellipse cx="${sx}" cy="${sy + B * G + D + 4}" rx="${A * G * 1.5}" ry="${B * G * 1.15}" fill="#0B4F80" opacity=".2" filter="url(#b)"/>
${body}
</svg>
`;
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'hero-3d.svg'), svg);
console.log('svg', svg.length);
