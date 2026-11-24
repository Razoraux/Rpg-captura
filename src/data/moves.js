// Golpes do recorte (GDD Anexo B), com nomes deste universo.
// fx = id da coreografia em src/battle/effects.js
export const MOVES = {
  investida: { name: 'Investida Rápida', type: 'neutra', cat: 'fis', power: 40, acc: 100, prio: 1, pp: 30, fx: 'dash',
    desc: 'Avança tão rápido que costuma agir primeiro.' },
  trombada: { name: 'Trombada', type: 'neutra', cat: 'fis', power: 40, acc: 100, prio: 0, pp: 35, fx: 'tackle',
    desc: 'Joga o corpo inteiro contra o alvo.' },
  rajada: { name: 'Rajada Circular', type: 'aerea', cat: 'esp', power: 40, acc: 100, prio: 0, pp: 25, fx: 'gust',
    desc: 'Um redemoinho de vento envolve o alvo.' },
  jato: { name: "Jato d'Água", type: 'aquatica', cat: 'esp', power: 40, acc: 100, prio: 0, pp: 25, fx: 'water',
    desc: 'Dispara um jato concentrado de água.' },
  pancada: { name: 'Pancada', type: 'neutra', cat: 'fis', power: 40, acc: 100, prio: 0, pp: 35, fx: 'pound',
    desc: 'Um golpe curto e seco.' },
  pedras: { name: 'Arremesso de Pedras', type: 'mineral', cat: 'fis', power: 50, acc: 90, prio: 0, pp: 15, fx: 'rocks',
    desc: 'Arremessa pedras soltas. Pode errar.' },
  chicote: { name: 'Chicote de Ramo', type: 'vegetal', cat: 'fis', power: 45, acc: 100, prio: 0, pp: 25, fx: 'vine',
    desc: 'Um ramo se estica e açoita o alvo.' },
  brasas: { name: 'Brasas', type: 'ignea', cat: 'esp', power: 40, acc: 100, prio: 0, pp: 25, fx: 'embers',
    desc: 'Fragmentos incandescentes atingem em sequência.' },
  mordida: { name: 'Mordida Feroz', type: 'sombria', cat: 'fis', power: 60, acc: 100, prio: 0, pp: 25, fx: 'bite',
    desc: 'Crava as presas no alvo.' },
};
