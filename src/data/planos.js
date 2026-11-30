// Planos e preços. Para mudar um valor, edite aqui: a página e a troca mensal/anual usam estes dados.
export const WHATSAPP = 'https://wa.me/5595991765424';

export const PLANOS = [
  {
    nome: 'Balcão Agro',
    para: 'Loja agropecuária, oficina de máquina e prestador de serviço agrícola.',
    mensal: 'R$ 89',
    anual: 'R$ 74',
    notaMensal: 'Cobrado mês a mês',
    notaAnual: 'R$ 890 por ano',
    itens: [
      '300 documentos por mês: NFC-e, NF-e ou NFS-e',
      'Ordem de serviço com peça e mão de obra',
      'Caixa com turno, estoque, inventário e devolução',
      'Contas a pagar e a receber',
      '3 usuários e 1 CNPJ'
    ],
    destaque: false
  },
  {
    nome: 'Fazenda',
    para: 'Produtor rural e agroindústria de grão, pecuária, fruticultura ou mandioca.',
    mensal: 'R$ 289',
    anual: 'R$ 240',
    notaMensal: 'Cobrado mês a mês',
    notaAnual: 'R$ 2.890 por ano',
    itens: [
      'Tudo do Balcão Agro, com 1.000 documentos por mês',
      'Custo real do insumo com frete, seguro e impostos',
      'Depósito por fazenda, com estoque separado',
      'Razão, balancete, balanço, DRE e conciliação',
      '8 usuários e 1 CNPJ'
    ],
    destaque: true,
    selo: 'Mais escolhido'
  },
  {
    nome: 'Agroindústria',
    para: 'Quem tem mais de um CNPJ, revenda de insumo ou beneficiamento.',
    mensal: 'R$ 690',
    anual: 'R$ 575',
    notaMensal: 'Cobrado mês a mês',
    notaAnual: 'R$ 6.900 por ano',
    itens: [
      'Tudo do Fazenda, com 4.000 documentos por mês',
      'Piscicultura inclusa',
      'Até 3 CNPJs',
      '25 usuários'
    ],
    destaque: false
  }
];

export const MODULO_PISCICULTURA = {
  preco: '+ R$ 249 por mês',
  texto: 'Por cima de qualquer plano: ciclo, biometria, trato recomendado, ração puxando o estoque e custo por kg. Já incluso no Agroindústria.'
};

export const GARANTIAS = [
  ['Sem taxa de implantação.', 'No anual você paga 10 meses e usa 12.'],
  ['Suporte de quem conhece o agro de Roraima.', 'Ajuda no certificado A1, na SEFAZ-RR e na inscrição municipal.']
];
