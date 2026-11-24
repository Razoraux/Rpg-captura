// Som sintetizado (WebAudio): efeitos e músicas originais em sequenciador simples.
let ac = null, master = null, musicGain = null, sfxGain = null;
let enabled = true;
let current = null;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
  } catch { ac = null; }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend(); else if (enabled) ac.resume();
  });
}

export function setSound(on) {
  enabled = on;
  if (!ac) return;
  master.gain.value = on ? 0.5 : 0;
}
export const soundOn = () => enabled;

function tone({ f = 440, f2 = null, type = 'square', dur = 0.1, vol = 0.3, at = 0, attack = 0.005, out = sfxGain }) {
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.15, vol = 0.3, at = 0, hp = 800, lp = 6000, out = sfxGain }) {
  if (!ac) return;
  const t0 = ac.currentTime + at;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f1 = ac.createBiquadFilter(); f1.type = 'highpass'; f1.frequency.value = hp;
  const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = lp;
  const g = ac.createGain(); g.gain.value = vol;
  src.connect(f1); f1.connect(f2); f2.connect(g); g.connect(out);
  src.start(t0);
}

const SFX = {
  select: () => tone({ f: 880, dur: 0.05, vol: 0.15 }),
  confirm: () => { tone({ f: 660, dur: 0.06, vol: 0.18 }); tone({ f: 990, dur: 0.08, vol: 0.18, at: 0.05 }); },
  cancel: () => tone({ f: 440, f2: 330, dur: 0.08, vol: 0.15 }),
  bump: () => tone({ f: 110, f2: 70, type: 'triangle', dur: 0.09, vol: 0.35 }),
  door: () => { noise({ dur: 0.12, vol: 0.2, hp: 300, lp: 2000 }); tone({ f: 200, f2: 150, type: 'triangle', dur: 0.12, vol: 0.2 }); },
  text: () => tone({ f: 1200, dur: 0.02, vol: 0.04 }),
  encounter: () => { for (let i = 0; i < 6; i++) tone({ f: 300 + i * 120, dur: 0.07, vol: 0.18, at: i * 0.05 }); },
  hit: () => { noise({ dur: 0.12, vol: 0.4, hp: 200, lp: 3000 }); tone({ f: 160, f2: 60, type: 'triangle', dur: 0.12, vol: 0.4 }); },
  hitStrong: () => { noise({ dur: 0.2, vol: 0.5, hp: 100, lp: 4000 }); tone({ f: 200, f2: 40, type: 'sawtooth', dur: 0.18, vol: 0.3 }); },
  hitWeak: () => { noise({ dur: 0.08, vol: 0.25, hp: 600, lp: 2500 }); },
  miss: () => { tone({ f: 600, f2: 900, type: 'sine', dur: 0.15, vol: 0.15 }); noise({ dur: 0.2, vol: 0.08, hp: 2000, lp: 8000 }); },
  whoosh: () => noise({ dur: 0.25, vol: 0.18, hp: 1200, lp: 6000 }),
  water: () => { for (let i = 0; i < 5; i++) tone({ f: 500 + Math.random() * 400, f2: 200, type: 'sine', dur: 0.08, vol: 0.12, at: i * 0.04 }); },
  fire: () => noise({ dur: 0.35, vol: 0.22, hp: 400, lp: 2500 }),
  rock: () => { tone({ f: 120, f2: 60, type: 'triangle', dur: 0.1, vol: 0.4 }); noise({ dur: 0.1, vol: 0.2, hp: 100, lp: 1200 }); },
  bite: () => { tone({ f: 300, f2: 120, type: 'square', dur: 0.06, vol: 0.25 }); noise({ dur: 0.1, vol: 0.3, hp: 500, lp: 3000, at: 0.05 }); },
  faint: () => tone({ f: 500, f2: 80, type: 'square', dur: 0.6, vol: 0.18 }),
  death: () => { tone({ f: 220, f2: 55, type: 'sawtooth', dur: 1.2, vol: 0.2 }); tone({ f: 233, f2: 58, type: 'sine', dur: 1.2, vol: 0.2 }); },
  throw: () => tone({ f: 400, f2: 900, type: 'sine', dur: 0.25, vol: 0.15 }),
  shake: () => tone({ f: 180, f2: 140, type: 'triangle', dur: 0.08, vol: 0.3 }),
  escape: () => { noise({ dur: 0.2, vol: 0.25, hp: 1000, lp: 6000 }); tone({ f: 700, f2: 300, dur: 0.15, vol: 0.15 }); },
  caught: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.14, vol: 0.18, at: i * 0.1 })),
  levelup: () => [523, 659, 784, 659, 1047].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.18, at: i * 0.08, type: 'triangle' })),
  xp: () => tone({ f: 900, f2: 1400, type: 'sine', dur: 0.04, vol: 0.05 }),
  heal: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.18, vol: 0.15, at: i * 0.13, type: 'triangle' })),
  save: () => { tone({ f: 784, dur: 0.08, vol: 0.12 }); tone({ f: 1175, dur: 0.12, vol: 0.12, at: 0.08 }); },
  coin: () => { tone({ f: 988, dur: 0.05, vol: 0.12 }); tone({ f: 1319, dur: 0.12, vol: 0.12, at: 0.05 }); },
};
export function sfx(name) { if (enabled && SFX[name]) SFX[name](); }

// ---------- Música ----------
const NOTE = (n) => {
  if (!n || n === '.') return null;
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  const semis = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
  return 440 * 2 ** ((semis + (Number(m[3]) + 1) * 12 - 69) / 12);
};
const seq = (s) => s.trim().split(/\s+/);

const SONGS = {
  vila: {
    bpm: 84, steps: 8,
    lead: seq(`E4 . G4 A4 . . G4 E4  D4 . E4 G4 . . . .  C4 . E4 G4 . A4 G4 E4  D4 . . . . . . .
               E4 . G4 A4 . . C5 B4  A4 . G4 E4 . . . .  D4 . E4 C4 . . A3 .  C4 . . . . . . .`),
    bass: seq(`A2 . . . E3 . . .  G2 . . . D3 . . .  F2 . . . C3 . . .  G2 . . . D3 . . .
               A2 . . . E3 . . .  F2 . . . C3 . . .  G2 . . . D3 . . .  A2 . . . E3 . . .`),
    leadType: 'triangle', bassType: 'triangle',
  },
  batalha: {
    bpm: 152, steps: 4,
    lead: seq(`A4 . C5 . E5 . D5 C5  B4 . G4 . A4 . . .  A4 . C5 . E5 . G5 F5  E5 . D5 . E5 . . .
               F5 . E5 . D5 . C5 B4  C5 . A4 . B4 . G4 .  A4 . B4 C5 D5 . E5 .  A4 . . . E4 . . .`),
    bass: seq(`A2 A2 A3 A2 A2 A2 A3 A2  G2 G2 G3 G2 G2 G2 G3 G2  F2 F2 F3 F2 F2 F2 F3 F2  E2 E2 E3 E2 E2 E2 E3 E2
               D2 D2 D3 D2 D2 D2 D3 D2  F2 F2 F3 F2 F2 F2 F3 F2  G2 G2 G3 G2 G2 G2 G3 G2  E2 E2 E3 E2 G2 G2 G#2 G#2`),
    leadType: 'square', bassType: 'triangle',
  },
  posto: {
    bpm: 96, steps: 8,
    lead: seq(`C5 . E5 . G5 . E5 .  F5 . A5 . G5 . . .  E5 . D5 . C5 . D5 .  E5 . . . . . . .
               C5 . E5 . G5 . C6 .  B5 . A5 . G5 . . .  F5 . E5 . D5 . E5 .  C5 . . . . . . .`),
    bass: seq(`C3 . . . G3 . . .  F3 . . . C3 . . .  A2 . . . E3 . . .  G2 . . . D3 . . .
               C3 . . . G3 . . .  E3 . . . A3 . . .  F3 . . . G3 . . .  C3 . . . G2 . . .`),
    leadType: 'sine', bassType: 'triangle',
  },
  vitoria: {
    bpm: 140, steps: 4, once: true,
    lead: seq(`C5 E5 G5 C6 . . G5 . C6 . . . . . . .`),
    bass: seq(`C3 . . . E3 . . . C3 . . . . . . .`),
    leadType: 'square', bassType: 'triangle',
  },
};

export function playMusic(name) {
  if (!ac) return;
  if (current?.name === name) return;
  stopMusic();
  const song = SONGS[name];
  if (!song) return;
  const stepDur = 60 / song.bpm / (song.steps / 4) / 2;
  const state = { name, i: 0, next: ac.currentTime + 0.1, timer: null };
  const len = Math.max(song.lead.length, song.bass.length);
  const tick = () => {
    while (state.next < ac.currentTime + 0.25) {
      const k = state.i % len;
      if (song.once && state.i >= len) { stopMusic(); return; }
      const lf = NOTE(song.lead[k]), bf = NOTE(song.bass[k]);
      const at = state.next - ac.currentTime;
      if (lf) tone({ f: lf, type: song.leadType, dur: stepDur * 1.8, vol: 0.12, at, attack: 0.01, out: musicGain });
      if (bf) tone({ f: bf, type: song.bassType, dur: stepDur * 1.6, vol: 0.16, at, attack: 0.01, out: musicGain });
      state.next += stepDur; state.i++;
    }
  };
  state.timer = setInterval(tick, 60);
  current = state;
}
export function stopMusic() {
  if (current) clearInterval(current.timer);
  current = null;
}
