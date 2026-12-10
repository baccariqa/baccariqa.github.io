# Portfólio de Bruno Baccari

[Site em português](https://baccariqa.github.io/) · [English README](README.en.md)

Portfólio bilíngue de QA com projetos, código e evidências de execução. A capa reúne o retrato colorido fornecido por Bruno, seus canais de contato e o currículo no idioma da página.

## Navegação e aparência

A barra inferior tem cinco destinos e respeita a área segura do iPhone. No celular, a navegação mostra uma seção por vez e a rolagem acompanha o documento. A partir de 768 px, a capa ganha duas colunas e o catálogo usa a largura adicional. Os títulos usam Manrope e os textos, DM Sans. O monograma autoral combina a letra B com um sinal de verificação. O bug, o check, a seta e o símbolo de código compartilham uma textura SVG. Cada desenho balança no próprio eixo em momentos diferentes. Os pontos marcam posições fixas no fundo. Com Reduzir Movimento, a textura fica parada. Divisórias, contornos de cartões e controles compartilham as variáveis de estilo em `public/styles.css`. Na capa e na aba Sobre, o recorte da foto acompanha o mouse ou o dedo em até 4 px na horizontal e 3 px na vertical. Ele volta ao centro no fim do gesto e permanece parado com a preferência Reduzir Movimento.

Projetos abre `#needs`. Escolher Web, APIs, mobile, IA ou performance abre `#projects` com a área selecionada. Ver todos abre o catálogo completo e `#featured` abre os destaques. A URL preserva os filtros de área (`area`), tecnologia (`stack`) e busca (`q`) ao compartilhar ou trocar de idioma. Voltar e Avançar restauram a seção e seus filtros.

Na primeira visita, `/` abre em português e `/en/` em inglês. Na raiz, links com filtros ou âncoras seguem o idioma do navegador até que o visitante salve uma preferência no seletor. `/?lang=pt` seleciona português explicitamente. O tema acompanha o sistema até a escolha manual. As duas versões mantêm o conteúdo e os links disponíveis sem JavaScript.

Na primeira visita pela capa, o monograma aparece por cerca de meio segundo e se fecha ao primeiro gesto. O site abre diretamente no conteúdo ao seguir um link interno, retornar na mesma aba ou ativar Reduzir Movimento.

A barra inferior acompanha a aba ativa com um traço. Ao abrir “Como organizo um teste”, uma linha liga Contexto, Execução e Evidência. Na grade da UNIP, a seta indica qual semestre está aberto. Com Reduzir Movimento, esses controles mostram o estado final imediatamente.

## Editar o conteúdo

- Edite o texto, os projetos e seus links em `public/index.html` e `public/en/index.html`. A aba Cursos usa `data/linkedin-learning.json` e organiza os registros por data de emissão, do mais recente ao mais antigo. As imagens das instituições ficam em `public/assets/issuers/`. O arquivo `data/learning-issuers.json` associa cada imagem ao nome do emissor.
- Edite a experiência, a formação e os demais dados do currículo em `data/resume.json`. O build combina esses dados com os cursos e gera dois PDFs em coluna única, com texto selecionável e títulos estruturados para leitura por sistemas de recrutamento (ATS). [Currículo PT-BR](public/cv/Bruno_Baccari_QA_PTBR.pdf) · [Currículo EN](public/cv/Bruno_Baccari_QA_EN.pdf).
- Na capa, **Explorar projetos** abre a escolha por área e **Sobre mim** leva ao perfil. A aba Cursos começa pela graduação na UNIP e segue com os certificados por ano. A âncora `#education` abre a formação nessa aba e `#ambev-cora` abre a alocação em Preços na Trajetória.
- A grade da graduação fica em `data/degree-curriculum.json`. Ao expandir a grade, o visitante escolhe um dos oito semestres para ler suas disciplinas. Cada semestre referencia as disciplinas pelo nome em português. O catálogo guarda a tradução do nome e uma explicação editorial em cada idioma. `npm run build` atualiza a grade nas duas páginas.
- A tipografia e os temas ficam em `public/styles.css`. A navegação responsiva fica em `public/pages.css` e `public/pages.js`. O catálogo usa `public/catalog.css` e `public/site.js`, e os destaques usam `public/featured.css`. As transições usam uma cópia local do Motion 15.0.2 sob licença MIT. [Créditos visuais e licenças](ASSETS.md).

### Importar cursos e certificações do LinkedIn

Passe o ZIP oficial ou a pasta com os CSVs no idioma dos títulos. Se houver apenas uma exportação, omita a outra opção. Execute o comando na raiz do repositório.

```bash
python scripts/import_linkedin_learning.py --pt "exportacao-pt.zip" --en "exportacao-en"
```

O importador local lê apenas cursos e certificações e combina os registros com `data/linkedin-learning.json`. Conserva títulos oficiais, emissor, datas e links públicos disponíveis. As descrições em `description.pt` e `description.en` e a página de conteúdo em `syllabus` aparecem na aba Cursos e são preservadas na próxima importação. Quando há texto em um único idioma, as duas versões exibem o original. Dados de contato e IDs privados ficam fora da base publicada. Revise as alterações no JSON antes de gerar o site e os PDFs.

## Gerar e verificar

Com Node 24 e Python 3, execute na raiz do repositório.

```bash
npm ci
npx playwright install chromium
npm run build
python -m unittest discover -s tests -p "test_*.py"
python scripts/summary.py --self-test
npm test
```

Para navegar no resultado, rode `python -m http.server 8771 --bind 127.0.0.1 --directory public` e abra `http://127.0.0.1:8771`.

## Publicação

A CI valida os dados, gera os dois HTMLs e PDFs e executa oito testes Playwright em Chromium, nos tamanhos mobile e desktop, com os dois idiomas e verificações de acessibilidade por axe. Falhas, testes pulados ou um relatório incompleto bloqueiam o deploy. Os relatórios e os traces de falha ficam disponíveis por 14 dias.

Em pushes para `main` ou execuções manuais, o GitHub Pages publica o mesmo artefato de `public/` que passou nos testes. Depois do deploy, o workflow compara os arquivos servidos com os hashes SHA-256 do build, incluindo os currículos, o avatar e o SVG do Pact. [Workflow do portfólio](.github/workflows/pages.yml) · [Documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

Os três projetos em destaque têm estudos de caso em `/casos/` e `/en/cases/`. Cada artigo liga o código e a execução à descrição dos testes e seus limites. Edite `data/case-studies.json` e execute `npm run build` para gerar as seis páginas e o sitemap. As oito URLs canônicas usam `hreflang`, com dados estruturados `ProfilePage` e `Person` nos perfis e `TechArticle` nos casos. Ao atualizar as evidências, revise o índice em `public/llms.txt`. [Proposta llms.txt](https://llmstxt.org/) · [Orientações do Google sobre recursos de IA na busca](https://developers.google.com/search/docs/appearance/ai-features).
