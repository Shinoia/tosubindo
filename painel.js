/* Estuda e Vai — painel. ADMIN cuida de usuários; SUPREME também muda os sites e o aviso. Quem confere é a planilha. */
'use strict';
{
  const box = $('#pn'), CH = 'tosubindo_sessao'; let s = null, D = null;
  try { s = JSON.parse(sessionStorage.getItem(CH)); } catch (e) { /* sem armazenamento */ }
  const lembra = () => { try { s ? sessionStorage.setItem(CH, JSON.stringify(s)) : sessionStorage.removeItem(CH); } catch (e) { /* idem */ } };
  const pede = async (op, x = {}) => { const r = await api({ ...x, acao: 'painel', op, token: s.token }); if (r.sair) { s = null; lembra(); entrar(r.erro); } else if (r.versaoPlanilha) versao(r.versaoPlanilha); return r; };
  const dados = (f) => Object.fromEntries(new FormData(f));
  const mostra = '<label class="caixa"><input type="checkbox" data-mostra> Mostrar senha</label>';
  box.addEventListener('change', (e) => { if (e.target.matches('[data-mostra]')) e.target.form.querySelectorAll('[data-senha]').forEach((i) => { i.type = e.target.checked ? 'text' : 'password'; }); });
  function entrar(msg = '') {
    if (!API_URL) { box.innerHTML = '<p>O site ainda não está ligado à planilha.</p>'; return; }
    box.innerHTML = `<form data-f="login"><label>Usuário<input name="usuario" required autocomplete="username"></label><label>Senha<input name="senha" type="password" data-senha required autocomplete="current-password"></label>${mostra}<button class="cheio">Entrar</button><p role="status">${esc(msg)}</p></form>`;
  }
  const opc = (L, v) => L.map((x) => `<option${x === v ? ' selected' : ''}>${x}</option>`).join('');
  const ficha = (u) => {
    const P = s.perfil === 'SUPREME' ? ['USER', 'ADMIN', 'OFF'] : ['USER', 'OFF'];
    return `<form data-f="usuario">${u ? `<input type="hidden" name="usuario" value="${esc(u.usuario)}">` : '<input type="hidden" name="novo" value="1"><label>Usuário<input name="usuario" required maxlength="40" autocomplete="off"></label>'}<label>Celular<input name="celular" inputmode="tel" maxlength="20" value="${esc(u && u.celular)}"></label><label>Perfil<select name="perfil">${opc(P, u ? u.perfil : 'USER')}</select></label><label>${u ? 'Senha nova (deixe vazio para não mudar)' : 'Senha (8 caracteres ou mais)'}<input name="senha" type="password" data-senha minlength="8" maxlength="50" autocomplete="new-password"${u ? '' : ' required'}></label>${mostra}<button>${u ? 'Salvar usuário' : 'Criar usuário'}</button><p role="status"></p></form>`;
  };
  async function carrega(msg = '') {
    if (!D) box.innerHTML = '<p>Carregando...</p>';
    const r = await pede('lista'); if (!s) return; if (!r.ok) { box.innerHTML = `<p role="status">${esc(r.erro)}</p><button data-op="recarrega">Tentar de novo</button>`; return; }
    D = r; s.perfil = r.perfil;
    box.innerHTML = `<p>Olá, <b>${esc(s.usuario)}</b> (${esc(s.perfil)})</p><p role="status"><b>${esc(msg)}</b></p><button data-op="sair">Sair</button>`
      + (r.sites ? `<h2>Sites</h2>${r.sites.map((x) => `<details><summary>${esc(x.nome)}${x.noar === 'NÃO' ? ' (escondido)' : ''}</summary><form data-f="site"><input type="hidden" name="id" value="${esc(x.id)}"><label>Nome<input name="nome" required maxlength="40" value="${esc(x.nome)}"></label><label>Frase<input name="frase" required maxlength="120" value="${esc(x.frase)}"></label><label>Link<input name="link" type="url" required pattern="https://.*" value="${esc(x.link)}"></label><label>No ar<select name="noar">${opc(['SIM', 'NÃO'], x.noar)}</select></label><button>Salvar site</button><p role="status"></p></form></details>`).join('')}<h2>Aviso no topo do site</h2><form data-f="aviso"><label>Texto (vazio = sem aviso)<input name="aviso" maxlength="200" value="${esc(r.aviso)}"></label><button>Salvar aviso</button><p role="status"></p></form>` : '')
      + (r.usuarios ? `<h2>Usuários</h2>${r.usuarios.map((u) => `<details><summary>${esc(u.usuario)} (${esc(u.perfil)})</summary>${ficha(u)}</details>`).join('')}<details><summary>Criar usuário</summary>${ficha()}</details>` : '')
      + `<h2>Trocar minha senha</h2><form data-f="senha"><label>Senha atual<input name="atual" type="password" data-senha required autocomplete="current-password"></label><label>Senha nova (8 caracteres ou mais)<input name="nova" type="password" data-senha required minlength="8" maxlength="50" autocomplete="new-password"></label>${mostra}<button>Trocar senha</button><p role="status"></p></form>`;
  }
  box.addEventListener('submit', async (e) => {
    e.preventDefault(); const f = e.target, st = $('[role=status]', f), b = $('button', f), t = f.dataset.f, d = dados(f);
    st.textContent = 'Aguarde...'; b.disabled = true;
    const r = t === 'login' ? await api({ acao: 'login', ...d }) : await pede(t, { dados: d });
    b.disabled = false;
    if (!r.ok) { st.textContent = r.erro; return; }
    if (t === 'login') { s = { token: r.token, usuario: r.usuario, perfil: r.perfil }; lembra(); carrega(); } else { await carrega('Salvo.'); scrollTo(0, 0); }
  });
  box.addEventListener('click', (e) => { const op = e.target.dataset.op; if (op === 'sair') { pede('sair'); s = null; D = null; lembra(); entrar(); } else if (op === 'recarrega') carrega(); });
  s ? carrega() : entrar();
}
