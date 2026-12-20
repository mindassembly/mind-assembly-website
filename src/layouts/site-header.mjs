const groups = [
  ['Journal', [['/explore/', 'Psychology Library'], ['/knowledge/', 'Knowledge Hub'], ['/learning/', 'Learning Pathways'], ['/projects/', 'Projects & Research']]],
  ['Collective', [['/about.html', 'About'], ['/people.html', 'Our People'], ['/events/', 'Events'], ['/join.html', 'Get Involved']]],
  ['Spaces', [['/ear/', 'Ear Listening Space'], ['/mood/', 'Mood & Reflection'], ['/small-rooms/', 'Small Rooms']]],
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
    renderLink(['/studios/', 'Interactive Studios'])
  ].join('\n');

  return `<header class="ma-header">
    <div class="ma-header__inner">
      <a class="ma-header__brand" href="/" aria-label="Mind Assembly homepage">
        <img src="/assets/mind-assembly-icon.png" width="32" height="32" alt="" />
        <span class="ma-brand-text">
          <span class="ma-brand-name">MIND ASSEMBLY</span>
          <span class="ma-brand-tag">Psychology is a conversation.</span>
        </span>
      </a>
      <nav class="ma-header__nav" id="ma-site-navigation" data-site-nav aria-label="Main navigation">
        ${nav}
      </nav>
      <div class="ma-header__tools">
        <a class="ma-tool-btn" href="/explore/" data-cmd-open aria-label="Search Mind Assembly (Command+K)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <span class="ma-tool-label">Search</span>
          <kbd class="ma-kbd" aria-hidden="true">⌘K</kbd>
        </a>
        <button class="ma-tool-btn" type="button" data-col-open aria-label="Open reading collection">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>
          <span class="ma-tool-label">List</span>
          <span class="ma-col-badge" data-col-count hidden>0</span>
        </button>
        <button class="ma-header__toggle" type="button" data-menu-toggle aria-controls="ma-site-navigation" aria-expanded="false">Menu</button>
      </div>
    </div>
  </header>`;
}

export function renderDialogueOverlays() {
  return `<div class="dl-cmd" data-cmd-dialog role="dialog" aria-modal="true" aria-labelledby="dl-cmd-label" hidden>
    <div class="dl-cmd-bg" data-cmd-backdrop></div>
    <div class="dl-cmd-box">
      <div class="dl-cmd-head">
        <label id="dl-cmd-label" class="dl-sr-only" for="dl-cmd-input">Search Mind Assembly</label>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="dl-cmd-input" class="dl-cmd-input" data-cmd-input type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="dl-cmd-results" autocomplete="off" placeholder="Search concepts, studios, members, or pages (typos OK)…" />
        <button type="button" class="dl-esc" data-cmd-close aria-label="Close search">ESC</button>
      </div>
      <div class="dl-cmd-status" data-cmd-status role="status" aria-live="polite">QUICK JUMP</div>
      <ul id="dl-cmd-results" class="dl-cmd-results" data-cmd-results role="listbox" aria-label="Search results"></ul>
      <div class="dl-cmd-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
      </div>
    </div>
  </div>
  <div class="dl-col" data-col-drawer role="dialog" aria-modal="true" aria-labelledby="dl-col-title" hidden>
    <div class="dl-col-bg" data-col-backdrop></div>
    <div class="dl-col-panel">
      <div class="dl-col-head">
        <div>
          <span class="dl-kicker">STORED ON THIS DEVICE</span>
          <h2 id="dl-col-title">Reading Collection</h2>
        </div>
        <button type="button" class="dl-esc" data-col-close aria-label="Close reading collection">CLOSE</button>
      </div>
      <p class="dl-col-note">Saved privately in your browser profile. Nothing is sent to a server.</p>
      <div class="dl-col-empty" data-col-empty>
        <p>Your reading collection is empty.</p>
        <a href="/explore/">Browse the Psychology Library →</a>
      </div>
      <ul class="dl-col-list" data-col-items></ul>
      <div class="dl-col-foot" data-col-footer hidden>
        <button type="button" class="dl-btn dl-btn--ghost" data-col-export>Export Markdown ↓</button>
        <button type="button" class="dl-btn dl-btn--quiet" data-col-clear>Clear all</button>
      </div>
    </div>
  </div>`;
}
