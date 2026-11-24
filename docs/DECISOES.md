# Registro de decisões

## Adaptação do GDD v1.0 (novembro de 2026)

- **Uso pessoal.** O jogo é só para o autor jogar. Processos de equipe do GDD (31 testes de aceite, checksum, migração formal de save, métricas) foram simplificados: testes automáticos só nas regras críticas, o resto se testa jogando.
- **Plataforma:** web/PWA (HTML, Canvas e JS puro, sem etapa de build). Roda no navegador do Fold e pode ser instalada na tela inicial.
- **Arte:** pixel art gerada por código. As criaturas são formas desenhadas e "pixelizadas" a cada quadro (paleta fixa e contorno de 1 px), o que permite animação contínua e fluida em batalha e no mapa.
- **Identidade própria:** nenhum nome, criatura, interface ou som de outra franquia. Tipos, golpes, criaturas, lugares e pessoas são deste universo.
  - Dispositivo de captura: Laço de Captura (cordão trançado que vira uma bolsinha).
  - Tela de batalha: comandos Lutar, Mochila, Equipe e Fugir num painel próprio, com caixas de informação no estilo deste jogo.
  - Catálogo sem número-alvo: cresce conforme a vontade do autor.
- **Tipos provisórios:** Neutra, Aérea, Aquática, Mineral, Vegetal, Ígnea e Sombria, com tabela própria em `src/data/types.js`.
- **Seis espécies do recorte:** Rapino (roedor), Tisna (ave), Conchim (molusco aquático), Brital (besouro mineral), Musgolo (toupeira vegetal), Brasal (chacal ígneo).
- **Derrota em batalha selvagem** (pendência do GDD): retirada de emergência ao Posto, sem roubo.
- **Mortos** saem da equipe e vão para o memorial logo após a batalha.
- **Nomes de pessoas e lugares** (Vila Rescaldo, Dona Ilda, Caio, Ondino...) são provisórios e não definem a conspiração.
