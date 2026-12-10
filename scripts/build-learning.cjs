const fs = require('node:fs/promises');
const path = require('node:path');
const { learningItems } = require('./build-resumes.cjs');

const root = path.resolve(__dirname, '..');
const start = '<!-- learning:start -->';
const end = '<!-- learning:end -->';
const languages = [
  { key: 'pt', locale: 'pt-BR', page: 'index.html', title: 'Cursos e certificações', profile: 'Ver no LinkedIn', credential: 'Ver certificado', expires: 'Válido até', more: n => 'Ver mais ' + n },
  { key: 'en', locale: 'en', page: 'en/index.html', title: 'Courses and certifications', profile: 'View on LinkedIn', credential: 'View certificate', expires: 'Valid through', more: n => 'Show ' + n + ' more' },
];

function escape(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function dateLabel(value, locale) {
  if (!value) return '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
  const date = new Date(value + '-01T00:00:00Z');
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date);
}

function list(items, lang) {
  const entries = items.map(item => {
    const name = item.title[lang.key] || item.title.pt || item.title.en;
    const description = [item.issuer, dateLabel(item.issued, lang.locale)];
    if (item.expires) description.push(lang.expires + ' ' + dateLabel(item.expires, lang.locale));
    const meta = description.filter(Boolean).map(escape).join(' · ');
    const link = item.url ? `<a class="credential-link" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${lang.credential}<span class="visually-hidden"> — ${escape(name)}</span></a>` : '';
    return `      <li><span class="course-title">${escape(name)}</span><span class="course-meta">${meta}</span>${link}</li>`;
  });
  return '<ul class="learning-list">\n' + entries.join('\n') + '\n    </ul>';
}

function render(items, lang) {
  const first = items.slice(0, 4);
  const rest = items.slice(first.length);
  const overflow = rest.length ? `
    <details class="learning-more">
      <summary>${lang.more(rest.length)}</summary>
      ${list(rest, lang)}
    </details>` : '';
  return `
  <section id="courses" data-page="courses" class="wrap learning" aria-labelledby="courses-title">
    <div class="section-top">
      <h2 id="courses-title">${lang.title}</h2>
      <a class="section-link" href="https://www.linkedin.com/in/baccari/details/certifications/">${lang.profile}</a>
    </div>
    ${list(first, lang)}${overflow}
  </section>
`;
}

async function build() {
  const data = JSON.parse(await fs.readFile(path.join(root, 'data/linkedin-learning.json'), 'utf8'));
  const items = learningItems(data.items).map((item, index) => {
    const { issuer, issued, expires } = data.items[index];
    return { ...item, issuer, issued, expires };
  });
  const pages = await Promise.all(languages.map(async lang => {
    const filename = path.join(root, 'public', lang.page);
    const html = await fs.readFile(filename, 'utf8');
    const from = html.indexOf(start);
    const to = html.indexOf(end);
    if (from < 0 || to < from || from !== html.lastIndexOf(start) || to !== html.lastIndexOf(end)) {
      throw new Error('Marcadores da seção de cursos inválidos em ' + lang.page);
    }
    return { filename, html: html.slice(0, from + start.length) + render(items, lang) + html.slice(to) };
  }));
  for (const page of pages) await fs.writeFile(page.filename, page.html);
}

build().catch(error => { console.error(error.message); process.exitCode = 1; });
