// Kit de Vendas (rota "hoje"): o arsenal do vendedor. Material do curso em colagem (cards com as respostas,
// tabela de preço, objeções, resumo para o WhatsApp) e scripts de ligação/WhatsApp com botão de copiar. A coordenação edita; o time usa. Ficam em settings.roteiros (todos leem, só gestão grava).

import { store } from '../store.js';
import { esc, uid } from '../util.js';
import { ICON, openDialog, toast, copyText } from '../ui.js';
import { auth } from '../auth.js';
import { isFull } from '../access.js';
import { metas } from './placar.js';
import { ETAPAS, GATILHOS, FONTES, CHAVE, PASSOS, PERGUNTAS, DIFICULDADES, BENEFICIOS, DOCUMENTOS, EXPLICACOES } from '../conducao.js';
import { linhaAgora } from '../rotina.js';
import { painelCurso, mensagemCurso, materialDialog, material, precosCurso, marcar, paraWhats, barraMarcacao, ligarMarcacao } from '../material.js';

export const CATS = [
  ['abertura', 'Abertura da ligação'],
  ['qualificacao', 'Perguntas para qualificar'],
  ['apresentacao', 'Apresentar o curso'],
  ['objecoes', 'Objeções'],
  ['fechamento', 'Fechamento'],
  ['whatsapp', 'WhatsApp e follow-up'],
];

export const PADRAO = [
  { cat: 'abertura', titulo: 'Primeira ligação para quem pediu informação', texto: 'Oi, [nome]! Aqui é [seu nome], da [escola]. Tudo bem? Você pediu informação sobre o curso de [curso], certo? Tenho dois minutinhos para te contar como funciona e tirar suas dúvidas. Pode falar agora?' },
  { cat: 'abertura', titulo: 'Retorno de quem não atendeu', texto: 'Oi, [nome]! Sou [seu nome], da [escola]. Te liguei mais cedo sobre o curso de [curso]. As vagas da próxima turma estão sendo preenchidas e eu queria garantir que você não perca. Qual o melhor horário para conversarmos?' },
  { cat: 'qualificacao', titulo: 'Entender o momento da pessoa', texto: '1. O que te fez procurar o curso de [curso] agora?\n2. Você já trabalha na área ou quer começar?\n3. Quando você gostaria de começar?\n4. Qual turno fica melhor para você: manhã, tarde ou noite?\n5. Quem mais participa dessa decisão com você?' },
  { cat: 'apresentacao', titulo: 'Apresentação em 30 segundos', texto: 'O curso de [curso] tem [duração], com aulas [presenciais/práticas] no turno [turno]. Você sai preparado(a) para [resultado: trabalhar na área, fazer o estágio, conseguir o certificado]. A próxima turma começa em [data].' },
  { cat: 'objecoes', titulo: '"Está caro"', texto: 'Entendo. Me diz uma coisa: se o valor coubesse no seu mês, o curso faria sentido para você? [Se sim] Então vamos ver juntos a forma de pagamento: temos a opção em [parcelas] de [valor], que fica menos de [valor por dia] por dia.' },
  { cat: 'objecoes', titulo: '"Vou pensar"', texto: 'Claro, é uma decisão importante. Para eu te ajudar: o que ainda está pesando mais, o horário, o valor ou outra coisa? [Ouça] Posso reservar sua vaga hoje sem compromisso até [data], assim você pensa com calma sem perder a turma.' },
  { cat: 'objecoes', titulo: '"Não tenho tempo"', texto: 'Muita gente que estuda com a gente trabalha também. O curso é [turno/dias], pensado para quem tem rotina corrida. Qual seria o horário que caberia melhor na sua semana?' },
  { cat: 'fechamento', titulo: 'Fechar a matrícula', texto: 'Pelo que você me contou, o curso de [curso] encaixa no que você quer. Vamos garantir sua vaga? Para a matrícula eu preciso só de [documentos/dados]. Prefere pagar a primeira parcela no Pix ou no cartão?' },
  { cat: 'whatsapp', titulo: 'Depois da ligação', texto: 'Oi, [nome]! Foi ótimo falar com você. Como combinamos, seguem as informações do curso de [curso]: [resumo]. Qualquer dúvida, é só me chamar aqui. Sua vaga fica reservada até [data].' },
  { cat: 'whatsapp', titulo: 'Retomar contato (sumiu)', texto: 'Oi, [nome]! Tudo bem? Passando para saber se ficou alguma dúvida sobre o curso de [curso]. A turma de [data] está quase fechando. Quer que eu guarde sua vaga?' },
];

let cat = 'abertura';
let busca = '';
let cursoSel = null;
let aba = 'curso';
const ABAS = [['curso', 'Material do curso'], ['conducao', 'Condução da venda'], ['gatilhos', 'Gatilhos que vendem'], ['scripts', 'Scripts']];
// Ordem: curso com material, depois só com tabela de preço, depois vazio.
const temKit = (c) => (material(c.id) ? 0 : precosCurso(c.id).length ? 1 : 2);
const cursos = () => store.all('courses').filter((c) => c.ativo !== false).sort((a, b) => temKit(a) - temKit(b) || String(a.nome).localeCompare(String(b.nome)));
const gestor = () => isFull(auth.member?.role || null);
export function roteiros() {
  const r = store.settings().roteiros;
  return Array.isArray(r) ? r : PADRAO.map((x, i) => ({ id: 'p' + i, ...x }));
}
function salvarTodos(lista) { store.put('settings', { ...store.settings(), id: 'main', roteiros: lista }); }

function topo() {
  const m = metas();
  return `<section class="card hj-meta"><div><p class="hj-k">Sua meta de hoje</p>
      <h2>${m.ligacoes} ligações · ${m.atencao} com atenção · ${m.matriculas} matrícula${m.matriculas === 1 ? '' : 's'}</h2>
      ${linhaAgora() || '<p class="muted">Monte sua rotina em <a href="#arsenal">Meu Perfil</a> e coloque no calendário do celular.</p>'}</div>
    <a class="btn primary" href="#placar">Abrir o placar ${ICON.arrow}</a></section>`;
}

export function render() {
  const lista = roteiros();
  const q = busca.trim().toLowerCase();
  const vis = lista.filter((r) => (q ? (r.titulo + ' ' + r.texto).toLowerCase().includes(q) : r.cat === cat));
  const nav = `<nav class="kit-abas" role="tablist" aria-label="Kit de vendas">${ABAS.map(([id, nome]) => `<button type="button" role="tab" data-aba="${id}" aria-selected="${id === aba}">${nome}</button>`).join('')}</nav>`;
  if (aba === 'curso') return topo() + nav + materialSec();
  if (aba === 'conducao') return topo() + nav + conducaoSec();
  if (aba === 'gatilhos') return topo() + nav + gatilhosSec();
  return topo() + nav + `<section class="card hj-kit">
    <header class="card-head"><div><p class="hj-k">Kit de vendas</p><h2>Scripts e roteiros</h2></div>
      ${gestor() ? `<div class="row-actions">${lista.some((r) => r.id.startsWith('tm-')) ? '' : '<button class="btn sm ghost" data-act="tecmais">Carregar roteiro TEC Mais</button>'}<button class="btn sm" data-act="novo">${ICON.plus} Novo roteiro</button></div>` : ''}</header>
    <input class="hj-busca" type="search" placeholder="Buscar: caro, pensar, fechamento…" value="${esc(busca)}" data-busca aria-label="Buscar roteiro">
    ${q ? '' : `<nav class="hj-cats" role="tablist">${CATS.map(([id, nome]) => `<button type="button" role="tab" data-cat="${id}" aria-selected="${id === cat}">${nome}<span>${lista.filter((r) => r.cat === id).length}</span></button>`).join('')}</nav>`}
    <div class="hj-scripts">${vis.length ? vis.map((r) => `<article class="hj-sc">
      <header><b>${esc(r.titulo)}</b>${gestor() ? `<button class="btn sm ghost" data-edit="${esc(r.id)}">Editar</button>` : ''}</header>
      <p>${marcar(r.texto).replace(/\[([^\]]+)\]/g, '<mark class="mk-var">[$1]</mark>').replace(/\n/g, '<br>')}</p>
      <button class="btn sm" data-copiar="${esc(r.id)}">${ICON.copy} Copiar</button></article>`).join('') : '<p class="muted">Nada aqui ainda.</p>'}</div>
    <p class="hint">O que está entre [colchetes] você troca na hora pelo nome, curso e data.</p>
  </section>`;
}

// Condução da venda: Início, Meio e Fim, com as frases e perguntas que levam até a matrícula.
const TIPO = { pergunta: 'Pergunta', frase: 'Fale', dica: 'Dica' };
// Passo a passo do atendimento (Caderno do Matriculador): as perguntas da ficha na ordem da conversa.
function passoAPasso() {
  const lista = (itens, cls = '') => `<ol class="pp-lista ${cls}">${itens.join('')}</ol>`;
  const corpo = {
    0: `<p class="muted">Antes de atender: mídias do mês planejadas e meta do dia definida. <a href="#caderno">Planejar no Caderno</a></p>`,
    1: `<p class="muted">Perguntas abertas, uma de cada vez. Deixe a pessoa falar e anote com as palavras dela: as respostas viram seus argumentos no fechamento.</p>
      <p class="pp-leg"><span class="pp-tag">Chave</span> as 6 perguntas que mais decidem a venda. Se o tempo for curto, faça estas.</p>
      ${lista(PERGUNTAS.map((q, i) => `<li${CHAVE[i] ? ' class="chave"' : ''}><span class="pp-n">${i + 1}</span><div><b>${esc(q)}</b>${CHAVE[i] ? `<p class="pp-por"><span class="pp-tag">Chave</span>${esc(CHAVE[i])}</p>` : ''}${i === 0 ? '<p class="pp-op"><span>Sim</span><span>Não</span></p>' : i === 1 ? `<p class="pp-op">${DIFICULDADES.map((d) => `<span>${esc(d)}</span>`).join('')}</p>` : ''}</div></li>`), 'pp-qs')}
      <button type="button" class="btn sm ghost" data-copiar-perguntas>${ICON.copy} Copiar as 16 perguntas</button>`,
    2: `<p class="muted">Benefício primeiro, característica depois. Ligue cada um a uma resposta da sondagem.</p>${lista(BENEFICIOS.map((b) => `<li>${esc(b)}</li>`), 'pp-ben')}`,
    3: `<p class="muted">Condição, prazo e preço, nessa ordem. Mostre o valor da parcela antes do total e use a tabela do curso.</p>`,
    4: `<p class="muted">Não fechou? Registre no funil com a próxima ação e a data do retorno.</p>`,
    5: `<p class="muted">Responda a objeção com a resposta da própria pessoa na sondagem. <button type="button" class="pp-link" data-aba="gatilhos">Ver os gatilhos</button></p>`,
    6: `<p class="muted">Pergunta fechada: "Podemos garantir sua vaga hoje?"</p>
      <blockquote class="pp-fala">Seja bem-vindo(a) à TEC+ e parabéns pela decisão de melhoria na sua carreira profissional! <small>(aperto de mão)</small></blockquote>
      <p class="pp-sub">Documentos para garantir a vaga</p><p class="pp-op">${DOCUMENTOS.map((d) => `<span>${esc(d)}</span>`).join('')}</p>
      <p class="pp-sub">Explicações finais</p>${lista(EXPLICACOES.map((e) => `<li>${esc(e)}</li>`), 'pp-ben')}`,
    7: `<p class="muted">Peça até 6 indicações (campanha aluno indica amigo) e feche com a pergunta:</p><blockquote class="pp-fala">Como você avalia seu atendimento? <small>😊 Bom · 😐 Regular · ☹️ Ruim</small></blockquote>`,
  };
  return `<section class="kit-pp">
    <header class="kit-cond-head"><p class="hj-k">Passo a passo do atendimento</p><h2>Ficha de Orientação Profissional</h2>
      <p class="muted">A ordem do atendimento, com as perguntas da ficha. Para anotar as respostas do aluno, abra a ficha no <a href="#caderno">Caderno de Atendimento</a>.</p></header>
    <ol class="pp-trilha">${PASSOS.map(([t, sub], i) => `<li><details${i === 1 ? ' open' : ''}><summary><span class="cond-n">${i < 7 ? i + 1 : '+'}</span><div><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></summary>
      <div class="pp-corpo">${corpo[i] || ''}</div></details></li>`).join('')}</ol>
  </section>`;
}
function conducaoSec() {
  return `${passoAPasso()}<section class="kit-cond">
    <header class="kit-cond-head"><p class="hj-k">Condução da venda</p><h2>Do "alô" à matrícula</h2>
      <p class="muted">Quem pergunta conduz. Siga as etapas na ordem; as frases com [colchetes] você completa na hora.</p></header>
    <ol class="cond-trilha">${ETAPAS.map((e, i) => `<li class="cond-etapa" data-fase="${esc(e.fase)}">
      <header><span class="cond-n">${i + 1}</span><div><p class="cond-fase">${esc(e.fase)}</p><h3>${esc(e.titulo)}</h3><p class="cond-meta">${marcar(e.meta)}</p></div></header>
      <div class="cond-frases">${e.frases.map((f, j) => `<article class="cond-f cond-${f.tipo}">
        <p class="cond-tipo"><span>${TIPO[f.tipo] || ''}</span>${f.gatilho ? `<em>${esc(f.gatilho)}</em>` : ''}</p>
        <p class="cond-txt">${varChip(marcar(f.texto))}</p>
        ${f.dica ? `<p class="cond-dica">${marcar(f.dica)}</p>` : ''}
        ${f.tipo === 'dica' ? '' : `<button type="button" class="btn sm ghost" data-copiar-frase="${i}.${j}">${ICON.copy} Copiar</button>`}
      </article>`).join('')}</div></li>`).join('')}</ol>
  </section>`;
}
function gatilhosSec() {
  return `<section class="kit-gat">
    <header class="kit-cond-head"><p class="hj-k">Gatilhos que vendem</p><h2>Por que a pessoa diz "sim"</h2>
      <p class="muted">Cada gatilho com a hora certa de usar, uma frase pronta e o limite ético. Gatilho inventado vende uma vez e queima a escola.</p></header>
    <div class="gat-grid">${GATILHOS.map((g, i) => `<article class="gat${i % 5 === 0 ? ' gat-largo' : ''}">
      <header><span class="mc-ic">${ICON[g.icone] || ICON.check}</span><div><h3>${esc(g.nome)}</h3><small>${esc(g.fonte)}</small></div></header>
      <p class="gat-ideia">${marcar(g.ideia)}</p>
      <p class="gat-quando"><b>Quando:</b> ${marcar(g.quando)}</p>
      <blockquote class="gat-frase">${varChip(marcar(g.frase))}</blockquote>
      <p class="gat-cuidado">${marcar(g.cuidado)}</p>
    </article>`).join('')}</div>
    <p class="hint">Base: ${FONTES.map(esc).join(' · ')}.</p>
  </section>`;
}
const varChip = (h) => h.replace(/\[([^\]]+)\]/g, '<mark class="mk-var">[$1]</mark>');

function materialSec() {
  const cs = cursos();
  if (!cs.length) return `<section class="card kit-col kit-vazio"><p class="hj-k">Material do curso</p>
    <h2>Cadastre o primeiro curso</h2>
    <p class="muted">${gestor() ? 'Cada curso ganha cards com as respostas para a ligação (tempo, horário, parcelas, onde trabalhar), as objeções e o resumo para o WhatsApp. Os cursos da TEC Mais (Enfermagem, Administração, Segurança do Trabalho, APH e Injetáveis) já vêm preenchidos com o modelo da página.' : 'Peça para a coordenação cadastrar os cursos.'}</p>
    ${gestor() ? `<button type="button" class="btn primary" data-act="novo-curso">${ICON.plus} Cadastrar curso</button>` : ''}</section>`;
  if (!cs.some((c) => c.id === cursoSel)) cursoSel = cs[0].id;
  return `<section class="kit-col">
    <nav class="hj-cats kit-cursos" role="tablist" aria-label="Curso">${cs.map((c) => `<button type="button" role="tab" data-curso="${esc(c.id)}" aria-selected="${c.id === cursoSel}">${esc(c.nome)}</button>`).join('')}${gestor() ? `<button type="button" class="kit-add" data-act="novo-curso">${ICON.plus} Curso</button><a class="kit-cfg" href="#config?aba=escola">Gerenciar cursos</a>` : ''}</nav>
    ${painelCurso(cursoSel, { editar: gestor() })}
  </section>`;
}

// Cadastro rápido de curso direto do Kit; ao salvar, abre o editor de material.
function novoCurso(ctx) {
  openDialog({
    title: 'Novo curso',
    fields: [
      { name: 'nome', label: 'Nome do curso', required: true, full: true, hint: 'Ex.: Técnico em Enfermagem. Com o nome de um curso da TEC Mais (Enfermagem, Administração, Segurança do Trabalho, APH, Injetáveis), o material já vem preenchido.' },
      { name: 'preco', label: 'Valor da matrícula (R$)', type: 'number' },
    ],
    saveLabel: 'Cadastrar e montar material',
    onSave: (d) => {
      const id = uid('co_');
      store.put('courses', { id, nome: d.nome, preco: d.preco, ativo: true });
      cursoSel = id; toast('Curso cadastrado.'); ctx.refresh();
      setTimeout(() => materialDialog(store.get('courses', id), () => ctx.refresh()), 0);
    },
  });
}

function editar(r, ctx) {
  openDialog({
    title: r ? 'Editar roteiro' : 'Novo roteiro', wide: true,
    html: barraMarcacao(),
    onOpen: (f, d) => ligarMarcacao(d),
    fields: [
      { name: 'titulo', label: 'Título', value: r?.titulo, required: true, full: true },
      { name: 'cat', label: 'Categoria', type: 'select', options: CATS, value: r?.cat || cat, full: true },
      { name: 'texto', label: 'Texto', type: 'textarea', rows: 8, value: r?.texto, required: true, full: true, hint: 'Use [colchetes] para o que muda: [nome], [curso], [data]. Marque o que o vendedor não pode esquecer de falar.' },
    ],
    onSave: (d) => {
      const lista = roteiros().slice();
      if (r) lista[lista.findIndex((x) => x.id === r.id)] = { ...r, ...d }; else lista.push({ id: uid('rt_'), ...d });
      salvarTodos(lista); cat = d.cat; toast('Roteiro salvo.'); ctx.refresh();
    },
    onDelete: r ? () => { salvarTodos(roteiros().filter((x) => x.id !== r.id)); ctx.refresh(); } : null,
  });
}

export function mount(root, ctx) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.aba) { aba = b.dataset.aba; return ctx.refresh(); }
    if (b.hasAttribute('data-copiar-perguntas')) return copyText(PERGUNTAS.map((q, i) => `${i + 1}. ${q}`).join('\n'), b);
    if (b.dataset.copiarFrase) { const [i, j] = b.dataset.copiarFrase.split('.').map(Number); const f = ETAPAS[i]?.frases[j]; if (f) copyText(paraWhats(f.texto), b); return; }
    if (b.dataset.curso) { cursoSel = b.dataset.curso; return ctx.refresh(); }
    if (b.dataset.copiarCurso) { const t = mensagemCurso(b.dataset.copiarCurso); return t ? copyText(t, b) : toast('Este curso ainda não tem resumo.', 'warn'); }
    if (b.dataset.material) return materialDialog(store.get('courses', b.dataset.material), () => ctx.refresh());
    if (b.dataset.cat) { cat = b.dataset.cat; return ctx.refresh(); }
    if (b.dataset.copiar) { const r = roteiros().find((x) => x.id === b.dataset.copiar); if (r) copyText(paraWhats(r.texto)); return; }
    if (b.dataset.edit) return editar(roteiros().find((x) => x.id === b.dataset.edit), ctx);
    if (b.dataset.act === 'novo') return editar(null, ctx);
    if (b.dataset.act === 'novo-curso') return novoCurso(ctx);
    if (b.dataset.act === 'tecmais') { import('../tecmais.js').then(({ ROTEIROS_TECMAIS }) => { const ids = new Set(ROTEIROS_TECMAIS.map((r) => r.id)); salvarTodos([...ROTEIROS_TECMAIS, ...roteiros().filter((r) => !ids.has(r.id))]); toast('Roteiro de Enfermagem carregado.'); ctx.refresh(); }); return; }
  });
  const inp = root.querySelector('[data-busca]');
  inp?.addEventListener('input', () => {
    busca = inp.value;
    const pos = inp.selectionStart;
    ctx.refresh();
    const n = document.querySelector('[data-busca]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
  });
}
