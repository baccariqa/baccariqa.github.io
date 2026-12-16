const assert = require('node:assert/strict');
const test = require('node:test');
const { courseTitle, coursesByYear, learningItems } = require('../scripts/learning.cjs');
const { render, languages, curriculum } = require('../scripts/build-learning.cjs');
const { resumeHtml } = require('../scripts/build-resumes.cjs');
const resumeData = require('../data/resume.json');

const course = (issued, pt, en) => ({ issued, title: { pt, en } });

test('degree subjects keep semester order, including repeated subjects, and escape bilingual copy', () => {
  const semesters = [['Lógica & prova'], ['Lógica & prova']];
  const subjects = { 'Lógica & prova': { en: 'Logic & proof', description: { pt: 'Se A < B', en: 'If A < B' } } };
  for (const [lang, title, description, headings] of [
    ['pt', 'Lógica &amp; prova', 'Se A &lt; B', ['1º semestre', '2º semestre']],
    ['en', 'Logic &amp; proof', 'If A &lt; B', ['Semester 1', 'Semester 2']],
  ]) {
    const html = curriculum({ semesters, subjects }, lang);
    assert.deepEqual(Array.from(html.matchAll(/<h5>\s*<span>(.*?)<\/span>/g), match => match[1]), headings);
    const panels = [...html.matchAll(/<details\b([^>]+)>([\s\S]*?)<\/details>/g)];
    assert.equal(panels.length, headings.length);
    const row = '<li><strong>' + title + '</strong><span>' + description + '</span></li>';
    for (const [, attributes, contents] of panels) {
      assert.match(attributes, /name="degree-semesters"/);
      assert.doesNotMatch(attributes, /\bopen\b/);
      assert.match(contents, /<summary>[\s\S]+?<\/summary>\s*<ul/);
      assert.ok(contents.includes(lang === 'pt' ? '<small>1 disciplina</small>' : '<small>1 subject</small>'));
      assert.ok(contents.includes(row));
    }
  }
  assert.throws(() => curriculum({ semesters, subjects: {} }, 'pt'), /Lógica & prova/);
  assert.throws(() => curriculum({ semesters, subjects: { 'Lógica & prova': { en: 'Logic', description: { pt: 'Descrição' } } } }, 'en'), /Lógica & prova/);
});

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

test('summaries use the requested language, escape text and preserve the language of a fallback', () => {
  const item = { kind: 'course', title: { pt: 'Teste' }, description: { pt: 'Código & revisão' },
    url: 'https://example.org/certificate', syllabus: 'https://example.org/course' };
  const entries = learningItems([item]);
  assert.match(render(entries, languages[1], {}), /class="course-description" lang="pt">Código &amp; revisão</);
  const html = render(entries, languages[0], {});
  assert.match(html, /class="course-description">Código &amp; revisão</);
  assert.match(html, /class="syllabus-link" href="https:\/\/example.org\/course"/);
  assert.match(html, /class="credential-link" href="https:\/\/example.org\/certificate"/);
  assert.doesNotMatch(render(learningItems([{ ...item, syllabus: item.url }]), languages[0], {}), /syllabus-link/);
  assert.throws(() => learningItems([{ ...item, syllabus: 'javascript:42' }]));
  assert.throws(() => learningItems([{ ...item, syllabus: 'http://example.org/course' }]));
  assert.throws(() => learningItems([{ ...item, description: {} }]));
});

test('résumé renders course issuer, issue year, original title and description in each language', () => {
  const items = learningItems([{
    kind: 'course', title: { pt: 'Teste & API', en: 'Teste & API' }, issuer: 'A & B',
    issued: '2024-10', url: 'https://example.org/cert',
    description: { pt: 'Automação <web>', en: 'Web <automation>' },
  }]);
  for (const [language, description] of [['pt', 'Automação &lt;web&gt;'], ['en', 'Web &lt;automation&gt;']]) {
    const html = resumeHtml({ ...resumeData, email: 'person@example.org' }, language, items, '');
    assert.match(html, /href="mailto:person@example.org">person@example.org/);
    assert.ok(html.includes('Teste &amp; API</a> | A &amp; B | 2024<br>' + description));
    assert.ok(html.includes(language === 'pt' ? 'Português | Inglês fluente' : 'Portuguese | Fluent English'));
    assert.doesNotMatch(html, /\.learning \{ break-inside: avoid/);
  }
  const minimal = learningItems([{ kind: 'course', title: { pt: 'Curso sem data' } }]);
  assert.ok(resumeHtml({ ...resumeData, email: 'person@example.org' }, 'pt', minimal, '').includes('<li>Curso sem data</li>'));
  assert.throws(() => resumeHtml({ ...resumeData, email: 'not-an-email' }, 'pt', items, ''), /E-mail inválido/);
});

test('English résumé translates course titles while retaining links to the original credentials', () => {
  const all = learningItems(require('../data/linkedin-learning.json').items);
  const course = all.find(item => item.title.pt === 'Testando API REST com MongoDB e RabbitMQ em Cypress');
  assert.ok(course);
  assert.equal(course.title.en, 'Testing REST APIs with Cypress, MongoDB and RabbitMQ');
  const html = resumeHtml(resumeData, 'en', [course], '');
  assert.ok(html.includes('>Testing REST APIs with Cypress, MongoDB and RabbitMQ</a>'));
  assert.ok(html.includes('href="' + course.url + '"'));
  assert.ok(html.includes('Course titles are translated; certificates may show the original Portuguese titles.'));
  assert.doesNotMatch(html, /Testando API REST com MongoDB/);
});
