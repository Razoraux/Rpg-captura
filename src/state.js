// Estado da campanha (o que vai para o save) e operações básicas.
import { CFG } from './config.js';

export function newState(name) {
  return {
    version: 1,
    created: Date.now(),
    player: { name, map: 'barraco', x: 3, y: 3, dir: 'down', xp: 0, hp: 45, money: CFG.PLAYER_START_MONEY },
    rep: CFG.REP_START,
    clock: 7 * 60 + 40,
    flags: {},
    party: [],
    reserve: [],
    memorial: [],
    creatures: {},
    inventory: {},
    habitats: {},
    nextId: 1,
    dex: { seen: {}, caught: {} },
    steps: 0,
    settings: { sound: true },
  };
}

export function registerCreature(state, c) {
  c.id = state.nextId++;
  state.creatures[c.id] = c;
  return c;
}

export const partyList = (state) => state.party.map((id) => state.creatures[id]);
export const reserveList = (state) => state.reserve.map((id) => state.creatures[id]);

export function addCaptured(state, c) {
  if (state.party.length < 6) { state.party.push(c.id); return 'party'; }
  state.reserve.push(c.id);
  return 'reserve';
}

// Mortos saem da equipe e vão para o memorial (GDD cap. 13)
export function buryDead(state) {
  const dead = [];
  for (const list of ['party', 'reserve']) {
    state[list] = state[list].filter((id) => {
      const c = state.creatures[id];
      if (c && !c.alive) { dead.push(c); state.memorial.push(id); return false; }
      return true;
    });
  }
  return dead;
}

export function addItem(state, id, n = 1) {
  state.inventory[id] = (state.inventory[id] || 0) + n;
  if (state.inventory[id] <= 0) delete state.inventory[id];
}
export const itemCount = (state, id) => state.inventory[id] || 0;

export function clockText(min) {
  const day = Math.floor(min / 1440) + 1;
  const m = min % 1440;
  return `Dia ${day} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

// Protagonista (GDD cap. 14, fórmulas do protótipo)
export function playerStats(state) {
  const level = 1 + Math.floor(state.player.xp / 55);
  return { level, maxHp: 40 + 5 * level, atq: 8 + 2 * level, def: 6 + level, vel: 8 + level };
}

export function changeRep(state, d) {
  state.rep = Math.max(0, Math.min(100, Math.round((state.rep + d) * 10) / 10));
}
