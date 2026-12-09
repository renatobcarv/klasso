// Identidade Klasso: logotipo, nome do produto e versão dos termos.

// Logotipo Klasso (recortado da arte oficial, fundo transparente).
export const LOGO_MARK = '<img class="logo-full" src="assets/klasso-logo.png" alt="Klasso" width="130" height="27">';
export const LOGO_SYMBOL = '<img class="logo-mark" src="assets/klasso-mark.png" alt="" width="28" height="28">';

export const PRODUCT = 'Klasso';

// Mude a versão quando o texto dos termos ou da política mudar. Ela fica gravada no aceite de cada pessoa.
export const TERMS_VERSION = '2026-10-26';

// Tema único: Noir. Remove preferências antigas de tema salvas no navegador.
export function applyTheme() {
  document.documentElement.removeAttribute('data-skin');
  applyPaleta();
  try { localStorage.removeItem('liceu.theme'); } catch (e) { /* opcional */ }
}

// ---------- White-label: marca de cada empresa (orgs.branding) aplicada no app inteiro ----------
// Campos: nome, logo, simbolo, favicon, primaria, secundaria, destaque, rodape. Tudo opcional: o que faltar fica Klasso.
let atual = {};
const COR = /^#[0-9a-f]{6}$/i;
const URL_OK = (u) => /^https:\/\/[^\s"'<>]+$/i.test(String(u || ''));
export const productName = () => atual.nome || PRODUCT;
export const brandFooter = () => atual.rodape || '';
export function applyBranding(b = {}) {
  atual = b || {};
  const r = document.documentElement.style;
  const set = (k, v) => (COR.test(v || '') ? r.setProperty(k, v) : r.removeProperty(k));
  set('--primary', atual.primaria); set('--c-lime', atual.primaria); set('--gold', atual.primaria);
  set('--c-emerald', atual.secundaria); set('--c-orange', atual.destaque);
  if (COR.test(atual.primaria || '')) {
    r.setProperty('--lime-card', `linear-gradient(140deg, ${atual.primaria}, ${COR.test(atual.secundaria || '') ? atual.secundaria : atual.primaria})`);
    r.setProperty('--glow', `0 0 0 1px ${atual.primaria}40, 0 10px 40px -12px ${atual.primaria}8c`);
  } else { r.removeProperty('--lime-card'); r.removeProperty('--glow'); }
  document.querySelectorAll('img.logo-full').forEach((img) => { if (URL_OK(atual.logo)) { img.src = atual.logo; img.alt = productName(); img.removeAttribute('width'); img.removeAttribute('height'); } });
  document.querySelectorAll('img.logo-mark').forEach((img) => { if (URL_OK(atual.simbolo)) img.src = atual.simbolo; });
  if (URL_OK(atual.favicon)) { const l = document.querySelector('link[rel~="icon"]'); if (l) l.href = atual.favicon; }
}

// ---------- Paleta (Toxic Luxury padrão, Acid Royal alternativa) ----------
export const PALETAS = {
  acid: { nome: 'Klasso', cores: ['#000000', '#FFFFFF', '#5521F1', '#171717'] },
};
const PK = 'flowclass.paleta';
export const paletaAtual = () => 'acid'; // uma paleta só: Klasso
export function applyPaleta(id = paletaAtual()) {
  document.documentElement.dataset.paleta = PALETAS[id] ? id : 'acid';
  try { localStorage.setItem(PK, document.documentElement.dataset.paleta); } catch (e) { /* opcional */ }
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = '#060706';
}

// ---------- Cores do app (Configurações › Escola › Cores). Padrão (dez/2026): branco #FFFFFF, violeta #5521F1, grafite #171717 ----------
export const CORES_PADRAO = { acao: '#FFFFFF', destaque: '#5521F1' };
const rgbDe = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mistura = (h, alvo, t) => '#' + rgbDe(h).map((c, i) => Math.round(c + (alvo[i] - c) * t).toString(16).padStart(2, '0')).join('');
export function aplicarCores(c = {}) {
  const r = document.documentElement.style;
  const acao = COR.test(c.acao || '') ? c.acao : null;
  const dest = COR.test(c.destaque || '') ? c.destaque : null;
  const A = ['--primary', '--accent-hex', '--c-lime', '--delta-positive', '--primary-strong', '--primary-stronger', '--brand-deep', '--lime-rgb'];
  const D = ['--royal', '--royal-rgb', '--royal-text'];
  if (acao) {
    const [x, y, z] = rgbDe(acao); const claro = (x * 299 + y * 587 + z * 114) / 1000 > 150;
    r.setProperty('--primary', acao); r.setProperty('--accent-hex', acao); r.setProperty('--c-lime', acao); r.setProperty('--delta-positive', acao);
    r.setProperty('--primary-strong', mistura(acao, [0, 0, 0], 0.12)); r.setProperty('--primary-stronger', mistura(acao, [255, 255, 255], 0.4));
    r.setProperty('--brand-deep', mistura(acao, [255, 255, 255], 0.4)); r.setProperty('--lime-rgb', `${x} ${y} ${z}`);
    r.setProperty('--primary-foreground', claro ? '#050506' : '#ffffff');
  } else { A.forEach((k) => r.removeProperty(k)); r.removeProperty('--primary-foreground'); }
  if (dest) {
    const [x, y, z] = rgbDe(dest);
    r.setProperty('--royal', dest); r.setProperty('--royal-rgb', `${x} ${y} ${z}`); r.setProperty('--royal-text', mistura(dest, [255, 255, 255], 0.42));
  } else D.forEach((k) => r.removeProperty(k));
}
