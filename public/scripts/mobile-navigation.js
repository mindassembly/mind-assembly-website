const button = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-site-nav]');

if (button && nav) {
  const groups = [...nav.querySelectorAll('details')];
  const setMenuOpen = open => {
    nav.dataset.open = String(open);
    button.setAttribute('aria-expanded', String(open));
    if (!open) groups.forEach(group => { group.open = false; });
  };

  button.addEventListener('click', () => setMenuOpen(nav.dataset.open !== 'true'));
  groups.forEach(group => group.addEventListener('toggle', () => {
    if (!group.open) return;
    groups.forEach(other => { if (other !== group) other.open = false; });
  }));
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !button.contains(event.target)) setMenuOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openGroup = groups.find(group => group.open);
    if (openGroup) {
      openGroup.open = false;
      openGroup.querySelector('summary').focus();
    } else if (nav.dataset.open === 'true') {
      setMenuOpen(false);
      button.focus();
    }
  });
}
