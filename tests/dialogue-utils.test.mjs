import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { countWords, estimateReadingMinutes, formatHonestProvenance } from '../src/lib/reading-meta.ts';

test('countWords strips markdown syntax and computes realistic reading times', () => {
  const sample = '## Heading\n\nThis is a [linked](https://example.com) paragraph with **bold** text and `code` ignored.';
  const words = countWords(sample);
  assert.ok(words >= 9 && words <= 12, `unexpected word count: ${words}`);
  assert.equal(estimateReadingMinutes(sample, 220), 1);

  const longText = new Array(660).fill('psychology').join(' ');
  assert.equal(estimateReadingMinutes(longText, 220), 3);
});

test('formatHonestProvenance never fabricates missing authors or dates', () => {
  const empty = formatHonestProvenance({});
  assert.deepEqual(empty, ['Mind Assembly collective draft']);

  const withAuthor = formatHonestProvenance({
    author: 'A. Sharma',
    published: new Date('2026-01-15T00:00:00Z')
  });
  assert.equal(withAuthor[0], 'By A. Sharma');
  assert.match(withAuthor[1], /Published 15 Jan 2026/);
});

test('helpline URLs contain no tracking query parameters', () => {
  for (const rel of ['src/pages/ear.astro', 'src/pages/mood/index.astro']) {
    const content = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.equal(content.includes('oai_link_source'), false, `${rel} still contains tracking param`);
  }
});

test('_headers sets baseline site-wide headers and keeps strict /mood/ CSP', () => {
  const headers = fs.readFileSync(path.join(process.cwd(), 'public/_headers'), 'utf8');
  assert.match(headers, /X-Content-Type-Options:\s*nosniff/);
  assert.match(headers, /Permissions-Policy:/);
  assert.match(headers, /script-src 'self'/);
});
