// Coreografias dos golpes. Cada uma move o usuário e/ou lança partículas até o impacto.
// A reação do alvo (piscar, tremer, barra de PV) é feita pelo evento 'hit'.
import { sfx } from '../core/audio.js';

const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - (1 - k) ** 3;
const easeIn = (k) => k * k * k;

function px(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

function star(scene, x, y, color = '#fff3c4', n = 8, speed = 1.4, life = 280) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    scene.addParticle({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, draw: (ctx, p) => { const k = p.age / p.life; px(ctx, p.x, p.y, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1, color); } });
  }
}

function dust(scene, x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    scene.addParticle({ x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * 0.6, vy: -Math.random() * 0.5, life: 400, draw: (ctx, p) => { const k = p.age / p.life; const r = 1 + k * 3; ctx.fillStyle = `rgba(200,184,150,${0.8 * (1 - k)})`; ctx.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), Math.ceil(r), Math.ceil(r)); } });
  }
}

export const FX = {
  // Investida Rápida: arranco com rastros
  async dash(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    const v = scene.view(from);
    sfx('whoosh');
    await scene.tween(110, (k) => { v.ox = lerp(0, -(b.x - a.x) * 0.08, k); v.oy = lerp(0, -(b.y - a.y) * 0.08, k); });
    await scene.tween(150, (k) => {
      const e = easeIn(k);
      v.ox = lerp(-(b.x - a.x) * 0.08, (b.x - a.x) * 0.75, e);
      v.oy = lerp(-(b.y - a.y) * 0.08, (b.y - a.y) * 0.75, e);
      scene.ghost(from, v.ox, v.oy);
    });
    star(scene, b.x, b.y, '#fff6d8', 10, 1.8);
    sfx('hitWeak');
    await scene.tween(240, (k) => { v.ox = lerp((b.x - a.x) * 0.75, 0, easeOut(k)); v.oy = lerp((b.y - a.y) * 0.75, 0, easeOut(k)); });
  },

  // Trombada: recua, avança com o corpo inteiro, poeira
  async tackle(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    const v = scene.view(from);
    const dx = b.x - a.x, dy = b.y - a.y;
    await scene.tween(220, (k) => { v.ox = -dx * 0.06 * easeOut(k); v.oy = -dy * 0.06 * easeOut(k); v.squash = 1 - 0.12 * k; });
    dust(scene, a.x, scene.feet(from).y - 2);
    await scene.tween(160, (k) => { const e = easeIn(k); v.ox = lerp(-dx * 0.06, dx * 0.35, e); v.oy = lerp(-dy * 0.06, dy * 0.35, e); v.squash = 0.88 + 0.24 * k; });
    sfx('hit');
    dust(scene, b.x, scene.feet(to).y - 2, 8);
    scene.screenShake(3, 160);
    await scene.tween(260, (k) => { v.ox = lerp(dx * 0.35, 0, easeOut(k)); v.oy = lerp(dy * 0.35, 0, easeOut(k)); v.squash = lerp(1.12, 1, k); });
  },

  // Rajada Circular: redemoinho ao redor do alvo
  async gust(scene, from, to) {
    const b = scene.center(to);
    const v = scene.view(from);
    sfx('whoosh');
    await scene.tween(160, (k) => { v.oy = -4 * Math.sin(k * Math.PI); });
    const parts = [];
    for (let i = 0; i < 18; i++) {
      const leaf = i % 6 === 0;
      parts.push(scene.addParticle({ x: b.x, y: b.y, life: 900, a0: (i / 18) * Math.PI * 2, r0: 30 + (i % 3) * 4, lane: (i % 4) * 5 - 8,
        update(p) { const k = p.age / p.life; const a = p.a0 + k * Math.PI * 5; const r = p.r0 * (1 - k * 0.65); p.x = b.x + Math.cos(a) * r; p.y = b.y + p.lane + Math.sin(a) * r * 0.35; },
        draw: (ctx, p) => { const k = p.age / p.life; if (leaf) px(ctx, p.x, p.y, 3, 2, '#7dbb4c'); else { ctx.fillStyle = `rgba(232,244,255,${0.85 * (1 - k * 0.5)})`; ctx.fillRect(Math.round(p.x), Math.round(p.y), 4, 1); } } }));
    }
    setTimeout(() => sfx('whoosh'), 350);
    await scene.wait(900);
    void parts;
  },

  // Jato d'Água: gotas em fluxo até o alvo e respingo
  async water(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    sfx('water');
    for (let i = 0; i < 16; i++) {
      const delay = i * 28;
      scene.addParticle({ delay, x: a.x, y: a.y, life: 300,
        update(p) { const k = Math.min(1, p.age / p.life); p.x = lerp(a.x, b.x, k); p.y = lerp(a.y, b.y, k) - Math.sin(k * Math.PI) * 10 + Math.sin(i) * 2; },
        draw: (ctx, p) => { px(ctx, p.x, p.y, 3, 3, '#7fc4ec'); px(ctx, p.x, p.y, 1, 1, '#e8f6ff'); } });
    }
    await scene.wait(300 + 16 * 28 - 120);
    for (let i = 0; i < 14; i++) {
      const ang = -Math.PI * (0.1 + Math.random() * 0.8);
      scene.addParticle({ x: b.x, y: b.y, vx: Math.cos(ang) * (1 + Math.random() * 1.5), vy: Math.sin(ang) * 2, g: 0.12, life: 500, draw: (ctx, p) => px(ctx, p.x, p.y, 2, 2, '#9fd4f4') });
    }
    sfx('water');
    await scene.wait(150);
  },

  // Pancada: pulinho curto e explosão de impacto
  async pound(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    const v = scene.view(from);
    const dx = b.x - a.x, dy = b.y - a.y;
    await scene.tween(200, (k) => { v.ox = dx * 0.12 * Math.sin(k * Math.PI); v.oy = dy * 0.12 * Math.sin(k * Math.PI) - 6 * Math.sin(k * Math.PI); });
    sfx('hit');
    const lines = 8;
    for (let i = 0; i < lines; i++) {
      const ang = (i / lines) * Math.PI * 2 + 0.2;
      scene.addParticle({ x: b.x, y: b.y, life: 260, draw: (ctx, p) => {
        const k = p.age / p.life; const r1 = 6 + k * 14, r2 = 10 + k * 18;
        ctx.strokeStyle = k < 0.5 ? '#fff6d8' : '#f0b44a'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(p.x + Math.cos(ang) * r1, p.y + Math.sin(ang) * r1); ctx.lineTo(p.x + Math.cos(ang) * r2, p.y + Math.sin(ang) * r2); ctx.stroke();
      } });
    }
    scene.addParticle({ x: b.x, y: b.y, life: 160, draw: (ctx, p) => { const r = 4 + (p.age / p.life) * 6; ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); } });
    await scene.wait(260);
  },

  // Arremesso de Pedras: três pedras em arco
  async rocks(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    const v = scene.view(from);
    await scene.tween(160, (k) => { v.oy = 3 * Math.sin(k * Math.PI); });
    for (let i = 0; i < 3; i++) {
      const tx = b.x + (i - 1) * 8, ty = b.y + (i % 2) * 6 - 4;
      scene.addParticle({ delay: i * 140, x: a.x, y: a.y, life: 420, size: 4 + (i % 2) * 2,
        update(p) { const k = Math.min(1, p.age / p.life); p.x = lerp(a.x, tx, k); p.y = lerp(a.y, ty, k) - Math.sin(k * Math.PI) * 36; },
        onEnd: () => {
          sfx('rock');
          for (let j = 0; j < 6; j++) scene.addParticle({ x: tx, y: ty, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.2, g: 0.18, life: 420, draw: (ctx, p) => px(ctx, p.x, p.y, 2, 2, j % 2 ? '#8b7c69' : '#b8a78f') });
        },
        draw: (ctx, p) => { const s = p.size; px(ctx, p.x - s / 2, p.y - s / 2, s, s, '#5b4f43'); px(ctx, p.x - s / 2, p.y - s / 2, s - 1, s - 1, '#a39274'); px(ctx, p.x - s / 2, p.y - s / 2, 2, 1, '#cbbba0'); } });
    }
    await scene.wait(420 + 2 * 140 + 60);
  },

  // Chicote de Ramo: o ramo se estende, açoita e volta
  async vine(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    const st = { ext: 0, crack: false };
    const ctrl = { x: lerp(a.x, b.x, 0.5), y: Math.min(a.y, b.y) - 40 };
    scene.addParticle({ x: 0, y: 0, life: 760, draw: (ctx) => {
      const k = st.ext;
      if (k <= 0) return;
      const N = 26;
      ctx.fillStyle = '#4c7a2e';
      for (let i = 0; i <= N * k; i++) {
        const u = i / N;
        const x = (1 - u) ** 2 * a.x + 2 * (1 - u) * u * ctrl.x + u * u * b.x;
        const y = (1 - u) ** 2 * a.y + 2 * (1 - u) * u * ctrl.y + u * u * b.y + Math.sin(u * 12 + scene.t / 60) * 1.5;
        ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        if (i % 5 === 2) { ctx.fillStyle = '#7dbb4c'; ctx.fillRect(Math.round(x) + 1, Math.round(y) - 3, 3, 2); ctx.fillStyle = '#4c7a2e'; }
      }
    } });
    sfx('whoosh');
    await scene.tween(260, (k) => { st.ext = easeOut(k); ctrl.y = Math.min(a.y, b.y) - 40 + 30 * k; });
    sfx('hit');
    scene.flash(90);
    star(scene, b.x, b.y, '#d6f0a0', 8, 1.6);
    await scene.wait(120);
    await scene.tween(200, (k) => { st.ext = 1 - k; });
  },

  // Brasas: fragmentos incandescentes chegam em sequência
  async embers(scene, from, to) {
    const a = scene.center(from), b = scene.center(to);
    sfx('fire');
    for (let i = 0; i < 4; i++) {
      const tx = b.x + (i - 1.5) * 7, ty = b.y + ((i * 5) % 9) - 4;
      scene.addParticle({ delay: i * 120, x: a.x, y: a.y, life: 360,
        update(p) { const k = Math.min(1, p.age / p.life); p.x = lerp(a.x, tx, k) + Math.sin(k * 14 + i) * 3; p.y = lerp(a.y, ty, k) - Math.sin(k * Math.PI) * 12; },
        onEnd: () => {
          sfx('hitWeak');
          for (let j = 0; j < 5; j++) scene.addParticle({ x: tx + (Math.random() - 0.5) * 6, y: ty, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random(), life: 380, draw: (ctx, p) => { const k = p.age / p.life; px(ctx, p.x, p.y, k < 0.4 ? 3 : 2, k < 0.4 ? 3 : 2, k < 0.3 ? '#ffe08a' : k < 0.7 ? '#ff8f35' : '#a8442a'); } });
        },
        draw: (ctx, p) => { px(ctx, p.x - 2, p.y - 2, 4, 4, '#ff8f35'); px(ctx, p.x - 1, p.y - 1, 2, 2, '#ffe08a'); } });
    }
    await scene.wait(4 * 120 + 360 + 80);
  },

  // Mordida Feroz: mandíbulas fecham no alvo
  async bite(scene, from, to) {
    const b = scene.center(to);
    const st = { gap: 20 };
    scene.dim = 0;
    scene.addParticle({ x: 0, y: 0, life: 620, draw: (ctx) => {
      const g = st.gap;
      for (const dir of [-1, 1]) {
        const yy = b.y + dir * g;
        ctx.fillStyle = '#e9e2d0';
        for (let i = -3; i <= 3; i++) {
          const x = b.x + i * 6;
          ctx.beginPath();
          ctx.moveTo(x - 3, yy); ctx.lineTo(x + 3, yy); ctx.lineTo(x, yy - dir * 6); ctx.fill();
        }
        ctx.fillStyle = '#3b2a30'; ctx.fillRect(Math.round(b.x - 22), Math.round(yy + (dir < 0 ? -3 : 0)), 44, 3);
      }
    } });
    await scene.tween(200, (k) => { scene.dim = 0.35 * k; st.gap = 20 - 4 * k; });
    await scene.tween(110, (k) => { st.gap = 16 - 14 * easeIn(k); });
    sfx('bite');
    scene.screenShake(4, 180);
    await scene.wait(160);
    await scene.tween(150, (k) => { scene.dim = 0.35 * (1 - k); st.gap = 2 + 18 * k; });
    scene.dim = 0;
  },
};
