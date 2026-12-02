const endpoint = '/api/unanswered-questions';
const form = document.querySelector('#inbox-access');
const key = document.querySelector('#inbox-key');
const status = document.querySelector('#inbox-status');
const entries = document.querySelector('#inbox-entries');
const navigation = document.querySelector('#inbox-navigation');
const previous = document.querySelector('#inbox-previous');
const next = document.querySelector('#inbox-next');
const labels = { new: 'New', in_review: 'In review', followed_up: 'Followed up' };
const interests = { question: 'Question only', blog: 'Blog post', brief: 'Research brief' };
let token = '';
let page = 0;

async function send(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { ...options.headers, Authorization: 'Bearer ' + token },
    cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

function lock() {
  token = '';
  entries.replaceChildren();
  navigation.hidden = true;
  form.hidden = false;
  form.reset();
  key.focus();
}

function renderEntry(entry) {
  const row = document.createElement('article');
  const details = document.createElement('p');
  details.textContent = [entry.created_at + ' UTC', interests[entry.interest], entry.contributor_name, entry.reply_email].filter(Boolean).join(' · ');
  const question = document.createElement('p');
  question.textContent = entry.question;
  const label = document.createElement('label');
  label.textContent = 'Status ';
  const select = document.createElement('select');
  for (const [value, text] of Object.entries(labels)) select.add(new Option(text, value));
  let current = entry.status;
  select.value = current;
  label.append(select);
  select.addEventListener('change', async () => {
    select.disabled = true;
    try {
      await send(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: entry.id, status: select.value }),
      });
      current = select.value;
      if (token) status.textContent = 'Status saved.';
    } catch (error) {
      select.value = current;
      if (token) status.textContent = error.message;
    } finally {
      select.disabled = false;
    }
  });
  row.append(question, details, label);
  return row;
}

async function loadPage(target) {
  const activeToken = token;
  previous.disabled = next.disabled = true;
  status.textContent = 'Loading submissions…';
  try {
    const result = await send(endpoint + '?view=inbox&page=' + target);
    if (activeToken !== token) return;
    page = target;
    entries.replaceChildren(...result.entries.map(renderEntry));
    navigation.hidden = false;
    form.hidden = true;
    previous.disabled = page === 0;
    next.disabled = !result.hasMore;
    status.textContent = result.entries.length ? 'Page ' + (page + 1) : 'No submissions yet.';
  } catch (error) {
    if (activeToken !== token) return;
    lock();
    status.textContent = error.message;
  }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  token = key.value;
  key.value = '';
  await loadPage(0);
  button.disabled = false;
});
previous.addEventListener('click', () => loadPage(page - 1));
next.addEventListener('click', () => loadPage(page + 1));
document.querySelector('#inbox-lock').addEventListener('click', () => {
  lock();
  status.textContent = 'Inbox locked.';
});
