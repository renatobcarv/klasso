// Material de matrícula por curso: o "leque de informações" que o vendedor usa na ligação
// e manda no WhatsApp. Fica em course.material (coleção courses). Sem material salvo, cursos
// conhecidos usam um modelo tirado da página oficial do curso (números copiados como estão lá).

import { store } from './store.js';
import { esc, norm } from './util.js';
import { courseName } from './metrics.js';
import { myName } from './leads.js';
import { openDialog, toast, copyText } from './ui.js';

// Fonte: https://colegioexito.com.br/tec-mais/enfermagem (lido em 10/12/2026). Não arredondar nem inventar.
const ENFERMAGEM = {
  modelo: 'enfermagem-tecmais',
  link: 'https://colegioexito.com.br/tec-mais/enfermagem',
  chamada: 'Em 24 meses, com aulas à noite, a pessoa se forma Técnico(a) em Enfermagem, pede o COREN e entra numa área com piso salarial nacional definido em lei. Sem largar o emprego para estudar.',
  numeros: ['1.200 horas', '24 meses', 'À noite, 18h50 às 22h20', '4 módulos · 21 disciplinas', 'Piso nacional R$ 3.325,00 (Lei 14.434/2022)', 'Kit do Estudante R$ 253,50 grátis'],
  paraQuem: [
    'Terminou o Ensino Médio e quer uma profissão de verdade: sai em 24 meses com diploma e registro no conselho.',
    'Já cuida de alguém (a pessoa que a família chama quando alguém adoece): falta a técnica, o diploma e o COREN.',
    'Trabalha de dia e quer mudar de vida à noite: aulas das 18h50 às 22h20.',
  ],
  diferenciais: [
    'Prática desde o início: punção venosa, sutura, curativos, simulação no leito, anatomia com peças reais.',
    'Visitas técnicas: SAMU 192, Corpo de Bombeiros e unidades de saúde.',
    'Cerimônia do jaleco com a família na plateia.',
    'Diploma válido no Brasil todo: instituição credenciada pelo CEE/MEC (habilitação técnica de nível médio).',
    'Atendimento humano no WhatsApp, da primeira dúvida à formatura.',
    '97% de satisfação. Fundada por profissionais com mais de 25 anos em educação.',
  ],
  bonus: [
    'Kit do Estudante grátis na matrícula (R$ 253,50): mochila TEC+, apostilas dos módulos, uniforme com o nome do curso, garrafinha e pulseiras. Entregue no início do curso, retirada na unidade.',
    'Indique e ganhe: R$ 50,00 por amigo indicado que se matricular.',
  ],
  mercado: ['Hospitais', 'Clínicas e consultórios', 'Unidades de Saúde da Família', 'Home care', 'Laboratórios de análises clínicas', 'Saúde mental', 'Institutos de reabilitação', 'Vigilância sanitária'],
  grade: [
    'Módulo I · Fundamentos: Anatomia e Fisiologia Humana; Introdução à Assistência de Enfermagem; Fundamentos da Saúde Coletiva; Comunicação Empresarial (EAD); Biossegurança em Enfermagem',
    'Módulo II · Clínica Médica: Saúde da Criança e da Mulher; Farmacologia Aplicada à Enfermagem; Oncologia; Psicologia Aplicada à Enfermagem',
    'Módulo III · Urgência e Emergência: Saúde Mental; Geriatria; Hemodiálise; Ética Profissional e Administração Hospitalar',
    'Módulo IV · Cirúrgica: Enfermagem na UTI; Nutrição e Dietética; Apoio ao Diagnóstico; Microbiologia e Parasitologia',
  ],
  objecoes: [
    { p: 'Tenho medo de sangue.', r: 'Muita gente começa assim. As aulas práticas em laboratório existem para a pessoa se acostumar aos poucos, com orientação, antes de chegar ao paciente real.' },
    { p: 'Trabalho o dia inteiro, vou conseguir acompanhar?', r: 'O curso foi pensado para quem trabalha: aulas das 18h50 às 22h20. A Daíse, que se formou lá, conciliou casa, filhos, trabalho e estudo.' },
    { p: 'Depois de formado já posso trabalhar?', r: 'Com o diploma, a pessoa pede o registro no COREN, que habilita a profissão. A equipe da TEC Mais orienta esse passo.' },
    { p: 'O diploma vale em outro estado?', r: 'Sim. A TEC Mais é credenciada pelo CEE/MEC e o diploma técnico de nível médio vale em todo o Brasil.' },
    { p: 'Por que não fazer faculdade?', r: 'Técnico: 24 meses, à noite, foco na prática e já habilita a trabalhar. Faculdade: 4 a 5 anos. Curso livre: não habilita para a profissão.' },
    { p: 'Acho que passei da idade.', r: 'Dá tempo, sim. A turma é noturna e caminha junto até a formatura.' },
  ],
  depoimento: '"Não é fácil cuidar de casa, filhos, trabalhar fora e ainda estudar, mas eu consegui. Tive apoio de todos pra não trancar o curso, e em pouco tempo já tinha meu diploma e meu tão sonhado COREN em mãos!" Daíse Campos, Técnica em Enfermagem formada pela TEC Mais',
  alerta: 'Não prometa salário nem emprego: fale do piso nacional definido em lei (Lei 14.434/2022) e da área que contrata.',
  local: 'Prédio da Unidade II do Colégio Êxito · Quadra 122 Lote 09/14, Jardim Céu Azul, Valparaíso de Goiás – GO',
  valores: '',
  mensagem: `Oi, {nome}! Aqui é {eu} da TEC Mais. Como combinamos, o resumo do Técnico em Enfermagem:

• 24 meses, 1.200 horas
• Aulas à noite, das 18h50 às 22h20: dá para continuar trabalhando
• Prática em laboratório desde o início e visitas ao SAMU e aos Bombeiros
• Diploma válido no Brasil todo (CEE/MEC) e orientação para o COREN
• Kit do Estudante grátis na matrícula (R$ 253,50): mochila, apostilas e uniforme
• Piso nacional do técnico: R$ 3.325,00 (Lei 14.434/2022)
{valores}
Grade completa: {link}

Quer que eu reserve a sua vaga na próxima turma?`,
};

export const MODELOS = [{ id: ENFERMAGEM.modelo, nome: 'Técnico em Enfermagem (página TEC Mais)', casa: (n) => norm(n).includes('enfermagem'), dados: ENFERMAGEM }];

const vazio = (m) => !m || !(m.chamada || m.numeros?.length || m.objecoes?.length || m.mensagem);

/** Material do curso: o salvo no curso; sem ele, o modelo que bate com o nome do curso. */
export function material(cursoId) {
  const c = store.get('courses', cursoId); if (!c) return null;
  if (!vazio(c.material)) return { ...c.material, salvo: true };
  const mod = MODELOS.find((x) => x.casa(c.nome));
  return mod ? { ...mod.dados, salvo: false } : null;
}

const primeiroNome = (l) => String(l?.nome || '').replace(/^\[.*?\]\s*/, '').split(' ')[0];

/** Mensagem pronta para o lead, com {nome}, {eu}, {curso}, {link} e {valores} trocados. */
export function mensagem(l, m = material(l?.cursoId)) {
  if (!m?.mensagem) return '';
  return m.mensagem.replace(/\{nome\}/gi, primeiroNome(l)).replace(/\{eu\}/gi, myName() || 'a equipe').replace(/\{curso\}/gi, courseName(l.cursoId))
    .replace(/\{link\}/gi, m.link || '').replace(/\{valores\}/gi, m.valores ? '• ' + m.valores.replace(/\n+/g, '\n• ') + '\n' : '').replace(/\n{3,}/g, '\n\n').trim();
}
export function waMaterial(l, m) {
  const d = String(l?.telefone || '').replace(/\D/g, ''); const t = mensagem(l, m);
  return d && t ? `https://wa.me/${d.length <= 11 ? '55' + d : d}?text=${encodeURIComponent(t)}` : '';
}

const lista = (xs) => (xs || []).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join('');
const bloco = (t, corpo, aberto = false) => corpo ? `<details class="mt-sec"${aberto ? ' open' : ''}><summary>${esc(t)}</summary>${corpo}</details>` : '';

/** Painel do modo ligação: o essencial aberto; o resto recolhido para consulta rápida. */
export function painelMaterial(l) {
  const m = material(l.cursoId);
  if (!m) return `<section class="dial-mat"><h3>Material do curso</h3><p class="muted">${l.cursoId ? 'Este curso ainda não tem material.' : 'O lead está sem curso de interesse.'} Cadastre em Configurações › Cursos › Material.</p></section>`;
  const wa = waMaterial(l, m);
  return `<section class="dial-mat" aria-label="Material do curso">
    <header class="mt-head"><div><p class="mt-kicker">Material do curso${m.salvo ? '' : ' · modelo da página'}</p><h3>${esc(courseName(l.cursoId))}</h3></div>
      ${l.cursoId ? `<button type="button" class="btn sm ghost" data-material="${esc(l.cursoId)}">Editar</button>` : ''}</header>
    ${m.chamada ? `<p class="mt-chamada">${esc(m.chamada)}</p>` : ''}
    ${m.numeros?.length ? `<ul class="mt-nums">${m.numeros.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    ${m.alerta ? `<p class="mt-alerta">${esc(m.alerta)}</p>` : ''}
    <div class="mt-acoes">
      ${wa ? `<a class="btn sm primary" href="${esc(wa)}" target="_blank" rel="noopener" data-wa-mat="${esc(l.id)}">Mandar resumo no WhatsApp</a>` : ''}
      ${m.mensagem ? `<button type="button" class="btn sm" data-copiar-material="${esc(l.id)}">Copiar resumo</button>` : ''}
      ${m.link ? `<a class="btn sm ghost" href="${esc(m.link)}" target="_blank" rel="noopener">Página do curso</a>` : ''}
    </div>
    ${bloco('Valores e condições', m.valores ? `<p class="pre">${esc(m.valores)}</p>` : '<p class="muted">Não cadastrados. Preencha em Editar para ter o valor na mão durante a ligação.</p>', !m.valores)}
    ${bloco('Objeções e respostas', m.objecoes?.length ? `<dl class="mt-obj">${m.objecoes.map((o) => `<dt>${esc(o.p)}</dt><dd>${esc(o.r)}</dd>`).join('')}</dl>` : '', true)}
    ${bloco('Para quem é', m.paraQuem?.length ? `<ul>${lista(m.paraQuem)}</ul>` : '')}
    ${bloco('Diferenciais', m.diferenciais?.length ? `<ul>${lista(m.diferenciais)}</ul>` : '')}
    ${bloco('Bônus da matrícula', m.bonus?.length ? `<ul>${lista(m.bonus)}</ul>` : '')}
    ${bloco('Onde trabalhar', m.mercado?.length ? `<p class="mt-tags">${m.mercado.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : '')}
    ${bloco('Grade', m.grade?.length ? `<ul>${lista(m.grade)}</ul>` : '')}
    ${bloco('Depoimento', m.depoimento ? `<blockquote>${esc(m.depoimento)}</blockquote>` : '')}
    ${bloco('Endereço', m.local ? `<p>${esc(m.local)}</p>` : '')}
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

/** Editor do material de um curso (Configurações › Cursos, ou "Editar" no modo ligação). */
export function materialDialog(curso, onSaved) {
  if (!curso) return;
  const atual = material(curso.id) || {};
  const mod = MODELOS.find((x) => x.casa(curso.nome)) || MODELOS[0];
  const { dlg, form } = openDialog({
    title: 'Material de matrícula · ' + curso.nome, wide: true, saveLabel: 'Salvar material',
    html: `<p class="hint">O que o time precisa ter na mão durante a ligação. Listas: um item por linha. Objeções: pergunta na primeira linha, resposta embaixo, e uma linha em branco entre elas. Na mensagem, use {nome}, {eu}, {curso}, {link} e {valores}.</p>
      <div class="row-actions"><button type="button" class="btn sm" data-modelo>Preencher com o modelo: ${esc(mod.nome)}</button></div>`,
    fields: [
      { name: 'chamada', label: 'O curso em uma frase', type: 'textarea', rows: 2, value: atual.chamada, full: true },
      { name: 'numeros', label: 'Números-chave (um por linha)', type: 'textarea', rows: 4, value: (atual.numeros || []).join('\n'), full: true },
      { name: 'valores', label: 'Valores e condições (só para o time; entram na mensagem por {valores})', type: 'textarea', rows: 3, value: atual.valores, full: true, placeholder: 'Ex.: Matrícula R$ ... · 24x de R$ ... no boleto · desconto pontualidade' },
      { name: 'objecoes', label: 'Objeções e respostas', type: 'textarea', rows: 8, value: objTexto(atual.objecoes), full: true },
      { name: 'paraQuem', label: 'Para quem é (um por linha)', type: 'textarea', rows: 3, value: (atual.paraQuem || []).join('\n'), full: true },
      { name: 'diferenciais', label: 'Diferenciais (um por linha)', type: 'textarea', rows: 4, value: (atual.diferenciais || []).join('\n'), full: true },
      { name: 'bonus', label: 'Bônus da matrícula (um por linha)', type: 'textarea', rows: 2, value: (atual.bonus || []).join('\n'), full: true },
      { name: 'mercado', label: 'Onde trabalhar (um por linha)', type: 'textarea', rows: 3, value: (atual.mercado || []).join('\n'), full: true },
      { name: 'grade', label: 'Grade (um módulo por linha)', type: 'textarea', rows: 4, value: (atual.grade || []).join('\n'), full: true },
      { name: 'depoimento', label: 'Depoimento', type: 'textarea', rows: 2, value: atual.depoimento, full: true },
      { name: 'alerta', label: 'Cuidado na ligação (o que não prometer)', value: atual.alerta, full: true },
      { name: 'local', label: 'Endereço da unidade', value: atual.local, full: true },
      { name: 'link', label: 'Link da página do curso', value: atual.link, full: true },
      { name: 'mensagem', label: 'Mensagem de resumo para o WhatsApp', type: 'textarea', rows: 10, value: atual.mensagem, full: true },
    ],
    onSave: (d) => {
      if (store.bloqueado?.('courses')) { toast('Seu perfil não pode alterar cursos. Peça ao coordenador.', 'warn'); return false; }
      const m = { chamada: d.chamada.trim(), numeros: linhas(d.numeros), valores: d.valores.trim(), objecoes: objLer(d.objecoes), paraQuem: linhas(d.paraQuem),
        diferenciais: linhas(d.diferenciais), bonus: linhas(d.bonus), mercado: linhas(d.mercado), grade: linhas(d.grade), depoimento: d.depoimento.trim(),
        alerta: d.alerta.trim(), local: d.local.trim(), link: d.link.trim(), mensagem: d.mensagem.trim(), atualizadoEm: new Date().toISOString() };
      store.put('courses', { ...store.get('courses', curso.id), material: m });
      toast('Material de ' + curso.nome + ' salvo para todo o time.');
      onSaved?.();
    },
  });
  dlg.querySelector('[data-modelo]').addEventListener('click', () => {
    const x = mod.dados; const set = (n, v) => { const el = form.querySelector(`[name="${n}"]`); if (el) el.value = v; };
    set('chamada', x.chamada); set('numeros', x.numeros.join('\n')); set('objecoes', objTexto(x.objecoes)); set('paraQuem', x.paraQuem.join('\n'));
    set('diferenciais', x.diferenciais.join('\n')); set('bonus', x.bonus.join('\n')); set('mercado', x.mercado.join('\n')); set('grade', x.grade.join('\n'));
    set('depoimento', x.depoimento); set('alerta', x.alerta); set('local', x.local); set('link', x.link); set('mensagem', x.mensagem);
    toast('Modelo aplicado. Confira, preencha os valores e salve.');
  });
}
