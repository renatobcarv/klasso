// Tipos de venda (ex.: Cursos rápidos, Cursos técnicos). Nome editável por escola (white-label).
import { store } from './store.js';
export const TIPOS_PADRAO = [{ id: 'rapido', nome: 'Cursos rápidos' }, { id: 'tecnico', nome: 'Cursos técnicos' }, { id: 'outro', nome: 'Outros' }];
export function tipos() { const t = store.settings().tipos; return Array.isArray(t) && t.length ? t : TIPOS_PADRAO; }
export const tiposOpts = () => tipos().map((t) => [t.id, t.nome]);
export const nomeTipo = (id) => tipos().find((t) => t.id === id)?.nome || id;
export const PERIODOS = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']];
