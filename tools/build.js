const fs = require('fs');
const path = require('path');
const dir = process.argv[2] || path.join(__dirname, '..');
const src = process.argv[3] || path.join(__dirname, 'apps.js');
global.window = {};
eval(fs.readFileSync(src, 'utf8'));
const { CATEGORIES, APPS } = window;
const NEED = { 웹캠: '웹캠 필요', 전자칠판: '전자칠판용', 크롬북: '크롬북용', 오프라인: '인터넷 없이 됨', 메이키메이키: '메이키 메이키', 프린터: '프린터 연결', 윈도우: '윈도우 프로그램' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = '<svg class="entry-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
let tabs = '', secs = '';
for (const c of CATEGORIES) {
  const mine = APPS.filter((a) => a.cat === c.key);
  if (!mine.length) continue;
  tabs += `      <li><a class="tab tab--${c.key}" href="#${c.key}"><span>${esc(c.name)}</span><span class="tab-count">${mine.length}</span></a></li>\n`;
  secs += `\n    <section class="chapter chapter--${c.key}" id="${c.key}" aria-labelledby="h-${c.key}">\n      <div class="chapter-head"><h2 class="chapter-name" id="h-${c.key}">${esc(c.name)}</h2><span class="chapter-count">${mine.length}개</span></div>\n      <ul class="entries">\n`;
  for (const a of mine) {
    const labels = [];
    if (a.grade) labels.push(`${a.grade}학년`);
    for (const n of a.needs || []) { if (!NEED[n]) throw new Error('need ' + n); labels.push(NEED[n]); }
    if (a.who === '교사') labels.push('교사용');
    const data = [`data-added="${a.added}"`];
    if (a.grade) data.push(`data-grade="${a.grade}"`);
    if (a.needs) data.push(`data-needs="${a.needs.join(' ')}"`);
    if (a.who) data.push(`data-who="${a.who}"`);
    secs += `        <li ${data.join(' ')}><a class="entry" href="${esc(a.url)}" target="_blank" rel="noopener"><span class="entry-title">${esc(a.title)}</span><span class="entry-desc">${esc(a.desc)}</span><span class="entry-meta">${labels.map((l) => `<span class="label">${esc(l)}</span>`).join('')}</span><span class="visually-hidden"> (새 탭에서 열림)</span>${icon}</a></li>\n`;
  }
  secs += `      </ul>\n    </section>\n`;
}
let html = fs.readFileSync(dir + '/index.html', 'utf8');
const n0 = html.length;
html = html.replace(/    <ul id="tabs">[\s\S]*?\n    <\/ul>/, '    <ul id="tabs">\n' + tabs + '    </ul>');
html = html.replace(/    <div id="chapters">[\s\S]*?\n    <\/div>\n    <div class="empty"/, '    <div id="chapters">' + secs + '    </div>\n    <div class="empty"');
html = html.replace(/앱 <strong>\d+개<\/strong>가 꽂혀 있어요\./, `앱 <strong>${APPS.length}개</strong>가 꽂혀 있어요.`);
fs.writeFileSync(dir + '/index.html', html);
let css = fs.readFileSync(dir + '/style.css', 'utf8');
const cut = css.indexOf('\n/* 교과 색');
css = css.slice(0, cut) + '\n/* 교과 색 — 새 교과를 만들면 여기에 한 줄 */\n:root {\n' + CATEGORIES.map((c) => `  --cat-${c.key}: ${c.color};`).join('\n') + '\n}\n' + CATEGORIES.map((c) => `.chapter--${c.key}, .tab--${c.key} { --c: var(--cat-${c.key}); }`).join('\n') + '\n';
fs.writeFileSync(dir + '/style.css', css);
console.log('apps', APPS.length, 'cats', CATEGORIES.length, 'html', n0, '->', html.length);
