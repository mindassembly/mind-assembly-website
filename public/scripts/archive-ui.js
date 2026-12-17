(() => {
  'use strict';

  const STORAGE_KEY = 'ma_reading_list_v1';
  const SEARCH_INDEX_URL = '/search-index.json';
  let searchItems = null;
  let searchLoading = null;
  let activeResultIndex = -1;

  // --- Safe localStorage helpers ---
  function loadList() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(item => item && typeof item.url === 'string' && typeof item.title === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveList(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Storage unavailable or full; ignore gracefully.
    }
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  // --- Reading List State & UI ---
  function syncReadingListUI() {
    const list = loadList();
    const urls = new Set(list.map(i => i.url));

    document.querySelectorAll('[data-rl-count]').forEach(el => {
      el.textContent = String(list.length);
      el.hidden = list.length === 0;
    });

    document.querySelectorAll('[data-save-article]').forEach(btn => {
      const url = btn.dataset.url;
      const saved = urls.has(url);
      btn.setAttribute('aria-pressed', String(saved));
      const label = btn.querySelector('[data-save-label]');
      if (label) {
        label.textContent = saved ? 'Saved' : 'Save';
      } else {
        btn.textContent = saved ? 'Saved' : 'Save';
      }
      btn.title = saved ? 'Remove from local reading list' : 'Save to local reading list';
    });

    const container = document.querySelector('[data-rl-items]');
    const emptyState = document.querySelector('[data-rl-empty]');
    const clearBtn = document.querySelector('[data-rl-clear]');
    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = '';
      if (emptyState) emptyState.hidden = false;
      if (clearBtn) clearBtn.hidden = true;
      return;
    }

    if (emptyState) emptyState.hidden = true;
    if (clearBtn) clearBtn.hidden = false;
    container.innerHTML = list.map(item => `
      <li class="ma-rl-item">
        <div class="ma-rl-item-main">
          <a href="${escapeHtml(item.url)}" class="ma-rl-item-title">${escapeHtml(item.title)}</a>
          <span class="ma-rl-item-meta">${escapeHtml(item.category || 'Reading')}${item.minutes ? ` · ${escapeHtml(item.minutes)} min` : ''}</span>
        </div>
        <button type="button" class="ma-rl-remove" data-rl-remove="${escapeHtml(item.url)}" aria-label="Remove ${escapeHtml(item.title)} from reading list">Remove</button>
      </li>
    `).join('');
  }

  function toggleSavedItem(payload) {
    const list = loadList();
    const index = list.findIndex(item => item.url === payload.url);
    if (index >= 0) {
      list.splice(index, 1);
    } else {
      list.unshift({
        url: payload.url,
        title: payload.title,
        category: payload.category || '',
        section: payload.section || '',
        minutes: payload.minutes || '',
        savedAt: Date.now()
      });
    }
    saveList(list);
    syncReadingListUI();
  }

  function setDrawerOpen(open) {
    const drawer = document.querySelector('[data-rl-drawer]');
    if (!drawer) return;
    if (open) {
      syncReadingListUI();
      drawer.hidden = false;
      requestAnimationFrame(() => drawer.setAttribute('data-open', 'true'));
      document.body.classList.add('ma-overlay-open');
      drawer.querySelector('[data-rl-close]')?.focus();
    } else {
      drawer.removeAttribute('data-open');
      document.body.classList.remove('ma-overlay-open');
      setTimeout(() => {
        if (!drawer.hasAttribute('data-open')) drawer.hidden = true;
      }, 180);
    }
  }

  // --- Instant Command Palette Search ---
  async function ensureSearchIndex() {
    if (searchItems) return searchItems;
    if (!searchLoading) {
      searchLoading = fetch(SEARCH_INDEX_URL)
        .then(r => (r.ok ? r.json() : { items: [] }))
        .then(data => {
          searchItems = Array.isArray(data.items) ? data.items : [];
          return searchItems;
        })
        .catch(() => {
          searchItems = [];
          return searchItems;
        });
    }
    return searchLoading;
  }

  function renderSearchResults(query) {
    const resultsEl = document.querySelector('[data-cmd-results]');
    const statusEl = document.querySelector('[data-cmd-status]');
    if (!resultsEl || !searchItems) return;

    const q = (query || '').trim().toLowerCase();
    const matches = q
      ? searchItems
          .map(item => {
            const title = (item.title || '').toLowerCase();
            const cat = (item.category || '').toLowerCase();
            const excerpt = (item.excerpt || '').toLowerCase();
            let score = 0;
            if (title.includes(q)) score += 10;
            if (title.startsWith(q)) score += 6;
            if (cat.includes(q)) score += 4;
            if (excerpt.includes(q)) score += 2;
            return { item, score };
          })
          .filter(entry => entry.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 12)
          .map(entry => entry.item)
      : searchItems.slice(0, 8);

    activeResultIndex = matches.length > 0 ? 0 : -1;
    if (statusEl) {
      statusEl.textContent = q
        ? `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`
        : 'Featured readings & pages';
    }

    if (matches.length === 0) {
      resultsEl.innerHTML = `<li class="ma-cmd-empty">No matches for “${escapeHtml(query)}”. Try a topic like <em>memory</em>, <em>attachment</em>, or <em>methods</em>.</li>`;
      return;
    }

    resultsEl.innerHTML = matches.map((item, idx) => `
      <li role="option" aria-selected="${idx === 0 ? 'true' : 'false'}">
        <a href="${escapeHtml(item.url)}" class="ma-cmd-result${idx === 0 ? ' is-active' : ''}" data-cmd-idx="${idx}">
          <div class="ma-cmd-result-top">
            <span class="ma-cmd-result-type">${escapeHtml(item.type)}</span>
            <span class="ma-cmd-result-cat">${escapeHtml(item.category || '')}${item.minutes ? ` · ${escapeHtml(item.minutes)} min` : ''}</span>
          </div>
          <div class="ma-cmd-result-title">${escapeHtml(item.title)}</div>
          ${item.excerpt ? `<div class="ma-cmd-result-excerpt">${escapeHtml(item.excerpt)}</div>` : ''}
        </a>
      </li>
    `).join('');
  }

  function updateActiveSearchItem(delta) {
    const links = [...document.querySelectorAll('[data-cmd-results] .ma-cmd-result')];
    if (!links.length) return;
    activeResultIndex = (activeResultIndex + delta + links.length) % links.length;
    links.forEach((link, idx) => {
      const active = idx === activeResultIndex;
      link.classList.toggle('is-active', active);
      link.closest('li')?.setAttribute('aria-selected', String(active));
      if (active) link.scrollIntoView({ block: 'nearest' });
    });
  }

  async function setCommandOpen(open) {
    const dialog = document.querySelector('[data-cmd-dialog]');
    if (!dialog) return;
    if (open) {
      dialog.hidden = false;
      requestAnimationFrame(() => dialog.setAttribute('data-open', 'true'));
      document.body.classList.add('ma-overlay-open');
      const input = dialog.querySelector('[data-cmd-input]');
      if (input) {
        input.value = '';
        input.focus();
      }
      await ensureSearchIndex();
      renderSearchResults('');
    } else {
      dialog.removeAttribute('data-open');
      document.body.classList.remove('ma-overlay-open');
      setTimeout(() => {
        if (!dialog.hasAttribute('data-open')) dialog.hidden = true;
      }, 150);
    }
  }

  // --- Reading Progress & TOC Scroll-Spy (Article Pages) ---
  function initReadingProgress() {
    const article = document.querySelector('[data-reading-body]');
    const bar = document.querySelector('[data-reading-progress-bar]');
    const pctEl = document.querySelector('[data-reading-pct]');
    const totalMinutes = Number(article?.dataset.readingMinutes || 0);
    if (!article || !bar) return;

    let ticking = false;
    function update() {
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.15));
      const ratio = passed / total;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (pctEl && totalMinutes > 0) {
        const remaining = Math.max(0, Math.ceil(totalMinutes * (1 - ratio)));
        pctEl.textContent = ratio >= 0.96 ? 'Finished' : `${remaining} min left`;
      }
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();

    const tocLinks = [...document.querySelectorAll('.article-toc a[href^="#"]')];
    if (!tocLinks.length || !('IntersectionObserver' in window)) return;
    const map = new Map();
    tocLinks.forEach(link => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) map.set(target, link);
    });

    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (!visible.length) return;
      const activeLink = map.get(visible[0].target);
      if (!activeLink) return;
      tocLinks.forEach(l => l.classList.remove('is-active'));
      activeLink.classList.add('is-active');
    }, { rootMargin: '-15% 0px -65% 0px', threshold: 0 });

    map.forEach((_, target) => observer.observe(target));
  }

  // --- Wire Events ---
  document.addEventListener('click', event => {
    const saveBtn = event.target.closest('[data-save-article]');
    if (saveBtn) {
      event.preventDefault();
      toggleSavedItem({
        url: saveBtn.dataset.url,
        title: saveBtn.dataset.title,
        category: saveBtn.dataset.category,
        section: saveBtn.dataset.section,
        minutes: saveBtn.dataset.minutes
      });
      return;
    }

    const removeBtn = event.target.closest('[data-rl-remove]');
    if (removeBtn) {
      const url = removeBtn.dataset.rlRemove;
      const list = loadList().filter(item => item.url !== url);
      saveList(list);
      syncReadingListUI();
      return;
    }

    if (event.target.closest('[data-rl-clear]')) {
      saveList([]);
      syncReadingListUI();
      return;
    }

    if (event.target.closest('[data-rl-open]')) {
      event.preventDefault();
      setDrawerOpen(true);
      return;
    }

    if (event.target.closest('[data-rl-close]') || event.target.matches('[data-rl-backdrop]')) {
      setDrawerOpen(false);
      return;
    }

    if (event.target.closest('[data-cmd-open]')) {
      event.preventDefault();
      setCommandOpen(true);
      return;
    }

    if (event.target.closest('[data-cmd-close]') || event.target.matches('[data-cmd-backdrop]')) {
      setCommandOpen(false);
    }
  });

  document.addEventListener('input', event => {
    if (event.target.matches('[data-cmd-input]')) {
      renderSearchResults(event.target.value);
    }
  });

  document.addEventListener('keydown', event => {
    const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      const dialog = document.querySelector('[data-cmd-dialog]');
      setCommandOpen(dialog?.hidden !== false);
      return;
    }

    if (event.key === '/' && !isInput && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const dialog = document.querySelector('[data-cmd-dialog]');
      if (dialog && dialog.hidden) {
        event.preventDefault();
        setCommandOpen(true);
        return;
      }
    }

    const cmdOpen = document.querySelector('[data-cmd-dialog][data-open="true"]');
    if (cmdOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCommandOpen(false);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        updateActiveSearchItem(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        updateActiveSearchItem(-1);
      } else if (event.key === 'Enter') {
        const active = cmdOpen.querySelector('.ma-cmd-result.is-active');
        if (active) {
          event.preventDefault();
          window.location.href = active.getAttribute('href');
        }
      }
      return;
    }

    const rlOpen = document.querySelector('[data-rl-drawer][data-open="true"]');
    if (rlOpen && event.key === 'Escape') {
      event.preventDefault();
      setDrawerOpen(false);
    }
  });

  // Expose helper for dynamic filter re-renders
  window.MindAssemblyArchive = {
    syncReadingList: syncReadingListUI,
    openSearch: () => setCommandOpen(true),
    openReadingList: () => setDrawerOpen(true)
  };

  syncReadingListUI();
  initReadingProgress();
})();
