const fs = require('node:fs/promises');
const path = require('node:path');
const cases = require('../data/case-studies.json');

const publicDir = path.resolve(__dirname, '../public');
const origin = 'https://baccariqa.github.io';
const languages = {
  pt: { locale: 'pt-BR', folder: '/casos/', home: '/?lang=pt', skip: 'Ir para o caso', other: 'English',
    portfolio: 'Portfólio', projects: 'Outros projetos', by: 'Por', scenario: 'Cenário', check: 'O que o teste verifica',
    evidence: 'Evidência', limit: 'Limites', source: 'Código do projeto', run: 'Execução no GitHub Actions', contact: 'Contato' },
  en: { locale: 'en', folder: '/en/cases/', home: '/en/', skip: 'Skip to the case study', other: 'Português',
    portfolio: 'Portfolio', projects: 'Other projects', by: 'By', scenario: 'Scenario', check: 'What the test checks',
    evidence: 'Evidence', limit: 'Limits', source: 'Project source', run: 'GitHub Actions run', contact: 'Contact' },
};

function route(item, lang) {
  const slug = item[lang].slug;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Slug de caso inválido: ' + slug);
  return languages[lang].folder + slug + '/';
}

function escape(value) {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function render(item, lang) {
  const labels = languages[lang];
  const other = lang === 'pt' ? 'en' : 'pt';
  const copy = item[lang];
  const canonical = origin + route(item, lang);
  const title = copy.title + ' · Bruno Baccari';
  const alternates = { 'pt-BR': route(item, 'pt'), en: route(item, 'en'), 'x-default': route(item, 'pt') };
  const data = {
    '@context': 'https://schema.org', '@type': 'TechArticle', '@id': canonical + '#article',
    url: canonical, mainEntityOfPage: canonical, headline: copy.title, description: copy.intro, inLanguage: labels.locale,
    author: { '@type': 'Person', '@id': origin + '/#bruno-baccari', name: 'Bruno Baccari', url: origin + '/' },
    isPartOf: { '@type': 'WebSite', '@id': origin + '/#website' }, citation: [item.repository, item.run],
  };
  const sections = ['scenario', 'check', 'evidence', 'limit'].map(key => {
    const links = key === 'evidence' ? `
          <p class="case-sources"><a href="${escape(item.repository)}">${labels.source}</a><a href="${escape(item.run)}">${labels.run}</a></p>` : '';
    return `      <section><h2>${labels[key]}</h2>
        <div><p>${escape(copy[key])}</p>${links}</div>
      </section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="${labels.locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(copy.intro)}">
  <link rel="canonical" href="${canonical}">
  ${Object.entries(alternates).map(([code, url]) => `<link rel="alternate" hreflang="${code}" href="${origin}${url}">`).join('\n  ')}
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(copy.intro)}">
  <meta property="og:url" content="${canonical}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="describedby" type="text/plain" href="/llms.txt">
  <script src="/preferences.js"></script>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/cases.css">
  <script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
</head>
<body class="case-page">
  <a class="skip" href="#main">${labels.skip}</a>
  <header><nav class="case-nav" aria-label="${labels.portfolio}">
    <a class="case-home" href="${labels.home}#home"><img src="/favicon.svg" width="30" height="30" alt="">Bruno Baccari</a>
    <a href="${route(item, other)}" hreflang="${languages[other].locale}" lang="${languages[other].locale}">${labels.other}</a>
  </nav></header>
  <main id="main" tabindex="-1">
    <article>
      <header class="case-intro">
        <p class="technology">${escape(item.technology)}</p>
        <h1>${escape(copy.title)}</h1>
        <p class="case-question">${escape(copy.intro)}</p>
        <p class="case-author">${labels.by} <a href="${labels.home}#about">Bruno Baccari</a></p>
      </header>
${sections}
    </article>
  </main>
  <footer><div class="case-foot"><a href="${labels.home}#featured">${labels.projects}</a><a href="${labels.home}#contact">${labels.contact}</a></div></footer>
</body>
</html>
`;
}

async function build() {
  const urls = ['/', '/en/'];
  for (const item of cases) {
    for (const lang of Object.keys(languages)) {
      const url = route(item, lang);
      if (urls.includes(url)) throw new Error('URL de caso duplicada: ' + url);
      urls.push(url);
      const dir = path.join(publicDir, url.slice(1));
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, 'index.html'), render(item, lang));
    }
  }
  const entries = urls.map(url => `  <url><loc>${origin}${url}</loc></url>`).join('\n');
  await fs.writeFile(path.join(publicDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`);
}

build().catch(err => { console.error(err); process.exitCode = 1; });
