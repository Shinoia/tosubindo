/* Estuda e Vai — caminhos entre os 4 sites */
'use strict';
{
  const G = 'https://bateugabarito.com.br/', N = 'https://nobusao.com.br/';
  // Cada objetivo: [nome, passos, recado no fim (opcional)]
  // Cada passo: [site, o que fazer lá, texto do link, endereço direto (vazio = página inicial do site)]
  const METAS = [
    ['Terminar a escola', [
      ['volta', 'Siga as lições da série em que você parou até o fim do ensino médio.', 'Abrir as lições'],
      ['gabarito', 'Teste o que aprendeu com questões de provas de verdade.', 'Treinar com o ENEM', G + 'enem/'],
      ['contratado', 'Coloque seus estudos no currículo.', 'Fazer meu currículo']],
      'Estes sites ajudam a estudar, mas não dão diploma. O certificado vem do <a href="https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/encceja">Encceja</a>, prova gratuita do governo, ou da EJA, a escola para adultos da sua cidade.'],
    ['Entrar na faculdade', [
      ['volta', 'Reveja a matéria e treine redação com nota.', 'Rever a matéria'],
      ['gabarito', 'Responda questões que já caíram no ENEM.', 'Treinar ENEM', G + 'enem/'],
      ['gabarito', 'Vai prestar a FUVEST? Treine com as provas dela.', 'Treinar FUVEST', G + 'fuvest/']],
      'Fez o ENEM? A nota vale para o Sisu (faculdade pública), o Prouni (bolsa em faculdade particular) e o Fies (pagar depois). A inscrição é grátis, no <a href="https://acessounico.mec.gov.br/">portal do MEC</a>.'],
    ['Passar em concurso', [
      ['volta', 'Reforce a base de português e matemática.', 'Reforçar a base'],
      ['gabarito', 'Escolha seu estado e responda provas de concursos.', 'Ver concursos', G + 'concursos/']]],
    ['Conseguir um emprego', [
      ['contratado', 'Monte o currículo e compare com a vaga.', 'Fazer meu currículo'],
      ['nobusao', 'Comece o inglês, que muitas vagas pedem.', 'Aprender inglês', N + 'ingles/'],
      ['volta', 'Não terminou a escola? Retome os estudos.', 'Voltar a estudar']]],
    ['Falar outro idioma', [
      ['nobusao', 'Escolha o idioma e estude um pouco por dia.', 'Escolher o idioma'],
      ['contratado', 'Coloque o idioma e o seu nível no currículo.', 'Atualizar o currículo']]],
  ];
  const site = (id) => $(`a[data-id="${id}"]`); // degraus e menu de baixo
  let atual = 0;
  function desenha() {
    $('#metas').innerHTML = METAS.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="${i === atual}">${m[0]}</button>`).join('');
    $('#lista').innerHTML = METAS[atual][1].filter((p) => !site(p[0]).hidden).map(([id, faz, texto, url]) => {
      const s = site(id); return `<li><img src="img/${id}.png" alt=""><div><h3>${esc($('h2', s).textContent)}</h3><p>${faz}</p><a href="${esc(url || s.href)}">${texto}</a></div></li>`;
    }).join('');
    $('#recado').innerHTML = METAS[atual][2] || ''; $('#recado').hidden = !METAS[atual][2];
  }
  $('#metas').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; atual = Number(b.dataset.i); desenha(); $(`#metas [data-i="${atual}"]`).focus(); };
  desenha();
  // A planilha pode trocar nome, frase, link, aviso, ou esconder um site. Se ela falhar, vale o que está no HTML.
  if (API_URL) fetch(API_URL).then((r) => r.json()).then((j) => {
    versao(j.versaoPlanilha);
    (j.sites || []).forEach((x) => {
      const a = site(x.id); if (!a) return;
      if (x.nome) $('h2', a).textContent = x.nome;
      if (x.frase) $('p', a).textContent = x.frase;
      if (/^https:\/\//.test(x.link)) a.href = x.link;
      a.hidden = x.noar === 'NÃO';
    });
    if (j.aviso) { $('#aviso').textContent = j.aviso; $('#aviso').hidden = false; }
    desenha();
  }).catch(() => { /* fica o HTML */ });
}
