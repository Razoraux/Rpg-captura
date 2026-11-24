// Espécies do recorte de teste (GDD cap. 28, seis papéis), originais deste universo.
// base: pv, atq, def, ate (ataque especial), dfe (defesa especial), vel
export const SPECIES = {
  rapino: {
    name: 'Rapino', types: ['neutra'],
    base: { pv: 42, atq: 52, def: 38, ate: 30, dfe: 36, vel: 62 },
    xpYield: 48, catchMod: 1.0,
    learn: [[1, 'investida'], [1, 'pancada'], [8, 'mordida']],
    material: { common: ['tufo', 1, 3], extra: ['incisivo', 'lamina'] },
    dex: 'Roedor oportunista das ruínas. Sobreviveu à guerra roubando restos e confia em poucos.',
  },
  tisna: {
    name: 'Tisna', types: ['aerea'],
    base: { pv: 40, atq: 42, def: 36, ate: 44, dfe: 36, vel: 64 },
    xpYield: 46, catchMod: 1.0,
    learn: [[1, 'pancada'], [1, 'rajada'], [7, 'investida']],
    material: { common: ['pena', 1, 3], extra: ['bico', 'lamina'] },
    dex: 'Ave pequena de penas cor de fuligem. Faz ninho em chaminés que não acendem mais.',
  },
  conchim: {
    name: 'Conchim', types: ['aquatica'],
    base: { pv: 50, atq: 38, def: 58, ate: 48, dfe: 50, vel: 26 },
    xpYield: 52, catchMod: 0.9,
    learn: [[1, 'trombada'], [1, 'jato']],
    material: { common: ['gel', 1, 2], extra: ['pele_umida', 'lamina'] },
    dex: 'Molusco jovem de concha espiral. Guarda água na concha e a dispara quando ameaçado.',
  },
  brital: {
    name: 'Brital', types: ['mineral'],
    base: { pv: 46, atq: 58, def: 68, ate: 24, dfe: 34, vel: 22 },
    xpYield: 56, catchMod: 0.85,
    learn: [[1, 'trombada'], [1, 'pedras']],
    material: { common: ['cascalho', 1, 3], extra: ['nucleo', 'picareta'] },
    dex: 'Besouro de carapaça rochosa. Rola por encostas e se confunde com o cascalho dos escombros.',
  },
  musgolo: {
    name: 'Musgolo', types: ['vegetal'],
    base: { pv: 52, atq: 46, def: 46, ate: 44, dfe: 50, vel: 34 },
    xpYield: 52, catchMod: 0.95,
    learn: [[1, 'pancada'], [1, 'chicote']],
    material: { common: ['folha', 1, 3], extra: ['fibra', 'lamina'] },
    dex: 'Toupeira coberta de musgo. Por onde cava, brotos nascem dias depois.',
  },
  brasal: {
    name: 'Brasal', types: ['ignea'],
    base: { pv: 44, atq: 60, def: 38, ate: 56, dfe: 38, vel: 58 },
    xpYield: 64, catchMod: 0.75,
    learn: [[1, 'brasas'], [1, 'mordida']],
    material: { common: ['cinza', 1, 3], extra: ['presa', 'lamina'] },
    dex: 'Chacal de pelagem carvão com rachaduras que brilham. Caça sozinho perto de antigos incêndios.',
  },
};
