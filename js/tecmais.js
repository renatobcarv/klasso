// Dados comerciais da TEC Mais (tabelas de preço de dez/2026, 1ª parcela em 10/01/2027).
// Carregados por botão: a coordenação pode editar depois em Configurações › Produtos e no Kit de vendas.
// 28 parcelas em dois blocos de 14; valor "pagando até o dia 10" (pontualidade).
const tec = (id, nome, mat, b1, b2, b1d, b2d) => ({
  id, nome, tipo: 'tecnico', ativo: true, parcelas: 28, taxaMatricula: mat, valor: mat, mensalidade: b1,
  blocos: [{ n: 14, v: b1, depois: b1d }, { n: 14, v: b2, depois: b2d }],
  descricao: `Matrícula R$ ${mat} com kit (mochila, uniforme, apostila do 1º módulo e garrafa). Parcelas 1ª a 14ª: R$ ${b1} até o dia 10 (R$ ${b1d} depois). 15ª a 28ª: R$ ${b2} até o dia 10 (R$ ${b2d} depois).`,
});
export const PRODUTOS_TECMAIS = [
  tec('tm-enf-normal', 'Técnico em Enfermagem · Normal', 299, 339, 359, 390, 410),
  tec('tm-enf-especial', 'Técnico em Enfermagem · Especial', 99, 299, 339, 350, 390),
  tec('tm-adm-normal', 'Técnico em Administração · Normal', 299, 299, 319, 350, 370),
  tec('tm-adm-especial', 'Técnico em Administração · Especial', 99, 299, 319, 350, 370),
];

const R = (id, cat, titulo, texto) => ({ id: 'tm-' + id, cat, titulo, texto });
export const ROTEIROS_TECMAIS = [
  R('abertura', 'abertura', 'Enfermagem · Abertura', 'Oi, [nome], tudo bem? Me chamo [seu nome], sou consultor(a) educacional da TEC Mais, aqui em Valparaíso.\n\nA TEC Mais tem mais de 25 anos de mercado. Você demonstrou interesse no nosso Técnico em Enfermagem. Quero te explicar como funciona a formação e conhecer melhor seus objetivos profissionais. Você tem alguns minutinhos?\n\n(Se não puder falar, combine um horário específico para retornar.)'),
  R('qualif', 'qualificacao', 'Enfermagem · Qualificação e descoberta', 'Me conta uma coisa: você já trabalha na área da saúde ou seria seu primeiro passo nessa profissão?\n\n• O que despertou seu interesse pela enfermagem?\n• Você sempre teve vontade de trabalhar na saúde?\n• Atualmente você trabalha com o quê?\n• O que deseja conquistar profissionalmente nos próximos anos?\n• Já tentou começar essa formação antes? O que te impediu?\n• Como funciona sua rotina durante a semana?\n• Você pretende começar agora?\n\nUma pergunta por vez. Anote a motivação com as palavras do lead.'),
  R('conexao', 'qualificacao', 'Enfermagem · Conexão com o sonho', 'Pelo que você me contou, você está buscando [objetivo]. E imagina daqui a dois anos, concluindo sua formação. O que isso representaria para você?\n\nNão prometa emprego ou renda. Conecte possibilidades reais aos objetivos.'),
  R('curso', 'apresentacao', 'Enfermagem · Apresentação do curso', 'Nossa instituição é credenciada pelo Conselho Estadual de Educação (CEE) e tem mais de 25 anos de mercado. O Técnico em Enfermagem tem aproximadamente dois anos de formação, com aulas teóricas, práticas em laboratório e estágio supervisionado.\n\nTambém realizamos a Cerimônia do Jaleco. Trabalhamos com turmas reduzidas e você recebe o kit do estudante: mochila, uniforme, apostila do primeiro módulo e garrafa.\n\nAs aulas são às segundas, quartas e sextas, à noite. Esses horários funcionam para você?'),
  R('valor', 'apresentacao', 'Enfermagem · Valor antes do preço', 'Na enfermagem, é fundamental ter conhecimento, prática e segurança. Considerando o que você me contou sobre [objetivo], nossa proposta é oferecer uma formação que te ajude a construir esse futuro.\n\nAté aqui, o curso atende ao que você está buscando?'),
  R('oferta', 'fechamento', 'Enfermagem · Oferta (turma de janeiro)', 'Agora vamos falar do investimento, sem rodeios.\n\nA matrícula fica por R$ 299, com o kit do estudante incluso. A mensalidade é de R$ 390, mas pagando até o dia 10 você tem R$ 51 de desconto de pontualidade, ficando por R$ 339 por mês.\n\nOu seja, na prática, R$ 339 por mês, pagando em dia, para construir sua formação na área da saúde em aproximadamente dois anos.\n\nEsse investimento faz sentido para você, considerando o que deseja conquistar?\n\n(Da 15ª à 28ª parcela: R$ 359 até o dia 10. Confirme o total no contrato.)'),
  R('fecha', 'fechamento', 'Enfermagem · Fechamento', '[Nome], pelo que conversamos, você deseja [objetivo], gostou da formação e os horários funcionam para sua rotina. Vamos realizar sua matrícula?\n\nSe aceitar: Excelente! Vou realizar seu cadastro, gerar seu contrato e encaminhar o link de pagamento pelo WhatsApp. Qual forma de pagamento você prefere: Pix, cartão, débito ou boleto?\n\nAguarde a resposta depois de perguntar. Se não fechar, combine data e horário de retorno.'),
  R('obj-caro', 'objecoes', 'Está caro', 'O que pesa mais hoje: a matrícula ou o compromisso mensal?'),
  R('obj-pensar', 'objecoes', 'Vou pensar', 'Claro! Sobre qual ponto você ainda precisa pensar?'),
  R('obj-alguem', 'objecoes', 'Preciso conversar com alguém', 'Da sua parte, você gostou da formação? Existe algum ponto que vocês precisam avaliar juntos?'),
  R('obj-barato', 'objecoes', 'Outra escola é mais barata', 'Você conseguiu comparar o investimento total, a autorização do curso, a experiência da instituição, a estrutura, o estágio e os materiais?'),
  R('obj-dinheiro', 'objecoes', 'Não tenho dinheiro agora', 'Quando seria viável começar sem comprometer suas despesas essenciais?'),
  R('obj-medo', 'objecoes', 'Tenho medo de não conseguir', 'O que mais te preocupa: a dificuldade do curso, a rotina ou a questão financeira?'),
  R('obj-depois', 'objecoes', 'Quero começar depois', 'Existe algum impedimento para começar agora ou você ainda está avaliando essa decisão?'),
];
