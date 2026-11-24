// Camada de interface desenhada no canvas em resolução de tela (texto nítido),
// alinhada à grade lógica. Caixa de diálogo, escolhas e avisos.
import { sfx } from '../core/audio.js';

export const FONT = '"Pixelify Sans", "Trebuchet MS", system-ui, sans-serif';
export const COLORS = {
  panel: '#1e2130', panel2: '#2a2e40', border: '#e9dfc6', borderD: '#8c8470',
  text: '#f2ead8', dim: '#a8a090', accent: '#f0b44a', red: '#e0584a', green: '#6fcf6a', yellow: '#e8c84a', blue: '#6aa8e0',
};

export class UI {
  constructor(game) {
    this.game = game;
    this.dialog = null;   // { pages, page, chars, resolve, auto, speaker }
    this.choice = null;   // { options, idx, resolve, cancel, title }
    this.toasts = [];
    this.hitboxes = [];
    this.lastTyped = 0;
  }
  get S() { return this.game.scale; }
  get W() { return this.game.W; }
  get H() { return this.game.H; }
  get active() { return !!(this.dialog || this.choice); }

  font(ctx, size, bold = false) { ctx.font = `${bold ? 600 : 400} ${Math.round(size * this.S)}px ${FONT}`; }

  wrap(ctx, text, maxW) {
    const out = [];
    for (const para of String(text).split('\n')) {
      const words = para.split(' ');
      let line = '';
      for (const w of words) {
        const t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      }
      out.push(line);
    }
    return out;
  }

  // ---------- API ----------
  say(text, opts = {}) {
    return new Promise((resolve) => {
      const ctx = this.game.ctx;
      this.font(ctx, 10);
      const lines = this.wrap(ctx, text, (this.W - 22) * this.S);
      const per = opts.lines || 2;
      const pages = [];
      for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per));
      this.dialog = { pages, page: 0, chars: 0, resolve, auto: opts.auto ?? null, speaker: opts.speaker || null, keep: !!opts.keep, born: performance.now(), doneAt: 0 };
    });
  }
  closeDialog() { this.dialog = null; }

  choose(options, opts = {}) {
    return new Promise((resolve) => {
      this.choice = { options, idx: opts.start || 0, resolve, cancel: opts.cancel ?? null, title: opts.title || null };
    });
  }

  toast(text, ms = 1800, color = COLORS.text) { this.toasts.push({ text, until: performance.now() + ms, color }); }

  // ---------- Atualização ----------
  update(input, dt) {
    const now = performance.now();
    this.toasts = this.toasts.filter((t) => t.until > now);
    if (this.choice) {
      const c = this.choice;
      const d = input.consumeDir();
      if (d === 'up') { c.idx = (c.idx + c.options.length - 1) % c.options.length; sfx('select'); }
      if (d === 'down') { c.idx = (c.idx + 1) % c.options.length; sfx('select'); }
      if (input.consume('a')) this.pickChoice(c.idx);
      else if (input.consume('b') && c.cancel !== null) { sfx('cancel'); this.pickChoice(c.cancel, true); }
      return true;
    }
    if (this.dialog) {
      const dl = this.dialog;
      const page = dl.pages[dl.page];
      const total = page.join('').length;
      if (dl.chars < total) {
        dl.chars = Math.min(total, dl.chars + dt * 0.06);
        if (now - this.lastTyped > 55) { sfx('text'); this.lastTyped = now; }
        if (input.consume('a') || input.consume('b')) dl.chars = total;
      } else {
        if (!dl.doneAt) dl.doneAt = now;
        const autoGo = dl.auto !== null && now - dl.doneAt > dl.auto;
        if (input.consume('a') || input.consume('b') || autoGo) {
          if (dl.page < dl.pages.length - 1) { dl.page++; dl.chars = 0; dl.doneAt = 0; if (!autoGo) sfx('select'); }
          else {
            const r = dl.resolve;
            if (!dl.keep) this.dialog = null; else dl.resolve = () => {};
            if (!autoGo && dl.auto === null) sfx('select');
            r();
          }
        }
      }
      return true;
    }
    return false;
  }

  pickChoice(i, cancelled = false) {
    const c = this.choice;
    this.choice = null;
    if (!cancelled) sfx('confirm');
    c.resolve(i);
  }

  tap(lx, ly) {
    for (const h of [...this.hitboxes].reverse()) {
      if (lx >= h.x && lx <= h.x + h.w && ly >= h.y && ly <= h.y + h.h) { h.fn(); return true; }
    }
    if (this.dialog && !this.choice) { this.game.input.pressed.add('a'); return true; }
    return false;
  }

  // ---------- Desenho ----------
  box(ctx, x, y, w, h, fill = COLORS.panel) {
    const S = this.S;
    ctx.fillStyle = COLORS.borderD; ctx.fillRect(x * S, y * S, w * S, h * S);
    ctx.fillStyle = COLORS.border; ctx.fillRect((x + 1) * S, y * S, (w - 2) * S, h * S); ctx.fillRect(x * S, (y + 1) * S, w * S, (h - 2) * S);
    ctx.fillStyle = fill; ctx.fillRect((x + 2) * S, (y + 2) * S, (w - 4) * S, (h - 4) * S);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect((x + 2) * S, (y + 2) * S, (w - 4) * S, 1 * S);
  }

  text(ctx, str, x, y, size = 10, color = COLORS.text, align = 'left', bold = false) {
    this.font(ctx, size, bold);
    ctx.textAlign = align; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(str, x * this.S + Math.max(1, this.S * 0.5), y * this.S + Math.max(1, this.S * 0.5));
    ctx.fillStyle = color;
    ctx.fillText(str, x * this.S, y * this.S);
  }

  dialogRect() {
    const h = 32;
    return { x: 3, y: this.H - h - 3, w: this.W - 6, h };
  }

  beginFrame() { this.hitboxes = []; }

  draw(ctx) {
    const now = performance.now();
    if (this.dialog) {
      const r = this.dialogRect();
      this.box(ctx, r.x, r.y, r.w, r.h);
      const dl = this.dialog;
      const page = dl.pages[dl.page];
      let left = Math.floor(dl.chars);
      page.forEach((line, i) => {
        const shown = line.slice(0, Math.max(0, left));
        left -= line.length;
        this.text(ctx, shown, r.x + 8, r.y + 6 + i * 12, 10);
      });
      if (dl.chars >= page.join('').length && dl.auto === null && !this.choice) {
        const bob = Math.floor(now / 250) % 2;
        ctx.fillStyle = COLORS.accent;
        const S = this.S, ax = (r.x + r.w - 10) * S, ay = (r.y + r.h - 9 + bob) * S;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + 5 * S, ay); ctx.lineTo(ax + 2.5 * S, ay + 3 * S); ctx.fill();
      }
    }
    if (this.choice) this.drawChoice(ctx);
    let ty = 4;
    for (const t of this.toasts) {
      this.font(ctx, 9);
      const w = ctx.measureText(t.text).width / this.S + 14;
      this.box(ctx, this.W - w - 4, ty, w, 16);
      this.text(ctx, t.text, this.W - w + 3, ty + 4, 9, t.color);
      ty += 18;
    }
  }

  drawChoice(ctx) {
    const c = this.choice;
    this.font(ctx, 10);
    const w = Math.max(...c.options.map((o) => ctx.measureText(o).width / this.S)) + 24;
    const h = c.options.length * 14 + 8 + (c.title ? 12 : 0);
    const dr = this.dialogRect();
    const x = this.W - w - 4, y = (this.dialog ? dr.y : this.H) - h - 2;
    this.box(ctx, x, y, w, h);
    let oy = y + 5;
    if (c.title) { this.text(ctx, c.title, x + 8, oy, 8, COLORS.dim); oy += 12; }
    c.options.forEach((o, i) => {
      const yy = oy + i * 14;
      if (i === c.idx) {
        ctx.fillStyle = 'rgba(240,180,74,0.18)';
        ctx.fillRect((x + 3) * this.S, (yy - 1) * this.S, (w - 6) * this.S, 13 * this.S);
        this.text(ctx, '▸', x + 5, yy, 10, COLORS.accent);
      }
      this.text(ctx, o, x + 14, yy, 10, i === c.idx ? COLORS.accent : COLORS.text);
      this.hitboxes.push({ x: x + 2, y: yy - 2, w: w - 4, h: 14, fn: () => { if (c.idx === i) this.pickChoice(i); else { c.idx = i; sfx('select'); this.pickChoice(i); } } });
    });
  }
}
