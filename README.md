# RPG de captura de monstros

Título provisório. Jogo pessoal, feito para jogar no celular (Galaxy Z Fold 6 aberto) e no navegador.
Pixel art feita por código, sprites com animação contínua, batalhas por turnos, captura, morte e sequelas.

## Como jogar

- **No celular:** abra o link do jogo no Chrome e use "Adicionar à tela inicial". Ele abre em tela cheia e funciona sem internet depois da primeira visita.
- **No PC:** abra `index.html` por um servidor local (por exemplo `npx http-server .`) ou pelo GitHub Pages.
- **Teclado:** setas/WASD andam · Z ou Enter = A · X ou Esc = B · M = menu.

## Estado atual (etapas 1 e 2 do GDD)

Pronto:
- Vila Rescaldo com interiores (barraco, Posto de Tratamento, venda, duas casas) e a Trilha Norte com grama alta.
- Movimento por células com interpolação, colisão, portas, seguidor, NPCs que passeiam, relógio do jogo com tom de luz por hora.
- Abertura: nome, baú com a lâmina, o roedor faminto que vira o primeiro companheiro, o trabalho do remédio que paga os primeiros laços.
- Encontros por passos (3 passos de carência, 16% por passo) e depleção por espécie (−1 ponto percentual por morte, 12h do jogo).
- Batalha por turnos com fila de eventos, 9 golpes com coreografias próprias, captura com o Laço, XP animada sob a barra de PV.
- Desobediência por amizade, morte e sequelas pelas fórmulas do GDD, memorial dos mortos.
- Poupar ou abater, material comum e extração com ferramenta, reputação −0,1 por abate.
- Posto (cura com animação), computador de reservas, venda (comprar e vender materiais), mochila, ficha com IV/EV/amizade.
- Save automático nos eventos importantes, manual pelo menu.

Próximo (etapa 3): criminosos do sindicato, roubo após derrota, reação pessoal, resgate e custódia.
Depois: fome, fabricação, mais rotas e espécies, evolução, arenas.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Números de balanceamento | `src/config.js` |
| Criaturas (atributos, golpes, materiais) | `src/data/species.js` |
| Golpes | `src/data/moves.js` |
| Tabela de tipos | `src/data/types.js` |
| Mapas, NPCs e habitats | `src/data/maps.js` |
| Falas e eventos | `src/world/scripts.js` |
| Arte das criaturas | `src/gfx/creatures.js` |
| Animação dos golpes | `src/battle/effects.js` |

## Testes

`node --test tests/rules.test.js` testa as regras (fórmulas, morte em desafio oficial, XP entre níveis, depleção, derrota).
