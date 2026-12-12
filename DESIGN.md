# Design do Orbe Showdown: levantamento (12/12/2026)

Retrato do visual antes da reforma "site de verdade". Serve de referência para saber o que existia e por que mudou.

## Páginas
| Página | Arquivo | O que tem |
|---|---|---|
| Início | `template.html` → `index.html` (build.py) | banner amarelo (título, Jogar, O que muda, 2 cartões de perfil com rating e time), gráfico "Rating por partida", Últimas partidas (cartões), Teambuilder, rodapé gigante "BORA" |
| Arena | `jogar.html` | Entrar, Lobby (3 colunas: batalha/desafio, chat, ao vivo/notícias), Times (teambuilder), Histórico, Perfil, Batalha |
| Perfil público | `perfil.html` | cartão de perfil para compartilhar |
| O que muda | `sobre.html` | comparação com o Showdown |
| Cena | `sd-cena.html` | cena oficial do Showdown dentro de iframe (batalha e replay) |

## Elementos da Arena
- **Topo:** cápsula de vidro centralizada com logo "Orbe Arena", abas (Jogar, Times, Histórico, Perfil, Batalha), botão ? (guia), engrenagem (configurações), nome do usuário. No celular, barra de abas embaixo.
- **Entrar:** cartão central com a pokébola animada, "Jogar agora, sem conta", nome e senha, status da conexão.
- **Lobby:** formatos em destaque (6 botões), seletor de todos os formatos, times, Procurar partida, Desafiar alguém, chat com salas, Ao vivo, Notícias. Nada rola no PC.
- **Times:** lista de times, editor, cartão de resumo ao passar o mouse (`#tbHov`).
- **Histórico:** lista paginada e detalhe com Rever, Abrir no Showdown, Copiar link, Salvar replay e o dossiê do adversário.
- **Perfil:** personagem, status, grade de personagens paginada, partidas.
- **Batalha:** cena do Showdown, controles (golpes com 2×/½×/0×, trocas, alvo), abas Dano/Velocidade/Status/Adversário, Registro (único lugar que rola, junto com o chat).
- **Diálogos:** Como jogar, Cores e tema (Personalizar), Todos os times, Replay, aviso.
- **Extras:** player de música flutuante, painel de configurações (alto desempenho, tema, lente do mouse, sons), atalhos de teclado, gestos, notificações.

## Tokens antes da reforma
- **Tema "Manteiga":** fundo amarelo `#ffd60a`, tinta `#121212`, suave `#4a4426`; no escuro, preto com retícula de pontos.
- **Pastéis de hover:** lilás `#cbb8ff`, céu `#a6dcff`, menta `#b4f0cf`, rosa `#ffc4de`.
- **Fontes:** Archivo (expandida 125%, peso 900, títulos h2 em CAIXA ALTA), Unbounded (logo), Sora, Manrope.
- **Raios:** 999px em quase todo botão (pílula), 50%, e mais 10/12/14/16/18/20/22/24/28px sem regra.
- **Superfícies:** "vidro líquido" em todo lugar: 60+ `backdrop-filter`, ~50 `blur()`, ~120 gradientes, borda de luz e reflexo interno.
- **Movimento:** 39 `@keyframes`: retícula que derrete ao rolar, pokébola que abre, play com reflexos girando e arco-íris, aberração cromática no botão da Arena, entrada ao rolar, lupa que segue o mouse, cursores próprios, botões "magnéticos".

## O que dava cara de gerado por IA
1. Vidro líquido e desfoque em todas as superfícies, sem hierarquia.
2. Fundo com grade de pontos e retícula animada.
3. Tudo em pílula com contorno de 2px, todos os cartões iguais.
4. Título com uma palavra destacada (sublinhado desenhado em "bonito").
5. Títulos em caixa alta expandida, rótulos pequenos em maiúsculas.
6. Efeitos sem função: lupa no cursor, manchas pastel ao passar o mouse, aberração cromática, reflexos girando.
7. Textos com "·" juntando coisas.

## Direção nova: "site de verdade"
Referência de postura: sites de jogo que as pessoas usam todo dia (lichess, Smogon, op.gg): rápidos, sólidos, densos sem bagunça. A marca continua amarela, mas o amarelo vira sinal, não papel de parede.

- **Cores (claro):** página `#f3f4f6`, superfície `#ffffff`, linha `#dfe2e6`, tinta `#1d2025`, suave `#5c6570`.
- **Cores (escuro):** página `#0f1113`, superfície `#171a1e`, linha `#2a2f35`, tinta `#e7e9ec`, suave `#97a0aa`.
- **Marca:** amarelo `#ffd60a` com texto `#1d2025`: botão principal, aba ativa, logo. O banner do Início continua amarelo (é a cara do site), mas liso.
- **Tipo:** Archivo largura normal, peso 800, em caixa normal para títulos; Manrope para texto; Unbounded só no logo.
- **Raios com hierarquia:** painéis 12px, controles 8px, etiquetas 6px; círculo só em avatar e bolinha de status.
- **Superfícies:** sólidas, borda de 1px, sem desfoque, sem reflexo; sombra só em coisas que flutuam (diálogos, menus).
- **Movimento:** só em resposta a uma ação (abrir, trocar de aba, confirmar). Sem lupa, sem cursor próprio, sem efeitos de fundo.
- **Texto:** frases simples, sem palavra destacada, sem "·" como cola.

## Tema atual: "Orbe PSP" (12/12/2026, mesmo dia)
O visual liso não agradou. Pedido: juntar 2000s com coisas atuais (vidro líquido que distorce de verdade, mola, transparência). Referências em `Documents/Showdown-Claude/referencias-visual` (fora do repositório, não publicar).

- **Fundo:** noite índigo `#11132a` com grade fina e manchas holográficas (lilás, ciano, rosa).
- **Painéis:** tela escura dentro de moldura cromada prateada (PSP, Mac antigo).
- **Seleção:** azul royal em degradê (menu do Dissidia) com seta rosa `#ff4fa3`.
- **Números:** tela LCD verde-limão `#c6f04a` com fonte VT323 (softsignal).
- **Botões:** tecla prateada com mola; principal azul com aro holográfico.
- **Vidro líquido real** (liquido.js, refração por mapa de deslocamento, só no Chrome/Edge): barra de cima, barra de baixo no celular, cartões do topo do Início (sobre uma estrela holográfica de 4 pontas), player de música e diálogos. Ligado por padrão (chave `orbe-vidro`); dá para desligar em Configurações > Alto desempenho.
- **Restaurar:** `git checkout ponto-antes-y2k -- tema.css jogar.html liquido.js template.html` e rodar `build.py`.

## Tema atual: "Orbe Sinal" (12/12/2026, substitui o Orbe PSP)
Pedido: tirar as referências holográficas (cartão e pôsteres) e seguir a família verde (softsignal/AeroLog).
- **Fundo:** verde-ardósia `#1a2223` com grade fina, sem manchas holográficas.
- **Painéis:** plástico creme `#e8e5d0` dentro de moldura de metal verde-acinzentado, com bisel.
- **Selecionado:** telinha LCD (`#263412` com verde-limão `#bfe64e`): aba ativa, formato escolhido, abas da batalha, números do Início.
- **Destaque:** rosa `#e4467c` (botão principal, LEDs dos títulos, seta da aba). O amarelo fixo da Arena virou variáveis (`--amar`, `--sel-bg`, `--sel-ink`).
- **Formatos do lobby:** barras de metal com canto cortado (menu PSP).
- **Vidro líquido real:** barra de cima/baixo, cartões do Início (sobre um mostrador de sinal com ponteiro rosa), player e diálogos, como plástico creme translúcido.
- **Restaurar:** tag `ponto-orbe-psp` (azul/holo) ou `ponto-antes-y2k` (sóbrio).
- **Referências novas do Pinterest (06 a 12 na pasta):** player de música virou um Winamp (tela LCD com título, tempo e equalizador em VT323, botões redondos de metal, play rosa); títulos dos painéis viraram plaquinhas de metal; ratings do "Ao vivo" em LCD, em barras de canto cortado.
- **Versão escura** (Tema = Escuro, ou Automático com o aparelho no escuro): aparelho grafite, moldura de metal escuro, painéis verde-oliva; LCD e rosa iguais. Claro = creme.
- **Player:** sem efeito gelatina (só se move e quica), compacto (capa 84px, controles e volume curto na mesma linha), botão de recolher sempre visível no canto.
- **Personalizar (Cores e tema):** prévia ao vivo; Tema; Cor das telas (LCD: `--lcd`, `--lcd-rgb`, `--lcd-bg`, `--lcd-borda`); Cor dos detalhes (`--det`, `--det-rgb`, `--det-claro/escuro/borda/sombra`, `--amar`); fonte dos títulos (com "Tela LCD" = VT323); tamanho; cantos; fundo grade/liso/wallpaper; movimento. A antiga "cor de destaque" (troca do amarelo) foi desligada e a opção de cursor saiu (sempre o do sistema). PC: 3 colunas, cabe sem rolar.
- **CRT no lugar do LCD:** estados escolhidos (abas, botões ligados, seletores) viram tubo CRT pequeno (vinheta, linhas de varredura, máscara RGB, brilho de fósforo). Telas grandes (`.mp-lcd`, `.pv2-lcd`, `.bn-card .nums>*`) ganham vidro curvo via filtro SVG `#crt` (criado no tema.js: barril + aberração cromática), reflexo, faixa de varredura rolando e cintilação. A cor do fósforo continua sendo `--lcd` ("Cor das telas" no Personalizar).

## Dois temas (12/12/2026)
- **Clássico (padrão):** a versão de antes da simplificação (commit 117bcda): vidro líquido, lupa, cursores do site, efeitos de fundo, títulos em caixa alta, bola de vidro no fim do Início. As regras visuais da simplificação agora valem só com `html[data-estilo=sinal]`; o layout sem rolagem (lobby) vale nos dois. "Cor de destaque" e "Cursor do site" voltam no Personalizar do Clássico.
- **Orbe Sinal:** tudo em `tema-sinal.css` (Arena: `<link id="estilo-sinal" media="not all">`; Início: `<style id="estilo-sinal">` inlinado pelo build.py via `/*SINAL_CSS*/`). Ligado quando `localStorage['orbe-estilo']==='sinal'`: o script do head põe `data-estilo="sinal"` no `<html>` e `media="all"`.
- Troca em Personalizar > "Tema do site" (também dentro de Configurações). "Voltar ao padrão" volta para o Clássico.
- Comum aos dois (em tema.css): player compacto, layout do Personalizar em 3 colunas (`.ps-col`), cartões de escolha de tema.
- Ponto de restauração antes da separação: tag `ponto-antes-2temas`.
