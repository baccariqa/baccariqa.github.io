'use strict';

function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Texto inválido em ' + field);
  return value.trim();
}

function webUrl(value) {
  const parsed = new URL(text(value, 'url'));
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Apenas URLs HTTP(S) sem credenciais são permitidas.');
  }
  return parsed.href;
}

function learningItems(items) {
  if (!Array.isArray(items) || !items.length) throw new Error('Informe uma lista não vazia de cursos ou certificações.');
  return items.map(item => {
    if (!item || !['course', 'certification'].includes(item.kind)) throw new Error('Tipo de curso ou certificação inválido.');
    const title = {};
    for (const lang of ['pt', 'en']) if (item.title?.[lang]) title[lang] = text(item.title[lang], 'title.' + lang);
    if (!Object.keys(title).length) throw new Error('Curso ou certificação sem título.');
    const result = { title };
    if (item.description !== undefined) {
      const description = {};
      for (const lang of ['pt', 'en']) {
        if (item.description?.[lang] !== undefined) description[lang] = text(item.description[lang], 'description.' + lang);
      }
      if (!Object.keys(description).length) throw new Error('Descrição de curso sem idioma.');
      result.description = description;
    }
    for (const field of ['issuer', 'issued', 'expires']) if (item[field]) result[field] = text(item[field], field);
    if (item.url) result.url = webUrl(item.url);
    if (item.syllabus) {
      result.syllabus = webUrl(item.syllabus);
      if (!result.syllabus.startsWith('https://')) throw new Error('A ementa deve usar HTTPS.');
    }
    return result;
  });
}

function courseTitle(item, lang) {
  return item.title[lang] || item.title.pt || item.title.en;
}

// The public dataset uses ISO dates. CSV exports may use localized month names or MM/YYYY.
const monthNames = new Map();
for (const locale of ['pt-BR', 'en']) {
  for (const size of ['long', 'short']) {
    const format = new Intl.DateTimeFormat(locale, { month: size, timeZone: 'UTC' });
    for (let month = 1; month <= 12; month++) {
      const name = format.format(new Date(Date.UTC(2000, month - 1, 1))).toLowerCase().replace(/\./g, '');
      monthNames.set(name, month);
    }
  }
}

function issueKey(value = '') {
  const iso = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(value);
  if (iso) return Number(iso[1]) * 10000 + Number(iso[2] || 0) * 100 + Number(iso[3] || 0);
  const year = value.match(/\b(\d{4})\b/);
  if (!year) return 0;
  const numericMonth = /^(0?[1-9]|1[0-2])\/(\d{4})$/.exec(value);
  const month = numericMonth ? Number(numericMonth[1]) : value.toLowerCase().split(/[^\p{L}]+/u).map(part => monthNames.get(part)).find(Boolean);
  return Number(year[1]) * 10000 + (month || 0) * 100;
}

function coursesByYear(items, lang) {
  const collator = new Intl.Collator(lang === 'pt' ? 'pt-BR' : 'en', { numeric: true, sensitivity: 'base' });
  const sorted = items.map(course => ({ course, key: issueKey(course.issued) }));
  sorted.sort((a, b) => b.key - a.key || collator.compare(courseTitle(a.course, lang), courseTitle(b.course, lang)));
  const groups = new Map();
  for (const { course, key } of sorted) {
    const year = Math.floor(key / 10000) || null;
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(course);
  }
  return groups;
}

module.exports = { text, webUrl, courseTitle, learningItems, coursesByYear };
