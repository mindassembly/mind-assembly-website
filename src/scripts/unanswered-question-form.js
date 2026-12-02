const form = document.querySelector('#question-submission');
const status = document.querySelector('#question-status');

async function setup() {
  const settings = await fetch('/unanswered-questions-config.json', { signal: AbortSignal.timeout(5000) });
  const { submissionEndpoint } = settings.ok ? await settings.json() : {};
  const endpoint = submissionEndpoint || '/api/unanswered-questions';
  const config = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
  if (!config.ok) return;
  const { siteKey } = await config.json();
  if (!siteKey) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  const button = form.querySelector('button');
  let token = '';
  let sending = false;
  let id = crypto.randomUUID();
  const setToken = (value = '') => {
    token = value;
    button.disabled = sending || !token;
  };
  form.hidden = false;
  const widget = window.turnstile.render('#question-turnstile', {
    sitekey: siteKey,
    size: 'flexible',
    action: 'unanswered_question',
    callback: setToken,
    'expired-callback': () => setToken(),
    'error-callback': () => {
      setToken();
      status.textContent = 'The spam check could not load. You can still use Google Forms or email.';
    },
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!token || sending) return;
    sending = true;
    button.disabled = true;
    status.textContent = 'Sending your question…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), token, id }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (!response.ok || result.saved !== true) {
        status.textContent = result.error || 'Your question could not be saved. Please try again.';
        return;
      }
      form.reset();
      id = crypto.randomUUID();
      status.textContent = 'Question received. Thank you.';
    } catch {
      status.textContent = 'We could not confirm the save. Please retry or use Google Forms or email.';
    } finally {
      sending = false;
      setToken();
      window.turnstile.reset(widget);
    }
  });
}
setup().catch(() => { form.hidden = true; });
