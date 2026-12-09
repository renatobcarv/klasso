// Placar do dia: cada pessoa lança os próprios números (ligações, atendidas, deram atenção, matrículas).
// Sem nome nem telefone de ninguém, só métricas frias. Todo o time vê o ranking do dia.
// Faturamento e posts são internos: só a coordenação vê o faturamento.

import { store } from '../store.js';
import { esc, num, brl, brl2, pct, today, addDays, fmtDateLong, fmtDow, sum, div, weekStart, fmtDate } from '../util.js';
import { ICON, openDialog, toast, copyText } from '../ui.js';
import { auth } from '../auth.js';
import { isFull } from '../access.js';
import { confete, tocar, vibrar, faisca, sequencia, ontem, selosDe, SELOS, somLigado, alternarSom } from './placar-fx.js';

const COLL = 'placar';
export const METAS_PADRAO = { ligacoes: 30, atendidas: 15, atencao: 5, matriculas: 1, posts: 2, faturamento: 0 };
const ETAPAS = [
  ['ligacoes', 'Ligações', 'feitas'],
  ['atendidas', 'Atenderam', 'atenderam a ligação'],
  ['atencao', 'Deram atenção', 'ouviram e se interessaram'],
];

let dia = null; // dia em exibição (a coordenação pode voltar no tempo)
let ultimo = null; // último contador tocado, para animar só ele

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

function minhaArea(d, m) {
  const r = meu(d);
  m = metasDe(euId());
  const ed = d === today();
  const mats = r.matriculas || [];
  const seq = sequencia(euId(), m.ligacoes, d);
  const on = ontem(euId(), d);
  const selos = selosDe(r, doDia(d), m.ligacoes);
  const dif = (a, b, rot) => { const x = a - b; return x > 0 ? `<span class="up">▲ +${num(x)} ${rot}</span>` : x === 0 ? `<span>= ${rot} empatado</span>` : `<span class="down">faltam ${num(-x)} ${rot} para superar</span>`; };
  return `<section class="card pl-eu">
    <header class="card-head"><div><p class="hj-k">Seu dia${ed ? '' : ' · ' + fmtDateLong(d)}</p><h2>${esc(euNome())}${seq.dias ? ` <span class="pl-seq" title="Dias seguidos batendo a meta de ligações${seq.protegido ? ' (1 falta protegida)' : ''}">🔥 ${seq.dias} dia${seq.dias > 1 ? 's' : ''}</span>` : ''}</h2></div>
      <div class="pl-eu-acts"><button class="btn sm ghost" data-act="som" aria-pressed="${somLigado()}" title="Som">${somLigado() ? '🔊' : '🔇'}</button>${ed ? `<button class="btn sm" data-act="meudia">Meu dia</button><button class="btn primary" data-act="matricula">${ICON.plus} Registrar matrícula</button>` : ''}</div></header>
    ${on ? `<p class="pl-vs"><b>Você vs. seu último dia:</b> ${dif(r.ligacoes || 0, on.ligacoes, 'ligações')} ${dif(r.atencao || 0, on.atencao, 'atenção')} ${dif(mats.length, on.matriculas, 'matrículas')}</p>` : ''}
    ${selos.length ? `<div class="pl-selos">${selos.map((id) => seloHTML(id)).join('')}</div>` : ''}
    <div class="pl-conts">
      ${ETAPAS.map(([k, rot, sub]) => contador(k, rot, sub, r[k] || 0, m[k], ed, !!r.checkin)).join('')}
      <div class="pl-cont mat${mats.length >= m.matriculas && m.matriculas ? ' bateu' : ''}">
        <div class="pl-ch"><b>Matrículas</b><small>fechadas hoje</small></div>
        <div class="pl-num"><output>${num(mats.length)}</output></div>
        <div class="pl-meta">${m.matriculas ? `meta ${num(m.matriculas)}${mats.length >= m.matriculas ? ' · batida' : ''}` : 'sem meta'}</div>
        ${barra(mats.length, m.matriculas)}
      </div>
    </div>
    ${mats.length ? `<ul class="pl-mats">${mats.map((x, i) => `<li><span>${esc(x.produto || 'Matrícula')}</span>${gestor() || x.valorDia ? `<small>${x.valorDia ? brl2(x.valorDia) + ' hoje' : ''}${x.parcelas ? ` · ${x.parcelas}x ${x.mensalidade ? brl2(x.mensalidade) : ''}` : ''}</small>` : ''}
      ${ed ? `<button class="btn sm ghost" data-editar="${i}">Ajustar</button>` : ''}</li>`).join('')}</ul>` : ''}
    <p class="pl-taxa">${taxas(r)}</p>
  </section>`;
}

function seloHTML(id) {
  const s = SELOS[id];
  return `<span class="pl-selo" title="${esc(s.faz)}"><i><img src="${s.img}" alt="" onerror="this.replaceWith(document.createTextNode('${s.icone}'))"></i>${esc(s.nome)}</span>`;
}

function taxas(r) {
  const t = [['atenderam', div(r.atendidas, r.ligacoes)], ['deram atenção', div(r.atencao, r.atendidas)], ['matricularam', div(nMat(r), r.atencao)]];
  return t.map(([l, v]) => `<span><b>${v === null ? '—' : pct(v, 0)}</b> ${l}</span>`).join('');
}

function placar(d, m) {
  const rs = doDia(d).filter((r) => (r.ligacoes || r.atendidas || r.atencao || nMat(r)));
  if (!escolaConta() && !rs.some((r) => r.pessoaId === euId()) && d === today()) rs.push(meu(d));
  rs.sort((a, b) => nMat(b) - nMat(a) || (b.atencao || 0) - (a.atencao || 0) || (b.ligacoes || 0) - (a.ligacoes || 0));
  const lider = rs[0] && nMat(rs[0]) > 0 ? rs[0] : null;
  const pod = rs.slice(0, 3); const resto = rs.slice(3);
  const linhaP = (r, pos) => { const mp = metasDe(r.pessoaId); const seq = sequencia(r.pessoaId, mp.ligacoes, d); const sel = selosDe(r, rs, mp.ligacoes);
    return `<div class="pl-pd p${pos}${r.pessoaId === euId() ? ' eu' : ''}"><span class="pl-pd-pos">${['🥇', '🥈', '🥉'][pos - 1]}</span><b>${esc(r.pessoa || '—')}</b>
      <span class="pl-pd-n">${num(nMat(r))}<small> matr.</small></span><small>${num(r.ligacoes || 0)} lig · ${num(r.atencao || 0)} atenção</small>
      <span class="pl-pd-x">${seq.dias ? `🔥${seq.dias}` : ''} ${sel.map((id) => SELOS[id].icone).join('')}</span><div class="pl-pd-step"></div></div>`; };
  const linhaR = (r) => { const on = ontem(r.pessoaId, d); const x = on ? (r.ligacoes || 0) - on.ligacoes : null;
    return `<li class="${r.pessoaId === euId() ? 'eu' : ''}"><b>${esc(r.pessoa || '—')}</b><span>${num(r.ligacoes || 0)} lig · ${num(r.atencao || 0)} atenção · ${num(nMat(r))} matr.</span>
      <em class="${x > 0 ? 'up' : ''}">${x === null ? 'primeiro dia' : x > 0 ? `▲ +${x} que no último dia` : x === 0 ? 'igual ao último dia' : 'bora virar'}</em></li>`; };
  return `<section class="card pl-rank">
    <header class="card-head"><div><p class="hj-k">Placar do dia</p><h2>${lider ? `${esc(lider.pessoa)} lidera com ${nMat(lider)} matrícula${nMat(lider) > 1 ? 's' : ''}` : 'Ninguém matriculou ainda. A primeira é de quem?'}</h2></div></header>
    ${rs.length ? `<div class="pl-podio">${[pod[1] && linhaP(pod[1], 2), pod[0] && linhaP(pod[0], 1), pod[2] && linhaP(pod[2], 3)].filter(Boolean).join('')}</div>
      ${resto.length ? `<p class="pl-resto-t">Cada um contra si mesmo</p><ul class="pl-resto">${resto.map(linhaR).join('')}</ul>` : ''}` : '<p class="muted">Ninguém lançou números neste dia.</p>'}
  </section>`;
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
  return { dia, semana, pessoas: n };
}
function somaPeriodo(a, b) {
  const rs = store.all(COLL).filter((r) => r.tipo !== 'posts' && r.data >= a && r.data <= b);
  return { matriculas: sum(rs, nMat), ligacoes: sum(rs, (r) => r.ligacoes), faturamento: sum(rs, fatDia) };
}
function anel(v, meta) {
  const p = meta ? Math.min(1, v / meta) : 0; const c = 2 * Math.PI * 42;
  return `<svg class="pl-anel${meta && v >= meta ? ' ok' : ''}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle cx="50" cy="50" r="42" class="v" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}"/></svg>`;
}
function metaCard(tit, sub, real, meta) {
  const linha = (rot, v, mt, f = num) => `<div class="pl-ml"><span>${rot}</span><b>${f(v)}<small> / ${mt ? f(mt) : '—'}</small></b>${barra(v, mt)}</div>`;
  const falta = Math.max(0, (meta.matriculas || 0) - real.matriculas);
  return `<article class="pl-mc${meta.matriculas && real.matriculas >= meta.matriculas ? ' bateu' : ''}">
    <header><p class="hj-k">${tit}</p><small>${sub}</small></header>
    <div class="pl-mc-top"><div class="pl-anel-w">${anel(real.matriculas, meta.matriculas)}<div class="pl-anel-n"><b>${num(real.matriculas)}</b><small>de ${num(meta.matriculas)}</small></div></div>
      <div><p class="pl-mc-t">Matrículas</p><p class="pl-mc-f">${!meta.matriculas ? 'Defina a meta' : falta ? `Faltam <b>${num(falta)}</b>` : '<b>Meta batida!</b> 🏆'}</p></div></div>
    ${linha('Ligações', real.ligacoes, meta.ligacoes)}
    ${gestor() ? linha('Faturamento', real.faturamento, meta.faturamento, brl) : ''}
  </article>`;
}
function hero(d) {
  const mt = metasTime(); const ws = weekStart(d);
  const t = today();
  return `<section class="pl-hero">
    <div class="pl-hero-bar">
      <div class="pl-dias"><button class="btn sm ghost" data-dia="-1" aria-label="Dia anterior">‹</button>
        <b>${d === t ? 'Hoje' : esc(fmtDow(d))}, ${esc(fmtDateLong(d))}</b>
        <button class="btn sm ghost" data-dia="1" aria-label="Próximo dia"${d >= t ? ' disabled' : ''}>›</button>
        ${d !== t ? '<button class="btn sm" data-dia="0">Hoje</button>' : ''}</div>
      ${gestor() ? `<div class="pl-hero-acts"><button class="btn sm" data-act="resumo">Resumo do dia</button><button class="btn sm" data-act="metaspessoa">Metas por pessoa</button><button class="btn sm primary" data-act="metas">Editar metas</button></div>` : ''}
    </div>
    ${(() => { const r = somaPeriodo(ws, addDays(ws, 6)); const f = Math.max(0, (mt.semana.matriculas || 0) - r.matriculas); return mt.semana.matriculas ? `<p class="pl-coletivo">${f ? `O time está a <b>${num(f)} matrícula${f > 1 ? 's' : ''}</b> da meta da semana. Cada ligação empurra essa barra.` : '<b>Meta da semana batida pelo time!</b> 🏆'}</p>` : ''; })()}
    <div class="pl-metas">${metaCard('Meta do dia', 'time inteiro', somaPeriodo(d, d), mt.dia)}${metaCard('Meta da semana', `${fmtDate(ws)} a ${fmtDate(addDays(ws, 6))}`, somaPeriodo(ws, addDays(ws, 6)), mt.semana)}</div>
  </section>`;
}

// Visão da escola (dono/coordenação): dinheiro, conversão do time e quem ainda não lançou.
function escola(d) {
  const ws = weekStart(d); const ms = d.slice(0, 8) + '01';
  const rsMes = store.all(COLL).filter((r) => r.tipo !== 'posts' && r.data >= ms && r.data <= d);
  const contratoMes = sum(rsMes, (r) => sum(r.matriculas || [], (x) => x.contrato));
  const hoje = somaPeriodo(d, d), sem = somaPeriodo(ws, addDays(ws, 6)), mes = somaPeriodo(ms, d);
  const t = totais(d);
  const lancou = new Set(doDia(d).filter((r) => r.ligacoes || r.atendidas || r.atencao || nMat(r)).map((r) => (r.pessoa || '').trim().toLowerCase()));
  const faltam = store.all('team').filter((m) => m.ativo !== false && !lancou.has((m.nome || '').trim().toLowerCase())).map((m) => m.nome);
  const k = (rot, v, sub) => `<article class="kpi"><h3>${rot}</h3><p class="kpi-v">${v}</p><p class="kpi-d">${sub}</p></article>`;
  return `<section class="card pl-escola"><header class="card-head"><div><p class="hj-k">Visão da escola</p><h2>${brl(hoje.faturamento)} hoje · ${num(mes.matriculas)} matrícula${mes.matriculas === 1 ? '' : 's'} no mês</h2></div></header>
    <section class="kpis">${k('Faturamento hoje', brl(hoje.faturamento), `${num(hoje.matriculas)} matrícula(s)`)}${k('Faturamento na semana', brl(sem.faturamento), `${num(sem.matriculas)} matrícula(s)`)}${k('Faturamento no mês', brl(mes.faturamento), `${num(mes.matriculas)} matrícula(s)`)}${k('Contratado no mês', brl(contratoMes), 'entrada + parcelas')}</section>
    <p class="pl-taxa">${taxas({ ligacoes: t.ligacoes, atendidas: t.atendidas, atencao: t.atencao, matriculas: Array(t.mat) })}</p>
    ${d === today() && faltam.length ? `<p class="pl-falta">⚠️ Ainda não lançaram hoje: <b>${faltam.map(esc).join(', ')}</b></p>` : ''}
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

export function render() {
  const t = today();
  if (!dia) dia = t;
  const m = metas();
  if (escolaConta()) return hero(dia) + escola(dia) + placar(dia, m) + interno(dia, m);
  return hero(dia) + minhaArea(dia, m) + placar(dia, m) + (gestor() ? escola(dia) : '') + interno(dia, m);
}

// ——— ações ———
function produtos() { return store.all('products').filter((p) => p.ativo !== false).sort((a, b) => a.nome.localeCompare(b.nome)); }
function contratoDe(x) { return (Number(x.valorDia) || 0) + (Number(x.parcelas) || 0) * (Number(x.mensalidade) || 0); }

function matriculaDialog(ctx, idx) {
  const r = meu(today());
  const atual = idx != null ? r.matriculas[idx] : null;
  const ps = produtos();
  openDialog({
    title: atual ? 'Ajustar matrícula' : 'Registrar matrícula',
    fields: [
      { name: 'produtoId', label: 'Curso / plano', type: 'select', options: [['', ps.length ? 'Escolha o curso' : 'Curso rápido (sem cadastro)'], ...ps.map((p) => [p.id, p.nome + (p.parcelas ? ` · ${p.parcelas}x` : '')])], value: atual?.produtoId || '', full: true },
      { name: 'valorDia', label: 'Valor pago hoje (R$)', type: 'number', value: atual?.valorDia, hint: 'Entrada, taxa de matrícula ou valor à vista.' },
      { name: 'parcelas', label: 'Parcelas', type: 'number', value: atual?.parcelas },
      { name: 'mensalidade', label: 'Valor da parcela (R$)', type: 'number', value: atual?.mensalidade },
    ],
    html: '<p class="hint">Sem nome nem telefone do aluno: aqui só entra o número. Os planos (ex.: Técnico em Enfermagem, 28 parcelas) são cadastrados em Configurações › Produtos.</p>',
    onOpen: (form) => {
      form.querySelector('[name=produtoId]').addEventListener('change', (e) => {
        const p = store.get('products', e.target.value); if (!p) return;
        const set = (n, v) => { if (v != null && v !== '') form.querySelector(`[name=${n}]`).value = v; };
        set('valorDia', p.taxaMatricula ?? p.valor); set('parcelas', p.parcelas); set('mensalidade', p.mensalidade);
      });
    },
    onSave: (d) => {
      if ([d.valorDia, d.parcelas, d.mensalidade].some((v) => (v ?? 0) < 0)) { toast('Valores não podem ser negativos.', 'bad'); return false; }
      const p = store.get('products', d.produtoId);
      const x = { produtoId: d.produtoId || '', produto: p?.nome || 'Curso rápido', valorDia: d.valorDia || 0, parcelas: d.parcelas || 0, mensalidade: d.mensalidade || 0, em: atual?.em || new Date().toISOString() };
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

function resumoDialog() {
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
      salvar(novo); ultimo = { k, sobe: !!ds.mais };
      if (ds.mais) {
        faisca(b); vibrar(10);
        const passo = passoDe(k, m[k]);
        if (m[k] && v === m[k]) { confete(1); tocar('meta'); vibrar([30, 50, 30]); toast(`Meta de ${k === 'ligacoes' ? 'ligações' : k === 'atendidas' ? 'atendidas' : 'atenção'} batida! 🎯`); }
        else if (m[k] && v < m[k] && v % passo === 0) { tocar('degrau'); confete(0.25); }
        else tocar('tick');
      }
      ctx.refresh(); setTimeout(() => { ultimo = null; }, 700);
      return;
    }
    if (ds.act === 'som') { const on = alternarSom(); toast(on ? 'Som ligado.' : 'Som desligado.'); return ctx.refresh(); }
    if (ds.act === 'meudia') return meuDiaDialog();
    if (ds.posts) { const p = postsDia(today()) || { id: idDe(today(), 'posts'), data: today(), tipo: 'posts', feitos: 0 }; store.put(COLL, { ...p, feitos: Math.max(0, (p.feitos || 0) + Number(ds.posts)) }); return ctx.refresh(); }
    if (ds.editar != null) return matriculaDialog(ctx, Number(ds.editar));
    if (ds.act === 'matricula') return matriculaDialog(ctx);
    if (ds.act === 'resumo') return resumoDialog();
    if (ds.act === 'metas') return metasDialog(ctx);
    if (ds.act === 'metaspessoa') return metasPessoaDialog(ctx);
  });
}
