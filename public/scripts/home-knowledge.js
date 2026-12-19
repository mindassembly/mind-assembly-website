(() => {
  'use strict';
  const toolbar = document.querySelector('[data-home-filters]');
  if (!toolbar) return;
  const cards = Array.from(document.querySelectorAll('[data-home-concept]'));
  const buttons = Array.from(toolbar.querySelectorAll('[data-home-filter]'));
  toolbar.hidden = false;
  const results = document.getElementById('home-concept-results');
  buttons.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.homeFilter;
    let count = 0;
    cards.forEach(card => {
      card.hidden = filter !== 'all' && card.dataset.homeConcept !== filter;
      if (!card.hidden) count++;
    });
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    results.textContent = count + (count === 1 ? ' featured concept' : ' featured concepts');
  }));
})();
