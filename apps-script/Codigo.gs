/**
 * Estuda e Vai — Apps Script da planilha
 * Menu EXECUTAR: só a função "executar" (as outras terminam com _).
 * doGet e doPost precisam ter esse nome para o app da web funcionar.
 * As senhas são digitadas direto na aba KEY. Nunca escreva senha neste código: o repositório é público.
 */
const VERSAO_PLANILHA = '0002';
const PRIMEIRA_USER = 21; // logins USER ficam abaixo da linha 20
const PERFIS = ['SUPREME', 'ADMIN', 'USER'];
const ABAS = {
  LOG: ['Data/hora', 'Versão', 'Tipo', 'Descrição'],
  MANUAL: ['Item', 'Descrição'],
  NOMES: ['Nome', 'Domínio', 'Situação', 'Consulta'],
  KEY: ['Usuário', 'Senha', 'Perfil', 'Celular', 'Criado em', 'Último acesso'],
  SITES: ['ID', 'Nome', 'Frase', 'Link', 'No ar'],
  AVISO: ['Aviso no topo do site'],
};

/** Única função do menu EXECUTAR: cria o que faltar e arruma o visual. */
function executar() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(ABAS).forEach((nome) => {
    const sh = aba_(ss, nome);
    if (nome === 'KEY' && sh.getLastRow() < 2) sh.getRange(2, 1, 2, 5).setValues([['TÉCNICA', '', 'SUPREME', '', agora_()], ['shino', '', 'ADMIN', '', agora_()]]);
    if (nome === 'KEY') {
      sh.getRange(2, 1, sh.getMaxRows() - 1, 6).setNumberFormat('@');
      const t = LockService.getScriptLock(); t.waitLock(20000); try { fechaTodas_(sh, 2); } finally { t.releaseLock(); }
    }
    estilo_(sh.getRange(1, 1, Math.max(2, sh.getLastRow()), ABAS[nome].length), false);
    estilo_(sh.getRange(1, 1, 1, ABAS[nome].length), true);
  });
}

function aba_(ss, nome) {
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.getRange(1, 1, 1, ABAS[nome].length).setValues([ABAS[nome]]); sh.setFrozenRows(1); }
  return sh;
}
function estilo_(rg, cab) {
  rg.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID)
    .setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true).setFontSize(cab ? 13 : 10)
    .setFontWeight(cab ? 'bold' : 'normal').setBackground(cab ? '#1c3f94' : '#ffffff').setFontColor(cab ? '#ffffff' : '#000000');
}
function agora_() { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm'); }
function resposta_(o) { o.versaoPlanilha = VERSAO_PLANILHA; return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/** Texto seguro: corta o tamanho e não deixa virar fórmula. */
function texto_(v, max) { const t = String(v == null ? '' : v).trim().slice(0, max); return /^[=+\-@]/.test(t) ? "'" + t : t; }
function limpo_(t) { return String(t || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function log_(ss, tipo, desc) {
  const sh = aba_(ss, 'LOG'), v = sh.getLastRow() > 1 ? sh.getRange(2, 2).getDisplayValue() : '';
  sh.insertRowBefore(2);
  const rg = sh.getRange(2, 1, 1, 4); estilo_(rg, false); rg.setNumberFormat('@').setValues([[agora_(), v, tipo, desc]]);
}
function linhas_(sh, cols) { const n = sh.getLastRow() - 1; return n > 0 ? sh.getRange(2, 1, n, cols).getDisplayValues() : []; }
function sites_(ss) { return linhas_(aba_(ss, 'SITES'), 5).filter((r) => r[0]).map((r) => ({ id: r[0], nome: r[1], frase: r[2], link: r[3], noar: limpo_(r[4]) === 'nao' ? 'NÃO' : 'SIM' })); }
function aviso_(ss) { return aba_(ss, 'AVISO').getRange(2, 1).getDisplayValue(); }

/** Público: só os 4 sites, o aviso e a versão. */
function doGet() {
  const c = CacheService.getScriptCache(); let j = c.get('publico');
  if (!j) { const ss = SpreadsheetApp.getActive(); j = JSON.stringify({ ok: true, sites: sites_(ss), aviso: aviso_(ss) }); c.put('publico', j, 60); }
  return resposta_(JSON.parse(j));
}
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return resposta_({ ok: false, erro: 'Pedido inválido.' }); }
  const f = d && d.acao === 'login' ? login_ : d && d.acao === 'painel' ? painel_ : null;
  if (!f) return resposta_({ ok: false, erro: 'Pedido inválido.' });
  const trava = LockService.getScriptLock();
  try { trava.waitLock(20000); } catch (err) { return resposta_({ ok: false, erro: 'Muita gente agora. Tente de novo.' }); }
  try { return resposta_(f(SpreadsheetApp.getActive(), d)); } catch (err) { console.error(err); return resposta_({ ok: false, erro: 'Não deu certo. Tente de novo.' }); } finally { trava.releaseLock(); }
}

/** Login (aba KEY). 5 erros seguidos travam o usuário por 15 minutos. */
function login_(ss, d) {
  const sh = aba_(ss, 'KEY'), u = limpo_(d.usuario), c = CacheService.getScriptCache(), k = 'erro_' + u.slice(0, 40);
  if (Number(c.get(k) || 0) >= 5) return { ok: false, erro: 'Muitos erros. Espere 15 minutos.' };
  fechaTodas_(sh, 2);
  const L = linhas_(sh, 3), i = L.findIndex((r) => r[0] && limpo_(r[0]) === u);
  if (i < 0 || !senhaCerta_(L[i][1], d.senha) || PERFIS.indexOf(L[i][2]) < 0) { c.put(k, String(Number(c.get(k) || 0) + 1), 900); return { ok: false, erro: 'Usuário ou senha errados.' }; }
  c.remove(k);
  const token = Utilities.getUuid() + Utilities.getUuid();
  c.put('t_' + token, JSON.stringify({ usuario: L[i][0], em: Date.now() }), 21600);
  sh.getRange(i + 2, 6).setNumberFormat('@').setValue(agora_());
  return { ok: true, token, usuario: L[i][0], perfil: L[i][2] };
}
/** Confere a sessão e relê o perfil na KEY a cada pedido. */
function sessao_(ss, token) {
  const c = CacheService.getScriptCache(), v = c.get('t_' + String(token || '').slice(0, 80));
  if (!v) return null;
  const s = JSON.parse(v);
  if (Number(c.get('troca_' + limpo_(s.usuario)) || 0) > s.em) return null; // a senha mudou depois desta entrada
  const r = linhas_(aba_(ss, 'KEY'), 3).find((l) => l[0] === s.usuario);
  return r && PERFIS.indexOf(r[2]) >= 0 ? { usuario: r[0], perfil: r[2] } : null;
}
function senhaRuim_(n) {
  if (n.length < 8 || n.length > 50) return 'A senha precisa ter de 8 a 50 caracteres.';
  if (n !== n.trim() || /^[=+\-@']/.test(n)) return "A senha não pode começar com = + - @ ' nem ter espaço no começo ou no fim.";
  return '';
}
function painel_(ss, d) {
  const s = sessao_(ss, d.token), x = d.dados || {}, c = CacheService.getScriptCache();
  if (!s) return { ok: false, sair: true, erro: 'Entre de novo.' };
  const sup = s.perfil === 'SUPREME', adm = sup || s.perfil === 'ADMIN';
  if (d.op === 'sair') { c.remove('t_' + d.token); return { ok: true }; }
  if (d.op === 'senha') return trocaSenha_(ss, d.token, x, s);
  if (d.op === 'lista') {
    const o = { ok: true, perfil: s.perfil };
    if (adm) o.usuarios = linhas_(aba_(ss, 'KEY'), 4).filter((r) => r[0] && podeMexer_(s, r[2])).map((r) => ({ usuario: r[0], perfil: r[2], celular: r[3] }));
    if (sup) { o.sites = sites_(ss); o.aviso = aviso_(ss); }
    return o;
  }
  if (d.op === 'usuario' && adm) return usuario_(ss, x, s);
  if (d.op === 'site' && sup) {
    const sh = aba_(ss, 'SITES'), i = linhas_(sh, 1).findIndex((r) => r[0] === x.id);
    if (i < 0) return { ok: false, erro: 'Site não encontrado.' };
    if (!/^https:\/\/[^\s"'<>]+$/.test(x.link || '') || !String(x.nome || '').trim() || !String(x.frase || '').trim()) return { ok: false, erro: 'Preencha nome, frase e um link com https://' };
    sh.getRange(i + 2, 2, 1, 4).setNumberFormat('@').setValues([[texto_(x.nome, 40), texto_(x.frase, 120), texto_(x.link, 300), x.noar === 'NÃO' ? 'NÃO' : 'SIM']]);
    c.remove('publico'); log_(ss, 'Site', 'Dados de um site alterados pelo painel'); return { ok: true };
  }
  if (d.op === 'aviso' && sup) { aba_(ss, 'AVISO').getRange(2, 1).setNumberFormat('@').setValue(texto_(x.aviso, 200)); c.remove('publico'); log_(ss, 'Site', 'Aviso do topo alterado pelo painel'); return { ok: true }; }
  return { ok: false, erro: 'Seu perfil não permite isso.' };
}
/** SUPREME mexe em ADMIN, USER e OFF. ADMIN só em USER e OFF. Ninguém mexe em SUPREME pelo site. */
function podeMexer_(s, perfil) { return (s.perfil === 'SUPREME' ? ['ADMIN', 'USER', 'OFF'] : ['USER', 'OFF']).indexOf(perfil) >= 0; }
function usuario_(ss, x, s) {
  const sh = aba_(ss, 'KEY'), L = linhas_(sh, 3), nome = String(x.usuario || '').trim(), senha = String(x.senha || ''), i = L.findIndex((r) => r[0] && limpo_(r[0]) === limpo_(nome));
  if (!podeMexer_(s, x.perfil)) return { ok: false, erro: 'Seu perfil não permite isso.' };
  if (senha || x.novo) { const e = senhaRuim_(senha); if (e) return { ok: false, erro: e }; }
  if (x.novo) {
    if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,39}$/u.test(nome)) return { ok: false, erro: 'Usuário: de 2 a 40 letras ou números.' };
    if (i >= 0) return { ok: false, erro: 'Esse usuário já existe.' };
    const lin = Math.max(PRIMEIRA_USER, sh.getLastRow() + 1);
    if (lin > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 20);
    const rg = sh.getRange(lin, 1, 1, 6); estilo_(rg, false);
    rg.setNumberFormat('@').setValues([[nome, fecha_(senha), x.perfil, texto_(x.celular, 20), agora_(), '']]);
    log_(ss, 'Planilha', 'Usuário novo criado pelo painel'); return { ok: true };
  }
  if (i < 0 || !podeMexer_(s, L[i][2])) return { ok: false, erro: 'Usuário não encontrado.' };
  sh.getRange(i + 2, 3, 1, 2).setNumberFormat('@').setValues([[x.perfil, texto_(x.celular, 20)]]);
  if (senha) { sh.getRange(i + 2, 2).setNumberFormat('@').setValue(fecha_(senha)); CacheService.getScriptCache().put('troca_' + limpo_(L[i][0]), String(Date.now()), 21600); }
  log_(ss, 'Planilha', 'Usuário alterado pelo painel'); return { ok: true };
}
/** O próprio usuário troca a senha: confere a atual, grava na KEY e derruba as outras entradas dele. */
function trocaSenha_(ss, token, x, s) {
  const c = CacheService.getScriptCache(), k = 'erroSenha_' + limpo_(s.usuario), sh = aba_(ss, 'KEY');
  if (Number(c.get(k) || 0) >= 5) return { ok: false, erro: 'Muitos erros. Espere 15 minutos.' };
  const L = linhas_(sh, 2), i = L.findIndex((r) => r[0] === s.usuario), nova = String(x.nova || '');
  if (i < 0 || !senhaCerta_(L[i][1], x.atual)) { c.put(k, String(Number(c.get(k) || 0) + 1), 900); return { ok: false, erro: 'A senha atual está errada.' }; }
  const e = senhaRuim_(nova); if (e) return { ok: false, erro: e };
  c.remove(k);
  sh.getRange(i + 2, 2).setNumberFormat('@').setValue(fecha_(nova));
  const agora = Date.now();
  c.put('troca_' + limpo_(s.usuario), String(agora), 21600);
  c.put('t_' + token, JSON.stringify({ usuario: s.usuario, em: agora }), 21600); // quem trocou continua dentro
  log_(ss, 'Planilha', 'Senha trocada pelo próprio usuário'); return { ok: true };
}

// ================= SENHAS EMBARALHADAS =================
/* Na planilha a senha fica assim: ##sal.código##. Ninguém consegue ler, nem quem abre a planilha.
   Digitou uma senha nova na KEY? Ela é embaralhada no próximo login de qualquer pessoa ou ao rodar o menu Executar.
   A propriedade SEGREDO_SENHA (Configurações do projeto) faz parte do código: se for apagada, todas as senhas param de valer. */
function segredoSenha_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SEGREDO_SENHA');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SEGREDO_SENHA', s); }
  return s;
}
function fechada_(v) { return /^##[0-9a-f]{12}\.[\w-]{43}(\.[\w-]{43})?##$/.test(String(v)); }
function base64_(b) { return Utilities.base64EncodeWebSafe(b).replace(/=+$/, ''); }
function codigoSenha_(sal, senha) { return base64_(Utilities.computeHmacSha256Signature(sal + '|' + senha, segredoSenha_(), Utilities.Charset.UTF_8)); }
function fecha_(senha) {
  const sal = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
  return '##' + sal + '.' + codigoSenha_(sal, String(senha)) + '##';
}
/** Compara a senha digitada com a da planilha (embaralhada ou recém-digitada na KEY). */
function senhaCerta_(guardada, digitada) {
  guardada = String(guardada || ''); digitada = String(digitada || '');
  if (!guardada || !digitada) return false;
  if (!fechada_(guardada)) return guardada === digitada;
  const p = guardada.slice(2, -2).split('.');
  return codigoSenha_(p[0], digitada) === p[1];
}
/** Embaralha as senhas que ainda estão legíveis na coluna. Chame sempre com a trava ligada. */
function fechaTodas_(sh, col) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const rg = sh.getRange(2, col, n, 1), v = rg.getValues();
  let k = 0;
  v.forEach(function (l) { const s = String(l[0]).trim(); if (s && !fechada_(s)) { l[0] = fecha_(s); k++; } });
  if (k) rg.setNumberFormat('@').setValues(v);
  return k;
}
