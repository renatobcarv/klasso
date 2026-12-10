// Material de matrícula por curso, em CARDS: cada card responde uma pergunta do lead
// (título = a pergunta, destaque = a resposta curta e grande, detalhe = o resto).
// Fica em course.material (coleção courses). Sem material salvo, cursos conhecidos usam um modelo
// tirado da página oficial do curso (números copiados como estão lá: não arredondar nem inventar).

import { store } from './store.js';
import { esc, norm } from './util.js';
import { courseName } from './metrics.js';
import { myName } from './leads.js';
import { openDialog, toast, copyText, ICON } from './ui.js';

/** Cores para destacar um card (nome → rótulo no editor). Vazio = padrão da colagem. */
export const CORES = { '': 'Cor padrão', roxo: 'Roxo', branco: 'Branco', verde: 'Verde', amarelo: 'Amarelo', vermelho: 'Vermelho' };

// Marcação de texto (cards, objeções, scripts): **negrito**, ==marca-texto==, ++ponto forte++ (verde), !!atenção!! (vermelho).
// Valores em R$ ganham destaque sozinhos.
const MARCAS = [[/\*\*(.+?)\*\*/g, '<strong>$1</strong>'], [/==(.+?)==/g, '<mark class="mk">$1</mark>'], [/\+\+(.+?)\+\+/g, '<mark class="mk mk-verde">$1</mark>'], [/!!(.+?)!!/g, '<mark class="mk mk-alerta">$1</mark>']];
export function marcar(t) {
  let h = esc(String(t || ''));
  MARCAS.forEach(([re, rep]) => { h = h.replace(re, rep); });
  return h.replace(/(R\$\s?[\d.]+(?:,\d{2})?)(?![^<]*<\/(?:strong|mark)>)/g, '<b class="mk-rs">$1</b>');
}
/** Tira a marcação (para contar tamanho) ou troca pelo negrito do WhatsApp (*texto*). */
export const semMarca = (t) => String(t || '').replace(/\*\*(.+?)\*\*|==(.+?)==|\+\+(.+?)\+\+|!!(.+?)!!/g, (_, a, b, c, d) => a || b || c || d);
export const paraWhats = (t) => String(t || '').replace(/\*\*(.+?)\*\*|==(.+?)==|\+\+(.+?)\+\+|!!(.+?)!!/g, (_, a, b, c, d) => `*${a || b || c || d}*`);

/** Barra de marcação: age no campo de texto focado dentro de `raiz`. */
export function barraMarcacao() {
  return `<div class="mk-bar" role="toolbar" aria-label="Marcação de texto"><span>Selecione um trecho e marque:</span>
    <button type="button" data-mk="**" title="Negrito"><strong>B</strong> Negrito</button>
    <button type="button" data-mk="==" title="Marca-texto roxo"><mark class="mk">Marca-texto</mark></button>
    <button type="button" data-mk="++" title="Ponto forte"><mark class="mk mk-verde">Ponto forte</mark></button>
    <button type="button" data-mk="!!" title="Atenção"><mark class="mk mk-alerta">Atenção</mark></button></div>`;
}
export function ligarMarcacao(raiz) {
  let campo = null;
  raiz.addEventListener('focusin', (e) => { if (e.target.matches('input[type="text"], input:not([type]), textarea')) campo = e.target; });
  raiz.addEventListener('mousedown', (e) => { if (e.target.closest('[data-mk]')) e.preventDefault(); }); // não perde a seleção
  raiz.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mk]'); if (!b) return;
    if (!campo) return toast('Clique num campo de texto e selecione o trecho.', 'warn');
    const m = b.dataset.mk; const { selectionStart: a, selectionEnd: z, value: v } = campo;
    if (a === z) return toast('Selecione o trecho que quer marcar.', 'warn');
    const sel = v.slice(a, z); const ja = sel.startsWith(m) && sel.endsWith(m) && sel.length > m.length * 2;
    const [, ini, meio, fim] = sel.match(/^(\s*)([\s\S]*?)(\s*)$/); // espaço fica fora da marca
    const novo = ja ? sel.slice(m.length, -m.length) : ini + m + meio + m + fim;
    campo.focus(); campo.setRangeText(novo, a, z, 'select'); campo.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/** Ícones que o card pode usar (nome → rótulo no editor). */
export const ICONES = { relogio: 'Tempo', lua: 'Horário', dinheiro: 'Valores', mao: 'Prática', livro: 'Grade', maleta: 'Trabalho', salario: 'Salário', presente: 'Bônus', diploma: 'Diploma', pessoa: 'Para quem', pino: 'Endereço', check: 'Geral' };

// Comparativo das páginas dos cursos técnicos TEC Mais (igual nos três). Primeira coluna = o curso.
const comparaTec = (curso) => ({
  colunas: [curso, 'Faculdade', 'Curso livre'],
  linhas: [
    ['Tempo até a profissão', '24 meses, à noite', '4 a 5 anos', 'Semanas'],
    ['Habilita para exercer a profissão', 'Sim, com diploma técnico', 'Sim, como bacharel', 'Não'],
    ['Foco', 'Prática do dia a dia', 'Teoria e gestão', 'Um tema pontual'],
    ['Dá para trabalhar enquanto estuda', 'Sim, aulas noturnas', 'Depende', 'Sim'],
  ],
});
// Objeções que todo curso técnico ouve. Respostas com pergunta: quem pergunta conduz (Voss, SPIN).
const OBJ_TEC = [
  { p: 'Está caro.', r: '**Entendo.** Tirando o valor, o curso faz sentido pra você? [Se sim] Então vamos achar o jeito de caber: ==o que pesa mais, a matrícula ou a parcela?==' },
  { p: 'Vou pensar.', r: 'Claro, é uma decisão importante. Pra eu te ajudar a pensar: ==o que ainda está pesando mais==, o horário, o valor ou outra coisa?' },
  { p: 'Preciso falar com meu marido / minha família.', r: 'Faz sentido. Da sua parte, você quer fazer? [Se sim] Que tal uma ligação rápida com ele(a) junto, ==pra eu tirar as dúvidas dos dois?==' },
  { p: 'Vou deixar pro ano que vem.', r: 'O que muda até lá? [Ouça] Daqui a 24 meses você vai estar 24 meses à frente de qualquer jeito. ++A pergunta é se vai estar com o diploma na mão.++' },
  { p: 'Outra escola é mais barata.', r: 'Vale comparar o pacote inteiro: ==credenciamento CEE/MEC==, prática em laboratório, kit do estudante e o valor total até a formatura. Quer que eu te mande os nossos pra você comparar?' },
  { p: 'Tenho medo de não dar conta.', r: 'Parece que você já teve uma experiência difícil com estudo. [Espere] A turma é noturna e caminha junto até a formatura. ++Muita gente que achou que não ia dar conta hoje está formada.++' },
  { p: 'Não tenho o dinheiro da matrícula agora.', r: 'Quando seria viável começar sem apertar o essencial? [Ouça] Vale ver na tabela se a condição especial (matrícula menor) vale pra esta turma.' },
];
const OBJ_LIVRE = [
  { p: 'Vou pensar.', r: 'Claro. Pra eu te ajudar: ==o que ainda está pesando mais==, a data, o valor ou outra coisa?' },
  { p: 'Preciso ver com alguém.', r: 'Faz sentido. Da sua parte, você quer fazer? Te mando o resumo agora pra você mostrar, e eu te ligo [dia] pra fechar. ==Fica bom?==' },
];
const DAISE = { nome: 'Daíse Campos', papel: 'Técnica em Enfermagem, formada pela TEC Mais', texto: 'Me formar no curso de Técnico em Enfermagem é um grande passo na minha vida, pois não foi fácil. Não é fácil cuidar de casa, filhos, trabalhar fora e ainda estudar, mas eu consegui. Tive apoio de todos pra não trancar o curso, e assim eu venci, me formei, e em pouco tempo já tinha meu diploma e meu tão sonhado COREN em mãos!' };
const tecnico = (m, curso, depoimentos = []) => ({ ...m, comparativo: comparaTec(curso), depoimentos, objecoes: [...m.objecoes, ...OBJ_TEC] });
const livre = (m) => ({ ...m, objecoes: [...m.objecoes, ...OBJ_LIVRE] });

// Fonte: https://colegioexito.com.br/tec-mais/enfermagem (lido em 10/12/2026).
const ENFERMAGEM = {
  modelo: 'enfermagem-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/enfermagem',
  chamada: 'Em 24 meses, com aulas à noite, a pessoa se forma Técnico(a) em Enfermagem e pede o COREN. Sem largar o emprego para estudar.',
  alerta: '!!Não prometa salário nem emprego!!: fale do piso nacional definido em lei e da área que contrata.',
  cards: [
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '24 meses', detalhe: '1.200 horas\n4 módulos\n21 disciplinas' },
    { icone: 'lua', titulo: 'Qual o horário?', destaque: 'À noite', detalhe: 'Das 18h50 às 22h20. Dá para estudar ++sem largar o emprego++.' },
    { icone: 'dinheiro', titulo: 'Quanto custa? Parcelas', destaque: '', detalhe: '' },
    { icone: 'mao', titulo: 'Como é o curso?', destaque: 'Prática desde o início', detalhe: 'Laboratório ==com a professora do lado==: punção venosa, sutura, curativos, simulação no leito e anatomia com peças reais.\nVisitas técnicas ao SAMU 192, Corpo de Bombeiros e unidades de saúde.\nCerimônia do jaleco com a família na plateia.' },
    { icone: 'maleta', titulo: 'Onde posso trabalhar?', destaque: '8 áreas', detalhe: 'Hospitais\nClínicas e consultórios\nUnidades de Saúde da Família\nHome care\nLaboratórios\nSaúde mental\nReabilitação\nVigilância sanitária' },
    { icone: 'salario', titulo: 'Quanto ganha um técnico?', destaque: 'R$ 3.325,00', detalhe: 'Piso nacional do técnico em enfermagem para 44 horas semanais (Lei 14.434/2022).' },
    { icone: 'presente', titulo: 'O que ganho na matrícula?', destaque: 'Kit R$ 253,50 grátis', detalhe: 'Mochila TEC+, apostilas dos módulos, uniforme com o nome do curso, garrafinha e pulseiras.\n**Indique e ganhe:** R$ 50,00 por amigo que se matricular.' },
    { icone: 'diploma', titulo: 'O diploma vale?', destaque: 'No Brasil todo', detalhe: '==Instituição credenciada pelo CEE/MEC==. Com o diploma, a pessoa pede o registro no COREN, e a equipe orienta esse passo.' },
    { icone: 'livro', titulo: 'O que vai estudar?', destaque: '4 módulos', detalhe: 'I · Fundamentos e técnicas de procedimentos\nII · Clínica médica, saúde da criança e da mulher, farmacologia\nIII · Urgência e emergência, saúde mental, geriatria, hemodiálise\nIV · Cirúrgica, UTI, nutrição, apoio ao diagnóstico' },
    { icone: 'pessoa', titulo: 'Para quem é?', destaque: 'Quem quer uma profissão', detalhe: 'Terminou o Ensino Médio e quer uma profissão de verdade.\nJá cuida de alguém e quer ser paga por isso.\nTrabalha de dia e quer mudar de vida à noite.' },
    { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'Prédio da Unidade II do Colégio Êxito · Quadra 122 Lote 09/14, Jardim Céu Azul.' },
  ],
  objecoes: [
    { p: 'Tenho medo de sangue.', r: '**Muita gente começa assim.** As aulas práticas em laboratório existem para a pessoa se acostumar aos poucos, com orientação, antes de chegar ao paciente real.' },
    { p: 'Trabalho o dia inteiro.', r: 'O curso foi pensado para quem trabalha: aulas das 18h50 às 22h20. A Daíse, formada lá, conciliou casa, filhos, trabalho e estudo.' },
    { p: 'Por que não faculdade?', r: 'Técnico: 24 meses, à noite, foco na prática e já habilita a trabalhar. Faculdade: 4 a 5 anos. Curso livre: não habilita.' },
    { p: 'Acho que passei da idade.', r: 'Dá tempo, sim. A turma é noturna e caminha junto até a formatura.' },
  ],
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. Como combinamos, o resumo do Técnico em Enfermagem:

• 24 meses, 1.200 horas
• Aulas à noite, das 18h50 às 22h20: dá para continuar trabalhando
• Prática em laboratório desde o início e visitas ao SAMU e aos Bombeiros
• Diploma válido no Brasil todo (CEE/MEC) e orientação para o COREN
• Kit do Estudante grátis na matrícula (R$ 253,50): mochila, apostilas e uniforme
• Piso nacional do técnico: R$ 3.325,00 (Lei 14.434/2022)

Grade completa: {link}

Quer que eu reserve a sua vaga na próxima turma?`,
};

// Fonte: https://colegioexito.com.br/tec-mais/administracao (lido em 10/12/2026).
const ADMINISTRACAO = {
  modelo: 'administracao-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/administracao',
  chamada: 'Em 24 meses, à noite, a pessoa se forma Técnico(a) em Administração e aprende o que move qualquer negócio: vendas, pessoas, finanças, logística e processos.',
  alerta: '!!Não prometa salário nem emprego!!: a faixa R$ 2.478 a R$ 5.121 é do Portal Salário (piso ao teto), não é garantia.',
  cards: [
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '24 meses', detalhe: '800 horas\n4 módulos\n24 disciplinas' },
    { icone: 'lua', titulo: 'Qual o horário?', destaque: 'À noite', detalhe: 'Das 18h50 às 22h20. Dá para estudar ++sem largar o emprego++.' },
    { icone: 'dinheiro', titulo: 'Quanto custa? Parcelas', destaque: '', detalhe: '' },
    { icone: 'mao', titulo: 'Como é o curso?', destaque: 'Prática desde o início', detalhe: 'Aulas em laboratório, simulações e visitas técnicas, com quem atua na área.\nVendas, pessoas, finanças, logística e processos: o que move qualquer negócio.' },
    { icone: 'maleta', titulo: 'Onde posso trabalhar?', destaque: '8 áreas', detalhe: 'RH\nVendas\nLogística\nMarketing\nFinanceiro\nSetor público\nContabilidade\nEmpreendedorismo' },
    { icone: 'salario', titulo: 'Quanto ganha um técnico?', destaque: 'R$ 2.478 a R$ 5.121', detalhe: 'Do piso ao teto da profissão (fonte: Portal Salário).' },
    { icone: 'check', titulo: 'Serve em qual setor?', destaque: 'Em qualquer um', detalhe: 'Comércio, indústria, saúde, serviços ou setor público: toda organização precisa de gestão de pessoas, dinheiro, estoque e processos. É a formação técnica mais versátil.' },
    { icone: 'presente', titulo: 'O que ganho na matrícula?', destaque: 'Kit R$ 253,50 grátis', detalhe: 'Mochila TEC+, apostilas dos módulos, uniforme com o nome do curso, garrafinha e pulseiras.\n**Indique e ganhe:** R$ 50,00 por amigo que se matricular.' },
    { icone: 'diploma', titulo: 'O diploma vale?', destaque: 'No Brasil todo', detalhe: '==Instituição credenciada pelo CEE/MEC==: habilitação técnica de nível médio.' },
    { icone: 'livro', titulo: 'O que vai estudar?', destaque: '4 módulos', detalhe: 'I · Vendas e negociação, marketing, recrutamento, matemática básica, TGA, comunicação\nII · Liderança, legislação trabalhista, matemática financeira, logística, ESG, qualidade\nIII · Contabilidade básica, empreendedorismo, treinamento de pessoas, segurança do trabalho, ética\nIV · Avaliação de desempenho, contabilidade tributária, custos e preços, processos, produção, economia' },
    { icone: 'pessoa', titulo: 'Para quem é?', destaque: 'Quem quer crescer', detalhe: 'Quer sair do operacional (balcão, caixa, estoque) e ir para o escritório.\nQuer crescer na empresa onde já trabalha: supervisão e liderança.\nSonha em ter o próprio negócio e precisa saber precificar e controlar o caixa.' },
    { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'Prédio da Unidade II do Colégio Êxito · Quadra 122 Lote 09/14, Jardim Céu Azul.' },
  ],
  objecoes: [
    { p: 'Administração não é só para quem faz faculdade?', r: 'O técnico é o caminho mais rápido para entrar na área: 24 meses, à noite, focado no que as empresas usam no dia a dia. E se quiser seguir, a faculdade fica mais fácil depois.' },
    { p: 'Quero abrir meu próprio negócio.', r: '**Então serve:** a grade tem empreendedorismo, custos, formação de preços, contabilidade, vendas e marketing, o básico que todo dono de negócio precisa dominar.' },
    { p: 'Trabalho o dia inteiro.', r: 'As aulas são das 18h50 às 22h20, pensadas para quem trabalha durante o dia.' },
    { p: 'Por que não faculdade?', r: 'Técnico: 24 meses, à noite, foco na prática e já habilita a trabalhar. Faculdade: 4 a 5 anos. Curso livre: semanas, mas não habilita.' },
  ],
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. Como combinamos, o resumo do Técnico em Administração:

• 24 meses, 800 horas, 24 disciplinas
• Aulas à noite, das 18h50 às 22h20: dá para continuar trabalhando
• Vendas, RH, finanças, logística e processos: serve em qualquer empresa ou para abrir o seu negócio
• Diploma válido no Brasil todo (CEE/MEC)
• Kit do Estudante grátis na matrícula (R$ 253,50): mochila, apostilas e uniforme
• Faixa salarial da profissão: R$ 2.478 a R$ 5.121 (Portal Salário)

Grade completa: {link}

Quer que eu reserve a sua vaga na próxima turma?`,
};

const ENDERECO = { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'Prédio da Unidade II do Colégio Êxito · Quadra 122 Lote 09/14, Jardim Céu Azul.' };
const KIT_TEC = { icone: 'presente', titulo: 'O que ganho na matrícula?', destaque: 'Kit R$ 253,50 grátis', detalhe: 'Mochila TEC+, apostilas dos módulos, uniforme com o nome do curso, garrafinha e pulseiras.\n**Indique e ganhe:** R$ 50,00 por amigo que se matricular.' };

// Fonte: https://colegioexito.com.br/tec-mais/seguranca-do-trabalho (lido em 10/12/2026).
const SEGURANCA = {
  modelo: 'seguranca-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/seguranca-do-trabalho',
  chamada: 'Em 24 meses, à noite, a pessoa se forma Técnico(a) em Segurança do Trabalho: evita acidentes, treina equipes e garante que a empresa cumpra as Normas Regulamentadoras.',
  alerta: '!!Não prometa salário nem emprego!!: R$ 3.909 é a média nacional (CAGED, Salario.com.br 2026), não é garantia.',
  cards: [
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '24 meses', detalhe: '1.200 horas\n4 módulos\n24 disciplinas' },
    { icone: 'lua', titulo: 'Qual o horário?', destaque: 'À noite', detalhe: 'Das 18h50 às 22h20. Dá para estudar ++sem largar o emprego++.' },
    { icone: 'dinheiro', titulo: 'Quanto custa? Parcelas', destaque: '', detalhe: '' },
    { icone: 'check', titulo: 'Por que tem vaga?', destaque: 'Exigido por norma', detalhe: 'Pela NR-4, empresas a partir de determinado número de empregados e grau de risco são ==obrigadas a manter técnicos de segurança== no SESMT. Profissão regulamentada pela Lei 7.410/1985.' },
    { icone: 'maleta', titulo: 'Onde posso trabalhar?', destaque: '8 áreas', detalhe: 'Indústrias\nConstrução civil\nComércio e serviços\nSetor público\nConsultorias\nAmbientes hospitalares\nTransporte e logística\nTreinamentos e palestras' },
    { icone: 'salario', titulo: 'Quanto ganha um técnico?', destaque: 'R$ 3.909', detalhe: 'Média salarial nacional da profissão (dados do CAGED · Salario.com.br, 2026).' },
    { icone: 'mao', titulo: 'Como é a rotina?', destaque: 'Campo, gente e responsabilidade', detalhe: 'DDS com a equipe antes do trabalho começar.\nInspeção de EPIs, andaimes, máquinas e sinalização.\nPermissão para trabalho em altura e espaço confinado.\nTreinamentos de NR, brigada e primeiros socorros.' },
    KIT_TEC,
    { icone: 'diploma', titulo: 'O diploma vale?', destaque: 'No Brasil todo', detalhe: '==Instituição credenciada pelo CEE/MEC==: habilitação técnica de nível médio, com registro profissional.' },
    { icone: 'livro', titulo: 'O que vai saber fazer?', destaque: '24 disciplinas', detalhe: 'Normas Regulamentadoras na prática\nGerenciamento de riscos\nInvestigação de acidentes\nPlanos de emergência e combate a incêndio\nHigiene ocupacional e ergonomia\nE-Social e legislação' },
    { icone: 'pessoa', titulo: 'Para quem é?', destaque: 'Quem quer liderar', detalhe: 'Quer uma profissão técnica fora da área da saúde.\nJá trabalha em obra, indústria ou logística e quer passar a definir as regras.\nGosta de liderar, ensinar e organizar: treinamentos, DDS, planos de emergência.' },
    ENDERECO,
  ],
  objecoes: [
    { p: 'Só tem vaga em indústria grande?', r: '**Não.** Há demanda em construção civil, comércio, serviços, hospitais, transporte, logística, consultorias e setor público.' },
    { p: 'Não sou bom em matemática.', r: 'O curso traz o que você precisa, aplicado à prática: cálculos de risco, indicadores e leitura de projetos, explicados passo a passo.' },
    { p: 'Trabalho o dia inteiro.', r: 'As aulas são à noite, das 18h50 às 22h20, pensadas para quem trabalha durante o dia.' },
    { p: 'Por que não faculdade?', r: 'Técnico: 24 meses, à noite, foco na prática e já habilita a trabalhar. Faculdade: 4 a 5 anos. Curso livre: semanas, mas não habilita.' },
  ],
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. Como combinamos, o resumo do Técnico em Segurança do Trabalho:

• 24 meses, 1.200 horas, 24 disciplinas
• Aulas à noite, das 18h50 às 22h20: dá para continuar trabalhando
• Profissão exigida por norma (NR-4) e regulamentada pela Lei 7.410/1985
• Mercado em indústria, obra, comércio, hospital, logística e setor público
• Diploma válido no Brasil todo (CEE/MEC)
• Kit do Estudante grátis na matrícula (R$ 253,50): mochila, apostilas e uniforme
• Média salarial nacional: R$ 3.909 (CAGED, Salario.com.br 2026)

Grade completa: {link}

Quer que eu reserve a sua vaga na próxima turma?`,
};

// Fonte: https://colegioexito.com.br/tec-mais/aph (lido em 10/12/2026).
const APH = {
  modelo: 'aph-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/aph',
  chamada: 'Um dia de teoria e prática em Atendimento Pré-Hospitalar, com apostila, lanche, mimo e acesso à TEC Mais Academy com 4 bônus.',
  alerta: '!!Não prometa vaga!!: o APH é diferencial no currículo (brigada, eventos, escolas, academias, cuidado de idosos).',
  cards: [
    { icone: 'dinheiro', titulo: 'Quanto custa?', destaque: 'R$ 149', detalhe: 'Curso completo, com os 4 bônus da plataforma inclusos (sozinhos valem R$ 388). Formas de pagamento com a equipe.' },
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '1 dia', detalhe: '08h00 às 17h30\n9h30 de programação\nData da turma pelo WhatsApp' },
    { icone: 'mao', titulo: 'Como é o curso?', destaque: 'Teoria e prática', detalhe: 'Teoria das 08h00 às 12h00.\nIntervalo com lanche das 12h00 às 13h30.\nPrática em manequins e simulações em duplas, das 13h30 às 17h30, com supervisão do instrutor.' },
    { icone: 'livro', titulo: 'O que vai aprender?', destaque: '6 temas', detalhe: 'Segurança da cena\nAcionar 192 e 193\nRCP e suporte básico\nEngasgo\nControle de hemorragias\nImobilização' },
    { icone: 'pessoa', titulo: 'Para quem é?', destaque: 'Qualquer pessoa', detalhe: 'Mães, pais, avós e cuidadores.\nProfessores, academia, condomínio e eventos.\nNão precisa ser da área da saúde.' },
    { icone: 'presente', titulo: 'O que está incluso?', destaque: '4 bônus · R$ 388', detalhe: 'Apostila, prática com simuladores, lanche e mimo da turma.\nTEC Mais Academy: Animais Peçonhentos (R$ 97), RCP por Fase da Vida (R$ 127), Emergências Domésticas (R$ 97), APH no Currículo (R$ 67).' },
    { icone: 'maleta', titulo: 'Isso dá emprego?', destaque: 'Diferencial', detalhe: 'Conta no currículo em brigada, segurança do trabalho, eventos, escolas, academias e cuidado de idosos. O bônus "APH no Currículo" mostra como usar.' },
    { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'TEC Mais Cursos Técnicos · Quadra 122, Jardim Céu Azul · CEP 72871-075.' },
  ],
  objecoes: [
    { p: 'Não sou da área da saúde.', r: 'Não precisa. O APH é para qualquer pessoa que quer saber o que fazer numa emergência em casa, no trabalho ou na rua.' },
    { p: 'A prática é de verdade?', r: 'Sim. À tarde a turma treina RCP, engasgo, hemorragia e imobilização em manequins e simulações, com supervisão.' },
    { p: 'Vou ver na internet.', r: 'Na hora H não dá tempo de procurar no Google. O corpo faz o que treinou, e o treino é com supervisão.' },
  ],
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. O resumo do curso de APH (Atendimento Pré-Hospitalar):

• Um dia, das 08h00 às 17h30: teoria de manhã, prática com simuladores à tarde
• RCP, engasgo, hemorragias, imobilização e como acionar o socorro
• Apostila, lanche e mimo da turma inclusos
• Acesso à TEC Mais Academy com 4 bônus (valem R$ 388)
• Curso completo por R$ 149

Detalhes: {link}

Quer que eu garanta a sua vaga na próxima turma?`,
};

// Fonte: https://colegioexito.com.br/tec-mais/injetaveis (lido em 10/12/2026).
const INJETAVEIS = {
  modelo: 'injetaveis-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/injetaveis',
  chamada: 'Um dia de aprendizado e prática: teoria pela manhã, prática com simuladores à tarde e acesso à TEC Mais Academy com 3 guias bônus.',
  alerta: '!!É curso livre!!: aplicar injetáveis profissionalmente é de quem tem registro no conselho (COREN ou CRF). Não prometa certificado sem confirmar com a coordenação.',
  cards: [
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '1 dia', detalhe: '08h00 às 17h30\n9h30 de programação\nData da turma pelo WhatsApp' },
    { icone: 'dinheiro', titulo: 'Quanto custa?', destaque: '', detalhe: '' },
    { icone: 'mao', titulo: 'Como é o curso?', destaque: 'Teoria e prática', detalhe: 'Teoria das 08h00 às 12h00.\nIntervalo com lanche das 12h00 às 13h30.\nPrática das 13h30 às 17h30 em bonecos, simuladores e pessoas, sempre com supervisão da professora.' },
    { icone: 'livro', titulo: 'O que vai aprender?', destaque: 'EV · IV · IM · SC · ID', detalhe: 'Biossegurança\nAnatomia e fisiologia\nÉtica e aspectos legais\nComunicação com o paciente\nCuidados pós-procedimento\nTécnicas de administração' },
    { icone: 'presente', titulo: 'O que está incluso?', destaque: '3 guias bônus', detalhe: 'Apostila impressa, kit de materiais e simuladores, lanche e mimo da turma.\nTEC Mais Academy: Guia de Cálculo de Medicamentos, Guia Visual da Prática e Guia de Oportunidades Profissionais.' },
    { icone: 'pessoa', titulo: 'Quem dá a aula?', destaque: 'Enfermeira Ketiusse', detalhe: 'Ketiusse Sanay Ribeiro de Morais. Graduação em Enfermagem (FALOG); pós em Docência e em UTI, cursando.' },
    { icone: 'diploma', titulo: 'Preciso ser da saúde?', destaque: 'Não para fazer', detalhe: 'O curso aprofunda cálculo, preparo e biossegurança. Para aplicar profissionalmente, !!precisa de registro no COREN ou CRF!!.' },
    { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'TEC Mais Cursos Técnicos · Quadra 122, Jardim Céu Azul · CEP 72871-075.' },
  ],
  objecoes: [
    { p: 'Recebo certificado?', r: 'Os detalhes de certificação da turma eu confirmo com a coordenação e te passo aqui.' },
    { p: 'A prática é de verdade?', r: 'Sim. À tarde a turma treina com bonecos e simuladores, usando os materiais da aula (scalp, abocath, seringa), sempre com supervisão da professora.' },
    { p: 'Posso aplicar depois do curso?', r: 'Profissionalmente, só quem tem registro no COREN ou no CRF. O Guia de Oportunidades da plataforma mostra a trilha certa para o seu perfil.' },
  ],
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. O resumo do curso de Administração de Medicamentos Injetáveis:

• Um dia, das 08h00 às 17h30: teoria de manhã, prática com simuladores à tarde
• Vias EV, IV, IM, SC e ID, biossegurança e cuidados pós-procedimento
• Apostila, kit de materiais, lanche e mimo da turma inclusos
• Acesso à TEC Mais Academy com 3 guias bônus (cálculo, guia visual e oportunidades)

Detalhes: {link}

Quer que eu te passe o valor e a data da próxima turma?`,
};

// Mais específico primeiro: "Administração de Medicamentos Injetáveis" não pode cair no técnico em Administração.
export const MODELOS = [
  { id: INJETAVEIS.modelo, nome: 'Injetáveis (página TEC Mais)', casa: (n) => norm(n).includes('injeta'), dados: livre(INJETAVEIS) },
  { id: APH.modelo, nome: 'APH (página TEC Mais)', casa: (n) => /\baph\b|pre.?hospitalar/.test(norm(n)), dados: livre(APH) },
  { id: ENFERMAGEM.modelo, nome: 'Técnico em Enfermagem (página TEC Mais)', casa: (n) => norm(n).includes('enfermagem'), dados: tecnico(ENFERMAGEM, 'Técnico em Enfermagem', [DAISE]) },
  { id: SEGURANCA.modelo, nome: 'Técnico em Segurança do Trabalho (página TEC Mais)', casa: (n) => norm(n).includes('seguranca'), dados: tecnico(SEGURANCA, 'Técnico em Segurança do Trabalho') },
  { id: ADMINISTRACAO.modelo, nome: 'Técnico em Administração (página TEC Mais)', casa: (n) => norm(n).includes('administracao'), dados: tecnico(ADMINISTRACAO, 'Técnico em Administração') },
];
// Curso sem modelo começa com as perguntas que todo lead faz, em branco.
const PERGUNTAS_BASE = [
  { icone: 'relogio', titulo: 'Quanto tempo dura?' }, { icone: 'lua', titulo: 'Qual o horário?' }, { icone: 'dinheiro', titulo: 'Quanto custa? Parcelas' },
  { icone: 'mao', titulo: 'Como é o curso?' }, { icone: 'maleta', titulo: 'Onde posso trabalhar?' }, { icone: 'diploma', titulo: 'O diploma vale?' },
].map((c) => ({ ...c, destaque: '', detalhe: '' }));

const vazio = (m) => !m || !(m.cards?.some((c) => c.destaque || c.detalhe) || m.mensagem);

/** Material do curso: o salvo no curso; sem ele, o modelo que bate com o nome do curso. */
export function material(cursoId) {
  const c = store.get('courses', cursoId); if (!c) return null;
  if (!vazio(c.material)) return { ...c.material, salvo: true };
  const mod = MODELOS.find((x) => x.casa(c.nome));
  return mod ? { ...mod.dados, salvo: false } : null;
}

const primeiroNome = (l) => String(l?.nome || '').replace(/^\[.*?\]\s*/, '').split(' ')[0];

/** Mensagem pronta para o lead, com {nome}, {eu}, {curso} e {link} trocados. */
export function mensagem(l, m = material(l?.cursoId)) {
  if (!m?.mensagem) return '';
  return paraWhats(m.mensagem).replace(/\{nome\}/gi, primeiroNome(l)).replace(/\{eu\}/gi, myName() || 'a equipe').replace(/\{curso\}/gi, courseName(l.cursoId))
    .replace(/\{link\}/gi, m.link || '').replace(/\n{3,}/g, '\n\n').trim();
}
export function waMaterial(l, m) {
  const d = String(l?.telefone || '').replace(/\D/g, ''); const t = mensagem(l, m);
  return d && t ? `https://wa.me/${d.length <= 11 ? '55' + d : d}?text=${encodeURIComponent(t)}` : '';
}

// Detalhe: linhas curtas viram etiquetas; linhas longas, lista.
function detalheHTML(t) {
  const ls = String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
  if (!ls.length) return '';
  if (ls.length > 1 && ls.every((x) => semMarca(x).length <= 32)) return `<p class="mc-tags">${ls.map((x) => `<span>${marcar(x)}</span>`).join('')}</p>`;
  if (ls.length === 1) return `<p class="mc-det">${marcar(ls[0])}</p>`;
  return `<ul class="mc-list">${ls.map((x) => `<li>${marcar(x)}</li>`).join('')}</ul>`;
}
function cardHTML(c, cursoId) {
  const falta = !c.destaque && !c.detalhe;
  const cor = CORES[c.cor] && c.cor ? ` cor-${c.cor}` : '';
  return `<article class="mc${falta ? ' mc-falta' : ''}${cor}">
    <header><span class="mc-ic">${ICON[c.icone] || ICON.check}</span><h4>${esc(c.titulo)}</h4></header>
    ${falta ? `<p class="mc-vazio">Falta preencher.${cursoId ? ` <button type="button" class="link" data-material="${esc(cursoId)}">Preencher</button>` : ''}</p>` : ''}
    ${c.destaque ? `<p class="mc-dest">${marcar(c.destaque)}</p>` : ''}
    ${detalheHTML(c.detalhe)}
  </article>`;
}

// Depoimentos (prova social) e comparativo (contraste): blocos entre os cards e as objeções.
function provaHTML(m) {
  const deps = (m?.depoimentos || []).filter((d) => d.texto);
  const cmp = m?.comparativo?.linhas?.length ? m.comparativo : null;
  return (deps.length ? `<h4 class="mt-sub">Quem já fez</h4><div class="mc-deps">${deps.map((d) => `<figure class="mc-dep"><blockquote>${marcar(d.texto)}</blockquote><figcaption><b>${esc(d.nome || '')}</b>${d.papel ? `<span>${esc(d.papel)}</span>` : ''}</figcaption></figure>`).join('')}</div>` : '')
    + (cmp ? `<h4 class="mt-sub">Compare</h4><div class="mc-cmp" role="table" style="--cols:${cmp.colunas.length}">
      <div class="cmp-row cmp-head" role="row"><span role="columnheader"></span>${cmp.colunas.map((c, i) => `<span role="columnheader"${i ? '' : ' class="cmp-nos"'}>${esc(c)}</span>`).join('')}</div>
      ${cmp.linhas.map(([rot, ...vs]) => `<div class="cmp-row" role="row"><span role="rowheader">${esc(rot)}</span>${vs.map((v, i) => `<span role="cell"${i ? '' : ' class="cmp-nos"'} data-col="${esc(cmp.colunas[i] || '')}">${marcar(v)}</span>`).join('')}</div>`).join('')}
    </div>` : '');
}

/** Painel do modo ligação: grade de cards com as respostas, depois as objeções. */
export function painelMaterial(l) {
  const m = material(l.cursoId);
  if (!m) return `<section class="dial-mat"><p class="mt-kicker">Material do curso</p><p class="muted">${l.cursoId ? 'Este curso ainda não tem material.' : 'O lead está sem curso de interesse.'} Cadastre em Configurações › Cursos › Material.</p></section>`;
  const wa = waMaterial(l, m);
  return `<section class="dial-mat" aria-label="Material do curso">
    <header class="mt-head">
      <div><p class="mt-kicker">Material do curso${m.salvo ? '' : ' · modelo da página'}</p><h3>${esc(courseName(l.cursoId))}</h3>${m.chamada ? `<p class="mt-chamada">${marcar(m.chamada)}</p>` : ''}</div>
      <div class="mt-acoes">
        ${wa ? `<a class="btn sm primary" href="${esc(wa)}" target="_blank" rel="noopener" data-wa-mat="${esc(l.id)}">Mandar resumo no WhatsApp</a>` : ''}
        ${m.mensagem ? `<button type="button" class="btn sm" data-copiar-material="${esc(l.id)}">Copiar resumo</button>` : ''}
        ${m.link ? `<a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Página do curso</a>` : ''}
        ${l.cursoId ? `<button type="button" class="btn sm ghost" data-material="${esc(l.cursoId)}">Editar</button>` : ''}
      </div>
    </header>
    ${m.alerta ? `<p class="mt-alerta">${marcar(m.alerta)}</p>` : ''}
    <div class="mc-grid">${(m.cards || []).map((c) => cardHTML(c, l.cursoId)).join('')}</div>
    ${provaHTML(m)}
    ${m.objecoes?.length ? `<h4 class="mt-sub">Se o lead disser…</h4><div class="mc-grid obj">${m.objecoes.map((o) => `<article class="mc mc-obj"><h4>“${esc(o.p)}”</h4><p class="mc-det">${marcar(o.r)}</p></article>`).join('')}</div>` : ''}
  </section>`;
}

// Tabela de preço do curso (Configurações › Produtos): os produtos ligados ao curso ou com o nome dele.
const PALAVRAS_FRACAS = new Set(['tecnico', 'curso', 'em', 'de', 'do', 'da', 'e']);
export function precosCurso(cursoId) {
  const c = store.get('courses', cursoId); if (!c) return [];
  const chave = norm(c.nome).split(/\s+/).filter((w) => w.length > 3 && !PALAVRAS_FRACAS.has(w));
  return store.all('products').filter((p) => p.ativo !== false && (p.cursoId === cursoId || (chave.length && chave.every((w) => norm(p.nome).includes(w)))));
}
const reais = (v) => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: Number(v) % 1 ? 2 : 0 });
function precoHTML(p) {
  const blocos = Array.isArray(p.blocos) && p.blocos.length ? p.blocos : (p.mensalidade ? [{ n: p.parcelas || 0, v: p.mensalidade }] : []);
  let ini = 1;
  const linhas = blocos.map((b) => { const fim = ini + (b.n || 1) - 1; const r = `<li><span>${b.n ? `${ini}ª a ${fim}ª` : 'Parcela'}</span><b>${reais(b.v)}</b>${b.depois ? `<small>${reais(b.depois)} depois do dia 10</small>` : ''}</li>`; ini = fim + 1; return r; }).join('');
  const tipo = String(p.nome || '').split('·').pop().trim();
  return `<article class="mc mc-preco"><header><span class="mc-ic">${ICON.dinheiro}</span><h4>${esc(tipo)}</h4></header>
    ${p.taxaMatricula != null ? `<p class="mc-dest">Matrícula ${reais(p.taxaMatricula)}</p>` : ''}
    ${linhas ? `<ul class="mc-parc">${linhas}</ul>` : ''}${p.parcelas ? `<p class="mc-det">${p.parcelas} parcelas</p>` : ''}</article>`;
}

/** Resumo do curso para copiar fora de um lead: {nome} fica como [nome] para trocar na hora. */
export function mensagemCurso(cursoId, m = material(cursoId)) {
  if (!m?.mensagem) return '';
  return paraWhats(m.mensagem).replace(/\{nome\}/gi, '[nome]').replace(/\{eu\}/gi, myName() || '[seu nome]').replace(/\{curso\}/gi, courseName(cursoId))
    .replace(/\{link\}/gi, m.link || '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Material do curso sem lead (Kit de Vendas): cards, preços, objeções e resumo para copiar. */
export function painelCurso(cursoId, { editar = false } = {}) {
  const m = material(cursoId); const precos = precosCurso(cursoId);
  // Colagem: os cards do curso; a tabela de preço entra no lugar do card de valores (ou logo depois do 2º card).
  const ehPreco = (c) => c.icone === 'dinheiro' || /custa|parcela|valor|pre[cç]o/i.test(c.titulo || '');
  const cards = m?.cards || [];
  const iPreco = cards.findIndex(ehPreco);
  const pecas = cards.map((c) => cardHTML(c, editar ? cursoId : null));
  if (precos.length) {
    const vazioPreco = iPreco >= 0 && !cards[iPreco].destaque && !cards[iPreco].detalhe;
    const pos = iPreco >= 0 ? iPreco + (vazioPreco ? 0 : 1) : Math.min(2, pecas.length);
    pecas.splice(pos, vazioPreco ? 1 : 0, ...precos.map(precoHTML));
  }
  if (!m && !precos.length) return `<section class="dial-mat kit-mat"><p class="mt-kicker">Material do curso</p><p class="muted">Este curso ainda não tem material.${editar ? ` <button type="button" class="link" data-material="${esc(cursoId)}">Criar agora</button>` : ' Peça para a coordenação cadastrar.'}</p></section>`;
  return `<section class="dial-mat kit-mat" aria-label="Material do curso">
    <header class="mt-head">
      <div><p class="mt-kicker">Material do curso${m && !m.salvo ? ' · modelo da página' : ''}</p><h3>${esc(courseName(cursoId))}</h3>${m?.chamada ? `<p class="mt-chamada">${marcar(m.chamada)}</p>` : ''}</div>
      <div class="mt-acoes">
        ${m?.mensagem ? `<button type="button" class="btn sm primary" data-copiar-curso="${esc(cursoId)}">${ICON.copy} Copiar resumo para o WhatsApp</button>` : ''}
        ${m?.link ? `<a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Página do curso</a>` : ''}
        ${editar ? `<button type="button" class="btn sm ghost" data-material="${esc(cursoId)}">Editar</button>` : ''}
      </div>
    </header>
    ${m?.alerta ? `<p class="mt-alerta">${marcar(m.alerta)}</p>` : ''}
    ${pecas.length ? `<div class="mc-grid mc-colagem">${pecas.join('')}</div>` : ''}
    ${provaHTML(m)}
    ${m?.objecoes?.length ? `<h4 class="mt-sub">Se o lead disser…</h4><div class="mc-grid obj">${m.objecoes.map((o) => `<article class="mc mc-obj"><h4>“${esc(o.p)}”</h4><p class="mc-det">${marcar(o.r)}</p></article>`).join('')}</div>` : ''}
  </section>`;
}

/** Copia o resumo do lead para a área de transferência. */
export function copiarMaterial(leadId, el) {
  const l = store.get('leads', leadId); const t = l && mensagem(l);
  if (t) copyText(t, el); else toast('Este curso ainda não tem mensagem de resumo.', 'warn');
}

const linhas = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
const objTexto = (os) => (os || []).map((o) => `${o.p}\n${o.r}`).join('\n\n');
const depTexto = (ds) => (ds || []).map((d) => `${d.texto}\n— ${d.nome}${d.papel ? ', ' + d.papel : ''}`).join('\n\n');
const depLer = (t) => String(t || '').split(/\n\s*\n/).map((b) => linhas(b)).filter((b) => b.length).map((ls) => { const ult = ls[ls.length - 1]; const assina = /^[—-]/.test(ult) ? ls.pop().replace(/^[—-]\s*/, '') : ''; const [nome, ...papel] = assina.split(','); return { texto: ls.join(' '), nome: (nome || '').trim(), papel: papel.join(',').trim() }; });
const cmpTexto = (c) => (c?.linhas?.length ? [['Critério', ...c.colunas], ...c.linhas].map((l) => l.join(' | ')).join('\n') : '');
const cmpLer = (t) => { const ls = linhas(t).map((l) => l.split('|').map((x) => x.trim())); if (ls.length < 2) return null; const [[, ...colunas], ...linhas_] = ls; return { colunas, linhas: linhas_.map((l) => l.slice(0, colunas.length + 1)) }; };
const objLer = (t) => String(t || '').split(/\n\s*\n/).map((b) => linhas(b)).filter((b) => b.length).map(([p, ...r]) => ({ p, r: r.join(' ') }));

/** Editor do material: cards (ícone, pergunta, resposta em destaque, detalhe), objeções e mensagem. */
export function materialDialog(curso, onSaved) {
  if (!curso) return;
  const atual = material(curso.id) || {};
  const mod = MODELOS.find((x) => x.casa(curso.nome));
  let cards = (atual.cards?.length ? atual.cards : PERGUNTAS_BASE).map((c) => ({ ...c }));
  const linha = (c, i) => `<li class="me-row" data-i="${i}">
    <div class="me-top">
      <select data-k="icone" aria-label="Ícone do card ${i + 1}">${Object.entries(ICONES).map(([k, t]) => `<option value="${k}"${k === c.icone ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <input data-k="titulo" value="${esc(c.titulo || '')}" placeholder="Pergunta (ex.: Quanto tempo dura?)" aria-label="Título do card ${i + 1}">
      <select data-k="cor" class="me-cor" data-cor="${esc(c.cor || '')}" aria-label="Cor do card ${i + 1}">${Object.entries(CORES).map(([k, t]) => `<option value="${k}"${k === (c.cor || '') ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <span class="st-move"><button type="button" class="icon-btn sm" data-me-up aria-label="Subir card"${i ? '' : ' disabled'}>↑</button><button type="button" class="icon-btn sm" data-me-rm aria-label="Remover card">×</button></span>
    </div>
    <input data-k="destaque" value="${esc(c.destaque || '')}" placeholder="Resposta em destaque (ex.: 24 meses)" aria-label="Destaque do card ${i + 1}">
    <textarea data-k="detalhe" rows="2" placeholder="Detalhe. Linhas curtas viram etiquetas; linhas longas, lista." aria-label="Detalhe do card ${i + 1}">${esc(c.detalhe || '')}</textarea>
  </li>`;
  const { dlg } = openDialog({
    title: 'Material de matrícula · ' + curso.nome, wide: true, saveLabel: 'Salvar material',
    html: `<h3 class="form-sec">Cards: o que o lead pergunta</h3>
      <p class="hint">Um card por pergunta. O destaque é o que o vendedor fala primeiro; o detalhe completa.</p>
      ${barraMarcacao()}
      <ol class="me-list" id="me-list"></ol>
      <div class="row-actions"><button type="button" class="btn sm" data-me-add>+ Novo card</button><span class="grow"></span>${mod ? `<button type="button" class="btn sm ghost" data-modelo>Preencher com o modelo: ${esc(mod.nome)}</button>` : ''}</div>`,
    fields: [
      { type: 'section', label: 'Topo do painel' },
      { name: 'chamada', label: 'O curso em uma frase', type: 'textarea', rows: 2, value: atual.chamada, full: true },
      { name: 'alerta', label: 'Cuidado na ligação (o que não prometer)', value: atual.alerta, full: true },
      { name: 'link', label: 'Link da página do curso', value: atual.link, full: true },
      { type: 'section', label: 'Prova social e comparativo' },
      { name: 'depoimentos', label: 'Depoimentos: o texto, e na última linha "— Nome, quem é". Linha em branco entre um e outro', type: 'textarea', rows: 5, value: depTexto(atual.depoimentos), full: true },
      { name: 'comparativo', label: 'Comparativo: uma linha por critério, colunas separadas por |. A primeira linha é o cabeçalho', type: 'textarea', rows: 5, value: cmpTexto(atual.comparativo), full: true },
      { type: 'section', label: 'Objeções' },
      { name: 'objecoes', label: 'Frase do lead na primeira linha, resposta embaixo, linha em branco entre elas', type: 'textarea', rows: 7, value: objTexto(atual.objecoes), full: true },
      { type: 'section', label: 'Mensagem de resumo' },
      { name: 'mensagem', label: 'Para o WhatsApp. Use {nome}, {eu}, {curso} e {link}', type: 'textarea', rows: 9, value: atual.mensagem, full: true },
    ],
    onOpen: (f, d) => { // d = o <dialog>; a constante dlg ainda não existe enquanto onOpen roda
      const lista = f.querySelector('#me-list');
      const ler = () => { cards = [...lista.querySelectorAll('.me-row')].map((li) => Object.fromEntries(['icone', 'titulo', 'cor', 'destaque', 'detalhe'].map((k) => [k, li.querySelector(`[data-k="${k}"]`).value.trim()]))); };
      const pintar = () => { lista.innerHTML = cards.map(linha).join(''); };
      pintar();
      f.addEventListener('change', (e) => { if (e.target.matches('.me-cor')) e.target.dataset.cor = e.target.value; });
      f.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const i = Number(b.closest('.me-row')?.dataset.i);
        if (b.hasAttribute('data-me-add')) { ler(); cards.push({ icone: 'check', titulo: '', destaque: '', detalhe: '' }); pintar(); lista.querySelector('.me-row:last-child [data-k="titulo"]')?.focus(); }
        else if (b.hasAttribute('data-me-rm')) { ler(); cards.splice(i, 1); pintar(); }
        else if (b.hasAttribute('data-me-up') && i > 0) { ler(); [cards[i - 1], cards[i]] = [cards[i], cards[i - 1]]; pintar(); }
        else if (b.hasAttribute('data-modelo') && mod) {
          const x = mod.dados; cards = x.cards.map((c) => ({ ...c })); pintar();
          const set = (n, v) => { const el = f.querySelector(`[name="${n}"]`); if (el) el.value = v; };
          set('chamada', x.chamada); set('alerta', x.alerta); set('link', x.link); set('objecoes', objTexto(x.objecoes)); set('depoimentos', depTexto(x.depoimentos)); set('comparativo', cmpTexto(x.comparativo)); set('mensagem', x.mensagem);
          toast('Modelo aplicado. Preencha o card de valores e salve.');
        }
      });
      ligarMarcacao(d);
      d._lerCards = ler;
    },
    onSave: (d) => {
      dlg._lerCards();
      if (store.bloqueado?.('courses')) return false;
      const m = { chamada: d.chamada.trim(), alerta: d.alerta.trim(), link: d.link.trim(),
        cards: cards.filter((c) => c.titulo || c.destaque || c.detalhe).map(({ cor, ...c }) => ({ ...c, titulo: c.titulo || 'Sem título', ...(cor ? { cor } : {}) })),
        objecoes: objLer(d.objecoes), depoimentos: depLer(d.depoimentos), comparativo: cmpLer(d.comparativo), mensagem: d.mensagem.trim(), atualizadoEm: new Date().toISOString() };
      store.put('courses', { ...store.get('courses', curso.id), material: m });
      toast('Material de ' + curso.nome + ' salvo para todo o time.');
      onSaved?.();
    },
  });
}
