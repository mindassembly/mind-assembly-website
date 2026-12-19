// Keep the current static pages intact during a gradual Astro migration.
// Run from the ROOT of the existing GitHub repository after adding Astro files there.
import fs from 'node:fs';
import path from 'node:path';
import { renderSiteHeader, renderDialogueOverlays } from '../src/layouts/site-header.mjs';
import { categories, concepts } from '../src/data/knowledge.mjs';

const cwd = process.cwd();
const out = path.join(cwd, 'public');
fs.mkdirSync(out, { recursive: true });
const pages = [
  'index.html', 'about.html', 'people.html', 'initiatives.html',
  'join.html', 'contact.html', 'faq.html', 'robots.txt',
  'main.js', 'styles.css', 'mind-assembly-icon.png', 'mind-assembly-logo.webp',
  '_redirects'
];

const dialogueHead = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400..600;1,9..144,400..500&family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site-header.css">
<link rel="stylesheet" href="/assets/monograph.css">
<script src="/scripts/mobile-navigation.js" defer></script>
<script src="/scripts/dialogue-engine.js" defer></script>
<script src="/scripts/editorial-motion.js" defer></script>
</head>`;
const overlays = renderDialogueOverlays();

let copied = 0;
for (const file of pages) {
  const source = path.join(cwd, file);
  if (fs.existsSync(source) && fs.statSync(source).isFile()) {
    const destination = path.join(out, file);
    if (file.endsWith('.html')) {
      let html = fs.readFileSync(source, 'utf8');
      if (/<header\b[\s\S]*?aria-label="Main navigation"[\s\S]*?<\/header>/.test(html)) {
        const header = renderSiteHeader('/' + file);
        html = html.replace(/<header\b[\s\S]*?<\/header>/, () => header);
        html = html.replace('</head>', dialogueHead);
        if (html.includes('</body>')) {
          html = html.replace('</body>', () => `${overlays}\n</body>`);
        }
        if (file === 'join.html') {
          html = html.replace(/(<div class="announcement">[\s\S]*?<\/div>\s*<\/div>)\s*(<header class="ma-header">[\s\S]*?<\/header>)/, '$2\n$1');
        }
      }
      fs.writeFileSync(destination, html);
    } else {
      fs.copyFileSync(source, destination);
    }
    copied++;
  }
}
const assets = path.join(cwd, 'assets');
if (fs.existsSync(assets) && fs.statSync(assets).isDirectory()) {
  fs.cpSync(assets, path.join(out, 'assets'), { recursive: true, force: true });
  copied++;
}
const members = JSON.parse(fs.readFileSync(path.join(cwd, 'src/data/people.json'), 'utf8'));
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const directory = members.map((member, index) => {
  const name = escapeHtml(member.name);
  const initials = escapeHtml(member.name.split(/\s+/).slice(0, 2).map(part => part[0]).join(''));
  const profile = member.profile && escapeHtml(member.profile);
  const details = (member.slug ? [member.role] : [member.role, member.background, member.interests, member.bio])
    .filter(Boolean).map(value => `<p>${escapeHtml(value)}</p>`).join('');
  const photograph = member.photo
    ? `<img src="${escapeHtml(member.photo)}" alt="${name}" width="120" height="120" loading="lazy">`
    : '';
  return `<article class="member" data-ink="${index % 5}">
    <a class="portfolio-card" href="/people/${encodeURIComponent(member.slug)}/" aria-label="View portfolio for ${name}">
      <div class="member-print" aria-hidden="true">${photograph || `<span>${initials}</span>`}</div>
      <h3>${name}</h3>
      <span class="portfolio-card-action">View portfolio</span>
    </a>
    ${details}
    ${profile ? `<a class="linkedin" href="${profile}" aria-label="${name} on LinkedIn" target="_blank" rel="noopener noreferrer">LinkedIn <svg style="display:inline-block;vertical-align:-.15em;flex:none" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor"/><path fill="#fff" d="M6 10h2.5v8H6zm1.25-4a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM11 10h2.4v1a2.7 2.7 0 0 1 2.4-1.2c2.2 0 3.2 1.3 3.2 3.5V18h-2.5v-4.3c0-1.1-.4-1.7-1.4-1.7s-1.6.7-1.6 1.8V18H11z"/></svg></a>` : ''}
  </article>`;
}).join('\n');
const people = path.join(out, 'people.html');
fs.writeFileSync(people, fs.readFileSync(people, 'utf8').replace('<!-- MEMBER DIRECTORY -->', () => directory));

// Old links to explore.html now reach the new Astro-generated Explore.
fs.writeFileSync(path.join(out, 'explore.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/explore/"><link rel="canonical" href="/explore/"><meta name="robots" content="noindex"><title>Explore — Mind Assembly</title></head><body><p><a href="/explore/">Continue to the new Explore library</a></p></body></html>`);
const redirects = path.join(out, '_redirects');
const existing = fs.existsSync(redirects) ? fs.readFileSync(redirects, 'utf8') : '';
if (!existing.includes('/explore.html')) {
  fs.writeFileSync(redirects, existing.replace(/\s*$/, '\n') + '/explore.html /explore/ 301\n');
}
console.log(`Legacy pages imported (${copied} source entries); Dialogue masthead, fonts & overlays injected.`);

// Generate homepage counts and latest dated Library entry from repository content.
const articleFiles = fs.readdirSync(path.join(cwd, 'src/content/articles')).filter(name => name.endsWith('.md'));
const interactiveStudios = [
  ...fs.readFileSync(path.join(cwd, 'src/pages/studios.astro'), 'utf8').matchAll(/<section\b[^>]*\bid="([\w-]+-studio)"/g),
  ...fs.readFileSync(path.join(cwd, 'src/components/EverydayStudios.astro'), 'utf8').matchAll(/<article\b[^>]*\bid="([\w-]+-demo)"/g)
];
const libraryEntries = articleFiles.map(name => {
  const source = fs.readFileSync(path.join(cwd, 'src/content/articles', name), 'utf8');
  const front = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fields = Object.fromEntries((front?.[1] || '').split(/\r?\n/).flatMap(line => {
    const match = /^(title|section|published|updated):\s*(.+)$/.exec(line);
    if (!match) return [];
    return [[match[1], match[2].replace(/^(['"])(.*)\1$/, '$2')]];
  }));
  return { id: name.slice(0, -3), ...fields };
});
const dated = libraryEntries.filter(a => a.section === 'library' && (a.published || a.updated))
  .map(a => ({ ...a, date: new Date(a.published || a.updated) }))
  .filter(a => Number.isFinite(a.date.valueOf())).sort((a, b) => b.date - a.date);
const latest = dated[0];
const latestMarkup = latest
  ? `<small><strong>Latest Library article</strong> · <time datetime="${latest.date.toISOString().slice(0, 10)}">${latest.date.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}</time> · <a href="/library/${encodeURIComponent(latest.id)}/">${escapeHtml(latest.title)}</a></small><br />`
  : '';
const home = path.join(out, 'index.html');
const indexMetrics = [
  { count: concepts.length, label: 'Concepts', href: '/knowledge/' },
  { count: libraryEntries.length, label: 'Library entries', href: '/explore/' },
  { count: interactiveStudios.length, label: 'Interactive studios', href: '/studios/' },
  { count: members.length, label: 'Members', href: '/people.html' }
].map(({count,label,href}) => `<a class="stat" href="${href}"><b>${count}</b><span>${label}</span></a>`).join('');
const featuredConcepts = [
  ['confirmation-bias', 'Cognitive', 'Confirmation bias'],
  ['bibb-latane-and-john-darley-bystander-effect', 'Social', 'Bystander effect'],
  ['neuroplasticity', 'Biopsychology', 'Neuroplasticity']
].map(([id, area, title]) => ({ c: concepts.find(c => c.id === id), area, title })).filter(x => x.c);
const previews = featuredConcepts.map(({c,area,title}) => `<article class="card" data-home-concept="${area}">
  <span class="card-tag">${area}</span>
  <h3>${escapeHtml(title)}</h3>
  <p>${escapeHtml(c.explanation)}</p>
  <div class="cue-box" id="cue-${c.id}"><strong>Example:</strong> ${escapeHtml(c.example)}<br>${escapeHtml(c.caution)}</div>
  <div class="card-foot">
    <button type="button" class="cue-btn" data-cue aria-controls="cue-${c.id}" aria-expanded="false" hidden>Show cue</button>
    <a class="mini-link" href="/knowledge/#${encodeURIComponent(c.id)}">Read card →</a>
  </div>
</article>`).join('\n');
fs.writeFileSync(home, fs.readFileSync(home, 'utf8')
  .replaceAll('<!-- HOME_STUDIO_COUNT -->', String(interactiveStudios.length))
  .replaceAll('<!-- HOME_CONCEPT_COUNT -->', String(concepts.length))
  .replaceAll('<!-- HOME_CATEGORY_COUNT -->', String(categories.length))
  .replace('<!-- HOME_COUNTS -->', indexMetrics)
  .replace('<!-- HOME_CONCEPT_CARDS -->', previews)
  .replace('<!-- HOME_LATEST -->', latestMarkup));
