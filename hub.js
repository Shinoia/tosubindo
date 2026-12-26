/* Estuda e Vai — a escada muda conforme o que a pessoa quer */
'use strict';
{
  const G = 'https://bateugabarito.com.br/', N = 'https://nobusao.com.br/';
  // Cada objetivo: [endereço (#), nome do botão, degraus, recado]
  // Cada degrau: [site, texto, texto do link, endereço direto (vazio = o link normal do site)]
  // Para mudar quais degraus aparecem, edite só esta lista. A ordem na tela é sempre a do index.html.
  const METAS = [
    ['', 'Ver tudo', null, ''],
    ['escola', 'Terminar a escola', [
      ['volta', 'Siga as lições da série em que você parou até o fim do ensino médio.', 'Abrir as lições'],
      ['gabarito', 'Teste o que aprendeu com questões de provas de verdade.', 'Treinar com o ENEM', G + 'enem/'],
      ['contratado', 'Coloque seus estudos no currículo.', 'Fazer meu currículo']],
      'Estes sites ajudam a estudar, mas não dão diploma. O certificado vem do <a href="https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/encceja">Encceja</a>, prova gratuita do governo, ou da EJA, a escola para adultos.'],
    ['faculdade', 'Entrar na faculdade', [
      ['volta', 'Reveja a matéria e treine redação com nota.', 'Rever a matéria'],
      ['gabarito', 'Responda questões que já caíram no ENEM. Tem também FUVEST e UNICAMP.', 'Treinar com o ENEM', G + 'enem/']],
      'Fez o ENEM? A nota vale para o Sisu (faculdade pública), o Prouni (bolsa em faculdade particular) e o Fies (pagar depois). A inscrição é grátis, no <a href="https://acessounico.mec.gov.br/">portal do MEC</a>.'],
    ['concurso', 'Passar em concurso', [
      ['volta', 'Reforce a base de português e matemática.', 'Reforçar a base'],
      ['gabarito', 'Escolha seu estado e responda provas de concursos.', 'Ver concursos', G + 'concursos/']],
      'Cada concurso pede uma escolaridade. Confira no edital antes de pagar a inscrição.'],
    ['emprego', 'Conseguir um emprego', [
      ['volta', 'Não terminou a escola? Retome os estudos.', 'Voltar a estudar'],
      ['nobusao', 'Comece o inglês, que muitas vagas pedem.', 'Aprender inglês', N + 'ingles/'],
      ['contratado', 'Monte o currículo e compare com a vaga.', 'Fazer meu currículo']],
      'Tem pressa? Comece pelo currículo: fica pronto hoje, sem cadastro.'],
    ['idioma', 'Falar outro idioma', [
      ['nobusao', 'Escolha o idioma e estude um pouco por dia.', 'Escolher o idioma'],
      ['contratado', 'Coloque o idioma e o seu nível no currículo.', 'Atualizar o currículo']],
      'No Nobusão, dá para experimentar 5 questões de cada idioma sem criar conta.'],
  ];
  const site = (id) => $(`a[data-id="${id}"]`), degraus = [...document.querySelectorAll('.degrau')], fora = {}, base = {};
  const guarda = () => degraus.forEach((a) => { base[a.dataset.id] = [$('p', a).textContent, $('b', a).textContent, a.href]; });
  const doEndereco = () => Math.max(0, METAS.findIndex((m) => m[0] === location.hash.slice(1)));
  let atual = doEndereco();
  function desenha() {
    const m = METAS[atual], ver = degraus.filter((a) => !fora[a.dataset.id] && (!m[2] || m[2].some((p) => p[0] === a.dataset.id)));
    degraus.forEach((a) => {
      const i = ver.indexOf(a), p = (m[2] || []).find((x) => x[0] === a.dataset.id), b = base[a.dataset.id];
      a.hidden = i < 0;
      if (i >= 0) a.dataset.lugar = 4 - ver.length + i + 1; // o último degrau fica sempre no alto, à direita
      $('p', a).textContent = p ? p[1] : b[0]; $('b', a).textContent = p ? p[2] : b[1]; a.href = (p && p[3]) || b[2];
    });
    $('.escada').dataset.n = ver.length;
    $('#recado').innerHTML = m[3]; $('#recado').hidden = !m[3] || ver.length > 3;
    document.querySelectorAll('#metas button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === atual)));
    return ver;
  }
  function escolhe(i) {
    atual = i;
    const muda = () => { const v = desenha(); $('#diz').textContent = `Mostrando ${v.length} ${v.length === 1 ? 'site' : 'sites'}: ${v.map((a) => $('h2', a).textContent).join(', ')}.`; };
    const parado = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-ac-mov');
    if (document.startViewTransition && !parado) document.startViewTransition(muda); else muda();
  }
  $('#metas').innerHTML = METAS.map((m, i) => `<button type="button" data-i="${i}" aria-pressed="false">${m[1]}</button>`).join('');
  $('#metas').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const i = Number(b.dataset.i); history.replaceState(null, '', METAS[i][0] ? '#' + METAS[i][0] : location.pathname + location.search); escolhe(i);
  };
  window.addEventListener('hashchange', () => { const i = doEndereco(); if (i !== atual) escolhe(i); });
  $('.pergunta').hidden = false;
  guarda(); desenha();
  // A planilha pode trocar nome, frase, link, aviso, ou esconder um site. Se ela falhar, vale o que está no HTML.
  if (API_URL) fetch(API_URL).then((r) => r.json()).then((j) => {
    versao(j.versaoPlanilha);
    (j.sites || []).forEach((x) => {
      const a = site(x.id); if (!a) return;
      if (x.nome) $('h2', a).textContent = x.nome;
      const ok = /^https:\/\//.test(x.link);
      if (base[x.id]) { if (x.frase) base[x.id][0] = x.frase; if (ok) base[x.id][2] = x.link; fora[x.id] = x.noar === 'NÃO'; return; }
      if (x.frase) $('p', a).textContent = x.frase;
      if (ok) a.href = x.link;
      a.hidden = x.noar === 'NÃO';
    });
    if (j.aviso) { $('#aviso').textContent = j.aviso; $('#aviso').hidden = false; }
    desenha();
  }).catch(() => { /* fica o HTML */ });
}
