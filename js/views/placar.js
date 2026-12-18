// Placar do dia: cada pessoa lança os próprios números (ligações, atendidas, deram atenção, matrículas).
// Sem nome nem telefone de ninguém, só métricas frias. Todo o time vê o ranking do dia.
// Faturamento e posts são internos: só a coordenação vê o faturamento.

import { store } from '../store.js';
import { esc, num, brl, brl2, pct, today, addDays, fmtDateLong, fmtDow, sum, div, weekStart, fmtDate } from '../util.js';
import { ICON, openDialog, toast, copyText } from '../ui.js';
import { auth } from '../auth.js';
import { isFull } from '../access.js';
import { fichaPendencias } from '../leads.js';
import { courseName } from '../metrics.js';
import { tipos, tiposOpts, nomeTipo, PERIODOS } from '../tipos.js';
import { confete, tocar, vibrar, faisca, sequencia, ontem, selosDe, SELOS, somLigado, alternarSom, MEDALHA, CHAMA } from './placar-fx.js';

const COLL = 'placar';
export const METAS_PADRAO = { ligacoes: 30, atendidas: 15, atencao: 5, matriculas: 1, posts: 2, faturamento: 0 };
const ETAPAS = [
  ['ligacoes', 'Ligações', 'feitas'],
  ['atendidas', 'Atenderam', 'atenderam a ligação'],
  ['atencao', 'Deram atenção', 'ouviram e se interessaram'],
];

let dia = null; // dia em exibição (a coordenação pode voltar no tempo)
let ultimo = null; // último contador tocado, para animar só ele (vale para um desenho só)
let ultToque = 0;

const papel = () => auth.member?.role || null;
const gestor = () => isFull(papel());
// A escola é a conta dona. Todo convidado (vendas, coordenador, admin...) lança ligações e matrículas.
const escolaConta = () => !papel() || papel() === 'owner';
const veConteudo = () => gestor() || papel() === 'social';
export function metas() { return { ...METAS_PADRAO, ...(store.settings().metasDia || {}) }; }
/** Meta de uma pessoa: a dela, se a coordenação definiu; senão a padrão do time. */
export function metasDe(pid) {
  const p = (store.settings().metasPessoa || {})[pid] || {};
  const out = metas(); ['ligacoes', 'atendidas', 'atencao', 'matriculas'].forEach((k) => { if (p[k] != null && p[k] !== '') out[k] = Number(p[k]); });
  return out;
}
function euId() { return auth.user?.id || store.eu?.id || 'local'; }
function euNome() { return store.eu?.nome || auth.member?.nome || 'Você'; }
const idDe = (d, pid) => d + '_' + pid;
// Um registro por pessoa no dia. Se a mesma pessoa tiver dois (ex.: lançou antes do login carregar), soma os dois.
const doDia = (d) => {
  const porPessoa = new Map();
  store.all(COLL).filter((r) => r.data === d && r.tipo !== 'posts' && !(store.mode === 'supabase' && r.pessoaId === 'local')).forEach((r) => {
    const k = r.pessoaId || r.pessoa; const a = porPessoa.get(k);
    if (!a) return porPessoa.set(k, r);
    porPessoa.set(k, { ...a, ligacoes: (a.ligacoes || 0) + (r.ligacoes || 0), atendidas: (a.atendidas || 0) + (r.atendidas || 0), atencao: (a.atencao || 0) + (r.atencao || 0), matriculas: [...(a.matriculas || []), ...(r.matriculas || [])] });
  });
  return [...porPessoa.values()];
};
const postsDia = (d) => store.get(COLL, idDe(d, 'posts'));

function meu(d) {
  return store.get(COLL, idDe(d, euId())) || { id: idDe(d, euId()), data: d, pessoaId: euId(), pessoa: euNome(), ligacoes: 0, atendidas: 0, atencao: 0, matriculas: [] };
}
const nMat = (r) => (r.matriculas || []).length;
const fatDia = (r) => sum(r.matriculas || [], (m) => m.valorDia);

function salvar(r) { store.put(COLL, { ...r, pessoa: r.pessoaId === euId() ? euNome() : r.pessoa }); }

// ——— desenho ———
function barra(v, meta) {
  const p = meta ? Math.min(1, v / meta) : 0;
  return `<div class="pl-bar${meta && v >= meta ? ' ok' : ''}"><span style="width:${(p * 100).toFixed(0)}%"></span></div>`;
}

// Meta em degraus: 30 ligações viram 6 conquistas de 5. A ligação começa com o degrau "dia aberto" já aceso.
function passoDe(k, meta) { if (!meta) return 1; if (k === 'ligacoes') return meta / 5 <= 10 ? 5 : Math.ceil(meta / 10); return Math.max(1, Math.ceil(meta / 10)); }
function degraus(k, v, meta, checkin) {
  if (!meta) return '';
  const passo = passoDe(k, meta); const n = Math.ceil(meta / passo);
  const cheios = Math.min(n, Math.floor(v / passo)); const extra = checkin ? 1 : 0;
  const novo = ultimo && ultimo.k === k && ultimo.sobe && Math.floor(v / passo) > Math.floor((v - 1) / passo) ? cheios - 1 : -1;
  const segs = (checkin ? ['<i class="on ini" title="Dia aberto"></i>'] : []).concat(Array.from({ length: n }, (_, i) => `<i class="${i < cheios ? 'on' : ''}${i === novo ? ' novo' : ''}${i === cheios && v < meta ? ' prox' : ''}"></i>`));
  return `<div class="pl-deg${v >= meta ? ' ok' : ''}" style="--n:${n + extra}">${segs.join('')}</div><small class="pl-deg-t">Degrau ${Math.min(n, cheios) + extra} de ${n + extra}${passo > 1 && v < meta ? ` · próximo em ${passo - (v % passo)}` : ''}</small>`;
}
function retaFinal(v, meta) {
  if (!meta || v >= meta) return v >= meta && meta ? '<p class="pl-reta ok">Meta batida! 🎯</p>' : '';
  return v / meta >= 0.8 ? `<p class="pl-reta">Faltam ${num(meta - v)}. Reta final! 🔥</p>` : '';
}
function contador(k, rot, sub, v, meta, editavel, checkin) {
  const pulso = ultimo && ultimo.k === k ? (ultimo.sobe ? ' sobe' : ' desce') : '';
  return `<div class="pl-cont${meta && v >= meta ? ' bateu' : ''}${meta && v < meta && v / meta >= 0.8 ? ' reta' : ''}">
    <div class="pl-ch"><b>${rot}</b><small>${sub}</small></div>
    <div class="pl-num">${editavel ? `<button class="pl-b" data-menos="${k}" aria-label="Menos ${rot}">−</button>` : ''}
      <output class="${pulso}">${num(v)}</output>
      ${editavel ? `<button class="pl-b mais" data-mais="${k}" aria-label="Mais ${rot}">+</button>` : ''}</div>
    <div class="pl-meta">${meta ? `meta ${num(meta)}${v >= meta ? ' · batida' : ` · faltam ${num(meta - v)}`}` : 'sem meta'}</div>
    ${degraus(k, v, meta, k === 'ligacoes' && checkin)}${retaFinal(v, meta)}</div>`;
}

function seloHTML(id) {
  const s = SELOS[id];
  return `<span class="pl-selo" title="${esc(s.faz)}"><i><img src="${s.img}" alt="" onerror="this.replaceWith(document.createTextNode('${s.icone}'))"></i>${esc(s.nome)}</span>`;
}

function taxas(r) {
  const t = [['atenderam', div(r.atendidas, r.ligacoes)], ['deram atenção', div(r.atencao, r.atendidas)], ['matricularam', div(nMat(r), r.atencao)]];
  return t.map(([l, v]) => `<span><b>${v === null ? '—' : pct(v, 0)}</b> ${l}</span>`).join('');
}

function totais(d) {
  const rs = doDia(d);
  const t = { ligacoes: sum(rs, (r) => r.ligacoes), atendidas: sum(rs, (r) => r.atendidas), atencao: sum(rs, (r) => r.atencao), mat: sum(rs, nMat), fat: sum(rs, fatDia), contrato: sum(rs, (r) => sum(r.matriculas || [], (x) => x.contrato)) };
  return t;
}

export function metasTime() {
  const m = metas(); const s = store.settings(); const n = Math.max(1, Number(s.pessoasTime) || 5);
  const mp = s.metasPessoa || {}; const ids = Object.keys(mp); const resto = Math.max(0, n - ids.length);
  const soma = (k) => ids.reduce((a, id) => a + metasDe(id)[k], 0) + m[k] * resto;
  const dia0 = { matriculas: soma('matriculas'), ligacoes: soma('ligacoes'), faturamento: m.faturamento };
  const dia = { ...dia0, ...(s.metasTime?.dia || {}) };
  const semana = { matriculas: dia.matriculas * 5, ligacoes: dia.ligacoes * 5, faturamento: dia.faturamento * 5, ...(s.metasTime?.semana || {}) };
  // Meta do dia nunca maior que a da semana: se vier assim (erro de digitação), vale semana ÷ 5.
  ['matriculas', 'ligacoes', 'faturamento'].forEach((k) => { if (semana[k] && (!dia[k] || dia[k] > semana[k])) dia[k] = Math.ceil(semana[k] / 5); });
  return { dia, semana, pessoas: n };
}
// Tipos de curso: cada um tem a sua meta (rápido vende muito e barato; técnico vende pouco e vale o ano).

const tipoProduto = (p) => p?.tipo || (p ? ((Number(p.parcelas) || 0) >= 12 ? 'tecnico' : 'rapido') : 'rapido');
export const tipoDe = (x) => x.tipo || tipoProduto(x.produtoId ? store.get('products', x.produtoId) : null) || (((x.parcelas || 0) >= 12) ? 'tecnico' : 'rapido');
function metasTipo() { const t = store.settings().metasTipo || {}; return Object.fromEntries(PERIODOS.map(([p]) => [p, t[p] || {}])); }
function porTipo(a, b) {
  const out = Object.fromEntries(tipos().map((t) => [t.id, 0]));
  store.all(COLL).filter((r) => r.tipo !== 'posts' && r.data >= a && r.data <= b).forEach((r) => (r.matriculas || []).forEach((x) => { out[tipoDe(x)] = (out[tipoDe(x)] || 0) + 1; }));
  return out;
}
function blocoTipos(d) {
  const mt = metasTipo(); const ws = weekStart(d);
  const per = { dia: [d, d], semana: [ws, addDays(ws, 6)], mes: [d.slice(0, 8) + '01', d], ano: [d.slice(0, 5) + '01-01', d] };
  const real = Object.fromEntries(PERIODOS.map(([p]) => [p, porTipo(...per[p])]));
  const linhas = tipos().filter((t) => PERIODOS.some(([p]) => mt[p][t.id] || real[p][t.id]));
  const acao = gestor() ? '<button class="btn sm" data-act="metastipo">Editar tipos e metas</button>' : '';
  if (!linhas.length) return `<div class="pl-tipos"><p class="hj-k">Metas por tipo</p>${gestor() ? '<p class="hint">Separe metas de cursos rápidos e técnicos (dia, semana, mês e ano).</p>' : ''}${acao}</div>`;
  const ps = PERIODOS.filter(([p]) => p !== 'ano' || linhas.some((t) => mt.ano[t.id]));
  const cel = (p, n, id) => { const v = real[p][id] || 0, m = mt[p][id]; return `<div class="tp-c"><small>${n}</small><b>${num(v)}${m ? `<i>/${num(m)}</i>` : ''}</b>${m ? barra(v, m) : ''}</div>`; };
  return `<div class="pl-tipos"><p class="hj-k">Matrículas por tipo</p>${linhas.map((t) => `<div class="tp-r"><p>${esc(t.nome)}</p><div class="tp-g" style="--n:${ps.length}">${ps.map(([p, n]) => cel(p, n, t.id)).join('')}</div></div>`).join('')}${acao}</div>`;
}
function metasTipoDialog(ctx) {
  const ts = tipos(); const mt = metasTipo();
  const linhas = [...ts, { id: '', nome: '' }];
  openDialog({
    title: 'Tipos e metas por tipo',
    fields: linhas.flatMap((t, i) => [
      { type: 'section', label: t.id ? `Tipo ${i + 1}` : 'Novo tipo (opcional)' },
      { name: 'n_' + i, label: 'Nome', value: t.nome, placeholder: 'ex.: Cursos técnicos, Pós, Idiomas…', full: true },
      ...PERIODOS.map(([p, n]) => ({ name: `m_${i}_${p}`, label: 'Meta · ' + n, type: 'number', value: t.id ? mt[p][t.id] : '' })),
    ]),
    html: '<p class="hint">Apague o nome para remover um tipo. As metas valem para o time inteiro.</p>',
    onSave: (d) => {
      const n = (v) => Math.max(0, Number(v) || 0);
      const novos = []; const metas = Object.fromEntries(PERIODOS.map(([p]) => [p, {}]));
      linhas.forEach((t, i) => {
        const nome = String(d['n_' + i] || '').trim(); if (!nome) return;
        const id = t.id || 't' + Date.now().toString(36) + i;
        novos.push({ id, nome }); PERIODOS.forEach(([p]) => { metas[p][id] = n(d[`m_${i}_${p}`]); });
      });
      if (!novos.length) { toast('Mantenha pelo menos um tipo.', 'bad'); return false; }
      store.put('settings', { ...store.settings(), id: 'main', tipos: novos, metasTipo: metas });
      toast('Tipos e metas salvos.'); ctx.refresh();
    },
  });
}
function somaPeriodo(a, b) {
  const rs = store.all(COLL).filter((r) => r.tipo !== 'posts' && r.data >= a && r.data <= b);
  return { matriculas: sum(rs, nMat), ligacoes: sum(rs, (r) => r.ligacoes), faturamento: sum(rs, fatDia) };
}
// Visão da escola (dono/coordenação): dinheiro, conversão do time e quem ainda não lançou.
// Quem ainda não lançou hoje (sem contar o dono, que é a escola e não lança).
function faltamLancar(d) {
  const lancou = new Set(doDia(d).filter((r) => r.ligacoes || r.atendidas || r.atencao || nMat(r)).map((r) => (r.pessoa || '').trim().toLowerCase()));
  const dono = escolaConta() ? euNome().trim().toLowerCase() : '';
  return store.all('team').filter((m) => { const n = (m.nome || '').trim().toLowerCase(); return m.ativo !== false && n && n !== dono && !/dono|diretor|propriet/i.test(m.funcao || '') && !lancou.has(n); }).map((m) => m.nome);
}
function escola(d) {
  const ws = weekStart(d); const ms = d.slice(0, 8) + '01';
  const rsMes = store.all(COLL).filter((r) => r.tipo !== 'posts' && r.data >= ms && r.data <= d);
  const contratoMes = sum(rsMes, (r) => sum(r.matriculas || [], (x) => x.contrato));
  const hoje = somaPeriodo(d, d), sem = somaPeriodo(ws, addDays(ws, 6)), mes = somaPeriodo(ms, d);
  const t = totais(d); const faltam = faltamLancar(d);
  const k = (rot, v, sub) => `<div class="bx"><span class="bx-l">${rot}</span><b class="bx-v">${v}</b><span class="bx-s">${sub}</span></div>`;
  return `<section class="card pl-escola"><p class="hj-k">Visão da escola</p>
    <div class="bx-grid">${k('Hoje', brl(hoje.faturamento), `${num(hoje.matriculas)} matrícula(s) · ${num(t.ligacoes)} ligações`)}${k('Semana', brl(sem.faturamento), `${num(sem.matriculas)} matrícula(s)`)}${k('Mês', brl(mes.faturamento), `${num(mes.matriculas)} matrícula(s)`)}${k('Contratado no mês', brl(contratoMes), 'entrada + parcelas')}</div>
    ${t.ligacoes ? `<p class="pl-taxa">${taxas({ ligacoes: t.ligacoes, atendidas: t.atendidas, atencao: t.atencao, matriculas: Array(t.mat) })}</p>` : ''}
    ${d === today() && faltam.length ? `<div class="pl-falta2"><span>Ainda não lançaram</span>${faltam.map((n) => `<i>${esc(n)}</i>`).join('')}</div>` : ''}
  </section>`;
}

function interno(d, m) {
  const blocos = [];
  if (veConteudo()) {
    const p = postsDia(d)?.feitos || 0;
    blocos.push(`<div class="pl-cont${m.posts && p >= m.posts ? ' bateu' : ''}"><div class="pl-ch"><b>Posts</b><small>publicados no dia</small></div>
      <div class="pl-num">${d === today() ? '<button class="pl-b" data-posts="-1" aria-label="Menos posts">−</button>' : ''}<output>${num(p)}</output>${d === today() ? '<button class="pl-b mais" data-posts="1" aria-label="Mais posts">+</button>' : ''}</div>
      <div class="pl-meta">meta ${num(m.posts)}${p >= m.posts ? ' · batida' : ''}</div>${barra(p, m.posts)}</div>`);
  }
  if (!blocos.length) return '';
  return `<section class="card pl-int"><header class="card-head"><div><p class="hj-k">Uso interno</p><h2>Posts do dia</h2></div>
    </header><div class="pl-conts">${blocos.join('')}</div></section>`;
}

// ——— HUD (layout de SaaS gamificado) ———
const inic = (n) => String(n || '?').trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
const ordem = (a, b) => nMat(b) - nMat(a) || (b.atencao || 0) - (a.atencao || 0) || (b.ligacoes || 0) - (a.ligacoes || 0);
function progressoDia(r, m) {
  const ks = [['ligacoes', r.ligacoes || 0], ['atendidas', r.atendidas || 0], ['atencao', r.atencao || 0], ['matriculas', nMat(r)]].filter(([k]) => m[k]);
  return ks.length ? ks.reduce((a, [k, v]) => a + Math.min(1, v / m[k]), 0) / ks.length : 0;
}
function anelMini(p, txt) {
  const c = 2 * Math.PI * 26;
  return `<div class="hud-ring${p >= 1 ? ' ok' : ''}"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="26" class="v" stroke-dasharray="${(c * Math.min(1, p)).toFixed(1)} ${c.toFixed(1)}"/></svg><b>${txt}</b></div>`;
}
function navDia(d) {
  const t = today();
  return `<div class="hud-dias"><button class="btn sm ghost" data-dia="-1" aria-label="Dia anterior">‹</button><span>${d === t ? 'Hoje' : esc(fmtDow(d))}, ${esc(fmtDateLong(d))}</span><button class="btn sm ghost" data-dia="1" aria-label="Próximo dia"${d >= t ? ' disabled' : ''}>›</button>${d !== t ? '<button class="btn sm" data-dia="0">Hoje</button>' : ''}</div>`;
}

// Barra do jogador: quem sou, progresso do dia, posição, sequência e ações.
function hudJogador(d, m, r, rs) {
  const ed = d === today(); const p = progressoDia(r, m);
  const pos = rs.findIndex((x) => x.pessoaId === euId()) + 1;
  const seq = sequencia(euId(), m.ligacoes, d);
  const nSel = selosDe(r, doDia(d), m.ligacoes).length;
  const stat = (v, l) => `<div class="hud-stat"><b>${v}</b><small>${l}</small></div>`;
  return `<section class="hud-top">
    <div class="hud-id"><span class="hud-av">${esc(inic(euNome()))}</span><div><p class="hj-k">Seu dia</p><h2>${esc(euNome())}</h2>${navDia(d)}</div></div>
    <div class="hud-stats">${anelMini(p, Math.round(p * 100) + '%')}${stat(pos ? pos + 'º' : '—', `de ${rs.length || 1} no placar`)}${stat(CHAMA() + ' ' + seq.dias, seq.dias === 1 ? 'dia seguido' : 'dias seguidos')}${stat(nSel + '/5', 'selos hoje')}</div>
    <div class="hud-acts"><button class="btn sm ghost" data-act="som" aria-pressed="${somLigado()}" title="Som">${somLigado() ? '🔊' : '🔇'}</button>${ed ? `<button class="btn sm" data-act="meudia">Meu dia</button><button class="btn primary" data-act="matricula">${ICON.plus} Registrar matrícula</button>` : ''}</div>
  </section>`;
}

// Missões do dia: os 4 contadores em grade 2x2 + funil + comparação consigo mesmo.
function missoes(d, m, r) {
  const ed = d === today(); const mats = r.matriculas || []; const on = ontem(euId(), d);
  const dif = (a, b, rot) => { const x = a - b; return x > 0 ? `<span class="up">▲ +${num(x)} ${rot}</span>` : x === 0 ? `<span>= ${rot}</span>` : `<span>faltam ${num(-x)} ${rot} para superar</span>`; };
  return `<section class="card hud-miss">
    <header class="hud-h"><div><p class="hj-k">Missões do dia</p><h3>Bata as 4 metas e feche o dia</h3></div>${r.ligacoes ? `<p class="pl-taxa">${taxas(r)}</p>` : ''}</header>
    <div class="hud-conts">
      ${ETAPAS.map(([k, rot, sub]) => contador(k, rot, sub, r[k] || 0, m[k], ed, !!r.checkin)).join('')}
      <div class="pl-cont mat${m.matriculas && mats.length >= m.matriculas ? ' bateu' : ''}">
        <div class="pl-ch"><b>Matrículas</b><small>fechadas hoje</small></div>
        <div class="pl-num"><output>${num(mats.length)}</output></div>
        <div class="pl-meta">${m.matriculas ? `meta ${num(m.matriculas)}${mats.length >= m.matriculas ? ' · batida' : ` · faltam ${num(m.matriculas - mats.length)}`}` : 'sem meta'}</div>
        ${barra(mats.length, m.matriculas)}
        ${mats.length ? `<ul class="pl-mats">${mats.map((x, i) => `<li><span>${esc(x.produto || 'Matrícula')}</span>${ed ? `<button class="btn sm ghost" data-editar="${i}">Ajustar</button>` : ''}</li>`).join('')}</ul>` : ''}
      </div>
    </div>
    ${on ? `<p class="pl-vs"><b>Você vs. seu último dia:</b> ${dif(r.ligacoes || 0, on.ligacoes, 'ligações')} ${dif(r.atencao || 0, on.atencao, 'atenção')} ${dif(mats.length, on.matriculas, 'matrículas')}</p>` : ''}
    ${missoesCargo(d, m, r)}
  </section>`;
}

// Missões pelo cargo que a coordenação deu no convite: cada função tem o seu "dia bem feito".
const CARGO = { sales: 'Vendas', support: 'Atendimento', social: 'Social', manager: 'Coordenação', admin: 'Coordenação', analyst: 'Análise', editor: 'Coordenação' };
export function missoesDoCargo(role, r, m, d) {
  const mats = (r.matriculas || []).length; const cedo = r.checkin && new Date(r.checkin).getHours() < 9;
  const M = (t, feito) => ({ t, feito: !!feito });
  const lista = {
    sales: [M('Abrir o dia antes das 9h', cedo), M(`Fazer ${num(m.ligacoes)} ligações`, (r.ligacoes || 0) >= m.ligacoes), M(`Fechar ${num(m.matriculas || 1)} matrícula${(m.matriculas || 1) > 1 ? 's' : ''}`, mats >= (m.matriculas || 1))],
    support: [M('Abrir o dia antes das 9h', cedo), M(`Atender ${num(m.atendidas)} contatos`, (r.atendidas || 0) >= m.atendidas), M(`Passar ${num(m.atencao)} interessados para vendas`, (r.atencao || 0) >= m.atencao)],
    social: [M('Abrir o dia', r.checkin), M(`Publicar ${num(metas().posts)} posts`, (postsDia(d)?.feitos || 0) >= metas().posts), M(`Fazer ${num(m.ligacoes)} ligações`, (r.ligacoes || 0) >= m.ligacoes)],
    manager: [M('Abrir o dia antes das 9h', cedo), M('Todo o time lançou o dia', d === today() && !faltamLancar(d).length), M('Mandar o resumo do dia', r.resumoEm)],
  };
  return lista[role] || lista[{ admin: 'manager', editor: 'manager' }[role]] || lista.sales;
}
function missoesCargo(d, m, r) {
  const role = papel() || 'sales'; const ms = missoesDoCargo(role, r, m, d); const n = ms.filter((x) => x.feito).length;
  return `<div class="pl-cargo"><p class="hj-k">Suas missões · ${esc(CARGO[role] || 'Time')} · ${n}/${ms.length}</p><ul>${ms.map((x) => `<li class="${x.feito ? 'ok' : ''}"><i>${x.feito ? '✓' : ''}</i>${esc(x.t)}</li>`).join('')}</ul></div>`;
}

// Lateral: metas do time (dia e semana) em formato compacto + coleção de selos.
function metasLado(d) {
  const mt = metasTime(); const ws = weekStart(d); const sem = somaPeriodo(ws, addDays(ws, 6)); const hoje = somaPeriodo(d, d);
  const bloco = (tit, sub, real, meta) => {
    const m = meta.matriculas || 0; const v = real.matriculas; const f = Math.max(0, m - v);
    const st = !m ? '<span class="mt-st">sem meta</span>' : f ? `<span class="mt-st">faltam <b>${num(f)}</b></span>` : '<span class="mt-st ok">meta batida ✓</span>';
    return `<div class="mt-b"><div class="mt-top"><span class="mt-l">${tit} <small>${sub}</small></span>${st}</div>
      <div class="mt-big"><b>${num(v)}</b><span>${m ? `de ${num(m)} ` : ''}matrícula${(m || v) === 1 ? '' : 's'}</span></div>${barra(v, m)}
      <div class="pl-ml"><span>Ligações</span><b>${num(real.ligacoes)}<small>${meta.ligacoes ? ' / ' + num(meta.ligacoes) : ''}</small></b>${barra(real.ligacoes, meta.ligacoes)}</div>
      ${gestor() ? `<div class="pl-ml"><span>Faturamento</span><b>${brl(real.faturamento)}<small>${meta.faturamento ? ' / ' + brl(meta.faturamento) : ''}</small></b>${barra(real.faturamento, meta.faturamento)}</div>` : ''}</div>`; };
  return `<section class="card hud-metas"><p class="hj-k">Metas do time</p>${bloco('Hoje', '', hoje, mt.dia)}${bloco('Semana', `${fmtDate(ws)} a ${fmtDate(addDays(ws, 6))}`, sem, mt.semana)}${blocoTipos(d)}
    ${gestor() && !escolaConta() ? `<div class="hud-meta-acts"><button class="btn sm" data-act="metaspessoa">Metas por pessoa</button><button class="btn sm" data-act="metas">Editar metas</button><button class="btn sm" data-act="resumo">Resumo do dia</button></div>` : ''}</section>`;
}
function selosLado(d, r, m) {
  const tem = selosDe(r, doDia(d), m.ligacoes);
  return `<section class="card hud-selos"><p class="hj-k">Selos de hoje · ${tem.length}/5</p><ul>${Object.entries(SELOS).map(([id, s]) => `<li class="${tem.includes(id) ? 'on' : ''}"><i>${s.icone}</i><div><b>${esc(s.nome)}</b><small>${esc(s.faz)}</small></div>${tem.includes(id) ? '<span>✓</span>' : ''}</li>`).join('')}</ul></section>`;
}

// Ranking em formato de leaderboard: posição, pessoa, barra de progresso do dia, números e comparação.
function leaderboard(d, rs) {
  const lider = rs[0] && nMat(rs[0]) > 0 ? rs[0] : null;
  return `<section class="card hud-lb"><header class="hud-h"><div><p class="hj-k">Placar do dia</p><h3>${lider ? `${esc(lider.pessoa)} lidera com ${nMat(lider)} matrícula${nMat(lider) > 1 ? 's' : ''}` : 'Ninguém matriculou ainda. A primeira é de quem?'}</h3></div>${rs.length ? '<button class="btn sm" data-act="copiarplacar">Copiar placar</button>' : ''}</header>
    ${rs.length ? `<div class="lb-head"><span>#</span><span>Pessoa</span><span>Progresso do dia</span><span>Lig.</span><span>Atenção</span><span>Matr.</span></div><ol class="lb">${rs.map((r, i) => {
      const mp = metasDe(r.pessoaId); const p = progressoDia(r, mp); const seq = sequencia(r.pessoaId, mp.ligacoes, d); const sel = selosDe(r, rs, mp.ligacoes); const on = ontem(r.pessoaId, d); const x = on ? (r.ligacoes || 0) - on.ligacoes : null;
      return `<li class="${r.pessoaId === euId() ? 'eu' : ''}${i < 3 ? ' top t' + (i + 1) : ''}"><span class="lb-pos">${i < 3 ? MEDALHA(i) : i + 1}</span>
        <span class="lb-who"><span class="hud-av sm">${esc(inic(r.pessoa))}</span><span><b>${esc(r.pessoa || '—')}</b><small>${seq.dias ? `${CHAMA()}${seq.dias} ` : ''}${sel.map((id) => SELOS[id].icone).join('')}${i >= 3 && x !== null && x > 0 ? ` <em>▲ +${x} que no último dia</em>` : ''}</small></span></span>
        <span class="lb-bar"><span class="pl-bar${p >= 1 ? ' ok' : ''}"><span style="width:${Math.round(Math.min(1, p) * 100)}%"></span></span><small>${Math.round(p * 100)}%</small></span>
        <span class="lb-n">${num(r.ligacoes || 0)}</span><span class="lb-n">${num(r.atencao || 0)}</span><span class="lb-n big">${num(nMat(r))}</span></li>`; }).join('')}</ol>` : '<p class="muted">Ninguém lançou números neste dia.</p>'}
  </section>`;
}
function rankingDe(d) {
  const rs = doDia(d).filter((r) => (r.ligacoes || r.atendidas || r.atencao || nMat(r)));
  if (!escolaConta() && !rs.some((r) => r.pessoaId === euId()) && d === today()) rs.push(meu(d));
  return rs.sort(ordem);
}

export function render() { try { return desenhar(); } finally { ultimo = null; } }
function desenhar() {
  if (!dia) dia = today();
  const rs = rankingDe(dia);
  const coletivo = (() => { const mt = metasTime(); const ws = weekStart(dia); const r = somaPeriodo(ws, addDays(ws, 6)); const f = Math.max(0, (mt.semana.matriculas || 0) - r.matriculas); return mt.semana.matriculas ? `<p class="pl-coletivo">${f ? `O time está a <b>${num(f)} matrícula${f > 1 ? 's' : ''}</b> da meta da semana. Cada ligação empurra essa barra.` : '<b>Meta da semana batida pelo time!</b> 🏆'}</p>` : ''; })();
  if (escolaConta()) {
    return `<div class="hud-escola-top">${navDia(dia)}<div class="hud-acts"><button class="btn sm" data-act="metaspessoa">Metas por pessoa</button><button class="btn sm" data-act="resumo">Resumo do dia</button><button class="btn primary sm" data-act="metas">Editar metas</button></div></div>
      ${escola(dia)}${coletivo}<div class="hud-grid"><div class="hud-main">${leaderboard(dia, rs)}${interno(dia, metas())}</div><aside class="hud-side">${metasLado(dia)}</aside></div>`;
  }
  const m = metasDe(euId()); const r = meu(dia);
  return `${hudJogador(dia, m, r, rs)}${coletivo}
    <div class="hud-grid"><div class="hud-main">${missoes(dia, m, r)}${leaderboard(dia, rs)}</div>
    <aside class="hud-side">${metasLado(dia)}${selosLado(dia, r, m)}${interno(dia, metas())}</aside></div>
    ${gestor() ? `<div class="hud-escola">${escola(dia)}</div>` : ''}`;
}

// ——— ações ———
function produtos() { return store.all('products').filter((p) => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome)); }
function contratoDe(x) {
  const p = x.produtoId ? store.get('products', x.produtoId) : null;
  if (p?.blocos?.length && Number(x.parcelas) === p.parcelas) return (Number(x.valorDia) || 0) + p.blocos.reduce((a, b) => a + b.n * b.v, 0);
  return (Number(x.valorDia) || 0) + (Number(x.parcelas) || 0) * (Number(x.mensalidade) || 0); }

function matriculaDialog(ctx, idx) {
  const r = meu(today());
  const atual = idx != null ? r.matriculas[idx] : null;
  const ps = produtos();
  // Ficha obrigatória: cada matrícula do placar aponta para uma ficha do Caderno de Atendimento.
  const usadas = new Set(store.all(COLL).flatMap((x) => (x.matriculas || []).map((m) => m.fichaId)).filter(Boolean));
  const fichas = store.all('leads').filter((l) => l.ficha && l.etapa !== 'perdido' && (!usadas.has(l.id) || l.id === atual?.fichaId))
    .sort((a, b) => (b.ficha.consultorId === euId()) - (a.ficha.consultorId === euId()) || String(b.ficha.atualizado || '').localeCompare(String(a.ficha.atualizado || ''))).slice(0, 150);
  const exigir = !atual || !!atual.fichaId;
  if (!atual && !fichas.length) {
    return openDialog({ title: 'Falta a ficha de atendimento', html: '<p>Matrícula só entra no placar com a ficha do Caderno de Atendimento preenchida.</p><p class="hint">Abra o caderno, preencha a ficha do aluno e volte aqui.</p>', saveLabel: 'Abrir o caderno', onSave: () => { location.hash = '#caderno?nova=1'; } });
  }
  openDialog({
    title: atual ? 'Ajustar matrícula' : 'Registrar matrícula',
    fields: [
      ...(exigir ? [{ name: 'fichaId', label: 'Ficha do aluno', type: 'select', required: true, full: true, value: atual?.fichaId || '', options: [['', 'Escolha a ficha do Caderno'], ...fichas.map((l) => [l.id, `${l.nome || 'Sem nome'}${l.cursoId ? ' · ' + courseName(l.cursoId) : ''}${fichaPendencias(l).length ? ' (incompleta)' : ''}`])], hint: 'Obrigatória. Sem ficha, a matrícula não entra.' }] : []),
      { name: 'produtoId', label: 'Curso / plano', type: 'select', options: [['', ps.length ? 'Escolha o curso' : 'Sem plano cadastrado'], ...ps.map((p) => [p.id, p.nome + (p.parcelas ? ` · ${p.parcelas}x` : '')])], value: atual?.produtoId || '', full: true },
      { name: 'tipo', label: 'Tipo', type: 'select', options: tiposOpts(), value: atual ? tipoDe(atual) : tipoProduto(null), full: true },
      { name: 'valorDia', label: 'Valor pago hoje (R$)', type: 'number', value: atual?.valorDia, hint: 'Entrada, taxa de matrícula ou valor à vista.' },
      { name: 'parcelas', label: 'Parcelas', type: 'number', value: atual?.parcelas },
      { name: 'mensalidade', label: 'Valor da parcela (R$)', type: 'number', value: atual?.mensalidade },
    ],
    html: '<p class="hint">O aluno vem da ficha do Caderno de Atendimento. Os planos (ex.: Técnico em Enfermagem, 28 parcelas) são cadastrados em Configurações › Produtos.</p>',
    onOpen: (form) => {
      form.querySelector('[name=produtoId]').addEventListener('change', (e) => {
        const p = store.get('products', e.target.value); if (!p) return;
        const set = (n, v) => { if (v != null && v !== '') form.querySelector(`[name=${n}]`).value = v; };
        set('valorDia', p.taxaMatricula ?? p.valor); set('tipo', tipoProduto(p)); set('parcelas', p.parcelas); set('mensalidade', p.mensalidade);
      });
    },
    onSave: (d) => {
      if (exigir) {
        const lf = store.get('leads', d.fichaId);
        if (!lf) { toast('Escolha a ficha do aluno.', 'bad'); return false; }
        const pend = fichaPendencias(lf);
        if (pend.length) { toast('Ficha de ' + (lf.nome || 'aluno') + ' incompleta: ' + pend.join(' · '), 'bad'); return false; }
      }
      if ([d.valorDia, d.parcelas, d.mensalidade].some((v) => (v ?? 0) < 0)) { toast('Valores não podem ser negativos.', 'bad'); return false; }
      const p = store.get('products', d.produtoId);
      const x = { ...(exigir ? { fichaId: d.fichaId, aluno: store.get('leads', d.fichaId)?.nome || '' } : {}), produtoId: d.produtoId || '', produto: p?.nome || nomeTipo(d.tipo || 'rapido'), tipo: d.tipo || tipos()[0].id, valorDia: d.valorDia || 0, parcelas: d.parcelas || 0, mensalidade: d.mensalidade || 0, em: atual?.em || new Date().toISOString() };
      x.contrato = contratoDe(x);
      const mats = [...(r.matriculas || [])];
      if (atual) mats[idx] = x; else mats.push(x);
      salvar({ ...r, matriculas: mats });
      ctx.refresh();
      if (!atual) { confete(1.6); tocar('matricula'); vibrar([40, 60, 40, 60, 90]); setTimeout(() => comemorar(x), 60); }
    },
    onDelete: atual ? () => { const mats = r.matriculas.filter((_, i) => i !== idx); salvar({ ...r, matriculas: mats }); ctx.refresh(); } : null,
    deleteLabel: 'Remover matrícula',
  });
}

function comemorar(x) {
  const n = nMat(meu(today()));
  const txt = `🎉 MATRÍCULA! ${euNome()} acabou de fechar ${x.produto}. É a ${n}ª dele(a) hoje. Bora, time! 🚀`;
  openDialog({
    title: 'Matrícula registrada!',
    html: `<div class="pl-festa"><p class="pl-festa-n">${n}ª de hoje</p><p>Comemore no grupo do time:</p><blockquote>${esc(txt)}</blockquote></div>`,
    saveLabel: 'Mandar no grupo do WhatsApp',
    onSave: () => { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); },
  });
}

export function resumoTexto(d) {
  const m = metas(); const rs = doDia(d).sort((a, b) => nMat(b) - nMat(a) || (b.atencao || 0) - (a.atencao || 0));
  const t = totais(d); const posts = postsDia(d)?.feitos || 0;
  const ok = (v, meta) => (meta ? (v >= meta ? ' ✅' : ` (meta ${meta})`) : '');
  void m;
  const linhas = rs.map((r, i) => `${i + 1}. ${r.pessoa}: ${r.ligacoes || 0} lig · ${r.atendidas || 0} atend · ${r.atencao || 0} atenção · ${nMat(r)} matr.${ok(r.ligacoes || 0, metasDe(r.pessoaId).ligacoes)}`);
  return [
    `📊 Resumo do dia ${fmtDateLong(d)}`,
    '',
    `Ligações: ${t.ligacoes} · Atenderam: ${t.atendidas} · Atenção: ${t.atencao} · Matrículas: ${t.mat}`,
    `Faturamento do dia: ${brl2(t.fat)} · Contratado: ${brl2(t.contrato)}`,
    `Posts: ${posts}/${m.posts}`,
    '',
    '🏆 Placar',
    ...(linhas.length ? linhas : ['Ninguém lançou números.']),
  ].join('\n');
}

// Mensagem pronta do placar para o grupo do time no WhatsApp.
export function placarTexto(d) {
  const rs = rankingDe(d).filter((r) => r.ligacoes || r.atendidas || r.atencao || nMat(r));
  const mt = metasTime(); const t = totais(d);
  const ws = weekStart(d); const sem = somaPeriodo(ws, addDays(ws, 6));
  const med = ['🥇', '🥈', '🥉'];
  const linhas = rs.map((r, i) => `${med[i] || (i + 1) + 'º'} ${(r.pessoa || '—').split(' ')[0]}: ${num(nMat(r))} matrícula${nMat(r) === 1 ? '' : 's'} · ${num(r.ligacoes || 0)} ligações · ${num(r.atencao || 0)} interessados`);
  const fd = mt.dia.matriculas ? Math.max(0, mt.dia.matriculas - t.mat) : 0; const fs = mt.semana.matriculas ? Math.max(0, mt.semana.matriculas - sem.matriculas) : 0;
  return [`🏆 *PLACAR DO DIA · ${fmtDate(d)}*`, '', ...(linhas.length ? linhas : ['Ninguém lançou ainda. Quem abre o placar?']), '',
    `📞 Time: ${num(t.ligacoes)} ligações · ${num(t.mat)} matrícula${t.mat === 1 ? '' : 's'}`,
    mt.dia.matriculas ? (fd ? `🎯 Hoje: faltam ${num(fd)} para a meta de ${num(mt.dia.matriculas)}` : `🎯 Meta do dia batida! (${num(mt.dia.matriculas)})`) : '',
    mt.semana.matriculas ? (fs ? `📅 Semana: ${num(sem.matriculas)}/${num(mt.semana.matriculas)}, faltam ${num(fs)}` : `📅 Meta da semana batida! 🎉`) : '',
    '', rs[0] && nMat(rs[0]) ? `Bora, time! Quem passa ${(rs[0].pessoa || '').split(' ')[0]} hoje? 🚀` : 'Bora, time! A primeira matrícula do dia é de quem? 🚀'].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n').trim();
}
function placarDialog() {
  const txt = placarTexto(dia);
  openDialog({
    title: 'Mensagem do placar',
    html: `<pre class="pl-resumo">${esc(txt)}</pre><p class="hint">Cole no grupo do time. Sem dinheiro na mensagem: faturamento fica só aqui dentro.</p><button type="button" class="btn sm" id="pl-copiar">Copiar texto</button>`,
    saveLabel: 'Abrir no WhatsApp',
    onOpen: (f) => f.querySelector('#pl-copiar')?.addEventListener('click', () => copyText(txt)),
    onSave: () => { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); },
  });
}
function resumoDialog() {
  if (!escolaConta() && dia === today()) { const r = meu(today()); if (!r.resumoEm) salvar({ ...r, resumoEm: new Date().toISOString() }); }
  const txt = resumoTexto(dia);
  const fone = String(store.settings().whatsCoordenador || '').replace(/\D/g, '');
  openDialog({
    title: 'Resumo do dia',
    html: `<pre class="pl-resumo">${esc(txt)}</pre><p class="hint">${fone ? 'Vai para o número salvo em Editar metas.' : 'Salve o seu WhatsApp em Editar metas para mandar direto para você.'}</p><button type="button" class="btn sm" id="pl-copiar">Copiar texto</button>`,
    saveLabel: 'Enviar no WhatsApp',
    onOpen: (f) => f.querySelector('#pl-copiar')?.addEventListener('click', () => copyText(txt)),
    onSave: () => { window.open(`https://wa.me/${fone}?text=` + encodeURIComponent(txt), '_blank', 'noopener'); },
  });
}

function meuDiaDialog() {
  const d = today(); const r = meu(d); const m = metasDe(euId()); const seq = sequencia(euId(), m.ligacoes, d); const sel = selosDe(r, doDia(d), m.ligacoes);
  const pos = doDia(d).filter((x) => x.ligacoes || nMat(x)).sort((a, b) => nMat(b) - nMat(a) || (b.atencao || 0) - (a.atencao || 0) || (b.ligacoes || 0) - (a.ligacoes || 0)).findIndex((x) => x.pessoaId === euId()) + 1;
  const on = ontem(euId(), d);
  const txt = [`🏁 Meu dia ${fmtDate(d)} — ${euNome()}`, `📞 ${r.ligacoes || 0} ligações · ✅ ${r.atendidas || 0} atenderam · 👂 ${r.atencao || 0} deram atenção · 🎓 ${nMat(r)} matrícula(s)`,
    seq.dias ? `🔥 ${seq.dias} dia(s) seguidos batendo a meta` : '', sel.length ? `🏅 ${sel.map((id) => SELOS[id].nome).join(', ')}` : '', on && (r.ligacoes || 0) > on.ligacoes ? `📈 +${(r.ligacoes || 0) - on.ligacoes} ligações que no último dia` : ''].filter(Boolean).join('\n');
  openDialog({
    title: 'Seu dia em 1 tela',
    html: `<div class="pl-card-dia"><p class="hj-k">${esc(fmtDateLong(d))}</p><h3>${esc(euNome())}</h3>
      <div class="pl-cd-nums"><div><b>${num(r.ligacoes || 0)}</b><small>ligações</small></div><div><b>${num(r.atencao || 0)}</b><small>atenção</small></div><div><b>${num(nMat(r))}</b><small>matrículas</small></div></div>
      ${pos ? `<p class="pl-cd-pos">${pos}º no placar de hoje</p>` : ''}${seq.dias ? `<p>🔥 ${seq.dias} dia(s) seguidos batendo a meta</p>` : ''}
      ${sel.length ? `<div class="pl-selos">${sel.map(seloHTML).join('')}</div>` : '<p class="muted">Amanhã tem selo esperando por você.</p>'}</div>`,
    saveLabel: 'Compartilhar no WhatsApp',
    onSave: () => { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); },
  });
}

// Metas por pessoa: lista quem é do time (login) e quem já lançou no placar.
async function pessoasDoTime() {
  const map = new Map();
  store.all(COLL).filter((r) => r.pessoaId && r.pessoaId !== 'local' && r.tipo !== 'posts').forEach((r) => map.set(r.pessoaId, r.pessoa || '—'));
  if (store.mode === 'supabase' && auth.client && auth.org) {
    try { const { data } = await auth.client.from('members').select('user_id, nome, email, role').eq('org_id', auth.org.id);
      (data || []).filter((x) => x.role !== 'owner').forEach((x) => map.set(x.user_id, x.nome || x.email || map.get(x.user_id) || '—')); } catch { /* sem acesso à lista */ }
  }
  return [...map.entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome));
}
async function metasPessoaDialog(ctx) {
  const ps = await pessoasDoTime(); const m = metas(); const mp = store.settings().metasPessoa || {};
  const cel = (p, k) => `<td><input type="number" min="0" inputmode="numeric" data-p="${esc(p.id)}" data-k="${k}" value="${mp[p.id]?.[k] ?? ''}" placeholder="${m[k]}" aria-label="${k} de ${esc(p.nome)}"></td>`;
  openDialog({
    title: 'Metas por pessoa', wide: true, saveLabel: 'Salvar metas',
    html: ps.length ? `<p class="hint">Em branco = meta padrão do time (o número cinza). Ex.: quem faz 100 ligações por dia recebe 100.</p>
      <div class="table-wrap"><table class="tbl pl-mp"><thead><tr><th>Pessoa</th><th>Ligações</th><th>Atenderam</th><th>Atenção</th><th>Matrículas</th></tr></thead>
      <tbody>${ps.map((p) => `<tr><td>${esc(p.nome)}</td>${['ligacoes', 'atendidas', 'atencao', 'matriculas'].map((k) => cel(p, k)).join('')}</tr>`).join('')}</tbody></table></div>`
      : '<p>Ninguém do time apareceu ainda. Convide as pessoas na aba Time; assim que entrarem, aparecem aqui.</p>',
    onSave: (_d, form) => {
      const out = {};
      form.querySelectorAll('input[data-p]').forEach((i) => { if (i.value === '') return; const v = Math.max(0, Number(i.value) || 0); (out[i.dataset.p] = out[i.dataset.p] || {})[i.dataset.k] = v; });
      store.put('settings', { ...store.settings(), id: 'main', metasPessoa: out }); toast('Metas individuais salvas.'); ctx.refresh();
    },
  });
}

function metasDialog(ctx) {
  const m = metas(); const s = store.settings(); const mt = metasTime();
  openDialog({
    title: 'Editar metas',
    fields: [
      { type: 'section', label: 'Meta do dia (time inteiro)' },
      { name: 'd_matriculas', label: 'Matrículas', type: 'number', value: mt.dia.matriculas },
      { name: 'd_ligacoes', label: 'Ligações', type: 'number', value: mt.dia.ligacoes },
      { name: 'd_faturamento', label: 'Faturamento (R$)', type: 'number', value: mt.dia.faturamento },
      { type: 'section', label: 'Meta da semana (time inteiro)' },
      { name: 's_matriculas', label: 'Matrículas', type: 'number', value: mt.semana.matriculas },
      { name: 's_ligacoes', label: 'Ligações', type: 'number', value: mt.semana.ligacoes },
      { name: 's_faturamento', label: 'Faturamento (R$)', type: 'number', value: mt.semana.faturamento },
      { type: 'section', label: 'Meta de cada pessoa, por dia' },
      { name: 'ligacoes', label: 'Ligações', type: 'number', value: m.ligacoes },
      { name: 'atendidas', label: 'Atenderam', type: 'number', value: m.atendidas },
      { name: 'atencao', label: 'Deram atenção', type: 'number', value: m.atencao },
      { name: 'matriculas', label: 'Matrículas', type: 'number', value: m.matriculas },
      { type: 'section', label: 'Outros' },
      { name: 'posts', label: 'Posts por dia', type: 'number', value: m.posts },
      { name: 'pessoasTime', label: 'Pessoas no time', type: 'number', value: mt.pessoas },
      { name: 'whatsCoordenador', label: 'Seu WhatsApp para o resumo', value: s.whatsCoordenador, placeholder: '61 99999-9999', full: true },
    ],
    onSave: (d) => {
      const n = (v) => Math.max(0, Number(v) || 0);
      const pick = (pre) => ({ matriculas: n(d[pre + 'matriculas']), ligacoes: n(d[pre + 'ligacoes']), faturamento: n(d[pre + 'faturamento']) });
      const dd = pick('d_'), ss = pick('s_');
      const errado = ['matriculas', 'ligacoes', 'faturamento'].find((k) => ss[k] && dd[k] > ss[k]);
      if (errado) { toast(`A meta do dia (${errado === 'faturamento' ? 'faturamento' : errado}) está maior que a da semana. Confira os números.`, 'bad'); return false; }
      const metasDia = { ligacoes: n(d.ligacoes), atendidas: n(d.atendidas), atencao: n(d.atencao), matriculas: n(d.matriculas), posts: n(d.posts), faturamento: n(d.d_faturamento) };
      store.put('settings', { ...store.settings(), id: 'main', metasDia, metasTime: { dia: pick('d_'), semana: pick('s_') }, pessoasTime: n(d.pessoasTime) || 5, whatsCoordenador: d.whatsCoordenador });
      toast('Metas salvas.'); ctx.refresh();
    },
  });
}

export function mount(root, ctx) {
  // Progresso inicial: abrir o placar no dia já acende o degrau "dia aberto".
  if (!escolaConta() && dia === today()) { const r = meu(today()); if (!r.checkin) setTimeout(() => salvar({ ...r, checkin: new Date().toISOString() }), 0); }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const ds = b.dataset;
    if (ds.dia != null) { const n = Number(ds.dia); dia = n === 0 ? today() : addDays(dia, n); if (dia > today()) dia = today(); return ctx.refresh(); }
    if (ds.mais || ds.menos) {
      const k = ds.mais || ds.menos; const r = meu(today()); const m = metasDe(euId());
      const v = Math.max(0, (r[k] || 0) + (ds.mais ? 1 : -1));
      const agora = new Date().toISOString(); const novo = { ...r, [k]: v, checkin: r.checkin || agora };
      if (ds.mais && k === 'ligacoes') { novo.ligTs = [...(r.ligTs || []), agora].slice(-200); if (!r.primeiraEm) novo.primeiraEm = agora; if (v === m.ligacoes && !r.bateuEm) novo.bateuEm = agora; }
      // Um clique = um desenho: marca a animação antes de salvar (salvar já redesenha a tela).
      if (performance.now() - ultToque < 120) return; ultToque = performance.now();
      ultimo = { k, sobe: !!ds.mais }; salvar(novo);
      if (ds.mais) {
        faisca(b); vibrar(10);
        const passo = passoDe(k, m[k]);
        if (m[k] && v === m[k]) { confete(1); tocar('meta'); vibrar([30, 50, 30]); toast(`Meta de ${k === 'ligacoes' ? 'ligações' : k === 'atendidas' ? 'atendidas' : 'atenção'} batida! 🎯`); }
        else if (m[k] && v < m[k] && v % passo === 0) { tocar('degrau'); confete(0.25); }
        else tocar('tick');
      }
      return;
    }
    if (ds.act === 'som') { const on = alternarSom(); toast(on ? 'Som ligado.' : 'Som desligado.'); return ctx.refresh(); }
    if (ds.act === 'meudia') return meuDiaDialog();
    if (ds.posts) { const p = postsDia(today()) || { id: idDe(today(), 'posts'), data: today(), tipo: 'posts', feitos: 0 }; store.put(COLL, { ...p, feitos: Math.max(0, (p.feitos || 0) + Number(ds.posts)) }); return ctx.refresh(); }
    if (ds.editar != null) return matriculaDialog(ctx, Number(ds.editar));
    if (ds.act === 'matricula') return matriculaDialog(ctx);
    if (ds.act === 'resumo') return resumoDialog();
    if (ds.act === 'copiarplacar') return placarDialog();
    if (ds.act === 'metas') return metasDialog(ctx);
    if (ds.act === 'metaspessoa') return metasPessoaDialog(ctx);
    if (ds.act === 'metastipo') return metasTipoDialog(ctx);
  });
}
