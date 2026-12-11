const form = document.querySelector('#ear-consent');
const status = document.querySelector('#ear-status');

async function setup() {
  const endpoint = '/api/ear-requests';
  const config = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
  if (!config.ok) throw new Error('Unavailable');
  const { siteKey } = await config.json();
  if (!siteKey) throw new Error('Unavailable');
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
  status.textContent = 'Loading spam verification…';
  const verificationTimer = setTimeout(() => {
    if (!token && !sending) status.textContent = 'Spam verification is taking longer than expected. Please refresh if it does not finish.';
  }, 15000);
  const widget = window.turnstile.render('#ear-turnstile', {
    sitekey: siteKey,
    size: 'flexible',
    appearance: 'always',
    action: 'ear_request',
    callback: value => { clearTimeout(verificationTimer); setToken(value); status.textContent = ''; },
    'expired-callback': () => setToken(),
    'error-callback': () => {
      setToken();
      status.textContent = 'The spam check could not load. Please refresh and try again.';
    },
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!token || sending) return;
    sending = true;
    button.disabled = true;
    status.textContent = 'Sending your request…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), token, id }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (!response.ok || result.saved !== true || result.receipt !== id) {
        status.textContent = result.error || 'Your request could not be saved. Please try again.';
        return;
      }
      const receipt = id;
      form.reset();
      id = crypto.randomUUID();
      status.textContent = `Request received. Reference: ${receipt}. Look for a reply at the email address you entered.`;
    } catch {
      status.textContent = 'We could not confirm your request was saved. Please try again.';
    } finally {
      sending = false;
      setToken();
      window.turnstile.reset(widget);
    }
  });
}
setup().catch(() => { status.textContent = 'The request form is temporarily unavailable. Please try again later.'; });
