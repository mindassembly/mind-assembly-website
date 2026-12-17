(() => {
 const dialog = document.querySelector('#ma-search-dialog');
 const input = document.querySelector('#ma-search-input');
 const results = document.querySelector('#ma-search-results');
 const count = document.querySelector('#ma-search-count');
 const link = document.querySelector('[data-search-open]');
 if (!dialog?.showModal || !input || !results || !count || !link) return;
 let index, opener;
 async function render() {
   if (!index) return;
   const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
   const matches = index.filter(a => terms.every(q => [a.title,a.excerpt,a.category,...a.tags].join(' ').toLowerCase().includes(q)));
   results.replaceChildren();
   for (const article of matches) {
     const li = document.createElement('li'), a = document.createElement('a'), category = document.createElement('span');
     a.href = article.url; a.textContent = article.title; category.textContent = article.category;
     a.append(category); li.append(a); results.append(li);
   }
   count.textContent = matches.length + (matches.length === 1 ? ' article' : ' articles');
 }
 async function open() {
   if (dialog.open) return;
   opener = document.activeElement;
   dialog.showModal(); input.focus();
   if (!index) {
     count.textContent = 'Loading articles…';
     try { const response = await fetch('/search-index.json'); if (!response.ok) throw Error(); index = await response.json(); }
     catch { count.textContent = 'Search unavailable. Browse the full library below.'; return; }
   }
   render();
 }
 link.addEventListener('click', e => {e.preventDefault(); open();});
 dialog.querySelector('[data-search-close]').addEventListener('click', () => dialog.close());
 dialog.addEventListener('close', () => opener?.focus());
 input.addEventListener('input', render);
 document.addEventListener('keydown', e => {
   const editing = e.target instanceof HTMLElement && (e.target.matches('input,textarea,select') || e.target.isContentEditable);
   if (!dialog.open && ((e.key === '/' && !editing && !e.metaKey && !e.ctrlKey && !e.altKey) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) {e.preventDefault(); open();}
 });
 dialog.addEventListener('keydown', e => {
   const links = [...results.querySelectorAll('a')];
   const i = links.indexOf(document.activeElement);
   if (e.key === 'ArrowDown' && (i >= 0 || e.target === input) && links.length) {e.preventDefault(); links[Math.min(i+1, links.length-1)].focus();}
   if (e.key === 'ArrowUp' && i >= 0) {e.preventDefault(); (links[i-1] || input).focus();}
   if (e.key === 'Enter' && e.target === input && links.length) {e.preventDefault(); links[0].click();}
   if (e.key === 'Tab') {
     const items = [...dialog.querySelectorAll('a[href],button,input')];
     if (e.shiftKey && document.activeElement === items[0]) {e.preventDefault(); items.at(-1).focus();}
     if (!e.shiftKey && document.activeElement === items.at(-1)) {e.preventDefault(); items[0].focus();}
   }
 });
})();
