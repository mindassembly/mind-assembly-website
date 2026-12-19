(() => {
  const id = location.hash.slice(1);
  const card = id && document.getElementById(id);
  const link = card && card.querySelector('[data-studio-link]');
  if(link) location.replace(link.href);
})();
