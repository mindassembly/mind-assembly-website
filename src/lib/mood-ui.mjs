import {calendar, comparisons, dayKey, dimensions, mean, prompts} from './mood.mjs';
import {guestRequest} from './mood-guest.mjs';

const params = new URLSearchParams(location.search);
const guest = params.get('guest') === '1' || (params.get('account') !== '1' && !params.has('signin'));

const byId = id => document.getElementById(id);
const list = selector => [...document.querySelectorAll(selector)];
const form = byId('entry-form');
const ratings = list('[data-rating]');
const notes = list('[data-note]');
const status = byId('mood-status');
const formMessage = byId('form-message');
const dateFormatter = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const shortFormatter = new Intl.DateTimeFormat(undefined, {month:'short', day:'numeric', timeZone:'UTC'});
const formatDate = (day, formatter = dateFormatter) => formatter.format(new Date(day + 'T00:00:00Z'));
let settings;
let entries = [];
let editDay = null;
let period = 7;
let busy = false;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}
async function request(method = 'GET', data, query = '') {
  if (guest) {
    let storage;
    try { storage = window.localStorage; } catch {
      throw Object.assign(new Error('This browser has blocked guest storage.'), {status:503});
    }
    return guestRequest(storage, method, data, query);
  }
  const response = await fetch('/api/mood' + query, {
    method, cache:'no-store', credentials:'same-origin',
    ...(data ? {headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)} : {}),
  });
  if (response.status === 204) return null;
  const payload = await response.json();
  if (!response.ok) {
    if (response.status === 401) {
      entries = [];
      settings = null;
      for (const id of ['history-list', 'mood-chart', 'mood-table', 'comparisons', 'averages', 'period-summary']) byId(id).replaceChildren();
      resetForm();
      byId('workspace').hidden = true;
      byId('opt-in').hidden = true;
      byId('signin').hidden = false;
    }
    throw Object.assign(new Error(payload.error || 'The tracker is unavailable.'), {status:response.status});
  }
  return payload;
}
async function action(task, destination = status) {
  if (busy) return;
  busy = true;
  try {
    await task();
  } catch (error) {
    const target = byId('workspace').hidden ? status : destination;
    target.textContent = error.status ? error.message : 'Could not reach the tracker. Please try again.';
  } finally {
    busy = false;
  }
}
function setRating(input, value) {
  input.dataset.answered = String(value !== null);
  input.setAttribute('aria-valuetext', value === null ? 'Unanswered' : value + ' out of 10');
  byId(input.id + '-value').textContent = value === null ? 'Unanswered' : value + ' / 10';
}
function resetForm() {
  form.reset();
  editDay = null;
  for (const input of ratings) {
    input.value = '5';
    setRating(input, null);
  }
  for (const id of ['sleep-section','context-section','notes-section']) byId(id).open = false;
  byId('cancel-edit').hidden = true;
  formMessage.textContent = 'Record all three ratings to save your check-in.';
}
function showView(view) {
  for (const button of list('[data-view]')) {
    const active = button.dataset.view === view;
    button.setAttribute('aria-pressed', String(active));
    byId(button.dataset.view).hidden = !active;
  }
  if (view === 'observatory') drawPatterns();
}
function drawCheckin() {
  const today = dayKey();
  const saved = entries.some(entry => entry.day === today);
  const weekly = settings.cadence === 'weekly';
  const weekday = (new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7;
  const monday = calendar(weekday + 1, today)[0];
  const weeklySaved = weekly && entries.some(entry => entry.day >= monday && entry.day <= today);
  byId('entry-title').textContent = editDay ? 'Edit check-in · ' + formatDate(editDay) : (weekly ? 'Weekly check-in' : 'Daily check-in');
  byId('entry-caption').textContent = editDay ? 'Update any part of this entry.'
    : settings.paused ? 'Tracking is paused. You can still view or edit previous entries.'
    : saved ? 'Your check-in for today is saved.'
    : weeklySaved ? 'You’ve already checked in this week. You can revisit that entry in History.'
    : 'Missing days are completely fine.';
  form.hidden = !editDay && (settings.paused || saved || weeklySaved);
  byId('edit-today').hidden = !saved || !!editDay;
}
function edit(entry) {
  resetForm();
  editDay = entry.day;
  for (const input of ratings) {
    input.value = entry[input.id];
    setRating(input, entry[input.id]);
  }
  for (const input of list('[name=weather]')) input.checked = input.value === (entry.emotion ?? '');
  for (const input of list('[name=factor]')) input.checked = entry.factors.includes(input.value);
  byId('hours').value = entry.hours ?? '';
  byId('quality').value = entry.quality ?? '';
  notes.forEach((input,index) => { input.value = entry.notes[index]; });
  byId('sleep-section').open = entry.hours !== null || entry.quality !== null;
  byId('context-section').open = entry.factors.length > 0;
  byId('notes-section').open = entry.notes.some(Boolean);
  byId('cancel-edit').hidden = false;
  drawCheckin();
  showView('checkin');
  byId('entry-title').tabIndex = -1;
  byId('entry-title').focus();
}
function drawHistory() {
  const history = byId('history-list');
  history.replaceChildren();
  if (!entries.length) history.append(element('p', 'Your saved check-ins will appear here.'));
  for (const entry of entries) {
    const row = element('article');
    row.className = 'mood-history-row';
    row.append(element('h3', formatDate(entry.day)));
    row.append(element('p', dimensions.map(([key, label]) => label + ' ' + entry[key] + '/10').join(' · ')));
    const editButton = element('button', 'View or edit');
    editButton.onclick = () => edit(entry);
    const remove = element('button', 'Delete entry');
    remove.onclick = () => {
      if (!confirm('Permanently delete the entry for ' + formatDate(entry.day) + '?')) return;
      void action(async () => {
        await request('DELETE', null, '?day=' + encodeURIComponent(entry.day));
        if (editDay === entry.day) resetForm();
        await load();
        byId('history').querySelector('h2').tabIndex = -1;
        byId('history').querySelector('h2').focus();
        status.textContent = 'Entry deleted.';
      });
    };
    row.append(editButton, remove);
    history.append(row);
  }
}

const series = [['#29475d','', '●'], ['#8f391d','8 5','■'], ['#4c6250','2 5','◆']];
function svgNode(tag, attributes, value) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, val] of Object.entries(attributes)) node.setAttribute(key, val);
  if (value !== undefined) node.textContent = value;
  return node;
}
function drawChart(days, seen) {
  const container = byId('mood-chart');
  container.replaceChildren();
  if (!seen.size) return;
  const svg = svgNode('svg', {viewBox:'0 0 720 230', preserveAspectRatio:'none', class:'mood-chart', 'aria-hidden':'true'});
  const x = index => 42 + index * 658 / (days.length - 1);
  const y = value => 212 - value * 19.5;
  for (const tick of [0,2,4,6,8,10]) {
    svg.append(svgNode('line', {x1:42,x2:700,y1:y(tick),y2:y(tick),stroke:'#d9d0c3','vector-effect':'non-scaling-stroke'}));
    svg.append(svgNode('text', {x:34,y:y(tick) + 5,'text-anchor':'end','font-size':18,fill:'#162638'}, tick));
  }
  const marks = [];
  dimensions.forEach(([key], index) => {
    const [color, dash] = series[index];
    let previous = null;
    days.forEach((day, position) => {
      const entry = seen.get(day);
      if (!entry) { previous = null; return; }
      const px = x(position);
      const py = y(entry[key]);
      if (previous) svg.append(svgNode('line', {x1:previous[0],y1:previous[1],x2:px,y2:py,stroke:color,'stroke-width':2,'stroke-dasharray':dash,'vector-effect':'non-scaling-stroke'}));
      previous = [px, py];
      const marker = [
        ['circle', {cx:px,cy:py,r:4}],
        ['rect', {x:px-5,y:py-5,width:10,height:10}],
        ['polygon', {points:[px+','+(py-7),(px+7)+','+py,px+','+(py+7),(px-7)+','+py].join(' ')}],
      ][index];
      marks.push(svgNode(marker[0], {...marker[1],fill:color}));
    });
  });
  // Larger marker outlines keep overlapping ratings visible.
  for (const mark of marks.sort((a,b) => ['polygon','rect','circle'].indexOf(a.tagName) - ['polygon','rect','circle'].indexOf(b.tagName))) svg.append(mark);
  const axis = element('div');
  axis.className = 'mood-chart-axis';
  for (const index of [0, Math.floor((days.length - 1) / 2), days.length - 1]) axis.append(element('span', formatDate(days[index], shortFormatter)));
  const legend = element('div');
  legend.className = 'mood-chart-legend';
  dimensions.forEach(([, label], index) => {
    const item = element('span');
    const symbol = element('b', series[index][2]);
    symbol.style.color = series[index][0];
    symbol.setAttribute('aria-hidden', 'true');
    item.append(symbol, label);
    legend.append(item);
  });
  container.append(svg, axis, legend);
}
function drawTable(days, seen) {
  const table = element('table');
  const header = table.createTHead().insertRow();
  for (const label of ['Date', ...dimensions.map(([, label]) => label)]) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = table.createTBody();
  for (const day of days) {
    const row = body.insertRow();
    row.insertCell().textContent = formatDate(day, shortFormatter);
    const entry = seen.get(day);
    if (!entry) {
      const empty = row.insertCell();
      empty.colSpan = 3;
      empty.textContent = 'No entry';
    } else {
      dimensions.forEach(([key]) => { row.insertCell().textContent = entry[key]; });
    }
  }
  byId('mood-table').replaceChildren(table);
}
function drawPatterns() {
  const days = calendar(period);
  const windowEntries = entries.filter(entry => days.includes(entry.day));
  const seen = new Map(windowEntries.map(entry => [entry.day, entry]));
  byId('period-summary').textContent = (period === 30 ? 'Rolling 30 days · ' : '') + formatDate(days[0]) + ' to ' + formatDate(days.at(-1)) +
    ' · ' + seen.size + ' of ' + period + ' days recorded.' + (seen.size ? '' : ' Check-ins will appear here after you save them.');
  const averages = byId('averages');
  averages.replaceChildren();
  for (const [key, label] of dimensions) {
    const group = element('div');
    const average = mean(windowEntries.map(entry => entry[key]));
    group.append(element('dt', 'Average ' + label), element('dd', average === null ? '—' : average.toFixed(1)));
    averages.append(group);
  }
  drawChart(days, seen);
  drawTable(days, seen);
  const comparisonsPanel = byId('comparisons');
  comparisonsPanel.replaceChildren();
  const results = comparisons(windowEntries);
  if (!results.length) comparisonsPanel.append(element('p', 'There are too few entries in one or both groups to show a comparison for this period.'));
  for (const result of results) {
    comparisonsPanel.append(element('h4', result.title));
    const difference = Number(result.firstMean) - Number(result.secondMean);
    const summary = difference === 0 ? 'The group averages were the same to one decimal place.' :
      'The recorded average was ' + Math.abs(difference).toFixed(1) + ' points ' + (difference > 0 ? 'higher' : 'lower') + ' in the first group.';
    comparisonsPanel.append(element('p', 'In your recorded entries, the averages were ' +
      result.firstMean + ' (' + result.firstLabel + ', ' + result.firstCount + ' days) and ' +
      result.secondMean + ' (' + result.secondLabel + ', ' + result.secondCount + ' days). ' + summary));
  }
}
async function load() {
  ({settings, entries} = await request());
  byId('signin').hidden = true;
  byId('opt-in').hidden = guest || !!settings;
  byId('guest-notice').hidden = !guest;
  byId('workspace-signout').hidden = guest;
  byId('open-guest').hidden = guest;
  byId('leave-guest').hidden = !guest;
  byId('workspace').hidden = !settings;
  status.textContent = '';
  if (settings) {
    byId('cadence').value = settings.cadence;
    byId('pause').textContent = settings.paused ? 'Resume tracking' : 'Pause tracking';
    drawCheckin();
    drawHistory();
    if (!byId('observatory').hidden) drawPatterns();
  }
}

for (const input of ratings) input.addEventListener('input', () => setRating(input, Number(input.value)));
for (const button of list('[data-midpoint]')) button.addEventListener('click', () => {
  const input = byId(button.dataset.midpoint);
  input.value = '5';
  setRating(input, 5);
});
for (const button of list('[data-view]')) button.onclick = () => showView(button.dataset.view);
for (const button of list('[data-period]')) button.onclick = () => {
  period = Number(button.dataset.period);
  for (const option of list('[data-period]')) option.setAttribute('aria-pressed', String(option === button));
  drawPatterns();
};
byId('skip-sleep').onclick = () => {
  byId('hours').value = '';
  byId('quality').value = '';
  byId('sleep-section').open = false;
  byId('sleep-section').querySelector('summary').focus();
};
byId('edit-today').onclick = () => {
  const entry = entries.find(item => item.day === dayKey());
  if (entry) edit(entry);
};
byId('cancel-edit').onclick = () => { resetForm(); drawCheckin(); };
for (const button of list('[data-signout]')) button.onclick = () => action(async () => {
  await request('POST', null, '/logout');
  window.location.replace('/mood/');
});
byId('start').onclick = () => action(async () => { await request('POST', {optIn:true}); await load(); });
for (const id of ['pause','cadence']) {
  byId(id).addEventListener(id === 'pause' ? 'click' : 'change', () => {
    void action(async () => {
      await request('PATCH', {paused:id === 'pause' ? !settings.paused : !!settings.paused, cadence:byId('cadence').value});
      await load();
      status.textContent = settings.paused ? 'Tracking is paused.' : 'Tracking settings saved.';
    });
  });
}
function downloadHistory(text, type, suffix) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const link = element('a');
  link.href = url;
  link.download = 'mind-assembly-mood-' + dayKey() + suffix;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId('export').onclick = () => action(async () => {
  downloadHistory(JSON.stringify(await request(), null, 2), 'application/json', '.json');
});
const printReport = byId('mood-print-report');
byId('export-pdf').onclick = () => action(async () => {
  const tracker = await request();
  printReport.replaceChildren(element('h1', 'Mood & Reflection history'));
  const ordered = [...tracker.entries].sort((a, b) => b.day.localeCompare(a.day));
  if (!ordered.length) printReport.append(element('p', 'You have no saved entries yet.'));
  for (const entry of ordered) {
    const section = element('section');
    section.append(
      element('h2', dateFormatter.format(new Date(entry.day + 'T00:00:00Z'))),
      element('p', 'Mood: ' + entry.mood + '/10 · Energy: ' + entry.energy + '/10 · Inner load: ' + entry.load + '/10'),
    );
    if (entry.emotion) section.append(element('p', 'Emotion: ' + entry.emotion));
    if (entry.hours != null) section.append(element('p', 'Sleep: ' + entry.hours + ' hours'));
    if (entry.quality != null) section.append(element('p', 'Sleep quality: ' + entry.quality + '/5'));
    if (entry.factors.length) section.append(element('p', 'Context: ' + entry.factors.join(', ')));
    entry.notes.forEach((note, index) => {
      if (note) section.append(element('h3', prompts[index]), element('p', note));
    });
    printReport.append(section);
  }
  printReport.hidden = false;
  window.print();
});
window.addEventListener('afterprint', () => {
  printReport.hidden = true;
  printReport.replaceChildren();
});
const importFile = byId('import-mood-file');
byId('import-history').hidden = !guest;
byId('import-mood').onclick = () => { if (guest) importFile.click(); };
importFile.onchange = () => {
  const file = importFile.files[0];
  importFile.value = '';
  if (!guest || !file) return;
  const resultStatus = byId('import-mood-status');
  void action(async () => {
    if (file.size > 50 * 1024 * 1024) {
      resultStatus.textContent = 'This backup is too large to import.';
      return;
    }
    let backup;
    try { backup = JSON.parse(await file.text()); }
    catch {
      resultStatus.textContent = 'Choose a valid Mood & Reflection JSON backup.';
      return;
    }
    const {added, skipped} = await request('IMPORT', backup);
    await load();
    resultStatus.textContent = 'Entries added: ' + added + '. Existing dates kept: ' + skipped + '.';
  }, resultStatus);
};
byId('delete-account').onclick = () => {
  if (!confirm('Permanently delete your tracker, settings and every entry? Download an export first if you want to keep a copy.')) return;
  void action(async () => {
    await request('DELETE', null, '?account=true');
    window.location.replace(guest ? '/mood/?deleted=true' : '/mood/?account=1&deleted=true');
  });
};
form.onsubmit = event => {
  event.preventDefault();
  if (ratings.some(input => input.dataset.answered !== 'true')) {
    formMessage.textContent = 'Please record Mood, Energy and Inner Load before saving.';
    ratings.find(input => input.dataset.answered !== 'true').focus();
    return;
  }
  void action(async () => {
    const day = editDay ?? dayKey();
    const hours = byId('hours').value;
    const quality = byId('quality').value;
    await request('PUT', {
      day, edit:!!editDay, ...Object.fromEntries(ratings.map(input => [input.id,Number(input.value)])),
      emotion:list('[name=weather]:checked')[0]?.value || null,
      hours:hours === '' ? null : Number(hours), quality:quality ? Number(quality) : null,
      factors:list('[name=factor]:checked').map(input => input.value),
      notes:notes.map(input => input.value),
    });
    resetForm();
    await load();
    status.textContent = 'Check-in saved.';
  }, formMessage);
};

resetForm();
async function initialise() {
  try {
    await load();
    if (params.has('deleted') && guest) status.textContent = 'Entries were deleted from this browser.';
  } catch (error) {
    byId('signin').hidden = guest;
    byId('guest-notice').hidden = !guest;
    if (error.status === 401) {
      status.textContent = params.has('deleted') ? 'Your tracker and entries were deleted.'
        : params.has('signin') ? 'Sign-in could not be completed. Please try again.' : '';
    } else {
      status.textContent = error.status ? error.message : 'The tracker is currently unavailable.';
    }
  }
  if (params.has('signin') || params.has('deleted')) history.replaceState(null, '', guest ? '/mood/' : '/mood/?account=1');
}
void initialise();
window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });
