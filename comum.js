/* Tô Subindo — versão e conversa com a planilha */
'use strict';
// Cole aqui a URL do app da web do Apps Script (termina em /exec). Vazio = o site funciona com os textos do index.html.
const API_URL = '';
const VERSAO_SITE = '0001';
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function api(d) {
  if (!API_URL) return { ok: false, erro: 'O site ainda não está ligado à planilha.' };
  try { return await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(d) })).json(); } catch (e) { return { ok: false, erro: 'Sem conexão. Tente de novo.' }; }
}
function versao(p) { $('#versao').textContent = `Si v${VERSAO_SITE.slice(-3)} - Pla v${String(p || '001').slice(-3)}`; }
versao();
