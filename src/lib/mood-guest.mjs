import {calendar, validateEntry, validDay} from './mood.mjs';

const key = 'mind-assembly:mood:guest:v1';
const fail = (message, status = 400) => { throw Object.assign(new Error(message), {status}); };

export function guestRequest(storage, method, data, query) {
  try {
    const params = new URLSearchParams(query);
    if (method === 'DELETE' && params.get('account') === 'true') {
      storage.removeItem(key);
      return null;
    }
    const tracker = JSON.parse(storage.getItem(key)) ?? {
      settings: {paused:false, cadence:'daily'},
      entries: [],
    };
    const {settings, entries} = tracker;
    if (method === 'GET') return tracker;
    if (method === 'IMPORT') {
      if (!Array.isArray(data?.entries)) fail('Choose a Mood & Reflection JSON backup.');
      const incoming = data.entries.map(validateEntry);
      if (incoming.some(entry => !entry)) fail('The backup contains an invalid entry. Nothing was imported.');
      const byDay = new Map(entries.map(entry => [entry.day, entry]));
      let added = 0;
      for (const entry of incoming) {
        if (byDay.has(entry.day)) continue;
        byDay.set(entry.day, entry);
        added++;
      }
      tracker.entries = [...byDay.values()].sort((a, b) => b.day.localeCompare(a.day));
      storage.setItem(key, JSON.stringify(tracker));
      return { added, skipped: incoming.length - added };
    }
    if (method === 'PATCH') {
      if (typeof data?.paused !== 'boolean' || !['daily','weekly'].includes(data.cadence)) fail('Invalid tracking settings.');
      tracker.settings = {paused:data.paused, cadence:data.cadence};
    } else if (method === 'PUT') {
      const entry = validateEntry(data);
      if (!entry) fail('Check the required ratings and optional fields.');
      const existing = entries.findIndex(item => item.day === entry.day);
      if (data.edit) {
        if (existing < 0) fail('This entry could not be found.', 409);
        entries[existing] = entry;
      } else {
        if (settings.paused || existing >= 0) fail('This entry could not be saved. Check your history and tracking settings.', 409);
        const weekday = (new Date(entry.day + 'T00:00:00Z').getUTCDay() + 6) % 7;
        const monday = calendar(weekday + 1, entry.day)[0];
        const nextMonday = Date.parse(monday) + 7 * 86400000;
        if (settings.cadence === 'weekly' && entries.some(item => item.day >= monday && Date.parse(item.day) < nextMonday)) {
          fail('You already have an entry for that week.', 409);
        }
        entries.unshift(entry);
      }
    } else if (method === 'DELETE' && validDay(params.get('day'))) {
      tracker.entries = entries.filter(entry => entry.day !== params.get('day'));
    } else {
      fail('This option is unavailable in guest mode.');
    }
    storage.setItem(key, JSON.stringify(tracker));
    return {ok:true};
  } catch (error) {
    if (error.status) throw error;
    fail('Guest data could not be accessed or saved. Check that browser storage is available.', 503);
  }
}
