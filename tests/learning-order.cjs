const assert = require('node:assert/strict');
const test = require('node:test');
const { courseTitle, coursesByYear } = require('../scripts/learning.cjs');
const { render, languages } = require('../scripts/build-learning.cjs');

const course = (issued, pt, en) => ({ issued, title: { pt, en } });

test('issue dates sort before undated records and ties use the displayed title', () => {
  const input = [course('', 'Sem data', 'Undated'), course('2024', 'Ano', 'Year'), course('ago. de 2024', 'Zeta', 'Alpha'),
    course('August 2024', 'Alfa', 'Zeta'), course('07/2026', 'Mais recente', 'Newest')];
  for (const [lang, expected] of [
    ['pt', ['Mais recente', 'Alfa', 'Zeta', 'Ano', 'Sem data']],
    ['en', ['Newest', 'Alpha', 'Zeta', 'Year', 'Undated']],
  ]) {
    const groups = coursesByYear(input, lang);
    assert.deepEqual([...groups.keys()], [2026, 2024, null]);
    assert.deepEqual([...groups.values()].flat().map(item => courseTitle(item, lang)), expected);
  }
});

test('an issuer outside the logo map keeps its text and original course title', () => {
  const item = { title: { pt: 'Análise & testes' }, issuer: 'A & B' };
  const html = render([item], languages[1], {});
  assert.match(html, /class="course-meta">A &amp; B</);
  assert.match(html, /class="course-title">Análise &amp; testes</);
  assert.match(html, /id="courses-undated"[^>]*>No issue date</);
  assert.doesNotMatch(html, /<img|<details/);
});
