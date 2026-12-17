const groups = [
  ['About', [['/about.html', 'About Mind Assembly'], ['/people.html', 'Our People']]],
  ['Explore', [['/explore/', 'Library'], ['/projects/', 'Projects and research'], ['/events/', 'Events']]],
  ['Wellbeing', [['/ear/', 'Ear'], ['/mood/', 'Mood &amp; Reflection']]],
];

export function renderSiteHeader(pathname) {
  const normalized = pathname === '/index.html' ? '/' : pathname;
  const renderLink = ([href, label]) => {
    const current = normalized === href;
    const section = !current && href !== '/' &&
      (href.endsWith('/') ? normalized.startsWith(href) :
        href === '/people.html' && normalized.startsWith('/people/'));
    const marker = current ? ' aria-current="page"' : section ? ' data-current-section' : '';
    return `<a href="${href}"${marker}>${label}</a>`;
  };
  const nav = [
    ...groups.map(([label, links]) => `<details class="ma-header__group">
      <summary>${label}</summary>
      <div class="ma-header__menu">${links.map(renderLink).join('\n')}</div>
    </details>`),
    renderLink(['/join.html', 'Get Involved']),
    '<button type="button" class="ma-saved-trigger" data-saved-open hidden>Saved</button>',
  ].join('\n');
  return `<header class="ma-header">
    <div class="ma-header__inner">
      <a class="ma-header__brand" href="/" aria-label="Mind Assembly homepage">
        <img src="/assets/mind-assembly-icon.png" width="42" height="42" alt="" />
        <span>MIND ASSEMBLY</span>
      </a>
      <a class="ma-search-trigger" href="/explore/" data-search-open>Search</a>
      <button class="ma-header__toggle" type="button" data-menu-toggle aria-controls="ma-site-navigation" aria-expanded="false">Menu</button>
      <nav class="ma-header__nav" id="ma-site-navigation" data-site-nav aria-label="Main navigation">
        ${nav}
      </nav>
    </div>
  </header>
  <dialog class="ma-search-dialog" id="ma-search-dialog" aria-labelledby="ma-search-title">
    <div class="ma-dialog-head"><h2 id="ma-search-title">Search the library</h2><button type="button" data-search-close>Close</button></div>
    <label for="ma-search-input">Search articles</label>
    <input id="ma-search-input" type="search" autocomplete="off" placeholder="Title, topic or keyword">
    <p id="ma-search-count" role="status" aria-live="polite"></p>
    <ul id="ma-search-results"></ul>
    <a href="/explore/">Browse the full library</a>
  </dialog>
  <dialog class="ma-search-dialog" id="ma-saved-dialog" aria-labelledby="ma-saved-title">
    <div class="ma-dialog-head"><h2 id="ma-saved-title">Saved readings</h2><button type="button" data-saved-close>Close</button></div>
    <p>Saved on this device only.</p>
    <p role="status" id="ma-saved-status"></p>
    <ul id="ma-saved-list"></ul>
    <button type="button" data-saved-clear>Clear all</button>
  </dialog>`;
}
