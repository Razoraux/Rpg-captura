import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { CFG } from '../config.js';

export const STATS = ['pv', 'atq', 'def', 'ate', 'dfe', 'vel'];
export const STAT_NAMES = { pv: 'PV', atq: 'Ataque', def: 'Defesa', ate: 'At. Esp.', dfe: 'Def. Esp.', vel: 'Velocidade' };
export const EV_MAX_STAT = 252;
export const EV_MAX_TOTAL = 510;
export const MAX_LEVEL = 100;

// XP total para estar no nível L (curva própria, levemente mais suave que cúbica)
export function xpForLevel(L) {
  if (L <= 1) return 0;
  return Math.floor(0.8 * L ** 3);
}

export function movesAtLevel(speciesId, level) {
  const learn = SPECIES[speciesId].learn.filter(([lv]) => lv <= level).map(([, m]) => m);
  return [...new Set(learn)].slice(-4);
}

export function makeCreature(speciesId, level, rng, opts = {}) {
  const iv = {};
  for (const s of STATS) iv[s] = rng.int(0, 31);
  const ev = Object.fromEntries(STATS.map((s) => [s, 0]));
  const c = {
    id: opts.id ?? null,
    sp: speciesId,
    nick: opts.nick ?? null,
    level,
    xp: xpForLevel(level),
    iv, ev,
    friendship: opts.friendship ?? CFG.FRIENDSHIP.CAPTURED_START,
    alive: true,
    sequela: null,
    owner: opts.owner ?? null,
    origin: opts.origin ?? 'selvagem',
    moves: movesAtLevel(speciesId, level).map((m) => ({ id: m, pp: MOVES[m].pp })),
    hp: 0,
  };
  c.hp = calcStats(c).pv;
  return c;
}

export function rawStat(c, s) {
  const B = SPECIES[c.sp].base[s];
  const L = c.level;
  const base = Math.floor(((2 * B + c.iv[s] + Math.floor(c.ev[s] / 4)) * L) / 100);
  return s === 'pv' ? base + L + 10 : base + 5;
}

export function calcStats(c) {
  const out = {};
  for (const s of STATS) {
    let v = rawStat(c, s);
    if (c.sequela && c.sequela.stat === s) v = Math.max(1, Math.floor(v * (1 - CFG.SEQUELA.REDUCTION)));
    out[s] = v;
  }
  return out;
}

export const maxHp = (c) => calcStats(c).pv;
export const displayName = (c) => c.nick || SPECIES[c.sp].name;
export const isAble = (c) => c.alive && c.hp > 0;

export function xpGainFor(defeated) {
  return Math.max(1, Math.floor((SPECIES[defeated.sp].xpYield * defeated.level) / CFG.XP_YIELD_DIV));
}

// EV: +1 no maior atributo-base da espécie derrotada, respeitando limites
export function grantEv(c, defeated) {
  const base = SPECIES[defeated.sp].base;
  const s = STATS.reduce((a, b) => (base[b] > base[a] ? b : a));
  const total = STATS.reduce((t, k) => t + c.ev[k], 0);
  if (c.ev[s] < EV_MAX_STAT && total < EV_MAX_TOTAL) c.ev[s] += 1;
}

// Concede XP e devolve segmentos para a barra animada (GDD cap. 12, XP visível).
export function grantXp(c, amount) {
  const segments = [];
  const levelUps = [];
  let remaining = amount;
  while (remaining > 0 && c.level < MAX_LEVEL) {
    const lo = xpForLevel(c.level), hi = xpForLevel(c.level + 1);
    const room = hi - c.xp;
    const from = (c.xp - lo) / (hi - lo);
    if (remaining >= room) {
      c.xp = hi; remaining -= room;
      segments.push({ level: c.level, from, to: 1, levelUp: true });
      const oldMax = maxHp(c);
      c.level += 1;
      const newMax = maxHp(c);
      if (c.alive && c.hp > 0) c.hp += newMax - oldMax;
      const learned = [];
      for (const [lv, m] of SPECIES[c.sp].learn) {
        if (lv === c.level && !c.moves.some((x) => x.id === m)) {
          if (c.moves.length < 4) { c.moves.push({ id: m, pp: MOVES[m].pp }); learned.push(m); }
        }
      }
      levelUps.push({ level: c.level, learned, stats: calcStats(c) });
    } else {
      c.xp += remaining; remaining = 0;
      segments.push({ level: c.level, from, to: (c.xp - lo) / (hi - lo), levelUp: false });
    }
  }
  return { segments, levelUps };
}

export function xpFraction(c) {
  if (c.level >= MAX_LEVEL) return 1;
  const lo = xpForLevel(c.level), hi = xpForLevel(c.level + 1);
  return (c.xp - lo) / (hi - lo);
}

// Chance de desobedecer (GDD cap. 10)
export function disobeyChance(c) {
  const F = CFG.FRIENDSHIP;
  return c.friendship < F.DISOBEY_BELOW ? (F.DISOBEY_BELOW - c.friendship) / F.DISOBEY_DIV : 0;
}

export function changeFriendship(c, d) {
  c.friendship = Math.max(0, Math.min(100, c.friendship + d));
}

export function friendshipLabel(f) {
  if (f >= 85) return 'Leal';
  if (f >= 60) return 'Próxima';
  if (f >= 40) return 'Tolerante';
  if (f >= 20) return 'Desconfiada';
  return 'Hostil';
}

export function healFull(c) {
  if (!c.alive) return;
  c.sequela = null;
  c.hp = maxHp(c);
  for (const m of c.moves) m.pp = MOVES[m.id].pp;
}
