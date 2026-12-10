'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium } = require('@playwright/test');

const root = path.resolve(__dirname, '..');
const labels = {
  pt: { lang: 'pt-BR', file: 'Bruno_Baccari_QA_PTBR.pdf', document: 'Currículo', summary: 'Resumo profissional',
    skills: 'Competências técnicas', experience: 'Experiência profissional', education: 'Formação acadêmica', learning: 'Cursos e certificações' },
  en: { lang: 'en', file: 'Bruno_Baccari_QA_EN.pdf', document: 'Résumé', summary: 'Professional Summary',
    skills: 'Technical Skills', experience: 'Professional Experience', education: 'Education', learning: 'Courses and Certifications' },
};

function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Texto inválido em ' + field);
  return value.trim();
}

function escapeHtml(value) {
  return text(value, 'conteúdo').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function webUrl(value) {
  const parsed = new URL(text(value, 'url'));
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('O currículo aceita apenas URLs HTTP(S) sem credenciais.');
  }
  return parsed.href;
}

function learningItems(imported) {
  if (!Array.isArray(imported) || imported.length === 0) throw new Error('O currículo exige uma lista não vazia de cursos ou certificações.');
  return imported.map(item => {
    if (!item || !['course', 'certification'].includes(item.kind)) throw new Error('Tipo de curso ou certificação inválido.');
    const title = {};
    for (const language of ['pt', 'en']) {
      if (item.title?.[language]) title[language] = text(item.title[language], 'title.' + language);
    }
    if (!Object.keys(title).length) throw new Error('Curso ou certificação sem título.');
    const record = { title };
    if (item.url) record.url = webUrl(item.url);
    return record;
  });
}

function resumeHtml(data, language, learning, font) {
  const copy = data[language];
  const sections = labels[language];
  const title = [data.name, copy.headline, sections.document].map(escapeHtml).join(' — ');
  const link = webUrl(data.linkedin);
  const linkLabel = link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const portfolio = escapeHtml(webUrl(data.portfolio[language]));
  const github = escapeHtml(webUrl(data.github));
  const portfolioLabel = language === 'pt' ? 'Portfólio' : 'Portfolio';
  const skills = copy.skills.map(skill => `<p><strong>${escapeHtml(skill.name)}:</strong> ${escapeHtml(skill.description)}</p>`).join('');
  const jobs = copy.experience.map(job => `<article>
    <h3>${escapeHtml(job.company)} | ${escapeHtml(job.role)}</h3>
    <p class="details">${escapeHtml(job.details)}</p>
    <ul>${job.description.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
  </article>`).join('');
  const courses = learning.map(item => {
    const name = escapeHtml(item.title[language] || item.title.pt || item.title.en);
    const linkedName = item.url ? `<a href="${escapeHtml(item.url)}">${name}</a>` : name;
    return `<li>${linkedName}</li>`;
  }).join('');
  const section = (heading, content) => `<section><h2>${heading}</h2>${content}</section>`;
  return `<!doctype html><html lang="${sections.lang}"><head><meta charset="utf-8">
    <title>${title}</title><meta name="author" content="${escapeHtml(data.name)}">
    <style>
      @font-face { font-family: Resume; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 400 700; }
      @page { size: A4; margin: 12mm 15mm; }
      * { box-sizing: border-box; }
      body { margin: 0; font: 10.5pt/1.32 Resume, Arial, sans-serif; color: #202824; overflow-wrap: anywhere; }
      h1, h2, h3, p, ul { margin: 0; }
      h1, h2, h3, .details { break-after: avoid; }
      h1 { font-size: 22pt; line-height: 1.05; font-weight: 650; }
      header { padding-bottom: 6pt; border-bottom: 1pt solid #51665a; }
      .headline { margin: 3pt 0 2pt; font-size: 12pt; font-weight: 550; }
      .details, .contact { font-size: 9.5pt; color: #45534c; }
      h2 { margin: 8pt 0 3pt; font-size: 11.5pt; line-height: 1.2; color: #284636; }
      h3 { margin: 5pt 0 1pt; font-size: 10.75pt; line-height: 1.2; }
      p + p { margin-top: 2pt; }
      ul { padding-left: 13pt; }
      li, p { orphans: 2; widows: 2; }
      li { break-inside: avoid; }
      .learning { break-inside: avoid; }
      .learning li + li { margin-top: 4pt; }
      a { color: inherit; text-underline-offset: 1pt; }
    </style></head><body><main><header><h1>${escapeHtml(data.name)}</h1>
    <p class="headline">${escapeHtml(copy.headline)}</p>
    <p class="contact">${escapeHtml(copy.location)} | <a href="${escapeHtml(link)}">${escapeHtml(linkLabel)}</a></p>
    <p class="contact">${portfolioLabel} <a href="${portfolio}">${portfolio}</a> | GitHub <a href="${github}">${github}</a></p></header>
    ${section(sections.summary, `<p>${escapeHtml(copy.summary)}</p>`)}
    ${section(sections.skills, skills)}${section(sections.experience, jobs)}
    ${section(sections.education, `<p>${escapeHtml(copy.education)}</p>`)}
    <section class="learning"><h2>${sections.learning}</h2><ul>${courses}</ul></section>
    </main></body></html>`;
}

async function buildResumes(output, data, imported) {
  const learning = learningItems(imported.items);
  const font = await fs.readFile(path.join(root, 'public/assets/fonts/dmsans.woff2'), 'base64');
  const documents = Object.entries(labels).map(([language, label]) => ({
    name: label.file, html: resumeHtml(data, language, learning, font),
  }));
  await fs.mkdir(output, { recursive: true });
  const stage = await fs.mkdtemp(path.join(output, '.resumes-'));
  try {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ javaScriptEnabled: false });
      for (const doc of documents) {
        await page.setContent(doc.html, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
        await page.pdf({ path: path.join(stage, doc.name), preferCSSPageSize: true, tagged: true, outline: true, printBackground: true });
      }
    } finally {
      await browser.close();
    }
    for (const doc of documents) await fs.rename(path.join(stage, doc.name), path.join(output, doc.name));
  } finally {
    await fs.rm(stage, { recursive: true, force: true });
  }
}

async function main() {
  const { values } = parseArgs({ options: { output: { type: 'string', default: path.join(root, 'public/cv') } } });
  const readJson = async name => JSON.parse(await fs.readFile(path.join(root, 'data', name), 'utf8'));
  const [resume, imported] = await Promise.all([readJson('resume.json'), readJson('linkedin-learning.json')]);
  await buildResumes(path.resolve(values.output), resume, imported);
}

if (require.main === module) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { buildResumes, learningItems };
