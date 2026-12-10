// Rotina individual: os blocos do dia de cada pessoa (ex.: 15h ligações, 16h post), com exportação para o
// calendário do celular/Google/Outlook (.ics com repetição semanal e lembrete). Fica no registro do jogo da pessoa
// (coleção "jogo", id = usuário), que cada um já pode editar; sem login, em settings.rotina.

import { store } from './store.js';
import { esc, uid } from './util.js';
import { openDialog, toast, ICON } from './ui.js';

export const TIPOS = {
  ligacoes: { nome: 'Ligações', icone: 'fone', link: '#hoje' },
  whatsapp: { nome: 'WhatsApp e follow-up', icone: 'whats', link: '#funil' },
  post: { nome: 'Post / stories', icone: 'calendario', link: '#calendario' },
  pauta: { nome: 'Pauta e criação', icone: 'pauta', link: '#pauta' },
  placar: { nome: 'Lançar no placar', icone: 'placar', link: '#placar' },
  estudo: { nome: 'Estudo do kit', icone: 'livro', link: '#hoje' },
  reuniao: { nome: 'Reunião', icone: 'pessoa', link: '' },
  pausa: { nome: 'Pausa', icone: 'lua', link: '' },
  outro: { nome: 'Outro', icone: 'check', link: '' },
};
const DIAS = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const UTEIS = [1, 2, 3, 4, 5];
const b = (inicio, fim, tipo, titulo, dias = UTEIS) => ({ id: uid('rb_'), inicio, fim, tipo, titulo, dias });

/** Modelos por perfil. O de vendas segue o exemplo do usuário: 15h ligações, 16h post. */
export const MODELOS_ROTINA = {
  sales: { nome: 'Vendas', blocos: () => [b('14:00', '15:00', 'whatsapp', 'Responder leads novos e follow-up'), b('15:00', '16:00', 'ligacoes', 'Ligações: leads do dia'), b('16:00', '16:30', 'post', 'Post / stories do dia'), b('16:30', '17:30', 'ligacoes', 'Ligações: retornos e reagendados'), b('17:30', '18:00', 'placar', 'Lançar ligações e matrículas no placar')] },
  social: { nome: 'Social', blocos: () => [b('09:00', '10:00', 'pauta', 'Pauta do dia e roteiro'), b('10:00', '12:00', 'pauta', 'Gravar e produzir'), b('14:00', '15:30', 'pauta', 'Editar'), b('16:00', '16:30', 'post', 'Publicar post / stories'), b('17:30', '18:00', 'placar', 'Lançar posts no placar')] },
  support: { nome: 'Atendimento', blocos: () => [b('08:00', '12:00', 'whatsapp', 'Atendimento WhatsApp'), b('14:00', '15:00', 'whatsapp', 'Follow-up de quem não respondeu'), b('15:00', '16:00', 'ligacoes', 'Ligações de retorno'), b('17:30', '18:00', 'placar', 'Lançar no placar')] },
};
const modeloDoPapel = (role) => MODELOS_ROTINA[role] || MODELOS_ROTINA.sales;

const eu = () => store.eu;
/** Blocos da pessoa logada, em ordem de horário. */
export function minhaRotina() {
  const r = eu()?.id ? store.get('jogo', eu().id)?.rotina : store.settings().rotina;
  return Array.isArray(r) ? [...r].sort((x, y) => x.inicio.localeCompare(y.inicio)) : null;
}
function salvar(blocos) {
  if (eu()?.id) store.put('jogo', { ...(store.get('jogo', eu().id) || {}), id: eu().id, rotina: blocos });
  else store.put('settings', { ...store.settings(), id: 'main', rotina: blocos });
}

const min = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
const hora = (hhmm) => { const [h, m] = String(hhmm).split(':'); return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`; };

/** Bloco de agora e o próximo (para o topo do Kit e do perfil). */
export function agora(d = new Date()) {
  const bs = (minhaRotina() || []).filter((x) => x.dias?.includes(d.getDay()));
  const m = d.getHours() * 60 + d.getMinutes();
  return { atual: bs.find((x) => min(x.inicio) <= m && m < min(x.fim)) || null, proximo: bs.find((x) => min(x.inicio) > m) || null };
}

/** Uma linha para o topo do Kit: "Agora: Ligações até 16h · depois: Post às 16h". */
export function linhaAgora() {
  const { atual, proximo } = agora();
  if (!atual && !proximo) return '';
  return `<p class="rt-agora">${atual ? `<b>Agora:</b> ${esc(atual.titulo)} até ${hora(atual.fim)}` : ''}${atual && proximo ? ' · ' : ''}${proximo ? `<span>Depois: ${esc(proximo.titulo)} às ${hora(proximo.inicio)}</span>` : ''}</p>`;
}

/** Card "Minha rotina": linha do tempo do dia, com o bloco de agora aceso. */
export function rotinaCard(role) {
  const rot = minhaRotina();
  const hoje = new Date().getDay();
  const { atual } = agora();
  if (!rot?.length) return `<section class="card rot-card rot-vazio">
    <div><p class="hj-k">Minha rotina</p><h2>Monte o seu dia em blocos</h2>
    <p class="muted">Ex.: 15h ligações, 16h post. Depois coloque no calendário do celular e receba o lembrete na hora de cada bloco.</p></div>
    <div class="row-actions"><button class="btn primary" data-rot="modelo" data-modelo="${esc(role && MODELOS_ROTINA[role] ? role : 'sales')}">Usar o modelo de ${esc(modeloDoPapel(role).nome)}</button><button class="btn" data-rot="editar">Montar do zero</button></div></section>`;
  return `<section class="card rot-card">
    <header class="card-head"><div><p class="hj-k">Minha rotina</p><h2>Seu dia em blocos</h2>${linhaAgora()}</div>
      <div class="row-actions"><button class="btn sm primary" data-rot="ics">${ICON.calendario || ''} Colocar no meu calendário</button><button class="btn sm" data-rot="editar">Editar</button></div></header>
    <ol class="rot-linha">${rot.map((x) => { const t = TIPOS[x.tipo] || TIPOS.outro; const hojeTem = x.dias?.includes(hoje); return `<li class="rot-b rot-${esc(x.tipo)}${x === atual ? ' agora' : ''}${hojeTem ? '' : ' fora'}">
      <time>${hora(x.inicio)}<small>até ${hora(x.fim)}</small></time>
      <span class="rot-ic">${ICON[t.icone] || ICON.check}</span>
      <div><b>${esc(x.titulo || t.nome)}</b><small>${esc(t.nome)} · ${x.dias?.length === 5 && UTEIS.every((d) => x.dias.includes(d)) ? 'seg a sex' : DIAS.filter(([d]) => x.dias?.includes(d)).map(([, n]) => n.toLowerCase()).join(', ')}</small></div>
      ${x === atual ? '<em>agora</em>' : t.link ? `<a class="rot-ir" href="${t.link}" aria-label="Abrir ${esc(t.nome)}">${ICON.arrow}</a>` : ''}
    </li>`; }).join('')}</ol>
  </section>`;
}

/** Editor dos blocos. */
export function rotinaDialog(onSaved, inicial) {
  let blocos = (inicial || minhaRotina() || []).map((x) => ({ ...x, dias: [...(x.dias || UTEIS)] }));
  const linha = (x, i) => `<li class="rte-row" data-i="${i}">
    <div class="rte-top">
      <input type="time" data-k="inicio" value="${esc(x.inicio)}" aria-label="Início do bloco ${i + 1}" required>
      <input type="time" data-k="fim" value="${esc(x.fim)}" aria-label="Fim do bloco ${i + 1}" required>
      <select data-k="tipo" aria-label="Tipo do bloco ${i + 1}">${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}"${k === x.tipo ? ' selected' : ''}>${t.nome}</option>`).join('')}</select>
      <button type="button" class="icon-btn sm" data-rte-rm aria-label="Remover bloco">×</button>
    </div>
    <input data-k="titulo" value="${esc(x.titulo || '')}" placeholder="O que fazer (ex.: Ligações: leads do dia)" aria-label="Título do bloco ${i + 1}">
    <div class="rte-dias" role="group" aria-label="Dias do bloco ${i + 1}">${DIAS.map(([d, n]) => `<label><input type="checkbox" data-dia="${d}"${x.dias.includes(d) ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div>
  </li>`;
  openDialog({
    title: 'Minha rotina', wide: true, saveLabel: 'Salvar rotina',
    html: `<p class="hint">Um bloco por atividade. No celular, o lembrete toca 5 minutos antes de cada bloco.</p>
      <ol class="rte-list" id="rte-list"></ol>
      <div class="row-actions"><button type="button" class="btn sm" data-rte-add>+ Bloco</button><span class="grow"></span>${Object.entries(MODELOS_ROTINA).map(([k, m]) => `<button type="button" class="btn sm ghost" data-rte-modelo="${k}">Modelo ${esc(m.nome)}</button>`).join('')}</div>`,
    onOpen: (f, d) => {
      const lista = f.querySelector('#rte-list');
      const ler = () => { blocos = [...lista.querySelectorAll('.rte-row')].map((li, i) => ({ id: blocos[i]?.id || uid('rb_'), ...Object.fromEntries(['inicio', 'fim', 'tipo', 'titulo'].map((k) => [k, li.querySelector(`[data-k="${k}"]`).value.trim()])), dias: [...li.querySelectorAll('[data-dia]:checked')].map((c) => Number(c.dataset.dia)) })); };
      const pintar = () => { lista.innerHTML = blocos.map(linha).join('') || '<li class="muted">Nenhum bloco. Use um modelo ou adicione.</li>'; };
      pintar();
      f.addEventListener('click', (e) => {
        const bt = e.target.closest('button'); if (!bt) return;
        if (bt.hasAttribute('data-rte-add')) { ler(); const ult = blocos[blocos.length - 1]; blocos.push(b(ult?.fim || '15:00', ult ? ult.fim.replace(/^(\d+)/, (h) => String(Math.min(23, +h + 1)).padStart(2, '0')) : '16:00', 'outro', '')); pintar(); }
        else if (bt.hasAttribute('data-rte-rm')) { ler(); blocos.splice(Number(bt.closest('.rte-row').dataset.i), 1); pintar(); }
        else if (bt.dataset.rteModelo) { blocos = MODELOS_ROTINA[bt.dataset.rteModelo].blocos(); pintar(); toast('Modelo aplicado. Ajuste os horários e salve.'); }
      });
      d._lerRotina = ler;
    },
    onSave: (_, form) => {
      form.closest('dialog')?._lerRotina?.();
      const ruim = blocos.find((x) => !x.inicio || !x.fim || min(x.fim) <= min(x.inicio) || !x.dias.length);
      if (ruim) { toast('Confira os blocos: o fim precisa ser depois do início e cada bloco precisa de pelo menos um dia.', 'warn'); return false; }
      salvar(blocos.map((x) => ({ ...x, titulo: x.titulo || TIPOS[x.tipo]?.nome || 'Bloco' })));
      toast('Rotina salva.'); onSaved?.();
    },
  });
}
export const usarModelo = (role) => { salvar(modeloDoPapel(role).blocos()); toast('Rotina criada. Ajuste em Editar.'); };

// ---------- Exportar para o calendário (.ics) ----------
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const icsTxt = (t) => String(t || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
const dobra = (l) => { const out = []; while (l.length > 74) { out.push(l.slice(0, 74)); l = ' ' + l.slice(74); } out.push(l); return out.join('\r\n'); };

/** Gera o .ics: um evento semanal por bloco (fuso de Brasília), com lembrete 5 min antes. */
export function rotinaICS(blocos, nome = '') {
  const hoje = new Date(); const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = blocos.map((x) => {
    // Primeiro dia (a partir de hoje) em que o bloco acontece.
    const d = new Date(hoje); for (let i = 0; i < 7 && !x.dias.includes(d.getDay()); i++) d.setDate(d.getDate() + 1);
    const hm = (s) => s.replace(':', '') + '00';
    const t = TIPOS[x.tipo] || TIPOS.outro;
    return ['BEGIN:VEVENT', `UID:${x.id}@klasso`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Sao_Paulo:${ymd(d)}T${hm(x.inicio)}`, `DTEND;TZID=America/Sao_Paulo:${ymd(d)}T${hm(x.fim)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${x.dias.map((n) => BYDAY[n]).join(',')}`,
      `SUMMARY:${icsTxt(x.titulo || t.nome)}`, `DESCRIPTION:${icsTxt(`${t.nome} · rotina no Klasso${t.link ? '\nAbrir: ' + location.origin + '/' + t.link : ''}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTxt(x.titulo || t.nome)}`, 'TRIGGER:-PT5M', 'END:VALARM', 'END:VEVENT'].map(dobra).join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Klasso//Rotina//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsTxt('Rotina' + (nome ? ' · ' + nome : '') + ' (Klasso)')}`, 'X-WR-TIMEZONE:America/Sao_Paulo',
    'BEGIN:VTIMEZONE', 'TZID:America/Sao_Paulo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE',
    ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
export function baixarICS(nome) {
  const rot = minhaRotina(); if (!rot?.length) return toast('Monte sua rotina primeiro.', 'warn');
  const url = URL.createObjectURL(new Blob([rotinaICS(rot, nome)], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'minha-rotina-klasso.ics' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Arquivo baixado. Abra no celular para adicionar ao calendário.');
}
