// Efeitos e regras de motivação do Placar: confete, som, sequência de dias, selos e comparação com ontem.
// Ideias da pesquisa: metas em degraus (pequenas vitórias), reta final (goal-gradient), progresso inicial
// (endowed progress) e comparação consigo mesmo para não desanimar quem está embaixo no ranking.

import { store } from '../store.js';
import { addDays, toDate } from '../util.js';

const COLL = 'placar';
const SOM_KEY = 'flowclass.placar.som';
const calmo = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function somLigado() { try { return localStorage.getItem(SOM_KEY) !== '0'; } catch { return true; } }
export function alternarSom() { try { localStorage.setItem(SOM_KEY, somLigado() ? '0' : '1'); } catch { /* opcional */ } return somLigado(); }

let ac = null;
export function tocar(tipo = 'tick') {
  if (!somLigado()) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const notas = { tick: [880], degrau: [660, 990], meta: [523, 659, 784, 1047], matricula: [523, 659, 784, 1047, 1319] }[tipo] || [880];
    notas.forEach((f, i) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      const t = ac.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(tipo === 'tick' ? 0.05 : 0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch { /* sem áudio */ }
}

export function vibrar(p = 12) { try { navigator.vibrate?.(p); } catch { /* sem suporte */ } }

// Confete leve em canvas (sem biblioteca). Usa as cores do tema.
export function confete(forca = 1) {
  if (calmo()) return;
  const cs = getComputedStyle(document.documentElement);
  const cores = [cs.getPropertyValue('--primary').trim() || '#C6FF00', cs.getPropertyValue('--royal').trim() || '#8B00FF', '#ffffff'];
  const c = document.createElement('canvas'); c.className = 'pl-confete';
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  document.body.appendChild(c);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const n = Math.round(90 * forca);
  const ps = Array.from({ length: n }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.45,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 6, r: Math.random() * 6 + 4,
    rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, cor: cores[Math.floor(Math.random() * cores.length)],
  }));
  const t0 = performance.now();
  (function quadro(t) {
    const dt = t - t0; x.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach((p) => { p.vy += 0.42; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot); x.globalAlpha = Math.max(0, 1 - dt / 2200); x.fillStyle = p.cor; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (dt < 2200) requestAnimationFrame(quadro); else c.remove();
  })(t0);
}

export function faisca(el) {
  if (!el || calmo()) return;
  const s = document.createElement('span'); s.className = 'pl-faisca';
  const r = el.getBoundingClientRect(); s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
  document.body.appendChild(s); setTimeout(() => s.remove(), 600);
}

// ——— dados por pessoa ———
const reg = (d, pid) => store.get(COLL, d + '_' + pid);
const domingo = (d) => toDate(d).getDay() === 0;

/** Dias seguidos batendo a meta de ligações (domingo não conta). 1 falta por semana é perdoada (proteção). */
export function sequencia(pid, metaLig, hoje) {
  if (!metaLig) return { dias: 0, protegido: false };
  let dias = 0; let d = hoje; let usouProtecao = null; let protegido = false;
  const hojeOk = (reg(hoje, pid)?.ligacoes || 0) >= metaLig;
  if (!hojeOk) d = addDays(hoje, -1); // hoje ainda está em andamento
  for (let i = 0; i < 120; i++, d = addDays(d, -1)) {
    if (domingo(d)) continue;
    const ok = (reg(d, pid)?.ligacoes || 0) >= metaLig;
    if (ok) { dias++; continue; }
    const semana = d.slice(0, 4) + '-' + Math.floor((toDate(d) - toDate(d.slice(0, 4) + '-01-01')) / 6048e5);
    if (dias > 0 && usouProtecao !== semana) { usouProtecao = semana; protegido = true; continue; }
    break;
  }
  return { dias, protegido };
}

/** Comparação com o último dia útil anterior. */
export function ontem(pid, hoje) {
  let d = addDays(hoje, -1);
  for (let i = 0; i < 7 && (domingo(d) || !reg(d, pid)); i++) d = addDays(d, -1);
  const r = reg(d, pid);
  return r ? { ligacoes: r.ligacoes || 0, atencao: r.atencao || 0, matriculas: (r.matriculas || []).length, data: d } : null;
}

export const SELOS = {
  primeira: { nome: 'Primeira ligação', icone: '📞', img: 'assets/selos/selo-primeira.png', faz: 'Abriu o dia do time' },
  rajada: { nome: 'Rajada', icone: '⚡', img: 'assets/selos/selo-rajada.png', faz: '10 ligações em 1 hora' },
  virada: { nome: 'Virada', icone: '🚀', img: 'assets/selos/selo-virada.png', faz: 'Bateu a meta depois das 16h' },
  fechador: { nome: 'Fechador', icone: '🎓', img: 'assets/selos/selo-fechador.png', faz: 'Matriculou hoje' },
  meta: { nome: 'Meta batida', icone: '🎯', img: 'assets/selos/selo-meta.png', faz: 'Bateu a meta de ligações' },
};

/** Selos conquistados por uma pessoa num dia. */
export function selosDe(r, todos, metaLig) {
  if (!r) return [];
  const out = [];
  const primeiros = todos.filter((x) => x.primeiraEm).sort((a, b) => a.primeiraEm.localeCompare(b.primeiraEm));
  if (primeiros[0] && primeiros[0].pessoaId === r.pessoaId) out.push('primeira');
  const ts = (r.ligTs || []).map((t) => +new Date(t)).sort((a, b) => a - b);
  for (let i = 9; i < ts.length; i++) if (ts[i] - ts[i - 9] <= 36e5) { out.push('rajada'); break; }
  if (metaLig && (r.ligacoes || 0) >= metaLig) out.push('meta');
  if (r.bateuEm && new Date(r.bateuEm).getHours() >= 16) out.push('virada');
  if ((r.matriculas || []).length) out.push('fechador');
  return out;
}

// Imagem com reserva: se o arquivo ainda não existe em assets/, mostra o emoji.
export const imgOu = (src, emoji, cls = 'ast') =>
  `<img class="${cls}" src="${src}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${emoji}'))">`;
export const MEDALHA = (i) => imgOu(`assets/medalhas/medalha-${i + 1}.png`, ['🥇', '🥈', '🥉'][i], 'ast med');
export const CHAMA = () => imgOu('assets/icones/chama.png', '🔥', 'ast chama');
