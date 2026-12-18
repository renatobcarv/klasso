// Caderno de Atendimento do Matriculador (TEC Mais), digital.
// Abas: Ficha de atendimento (por lead, salva sozinha) · Meu mês (planejamento, acompanhamento diário, placar de
// disciplina) · Minhas metas (definição de metas pessoais) · Passos da venda.
// A ficha fica no próprio lead (leads.ficha): quem atende já edita leads. O resto é individual e fica no registro
// do jogo da pessoa (coleção "jogo", id = usuário), como a rotina.

import { store } from '../store.js';
import { esc, today, fmtDate, uid, phoneKey, brl } from '../util.js';
import { ICON, toast, openDialog } from '../ui.js';
import { ORIGENS, courseName } from '../metrics.js';
import { myName, matriculaDialog, pipeline, fichaPendencias } from '../leads.js';
import { material, precosCurso, semMarca } from '../material.js';
import { auth } from '../auth.js';

export const autoRefresh = false; // a tela salva enquanto digita; só redesenha quando a pessoa troca de aba/ficha

// ---------- Conteúdo do caderno (texto do PDF da TEC Mais) ----------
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
const PERGUNTAS = [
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
const DIFICULDADES = ['Falta de conhecimento', 'Falta de experiência', 'Falta de oportunidade', 'Comunicação'];
const BENEFICIOS = [
  'Profissões regulamentadas pelo conselho de classe (com CBO)', 'Instituição credenciada pelo CEE/MEC', '97% de satisfação dos alunos',
  'Laboratórios específicos por curso', 'Material didático exclusivo com apostilas personalizadas', 'Central de Sucesso do Aluno',
  'Maior empregabilidade', 'Aulas práticas e visitas técnicas', 'Professores com experiência na área', 'Formação 4.0',
];
const CONSELHOS = 'COREN (Enfermagem) · CFTA (Técnicos Agrícolas) · MTE (Ministério do Trabalho e Emprego) · CRQ (Química) · CRO (Odontologia, ASB)';
const DOCUMENTOS = ['RG', 'CPF', 'Comprovante de endereço', 'Diploma do ensino médio', 'Histórico de conclusão do ensino médio'];
const PAGAMENTOS = [['vista', 'À vista'], ['boleto', 'Boleto'], ['cartao', 'Cartão de crédito']];
const INVEST = [['entrada', 'Entrada (matrícula)'], ['parc1', 'Parcelas · 1º bloco', true], ['parc2', 'Parcelas · 2º bloco', true], ['estagio', 'Estágio'], ['camiseta', 'Camiseta de uniforme'], ['seguro', 'Seguro do aluno'], ['apostilas', 'Apostilas'], ['squeeze', 'Squeeze']];
const EXPLICACOES = ['Contrato', 'Pagamento da matrícula e 1ª parcela', 'Livros e materiais de insumo', 'Férias', 'Valor cheio depois do vencimento', 'Desconto de pontualidade', 'Ficha médica', 'Autorização de uso de som e imagem'];
const AVALIACAO = [['bom', '😊', 'Bom'], ['regular', '😐', 'Regular'], ['ruim', '☹️', 'Ruim']];
const PROFISSAO = [['aprende', 'O que você aprende nessa profissão', ['livro', 'mao']], ['trabalhar', 'Onde poderá trabalhar', ['maleta']], ['salario', 'Média salarial', ['salario']], ['duracao', 'Duração aproximada', ['relogio']], ['horario', 'Dias da semana e horários', ['lua']], ['inicio', 'Data inicial', []]];

const METAS_CAT = ['Finanças e patrimônio', 'Saúde física e mental', 'Relacionamento', 'Trabalho', 'Estudo', 'Viagens', 'Trabalho voluntário', 'Espiritual'];
const METAS_COL = [['oque', 'O quê?'], ['numero', 'Qual número?'], ['quando', 'Quando?'], ['guardiao', 'Guardião?'], ['alavanca', 'Alavanca?']];
const MIDIAS = {
  'Diretas (80%)': ['Campanha de indicação', 'Telemarketing', 'Renovação', 'Panfleto', 'Mala direta', 'Cartaz', 'Porta a porta', 'Parceria', 'Agência de estágio'],
  'Indiretas (20%)': ['Facebook', 'Instagram', 'Google', 'WhatsApp', 'Fachada', 'Rádio', 'Carro de som', 'TikTok', 'LinkedIn'],
};
const DIARIO = [['lig', 'Ligações faladas'], ['whats', 'Disparos Whats'], ['agend', 'Agendamentos'], ['atend', 'Atendimentos'], ['vendas', 'Vendas']];
const DISCIPLINA = [['lig', 'Ligações faladas'], ['agend', 'Agendamento'], ['atend', 'Atendimento'], ['vendas', 'Matrícula']];

// ---------- Estado da tela ----------
let aba = 'ficha';
let fichaId = null;
let busca = '';
let mes = today().slice(0, 7);
const ABAS = [['ficha', 'Ficha de atendimento'], ['mes', 'Meu mês'], ['metas', 'Minhas metas'], ['passos', 'Passos da venda']];

// ---------- Dados individuais (jogo da pessoa) ----------
const eu = () => store.eu;
const meuId = () => auth.user?.id || store.eu?.id || 'local';
function meuCaderno() { return (eu()?.id ? store.get('jogo', eu().id)?.caderno : store.settings().caderno) || {}; }
function salvarCaderno(c) {
  if (eu()?.id) store.put('jogo', { ...(store.get('jogo', eu().id) || {}), id: eu().id, caderno: c });
  else store.put('settings', { ...store.settings(), id: 'main', caderno: c });
}
const num = (v) => { const n = Number(String(v ?? '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const vazio = (v) => v === undefined || v === null || v === '';

// ---------- Fichas (leads com ficha) ----------
const fichas = () => store.all('leads').filter((l) => l.ficha).sort((a, b) => String(b.ficha.atualizado || '').localeCompare(String(a.ficha.atualizado || '')));
function progresso(f = {}) {
  const partes = [
    !!(f.nome && f.telefone),
    PERGUNTAS.filter((_, i) => !vazio(f['q' + i])).length >= 8,
    BENEFICIOS.filter((_, i) => f['b' + i]).length >= 5,
    !!f.cursoId,
    INVEST.some(([k]) => !vazio(f['inv_' + k])),
    EXPLICACOES.every((_, i) => f['e' + i]),
  ];
  return Math.round((partes.filter(Boolean).length / partes.length) * 100);
}

function novaFicha(preset = {}) {
  const p = pipeline();
  const id = uid('le_');
  const l = { id, nome: preset.nome || '', telefone: preset.telefone || '', entrada: today(), etapa: 'conversa', funilId: p.id, origem: preset.origem || 'Passante / balcão', responsavel: myName(), historico: [{ data: today(), etapa: 'conversa' }],
    ficha: { consultor: myName(), consultorId: meuId(), data: today(), nome: preset.nome || '', telefone: preset.telefone || '', atualizado: new Date().toISOString() } };
  store.put('leads', l);
  return id;
}

// ---------- Render ----------
export function render(ctx = {}) {
  // Links vindos do bloqueio de matrícula: #caderno?ficha=ID ou #caderno?nova=1&curso=ID
  const prm = ctx.params || {};
  if (prm.ficha || prm.nova) {
    aba = 'ficha';
    if (prm.ficha && store.get('leads', prm.ficha)) fichaId = prm.ficha;
    else if (prm.nova && !store.bloqueado?.('leads')) { fichaId = novaFicha(); if (prm.curso) { const l = store.get('leads', fichaId); store.put('leads', { ...l, cursoId: prm.curso, ficha: { ...l.ficha, cursoId: prm.curso } }); } }
    prm.ficha = ''; prm.nova = ''; history.replaceState(null, '', '#caderno');
  }
  const nav = `<nav class="kit-abas" role="tablist" aria-label="Caderno">${ABAS.map(([id, n]) => `<button type="button" role="tab" data-cab="${id}" aria-selected="${id === aba}">${n}</button>`).join('')}</nav>`;
  if (aba === 'mes') return nav + mesHTML();
  if (aba === 'metas') return nav + metasHTML();
  if (aba === 'passos') return nav + passosHTML();
  const l = fichaId && store.get('leads', fichaId);
  return nav + (l ? fichaHTML(l) : listaHTML());
}

function passosHTML() {
  return `<section class="card cad-passos"><p class="hj-k">Passos da venda</p><h2>O caminho de toda matrícula</h2>
    <ol class="cad-pas">${PASSOS.map(([t, s, ir], i) => `<li><span class="cond-n">${i < 7 ? i + 1 : '+'}</span><div><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>
      ${ir === 'gatilhos' ? '<a class="btn sm ghost" href="#hoje">Ver gatilhos no Kit</a>' : ir === 'funil' ? '<a class="btn sm ghost" href="#funil">Abrir o funil</a>' : ir === 'mes' ? '<button type="button" class="btn sm ghost" data-cab="mes">Planejar o mês</button>' : '<button type="button" class="btn sm ghost" data-cab="ficha">Usar na ficha</button>'}</li>`).join('')}</ol></section>`;
}

function listaHTML() {
  const q = busca.trim().toLowerCase();
  const fs = fichas().filter((l) => !q || `${l.nome} ${l.telefone} ${courseName(l.cursoId)}`.toLowerCase().includes(q));
  return `<section class="card cad-lista">
    <header class="card-head"><div><p class="hj-k">Ficha de orientação profissional</p><h2>Atendimentos</h2><p class="muted">Uma ficha por pessoa atendida. Ela salva sozinha enquanto você preenche.</p></div>
      <div class="row-actions"><button class="btn primary" data-cact="nova">${ICON.plus} Nova ficha</button><button class="btn" data-cact="do-lead">Ficha de um lead</button></div></header>
    <ol class="cad-mini-passos">${PASSOS.slice(0, 7).map(([t], i) => `<li><span>${i + 1}</span>${esc(t)}</li>`).join('')}</ol>
    ${fichas().length ? `<input class="hj-busca" type="search" placeholder="Buscar por nome, telefone ou curso" value="${esc(busca)}" data-cbusca aria-label="Buscar ficha">` : ''}
    <div class="cad-fichas">${fs.length ? fs.map((l) => { const p = progresso(l.ficha); return `<button type="button" class="cad-f" data-abrir="${esc(l.id)}">
      <span class="cad-f-nome"><b>${esc(l.nome || 'Sem nome')}</b><small>${esc(l.cursoId ? courseName(l.cursoId) : 'Curso não escolhido')} · ${esc(fmtDate(l.ficha.data || l.entrada))} · ${esc(l.ficha.consultor || '')}</small></span>
      <span class="cad-f-st ${l.etapa === 'matriculado' ? 'ok' : ''}">${l.etapa === 'matriculado' ? 'Matriculado' : p + '%'}</span>
      <i class="cad-bar"><i style="width:${l.etapa === 'matriculado' ? 100 : Math.max(4, p)}%"></i></i></button>`; }).join('') : `<p class="muted">${q ? 'Nada encontrado.' : 'Nenhuma ficha ainda. Clique em "Nova ficha" quando o aluno chegar ou atender a ligação.'}</p>`}</div>
  </section>`;
}

// Campos com data-f="chave" leem/gravam em lead.ficha[chave].
const inp = (f, k, attrs = '') => `<input data-f="${k}" value="${esc(f[k] ?? '')}" ${attrs}>`;
const chk = (f, k, rotulo) => `<label class="cad-chk"><input type="checkbox" data-f="${k}"${f[k] ? ' checked' : ''}><span>${rotulo}</span></label>`;
const rad = (f, k, v, rotulo) => `<label class="cad-rad"><input type="radio" name="r-${k}" data-f="${k}" value="${esc(v)}"${f[k] === v ? ' checked' : ''}><span>${esc(rotulo)}</span></label>`;
const sec = (n, titulo, corpo, extra = '') => `<section class="card cad-sec"${extra}><header class="cad-sec-h"><span class="cond-n">${n}</span><h3>${titulo}</h3></header>${corpo}</section>`;

function profissaoHTML(f) {
  const m = f.cursoId ? material(f.cursoId) : null;
  const doMaterial = (icones) => { const c = (m?.cards || []).filter((x) => icones.includes(x.icone)).map((x) => [x.destaque, x.detalhe].filter(Boolean).join(': ').replace(/\n/g, ', ')).filter(Boolean); return semMarca(c.join(' · ')); };
  const cursos = store.all('courses').filter((c) => c.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome));
  return `<div class="cad-prof-top"><label>Profissão escolhida <select data-f="cursoId"><option value="">Escolha o curso</option>${cursos.map((c) => `<option value="${esc(c.id)}"${c.id === f.cursoId ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
    ${m ? '<span class="muted">Preenchido pelo material do curso. Pode ajustar.</span>' : ''}</div>
    <div class="cad-prof">${PROFISSAO.map(([k, t, ic]) => `<label class="cad-pc"><span>${t}</span><textarea data-f="prof_${k}" rows="3" placeholder="${esc(doMaterial(ic) || '')}">${esc(f['prof_' + k] ?? '')}</textarea></label>`).join('')}</div>
    <p class="cad-conselhos">${esc(CONSELHOS)}</p>`;
}

function investHTML(f) {
  const col = (lado, titulo) => {
    const linhas = INVEST.map(([k, t, parc]) => parc
      ? `<div class="cad-inv-l"><span>${t}</span><span class="cad-inv-parc">${inp(f, `${lado}_${k}_n`, 'inputmode="numeric" placeholder="qtd" aria-label="Quantidade"')}<em>×</em>${inp(f, `${lado}_${k}_v`, 'inputmode="decimal" placeholder="R$" aria-label="Valor da parcela"')}</span></div>`
      : `<div class="cad-inv-l"><span>${t}</span>${inp(f, `${lado}_${k}`, 'inputmode="decimal" placeholder="R$"')}</div>`).join('');
    return `<div class="cad-inv-col"><h4>${titulo}</h4>${linhas}<div class="cad-inv-l cad-inv-tot"><span>Investimento total</span><b data-total="${lado}">${brl(totalInv(f, lado))}</b></div></div>`;
  };
  const prods = f.cursoId ? precosCurso(f.cursoId) : [];
  return `${prods.length ? `<p class="cad-inv-prod">Puxar da tabela: ${prods.map((p) => `<button type="button" class="btn sm ghost" data-tabela="${esc(p.id)}">${esc(String(p.nome).split('·').pop().trim())}</button>`).join('')}</p>` : ''}
    <div class="cad-inv">${col('inv', 'Investimento na sua carreira')}${col('cred', 'Após aprovação do Cred+')}</div>`;
}
function totalInv(f, lado) {
  return INVEST.reduce((s, [k, , parc]) => s + (parc ? num(f[`${lado}_${k}_n`]) * num(f[`${lado}_${k}_v`]) : num(f[`${lado}_${k}`])), 0);
}

function pendHTML(l) {
  const p = fichaPendencias(l);
  return p.length ? `<b>Para liberar a matrícula:</b> ${p.map(esc).join(' · ')}` : '<b class="ok">Ficha pronta para registrar a matrícula.</b>';
}
function fichaHTML(l) {
  const f = l.ficha || {};
  const bloqueado = store.bloqueado?.('leads');
  return `<div class="cad-ficha" data-ficha="${esc(l.id)}"${bloqueado ? ' data-ro' : ''}>
    <header class="cad-ficha-top card">
      <button type="button" class="btn sm ghost" data-cact="voltar">${ICON.left || '‹'} Fichas</button>
      <div><p class="hj-k">Ficha de orientação profissional</p><h2 data-titulo>${esc(f.nome || l.nome || 'Novo atendimento')}</h2><p class="muted"><span data-salvo>Salva sozinha</span> · <span data-prog>${progresso(f)}%</span> preenchida</p>${l.etapa === 'matriculado' ? '' : `<p class="cad-pend" data-pend>${pendHTML(l)}</p>`}</div>
      <div class="row-actions"><button type="button" class="btn sm" data-cact="imprimir">Imprimir</button>${l.etapa === 'matriculado' ? '<span class="cad-f-st ok">Matriculado</span>' : '<button type="button" class="btn sm primary" data-cact="matricular">Registrar matrícula</button>'}</div>
    </header>

    ${sec(1, 'Dados do aluno', `<div class="cad-grid">
      <label>Consultor ${inp(f, 'consultor')}</label><label>Data ${inp(f, 'data', 'type="date"')}</label>
      <label class="cad-2">Nome ${inp(f, 'nome', 'autocomplete="off" required')}</label>
      <label>Telefone / WhatsApp ${inp(f, 'telefone', 'inputmode="tel"')}</label><label>Idade ${inp(f, 'idade', 'inputmode="numeric"')}</label>
      <label>E-mail ${inp(f, 'email', 'type="email"')}</label>
      <label>Como ficou sabendo da escola? <select data-f="origem"><option value="">Escolha</option>${ORIGENS.map((o) => `<option${o === (f.origem || l.origem) ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
      <label class="cad-2">Endereço ${inp(f, 'endereco')}</label>
      <div class="cad-2 cad-linha">Mora perto da escola? ${rad(f, 'perto', 'sim', 'Sim')}${rad(f, 'perto', 'nao', 'Não')}</div>
    </div>`)}

    <p class="cad-faixa">${chk(f, 'equipe', '<b>Apresente a equipe e a estrutura da escola ao aluno</b>')}</p>

    ${sec(2, 'Sondagem', `<p class="muted cad-dica">Perguntas abertas: deixe a pessoa falar e anote com as palavras dela. As respostas viram seus argumentos no fechamento.</p>
      <ol class="cad-qs">${PERGUNTAS.map((p, i) => `<li class="${vazio(f['q' + i]) ? '' : 'ok'}"><span class="cad-qn">${i + 1}</span><div><b>${esc(p)}</b>
        ${i === 0 ? `<div class="cad-linha">${rad(f, 'q0', 'sim', 'Sim')}${rad(f, 'q0', 'nao', 'Não')}</div>`
        : i === 1 ? `<div class="cad-linha">${DIFICULDADES.map((d, j) => chk(f, 'dif' + j, esc(d))).join('')}</div>${inp(f, 'q1', 'placeholder="Anote o que a pessoa disse"')}`
        : inp(f, 'q' + i, 'placeholder="Resposta"')}</div></li>`).join('')}</ol>`)}

    ${sec(3, 'Benefícios e vantagens de escolher a TEC+', `<p class="muted cad-dica">Benefício primeiro, característica depois. Marque o que você apresentou.</p>
      <div class="cad-ben">${BENEFICIOS.map((b, i) => chk(f, 'b' + i, `<span class="cad-bn">${String(i + 1).padStart(2, '0')}</span>${esc(b)}`)).join('')}</div>`)}

    ${sec('★', 'Profissão escolhida', profissaoHTML(f))}

    ${sec(6, 'Fechamento', `<label class="cad-blk">Depois de ter apresentado tudo sobre o curso e a TEC+, ficou com alguma dúvida? <textarea data-f="duvidas" rows="2">${esc(f.duvidas ?? '')}</textarea></label>
      <blockquote class="cad-fala">Seja bem-vindo(a) à TEC+ e parabéns pela decisão de melhoria na sua carreira profissional! <small>(aperto de mão)</small></blockquote>
      <p class="cad-sub">Documentos para garantir a vaga</p><div class="cad-linha">${DOCUMENTOS.map((d, i) => chk(f, 'doc' + i, esc(d))).join('')}</div>
      <div class="cad-grid"><label>Vagas restantes nesta turma ${inp(f, 'vagas', 'inputmode="numeric" placeholder="só o número real"')}</label>
      <div class="cad-linha">Costuma pagar suas compras: ${PAGAMENTOS.map(([v, n]) => rad(f, 'pagamento', v, n)).join('')}</div></div>`)}

    ${sec(4, 'Investimento', investHTML(f))}

    ${sec(7, 'Campanha aluno indica amigo', `<div class="cad-ind">${[0, 1, 2, 3, 4, 5].map((i) => `<div class="cad-ind-l"><span>${i + 1}</span>${inp(f, `ind${i}_nome`, 'placeholder="Nome" aria-label="Nome do indicado ' + (i + 1) + '"')}${inp(f, `ind${i}_tel`, 'placeholder="Telefone" inputmode="tel" aria-label="Telefone do indicado ' + (i + 1) + '"')}</div>`).join('')}</div>
      <button type="button" class="btn sm" data-cact="indicados">Criar leads das indicações</button>`)}

    ${sec('✓', 'Explicações finais', `<div class="cad-ben">${EXPLICACOES.map((e, i) => chk(f, 'e' + i, esc(e))).join('')}</div>
      <div class="cad-aval"><span>Como você avalia seu atendimento?</span>${AVALIACAO.map(([v, em, n]) => `<label class="cad-face"><input type="radio" name="r-aval" data-f="aval" value="${v}"${f.aval === v ? ' checked' : ''}><span aria-label="${n}">${em}</span></label>`).join('')}</div>`)}
  </div>`;
}

// ---------- Meu mês ----------
const diasDoMes = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
function realAuto(ym, d) {
  const data = `${ym}-${String(d).padStart(2, '0')}`;
  const r = store.get('placar', `${data}_${meuId()}`) || {};
  const atend = fichas().filter((l) => l.ficha.data === data && (l.ficha.consultorId === meuId() || (!l.ficha.consultorId && l.ficha.consultor === myName()))).length;
  return { lig: r.atendidas || 0, vendas: (r.matriculas || []).length, atend };
}
function valorDia(c, ym, d, k, lado) {
  const v = c[ym]?.diario?.[d]?.[k]?.[lado];
  if (!vazio(v)) return { v: num(v), auto: false };
  if (lado === 'p') { const padrao = c[ym]?.planoPadrao?.[k]; return { v: num(padrao), auto: !vazio(padrao) }; }
  const a = realAuto(ym, d)[k]; return { v: a || 0, auto: !!a };
}
function mesHTML() {
  const c = meuCaderno(); const m = c[mes] || {}; const nd = diasDoMes(mes);
  const hojeD = mes === today().slice(0, 7) ? Number(today().slice(8)) : nd;
  const vendasReal = Array.from({ length: nd }, (_, i) => valorDia(c, mes, i + 1, 'vendas', 'r').v).reduce((a, b) => a + b, 0);
  const box = (k, t, auto) => `<label class="cad-box"><span>${t}</span>${auto !== undefined ? `<b>${auto}</b>` : `<input data-m="${k}" value="${esc(m[k] ?? '')}" inputmode="decimal">`}</label>`;
  const nomeMes = new Date(mes + '-15').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const tot = (lado) => Object.values(MIDIAS).flat().reduce((s, n) => s + num(m.midias?.[n]?.[lado]), 0);
  let acum = 0;
  return `<section class="card cad-mes-top"><div class="cad-mes-nav"><button class="icon-btn" data-mnav="-1" aria-label="Mês anterior">${ICON.left || '‹'}</button><h2>${esc(nomeMes)}</h2><button class="icon-btn" data-mnav="1" aria-label="Próximo mês">${ICON.right || '›'}</button></div>
    <p class="muted">Seu planejamento e seu acompanhamento. Ligações faladas, atendimentos (fichas) e vendas entram sozinhos do placar e das fichas; você pode corrigir.</p></section>

  <section class="card"><p class="hj-k">Planejamento do mês</p>
    <div class="cad-boxes">${box('metaVendas', 'Meta de vendas planejada')}${box('superVendas', 'Supermeta de vendas')}${box('', 'Vendas realizadas', vendasReal)}
    ${box('metaFat', 'Meta de faturamento (R$)')}${box('superFat', 'Supermeta de faturamento (R$)')}${box('fatReal', 'Faturamento realizado (R$)')}</div>
    <div class="table-wrap"><table class="tbl cad-midias"><thead><tr><th>Mídia</th><th class="r">Planejado</th><th class="r">Realizado</th></tr></thead><tbody>
    ${Object.entries(MIDIAS).map(([g, ns]) => `<tr class="cad-grp"><td colspan="3">${esc(g)}</td></tr>${ns.map((n) => `<tr><td>${esc(n)}</td><td class="r"><input data-midia="${esc(n)}" data-lado="p" value="${esc(m.midias?.[n]?.p ?? '')}" inputmode="numeric" aria-label="${esc(n)} planejado"></td><td class="r"><input data-midia="${esc(n)}" data-lado="r" value="${esc(m.midias?.[n]?.r ?? '')}" inputmode="numeric" aria-label="${esc(n)} realizado"></td></tr>`).join('')}`).join('')}
    <tr class="cad-tot"><td>Total</td><td class="r">${tot('p')}</td><td class="r">${tot('r')}</td></tr></tbody></table></div>
  </section>

  <section class="card"><header class="card-head"><div><p class="hj-k">Acompanhamento diário</p><h2>Planejado × realizado</h2></div>
    <div class="cad-padrao">Plano de todo dia: ${DIARIO.map(([k, n]) => `<label>${esc(n)} <input data-padrao="${k}" value="${esc(m.planoPadrao?.[k] ?? '')}" inputmode="numeric"></label>`).join('')}</div></header>
    <div class="table-wrap"><table class="tbl cad-diario"><thead><tr><th rowspan="2">Dia</th>${DIARIO.map(([, n]) => `<th colspan="2" class="c">${esc(n)}</th>`).join('')}<th rowspan="2" class="r">Acum.</th></tr><tr>${DIARIO.map(() => '<th>Plan.</th><th>Real.</th>').join('')}</tr></thead><tbody>
    ${Array.from({ length: nd }, (_, i) => i + 1).map((d) => { const vv = valorDia(c, mes, d, 'vendas', 'r').v; acum += vv; const futuro = d > hojeD;
      return `<tr class="${d === hojeD && mes === today().slice(0, 7) ? 'hoje' : ''}${futuro ? ' futuro' : ''}"><td>${String(d).padStart(2, '0')}</td>${DIARIO.map(([k]) => ['p', 'r'].map((lado) => { const x = valorDia(c, mes, d, k, lado); const bateu = lado === 'r' && !futuro && valorDia(c, mes, d, k, 'p').v > 0 && x.v >= valorDia(c, mes, d, k, 'p').v;
        return `<td class="${lado === 'r' ? 'real' : ''}${bateu ? ' bateu' : ''}"><input data-dia="${d}" data-k="${k}" data-lado="${lado}" value="${x.v || (x.auto ? 0 : '')}" class="${x.auto ? 'auto' : ''}" inputmode="numeric" aria-label="Dia ${d} ${k} ${lado === 'p' ? 'planejado' : 'realizado'}"></td>`; }).join('')).join('')}<td class="r"><b>${acum}</b></td></tr>`; }).join('')}
    </tbody></table></div>
  </section>

  <section class="card"><p class="hj-k">Placar de disciplina</p><h2>Dias em que você bateu a meta</h2><p class="muted">O dia acende sozinho quando o realizado alcança o planejado.</p>
    ${DISCIPLINA.map(([k, n]) => { const bat = Array.from({ length: nd }, (_, i) => i + 1).filter((d) => d <= hojeD && valorDia(c, mes, d, k, 'p').v > 0 && valorDia(c, mes, d, k, 'r').v >= valorDia(c, mes, d, k, 'p').v);
      return `<div class="cad-disc"><p><b>Meta de ${esc(n.toLowerCase())}</b><span>${bat.length} de ${Math.min(hojeD, nd)} dias</span></p><div class="cad-dias">${Array.from({ length: nd }, (_, i) => i + 1).map((d) => `<span class="${bat.includes(d) ? 'on' : d > hojeD ? 'fut' : ''}">${d}</span>`).join('')}</div></div>`; }).join('')}
    <p class="cad-sub">Rotina semanal</p>
    <div class="cad-sem">${[0, 1, 2, 3].map((i) => { const r = m.semanal?.[i] || {}; return `<div class="cad-sem-c"><input data-sem="${i}" data-sk="t" value="${esc(r.t || '')}" placeholder="Rotina ${i + 1} (ex.: 1 ação de indicação)" aria-label="Rotina semanal ${i + 1}">
      <div>${[0, 1, 2, 3].map((s) => `<label><input type="checkbox" data-sem="${i}" data-sk="s${s}"${r['s' + s] ? ' checked' : ''}><span>S${s + 1}</span></label>`).join('')}</div></div>`; }).join('')}</div>
  </section>`;
}

// ---------- Minhas metas ----------
function metasHTML() {
  const c = meuCaderno(); const mp = c.metasPessoais || {};
  return `<section class="card"><p class="hj-k">Definição de metas</p><h2>Onde você quer chegar</h2><p class="muted">Meta boa tem número, data, alguém que cobra (guardião) e um motivo forte (alavanca). Só você vê.</p>
    <div class="table-wrap"><table class="tbl cad-metas"><thead><tr><th>Categoria</th>${METAS_COL.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
    ${METAS_CAT.map((cat, i) => `<tr><th scope="row">${esc(cat)}</th>${METAS_COL.map(([k, n]) => `<td><textarea data-mp="cat${i}_${k}" rows="2" aria-label="${esc(cat)}: ${n}">${esc(mp[`cat${i}_${k}`] ?? '')}</textarea></td>`).join('')}</tr>`).join('')}
    </tbody></table></div></section>
  <section class="card"><p class="hj-k">Da meta à rotina</p><h2>Meta · iniciativas · rotinas</h2>
    <div class="cad-mir">${[0, 1, 2, 3, 4].map((i) => `<div class="cad-mir-b"><label class="cad-mir-meta">Meta ${i + 1}<textarea data-mp="m${i}" rows="3">${esc(mp['m' + i] ?? '')}</textarea></label>
      <div class="cad-mir-l"><span>Iniciativa</span><span>Rotina</span>${[0, 1, 2, 3, 4].map((j) => `<input data-mp="m${i}_i${j}" value="${esc(mp[`m${i}_i${j}`] ?? '')}" aria-label="Meta ${i + 1}, iniciativa ${j + 1}"><input data-mp="m${i}_r${j}" value="${esc(mp[`m${i}_r${j}`] ?? '')}" aria-label="Meta ${i + 1}, rotina ${j + 1}">`).join('')}</div></div>`).join('')}</div>
    <p class="hint">Transforme as rotinas em blocos de horário em <a href="#arsenal">Meu Perfil › Minha rotina</a> e coloque no calendário do celular.</p></section>`;
}

// ---------- Interação ----------
function lerFicha(root) {
  const f = {};
  root.querySelectorAll('[data-f]').forEach((el) => {
    const k = el.dataset.f;
    if (el.type === 'checkbox') f[k] = el.checked;
    else if (el.type === 'radio') { if (el.checked) f[k] = el.value; else if (!(k in f)) f[k] = ''; }
    else f[k] = el.value.trim();
  });
  return f;
}
let tSalvar = null;
function salvarFicha(root) {
  const wrap = root.querySelector('[data-ficha]'); if (!wrap || wrap.hasAttribute('data-ro')) return;
  const l = store.get('leads', wrap.dataset.ficha); if (!l) return;
  const f = { ...l.ficha, ...lerFicha(wrap), atualizado: new Date().toISOString() };
  const topo = { nome: f.nome || l.nome, telefone: f.telefone || l.telefone, cursoId: f.cursoId || l.cursoId, email: f.email || l.email, origem: f.origem || l.origem };
  if (f.telefone) topo.phoneKey = phoneKey(f.telefone);
  store.put('leads', { ...l, ...topo, ficha: f });
  const s = wrap.querySelector('[data-salvo]'); if (s) s.textContent = 'Salvo agora';
  const p = wrap.querySelector('[data-prog]'); if (p) p.textContent = progresso(f) + '%';
  const t = wrap.querySelector('[data-titulo]'); if (t) t.textContent = f.nome || 'Novo atendimento';
  ['inv', 'cred'].forEach((lado) => { const el = wrap.querySelector(`[data-total="${lado}"]`); if (el) el.textContent = brl(totalInv(f, lado)); });
  const pd = wrap.querySelector('[data-pend]'); if (pd) pd.innerHTML = pendHTML(store.get('leads', l.id));
  wrap.querySelectorAll('.cad-qs li').forEach((li, i) => li.classList.toggle('ok', !vazio(f['q' + i])));
}
function salvarMes(root, ctx, redesenhar = false) {
  const c = meuCaderno(); const m = { ...(c[mes] || {}) };
  root.querySelectorAll('[data-m]').forEach((el) => { m[el.dataset.m] = el.value.trim(); });
  m.midias = {}; root.querySelectorAll('[data-midia]').forEach((el) => { (m.midias[el.dataset.midia] ||= {})[el.dataset.lado] = el.value.trim(); });
  m.planoPadrao = {}; root.querySelectorAll('[data-padrao]').forEach((el) => { m.planoPadrao[el.dataset.padrao] = el.value.trim(); });
  m.diario = { ...(m.diario || {}) };
  root.querySelectorAll('[data-dia]').forEach((el) => { if (!el.dataset.mexeu) return; const { dia, k, lado } = el.dataset; ((m.diario[dia] ||= {})[k] ||= {})[lado] = el.value.trim(); });
  m.semanal = [0, 1, 2, 3].map((i) => { const o = {}; root.querySelectorAll(`[data-sem="${i}"]`).forEach((el) => { o[el.dataset.sk] = el.type === 'checkbox' ? el.checked : el.value.trim(); }); return o; });
  salvarCaderno({ ...c, [mes]: m });
  if (redesenhar) redesenharMantendoFoco(root, ctx);
}
// Redesenha depois que o foco já foi para o próximo campo (Tab) e devolve o foco a ele.
function redesenharMantendoFoco(root, ctx) {
  setTimeout(() => {
    const a = document.activeElement; const ds = a && root.contains(a) ? { ...a.dataset } : null;
    ctx.refresh();
    if (!ds) return;
    const sel = Object.entries(ds).filter(([k]) => k !== 'mexeu').map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('');
    const n = sel && document.querySelector('#main ' + sel); if (n) { n.focus(); if (n.select) n.select(); }
  }, 0);
}
function salvarMetas(root) {
  const c = meuCaderno(); const mp = { ...(c.metasPessoais || {}) };
  root.querySelectorAll('[data-mp]').forEach((el) => { mp[el.dataset.mp] = el.value.trim(); });
  salvarCaderno({ ...c, metasPessoais: mp });
}

function escolherLead(ctx) {
  const ls = store.all('leads').filter((l) => !l.ficha && l.etapa !== 'perdido').sort((a, b) => String(b.entrada || '').localeCompare(String(a.entrada || ''))).slice(0, 200);
  if (!ls.length) return toast('Nenhum lead sem ficha. Use "Nova ficha".', 'warn');
  openDialog({
    title: 'Ficha de um lead', saveLabel: 'Abrir ficha',
    fields: [{ name: 'lead', label: 'Lead', type: 'select', options: ls.map((l) => [l.id, `${l.nome || 'Sem nome'}${l.telefone ? ' · ' + l.telefone : ''}${l.cursoId ? ' · ' + courseName(l.cursoId) : ''}`]), full: true }],
    onSave: (d) => {
      const l = store.get('leads', d.lead); if (!l) return;
      store.put('leads', { ...l, ficha: { consultor: myName(), consultorId: meuId(), data: today(), nome: l.nome || '', telefone: l.telefone || '', email: l.email || '', cursoId: l.cursoId || '', origem: l.origem || '', atualizado: new Date().toISOString() } });
      fichaId = l.id; ctx.refresh();
    },
  });
}

export function mount(root, ctx) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button, [data-abrir]'); if (!b) return;
    if (b.dataset.cab) { aba = b.dataset.cab; if (aba !== 'ficha') fichaId = null; return ctx.refresh(); }
    if (b.dataset.abrir) { fichaId = b.dataset.abrir; ctx.refresh(); return scrollTo({ top: 0 }); }
    if (b.dataset.mnav) { salvarMes(root, ctx); const [y, mm] = mes.split('-').map(Number); const d = new Date(y, mm - 1 + Number(b.dataset.mnav), 1); mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return ctx.refresh(); }
    if (b.dataset.tabela) {
      const p = store.get('products', b.dataset.tabela); const wrap = root.querySelector('[data-ficha]'); if (!p || !wrap) return;
      const set = (k, v) => { const el = wrap.querySelector(`[data-f="${k}"]`); if (el) el.value = v ?? ''; };
      set('inv_entrada', p.taxaMatricula ?? p.valor ?? '');
      const bl = Array.isArray(p.blocos) ? p.blocos : [{ n: p.parcelas, v: p.mensalidade }];
      set('inv_parc1_n', bl[0]?.n); set('inv_parc1_v', bl[0]?.v); set('inv_parc2_n', bl[1]?.n ?? ''); set('inv_parc2_v', bl[1]?.v ?? '');
      salvarFicha(root); return toast('Valores da tabela "' + p.nome + '" (pagando até o dia 10).');
    }
    const act = b.dataset.cact;
    if (act === 'nova') { if (store.bloqueado?.('leads')) return; fichaId = novaFicha(); ctx.refresh(); setTimeout(() => root.querySelector('[data-f="nome"]')?.focus(), 50); return; }
    if (act === 'do-lead') return escolherLead(ctx);
    if (act === 'voltar') { salvarFicha(root); fichaId = null; return ctx.refresh(); }
    if (act === 'imprimir') { salvarFicha(root); return window.print(); }
    if (act === 'matricular') { salvarFicha(root); const l = store.get('leads', fichaId); if (l) matriculaDialog(l, ctx, { onDone: () => ctx.refresh() }); return; }
    if (act === 'indicados') {
      salvarFicha(root); const l = store.get('leads', fichaId); if (!l) return;
      const f = l.ficha; const existentes = new Set(store.all('leads').map((x) => phoneKey(x.telefone || '')).filter(Boolean));
      let n = 0;
      for (let i = 0; i < 6; i++) {
        const nome = f[`ind${i}_nome`]; const tel = f[`ind${i}_tel`];
        if (!nome || !tel || existentes.has(phoneKey(tel))) continue;
        store.put('leads', { id: uid('le_'), nome, telefone: tel, phoneKey: phoneKey(tel), entrada: today(), etapa: 'novo', funilId: pipeline().id, origem: 'Indicação', responsavel: myName(), obs: `Indicado(a) por ${l.nome || f.nome}`, historico: [{ data: today(), etapa: 'novo' }] });
        existentes.add(phoneKey(tel)); n++;
      }
      return toast(n ? `${n} lead(s) de indicação criados no funil.` : 'Nenhuma indicação nova (sem nome/telefone ou já cadastrada).', n ? 'ok' : 'warn');
    }
  });
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches('[data-cbusca]')) { busca = el.value; const pos = el.selectionStart; ctx.refresh(); const n = root.querySelector('[data-cbusca]') || document.querySelector('[data-cbusca]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
    if (el.closest('[data-ficha]')) { clearTimeout(tSalvar); tSalvar = setTimeout(() => salvarFicha(root), 500); const s = root.querySelector('[data-salvo]'); if (s) s.textContent = 'Salvando…'; return; }
    if (el.matches('[data-dia]')) { el.dataset.mexeu = '1'; el.classList.remove('auto'); }
    if (aba === 'mes') { clearTimeout(tSalvar); tSalvar = setTimeout(() => salvarMes(root, ctx), 600); return; }
    if (aba === 'metas') { clearTimeout(tSalvar); tSalvar = setTimeout(() => salvarMetas(root), 600); }
  });
  root.addEventListener('change', (e) => {
    const el = e.target;
    if (el.closest('[data-ficha]')) { clearTimeout(tSalvar); salvarFicha(root); if (el.dataset.f === 'cursoId') ctx.refresh(); return; }
    // No mês, ao sair do campo, redesenha para atualizar acumulado, totais e o placar de disciplina.
    if (aba === 'mes') { clearTimeout(tSalvar); salvarMes(root, ctx, el.type !== 'checkbox'); }
  });
}
