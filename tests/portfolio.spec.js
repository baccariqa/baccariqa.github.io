const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

for (const [path, lang, ai, all] of [['/', 'pt-BR', 'IA', 'Todos'], ['/en/', 'en', 'AI', 'All']]) {
  test(`catalog, filters and accessibility: ${lang}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    const portrait = page.locator('.hero img.hero-art');
    await expect(portrait).toHaveAttribute('src', '/assets/bruno-baccari.webp');
    await expect.poll(() => portrait.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const resume = page.locator('.hero .resume-link');
    const resumePath = '/cv/Bruno_Baccari_QA_' + (lang === 'en' ? 'EN' : 'PTBR') + '.pdf';
    await expect(resume).toHaveAttribute('href', resumePath);
    const pdf = await page.request.get(resumePath);
    expect(pdf.ok()).toBe(true);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');

    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    await expect(page.locator('.skip')).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await page.locator('.hero .button[href="#featured"]').click();
    await expect(page.locator('#featured .feature').first()).toBeInViewport();
    const disclosure = page.locator('.board details').first();
    const summary = disclosure.locator('summary');
    await summary.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(summary).toBeFocused();
    expect(await summary.evaluate(el => el.matches(':focus-visible') &&
      getComputedStyle(el).outlineStyle !== 'none' && parseFloat(getComputedStyle(el).outlineWidth) > 0)).toBe(true);
    const wasOpen = await disclosure.evaluate(el => el.open);
    await page.keyboard.press('Enter');
    await expect(disclosure).toHaveJSProperty('open', !wasOpen);
    await page.keyboard.press('Enter');
    await expect(disclosure).toHaveJSProperty('open', wasOpen);

    await expect(page.locator('.theme-toggle')).toHaveCount(1);
    await expect(page.locator('#language')).toHaveValue(lang === 'en' ? 'en' : 'pt');
    await expect(page.locator('.timeline > li')).toHaveCount(4);
    await expect(page.locator('.timeline h3')).toHaveText(['Mouts TI', 'Blis AI', 'MB Labs', 'BRK Ambiental']);
    await expect(page.locator('.career-attachment')).toHaveCount(4);
    await expect(page.locator('.education .company-logo img')).toHaveCount(1);
    const canonical = `https://baccariqa.github.io${path}`;
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('link[hreflang="pt-BR"]')).toHaveAttribute('href', 'https://baccariqa.github.io/');
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', 'https://baccariqa.github.io/en/');
    await expect(page.locator('link[rel="describedby"]')).toHaveAttribute('href', '/llms.txt');
    const profile = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(profile).toMatchObject({ '@type': 'ProfilePage', url: canonical, inLanguage: lang,
      mainEntity: { '@type': 'Person', '@id': 'https://baccariqa.github.io/#bruno-baccari', name: 'Bruno Baccari',
        sameAs: ['https://github.com/baccariqa', 'https://www.linkedin.com/in/baccari/'] } });
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    await expect(page.locator('.project-card:visible')).toHaveCount(24);
    await expect(page.locator('.project-card .project-logos')).toHaveCount(24);
    for (const logo of await page.locator('.project-logos img, .feature-logo, .company-logo img, .career-attachment img').all()) {
      await logo.scrollIntoViewIfNeeded();
      await expect.poll(() => logo.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
      await expect(logo).toHaveAttribute('alt', '');
    }
    for (const section of ['#featured', '#projects']) {
      const pact = page.locator(section + ' img[src$="/pact.svg"]');
      await expect(pact).toHaveCount(1);
      await expect(pact).toHaveCSS('object-fit', 'contain');
      await expect(pact).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(pact).toHaveCSS('filter', 'none');
      const paintedWidth = await pact.evaluate(img => {
        const style = getComputedStyle(img);
        const width = img.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        const height = img.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        return Math.min(width, height * img.naturalWidth / img.naturalHeight);
      });
      expect(paintedWidth).toBeGreaterThanOrEqual(65);
    }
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
    await page.locator('.needs a[href="?area=ai#projects"]').click();
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.locator('#language').selectOption(lang === 'en' ? 'pt' : 'en');
    await expect(page.locator('.project-card:visible')).toHaveCount(2);
    await page.locator('#language').selectOption(lang === 'en' ? 'en' : 'pt');
    await page.locator('#reset-filters').click();
    await page.locator('.nav-contact').click();
    await expect(page.locator('#contact')).toBeInViewport();
    await expect(page.locator('#contact .button')).toHaveAttribute('href', 'https://www.linkedin.com/in/baccari/');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.locator('.board').evaluate(el => getComputedStyle(el).animationName)).toBe('none');
    if (testInfo.project.name === 'mobile') {
      await page.setViewportSize({ width: 320, height: 740 });
      for (const field of ['#language', '#framework', '#project-search']) {
        expect(await page.locator(field).evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
      }
      for (const target of await page.locator('.nav a, .nav button, #language, .hero-note a, .card-links a').all()) {
        const bounds = await target.boundingBox();
        expect(bounds.width).toBeGreaterThanOrEqual(44);
        expect(bounds.height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(audit.violations).toEqual([]);
    await page.locator('.theme-toggle').click();
    await expect(page.locator('.theme-toggle')).toHaveAttribute('data-current', 'dark');
    for (const pact of await page.locator('img.pact-logo').all()) {
      await expect(pact).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(pact).toHaveCSS('filter', 'invert(1)');
    }
    for (const strip of await page.locator('.project-logos').all()) {
      expect(await strip.evaluate(el => getComputedStyle(el).backgroundImage)).toBe('none');
      expect(await strip.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    }
    await page.screenshot({ path: testInfo.outputPath('dark-theme.png'), fullPage: true });
    const darkAudit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(darkAudit.violations).toEqual([]);
  });
}

test('language navigation, project destinations and agent index', async ({ page, request }) => {
  await page.goto('/');
  await page.locator('#language').selectOption('en');
  await expect(page).toHaveURL(/\/en\/$/);
  await page.locator('#language').selectOption('pt');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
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
  await page.goto('/?area=mobile#projects');
  await expect(page).toHaveURL(/\/en\/\?area=mobile#projects$/);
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
  await context.close();
});
