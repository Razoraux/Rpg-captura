import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RNG, FixedRNG } from '../src/core/rng.js';
import { makeCreature, calcStats, grantXp, xpForLevel, maxHp, isAble } from '../src/rules/creature.js';
import { computeDamage, deathChance, createBattle, resolveTurn, captureChance } from '../src/rules/battle.js';
import { rollPopulation, currentTable, recordDeath } from '../src/rules/habitat.js';

const rng = () => new RNG(42);

test('fórmula de atributos do GDD', () => {
  const c = makeCreature('rapino', 10, rng());
  c.iv = { pv: 31, atq: 0, def: 0, ate: 0, dfe: 0, vel: 0 };
  // PV = floor((2*42+31)*10/100)+10+10 = 11+20 = 31
  assert.equal(calcStats(c).pv, 31);
  // Atq = floor((2*52+0)*10/100)+5 = 10+5 = 15
  assert.equal(calcStats(c).atq, 15);
});

test('sequela reduz o atributo em 10%', () => {
  const c = makeCreature('rapino', 20, rng());
  const before = calcStats(c).atq;
  c.sequela = { stat: 'atq' };
  assert.equal(calcStats(c).atq, Math.floor(before * 0.9));
});

test('dano: imunidade zero, mínimo 1 caso contrário', () => {
  const a = makeCreature('rapino', 2, rng()), d = makeCreature('brital', 50, rng());
  const r = computeDamage(a, d, 'pancada', rng(), { crit: false, roll: 85 });
  assert.ok(r.dmg >= 1);
  assert.equal(r.eff, 0.5);
});

test('risco de morte usa dano calculado e limita a 95%', () => {
  assert.equal(deathChance(1000, 5, 20, 50, 2, false), 0.95);
  const low = deathChance(5, 5, 20, 3, 3, false);
  assert.ok(Math.abs(low - 0.01) < 1e-9);
});

test('XP atravessando dois níveis preserva o saldo', () => {
  const c = makeCreature('rapino', 5, rng());
  const need = xpForLevel(7) - c.xp + 10;
  const res = grantXp(c, need);
  assert.equal(c.level, 7);
  assert.equal(c.xp, xpForLevel(7) + 10);
  assert.equal(res.levelUps.length, 2);
  assert.equal(res.segments.length, 3);
});

test('desafio oficial nunca mata', () => {
  for (let seed = 1; seed < 200; seed++) {
    const r = new RNG(seed);
    const p = makeCreature('brasal', 40, r); p.id = 1;
    const e = makeCreature('musgolo', 2, r); e.id = 2;
    const b = createBattle({ mode: 'official', playerParty: [p], enemyParty: [e], enemyName: 'Líder' });
    resolveTurn(b, { type: 'move', idx: 0 }, r);
    assert.ok(e.alive);
  }
});

test('captura: chance entre 45% e 95%', () => {
  const c = makeCreature('tisna', 5, rng());
  assert.ok(Math.abs(captureChance(c) - 0.45) < 1e-9);
  c.hp = 1;
  assert.ok(captureChance(c) <= 0.95 && captureChance(c) > 0.9);
});

test('depleção: 5 mortes zeram espécie de 5% sem redistribuir', () => {
  const state = { habitats: {} };
  const hab = { id: 'h', table: [{ sp: 'tisna', chance: 50, min: 2, max: 3 }, { sp: 'brasal', chance: 5, min: 4, max: 5 }] };
  for (let i = 0; i < 5; i++) recordDeath(state, 'h', 'brasal', 0);
  const t = currentTable(hab, state.habitats.h, 10);
  assert.equal(t[1].current, 0);
  assert.equal(t[0].current, 50);
  // 0.6 * 100 = 60 > 50 → faixa vazia
  assert.equal(rollPopulation(hab, state.habitats.h, 10, new FixedRNG([0.6])), null);
  // após 12h do jogo os registros expiram
  assert.equal(currentTable(hab, state.habitats.h, 12 * 60 + 1)[1].current, 5);
});

test('derrota do jogador quando ninguém está apto', () => {
  const r = new RNG(7);
  const p = makeCreature('tisna', 2, r); p.id = 1; p.hp = 1;
  const e = makeCreature('brasal', 30, r); e.id = 2;
  const b = createBattle({ mode: 'wild', playerParty: [p], enemyParty: [e] });
  let guard = 0;
  while (!b.over && guard++ < 20) resolveTurn(b, { type: 'move', idx: 0 }, r);
  assert.equal(b.result, 'lose');
  assert.ok(!isAble(p));
  void maxHp;
});
