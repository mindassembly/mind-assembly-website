(() => {
  'use strict';
  const id = location.hash.slice(1);
  const card = id && document.getElementById(id);
  const link = card && card.querySelector('[data-studio-link]');
  if (link) { location.replace(link.href); return; }
  const root = document.querySelector('.studio-discovery');
  if (!root) return;
  const search = root.querySelector('#studio-query');
  const cards = [...root.querySelectorAll('[data-studio-entry]')];
  const filters = [...root.querySelectorAll('button[data-studio-category]')];
  let category = 'all';
  const update = () => {
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const card of cards) {
      const match = (category === 'all' || card.dataset.studioCategory === category) && words.every(word => card.dataset.studioSearch.toLowerCase().includes(word));
      card.hidden = !match;
      if (match) count++;
    }
    root.querySelector('#studio-result-count').textContent = count + (count === 1 ? ' experience' : ' experiences');
    root.querySelector('#studio-empty').hidden = count !== 0;
  };
  root.querySelectorAll('[data-studio-controls]').forEach(el => { el.hidden = false; });
  search.addEventListener('input', update);
  filters.forEach(btn => btn.addEventListener('click', () => {
    category = btn.dataset.studioCategory;
    filters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    update();
  }));
  const options = root.querySelector('[data-quick-options]');
  options.hidden = false;
  const answerButtons = [...options.querySelectorAll('button')];
  answerButtons.forEach(btn => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      answerButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      root.querySelector('[data-quick-feedback]').textContent = btn.dataset.inkAnswer === 'red'
        ? 'Correct: red ink. Reading the word can compete with naming its colour.'
        : 'The ink is red. The meaning of the word can compete with the task of naming its colour.';
    });
  });
})();
