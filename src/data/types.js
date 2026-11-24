// Afinidades próprias deste universo (tabela provisória, editável).
export const TYPES = {
  neutra:   { name: 'Neutra',   color: '#a89c8a' },
  aerea:    { name: 'Aérea',    color: '#8fb8d8' },
  aquatica: { name: 'Aquática', color: '#3f8fc9' },
  mineral:  { name: 'Mineral',  color: '#a07c52' },
  vegetal:  { name: 'Vegetal',  color: '#5fa45a' },
  ignea:    { name: 'Ígnea',    color: '#e0662f' },
  sombria:  { name: 'Sombria',  color: '#6b4f86' },
};

// CHART[atacante][defensor] = multiplicador (ausente = 1)
export const CHART = {
  neutra:   { mineral: 0.5 },
  aerea:    { vegetal: 2, mineral: 0.5 },
  aquatica: { ignea: 2, mineral: 2, vegetal: 0.5, aquatica: 0.5 },
  mineral:  { ignea: 2, aerea: 2, vegetal: 0.5, mineral: 0.5 },
  vegetal:  { aquatica: 2, mineral: 2, ignea: 0.5, aerea: 0.5, vegetal: 0.5 },
  ignea:    { vegetal: 2, aquatica: 0.5, mineral: 0.5, ignea: 0.5 },
  sombria:  { neutra: 2, sombria: 0.5 },
};

export function effectiveness(moveType, defTypes) {
  let m = 1;
  for (const t of defTypes) {
    const v = CHART[moveType]?.[t];
    if (v !== undefined) m *= v;
  }
  return m;
}
