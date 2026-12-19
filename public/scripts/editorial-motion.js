(() => {
  'use strict';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Scroll-linked header elevation
  const header = document.querySelector('.ma-header, .ed-header');
  if (header) {
    const syncHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 14);
    };
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

  // 2. Top reading progress hairline (articles, research, essays & long pages)
  const path = window.location.pathname || '/';
  const isReadingPage = /^\/(library|research|assembly-review|projects)\/.+/.test(path) || path === '/editorial/' || path === '/about.html';
  if (isReadingPage) {
    const bar = document.createElement('div');
    bar.className = 'ma-reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    const updateProgress = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = pct.toFixed(2) + '%';
    };
    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
  }

  // 3. Quiet reading comfort toolbar (A- / A+ / Focus width) on article pages
  const articleEl = document.querySelector('article.reading, .article-body, main article');
  if (/^\/(library|research|assembly-review)\/.+/.test(path) && articleEl && !document.querySelector('[data-ma-comfort]')) {
    const KEY = 'ma_reading_scale';
    const FOCUS_KEY = 'ma_reading_focus';
    let scale = parseFloat(localStorage.getItem(KEY) || '1');
    if (!Number.isFinite(scale) || scale < 0.9 || scale > 1.25) scale = 1;
    let focus = localStorage.getItem(FOCUS_KEY) === '1';

    const applyComfort = () => {
      articleEl.style.setProperty('--ma-read-scale', String(scale));
      articleEl.classList.toggle('ma-read-scaled', scale !== 1);
      document.body.classList.toggle('ma-focus-mode', focus);
    };
    applyComfort();

    const toolbar = document.createElement('div');
    toolbar.className = 'ma-comfort-bar';
    toolbar.setAttribute('data-ma-comfort', '');
    toolbar.setAttribute('role', 'region');
    toolbar.setAttribute('aria-label', 'Reading comfort controls');
    toolbar.innerHTML = `
      <span class="ma-comfort-label">Reading</span>
      <button type="button" data-read-dec aria-label="Decrease text size">A−</button>
      <button type="button" data-read-inc aria-label="Increase text size">A+</button>
      <button type="button" data-read-focus aria-pressed="${focus ? 'true' : 'false'}">Focus</button>
    `;
    articleEl.parentNode?.insertBefore(toolbar, articleEl);

    toolbar.querySelector('[data-read-dec]')?.addEventListener('click', () => {
      scale = Math.max(0.9, Math.round((scale - 0.08) * 100) / 100);
      localStorage.setItem(KEY, String(scale));
      applyComfort();
    });
    toolbar.querySelector('[data-read-inc]')?.addEventListener('click', () => {
      scale = Math.min(1.24, Math.round((scale + 0.08) * 100) / 100);
      localStorage.setItem(KEY, String(scale));
      applyComfort();
    });
    const focusBtn = toolbar.querySelector('[data-read-focus]');
    focusBtn?.addEventListener('click', () => {
      focus = !focus;
      focusBtn.setAttribute('aria-pressed', focus ? 'true' : 'false');
      localStorage.setItem(FOCUS_KEY, focus ? '1' : '0');
      applyComfort();
    });
  }

  // 4. Staggered editorial scroll reveals
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const autoTargets = document.querySelectorAll(
      '[data-reveal], main section, .studio-cell, .kh-grid .card, .member, .index-grid .stat'
    );
    if (autoTargets.length) {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });

      let idx = 0;
      for (const el of autoTargets) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          el.classList.add('is-revealed');
          continue;
        }
        el.classList.add('js-reveal');
        const delay = Math.min(idx % 4, 3) * 65;
        if (delay > 0) el.style.transitionDelay = delay + 'ms';
        observer.observe(el);
        idx++;
      }
    }
  }
})();
