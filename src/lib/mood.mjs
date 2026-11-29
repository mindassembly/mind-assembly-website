export const dimensions = [
  ['mood', 'Mood', 'How pleasant or unpleasant has your emotional state felt?', 'Extremely unpleasant', 'Somewhere in between', 'Extremely pleasant'],
  ['energy', 'Energy', 'How mentally and physically energised have you felt?', 'Completely depleted', 'Moderate energy', 'Extremely energised'],
  ['load', 'Inner Load', 'How much mental or emotional weight are you currently carrying?', 'Very little', 'Moderate', 'Extremely heavy'],
];
export const weather = [['☀','Clear'],['☁','Cloudy'],['≋','Foggy'],['☂','Rainy'],['⚡','Stormy'],['◐','Mixed emotions'],['○','Hard to name']];
export const contextGroups = {
  'Academic and occupational': ['Academic pressure', 'Work pressure', 'Deadlines or workload'],
  'Social and interpersonal': ['Family stress', 'Relationship difficulties', 'Conflict', 'Social connection', 'Time alone'],
  'Cognitive and emotional': ['Overthinking', 'Uncertainty', 'Emotional overwhelm', 'No clear trigger', 'Difficult to identify a trigger'],
  'Physical and lifestyle': ['Physical discomfort or pain', 'Illness', 'Caffeine', 'Alcohol', 'Meals and nutrition', 'Physical activity', 'Time outdoors', 'Routine disruption', 'Something enjoyable'],
};
export const prompts = ['What stood out to you emotionally today?', 'What circumstances might have contributed to how you felt?', 'What do you need right now?'];
const validFactors = Object.values(contextGroups).flat();
export function dayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function validDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === day;
}
export function validateEntry(data) {
  if (!data || !validDay(data.day)) return null;
  const {day, mood, energy, load, emotion, hours, quality, factors, notes} = data;
  if (![mood, energy, load].every(value => Number.isInteger(value) && value >= 0 && value <= 10)) return null;
  if (emotion !== null && !weather.some(([, label]) => label === emotion)) return null;
  if (hours !== null && (!Number.isFinite(hours) || hours < 0 || hours > 24)) return null;
  if (quality !== null && (!Number.isInteger(quality) || quality < 1 || quality > 5)) return null;
  if (!Array.isArray(factors) || factors.length > validFactors.length || factors.some(value => !validFactors.includes(value))) return null;
  if (!Array.isArray(notes) || notes.length !== prompts.length || notes.some(value => typeof value !== 'string' || value.length > 5000)) return null;
  return {day, mood, energy, load, emotion, hours, quality, factors: [...new Set(factors)], notes};
}
export function calendar(days, today = dayKey()) {
  const end = Date.parse(today + 'T00:00:00Z');
  return Array.from({length: days}, (_, index) => new Date(end - (days - 1 - index) * 86400000).toISOString().slice(0, 10));
}
export const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
export function comparisons(entries) {
  const sleep = entries.filter(entry => entry.hours !== null);
  // Skip unreported context. A blank optional checklist does not establish absence.
  const contextual = entries.filter(entry => entry.factors.length);
  const groups = [['Mood and sleep', 'mood', sleep.filter(e => e.hours >= 7), sleep.filter(e => e.hours < 6), '7 hours or more', 'under 6 hours']];
  for (const factor of ['Academic pressure', 'Work pressure', 'Social connection', 'Time alone', 'Physical activity', 'Overthinking']) {
    const dimension = factor === 'Overthinking' ? 'load' : 'mood';
    groups.push([(dimension === 'load' ? 'Inner Load' : 'Mood') + ' and ' + factor.toLowerCase(), dimension,
      contextual.filter(e => e.factors.includes(factor)), contextual.filter(e => !e.factors.includes(factor)),
      'factor selected', 'other context selected']);
  }
  return groups.filter(([, , first, second]) => first.length >= 5 && second.length >= 5)
    .map(([title, dimension, first, second, firstLabel, secondLabel]) => ({
      title, firstLabel, secondLabel, firstCount: first.length, secondCount: second.length,
      firstMean: mean(first.map(e => e[dimension])).toFixed(1), secondMean: mean(second.map(e => e[dimension])).toFixed(1),
    }));
}
