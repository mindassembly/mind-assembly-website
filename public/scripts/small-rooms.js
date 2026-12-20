(() => {
  const dialog = document.querySelector('#rooms-theatre');
  const video = document.querySelector('#rooms-video');
  const error = document.querySelector('.rooms-play-error');
  let trigger, active;
  let previousOverflow = '';
  for (const film of document.querySelectorAll('[data-room-film]')) {
    const save = film.querySelector('[data-room-save]');
    const note = film.querySelector('[data-room-save-note]');
    const key = 'ma-small-rooms-' + film.dataset.key + '-v1';
    let saved = false;
    const render = (announce = false) => {
      save.setAttribute('aria-pressed', String(saved));
      save.querySelector('[data-save-label]').textContent = saved ? 'Saved film' : 'Save film';
      save.setAttribute('aria-label', (saved ? 'Saved film: ' : 'Save film: ') + film.dataset.title);
      save.querySelector('[aria-hidden]').textContent = saved ? '♥' : '♡';
      note.hidden = !saved && !announce;
      note.textContent = saved ? 'Saved on this device only.' : 'Film removed from your saved items.';
    };
    try {
      saved = localStorage.getItem(key) === '1';
      save.hidden = false;
      render();
      save.addEventListener('click', () => {
        try {
          if (saved) localStorage.removeItem(key);
          else localStorage.setItem(key, '1');
          saved = !saved;
          render(true);
        } catch { note.hidden = false; note.textContent = 'Saving is unavailable in this browser.'; }
      });
      window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) {
          try { saved = localStorage.getItem(key) === '1'; render(); } catch {}
        }
      });
    } catch {}
  }
  if (!dialog || !video || typeof dialog.showModal !== 'function') return;
  function open(event) {
    event.preventDefault();
    trigger = event.currentTarget;
    active = trigger.closest('[data-room-film]');
    const film = active.dataset;
    error.hidden = true;
    const src = video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') ? film.src : film.webm;
    video.poster = film.poster;
    video.setAttribute('aria-label', film.title);
    if (video.getAttribute('src') !== src) video.src = src;
    else video.currentTime = 0;
    dialog.querySelector('#theatre-title').textContent = film.title;
    dialog.querySelector('[data-room-category]').textContent = 'Small Rooms · ' + film.category;
    dialog.querySelectorAll('[data-room-direct]').forEach(link => link.href = film.src);
    const related = dialog.querySelector('[data-room-related]');
    related.href = film.key === 'ear-film' ? '/ear/' : '/mood/';
    related.textContent = film.key === 'ear-film' ? 'Visit Ear →' : 'Visit Mood & Reflection →';
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    video.play().catch(() => { if (dialog.open && !video.error) error.hidden = false; });
  }
  document.querySelectorAll('[data-room-open]').forEach(el => el.addEventListener('click', open));
  dialog.querySelector('[data-room-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    video.pause();
    document.body.style.overflow = previousOverflow;
    trigger?.focus();
  });
  video.addEventListener('error', () => { error.hidden = false; });
  dialog.querySelector('[data-room-transcript]').addEventListener('click', event => {
    event.preventDefault();
    const transcript = active.querySelector('.rooms-text');
    dialog.close();
    transcript.open = true;
    requestAnimationFrame(() => {
      transcript.querySelector('summary').focus();
      transcript.scrollIntoView({ block: 'center' });
    });
  });
})();
