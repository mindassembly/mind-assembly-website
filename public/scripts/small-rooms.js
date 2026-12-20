(() => {
  const dialog = document.querySelector('#rooms-theatre');
  const video = document.querySelector('#rooms-video');
  const save = document.querySelector('[data-room-save]');
  const note = document.querySelector('[data-room-save-note]');
  const error = document.querySelector('.rooms-play-error');
  const key = 'ma-small-rooms-ear-film-v1';
  let trigger;
  let previousOverflow = '';
  let saved = false;
  function renderSave(announce = false) {
    save.setAttribute('aria-pressed', String(saved));
    save.querySelector('[data-save-label]').textContent = saved ? 'Saved film' : 'Save film';
    save.querySelector('[aria-hidden]').textContent = saved ? '♥' : '♡';
    note.hidden = !saved && !announce;
    note.textContent = saved ? 'Saved on this device only.' : 'Film removed from your saved items.';
  }
  if (save && note) {
    try {
      saved = localStorage.getItem(key) === '1';
      save.hidden = false;
      renderSave();
      save.addEventListener('click', () => {
        try {
          if (saved) localStorage.removeItem(key);
          else localStorage.setItem(key, '1');
          saved = !saved;
          renderSave(true);
        } catch {
          note.hidden = false;
          note.textContent = 'Saving is unavailable in this browser.';
        }
      });
    } catch { /* Playback remains available if storage is blocked. */ }
  }
  if (!dialog || !video || typeof dialog.showModal !== 'function') return;
  function open(event) {
    event.preventDefault();
    trigger = event.currentTarget;
    error.hidden = true;
    if (!video.getAttribute('src')) {
      video.src = video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')
        ? video.dataset.videoSrc : video.dataset.videoWebm;
    }
    previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    // Start only after a deliberate press on Watch film.
    video.play().catch(() => { error.hidden = false; });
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
    dialog.close();
    const transcript = document.querySelector('.rooms-text');
    transcript.open = true;
    requestAnimationFrame(() => {
      transcript.querySelector('summary').focus();
      transcript.scrollIntoView({ block: 'center' });
    });
  });
})();
