// HUD lateral: treinador e equipe (GDD cap. 23). Sem histórico de eventos.
import { partyList, playerStats, clockText } from '../state.js';
import { maxHp, displayName, xpFraction } from '../rules/creature.js';
import { creatureFrame } from '../gfx/creatures.js';

export class HUD {
  constructor(game, el) {
    this.game = game;
    this.el = el;
    this.dirty = true;
    this.last = 0;
    this.icons = new Map();
  }

  update(now) {
    const inBattle = !!this.game.battle;
    if (!this.dirty && now - this.last < (inBattle ? 150 : 1000)) return;
    this.dirty = false;
    this.last = now;
    this.render();
  }

  iconFor(c) {
    const key = c.sp;
    if (!this.icons.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = 44; cv.height = 44;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(creatureFrame(c.sp, 'front', 0.1, 22), 0, 0, 44, 44);
      this.icons.set(key, cv.toDataURL());
    }
    return this.icons.get(key);
  }

  render() {
    const s = this.game.state;
    if (!s) { this.el.innerHTML = ''; return; }
    const ps = playerStats(s);
    const hpF = s.player.hp / ps.maxHp;
    let html = `<div class="hud-trainer">
      <div class="hud-name"><b>${esc(s.player.name)}</b><span>Nv ${ps.level}</span></div>
      <div class="bar"><i style="width:${Math.round(hpF * 100)}%;background:var(--red)"></i></div>
      <div class="hud-meta"><span>PV ${s.player.hp}/${ps.maxHp}</span><span>${s.player.money} moedas</span></div>
      <div class="hud-meta"><span>${clockText(s.clock)}</span><span>Rep ${s.rep.toFixed(1)}</span></div>
    </div><div class="hud-party">`;
    const bv = this.game.battle?.views?.p;
    for (const real of partyList(s)) {
      // durante a batalha, a criatura em campo mostra os mesmos valores animados da tela de batalha
      const c = bv && bv.c === real ? { ...real, hp: bv.hp, level: bv.level, _xp: bv.xp } : real;
      const mx = bv && bv.c === real ? bv.maxHp : maxHp(c), f = c.alive ? c.hp / mx : 0;
      const col = f > 0.5 ? 'var(--green)' : f > 0.2 ? 'var(--yellow)' : 'var(--red)';
      const tag = !c.alive ? '<em class="dead">morto</em>' : c.hp <= 0 ? '<em class="faint">desmaiado</em>' : c.sequela ? '<em class="seq">sequela</em>' : '';
      html += `<div class="hud-c ${c.hp <= 0 ? 'down' : ''}">
        <img src="${this.iconFor(c)}" alt="">
        <div class="grow">
          <div class="hud-name"><b>${esc(displayName(c))}</b><span>Nv ${c.level}</span></div>
          <div class="bar"><i style="width:${Math.round(f * 100)}%;background:${col}"></i></div>
          <div class="bar xp"><i style="width:${Math.round((c._xp ?? xpFraction(c)) * 100)}%"></i></div>
          <div class="hud-meta"><span>${c.alive ? Math.max(0, Math.round(c.hp)) : 0}/${mx}</span>${tag}</div>
        </div></div>`;
    }
    if (!s.party.length) html += '<div class="hud-empty">Sem companheiros.</div>';
    html += '</div>';
    this.el.innerHTML = html;
  }
}

function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
