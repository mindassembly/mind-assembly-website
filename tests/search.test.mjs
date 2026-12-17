import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

function loadDialogueEngine() {
  const code = fs.readFileSync(path.resolve('public/scripts/dialogue-engine.js'), 'utf8');
  const noop = () => {};
  const sandbox = {
    window: {
      location: { href: 'https://mindassembly.in/' },
      localStorage: { getItem: () => null, setItem: noop },
      addEventListener: noop
    },
    document: {
      documentElement: { dataset: {} },
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: noop
    },
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async () => ({ ok: true, json: async () => ({ items: [] }) }),
    console,
    setTimeout,
    URL
  };
  vm.runInNewContext(code, sandbox, { filename: 'dialogue-engine.js' });
  return sandbox.window.MindAssemblyDialogue;
}

const sampleItems = [
  { title: 'Ear Listening Space', url: '/ear/', type: 'Space', category: 'Support', excerpt: 'A quiet peer listening room.' },
  { title: 'Learning & Memory Foundations', url: '/library/learning-memory/', type: 'Reading', category: 'Cognitive', excerpt: 'How memory consolidates.' },
  { title: 'Attachment Theory Overview', url: '/library/attachment-theory/', type: 'Reading', category: 'Developmental', excerpt: 'Patterns of attachment in childhood.' },
  { title: 'Research Integrity & P-Hacking', url: '/research/p-hacking/', type: 'Research', category: 'Methods', excerpt: 'Why p-hacking inflates false positives.' },
  { title: 'Interactive Studios — Stroop, Correlation & Power', url: '/studios/', type: 'Studio', category: 'Interactive', excerpt: 'Run a Stroop colour-word timing task.' },
  { title: 'Milgram Obedience Studies', url: '/library/milgram-obedience/', type: 'Reading', category: 'Social', excerpt: 'Context and ethical reflections on Milgram.' },
  { title: 'Early Years Development', url: '/library/early-years/', type: 'Reading', category: 'Developmental', excerpt: 'Developmental notes.' },
  { title: 'Research Hearing & Perception', url: '/library/hearing/', type: 'Reading', category: 'Cognitive', excerpt: 'How the ear processes sound waves.' }
];

function rank(engine, query) {
  return sampleItems
    .map(item => ({
      item,
      score: engine.fuzzyScore(query, {
        title: item.title,
        category: item.category,
        type: item.type,
        url: item.url,
        text: `${item.excerpt || ''}`
      })
    }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

test('fuzzyScore ranks exact, typo, hyphenated, and destination queries accurately', () => {
  const engine = loadDialogueEngine();

  assert.equal(rank(engine, 'ear')[0]?.item.url, '/ear/', '"ear" should rank /ear/ first');
  assert.equal(rank(engine, 'stroop')[0]?.item.url, '/studios/', '"stroop" should rank /studios/ first');
  assert.equal(rank(engine, 'memory')[0]?.item.url, '/library/learning-memory/', '"memory" should match memory reading first');
  assert.equal(rank(engine, 'memry')[0]?.item.url, '/library/learning-memory/', '"memry" typo should match memory reading');
  assert.equal(rank(engine, 'attachement')[0]?.item.url, '/library/attachment-theory/', '"attachement" typo should match attachment reading');
  assert.equal(rank(engine, 'p hacking')[0]?.item.url, '/research/p-hacking/', '"p hacking" should match p-hacking research');
  assert.equal(rank(engine, 'milgram')[0]?.item.url, '/library/milgram-obedience/', '"milgram" should match Milgram reading');
  assert.equal(rank(engine, 'zzzz').length, 0, '"zzzz" should return zero matches');
});

test('fuzzyScore matches short tokens only at word starts', () => {
  const engine = loadDialogueEngine();
  const shortScore = engine.fuzzyScore('pe', { title: 'Approach & Coping', category: 'Clinical', text: 'openness to experience' });
  assert.equal(shortScore, 0, 'short token "pe" must not match inside "experience" or "openness"');
  const startScore = engine.fuzzyScore('pe', { title: 'Perception Basics', category: 'Cognitive', text: '' });
  assert.ok(startScore > 0, 'short token "pe" should match word start "Perception"');
});
