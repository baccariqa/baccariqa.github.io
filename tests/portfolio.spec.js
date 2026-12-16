const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { PNG } = require('playwright-core/lib/utilsBundle');
const learning = require('../data/linkedin-learning.json');
const issuerLogos = require('../data/learning-issuers.json');
const curriculum = require('../data/degree-curriculum.json');
const resumeData = require('../data/resume.json');
const { courseTitle, coursesByYear } = require('../scripts/learning.cjs');
const { expectSectionAlignment } = require('./alignment.cjs');

const views = ['home', 'needs', 'featured', 'projects', 'experience', 'courses', 'about'];

async function expectView(page, id) {
  const visible = page.locator('main [data-page]:visible');
  await expect(visible).toHaveCount(1);
  await expect(visible).toHaveAttribute('data-page', id);
  await expect(page.locator('#' + id)).toBeVisible();
  const bounds = await visible.boundingBox();
  const viewport = await page.evaluate(() => ({ width: innerWidth, wide: matchMedia('(min-width: 48rem)').matches }));
  expect(bounds.width).toBeLessThanOrEqual(viewport.width);
  if (id === 'home') {
    const portrait = await page.locator('.hero .portrait').boundingBox();
    const copy = await page.locator('.hero-copy').boundingBox();
    if (viewport.wide) expect(portrait.x).toBeGreaterThanOrEqual(copy.x + copy.width - 1);
    else expect(copy.y).toBeGreaterThanOrEqual(portrait.y + portrait.height - 1);
  }
  if (id === 'featured') {
    const columns = await page.locator('.featured-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    if (viewport.wide) expect(columns).toBeGreaterThan(1);
    else expect(columns).toBe(1);
  }
}

async function visitView(page, id) {
  const url = new URL(page.url());
  url.hash = id;
  await page.goto(url.href);
  await expectView(page, id);
}

async function expectLogoImages(images) {
  for (const logo of await images.all()) {
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(logo).toHaveAttribute('alt', '');
  }
}

async function expectPact(page, id, theme) {
  const pact = page.locator('#' + id + ' img[src$="/pact.svg"]');
  await expect(pact).toHaveCount(1);
  await expect(pact).toBeVisible();
  await pact.scrollIntoViewIfNeeded();
  await expect(pact).toHaveCSS('object-fit', 'contain');
  await expect(pact).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(pact).toHaveCSS('filter', theme === 'dark' ? 'invert(1)' : 'none');
  await expect.poll(() => pact.evaluate(img => {
    const style = getComputedStyle(img);
    const width = img.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = img.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    return Math.min(width, height * img.naturalWidth / img.naturalHeight);
  })).toBeGreaterThanOrEqual(65);
}

async function checkPortraitMotion(page, image, mobile, release, checkReduced = false) {
  await image.scrollIntoViewIfNeeded();
  const box = await image.boundingBox();
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const edge = { x: box.x + box.width * .9, y: box.y + box.height * .66 };
  const matrix = () => image.evaluate(img => {
    const transform = getComputedStyle(img).transform;
    const m = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
    return [m.m41, m.m42, m.a, m.b, m.c, m.d];
  });
  const session = mobile ? await page.context().newCDPSession(page) : null;
  const touch = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  try {
    if (mobile) {
      await touch('touchStart', [center]);
      await touch('touchMove', [edge]);
    } else {
      await page.mouse.move(center.x, center.y);
      await page.mouse.move(edge.x, edge.y);
    }
    await expect.poll(async () => Math.abs((await matrix())[0])).toBeGreaterThan(1);
    await image.evaluate(img => Promise.all(img.getAnimations().map(animation => animation.finished)));
    const [x, y, ...axes] = await matrix();
    expect(Math.abs(x)).toBeLessThanOrEqual(4.01);
    expect(Math.abs(y)).toBeGreaterThan(.1);
    expect(Math.abs(y)).toBeLessThanOrEqual(3.01);
    expect(axes).toEqual([1, 0, 0, 1]);
    const opposite = { x: box.x + box.width * .1, y: center.y };
    if (mobile) await touch('touchMove', [opposite]);
    else await page.mouse.move(opposite.x, opposite.y);
    await expect.poll(async () => Math.sign((await matrix())[0])).toBe(-Math.sign(x));
    if (checkReduced) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect.poll(matrix).toEqual([0, 0, 1, 0, 0, 1]);
      if (mobile) await touch('touchMove', [{ x: center.x - box.width * .2, y: center.y }]);
      else await page.mouse.move(center.x - box.width * .2, center.y);
      await image.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(await matrix()).toEqual([0, 0, 1, 0, 0, 1]);
    }
    if (mobile) await touch(release, []);
    else await page.mouse.move(0, 0);
    await expect.poll(matrix).toEqual([0, 0, 1, 0, 0, 1]);
  } finally {
    if (session) await session.detach();
  }
}

async function checkBackgroundMotion(page) {
  // Isolate the real background and align a tile to its SVG coordinates on every viewport.
  const isolation = await page.addStyleTag({ content: `
    body > * { visibility: hidden !important; }
    body::before { background-size: 292px 232px; background-position: 0 0; }
  ` });
  const pixels = async clip => PNG.sync.read(await page.screenshot({ clip, scale: 'css' })).data;
  const bug = { x: 45, y: 149, width: 40, height: 42 };
  const dot = { x: 140, y: 195, width: 10, height: 10 };
  try {
    const field = await page.evaluate(() => {
      const css = getComputedStyle(document.body, '::before');
      return { asset: css.backgroundImage, pointer: css.pointerEvents, transform: css.transform };
    });
    expect(field.asset).toContain('/assets/qa-field.svg');
    expect(field.pointer).toBe('none');
    expect(field.transform).toBe('none');
    // Wait for the texture to paint. The dot's center differs from the empty corner of the crop.
    let firstDot;
    await expect.poll(async () => {
      firstDot = await pixels(dot);
      return Math.abs(firstDot[(5 * dot.width + 5) * 4] - firstDot[0]);
    }).toBeGreaterThan(2);
    const firstBug = await pixels(bug);
    await expect.poll(async () => {
      const next = await pixels(bug);
      let changed = 0;
      for (let i = 0; i < next.length; i += 4) if (Math.abs(next[i] - firstBug[i]) >= 2) changed++;
      return changed;
    }).toBeGreaterThan(8);
    expect((await pixels(dot)).equals(firstDot), 'The neighboring dot stays in place').toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Sample separately over time, since SVG image animations are outside document.getAnimations().
    const still = await pixels(bug);
    expect(still.some((channel, i) => i % 4 === 0 && Math.abs(channel - still[0]) > 4)).toBe(true);
    await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 450)));
    expect((await pixels(bug)).equals(still), 'The bug stays still after enabling reduced motion').toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' });
    expect(await page.evaluate(() => getComputedStyle(document.body, '::before').content)).toBe('none');
  } finally {
    await isolation.evaluate(el => el.remove());
    await page.emulateMedia({ media: 'screen', reducedMotion: 'no-preference' });
  }
}

for (const [path, lang, ai, all] of [['/', 'pt-BR', 'IA', 'Todos'], ['/en/', 'en', 'AI', 'All']]) {
  test(`catalog, filters and accessibility: ${lang}`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const mediaRequests = [];
    page.on('request', request => {
      if (/\.mp4$/i.test(new URL(request.url()).pathname)) mediaRequests.push(request.url());
    });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    await expect(page.locator('main [data-page]')).toHaveCount(views.length);
    await expectView(page, 'home');
    await checkBackgroundMotion(page);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.getByRole('heading', { level: 1, name: 'Bruno Baccari' })).toBeInViewport();
    await expect(page.locator('.hero .intro')).toBeVisible();
    const portrait = page.locator('.hero .portrait img');
    await expect(portrait).toHaveAttribute('src', /^\/assets\/bruno-avatar\.webp\?v=/);
    await expect(portrait).toHaveAttribute('alt', /Bruno Baccari/i);
    await expect.poll(() => portrait.evaluate(img => img.complete && img.naturalWidth > 0 && img.naturalHeight > 0)).toBe(true);
    const pixels = await portrait.evaluate(img => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const context = canvas.getContext('2d');
      context.drawImage(img, 0, 0, 32, 32);
      return Array.from(context.getImageData(0, 0, 32, 32).data).filter((_, i) => i % 4 === 3);
    });
    expect(pixels).toContain(0);
    expect(pixels.some(opacity => opacity >= 250)).toBe(true);
    const frontCurl = await portrait.evaluate(img => {
      const sample = document.createElement('canvas').getContext('2d');
      // This curl at the front of the original photograph disappeared in the first cutout.
      sample.drawImage(img, 166, 62, 1, 1, 0, 0, 1, 1);
      return sample.getImageData(0, 0, 1, 1).data[3];
    });
    expect(frontCurl).toBeGreaterThan(220);
    const avatarFile = await page.request.get('/assets/bruno-avatar.webp');
    expect(avatarFile.ok()).toBe(true);
    const bytes = await avatarFile.body();
    expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    if (bytes.toString('ascii', 12, 16) === 'VP8X') expect(bytes[20] & 2).toBe(0);
    await expect(page.locator('#home video, .portrait-toggle, .portrait :is(button, a, [role="button"])')).toHaveCount(0);
    await expect(portrait).toHaveCSS('animation-name', 'none');
    await expect(portrait).toHaveCSS('filter', 'none');
    await checkPortraitMotion(page, portrait, testInfo.project.name === 'mobile', 'touchEnd');
    await expect(page.locator('.portrait')).toHaveCSS('background-image', 'none');
    if (testInfo.project.name === 'mobile') {
      const viewport = page.viewportSize();
      await page.setViewportSize({ width: 320, height: 568 });
      await page.evaluate(() => document.fonts.ready);
      const homeCircle = await page.locator('header nav a[href="#home"] svg').boundingBox();
      for (const action of await page.locator('.hero .actions a').all()) {
        const box = await action.boundingBox();
        expect(box.y + box.height).toBeLessThan(homeCircle.y);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await page.setViewportSize(viewport);
    }
    const headerWidth = await page.locator('header.nav').evaluate(header => ({
      actual: header.getBoundingClientRect().width, viewport: document.documentElement.clientWidth,
    }));
    expect(headerWidth.actual).toBeCloseTo(headerWidth.viewport, 0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const resume = page.locator('.hero .resume-link');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.body, '::before').animationName)).toBe('none');
    expect(await page.evaluate(() => getComputedStyle(document.body, '::before').backgroundImage)).toContain('/assets/qa-field.svg');
    const resumePath = '/cv/Bruno_Baccari_QA_' + (lang === 'en' ? 'EN' : 'PTBR') + '.pdf';
    await expect(resume).toHaveAttribute('href', resumePath);
    const pdf = await page.request.get(resumePath);
    expect(pdf.ok()).toBe(true);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');

    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    await expect(page.locator('.skip')).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.querySelector('main').contains(document.activeElement))).toBe(true);
    await expectView(page, 'home');
    await expect(portrait).toHaveCSS('animation-name', 'none');
    await page.keyboard.press('Tab');
    await expect(page.locator('.hero .button')).toBeFocused();
    const aboutLink = page.locator('#home .profile-link');
    await expect(aboutLink).toHaveAccessibleName(lang === 'en' ? 'About me' : 'Sobre mim');
    await page.keyboard.press('Tab');
    await expect(aboutLink).toBeFocused();
    await page.keyboard.press('Enter');
    await expectView(page, 'about');
    const about = page.locator('#about');
    const aboutPhoto = about.locator('.about-portrait img');
    await expect(aboutPhoto).toHaveAttribute('src', await portrait.getAttribute('src'));
    await expect.poll(() => aboutPhoto.evaluate(img => img.complete && img.naturalWidth === 460)).toBe(true);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await checkPortraitMotion(page, aboutPhoto, testInfo.project.name === 'mobile', 'touchCancel', lang === 'en');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const fade = await portrait.evaluate(img => getComputedStyle(img).maskImage);
    expect(fade).toContain('radial-gradient');
    await expect(aboutPhoto).toHaveCSS('mask-image', fade);
    await expect(about.locator('figcaption')).toContainText('Bruno Baccari');
    const imageBox = await aboutPhoto.boundingBox();
    const caption = await about.locator('figcaption').boundingBox();
    const bio = await about.locator('.about-copy').boundingBox();
    if (await page.evaluate(() => matchMedia('(min-width: 48rem)').matches)) {
      expect(imageBox.x + imageBox.width).toBeLessThan(bio.x);
    } else {
      expect(imageBox.x + imageBox.width).toBeLessThan(caption.x);
      expect(imageBox.y + imageBox.height).toBeLessThan(bio.y);
    }
    await expect(about.locator('figcaption a')).toHaveAttribute('href', /^https:\/\/www\.linkedin\.com\/in\/baccari\/(en)?$/);
    await expect(about.locator('.about-story')).toContainText(/(desenvolvedor|developer).*Versatile.*BRK Ambiental.*MB Labs.*Syde.*Trix Investimentos.*Banco BMS.*Blis AI.*Mouts TI/s);
    await expect(page.locator('.about-paths a')).toHaveCount(2);
    await page.locator('.about-paths a[href="#experience"]').click();
    await expectView(page, 'experience');
    await page.goBack();
    await expectView(page, 'about');
    await page.goBack();
    await expectView(page, 'home');
    for (const id of ['needs', 'featured', 'projects', 'experience', 'courses']) {
      const linkedin = id === 'experience' || id === 'courses';
      const url = linkedin ? 'https://www.linkedin.com/in/baccari/details/' + (id === 'courses' ? 'certifications/' : 'experience/') : 'https://github.com/baccariqa?tab=repositories';
      const link = page.locator('#' + id + ' .section-top .section-link');
      await expect(link).toHaveAttribute('href', url);
      await expect(link).toHaveText((lang === 'en' ? 'View on ' : 'Ver no ') + (linkedin ? 'LinkedIn' : 'GitHub') + ' ↗');
    }
    const primary = page.getByRole('navigation', {name: lang === 'en' ? 'Main navigation' : 'Navegação principal'}).getByRole('link');
    expect(await primary.evaluateAll(links => links.map(link => link.hash))).toEqual(['#experience', '#needs', '#home', '#courses', '#about']);
    if (testInfo.project.name === 'desktop') {
      const bar = page.locator('header nav');
      for (const [link, edge] of [[primary.first(), 'left'], [primary.last(), 'right']]) {
        await link.hover();
        const outsideHitsNav = await bar.evaluate((nav, edge) => {
          const box = nav.getBoundingClientRect();
          const x = edge === 'left' ? box.left + 5.5 : box.right - 5.5;
          return nav.contains(document.elementFromPoint(x, box.top + 1.5));
        }, edge);
        expect(outsideHitsNav).toBe(false);
        await link.focus();
        await expect(link).toBeFocused();
      }
    }
    await primary.first().click();
    await expectView(page, 'experience');
    const bar = page.getByRole('navigation', {name: lang === 'en' ? 'Main navigation' : 'Navegação principal'});
    const center = await bar.evaluate(nav => {
      const bounds = nav.getBoundingClientRect();
      const home = nav.querySelector('[href="#home"]');
      const icon = home.querySelector('svg');
      const circle = icon.getBoundingClientRect();
      const padding = getComputedStyle(icon);
      const x = circle.left + circle.width / 2;
      const y = circle.top + 5;
      const labels = Array.from(nav.querySelectorAll('a > span'), label => label.getBoundingClientRect().bottom);
      const radius = padding.borderTopLeftRadius;
      return { width: circle.width, height: circle.height, lift: bounds.top - circle.top, x, y,
        radius: radius.endsWith('%') ? circle.width * parseFloat(radius) / 100 : parseFloat(radius),
        fill: padding.backgroundColor,
        glyph: icon.clientWidth - parseFloat(padding.paddingLeft) - parseFloat(padding.paddingRight),
        centered: Math.abs(x - bounds.left - bounds.width / 2), labels: Math.max(...labels) - Math.min(...labels),
        hit: home.contains(document.elementFromPoint(x, y)) };
    });
    expect(center.width).toBe(56);
    expect(center.height).toBe(56);
    expect(center.radius).toBeGreaterThanOrEqual(28);
    expect(center.fill).not.toBe('rgba(0, 0, 0, 0)');
    expect(center.glyph).toBe(26);
    expect(Math.abs(center.lift - 22)).toBeLessThanOrEqual(1);
    expect(center.centered).toBeLessThanOrEqual(1);
    expect(center.labels).toBeLessThanOrEqual(1);
    expect(center.hit).toBe(true);
    if (testInfo.project.name === 'mobile') await page.touchscreen.tap(center.x, center.y);
    else await page.mouse.click(center.x, center.y);
    await expectView(page, 'home');
    await expect(primary.nth(2)).toHaveAttribute('aria-current', 'page');
    await expect(bar).toHaveCSS('--nav-marker-offset', '200%');
    await page.locator('.hero .button[href="#needs"]').click();
    await expectView(page, 'needs');
    await expect(bar).toHaveCSS('--nav-marker-offset', '100%');
    await expect(page.getByRole('heading', {name: lang === 'en' ? 'What would you like to explore?' : 'O que você quer explorar?'})).toBeInViewport();
    const interests = { web: 11, api: 5, mobile: 5, ai: 2, performance: 1, all: 24 };
    await expect(page.locator('.interest-options a')).toHaveCount(Object.keys(interests).length);
    for (const [area, count] of Object.entries(interests)) {
      await page.locator(`.interest-options a[data-interest="${area}"]`).click();
      await expectView(page, 'projects');
      await expect(page.locator('#projects-title')).toBeFocused();
      await expect(page).toHaveURL(url => url.hash === '#projects' && url.searchParams.get('area') === area);
      await expect(page.locator(`[data-filter="${area}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.project-card:visible')).toHaveCount(count);
      await page.goBack();
      await expectView(page, 'needs');
      if (area === 'web') {
        await page.goForward();
        await expectView(page, 'projects');
        await expect(page.locator('.project-card:visible')).toHaveCount(count);
        await page.goBack();
        await expectView(page, 'needs');
      }
    }
    await page.locator('#needs a[href="#featured"]').click();
    await expectView(page, 'featured');
    await expect(page.locator('#featured .feature').first()).toBeInViewport();
    await expectLogoImages(page.locator('#featured .feature-logo'));
    await page.locator('.page-tabs:visible a[href="#needs"]').click();
    await expectView(page, 'needs');
    await page.goBack();
    await expectView(page, 'featured');
    await page.goForward();
    await expectView(page, 'needs');
    await page.goto(new URL('#test-workflow', page.url()).href);
    await expectView(page, 'needs');
    await expect(page.locator('#test-workflow')).toBeInViewport();
    const disclosure = page.locator('.board details').first();
    const summary = disclosure.locator('summary');
    await summary.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(summary).toBeFocused();
    expect(await summary.evaluate(el => el.matches(':focus-visible') &&
      getComputedStyle(el).outlineStyle !== 'none' && parseFloat(getComputedStyle(el).outlineWidth) > 0)).toBe(true);
    const stages = disclosure.getByRole('listitem');
    for (const preference of ['no-preference', 'reduce']) {
      await page.emulateMedia({ reducedMotion: preference });
      await summary.press('Enter');
      await expect(disclosure).toHaveJSProperty('open', true);
      await expect(stages).toHaveCount(3);
      const traces = await stages.evaluateAll(items => items.map(item => getComputedStyle(item, '::after').animationName));
      const trace = preference === 'reduce' ? 'none' : 'trace-test-step';
      expect(traces).toEqual([trace, trace, 'none']);
      const slides = await bar.evaluate(nav => parseFloat(getComputedStyle(nav, '::after').transitionDuration) > 0);
      expect(slides).toBe(preference === 'no-preference');
      await summary.press('Enter');
      await expect(disclosure).toHaveJSProperty('open', false);
    }

    await expect(page.locator('.theme-toggle')).toHaveCount(1);
    await expect(page.locator('#language')).toHaveValue(lang === 'en' ? 'en' : 'pt');
    await page.locator('.nav nav a[href="#experience"]').click();
    await expectView(page, 'experience');
    await expect(page.locator('.timeline > li')).toHaveCount(5);
    await expect(page.locator('.timeline h3')).toHaveText(['Mouts TI', 'Blis AI', 'MB Labs', 'BRK Ambiental', 'InfoMais Online']);
    await expect(page.locator('.career-attachment')).toHaveCount(5);
    const mouts = page.locator('.timeline li').filter({ has: page.getByRole('heading', { name: 'Mouts TI' }) });
    await expect(mouts.locator('.career-role')).toHaveText(lang === 'en' ? 'Senior QA Engineer · IT outsourcing' : 'QA Engineer Sênior · Outsourcing de TI');
    const blis = page.locator('.timeline > li').filter({ has: page.getByRole('heading', { name: 'Blis AI' }) });
    await expect(blis.locator('.career-role')).toHaveText(lang === 'en' ? 'Senior AI QA Engineer' : 'AI QA Engineer Sênior');
    await expect(mouts.locator('.career-body > p')).toContainText(lang === 'en' ? 'Pricing team for Ambev’s Cora' : 'time de Preços da plataforma Cora da Ambev');
    const client = mouts.locator('.ambev-attachment');
    await expect(client).toHaveAttribute('href', 'https://cora-revenda.ambev.com.br/precos/');
    await expect(client).toContainText(lang === 'en' ? 'Ambev Cora · Pricing' : 'Ambev Cora · Preços');
    await expect(client).toContainText('Microsoft Azure');
    const mbLabs = page.locator('.timeline > li').filter({ has: page.getByRole('heading', { name: 'MB Labs' }) });
    const roles = lang === 'en'
      ? ['Mid-Level Product Owner & QA Engineer', 'Mid-Level QA Engineer', 'Junior QA Engineer']
      : ['Product Owner Pleno e QA Engineer', 'QA Engineer Pleno', 'QA Engineer Júnior'];
    const periods = lang === 'en'
      ? ['Jun 2025 — Mar 2026', 'Feb 2025 — May 2025', 'Apr 2023 — Jan 2025']
      : ['Jun 2025 — Mar 2026', 'Fev 2025 — Mai 2025', 'Abr 2023 — Jan 2025'];
    await expect(mbLabs.locator('.career-role')).toHaveText(roles);
    await expect(mbLabs.locator('.career-body .career-date')).toHaveText(periods);
    const mbPositions = mbLabs.locator('.career-position');
    await expect(mbPositions.nth(0)).toContainText(/Banco BMS.*Product Owner \(50%\).*QA \(50%\)/);
    await expect(mbPositions.nth(1)).toContainText(/API.*performance.*CI\/CD/);
    await expect(mbPositions.nth(2)).toContainText(/Syde.*Trix Investimentos.*Postman/);
    const jobs = resumeData[lang === 'en' ? 'en' : 'pt'].experience.filter(job => job.company === 'MB Labs');
    expect(jobs.map(job => job.role)).toEqual(roles);
    expect(jobs.map(job => job.details.split(' | ')[0].toLowerCase().replaceAll('/', ' ')))
      .toEqual(periods.map(period => period.toLowerCase().replace(' — ', ' - ')));
    await expect(mbLabs.locator('.attachment-copy strong')).toHaveText(['Syde', 'Trix Investimentos', 'Banco BMS']);
    await expect(mbLabs.locator('.bms-attachment')).toHaveAttribute('href', 'https://bmsscd.com.br/');
    const versatile = page.locator('.timeline > li').filter({ has: page.getByRole('heading', { name: 'BRK Ambiental' }) });
    await expect(versatile.locator('.career-role')).toHaveText(lang === 'en'
      ? 'Junior QA Analyst · through Versatile'
      : 'Analista de QA Júnior · pela Versatile');
    await expect(versatile.locator('.career-body > p').first()).toContainText(lang === 'en'
      ? /temporary assignment through Versatile for BRK Ambiental.*July to September 2021.*through Versatile from October 2021 to February 2023/
      : /temporário pela Versatile para a BRK Ambiental.*julho a setembro de 2021.*pela Versatile de outubro de 2021 a fevereiro de 2023/);
    const brkJobs = resumeData[lang === 'en' ? 'en' : 'pt'].experience.filter(job => job.company === 'BRK Ambiental');
    expect(brkJobs.map(job => job.details)).toEqual(lang === 'en'
      ? ['Oct 2021 - Feb 2023 | Contractor through Versatile | Remote', 'Jul 2021 - Sep 2021 | Temporary assignment through Versatile']
      : ['out/2021 - fev/2023 | Terceirizado pela Versatile | Remoto', 'jul/2021 - set/2021 | Temporário pela Versatile']);
    await expect(versatile.locator('.career-heading img')).toHaveAttribute('src', '/assets/companies/brk-profile.jpg');
    await expect(versatile.locator('a[href="http://versatilesolucoes.com.br/"]')).toBeVisible();
    await expect(versatile.locator('.career-attachment')).toHaveAttribute('href', 'https://diariodejustica.com.br/entenda-mudancas-no-layout-da-conta-de-agua-e-esgoto-em-limeira/');
    await expect(versatile.locator('.career-attachment img')).toHaveAttribute('src', '/assets/career/brk-fatura.jpg');
    const infoMais = page.locator('.timeline > li').filter({ has: page.getByRole('heading', { name: 'InfoMais Online' }) });
    await expect(infoMais.locator('.career-heading img')).toHaveAttribute('src', '/assets/companies/infomais.webp');
    await expect(infoMais.locator('.career-date')).toHaveText('Jul 2020');
    await expect(infoMais.locator('.career-role')).toHaveText(lang === 'en' ? 'C# Developer · Freelance' : 'Desenvolvedor C# · Freelance');
    const infoMaisCopy = infoMais.locator('.career-body > p');
    await expect(infoMaisCopy).toHaveCount(2);
    await expect(infoMaisCopy.first()).toContainText(/Limeira.*ASP\.NET MVC.*Entity Framework/);
    await expect(infoMaisCopy.last()).toContainText(lang === 'en' ? /CRM.*credit brokers/ : /CRM.*correspondentes de crédito/);
    await expect(infoMais.getByRole('link', { name: /CRM/ })).toHaveAttribute('href', 'https://infomais.online/lpinfomais');
    await expect(page.locator('.bms-attachment .attachment-image')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(page.locator('#experience #education')).toHaveCount(0);
    await expectLogoImages(page.locator('#experience .company-logo img, #experience .career-attachment img'));
    const attachmentMarks = page.locator('.career-attachment:is(.brand-attachment, .ambev-attachment) .attachment-image img');
    await expect(attachmentMarks).toHaveCount(4);
    const markBoxes = await attachmentMarks.evaluateAll(images => images.map(img => {
      const box = img.getBoundingClientRect();
      return { width: box.width, height: box.height, fit: getComputedStyle(img).objectFit };
    }));
    expect(markBoxes[0].width).toBeGreaterThanOrEqual(64);
    expect(markBoxes[0].height).toBeGreaterThanOrEqual(28);
    for (const box of markBoxes) expect(box).toEqual({ ...markBoxes[0], fit: 'contain' });
    const editorialPhoto = page.locator('.attachment-image img[src$="/brk-fatura.jpg"]');
    await expect(editorialPhoto).toBeVisible();
    await expect(editorialPhoto).toHaveCSS('object-fit', 'contain');
    await page.locator('header nav a[href="#courses"]').click();
    await expectView(page, 'courses');
    const degree = page.locator('#courses #education');
    await expect(degree).toHaveAccessibleName(lang === 'en' ? 'Degree' : 'Graduação');
    await expect(degree.locator('.education-copy p strong')).toHaveText(lang === 'en' ? 'Bachelor’s degree in Computer Science' : 'Bacharelado em Ciência da Computação');
    await expect(degree.locator('a')).toHaveCount(0);
    await expectLogoImages(degree.locator('.company-logo img'));
    await page.goto(new URL('#education', page.url()).href);
    await expectView(page, 'courses');
    await expect(degree).toBeInViewport();
    const code = lang === 'en' ? 'en' : 'pt';
    const grade = degree.locator('details.degree-curriculum');
    const toggle = grade.locator(':scope > summary');
    const semesters = grade.locator('details.curriculum-semester');
    const openSemesters = grade.locator('details.curriculum-semester[open]');
    const more = lang === 'en' ? 'Show more degree subjects' : 'Ver mais disciplinas da graduação';
    const less = lang === 'en' ? 'Show less degree subjects' : 'Ver menos disciplinas da graduação';
    await expect(grade).toHaveJSProperty('open', false);
    await expect(toggle).toHaveAccessibleName(more);
    expect((await toggle.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(semesters.locator('summary:visible')).toHaveCount(0);
    await toggle.press('Enter');
    await expect(grade).toHaveJSProperty('open', true);
    await expect(toggle).toHaveAccessibleName(less);
    await expect(semesters).toHaveCount(8);
    await expect(openSemesters).toHaveCount(0);
    await expect(grade.getByRole('list')).toHaveCount(0);
    await expect(semesters.locator('ul > li')).toHaveCount(78);
    await page.keyboard.press('Tab');
    await expect(semesters.first().locator('summary')).toBeFocused();
    for (const [i, names] of curriculum.semesters.entries()) {
      const semester = semesters.nth(i);
      const control = semester.locator('summary');
      const title = code === 'en' ? 'Semester ' + (i + 1) : (i + 1) + 'º semestre';
      const count = names.length + (code === 'en' ? ' subjects' : ' disciplinas');
      await expect(semester).toHaveAttribute('name', 'degree-semesters');
      await expect(control.locator('h5 > span')).toHaveText(title);
      await expect(control.locator('small')).toHaveText(count);
      await expect(control).toHaveAccessibleName(new RegExp(title + '\\s*' + count));
      expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
      const list = semester.getByRole('list');
      await expect(list).toHaveCount(0);
      if (i === 0) await page.keyboard.press('Enter');
      else if (i === 1) await control.press('Space');
      else await control.click();
      await expect(semester).toHaveJSProperty('open', true);
      await expect(openSemesters).toHaveCount(1);
      await expect(grade.getByRole('list')).toHaveCount(1);
      await expect(list).toBeVisible();
      if (i === 0) {
        await expect(list).toHaveCSS('animation-name', 'none');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await expect(list).toHaveCSS('animation-name', 'semester-reveal');
        await expect(list).toHaveCSS('opacity', '1');
        await page.emulateMedia({ reducedMotion: 'reduce' });
      }
      await expect(list.locator('li > strong')).toHaveText(names.map(name => code === 'pt' ? name : curriculum.subjects[name].en));
      await expect(list.locator('li > span')).toHaveText(names.map(name => curriculum.subjects[name].description[code]));
    }
    await semesters.last().locator('summary').press('Space');
    await expect(openSemesters).toHaveCount(0);
    await expect(grade.getByRole('list')).toHaveCount(0);
    await toggle.press('Space');
    await expect(grade).toHaveJSProperty('open', false);
    await toggle.click();
    await expect(grade).toHaveJSProperty('open', true);
    if (testInfo.project.name === 'mobile') {
      const viewport = page.viewportSize();
      await page.setViewportSize({ width: 320, height: viewport.height });
      await page.evaluate(() => document.documentElement.style.fontSize = '200%');
      const overflow = await page.locator('#education, .curriculum-semester summary, #certificates-title')
        .evaluateAll(elements => elements.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.tagName));
      expect(overflow).toEqual([]);
      await page.evaluate(() => document.documentElement.style.removeProperty('font-size'));
      await page.setViewportSize(viewport);
    }
    await toggle.click();
    await expect(toggle).toHaveAccessibleName(more);
    await expect(semesters.locator('summary:visible')).toHaveCount(0);
    const years = coursesByYear(learning.items, code);
    const ordered = [...years.values()].flat();
    expect(learning.items.length).toBeGreaterThan(0);
    expect(ordered).toHaveLength(learning.items.length);
    const rows = page.locator('#courses .learning-list > li:visible');
    await expect(rows).toHaveCount(ordered.length);
    await expect(rows.locator('.course-title')).toHaveText(ordered.map(course => courseTitle(course, code)));
    const columns = await page.locator('.course-year .learning-list').first().evaluate(list => getComputedStyle(list).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(await page.evaluate(() => matchMedia('(min-width: 48rem)').matches ? 2 : 1));
    const labels = [...years.keys()].map(year => String(year || (code === 'pt' ? 'Sem data de emissão' : 'No issue date')));
    await expect(page.locator('.course-year > h4')).toHaveText(labels);
    const yearLinks = page.locator('.course-years a');
    if (years.size > 1) await expect(yearLinks).toHaveText(labels);
    else await expect(yearLinks).toHaveCount(0);
    const initialTheme = await page.locator('.theme-toggle').getAttribute('data-current');
    for (const [index, course] of ordered.entries()) {
      const row = rows.nth(index);
      const description = course.description?.[code] || course.description?.pt || course.description?.en;
      if (description) await expect(row.locator('.course-description')).toHaveText(description);
      if (course.syllabus && course.syllabus !== course.url) await expect(row.locator('.syllabus-link')).toHaveAttribute('href', course.syllabus);
      if (course.issuer) await expect(row.locator('.course-meta')).toContainText(course.issuer);
      const logo = row.locator('.issuer-logo:visible');
      const asset = issuerLogos[course.issuer];
      if (asset) {
        await expect(logo).toHaveAttribute('src', typeof asset === 'string' ? asset : asset[initialTheme]);
        await expectLogoImages(logo);
      } else {
        await expect(logo).toHaveCount(0);
      }
      if (course.url) await expect(row.locator('.credential-link')).toHaveAttribute('href', course.url);
      else await expect(row.locator('.credential-link')).toHaveCount(0);
    }
    for (const [index, link] of (await yearLinks.all()).entries()) {
      const target = await link.boundingBox();
      expect(target.width).toBeGreaterThanOrEqual(44);
      expect(target.height).toBeGreaterThanOrEqual(44);
      await link.click();
      const heading = page.locator('.course-year > h4').nth(index);
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport();
    }
    const canonical = `https://baccariqa.github.io${path}`;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('link[hreflang="pt-BR"]')).toHaveAttribute('href', 'https://baccariqa.github.io/');
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', 'https://baccariqa.github.io/en/');
    await expect(page.locator('link[rel="describedby"]')).toHaveAttribute('href', '/llms.txt');
    const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(profile).toMatchObject({ '@type': 'ProfilePage', url: canonical, inLanguage: lang,
      mainEntity: { '@type': 'Person', '@id': 'https://baccariqa.github.io/#bruno-baccari', name: 'Bruno Baccari',
        jobTitle: lang === 'en' ? 'Senior QA Engineer' : 'QA Engineer Sênior',
        worksFor: { '@type': 'Organization', name: 'Mouts TI' },
        sameAs: ['https://github.com/baccariqa', 'https://www.linkedin.com/in/baccari/'] } });
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    await visitView(page, 'projects');
    await expect(page.locator('.project-card:visible')).toHaveCount(24);
    await expect(page.locator('.project-card .project-logos')).toHaveCount(24);
    await expectLogoImages(page.locator('#projects .project-logos img'));
    await page.locator('#projects').scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath('frameworks.png'), fullPage: true });
    await page.getByRole('button', { name: ai, exact: true }).click();
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.getByRole('searchbox').fill('langchain');
    await expect(page.locator('.project-card:visible')).toHaveCount(1);
    await page.getByRole('searchbox').fill('no-matching-project');
    await expect(page.locator('.project-card:visible')).toHaveCount(0);
    await expect(page.locator('#empty')).toBeVisible();
    await page.getByRole('button', { name: all, exact: true }).click();
    await page.getByRole('searchbox').fill('');
    await expect(page.locator('.project-card:visible')).toHaveCount(24);
    await expect(page.locator('#empty')).toBeHidden();
    await page.locator('#framework').selectOption('robotframework');
    await expect(page.locator('.project-card:visible')).toHaveCount(4);
    await page.getByRole('button', { name: 'Mobile', exact: true }).click();
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await expect(page.locator('.project-card:visible h3')).toHaveText(['Robot · Appium Android', 'Robot · Appium Flutter']);
    await page.reload();
    await expect(page.locator('#framework')).toHaveValue('robotframework');
    await expect(page.locator('[data-filter=mobile]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.locator('#reset-filters').click();
    await expect(page.locator('.project-card:visible')).toHaveCount(24);
    await expect(page.getByRole('searchbox')).toBeFocused();
    await expect(page.locator('#reset-filters')).toBeDisabled();
    await page.getByRole('searchbox').fill('robot framework');
    await expect(page.locator('.project-card:visible')).toHaveCount(4);
    await page.locator('#reset-filters').click();
    await page.locator('.page-tabs:visible a[href="#needs"]').click();
    await expectView(page, 'needs');
    await page.locator('.interest-options a[data-interest="ai"]').click();
    await expectView(page, 'projects');
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.locator('#language').selectOption(lang === 'en' ? 'pt' : 'en');
    await expectView(page, 'projects');
    await expect(page).toHaveURL(url => url.hash === '#projects' && url.searchParams.get('area') === 'ai');
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.locator('#language').selectOption(lang === 'en' ? 'en' : 'pt');
    await page.locator('#reset-filters').click();
    await visitView(page, 'home');
    await page.goto(new URL('#contact', page.url()).href);
    await expectView(page, 'home');
    await expect(page.locator('#contact')).toBeInViewport();
    await expect(page.locator('#contact a[href="https://www.linkedin.com/in/baccari/"]')).toBeVisible();
    await expect(page.locator('#contact a[href="https://github.com/baccariqa"]')).toBeVisible();
    await expect(page.locator('#contact a[href*="upwork.com/"]')).toBeVisible();
    const mobile = testInfo.project.name === 'mobile';
    if (mobile) await page.setViewportSize({ width: 320, height: 740 });
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.locator('.theme-toggle').click();
      await expect(page.locator('.theme-toggle')).toHaveAttribute('data-current', theme);
      for (const id of views) {
        await visitView(page, id);
        await expectSectionAlignment(page, id);
        if (id === 'needs') await expect(page.locator('.board')).toHaveCSS('animation-name', 'none');
        if (id === 'experience') {
          const marks = await page.locator('.timeline .career-heading .company-logo').evaluateAll(elements =>
            elements.map(el => [el.offsetWidth, el.offsetHeight]));
          expect(marks).toHaveLength(5);
          const [side] = marks[0];
          expect(side).toBeGreaterThan(0);
          for (const mark of marks) expect(mark).toEqual([side, side]);
          for (const brand of ['infomais']) {
            const logo = page.locator('.' + brand + '-logo img');
            await expect(logo).toHaveCSS('object-fit', 'contain');
            const variant = theme === 'dark' ? brand + '-dark.webp' : brand + '.webp';
            const [width, height] = await logo.evaluate(async (el, filename) => {
              const variantImage = new Image();
              variantImage.src = new URL(filename, el.src).href;
              await variantImage.decode();
              return [variantImage.naturalWidth, variantImage.naturalHeight];
            }, variant);
            expect(width).toBeGreaterThan(0);
            expect(height).toBe(width);
            if (theme === 'dark') await expect(logo).toHaveCSS('content', new RegExp(variant.replace('.', '\\.')));
          }
        }
        if (id === 'featured' || id === 'projects') await expectPact(page, id, theme);
        if (id === 'courses') {
          for (const asset of Object.values(issuerLogos)) {
            const url = typeof asset === 'string' ? asset : asset[theme];
            const logo = page.locator(`#courses .issuer-logo[src="${url}"]:visible`).first();
            await expectLogoImages(logo);
            await expect(logo).toHaveCSS('object-fit', 'contain');
            await expect(logo).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
            await expect(logo).toHaveCSS('border-width', '0px');
          }
        }
        if (id === 'projects' && theme === 'dark') {
          for (const strip of await page.locator('.project-logos').all()) {
            await expect(strip).toHaveCSS('background-image', 'none');
            await expect(strip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          }
          await page.screenshot({ path: testInfo.outputPath('dark-theme.png'), fullPage: true });
        }
        if (mobile && theme === 'light') {
          const fields = page.locator('#language:visible, #framework:visible, #project-search:visible');
          for (const field of await fields.all()) {
            expect(await field.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
          }
          const targets = page.locator('.nav a:visible, .nav button:visible, #language, .hero-note a:visible, .card-links a:visible');
          for (const target of await targets.all()) {
            const bounds = await target.boundingBox();
            expect(bounds.width).toBeGreaterThanOrEqual(44);
            expect(bounds.height).toBeGreaterThanOrEqual(44);
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
        expect(audit.violations, [lang, id, theme].join(' / ')).toEqual([]);
      }
    }
    expect(mediaRequests).toEqual([]);
  });
}

async function checkBrandOpening(page, browser, baseURL, home) {
  await page.context().addInitScript(() => {
    window.sawBrandOpening = false;
    document.addEventListener('animationstart', event => {
      if (!event.target.matches('.brand-intro')) return;
      const style = getComputedStyle(event.target);
      if (style.visibility === 'visible' && style.pointerEvents === 'none' && Number(style.opacity) > 0) {
        window.sawBrandOpening = true;
      }
    });
  });
  const intro = page.locator('.brand-intro');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(home);
  await expect.poll(() => page.evaluate(() => window.sawBrandOpening)).toBe(true);
  await expect(intro).toHaveAttribute('aria-hidden', 'true');
  const markParts = intro.locator('svg use');
  await expect(markParts).toHaveCount(2);
  const favicon = await page.request.get('/favicon.svg');
  const official = await page.evaluate(svg => {
    const image = new DOMParser().parseFromString(svg, 'image/svg+xml');
    return Array.from(image.querySelectorAll('#monogram path'), path => path.getAttribute('d'));
  }, await favicon.text());
  expect(await markParts.evaluateAll(parts => parts.map(part =>
    document.querySelector('.brand-mark svg ' + part.getAttribute('href'))?.getAttribute('d')
  ))).toEqual(official);
  await expect(intro).toBeHidden();
  await page.reload();
  await expect(intro).toBeHidden();
  await page.locator('header nav a[href="#about"]').click();
  await page.locator('header nav a[href="#home"]').click();
  await expect(intro).toBeHidden();
  expect(await page.evaluate(() => window.sawBrandOpening)).toBe(false);

  for (const [entry, motion] of [['/#education', 'no-preference'], ['/?area=web', 'no-preference'], ['/', 'reduce']]) {
    const tab = await page.context().newPage();
    await tab.emulateMedia({ reducedMotion: motion });
    await tab.goto(entry);
    await expect(tab.locator('html')).not.toHaveClass(/brand-opening/);
    await expect(tab.locator('.brand-intro')).toBeHidden();
    expect(await tab.evaluate(() => window.sawBrandOpening)).toBe(false);
    await tab.close();
  }
  const noRouter = await page.context().newPage();
  await noRouter.route('**/pages.js?*', route => route.abort());
  await noRouter.goto(home);
  await expect(noRouter.locator('html')).not.toHaveClass(/paged/);
  await expect.poll(() => noRouter.evaluate(() => window.sawBrandOpening)).toBe(true);
  await expect(noRouter.locator('.brand-intro')).toBeHidden();
  await expect(noRouter.locator('#home h1')).toBeVisible();
  await noRouter.close();
  const staticPage = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await staticPage.goto(home);
  await expect(staticPage.locator('.brand-intro')).toBeHidden();
  await expect(staticPage.locator('#home h1')).toBeVisible();
  await staticPage.close();
}

test('language navigation, project destinations and agent index', async ({ page, request, browser, baseURL }, testInfo) => {
  await checkBrandOpening(page, browser, baseURL, testInfo.project.name === 'mobile' ? '/en/#home' : '/');
  await page.goto('/');
  await page.locator('#language').selectOption('en');
  await expect(page).toHaveURL(/\/en\/$/);
  await page.locator('#language').selectOption('pt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await visitView(page, 'projects');
  const projects = await page.locator('.project-card').evaluateAll(cards =>
    cards.map(card => [...card.querySelectorAll('.card-links a')].map(link => link.href)));
  const links = projects.flat();
  expect(links).toHaveLength(48);
  expect(new Set(links).size).toBe(48);
  const repositories = {
    baccariqa: [
      'langchain-grounding-tests', 'detox-react-native-lifecycle', 'playwright-accessibility',
      'k6-api-performance', 'codeceptjs-web-flows', 'espresso-android-intents',
      'playwright-checkout-quality', 'playwright-embedded-integrations', 'cypress-catalog-quality',
      'pytest-api-booking', 'java-wiremock-shipping', 'robot-selenium-checkout', 'karate-api-catalog',
      'cypress-serverest', 'robot-selenium-demo', 'selenium-test-checkout-automation',
    ],
    brunobaccari: [
      'postman-newman-http-contracts', 'robot-appium-android-cart', 'pact-api-contracts',
      'pytest-openrouter-evals', 'maestro-android-checkout', 'selenium-saucedemo-tests',
      'serverest-cypress', 'RobotFramework-Appium-Flutter-Demo',
    ],
  };
  for (const [owner, names] of Object.entries(repositories)) {
    for (const name of names) {
      const repository = `https://github.com/${owner}/${name}`;
      expect(projects).toContainEqual([repository, repository + '/actions']);
    }
  }
  const response = await request.get('/llms.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  const index = await response.text();
  expect(index).toMatch(/^# Bruno Baccari/);
  for (const link of links.filter(url => !url.endsWith('/actions'))) expect(index).toContain(`](${link})`);
});

test('browser language, manual choice and persistent color themes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ locale: 'en-US', colorScheme: 'dark', baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page).toHaveURL(new URL('/', baseURL).href);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.goto('/?area=mobile#projects');
  await expect(page).toHaveURL(/\/en\/\?area=mobile#projects$/);
  await expectView(page, 'projects');
  await expect(page.locator('.project-card:visible')).toHaveCount(5);
  expect(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme)).toBe('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'system');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('.theme-toggle')).toHaveAttribute('data-current', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.theme-toggle')).toHaveAttribute('data-current', 'dark');
  await page.locator('.theme-toggle').click();
  await page.reload();
  await expect(page.locator('.theme-toggle')).toHaveAttribute('data-current', 'light');
  expect(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme)).toBe('light');
  await page.locator('#language').selectOption('pt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.emulateMedia({ colorScheme: 'light' });
  expect(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme)).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme)).toBe('light');
  const home = page.url();
  const entriesBeforeSkip = await page.evaluate(() => history.length);
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page).toHaveURL(home);
  expect(await page.evaluate(() => history.length)).toBe(entriesBeforeSkip);
  await page.locator('header nav a[href="#about"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#about-title')).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(home);
  await expectView(page, 'home');

  await page.locator('#language').selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.goBack();
  await expect(page).toHaveURL(home);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('#language')).toHaveValue('pt');
  await page.reload();
  await expect(page).toHaveURL(home);
  await expect(page.locator('#language')).toHaveValue('pt');
  await page.goForward();
  await expect(page.locator('#language')).toHaveValue('en');

  await page.goto('/?lang=pt&area=api#projects');
  const shared = page.url();
  await page.locator('#language').selectOption('en');
  await expect(page).toHaveURL(/\/en\/\?area=api#projects$/);
  await page.goBack();
  await expect(page).toHaveURL(shared);
  await expect(page.locator('#language')).toHaveValue('pt');
  await expect(page.locator('.project-card:visible')).toHaveCount(5);
  const freshVisit = await context.newPage();
  await freshVisit.goto('/');
  await expect(freshVisit.locator('#language')).toHaveValue('en');
  await context.close();
});
