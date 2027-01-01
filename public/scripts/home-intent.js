(() => {
  'use strict';
  const root=document.querySelector('.intent-home');
  if(!root)return;
  const q=s=>root.querySelector(s);
  const art=q('.ih-art'), hero=q('.ih-hero');
  const motion=window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 721px)');
  if(art&&hero){
    const reset=()=>{art.style.removeProperty('--ih-x');art.style.removeProperty('--ih-y');};
    hero.addEventListener('pointermove',event=>{
      if(!motion.matches)return;
      const rect=hero.getBoundingClientRect();
      art.style.setProperty('--ih-x',((event.clientX-rect.left)/rect.width-.5)*12+'px');
      art.style.setProperty('--ih-y',((event.clientY-rect.top)/rect.height-.5)*12+'px');
    },{passive:true});
    hero.addEventListener('pointerleave',reset);
    motion.addEventListener('change',reset);
  }
  const cards=[...root.querySelectorAll('[data-home-concept]')];
  const next=q('[data-next-concept]');
  if(cards.length&&next){
    let active=0;
    const render=()=>cards.forEach((c,i)=>c.hidden=i!==active);
    next.hidden=false;render();
    next.addEventListener('click',()=>{active=(active+1)%cards.length;render();});
  }
  const dlg=q('#ih-theatre'),video=q('#ih-video');
  if(dlg&&video&&typeof dlg.showModal==='function'){
    let trigger,previousOverflow='';
    root.querySelectorAll('.ih-door, .ear-intro').forEach(a=>a.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      e.preventDefault();trigger=a;previousOverflow=document.body.style.overflow;
      const f=a.dataset;
      const link=dlg.querySelector('[data-film-line] + a');
      const ear=a.classList.contains('ear-intro');
      link.href=ear?'/ear/':'/small-rooms/';
      link.textContent=ear?'Request a conversation →':'Explore Small Rooms →';
      dlg.querySelector('[data-film-meta]').textContent=f.filmMeta;
      q('#ih-film-title').textContent=f.filmTitle;
      dlg.querySelector('[data-film-line]').textContent=f.filmLine;
      dlg.querySelector('[data-film-direct]').href=a.href;
      q('[data-film-error]').hidden=true;
      video.poster=a.querySelector('img').src;
      video.src=video.canPlayType('video/mp4; codecs="avc1.640028, mp4a.40.2"')?a.href:f.filmWebm;
      video.setAttribute('aria-label',f.filmTitle);
      dlg.showModal();document.body.style.overflow='hidden';
      video.play().catch(()=>{if(dlg.open&&video.paused)q('[data-film-error]').hidden=false;});
    }));
    q('[data-close-film]').addEventListener('click',()=>dlg.close());
    dlg.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();document.body.style.overflow=previousOverflow;trigger?.focus();});
    video.addEventListener('error',()=>{if(dlg.open)q('[data-film-error]').hidden=false;});
  }
  const box=q('[data-stroop]'),start=q('[data-start-stroop]');
  if(!box||!start)return;
  const items=['red','green','blue'];let trials=[],i=0,correct=0,begin=0,elapsed=0,locked=false;
  const pick=()=>items[Math.floor(Math.random()*items.length)];
  function beginTask(){
    trials=Array.from({length:6},(_,j)=>{const ink=pick();return {ink,word:j<3?ink:items.filter(x=>x!==ink)[Math.random()<.5?0:1]};}).sort(()=>Math.random()-.5);
    i=0;correct=0;elapsed=0;start.hidden=true;q('[data-stroop-result]').hidden=true;q('[data-stroop-round]').hidden=false;round();
  }
  function round(){
    locked=false;const t=trials[i];const word=q('[data-word]');
    word.textContent=t.word.toUpperCase();word.dataset.ink=t.ink;
    q('[data-round-status]').textContent='Round '+(i+1)+' of 6';begin=performance.now();
  }
  start.hidden=false;start.addEventListener('click',beginTask);q('[data-restart]').addEventListener('click',beginTask);
  box.querySelectorAll('.ih-options button').forEach(b=>b.addEventListener('click',()=>{
    if(locked||i>=trials.length)return;locked=true;elapsed+=performance.now()-begin;if(b.dataset.ink===trials[i].ink)correct++;i++;
    if(i<trials.length){round();return;}
    q('[data-stroop-round]').hidden=true;q('[data-stroop-result]').hidden=false;
    q('[data-result]').textContent=correct+' of 6 correct · '+Math.round(elapsed/6)+' ms average';
    q('[data-result-note]').textContent='This short illustration shows how reading a word can compete with naming its ink colour. Your result is not a psychological assessment.';
    q('[data-restart]').focus();
  }));
})();
