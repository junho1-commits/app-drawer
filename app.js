// 준호쌤 앱 서랍 — 찾기와 색인 탭
// 앱 목록은 index.html에 그대로 적혀 있어요. 새 앱은 알맞은 교과의 <li> 하나를 복사해 고치면 됩니다.
//   data-added="YYYY-MM-DD"  올린 날 (30일 안이면 '새로 올림')
//   data-grade="6"           학년
//   data-needs="웹캠 크롬북"  준비물 (웹캠, 전자칠판, 크롬북, 오프라인, 메이키메이키, 프린터, 윈도우)
//   data-who="교사"           교사용
(() => {
  const NEW_DAYS = 30;
  const today = new Date();
  const $ = (id) => document.getElementById(id);
  const input = $('q');
  const chipsEl = $('chips');
  const countEl = $('count');
  const emptyEl = $('empty');
  const emptyText = $('empty-text');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, '');
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };

  // 화면에 있는 목록을 읽는다
  const chapters = [...document.querySelectorAll('.chapter')].map((section) => {
    const tab = document.querySelector(`.tab[href="#${section.id}"]`);
    const name = section.querySelector('.chapter-name').textContent;
    const mine = [...section.querySelectorAll('.entries > li')].map((li) => {
      const d = li.dataset;
      const added = d.added ? new Date(d.added + 'T00:00:00') : null;
      const isNew = !!added && (today - added) / 864e5 <= NEW_DAYS;
      const meta = li.querySelector('.entry-meta');
      if (isNew) meta.prepend(el('span', { class: 'label is-new' }, '새로 올림'));
      const titleEl = li.querySelector('.entry-title');
      const descEl = li.querySelector('.entry-desc');
      const title = titleEl.textContent, desc = descEl.textContent;
      return {
        li, titleEl, descEl, title, desc,
        grade: Number(d.grade) || null,
        needs: (d.needs || '').split(' ').filter(Boolean),
        who: d.who || '',
        isNew,
        hay: norm([title, desc, name, meta.textContent].join(' ')),
      };
    });
    return {
      section, tab, mine,
      countEl: section.querySelector('.chapter-count'),
      tabCount: tab.querySelector('.tab-count'),
    };
  });
  const items = chapters.flatMap((c) => c.mine);
  const TOTAL = items.length;

  // 조건 칩
  const FILTERS = [
    { key: 'new',     label: '새로 올림',  test: (a) => a.isNew },
    { key: 'g6',      label: '6학년',      test: (a) => a.grade === 6 },
    { key: 'webcam',  label: '웹캠 필요',  test: (a) => a.needs.includes('웹캠') },
    { key: 'board',   label: '전자칠판용', test: (a) => a.needs.includes('전자칠판') },
    { key: 'chrome',  label: '크롬북용',   test: (a) => a.needs.includes('크롬북') },
    { key: 'offline', label: '인터넷 없이 됨', test: (a) => a.needs.includes('오프라인') },
    { key: 'teacher', label: '교사용',     test: (a) => a.who === '교사' },
  ];
  const check = '<span class="chip-box" aria-hidden="true"><svg class="chip-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>';
  const active = new Set();
  const chipBtns = FILTERS.map((f) => {
    const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' });
    b.innerHTML = check;
    b.append(el('span', {}, f.label));
    b.addEventListener('click', () => {
      active.has(f.key) ? active.delete(f.key) : active.add(f.key);
      b.setAttribute('aria-pressed', String(active.has(f.key)));
      update();
    });
    chipsEl.append(b);
    return b;
  });

  // 일치하는 글자에 형광펜 (띄어쓰기는 무시하고 찾는다)
  const paint = (node, text, q) => {
    if (!q) { node.textContent = text; return; }
    const map = [];
    let flat = '';
    for (let i = 0; i < text.length; i++) {
      if (/\s/.test(text[i])) continue;
      map.push(i); flat += text[i].toLowerCase();
    }
    node.textContent = '';
    let from = 0, last = 0, idx;
    while ((idx = flat.indexOf(q, from)) !== -1) {
      const s = map[idx], e = map[idx + q.length - 1] + 1;
      node.append(text.slice(last, s), el('mark', {}, text.slice(s, e)));
      last = e; from = idx + q.length;
    }
    node.append(text.slice(last));
  };

  let lastQuery = '';
  function update({ syncUrl = true } = {}) {
    const raw = input.value.trim();
    const q = norm(raw);
    const tests = FILTERS.filter((f) => active.has(f.key)).map((f) => f.test);
    let shown = 0;

    for (const it of items) {
      const ok = (!q || it.hay.includes(q)) && tests.every((t) => t(it));
      it.li.hidden = !ok;
      if (ok) shown++;
      if (q !== lastQuery) { paint(it.titleEl, it.title, q); paint(it.descEl, it.desc, q); }
    }
    lastQuery = q;

    for (const ch of chapters) {
      const n = ch.mine.filter((it) => !it.li.hidden).length;
      ch.section.hidden = n === 0;
      ch.countEl.textContent = `${n}개`;
      ch.tabCount.textContent = n;
      if (n === 0) { ch.tab.setAttribute('aria-disabled', 'true'); ch.tab.tabIndex = -1; }
      else { ch.tab.removeAttribute('aria-disabled'); ch.tab.removeAttribute('tabindex'); }
    }

    countEl.replaceChildren(raw || active.size
      ? el('span', {}, `${TOTAL}개 중 `, el('strong', {}, `${shown}개`), '를 찾았어요.')
      : el('span', {}, '앱 ', el('strong', {}, `${TOTAL}개`), '가 꽂혀 있어요.'));

    emptyEl.hidden = shown > 0;
    if (!shown) {
      emptyText.textContent = raw
        ? `‘${raw}’에 맞는 앱이 없어요. 낱말을 줄이거나 조건을 하나씩 꺼 보세요.`
        : '이 조건을 모두 갖춘 앱이 없어요. 조건을 하나씩 꺼 보세요.';
    }

    if (syncUrl) {
      const p = new URLSearchParams();
      if (raw) p.set('q', raw);
      if (active.size) p.set('f', [...active].join(','));
      const qs = p.toString();
      history.replaceState(null, '', (qs ? `?${qs}` : location.pathname) + location.hash);
    }
    spy();
  }

  // 읽고 있는 교과의 탭을 앞으로
  let current = null;
  function spy() {
    const line = Math.min(innerHeight * 0.3, 220);
    let pick = null;
    for (const ch of chapters) {
      if (ch.section.hidden) continue;
      if (!pick || ch.section.getBoundingClientRect().top - line <= 0) pick = ch;
    }
    if (pick === current) return;
    current?.tab.classList.remove('is-current');
    current?.tab.removeAttribute('aria-current');
    current = pick;
    if (!current) return;
    current.tab.classList.add('is-current');
    current.tab.setAttribute('aria-current', 'true');
    const strip = current.tab.closest('.tabs');
    if (strip.scrollWidth > strip.clientWidth) {
      const t = current.tab;
      strip.scrollTo({
        left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2,
        behavior: reduceMotion.matches ? 'auto' : 'smooth',
      });
    }
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; spy(); });
  }, { passive: true });
  addEventListener('resize', spy, { passive: true });

  // 탭을 누르면 그 장으로, 초점도 함께
  document.querySelector('.tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (!t) return;
    e.preventDefault();
    const id = t.getAttribute('href').slice(1);
    const sec = $(id);
    const h = sec.querySelector('h2');
    // 키보드로 누르면(e.detail === 0) 바로 이동, 마우스·터치면 부드럽게
    const instant = reduceMotion.matches || e.detail === 0;
    sec.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' });
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    history.replaceState(null, '', location.search + '#' + id);
  });

  // 입력
  input.addEventListener('input', () => update());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && input.value) { input.value = ''; update(); }
  });
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
  $('reset').addEventListener('click', () => {
    input.value = '';
    active.clear();
    chipBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
    update();
    input.focus();
  });

  // 주소에 남은 검색어·조건 되살리기
  const params = new URLSearchParams(location.search);
  if (params.get('q')) input.value = params.get('q');
  for (const k of (params.get('f') || '').split(',')) {
    const i = FILTERS.findIndex((f) => f.key === k);
    if (i >= 0) { active.add(k); chipBtns[i].setAttribute('aria-pressed', 'true'); }
  }
  update({ syncUrl: false });
})();
