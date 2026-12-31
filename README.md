# Estuda e Vai

HUB que liga Estuda Legal, Bateu Gabarito, Nobusão e Currículo DEZ.

| Arquivo | O que faz |
|---|---|
| `index.html`, `estilo.css` | A escada com os 4 sites |
| `sobre-nos.html` | Página Sobre nós: resumo de cada site |
| `hub.js` | A escada muda conforme a escolha (lista `METAS`). Link direto: `/#escola`, `/#faculdade`, `/#concurso`, `/#emprego`, `/#idioma` |
| `painel.html`, `painel.js` | Login da equipe |
| `contato.js` | Janela Contato (Shino e Sabichando usam uma cópia) |
| `acesso.js` | Botão ♿ com VLibras (os outros sites usam uma cópia) |
| `comum.js` | Versão e `API_URL` |
| `apps-script/Codigo.gs` | Script da planilha |
| `og-logo-2.jpg` | Imagem ao enviar o link |

## Ligar à planilha

1. Na planilha: Extensões → Apps Script, cole `apps-script/Codigo.gs`, salve e rode **executar**.
2. Digite as senhas na aba KEY, coluna B, e rode `executar`: elas ficam embaralhadas entre `##`.
3. Implantar → Nova implantação → App da Web → executar como **Eu**, acesso **Qualquer pessoa**.
4. Cole a URL terminada em `/exec` em `API_URL`, no `comum.js`.

Versão: 0038-0003
