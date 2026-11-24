// Renderizador de pixel art procedural.
// Desenha formas vetoriais num buffer pequeno e depois "pixeliza":
// corta a transparência, prende as cores à paleta e cria contorno de 1 px.
// Isso permite animação fluida (formas se movem quadro a quadro) mantendo o visual de sprite.

export function makeCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  return c;
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function shadeHex(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const k = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `#${[k(r), k(g), k(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// Pós-processo: alfa binário, paleta e contorno
export function pixelize(canvas, { palette = null, outline = '#1b1622', cut = 110, inner = true } = {}) {
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const pal = palette ? palette.map(hexToRgb) : null;
  const solid = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (d[i + 3] < cut) { d[i + 3] = 0; continue; }
    // desfaz a pré-multiplicação aproximada das bordas
    const a = d[i + 3] / 255;
    let r = d[i] / a, g = d[i + 1] / a, b = d[i + 2] / a;
    if (a > 0.99) { r = d[i]; g = d[i + 1]; b = d[i + 2]; }
    if (pal) {
      let best = 0, bd = 1e9;
      for (let k = 0; k < pal.length; k++) {
        const dr = pal[k][0] - r, dg = pal[k][1] - g, db = pal[k][2] - b;
        const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
        if (dist < bd) { bd = dist; best = k; }
      }
      [r, g, b] = pal[best];
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    solid[p] = 1;
  }
  if (outline) {
    const [or, og, ob] = hexToRgb(outline);
    const mark = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (solid[p]) continue;
      if ((x > 0 && solid[p - 1]) || (x < w - 1 && solid[p + 1]) || (y > 0 && solid[p - w]) || (y < h - 1 && solid[p + w])) mark.push(p);
    }
    for (const p of mark) { const i = p * 4; d[i] = or; d[i + 1] = og; d[i + 2] = ob; d[i + 3] = 255; }
    if (inner) {
      // linhas internas suaves: escurece pixels cuja cor difere muito do vizinho de cima/esquerda
      for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
        const p = y * w + x;
        if (!solid[p]) continue;
        const i = p * 4;
        const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        for (const q of [p - 1, p - w]) {
          if (!solid[q]) continue;
          const j = q * 4;
          const l2 = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11;
          if (l2 - lum > 70) { d[i] *= 0.72; d[i + 1] *= 0.72; d[i + 2] *= 0.72; break; }
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// "Pincel" usado pelas artes procedurais. Coordenadas no espaço do desenho (ex.: 64x64).
export function painter(ctx) {
  const g = {
    ctx,
    ell: (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2),
    circ: (x, y, r) => (c) => c.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2),
    poly: (pts) => (c) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); },
    // curva fechada suave passando pelos pontos
    smooth: (pts) => (c) => {
      const n = pts.length;
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let m = mid(pts[n - 1], pts[0]);
      c.moveTo(m[0], m[1]);
      for (let i = 0; i < n; i++) {
        const p = pts[i], nx = mid(p, pts[(i + 1) % n]);
        c.quadraticCurveTo(p[0], p[1], nx[0], nx[1]);
      }
      c.closePath();
    },
    fill(shape, color) { ctx.beginPath(); shape(ctx); ctx.fillStyle = color; ctx.fill(); },
    // parte sombreada: escuro embaixo/direita, base deslocada, brilho opcional
    part(shape, base, dark, light = null, ox = -1.6, oy = -2, lightShape = null) {
      ctx.save();
      ctx.beginPath(); shape(ctx); ctx.fillStyle = dark; ctx.fill();
      ctx.clip();
      ctx.translate(ox, oy);
      ctx.beginPath(); shape(ctx); ctx.fillStyle = base; ctx.fill();
      ctx.translate(-ox, -oy);
      if (light && lightShape) { ctx.beginPath(); lightShape(ctx); ctx.fillStyle = light; ctx.fill(); }
      ctx.restore();
    },
    stroke(fn, color, width) {
      ctx.beginPath(); fn(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    },
    eye(x, y, r, iris = '#1b1622', glint = '#ffffff') {
      g.fill(g.ell(x, y, r * 0.8, r), iris);
      g.fill(g.circ(x - r * 0.3, y - r * 0.4, Math.max(0.7, r * 0.38)), glint);
    },
  };
  return g;
}

// Renderiza uma arte procedural em w×h pixels. drawFn desenha num espaço unit×unit.
export function renderArt(w, h, unit, drawFn, opts) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.scale(w / unit, h / unit);
  drawFn(painter(ctx));
  ctx.restore();
  return pixelize(c, opts);
}

// Cache simples por chave
export class SpriteCache {
  constructor(limit = 600) { this.map = new Map(); this.limit = limit; }
  get(key, make) {
    let v = this.map.get(key);
    if (!v) {
      v = make();
      this.map.set(key, v);
      if (this.map.size > this.limit) this.map.delete(this.map.keys().next().value);
    }
    return v;
  }
}
