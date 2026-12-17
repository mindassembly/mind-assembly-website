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
  ].join('\n');
  return `<header class="ma-header">
    <div class="ma-header__inner">
      <a class="ma-header__brand" href="/" aria-label="Mind Assembly homepage">
        <img src="/assets/mind-assembly-icon.png" width="38" height="38" alt="" />
        <span class="ma-header__wordmark">MIND ASSEMBLY</span>
      </a>
      <nav class="ma-header__nav" id="ma-site-navigation" data-site-nav aria-label="Main navigation">
        ${nav}
      </nav>
      <div class="ma-header__tools">
        <button class="ma-tool-btn ma-search-trigger" type="button" data-cmd-open aria-label="Search archive (Ctrl+K or Command+K)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <span class="ma-tool-label">Search</span>
          <kbd class="ma-kbd" aria-hidden="true">⌘K</kbd>
        </button>
        <button class="ma-tool-btn ma-rl-trigger" type="button" data-rl-open aria-label="Open saved reading list">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>
          <span class="ma-tool-label">Saved</span>
          <span class="ma-rl-badge" data-rl-count hidden>0</span>
        </button>
        <button class="ma-header__toggle" type="button" data-menu-toggle aria-controls="ma-site-navigation" aria-expanded="false">Menu</button>
      </div>
    </div>
  </header>`;
}

export function renderArchiveOverlays() {
  return `<div class="ma-cmd-dialog" data-cmd-dialog role="dialog" aria-modal="true" aria-labelledby="ma-cmd-label" hidden>
    <div class="ma-cmd-backdrop" data-cmd-backdrop></div>
    <div class="ma-cmd-panel">
      <div class="ma-cmd-head">
        <label id="ma-cmd-label" class="screenreader" for="ma-cmd-input">Search Mind Assembly archive</label>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="ma-cmd-input" class="ma-cmd-input" data-cmd-input type="search" autocomplete="off" placeholder="Search articles, concepts, members, or pages..." />
        <button type="button" class="ma-cmd-close" data-cmd-close aria-label="Close search">Esc</button>
      </div>
      <div class="ma-cmd-status" data-cmd-status role="status" aria-live="polite">Featured readings &amp; pages</div>
      <ul class="ma-cmd-results" data-cmd-results role="listbox"></ul>
      <div class="ma-cmd-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
      </div>
    </div>
  </div>
  <aside class="ma-rl-drawer" data-rl-drawer role="dialog" aria-modal="true" aria-labelledby="ma-rl-heading" hidden>
    <div class="ma-rl-backdrop" data-rl-backdrop></div>
    <div class="ma-rl-panel">
      <div class="ma-rl-head">
        <div>
          <span class="ma-rl-kicker">Local Folio</span>
          <h2 id="ma-rl-heading">Reading list</h2>
        </div>
        <button type="button" class="ma-rl-close" data-rl-close aria-label="Close reading list">Close</button>
      </div>
      <p class="ma-rl-note">Saved privately in this browser only. Nothing is sent to a server.</p>
      <div class="ma-rl-empty" data-rl-empty>
        <p>Your reading list is empty.</p>
        <p><a href="/explore/">Browse the Psychology Library →</a></p>
      </div>
      <ul class="ma-rl-items" data-rl-items></ul>
      <div class="ma-rl-foot">
        <button type="button" class="ma-rl-clear" data-rl-clear hidden>Clear reading list</button>
      </div>
    </div>
  </aside>`;
}
