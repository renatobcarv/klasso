// Material de matrícula por curso, em CARDS: cada card responde uma pergunta do lead
// (título = a pergunta, destaque = a resposta curta e grande, detalhe = o resto).
// Fica em course.material (coleção courses). Sem material salvo, cursos conhecidos usam um modelo
// tirado da página oficial do curso (números copiados como estão lá: não arredondar nem inventar).

import { store } from './store.js';
import { esc, norm } from './util.js';
import { courseName } from './metrics.js';
import { myName } from './leads.js';
import { openDialog, toast, copyText, ICON } from './ui.js';

/** Ícones que o card pode usar (nome → rótulo no editor). */
export const ICONES = { relogio: 'Tempo', lua: 'Horário', dinheiro: 'Valores', mao: 'Prática', livro: 'Grade', maleta: 'Trabalho', salario: 'Salário', presente: 'Bônus', diploma: 'Diploma', pessoa: 'Para quem', pino: 'Endereço', check: 'Geral' };

// Fonte: https://colegioexito.com.br/tec-mais/enfermagem (lido em 10/12/2026).
const ENFERMAGEM = {
  modelo: 'enfermagem-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/enfermagem',
  chamada: 'Em 24 meses, com aulas à noite, a pessoa se forma Técnico(a) em Enfermagem e pede o COREN. Sem largar o emprego para estudar.',
  alerta: 'Não prometa salário nem emprego: fale do piso nacional definido em lei e da área que contrata.',
  cards: [
    { icone: 'relogio', titulo: 'Quanto tempo dura?', destaque: '24 meses', detalhe: '1.200 horas\n4 módulos\n21 disciplinas' },
    { icone: 'lua', titulo: 'Qual o horário?', destaque: 'À noite', detalhe: 'Das 18h50 às 22h20. Dá para estudar sem largar o emprego.' },
    { icone: 'dinheiro', titulo: 'Quanto custa? Parcelas', destaque: '', detalhe: '' },
    { icone: 'mao', titulo: 'Como é o curso?', destaque: 'Prática desde o início', detalhe: 'Laboratório com a professora do lado: punção venosa, sutura, curativos, simulação no leito e anatomia com peças reais.\nVisitas técnicas ao SAMU 192, Corpo de Bombeiros e unidades de saúde.\nCerimônia do jaleco com a família na plateia.' },
    { icone: 'maleta', titulo: 'Onde posso trabalhar?', destaque: '8 áreas', detalhe: 'Hospitais\nClínicas e consultórios\nUnidades de Saúde da Família\nHome care\nLaboratórios\nSaúde mental\nReabilitação\nVigilância sanitária' },
    { icone: 'salario', titulo: 'Quanto ganha um técnico?', destaque: 'R$ 3.325,00', detalhe: 'Piso nacional do técnico em enfermagem para 44 horas semanais (Lei 14.434/2022).' },
    { icone: 'presente', titulo: 'O que ganho na matrícula?', destaque: 'Kit R$ 253,50 grátis', detalhe: 'Mochila TEC+, apostilas dos módulos, uniforme com o nome do curso, garrafinha e pulseiras.\nIndique e ganhe: R$ 50,00 por amigo que se matricular.' },
    { icone: 'diploma', titulo: 'O diploma vale?', destaque: 'No Brasil todo', detalhe: 'Instituição credenciada pelo CEE/MEC. Com o diploma, a pessoa pede o registro no COREN, e a equipe orienta esse passo.' },
    { icone: 'livro', titulo: 'O que vai estudar?', destaque: '4 módulos', detalhe: 'I · Fundamentos e técnicas de procedimentos\nII · Clínica médica, saúde da criança e da mulher, farmacologia\nIII · Urgência e emergência, saúde mental, geriatria, hemodiálise\nIV · Cirúrgica, UTI, nutrição, apoio ao diagnóstico' },
    { icone: 'pessoa', titulo: 'Para quem é?', destaque: 'Quem quer uma profissão', detalhe: 'Terminou o Ensino Médio e quer uma profissão de verdade.\nJá cuida de alguém e quer ser paga por isso.\nTrabalha de dia e quer mudar de vida à noite.' },
    { icone: 'pino', titulo: 'Onde fica?', destaque: 'Valparaíso de Goiás', detalhe: 'Prédio da Unidade II do Colégio Êxito · Quadra 122 Lote 09/14, Jardim Céu Azul.' },
  ],
  objecoes: [
    { p: 'Tenho medo de sangue.', r: 'Muita gente começa assim. As aulas práticas em laboratório existem para a pessoa se acostumar aos poucos, com orientação, antes de chegar ao paciente real.' },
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

export const MODELOS = [{ id: ENFERMAGEM.modelo, nome: 'Técnico em Enfermagem (página TEC Mais)', casa: (n) => norm(n).includes('enfermagem'), dados: ENFERMAGEM }];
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
  return m.mensagem.replace(/\{nome\}/gi, primeiroNome(l)).replace(/\{eu\}/gi, myName() || 'a equipe').replace(/\{curso\}/gi, courseName(l.cursoId))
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
  if (ls.length > 1 && ls.every((x) => x.length <= 32)) return `<p class="mc-tags">${ls.map((x) => `<span>${esc(x)}</span>`).join('')}</p>`;
  if (ls.length === 1) return `<p class="mc-det">${esc(ls[0])}</p>`;
  return `<ul class="mc-list">${ls.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
}
function cardHTML(c, cursoId) {
  const falta = !c.destaque && !c.detalhe;
  return `<article class="mc${falta ? ' mc-falta' : ''}">
    <header><span class="mc-ic">${ICON[c.icone] || ICON.check}</span><h4>${esc(c.titulo)}</h4></header>
    ${falta ? `<p class="mc-vazio">Falta preencher.${cursoId ? ` <button type="button" class="link" data-material="${esc(cursoId)}">Preencher</button>` : ''}</p>` : ''}
    ${c.destaque ? `<p class="mc-dest">${esc(c.destaque)}</p>` : ''}
    ${detalheHTML(c.detalhe)}
  </article>`;
}

/** Painel do modo ligação: grade de cards com as respostas, depois as objeções. */
export function painelMaterial(l) {
  const m = material(l.cursoId);
  if (!m) return `<section class="dial-mat"><p class="mt-kicker">Material do curso</p><p class="muted">${l.cursoId ? 'Este curso ainda não tem material.' : 'O lead está sem curso de interesse.'} Cadastre em Configurações › Cursos › Material.</p></section>`;
  const wa = waMaterial(l, m);
  return `<section class="dial-mat" aria-label="Material do curso">
    <header class="mt-head">
      <div><p class="mt-kicker">Material do curso${m.salvo ? '' : ' · modelo da página'}</p><h3>${esc(courseName(l.cursoId))}</h3>${m.chamada ? `<p class="mt-chamada">${esc(m.chamada)}</p>` : ''}</div>
      <div class="mt-acoes">
        ${wa ? `<a class="btn sm primary" href="${esc(wa)}" target="_blank" rel="noopener" data-wa-mat="${esc(l.id)}">Mandar resumo no WhatsApp</a>` : ''}
        ${m.mensagem ? `<button type="button" class="btn sm" data-copiar-material="${esc(l.id)}">Copiar resumo</button>` : ''}
        ${m.link ? `<a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Página do curso</a>` : ''}
        ${l.cursoId ? `<button type="button" class="btn sm ghost" data-material="${esc(l.cursoId)}">Editar</button>` : ''}
      </div>
    </header>
    ${m.alerta ? `<p class="mt-alerta">${esc(m.alerta)}</p>` : ''}
    <div class="mc-grid">${(m.cards || []).map((c) => cardHTML(c, l.cursoId)).join('')}</div>
    ${m.objecoes?.length ? `<h4 class="mt-sub">Se o lead disser…</h4><div class="mc-grid obj">${m.objecoes.map((o) => `<article class="mc mc-obj"><h4>“${esc(o.p)}”</h4><p class="mc-det">${esc(o.r)}</p></article>`).join('')}</div>` : ''}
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
  return m.mensagem.replace(/\{nome\}/gi, '[nome]').replace(/\{eu\}/gi, myName() || '[seu nome]').replace(/\{curso\}/gi, courseName(cursoId))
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
      <div><p class="mt-kicker">Material do curso${m && !m.salvo ? ' · modelo da página' : ''}</p><h3>${esc(courseName(cursoId))}</h3>${m?.chamada ? `<p class="mt-chamada">${esc(m.chamada)}</p>` : ''}</div>
      <div class="mt-acoes">
        ${m?.mensagem ? `<button type="button" class="btn sm primary" data-copiar-curso="${esc(cursoId)}">${ICON.copy} Copiar resumo para o WhatsApp</button>` : ''}
        ${m?.link ? `<a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Página do curso</a>` : ''}
        ${editar ? `<button type="button" class="btn sm ghost" data-material="${esc(cursoId)}">Editar</button>` : ''}
      </div>
    </header>
    ${m?.alerta ? `<p class="mt-alerta">${esc(m.alerta)}</p>` : ''}
    ${pecas.length ? `<div class="mc-grid mc-colagem">${pecas.join('')}</div>` : ''}
    ${m?.objecoes?.length ? `<h4 class="mt-sub">Se o lead disser…</h4><div class="mc-grid obj">${m.objecoes.map((o) => `<article class="mc mc-obj"><h4>“${esc(o.p)}”</h4><p class="mc-det">${esc(o.r)}</p></article>`).join('')}</div>` : ''}
  </section>`;
}

/** Copia o resumo do lead para a área de transferência. */
export function copiarMaterial(leadId, el) {
  const l = store.get('leads', leadId); const t = l && mensagem(l);
  if (t) copyText(t, el); else toast('Este curso ainda não tem mensagem de resumo.', 'warn');
}

const linhas = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
const objTexto = (os) => (os || []).map((o) => `${o.p}\n${o.r}`).join('\n\n');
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
      <span class="st-move"><button type="button" class="icon-btn sm" data-me-up aria-label="Subir card"${i ? '' : ' disabled'}>↑</button><button type="button" class="icon-btn sm" data-me-rm aria-label="Remover card">×</button></span>
    </div>
    <input data-k="destaque" value="${esc(c.destaque || '')}" placeholder="Resposta em destaque (ex.: 24 meses)" aria-label="Destaque do card ${i + 1}">
    <textarea data-k="detalhe" rows="2" placeholder="Detalhe. Linhas curtas viram etiquetas; linhas longas, lista." aria-label="Detalhe do card ${i + 1}">${esc(c.detalhe || '')}</textarea>
  </li>`;
  const { dlg } = openDialog({
    title: 'Material de matrícula · ' + curso.nome, wide: true, saveLabel: 'Salvar material',
    html: `<h3 class="form-sec">Cards: o que o lead pergunta</h3>
      <p class="hint">Um card por pergunta. O destaque é o que o vendedor fala primeiro; o detalhe completa.</p>
      <ol class="me-list" id="me-list"></ol>
      <div class="row-actions"><button type="button" class="btn sm" data-me-add>+ Novo card</button><span class="grow"></span>${mod ? `<button type="button" class="btn sm ghost" data-modelo>Preencher com o modelo: ${esc(mod.nome)}</button>` : ''}</div>`,
    fields: [
      { type: 'section', label: 'Topo do painel' },
      { name: 'chamada', label: 'O curso em uma frase', type: 'textarea', rows: 2, value: atual.chamada, full: true },
      { name: 'alerta', label: 'Cuidado na ligação (o que não prometer)', value: atual.alerta, full: true },
      { name: 'link', label: 'Link da página do curso', value: atual.link, full: true },
      { type: 'section', label: 'Objeções' },
      { name: 'objecoes', label: 'Frase do lead na primeira linha, resposta embaixo, linha em branco entre elas', type: 'textarea', rows: 7, value: objTexto(atual.objecoes), full: true },
      { type: 'section', label: 'Mensagem de resumo' },
      { name: 'mensagem', label: 'Para o WhatsApp. Use {nome}, {eu}, {curso} e {link}', type: 'textarea', rows: 9, value: atual.mensagem, full: true },
    ],
    onOpen: (f, d) => { // d = o <dialog>; a constante dlg ainda não existe enquanto onOpen roda
      const lista = f.querySelector('#me-list');
      const ler = () => { cards = [...lista.querySelectorAll('.me-row')].map((li) => Object.fromEntries(['icone', 'titulo', 'destaque', 'detalhe'].map((k) => [k, li.querySelector(`[data-k="${k}"]`).value.trim()]))); };
      const pintar = () => { lista.innerHTML = cards.map(linha).join(''); };
      pintar();
      f.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const i = Number(b.closest('.me-row')?.dataset.i);
        if (b.hasAttribute('data-me-add')) { ler(); cards.push({ icone: 'check', titulo: '', destaque: '', detalhe: '' }); pintar(); lista.querySelector('.me-row:last-child [data-k="titulo"]')?.focus(); }
        else if (b.hasAttribute('data-me-rm')) { ler(); cards.splice(i, 1); pintar(); }
        else if (b.hasAttribute('data-me-up') && i > 0) { ler(); [cards[i - 1], cards[i]] = [cards[i], cards[i - 1]]; pintar(); }
        else if (b.hasAttribute('data-modelo') && mod) {
          const x = mod.dados; cards = x.cards.map((c) => ({ ...c })); pintar();
          const set = (n, v) => { const el = f.querySelector(`[name="${n}"]`); if (el) el.value = v; };
          set('chamada', x.chamada); set('alerta', x.alerta); set('link', x.link); set('objecoes', objTexto(x.objecoes)); set('mensagem', x.mensagem);
          toast('Modelo aplicado. Preencha o card de valores e salve.');
        }
      });
      d._lerCards = ler;
    },
    onSave: (d) => {
      dlg._lerCards();
      if (store.bloqueado?.('courses')) return false;
      const m = { chamada: d.chamada.trim(), alerta: d.alerta.trim(), link: d.link.trim(),
        cards: cards.filter((c) => c.titulo || c.destaque || c.detalhe).map((c) => ({ ...c, titulo: c.titulo || 'Sem título' })),
        objecoes: objLer(d.objecoes), mensagem: d.mensagem.trim(), atualizadoEm: new Date().toISOString() };
      store.put('courses', { ...store.get('courses', curso.id), material: m });
      toast('Material de ' + curso.nome + ' salvo para todo o time.');
      onSaved?.();
    },
  });
}
