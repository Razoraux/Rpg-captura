// Mapas. Legenda externa:
//  .  grama      ,  grama alta (encontros)   :  caminho     ~  água
//  *  flores     r  entulho (bloqueia)       #  cerca       T  árvore     t  arbusto
// Legenda interna:
//  W  parede     w  parede rachada   _  piso de madeira   -  piso de ladrilho
//  R  tapete     M  saída (capacho)  espaço = vazio
// Construções, NPCs e objetos ficam em listas separadas.

export const HABITATS = {
  trilha_norte: {
    id: 'trilha_norte', name: 'Trilha Norte',
    table: [
      { sp: 'tisna', chance: 38, min: 2, max: 4 },
      { sp: 'rapino', chance: 25, min: 2, max: 4 },
      { sp: 'musgolo', chance: 15, min: 3, max: 5 },
      { sp: 'conchim', chance: 9, min: 3, max: 5 },
      { sp: 'brital', chance: 8, min: 4, max: 6 },
      { sp: 'brasal', chance: 3, min: 6, max: 8 },
    ],
  },
};

const vilaRows = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTT,,,,,,,..TT....,,,,,,,,,,TTTT',
  'TT,,,,,,,,,.t.....,,,,,,,,,,,.TT',
  'TT,,,,,,,,,....~~~..,,,,,,,,,.TT',
  'T..,,,,,,,....~~~~~..,,,,,,,,.TT',
  'T....,,,,.....~~~~~...,,,,,,..TT',
  'T.....,,,......~~~.....,,,,...TT',
  'TT..t.........::::.........t..TT',
  'TT.....T......:..:....T.......TT',
  'TT,,,,,.......:..:.......,,,,.TT',
  'TT,,,,,,......:..:......,,,,,,TT',
  'TTT,,,,.......:..:.......,,,,TTT',
  'TTTT..........:..:...........TTT',
  'TTTTT####.....::::.....#####TTTT',
  'TTTT....########::######....TTTT',
  'TT*.............::.........*..TT',
  'TT..........................*.TT',
  'TT............................TT',
  'TT...........*.......*........TT',
  'TT........:..........:........TT',
  'TT........:::::::::::::.......TT',
  'TT..*...........::............TT',
  'TT..............::.......t....TT',
  'TT......t.......::............TT',
  'TT.::::::::::::::::::::::::::.TT',
  'TT............................TT',
  'TT............................TT',
  'TT............................TT',
  'TT............................TT',
  'TT......:.............:.......TT',
  'TT......::::::::::::::::......TT',
  'TT*............::.....rr.r....TT',
  'TT.............::....r....rr..TT',
  'TT.............::...r.........TT',
  'TT..t..........::...rr....r...TT',
  'TT.........:...::.....r..r....TT',
  'TT.........:::::*.............TT',
  'TTT..t...................t...TTT',
  'TTTTT.....TTTTTTTTTT......TTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

export const MAPS = {
  vila: {
    name: 'Vila Rescaldo',
    outdoor: true,
    rows: vilaRows,
    habitat: 'trilha_norte',
    battleBg: 'campo',
    buildings: [
      { kind: 'posto', x: 18, y: 15, w: 6, h: 4, door: [3, 3], to: 'posto' },
      { kind: 'loja', x: 8, y: 16, w: 5, h: 3, door: [2, 2], to: 'loja' },
      { kind: 'casa', x: 4, y: 26, w: 5, h: 3, door: [4, 2], to: 'casa_ilda', boarded: true },
      { kind: 'casa2', x: 20, y: 26, w: 5, h: 3, door: [2, 2], to: 'casa_vazia' },
      { kind: 'barraco', x: 9, y: 33, w: 4, h: 3, door: [2, 2], to: 'barraco' },
    ],
    objects: [
      { x: 15, y: 15, kind: 'sign', text: ['TRILHA NORTE', 'Cuidado: grama alta. Criaturas selvagens.'] },
      { x: 13, y: 22, kind: 'sign', text: ['VILA RESCALDO', '"Reconstruímos com o que sobrou."'] },
      { x: 17, y: 31, kind: 'board', script: 'mural' },
      { x: 26, y: 21, kind: 'crate' },
      { x: 7, y: 22, kind: 'crate' },
    ],
    npcs: [
      { id: 'operario', look: 'operario', x: 6, y: 20, dir: 'down', script: 'operario', wander: true },
      { id: 'menina', look: 'menina', x: 12, y: 8, dir: 'left', script: 'menina', wander: true },
      { id: 'velho_ruinas', look: 'idoso', x: 27, y: 29, dir: 'left', script: 'velho_ruinas' },
    ],
    // posição do roedor faminto (evento inicial)
    events: [{ id: 'roedor', x: 24, y: 34, script: 'roedor', flag: 'tem_companheiro' }],
  },

  barraco: {
    name: 'Seu barraco',
    rows: [
      'WWwWWWW',
      'W_____W',
      '_______',
      '_______',
      '__R____',
      '___M___',
    ],
    objects: [
      { x: 0, y: 2, kind: 'bed' }, { x: 5, y: 1, kind: 'stove' }, { x: 6, y: 1, kind: 'crate' },
      { x: 6, y: 3, kind: 'chest', script: 'bau_barraco' }, { x: 3, y: 2, kind: 'table' },
    ],
    exit: { to: 'vila' },
  },

  posto: {
    name: 'Posto de Tratamento',
    rows: [
      'WWWWWWWWWWW',
      'W---------W',
      '-----------',
      '-----------',
      '-----------',
      '-----------',
      '-----M-----',
    ],
    objects: [
      { x: 2, y: 3, kind: 'counter' }, { x: 3, y: 3, kind: 'counter' }, { x: 4, y: 3, kind: 'counter' },
      { x: 5, y: 3, kind: 'counter' }, { x: 6, y: 3, kind: 'counter' }, { x: 7, y: 3, kind: 'counter' },
      { x: 3, y: 1, kind: 'heal', id: 'maquina' },
      { x: 9, y: 2, kind: 'pc', script: 'pc' },
      { x: 0, y: 2, kind: 'plant' }, { x: 10, y: 5, kind: 'plant' }, { x: 7, y: 1, kind: 'shelf' },
    ],
    npcs: [{ id: 'atendente', look: 'atendente', x: 5, y: 2, dir: 'down', script: 'atendente' }],
    exit: { to: 'vila' },
  },

  loja: {
    name: 'Venda do Ondino',
    rows: [
      'WWWWWWWW',
      'W______W',
      '________',
      '________',
      '________',
      '____M___',
    ],
    objects: [
      { x: 1, y: 3, kind: 'counter' }, { x: 2, y: 3, kind: 'counter' }, { x: 3, y: 3, kind: 'counter' }, { x: 4, y: 3, kind: 'counter' },
      { x: 1, y: 1, kind: 'shelf' }, { x: 2, y: 1, kind: 'shelf' }, { x: 6, y: 1, kind: 'shelf' }, { x: 7, y: 3, kind: 'crate' },
    ],
    npcs: [{ id: 'comerciante', look: 'comerciante', x: 3, y: 2, dir: 'down', script: 'comerciante' }],
    exit: { to: 'vila' },
  },

  casa_ilda: {
    name: 'Casa de Dona Ilda',
    rows: [
      'WWWWWWW',
      'W_____W',
      '_______',
      '__RR___',
      '__RR___',
      '_____M_',
    ],
    objects: [{ x: 0, y: 2, kind: 'bed' }, { x: 5, y: 2, kind: 'table' }, { x: 6, y: 1, kind: 'shelf' }, { x: 3, y: 1, kind: 'plant' }],
    npcs: [{ id: 'ilda', look: 'idosa', x: 4, y: 2, dir: 'down', script: 'ilda' }],
    exit: { to: 'vila' },
  },

  casa_vazia: {
    name: 'Casa abandonada',
    rows: [
      'WwWWWwW',
      'W_____W',
      '_______',
      '_______',
      '_______',
      '_M_____',
    ],
    objects: [{ x: 5, y: 2, kind: 'table' }, { x: 2, y: 1, kind: 'shelf' }, { x: 5, y: 4, kind: 'crate' }, { x: 0, y: 3, kind: 'crate' }],
    npcs: [],
    exit: { to: 'vila' },
  },
};
