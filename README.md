# Estuda e Vai

HUB que liga Volta aos Estudos, Bateu Gabarito, Nobusão e Currículo DEZ.

| Arquivo | O que faz |
|---|---|
| `index.html`, `estilo.css` | A escada com os 4 sites |
| `sobre-nos.html` | Página Sobre nós: resumo e links de cada site |
| `hub.js` | Caminhos entre os sites (lista `METAS`) |
| `painel.html`, `painel.js` | Login da equipe |
| `comum.js` | Versão e `API_URL` |
| `apps-script/Codigo.gs` | Script da planilha |
| `og-logo.jpg` | Imagem ao enviar o link |

## Ligar à planilha

1. Na planilha: Extensões → Apps Script, cole `apps-script/Codigo.gs`, salve e rode **executar**.
2. Digite as senhas na aba KEY, coluna B.
3. Implantar → Nova implantação → App da Web → executar como **Eu**, acesso **Qualquer pessoa**.
4. Cole a URL terminada em `/exec` em `API_URL`, no `comum.js`.

Versão: 0009-0001
