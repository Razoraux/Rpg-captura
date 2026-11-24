// Núcleo do jogo: laço principal, cenas, transições, scripts, batalhas e save.
import { CFG } from './config.js';
import { RNG } from './core/rng.js';
import { Input } from './core/input.js';
import { initAudio, sfx, playMusic, setSound } from './core/audio.js';
import { writeSave, readSave, hasSave, initCloud } from './core/save.js';
import { buildTiles } from './gfx/tiles.js';
import { creatureFrame } from './gfx/creatures.js';
import { MAPS } from './data/maps.js';
import { SPECIES } from './data/species.js';
import { ITEMS } from './data/items.js';
import { Overworld } from './world/overworld.js';
import { SCRIPTS } from './world/scripts.js';
import { BattleScene } from './battle/battleScene.js';
import { createBattle } from './rules/battle.js';
import { makeCreature, healFull, isAble, displayName } from './rules/creature.js';
import { recordDeath, pruneHabitats } from './rules/habitat.js';
import { newState, registerCreature, partyList, reserveList, addCaptured, buryDead, addItem, itemCount, changeRep } from './state.js';
import { UI } from './ui/ui.js';
import { Panels } from './ui/panels.js';
import { HUD } from './ui/hud.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('screen');
    this.ctx = this.canvas.getContext('2d');
    this.buffer = document.createElement('canvas');
    this.bctx = this.buffer.getContext('2d');
    this.input = new Input();
    this.input.bindButtons(document.getElementById('controls'));
    this.ui = new UI(this);
    this.panels = new Panels(this, document.getElementById('panels'));
    this.hud = new HUD(this, document.getElementById('hud'));
    this.rng = new RNG();
    this.state = null;
    this.world = new Overworld(this);
    this.battle = null;
    this.busy = 0;
    this.fadeA = 0;
    this.trans = null;
    this.mode = 'title';
    this.titleT = 0;
    this.scale = 3; this.W = 240; this.H = 160;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(document.getElementById('stage'));
    window.visualViewport?.addEventListener('resize', () => this.resize());
    screen.orientation?.addEventListener?.('change', () => setTimeout(() => this.resize(), 120));
    this.canvas.addEventListener('pointerdown', (e) => {
      initAudio();
      const r = this.canvas.getBoundingClientRect();
      const lx = ((e.clientX - r.left) / r.width) * this.W, ly = ((e.clientY - r.top) / r.height) * this.H;
      this.ui.tap(lx, ly);
    });
    document.addEventListener('pointerdown', () => initAudio(), { once: true });
    document.addEventListener('keydown', () => initAudio(), { once: true });
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
    this.start();
  }

  // ---------- tela ----------
  resize() {
    const stage = document.getElementById('stage');
    const r = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const dw = Math.max(1, Math.floor(r.width * dpr)), dh = Math.max(1, Math.floor(r.height * dpr));
    let s = Math.max(1, Math.floor(dw / CFG.MIN_LOGICAL_W));
    while (s > 1 && dh / s < 168) s--;
    this.scale = s;
    this.W = Math.ceil(dw / s);
    this.H = Math.ceil(dh / s);
    this.canvas.width = dw; this.canvas.height = dh;
    this.canvas.style.width = `${r.width}px`; this.canvas.style.height = `${r.height}px`;
    this.buffer.width = this.W; this.buffer.height = this.H;
    this.ctx.imageSmoothingEnabled = false;
    this.bctx.imageSmoothingEnabled = false;
    if (this.hud) this.hud.dirty = true;
  }

  // ---------- início ----------
  async start() {
    try { await document.fonts?.load?.('16px "Pixelify Sans"'); } catch { /* fonte opcional */ }
    buildTiles();
    await Promise.race([initCloud(), this.wait(9000)]);
    const choice = await this.panels.title(hasSave());
    initAudio();
    if (choice === 'continue') {
      const s = readSave();
      if (s) { this.loadState(s); return; }
    }
    await this.newGame();
  }

  async newGame() {
    const name = await this.panels.askName();
    this.state = newState(name);
    this.mode = 'intro';
    this.fadeA = 1;
    const lines = [
      'Dez anos depois da guerra, a vila de Rescaldo ainda junta os próprios pedaços.',
      'Você tem dezoito anos. Cresceu sem pais, entre ruínas, vivendo de bicos.',
      'Hoje, como todo dia, a fome te acordou cedo.',
    ];
    for (const l of lines) await this.ui.say(l);
    this.mode = 'world';
    this.world.load('barraco', 3, 3, 'down');
    this.applyMusic();
    this.hud.dirty = true;
    await this.fadeTo(0, 600);
    this.save(false);
  }

  loadState(s) {
    this.state = s;
    setSound(s.settings?.sound !== false);
    this.mode = 'world';
    const p = s.player;
    this.world.load(p.map, p.x, p.y, p.dir);
    this.applyMusic();
    this.hud.dirty = true;
    this.fadeA = 1;
    this.fadeTo(0, 500);
  }

  applyMusic() {
    playMusic(this.world.mapId === 'posto' ? 'posto' : 'vila');
  }

  // ---------- laço ----------
  frame(now) {
    const dt = Math.min(50, now - this.last);
    this.last = now;
    try { this.update(dt); this.draw(); } catch (e) { console.error(e); }
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  update(dt) {
    if (this.fade) {
      this.fade.t += dt;
      const k = Math.min(1, this.fade.t / this.fade.ms);
      this.fadeA = this.fade.from + (this.fade.to - this.fade.from) * k;
      if (k >= 1) { const r = this.fade.res; this.fade = null; r(); }
    }
    if (this.trans) { this.trans.t += dt; if (this.trans.t >= this.trans.ms) { const r = this.trans.res; this.trans = null; r(); } }
    const uiBusy = this.ui.update(this.input, dt);
    if (this.mode === 'title') { this.titleT += dt; return; }
    if (this.mode === 'battle' && this.battle) this.battle.update(dt, this.input);
    else if (this.mode === 'world' && this.state) this.world.update(dt, uiBusy || this.busy > 0 || this.panels.open || !!this.fade || !!this.trans);
    this.hud.update(performance.now());
  }

  draw() {
    const b = this.bctx, W = this.W, H = this.H;
    if (this.mode === 'title' || this.mode === 'intro') this.drawTitle(b, W, H);
    else if (this.mode === 'battle' && this.battle) this.battle.draw(b, W, H);
    else if (this.state) this.world.draw(b, W, H);
    if (this.trans) this.drawTransition(b, W, H);
    if (this.fadeA > 0) { b.fillStyle = `rgba(8,6,12,${this.fadeA})`; b.fillRect(0, 0, W, H); }
    this.ctx.drawImage(this.buffer, 0, 0, W * this.scale, H * this.scale);
    this.ui.beginFrame();
    if (this.mode === 'battle' && this.battle) this.battle.drawUI(this.ctx);
    this.ui.draw(this.ctx);
  }

  drawTitle(b, W, H) {
    const t = this.titleT;
    const g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1c1626'); g.addColorStop(1, '#3a2224');
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const k = ((t / 6000) + i * 0.137) % 1;
      const x = (i * 53.7) % W + Math.sin(k * 9 + i) * 6, y = H - k * H * 1.1;
      b.fillStyle = k < 0.5 ? '#ffb13b' : '#a8442a';
      b.fillRect(Math.round(x), Math.round(y), k < 0.3 ? 2 : 1, k < 0.3 ? 2 : 1);
    }
    if (this.mode === 'title') {
      const sz = Math.min(96, Math.floor(H * 0.42 / 8) * 8);
      const fr = creatureFrame('brasal', 'front', (t / 1500) % 1, sz);
      b.drawImage(fr, Math.round(W / 2 - sz / 2), Math.round(H - sz - 6));
      const r2 = creatureFrame('rapino', 'front', (t / 1300 + 0.4) % 1, Math.round(sz * 0.6));
      b.drawImage(r2, Math.round(W / 2 - sz * 1.05), Math.round(H - sz * 0.6 - 6));
      const r3 = creatureFrame('tisna', 'front', (t / 1100 + 0.2) % 1, Math.round(sz * 0.55));
      b.drawImage(r3, Math.round(W / 2 + sz * 0.5), Math.round(H - sz * 0.55 - 6));
    }
  }

  drawTransition(b, W, H) {
    const k = this.trans.t / this.trans.ms;
    if (k < 0.3) {
      if (Math.floor(k * 20) % 2 === 0) { b.fillStyle = 'rgba(255,255,255,0.6)'; b.fillRect(0, 0, W, H); }
      return;
    }
    const kk = (k - 0.3) / 0.7;
    const bars = 10, bh = Math.ceil(H / bars);
    b.fillStyle = '#0c0a10';
    for (let i = 0; i < bars; i++) {
      const w = Math.min(1, kk * 1.6 - (i % 2 ? 0.15 : 0)) * W;
      if (w <= 0) continue;
      if (i % 2) b.fillRect(W - w, i * bh, w, bh); else b.fillRect(0, i * bh, w, bh);
    }
  }

  fadeTo(to, ms = 300) {
    return new Promise((res) => { this.fade = { from: this.fadeA, to, ms, t: 0, res }; });
  }

  // ---------- API para scripts ----------
  get flags() { return this.state.flags; }
  say(text, opts) { return this.ui.say(text, opts); }
  choose(options, opts) { return this.ui.choose(options, opts); }
  wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  give(id, n = 1) { addItem(this.state, id, n); this.hud.dirty = true; }
  count(id) { return itemCount(this.state, id); }
  money(n) { this.state.player.money += n; this.hud.dirty = true; }
  sfx(n) { sfx(n); }
  addCreature(sp, level, opts = {}) {
    const c = registerCreature(this.state, makeCreature(sp, level, this.rng, { owner: 'player', ...opts }));
    addCaptured(this.state, c);
    this.state.dex.seen[sp] = true; this.state.dex.caught[sp] = true;
    return c;
  }
  healParty() {
    for (const c of partyList(this.state)) healFull(c);
    this.onPartyChanged();
  }
  async healAnimation() {
    const n = partyList(this.state).length;
    sfx('heal');
    let t0 = performance.now();
    this.world.healGlow = (ctx, x, y) => {
      const t = performance.now() - t0;
      for (let i = 0; i < n; i++) {
        const on = t > i * 180;
        if (!on) continue;
        const px = x + 2 + (i % 3) * 5, py = y - 1 + Math.floor(i / 3) * 4;
        const glow = Math.floor(t / 120 + i) % 2;
        ctx.fillStyle = glow ? '#ffe08a' : '#f08a4a';
        ctx.fillRect(px, py, 3, 3);
      }
      if (t > n * 180 + 400 && Math.floor(t / 100) % 2) { ctx.fillStyle = 'rgba(255,255,220,0.5)'; ctx.fillRect(x, y - 8, 16, 20); }
    };
    await this.wait(1900);
    this.world.healGlow = null;
  }
  async movePlayer(dir) {
    const w = this.world;
    w.startMove(w.player, dir);
    await new Promise((res) => { const chk = () => (w.player.moving ? requestAnimationFrame(chk) : res()); chk(); });
    Object.assign(this.state.player, { x: w.player.x, y: w.player.y, dir: w.player.dir });
  }
  onPartyChanged() { this.hud.dirty = true; this.world.refreshFollower(); }

  async runScript(nameOrFn, ctx = {}) {
    const fn = typeof nameOrFn === 'function' ? nameOrFn : SCRIPTS[nameOrFn];
    if (!fn) return;
    this.busy++;
    try { await fn(this, ctx); } catch (e) { console.error(e); } finally { this.busy--; this.input.clear(); }
  }

  advanceClock(min) {
    this.state.clock += min;
    if (this.state.clock % 60 < min) pruneHabitats(this.state, this.state.clock);
    this.hud.dirty = true;
  }

  // ---------- portas ----------
  async enterBuilding(b) {
    this.busy++;
    sfx('door');
    await this.fadeTo(1, 220);
    const m = MAPS[b.to];
    let mx = 0, my = 0;
    m.rows.forEach((r, y) => { const x = r.indexOf('M'); if (x >= 0) { mx = x; my = y; } });
    this.world.load(b.to, mx, my - 1, 'up');
    this.applyMusic();
    await this.fadeTo(0, 220);
    this.busy--;
    this.save(false);
  }
  async exitBuilding(mapId) {
    this.busy++;
    sfx('door');
    await this.fadeTo(1, 220);
    const out = MAPS[mapId].exit.to;
    const b = MAPS[out].buildings.find((x) => x.to === mapId);
    this.world.load(out, b.x + b.door[0], b.y + b.door[1] + 1, 'down');
    this.applyMusic();
    await this.fadeTo(0, 220);
    this.busy--;
  }

  // ---------- batalhas ----------
  async startWildBattle(found, habitatId) {
    this.busy++;
    const e = makeCreature(found.sp, found.level, this.rng, { owner: null });
    e.id = `w${Date.now()}`;
    this.state.dex.seen[found.sp] = true;
    sfx('encounter');
    await new Promise((res) => { this.trans = { t: 0, ms: 900, res }; });
    const b = createBattle({ mode: 'wild', playerParty: partyList(this.state), enemyParty: [e], habitatId });
    this.battle = new BattleScene(this, b, { onEnd: (result) => this.endBattle(result, b, habitatId) });
    this.mode = 'battle';
    this.busy--;
  }

  async endBattle(result, b, habitatId) {
    const s = this.state;
    this.busy++;
    this.mode = 'world';
    this.battle = null;
    this.applyMusic();
    this.advanceClock(5);
    const enemy = b.e.party[0];
    const lost = [];
    for (const c of b.deadDuringBattle) {
      if (c === enemy) continue;
      c.deathNote = `morreu lutando contra ${SPECIES[enemy.sp].name} na ${habitatId === 'trilha_norte' ? 'Trilha Norte' : 'natureza'}`;
      lost.push(c);
    }
    await this.fadeTo(0, 250);
    try {
      if (result === 'captured') {
        const c = registerCreature(s, enemy);
        c.owner = 'player'; c.origin = 'selvagem'; c.friendship = CFG.FRIENDSHIP.CAPTURED_START;
        const where = addCaptured(s, c);
        s.dex.caught[c.sp] = true;
        if (where === 'reserve') await this.say(`A equipe está cheia. ${displayName(c)} foi enviado à reserva do Posto.`);
        const n = await this.choose(['Dar um nome', 'Não'], { cancel: 1, start: 1, title: `Apelido para ${displayName(c)}?` });
        if (n === 0) { const nm = await this.panels.askName(`Nome para ${SPECIES[c.sp].name}:`); c.nick = nm.slice(0, 12); }
      }
      if (result === 'win' || (b.deadDuringBattle.includes(enemy))) await this.afterDefeat(enemy, habitatId, b.deadDuringBattle.includes(enemy));
      if (result === 'win') { s.player.xp += 4; }
      const dead = buryDead(s);
      if (dead.length) {
        for (const c of lost) await this.say(`${displayName(c)} não vai voltar.`);
        const ok = this.save(false);
        this.ui.toast(ok ? 'Perda registrada (salvo).' : 'Falha ao salvar!', 2200);
      }
      if (result === 'lose') await this.whiteout();
      else this.save(false);
    } finally {
      this.onPartyChanged();
      this.busy--;
    }
  }

  // Material comum sempre; abate e extração conforme escolha e ferramenta (GDD cap. 20)
  async afterDefeat(enemy, habitatId, diedInBattle) {
    const s = this.state, sp = SPECIES[enemy.sp];
    const [common, mn, mx] = sp.material.common;
    const qty = this.rng.int(mn, mx);
    let killed = diedInBattle;
    if (!diedInBattle) {
      const hasBlade = this.count('lamina') > 0;
      const opts = hasBlade ? ['Poupar', 'Abater'] : ['Poupar'];
      await this.say(`${sp.name} está caído, respirando com dificuldade.`, { keep: false });
      const c = await this.choose(opts, { cancel: 0, title: 'O que fazer?' });
      if (c === 1) { killed = true; enemy.alive = false; await this.say(`Você abateu o ${sp.name}.`); sfx('death'); }
      else await this.say(`Você deixa o ${sp.name} ir. Ele se arrasta para dentro do mato.`);
    }
    addItem(s, common, qty);
    await this.say(`Você recolheu ${qty} ${ITEMS[common].name}.`);
    if (killed) {
      recordDeath(s, habitatId, enemy.sp, s.clock);
      changeRep(s, CFG.REP_KILL_WILD);
      const [extra, tool] = sp.material.extra;
      if (this.count(tool) > 0) {
        const c = await this.choose(['Extrair', 'Deixar'], { cancel: 1, title: `Extrair ${ITEMS[extra].name}?` });
        if (c === 0) { addItem(s, extra, 1); sfx('confirm'); await this.say(`Você extraiu 1 ${ITEMS[extra].name}.`); }
      } else await this.say(`Seria preciso uma ${ITEMS[tool].name} para extrair ${ITEMS[extra].name}.`);
    }
    this.hud.dirty = true;
  }

  // Derrota sem morte do protagonista: retirada de emergência ao Posto (GDD cap. 16)
  async whiteout() {
    const s = this.state;
    await this.say('Sua equipe não consegue mais lutar.');
    await this.say('Você junta seus companheiros e corre de volta à vila.');
    await this.fadeTo(1, 400);
    this.advanceClock(40);
    this.world.load('posto', 5, 4, 'up');
    this.applyMusic();
    await this.fadeTo(0, 400);
    const aliveParty = partyList(s).filter((c) => c.alive);
    const aliveRes = reserveList(s).filter((c) => c.alive);
    if (!aliveParty.length && !aliveRes.length) { await this.gameOver(); return; }
    if (!aliveParty.length) await this.say('Sua equipe se foi. Retire uma criatura da reserva no computador.');
    else await this.say('Você chegou ao Posto. Fale com a atendente para tratar a equipe.');
    this.save(false);
  }

  async gameOver() {
    await this.say('Não restou nenhuma criatura viva. Sua jornada termina aqui.');
    const again = await this.panels.confirm('Fim de jogo.', 'Novo jogo', 'Tela inicial');
    location.reload();
    void again;
  }

  openMainMenu() {
    sfx('confirm');
    this.busy++;
    this.panels.mainMenu().finally(() => { this.busy--; this.hud.dirty = true; });
  }

  save(manual) {
    if (!this.state) return false;
    const ok = writeSave(this.state);
    if (manual) { this.ui.toast(ok ? 'Jogo salvo.' : 'Falha ao salvar!', 1800); if (ok) sfx('save'); }
    return ok;
  }
}

window.addEventListener('load', () => {
  window.game = new Game();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.__NO_SW__) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});
