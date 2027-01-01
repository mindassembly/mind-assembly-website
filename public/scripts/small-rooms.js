(() => {
  const main = document.querySelector('.small-rooms');
  const dialog = document.querySelector('#sr-theatre');
  const video = document.querySelector('#sr-video');
  if (!main || !dialog || typeof dialog.showModal !== 'function') return;
  const films = [...main.querySelectorAll('template[data-film]')];
  const q = s => dialog.querySelector(s);
  const pick = f => video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"') ? f.src : f.webm;
  let current = 0, trigger, previousOverflow = '', saved = false;
  const previews = [...main.querySelectorAll('.sr-motion')];
  const stopPreview = v => { v.pause(); v.classList.remove('is-playing'); };
  const stopAll = () => previews.forEach(stopPreview);
  const view = mode => {
    stopAll();
    main.querySelectorAll('[data-panel]').forEach(el => el.hidden = el.dataset.panel !== mode);
    main.querySelectorAll('.sr-switch [data-view]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.view === mode)));
  };
  main.querySelector('[data-sr-tools]').hidden = false;
  main.querySelector('[data-sr-all]').hidden = false;
  main.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click', () => view(el.dataset.view)));
  main.querySelectorAll('[data-mood-button]').forEach(el => el.addEventListener('click', () => {
    main.dataset.mood = el.dataset.moodButton;
    main.querySelectorAll('[data-mood-button]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  }));
  const previewEnabled = matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches;
  main.querySelectorAll('.sr-door').forEach(door => {
    const v = door.querySelector('video'), f = films[Number(door.dataset.open)].dataset;
    if (!previewEnabled) return;
    door.addEventListener('pointermove', e => { const r = door.getBoundingClientRect(); door.style.setProperty('--mx', e.clientX-r.left+'px'); door.style.setProperty('--my', e.clientY-r.top+'px'); });
    door.addEventListener('pointerenter', () => { if (dialog.open) return; if (!v.src) v.src = pick(f); v.muted = true; v.play().then(() => { if (door.matches(':hover') && !dialog.open) v.classList.add('is-playing'); else stopPreview(v); }).catch(()=>{}); });
    door.addEventListener('pointerleave', () => stopPreview(v));
  });
  const storageKey = () => 'ma-small-rooms-' + films[current].dataset.key + '-v1';
  function readSave() {
    try { saved=localStorage.getItem(storageKey())==='1'; q('[data-keep]').disabled=false; }
    catch { saved=false; q('[data-keep]').disabled=true; }
    q('[data-keep]').textContent=saved?'Room kept':'Keep this room';
    q('[data-keep]').setAttribute('aria-pressed', String(saved));
    q('[data-save-status]').textContent=saved?'Saved on this device only.':'';
  }
  function loadFilm(i) {
    current=(i+films.length)%films.length;
    const t=films[current], f=t.dataset;
    video.pause(); video.poster=f.poster; video.src=pick(f); video.setAttribute('aria-label',f.title);
    dialog.dataset.color=f.color;
    q('[data-meta]').textContent=f.mood+' · '+f.duration;
    q('#sr-film-title').textContent=f.title;
    const griefNote=dialog.querySelector('[data-grief-note]');
    if(griefNote) griefNote.hidden=!['the-walk-home','disenfranchised-grief'].includes(f.key);
    const description=dialog.querySelector('[data-film-description]');
    if(description){description.textContent=f.description || ''; description.hidden=!f.description;}
    q('[data-related]').textContent=f.related; q('[data-related]').href=f.link;
    q('[data-direct]').href=f.src;
    q('[data-text]').replaceChildren(t.content.cloneNode(true)); q('[data-transcript]').open=false;
    q('[data-question]').textContent=f.question; q('textarea').value='';
    q('[data-reflection]').hidden=true; q('[data-error]').hidden=true;
    readSave(); dialog.scrollTop=0;
    video.play().catch(()=>{if(dialog.open && video.paused) q('[data-error]').hidden=false;});
  }
  main.querySelectorAll('[data-open]').forEach(el => el.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); stopAll(); trigger=el; previousOverflow=document.body.style.overflow; dialog.showModal(); document.body.style.overflow='hidden'; loadFilm(Number(el.dataset.open));
  }));
  q('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{ video.pause(); video.removeAttribute('src'); video.load(); q('textarea').value=''; document.body.style.overflow=previousOverflow; trigger?.focus(); });
  dialog.querySelectorAll('[data-next]').forEach(el=>el.addEventListener('click',()=>loadFilm(current+1)));
  q('[data-prev]').addEventListener('click',()=>loadFilm(current-1));
  q('[data-replay]').addEventListener('click',()=>{video.currentTime=0;video.play().catch(()=>{});});
  q('[data-keep]').addEventListener('click',()=>{try { if(saved) localStorage.removeItem(storageKey()); else localStorage.setItem(storageKey(),'1'); readSave(); if(!saved) q('[data-save-status]').textContent='Room removed from this device.'; } catch {q('[data-save-status]').textContent='Saving is unavailable in this browser.';}});
  window.addEventListener('storage',()=>{if(dialog.open) readSave();});
  video.addEventListener('ended',()=>{q('[data-reflection]').hidden=false;});
  video.addEventListener('error',()=>{if(dialog.open)q('[data-error]').hidden=false;});
  dialog.addEventListener('keydown',e=>{if(e.target.closest('textarea,input,button,video,summary,a'))return;if(e.key==='ArrowRight'){e.preventDefault();loadFilm(current+1);}else if(e.key==='ArrowLeft'){e.preventDefault();loadFilm(current-1);}else if(e.key===' '){e.preventDefault();video.paused?video.play().catch(()=>{}):video.pause();}});
})();
