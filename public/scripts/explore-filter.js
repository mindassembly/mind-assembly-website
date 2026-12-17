(() => {
  const container = document.querySelector('#article-cards');
  const cards = [...document.querySelectorAll('[data-article-card]')];
  if (!container || !cards.length) return;

  const search = document.querySelector('#catalog-query');
  const clear = document.querySelector('#catalog-clear');
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#catalog-empty');
  const sortSelect = document.querySelector('#catalog-sort');
  const filters = [...document.querySelectorAll('[data-subject-filter]')];
  const tabs = [...document.querySelectorAll('[data-section-filter]')];
  const viewButtons = [...document.querySelectorAll('[data-view-toggle]')];

  const params = new URLSearchParams(window.location.search);
  let subject = params.get('subject') || 'All subjects';
  let section = params.get('section') || 'all';
  let sortMode = params.get('sort') || 'featured';
  let viewMode = params.get('view') === 'index' ? 'index' : 'grid';
  if (search && params.get('q')) search.value = params.get('q');
  if (sortSelect && ['featured', 'title', 'shortest', 'longest'].includes(sortMode)) {
    sortSelect.value = sortMode;
  }

  function syncUrl(query) {
    try {
      const next = new URLSearchParams();
      if (subject !== 'All subjects') next.set('subject', subject);
      if (section !== 'all') next.set('section', section);
      if (query) next.set('q', query);
      if (sortMode !== 'featured') next.set('sort', sortMode);
      if (viewMode !== 'grid') next.set('view', viewMode);
      const qs = next.toString();
      const target = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', target);
    } catch {
      // Ignore history API restrictions
    }
  }

  function sortCards() {
    const sorted = [...cards].sort((a, b) => {
      if (sortMode === 'title') return (a.dataset.title || '').localeCompare(b.dataset.title || '');
      if (sortMode === 'shortest') return Number(a.dataset.minutes) - Number(b.dataset.minutes) || (a.dataset.title || '').localeCompare(b.dataset.title || '');
      if (sortMode === 'longest') return Number(b.dataset.minutes) - Number(a.dataset.minutes) || (a.dataset.title || '').localeCompare(b.dataset.title || '');
      return Number(a.dataset.order) - Number(b.dataset.order);
    });
    const frag = document.createDocumentFragment();
    sorted.forEach(card => frag.appendChild(card));
    container.appendChild(frag);
  }

  function update() {
    const query = (search?.value || '').trim().toLocaleLowerCase();
    let visible = 0;
    for (const card of cards) {
      const subjectMatch = subject === 'All subjects' || card.dataset.category === subject;
      const sectionMatch = section === 'all' || card.dataset.section === section;
      const queryMatch = !query || (card.dataset.search || '').toLocaleLowerCase().includes(query);
      const show = subjectMatch && sectionMatch && queryMatch;
      card.hidden = !show;
      if (show) visible++;
    }
    container.dataset.view = viewMode;
    if (count) count.textContent = `${visible} ${visible === 1 ? 'reading' : 'readings'} shown`;
    if (empty) empty.hidden = visible !== 0;
    if (clear) clear.hidden = !query;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.subjectFilter === subject)));
    tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sectionFilter === section)));
    viewButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewToggle === viewMode)));
    syncUrl(search?.value.trim() || '');
  }

  filters.forEach(b => b.addEventListener('click', () => {
    subject = b.dataset.subjectFilter;
    update();
  }));
  tabs.forEach(b => b.addEventListener('click', () => {
    section = b.dataset.sectionFilter;
    update();
  }));
  viewButtons.forEach(b => b.addEventListener('click', () => {
    viewMode = b.dataset.viewToggle;
    update();
  }));
  sortSelect?.addEventListener('change', () => {
    sortMode = sortSelect.value;
    sortCards();
    update();
  });
  search?.addEventListener('input', update);
  clear?.addEventListener('click', () => {
    search.value = '';
    search.focus();
    update();
  });
  document.querySelectorAll('[data-mode-jump]').forEach(a => a.addEventListener('click', () => {
    section = a.dataset.modeJump;
    subject = 'All subjects';
    update();
  }));

  sortCards();
  update();
  window.MindAssemblyArchive?.syncReadingList?.();
})();
