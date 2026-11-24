// Artes procedurais das criaturas. Cada uma desenha em 64×64 unidades,
// com pés em y≈60, em três vistas: front (de frente), back (de costas), side (perfil para a direita).
// t ∈ [0,1) é a fase do ciclo de espera; tudo é contínuo para animação fluida.
import { renderArt, SpriteCache, shadeHex } from './pixel.js';

const TAU = Math.PI * 2;
const S = (t, k = 1, ph = 0) => Math.sin((t * k + ph) * TAU);
const blinkAt = (t, at) => Math.abs(t - at) < 0.025;
const OUT = '#1b1622';

function closedEye(g, x, y, r) {
  g.stroke((c) => { c.moveTo(x - r, y); c.quadraticCurveTo(x, y + r * 0.6, x + r, y); }, OUT, 1.6);
}

// ---------------- Rapino (roedor) ----------------
const RAP = { base: '#8d7762', dark: '#5c4b3d', light: '#b39d82', belly: '#dcc9a2', bellyD: '#b59f78', pink: '#c9877c', nose: '#d97d82' };
function rapino(g, t, view) {
  const C = RAP;
  const br = S(t), sw = S(t, 1, 0.25);
  const twitch = t > 0.4 && t < 0.48 ? S((t - 0.4) / 0.08, 1) * 0.35 : 0;
  const tail = (front) => {
    const tx = view === 'side' ? -1 : 1;
    const x0 = view === 'side' ? 20 : 40;
    const fn = (c) => {
      c.moveTo(x0, 55);
      c.quadraticCurveTo(x0 + tx * (18 + sw * 2), 56, x0 + tx * (16 + sw * 4), 38);
      c.quadraticCurveTo(x0 + tx * (14 + sw * 5), 27, x0 + tx * (8 + sw * 3), 29);
    };
    g.stroke(fn, C.dark, front ? 4 : 3.4);
    g.stroke(fn, front ? C.base : C.light, front ? 2.2 : 1.6);
  };
  const ear = (x, y, rot, inner, notch) => {
    g.part(g.ell(x, y, 7.5, 9, rot), C.base, C.dark);
    if (inner) g.fill(g.ell(x + 0.4, y + 1, 4.5, 6, rot), C.pink);
    if (notch) {
      const ctx = g.ctx; ctx.save(); ctx.globalCompositeOperation = 'destination-out';
      g.fill(g.circ(x + 6, y - 5, 2.4), '#000'); ctx.restore();
    }
  };

  if (view === 'side') {
    tail(false);
    g.part(g.ell(31, 47 - br * 0.4, 14, 11 + br * 0.5), C.base, C.dark, C.light, -1.5, -2, g.ell(28, 41, 6, 3));
    g.fill(g.ell(36, 50, 7, 7), C.belly);
    g.part(g.ell(24, 58, 5, 3), C.dark, OUT);
    g.part(g.ell(38, 58, 5, 3), C.base, C.dark);
    g.part(g.ell(43, 49, 3, 4), C.base, C.dark);
    ear(37, 17, -0.3 + twitch, true, true);
    g.part(g.ell(42, 30 + br * 0.5, 11, 10), C.base, C.dark, C.light, -1.5, -2, g.ell(39, 25, 5, 2.5));
    g.part(g.ell(50, 34 + br * 0.5, 5, 4), C.belly, C.bellyD);
    g.fill(g.circ(54.5, 33 + br * 0.5, 1.8), C.nose);
    if (blinkAt(t, 0.7)) closedEye(g, 46, 29, 2.4); else g.eye(46, 29 + br * 0.5, 2.6);
    g.stroke((c) => { c.moveTo(52, 36); c.lineTo(60, 37); c.moveTo(52, 37); c.lineTo(59, 40); }, C.dark, 0.7);
    return;
  }
  const back = view === 'back';
  if (!back) tail(false);
  // corpo
  g.part(g.ell(32, 47 - br * 0.4, 13, 13 + br * 0.6), C.base, C.dark, C.light, -1.6, -2, g.ell(27, 41, 5, 4));
  if (!back) g.part(g.ell(32, 50, 8, 9.5), C.belly, C.bellyD);
  // pés
  g.part(g.ell(25, 59, 5, 2.8), C.base, C.dark);
  g.part(g.ell(39, 59, 5, 2.8), C.base, C.dark);
  // orelhas
  ear(19, 14, -0.35 - twitch, !back, false);
  ear(45, 14, 0.35, !back, true);
  // cabeça
  const hy = 28 + br * 0.6;
  g.part(g.ell(32, hy, 13.5, 12), C.base, C.dark, C.light, -1.6, -2, g.ell(27, hy - 6, 6, 3));
  // tufo
  g.fill(g.poly([[28, hy - 11], [31, hy - 16], [33, hy - 11]]), C.dark);
  g.fill(g.poly([[32, hy - 11], [36, hy - 15], [36, hy - 10]]), C.dark);
  if (back) {
    g.part(g.ell(32, 47, 9, 9), C.dark, shadeHex(C.dark, -0.2));
    tail(true);
    return;
  }
  // braços
  g.part(g.ell(25, 46, 3.4, 4.5, 0.3), C.base, C.dark);
  g.part(g.ell(39, 46, 3.4, 4.5, -0.3), C.base, C.dark);
  // focinho
  g.part(g.ell(32, hy + 5, 6, 4.2), C.belly, C.bellyD);
  g.fill(g.ell(32, hy + 3, 2, 1.5), C.nose);
  g.stroke((c) => { c.moveTo(26, hy + 5); c.lineTo(17, hy + 4); c.moveTo(26, hy + 6); c.lineTo(18, hy + 8); c.moveTo(38, hy + 5); c.lineTo(47, hy + 4); c.moveTo(38, hy + 6); c.lineTo(46, hy + 8); }, C.dark, 0.6);
  if (blinkAt(t, 0.7)) { closedEye(g, 26, hy - 1, 2.6); closedEye(g, 38, hy - 1, 2.6); }
  else { g.eye(26, hy - 1, 2.8); g.eye(38, hy - 1, 2.8); }
  // cicatriz
  g.stroke((c) => { c.moveTo(40, hy - 8); c.lineTo(43, hy - 4); }, C.dark, 0.8);
}

// ---------------- Tisna (ave) ----------------
const TIS = { base: '#4b4b55', dark: '#2d2d36', light: '#71717d', chest: '#e3893a', chestD: '#b5622a', beak: '#dcc27c', beakD: '#a88f4e', ring: '#e9e2d0' };
function tisna(g, t, view) {
  const C = TIS;
  const hop = Math.max(0, S(t, 2)) * 1.2;
  const flap = t > 0.55 && t < 0.75 ? S((t - 0.55) / 0.2, 2) : 0;
  const crest = S(t, 1, 0.2);
  const y0 = -hop;
  if (view === 'side') {
    g.fill(g.poly([[16, 44 + y0], [5, 40 + y0 + crest], [6, 47 + y0], [16, 50 + y0]]), C.dark);
    g.stroke((c) => { c.moveTo(28, 52 + y0); c.lineTo(27, 59); c.moveTo(34, 52 + y0); c.lineTo(35, 59); }, C.beakD, 1.6);
    g.part(g.ell(28, 44 + y0, 15, 11), C.base, C.dark, C.light, -1.5, -2, g.ell(24, 38 + y0, 6, 2.5));
    g.part(g.ell(34, 47 + y0, 8, 7), C.chest, C.chestD);
    g.part(g.ell(24, 44 + y0 - flap * 3, 10, 6, -0.3 - flap * 0.5), C.dark, shadeHex(C.dark, -0.3));
    g.part(g.ell(40, 31 + y0, 10, 9), C.base, C.dark, C.light, -1.4, -1.8, g.ell(37, 27 + y0, 4, 2));
    g.fill(g.poly([[36, 23 + y0], [33 + crest, 13 + y0], [41, 22 + y0]]), C.dark);
    g.part(g.poly([[48, 29 + y0], [57, 32 + y0], [48, 35 + y0]]), C.beak, C.beakD);
    g.fill(g.circ(44, 29 + y0, 3), C.ring);
    if (blinkAt(t, 0.3)) closedEye(g, 44, 29 + y0, 2); else g.eye(44, 29 + y0, 2);
    return;
  }
  const back = view === 'back';
  // cauda em leque
  g.fill(g.poly([[26, 50 + y0], [20, 60], [32, 57], [44, 60], [38, 50 + y0]]), C.dark);
  // pernas
  g.stroke((c) => { c.moveTo(28, 54 + y0); c.lineTo(27, 60); c.moveTo(36, 54 + y0); c.lineTo(37, 60); }, C.beakD, 1.6);
  // corpo
  g.part(g.ell(32, 44 + y0, 14, 13), C.base, C.dark, C.light, -1.6, -2, g.ell(27, 38 + y0, 5, 3));
  if (!back) g.part(g.ell(32, 47 + y0, 9, 9), C.chest, C.chestD, shadeHex(C.chest, 0.3), -1, -1.5, g.ell(30, 43 + y0, 3, 2));
  // asas
  g.part(g.ell(18, 44 + y0 - flap * 4, 5, 10, 0.25 - flap * 0.6), C.dark, shadeHex(C.dark, -0.3));
  g.part(g.ell(46, 44 + y0 - flap * 4, 5, 10, -0.25 + flap * 0.6), C.dark, shadeHex(C.dark, -0.3));
  // cabeça
  const hy = 27 + y0;
  g.fill(g.poly([[29, hy - 8], [27 + crest * 1.5, hy - 17], [35, hy - 8]]), C.dark);
  g.fill(g.poly([[32, hy - 8], [36 + crest * 1.5, hy - 15], [37, hy - 7]]), C.dark);
  g.part(g.ell(32, hy, 11, 10), C.base, C.dark, C.light, -1.5, -2, g.ell(28, hy - 5, 4, 2));
  if (back) return;
  g.fill(g.circ(26.5, hy, 3.3), C.ring); g.fill(g.circ(37.5, hy, 3.3), C.ring);
  if (blinkAt(t, 0.3)) { closedEye(g, 26.5, hy, 2.2); closedEye(g, 37.5, hy, 2.2); }
  else { g.eye(26.5, hy, 2.2); g.eye(37.5, hy, 2.2); }
  g.part(g.poly([[29, hy + 3], [35, hy + 3], [32, hy + 9]]), C.beak, C.beakD);
}

// ---------------- Conchim (molusco aquático) ----------------
const CON = { shell: '#3f8c8a', shellD: '#285f63', shellL: '#79c2b8', body: '#89b6d6', bodyD: '#5a86ad', bodyL: '#c3e0f0', stalk: '#6f9fc4' };
function conchim(g, t, view) {
  const C = CON;
  const pulse = S(t);
  const st = S(t, 1, 0.3);
  const bubble = (t * 1.0) % 1;
  const spiral = (cx, cy, r) => {
    g.stroke((c) => {
      for (let a = 0; a < 4.6 * Math.PI; a += 0.2) {
        const rr = r * (1 - a / (5.2 * Math.PI));
        const x = cx + Math.cos(a + 0.5) * rr, y = cy + Math.sin(a + 0.5) * rr;
        if (a === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
    }, C.shellD, 1.6);
  };
  if (view === 'side') {
    g.part(g.smooth([[10, 58], [16, 48], [34, 50 + pulse * 0.5], [56, 54], [58, 59]]), C.body, C.bodyD, C.bodyL, -1, -1.5, g.ell(42, 53, 6, 1.5));
    g.part(g.circ(26, 38, 17), C.shell, C.shellD, C.shellL, -2, -2, g.ell(20, 30, 6, 4));
    spiral(26, 38, 14);
    g.stroke((c) => { c.moveTo(48, 52); c.quadraticCurveTo(50 + st, 42, 52 + st * 2, 35); }, C.stalk, 2);
    g.fill(g.circ(52 + st * 2, 34, 3.2), C.body);
    if (blinkAt(t, 0.5)) closedEye(g, 52.5 + st * 2, 34, 2); else g.eye(52.8 + st * 2, 34, 2);
    g.fill(g.circ(58, 48 - bubble * 30, 1.6 + bubble), C.bodyL);
    return;
  }
  const back = view === 'back';
  // pé/corpo mole
  g.part(g.smooth([[12, 59], [16, 46], [32, 44 + pulse * 0.6], [48, 46], [52, 59]]), C.body, C.bodyD, C.bodyL, -1, -1.5, g.ell(26, 50, 6, 2));
  if (back) {
    g.part(g.circ(32, 36, 18 + pulse * 0.3), C.shell, C.shellD, C.shellL, -2, -2, g.ell(25, 27, 7, 4));
    spiral(32, 36, 15);
    g.stroke((c) => { c.moveTo(24, 46); c.quadraticCurveTo(20 - st, 30, 18 - st * 2, 22); c.moveTo(40, 46); c.quadraticCurveTo(44 + st, 30, 46 + st * 2, 22); }, C.stalk, 2.2);
    g.fill(g.circ(18 - st * 2, 21, 3), C.body); g.fill(g.circ(46 + st * 2, 21, 3), C.body);
    return;
  }
  // concha atrás, corpo à frente
  g.part(g.circ(32, 32, 17 + pulse * 0.3), C.shell, C.shellD, C.shellL, -2, -2, g.ell(25, 23, 7, 4));
  spiral(32, 32, 14);
  g.part(g.ell(32, 50, 13, 8), C.body, C.bodyD, C.bodyL, -1, -1.5, g.ell(28, 47, 4, 1.5));
  // pedúnculos dos olhos
  g.stroke((c) => { c.moveTo(27, 47); c.quadraticCurveTo(23 - st, 38, 21 - st * 2, 33); c.moveTo(37, 47); c.quadraticCurveTo(41 + st, 38, 43 + st * 2, 33); }, C.stalk, 2.2);
  for (const x of [21 - st * 2, 43 + st * 2]) {
    g.fill(g.circ(x, 32, 3.6), C.body);
    if (blinkAt(t, 0.5)) closedEye(g, x, 32, 2.3); else g.eye(x, 32, 2.3);
  }
  g.stroke((c) => { c.moveTo(29, 53); c.quadraticCurveTo(32, 55, 35, 53); }, C.bodyD, 1);
  g.fill(g.circ(48, 44 - bubble * 34, 1.5 + bubble * 1.2), C.bodyL);
}

// ---------------- Brital (besouro mineral) ----------------
const BRI = { rock: '#8b7c69', rockD: '#5b4f43', rockL: '#b8a78f', leg: '#3a3230', legL: '#57494a', eye: '#f2c43e', peb: '#a39274' };
function brital(g, t, view) {
  const C = BRI;
  const shift = S(t) * 0.8;
  const tap = Math.max(0, S(t, 2, 0.1)) * 1.5;
  const legs = (pairs) => {
    for (const [x1, y1, x2, y2, up] of pairs) {
      g.stroke((c) => { c.moveTo(x1, y1); c.lineTo(x2, y2 - (up ? tap : 0)); }, C.leg, 3);
      g.stroke((c) => { c.moveTo(x1, y1); c.lineTo(x2, y2 - (up ? tap : 0)); }, C.legL, 1.2);
    }
  };
  const cracks = (pts) => g.stroke((c) => { for (const seg of pts) { c.moveTo(seg[0], seg[1]); for (let i = 2; i < seg.length; i += 2) c.lineTo(seg[i], seg[i + 1]); } }, C.rockD, 1.1);
  if (view === 'side') {
    legs([[22, 50, 16, 59, true], [32, 52, 30, 60, false], [42, 50, 46, 59, true]]);
    g.part(g.smooth([[10, 52], [14, 32], [32, 24 + shift], [50, 32], [54, 52]]), C.rock, C.rockD, C.rockL, -2, -2, g.ell(26, 32, 8, 3));
    cracks([[20, 34, 24, 40, 22, 46], [36, 30, 38, 38, 42, 42]]);
    g.part(g.ell(52, 46, 8, 7), C.leg, '#211c1c');
    g.stroke((c) => { c.moveTo(57, 49); c.quadraticCurveTo(63, 48, 61, 53); }, C.rockD, 1.8);
    g.fill(g.circ(55, 43, 1.8), C.eye);
    g.part(g.circ(30, 26 + shift, 3), C.peb, C.rockD);
    return;
  }
  const back = view === 'back';
  legs([[18, 48, 9, 58, true], [20, 52, 14, 60, false], [46, 48, 55, 58, false], [44, 52, 50, 60, true]]);
  if (!back) {
    // cabeça e mandíbulas
    g.part(g.ell(32, 50, 10, 7), C.leg, '#211c1c', C.legL, -1, -1, g.ell(29, 47, 3, 1.4));
    g.stroke((c) => { c.moveTo(25, 54); c.quadraticCurveTo(22, 60, 28, 60); c.moveTo(39, 54); c.quadraticCurveTo(42, 60, 36, 60); }, C.rockD, 2.2);
  }
  // carapaça
  g.part(g.smooth([[10, 48], [12, 26], [32, 16 + shift], [52, 26], [54, 48], [32, 50]]), C.rock, C.rockD, C.rockL, -2, -2.5, g.ell(24, 25, 8, 4));
  g.stroke((c) => { c.moveTo(32, 18 + shift); c.lineTo(32, 49); }, C.rockD, 1.4);
  cracks([[18, 30, 22, 36, 19, 42], [44, 28, 41, 35, 45, 40], [26, 22, 28, 27]]);
  g.part(g.circ(24, 21 + shift, 3.2), C.peb, C.rockD);
  g.part(g.circ(42, 24 + shift, 2.4), C.peb, C.rockD);
  if (!back) {
    const glow = 0.6 + 0.4 * S(t, 2);
    g.fill(g.circ(27, 48, 2.2), C.eye); g.fill(g.circ(37, 48, 2.2), C.eye);
    if (glow > 0.8) { g.fill(g.circ(26.5, 47.4, 0.9), '#fff6c8'); g.fill(g.circ(36.5, 47.4, 0.9), '#fff6c8'); }
  }
}

// ---------------- Musgolo (toupeira vegetal) ----------------
const MUS = { fur: '#6a4f45', furD: '#45332d', furL: '#8e7064', moss: '#5f913e', mossD: '#3d6428', mossL: '#91c35c', claw: '#dccba9', clawD: '#a8977a', snout: '#d98a8a', leaf: '#7dbb4c', stem: '#4c7a2e' };
function musgolo(g, t, view) {
  const C = MUS;
  const br = S(t);
  const sway = S(t, 1, 0.1);
  const sniff = t > 0.2 && t < 0.35 ? S((t - 0.2) / 0.15, 3) * 0.8 : 0;
  const sprout = (x, y, h, ph) => {
    const s = S(t, 1, ph) * 2.2;
    g.stroke((c) => { c.moveTo(x, y); c.quadraticCurveTo(x + s * 0.5, y - h * 0.6, x + s, y - h); }, C.stem, 1.5);
    g.part(g.ell(x + s - 3, y - h, 3.6, 2, -0.5), C.leaf, C.mossD);
    g.part(g.ell(x + s + 3, y - h - 1, 3.6, 2, 0.5), C.leaf, C.mossD);
  };
  if (view === 'side') {
    g.part(g.ell(30, 47 - br * 0.3, 20, 12 + br * 0.5), C.fur, C.furD, C.furL, -1.5, -2, g.ell(30, 40, 8, 2));
    g.part(g.smooth([[12, 44], [18, 33], [32, 31 + br * 0.4], [44, 35], [46, 42], [30, 42]]), C.moss, C.mossD, C.mossL, -1, -1.5, g.ell(26, 35, 6, 2));
    sprout(24, 35, 10, 0); sprout(36, 35, 8, 0.4);
    g.part(g.ell(46, 54, 6, 3.5, 0.2), C.claw, C.clawD);
    g.part(g.ell(20, 56, 5, 3), C.claw, C.clawD);
    g.part(g.ell(52, 47 + sniff * 0.3, 4.5, 3.5), C.snout, shadeHex(C.snout, -0.3));
    g.fill(g.circ(44, 44, 1.4), OUT);
    return;
  }
  const back = view === 'back';
  g.part(g.ell(32, 47 - br * 0.4, 18, 14 + br * 0.6), C.fur, C.furD, C.furL, -1.6, -2, g.ell(25, 40, 6, 3));
  // manto de musgo
  const mossShape = back
    ? g.smooth([[14, 50], [14, 36], [24, 27], [40, 27], [50, 36], [50, 50], [32, 54]])
    : g.smooth([[15, 42], [20, 31], [32, 27 + br * 0.5], [44, 31], [49, 42], [32, 37]]);
  g.part(mossShape, C.moss, C.mossD, C.mossL, -1.2, -1.6, g.ell(26, 31, 6, 2));
  g.fill(g.circ(20, 38, 1.5), C.mossL); g.fill(g.circ(42, 33, 1.3), C.mossL);
  sprout(24, 30, 11, 0); sprout(37, 29, 13, 0.35); sprout(31, 28, 7, 0.7);
  // garras
  g.part(g.ell(17, 55, 7, 4.5, -0.3), C.claw, C.clawD);
  g.part(g.ell(47, 55, 7, 4.5, 0.3), C.claw, C.clawD);
  for (const x of [12, 15, 18]) g.stroke((c) => { c.moveTo(x, 57); c.lineTo(x - 1, 61); }, C.clawD, 1.2);
  for (const x of [46, 49, 52]) g.stroke((c) => { c.moveTo(x, 57); c.lineTo(x + 1, 61); }, C.clawD, 1.2);
  if (back) return;
  g.part(g.ell(32, 48 + sniff * 0.3, 6, 4.5), C.snout, shadeHex(C.snout, -0.3), '#f2b8b8', -0.6, -1, g.ell(30.5, 46.5, 1.6, 1));
  g.fill(g.circ(30, 49, 0.8), OUT); g.fill(g.circ(34, 49, 0.8), OUT);
  if (blinkAt(t, 0.85)) { closedEye(g, 24, 42, 1.6); closedEye(g, 40, 42, 1.6); }
  else { g.fill(g.circ(24, 42, 1.6), OUT); g.fill(g.circ(40, 42, 1.6), OUT); }
}

// ---------------- Brasal (chacal ígneo) ----------------
const BRS = { fur: '#3b3337', furD: '#211b1f', furL: '#5d5055', crack: '#ff8f35', crackH: '#ffd36b', eye: '#ffb13b', belly: '#544649' };
function brasal(g, t, view) {
  const C = BRS;
  const br = S(t);
  const glowOn = S(t, 3) > -0.2;
  const crack = glowOn ? C.crackH : C.crack;
  const tailSw = S(t, 1, 0.15);
  const cracksDraw = (segs) => g.stroke((c) => { for (const s of segs) { c.moveTo(s[0], s[1]); for (let i = 2; i < s.length; i += 2) c.lineTo(s[i], s[i + 1]); } }, crack, 1.2);
  const ember = (x, y, ph) => {
    const k = (t + ph) % 1;
    g.fill(g.circ(x + Math.sin(k * TAU * 2) * 2, y - k * 14, 1.4 * (1 - k) + 0.4), k < 0.5 ? C.crackH : C.crack);
  };
  if (view === 'side') {
    g.part(g.smooth([[16, 40], [6 + tailSw * 2, 30], [4 + tailSw * 3, 40], [14, 47]]), C.fur, C.furD);
    g.fill(g.circ(5 + tailSw * 3, 31, 2.6), crack);
    for (const [x, y2] of [[20, 60], [28, 60], [40, 60], [46, 60]]) g.stroke((c) => { c.moveTo(x, 48); c.lineTo(x + 1, y2); }, C.furD, 3.2);
    g.part(g.ell(32, 43 - br * 0.4, 17, 9 + br * 0.4), C.fur, C.furD, C.furL, -1.5, -2, g.ell(30, 37, 8, 2));
    cracksDraw([[24, 38, 28, 42, 26, 46], [38, 38, 36, 43]]);
    g.part(g.ell(48, 31, 8, 7), C.fur, C.furD, C.furL, -1, -1.5, g.ell(46, 28, 3, 1.5));
    g.part(g.poly([[50, 30], [60, 34], [50, 37]]), C.fur, C.furD);
    g.fill(g.poly([[44, 25], [45, 12], [50, 24]]), C.furD);
    g.fill(g.poly([[45.5, 23], [46, 16], [48.5, 23]]), crack);
    g.fill(g.circ(51, 30, 1.7), C.eye);
    ember(30, 34, 0); ember(38, 35, 0.5);
    return;
  }
  const back = view === 'back';
  // cauda
  g.part(g.smooth([[40, 50], [52 + tailSw * 3, 42], [56 + tailSw * 4, 30], [50 + tailSw * 3, 34], [42, 44]]), C.fur, C.furD);
  g.fill(g.circ(55 + tailSw * 4, 31, 3), crack);
  // patas
  for (const x of [24, 40]) g.part(g.ell(x, 57, 4, 3.4), C.fur, C.furD);
  g.stroke((c) => { c.moveTo(25, 46); c.lineTo(24, 56); c.moveTo(39, 46); c.lineTo(40, 56); }, C.furD, 4);
  // corpo
  g.part(g.ell(32, 44 - br * 0.4, 12, 12 + br * 0.5), C.fur, C.furD, C.furL, -1.6, -2, g.ell(27, 38, 4, 3));
  if (!back) g.part(g.ell(32, 47, 6, 8), C.belly, C.furD);
  cracksDraw(back ? [[26, 36, 30, 42, 28, 48], [38, 38, 35, 44]] : [[23, 40, 26, 45], [41, 40, 38, 46]]);
  // cabeça
  const hy = 26 + br * 0.5;
  g.fill(g.poly([[20, hy - 3], [17, hy - 20], [28, hy - 8]]), C.furD);
  g.fill(g.poly([[44, hy - 3], [47, hy - 20], [36, hy - 8]]), C.furD);
  if (!back) { g.fill(g.poly([[21, hy - 5], [19.5, hy - 15], [25, hy - 8]]), crack); g.fill(g.poly([[43, hy - 5], [44.5, hy - 15], [39, hy - 8]]), crack); }
  g.part(g.ell(32, hy, 11, 9.5), C.fur, C.furD, C.furL, -1.4, -1.8, g.ell(28, hy - 5, 4, 1.6));
  if (back) { ember(28, hy - 6, 0); ember(36, hy - 4, 0.5); return; }
  g.part(g.smooth([[26, hy + 2], [32, hy + 1], [38, hy + 2], [35, hy + 10], [29, hy + 10]]), C.furL, C.fur);
  g.fill(g.ell(32, hy + 4, 2.2, 1.5), OUT);
  const glint = blinkAt(t, 0.45);
  for (const x of [26.5, 37.5]) {
    if (glint) closedEye(g, x, hy - 1, 2.2);
    else { g.fill(g.ell(x, hy - 1, 2.6, 1.8, x < 32 ? 0.25 : -0.25), C.eye); g.fill(g.circ(x, hy - 1, 0.9), OUT); }
  }
  ember(24, hy - 2, 0); ember(40, hy, 0.33); ember(32, 38, 0.66);
}

export const ART = { rapino, tisna, conchim, brital, musgolo, brasal };
export const PALETTES = {
  rapino: Object.values(RAP), tisna: Object.values(TIS), conchim: Object.values(CON),
  brital: Object.values(BRI), musgolo: Object.values(MUS), brasal: Object.values(BRS),
};

const cache = new SpriteCache(900);
export const IDLE_FRAMES = 36;

// Quadro de espera em cache. size = tamanho em px do sprite final.
export function creatureFrame(sp, view, t, size, opts = {}) {
  const f = Math.floor(((t % 1) + 1) % 1 * IDLE_FRAMES);
  const key = `${sp}|${view}|${size}|${f}|${opts.mirror ? 1 : 0}`;
  return cache.get(key, () => {
    const pal = [...PALETTES[sp], OUT, '#ffffff', '#fff6c8', '#000000'];
    return renderArt(size, size, 64, (g) => {
      if (opts.mirror) { g.ctx.translate(64, 0); g.ctx.scale(-1, 1); }
      g.ctx.translate(0, -1);
      ART[sp](g, f / IDLE_FRAMES, view);
    }, { palette: pal, outline: OUT });
  });
}
