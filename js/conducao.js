// Condução da venda e gatilhos que vendem: a biblioteca do Kit de Vendas.
// Adaptado para matrícula por telefone a partir de: SPIN Selling (Neil Rackham), As Armas da Persuasão (Robert Cialdini),
// Negocie Como se Sua Vida Dependesse Disso (Chris Voss), Gap Selling (Keenan), Sandler Selling System e Rápido e Devagar (Kahneman).
// [colchetes] = o vendedor troca na hora. Marcação: **negrito**, ==marca-texto==, ++ponto forte++, !!atenção!!.

/** Etapas da ligação. fase = Início / Meio / Fim; cada frase tem tipo (pergunta, frase, dica) e, se houver, o gatilho que usa. */
export const ETAPAS = [
  {
    id: 'abrir', fase: 'Início', titulo: 'Abrir e ganhar permissão', meta: 'Em 30 segundos: quem você é, por que liga e um "sim" pequeno.',
    frases: [
      { tipo: 'frase', texto: 'Oi, [nome]! Aqui é [seu nome], da [escola]. Você pediu informação sobre [curso], certo? ==Te pego num bom momento?==', gatilho: 'Compromisso' },
      { tipo: 'pergunta', texto: 'É uma má hora pra gente conversar 3 minutinhos?', gatilho: 'Pergunta do "não"', dica: 'Dizer "não, pode falar" deixa a pessoa no controle e baixa a guarda.' },
      { tipo: 'frase', texto: 'Pra não tomar seu tempo: vou te fazer umas perguntas rápidas, te conto como o curso funciona e, no final, ==você me diz se faz sentido ou não==. Pode ser?', gatilho: 'Acordo de agenda', dica: 'Combinar o roteiro antes tira a sensação de "vão me empurrar".' },
      { tipo: 'frase', texto: 'Pelo seu interesse, parece que você está pensando em ==mudar alguma coisa na carreira==.', gatilho: 'Rotular', dica: 'Afirme e espere. A pessoa completa e conta o motivo real.' },
    ],
  },
  {
    id: 'descobrir', fase: 'Meio', titulo: 'Descobrir a dor e o sonho', meta: 'Quem pergunta conduz. Fale 30%, ouça 70%.',
    frases: [
      { tipo: 'pergunta', texto: 'Hoje você trabalha com o quê? Em que horário?', gatilho: 'Situação (SPIN)' },
      { tipo: 'pergunta', texto: 'Você já fez algum curso técnico ou seria o primeiro?', gatilho: 'Situação (SPIN)' },
      { tipo: 'pergunta', texto: 'O que mais te incomoda hoje no seu trabalho?', gatilho: 'Problema (SPIN)' },
      { tipo: 'pergunta', texto: 'O que te fez procurar [curso] ==agora==, e não no ano passado?', gatilho: 'Problema (SPIN)', dica: 'A resposta é o motivo da compra. Anote e use no fechamento.' },
      { tipo: 'pergunta', texto: 'Se tudo continuar como está, ==como você se vê daqui a 2 anos?==', gatilho: 'Implicação (SPIN)' },
      { tipo: 'pergunta', texto: 'E isso pesa como pra você e pra sua família?', gatilho: 'Implicação (SPIN)' },
      { tipo: 'pergunta', texto: 'Se você estivesse com o diploma de [curso] na mão, ++o que mudaria na sua vida?++', gatilho: 'Necessidade (SPIN)', dica: 'Deixe a pessoa descrever o futuro com as palavras dela.' },
      { tipo: 'pergunta', texto: 'O que é mais importante pra você num curso: horário, prática ou valor?', gatilho: 'Necessidade (SPIN)' },
      { tipo: 'dica', texto: 'Se ouvir "não sei se dou conta", repita as últimas palavras como pergunta: **"Não sabe se dá conta?"** e fique em silêncio.', gatilho: 'Espelhar' },
    ],
  },
  {
    id: 'conectar', fase: 'Meio', titulo: 'Conectar o curso ao que ouviu', meta: 'Apresente só o que responde à dor dela. Nada de catálogo.',
    frases: [
      { tipo: 'frase', texto: 'Você me disse que [dor que ela contou]. É exatamente por isso que [benefício do curso que resolve].', gatilho: 'Compromisso' },
      { tipo: 'frase', texto: 'Deixa eu te contar de uma aluna nossa: [depoimento]. ==Ela estava no mesmo lugar que você.==', gatilho: 'Prova social' },
      { tipo: 'frase', texto: 'Comparando: faculdade leva de 4 a 5 anos, curso livre não habilita. ++O técnico te habilita em 24 meses, à noite.++', gatilho: 'Contraste' },
      { tipo: 'pergunta', texto: 'Faz sentido pra você até aqui?', gatilho: 'Fechamento de teste', dica: 'Cada "sim" pequeno prepara o "sim" grande.' },
      { tipo: 'pergunta', texto: 'O que mais você precisaria saber pra tomar sua decisão?', gatilho: 'Pergunta calibrada' },
    ],
  },
  {
    id: 'fechar', fase: 'Fim', titulo: 'Fechar e combinar o próximo passo', meta: 'Peça a matrícula. Quem não pede não fecha.',
    frases: [
      { tipo: 'pergunta', texto: 'De 0 a 10, o quanto esse curso faz sentido pra você agora?', gatilho: 'Fechamento de teste', dica: 'Se disser 7, pergunte: "O que faltaria pra ser 10?" A resposta é a objeção real.' },
      { tipo: 'frase', texto: 'Então: você quer [objetivo], o horário encaixa na sua rotina e o valor cabe no mês. **Vamos garantir sua vaga?**', gatilho: 'Resumo + pedido' },
      { tipo: 'pergunta', texto: 'Prefere fazer a matrícula no Pix ou no cartão?', gatilho: 'Alternativa', dica: 'Use só depois que a pessoa disse que quer. Antes disso, soa como pressão.' },
      { tipo: 'dica', texto: '!!Depois da pergunta de fechamento, fique em silêncio.!! Quem fala primeiro cede.', gatilho: 'Silêncio' },
      { tipo: 'frase', texto: 'Combinado. Te mando o resumo agora e te ligo [dia] às [hora]. ==Fica bom pra você?==', gatilho: 'Próximo passo', dica: 'Não fechou? Nunca desligue sem data e hora marcadas.' },
      { tipo: 'frase', texto: 'Parabéns pela decisão, [nome]! ++Daqui a 24 meses você vai lembrar desta ligação.++', gatilho: 'Reforço', dica: 'Reforçar logo após o "sim" diminui a desistência antes da 1ª aula.' },
    ],
  },
];

/** Gatilhos que vendem: o que é, quando usar, frase pronta e o cuidado ético. */
export const GATILHOS = [
  { nome: 'Prova social', icone: 'pessoa', fonte: 'Cialdini', ideia: 'A pessoa confia mais em quem está no lugar dela do que no vendedor.', quando: 'Quando ela duvida que dá conta.', frase: 'A [aluna] cuidava de casa, filhos, trabalhava fora e ++se formou++. Ela está com o diploma na mão hoje.', cuidado: 'Só depoimento real, com nome. Nunca invente aluno.' },
  { nome: 'Autoridade', icone: 'diploma', fonte: 'Cialdini', ideia: 'Credencial e tempo de mercado tiram o medo de cair em golpe.', quando: 'Quando ela pergunta se o diploma vale.', frase: 'A [escola] é ==credenciada pelo CEE/MEC==: o diploma vale no Brasil todo.', cuidado: 'Use só dados oficiais da escola.' },
  { nome: 'Escassez e urgência', icone: 'relogio', fonte: 'Cialdini', ideia: 'O que pode acabar parece mais valioso.', quando: 'No fechamento, quando ela quer "deixar para depois".', frase: 'A turma de [mês] tem vagas limitadas, e a primeira parcela vence em [data]. ==Quer que eu garanta a sua?==', cuidado: '!!Só se for verdade.!! "Últimas vagas" inventado queima a escola.' },
  { nome: 'Reciprocidade', icone: 'presente', fonte: 'Cialdini', ideia: 'Quem recebe algo de valor tende a retribuir.', quando: 'Antes de pedir a matrícula.', frase: 'Vou te mandar agora o resumo do curso e a grade completa, pra você ver com calma. E na matrícula você ganha o **kit do estudante**.', cuidado: 'Entregue de verdade o que prometeu.' },
  { nome: 'Compromisso e coerência', icone: 'check', fonte: 'Cialdini', ideia: 'Quem disse "sim" para algo pequeno quer ser coerente com isso.', quando: 'Do meio para o fim, retomando o que ela falou.', frase: 'Você me disse que quer ==sair do operacional==. O curso é o caminho pra isso, certo?', cuidado: 'Use as palavras dela, não as suas.' },
  { nome: 'Afinidade', icone: 'mao', fonte: 'Cialdini', ideia: 'Compramos de quem gostamos e com quem nos identificamos.', quando: 'A ligação inteira.', frase: 'Chame pelo nome, ache um ponto em comum (bairro, filhos, rotina) e acompanhe o ritmo de fala dela.', cuidado: 'Interesse genuíno. Bajulação a pessoa percebe.' },
  { nome: 'Visualizar o futuro', icone: 'lua', fonte: 'Programação de futuro', ideia: 'Quem se imagina com o resultado já começou a decidir.', quando: 'Depois de descobrir o sonho.', frase: 'Imagina você daqui a 24 meses, ++com o diploma na mão++, contando pra sua família. Como vai ser esse dia?', cuidado: 'Fale do diploma e da profissão, nunca de salário garantido.' },
  { nome: 'Custo de ficar parado', icone: 'salario', fonte: 'Gap Selling · SPIN', ideia: 'Não decidir também tem preço, só que invisível.', quando: 'Quando ela diz "ano que vem eu vejo".', frase: 'Daqui a 2 anos você vai estar 2 anos mais velho(a) de qualquer jeito. ==A pergunta é se vai estar com o diploma ou no mesmo lugar.==', cuidado: 'Tom de cuidado, não de ameaça.' },
  { nome: 'Rotular a emoção', icone: 'pessoa', fonte: 'Chris Voss', ideia: 'Dar nome ao medo diminui o medo.', quando: 'Quando ela hesita sem dizer por quê.', frase: 'Parece que você tem receio de ==não conseguir conciliar com a rotina==.', cuidado: 'Afirme e espere. Não emende outra frase.' },
  { nome: 'Pergunta calibrada', icone: 'livro', fonte: 'Chris Voss', ideia: 'Perguntas de "como" e "o que" fazem a pessoa resolver o problema com você.', quando: 'Na objeção de preço ou de tempo.', frase: 'Como a gente pode fazer esse investimento ==caber no seu mês==?', cuidado: 'Evite "por quê": soa como cobrança.' },
  { nome: 'Espelhar', icone: 'check', fonte: 'Chris Voss', ideia: 'Repetir as últimas palavras faz a pessoa explicar mais.', quando: 'Quando a resposta veio curta ou vaga.', frase: 'Lead: "Tá meio puxado agora." Você: **"Meio puxado?"** (e silêncio)', cuidado: 'Tom de curiosidade, não de ironia.' },
  { nome: 'Âncora de valor', icone: 'dinheiro', fonte: 'Kahneman', ideia: 'O primeiro número que a pessoa ouve vira a régua.', quando: 'Antes de falar o preço.', frase: 'Só o kit do estudante vale **R$ 253,50**, e você ganha na matrícula.', cuidado: 'Âncora com valor real. Nunca "de R$ 999 por" inventado.' },
];

export const FONTES = [
  'SPIN Selling (Alcançando Excelência em Vendas), Neil Rackham',
  'As Armas da Persuasão, Robert Cialdini',
  'Negocie Como se Sua Vida Dependesse Disso, Chris Voss',
  'Gap Selling, Keenan',
  'Sandler Selling System, David Sandler',
  'Rápido e Devagar, Daniel Kahneman',
];

// ---------- Passo a passo do atendimento (Caderno do Matriculador TEC Mais) ----------
// Usado no Kit de Vendas › Condução e na ficha do Caderno de Atendimento.
export const PASSOS = [
  ['Planejamento e prospecção', 'Mídias', 'mes'],
  ['Abordagem com ampla sondagem', 'Perguntas abertas · PNL', 'ficha'],
  ['Apresentação dos benefícios, depois as características', '', 'ficha'],
  ['Negociação', 'Condição · prazo · preço', 'ficha'],
  ['Acompanhamento no CRM', 'Follow-up', 'funil'],
  ['Rebatendo objeções', 'Gatilhos mentais', 'gatilhos'],
  ['Fechamento', 'Perguntas fechadas · produtos grátis · desconto', 'ficha'],
  ['Pós-venda', 'Fidelização · coleta de indicações (aula inaugural)', 'ficha'],
];
export const PERGUNTAS = [
  'Atualmente você trabalha?',
  'Quais as principais dificuldades você acredita que vai encontrar na busca por uma vaga no mercado de trabalho?',
  'Qual horário você trabalha?',
  'Você trabalha em qual área?',
  'Você está satisfeito(a) com o que você faz hoje?',
  'Hoje o que você teria que desenvolver para crescer onde está ou para mudar de área?',
  'Você acredita que é importante investir em qualificação?',
  'Há quanto tempo você não investe em qualificação profissional?',
  'Depende financeiramente ou da opinião de alguém?',
  'O que você está fazendo para mudar a sua realidade? (analisando o seu último ano)',
  'Quantos cursos você já fez? Quantas decisões importantes você já tomou?',
  'Quais são seus sonhos?',
  'O que você está disposto(a) a fazer nesse ano para ir atrás da realização dos seus sonhos e suas conquistas?',
  'Você está contente com sua realidade?',
  'Quanto você gostaria de ganhar mensalmente?',
  'Se você tiver a oportunidade de se qualificar, e a escola conseguir adequar os valores ao seu orçamento, você aproveitaria essa oportunidade?',
];
export const DIFICULDADES = ['Falta de conhecimento', 'Falta de experiência', 'Falta de oportunidade', 'Comunicação'];
export const BENEFICIOS = [
  'Profissões regulamentadas pelo conselho de classe (com CBO)', 'Instituição credenciada pelo CEE/MEC', '97% de satisfação dos alunos',
  'Laboratórios específicos por curso', 'Material didático exclusivo com apostilas personalizadas', 'Central de Sucesso do Aluno',
  'Maior empregabilidade', 'Aulas práticas e visitas técnicas', 'Professores com experiência na área', 'Formação 4.0',
];
export const DOCUMENTOS = ['RG', 'CPF', 'Comprovante de endereço', 'Diploma do ensino médio', 'Histórico de conclusão do ensino médio'];
export const EXPLICACOES = ['Contrato', 'Pagamento da matrícula e 1ª parcela', 'Livros e materiais de insumo', 'Férias', 'Valor cheio depois do vencimento', 'Desconto de pontualidade', 'Ficha médica', 'Autorização de uso de som e imagem'];
export const AVALIACAO = [['bom', '😊', 'Bom'], ['regular', '😐', 'Regular'], ['ruim', '☹️', 'Ruim']];

/** Perguntas-chave da sondagem (índice em PERGUNTAS → por que importa). Ficam em destaque no Kit e na ficha rápida. */
export const CHAVE = {
  1: 'Mostra a dor. É o argumento do curso.',
  4: 'Insatisfação é o motor da decisão.',
  8: 'Descobre quem mais decide antes de falar de preço.',
  11: 'O sonho é o que você retoma no fechamento.',
  14: 'Compare com a média salarial do curso.',
  15: 'Pré-fechamento: o "sim" aqui abre a negociação.',
};
