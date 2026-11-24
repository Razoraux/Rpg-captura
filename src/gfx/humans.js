// Sprites de pessoas (16×24) desenhados por retângulos, com contorno automático.
// 4 direções × 4 quadros de caminhada + quadro parado.
import { makeCanvas, pixelize, shadeHex, SpriteCache } from './pixel.js';

export const HUMAN_W = 16, HUMAN_H = 24;

export const LOOKS = {
  player:   { skin: '#e0b08a', hair: '#3a2a22', hairStyle: 'messy', shirt: '#6e7f5a', pants: '#4a4440', shoes: '#2b2422', scarf: '#a8553a' },
  atendente:{ skin: '#c9946c', hair: '#d9d2c4', hairStyle: 'bun', shirt: '#e8e2d6', pants: '#7c8ca0', shoes: '#3a3a44', apron: '#7fb0a8' },
  idosa:    { skin: '#d8a888', hair: '#bdb6ac', hairStyle: 'bun', shirt: '#7a5a6a', pants: '#5a4a52', shoes: '#2b2422', shawl: '#9a8a70' },
  idoso:    { skin: '#c89474', hair: '#9c968c', hairStyle: 'bald', shirt: '#5a6a7a', pants: '#4a4440', shoes: '#2b2422' },
  menina:   { skin: '#b87e5a', hair: '#2a1d1a', hairStyle: 'long', shirt: '#c8a050', pants: '#5a4a3a', shoes: '#2b2422' },
  comerciante:{ skin: '#d4a07a', hair: '#6a3a22', hairStyle: 'short', shirt: '#8a6a3a', pants: '#3a3a3a', shoes: '#2b2422', apron: '#c8b898' },
  operario: { skin: '#a8724e', hair: '#1e1614', hairStyle: 'short', shirt: '#9a6a4a', pants: '#3e4652', shoes: '#2b2422', cap: '#5a4a3a' },
  bandido:  { skin: '#c8987a', hair: '#1a1414', hairStyle: 'short', shirt: '#3a3036', pants: '#2a262a', shoes: '#1a1618', mask: '#7a2a2a' },
};

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

function drawHuman(ctx, L, dir, frame) {
  // frame: 0 parado, 1..4 ciclo (1 e 3 = passo)
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const bob = step !== 0 ? 1 : 0;
  const y0 = bob; // desce 1px nos passos
  const skinD = shadeHex(L.skin, -0.2), shirtD = shadeHex(L.shirt, -0.25), pantsD = shadeHex(L.pants, -0.25), hairD = shadeHex(L.hair, -0.3);

  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.0)';

  if (dir === 'down' || dir === 'up') {
    const front = dir === 'down';
    // pernas
    const lL = step === 1 ? -1 : step === -1 ? 1 : 0;
    R(ctx, 5, 16 + y0, 3, 5 + lL - (step ? 0 : 0), L.pants);
    R(ctx, 8, 16 + y0, 3, 5 - lL, L.pants);
    R(ctx, 7, 16 + y0, 1, 4, pantsD);
    R(ctx, 5, 21 + y0 + lL, 3, 2, L.shoes);
    R(ctx, 8, 21 + y0 - lL, 3, 2, L.shoes);
    // tronco
    R(ctx, 4, 10 + y0, 8, 7, L.shirt);
    R(ctx, 4, 15 + y0, 8, 2, shirtD);
    if (L.apron && front) { R(ctx, 5, 12 + y0, 6, 6, L.apron); }
    // braços
    const aL = step, aR = -step;
    R(ctx, 3, 10 + y0 + Math.max(0, aL), 2, 5, shirtD);
    R(ctx, 11, 10 + y0 + Math.max(0, aR), 2, 5, shirtD);
    R(ctx, 3, 15 + y0 + Math.max(0, aL), 2, 1, L.skin);
    R(ctx, 11, 15 + y0 + Math.max(0, aR), 2, 1, L.skin);
    // cabeça
    R(ctx, 4, 2 + y0, 8, 8, L.skin);
    R(ctx, 4, 8 + y0, 8, 1, skinD);
    // cabelo
    if (L.hairStyle !== 'bald') {
      R(ctx, 4, 1 + y0, 8, 3, L.hair);
      R(ctx, 3, 2 + y0, 1, 4, L.hair); R(ctx, 12, 2 + y0, 1, 4, L.hair);
      if (!front) R(ctx, 4, 2 + y0, 8, 7, L.hair);
      if (L.hairStyle === 'messy') { R(ctx, 5, 0 + y0, 2, 1, L.hair); R(ctx, 9, 0 + y0, 2, 1, L.hair); R(ctx, front ? 10 : 4, 4 + y0, 2, 1, L.hair); }
      if (L.hairStyle === 'long') { R(ctx, 3, 6 + y0, 1, 6, L.hair); R(ctx, 12, 6 + y0, 1, 6, L.hair); if (!front) R(ctx, 4, 9 + y0, 8, 3, L.hair); }
      if (L.hairStyle === 'bun') { R(ctx, 6, -1 + y0 + 1, 4, 2, L.hair); }
      R(ctx, 4, 3 + y0, 8, 1, hairD);
    } else {
      R(ctx, 3, 4 + y0, 1, 3, L.hair); R(ctx, 12, 4 + y0, 1, 3, L.hair);
      if (!front) R(ctx, 4, 6 + y0, 8, 2, L.hair);
    }
    if (L.cap) { R(ctx, 4, 1 + y0, 8, 3, L.cap); if (front) R(ctx, 4, 4 + y0, 8, 1, shadeHex(L.cap, -0.3)); }
    if (front) {
      R(ctx, 6, 5 + y0, 1, 2, '#1b1622'); R(ctx, 9, 5 + y0, 1, 2, '#1b1622');
      if (L.mask) R(ctx, 4, 6 + y0, 8, 3, L.mask);
    }
    if (L.scarf) { R(ctx, 4, 9 + y0, 8, 2, L.scarf); if (!front) R(ctx, 9, 11 + y0, 2, 3, L.scarf); }
    if (L.shawl) { R(ctx, 3, 9 + y0, 10, 3, L.shawl); }
  } else {
    // lateral (direita; esquerda é espelhada)
    const sp = step;
    // perna de trás
    R(ctx, 7 - sp, 16 + y0, 3, 5, pantsD);
    R(ctx, 7 - sp, 21 + y0, 3, 2, L.shoes);
    // perna da frente
    R(ctx, 6 + sp, 16 + y0, 3, 5, L.pants);
    R(ctx, 6 + sp, 21 + y0, 4, 2, L.shoes);
    // tronco
    R(ctx, 5, 10 + y0, 6, 7, L.shirt);
    R(ctx, 5, 15 + y0, 6, 2, shirtD);
    if (L.apron) R(ctx, 9, 12 + y0, 2, 5, L.apron);
    // braço
    R(ctx, 7 + sp, 10 + y0, 2, 5, shirtD);
    R(ctx, 7 + sp, 15 + y0, 2, 1, L.skin);
    // cabeça
    R(ctx, 5, 2 + y0, 7, 8, L.skin);
    R(ctx, 12, 5 + y0, 1, 2, L.skin);
    R(ctx, 5, 8 + y0, 7, 1, skinD);
    if (L.hairStyle !== 'bald') {
      R(ctx, 4, 1 + y0, 8, 3, L.hair);
      R(ctx, 4, 2 + y0, 3, 6, L.hair);
      if (L.hairStyle === 'messy') { R(ctx, 5, 0 + y0, 3, 1, L.hair); R(ctx, 10, 4 + y0, 2, 1, L.hair); }
      if (L.hairStyle === 'long') R(ctx, 4, 6 + y0, 3, 6, L.hair);
      if (L.hairStyle === 'bun') R(ctx, 3, 1 + y0, 2, 3, L.hair);
    } else R(ctx, 5, 4 + y0, 2, 3, L.hair);
    if (L.cap) { R(ctx, 4, 1 + y0, 8, 3, L.cap); R(ctx, 11, 3 + y0, 2, 1, shadeHex(L.cap, -0.3)); }
    R(ctx, 10, 5 + y0, 1, 2, '#1b1622');
    if (L.mask) R(ctx, 8, 6 + y0, 5, 3, L.mask);
    if (L.scarf) { R(ctx, 5, 9 + y0, 6, 2, L.scarf); R(ctx, 4, 10 + y0, 2, 3, L.scarf); }
    if (L.shawl) R(ctx, 4, 9 + y0, 8, 3, L.shawl);
  }
}

const cache = new SpriteCache(400);
export function humanFrame(lookId, dir, frame) {
  const key = `${lookId}|${dir}|${frame}`;
  return cache.get(key, () => {
    const c = makeCanvas(HUMAN_W + 2, HUMAN_H + 2);
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.translate(1, 1);
    if (dir === 'left') { ctx.translate(HUMAN_W, 0); ctx.scale(-1, 1); }
    drawHuman(ctx, LOOKS[lookId], dir === 'left' ? 'right' : dir, frame);
    ctx.restore();
    return pixelize(c, { outline: '#1b1622', inner: false });
  });
}
