(() => {
  const root = document.querySelector('.kh');
  if (!root) return;
  const $ = (selector) => root.querySelector(selector);
  const all = [...root.querySelectorAll('[data-kh-card]')];
  const groups = [...root.querySelectorAll('[data-kh-group]')];
  const filters = [...root.querySelectorAll('button[data-category]')];
  const modes = [...root.querySelectorAll('[data-mode]')];
  const search = $('#kh-search');
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  let category = 'All', mode = 'browse', deck = [], position = 0;
  function showCard() {
    const card = deck[position];
    if (!card) return;
    $('[data-kh-position]').textContent = `Card ${position + 1} of ${deck.length}`;
    $('[data-kh-flash-category]').textContent = card.dataset.category;
    $('[data-kh-flash-title]').textContent = card.querySelector('h3').textContent;
    $('[data-kh-definition]').textContent = card.querySelector('[data-definition]').textContent;
    $('[data-kh-example]').textContent = card.querySelector('[data-example]').textContent;
    $('[data-kh-caution]').textContent = card.querySelector('[data-caution]').textContent;
    const source = card.querySelector('[data-source]');
    $('[data-kh-source]').href = source.href;
    $('[data-kh-source]').textContent = source.textContent;
    $('#kh-answer').hidden = true;
    $('[data-kh-reveal]').setAttribute('aria-expanded', 'false');
    $('[data-kh-reveal]').textContent = 'Reveal answer';
    $('[data-kh-prev]').disabled = position === 0;
    $('[data-kh-next]').disabled = position === deck.length - 1;
  }
  function refresh() {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    deck = all.filter(card => {
      const title = card.querySelector('h3').textContent;
      const aliases = { 'impostor-phenomenon': 'imposter syndrome impostor syndrome', 'brain-lateralisation': 'brain lateralization', 'nrem-sleep-stages': 'stages 1 2 3 4 non-rem', 'dualism-versus-materialism': 'physicalism mind body' };
      const haystack = normalize([card.dataset.category, title, card.querySelector('[data-definition]').textContent, card.querySelector('[data-example]').textContent, card.querySelector('[data-caution]').textContent, aliases[card.id] || ''].join(' '));
      const matches = (category === 'All' || card.dataset.category === category) && words.every(word => haystack.includes(word));
      card.hidden = !matches;
      return matches;
    });
    groups.forEach(group => group.hidden = !group.querySelector('[data-kh-card]:not([hidden])'));
    $('#kh-count').textContent = `${deck.length} ${deck.length === 1 ? 'concept' : 'concepts'} found`;
    $('[data-kh-empty]').hidden = deck.length > 0;
    $('[data-kh-browse]').hidden = mode !== 'browse';
    $('[data-kh-flash]').hidden = mode !== 'flashcards' || !deck.length;
    position = 0;
    if (mode === 'flashcards') showCard();
  }
  search.addEventListener('input', refresh);
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.category;
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    refresh();
  }));
  modes.forEach(button => button.addEventListener('click', () => {
    mode = button.dataset.mode;
    modes.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    refresh();
  }));
  $('[data-kh-reveal]').addEventListener('click', event => {
    const answer = $('#kh-answer');
    answer.hidden = !answer.hidden;
    event.currentTarget.setAttribute('aria-expanded', String(!answer.hidden));
    event.currentTarget.textContent = answer.hidden ? 'Reveal answer' : 'Hide answer';
  });
  $('[data-kh-prev]').addEventListener('click', () => { if (position > 0) {position--;showCard();} });
  $('[data-kh-next]').addEventListener('click', () => { if (position < deck.length - 1) {position++;showCard();} });
  $('[data-kh-shuffle]').addEventListener('click', () => {
    for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
    position=0;showCard();
  });
  function followHash() {
    const card = all.find(item => '#' + item.id === location.hash);
    if (!card) return;
    category = 'All'; mode = 'browse'; search.value = '';
    filters.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.category === 'All')));
    modes.forEach(item => item.setAttribute('aria-pressed', String(item.dataset.mode === 'browse')));
    refresh();
    card.querySelector('details').open = true;
    card.scrollIntoView({block:'start'});
  }
  window.addEventListener('hashchange', followHash);
  $('[data-kh-controls]').hidden = false;
  refresh();
  followHash();
})();
