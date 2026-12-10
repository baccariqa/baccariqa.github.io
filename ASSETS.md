# Portfolio assets

## Portrait and visual identity

Bruno supplied the color photograph used to create the [transparent portfolio avatar](public/assets/bruno-avatar.webp). The cutout keeps the original photographic RGB values for every visible pixel, with a separate alpha mask for the silhouette. CSS feathers the lower torso. The [photograph with its original background](public/assets/bruno-baccari.webp) is also used in the About section and social previews.

The original [B and check mark monogram](public/favicon.svg) is shared by the favicon and the site header. The [static background pattern](public/assets/qa-field.svg) repeats small QA symbols in both themes.

## Typography and motion

The site serves Latin WOFF2 subsets of [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) for headings and [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) for body text. The résumé PDFs embed DM Sans. Both families use the SIL Open Font License 1.1. [Manrope license](public/assets/fonts/manrope-OFL.txt) · [DM Sans license](public/assets/fonts/dmsans-OFL.txt).

The [locally bundled Motion mini module](public/assets/vendor/motion-mini.js) animates section changes, catalog updates and featured project entrances. It contains Motion 15.0.2 and its dependencies. The MIT notices for Motion B.V. and Framer B.V. accompany the bundle. [Included versions and license text](public/assets/vendor/motion-LICENSE.txt).

Logos identify tools used by the linked projects. They are served locally at their original aspect ratio. The original framework artwork was retrieved on 2026-10-07.

## Framework repositories

Original artwork, downloaded without redrawing or recoloring.

- Robot Framework uses the [official black SVG](https://raw.githubusercontent.com/robotframework/visual-identity/main/logo/robot-framework.svg) on light surfaces and the [official white PNG](https://raw.githubusercontent.com/robotframework/visual-identity/main/logo/robot-framework-white.png) on dark surfaces. Both marks are unmodified.
- `appium-color.svg`: [official repository asset](https://raw.githubusercontent.com/openjs-foundation/artwork/main/projects/appium/appium-icon-color.svg).
- `codeceptjs-color.svg`: [official repository asset](https://raw.githubusercontent.com/codeceptjs/codeceptjs.github.io/master/logo/icon-violet.svg).
- `pytest.svg`: [official repository asset](https://raw.githubusercontent.com/pytest-dev/design/master/pytest_logo/pytest_logo_notext.svg).
- `selenium.svg`: [official repository asset](https://raw.githubusercontent.com/SeleniumHQ/heroku-selenium/2f66891ba030d3aa1f36ab1748c52ba4fb4e057d/selenium-green.svg).
- Cypress uses the original color SVG logomarks from the [official press kit](https://www.cypress.io/press-kit/Cypress-Logos.zip). The dark-lettered version is shown on light surfaces and the white-lettered version on dark surfaces.
- `k6.svg`: [official repository asset](https://raw.githubusercontent.com/grafana/k6/master/assets/logo.svg).
- LangChain uses the upstream [light-surface SVG](https://raw.githubusercontent.com/langchain-ai/langchain/master/.github/images/logo-light.svg) and [dark-surface SVG](https://raw.githubusercontent.com/langchain-ai/langchain/master/.github/images/logo-dark.svg).
- `postman.svg`: [Postman official brand asset](https://voyager.postman.com/logo/postman-logo-icon-orange.svg). The repository links to this official artwork CDN.

## Upstream project artwork

- `playwright.svg`: [upstream file](https://raw.githubusercontent.com/microsoft/playwright/main/packages/web/src/assets/playwright-logo.svg) — Apache-2.0.
- `detox.png` is the compact transparent PNG mark from the [official Detox website source](https://raw.githubusercontent.com/wix/Detox/master/website/static/img/logo.png), licensed under MIT.
- `maestro.svg` is the [official Maestro wordmark](https://maestro.dev/layout/maestro-logo.svg). Its original paths are displayed in black or white to suit the surface.
- `pact.png`: [upstream file](https://raw.githubusercontent.com/pact-foundation/docs.pact.io/master/website/docs/media/pact-logo.png) — official Pact project artwork.
- `pact.svg` uses the horizontal wordmark from the [Pact Foundation](https://github.com/pact-foundation/pact-logo/blob/0dc23433bdb995bb60c56b24a7695cd1b19c446e/media/logo.svg). Its original paths and aspect ratio are preserved. The mark is black in light mode and white in dark mode on the page surface. The SVG includes the upstream MIT notice.
- `wiremock.svg`: [upstream file](https://raw.githubusercontent.com/wiremock/wiremock.org/main/public/images/logos/wiremock/logo_square.svg) — official WireMock artwork.
- `espresso.png`: [upstream file](https://developer.android.com/static/images/training/testing/espresso.png) — Android Developers content, CC-BY-4.0; Google brand rights apply.
- `java.svg`: [upstream file](https://raw.githubusercontent.com/devicons/devicon/master/icons/java/java-original.svg) — Devicon MIT; Oracle brand rights apply.

Robot Framework® and its visual identity are registered trademarks of the Robot Framework ry (Robot Framework Foundation), used with permission under its visual identity license.

## Upstream license notices

### Robot Framework

Source: https://raw.githubusercontent.com/robotframework/visual-identity/main/LICENSE

```text
Robot Framework Visual Identity License
Version 2.0 – 4 June 2025

Copyright © Robot Framework ry (Robot Framework Foundation). All rights reserved.

1. Definitions
   “Licensed Materials” means the Robot Framework name, trademarks, word marks, logotypes, icons, colour palettes, slide templates, and any other brand or visual identity assets that are made available in the repository located at [https://github.com/robotframework/visual-identity](https://github.com/robotframework/visual-identity) (or its successor).
   “Robot Framework” means the open‑source test‑automation project whose governing body is the Robot Framework ry (Robot Framework Foundation) (RFF).
   “You” and “Your” means any individual or legal entity exercising the rights granted below.

2. Grant of licence
   Subject to the terms of this Licence, RFF hereby grants You a worldwide, royalty‑free, non‑exclusive, non‑transferable, revocable licence to reproduce and display the Licensed Materials solely for the following Permitted Uses:
   (a) to link to, refer to, or otherwise fairly describe Robot Framework in any medium;
   (b) to create presentations, blog posts, documentation, or other content whose primary purpose is to educate about, advocate for, or otherwise support Robot Framework;
   (c) to print the Licensed Materials on t‑shirts, stickers, or other swag that is distributed for free (not sold) within the Robot Framework community; and
   (d) any other use that has been expressly authorised in writing by RFF.

3. Conditions
   3.1. Integrity. The Licensed Materials must be used in un‑altered form. Purely technical resizing is permitted, provided the aspect ratio is preserved and all elements remain clearly legible.
   3.2. Attribution. Where practicable, You must include the following notice (or a local‑language equivalent) in a manner appropriate to the medium:
   “Robot Framework® and its visual identity are registered trademarks of the Robot Framework ry (Robot Framework Foundation), used with permission.”
   3.3. Non‑endorsement. You must not use the Licensed Materials in any manner that suggests Robot Framework or RFF is the source of, author of, or otherwise endorses Your product or service.
   3.4. No confusing similarity. You must not integrate the Licensed Materials, or any confusingly similar marks, into the name, logo, or branding of Your own software, company, product, domain name, or other offering.
   3.5. Relating to Robot Framework. The Licensed Materials must not be used in contexts unrelated to Robot Framework.

4. Prohibited uses
   Except to the extent expressly permitted in Section 2, You must not:
   (a) modify, recolour, distort, or create derivative works of the Licensed Materials;
   (b) sell, license, or otherwise commercialise products or services that prominently feature the Licensed Materials;
   (c) combine the Licensed Materials with any other trade mark so as to create a composite mark;
   (d) use the Licensed Materials in connection with unlawful, deceptive, or defamatory content; or
   (e) register or attempt to register any trade mark, domain name, social‑media handle, or company name containing “Robot Framework” or any confusingly similar term.

5. Permission for additional uses
   If You wish to make any use of the Licensed Materials not permitted by this Licence, You must obtain prior written consent from RFF by contacting:
   [executive.director@robotframework.org](mailto:executive.director@robotframework.org)

6. Revocation and termination
   RFF may revoke this Licence (in whole or in part) at any time upon written notice if RFF determines, in its sole discretion, that Your use violates this Licence or could harm the reputation or goodwill of Robot Framework. Upon termination or revocation, You must promptly discontinue all use of the Licensed Materials and, where feasible, remove them from any materials under Your control.

7. Trademark ownership
   Robot Framework® is a registered trade mark of RFF. Nothing in this Licence transfers any ownership of, or rights in, the Licensed Materials or any associated goodwill. All rights not expressly granted are reserved.

8. Disclaimer of warranties
   THE LICENSED MATERIALS ARE PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF NONINFRINGEMENT, MERCHANTABILITY, AND FITNESS FOR A PARTICULAR PURPOSE.

9. Limitation of liability
   IN NO EVENT SHALL RFF BE LIABLE FOR ANY CLAIM, DAMAGES, OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT, OR OTHERWISE, ARISING FROM OR IN CONNECTION WITH THE LICENSED MATERIALS OR THIS LICENCE.

10. Governing law and venue
    This Licence is governed by, and construed in accordance with, the laws of Finland, without regard to its conflict‑of‑law rules. Any dispute arising out of or relating to this Licence shall be subject to the exclusive jurisdiction of the courts located in Helsinki, Finland.

— End of Licence —

```

### pytest artwork

Source: https://raw.githubusercontent.com/pytest-dev/design/master/LICENSE

```text
Copyright (c) 2016-2017 Vasily Kuznetsov and others

This work is licensed under the Creative Commons
Attribution-ShareAlike 4.0 International License. To view a copy of
this license, visit http://creativecommons.org/licenses/by-sa/4.0/ or
send a letter to Creative Commons, PO Box 1866, Mountain View, CA
94042, USA.

```

### Devicon

Source: https://raw.githubusercontent.com/devicons/devicon/master/LICENSE

```text
The MIT License (MIT)

Copyright (c) 2015 konpa

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

```

### Detox

Source: https://raw.githubusercontent.com/wix/Detox/master/LICENSE

```text
The MIT License (MIT)

Copyright (c) Wix.com

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.


```

## Karate

`karate.svg`: [official Karate repository asset](https://raw.githubusercontent.com/karatelabs/karate/main/karate-core/src/main/resources/io/karatelabs/output/res/karate-logo.svg), MIT project; used to identify the framework.

## Theme controls

Earlier theme controls used [Radix Icons](https://github.com/radix-ui/icons/tree/main/packages/radix-icons/icons). The current controls use inline line drawings. The notice below records the earlier source.

```text
MIT License

Copyright (c) 2022 WorkOS

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```


## Company marks

The square profile images were retrieved from official profiles on 2026-10-07. Their original brand backgrounds are retained. Blis now uses its current official SVG icon. Marks belong to their respective owners.

- Mouts: https://www.linkedin.com/company/mouts/ (400 x 400 profile image).
- Blis AI uses the [official SVG icon](https://blisai.com/icon.svg) for the company identified by its [LinkedIn profile](https://www.linkedin.com/company/blisai/).
- MB Labs: https://www.linkedin.com/company/mblabs/ (400 x 400 profile image).
- Bruno Baccari supplied the full Versatile Soluções Tecnológicas mark used in the career timeline. Both versions retain the original blue symbol and lettering shapes from the 425 × 181 px image. The white background was removed. The dark version uses light lettering for contrast.
- Bruno Baccari supplied the 440 × 106 px InfoMais Online logo used in the career timeline. The two WebP variants use the artwork from his file for light and dark backgrounds.
- BRK: https://www.linkedin.com/company/brkambiental/ (100 x 100 profile image).

- UNIP: https://www.linkedin.com/school/166597/ (100 x 100 profile image shown in Bruno's education section, retrieved 2026-10-07).

## Course and certificate issuers

The marks in `public/assets/issuers/` identify the organizations named in Bruno's certification records. The files retain the original artwork and colors. Each organization's trademark rights remain with its owner.

- **Udemy** — `udemy.png` is the compact purple-and-black U displayed by the [official brand portal](https://brand.udemy.com/). Its [published icon](https://media.ffycdn.net/us/udemy/Gtn2nsEwbjd9DAp6bW87.png?width=128&rect=83.141955201412,17.502368407392,636.84838948297,636.84838948297&reference_width=800) was requested at 128 px with the portal's original crop.
- **Roverstack** — `roverstack.svg` is the [official vector icon](https://roverstack.io/favicon.svg) linked by the [school's website](https://roverstack.io/).
- **Alura** — `alura-light.svg` and `alura-dark.svg` use the arched A shown in the school's favicon. Each file isolates the original A path from the corresponding official wordmark and retains its black or white fill on a transparent canvas. [Grupo Alun brand assets](https://alun.com.br/assets/) · [Black artwork](https://alun.com.br/assets/logos/alura/alura-black.svg) · [White artwork](https://alun.com.br/assets/logos/alura/alura-white.svg) · [School favicon](https://www.alura.com.br/img/favicon.png).
- **LinkedIn** — `linkedin.png` and `linkedin-dark.png` are the original `LI-In-Bug.png` and `InBug-White.png` from the [official In logo kit](https://content.linkedin.com/content/dam/me/business/en-us/amp/xbu/linkedin-revised-brand-guidelines/logos/in-logo.zip), available through [LinkedIn Brand Downloads](https://brand.linkedin.com/downloads).
- **The Developer's Conference** — `tdc.png` is the [144 px icon](https://thedevconf.com/img/icones/apple-touch-icon-144-precomposed.png) published on the [conference website](https://thedevconf.com/tdc/2026/index.html).

On dark backgrounds, `udemy-dark.svg` uses the original purple uptick and white U paths from the [Udemy reversed wordmark](https://www.udemy.com/staticx/udemy/images/v7/logo-udemy-inverted.svg). `tdc-dark.svg` uses the color cube and white outline from the [conference's reversed logo](https://cdn.thedevconf.com.br/img/logo/logo-tdc-branco.svg), also used by its [navigation stylesheet](https://thedevconf.com/css/2026/geral.min.css). Both symbols retain the source artwork on a transparent canvas.

## Career attachments

Reviewed 2026-10-07. Trix and Syde links were attached to Bruno's MB Labs experience on [LinkedIn](https://www.linkedin.com/in/baccari/details/experience/). Bruno confirmed that he managed a Banco BMS fintech team from January 2025 until leaving MB Labs in March 2026, splitting responsibilities equally between QA and Product Owner. These sources describe the products; personal contributions are based on Bruno's account, not inferred from company marketing.

- Trix uses the original PNG bytes embedded in its [official positive logo](https://trix.com.br/wp-content/uploads/2021/09/TRIX_LOGO_POSITIVO.svg). On dark surfaces it uses the [official negative wordmark](https://trix.com.br/wp-content/uploads/2023/07/TRIX_LOGO_NEGATIVO_Prancheta-1-1536x595-1.png), trimmed of transparent margins and resized with alpha preserved.
- Syde: https://www.syngenta.com.br/nova-fintech-do-agro-syngenta-protecao-de-cultivos-lanca-conta-digital-que-oferece-pacote-completo — article linked from the existing LinkedIn attachment. Official vector logo from https://app.syde.agr.br/assets/img/login-welcome-logo.svg, displayed on its public login page. The article URL was retained from the attachment; direct server retrieval returned 403 during this review.
- Banco BMS uses the transparent [gold wordmark from its website](https://bmsscd.com.br/images/logo-bms.png), trimmed and resized for the light theme. The [earlier institutional SVG](https://bmsscd.com.br/wp-content/uploads/2024/08/logo-bms-2.svg) uses a gold symbol and light lettering on the dark theme. The [bank's website](https://bmsscd.com.br/) identifies BMS Sociedade de Crédito Direto.
- Ambev's blue wordmark was extracted from the embedded logo on page one of its [third-quarter 2026 earnings release](https://filemanager-cdn.mziq.com/published/c8182463-4b7e-408c-9d0f-42797662435e/3dd87ad9-1e38-4642-9267-a929b8d0a1b8). The white paper background was removed. The dark theme uses the [light wordmark](https://cdn-sites-assets.mziq.com/wp-content/themes/mziq_ambev_ri/img/logonova.png) from [Ambev Investor Relations](https://ri.ambev.com.br/), with the original transparency and proportions.
- BRK: https://diariodejustica.com.br/entenda-mudancas-no-layout-da-conta-de-agua-e-esgoto-em-limeira/ — published 2022-09-29, describes the Limeira rollout from October 3. Image credited to BRK: https://diariodejustica.com.br/wp-content/uploads/2022/09/fatura-nova.jpg. Bruno confirmed acceptance-testing participation and the team's delivery across all units in BRK's operating states; the article alone does not establish his role or nationwide scope.
