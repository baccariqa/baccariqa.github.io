# Portfólio de Bruno Baccari

[Site](https://baccariqa.github.io/) · [English version](README.en.md)

Site estático em português e inglês, com projetos públicos de QA, filtros por área, busca e links para código e execuções. HTML, CSS e JavaScript; sem backend, formulário ou analytics. Fontes vêm do Google Fonts e a foto, do perfil público do GitHub.

## Editar e verificar

- `public/index.html` e `public/en/index.html`: conteúdo e projetos, equivalentes nos dois idiomas.
- `public/styles.css`: identidade visual e layouts responsivos.
- `public/site.js`: filtro e busca, sem chamadas de API.

```bash
python -m http.server 8771 --bind 127.0.0.1 --directory public
```

Abra `http://127.0.0.1:8771`. Para verificar com Node 24 e Python 3:

```bash
npm ci
npx playwright install chromium
npm test
```

O CI verifica os dois idiomas em desktop e mobile: filtros combinados, estado vazio, navegação, destinos dos links, overflow e axe. Oito testes; falha, skip ou relatório incompleto bloqueiam a publicação. Summary, JUnit, HTML e traces de falhas ficam nos artifacts por 14 dias. A verificação automatizada de acessibilidade não certifica conformidade completa.

Somente `public/` é publicado. Cada push em `main` passa pelas verificações antes do deploy. Depois, a pipeline compara o HTML, os assets, robots.txt e sitemap servidos no endereço público com os arquivos publicados.

SEO inclui canonical, hreflang, sitemap e ProfilePage/Person, com a mesma identidade nas duas versões e referências ao GitHub e LinkedIn. O conteúdo está no HTML, sem exigir execução de JavaScript para ler os projetos. Isso permite rastreamento, mas não comprova indexação nem garante posição em buscas ou recomendações de IA. [Orientação do Google sobre recursos de IA](https://developers.google.com/search/docs/appearance/ai-features).

[Publicação oficial do GitHub Pages por Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

`public/llms.txt` reúne identidade, fontes oficiais e o índice dos projetos para agentes compatíveis com a [proposta llms.txt](https://llmstxt.org/). As páginas apontam para ele com `rel="describedby"`. Ao alterar os projetos, atualize esse índice; ele não é um sinal de ranking garantido nem substitui o sitemap ou o acompanhamento de indexação no Search Console.

## Navegação e referências visuais

Filtros de área e tecnologia combinam com a busca. A URL guarda `area`, `stack` e `q`, inclusive ao trocar de idioma; Limpar filtros restaura o catálogo. Os atalhos por necessidade apontam para essa mesma busca. O contato está na abertura, no cabeçalho fixo e no final. Animações respeitam `prefers-reduced-motion`.

Referências visuais consultadas em 07/10/2026: [David Ho](https://dswho2.github.io/) (identidade e contato) e [Adam Lim](https://jung028.github.io/) (organização por especialidade). Layout e conteúdo próprios, preservando a paleta creme, azul e escuro.

Na entrada `/`, o idioma do navegador escolhe PT-BR para português e inglês para os demais idiomas. A escolha manual fica no localStorage; `/?lang=pt` força a versão portuguesa e `/en/` abre a inglesa diretamente. Query e fragmento são preservados. Sem JavaScript, ambas as páginas continuam disponíveis como HTML. O tema segue o sistema na primeira visita; um único botão alterna entre claro e escuro e guarda a escolha local. O seletor de idioma mostra a versão exibida. A trajetória profissional e a formação refletem os currículos publicados em `public/cv/`.

[Sagar Gupta](https://sagargupta.online/portfolio-react/) também serviu de referência para superfícies escuras em camadas e brilho ambiente.
