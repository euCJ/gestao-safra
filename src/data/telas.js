// Tour pelas telas reais do sistema (seção Recursos).
// Cada área tem uma tela principal com até 3 pontos (x e y em % da imagem) e, se quiser, outras telas.
// As imagens ficam em src/assets/telas e são importadas em src/components/Recursos.astro pela chave `tela`.
// Fonte: prints do Millennium (Prints para a landing, 23/11/2026) e material de piscicultura (29/11/2026).

export const AREAS = [
  {
    id: 'caixa',
    nome: 'Frente de caixa',
    icone: 'caixa',
    tela: 'pdv',
    titulo: 'Frente de caixa · Ponto de venda',
    pontos: [
      { x: 27, y: 36, titulo: 'Estoque à vista no carrinho', texto: 'Cada item mostra o saldo do depósito antes de fechar a venda.' },
      { x: 74, y: 67, titulo: 'NFC-e na hora, se o cliente quiser', texto: 'Marque Emitir NFC-e e o cupom sai autorizado. Sem marcar, a nota pode ser emitida depois.' },
      { x: 30, y: 95, titulo: 'A venda inteira pelo teclado', texto: 'Atalhos de F2 a F9 para buscar o produto, mudar a quantidade e fechar a venda.' }
    ],
    outras: [{ tela: 'vendasLista', nome: 'Lista de vendas' }]
  },
  {
    id: 'notas',
    nome: 'Nota fiscal',
    icone: 'nota',
    tela: 'notaAvulsa',
    titulo: 'Contabilidade · Nota avulsa',
    pontos: [
      { x: 79, y: 25, titulo: 'Cliente com limite de crédito', texto: 'O carrinho mostra o limite do cliente e quanto ainda está disponível.' },
      { x: 67, y: 43, titulo: 'Fiscal em cada linha', texto: 'Cada item tem o próprio ajuste fiscal, com o saldo em estoque ao lado.' },
      { x: 24, y: 70, titulo: 'Dados da NF-e antes de transmitir', texto: 'Tipo da nota, natureza da operação, transportadora e volumes na mesma tela.' }
    ],
    outras: [{ tela: 'sefaz', nome: 'Notas emitidas fora do sistema' }]
  },
  {
    id: 'compras',
    nome: 'Compras',
    icone: 'compra',
    tela: 'faturas',
    titulo: 'Compras · Faturas de compra',
    pontos: [
      { x: 83, y: 10, titulo: 'A compra entra pelo XML', texto: 'Frete, seguro e impostos da nota do fornecedor vão para o custo de cada item.' },
      { x: 73, y: 28, titulo: 'Situação de cada fatura', texto: 'Lançada ou cancelada, com a data da nota e a data do lançamento.' },
      { x: 86, y: 27, titulo: 'XML e etiquetas pela linha', texto: 'Baixe o XML e imprima as etiquetas de código de barras da própria fatura.' }
    ],
    outras: []
  },
  {
    id: 'estoque',
    nome: 'Estoque',
    icone: 'estoque',
    tela: 'saldos',
    titulo: 'Estoque · Saldos',
    pontos: [
      { x: 53, y: 27, titulo: 'Saldo por depósito', texto: 'Cada item no seu depósito, que pode ser um por fazenda ou unidade.' },
      { x: 76, y: 27, titulo: 'Custo médio e valor', texto: 'Quantidade, custo médio e valor em estoque de cada item.' },
      { x: 9, y: 58, titulo: 'Lotes, séries e etiquetas', texto: 'Lote e validade para defensivo e vacina, com etiqueta de código de barras.' }
    ],
    outras: []
  },
  {
    id: 'financeiro',
    nome: 'Financeiro',
    icone: 'fin',
    tela: 'receber',
    titulo: 'Financeiro · Contas a receber',
    pontos: [
      { x: 92, y: 11, titulo: 'Posição em qualquer data', texto: 'Veja como estavam as contas no dia que você escolher.' },
      { x: 65, y: 20, titulo: 'Vencido em destaque', texto: 'Quanto já venceu e quantas parcelas estão em atraso.' },
      { x: 68, y: 29, titulo: 'Por faixa de atraso', texto: 'Cada cliente em aberto separado em 1 a 30, 31 a 60, 61 a 90 e mais de 90 dias.' }
    ],
    outras: [
      { tela: 'pagar', nome: 'Contas a pagar' },
      { tela: 'conciliacao', nome: 'Conciliação bancária' },
      { tela: 'extrato', nome: 'Importar extrato (OFX ou CSV)' }
    ]
  },
  {
    id: 'relatorios',
    nome: 'Relatórios',
    icone: 'rel',
    tela: 'relVendas',
    titulo: 'Relatórios · Vendas',
    pontos: [
      { x: 31, y: 11, titulo: 'Período em um clique', texto: 'Hoje, ontem, 7 dias, 30 dias, este mês ou o intervalo que quiser.' },
      { x: 26, y: 29, titulo: 'Comparado ao período anterior', texto: 'Venda líquida, quantidade e ticket médio com a variação sobre o período anterior.' },
      { x: 91, y: 19, titulo: 'Exporta para Excel e PDF', texto: 'O relatório sai pronto para mandar ao contador ou ao sócio.' }
    ],
    outras: [{ tela: 'abc', nome: 'Matriz ABC-XYZ de produtos' }]
  },
  {
    id: 'peixe',
    nome: 'Piscicultura',
    icone: 'peixe',
    tela: 'painelCiclo',
    titulo: 'Piscicultura · Ciclo',
    pontos: [
      { x: 79, y: 28, titulo: 'Custo por kg do ciclo', texto: 'A ração de cada trato sai do estoque pelo preço pago e entra no custo do peixe.' },
      { x: 40, y: 42, titulo: 'Conversão e mortalidade', texto: 'Conversão alimentar, mortalidade e sobrevivência sem planilha.' },
      { x: 18, y: 70, titulo: 'A ração de hoje, calculada', texto: 'Quanto dar por dia e por trato, pela tabela de crescimento da espécie.' }
    ],
    outras: [{ tela: 'quadroCiclos', nome: 'Quadro dos ciclos' }]
  }
];

export const ICONES = {
  caixa: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V4h10v3M7 13h4"/>',
  nota: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  compra: '<path d="M4 5h2l2 11h10l2-8H7"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  estoque: '<path d="M3 9l9-5 9 5v10H3z"/><path d="M8 19v-6h8v6"/>',
  fin: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  rel: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  peixe: '<path d="M3 12c3-4 7-5.5 11-4.5L20 4v8l-6-3.5C10 9.5 6.5 10 4 13"/><path d="M4 12c3 4 7 5.5 11 4.5L20 20v-8"/>'
};
