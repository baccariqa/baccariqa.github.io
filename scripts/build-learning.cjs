const fs = require('node:fs/promises');
const path = require('node:path');
const { learningItems, courseTitle, coursesByYear } = require('./learning.cjs');

const root = path.resolve(__dirname, '..');
const languages = [
  { key: 'pt', locale: 'pt-BR', page: 'index.html', credential: 'Ver certificado', syllabus: 'Ver conteúdo', issued: 'Emissão', expires: 'Válido até', years: 'Ir para o ano de emissão', undated: 'Sem data de emissão' },
  { key: 'en', locale: 'en', page: 'en/index.html', credential: 'View certificate', syllabus: 'Course details', issued: 'Issued', expires: 'Valid through', years: 'Jump to issue year', undated: 'No issue date' },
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

function issuerMark(logo) {
  if (!logo) return '';
  const image = (url, variant = '') => `<img class="issuer-logo${variant}" src="${escape(url)}" alt="" width="44" height="44" loading="lazy" decoding="async">`;
  if (typeof logo === 'string') return image(logo);
  return `<span class="issuer-marks">${image(logo.light, ' issuer-light')}${image(logo.dark, ' issuer-dark')}</span>`;
}

function list(items, lang, logos) {
  const entries = items.map(item => {
    const name = courseTitle(item, lang.key);
    const metadata = [item.issuer];
    if (item.issued) metadata.push(lang.issued + ' ' + dateLabel(item.issued, lang.locale));
    if (item.expires) metadata.push(lang.expires + ' ' + dateLabel(item.expires, lang.locale));
    const meta = metadata.filter(Boolean).map(escape).join(' · ');
    const logo = item.issuer && Object.hasOwn(logos, item.issuer) ? logos[item.issuer] : null;
    const mark = issuerMark(logo);
    const descriptionLang = item.description?.[lang.key] ? lang.key : Object.keys(item.description || {})[0];
    const description = descriptionLang ? `<p class="course-description"${descriptionLang === lang.key ? '' : ' lang="' + descriptionLang + '"'}>${escape(item.description[descriptionLang])}</p>` : '';
    const link = (href, label, className) => `<a class="${className}" href="${escape(href)}" target="_blank" rel="noopener noreferrer">${label}<span class="visually-hidden"> — ${escape(name)}</span></a>`;
    const links = [];
    if (item.url) links.push(link(item.url, lang.credential, 'credential-link'));
    if (item.syllabus && item.syllabus !== item.url) links.push(link(item.syllabus, lang.syllabus, 'syllabus-link'));
    return `      <li class="course-row${logo ? ' with-logo' : ''}">${mark}<div><h5 class="course-title">${escape(name)}</h5>${meta ? '<span class="course-meta">' + meta + '</span>' : ''}</div>${description}${links.length ? '<div class="course-links">' + links.join(' ') + '</div>' : ''}</li>`;
  });
  return '<ul class="learning-list">\n' + entries.join('\n') + '\n    </ul>';
}

function render(items, lang, logos) {
  const groups = [...coursesByYear(items, lang.key)].map(([year, courses]) => ({
    id: 'courses-' + (year || 'undated'), heading: year || lang.undated, courses,
  }));
  const jumpLinks = groups.length > 1 ? `<nav class="course-years" aria-label="${lang.years}">${groups.map(group => `<a href="#${group.id}">${group.heading}</a>`).join('')}</nav>` : '';
  const sections = groups.map(group => `<section class="course-year" aria-labelledby="${group.id}">
      <h4 id="${group.id}" tabindex="-1">${group.heading}</h4>
      ${list(group.courses, lang, logos)}
    </section>`).join('\n    ');
  return `\n      ${jumpLinks}\n      ${sections}\n      `;
}

function curriculum({ semesters, subjects }, lang) {
  return semesters.map((names, index) => {
    const number = index + 1;
    const heading = lang === 'pt' ? number + 'º semestre' : 'Semester ' + number;
    const noun = lang === 'pt' ? 'disciplina' : 'subject';
    const count = names.length + ' ' + noun + (names.length === 1 ? '' : 's');
    const rows = names.map(name => {
      const subject = subjects[name];
      const title = lang === 'pt' ? name : subject?.en;
      const description = subject?.description?.[lang];
      if (!title || !description) throw new Error('Disciplina sem tradução ou descrição: ' + name);
      return '          <li><strong>' + escape(title) + '</strong><span>' + escape(description) + '</span></li>';
    });
    return `        <details class="curriculum-semester" name="degree-semesters">
          <summary><h5><span>${heading}</span> <small>${count}</small><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></h5></summary>
          <ul class="curriculum-subjects">
${rows.join('\n')}
          </ul>
        </details>`;
  }).join('\n');
}

function replaceSection(html, name, content, page) {
  const start = '<!-- ' + name + ':start -->';
  const end = '<!-- ' + name + ':end -->';
  const from = html.indexOf(start);
  const to = html.indexOf(end);
  if (from < 0 || to < from || from !== html.lastIndexOf(start) || to !== html.lastIndexOf(end)) {
    throw new Error('Marcadores inválidos para ' + name + ' em ' + page);
  }
  return html.slice(0, from + start.length) + content + html.slice(to);
}

async function build() {
  const readData = async name => JSON.parse(await fs.readFile(path.join(root, 'data', name), 'utf8'));
  const [data, logos, degree] = await Promise.all([
    readData('linkedin-learning.json'), readData('learning-issuers.json'), readData('degree-curriculum.json'),
  ]);
  if (!logos || typeof logos !== 'object' || Array.isArray(logos)) throw new Error('Mapa de instituições inválido.');
  for (const logo of Object.values(logos)) {
    const files = typeof logo === 'string' ? [logo] : [logo?.light, logo?.dark];
    for (const file of files) {
      if (typeof file !== 'string' || !/^\/assets\/issuers\/[a-z\d_-]+\.(?:webp|jpe?g|png|svg)$/i.test(file)) throw new Error('Caminho de logo inválido.');
      await fs.access(path.join(root, 'public', file));
    }
  }
  const items = learningItems(data.items);
  const pages = await Promise.all(languages.map(async lang => {
    const filename = path.join(root, 'public', lang.page);
    const html = await fs.readFile(filename, 'utf8');
    const withCourses = replaceSection(html, 'learning', render(items, lang, logos), lang.page);
    return { filename, html: replaceSection(withCourses, 'curriculum', '\n' + curriculum(degree, lang.key) + '\n        ', lang.page) };
  }));
  for (const page of pages) await fs.writeFile(page.filename, page.html);
}

if (require.main === module) build().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { render, languages, curriculum };
