// Apresentação da batalha: reproduz a fila de eventos do motor, com animações por sprite.
import { creatureFrame } from '../gfx/creatures.js';
import { renderArt, makeCanvas } from '../gfx/pixel.js';
import { FX } from './effects.js';
import { MOVES } from '../data/moves.js';
import { TYPES } from '../data/types.js';
import { SPECIES } from '../data/species.js';
import { resolveTurn, forcedSwitch, activeOf } from '../rules/battle.js';
import { maxHp, displayName, xpFraction, isAble } from '../rules/creature.js';
import { COLORS } from '../ui/ui.js';
import { sfx, playMusic } from '../core/audio.js';

const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) ** 3;

function makeView(c) {
  return { c, hp: c ? c.hp : 0, maxHp: c ? maxHp(c) : 1, level: c ? c.level : 1, xp: c ? xpFraction(c) : 0,
    visible: false, ox: 0, oy: 0, alpha: 1, white: 0, grey: 0, scale: 1, rot: 0, sink: 0, squash: 1, blink: false, dark: 0 };
}

const platformCache = new Map();
function platform(rx, ry) {
  const key = `${rx}|${ry}`;
  if (!platformCache.has(key)) {
    platformCache.set(key, renderArt(rx * 2 + 4, ry * 2 + 6, rx * 2 + 4, (g) => {
      g.fill(g.ell(rx + 2, ry + 4, rx, ry), '#4e6e36');
      g.fill(g.ell(rx + 2, ry + 3, rx - 1, ry - 1), '#6f9a4c');
      g.fill(g.ell(rx + 2, ry + 2.5, rx * 0.8, ry * 0.7), '#88b260');
      g.fill(g.ell(rx * 0.7, ry + 2, rx * 0.22, ry * 0.25), '#b59c74');
    }, { palette: ['#4e6e36', '#6f9a4c', '#88b260', '#b59c74'], outline: '#34502a', inner: false }));
  }
  return platformCache.get(key);
}

function pouchSprite() {
  const c = makeCanvas(10, 10);
  const x = c.getContext('2d');
  const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  R(2, 3, 6, 6, '#7a5a3c'); R(3, 2, 4, 1, '#7a5a3c'); R(3, 4, 4, 4, '#a07850'); R(2, 1, 6, 1, '#d8b46a'); R(4, 0, 2, 2, '#d8b46a'); R(3, 6, 4, 1, '#d8b46a');
  return c;
}
const POUCH = typeof document !== 'undefined' ? pouchSprite() : null;

export class BattleScene {
  constructor(game, battle, opts) {
    this.game = game;
    this.b = battle;
    this.opts = opts;
    this.t = 0;
    this.particles = [];
    this.tweens = [];
    this.ghosts = [];
    this.views = { p: makeView(activeOf(battle, 'p')), e: makeView(activeOf(battle, 'e')) };
    this.phase = 'intro';
    this.menuIdx = 0;
    this.moveIdx = 0;
    this.slide = 0;
    this.dim = 0;
    this.white = 0;
    this.shake = { amp: 0, until: 0 };
    this.capture = null;
    this.showBoxes = { p: false, e: false };
    this.done = false;
    playMusic('batalha');
    this.intro();
  }

  // ---------- utilidades de animação ----------
  view(s) { return this.views[s]; }
  layout() {
    const W = this.game.W, H = this.game.H;
    const fieldH = H - 38;
    const se = Math.min(64, Math.floor(fieldH * 0.42 / 8) * 8);
    const sp = Math.min(80, Math.floor(fieldH * 0.5 / 8) * 8);
    return {
      W, H, fieldH, se, sp,
      e: { x: Math.round(W * 0.7), y: Math.round(fieldH * 0.5) },
      p: { x: Math.round(W * 0.28), y: Math.round(fieldH - 2) },
    };
  }
  feet(s) { const L = this.layout(); return L[s]; }
  size(s) { const L = this.layout(); return s === 'e' ? L.se : L.sp; }
  center(s) { const f = this.feet(s), sz = this.size(s); const v = this.views[s]; return { x: f.x + v.ox, y: f.y - sz * 0.42 + v.oy }; }

  tween(ms, fn) { return new Promise((res) => this.tweens.push({ ms, t: 0, fn, res })); }
  wait(ms) { return this.tween(ms, () => {}); }
  addParticle(p) { p.age = 0; p.delay = p.delay || 0; this.particles.push(p); return p; }
  ghost(s, ox, oy) { this.ghosts.push({ s, ox, oy, life: 160, age: 0 }); }
  screenShake(amp, ms) { this.shake = { amp, until: this.t + ms }; }
  flash(ms) { this.white = 1; this.tween(ms, (k) => { this.white = 1 - k; }); }

  say(text, opts = {}) { return this.game.ui.say(text, opts); }
  sayAuto(text, ms = 650) { return this.game.ui.say(text, { auto: ms }); }

  // ---------- fluxo ----------
  async intro() {
    const v = this.views;
    v.e.visible = true; v.e.dark = 1;
    await this.tween(650, (k) => { this.slide = 1 - easeOut(k); });
    await this.tween(300, (k) => { v.e.dark = 1 - k; });
    this.showBoxes.e = true;
    const e = v.e.c;
    if (this.b.mode === 'wild') await this.say(`Um ${displayName(e)} selvagem apareceu!`);
    else await this.say(`${this.b.enemyName} quer lutar!`);
    await this.sendIn('p');
    this.phase = 'menu';
  }

  async sendIn(s) {
    const v = this.views[s];
    const c = activeOf(this.b, s);
    Object.assign(v, makeView(c));
    const text = s === 'p' ? `Vai, ${displayName(c)}!` : `${this.b.enemyName} enviou ${displayName(c)}!`;
    this.sayAuto(text, 500);
    v.visible = true; v.white = 1; v.scale = 0.2;
    sfx('throw');
    await this.tween(260, (k) => { v.scale = lerp(0.2, 1.1, easeOut(k)); v.oy = -10 * Math.sin(k * Math.PI); });
    await this.tween(140, (k) => { v.scale = lerp(1.1, 1, k); v.white = 1 - k; });
    v.white = 0; v.scale = 1; v.oy = 0;
    this.showBoxes[s] = true;
    await this.waitDialog();
  }

  waitDialog() {
    return new Promise((res) => {
      const check = () => (this.game.ui.dialog ? requestAnimationFrame(check) : res());
      check();
    });
  }

  async act(action) {
    this.phase = 'busy';
    const inv = this.game.state.inventory;
    const events = resolveTurn(this.b, action, this.game.rng, inv);
    if (inv.laco <= 0) delete inv.laco;
    if (inv.curativo <= 0) delete inv.curativo;
    await this.play(events);
    if (!this.done && !this.b.over && !this.b.awaitingSwitch) this.phase = 'menu';
  }

  async play(events) {
    for (const ev of events) {
      await this.playOne(ev);
      if (this.done) return;
    }
  }

  async playOne(ev) {
    const V = this.views;
    switch (ev.t) {
      case 'text': await this.sayAuto(ev.text, 700); break;
      case 'disobey': {
        const v = V[ev.side];
        this.sayAuto(ev.text, 900);
        await this.tween(500, (k) => { v.ox = Math.sin(k * Math.PI * 4) * 3; });
        v.ox = 0;
        await this.waitDialog();
        break;
      }
      case 'use': {
        this.game.ui.say(ev.text, { auto: 99999, keep: true });
        await this.wait(380);
        const fx = FX[MOVES[ev.move].fx];
        await fx(this, ev.side, ev.side === 'p' ? 'e' : 'p');
        this.game.ui.closeDialog();
        break;
      }
      case 'miss': {
        const tgt = ev.side === 'p' ? 'e' : 'p';
        const v = V[tgt];
        sfx('miss');
        await this.tween(220, (k) => { v.ox = 10 * Math.sin(k * Math.PI); });
        v.ox = 0;
        await this.sayAuto(ev.text, 600);
        break;
      }
      case 'hit': await this.hitReaction(ev); break;
      case 'faint': {
        const v = V[ev.side];
        sfx('faint');
        await this.tween(520, (k) => { v.sink = easeOut(k); v.alpha = 1 - k * 0.3; });
        v.visible = false; v.sink = 0; v.alpha = 1;
        this.showBoxes[ev.side] = ev.side === 'p' ? false : this.showBoxes[ev.side];
        await this.say(ev.text);
        break;
      }
      case 'death': {
        const v = V[ev.side];
        sfx('death');
        await this.tween(700, (k) => { v.grey = k; });
        await this.tween(500, (k) => { v.rot = (ev.side === 'e' ? 1 : -1) * 1.45 * easeOut(k); });
        await this.tween(500, (k) => { v.alpha = 1 - k; });
        v.visible = false; v.rot = 0; v.grey = 0; v.alpha = 1;
        await this.say(ev.text);
        break;
      }
      case 'sequela': await this.say(ev.text); break;
      case 'xp': await this.xpAnim(ev); break;
      case 'levelup': {
        const v = V.p;
        v.maxHp = ev.maxHp; v.hp = ev.hp; v.level = ev.level;
        await this.say(ev.text);
        break;
      }
      case 'heal': {
        if (ev.side) {
          const v = V[ev.side];
          const from = v.hp;
          for (let i = 0; i < 10; i++) this.addParticle({ delay: i * 40, x: this.center(ev.side).x + (Math.random() - 0.5) * 30, y: this.center(ev.side).y + 14, vy: -0.8, life: 600, draw: (ctx, p) => { ctx.fillStyle = '#9ff09a'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } });
          sfx('heal');
          await this.tween(500, (k) => { v.hp = Math.round(lerp(from, ev.hpAfter, k)); });
        } else sfx('heal');
        await this.say(ev.text);
        break;
      }
      case 'withdraw': {
        const v = V[ev.side];
        this.sayAuto(ev.text, 400);
        sfx('throw');
        await this.tween(280, (k) => { v.scale = 1 - k * 0.8; v.white = k; v.alpha = 1 - k; });
        v.visible = false; v.white = 0; v.alpha = 1; v.scale = 1;
        this.showBoxes[ev.side] = false;
        await this.waitDialog();
        break;
      }
      case 'send': await this.sendIn(ev.side); break;
      case 'throw': await this.throwAnim(ev); break;
      case 'shake': await this.shakeAnim(ev); break;
      case 'captureOk': sfx('caught'); await this.say(ev.text); break;
      case 'captureFail': await this.sayAuto(ev.text, 700); break;
      case 'needSwitch': await this.forced(); break;
      case 'end': await this.finish(ev.result); break;
      default: break;
    }
  }

  async hitReaction(ev) {
    const v = this.views[ev.side];
    if (ev.eff === 0) return;
    sfx(ev.eff > 1 || ev.crit ? 'hitStrong' : ev.eff < 1 ? 'hitWeak' : 'hit');
    if (ev.eff > 1 || ev.crit) this.screenShake(3, 200);
    const from = v.hp;
    const dur = Math.max(350, Math.min(1100, (Math.abs(from - ev.hpAfter) / ev.maxHp) * 1400));
    await this.tween(420, (k) => { v.blink = Math.floor(k * 8) % 2 === 1; v.ox = Math.sin(k * Math.PI * 6) * 2 * (1 - k); });
    v.blink = false; v.ox = 0;
    await this.tween(dur, (k) => { v.hp = Math.round(lerp(from, ev.hpAfter, k)); });
    v.hp = ev.hpAfter;
  }

  async xpAnim(ev) {
    const v = this.views.p;
    this.sayAuto(ev.text, 500);
    for (const seg of ev.segments) {
      const dur = 250 + (seg.to - seg.from) * 900;
      let last = 0;
      await this.tween(dur, (k) => {
        v.xp = lerp(seg.from, seg.to, k);
        if (this.t - last > 60) { sfx('xp'); last = this.t; }
      });
      if (seg.levelUp) { sfx('levelup'); v.level += 1; this.flashBox = 1; await this.tween(300, (k) => { this.flashBox = 1 - k; }); v.xp = 0; }
    }
    await this.waitDialog();
  }

  async throwAnim(ev) {
    const L = this.layout();
    const tgt = this.center('e');
    this.sayAuto(ev.text, 400);
    const cap = { x: -10, y: L.fieldH * 0.75, rot: 0, visible: true, ground: this.feet('e').y - 6 };
    this.capture = cap;
    sfx('throw');
    await this.tween(520, (k) => {
      cap.x = lerp(-10, tgt.x, k); cap.y = lerp(L.fieldH * 0.75, tgt.y, k) - Math.sin(k * Math.PI) * 40; cap.rot = k * 12;
    });
    // o laço envolve a criatura
    const v = this.views.e;
    for (let i = 0; i < 3; i++) {
      this.addParticle({ delay: i * 60, x: tgt.x, y: tgt.y, life: 380, draw: (ctx, p) => {
        const k = p.age / p.life; const r = 26 * (1 - k) + 3;
        ctx.strokeStyle = '#d8b46a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.55, 0.3 * i, 0, 7); ctx.stroke();
      } });
    }
    await this.tween(200, (k) => { v.white = k; });
    await this.tween(260, (k) => { v.scale = 1 - k; v.oy = lerp(0, tgt.y - this.feet('e').y + this.size('e') * 0.42, k) * 0; });
    v.visible = false; v.scale = 1; v.white = 0;
    await this.tween(300, (k) => { cap.y = lerp(tgt.y, cap.ground, k * k); cap.rot = 12 + k * 4; });
    cap.rot = 0;
    await this.tween(140, (k) => { cap.y = cap.ground - 4 * Math.sin(k * Math.PI); });
    await this.waitDialog();
  }

  async shakeAnim(ev) {
    const cap = this.capture;
    await this.wait(300);
    for (let i = 0; i < ev.n; i++) {
      sfx('shake');
      await this.tween(380, (k) => { cap.rot = Math.sin(k * Math.PI * 2) * 0.5; });
      cap.rot = 0;
      await this.wait(420);
    }
    if (ev.ok) {
      for (let i = 0; i < 8; i++) this.addParticle({ x: cap.x, y: cap.y - 3, vx: Math.cos(i) * 1.2, vy: -Math.abs(Math.sin(i)) * 1.4 - 0.4, g: 0.04, life: 700, draw: (ctx, p) => { ctx.fillStyle = '#ffe08a'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); } });
      cap.dim = true;
      await this.wait(300);
    } else {
      sfx('escape');
      for (let i = 0; i < 10; i++) this.addParticle({ x: cap.x, y: cap.y, vx: Math.cos(i * 0.63) * 1.6, vy: Math.sin(i * 0.63) * 1.6, life: 380, draw: (ctx, p) => { ctx.fillStyle = '#d8b46a'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); } });
      this.capture = null;
      const v = this.views.e;
      v.visible = true; v.white = 1; v.scale = 0.2;
      await this.tween(240, (k) => { v.scale = lerp(0.2, 1, easeOut(k)); v.white = 1 - k; });
      v.white = 0; v.scale = 1;
    }
  }

  async forced() {
    const idx = await this.game.panels.party({ mode: 'forced', title: 'Escolha quem entra' });
    const evs = forcedSwitch(this.b, idx);
    await this.play(evs);
  }

  async finish(result) {
    this.phase = 'done';
    if (result === 'win') playMusic('vitoria');
    await this.wait(200);
    await this.tween(400, (k) => { this.fade = k; });
    this.done = true;
    this.opts.onEnd(result, this);
  }

  // ---------- entrada do menu ----------
  update(dt, input) {
    this.t += dt;
    for (const tw of [...this.tweens]) {
      tw.t += dt;
      const k = Math.min(1, tw.t / tw.ms);
      tw.fn(k);
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(tw), 1); tw.res(); }
    }
    for (const p of [...this.particles]) {
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.age += dt;
      if (p.update) p.update(p);
      else { p.x += (p.vx || 0) * dt / 16; p.y += (p.vy || 0) * dt / 16; if (p.g) p.vy += p.g * dt / 16; }
      if (p.age >= p.life) { this.particles.splice(this.particles.indexOf(p), 1); p.onEnd?.(); }
    }
    for (const g of [...this.ghosts]) { g.age += dt; if (g.age > g.life) this.ghosts.splice(this.ghosts.indexOf(g), 1); }

    if (this.game.ui.active || this.game.panels.open) return;
    if (this.phase === 'menu') {
      const d = input.consumeDir();
      if (d) {
        const m = this.menuIdx;
        const nx = { left: m % 2 ? m - 1 : m, right: m % 2 ? m : m + 1, up: m >= 2 ? m - 2 : m, down: m < 2 ? m + 2 : m }[d];
        if (nx !== m) { this.menuIdx = nx; sfx('select'); }
      }
      if (input.consume('a')) this.chooseMenu(this.menuIdx);
      input.consume('b');
    } else if (this.phase === 'moves') {
      const p = activeOf(this.b, 'p');
      const n = p.moves.length;
      const d = input.consumeDir();
      if (d) {
        const m = this.moveIdx;
        let nx = { left: m % 2 ? m - 1 : m, right: m % 2 ? m : m + 1, up: m >= 2 ? m - 2 : m, down: m < 2 ? m + 2 : m }[d];
        if (nx >= n) nx = m;
        if (nx !== m) { this.moveIdx = nx; sfx('select'); }
      }
      if (input.consume('a')) this.chooseMove(this.moveIdx);
      if (input.consume('b')) { sfx('cancel'); this.phase = 'menu'; }
    }
  }

  async chooseMenu(i) {
    sfx('confirm');
    this.menuIdx = i;
    const inv = this.game.state.inventory;
    if (i === 0) { this.phase = 'moves'; this.moveIdx = Math.min(this.moveIdx, activeOf(this.b, 'p').moves.length - 1); return; }
    if (i === 1) {
      this.phase = 'busy';
      const choice = await this.game.panels.bag({ mode: 'battle', battle: this.b });
      if (!choice) { this.phase = 'menu'; return; }
      if (choice.item === 'laco') {
        if (this.b.mode !== 'wild') { await this.say('Não se captura a criatura de outra pessoa.'); this.phase = 'menu'; return; }
        if (!(inv.laco > 0)) { this.phase = 'menu'; return; }
        await this.act({ type: 'capture' });
        return;
      }
      if (choice.item === 'curativo') {
        const idx = await this.game.panels.party({ mode: 'item', title: 'Usar Curativo em quem?', item: 'curativo' });
        if (idx === null) { this.phase = 'menu'; return; }
        const c = this.b.p.party[idx];
        await this.act({ type: 'item', item: 'curativo', target: c.id });
        return;
      }
      this.phase = 'menu';
      return;
    }
    if (i === 2) {
      this.phase = 'busy';
      const idx = await this.game.panels.party({ mode: 'switch', title: 'Trocar por quem?' });
      if (idx === null || idx === this.b.p.active) { this.phase = 'menu'; return; }
      await this.act({ type: 'switch', to: idx });
      return;
    }
    if (i === 3) await this.act({ type: 'run' });
  }

  chooseMove(i) {
    const p = activeOf(this.b, 'p');
    const m = p.moves[i];
    if (!m) return;
    if (m.pp <= 0 && p.moves.some((x) => x.pp > 0)) { sfx('cancel'); this.game.ui.toast('Sem usos restantes!'); return; }
    sfx('confirm');
    this.act({ type: 'move', idx: i });
  }

  // ---------- desenho (resolução lógica) ----------
  draw(ctx, W, H) {
    const L = this.layout();
    let sx = 0, sy = 0;
    if (this.t < this.shake.until) { sx = Math.round((Math.random() - 0.5) * 2 * this.shake.amp); sy = Math.round((Math.random() - 0.5) * 2 * this.shake.amp); }
    ctx.save();
    ctx.translate(sx, sy);
    this.drawBg(ctx, W, L.fieldH);
    const slideE = -this.slide * W * 0.9, slideP = this.slide * W * 0.9;
    // plataformas
    const pe = platform(Math.round(L.se * 0.62), Math.round(L.se * 0.15));
    ctx.drawImage(pe, Math.round(L.e.x - pe.width / 2 + slideE), Math.round(L.e.y - pe.height / 2 - 1));
    const pp = platform(Math.round(L.sp * 0.62), Math.round(L.sp * 0.14));
    ctx.drawImage(pp, Math.round(L.p.x - pp.width / 2 + slideP), Math.round(L.p.y - pp.height / 2 - 2));

    this.drawCreature(ctx, 'e', slideE);
    if (this.capture) {
      const c = this.capture;
      ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(c.rot);
      if (c.dim) ctx.globalAlpha = 0.75;
      ctx.drawImage(POUCH, -5, -5); ctx.restore();
    }
    this.drawCreature(ctx, 'p', slideP);
    for (const p of this.particles) if (p.delay <= 0 && p.draw) p.draw(ctx, p);
    ctx.restore();
    if (this.dim > 0) { ctx.fillStyle = `rgba(10,6,16,${this.dim})`; ctx.fillRect(0, 0, W, H); }
    if (this.white > 0) { ctx.fillStyle = `rgba(255,255,255,${this.white * 0.7})`; ctx.fillRect(0, 0, W, H); }
    // painel inferior
    ctx.fillStyle = '#16141e'; ctx.fillRect(0, L.fieldH, W, H - L.fieldH);
    if (this.fade) { ctx.fillStyle = `rgba(0,0,0,${this.fade})`; ctx.fillRect(0, 0, W, H); }
  }

  drawBg(ctx, W, fh) {
    const m = this.game.state.clock % 1440, h = m / 60;
    const night = h >= 20 || h < 5, dusk = (h >= 17 && h < 20) || (h >= 5 && h < 7);
    const sky = night ? ['#1a2244', '#2c3560'] : dusk ? ['#e0956a', '#f2c08a'] : ['#8fb4cf', '#c9dbe2'];
    const g = ctx.createLinearGradient(0, 0, 0, fh * 0.45);
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, fh);
    // nuvens lentas
    ctx.fillStyle = night ? 'rgba(200,210,240,0.15)' : 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 97 + this.t * 0.004 * (1 + i * 0.3)) % (W + 80)) - 40, y = 8 + i * 9;
      ctx.fillRect(Math.round(x), y, 30 + i * 6, 3); ctx.fillRect(Math.round(x) + 6, y - 2, 16, 2);
    }
    // morros e silhuetas pós-guerra
    const hill = (base, amp, freq, color, ph) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, fh);
      for (let x = 0; x <= W; x += 2) ctx.lineTo(x, Math.round(base + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.7 + ph) * amp * 0.3));
      ctx.lineTo(W, fh); ctx.fill();
    };
    hill(fh * 0.36, 6, 0.02, night ? '#25304a' : '#8aa0a0', 1);
    ctx.fillStyle = night ? '#1d2538' : '#6e8484';
    for (const [x, w, hh] of [[0.12, 6, 18], [0.18, 4, 10], [0.55, 5, 22], [0.83, 7, 14]]) ctx.fillRect(Math.round(W * x), Math.round(fh * 0.36 - hh), w, hh + 4);
    hill(fh * 0.42, 4, 0.035, night ? '#2a3d34' : '#6f9070', 3);
    const gg = ctx.createLinearGradient(0, fh * 0.42, 0, fh);
    gg.addColorStop(0, night ? '#2e4a30' : '#7da35a'); gg.addColorStop(1, night ? '#22381f' : '#5d8a40');
    ctx.fillStyle = gg; ctx.fillRect(0, Math.round(fh * 0.46), W, fh);
    ctx.fillStyle = night ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)';
    for (let y = Math.round(fh * 0.5); y < fh; y += 6) ctx.fillRect(0, y, W, 1);
  }

  drawCreature(ctx, s, slide) {
    const v = this.views[s];
    if (!v.visible || !v.c) return;
    const f = this.feet(s), size = this.size(s);
    const phase = ((this.t / (s === 'e' ? 1500 : 1650)) + (s === 'e' ? 0.3 : 0)) % 1;
    const spr = creatureFrame(v.c.sp, s === 'e' ? 'front' : 'back', phase, size);
    if (v.blink) return;
    for (const g of this.ghosts) if (g.s === s) {
      ctx.globalAlpha = 0.35 * (1 - g.age / g.life);
      ctx.drawImage(spr, Math.round(f.x - size / 2 + g.ox + slide), Math.round(f.y - size + g.oy));
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.globalAlpha = v.alpha;
    const fx = Math.round(f.x + v.ox + slide), fy = Math.round(f.y + v.oy);
    if (v.sink > 0) { ctx.beginPath(); ctx.rect(fx - size, fy - size * 2, size * 2, size * 2); ctx.clip(); }
    ctx.translate(fx, fy + v.sink * size);
    if (v.rot) ctx.rotate(v.rot);
    ctx.scale(v.scale * (2 - v.squash), v.scale * v.squash);
    const filters = [];
    if (v.grey > 0) filters.push(`grayscale(${v.grey}) brightness(${1 - v.grey * 0.3})`);
    if (v.white > 0) filters.push(`brightness(${1 + v.white * 3})`);
    if (v.dark > 0) filters.push(`brightness(${1 - v.dark * 0.85})`);
    if (filters.length) ctx.filter = filters.join(' ');
    ctx.drawImage(spr, -size / 2, -size);
    ctx.restore();
  }

  // ---------- interface (resolução de tela) ----------
  drawUI(ctx) {
    const ui = this.game.ui, L = this.layout(), S = this.game.scale;
    if (this.showBoxes.e && this.views.e.visible !== undefined) this.infoBox(ctx, 'e', 4, 5);
    if (this.showBoxes.p) this.infoBox(ctx, 'p', L.W - 116, L.fieldH - 40);
    if (this.game.ui.active || this.game.panels.open) return;
    const y = L.fieldH + 3, h = L.H - L.fieldH - 6;
    if (this.phase === 'menu') {
      const p = activeOf(this.b, 'p');
      const bw = Math.min(150, Math.floor(L.W * 0.55));
      ui.box(ctx, 3, y, L.W - bw - 5, h);
      ui.text(ctx, `O que ${displayName(p)}`, 10, y + 6, 10);
      ui.text(ctx, 'vai fazer?', 10, y + 18, 10);
      const labels = ['LUTAR', 'MOCHILA', 'EQUIPE', 'FUGIR'];
      const colors = ['#b8503e', '#b8923e', '#4e8a52', '#4e6e9a'];
      const x0 = L.W - bw - 1, cw = (bw - 4) / 2, ch = (h - 2) / 2;
      labels.forEach((lab, i) => {
        const cx = x0 + (i % 2) * (cw + 2), cy = y + Math.floor(i / 2) * (ch + 2);
        ui.box(ctx, cx, cy, cw, ch, i === this.menuIdx ? colors[i] : COLORS.panel);
        ui.text(ctx, lab, cx + cw / 2, cy + ch / 2 - 5, 9, i === this.menuIdx ? '#fff' : COLORS.text, 'center', true);
        ui.hitboxes.push({ x: cx, y: cy, w: cw, h: ch, fn: () => this.chooseMenu(i) });
      });
    } else if (this.phase === 'moves') {
      const p = activeOf(this.b, 'p');
      const infoW = Math.min(84, Math.floor(L.W * 0.3));
      const gw = L.W - infoW - 8;
      const cw = (gw - 2) / 2, ch = (h - 2) / 2;
      for (let i = 0; i < 4; i++) {
        const cx = 3 + (i % 2) * (cw + 2), cy = y + Math.floor(i / 2) * (ch + 2);
        const m = p.moves[i];
        if (!m) { ui.box(ctx, cx, cy, cw, ch, '#141218'); ui.text(ctx, '—', cx + cw / 2, cy + ch / 2 - 5, 9, COLORS.dim, 'center'); continue; }
        const mv = MOVES[m.id];
        const sel = i === this.moveIdx;
        ui.box(ctx, cx, cy, cw, ch, sel ? TYPES[mv.type].color : COLORS.panel);
        ui.text(ctx, mv.name, cx + cw / 2, cy + ch / 2 - 5, 8.5, sel ? '#fff' : COLORS.text, 'center', true);
        ui.hitboxes.push({ x: cx, y: cy, w: cw, h: ch, fn: () => { if (this.moveIdx === i) this.chooseMove(i); else { this.moveIdx = i; sfx('select'); } } });
      }
      const m = p.moves[this.moveIdx];
      const ix = L.W - infoW - 3;
      ui.box(ctx, ix, y, infoW, h);
      if (m) {
        const mv = MOVES[m.id];
        ui.text(ctx, `${TYPES[mv.type].name} · ${mv.cat === 'fis' ? 'Fís.' : 'Esp.'}`, ix + 6, y + 5, 7.5, TYPES[mv.type].color);
        ui.text(ctx, `Poder ${mv.power}  Prec ${mv.acc}`, ix + 6, y + 15, 7.5);
        ui.text(ctx, `Usos ${m.pp}/${mv.pp}`, ix + 6, y + 25, 7.5, m.pp === 0 ? COLORS.red : COLORS.text);
      }
      // voltar
      ui.hitboxes.push({ x: ix, y, w: infoW, h, fn: () => { sfx('cancel'); this.phase = 'menu'; } });
    }
  }

  infoBox(ctx, s, x, y) {
    const ui = this.game.ui, S = this.game.scale;
    const v = this.views[s];
    if (!v.c) return;
    const w = s === 'p' ? 112 : 108, h = s === 'p' ? 36 : 26;
    ui.box(ctx, x, y, w, h, this.flashBox && s === 'p' ? '#3a3a20' : COLORS.panel);
    ui.text(ctx, displayName(v.c), x + 6, y + 4, 9, COLORS.text, 'left', true);
    ui.text(ctx, `Nv ${v.level}`, x + w - 6, y + 4, 8, COLORS.accent, 'right');
    if (v.c.sequela) ui.text(ctx, 'SEQ', x + w - 34, y + 4.5, 7, COLORS.red, 'right', true);
    // barra de PV
    const bx = x + 18, by = y + 16, bw = w - 24;
    ui.text(ctx, 'PV', x + 6, by - 2.5, 6.5, COLORS.accent, 'left', true);
    const frac = Math.max(0, v.hp / v.maxHp);
    ctx.fillStyle = '#0c0a10'; ctx.fillRect(bx * S, by * S, bw * S, 4 * S);
    ctx.fillStyle = '#3a3646'; ctx.fillRect((bx + 1) * S, (by + 1) * S, (bw - 2) * S, 2 * S);
    ctx.fillStyle = frac > 0.5 ? COLORS.green : frac > 0.2 ? COLORS.yellow : COLORS.red;
    ctx.fillRect((bx + 1) * S, (by + 1) * S, Math.round((bw - 2) * frac * S), 2 * S);
    if (s === 'p') {
      ui.text(ctx, `${Math.max(0, Math.round(v.hp))}/${v.maxHp}`, x + w - 6, y + 21, 7.5, COLORS.text, 'right');
      // barra de XP sob a de PV (GDD cap. 12)
      const xy = y + 31;
      ctx.fillStyle = '#0c0a10'; ctx.fillRect(bx * S, xy * S, bw * S, 3 * S);
      ctx.fillStyle = '#5ab0e8'; ctx.fillRect((bx + 1) * S, (xy + 1) * S, Math.round((bw - 2) * Math.min(1, v.xp) * S), 1 * S);
      ui.text(ctx, 'XP', x + 6, xy - 3, 6, '#5ab0e8', 'left', true);
    }
  }
}

export { isAble, SPECIES };
