import { defineConfig } from 'astro/config';

// O site fica em https://eucj.github.io/gestao-safra/.
// Para gerar uma cópia servida na raiz (usada no artefato do claude.ai): npm run build:raiz
export default defineConfig({
  site: 'https://eucj.github.io',
  base: '/gestao-safra',
  compressHTML: true,
  build: {
    // a folha de estilo é uma só e pequena: vai junto do HTML e evita um pedido a mais
    inlineStylesheets: 'always'
  }
});
