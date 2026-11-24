// Motor de batalha puro: resolve o turno e devolve uma FILA DE EVENTOS.
// A tela só reproduz os eventos (GDD cap. 12, "Eventos em ordem").
import { CFG } from '../config.js';
import { MOVES } from '../data/moves.js';
import { SPECIES } from '../data/species.js';
import { ITEMS } from '../data/items.js';
import { effectiveness } from '../data/types.js';
import {
  calcStats, maxHp, displayName, isAble, xpGainFor, grantXp, grantEv,
  disobeyChance, changeFriendship,
} from './creature.js';

// mode: 'wild' | 'official' | 'hostile'
export function createBattle({ mode, playerParty, enemyParty, enemyName = null, habitatId = null }) {
  const pActive = playerParty.findIndex(isAble);
  return {
    mode,
    mortal: mode !== 'official',
    habitatId,
    enemyName,
    p: { party: playerParty, active: pActive },
    e: { party: enemyParty, active: 0 },
    over: false,
    result: null,
    awaitingSwitch: false,
    participants: new Set([playerParty[pActive]?.id]),
    deadDuringBattle: [], // ids/creatures que morreram
  };
}

const side = (b, s) => (s === 'p' ? b.p : b.e);
export const activeOf = (b, s) => side(b, s).party[side(b, s).active];
const label = (b, s) => {
  const c = activeOf(b, s);
  if (s === 'p') return displayName(c);
  return b.mode === 'wild' ? `${displayName(c)} selvagem` : `${displayName(c)} inimigo`;
};

// ---------- Dano (GDD cap. 11) ----------
export function computeDamage(att, def, moveId, rng, opts = {}) {
  const mv = MOVES[moveId];
  const as = calcStats(att), ds = calcStats(def);
  const A = mv.cat === 'fis' ? as.atq : as.ate;
  const D = mv.cat === 'fis' ? ds.def : ds.dfe;
  const L = att.level;
  let dmg = Math.floor(Math.floor(((Math.floor((2 * L) / 5) + 2) * mv.power * A) / D) / 50) + 2;
  const crit = opts.crit ?? rng.chance(CFG.CRIT_CHANCE);
  if (crit) dmg = Math.floor(dmg * CFG.CRIT_MULT);
  const roll = opts.roll ?? rng.int(85, 100);
  dmg = Math.floor((dmg * roll) / 100);
  if (SPECIES[att.sp].types.includes(mv.type)) dmg = Math.floor(dmg * CFG.SAME_TYPE_MULT);
  const eff = effectiveness(mv.type, SPECIES[def.sp].types);
  dmg = Math.floor(dmg * eff);
  if (eff === 0) return { dmg: 0, crit, eff };
  return { dmg: Math.max(1, dmg), crit, eff };
}

// ---------- Morte e sequela (GDD cap. 13) ----------
export function deathChance(rawDmg, hpBefore, victimMax, attLevel, vicLevel, hasSequela) {
  const C = CFG.DEATH;
  const excess = Math.max(0, rawDmg - hpBefore) / victimMax;
  const diff = Math.max(0, attLevel - vicLevel);
  return Math.min(C.MAX, C.BASE + C.EXCESS * excess + C.LEVEL * diff + (hasSequela ? C.SEQUELA_BONUS : 0));
}
export function sequelaChance(rawDmg, hpBefore, victimMax, attLevel, vicLevel) {
  const C = CFG.SEQUELA;
  const excess = Math.max(0, rawDmg - hpBefore) / victimMax;
  const diff = Math.max(0, attLevel - vicLevel);
  return Math.min(C.MAX, C.BASE + C.EXCESS * excess + C.LEVEL * diff);
}

export function captureChance(c) {
  const ratio = c.hp / maxHp(c);
  return Math.min(0.95, (CFG.CAPTURE.BASE + CFG.CAPTURE.HP_FACTOR * (1 - ratio)) * (SPECIES[c.sp].catchMod ?? 1));
}

// ---------- IA ----------
function chooseEnemyMove(b, rng) {
  const me = activeOf(b, 'e'), foe = activeOf(b, 'p');
  const usable = me.moves.map((m, i) => ({ m, i })).filter((x) => x.m.pp > 0);
  if (!usable.length) return -1;
  if (b.mode === 'wild') {
    // selvagens: aleatório, levemente atraídos por golpes eficazes
    const w = usable.map((x) => effectiveness(MOVES[x.m.id].type, SPECIES[foe.sp].types) + 0.5);
    let r = rng.next() * w.reduce((a, c) => a + c, 0);
    for (let k = 0; k < usable.length; k++) { r -= w[k]; if (r <= 0) return usable[k].i; }
    return usable[usable.length - 1].i;
  }
  // treinadores: maior dano esperado, com pequena chance de variar
  if (rng.chance(0.15)) return rng.pick(usable).i;
  let best = usable[0], bestV = -1;
  for (const x of usable) {
    const mv = MOVES[x.m.id];
    const st = SPECIES[me.sp].types.includes(mv.type) ? 1.5 : 1;
    const v = mv.power * (mv.acc / 100) * st * effectiveness(mv.type, SPECIES[foe.sp].types);
    if (v > bestV) { bestV = v; best = x; }
  }
  return best.i;
}

// ---------- Execução de um golpe ----------
function doMove(b, s, moveIdx, rng, ev) {
  const t = s === 'p' ? 'e' : 'p';
  const user = activeOf(b, s), target = activeOf(b, t);
  if (!isAble(user)) return;

  if (s === 'p' && rng.chance(disobeyChance(user))) {
    ev.push({ t: 'disobey', side: s, text: `${label(b, s)} hesitou e não obedeceu.` });
    return;
  }

  let moveId;
  if (moveIdx < 0 || !user.moves[moveIdx] || user.moves[moveIdx].pp <= 0) moveId = 'pancada';
  else { moveId = user.moves[moveIdx].id; user.moves[moveIdx].pp -= 1; }
  const mv = MOVES[moveId];

  ev.push({ t: 'use', side: s, move: moveId, text: `${label(b, s)} usou ${mv.name}!` });

  if (!isAble(target)) return;
  if (!rng.chance(mv.acc / 100)) {
    ev.push({ t: 'miss', side: s, text: `O golpe de ${label(b, s)} errou!` });
    return;
  }

  const { dmg, crit, eff } = computeDamage(user, target, moveId, rng);
  const before = target.hp;
  const mx = maxHp(target);
  target.hp = Math.max(0, target.hp - dmg);
  ev.push({ t: 'hit', side: t, dmg, hpAfter: target.hp, maxHp: mx, eff, crit, fx: mv.fx });
  if (eff === 0) { ev.push({ t: 'text', text: `Não teve efeito em ${label(b, t)}...` }); return; }
  if (crit) ev.push({ t: 'text', text: 'Um golpe crítico!' });
  if (eff > 1) ev.push({ t: 'text', text: 'Foi muito eficaz!' });
  else if (eff < 1) ev.push({ t: 'text', text: 'Não foi muito eficaz...' });

  if (target.hp === 0) resolveFall(b, t, dmg, before, mx, user, rng, ev);
}

function resolveFall(b, s, rawDmg, hpBefore, mx, attacker, rng, ev) {
  const c = activeOf(b, s);
  const name = label(b, s);
  if (b.mortal) {
    const pd = deathChance(rawDmg, hpBefore, mx, attacker.level, c.level, !!c.sequela);
    if (rng.chance(pd)) {
      c.alive = false;
      b.deadDuringBattle.push(c);
      ev.push({ t: 'death', side: s, chance: pd, text: `${name} morreu.` });
      return;
    }
  }
  if (!c.sequela) {
    const ps = sequelaChance(rawDmg, hpBefore, mx, attacker.level, c.level);
    if (rng.chance(ps)) {
      const stat = rng.pick(['pv', 'atq', 'vel']);
      c.sequela = { stat };
      c.hp = 0;
      ev.push({ t: 'faint', side: s, text: `${name} desmaiou.` });
      ev.push({ t: 'sequela', side: s, stat, text: `${name} sobreviveu com uma sequela (${{ pv: 'PV máximos', atq: 'Ataque', vel: 'Velocidade' }[stat]} −10%).` });
      if (s === 'p') changeFriendship(c, -CFG.FRIENDSHIP.FAINT_LOSS);
      return;
    }
  }
  ev.push({ t: 'faint', side: s, text: `${name} desmaiou.` });
  if (s === 'p') changeFriendship(c, -CFG.FRIENDSHIP.FAINT_LOSS);
}

// Após quedas: XP, troca do inimigo, troca forçada do jogador, fim.
function afterFalls(b, rng, ev) {
  const e = activeOf(b, 'e');
  if (!isAble(e) && !e._xpDone) {
    e._xpDone = true;
    const winner = activeOf(b, 'p');
    if (isAble(winner)) {
      const amount = xpGainFor(e);
      const before = { level: winner.level };
      const res = grantXp(winner, amount);
      grantEv(winner, e);
      changeFriendship(winner, CFG.FRIENDSHIP.XP_GAIN);
      ev.push({ t: 'xp', id: winner.id, amount, segments: res.segments, text: `${displayName(winner)} ganhou ${amount} de XP.` });
      for (const lu of res.levelUps) {
        ev.push({ t: 'levelup', id: winner.id, level: lu.level, maxHp: lu.stats.pv, hp: winner.hp, text: `${displayName(winner)} subiu para o nível ${lu.level}!` });
        for (const m of lu.learned) ev.push({ t: 'text', text: `${displayName(winner)} aprendeu ${MOVES[m].name}!` });
      }
      void before;
    }
    const next = b.e.party.findIndex(isAble);
    if (next >= 0) {
      b.e.active = next;
      ev.push({ t: 'send', side: 'e', idx: next, text: `${b.enemyName} enviou ${displayName(b.e.party[next])}!` });
    } else {
      b.over = true; b.result = 'win';
      ev.push({ t: 'end', result: 'win' });
      return;
    }
  }
  const p = activeOf(b, 'p');
  if (!isAble(p)) {
    if (b.p.party.some(isAble)) {
      b.awaitingSwitch = true;
      ev.push({ t: 'needSwitch' });
    } else {
      b.over = true; b.result = 'lose';
      ev.push({ t: 'end', result: 'lose' });
    }
  }
}

function enemyActs(b, rng, ev) {
  if (b.over) return;
  if (!isAble(activeOf(b, 'e')) || !isAble(activeOf(b, 'p'))) return;
  doMove(b, 'e', chooseEnemyMove(b, rng), rng, ev);
}

// ---------- Turno ----------
export function resolveTurn(b, action, rng, inventory = null) {
  const ev = [];
  if (b.over) return ev;
  const p = activeOf(b, 'p');

  if (action.type === 'run') {
    if (b.mode !== 'wild') {
      ev.push({ t: 'text', text: 'Não há como fugir deste confronto!' });
      return ev;
    }
    const ps = calcStats(p).vel, es = calcStats(activeOf(b, 'e')).vel;
    const chance = Math.min(0.95, 0.5 + 0.5 * (ps / Math.max(1, es)));
    if (rng.chance(chance)) {
      b.over = true; b.result = 'fled';
      ev.push({ t: 'text', text: 'Você fugiu em segurança.' });
      ev.push({ t: 'end', result: 'fled' });
      return ev;
    }
    ev.push({ t: 'text', text: 'Não conseguiu fugir!' });
    enemyActs(b, rng, ev);
    afterFalls(b, rng, ev);
    return ev;
  }

  if (action.type === 'capture') {
    const target = activeOf(b, 'e');
    if (b.mode !== 'wild') {
      ev.push({ t: 'text', text: 'Não se captura a criatura de outra pessoa.' });
      return ev;
    }
    if (inventory) inventory.laco -= 1;
    const ch = captureChance(target);
    const ok = rng.chance(ch);
    const shakes = ok ? 3 : rng.int(0, 2);
    ev.push({ t: 'throw', text: 'Você lançou um Laço de Captura!' });
    ev.push({ t: 'shake', n: shakes, ok });
    if (ok) {
      b.over = true; b.result = 'captured';
      ev.push({ t: 'captureOk', text: `${displayName(target)} foi capturado!` });
      ev.push({ t: 'end', result: 'captured' });
      return ev;
    }
    ev.push({ t: 'captureFail', text: ['Ah, ele se soltou!', 'Quase! O laço se rompeu.', 'Faltou pouco!'][shakes] });
    enemyActs(b, rng, ev);
    afterFalls(b, rng, ev);
    return ev;
  }

  if (action.type === 'item') {
    const it = ITEMS[action.item];
    const c = b.p.party.find((x) => x.id === action.target);
    if (inventory) inventory[action.item] -= 1;
    const mx = maxHp(c);
    c.hp = Math.min(mx, c.hp + it.heal);
    ev.push({ t: 'heal', side: c === p ? 'p' : null, hpAfter: c.hp, maxHp: mx, text: `Você usou ${it.name} em ${displayName(c)}.` });
    enemyActs(b, rng, ev);
    afterFalls(b, rng, ev);
    return ev;
  }

  if (action.type === 'switch') {
    ev.push({ t: 'withdraw', side: 'p', text: `${displayName(p)}, volte!` });
    b.p.active = action.to;
    b.participants.add(activeOf(b, 'p').id);
    ev.push({ t: 'send', side: 'p', idx: action.to, text: `Vai, ${displayName(activeOf(b, 'p'))}!` });
    enemyActs(b, rng, ev);
    afterFalls(b, rng, ev);
    return ev;
  }

  // Dois golpes: prioridade, depois velocidade, depois sorteio.
  const pMove = action.idx, eMove = chooseEnemyMove(b, rng);
  const prio = (s, idx) => {
    const c = activeOf(b, s);
    const m = c.moves[idx];
    return m ? MOVES[m.id].prio : 0;
  };
  const pp = prio('p', pMove), ep = prio('e', eMove);
  let first;
  if (pp !== ep) first = pp > ep ? 'p' : 'e';
  else {
    const ps = calcStats(p).vel, es = calcStats(activeOf(b, 'e')).vel;
    first = ps !== es ? (ps > es ? 'p' : 'e') : rng.chance(0.5) ? 'p' : 'e';
  }
  const order = first === 'p' ? [['p', pMove], ['e', eMove]] : [['e', eMove], ['p', pMove]];
  for (const [s, idx] of order) {
    if (b.over) break;
    const t = s === 'p' ? 'e' : 'p';
    if (!isAble(activeOf(b, s)) || !isAble(activeOf(b, t))) continue;
    doMove(b, s, idx, rng, ev);
  }
  afterFalls(b, rng, ev);
  return ev;
}

// Troca forçada depois de uma queda (não consome turno)
export function forcedSwitch(b, to) {
  b.p.active = to;
  b.awaitingSwitch = false;
  b.participants.add(activeOf(b, 'p').id);
  return [{ t: 'send', side: 'p', idx: to, text: `Vai, ${displayName(activeOf(b, 'p'))}!` }];
}
