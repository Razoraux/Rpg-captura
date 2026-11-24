// Tiles e objetos do cenário, gerados por código (pixel art procedural).
import { makeCanvas, pixelize, renderArt, shadeHex, SpriteCache } from './pixel.js';
import { RNG } from '../core/rng.js';

const T = 16;
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

export const PAL = {
  grass: '#6f9a4c', grassD: '#58803c', grassL: '#88b260', grassDD: '#456a30',
  tall: '#4e7d36', tallD: '#3a6128', tallL: '#6fa046',
  path: '#b59c74', pathD: '#9a8260', pathL: '#cdb790',
  water: '#3d7aa3', waterD: '#2f6289', waterL: '#7fb6d6',
  wood: '#a47a52', woodD: '#7e5a3a', woodL: '#c09468',
  tileA: '#d8d4c8', tileB: '#c8c2b4',
  wall: '#cbbfa6', wallD: '#a8997e',
  rubble: '#8a8276', rubbleD: '#5e584f',
  fence: '#8d6a48', fenceD: '#5e452e',
};

function tileCanvas(draw) {
  const c = makeCanvas(T, T);
  draw(c.getContext('2d'));
  return c;
}

function noiseTile(ctx, base, specks, seed) {
  const r = new RNG(seed);
  R(ctx, 0, 0, T, T, base);
  for (const [color, n] of specks) for (let i = 0; i < n; i++) R(ctx, r.int(0, 15), r.int(0, 15), 1, 1, color);
}

const atlas = {};
function make(name, frames, draw) { atlas[name] = Array.from({ length: frames }, (_, f) => tileCanvas((ctx) => draw(ctx, f))); }

export function buildTiles() {
  for (let v = 0; v < 4; v++) {
    make(`grass${v}`, 1, (ctx) => {
      noiseTile(ctx, PAL.grass, [[PAL.grassD, 10], [PAL.grassL, 6]], 11 + v * 7);
      const r = new RNG(99 + v);
      for (let i = 0; i < 2 + v; i++) {
        const x = r.int(1, 13), y = r.int(2, 13);
        R(ctx, x, y, 1, 2, PAL.grassDD); R(ctx, x + 2, y, 1, 2, PAL.grassDD); R(ctx, x + 1, y + 1, 1, 1, PAL.grassD);
      }
    });
  }
  make('flowers', 2, (ctx, f) => {
    ctx.drawImage(atlas.grass1[0], 0, 0);
    const pts = [[3, 4, '#e8d8a0'], [11, 3, '#d88a8a'], [7, 10, '#e8e4d8'], [13, 12, '#d88a8a'], [2, 12, '#e8d8a0']];
    for (const [x, y, c] of pts) {
      const dy = f && x % 2 ? -1 : 0;
      R(ctx, x, y + dy, 2, 2, c); R(ctx, x, y + 2 + dy, 1, 1, PAL.grassDD);
    }
  });
  make('tall', 3, (ctx, f) => {
    R(ctx, 0, 0, T, T, PAL.tallD);
    const sway = [0, 1, 0][f] - (f === 2 ? 1 : 0);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 4; i++) {
        const bx = i * 4 + (row ? 2 : 0), by = row ? 15 : 8;
        ctx.fillStyle = row ? PAL.tall : PAL.tallL;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 1 + sway, by - 8); ctx.lineTo(bx + 3, by); ctx.fill();
        R(ctx, bx + 1 + sway, by - 8, 1, 2, PAL.tallL);
      }
    }
  });
  // camada frontal da grama alta (cobre as pernas de quem está dentro)
  make('tallFront', 3, (ctx, f) => {
    const sway = [0, 1, -1][f];
    for (let i = 0; i < 5; i++) {
      const bx = i * 4 - 1;
      ctx.fillStyle = i % 2 ? PAL.tall : PAL.tallL;
      ctx.beginPath(); ctx.moveTo(bx, 16); ctx.lineTo(bx + 2 + sway, 8); ctx.lineTo(bx + 4, 16); ctx.fill();
    }
  });
  make('path', 1, (ctx) => {
    noiseTile(ctx, PAL.path, [[PAL.pathD, 12], [PAL.pathL, 8]], 5);
    const r = new RNG(77);
    for (let i = 0; i < 3; i++) { const x = r.int(1, 13), y = r.int(1, 13); R(ctx, x, y, 2, 1, PAL.pathD); R(ctx, x, y - 1, 2, 1, PAL.pathL); }
  });
  make('water', 4, (ctx, f) => {
    R(ctx, 0, 0, T, T, PAL.water);
    for (let y = 2; y < T; y += 5) {
      const off = (f * 2 + y) % 8;
      R(ctx, off, y, 4, 1, PAL.waterL); R(ctx, (off + 9) % 16, y + 2, 3, 1, PAL.waterD);
    }
  });
  make('rubble', 1, (ctx) => {
    ctx.drawImage(atlas.grass2[0], 0, 0);
    const r = new RNG(31);
    for (let i = 0; i < 5; i++) {
      const x = r.int(0, 11), y = r.int(3, 12), w = r.int(3, 6), h = r.int(2, 4);
      R(ctx, x, y, w, h, PAL.rubbleD); R(ctx, x, y, w - 1, h - 1, PAL.rubble); R(ctx, x, y, w - 1, 1, shadeHex(PAL.rubble, 0.25));
    }
  });
  make('fence', 1, (ctx) => {
    ctx.drawImage(atlas.grass0[0], 0, 0);
    R(ctx, 0, 6, 16, 2, PAL.fence); R(ctx, 0, 11, 16, 2, PAL.fence); R(ctx, 0, 8, 16, 1, PAL.fenceD); R(ctx, 0, 13, 16, 1, PAL.fenceD);
    R(ctx, 2, 3, 3, 12, PAL.fenceD); R(ctx, 2, 3, 2, 11, PAL.fence); R(ctx, 11, 3, 3, 12, PAL.fenceD); R(ctx, 11, 3, 2, 11, PAL.fence);
  });
  make('sand', 1, (ctx) => noiseTile(ctx, '#cdb98a', [['#b8a274', 14], ['#e0d0a4', 8]], 3));
  // interiores
  make('wood', 1, (ctx) => {
    R(ctx, 0, 0, T, T, PAL.wood);
    for (let y = 0; y < T; y += 4) { R(ctx, 0, y + 3, T, 1, PAL.woodD); R(ctx, 0, y, T, 1, PAL.woodL); }
    R(ctx, 5, 0, 1, 4, PAL.woodD); R(ctx, 12, 4, 1, 4, PAL.woodD); R(ctx, 3, 8, 1, 4, PAL.woodD); R(ctx, 10, 12, 1, 4, PAL.woodD);
  });
  make('tile', 1, (ctx) => {
    R(ctx, 0, 0, T, T, PAL.tileA); R(ctx, 8, 0, 8, 8, PAL.tileB); R(ctx, 0, 8, 8, 8, PAL.tileB);
    R(ctx, 0, 15, T, 1, shadeHex(PAL.tileB, -0.1)); R(ctx, 15, 0, 1, T, shadeHex(PAL.tileB, -0.1));
  });
  make('wallIn', 1, (ctx) => {
    R(ctx, 0, 0, T, T, PAL.wall);
    for (let x = 0; x < T; x += 4) R(ctx, x, 0, 1, 13, PAL.wallD);
    R(ctx, 0, 13, T, 3, PAL.woodD); R(ctx, 0, 13, T, 1, PAL.woodL);
  });
  make('wallInCrack', 1, (ctx) => {
    ctx.drawImage(atlas.wallIn[0], 0, 0);
    R(ctx, 7, 2, 1, 3, '#7a6e5a'); R(ctx, 8, 4, 1, 3, '#7a6e5a'); R(ctx, 7, 7, 1, 2, '#7a6e5a');
  });
  make('rug', 1, (ctx) => {
    R(ctx, 0, 0, T, T, '#8a4a3a'); R(ctx, 1, 1, 14, 14, '#a85e48'); R(ctx, 3, 3, 10, 10, '#8a4a3a'); R(ctx, 5, 5, 6, 6, '#c8a060');
  });
  make('mat', 1, (ctx) => {
    ctx.drawImage(atlas.wood[0], 0, 0);
    R(ctx, 1, 4, 14, 10, '#5a6a4a'); R(ctx, 2, 5, 12, 8, '#6e7f5a');
  });
  make('black', 1, (ctx) => R(ctx, 0, 0, T, T, '#14121a'));
}

export function tile(name, frame = 0) {
  const a = atlas[name];
  return a[frame % a.length];
}

// ---------- Objetos ----------
const objCache = new SpriteCache(200);

export function treeSprite(variant = 0) {
  return objCache.get(`tree${variant}`, () => renderArt(28, 36, 28, (g) => {
    const lv = ['#4f8236', '#3f6e2c', '#6c9e46', '#2f5422'];
    g.part(g.poly([[11, 24], [17, 24], [18, 34], [10, 34]]), '#7a5a3c', '#523a26');
    const blobs = variant ? [[14, 15, 11], [8, 19, 6], [20, 19, 6], [14, 8, 7]] : [[14, 14, 12], [7, 18, 6], [21, 18, 6], [11, 8, 6], [18, 8, 6]];
    for (const [x, y, r] of blobs) g.part(g.circ(x, y, r), lv[0], lv[1], lv[2], -1.2, -1.6, g.circ(x - r * 0.35, y - r * 0.4, r * 0.4));
    g.fill(g.circ(9, 12, 1.2), lv[2]); g.fill(g.circ(18, 15, 1.2), lv[2]); g.fill(g.circ(13, 20, 1), lv[3]);
  }, { palette: ['#7a5a3c', '#523a26', '#4f8236', '#3f6e2c', '#6c9e46', '#2f5422'], outline: '#1b2216', inner: false }));
}

export function bushSprite() {
  return objCache.get('bush', () => renderArt(16, 16, 16, (g) => {
    for (const [x, y, r] of [[8, 9, 6], [4, 11, 4], [12, 11, 4]]) g.part(g.circ(x, y, r), '#557f3a', '#3c5e28', '#79a650', -1, -1, g.circ(x - 1.5, y - 2, 1.5));
  }, { palette: ['#557f3a', '#3c5e28', '#79a650'], outline: '#1b2216', inner: false }));
}

// Construções: desenhadas em w×h tiles; o telhado ocupa a parte de cima.
export function buildingSprite(b) {
  return objCache.get(`bld|${b.kind}|${b.w}|${b.h}|${b.door[0]}`, () => {
    const W = b.w * T, H = b.h * T + 8;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.translate(0, 8);
    const styles = {
      barraco: { wall: '#8c7a62', wallD: '#6a5a46', roof: '#6a6e72', roofD: '#4a4e52', roofL: '#8a8e92', plank: true },
      casa: { wall: '#c9b48e', wallD: '#a8936e', roof: '#9a4e3a', roofD: '#743626', roofL: '#b86a52' },
      casa2: { wall: '#b8bca4', wallD: '#949880', roof: '#4e6a7a', roofD: '#36505e', roofL: '#6a8898' },
      posto: { wall: '#e2ddd0', wallD: '#bdb6a6', roof: '#3f8c7a', roofD: '#2a6558', roofL: '#5fae9a' },
      loja: { wall: '#d8c8a0', wallD: '#b5a47c', roof: '#b8763a', roofD: '#8c5426', roofL: '#d6965a' },
    };
    const s = styles[b.kind] || styles.casa;
    const roofH = Math.floor(b.h * T * 0.5) + 6;
    const wallTop = roofH - 8;
    // parede
    R(ctx, 1, wallTop, W - 2, b.h * T - wallTop, s.wall);
    if (s.plank) for (let x = 3; x < W - 2; x += 5) R(ctx, x, wallTop, 1, b.h * T - wallTop, s.wallD);
    else for (let y = wallTop + 4; y < b.h * T; y += 5) R(ctx, 1, y, W - 2, 1, shadeHex(s.wall, -0.06));
    R(ctx, 1, b.h * T - 3, W - 2, 3, s.wallD);
    // telhado
    for (let y = -8; y < roofH - 6; y++) {
      const inset = Math.max(0, Math.floor((-y + 0) * 0.0));
      R(ctx, inset, y, W - inset * 2, 1, (y + 8) % 4 === 3 ? s.roofD : s.roof);
    }
    R(ctx, 0, roofH - 7, W, 2, s.roofD);
    for (let x = 2; x < W; x += 6) R(ctx, x, -8, 1, roofH - 2, shadeHex(s.roof, -0.12));
    R(ctx, 0, -8, W, 1, s.roofL);
    if (b.kind === 'barraco') { R(ctx, 6, -4, 7, 3, '#7a6a5a'); R(ctx, W - 14, 0, 9, 2, s.roofL); }
    // porta
    const dx = b.door[0] * T, doorTop = b.h * T - 14;
    R(ctx, dx + 3, doorTop, 10, 14, '#3a2a22'); R(ctx, dx + 4, doorTop + 1, 8, 13, b.kind === 'posto' ? '#8ab0c8' : '#6a4a32');
    if (b.kind === 'posto') { R(ctx, dx + 7, doorTop + 1, 1, 13, '#5a7a90'); }
    else R(ctx, dx + 10, doorTop + 7, 1, 1, '#d8c070');
    // janelas
    const wins = [];
    for (let x = 0; x < b.w; x++) if (x !== b.door[0] && x % 2 === (b.door[0] + 1) % 2) wins.push(x);
    for (const wx of wins) {
      const x = wx * T + 3, y = wallTop + 6;
      R(ctx, x - 1, y - 1, 12, 9, s.wallD); R(ctx, x, y, 10, 7, '#3a4a5a'); R(ctx, x, y, 10, 2, '#5a7088');
      R(ctx, x + 4, y, 1, 7, s.wallD);
      if (b.boarded && wx === wins[0]) { R(ctx, x - 1, y + 1, 12, 2, '#7a5a3c'); R(ctx, x - 1, y + 5, 12, 2, '#7a5a3c'); }
    }
    // placas
    if (b.kind === 'posto') {
      const x = Math.floor(W / 2) - 6, y = -4;
      R(ctx, x, y, 12, 10, '#f4f0e6'); R(ctx, x + 5, y + 2, 2, 6, '#3f8c7a'); R(ctx, x + 3, y + 4, 6, 2, '#3f8c7a');
    }
    if (b.kind === 'loja') {
      for (let x = 0; x < W; x += 4) R(ctx, x, wallTop - 1, 2, 4, '#e8e0c8');
    }
    return pixelize(c, { outline: '#1b1622', inner: false });
  });
}

// Mobília de interiores (1 tile, alguns com altura extra)
export function furnitureSprite(kind) {
  return objCache.get(`fur|${kind}`, () => {
    const c = makeCanvas(16, 24);
    const ctx = c.getContext('2d');
    ctx.translate(0, 8);
    switch (kind) {
      case 'bed': R(ctx, 1, -4, 14, 19, '#6a4a32'); R(ctx, 2, -3, 12, 16, '#d8d0c0'); R(ctx, 3, -2, 10, 4, '#f0ece0'); R(ctx, 2, 4, 12, 9, '#7a8a9a'); break;
      case 'table': R(ctx, 1, 2, 14, 9, '#8a6040'); R(ctx, 1, 2, 14, 2, '#a87a52'); R(ctx, 2, 11, 2, 4, '#5a3e28'); R(ctx, 12, 11, 2, 4, '#5a3e28'); R(ctx, 5, 0, 5, 3, '#d8d0c0'); break;
      case 'plant': R(ctx, 4, 9, 8, 6, '#8a5a3a'); R(ctx, 5, 10, 6, 1, '#a87250'); for (const [x, y] of [[4, 2], [8, -2], [11, 3], [6, 5]]) { R(ctx, x, y, 4, 6, '#4f8236'); R(ctx, x, y, 2, 2, '#6c9e46'); } break;
      case 'shelf': R(ctx, 0, -8, 16, 23, '#6a4a32'); for (const y of [-6, 0, 6]) { R(ctx, 1, y, 14, 5, '#3a2a22'); R(ctx, 2, y + 1, 3, 4, '#a85e48'); R(ctx, 6, y + 2, 2, 3, '#c8a060'); R(ctx, 10, y + 1, 4, 4, '#5a7a90'); } break;
      case 'pc': R(ctx, 1, 6, 14, 9, '#7a7e86'); R(ctx, 2, -6, 12, 12, '#5a5e66'); R(ctx, 3, -5, 10, 8, '#2a5a5a'); R(ctx, 4, -4, 6, 1, '#8ae0c0'); R(ctx, 4, -2, 4, 1, '#8ae0c0'); R(ctx, 3, 8, 10, 2, '#4a4e56'); break;
      case 'heal': R(ctx, 0, -2, 16, 17, '#9aa4a8'); R(ctx, 1, -1, 14, 6, '#c8d0d4'); for (let i = 0; i < 3; i++) { R(ctx, 2 + i * 5, 6, 3, 3, '#3a4a4e'); } R(ctx, 2, 11, 12, 2, '#3f8c7a'); break;
      case 'stove': R(ctx, 1, -2, 14, 17, '#4a4a50'); R(ctx, 2, -1, 12, 4, '#6a6a70'); R(ctx, 4, 6, 8, 6, '#2a2a2e'); R(ctx, 6, 8, 4, 2, '#c85a2a'); break;
      case 'chest': R(ctx, 2, 4, 12, 10, '#7a5a3c'); R(ctx, 2, 4, 12, 3, '#9a7650'); R(ctx, 7, 7, 2, 3, '#d8c070'); break;
      case 'counter': R(ctx, 0, -2, 16, 17, '#8a6a4a'); R(ctx, 0, -2, 16, 4, '#b08a62'); R(ctx, 0, 2, 16, 1, '#5e452e'); break;
      case 'crate': R(ctx, 1, 2, 14, 13, '#9a7650'); R(ctx, 1, 2, 14, 2, '#b89268'); R(ctx, 1, 8, 14, 1, '#6a4e32'); R(ctx, 7, 2, 2, 13, '#6a4e32'); break;
      case 'sign': R(ctx, 7, 6, 2, 9, '#5e452e'); R(ctx, 1, -1, 14, 9, '#8d6a48'); R(ctx, 2, 0, 12, 7, '#b08a62'); R(ctx, 4, 2, 8, 1, '#5e452e'); R(ctx, 4, 4, 6, 1, '#5e452e'); break;
      case 'board': R(ctx, 0, -6, 16, 14, '#5e452e'); R(ctx, 1, -5, 14, 12, '#a88a62'); R(ctx, 2, -4, 5, 4, '#e8e0c8'); R(ctx, 8, -3, 5, 5, '#e8e0c8'); R(ctx, 3, 1, 6, 4, '#e8e0c8'); R(ctx, 7, 8, 2, 7, '#5e452e'); break;
      default: R(ctx, 2, 2, 12, 12, '#ff00ff');
    }
    return pixelize(c, { outline: '#1b1622', inner: false });
  });
}
