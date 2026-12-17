(() => {
 const key='ma-saved-readings-v1', dialog=document.querySelector('#ma-saved-dialog'), list=document.querySelector('#ma-saved-list'), status=document.querySelector('#ma-saved-status');
 if (!dialog?.showModal || !list || !status) return;
 let entries=[], opener, storageOK=true;
 try { const value=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(value)) entries=value.filter(x=>x && typeof x.title==='string' && /^\/(library|research)\/[a-z0-9-]+\/$/.test(x.url)); }catch{storageOK=false;}
 function persist(){try{localStorage.setItem(key,JSON.stringify(entries)); storageOK=true;}catch{storageOK=false;} render();}
 function render(){
  document.querySelectorAll('[data-save-reading]').forEach(b=>{const active=entries.some(x=>x.url===b.dataset.saveReading);b.setAttribute('aria-pressed',String(active));b.textContent=active?'Saved':'Save';});
  status.textContent=(entries.length ? entries.length+' saved' : 'No saved readings yet.')+(storageOK?'':' Storage unavailable; changes may not persist.');
  list.replaceChildren();
  entries.forEach(item=>{const li=document.createElement('li'), a=document.createElement('a'), b=document.createElement('button');a.href=item.url;a.textContent=item.title;b.type='button';b.textContent='Remove';b.setAttribute('aria-label','Remove '+item.title);b.addEventListener('click',()=>{entries=entries.filter(x=>x.url!==item.url);persist();dialog.querySelector('[data-saved-clear]').focus();});li.append(a,b);list.append(li);});
 }
 document.querySelectorAll('[data-save-reading]').forEach(b=>{b.hidden=false;b.addEventListener('click',()=>{const url=b.dataset.saveReading;if(entries.some(x=>x.url===url)) entries=entries.filter(x=>x.url!==url);else entries.push({url,title:b.dataset.saveTitle});persist();});});
 document.querySelectorAll('[data-saved-open]').forEach(b=>{b.hidden=false;b.addEventListener('click',()=>{opener=b;render();dialog.showModal();dialog.querySelector('[data-saved-close]').focus();});});
 dialog.querySelector('[data-saved-close]').addEventListener('click',()=>dialog.close());
 dialog.querySelector('[data-saved-clear]').addEventListener('click',()=>{entries=[];persist();});
 dialog.addEventListener('close',()=>opener?.focus());
 render();
})();
