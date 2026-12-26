/**
 * Estuda e Vai — Apps Script da planilha
 * Menu EXECUTAR: só a função "executar" (as outras terminam com _).
 * doGet e doPost precisam ter esse nome para o app da web funcionar.
 * As senhas são digitadas direto na aba KEY. Nunca escreva senha neste código: o repositório é público.
 */
const VERSAO_PLANILHA = '0003';
const PRIMEIRA_USER = 21; // logins USER ficam abaixo da linha 20
const PERFIS = ['SUPREME', 'ADMIN', 'USER'];
const ABAS = {
  LOG: ['Data/hora', 'Versão', 'Tipo', 'Descrição'],
  MANUAL: ['Item', 'Descrição'],
  NOMES: ['Nome', 'Domínio', 'Situação', 'Consulta'],
  KEY: ['Usuário', 'Senha', 'Perfil', 'Celular', 'Criado em', 'Último acesso'],
  SITES: ['ID', 'Nome', 'Frase', 'Link', 'No ar'],
  AVISO: ['Aviso no topo do site'],
  CONTATO: ['Data/hora', 'Site', 'Nome', 'E-mail', 'Telefone', 'Mensagem'],
};
// Sites que mandam a janela Contato para esta planilha. O nome antes do @ é a chave: shino@estudaevai.com.br
const CONTATOS = { estudaevai: 'Estuda e Vai', shino: 'Shino', sabichando: 'Sabichando' };

/** Única função do menu EXECUTAR: cria o que faltar e arruma o visual. */
function executar() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL); // pede as permissões que faltarem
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
  const em = testaEmail_();
  ss.toast(em, 'Estuda e Vai', 10);
  Logger.log(em);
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
  const f = d && d.acao === 'login' ? login_ : d && d.acao === 'painel' ? painel_ : d && d.acao === 'contato' ? contato_ : null;
  if (!f) return resposta_({ ok: false, erro: 'Pedido inválido.' });
  const trava = LockService.getScriptLock();
  try { trava.waitLock(20000); } catch (err) { return resposta_({ ok: false, erro: 'Muita gente agora. Tente de novo.' }); }
  try { return resposta_(f(SpreadsheetApp.getActive(), d)); } catch (err) { console.error(err); return resposta_({ ok: false, erro: 'Não deu certo. Tente de novo.' }); } finally { trava.releaseLock(); }
}

/** Janela Contato do Estuda e Vai, Shino e Sabichando: entra no topo da aba CONTATO e avisa por e-mail. */
function contato_(ss, d) {
  if (d.site) return { ok: true, enviado: true }; // campo escondido preenchido = robô
  const nome = String(d.nome || '').trim().slice(0, 80), email = String(d.email || '').trim().slice(0, 80);
  const tel = String(d.telefone || '').trim().slice(0, 20), msg = String(d.mensagem || '').trim().slice(0, 2000);
  const de = Object.keys(CONTATOS).indexOf(d.de) >= 0 ? d.de : 'estudaevai';
  if (nome.length < 3) return { ok: false, erro: 'Informe seu nome.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: 'E-mail inválido.' };
  if (tel && !/^\(\d{2}\)\d{3}\.\d{3}\.\d{3}$/.test(tel)) return { ok: false, erro: 'Telefone no formato (xx)xxx.xxx.xxx.' };
  if (msg.length < 5) return { ok: false, erro: 'Escreva sua mensagem.' };
  const c = CacheService.getScriptCache(), n = Number(c.get('contatos') || 0);
  if (n >= 20) return { ok: false, erro: 'Recebemos muitas mensagens agora. Tente de novo em uma hora.' };
  c.put('contatos', String(n + 1), 3600);
  const sh = aba_(ss, 'CONTATO');
  sh.insertRowBefore(2);
  const rg = sh.getRange(2, 1, 1, 6); estilo_(rg, false); rg.setNumberFormat('@').setValues([[agora_(), CONTATOS[de], nome, email, tel, msg]]); // texto puro: não vira fórmula
  avisaPorEmail_(de, CONTATOS[de] + ': mensagem de ' + nome, email, 'Site: ' + CONTATOS[de] + '\n' + 'Nome: ' + nome + '\nE-mail: ' + email + '\nTelefone: ' + (tel || 'não informou') + '\n\n' + msg + '\n\nEstá na aba CONTATO: ' + ss.getUrl());
  return { ok: true, enviado: true };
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

// ================= ENVIO DE E-MAIL =================
/* Os e-mails para visitantes saem do endereço de cada site (lista CONTATOS), pelo Resend.
   A chave fica em Configurações do projeto > Propriedades do script, com o nome RESEND_KEY. Nunca escreva a chave aqui no código.
   Sem a chave, o envio continua saindo pela conta Google dona da planilha. */
function chaveEmail_() { return String(PropertiesService.getScriptProperties().getProperty('RESEND_KEY') || '').trim(); }
function mandaEmail_(para, assunto, corpo, responder, de) {
  de = CONTATOS[de] ? de : 'estudaevai';
  const chave = chaveEmail_();
  if (!chave) {
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Limite diário de e-mails atingido. Tente amanhã.');
    MailApp.sendEmail(para, assunto, corpo, { name: CONTATOS[de] });
    return;
  }
  const r = UrlFetchApp.fetch('https://api.resend.com/emails', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + chave }, muteHttpExceptions: true,
    payload: JSON.stringify({ from: CONTATOS[de] + ' <' + de + '@estudaevai.com.br>', to: [String(para)], reply_to: responder || 'contato@estudaevai.com.br', subject: assunto, text: corpo }) });
  const c = r.getResponseCode();
  if (c >= 200 && c < 300) return;
  console.error('Resend ' + c + ': ' + r.getContentText().slice(0, 300)); // aparece em Execuções
  throw new Error(c === 429 ? 'Limite de e-mails atingido. Tente mais tarde.' : 'Não foi possível enviar o e-mail agora. Tente mais tarde.');
}
/** Aviso de mensagem do site: sai do endereço do site e chega em contato@. "Responder" vai direto para a pessoa.
    Até 15 por dia pelo Resend, para sobrar limite para as senhas; depois disso, ou sem a chave, vai pela conta Google. A mensagem já está na planilha. */
function avisaPorEmail_(de, assunto, email, corpo) {
  assunto = String(assunto).replace(/\s+/g, ' ').slice(0, 150);
  const resp = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '')) ? String(email) : '';
  if (!resp) corpo += '\n\nA pessoa não deixou e-mail. Não use Responder: chame pelo telefone.';
  const p = PropertiesService.getScriptProperties(), hoje = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
  const v = String(p.getProperty('AVISOS_DIA') || '').split('|'), n = v[0] === hoje ? Number(v[1]) : 0;
  if (chaveEmail_() && n < 15) {
    try { mandaEmail_('contato@estudaevai.com.br', assunto, corpo, resp, de); p.setProperty('AVISOS_DIA', hoje + '|' + (n + 1)); return; } catch (e) { console.warn('aviso: ' + e.message); }
  }
  try {
    const m = { to: Session.getEffectiveUser().getEmail(), subject: assunto, body: corpo, name: CONTATOS[de] };
    if (resp) m.replyTo = resp;
    MailApp.sendEmail(m);
  } catch (e) { console.warn('aviso: ' + e.message); }
}
/** No Executar: manda um e-mail de teste para o dono da planilha, só uma vez para cada chave. */
function testaEmail_() {
  const p = PropertiesService.getScriptProperties(), chave = chaveEmail_();
  if (!chave) return 'E-mail: falta a propriedade RESEND_KEY.';
  if (p.getProperty('RESEND_TESTE') === chave.slice(-4)) return 'E-mail: OK.';
  try {
    const eu = Session.getEffectiveUser().getEmail();
    mandaEmail_(eu, 'Estuda e Vai: teste de e-mail', 'Funcionou! Os e-mails do Estuda e Vai agora saem de estudaevai@estudaevai.com.br.');
    p.setProperty('RESEND_TESTE', chave.slice(-4));
    return 'E-mail: teste enviado para ' + eu + '.';
  } catch (e) { return 'E-mail: ERRO. ' + e.message + ' Confira a RESEND_KEY.'; }
}
