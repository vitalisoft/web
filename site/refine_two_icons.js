const fs = require('node:fs');
const file = __dirname + '/index.html';
let html = fs.readFileSync(file, 'utf8');
function disc(id, feature, glyph) {
  const vb = feature ? '0 0 220 130' : '0 0 160 110';
  const pos = feature ? '60 15' : '50 5';
  return `<svg class="svc__art" viewBox="${vb}" aria-hidden="true"><defs><linearGradient id="svc-disc-${id}" x1=".667" y1=".167" x2=".417" y2=".75"><stop offset="0" stop-color="#37AEE2"/><stop offset="1" stop-color="#1E96C8"/></linearGradient></defs><g transform="translate(${pos})"><circle cx="50" cy="50" r="50" fill="url(#svc-disc-${id})"/>${glyph}</g></svg>`;
}
const megaphone = '<path d="M22 42h15l31-16v47L37 57H22z" fill="#C8DAEA" transform="translate(2 3)"/><path d="M22 42h15l31-16v47L37 57H22z" fill="white"/><path d="M36 58 43 76h12l-7-17" fill="#C8DAEA"/><path d="M34 57 41 74h11l-7-17" fill="white"/><path d="M37 42v15" stroke="#37AEE2" stroke-width="3"/><path d="M76 38q9 12 0 24M81 31q17 19 0 38" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>';
const workflow = '<path d="M31 50h8m22 0h8" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/><path d="m35 46 4 4-4 4m30-8 4 4-4 4" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="34" width="23" height="34" rx="6" fill="#C8DAEA"/><rect x="7" y="31" width="23" height="34" rx="6" fill="white"/><rect x="40" y="28" width="23" height="44" rx="6" fill="#C8DAEA"/><rect x="38" y="25" width="23" height="44" rx="6" fill="white"/><rect x="71" y="34" width="23" height="34" rx="6" fill="#C8DAEA"/><rect x="69" y="31" width="23" height="34" rx="6" fill="white"/><circle cx="18" cy="43" r="4" fill="#37AEE2"/><path d="M13 53h10M13 58h7" stroke="#BFE0F7" stroke-width="3" stroke-linecap="round"/><circle cx="49" cy="40" r="6" fill="#37AEE2"/><path d="M44 53h11M44 59h9" stroke="#BFE0F7" stroke-width="3" stroke-linecap="round"/><path d="m75 48 4 4 8-10" fill="none" stroke="#37AEE2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
for (const [id, feature, glyph] of [[2, false, megaphone], [6, true, workflow]]) {
  const re = new RegExp(`<svg class="svc__art"[^>]*><defs><linearGradient id="svc-disc-${id}"[\\s\\S]*?<\\/svg>`);
  if (!re.test(html)) throw new Error(`Missing service icon ${id}`);
  html = html.replace(re, disc(id, feature, glyph));
}
fs.writeFileSync(file, html);
console.log('Replaced ad and automation icons');
