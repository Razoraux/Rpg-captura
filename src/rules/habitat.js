import { CFG } from '../config.js';

// Depleção por espécie (GDD cap. 7):
// chanceAtual(s) = max(0, chanceBase(s) − mortesAtivas(s)), em pontos percentuais.
// A parcela removida NÃO é redistribuída: vira ausência de encontro.

export function activeDeaths(records, sp, now) {
  return (records || []).filter((r) => r.sp === sp && r.expires > now).length;
}

export function currentTable(habitat, records, now) {
  return habitat.table.map((e) => ({ ...e, current: Math.max(0, e.chance - activeDeaths(records, e.sp, now)) }));
}

export function rollPopulation(habitat, records, now, rng) {
  const table = currentTable(habitat, records, now);
  let r = rng.next() * 100;
  for (const e of table) {
    if (r < e.current) return { sp: e.sp, level: rng.int(e.min, e.max) };
    r -= e.current;
  }
  return null; // faixa vazia
}

export function recordDeath(state, habitatId, sp, now) {
  const recs = (state.habitats[habitatId] ||= []);
  recs.push({ sp, expires: now + CFG.DEPLETION_HOURS * 60 });
}

export function pruneHabitats(state, now) {
  for (const k of Object.keys(state.habitats)) {
    state.habitats[k] = state.habitats[k].filter((r) => r.expires > now);
  }
}
