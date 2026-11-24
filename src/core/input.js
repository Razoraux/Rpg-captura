// Teclado + botões de toque. Direção "segurada" e botões "apertados" por quadro.
const KEYMAP = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
  z: 'a', Z: 'a', Enter: 'a', ' ': 'a', j: 'a',
  x: 'b', X: 'b', Escape: 'b', Backspace: 'b', k: 'b',
  m: 'menu', M: 'menu', Tab: 'menu', q: 'menu',
};
const DIRS = ['up', 'down', 'left', 'right'];

export class Input {
  constructor() {
    this.held = new Map(); // nome -> instante em que começou
    this.pressed = new Set();
    this.listeners = [];   // ouvintes exclusivos (painéis DOM)
    window.addEventListener('keydown', (e) => {
      const k = KEYMAP[e.key];
      if (!k) return;
      if (document.activeElement?.tagName === 'INPUT') return;
      e.preventDefault();
      if (!e.repeat) this.down(k);
      else if (DIRS.includes(k)) this.repeatDir(k);
    });
    window.addEventListener('keyup', (e) => { const k = KEYMAP[e.key]; if (k) this.up(k); });
    window.addEventListener('blur', () => this.held.clear());
  }

  bindButtons(root) {
    root.querySelectorAll('[data-key]').forEach((el) => {
      const k = el.dataset.key;
      let repeatTimer = null;
      const start = (e) => {
        e.preventDefault();
        el.setPointerCapture?.(e.pointerId);
        el.classList.add('on');
        this.down(k);
        if (navigator.vibrate) try { navigator.vibrate(6); } catch { /* sem vibração */ }
        if (DIRS.includes(k)) {
          clearInterval(repeatTimer);
          repeatTimer = setInterval(() => this.repeatDir(k), 160);
        }
      };
      const end = (e) => { e?.preventDefault?.(); el.classList.remove('on'); this.up(k); clearInterval(repeatTimer); };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  down(k) {
    if (this.listeners.length) { this.listeners[this.listeners.length - 1](k); return; }
    if (!this.held.has(k)) this.held.set(k, performance.now());
    this.pressed.add(k);
  }
  repeatDir(k) {
    if (this.listeners.length) this.listeners[this.listeners.length - 1](k);
  }
  up(k) { this.held.delete(k); }

  // Direção segurada mais recente
  dir() {
    let best = null, bt = -1;
    for (const d of DIRS) { const t = this.held.get(d); if (t !== undefined && t > bt) { bt = t; best = d; } }
    return best;
  }
  heldFor(k) { const t = this.held.get(k); return t === undefined ? 0 : performance.now() - t; }
  consume(k) { if (this.pressed.has(k)) { this.pressed.delete(k); return true; } return false; }
  consumeDir() { for (const d of DIRS) if (this.consume(d)) return d; return null; }
  clear() { this.pressed.clear(); }
  endFrame() { this.pressed.clear(); }

  // Painéis DOM capturam a entrada enquanto abertos
  pushListener(fn) { this.listeners.push(fn); this.held.clear(); this.pressed.clear(); }
  popListener(fn) { const i = this.listeners.lastIndexOf(fn); if (i >= 0) this.listeners.splice(i, 1); this.held.clear(); this.pressed.clear(); }
}
