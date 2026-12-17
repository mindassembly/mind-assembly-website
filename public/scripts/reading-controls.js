(() => {
 const prose = document.querySelector('.article-prose'), controls = document.querySelector('.reading-controls'), progress = document.querySelector('#reading-progress'), toc = document.querySelector('.reading-contents');
 if (!prose || !controls || !progress) return;
 let prefs = {font:'sans',size:17};
 try { const saved = JSON.parse(localStorage.getItem('ma-reading-v1') || '{}'); if (saved.font === 'serif') prefs.font='serif'; if (Number.isInteger(saved.size)) prefs.size=Math.max(16,Math.min(24,saved.size)); } catch {}
 const font = controls.querySelector('[data-reading-font]');
 function apply() { prose.dataset.readingFont=prefs.font; prose.style.setProperty('--reading-size',prefs.size+'px'); font.setAttribute('aria-pressed',String(prefs.font==='serif')); try {localStorage.setItem('ma-reading-v1',JSON.stringify(prefs));}catch{} }
 controls.querySelectorAll('[data-size]').forEach(b=>b.addEventListener('click',()=>{prefs.size=Math.max(16,Math.min(24,prefs.size+Number(b.dataset.size)));apply();}));
 font.addEventListener('click',()=>{prefs.font=prefs.font==='sans'?'serif':'sans';apply();});
 if (matchMedia('(max-width:760px)').matches && toc) toc.open=false;
 controls.hidden=false; progress.hidden=false; apply();
 function update(){const rect=prose.getBoundingClientRect(); progress.value=Math.min(100,Math.max(0,(0-rect.top)/Math.max(1,rect.height-innerHeight)*100));}
 addEventListener('scroll',update,{passive:true}); addEventListener('resize',update); update();
})();
