(() => {
  'use strict';
  const toolbar = document.querySelector('[data-home-filters]');
  if (!toolbar) return;
  const cards = Array.from(document.querySelectorAll('[data-home-concept]'));
  const buttons = Array.from(toolbar.querySelectorAll('[data-home-filter]'));
  toolbar.hidden = false;
  cards.forEach(card => {
    const button = card.querySelector('[data-cue]');
    const cue = button && document.getElementById(button.getAttribute('aria-controls'));
    if (!cue) return;
    cue.hidden = true;
    button.hidden = false;
    button.addEventListener('click', () => {
      const open = cue.hidden;
      cue.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Hide cue' : 'Show cue';
    });
  });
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
