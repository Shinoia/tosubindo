/* Botão ♿ de acessibilidade, com VLibras. Serve em qualquer site da família Estuda e Vai.
   Uso: <script src="acesso.js" data-contraste="regras CSS; & vira html[data-ac-contraste]" data-dalt="variáveis CSS do modo daltônico" data-claro></script>
   As escolhas ficam só no aparelho da pessoa. O VLibras só é baixado quando ela liga. */
(function () {
  'use strict';
  var cfg = document.currentScript.dataset, raiz = document.documentElement, fundo = null, bt = null, voz = window.speechSynthesis;
  var OPS = [
    ['Visão'],
    ['contraste', '🌓', 'Alto contraste', cfg.claro !== undefined ? 'Fundo branco, com letras pretas.' : 'Fundo preto, com letras brancas e amarelas.'],
    cfg.dalt && ['dalt', '🎨', 'Modo daltônico', 'Azul e laranja no lugar de verde e vermelho.'],
    ['disl', '📖', 'Leitura facilitada', 'Mais espaço entre letras, palavras e linhas.'],
    ['mov', '🧘', 'Menos movimento', 'Tira as animações da tela.'],
    ['Libras e voz'],
    ['libras', '🤟', 'Tradução em Libras', 'Abre o VLibras, do Governo Federal. Toque num texto e veja em Libras.'],
    voz && ['ler', '🔊', 'Ler o que eu tocar', 'Toque em um texto para ouvir.'],
    ['Mãos'],
    ['alvos', '👆', 'Botões maiores', 'Mais fáceis de tocar.']
  ].filter(Boolean);
  var CSS = '.ac-b{position:fixed;left:0;top:42%;z-index:9000;width:42px;height:50px;min-height:0;margin:0;padding:0;border:2px solid #fff;border-left:0;border-radius:0 14px 14px 0;background:#1d4ed8;color:#fff;font:24px/1 system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35)}' +
    'body.em-jogo .ac-b{position:absolute;top:10px}@media print{.ac-b,.ac-f,[vw]{display:none!important}}' +
    '.ac-f{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.6)}' +
    '.ac-p{box-sizing:border-box;position:relative;width:100%;max-width:460px;max-height:100%;overflow:auto;padding:20px;border-radius:14px;background:#fff!important;color:#111!important;font:16px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:left}' +
    '.ac-p *{color:#111;box-sizing:border-box}.ac-p h2{margin:0 48px 4px 0;font:700 22px/1.2 system-ui,sans-serif}.ac-p h3{margin:16px 0 2px;font:700 16px/1.3 system-ui,sans-serif}.ac-p p{margin:0;font-size:15px}' +
    '.ac-p label{display:flex;gap:12px;align-items:flex-start;margin:0;padding:10px 0;border-bottom:1px solid #ccc;cursor:pointer;font-weight:400}.ac-p label input{flex:none;width:26px;height:26px;min-height:0;margin:0;padding:0;accent-color:#1d4ed8}.ac-p label b,.ac-p label small{display:block}.ac-p label small{font-size:14px}' +
    '.ac-l{display:flex;gap:8px;margin:6px 0}.ac-p button{min-height:46px;min-width:46px;margin:0;padding:4px 12px;border:2px solid #111;border-radius:10px;background:#fff;color:#111;font-family:inherit;font-weight:700;cursor:pointer}.ac-l button{flex:1}.ac-p button[aria-pressed=true],.ac-p .ac-ok{background:#1d4ed8;border-color:#1d4ed8;color:#fff}.ac-p .ac-ok{width:100%;margin-top:16px}.ac-p .ac-x{position:absolute;top:10px;right:10px;border:0;font-size:26px;line-height:1}' +
    '.ac-p :focus-visible,.ac-b:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}.ac-lendo{outline:4px solid #f59e0b!important;outline-offset:3px}' +
    '@media screen{html[data-ac-letra="2"] body{zoom:1.2}html[data-ac-letra="3"] body{zoom:1.4}' +
    'html[data-ac-disl] body{letter-spacing:.05em;word-spacing:.16em}html[data-ac-disl] p,html[data-ac-disl] li,html[data-ac-disl] label{line-height:1.8!important}' +
    'html[data-ac-mov] *,html[data-ac-mov] *::before,html[data-ac-mov] *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important;scroll-behavior:auto!important}' +
    'html[data-ac-alvos] button:not(.ac-b),html[data-ac-alvos] a.botao,html[data-ac-alvos] footer a,html[data-ac-alvos] nav a,html[data-ac-alvos] select,html[data-ac-alvos] input:not([type=checkbox]):not([type=radio]){min-height:56px}html[data-ac-alvos] footer a,html[data-ac-alvos] nav a{display:inline-flex;align-items:center}' +
    (cfg.dalt ? 'html[data-ac-dalt]{' + cfg.dalt + '}' : '') + (cfg.contraste || '').replace(/&/g, 'html[data-ac-contraste]') + '}';
  function le(k) { try { return localStorage.getItem('ac_' + k); } catch (e) { return null; } }
  function grava(k, v) { try { if (v) localStorage.setItem('ac_' + k, v); else localStorage.removeItem('ac_' + k); } catch (e) { /* sem armazenamento */ } }
  function on(k) { return raiz.hasAttribute('data-ac-' + k); }
  function muda(k, v) {
    if (v) raiz.setAttribute('data-ac-' + k, v === true ? '' : v); else raiz.removeAttribute('data-ac-' + k);
    grava(k, v ? (v === true ? '1' : v) : '');
    if (k === 'libras') libras(!!v);
    if (k === 'ler' && !v && voz) voz.cancel();
    ajusta();
  }
  /* Com a letra maior, encolhe só o miolo que não cabe na tela (tabuleiros, por exemplo). */
  var espera;
  function ajusta() {
    clearTimeout(espera);
    espera = setTimeout(function () {
      var m = document.querySelector('main'), z = Number({ 2: 1.2, 3: 1.4 }[raiz.getAttribute('data-ac-letra')] || 1); if (!m) return;
      if (m.style.zoom) m.style.zoom = '';
      if (z > 1 && raiz.scrollWidth > innerWidth + 2) m.style.zoom = String(Math.max(1 / z, innerWidth / raiz.scrollWidth * .98));
    }, 120);
  }
  function libras(liga) {
    var w = document.querySelector('[vw]');
    if (w) { w.style.display = liga ? '' : 'none'; return; }
    if (!liga) return;
    w = document.createElement('div'); w.setAttribute('vw', ''); w.className = 'enabled';
    w.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
    document.body.appendChild(w);
    var s = document.createElement('script'); s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    s.onload = function () { try { new window.VLibras.Widget('https://vlibras.gov.br/app'); if (document.readyState === 'complete' && typeof window.onload === 'function') window.onload(); } catch (e) { /* segue sem */ } };
    s.onerror = function () { w.remove(); s.remove(); muda('libras', false); var c = fundo && fundo.querySelector('[data-k=libras]'), a = fundo && fundo.querySelector('.ac-aviso'); if (c) c.checked = false; if (a) a.textContent = 'O VLibras não abriu agora. Confira a internet e tente de novo.'; };
    document.head.appendChild(s);
  }
  function fala(t) {
    voz.cancel(); var u = new SpeechSynthesisUtterance(t.replace(/\s+/g, ' ').slice(0, 2000)); u.lang = 'pt-BR'; u.rate = .95;
    var v = voz.getVoices().filter(function (x) { return /^pt/i.test(x.lang); }); v = v.filter(function (x) { return /BR/i.test(x.lang); })[0] || v[0]; if (v) u.voice = v; voz.speak(u);
  }
  document.addEventListener('click', function (e) {
    if (!on('ler') || !voz || !e.target.closest || e.target.closest('.ac-f,.ac-b,[vw],input,select,textarea')) return;
    var a = e.target.closest('p,h1,h2,h3,li,label,td,th,button,a,small,span,b,div'), t = a && (a.innerText || '').trim();
    if (!t || t.length > 1500) return;
    fala(t); a.classList.add('ac-lendo'); setTimeout(function () { a.classList.remove('ac-lendo'); }, 1500);
  }, true);
  function fecha() { if (!fundo) return; fundo.remove(); fundo = null; document.removeEventListener('keydown', tecla, true); bt.focus(); }
  function tecla(e) {
    if (e.key === 'Escape') { e.stopPropagation(); fecha(); return; }
    if (e.key !== 'Tab') { e.stopPropagation(); return; } // as teclas dos jogos não agem com o painel aberto
    var f = fundo.querySelectorAll('button,input'), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function abre() {
    if (fundo) return;
    fundo = document.createElement('div'); fundo.className = 'ac-f';
    var L = raiz.getAttribute('data-ac-letra') || '1';
    fundo.innerHTML = '<div class="ac-p" role="dialog" aria-modal="true" aria-labelledby="ac-t"><button type="button" class="ac-x" aria-label="Fechar">×</button><h2 id="ac-t">♿ Acessibilidade</h2><p>Fica guardado neste aparelho.</p>' +
      '<h3>Tamanho da letra</h3><div class="ac-l" role="group" aria-label="Tamanho da letra">' + [['1', 'Normal', 16], ['2', 'Grande', 19], ['3', 'Maior', 22]].map(function (x) { return '<button type="button" data-l="' + x[0] + '" aria-pressed="' + (x[0] === L) + '" style="font-size:' + x[2] + 'px">' + x[1] + '</button>'; }).join('') + '</div>' +
      OPS.map(function (o) { return o.length === 1 ? '<h3>' + o[0] + '</h3>' : '<label><input type="checkbox" data-k="' + o[0] + '"' + (on(o[0]) ? ' checked' : '') + '><span><b>' + o[1] + ' ' + o[2] + '</b><small>' + o[3] + '</small></span></label>'; }).join('') +
      '<p class="ac-aviso" role="status"></p><button type="button" class="ac-ok">Pronto</button></div>';
    document.body.appendChild(fundo);
    fundo.querySelector('.ac-x').onclick = fundo.querySelector('.ac-ok').onclick = fecha;
    fundo.onmousedown = function (e) { if (e.target === fundo) fecha(); };
    fundo.onchange = function (e) { var k = e.target.getAttribute('data-k'); if (k) { fundo.querySelector('.ac-aviso').textContent = ''; muda(k, e.target.checked); } };
    fundo.querySelector('.ac-l').onclick = function (e) {
      var l = e.target.getAttribute('data-l'); if (!l) return; muda('letra', l === '1' ? '' : l);
      Array.prototype.forEach.call(this.children, function (b) { b.setAttribute('aria-pressed', String(b === e.target)); });
    };
    document.addEventListener('keydown', tecla, true); fundo.querySelector('.ac-x').focus();
  }
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var l = le('letra'); if (l === '2' || l === '3') raiz.setAttribute('data-ac-letra', l);
  OPS.forEach(function (o) { if (o.length > 1 && le(o[0]) === '1') raiz.setAttribute('data-ac-' + o[0], ''); });
  function ini() {
    bt = document.createElement('button'); bt.type = 'button'; bt.className = 'ac-b'; bt.textContent = '♿'; bt.title = 'Acessibilidade'; bt.setAttribute('aria-label', 'Acessibilidade'); bt.onclick = abre;
    document.body.appendChild(bt); if (on('libras')) libras(true);
    ajusta(); ['hashchange', 'resize', 'click'].forEach(function (n) { window.addEventListener(n, ajusta); });
  }
  if (document.body) ini(); else document.addEventListener('DOMContentLoaded', ini);
})();
