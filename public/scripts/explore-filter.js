(() => {
  'use strict';

  const cardsWrap = document.querySelector('#article-cards');
  const domainsWrap = document.querySelector('#lib-domains');
  const cards = [...document.querySelectorAll('[data-article-card]')];
  if (!cards.length || !cardsWrap) return;

  const search = document.querySelector('#catalog-query');
  const clear = document.querySelector('#catalog-clear');
  const shareBtn = document.querySelector('#catalog-share');
  const sortSelect = document.querySelector('#catalog-sort');
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#catalog-empty');
  const filters = [...document.querySelectorAll('[data-subject-filter]')];
  const tabs = [...document.querySelectorAll('[data-section-filter]')];
  const viewBtns = [...document.querySelectorAll('[data-view-btn]')];

  const params = new URLSearchParams(window.location.search);
  let subject = params.get('domain') || 'All subjects';
  let section = params.get('section') || 'all';
  let sortMode = params.get('sort') || 'featured';
  let view = params.get('view') || 'grid';
  if (search && params.get('q')) search.value = params.get('q');
  if (sortSelect && ['featured', 'title', 'shortest', 'longest'].includes(sortMode)) sortSelect.value = sortMode;
  if (!['grid', 'index', 'domains'].includes(view)) view = 'grid';

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function scoreCard(card, query) {
    if (!query) return 1;
    const engine = window.MindAssemblyDialogue;
    if (engine?.fuzzyScore) {
      return engine.fuzzyScore(query, {
        title: card.dataset.title || '',
        category: card.dataset.category || '',
        text: card.dataset.search || ''
      });
    }
    const q = query.toLocaleLowerCase();
    const hay = `${card.dataset.title} ${card.dataset.category} ${card.dataset.search}`.toLocaleLowerCase();
    if (q.length < 3) return hay.split(/[^a-z0-9]+/).some(w => w.startsWith(q)) ? 1 : 0;
    return hay.includes(q) ? 1 : 0;
  }

  function syncUrl() {
    const next = new URLSearchParams();
    if (subject !== 'All subjects') next.set('domain', subject);
    if (section !== 'all') next.set('section', section);
    if (sortMode !== 'featured') next.set('sort', sortMode);
    if (view !== 'grid') next.set('view', view);
    const q = (search?.value || '').trim();
    if (q) next.set('q', q);
    const qs = next.toString();
    const target = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
    try { window.history.replaceState(null, '', target); } catch { /* ignore */ }
  }

  function renderDomains(visibleCards) {
    if (!domainsWrap) return;
    if (!visibleCards.length) { domainsWrap.innerHTML = ''; return; }
    const groups = new Map();
    for (const card of visibleCards) {
      const cat = card.dataset.category || 'Other';
      if (!groups.has(cat)) groups.set(cat, { color: card.dataset.color || '#B84327', items: [] });
      groups.get(cat).items.push({
        title: card.dataset.title,
        url: card.dataset.url,
        minutes: card.dataset.minutes,
        words: card.dataset.words
      });
    }
    domainsWrap.innerHTML = [...groups.entries()].map(([cat, group]) => `
      <section class="domain-group-card" style="--dot:${esc(group.color)}">
        <div class="domain-group-head">
          <h3>${esc(cat)}</h3>
          <span>${group.items.length} ${group.items.length === 1 ? 'READING' : 'READINGS'}</span>
        </div>
        <ul class="domain-group-list">
          ${group.items.map(item => `
            <li>
              <a href="${esc(item.url)}">${esc(item.title)}</a>
              <small>${esc(item.minutes)} min</small>
            </li>
          `).join('')}
        </ul>
      </section>
    `).join('');
  }

  function update() {
    const query = (search?.value || '').trim();
    const scored = cards.map(card => ({
      card,
      score: scoreCard(card, query)
    }));

    scored.sort((a, b) => {
      if (query && b.score !== a.score) return b.score - a.score;
      if (sortMode === 'title') return (a.card.dataset.title || '').localeCompare(b.card.dataset.title || '');
      if (sortMode === 'shortest') return Number(a.card.dataset.words || 0) - Number(b.card.dataset.words || 0);
      if (sortMode === 'longest') return Number(b.card.dataset.words || 0) - Number(a.card.dataset.words || 0);
      return Number(b.card.dataset.featured || 0) - Number(a.card.dataset.featured || 0) ||
        (a.card.dataset.title || '').localeCompare(b.card.dataset.title || '');
    });

    const visibleCards = [];
    for (const { card, score } of scored) {
      cardsWrap.appendChild(card);
      const subjectMatch = subject === 'All subjects' || card.dataset.category === subject;
      const sectionMatch = section === 'all' || card.dataset.section === section;
      const show = subjectMatch && sectionMatch && score > 0;
      card.hidden = !show;
      if (show) visibleCards.push(card);
    }

    if (view === 'domains') {
      cardsWrap.hidden = true;
      if (domainsWrap) {
        domainsWrap.hidden = visibleCards.length === 0;
        renderDomains(visibleCards);
      }
    } else {
      cardsWrap.hidden = false;
      cardsWrap.dataset.view = view;
      if (domainsWrap) domainsWrap.hidden = true;
    }

    if (count) count.textContent = `${visibleCards.length} ${visibleCards.length === 1 ? 'reading' : 'readings'} shown${query ? ' (typo-tolerant)' : ''}`;
    if (empty) empty.hidden = visibleCards.length !== 0;
    if (clear) clear.hidden = !query;

    filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.subjectFilter === subject)));
    tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sectionFilter === section)));
    viewBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewBtn === view)));

    window.MindAssemblyDialogue?.syncCollectionUI?.();
    syncUrl();
  }

  filters.forEach(b => b.addEventListener('click', () => { subject = b.dataset.subjectFilter; update(); }));
  tabs.forEach(b => b.addEventListener('click', () => { section = b.dataset.sectionFilter; update(); }));
  viewBtns.forEach(b => b.addEventListener('click', () => { view = b.dataset.viewBtn; update(); }));
  sortSelect?.addEventListener('change', () => { sortMode = sortSelect.value; update(); });
  search?.addEventListener('input', update);
  clear?.addEventListener('click', () => { search.value = ''; search.focus(); update(); });
  shareBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      const prev = shareBtn.textContent;
      shareBtn.textContent = 'Link copied';
      setTimeout(() => { shareBtn.textContent = prev; }, 1600);
    } catch {
      shareBtn.textContent = 'Copy URL bar';
    }
  });

  update();
})();
