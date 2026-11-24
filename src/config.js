// Todos os números ajustáveis do jogo ficam aqui.
// "Achei chato" = mudar um valor deste arquivo.

export const CFG = {
  TILE: 16,
  MIN_LOGICAL_W: 240,     // largura lógica mínima da visão (px de pixel art)
  WALK_MS: 210,           // tempo para andar uma célula
  TURN_MS: 90,            // virar no lugar antes de andar

  // Encontros (GDD cap. 7)
  ENCOUNTER_GRACE_STEPS: 3,
  ENCOUNTER_CHANCE: 0.16,
  DEPLETION_HOURS: 12,    // cada morte remove 1 ponto percentual por 12h do jogo

  // Relógio do jogo
  MINUTES_PER_STEP: 2,    // 1 passo = 2 minutos do jogo

  // Amizade (GDD cap. 10)
  FRIENDSHIP: {
    DISOBEY_BELOW: 40,
    DISOBEY_DIV: 140,
    XP_GAIN: 2,
    FAINT_LOSS: 8,
    FEED_GAIN: 1,
    CAPTURED_START: 55,
    STARTER_START: 50,
    RESCUED_START: 20,
  },

  // Morte e sequelas (GDD cap. 13)
  DEATH: { BASE: 0.01, EXCESS: 0.55, LEVEL: 0.012, SEQUELA_BONUS: 0.04, MAX: 0.95 },
  SEQUELA: { BASE: 0.04, EXCESS: 0.32, LEVEL: 0.015, MAX: 0.65, REDUCTION: 0.10 },

  // Captura (GDD cap. 12)
  CAPTURE: { BASE: 0.45, HP_FACTOR: 0.50 },

  // Combate
  CRIT_CHANCE: 1 / 24,
  CRIT_MULT: 1.5,
  SAME_TYPE_MULT: 1.5,

  // Reputação (GDD cap. 18)
  REP_START: 60,
  REP_KILL_WILD: -0.1,

  // XP
  XP_YIELD_DIV: 6,

  // Protagonista
  PLAYER_START_MONEY: 30,
};
