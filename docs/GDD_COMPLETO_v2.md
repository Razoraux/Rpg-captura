# RPG de captura de monstros — Documento completo (GDD v2.0 + estado do projeto)

Versão 2.0 · 1º de dezembro de 2026 · Projeto de Cássio de Alencar Teles Barreto

Este arquivo reúne tudo o que existe sobre o jogo, em duas partes:

- **Parte I (esta):** acesso ao código, decisões tomadas depois do GDD v1.0, o que já está implementado (com todos os números e tabelas), a arquitetura do código e os próximos passos.
- **Parte II:** o GDD v1.0 original, na íntegra, que continua valendo como fonte das regras.

Quando as duas partes divergirem, vale a **Parte I** (decisões mais recentes).

---

## 0. Instruções para a IA que receber este documento

1. Leia as duas partes antes de propor mudanças ou escrever código.
2. **Identidade própria, sempre.** O jogo é do gênero "captura de monstros", mas não pode usar nada de Pokémon nem de outra franquia: nomes, criaturas, designs, golpes, termos como "Poké-", interfaces idênticas, sons ou músicas. Mecânicas do gênero (equipe de 6, tipos, níveis, captura em batalha por turnos, insígnias, liga final) são livres.
3. **Jogo pessoal.** É só para o autor jogar. Não há equipe, beta testers nem lançamento. Mudanças rápidas valem mais que processo. Se ficar chato, muda.
4. Preserve as regras marcadas como "Aprovado" no GDD (Parte II), principalmente: mortalidade, roubo pelo sindicato só após derrota do jogador, resgate e custódia, o jogador nunca rouba criaturas, reservas só no computador físico, depleção por espécie, XP animada sob a barra de PV.
5. O código é **JavaScript puro em módulos ES**, sem etapa de build e sem dependências. Não introduza frameworks nem npm no jogo.
6. Toda a arte é **gerada por código** (pixel art procedural). Não há arquivos de imagem de sprites.
7. Antes de mexer em regras, rode os testes: `node --test tests/rules.test.js`.

---

## 1. Acesso ao código (GitHub)

- **Repositório:** https://github.com/Razoraux/Rpg-captura
- **Branch principal:** `main`
- **Visibilidade:** privado. Para uma IA ler, ela precisa de acesso à conta `Razoraux`, por exemplo pelo conector GitHub do ChatGPT (Configurações → Conectores → GitHub → autorizar o repositório `Rpg-captura`). Este documento não contém senhas nem tokens, e nenhum deve ser colado em conversa.
- **Clonar no PC:** `git clone https://github.com/Razoraux/Rpg-captura.git`
- **Jogar agora (versão publicada no claude.ai, só o dono abre):** https://claude.ai/artifact/1tcY7U3Z4ELz9wJJH7jZJK
- **Link fixo pelo GitHub Pages:** só funciona se o repositório for público (conta grátis). Para ativar: Settings → Pages → Deploy from a branch → `main` / `(root)`.

### Rodar localmente

- Abra `index.html` por um servidor local (por exemplo `npx http-server .` na pasta do projeto) e acesse pelo navegador. Abrir o arquivo direto (file://) não funciona por causa dos módulos ES.
- Teclado: setas ou WASD andam · Z, Enter ou Espaço = A · X, Esc ou Backspace = B · M ou Tab = menu.
- No celular: botões na tela (direcional, A, B, MENU).
- Testes: `node --test tests/rules.test.js` (Node 18+).

---

## 2. Decisões tomadas depois do GDD v1.0

| Tema | Decisão |
|---|---|
| Objetivo | Jogo pessoal; processos de equipe do GDD (31 testes de aceite, checksum, migração formal de save, métricas) foram simplificados |
| Plataforma | Web/PWA: HTML + Canvas + JS em módulos ES, sem build. Instalável na tela inicial do Android. Alvo principal: Galaxy Z Fold 6 aberto |
| Arte | Pixel art procedural. Criaturas são formas desenhadas a cada quadro e "pixelizadas" (alfa binário, paleta fixa, contorno de 1 px), o que permite animação contínua e fluida, no espírito dos sprites animados de batalha de RPGs de monstros da era DS, sem copiar nenhum |
| Animação | Criaturas sempre animadas (respiração, piscar, cauda, orelhas, brasas). Cada golpe tem coreografia própria |
| Dispositivo de captura | **Laço de Captura**: cordão trançado arremessado que envolve a criatura e vira uma bolsinha que balança |
| Tela de batalha | Comandos Lutar, Mochila, Equipe e Fugir num painel próprio, com caixas de informação no estilo deste jogo |
| Catálogo | Sem número-alvo (o "151" do GDD foi descartado). Cresce conforme a vontade |
| Tipos | Tabela própria e provisória com 7 afinidades (seção 4.3) |
| Derrota em batalha selvagem | Retirada de emergência ao Posto, sem roubo; equipe continua desmaiada |
| Mortos | Saem da equipe logo após a batalha e vão para o Memorial |
| Save | Automático nos eventos importantes + manual pelo menu. No claude.ai também grava uma cópia privada na conta do usuário |
| Nomes de pessoas e lugares | Provisórios. Não definem a conspiração |

---

## 3. O que já está implementado (etapas 1 e 2 do GDD, mais partes das 3 e 4)

### 3.1 Exploração
- Mapa por células de 16 px com interpolação (210 ms por célula). Tocar na direção vira sem andar; segurar anda.
- Colisão com árvores, cercas, entulho, água, paredes, mobília e NPCs. Andar contra obstáculo não conta passo (há som de "bump").
- Portas levam a interiores e devolvem o jogador na frente da porta.
- Seguidor: a primeira criatura apta da equipe segue o caminho do jogador, em 4 direções, com balanço ao andar.
- NPCs passeiam num raio de 2 células da posição inicial.
- Grama alta cobre as pernas de quem está dentro e balança ao ser pisada.
- Câmera segue o jogador e respeita as bordas do mapa.
- Relógio do jogo: cada passo = 2 minutos. Tom de luz muda por hora (amanhecer, entardecer, noite) nos mapas externos.
- Botão A verifica o que está à frente (pessoa, placa, objeto, também através de balcão). Sem alvo, nada acontece.

### 3.2 Mundo atual
**Vila Rescaldo** (mapa externo 32×40) com a **Trilha Norte** ao norte (grama alta, lagoa, árvores) separada por uma cerca com passagem.

| Lugar | O que tem |
|---|---|
| Barraco do jogador | Cama, fogão, mesa, baú (Lâmina de Extração + 2 Pães Duros, uma vez) |
| Posto de Tratamento | Atendente (cura grátis + trabalho inicial), máquina de cura com animação, computador de reservas |
| Venda do Ondino | Comprar Laço (20), Curativo (15), Pão Duro (5); vender materiais |
| Casa de Dona Ilda | Mãe de Caio, que sumiu antes de assumir uma arena |
| Casa abandonada | Vazia |
| Ruínas (sudeste) | Onde está o roedor faminto; Seu Bento, ex-padeiro |
| Mural da vila | Avisos: Caio desaparecido; roubos de criaturas por homens de lenço vermelho na estrada leste; Posto gratuito |

**NPCs:** Atendente do Posto, Ondino (comerciante), Dona Ilda, Josué (operário reconstruindo a escola), Lua (menina perto da trilha), Seu Bento (idoso nas ruínas).

### 3.3 Abertura e primeira missão
1. Nome do jogador → três textos de introdução (dez anos após a guerra, órfão de 18 anos, fome).
2. Começa no barraco. Baú dá a lâmina do pai e 2 pães.
3. Sem companheiro, o portão da trilha bloqueia ("melhor não entrar sem uma criatura").
4. Nas ruínas: roedor faminto. Escolha "Dividir o pão" → aves de fuligem tentam roubar a comida → o jogador as espanta → o **Rapino** (Nv 3, amizade 50) passa a seguir. Opção de dar apelido.
5. Atendente pede para levar remédio a Dona Ilda → Ilda conta sobre Caio e o campeão desaparecido → atendente paga **5 Laços, 2 Curativos e 20 moedas** e explica a captura.

### 3.4 Batalha
- Transição com piscadas e barras, plataformas deslizando, inimigo surge escuro e se revela.
- Fila de eventos: o motor resolve o turno inteiro; a tela reproduz em ordem (uso do golpe → coreografia → reação do alvo → barra de PV descendo → textos).
- Textos importantes esperam o botão A (desmaio, morte, sequela, captura, XP, nível). Os demais avançam sozinhos.
- Ordem: prioridade do golpe, depois velocidade, depois sorteio.
- Trocar, usar item, capturar e fugir consomem o turno; o inimigo age depois.
- Troca forçada quando a criatura em campo cai e há outra apta.
- Fugir só em batalha selvagem: chance = min(95%, 50% + 50% × velPróprio/velInimigo).
- IA: selvagens escolhem golpes ao acaso com leve preferência por eficácia; treinadores escolhem o maior dano esperado (15% de variação).
- Golpe sem usos restantes: se todos acabaram, usa Pancada.
- HUD lateral mostra os mesmos valores animados da batalha.

### 3.5 Coreografia dos 9 golpes
| Golpe | Animação |
|---|---|
| Investida Rápida | Arranco com rastros (fantasmas) e estrela de impacto |
| Trombada | Recua, achata, avança com o corpo, poeira e tremor de tela |
| Rajada Circular | Redemoinho de vento com folhas girando em volta do alvo |
| Jato d'Água | Fluxo de gotas em arco até o alvo e respingo |
| Pancada | Pulinho curto e explosão de linhas de impacto |
| Arremesso de Pedras | Três pedras em parábola, cada uma solta cascalho |
| Chicote de Ramo | Ramo com folhas se estende em curva, estala (clarão) e recolhe |
| Brasas | Quatro fragmentos incandescentes ondulando, cada um vira chama |
| Mordida Feroz | Tela escurece, mandíbulas surgem e fecham, tremor |

Reações: alvo pisca e treme; erro faz o alvo desviar; desmaio afunda na plataforma; morte acinzenta, tomba e some; captura: laço em arco, anéis de cordão, criatura branca encolhe, bolsinha cai, balança N vezes, brilha (sucesso) ou estoura (falha).

### 3.6 Pós-batalha
- **Vitória com o selvagem desmaiado:** escolher **Poupar** ou **Abater** (abater exige Lâmina). Sempre recebe o material comum (1 a 3). Se abater ou se morreu em batalha: −0,1 de reputação, registro de depleção, e opção de **Extrair** material adicional se tiver a ferramenta certa.
- **Captura:** vai para a equipe (até 6) ou para a reserva, com aviso. Amizade inicial 55. Opção de apelido.
- **Derrota:** retirada de emergência ao Posto (+40 min). Sem criatura viva na equipe, é preciso retirar da reserva. Sem nenhuma viva em lugar nenhum: fim de jogo.
- Mortes do jogador são registradas, salvas na hora e as criaturas vão para o Memorial com uma nota.
- O protagonista ganha 4 XP por vitória.

### 3.7 Menus
- **Menu principal:** Equipe, Mochila, Memorial, Salvar, Som.
- **Equipe:** PV, XP, amizade, estado; ficha com retrato animado, tipos, atributos, IV, EV, amizade (com % de desobediência), sequela, origem, golpes; "colocar à frente".
- **Mochila:** itens agrupados; Curativo usável fora de batalha.
- **Computador de reservas:** depositar e retirar (mantém pelo menos uma criatura viva na equipe; máximo 6).
- **Venda:** comprar e vender materiais.

### 3.8 Interface e plataforma
- Layout responsivo: com tela larga ou quase quadrada (Fold aberto), HUD na lateral; em retrato estreito (Fold fechado), HUD vira faixa horizontal abaixo do jogo. Controles de toque embaixo (somem no PC com mouse).
- Escala inteira de pixels, largura lógica mínima de 240 px.
- Texto nítido desenhado em resolução de tela com a fonte Pixelify Sans (Google Fonts), com fallback.
- Som sintetizado em WebAudio: efeitos para cada ação e 4 músicas originais (vila, posto, batalha, vitória).
- PWA: manifest e service worker (rede primeiro, cache como reserva).

---

## 4. Dados atuais (valores de teste, editáveis)

### 4.1 Parâmetros (`src/config.js`)
| Parâmetro | Valor |
|---|---|
| Tile | 16 px |
| Tempo por célula | 210 ms |
| Carência de passos após batalha/entrada no mapa | 3 |
| Chance de encontro por passo elegível | 16% |
| Depleção | 1 ponto percentual por morte, por 12 h do jogo |
| Minutos do jogo por passo | 2 |
| Amizade: desobedece abaixo de | 40; chance = (40 − amizade)/140 |
| Amizade: +XP / −desmaio / +comida | +2 / −8 / +1 |
| Amizade inicial: capturado / inicial / resgatado | 55 / 50 / 20 |
| Morte | min(0,95; 0,01 + 0,55×excesso + 0,012×difNível + 0,04 se já tem sequela) |
| Sequela | min(0,65; 0,04 + 0,32×excesso + 0,015×difNível); reduz PV máx., Ataque ou Velocidade em 10% |
| Captura | min(0,95; (0,45 + 0,50×(1 − PV/PVmáx)) × modificador da espécie) |
| Crítico | 1 em 24, ×1,5 |
| Mesmo tipo do golpe | ×1,5 |
| Reputação inicial / por abate | 60 / −0,1 |
| XP ganho | piso(xpYield × nívelInimigo / 6) |
| Curva de XP | piso(0,8 × N³) para estar no nível N |
| Dinheiro inicial | 30 |

Fórmulas de atributo e dano: idênticas às do GDD (Parte II, caps. 9 e 11). EV: +1 no maior atributo-base da espécie derrotada, teto 252 por atributo e 510 no total.

### 4.2 Espécies
| Espécie | Tipo | PV | Atq | Def | AtE | DfE | Vel | Golpes (nível) | Material comum / extra (ferramenta) |
|---|---|---|---|---|---|---|---|---|---|
| Rapino (roedor das ruínas) | Neutra | 42 | 52 | 38 | 30 | 36 | 62 | Investida (1), Pancada (1), Mordida (8) | Tufo de Pelo / Incisivo (lâmina) |
| Tisna (ave de fuligem) | Aérea | 40 | 42 | 36 | 44 | 36 | 64 | Pancada (1), Rajada (1), Investida (7) | Pena / Bico (lâmina) |
| Conchim (molusco de concha espiral) | Aquática | 50 | 38 | 58 | 48 | 50 | 26 | Trombada (1), Jato (1) | Gel Aquático / Pele Úmida (lâmina) |
| Brital (besouro de carapaça rochosa) | Mineral | 46 | 58 | 68 | 24 | 34 | 22 | Trombada (1), Pedras (1) | Cascalho / Núcleo Mineral (picareta) |
| Musgolo (toupeira coberta de musgo) | Vegetal | 52 | 46 | 46 | 44 | 50 | 34 | Pancada (1), Chicote (1) | Folha / Fibra Vegetal (lâmina) |
| Brasal (chacal carvão com rachaduras incandescentes) | Ígnea | 44 | 60 | 38 | 56 | 38 | 58 | Brasas (1), Mordida (1) | Cinza Quente / Presa (lâmina) |

Modificador de captura: Rapino e Tisna 1,0 · Musgolo 0,95 · Conchim 0,9 · Brital 0,85 · Brasal 0,75.

### 4.3 Tabela de tipos (atacante → defensor; ausente = ×1)
| Atacante | ×2 contra | ×0,5 contra |
|---|---|---|
| Neutra | — | Mineral |
| Aérea | Vegetal | Mineral |
| Aquática | Ígnea, Mineral | Vegetal, Aquática |
| Mineral | Ígnea, Aérea | Vegetal, Mineral |
| Vegetal | Aquática, Mineral | Ígnea, Aérea, Vegetal |
| Ígnea | Vegetal | Aquática, Mineral, Ígnea |
| Sombria | Neutra | Sombria |

### 4.4 Golpes
| Golpe | Tipo | Categoria | Poder | Precisão | Prioridade | Usos |
|---|---|---|---|---|---|---|
| Investida Rápida | Neutra | Físico | 40 | 100 | +1 | 30 |
| Trombada | Neutra | Físico | 40 | 100 | 0 | 35 |
| Rajada Circular | Aérea | Especial | 40 | 100 | 0 | 25 |
| Jato d'Água | Aquática | Especial | 40 | 100 | 0 | 25 |
| Pancada | Neutra | Físico | 40 | 100 | 0 | 35 |
| Arremesso de Pedras | Mineral | Físico | 50 | 90 | 0 | 15 |
| Chicote de Ramo | Vegetal | Físico | 45 | 100 | 0 | 25 |
| Brasas | Ígnea | Especial | 40 | 100 | 0 | 25 |
| Mordida Feroz | Sombria | Físico | 60 | 100 | 0 | 25 |

### 4.5 Itens
| Item | Tipo | Preço / venda | Efeito |
|---|---|---|---|
| Laço de Captura | Captura | 20 | Tenta capturar selvagem |
| Curativo | Cura | 15 | +20 PV (não levanta desmaiado) |
| Pão Duro | Comida | 5 | Sem uso ainda (fome não implementada) |
| Lâmina de Extração | Ferramenta | — | Abater e extrair tecidos |
| Picareta | Ferramenta | — | Extrair de minerais (ainda não obtível) |
| Tufo 3 · Pena 3 · Gel 4 · Cascalho 4 · Folha 3 · Cinza 5 | Material comum | venda | — |
| Incisivo 10 · Bico 12 · Pele Úmida 13 · Núcleo 18 · Fibra 14 · Presa 20 | Material extra | venda | — |

### 4.6 Habitat da Trilha Norte
| Espécie | Chance-base | Níveis |
|---|---|---|
| Tisna | 38% | 2–4 |
| Rapino | 25% | 2–4 |
| Musgolo | 15% | 3–5 |
| Conchim | 9% | 3–5 |
| Brital | 8% | 4–6 |
| Brasal | 3% | 6–8 |
| Faixa vazia | 2% | — |

---

## 5. Arquitetura do código

```
index.html            página (canvas, painéis, HUD, controles)
style.css             layout responsivo e estilo dos menus
manifest.webmanifest  PWA
sw.js                 service worker (offline)
icon.svg              ícone
src/
  main.js             núcleo: laço, cenas, transições, scripts, batalhas, save
  config.js           todos os números ajustáveis
  state.js            estado salvo da campanha e operações (equipe, itens, relógio)
  core/               rng (com semente), input (teclado+toque), audio (WebAudio), save
  data/               species, moves, types, items, maps (mapas, NPCs, habitats)
  rules/              creature (atributos, XP, amizade), battle (motor puro), habitat (depleção)
  gfx/                pixel (renderizador procedural), creatures, humans, tiles
  world/              overworld (exploração), scripts (diálogos e eventos)
  battle/             battleScene (apresentação), effects (coreografias)
  ui/                 ui (caixas no canvas), panels (menus DOM), hud
tests/rules.test.js   testes das regras
tools/                shot.mjs (capturas com Playwright), artifact.mjs (cópia para o claude.ai), preview.html
docs/                 GDD v1.0 original, registro de decisões, este documento
```

Princípios:
- **Regras separadas da tela.** `rules/battle.js` resolve o turno e devolve uma lista de eventos; `battle/battleScene.js` só reproduz.
- **Dados em tabelas.** Espécies, golpes, itens, mapas e falas são editados nos arquivos de `data/` e `world/scripts.js`.
- **Scripts como funções assíncronas.** Cada fala/evento é `async (g) => { await g.say(...); const c = await g.choose([...]); ... }`.
- **Arte procedural.** `gfx/creatures.js` desenha cada espécie em 3 vistas (frente, costas, perfil) num espaço de 64×64 unidades; `gfx/pixel.js` pixeliza, aplica a paleta e o contorno, e guarda quadros em cache.

### Estado salvo
`version, player {name, map, x, y, dir, xp, hp, money}, rep, clock (minutos), flags, party[], reserve[], memorial[], creatures {id: criatura}, inventory, habitats {id: registros de morte}, nextId, dex {seen, caught}, steps, settings, savedAt`.

Criatura: `id, sp, nick, level, xp, iv, ev, friendship, alive, sequela, owner, origin, moves [{id, pp}], hp, deathNote`.

### Como adicionar coisas
- **Nova espécie:** dados em `src/data/species.js`, função de arte em `src/gfx/creatures.js` (vistas front/back/side, adicionar em `ART` e `PALETTES`), entrada num habitat em `src/data/maps.js`.
- **Novo golpe:** `src/data/moves.js` + coreografia em `src/battle/effects.js` (campo `fx`).
- **Novo mapa:** linhas de texto em `src/data/maps.js` (legenda no topo do arquivo), prédios com `door` e `to`, interiores com `exit`.
- **Nova fala/evento:** função em `src/world/scripts.js` e `script: 'nome'` no NPC ou objeto.

---

## 6. Ainda não implementado

| Sistema | Fonte no GDD (Parte II) |
|---|---|
| Sindicato criminoso, batalha hostil, roubo após derrota (1 a 6 criaturas) | caps. 11, 15, 16 |
| Reação pessoal do protagonista (atacar humano/criatura, interceptação, fumaça, rendição) | cap. 15 |
| Casos de resgate, custódia, devolver/manter/libertar, recuperação de PV dos inimigos | caps. 16, 17 |
| Fome do protagonista e da equipe | cap. 19 |
| Acampamento | cap. 19 |
| Fabricação (portátil e em estação) | cap. 21 |
| Reputação com efeito em preços, faixas de atendimento e facções | cap. 18 |
| Lojas de criaturas | cap. 21 |
| Mais rotas, cidades, biomas e espécies; evolução | caps. 6, 8 |
| Reprodução e item de aprimoramento genético | cap. 9 |
| Oito arenas com perfis por insígnia, conselho de quatro mestres, conspiração | caps. 5, 22 |
| Troca de golpe quando já tem 4 (hoje o 5º golpe é ignorado) | cap. 11 |
| Estados alterados (veneno, sono, etc.), clima, habilidades, itens equipados | cap. 11 |

## 7. Próximos passos sugeridos
1. **Etapa 3 do GDD:** um criminoso de lenço vermelho na estrada leste (novo mapa curto), batalha hostil, reação pessoal, roubo, retorno ao Posto, revanche com os mesmos indivíduos, resgate de uma criatura de terceiro e a escolha devolver/manter/libertar.
2. **Etapa 4:** fome, acampamento, fabricação básica (Laço, curativos, fumaça), reputação mudando preços do Posto fora da vila.
3. Mais conteúdo: segunda rota, novas espécies e evolução.

## 8. Problemas conhecidos
- Interiores têm laterais abertas (sem parede nas bordas).
- O apelido usa o mesmo campo de texto; em teclado, a tecla Z digita em vez de confirmar (use Enter).
- O jingle de vitória é cortado pela música do mapa.
- Fonte Pixelify Sans precisa de internet na primeira carga; sem ela usa fonte do sistema.
- O save do link do claude.ai e o do GitHub Pages são separados.

---
---

# PARTE II — GDD v1.0 original (íntegra)

# RPG de captura de monstros

Documento de design de jogo completo

Versão 1.0 • 24 de novembro de 2026

Projeto de Cássio de Alencar Teles Barreto

## Apresentação para uma nova equipe

Este documento especifica um RPG de captura de monstros para um jogador, com exploração em mundo aberto, batalhas por turnos, sobrevivência, consequências persistentes e escolhas morais. O destino inicial é Android, com prioridade para o Galaxy Z Fold 6 aberto. O protagonista é um órfão de guerra de 18 anos que começa pobre, conquista a confiança de uma pequena criatura e busca ascensão social. Ao descobrir uma conspiração, passa a enfrentar o conselho que controla a região para ocupar o posto de campeão.

O jogo combina o prazer de explorar, capturar, criar e desenvolver uma equipe com riscos concretos: criaturas podem morrer, criminosos podem roubar companheiros após uma derrota, a caça afeta a fauna e a reputação modifica o acesso a serviços. A preparação de reservas torna possível organizar resgates. A brutalidade deve produzir decisões e consequências compreensíveis, sem substituir a exploração e o vínculo com os companheiros.

Este GDD é autossuficiente. Nenhuma conversa anterior é necessária para interpretar suas regras. O título de trabalho é exclusivamente RPG de captura de monstros. Criaturas, pessoas, organizações, lugares, símbolos, efeitos visuais, interfaces e sons devem receber identidade própria. Os termos funcionais usados aqui identificam papéis de design; não são nomes definitivos do universo.

### Orientação para o Claude ou outra equipe executora

Leia o documento inteiro antes de propor mudanças ou programar. Trate os requisitos marcados como aprovados como decisões do autor. Não substitua o combate por turnos por combate em tempo real; não transforme encontros por passos em menus de coleta; não elimine a mortalidade, o roubo por inimigos, o resgate ou a ambiguidade das decisões. Preserve a proibição de o jogador roubar criaturas diretamente e a possibilidade de manter criaturas resgatadas de terceiros.

As propostas de especificação existem para tornar o projeto implementável, mas podem ser ajustadas com o autor. Valores do protótipo são referências de teste, não balanceamento definitivo. As pendências não autorizam inventar silenciosamente a solução da conspiração, novas facções canônicas ou conteúdo já supostamente aprovado. Se a implementação começar do zero, siga o recorte vertical e os testes de aceite deste documento; não dependa de código ou recursos gráficos anteriores.

### Convenções de autoridade

| Marcador | Significado | Como usar |
| --- | --- | --- |
| Aprovado | Decisão expressa do autor consolidada neste GDD | Preservar na implementação |
| Protótipo | Comportamento observado no recorte experimental 0.5 | Referência técnica e de teste, não promessa de campanha completa |
| Proposta | Especificação sugerida para preencher uma lacuna operacional | Implementar de forma configurável e apresentar para validação |
| Em aberto | Decisão ainda não tomada | Não apresentar como conteúdo definitivo |

## 1 Visão e experiência desejada

### Identidade do produto

**Aprovado.** RPG solo de captura de monstros, ambientado em uma região em reconstrução após uma guerra. Exploração vista de cima, pixel art, movimentação por passos e combate por turnos. O jogador monta uma equipe, administra recursos, estabelece relações e enfrenta uma ordem política corrompida. O projeto não depende de multiplayer, competição online ou monetização para funcionar.

O objetivo da experiência é fazer o jogador reconhecer o valor individual de cada companheiro. Perder uma criatura não deve ser apenas trocar um número; preparar uma reserva, retornar ao local de uma derrota e recuperar os mesmos indivíduos constitui um arco jogável. A identidade de cada criatura precisa persistir durante captura, depósito, roubo, resgate e desenvolvimento.

### Pilares de design

- Exploração contínua: andar, observar, conversar e descobrir caminhos produzem oportunidades, sem atalhos de teletransporte em listas de locais.
- Combate legível: cada comando, falha, reação, captura e consequência é mostrado em sequência com texto e animação.
- Risco persistente: morte e roubo têm peso, mas o jogador recebe sinais de perigo e meios de preparação e fuga.
- Escolhas com custos: devolver um resgatado pode sacrificar poder imediato em favor de reputação; caçar pode financiar suprimentos e reduzir a fauna.
- Mundo social reativo: boa reputação abre serviços e missões; má reputação cria outras oportunidades, sem bloquear todo o progresso.
- Vínculo e preparação: amizade, alimentação, treinamento, reservas e ferramentas importam tanto quanto o nível.

### Limites de interpretação

O protagonista não recebe uma criatura inicial de um pesquisador nem escolhe entre três presentes. A jornada não começa como uma excursão institucional para colecionar insígnias. Os oito desafios oficiais existem como requisito político e competitivo de acesso ao conselho final. Tornar-se campeão encerra a campanha principal; governar a região é assunto de um pós-jogo ainda não especificado.

## 2 Plataforma e escopo de entrega

### Plataforma principal

**Aprovado.** Android, com controle por toque e prioridade para o aparelho dobrável aberto. O jogo deve aproveitar a área útil da tela e oferecer direcional confortável, botão de interação, comandos de batalha e acesso aos menus. O HUD mantém informações do treinador e da equipe, mas não um histórico lateral de eventos.

**Proposta.** Funcionamento integral offline após a instalação, sem conta obrigatória. Builds de navegador e computador são ferramentas auxiliares de desenvolvimento e teste. O pacote Android deve ser instalável sem depender de uma versão anterior. Atualizações devem preservar saves quando compatíveis; instalação limpa começa uma nova campanha sem dados de demonstração.

### Três níveis de escopo

| Entrega | Conteúdo | Condição de conclusão |
| --- | --- | --- |
| Recorte vertical | Vila inicial, interiores, habitat próximo, companheiro inicial, inimigo criminoso, resgate, tratamento, reservas, fabricação e economia básica | Todos os ciclos centrais funcionam com arte original |
| MVP ampliado | Expansão dos sistemas aprovados, genética consultável, reprodução, item de aprimoramento e variedade de criaturas | Sistemas integrados e estáveis, com catálogo e extensão de mapa explicitados |
| Campanha principal | Região aberta, oito desafios oficiais, facções, revelação da conspiração e conselho de quatro mestres | É possível começar, progredir e tornar-se campeão |

**Em aberto.** O número final de espécies originais. Uma referência de escala é um catálogo de 151 criaturas; a adoção de 151 espécies originais é uma proposta de dimensionamento, não uma obrigação de reproduzir desenhos, famílias ou nomes existentes. Esse volume não deve ser confundido com o mínimo necessário para validar o jogo. O recorte experimental usa seis papéis de criatura e nove golpes.

O MVP deve incluir sequelas persistentes como teste desde cedo. Reprodução e aprimoramento genético fazem parte do objetivo funcional, mas a campanha completa exige um esforço de conteúdo separado. Não há prazo, orçamento ou equipe de produção fechados.

## 3 Universo e premissa narrativa

### Contexto do mundo

**Aprovado.** A guerra terminou aproximadamente dez anos antes da aventura. Há poucos adultos em comparação com uma sociedade estável, famílias desfeitas, infraestrutura em recuperação, criminalidade elevada e policiamento insuficiente. Humanos e criaturas participaram da violência. Criaturas continuam sendo usadas para trabalho, defesa, coerção e assassinato.

O tempo da guerra e suas implicações não devem ser explicados integralmente na abertura. A revelação mais clara desse passado aparece por volta do meio da campanha. Antes disso, ruínas, ausência de parentes, conversas interrompidas e serviços precários comunicam o contexto sem uma longa exposição inicial.

### Poder e desaparecimentos

Um conselho de quatro mestres controla a ordem competitiva e está corrompido. Líderes locais se dividem entre lealdade ao conselho, neutralidade e oposição. O campeão anterior desapareceu após conquistar o título. Uma pessoa que deveria assumir uma arena importante também está desaparecida ou pode estar trabalhando com o sindicato criminoso. O destino do antigo chefe desse sindicato é desconhecido.

O sindicato voltou a operar depois de uma derrota anterior. Ele dispõe de criaturas fortes, muitas obtidas por roubo, e não deve parecer uma sequência de adversários fracos e repetitivos. A relação exata entre seu retorno, os desaparecimentos e a corrupção do conselho é um eixo de mistério. **Em aberto:** culpados, motivações individuais, alianças secretas e desfecho específico desses desaparecimentos.

### Tom e violência

**Aprovado.** Mundo brutal, com morte, ferimentos e extração de materiais de criaturas. O tom admite violência gráfica em pixel art. **Em aberto:** intensidade visual, frequência, apresentação de cadáveres e opção para reduzir efeitos gráficos. A legibilidade dos estados nunca depende de sangue: texto, ícones e animações distinguem desmaio, sequela e morte.

## 4 Protagonista e abertura

### Ficha inicial

| Campo | Definição |
| --- | --- |
| Nome | Escolhido pelo jogador |
| Idade | 18 anos |
| Origem | Órfão de guerra, pobre, residente na vila inicial |
| Motivação inicial | Sobreviver, adquirir recursos e ascender socialmente |
| Motivação posterior | Descobrir a conspiração, derrubar o conselho e tornar-se campeão |
| Primeiro companheiro | Pequena criatura roedora, comum e inicialmente fraca |
| Rede de apoio | Limitada; construída por encontros, trabalhos e reputação |

### Aquisição do companheiro

**Proposta de encenação, já exercitada no protótipo.** O protagonista encontra um roedor faminto, divide uma porção de comida e intervém para protegê-lo. A criatura decide segui-lo. A aproximação ocorre no mapa e por diálogos, sem seleção abstrata de iniciais. O objetivo é estabelecer reciprocidade: o jogador ajuda primeiro e recebe companhia depois.

O vínculo inicial não torna a criatura poderosa ou imune às regras de sobrevivência. Ela precisa de comida, tratamento e treinamento. O primeiro trabalho fornece meios mínimos de captura e cuidado, sem transformar a pobreza inicial em um bloqueio insolúvel.

### Primeira sessão

**Proposta.** A sequência introdutória ensina movimento e interação, encontro com o roedor, uso do centro gratuito, trabalho simples, batalha selvagem, captura, depósito de uma reserva e identificação de uma vítima do sindicato. A ameaça criminosa fica acessível, mas recebe sinais claros de perigo. O jogador não deve ser forçado a perder sua única criatura para compreender o sistema de resgate.

Na vila vivem familiares envelhecidos e entristecidos pelos desaparecimentos do antigo campeão e do possível sucessor. Cada pessoa tem fala própria e função social reconhecível. Nomes, aparência e biografia detalhada serão criados para este universo.

## 5 Estrutura da campanha

### Arcos funcionais

**Proposta de organização.** O primeiro arco trata de sobrevivência, formação da equipe e descoberta da violência cotidiana. O segundo amplia as relações com cidades, arenas e facções, introduzindo evidências da corrupção. O terceiro revela a dimensão da guerra e dos desaparecimentos. O quarto reúne as condições de acesso ao conselho e conduz à disputa pelo título.

Essa estrutura não fixa uma ordem única de cidades. Missões locais podem ser concluídas em sequências diferentes. Evidências centrais usam pré-requisitos narrativos para preservar a compreensão do mistério, sem fechar artificialmente todo o mapa por nível.

### Condição de vitória

**Aprovado.** Obter oito insígnias oficiais é obrigatório para acessar o conselho de quatro mestres. Superar esse poder e assumir o posto de campeão encerra o jogo principal. A palavra “eliminar”, na finalidade política, significa remover o conselho do poder; a obrigatoriedade de matar cada integrante não está decidida.

**Em aberto.** Existência de um último adversário após o conselho, sequência exata dos confrontos finais, possibilidade de poupar os governantes e efeito da reputação no encerramento. Não se deve apresentar um pós-jogo de administração territorial como parte já definida.

### Missões

**Proposta.** Cada missão contém identificador, solicitante, pré-requisitos, objetivos, estados, recompensa, consequências e falas por estado. Estados mínimos: desconhecida, disponível, aceita, em andamento, pronta para conclusão, concluída ou encerrada por consequência. Missões de resgate vinculam os indivíduos roubados e o agressor responsável, sem substituir uma criatura por outra equivalente.

Recompensas devem ser concedidas uma única vez. Voltar a conversar pode repetir uma fala contextual, mas não repetir dinheiro, experiência ou reputação. A interface usa caixas de diálogo, marcadores discretos e uma lista de objetivos se necessária; não exige histórico de todas as falas.

## 6 Mundo aberto e exploração

### Organização espacial

**Aprovado.** Uma região contínua com cidades, rotas, habitats, interiores e áreas de risco. A vila inicial é maior que uma simples tela de três casas. Construções possuem fachadas diferentes, portas acessíveis e interiores funcionais. Casas, loja, centro de tratamento, áreas de trabalho e pontos de convivência comunicam uma comunidade em reconstrução.

O mapa regional terá identidade própria. O requisito é preservar a função de uma região conectada, com oito centros de desafios, e não uma geografia externa específica. **Em aberto:** nomes, quantidade de cidades adicionais, dimensão das rotas, biomas e desenho final das conexões.

### Movimento e colisão

**Aprovado.** O deslocamento é organizado por células, com interpolação visual entre elas. NPCs, paredes, árvores e mobiliário bloqueiam a passagem conforme sua geometria. Tentar andar contra um obstáculo não conta como passo concluído. Portas transferem o jogador para o interior correspondente e devolvem à posição correta na saída.

O botão A verifica o objeto à frente. Pode conversar com pessoas, ler placas, abrir um computador ou operar uma estação. Não abre uma lista genérica de ações quando não há alvo. Interações através de balcão devem identificar o atendente corretamente. A opção de selecionar “locais” para viajar é excluída.

### Seguidores e câmera

O companheiro segue o trajeto recém-percorrido pelo protagonista, com orientação e animação consistentes. Ao parar, mantém animação sutil e pode olhar para o jogador. Não atravessa uma parede para ocupar um ponto arbitrário. **Proposta:** não bloquear a própria passagem do jogador; em corredores estreitos, reposicionar segundo o caminho válido. A câmera acompanha o protagonista, respeita limites do mapa e não corta quadros de personagens.

## 7 Encontros e população dos habitats

### Gatilho por passos

**Aprovado.** Encontros selvagens são sorteados ao completar passos em áreas de encontro, como vegetação alta. Ficar parado, abrir menus ou empurrar uma parede não gera batalhas. Não existe escolha “batalhar ou recolher recursos” ao entrar na vegetação. A possibilidade de encontro é consequência da exploração.

**Protótipo.** Há três passos iniciais de carência e, depois, 16% de chance por passo elegível de tentar um encontro. O sorteio seguinte usa a população disponível. Esses números são configuráveis e não constituem uma frequência definitiva.

### Depleção por espécie

Cada habitat tem uma chance-base por espécie. Cada morte de uma espécie naquele habitat reduz sua chance em **1 ponto percentual por 12 horas do jogo**. A redução é por ponto percentual absoluto, não por 1% relativo. A chance nunca fica negativa. A parcela removida vira ausência de encontro e não é redistribuída entre as outras espécies.

**Proposta de representação.** Registrar cada morte com espécie, habitat e horário de expiração. Para uma espécie s: chanceAtual(s) = máximo(0, chanceBase(s) − mortesAindaAtivas(s)). Cada registro expira independentemente. A morte fora de um habitat selvagem não reduz automaticamente a população de uma rota sem relação com o evento.

| Exemplo apenas didático | Chance inicial | Mortes ativas | Chance restante |
| --- | --- | --- | --- |
| Ave comum | 50% | 12 | 38% |
| Roedor comum | 30% | 7 | 23% |
| Ave territorial | 10% | 10 | 0% |
| Ave adulta rara | 5% | 5 | 0% |
| Roedor adulto raro | 5% | 5 | 0% |
| Faixa vazia | 0% | Não se aplica | 39% |

No exemplo, 39% dos sorteios de população não encontram criatura. Quando todas as chances chegam a zero, o habitat fica temporariamente vazio. A composição acima não define a primeira rota. Desmaiar, capturar e fugir não causam a penalidade de morte; outros efeitos populacionais dessas ações estão em aberto.

## 8 Criaturas e composição da equipe

### Espécie e indivíduo

Uma espécie define aparência, tipos, atributos-base, crescimento, golpes compatíveis, recursos e condições de reprodução. Um indivíduo possui identificador único, nível, experiência, PV, variações genéticas, treinamento, amizade, alimentação, ferimentos, proprietário e histórico de custódia. Dois indivíduos da mesma espécie não são intercambiáveis para resgate e devolução.

**Aprovado.** Até seis criaturas acompanham o jogador. As reservas ficam em um sistema de armazenamento acessado pelo computador físico do centro de tratamento. Reservas armazenadas não consomem comida. Uma criatura morta não volta ao estado vivo por depósito, retirada, cura ou recarregamento do jogo.

### Captura e armazenamento

**Aprovado.** O jogador pode capturar selvagens. Não pode capturar criaturas pertencentes a outro treinador como forma de roubo. Criaturas libertadas de criminosos entram em um fluxo de resgate e custódia, que permite devolver, manter ou liberar quando aplicável.

**Proposta, compatível com o protótipo.** Quando a equipe está cheia, uma captura é enviada à reserva e o texto informa esse destino. Retirar ou depositar continua exigindo o computador. O transporte automático de uma captura não equivale a poder acessar a reserva em qualquer lugar.

### Dados mínimos de espécie

**Proposta.** Catálogo com identificador neutro, nome original, família evolutiva, tipos, atributos-base, curva de XP, dificuldade de captura, faixa de habitat, lista de golpes por nível, manuais compatíveis, recursos, ferramenta de extração, sprites por direção e animações de batalha. Evolução, famílias e critérios específicos não estão desenhados. Nenhuma forma deve ser criada apenas como cópia visual de uma criatura externa.

## 9 Atributos genética e treinamento

### Atributos de combate

**Aprovado.** PV, ataque, defesa, ataque especial, defesa especial e velocidade. Ataque e defesa são usados por golpes físicos; ataque especial e defesa especial por golpes especiais. Velocidade participa da ordem do turno e da chance de uma criatura interceptar um ataque contra seu treinador.

**Aprovado.** Variações genéticas e esforço de treinamento devem ser consultáveis na ficha. O jogador não precisa deduzir esses valores por ferramentas externas. Usam-se aqui as abreviações IV para valor individual e EV para esforço de treinamento, como rótulos técnicos de atributos, não nomes de conteúdo do universo.

### Modelo matemático de referência

**Protótipo.** IV varia de 0 a 31 por atributo. Para nível L, atributo-base B, valor individual I e esforço E: baseCalculada = piso((2 × B + I + piso(E/4)) × L / 100). PV máximo = baseCalculada + L + 10. Os demais atributos = baseCalculada + 5. Uma sequela afeta depois o atributo correspondente.

**Proposta.** Para o conjunto completo, limitar EV a 252 por atributo e 510 no total, com validação em todo ganho e importação de save. A contribuição é piso(E/4). A natureza ou temperamento modificador de atributos, o teto de nível e a curva de crescimento por espécie precisam de decisão. Não presumir que esses sistemas estão completos no protótipo.

### Reprodução e aprimoramento

**Aprovado.** Reprodução e um item raro de aprimoramento genético fazem parte do projeto. **Em aberto:** compatibilidade entre espécies, herança de atributos e golpes, instalações, tempo, custo, sexo ou outros critérios reprodutivos, limite de filhotes e efeitos do item raro.

**Proposta.** Separar valor genético herdável de valor efetivo aprimorado. Assim, o item melhora o uso em combate sem alterar silenciosamente a reprodução. A reprodução deve exigir recursos e tempo, sem depender de alimentação das reservas armazenadas: o custo pertence ao serviço reprodutivo. Essa distinção precisa ser validada antes de implementar o sistema.

## 10 Amizade e obediência

**Aprovado.** Criaturas com menor amizade têm maior chance de ignorar comandos. Resgatados começam com amizade baixa, mesmo quando o jogador decide mantê-los. Usar a criatura em combate, oferecer alimentos e itens apropriados melhora o vínculo. Deixá-la desmaiar diminui a amizade, além de expô-la à morte e a sequelas.

O jogador precisa entender uma desobediência: a caixa de texto informa que a criatura hesitou ou não obedeceu. Não apresentar uma ação ignorada como botão quebrado. **Proposta:** mostrar a amizade por valor e descrição, com a probabilidade de desobediência disponível na ficha. A punição deve criar trabalho de vínculo, sem tornar um resgatado permanentemente inútil.

**Protótipo.** Amizade usa escala de 0 a 100. Abaixo de 40, a chance de ignorar é (40 − amizade)/140; a partir de 40, essa regra não produz falha. Uma concessão de XP após combate aumenta amizade em 2; desmaiar reduz em 8; alimentar pode aumentar em 1. Capturados começam com 55 e o resgatado de exemplo com 20. Todos esses valores são parâmetros experimentais.

**Em aberto.** Limites por intervalo de alimentação, ações de vínculo fora de combate, influência de maus-tratos, evolução por amizade e efeito de manter uma criatura que possuía outro dono. Evitar ciclos triviais em que alimentar repetidamente em um menu neutraliza todas as consequências sem custo relevante.

## 11 Combate por turnos

### Modos de confronto

| Modo | Morte de criatura | Roubo pelo adversário | Reação física do protagonista |
| --- | --- | --- | --- |
| Selvagem | Possível após queda a zero PV | Não | Regra específica para esgotamento da equipe em aberto |
| Oficial regulamentado | Proibida; desmaio e sequela são possíveis | Não | Não faz parte do desafio oficial |
| Hostil contra criminoso | Possível | Sim, somente após derrota do jogador | Disponível quando não há criatura apta na equipe em campo |
| Outros treinadores | Depende de sua classificação explícita | Apenas se pertencerem a grupo autorizado a roubar | Aplicação do sistema pessoal depende do tipo de confronto |

**Aprovado.** Batalhas mantêm a estrutura de seleção de comandos e resolução por turnos. O motor deve contemplar regras modernas de categorias de dano, afinidades, precisão, prioridade, velocidade, aprendizado e manuais de técnicas. As fórmulas e tabelas deste projeto devem ser documentadas de forma explícita para permitir implementação independente e resultados verificáveis.

### Comandos e sequência

**Proposta.** Menu principal: lutar, mochila, equipe e fugir. Lutar abre os golpes disponíveis com tipo, categoria, poder, precisão e usos restantes quando esse sistema for implementado. Trocar, usar item e tentar captura consomem uma ação, salvo regra específica explicitamente indicada. O número final de golpes equipados é proposto em quatro; o protótipo usa dois por espécie.

A ordem básica é prioridade, depois velocidade e, em empate, sorteio. Um ataque prioritário não deve ser ordenado apenas pela velocidade. A resolução verifica obediência, condição de agir, acerto, dano, efeitos, queda, morte ou sequela e próximos participantes. Uma criatura incapacitada antes de agir não executa sua ação pendente. O jogador não pode enviar comandos extras enquanto o turno ainda está sendo mostrado.

### Cálculo de dano de referência

**Protótipo.** Para nível L, poder P, ataque relevante A e defesa relevante D: danoBase = piso(piso((piso(2L/5) + 2) × P × A / D) / 50) + 2. Aplica-se crítico de 1,5, quando houver, arredondado para baixo; depois um inteiro aleatório entre 85 e 100 dividido por 100. A afinidade entre o tipo do usuário e o golpe multiplica por 1,5, com empate decimal arredondado para baixo. Aplicam-se as afinidades do alvo, multiplicadas entre si para dois tipos. Fome extrema reduz o resultado em 15% no recorte atual. Dano não imune tem mínimo 1; imunidade gera 0.

**Proposta.** Manter essas etapas como funções testáveis e configurar a tabela completa. Precisão, imunidade, crítico, proteção e modificadores devem emitir mensagens corretas. O protótipo usa chance básica de crítico de 1 em 24, mas não implementa o conjunto completo de estágios, clima, habilidades, objetos equipados e condições. Esses componentes exigem especificação própria antes de anunciar um motor completo.

## 12 Captura e apresentação das batalhas

### Fluxo de captura

O protagonista lança um dispositivo de captura; a trajetória é mostrada; a criatura é absorvida; o dispositivo realiza a sequência de tentativa; o resultado é comunicado. Em falha, a criatura reaparece e o turno continua, incluindo a reação adversária quando cabível. Em sucesso, mostram-se registro da captura, destino na equipe ou reserva e possíveis recompensas.

**Protótipo.** A chance simplificada é 0,45 + 0,50 × (1 − PV atual/PV máximo), limitada naturalmente a 45–95% para o intervalo válido de PV. Ela não representa a fórmula definitiva. **Em aberto:** dificuldade por espécie, qualidade dos dispositivos, influência de estados, número de oscilações e probabilidades exatas. A sequência visual não pode prometer chances diferentes das calculadas.

### Eventos em ordem

**Aprovado.** Entrada do treinador, envio da criatura, ataques, tentativas de captura, falhas, dano, desmaio, morte, ganho de XP e mudanças de nível têm apresentação própria. Textos importantes permanecem até confirmação por A ou Continuar. Animações intermediárias podem avançar automaticamente. O jogador precisa saber se perdeu PV por um ataque após a captura falhar, por um estado ou por outra causa.

**Proposta.** A batalha mantém uma fila de eventos. Cada evento contém ator, alvo, mensagem, efeito visual e alteração correspondente. Um golpe só exibe dano depois de seu impacto; uma morte nunca aparece antes do golpe que a causou. A simulação pode resolver o turno antecipadamente, mas a tela deve reproduzir estados intermediários coerentes.

### XP visível

**Aprovado.** A barra de experiência fica abaixo da barra de PV das criaturas do jogador. Após derrotar um adversário, ela se preenche com animação. Se alcançar um nível, completa o trecho, anuncia a subida e aplica o saldo à barra seguinte; repete o processo para múltiplos níveis. A barra da batalha e a do HUD precisam concordar. Fechar o aplicativo durante essa animação não pode duplicar XP nem perder o saldo.

## 13 Desmaio morte e sequelas

### Estados distintos

**Aprovado.** Desmaio é incapacidade temporária com possibilidade de tratamento. Morte é irreversível para a criatura. Sequela é uma limitação persistente que continua após o fim da batalha, mas pode ser totalmente curada em um centro de tratamento. Assim, a palavra “permanente” não significa incurável neste projeto; significa que o efeito não desaparece sozinho ao terminar o confronto.

Ao chegar a zero PV em combate com mortalidade habilitada, avalia-se risco de morte. A chance aumenta com a diferença de níveis e com a força do ataque em relação aos PV que restavam. Um golpe extremamente poderoso de uma criatura muito superior contra uma criatura fraca pode chegar a 95% de risco. Desafios oficiais ignoram a rolagem de morte, independentemente do dano.

### Fórmula experimental

**Protótipo.** Excesso = máximo(0, danoCalculado − PV antes do golpe) / PV máximo. Diferença = máximo(0, nível do atacante − nível da vítima). Probabilidade de morte = mínimo(0,95; 0,01 + 0,55 × excesso + 0,012 × diferença + bônus por sequela). O bônus por sequela existente é 0,04. O dano calculado, antes de limitar a perda aos PV restantes, precisa ser preservado para esse cálculo.

Se sobreviver e ainda não tiver sequela, a probabilidade experimental de adquirir uma é mínimo(0,65; 0,04 + 0,32 × excesso + 0,015 × diferença). O recorte escolhe entre limitação de PV máximos, ataque ou velocidade, com redução de 10%. **Em aberto:** catálogo final, acúmulo, partes do corpo, tratamentos parciais e limites. Esses números devem ser calibrados para evitar que toda queda inicial vire uma perda desproporcional.

### Comunicação e persistência

**Aprovado.** A caixa de diálogo informa de forma inequívoca “desmaiou”, “sobreviveu com sequela” ou “morreu”. A criatura morta deixa de poder lutar, ser tratada ou reproduzir. O evento causa salvamento automático. **Proposta:** manter um registro consultável de companheiros perdidos, sem reintroduzir histórico lateral de falas; detalhes desse memorial não são obrigatórios para o primeiro recorte.

## 14 Vida e progressão do protagonista

**Aprovado.** O protagonista possui nível, PV, atributos e alimentação. Recebe XP junto com as criaturas, por missões e por matar NPCs. A existência dessa recompensa não elimina as consequências sociais de matar. Resoluções não letais também podem conceder recompensas de missão; os valores relativos precisam de balanceamento.

| Atributo do protagonista | Função | Fórmula do protótipo |
| --- | --- | --- |
| Nível | Progressão geral | 1 + piso(XP acumulada/55) |
| PV máximos | Resistência pessoal | 40 + 5 × nível |
| Ataque | Dano em confronto pessoal | 8 + 2 × nível |
| Defesa | Redução do dano recebido | 6 + nível |
| Velocidade | Disputa de interceptação e ações | 8 + nível |
| Alimentação | Recurso de sobrevivência | Escala de 0 a 100 |

As fórmulas acima não são regras definitivas de progressão. **Em aberto:** distribuição manual de pontos, talentos, equipamentos defensivos, limite de nível e condições humanas além de PV e fome. Não presumir uma árvore de classes já aprovada.

### Derrota do protagonista

**Aprovado.** Sua morte produz fim de jogo e permite retornar ao ponto salvo anterior. Morte de criaturas e roubo produzem salvamento obrigatório para impedir que um simples reinício desfaça essas consequências. O esgotamento definitivo de equipe e reservas também pode encerrar a campanha.

**Protótipo.** A retomada restaura posição e PV do protagonista, preservando mortes, roubos, dano persistente no inimigo e recursos gastos. **Proposta de regra técnica para a campanha:** combinar um ponto de retomada com um registro de consequências irreversíveis. **Em aberto:** se dinheiro, tempo e consumíveis não ligados a esses eventos devem retroceder. A interface precisa explicar exatamente o que foi mantido, sem prometer restauração integral de um save antigo.

## 15 Confronto pessoal após a derrota

### Momento de disponibilidade

**Aprovado.** O ataque direto do jogador a um treinador só fica disponível quando ele não possui criatura apta na equipe em campo. Reservas guardadas não entram espontaneamente na batalha. A reação ocorre antes de consolidar a derrota e o eventual roubo, com opções de reagir, fugir por um recurso disponível ou render-se.

O jogador escolhe atacar o humano ou a criatura adversária. Se mirar o humano, uma criatura inimiga apta pode interceptar. Um adversário desmaiado ou morto não protege o treinador. A chance depende da velocidade do protagonista em relação à da criatura e normalmente favorece a criatura.

### Interceptação e revide

**Protótipo.** Probabilidade = velocidade da criatura / (velocidade da criatura + velocidade do protagonista), limitada ao intervalo de 5% a 95%. Sem defensor apto, a chance é zero. O recorte informa a probabilidade na caixa de escolha. O ataque usa faca se disponível e mãos caso contrário. Após a ação, o inimigo pode revidar e matar o protagonista.

**Proposta.** A fórmula de dano humano deve ser separada da fórmula de golpes das criaturas. Armas, alcance e estados precisam de dados próprios. Dispositivo elétrico de imobilização pode impedir temporariamente o roubo; duração, precisão, alvos resistentes e funcionamento contra vários adversários estão em aberto. A bomba de fumaça é um recurso de fuga, não dano disfarçado.

### Resolução

Vencer ou matar o criminoso permite recuperar os indivíduos que ele guarda. Se for incapacitado, uma escolha de poupá-lo ou matá-lo pode ocorrer por diálogo. Ambas precisam respeitar resgate e custódia; o efeito moral da execução é separado da vitória. **Protótipo:** combate pessoal existe em um confronto específico, não em todos os NPCs. Sua expansão requer classificar quais encontros permitem o sistema.

## 16 Crime roubo e resgate

### Regras de roubo

**Aprovado.** Todo integrante combatente do sindicato pode roubar. O gatilho é a derrota do jogador para ele; não basta aproximar-se ou receber um golpe. A quantidade é aleatória de uma a seis criaturas, limitada aos indivíduos presentes e elegíveis na equipe. O criminoso não acessa remotamente as reservas do computador. O jogador não possui ação equivalente de roubar criaturas de treinadores.

**Proposta de limite operacional.** Sortear uniformemente um inteiro entre 1 e mínimo(6, quantidade elegível). Mortos não são transferidos como companheiros recuperáveis. O sorteio de quais indivíduos são levados também deve ser persistido. A elegibilidade de criaturas já resgatadas em custódia precisa ser definida sem apagar seus proprietários originais.

### Sinais e preparação

**Aprovado.** Emboscadas devem oferecer oportunidades de percepção, fuga ou reação. Relatos de vítimas, presença de vigias, falas ameaçadoras e mudanças no ambiente são sinais possíveis. Os criminosos usam equipes fortes e variadas. Uma derrota pode ser evitada por leitura do risco, itens e reserva bem preparada, embora não exista garantia de vitória.

O roubo gera salvamento automático. Cada criatura mantém ID, atributos, amizade, nome, proprietário e condição. O mesmo agressor fica associado ao caso. Recuperar uma nova criatura igual não resolve o resgate do indivíduo roubado.

### Retorno e resgate

Ao ser derrotado sem morrer, o protagonista sofre uma retirada de emergência e retorna ao centro. Se as seis criaturas forem levadas, precisa retirar ao menos uma reserva no computador físico para continuar. Sem equipe e sem reservas recuperáveis, ocorre fim de jogo. **Proposta:** criaturas desmaiadas ainda pertencentes ao jogador podem ser tratadas; não equivalem a ausência definitiva de criaturas.

O jogador encontra o mesmo agressor e o enfrenta novamente. Derrotá-lo ou matá-lo recupera os seus companheiros e permite libertar criaturas de terceiros que ele mantinha. O resgate é imediato após a neutralização, sem exigir uma hipótese adicional de desaparecimento do corpo ou do inventário. Destino e movimento dos criminosos no mundo completo estão em aberto; as pistas devem continuar suficientes para localizá-los.

## 17 Custódia devolução e recuperação inimiga

### Criaturas de terceiros

**Aprovado.** Um resgatado pode ser usado pelo jogador ou devolvido ao proprietário. Devolver melhora a reputação. Manter uma criatura valiosa oferece poder imediato e cria o dilema moral. Libertá-la na natureza pode conceder um aumento menor de reputação. NPCs fornecem pistas como descrição do agressor, lugar e criatura levada.

**Proposta.** A ficha marca a origem e o proprietário conhecido. A decisão de manter não apaga esse vínculo histórico. Recompensas de devolução só são liberadas com o indivíduo correto e uma vez por caso. Criaturas pertencentes ao jogador voltam para ele sem uma taxa moral artificial por “mantê-las”.

### Persistência do adversário

**Aprovado.** O dano deixado na equipe adversária pode persistir até a revanche. Entretanto, existe chance de recuperação parcial ou total, incluindo criaturas desmaiadas. Mortos permanecem mortos. A cura total significa a equipe sobrevivente inteira recuperada, não a recriação de indivíduos mortos.

**Protótipo.** A cada janela de uma hora do jogo fora do confronto: 40% de chance de nenhuma recuperação, 35% de recuperação parcial e 25% de recuperação total. A parcial adiciona entre 25% e 50% dos PV máximos de cada sobrevivente e pode levantar desmaiados. A total restaura todos os sobreviventes. O recorte também remove sequelas dos sobreviventes quando ocorre cura; essa abrangência é parâmetro de teste.

**Proposta.** Salvar momento da próxima janela e resultado do sorteio, evitando nova rolagem ao reabrir o aplicativo ou entrar e sair do mapa. Aplicar a regra a outros treinadores persistentes por configuração. Uso de serviços, suprimentos, local de repouso e intervalo de cura poderão diferenciar facções. Não criar substituição automática de mortos sem uma regra explícita de recrutamento.

## 18 Reputação regional e facções

### Estrutura

**Aprovado.** Reputação tem consequências materiais. Boa reputação libera missões, descontos e tratamento gratuito em determinadas condições. Reputação muito ruim pode impedir compras e até entrada em centros civis. O submundo e outras facções oferecem vantagens e alternativas para que uma trajetória negativa continue jogável.

**Proposta.** Separar reputação civil regional, em escala de 0 a 100, de relações com facções. Uma execução pode agradar um grupo e prejudicar outro. Acesso a um serviço consulta a região e a organização responsável. Não tratar todos os observadores como uma consciência moral global. **Em aberto:** testemunhas, propagação de notícias, reputação desconhecida em outra região, esquecimento e identidades clandestinas.

### Serviços civis

| Reputação civil | Tratamento fora da área introdutória | Situação |
| --- | --- | --- |
| 80 a 100 | Gratuito | Faixa aprovada como referência |
| 50 até abaixo de 80 | Barato | Preço exato em aberto |
| 20 até abaixo de 50 | Caro | Preço exato em aberto |
| Abaixo de 20 | Recusa de entrada ou atendimento | Alternativa no submundo obrigatória |

**Proposta de fronteira para teste:** o valor exatamente 20 ainda permite tratamento caro; a recusa começa abaixo de 20. O centro da vila inicial começa aberto e gratuito. **Proposta de exceção introdutória:** manter sua disponibilidade mesmo com reputação baixa durante o recorte, até haver uma alternativa completa de atendimento clandestino. A duração dessa proteção na campanha precisa ser validada.

### Fontes de variação

**Aprovado.** Matar um selvagem reduz a reputação em 0,1. Dez mortes equivalem a um ponto. É possível compensar caça moderada com resgates e missões. Caça excessiva pode conferir reputação de caçador e reduzir a fauna. A marca de caçador ainda não tem limiar definido.

**Protótipo.** Devolver um resgatado concede +8; libertar concede +2; manter o resgatado de terceiro aplica −6. Poupar o criminoso incapacitado concede +0,5; matá-lo aplica −2. Esses valores não fixam a moralidade universal nem a tabela final de todos os crimes. **Em aberto:** matar civis, agentes corruptos, inimigos de facções, autodefesa e violência testemunhada.

### Benefícios de baixa reputação

**Proposta.** Contratos clandestinos, serviços médicos discretos, mercadores especializados, melhores ofertas para certos materiais e acesso a informações proibidas. O sindicato e outros grupos podem favorecer um personagem temido sem necessariamente tratá-lo como aliado. Nomes, quantidade e agendas das facções adicionais ainda não existem como cânone. Cada rota social precisa oferecer cura, suprimentos e oportunidades de renda suficientes para continuar a campanha.

## 19 Tratamento sobrevivência e acampamento

### Centros de tratamento

**Aprovado.** Tratamento completo restaura PV, remove estados tratáveis, recupera desmaiados e cura sequelas. Mortos não ressuscitam. Fora da exceção inicial, preço e disponibilidade dependem da reputação local. A conversa com o atendente ocorre em caixa de diálogo e a cura possui animação visível, com a equipe representada na máquina ou instalação.

O computador de reservas é um objeto separado dentro do centro. Conversar com o atendente não equivale a abrir reservas. A confirmação do tratamento mostra custo e efeito antes do pagamento. A aplicação da cura e a cobrança devem ser salvas juntas para não cobrar novamente após reiniciar durante a animação.

### Alimentação

**Aprovado.** Protagonista e equipe ativa precisam de comida. Reservas armazenadas não consomem recursos. Alimentos podem recuperar alimentação e favorecer amizade; não devem curar qualquer lesão automaticamente. **Em aberto:** dietas por espécie, deterioração, peso, fome letal e frequência definitiva de consumo.

**Protótipo.** Alimentação usa escala de 0 a 100 e cai dois pontos por hora do jogo para o protagonista e cada criatura ativa. Uma porção melhora os indicadores de alimentação. Fome extrema reduz o dano da criatura em 15%. Esses parâmetros servem ao teste; não significam que todas as espécies terão o mesmo consumo na versão completa.

### Acampamento e retirada de emergência

**Aprovado.** O jogador pode acampar usando recursos para recuperar parte dos PV e, conforme a qualidade do recurso, certos estados negativos. Materiais melhores produzem tratamento melhor. Centro continua sendo o serviço completo que trata sequelas.

**Proposta.** Acampamento apenas em área permitida e fora de batalha, com indicação de tempo e custo. Recuperação, consumo e passagem de tempo são uma transação única. A retirada após derrota leva ao centro, mas não concede silenciosamente uma cura completa gratuita onde o serviço é pago. O tratamento mínimo de emergência e eventual dívida precisam de regra explícita. O protótipo contém uma solução de estabilização a crédito no atendimento alternativo; a economia final está em aberto.

## 20 Materiais abate e extração

### Duas camadas de recompensa

**Aprovado.** Toda criatura adversária derrotada concede algum material apropriado à espécie. O material comum não exige matar. Uma ave pequena, por exemplo, fornece de uma a três penas. Se morrer e o jogador usar a ferramenta adequada, pode fornecer também um bico. A maioria dos materiais serve para venda; apenas os itens marcados em receitas podem ser usados em fabricação.

**Proposta de proteção contra erro de resultado:** a queda de um companheiro do jogador não deve abrir a tela de loot de vitória do adversário. Ataques com ambos os lados incapacitados precisam resolver quem caiu, quem recebe XP e quais materiais são elegíveis separadamente. Materiais em desafios oficiais não autorizam abate nem extração de criaturas dos participantes.

| Resultado do confronto | Material comum | Material adicional | Efeito da morte |
| --- | --- | --- | --- |
| Selvagem desmaia e é poupado | Sim, uma concessão | Não | Sem penalidade de morte |
| Selvagem desmaia e o jogador o mata | Sim, uma concessão | Sim, com ferramenta adequada | −0,1 de reputação e redução do habitat uma vez |
| Selvagem morre durante a batalha | Sim, uma concessão | Sim, se houver extração adequada | Penalidade já aplicada na morte |
| Captura de um selvagem | Não é derrota para esta tabela | Pode fornecer recurso natural próprio | Sem abate |

Extrair de uma criatura que já morreu não a mata novamente e não aplica uma segunda penalidade. O resultado material final pode ser igual nos dois caminhos letais; a diferença é que, no desmaio, ainda havia a escolha de preservar a vida. Cada camada tem sua própria marca de concessão para evitar duplicação ao reabrir a caixa ou o aplicativo.

### Ferramentas e recursos naturais

**Aprovado.** Lâmina de extração para tecidos e materiais orgânicos; ferramentas mais fortes, como picareta, para criaturas de estrutura mineral resistente. **Em aberto:** categorias exatas, durabilidade, nível mínimo, qualidade, falha e desgaste. O botão deve informar a ferramenta faltante, sem conceder extração impossível.

Capturas podem render recursos naturalmente carregados ou produzidos, como pérola de uma criatura de concha ou ovo de uma espécie produtora apropriada. Isso não implica que toda captura gere item. A tabela de espécie deve distinguir recurso carregado, material comum de derrota e material extra de abate.

## 21 Fabricação comércio e economia

### Fabricação portátil e instalações

**Aprovado.** Itens básicos são fabricados pelo próprio jogador e não exigem uma bancada fixa. Itens avançados dependem de construção ou instalação apropriada. O comando Criar apresenta receitas, ingredientes, quantidade disponível, resultado e restrição de local. Itens sem receita não viram ingredientes universais.

**Proposta.** A receita contém ID, resultado, quantidade, lista de ingredientes, ferramenta, estação exigida e condições de desbloqueio. Consumir e conceder em uma única operação. Falha de salvamento deve ser sinalizada; o jogador não deve perder ingredientes sem receber o resultado.

### Receitas experimentais

| Receita | Ingredientes | Local | Natureza |
| --- | --- | --- | --- |
| Dois dispositivos básicos de captura | Uma peça de fabricação | Portátil | Protótipo |
| Um curativo vegetal | Duas folhas apropriadas | Portátil | Protótipo |
| Um curativo improvisado | Uma peça e uma porção | Portátil | Protótipo |
| Uma bomba de fumaça | Duas peças e uma cinza apropriada | Estação avançada | Protótipo |

As receitas não fixam a química ou os materiais finais do universo. Servem para testar a separação entre venda, consumo e fabricação. **Em aberto:** progressão artesanal, descoberta de receitas, construção pelo jogador e custo das instalações avançadas.

### Fluxos econômicos

Entradas de dinheiro: venda de materiais, trabalhos, missões e recompensas de confronto quando definidas. Saídas: comida, captura, tratamento pago, ferramentas, serviços e insumos. O jogador precisa conseguir financiar atividade básica por caça moderada sem que todo o sistema exija extermínio contínuo.

**Aprovado.** Haverá lojas que vendem criaturas. **Em aberto:** procedência, legalidade, catálogo, preços, amizade inicial, documentos e fiscalização. Comprar não equivale a liberar o jogador para roubar. Uma loja ligada ao submundo pode participar de dilemas narrativos, mas sua conduta específica não está decidida.

**Proposta de avaliação.** Medir saldo por sessão, custo de uma derrota, tempo para montar reserva e quantidade de abates necessária para tratar uma sequela. Revisar preços junto com taxas de morte e crescimento. Evitar que fabricar e revender a mesma receita gere dinheiro infinito sem recurso limitado.

## 22 Arenas oficiais e dificuldade

**Aprovado.** Há oito insígnias de desafios oficiais. O jogador pode buscar arenas em ordem variável, e cada líder usa uma equipe baseada no número de insígnias que o jogador já possui. O alinhamento político de cada líder afeta sua participação na história: leal ao conselho, neutro ou opositor.

**Proposta.** Preparar oito perfis de dificuldade por arena, correspondentes a zero até sete insígnias prévias. Cada perfil especifica quantidade de criaturas, níveis, golpes, itens e comportamento. Não basta aumentar PV de uma equipe idêntica. A identidade temática do líder se mantém, mas suas respostas táticas evoluem.

Ao iniciar o desafio, congelar o perfil escolhido até seu fim. Recarregar ou trocar criaturas não deve sortear uma equipe mais fraca. O perfil não deve se basear secretamente apenas no nível mais alto do jogador, pois o critério aprovado é a quantidade de insígnias.

### Segurança dos desafios

**Aprovado.** Confrontos oficiais geram desmaios e podem gerar sequelas, mas não morte. A apresentação comunica esse regime antes do combate. **Em aberto:** tratamento após o desafio, taxa de inscrição, repetição de recompensas, restrições de itens, formato dos confrontos e regras dos duelos finais contra o conselho.

**Proposta.** Vencer a mesma arena novamente não concede uma segunda insígnia. Recompensas repetíveis devem ser separadas do marco narrativo. O acesso ao conselho consulta oito insígnias distintas. O jogo pode oferecer treino e revanche, mas esses sistemas não podem produzir crescimento sem custo de forma a anular o restante da campanha.

## 23 Interface controles e diálogos

### Organização da tela

**Aprovado.** A área principal mostra mapa ou batalha; os controles ficam confortáveis e afastados; o HUD lateral preserva treinador e equipe. Mostrar PV do protagonista, nível, alimentação, dinheiro e reputação pertinente. Cada criatura mostra nome, nível, PV, XP e condição. A ficha detalhada apresenta atributos, genética, treinamento e amizade.

Não há histórico lateral de eventos. Conversas, combate, cura, resgate e escolhas usam caixas integradas à área do jogo, sem pop-up central com fundo escurecido. Menus de equipe, mochila e fabricação podem ocupar essa área em uma tela própria, mantendo o mesmo padrão visual e navegação.

### Entrada e acessibilidade

**Proposta.** Direcional com repetição ao segurar, A para interagir e avançar, comando de voltar claramente separado e botões de menu com área mínima de toque de 48 dp. Bloquear duplo disparo por toque prolongado em escolhas de consequência. Em teclado, permitir setas, teclas alternativas de movimento, confirmar e cancelar, como apoio ao desenvolvimento.

O texto pode ser acelerado ou completado pelo primeiro toque; o toque seguinte avança. Escolhas destrutivas exigem rótulo claro, não uma opção genérica “OK”. Morte, roubo, valores e estados têm texto além de cor. Velocidade de texto, volume, vibração e redução de flashes são propostas de acessibilidade.

### Adaptação ao aparelho dobrável

**Proposta.** Layout responsivo por área útil, sem depender de uma resolução fixa. No aparelho aberto, manter HUD lateral sempre que houver largura suficiente; em largura reduzida, acomodá-lo em painel acessível sem diminuir os controles abaixo do tamanho legível. Recalcular orientação e viewport ao dobrar, rotacionar ou retornar do segundo plano, preservando batalha e diálogo. Validar em dispositivo real, não apenas em imagem de tela.

## 24 Direção de arte e animação

### Linguagem visual

**Aprovado.** Pixel art com cenário organizado por tiles, criaturas reconhecíveis pela silhueta e animações por sprites. O mundo deve parecer um RPG de captura de monstros, com vegetação legível, construções variadas, interiores, pessoas e objetos coerentes. O clima pós-guerra aparece no desenho e na narrativa, sem tornar toda a interface escura e ilegível.

**Proposta de produção.** Escolher uma resolução lógica e uma grade consistente; escalar com vizinho mais próximo e evitar filtros que borrem pixels. Definir tamanho lógico de tile antes de desenhar o catálogo. Sprites de pessoas, criaturas, árvores e casas não precisam ocupar o mesmo número de células, mas precisam compartilhar perspectiva, ancoragem e escala visual.

### Contrato dos sprites

**Proposta.** Todo atlas contém tamanho do quadro, margem, espaçamento, ordem de direções, ponto de apoio, duração e caixa de colisão. Renderização nunca deduz a direção apenas pelo índice de caminhada. Separar estado de orientação de estado de movimento. Validar visualmente cada linha da folha para impedir rotação inesperada, recorte de cabeça ou uso de topo de árvore como vegetação alta.

Criaturas seguidoras precisam de quatro direções, caminhada e espera. Batalha exige vista de frente e de costas ou composições equivalentes, espera, entrada, ataque, impacto, desmaio, morte e captura. Uma animação parada deve ser sutil, sem deslocar o ponto de apoio a cada quadro.

### Ataques distintos

**Aprovado.** Cada golpe deve ter apresentação reconhecível. Diferenciar trajetória, tempo, deslocamento do usuário, partículas, impacto e reação do alvo. Reutilizar uma pequena imagem de impacto é aceitável quando a coreografia distingue os golpes; aplicar o mesmo efeito a todos não é.

**Diretriz desta versão independente.** Produzir gráficos, sequências e sons próprios. O requisito funcional é a qualidade e a legibilidade de animações clássicas por sprites, sem depender de folhas ou código visual de outra franquia. Tempos finais, paletas e desenhos são decisões de produção; as descrições dos nove golpes no anexo são exemplos de intenção, não uma exigência de copiar quadros externos.

## 25 Áudio e feedback

**Proposta.** Biblioteca original com ambientes por local, música de exploração, batalha selvagem, confronto hostil, desafio oficial, vitória e tensão. Efeitos separados para passos, interação, escolha, golpe, falha, absorção, escape de captura, sucesso, tratamento, ganho de XP e mudança de nível.

O som deve reforçar a sequência sem substituir o texto. Um ataque que erra não usa o mesmo impacto de um acerto. A morte e o desmaio precisam de sinais distintos, mas a intensidade pode ser ajustável. A cura tem um encerramento audível e visual. A subida de nível acompanha o preenchimento da barra e a mensagem correspondente.

**Em aberto.** Música dinâmica, vozes, vocalizações por espécie, instrumentos, orçamento e volume de faixas. **Proposta de prioridade:** efeitos essenciais e poucas faixas por contexto no recorte vertical; ampliar apenas após estabilizar os fluxos. No Android, pausar ou reduzir áudio ao perder foco e respeitar as preferências de volume. Não reiniciar a faixa a cada abertura de um menu.

## 26 Salvamento tempo e integridade

### Regras de persistência

**Aprovado.** Botão Salvar acessível; salvamento obrigatório em morte de criatura e roubo. O jogador precisa receber confirmação de sucesso ou indicação de falha. O jogo não pode exibir “salvo” quando a escrita falhou.

**Proposta.** Salvar também resultados de captura, recompensa, fabricação, tratamento, compra, venda, transferência e conclusão de missão. A operação inclui estado lógico e eventos ainda não apresentados. Isso evita que fechar o aplicativo no meio de uma animação repita uma recompensa ou refaça um sorteio favorável.

### Modelo de transação

Cada ação recebe ID e transforma um estado anterior válido em um estado posterior válido. Registrar consequências, inventário e marcadores de concessão juntos; só depois reproduzir os eventos. Guardar versão do formato, checksum, cópia anterior recuperável e migração explícita. Backups manuais são uma proposta de proteção de dados; restauração não deve ser anunciada como prevenção absoluta contra manipulação de um jogo offline.

Morte não pode ser revertida pela leitura de uma cópia antiga sem reconciliação do registro persistente. Também não se pode perder toda a campanha por uma interrupção durante a gravação. O objetivo é impedir reinício simples para desfazer eventos, não prometer inviolabilidade técnica contra alteração externa dos arquivos.

### Relógio do mundo

**Aprovado.** A recuperação populacional usa 12 horas do jogo, não 12 horas reais. Cura de adversários e consumo de comida também usam tempo do jogo. **Protótipo:** a exploração avança o relógio, e atividades como acampar acrescentam tempo. **Em aberto:** taxa definitiva, passagem durante menus e batalhas, ciclo de luz e progressão com o aplicativo fechado.

**Proposta.** Não avançar o mundo offline no primeiro recorte. Usar um relógio central monotônico para todos os sistemas, com pausa explícita em diálogos. Atividades que consomem tempo executam a mesma rotina de atualização; nenhuma pode ignorar fome ou recuperação inimiga por usar um caminho de código diferente.

## 27 Arquitetura e modelo de dados

### Estrutura técnica proposta

**Proposta.** Separar domínio, apresentação e persistência. O domínio calcula movimento válido, encontros, turnos, XP, dano, morte, reputação e inventário. A apresentação desenha o mundo e reproduz eventos. A persistência grava estados, migra versões e retoma sequências interrompidas. Dados de espécies, golpes, receitas, NPCs, diálogos e mapas devem ser tabelas editáveis, evitando regras espalhadas pela interface.

O protótipo observado utiliza JavaScript, Canvas, HTML e um contêiner Android. Isso demonstra uma rota de entrega offline, mas não obriga uma nova equipe a manter a tecnologia. **Em aberto:** continuar com essa base ou migrar para um motor 2D dedicado. A escolha deve considerar importação de tiles, animação, salvamento, testes, desempenho no aparelho-alvo e custo de reconstrução.

### Entidades persistentes

| Entidade | Campos essenciais |
| --- | --- |
| Campanha | Versão, relógio, gerador aleatório, posição, mapa, flags narrativas e ponto de retomada |
| Protagonista | Nome, idade, XP, PV, alimentação, atributos derivados, dinheiro e equipamentos |
| Criatura | ID, espécie, nível, XP, PV, IV, EV, amizade, alimentação, estado de vida, sequela e dono |
| Treinador adversário | ID, facção, equipe por IDs, PV humano, estado, posição e próxima recuperação |
| Caso de resgate | ID, agressor, proprietário original, indivíduos, pistas, decisão e recompensa concedida |
| Habitat | ID, distribuição-base e eventos de redução com vencimento |
| Inventário | Quantidades por item, ferramentas, receitas conhecidas e capacidade se definida |
| Política | Reputação por região, relações com facções, insígnias e acessos |
| Apresentação pendente | Eventos ordenados, índice atual e retratos dos estados intermediários |

### Invariantes

Um indivíduo vivo ocupa uma única custódia por vez: equipe, reserva, criminoso ou proprietário devolvido. Morto é um estado incompatível com aptidão e cura. Itens e dinheiro não ficam negativos. XP não é concedida duas vezes pelo mesmo resultado. A soma das chances-base de um habitat não excede 100%. Um evento de morte reduz reputação e população no máximo uma vez. Um save válido não contém referência a uma criatura inexistente.

## 28 Inteligência adversária e conteúdo

### Comportamento de batalha

**Aprovado.** Criminosos são perigosos por suas criaturas fortes e pelas consequências de derrota. **Proposta.** Inteligência em camadas: seleção válida de golpes; preferência por eficácia e oportunidade de finalização; uso de troca e itens conforme perfil; preservação de criaturas em adversários mais experientes. Não usar conhecimento secreto do próximo comando do jogador como forma padrão de dificuldade.

Arenas mudam equipe pelo número de insígnias. Criminosos e selvagens não precisam escalar automaticamente pelo mesmo critério. **Em aberto:** faixas fixas por região, inimigos excepcionais, escala de missões e limites de perseguição. Mostrar sinais de desvantagem antes de confrontos que podem matar a equipe.

### Catálogo inicial funcional

**Proposta de substituição por conteúdo original.** Seis papéis bastam para testar os sistemas: roedor oportunista, ave pequena, criatura aquática jovem, criatura mineral, criatura vegetal e predador ígneo. As formas, nomes, atributos-base e famílias precisam ser criados; os papéis não autorizam reproduzir silhuetas externas.

O recorte requer habitantes com falas individuais: profissional do centro, comerciante, vítima de roubo, familiares dos desaparecidos e moradores que expressem trabalho, perda, esperança ou medo. Evitar personagens espalhados apenas para preencher espaço. Cada colocação deve ter caminho acessível, colisão e direção de interação válidos.

### Produção de diálogos

**Proposta.** Escrever falas por estado de missão e reputação, com limite visual por página e opção de avanço manual. Toda escolha altera apenas os estados previstos. Falas importantes devem ser consultáveis por novo diálogo contextual; retirar o histórico não pode tornar uma pista essencial irrecuperável. O NPC pode resumir o objetivo atual, em vez de repetir uma introdução longa.

## 29 Balanceamento e métricas

### Objetivos de teste

**Proposta.** Medir a frequência real de encontro, duração de batalha, chance de perda por faixa de nível, ganho líquido de caça, custo do tratamento, tempo para obter uma reserva e proporção de resgates devolvidos. As métricas podem ser registradas localmente em modo de desenvolvimento, sem coleta externa obrigatória.

A penalidade de caça de −0,1 é uma decisão aprovada. O restante da economia deve ser ajustado em torno dela, sem aumentar silenciosamente a punição para impedir a atividade. O limite ecológico já desestimula matar indefinidamente a mesma espécie no mesmo lugar. Missões e devoluções oferecem recuperação de reputação, mas não devem ser repetíveis sem um novo caso válido.

### Questões de equilíbrio

Se morrer cedo for frequente demais, revisar exposição ao risco, sinais de perigo, ferramentas de fuga e fórmula antes de simplesmente dar dinheiro ilimitado. Se manter resgatados for sempre melhor, melhorar o valor das relações e serviços de boa reputação. Se devolver for sempre melhor, revisar utilidade de companheiros e oportunidades do submundo. O dilema deve variar conforme equipe, recursos e objetivos.

### Critérios sem números inventados

Ainda não há meta aprovada de horas de campanha, taxa de captura, mortalidade média, tamanho de inventário ou número de batalhas por nível. Antes de fechar esses números, testar uma sessão completa: início, primeiro companheiro, primeira captura, reserva, derrota hostil, reação ou roubo, recuperação e decisão sobre um resgatado de terceiro. As métricas precisam explicar onde esse ciclo trava ou deixa de ser interessante.

## 30 Plano de desenvolvimento

### Etapas e dependências

| Etapa | Entrega principal | Porta de saída |
| --- | --- | --- |
| 1 Fundação | Dados, IDs, movimento, colisão, diálogos e save | Retomada confiável e exploração sem erros |
| 2 Combate | Turnos, dano, captura, eventos e XP animada | Resultado lógico e apresentação sempre concordam |
| 3 Consequências | Morte, sequelas, tratamento, roubo, reservas e resgate | Nenhuma perda ou duplicação de indivíduos |
| 4 Sobrevivência | Alimentação, materiais, fabricação, comércio e ecologia | Ciclo econômico jogável sem bloqueio inevitável |
| 5 Recorte original | Vila, interiores, criaturas e animações próprias | APK completo testado no aparelho-alvo |
| 6 Sistemas ampliados | Facções, reprodução, aprimoramento e maior catálogo | Dados e economia sustentam expansão |
| 7 Campanha | Região, oito arenas, mistério e conselho | Campanha concluível do início ao título |

As etapas indicam dependências, não datas ou duração contratual. Cada entrega precisa de versão identificável e nota clara sobre o que existe. Um protótipo com uma vila não pode ser anunciado como toda a região aberta. Uma biblioteca com nove golpes não equivale a todos os golpes do sistema final.

### Estado de referência

**Protótipo 0.5.** Há uma vila com arredores, interiores, seis espécies de teste, nove golpes, captura, materiais, fabricação básica, tratamento inicial gratuito, computador de reservas, um confronto criminoso, resgate, reação pessoal, recuperação adversária, seguidores animados, caixas de diálogo e XP animada. A base anterior usa conteúdo visual temporário; uma versão independente exige substituição integral dos recursos de identidade.

Não estão concluídos nesse recorte: região completa, oito arenas, conselho, campanha política, catálogo ampliado, reprodução, item genético, sistema completo de facções, comércio de criaturas e todas as regras avançadas de combate. Verificação de código e integridade do pacote não substitui teste de instalação, toque, fluidez e legibilidade no aparelho físico.

## 31 Testes de aceite

### Exploração e apresentação

| ID | Cenário | Resultado esperado |
| --- | --- | --- |
| T01 | Andar nas quatro direções | Orientação correta, sem giro inesperado nem quadros cortados |
| T02 | Colidir com NPC, árvore e parede | Movimento bloqueado e nenhum passo de encontro contado |
| T03 | Pressionar A sem alvo | Nenhuma lista genérica ou pop-up aparece |
| T04 | Entrar e sair de cada edifício | Interior correto e retorno em posição válida |
| T05 | Parar e retomar com seguidor | Animação de espera, caminhada e orientação coerentes |
| T06 | Caminhar em vegetação e ficar parado | Sorteio apenas após passos válidos |
| T07 | Conversar em diferentes estados de missão | Texto contextual e recompensa concedida uma vez |
| T08 | Dobrar ou rotacionar o aparelho | Estado preservado e controles ainda acessíveis |

### Combate e consequências

| ID | Cenário | Resultado esperado |
| --- | --- | --- |
| T09 | Captura falha seguida de revide | Bola, escape, ataque, dano e resultado aparecem na ordem correta |
| T10 | Criatura cai em desafio oficial | Desmaio ou sequela; nunca morte |
| T11 | Golpe com muito dano excedente | Risco usa dano calculado, não só PV removido |
| T12 | Criatura morre e aplicativo é fechado | Morte permanece ao retornar |
| T13 | Ganho atravessa dois níveis | Barra completa cada nível e preserva todo o saldo |
| T14 | Fechar durante XP, cura ou recompensa | Nenhuma concessão ou cobrança é duplicada |
| T15 | Jogador ainda possui criatura apta | Ataque físico a treinador não é oferecido |
| T16 | Última criatura cai em confronto hostil | Reação pessoal precede a consolidação do roubo |
| T17 | Ataque ao humano com defensor apto | Sorteio de interceptação usa velocidades válidas |
| T18 | Defensor desmaiado ou morto | Não intercepta |

### Mundo persistente e economia

| ID | Cenário | Resultado esperado |
| --- | --- | --- |
| T19 | Derrota com roubo de toda a equipe | Reserva acessível no centro; sem reserva, fim de jogo |
| T20 | Revanche contra o mesmo agressor | Mesmos IDs e estados; resgate recupera indivíduos corretos |
| T21 | Cura total adversária | Todos os sobreviventes recuperados, mortos continuam mortos |
| T22 | Reabrir antes da janela de cura | Não há novo sorteio oportunista |
| T23 | Desmaio selvagem poupado | Material comum sem penalidade de morte |
| T24 | Morte em combate e extração posterior | Penalidade e materiais concedidos no máximo uma vez |
| T25 | Matar espécie com chance-base de 5% cinco vezes | Chance chega a zero, sem redistribuição |
| T26 | Expirar um dos registros populacionais | Recupera exatamente o ponto percentual correspondente |
| T27 | Usar reservas por várias horas | Nenhum consumo de comida no armazenamento |
| T28 | Criar receita básica e avançada | Básica portátil; avançada exige estação e consome corretamente |
| T29 | Reputação abaixo do limiar civil | Recusa civil prevista e alternativa de progressão disponível |
| T30 | Save interrompido ou inválido | Recuperação segura sem duplicação nem ressurreição |

## 32 Decisões pendentes prioritárias

### Antes de uma nova implementação

**Em aberto.** Identidade visual original, escolha de motor, resolução lógica, esquema final de controles, estados persistentes e migração. Também precisam de decisão a política exata de retomada após morte do protagonista, a duração da gratuidade introdutória e a regra de derrota selvagem com toda a equipe incapacitada.

**Proposta.** Implementar o recorte com valores configuráveis, manter um registro de decisões e só ampliar o catálogo após o ciclo de roubo e resgate passar nos testes. O autor precisa aprovar qualquer alteração que enfraqueça mortalidade, reservas, livre ordem das arenas ou dualidade dos resgatados.

### Antes da expansão de conteúdo

**Em aberto.** Geografia original, nomes de cidades e personagens, novas facções, lista de espécies, tabela completa de tipos e golpes, curvas de XP, reprodução, evolução, aprimoramento, ferramentas, lojas de criaturas, comida por espécie e regras de itens em confrontos oficiais. O conselho e a conspiração precisam de roteiro próprio com pistas e conclusão.

### Antes do balanceamento final

**Em aberto.** Custos de cura e de sequelas, ganho de XP por atividade, valores de reputação por crime e resgate, preços de materiais, limites da caça, tempo de recuperação inimiga, velocidade do relógio, força de armas humanas e funcionamento do dispositivo de imobilização. Valores provisórios deste documento não substituem testes de sessão.

## 33 Glossário e regras consolidadas

| Termo | Definição neste projeto |
| --- | --- |
| RPG de captura de monstros | Título de trabalho e referência única ao projeto |
| Criatura ou monstro | Companheiro, selvagem ou combatente com identidade individual |
| Treinador | Pessoa que atua com criaturas; inclui o protagonista e adversários |
| Dispositivo de captura | Consumível que permite tentar capturar um selvagem |
| Centro de tratamento | Serviço que restaura PV, estados e sequelas, sem ressuscitar |
| Computador de reservas | Ponto físico exclusivo para retirar ou depositar companheiros |
| Arena oficial | Local de desafio regulamentado que concede uma insígnia |
| Conselho de quatro mestres | Poder central corrupto a superar no final da campanha |
| Sindicato criminoso | Organização adversária capaz de roubar após derrotar o jogador |
| Desmaio | Incapacidade temporária; a criatura continua viva |
| Sequela | Limitação persistente que pode ser curada por tratamento completo |
| Morte | Perda irreversível de um indivíduo |
| Custódia | Local ou pessoa que mantém um indivíduo, sem apagar sua origem |
| Abate | Ato de matar uma criatura selvagem |
| Extração | Obtenção de material adicional de uma criatura morta, com ferramenta |
| Retirada de emergência | Retorno ao centro após derrota não letal do protagonista |

### Regras que não podem ser perdidas na transferência

- O jogador não rouba criaturas de outros treinadores; pode manter criaturas resgatadas.
- O sindicato só rouba após vencer o jogador; qualquer combatente do grupo pode fazê-lo.
- Mortos não voltam por cura, reserva, recuperação adversária ou reinício do aplicativo.
- Sequelas são persistentes, mas o centro pode curá-las integralmente.
- O centro inicial começa aberto e gratuito; os demais obedecem à reputação e à economia definida.
- Toda derrota de criatura gera material comum; material adicional exige morte e ferramenta apropriada.
- Caça custa 0,1 de reputação por morte e reduz um ponto percentual de encontro por 12 horas do jogo.
- A chance removida de um habitat não é redistribuída; o local pode ficar temporariamente vazio.
- Reservas não consomem comida e só são geridas no computador físico do centro.
- Ataque pessoal a treinador só fica disponível após não haver criatura apta em campo.
- Adversários podem recuperar toda a equipe sobrevivente, inclusive desmaiados; nunca os mortos.
- Combate e conversas usam caixas de texto e animações, sem depender de histórico lateral.
- Experiência aparece em barra animada sob os PV, com continuidade correta entre níveis.
- Oito insígnias são exigidas para o conselho; tornar-se campeão encerra a campanha principal.

## Anexo A Materiais do recorte de teste

Os valores abaixo são referências experimentais de economia. Os seis papéis de criatura precisam receber nomes e desenhos originais. Preço refere-se à venda unitária do material ao comerciante.

| Papel | Material comum | Quantidade | Venda | Material adicional | Venda |
| --- | --- | --- | --- | --- | --- |
| Roedor | Tufo de pelo | 1 a 3 | 3 | Incisivo | 10 |
| Ave pequena | Pena | 1 a 3 | 3 | Bico | 12 |
| Aquático jovem | Gel aquático | 1 a 2 | 4 | Pele apropriada | 13 |
| Mineral | Cascalho | 1 a 3 | 4 | Núcleo mineral | 18 |
| Vegetal | Folha | 1 a 3 | 3 | Fibra vegetal | 14 |
| Predador ígneo | Cinza quente | 1 a 3 | 5 | Presa | 20 |

Folha e cinza são ingredientes de receitas de teste. Os demais materiais listados têm função de venda nesse recorte. A extração adicional fornece uma unidade e usa lâmina, exceto o núcleo mineral, que exige picareta. A tabela final pode incluir raridade, quantidade e ferramentas por espécie, sem transformar todos os itens em peças genéricas.

## Anexo B Golpes do recorte de teste

Os nomes abaixo são descrições funcionais genéricas. Poder, precisão e prioridade são números do protótipo, não um catálogo final de técnicas. Físico usa ataque e defesa; especial usa os atributos especiais. Afinidades indicadas não fecham a tabela de tipos do universo.

| Técnica funcional | Afinidade | Categoria | Poder | Precisão | Prioridade |
| --- | --- | --- | --- | --- | --- |
| Golpe veloz | Neutra | Físico | 40 | 100% | +1 |
| Colisão corporal | Neutra | Físico | 40 | 100% | 0 |
| Corrente de ar | Aérea | Especial | 40 | 100% | 0 |
| Projétil de água | Aquática | Especial | 40 | 100% | 0 |
| Pancada simples | Neutra | Físico | 40 | 100% | 0 |
| Arremesso mineral | Mineral | Físico | 50 | 90% | 0 |
| Açoite vegetal | Vegetal | Físico | 45 | 100% | 0 |
| Fragmentos incandescentes | Ígnea | Especial | 40 | 100% | 0 |
| Ataque com presas | Sombria | Físico | 60 | 100% | 0 |

**Proposta de intenção visual.** Golpe veloz usa deslocamento rápido e rastros; colisão mostra avanço de massa corporal; corrente de ar gira ao redor do alvo; projétil de água percorre a distância e se dispersa no impacto; pancada concentra o gesto em um contato curto; arremesso mineral mostra objetos sólidos; açoite vegetal desenha extensão e retorno; fragmentos incandescentes chegam em sequência; ataque com presas usa fechamento e recuo. Cada técnica recebe desenho, ritmo e som próprios.

## Anexo C Exemplo integrado de sessão

Exemplo de validação, não roteiro obrigatório. O jogador encontra seu primeiro companheiro, realiza um trabalho e obtém dispositivos de captura. Ao caminhar na vegetação, um encontro é sorteado. A ave adversária desmaia; o jogador recebe penas e decide poupá-la. A barra de XP cresce, completa um nível e continua com o saldo.

Depois, ele captura outra criatura e a deposita no computador do centro. Uma moradora relata um roubo. O jogador identifica o agressor, enfrenta-o e perde as criaturas aptas da equipe. A caixa oferece reação pessoal, fuga por fumaça se disponível e rendição. Ele se rende; o agressor leva duas criaturas e o roubo é salvo. O protagonista retorna ao centro e retira a reserva.

Na revanche, o agressor mantém os mesmos indivíduos, mas pode ter recuperado parte ou toda a equipe sobrevivente pelo tempo transcorrido. O jogador vence e recupera seus companheiros, além de uma criatura de terceiro. Pode devolvê-la por reputação e recompensa ou mantê-la com baixa amizade e consequências sociais. Nenhuma dessas decisões apaga o dano ecológico causado por caçadas anteriores; os registros do habitat expiram no próprio prazo.

Esse teste reúne a proposta do jogo: exploração por passos, progressão visível, perigo, reserva, persistência, resgate e escolha moral. Se uma dessas etapas exigir uma explicação fora da tela para o jogador entender o que ocorreu, a apresentação ainda não está pronta.
