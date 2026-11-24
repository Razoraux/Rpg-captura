// Exploração: mapa por células, movimento interpolado, colisão, seguidor, NPCs, portas e encontros.
import { CFG } from '../config.js';
import { MAPS, HABITATS } from '../data/maps.js';
import { tile, treeSprite, bushSprite, buildingSprite, furnitureSprite } from '../gfx/tiles.js';
import { humanFrame } from '../gfx/humans.js';
import { creatureFrame } from '../gfx/creatures.js';
import { isAble } from '../rules/creature.js';
import { rollPopulation } from '../rules/habitat.js';
import { partyList } from '../state.js';
import { sfx } from '../core/audio.js';

const TS = CFG.TILE;
const DV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SOLID_OUT = new Set(['T', 'r', '#', 't', '~']);
const SOLID_IN = new Set(['W', 'w', ' ']);

function makeEntity(x, y, dir = 'down') {
  return { x, y, px: x * TS, py: y * TS, dir, moving: false, fromX: x, fromY: y, t: 0, parity: 0, frame: 0 };
}

export class Overworld {
  constructor(game) {
    this.game = game;
    this.time = 0;
    this.graceSteps = CFG.ENCOUNTER_GRACE_STEPS;
    this.walkLatch = false;
    this.bumpCooldown = 0;
  }

  get state() { return this.game.state; }

  load(mapId, x, y, dir = 'down') {
    const m = MAPS[mapId];
    this.mapId = mapId;
    this.map = m;
    this.w = m.rows[0].length;
    this.h = m.rows.length;
    this.player = makeEntity(x, y, dir);
    Object.assign(this.state.player, { map: mapId, x, y, dir });
    this.npcs = (m.npcs || []).map((n) => ({ ...makeEntity(n.x, n.y, n.dir), def: n, home: [n.x, n.y], nextWander: 1500 + Math.random() * 3000 }));
    this.objects = (m.objects || []).map((o) => ({ ...o }));
    this.events = (m.events || []).filter((e) => !this.state.flags[e.flag]).map((e) => ({ ...e }));
    this.buildCollision();
    this.resetFollower();
    this.graceSteps = CFG.ENCOUNTER_GRACE_STEPS;
  }

  buildCollision() {
    const { w, h, map } = this;
    this.solid = new Uint8Array(w * h);
    this.doors = new Map();
    this.bldAt = new Map();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const ch = map.rows[y][x];
      if ((map.outdoor ? SOLID_OUT : SOLID_IN).has(ch)) this.solid[y * w + x] = 1;
    }
    for (const b of map.buildings || []) {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { this.solid[y * w + x] = 1; this.bldAt.set(y * w + x, b); }
      const dx = b.x + b.door[0], dy = b.y + b.door[1];
      this.solid[dy * w + dx] = 0;
      this.doors.set(dy * w + dx, b);
    }
    for (const o of this.objects) this.solid[o.y * w + o.x] = 1;
  }

  ch(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.map.rows[y][x]; }

  blocked(x, y, self = null) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    if (this.solid[y * this.w + x]) return true;
    const p = this.player;
    if (self !== p && ((p.x === x && p.y === y) || (p.moving && p.fromX === x && p.fromY === y))) return true;
    for (const n of this.npcs) if (n !== self && ((n.x === x && n.y === y) || (n.moving && n.fromX === x && n.fromY === y))) return true;
    for (const e of this.events) if (e.x === x && e.y === y) return true;
    return false;
  }

  // ---------- Seguidor ----------
  followerCreature() {
    return partyList(this.state).find(isAble) || null;
  }
  resetFollower() {
    const c = this.followerCreature();
    if (!c) { this.follower = null; return; }
    const p = this.player;
    const [dx, dy] = DV[p.dir];
    let fx = p.x - dx, fy = p.y - dy;
    if (this.blocked(fx, fy, p) || this.solid[fy * this.w + fx]) { fx = p.x; fy = p.y; }
    this.follower = { ...makeEntity(fx, fy, p.dir), sp: c.sp, id: c.id };
  }
  refreshFollower() {
    const c = this.followerCreature();
    if (!c) { this.follower = null; return; }
    if (!this.follower || this.follower.id !== c.id) {
      const old = this.follower;
      this.resetFollower();
      if (old) { Object.assign(this.follower, { x: old.x, y: old.y, px: old.px, py: old.py, dir: old.dir }); }
    }
  }

  // ---------- Movimento ----------
  startMove(e, dir) {
    const [dx, dy] = DV[dir];
    e.dir = dir;
    e.fromX = e.x; e.fromY = e.y;
    e.x += dx; e.y += dy;
    e.moving = true; e.t = 0; e.parity ^= 1;
  }

  stepEntity(e, dt, ms = CFG.WALK_MS) {
    if (!e.moving) { e.frame = 0; return false; }
    e.t += dt / ms;
    if (e.t >= 1) {
      e.t = 1; e.moving = false;
      e.px = e.x * TS; e.py = e.y * TS; e.frame = 0;
      return true;
    }
    e.px = (e.fromX + (e.x - e.fromX) * e.t) * TS;
    e.py = (e.fromY + (e.y - e.fromY) * e.t) * TS;
    e.frame = e.t < 0.5 ? (e.parity ? 1 : 3) : 0;
    return false;
  }

  update(dt, busy) {
    this.time += dt;
    this.bumpCooldown -= dt;
    const input = this.game.input;
    const p = this.player;

    // NPCs passeiam
    for (const n of this.npcs) {
      this.stepEntity(n, dt, CFG.WALK_MS * 1.6);
      if (!n.def.wander || busy || n.moving) continue;
      n.nextWander -= dt;
      if (n.nextWander <= 0) {
        n.nextWander = 1800 + Math.random() * 3500;
        const dir = ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)];
        const [dx, dy] = DV[dir];
        const nx = n.x + dx, ny = n.y + dy;
        n.dir = dir;
        if (Math.abs(nx - n.home[0]) <= 2 && Math.abs(ny - n.home[1]) <= 2 && !this.blocked(nx, ny, n) && !(this.follower && this.follower.x === nx && this.follower.y === ny) && !this.doors.has(ny * this.w + nx) && this.ch(nx, ny) !== ',') this.startMove(n, dir);
      }
    }

    if (this.follower) this.stepEntity(this.follower, dt);

    const arrived = this.stepEntity(p, dt);
    if (arrived) {
      this.afterStep();
      if (this.game.busy) return;
    }
    if (busy || p.moving) return;

    if (input.consume('menu')) { this.game.openMainMenu(); return; }
    if (input.consume('a')) { this.interact(); return; }
    input.consume('b');

    const d = input.dir();
    if (!d) { this.walkLatch = false; return; }
    if (p.dir !== d && !this.walkLatch && input.heldFor(d) < CFG.TURN_MS) { p.dir = d; return; }
    const [dx, dy] = DV[d];
    p.dir = d;
    if (this.blocked(p.x + dx, p.y + dy, p)) {
      this.walkLatch = false;
      if (this.bumpCooldown <= 0) { sfx('bump'); this.bumpCooldown = 320; }
      return;
    }
    this.walkLatch = true;
    const ox = p.x, oy = p.y;
    this.startMove(p, d);
    const f = this.follower;
    if (f && !f.moving && (f.x !== ox || f.y !== oy)) {
      const ddx = ox - f.x, ddy = oy - f.y;
      if (Math.abs(ddx) + Math.abs(ddy) === 1) this.startMove(f, ddx > 0 ? 'right' : ddx < 0 ? 'left' : ddy > 0 ? 'down' : 'up');
      else { Object.assign(f, makeEntity(ox, oy, d), { sp: f.sp, id: f.id }); }
    }
  }

  afterStep() {
    const p = this.player;
    const s = this.state;
    Object.assign(s.player, { x: p.x, y: p.y, dir: p.dir });
    s.steps++;
    this.game.advanceClock(CFG.MINUTES_PER_STEP);

    // portas
    const door = this.doors.get(p.y * this.w + p.x);
    if (door) { this.game.enterBuilding(door); return; }
    if (!this.map.outdoor && this.ch(p.x, p.y) === 'M') { this.game.exitBuilding(this.mapId); return; }

    // portão: sem companheiro não se entra na trilha
    if (this.mapId === 'vila' && p.y === 13 && !s.flags.tem_companheiro) { this.game.runScript('portao'); return; }

    // encontro por passos (GDD cap. 7)
    if (this.map.outdoor && this.ch(p.x, p.y) === ',') {
      this.rustle = { x: p.x, y: p.y, t: 0 };
      if (this.graceSteps > 0) { this.graceSteps--; return; }
      if (!partyList(s).some(isAble)) return;
      if (this.game.rng.chance(CFG.ENCOUNTER_CHANCE)) {
        const hab = HABITATS[this.map.habitat];
        const found = rollPopulation(hab, s.habitats[hab.id], s.clock, this.game.rng);
        if (found) { this.graceSteps = CFG.ENCOUNTER_GRACE_STEPS; this.game.startWildBattle(found, hab.id); }
      }
    }
  }

  facingTile() {
    const p = this.player;
    const [dx, dy] = DV[p.dir];
    return [p.x + dx, p.y + dy];
  }

  interact() {
    let [x, y] = this.facingTile();
    const tryAt = (tx, ty) => {
      const n = this.npcs.find((q) => q.x === tx && q.y === ty);
      if (n) {
        n.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[this.player.dir];
        this.game.runScript(n.def.script, { npc: n });
        return true;
      }
      const ev = this.events.find((q) => q.x === tx && q.y === ty);
      if (ev) { this.game.runScript(ev.script, { event: ev }); return true; }
      const o = this.objects.find((q) => q.x === tx && q.y === ty);
      if (o && (o.script || o.text)) {
        if (o.script) this.game.runScript(o.script, { object: o });
        else this.game.runScript(async (g) => { for (const t of o.text) await g.say(t); });
        return true;
      }
      return false;
    };
    if (tryAt(x, y)) return;
    // através do balcão
    const o = this.objects.find((q) => q.x === x && q.y === y && q.kind === 'counter');
    if (o) { const [dx, dy] = DV[this.player.dir]; tryAt(x + dx, y + dy); }
  }

  removeEvent(id) { this.events = this.events.filter((e) => e.id !== id); }

  // ---------- Desenho ----------
  camera(W, H) {
    const p = this.player;
    const mw = this.w * TS, mh = this.h * TS;
    let cx = p.px + 8 - W / 2, cy = p.py + 8 - H / 2;
    cx = mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, cx));
    cy = mh <= H ? (mh - H) / 2 : Math.max(0, Math.min(mh - H, cy));
    return [Math.round(cx), Math.round(cy)];
  }

  tileName(ch, x, y) {
    if (this.map.outdoor) {
      switch (ch) {
        case ',': return 'tall';
        case ':': return 'path';
        case '~': return 'water';
        case '*': return 'flowers';
        case 'r': return 'rubble';
        case '#': return 'fence';
        default: return `grass${(x * 7 + y * 13) % 4}`;
      }
    }
    switch (ch) {
      case 'W': return 'wallIn';
      case 'w': return 'wallInCrack';
      case '-': return 'tile';
      case 'R': return 'rug';
      case 'M': return 'mat';
      case ' ': return 'black';
      default: return 'wood';
    }
  }

  draw(ctx, W, H) {
    const [cx, cy] = this.camera(W, H);
    ctx.fillStyle = '#14121a';
    ctx.fillRect(0, 0, W, H);
    const x0 = Math.max(0, Math.floor(cx / TS) - 1), y0 = Math.max(0, Math.floor(cy / TS) - 1);
    const x1 = Math.min(this.w - 1, Math.ceil((cx + W) / TS) + 1), y1 = Math.min(this.h - 1, Math.ceil((cy + H) / TS) + 2);
    const t = this.time;
    const tallFrame = (x, y) => {
      if (this.rustle && this.rustle.x === x && this.rustle.y === y && this.rustle.t < 400) return 1 + (Math.floor(this.rustle.t / 100) % 2);
      return Math.floor((t / 700 + x * 0.37 + y * 0.21) % 3) === 1 ? 1 : 0;
    };
    if (this.rustle) this.rustle.t += 16;
    const drawables = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = this.ch(x, y);
      const name = this.tileName(ch, x, y);
      let fr = 0;
      if (name === 'water') fr = Math.floor(t / 300 + x) % 4;
      if (name === 'flowers') fr = Math.floor(t / 600 + x) % 2;
      if (name === 'tall') fr = tallFrame(x, y);
      ctx.drawImage(tile(name, fr), x * TS - cx, y * TS - cy);
      if (ch === 'T') drawables.push({ y: (y + 1) * TS, draw: () => ctx.drawImage(treeSprite((x + y) % 2), x * TS - cx - 6, y * TS - cy - 18) });
      if (ch === 't') drawables.push({ y: (y + 1) * TS - 1, draw: () => ctx.drawImage(bushSprite(), x * TS - cx, y * TS - cy) });
    }
    // árvores logo acima da área visível (copas descem sobre a tela)
    for (const b of this.map.buildings || []) {
      const spr = buildingSprite(b);
      drawables.push({ y: (b.y + b.h) * TS, draw: () => ctx.drawImage(spr, b.x * TS - cx, b.y * TS - cy - 8) });
    }
    for (const o of this.objects) {
      const kind = o.kind;
      drawables.push({ y: (o.y + 1) * TS - 2, draw: () => {
        if (kind === 'heal' && this.healGlow) {
          ctx.drawImage(furnitureSprite(kind), o.x * TS - cx, o.y * TS - cy - 8);
          this.healGlow(ctx, o.x * TS - cx, o.y * TS - cy);
        } else ctx.drawImage(furnitureSprite(kind), o.x * TS - cx, o.y * TS - cy - 8);
      } });
    }
    const human = (e, look) => {
      drawables.push({ y: e.py + TS, draw: () => {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(Math.round(e.px - cx) + 3, Math.round(e.py - cy) + 13, 10, 3);
        ctx.drawImage(humanFrame(look, e.dir, e.frame), Math.round(e.px - cx) - 1, Math.round(e.py - cy) - 10);
        this.grassFront(ctx, e, cx, cy);
      } });
    };
    for (const n of this.npcs) human(n, n.def.look);
    human(this.player, 'player');
    for (const ev of this.events) {
      if (ev.id === 'roedor') {
        drawables.push({ y: (ev.y + 1) * TS, draw: () => {
          const shake = Math.sin(t / 90) * 0.6;
          ctx.drawImage(creatureFrame('rapino', 'side', (t / 1600) % 1, 22, { mirror: true }), ev.x * TS - cx - 3 + shake, ev.y * TS - cy - 6);
        } });
      }
    }
    if (this.follower) {
      const f = this.follower;
      drawables.push({ y: f.py + TS - 0.5, draw: () => {
        const view = f.dir === 'up' ? 'back' : f.dir === 'down' ? 'front' : 'side';
        const bob = f.moving ? -Math.round(Math.sin(f.t * Math.PI) * 2) : 0;
        const spr = creatureFrame(f.sp, view, (t / 1500) % 1, 22, { mirror: f.dir === 'left' });
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(Math.round(f.px - cx) + 3, Math.round(f.py - cy) + 13, 10, 3);
        ctx.drawImage(spr, Math.round(f.px - cx) - 3, Math.round(f.py - cy) - 6 + bob);
        this.grassFront(ctx, f, cx, cy);
      } });
    }
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    if (this.map.outdoor) this.tint(ctx, W, H);
  }

  grassFront(ctx, e, cx, cy) {
    if (!this.map.outdoor) return;
    const tx = Math.round(e.px / TS), ty = Math.round(e.py / TS);
    if (this.ch(tx, ty) !== ',') return;
    const fr = this.rustle && this.rustle.x === tx && this.rustle.y === ty && this.rustle.t < 400 ? 1 + (Math.floor(this.rustle.t / 100) % 2) : 0;
    ctx.drawImage(tile('tallFront', fr), tx * TS - cx, ty * TS - cy + 2);
  }

  tint(ctx, W, H) {
    const m = this.state.clock % 1440;
    const h = m / 60;
    let c = null;
    if (h >= 5 && h < 7.5) c = `rgba(255,170,110,${0.16 * (1 - (h - 5) / 2.5)})`;
    else if (h >= 17 && h < 19) c = `rgba(255,130,70,${0.08 + 0.1 * ((h - 17) / 2)})`;
    else if (h >= 19 && h < 21) c = `rgba(60,50,130,${0.18 + 0.17 * ((h - 19) / 2)})`;
    else if (h >= 21 || h < 5) c = 'rgba(18,26,80,0.42)';
    if (c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
  }
}
