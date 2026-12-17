(() => {
  'use strict';

  const COL_KEY = 'ma_dialogue_collection_v1';
  const READER_KEY = 'ma_dialogue_reader_v1';
  const INDEX_URL = '/search-index.json';
  let indexData = null;
  let indexPromise = null;
  let activeCmdIdx = -1;
  let overlayOpener = null;
  let activeOverlay = null;
  function activateOverlay(overlay) {
    if (activeOverlay === overlay) return;
    if (activeOverlay) {
      activeOverlay.querySelector('[data-cmd-input]')?.setAttribute('aria-expanded', 'false');
      activeOverlay.querySelector('[data-cmd-input]')?.removeAttribute('aria-activedescendant');
      activeOverlay.hidden = true;
      activeOverlay.removeAttribute('data-open');
    } else overlayOpener = document.activeElement;
    activeOverlay = overlay;
    for (const el of document.body.children) {
      if (el !== overlay && !el.inert) {
        el.inert = true;
        el.dataset.dlInert = 'true';
      }
    }
    overlay.inert = false;
    delete overlay.dataset.dlInert;
  }
  function deactivateOverlay(overlay) {
    if (activeOverlay !== overlay) return;
    activeOverlay = null;
    document.querySelectorAll('[data-dl-inert]').forEach(el => {
      el.inert = false;
      delete el.dataset.dlInert;
    });
    overlayOpener?.focus();
    overlayOpener = null;
  }
  function trapTab(event) {
    if (event.key !== 'Tab' || !activeOverlay) return;
    const items = [...activeOverlay.querySelectorAll('a[href],button,input,select,textarea,[tabindex="0"]')]
      .filter(el => !el.disabled && el.getClientRects().length);
    if (!items.length) return;
    if (event.shiftKey && (document.activeElement === items[0] || !activeOverlay.contains(document.activeElement))) {
      event.preventDefault(); items.at(-1).focus();
    } else if (!event.shiftKey && (document.activeElement === items.at(-1) || !activeOverlay.contains(document.activeElement))) {
      event.preventDefault(); items[0].focus();
    }
  }

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function loadJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage unavailable
    }
  }

  // =========================================================
  // 1. TYPO-TOLERANT FUZZY SEARCH (Levenshtein + Weighted)
  // =========================================================
  function levenshtein(a, b) {
    if (a === b) return 0;
    const al = a.length;
    const bl = b.length;
    if (!al) return bl;
    if (!bl) return al;
    if (Math.abs(al - bl) > 2) return 99;
    let prev = new Array(bl + 1);
    let curr = new Array(bl + 1);
    for (let j = 0; j <= bl; j++) prev[j] = j;
    for (let i = 1; i <= al; i++) {
      curr[0] = i;
      for (let j = 1; j <= bl; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev; prev = curr; curr = tmp;
    }
    return prev[bl];
  }

  function fuzzyScore(query, fields) {
    const q = String(query || '').trim().toLocaleLowerCase();
    if (!q) return 1;
    const title = String(fields.title || '').toLocaleLowerCase();
    const cat = String(fields.category || '').toLocaleLowerCase();
    const body = String(fields.text || '').toLocaleLowerCase();
    const type = String(fields.type || '').toLocaleLowerCase();
    const url = String(fields.url || '').toLocaleLowerCase();
    const all = `${title} ${cat} ${type} ${body}`;

    const tokenize = s => s.split(/[^a-z0-9]+/).filter(Boolean);
    const titleWords = tokenize(title);
    const catWords = tokenize(cat);
    const allWords = tokenize(all);
    const qTokens = tokenize(q);
    if (!qTokens.length) return 0;

    let score = 0;
    if (title === q) score += 160;
    else if (titleWords[0] === q) score += 95;
    else if (title.includes(q) && q.length >= 3) score += 55;
    else if (cat.includes(q) && q.length >= 3) score += 30;
    else if (all.includes(q) && q.length >= 3) score += 16;

    // Normalize hyphenated terms like "p-hacking" vs "p hacking"
    if (qTokens.length > 1) {
      const joined = qTokens.join('');
      const hyphened = qTokens.join('-');
      if (title.includes(hyphened) || title.includes(joined)) score += 50;
      else if (all.includes(hyphened) || all.includes(joined)) score += 20;
    }

    // Boost exact primary destination matches (e.g. "ear" -> /ear/, "stroop" -> /studios/)
    if (url === `/${q}/` || url === `/${q}.html` || url.endsWith(`/${q}/`)) score += 120;
    if (type.includes('studio') && titleWords.some(w => w.startsWith(q) && q.length >= 3)) score += 60;
    if (type.includes('studio') && allWords.includes(q) && q.length >= 3) score += 45;

    let matchedTokens = 0;
    for (const qt of qTokens) {
      if (qt.length < 3) {
        if (titleWords.some(w => w === qt)) {
          score += 36;
          matchedTokens++;
        } else if (titleWords.some(w => w.startsWith(qt))) {
          score += 24;
          matchedTokens++;
        } else if (allWords.some(w => w === qt || w.startsWith(qt))) {
          score += 12;
          matchedTokens++;
        }
        continue;
      }

      if (titleWords.includes(qt)) {
        score += 52;
        matchedTokens++;
        continue;
      }
      if (titleWords.some(w => w.startsWith(qt))) {
        score += 32;
        matchedTokens++;
        continue;
      }
      if (title.includes(qt)) {
        score += 20;
        matchedTokens++;
        continue;
      }
      if (catWords.includes(qt) || allWords.includes(qt)) {
        score += 16;
        matchedTokens++;
        continue;
      }
      if (all.includes(qt)) {
        score += 10;
        matchedTokens++;
        continue;
      }
      if (qt.length >= 4) {
        const maxDist = qt.length >= 7 ? 2 : 1;
        let bestDist = 99;
        for (const w of allWords) {
          if (w.length < 3 || Math.abs(w.length - qt.length) > maxDist) continue;
          const d = levenshtein(qt, w);
          if (d < bestDist) bestDist = d;
          if (d === 1) break;
        }
        if (bestDist <= maxDist) {
          score += bestDist === 1 ? 11 : 6;
          matchedTokens++;
        }
      }
    }

    return matchedTokens === qTokens.length ? score : 0;
  }

  async function ensureIndex() {
    if (indexData) return indexData;
    if (!indexPromise) {
      indexPromise = fetch(INDEX_URL)
        .then(r => (r.ok ? r.json() : { items: [], domains: {} }))
        .then(data => { indexData = data; return data; })
        .catch(() => ({ items: [], domains: {} }));
    }
    return indexPromise;
  }

  // =========================================================
  // 2. LOCAL READING COLLECTION (Zero Server Sync)
  // =========================================================

  function getCollection() {
    const legacy = loadJSON('ma-saved-readings-v1', []);
    const raw = loadJSON(COL_KEY, null);
    const valid = i => i && typeof i.title === 'string' && /^\/(library|research)\/[a-z0-9-]+\/$/.test(i.url);
    if (Array.isArray(raw)) return raw.filter(valid);
    const migrated = Array.isArray(legacy) ? legacy.filter(valid).map(i => ({ ...i, status: 'To read' })) : [];
    saveJSON(COL_KEY, migrated);
    return migrated;
  }

  function syncCollectionUI() {
    const list = getCollection();
    const urls = new Set(list.map(i => i.url));

    document.querySelectorAll('[data-col-count]').forEach(el => {
      el.textContent = String(list.length);
      el.hidden = list.length === 0;
    });

    document.querySelectorAll('[data-save-article]').forEach(btn => {
      const saved = urls.has(btn.dataset.url);
      btn.setAttribute('aria-pressed', String(saved));
      btn.setAttribute('aria-label', `${saved ? 'Saved' : 'Save'} ${btn.dataset.title || 'reading'}`);
      const label = btn.querySelector('[data-save-label]');
      if (label) label.textContent = saved ? 'Saved' : 'Save';
      else btn.textContent = saved ? 'Saved' : 'Save';
    });

    const container = document.querySelector('[data-col-items]');
    const empty = document.querySelector('[data-col-empty]');
    const footer = document.querySelector('[data-col-footer]');
    if (!container) return;

    if (!list.length) {
      container.innerHTML = '';
      if (empty) empty.hidden = false;
      if (footer) footer.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (footer) footer.hidden = false;

    container.innerHTML = list.map(item => `
      <li class="dl-col-item" data-dot-color="${esc(item.color || '#B84327')}">
        <div class="dl-col-top">
          <a class="dl-col-title" href="${esc(item.url)}">${esc(item.title)}</a>
          <button type="button" class="dl-col-rm" data-col-remove="${esc(item.url)}" aria-label="Remove ${esc(item.title)}">×</button>
        </div>
        <div class="dl-col-meta">
          <span class="dl-dot" aria-hidden="true"></span>
          <span>${esc(item.category || 'Reading')}${item.minutes ? ` · ${esc(item.minutes)} min` : ''}</span>
          <select class="dl-col-status" data-col-status="${esc(item.url)}" aria-label="Reading status for ${esc(item.title)}">
            ${['To read', 'Reading', 'Finished'].map(st => `<option value="${st}"${(item.status || 'To read') === st ? ' selected' : ''}>${st}</option>`).join('')}
          </select>
        </div>
      </li>
    `).join('');
    container.querySelectorAll('[data-dot-color]').forEach(el => {
      el.style.setProperty('--dot', el.getAttribute('data-dot-color') || '#B84327');
    });
  }

  function toggleCollectionItem(payload) {
    const list = getCollection();
    const idx = list.findIndex(i => i.url === payload.url);
    if (idx >= 0) list.splice(idx, 1);
    else list.unshift({ ...payload, status: 'To read', savedAt: Date.now() });
    saveJSON(COL_KEY, list);
    syncCollectionUI();
  }

  function exportCollectionMarkdown() {
    const list = getCollection();
    if (!list.length) return;
    const lines = [
      '# Mind Assembly — Reading Collection',
      '',
      ...list.map(i => `- **[${i.title}](https://mindassembly.in${i.url})** — ${i.category || 'Reading'} · ${i.status || 'To read'}${i.minutes ? ` · ${i.minutes} min` : ''}`),
      '',
      'Exported locally from your browser.'
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mind-assembly-reading-list.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function setDrawerOpen(open) {
    const drawer = document.querySelector('[data-col-drawer]');
    if (!drawer) return;
    if (open) {
      syncCollectionUI();
      activateOverlay(drawer);
      drawer.hidden = false;
      drawer.setAttribute('data-open', 'true');
      document.body.classList.add('dl-locked');
      drawer.querySelector('[data-col-close]')?.focus();
    } else {
      drawer.removeAttribute('data-open');
      deactivateOverlay(drawer);
      if (!activeOverlay) document.body.classList.remove('dl-locked');
      drawer.hidden = true;
    }
  }

  // =========================================================
  // 3. COMMAND PALETTE (⌘K / Ctrl+K / /)
  // =========================================================
  function renderCmdResults(query, items) {
    const ul = document.querySelector('[data-cmd-results]');
    const status = document.querySelector('[data-cmd-status]');
    if (!ul) return;
    const q = (query || '').trim();
    const ranked = q
      ? items
          .map(item => ({
            item,
            score: fuzzyScore(q, {
              title: item.title,
              category: item.category,
              type: item.type,
              url: item.url,
              text: `${item.code || ''} ${item.excerpt || ''} ${(item.tags || []).join(' ')}`
            })
          }))
          .filter(x => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 10)
          .map(x => x.item)
      : items.slice(0, 8);

    activeCmdIdx = ranked.length ? 0 : -1;
    const input = document.querySelector('[data-cmd-input]');
    if (status) status.textContent = q ? `${ranked.length} ${ranked.length === 1 ? 'MATCH' : 'MATCHES'} (TYPO-TOLERANT)` : 'QUICK JUMP';

    if (!ranked.length) {
      if (input) input.removeAttribute('aria-activedescendant');
      ul.innerHTML = `<li class="dl-cmd-empty" role="presentation">No matches for “${esc(q)}”. Try a broader term or visit the Library.</li>`;
      return;
    }

    ul.innerHTML = ranked.map((item, i) => `
      <li id="dl-cmd-opt-${i}" role="option" data-cmd-idx="${i}" data-cmd-url="${esc(item.url)}" aria-selected="${i === 0 ? 'true' : 'false'}">
        <div class="dl-cmd-row" data-dot-color="${esc(item.color || '#B84327')}">
          <span class="dl-dot" aria-hidden="true"></span>
          <span class="dl-cmd-main">
            <strong>${esc(item.title)}</strong>
            <small>${esc(item.type)} · ${esc(item.category)}${item.minutes ? ` · ${esc(item.minutes)} min` : ''}</small>
          </span>
          <span class="dl-cmd-arrow" aria-hidden="true">↗</span>
        </div>
      </li>
    `).join('');
    ul.querySelectorAll('[data-dot-color]').forEach(el => {
      el.style.setProperty('--dot', el.getAttribute('data-dot-color') || '#B84327');
    });
    if (input) input.setAttribute('aria-activedescendant', 'dl-cmd-opt-0');
  }

  async function setCmdOpen(open, restoreFocus = true) {
    const dlg = document.querySelector('[data-cmd-dialog]');
    if (!dlg) return;
    const input = dlg.querySelector('[data-cmd-input]');
    if (open) {
      activateOverlay(dlg);
      dlg.hidden = false;
      dlg.setAttribute('data-open', 'true');
      document.body.classList.add('dl-locked');
      if (input) {
        input.setAttribute('aria-expanded', 'true');
        input.focus();
        input.select();
      }
      const status = dlg.querySelector('[data-cmd-status]');
      if (status) status.textContent = 'LOADING INDEX…';
      const data = await ensureIndex();
      if (activeOverlay === dlg) renderCmdResults(input?.value || '', data.items || []);
    } else {
      dlg.removeAttribute('data-open');
      deactivateOverlay(dlg);
      if (!activeOverlay) document.body.classList.remove('dl-locked');
      dlg.hidden = true;
      input?.setAttribute('aria-expanded', 'false');
      input?.removeAttribute('aria-activedescendant');
    }
  }

  // =========================================================
  // 4. HONEST CITATION EXPORTER (No fabricated metadata)
  // =========================================================
  function formatCitation(meta, style) {
    const title = meta.title || 'Untitled';
    const url = meta.url || window.location.href;
    const author = meta.author ? meta.author.trim() : '';
    const year = meta.year ? meta.year.trim() : 'n.d.';
    const authorDisplay = author || '';
    const accessed = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    if (style === 'mla') {
      const datePart = meta.year ? `${meta.year}, ` : '';
      return `${author ? `${author}. ` : ''}"${title}." Mind Assembly, ${datePart}${url}. Accessed ${accessed}.`;
    }
    if (style === 'bibtex') {
      const slug = (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry').slice(0, 32);
      const yr = meta.year || 'nd';
      return `@online{mindassembly_${slug}_${yr},\n  ${authorDisplay ? `author = {${authorDisplay}},\n  ` : ''}title = {${title}},\n  organization = {Mind Assembly},\n  year = {${yr}},\n  url = {${url}},\n  note = {Accessed ${accessed}}\n}`;
    }
    if (style === 'chicago') {
      return `${authorDisplay ? authorDisplay + ". " : ""}"${title}." Mind Assembly. ${meta.year ? `${meta.year}. ` : ''}Accessed ${accessed}. ${url}.`;
    }
    return author ? `${author}. (${year}). ${title}. Mind Assembly. ${url}` : `${title}. (${year}). Mind Assembly. ${url}`;
  }

  function initCitationTool() {
    const box = document.querySelector('[data-citation-box]');
    if (!box) return;
    const output = box.querySelector('[data-citation-output]');
    const copyBtn = box.querySelector('[data-citation-copy]');
    const tabs = [...box.querySelectorAll('[data-cite-style]')];
    const meta = {
      title: box.dataset.title || '',
      author: box.dataset.author || '',
      year: box.dataset.year || '',
      url: box.dataset.url || window.location.href
    };
    let style = 'apa';
    function update() {
      if (output) output.textContent = formatCitation(meta, style);
      tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.citeStyle === style)));
    }
    tabs.forEach(t => t.addEventListener('click', () => { style = t.dataset.citeStyle || 'apa'; update(); }));
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(output?.textContent || '');
        const prev = copyBtn.textContent;
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = prev; }, 1600);
      } catch {
        copyBtn.textContent = 'Select text to copy';
      }
    });
    update();
  }

  // =========================================================
  // 5. ARTICLE READER CONTROLS & SCROLL-SPY TOC
  // =========================================================
  function initReader() {
    const prose = document.querySelector('.article-prose');
    if (!prose) return;
    const stored = loadJSON(READER_KEY, null) || loadJSON('ma-reading-v1', {});
    const prefs = { font: stored?.font === 'sans' ? 'sans' : 'serif', size: Number.isFinite(stored?.size) ? Math.max(16, Math.min(23, stored.size)) : 18, focus: stored?.focus === true };
    const html = document.documentElement;

    function applyPrefs() {
      html.dataset.readerFontPref = prefs.font;
      html.dataset.readerFocusPref = String(Boolean(prefs.focus));
      prose.style.setProperty('--reader-size', `${prefs.size}px`);
      document.querySelectorAll('button[data-reader-font]').forEach(b => {
        b.setAttribute('aria-pressed', String(prefs.font === 'sans'));
        b.textContent = prefs.font === 'serif' ? 'Sans' : 'Serif';
      });
      document.querySelectorAll('button[data-reader-focus]').forEach(b => {
        b.setAttribute('aria-pressed', String(Boolean(prefs.focus)));
      });
    }
    applyPrefs();

    document.querySelectorAll('button[data-reader-font]').forEach(b => b.addEventListener('click', () => {
      prefs.font = prefs.font === 'serif' ? 'sans' : 'serif';
      saveJSON(READER_KEY, prefs); applyPrefs();
    }));
    document.querySelectorAll('button[data-reader-focus]').forEach(b => b.addEventListener('click', () => {
      prefs.focus = !prefs.focus;
      saveJSON(READER_KEY, prefs); applyPrefs();
    }));
    document.querySelectorAll('button[data-reader-size]').forEach(b => b.addEventListener('click', () => {
      const delta = Number(b.dataset.readerSize || 0);
      prefs.size = Math.max(16, Math.min(23, prefs.size + delta));
      saveJSON(READER_KEY, prefs); applyPrefs();
    }));

    const bar = document.querySelector('[data-reading-bar]');
    const pct = document.querySelector('[data-reading-pct]');
    function onScroll() {
      const rect = prose.getBoundingClientRect();
      const total = Math.max(1, prose.offsetHeight - window.innerHeight * 0.5);
      const done = Math.max(0, Math.min(1, -rect.top / total));
      if (bar) bar.style.transform = `scaleX(${done.toFixed(4)})`;
      if (pct) pct.textContent = `${Math.round(done * 100)}%`;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const tocLinks = [...document.querySelectorAll('.article-toc a')];
    const headings = tocLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if (headings.length && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = `#${entry.target.id}`;
            tocLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === id));
          }
        }
      }, { rootMargin: '-18% 0px -68% 0px' });
      headings.forEach(h => obs.observe(h));
    }
  }

  // =========================================================
  // 6. GLOBAL EVENT WIRING
  // =========================================================
  document.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    const cmdOpt = t.closest('[data-cmd-results] [role="option"]');
    if (cmdOpt && cmdOpt.dataset.cmdUrl) { window.location.href = cmdOpt.dataset.cmdUrl; return; }
    if (t.closest('[data-cmd-open]')) { e.preventDefault(); setCmdOpen(true); return; }
    if (t.closest('[data-cmd-close]') || t.closest('[data-cmd-backdrop]')) { setCmdOpen(false); return; }
    if (t.closest('[data-col-open]')) { e.preventDefault(); setDrawerOpen(true); return; }
    if (t.closest('[data-col-close]') || t.closest('[data-col-backdrop]')) { setDrawerOpen(false); return; }
    if (t.closest('[data-col-clear]')) { saveJSON(COL_KEY, []); syncCollectionUI(); return; }
    if (t.closest('[data-col-export]')) { exportCollectionMarkdown(); return; }

    const rm = t.closest('[data-col-remove]');
    if (rm) {
      const url = rm.dataset.colRemove;
      saveJSON(COL_KEY, getCollection().filter(i => i.url !== url));
      syncCollectionUI();
      return;
    }

    const saveBtn = t.closest('[data-save-article]');
    if (saveBtn) {
      toggleCollectionItem({
        url: saveBtn.dataset.url,
        title: saveBtn.dataset.title,
        category: saveBtn.dataset.category,
        minutes: saveBtn.dataset.minutes,
        color: saveBtn.dataset.color
      });
    }
  });

  document.addEventListener('change', e => {
    const sel = e.target.closest?.('[data-col-status]');
    if (!sel) return;
    const url = sel.dataset.colStatus;
    const list = getCollection().map(i => (i.url === url ? { ...i, status: sel.value } : i));
    saveJSON(COL_KEY, list);
  });

  const cmdInput = document.querySelector('[data-cmd-input]');
  cmdInput?.addEventListener('input', async () => {
    const data = await ensureIndex();
    renderCmdResults(cmdInput.value, data.items || []);
  });

  document.addEventListener('keydown', e => {
    trapTab(e);
    const dlg = document.querySelector('[data-cmd-dialog]');
    const isCmdOpen = activeOverlay === dlg;
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setCmdOpen(!isCmdOpen);
      return;
    }
    if (e.key === '/' && !typing && !isCmdOpen) {
      e.preventDefault();
      setCmdOpen(true);
      return;
    }
    const drawer = document.querySelector('[data-col-drawer]');
    const isDrawerOpen = drawer && !drawer.hidden;
    if (e.key === 'Tab') return;
    if (e.key === 'Escape') {
      if (isCmdOpen) setCmdOpen(false);
      if (isDrawerOpen) setDrawerOpen(false);
      return;
    }
    if (isCmdOpen && e.target === cmdInput && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
      const rows = [...document.querySelectorAll('[data-cmd-results] [role="option"]')];
      if (!rows.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); activeCmdIdx = (activeCmdIdx + 1) % rows.length; }
      if (e.key === 'ArrowUp') { e.preventDefault(); activeCmdIdx = (activeCmdIdx - 1 + rows.length) % rows.length; }
      if (e.key === 'Enter' && e.target === cmdInput) {
        const target = rows[activeCmdIdx]?.dataset.cmdUrl;
        if (target) { e.preventDefault(); window.location.href = target; }
        return;
      }
      rows.forEach((r, i) => r.setAttribute('aria-selected', String(i === activeCmdIdx)));
      const activeId = rows[activeCmdIdx]?.id;
      const inputEl = dlg.querySelector('[data-cmd-input]');
      if (inputEl && activeId) inputEl.setAttribute('aria-activedescendant', activeId);
      rows[activeCmdIdx]?.scrollIntoView({ block: 'nearest' });
    }
  });

  document.querySelectorAll('#year').forEach(y => { y.textContent = String(new Date().getFullYear()); });

  window.MindAssemblyDialogue = {
    fuzzyScore,
    levenshtein,
    formatCitation,
    syncCollectionUI,
    openSearch: () => setCmdOpen(true),
    openCollection: () => setDrawerOpen(true)
  };

  window.addEventListener('storage', e => { if (e.key === COL_KEY || e.key === null) syncCollectionUI(); });
  syncCollectionUI();
  initCitationTool();
  initReader();
})();
