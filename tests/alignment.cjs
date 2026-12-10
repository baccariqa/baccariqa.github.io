const { expect } = require('@playwright/test');

async function expectSectionAlignment(page, id) {
  const deviations = await page.locator('[data-page="' + id + '"]').evaluate(async (view, id) => {
    await document.fonts.ready;
    const failures = [];
    function compare(label, first, second, tolerance = 1) {
      const delta = Math.abs(first - second);
      if (delta > tolerance) failures.push({ label, pixels: Number(delta.toFixed(2)) });
    }
    function firstLine(element) {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getClientRects()[0];
    }
    function centerY(rect) { return rect.top + rect.height / 2; }
    function compareMarks(rows, titleSelector) {
      for (const row of rows) {
        const title = row.querySelector(titleSelector);
        const mark = [...row.querySelectorAll('img, .company-initial')].find(el => el.getClientRects().length);
        compare(title.textContent, centerY(mark.getBoundingClientRect()), centerY(firstLine(title)), 2);
      }
    }

    const header = document.querySelector('.nav-inner').getBoundingClientRect();
    const bounds = (view.matches('.wrap') ? view : view.querySelector('.wrap')).getBoundingClientRect();
    compare('left gutter', bounds.left, header.left);
    compare('right gutter', bounds.right, header.right);
    const heading = view.querySelector('h1, h2').getBoundingClientRect();
    const wide = matchMedia('(min-width: 48rem)').matches;
    if (id === 'home' && !wide) {
      compare('centered home title', heading.left + heading.width / 2, bounds.left + bounds.width / 2);
    } else {
      compare('heading inset', heading.left, bounds.left);
    }
    if (id !== 'home') {
      const padding = parseFloat(getComputedStyle(view).paddingTop);
      compare('heading top inset', heading.top - view.getBoundingClientRect().top, padding);
    }

    if (id === 'courses') compareMarks(view.querySelectorAll('.course-row.with-logo'), '.course-title');
    if (id === 'experience') {
      compareMarks(view.querySelectorAll('.career-heading'), 'h3');
      compareMarks(view.querySelectorAll('.education-detail'), 'strong');
      if (wide) {
        for (const row of view.querySelectorAll('.timeline > li')) {
          const date = row.querySelector('.career-date');
          const title = row.querySelector('.career-heading h3');
          compare(date.textContent, centerY(firstLine(date)), centerY(firstLine(title)), 2);
        }
      }
    }
    if (id === 'projects') {
      const rowStarts = new Map();
      for (const card of view.querySelectorAll('.project-card:not([hidden])')) {
        const row = card.getBoundingClientRect().top;
        const title = card.querySelector('h3');
        const top = firstLine(title).top;
        if (!rowStarts.has(row)) rowStarts.set(row, top);
        compare(title.textContent, top, rowStarts.get(row));
      }
    }
    return failures;
  }, id);
  expect(deviations, 'Alignment in ' + id).toEqual([]);
}

module.exports = { expectSectionAlignment };
