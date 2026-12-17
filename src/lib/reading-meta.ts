export const DOMAIN_COLORS: Record<string, string> = {
  'Clinical psychology': '#1E5C52',
  'Cognitive psychology': '#A36A15',
  'Neuropsychology': '#8E3557',
  'Developmental psychology': '#523B8A',
  'Social psychology': '#254E7A',
  'Research methods': '#1F6346',
  'Psychopharmacology': '#9B3333',
  'Emerging phenomena': '#B84327'
};

export function countWords(markdownBody: string): number {
  const cleaned = String(markdownBody || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|=-]+/g, ' ');
  const matches = cleaned.match(/\b[\p{L}\p{N}'-]+\b/gu);
  return matches ? matches.length : 0;
}

export function estimateReadingMinutes(markdownBody: string, wpm = 220): number {
  const words = countWords(markdownBody);
  return Math.max(1, Math.round(words / wpm));
}

export function formatHonestProvenance(data: {
  author?: string;
  reviewer?: string;
  published?: Date;
  updated?: Date;
}): string[] {
  const items: string[] = [];
  if (data.author) items.push(`By ${data.author}`);
  else items.push('Mind Assembly collective draft');
  if (data.reviewer) items.push(`Reviewed by ${data.reviewer}`);
  if (data.published) items.push(`Published ${data.published.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}`);
  if (data.updated) items.push(`Updated ${data.updated.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}`);
  return items;
}
