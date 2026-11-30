# Gestão Safra

Landing do Gestão Safra, o ERP para loja agropecuária, fazenda e piscicultura. Feita com [Astro](https://astro.build).

Endereço: https://eucj.github.io/gestao-safra/

## Como publicar

Cada push na `main` dispara a Action **Publicar no GitHub Pages** (`.github/workflows/deploy.yml`). Ela instala as dependências, gera o site e publica. Ninguém precisa rodar build na própria máquina.

A mesma Action gera uma cópia servida na raiz (`dist-raiz`), usada para publicar o artefato no claude.ai.

## Onde mexer

| O que | Onde |
| --- | --- |
| Planos, preços e garantias | `src/data/planos.js` |
| Perguntas frequentes | `src/data/faq.js` |
| Palavras da faixa abaixo do herói | `src/data/faixa.js` |
| Telas do sistema clicável (Recursos) | `src/data/areas.js` |
| Textos e estrutura de cada seção | `src/components/*.astro` |
| Fotos (originais; o Astro gera AVIF e WebP em vários tamanhos) | `src/assets/fotos/` |
| Cores, fontes e espaçamentos | `src/styles/global.css` (tokens no topo) |
| Água do herói (WebGL) | `src/scripts/agua.js` |
| Splash 3D (three.js, carregado só quando aparece) | `src/scripts/splash.js` |
| Demais interações (rolagem, sistema, conversa, planos, dúvidas) | `src/scripts/pagina.js` |

## Rodar localmente (opcional)

```bash
npm install
npm run dev
```
