# Bruno Baccari's portfolio

[English website](https://baccariqa.github.io/en/) · [README em português](README.md)

A bilingual QA portfolio with public projects, source code and test runs. The home page includes the color portrait Bruno supplied, his contact links and the résumé in the selected language.

## Navigation and appearance

The bottom navigation has five destinations and leaves room for the iPhone safe area. On mobile, navigation shows one section at a time and the content scrolls with the document. At 768 px and above, the introduction has two columns and the catalog uses the extra width. Headings use Manrope and body text uses DM Sans. The original monogram combines a B with a check mark. The bug, check mark, arrow and code symbol share an SVG tile. Each rocks around its own center at a different point in the cycle. The dots stay in place. With reduced motion enabled, the texture stays still. Dividers, card edges and form controls share the design variables in `public/styles.css`. On the home and About pages, the portrait follows the pointer or a finger by up to 4 px horizontally and 3 px vertically. It settles back to center after the gesture and stays still when reduced motion is enabled.

Projects opens `#needs`. Choosing web, API, mobile, AI or performance opens `#projects` with the corresponding filter. View all opens the full catalog and `#featured` opens the highlights. URLs preserve area (`area`), technology (`stack`) and search (`q`) when shared or when switching languages. Browser Back and Forward restore the section and its filters.

On a first visit, `/` opens in Portuguese and `/en/` in English. Links to the root with filters or a fragment follow the browser language until the visitor saves a preference in the language selector. `/?lang=pt` explicitly selects Portuguese. The theme follows the system until the visitor chooses one. Both versions keep their content and links available without JavaScript.

The first visit through the home page opens with a brief monogram animation. Interacting dismisses it immediately. Deep links, returning visits in the same tab and reduced motion open directly on the content.

An indicator follows the active tab in the bottom navigation. Opening the test workflow connects its three stages, and an arrow marks the open semester in the degree curriculum. With reduced motion enabled, the controls show their final state immediately.

## Edit content

- Edit the text, projects and links in `public/index.html` and `public/en/index.html`. The Courses tab uses `data/linkedin-learning.json` and groups entries by issue year, newest first. Issuer images live in `public/assets/issuers/`. The file `data/learning-issuers.json` maps issuer names to their images.
- Edit work experience, education and the other résumé details in `data/resume.json`. The build combines them with the courses and generates two single-column PDFs with selectable text and structured headings for applicant tracking systems (ATS). [Portuguese résumé](public/cv/Bruno_Baccari_QA_PTBR.pdf) · [English résumé](public/cv/Bruno_Baccari_QA_EN.pdf).
- Typography and themes live in `public/styles.css`. Responsive navigation uses `public/pages.css` and `public/pages.js`. The catalog uses `public/catalog.css` and `public/site.js`, and featured projects use `public/featured.css`. Transitions use a locally served copy of Motion 15.0.2 under the MIT license. [Artwork credits and licenses](ASSETS.md).

### Import LinkedIn courses and certifications

Supply the official ZIP or the directory containing the CSV files, using the flag for the language of its titles. If only one export is available, omit the other flag. Run the command from the repository root.

```bash
python scripts/import_linkedin_learning.py --pt "export-pt.zip" --en "export-en"
```

The local importer reads only courses and certifications and merges the records into `data/linkedin-learning.json`. It retains official titles, issuers, dates and public links when available. When a title exists in only one language, both versions display the original. The published data excludes contact details and private IDs. Review the JSON changes before building the site and PDFs.

## Build and test

Run from the repository root with Node 24 and Python 3.

```bash
npm ci
npx playwright install chromium
npm run build
python -m unittest discover -s tests -p "test_*.py"
python scripts/summary.py --self-test
npm test
```

To browse the result, run `python -m http.server 8771 --bind 127.0.0.1 --directory public` and open `http://127.0.0.1:8771`.

## Deployment

CI validates the data, builds the two HTML pages and PDFs, and runs eight Playwright tests in Chromium at mobile and desktop sizes. These cover both languages and include axe accessibility checks. A failure, skipped test or incomplete report blocks deployment. Reports and failure traces are retained for 14 days.

On pushes to `main` and manual runs, GitHub Pages publishes the same `public/` artifact that passed testing. After deployment, the workflow compares the served files against the build's SHA-256 hashes, including the résumés, portrait avatar and Pact SVG. [Portfolio workflow](.github/workflows/pages.yml) · [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

The three featured projects have case studies under `/casos/` and `/en/cases/`. Each article links source code and a specific run to its test scope and limitations. Edit `data/case-studies.json` and run `npm run build` to regenerate all six articles and the sitemap. The eight canonical URLs use reciprocal `hreflang`, with `ProfilePage` and `Person` on the profiles and `TechArticle` on the case studies. Review `public/llms.txt` when the evidence changes. [llms.txt proposal](https://llmstxt.org/) · [Google guidance on AI features in search](https://developers.google.com/search/docs/appearance/ai-features).
