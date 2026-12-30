/* Estuda e Vai: esconde inscrição vencida, mostra quanto falta e filtra por estado */
{
  const uf = document.getElementById('uf'), dia = (t) => { const [a, m, d] = t.split('-'); return new Date(a, m - 1, d); };
  const h = new Date(), hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate()), dif = (t) => Math.round((dia(t) - hoje) / 864e5);
  const L = [...document.querySelectorAll('.insc')];
  L.forEach((c) => {
    const i = dif(c.dataset.ini), f = c.dataset.fim ? dif(c.dataset.fim) : null, s = c.querySelector('.falta');
    c.dataset.acabou = f !== null && f < 0 ? '1' : '';
    s.textContent = i > 1 ? 'abre em ' + i + ' dias' : i === 1 ? 'abre amanhã' : f === null ? 'aberto' : f === 0 ? 'termina hoje' : f === 1 ? 'termina amanhã' : 'faltam ' + f + ' dias';
  });
  const filtra = () => {
    let n = 0;
    L.forEach((c) => { c.hidden = !!c.dataset.acabou || (!!uf.value && c.dataset.uf !== uf.value && c.dataset.uf !== 'BR'); if (!c.hidden) n++; });
    document.querySelectorAll('.grupo').forEach((g) => { g.hidden = !g.querySelector('.insc:not([hidden])'); });
    document.getElementById('conta').textContent = n ? n + (n > 1 ? ' inscrições' : ' inscrição') : 'Nenhuma inscrição aberta aqui agora.';
  };
  uf.onchange = filtra; filtra();
}
