/* ============================================================
   أبو القطط — core: canvas, state, input, audio, save, UI, world build
   ============================================================ */
'use strict';

const W = 1280, H = 720;
const GROUND_Y = 566;
const GRAVITY = 2900;
const JUMP_V = 940;
const RUN_SPEED = 240;
const MAX_ARMY = 24;
const ARMY_GAP = 40;
const KITTEN_HP = 10;
const POWER_CAP = 30;
const HEART_MAX = 8;

const G = {
  state: 'menu',
  level: 0,
  endless: false,
  lang: 'ar',
  sound: true,
  time: 0,
  levelTime: 0,
  camX: 0,
  shake: 0,
  flash: 0,
  slow: 0,
  world: null,
  father: null,
  army: [],
  monsters: [],
  particles: [],
  floaters: [],
  birth: null,
  checkpoint: null,
  boss: null,
  arena: false,
  gateOpen: false,
  banner: null,
  seen: {},
  hint: null,
  stats: { maxArmy: 0, kills: 0, births: 0 },
  save: { unlocked: 1, best: 0, lang: 'ar', sound: true }
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function T(key) {
  const pack = I18N[G.lang] || I18N.ar;
  return pack[key] != null ? pack[key] : (I18N.ar[key] != null ? I18N.ar[key] : key);
}

/* deterministic RNG so a level lays out the same every run */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ============================== canvas ============================== */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let viewScale = 1, viewOffX = 0, viewOffY = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const vw = window.innerWidth, vh = window.innerHeight;
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const scale = Math.min(vw / W, vh / H);
  viewScale = scale;
  viewOffX = (vw - W * scale) / 2;
  viewOffY = (vh - H * scale) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

/* ============================== save ============================== */
const SAVE_KEY = 'abuelcats.v1';

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      G.save.unlocked = clamp(parseInt(s.unlocked, 10) || 1, 1, 10);
      G.save.best = parseInt(s.best, 10) || 0;
      if (s.lang === 'ar' || s.lang === 'en') G.save.lang = s.lang;
      if (typeof s.sound === 'boolean') G.save.sound = s.sound;
    }
  } catch (e) { /* storage blocked: play with in-memory defaults */ }
  G.lang = G.save.lang;
  G.sound = G.save.sound;
}

function persist() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      unlocked: G.save.unlocked, best: G.save.best, lang: G.save.lang, sound: G.save.sound
    }));
  } catch (e) { /* ignore */ }
}

/* ============================== audio ============================== */
const Audio2 = {
  ctx: null,
  master: null,
  musicGain: null,
  started: false,
  musicTimer: null,
  step: 0,

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = G.sound ? 0.5 : 0;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      this.started = true;
    } catch (e) { this.ctx = null; }
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  setOn(on) {
    G.sound = on;
    G.save.sound = on;
    persist();
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  },

  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || !G.sound) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },

  noise(dur, vol, hp, delay) {
    if (!this.ctx || !G.sound) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 400;
    const g = this.ctx.createGain();
    g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0);
  },

  sfx(name) {
    if (!this.ctx || !G.sound) return;
    switch (name) {
      case 'jump': this.tone(320, 0.16, 'square', 0.14, 620); break;
      case 'land': this.noise(0.08, 0.1, 900); break;
      case 'slam': this.tone(150, 0.22, 'sawtooth', 0.2, 60); this.noise(0.22, 0.22, 200); break;
      case 'roar': this.tone(120, 0.35, 'sawtooth', 0.16, 90); this.tone(180, 0.3, 'square', 0.08, 120, 0.04); break;
      case 'hit': this.tone(220, 0.08, 'square', 0.1, 140); break;
      case 'kittenDie': this.tone(760, 0.1, 'sine', 0.1, 480); this.tone(980, 0.1, 'sine', 0.06, 700, 0.06); break;
      case 'monsterDie': this.tone(300, 0.18, 'triangle', 0.14, 120); this.noise(0.14, 0.1, 500); break;
      case 'hurt': this.tone(200, 0.2, 'square', 0.16, 90); break;
      case 'mate': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'sine', 0.1, null, i * 0.09)); break;
      case 'birth': [659, 784, 988, 1175, 1319].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.11, null, i * 0.06)); break;
      case 'power': this.tone(880, 0.12, 'triangle', 0.1, 1320); break;
      case 'levelDone': [523, 659, 784, 1046, 1319].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.12, null, i * 0.12)); break;
      case 'boss': this.tone(90, 0.7, 'sawtooth', 0.2, 55); this.noise(0.6, 0.14, 120); break;
      case 'ui': this.tone(520, 0.06, 'square', 0.07, 700); break;
    }
  },

  /* a soft loop that differs per zone */
  startMusic(zone) {
    if (!this.ctx) return;
    this.stopMusic();
    const scales = [
      [0, 2, 4, 7, 9, 12],   // valley: major pentatonic
      [0, 2, 3, 7, 8, 12],   // forest: minor
      [0, 1, 5, 7, 8, 11]    // mountain: phrygian
    ];
    const roots = [196, 174.6, 164.8];
    const scale = scales[zone] || scales[0];
    const root = roots[zone] || roots[0];
    this.step = 0;
    const beat = 300;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || !G.sound || G.state !== 'playing') return;
      const s = this.step++;
      const semi = scale[s % scale.length] + (s % 8 < 4 ? 0 : -12);
      const freq = root * Math.pow(2, semi / 12);
      this.tone(freq, 0.34, 'triangle', 0.09);
      if (s % 4 === 0) this.tone(root / 2, 0.4, 'sine', 0.1);
      if (s % 8 === 6) this.tone(freq * 1.5, 0.2, 'sine', 0.05);
    }, beat);
  },

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
};

/* ============================== input ============================== */
const Input = {
  jumpHeld: false,
  jumpPressed: false,
  slamPressed: false,
  roarHeld: false,
  startY: 0,
  pointerId: null,
  down: false,

  reset() {
    this.jumpHeld = false;
    this.jumpPressed = false;
    this.slamPressed = false;
    this.roarHeld = false;
    this.down = false;
    this.pointerId = null;
  }
};

function onDown(x, y, id) {
  Audio2.resume();
  Input.down = true;
  Input.pointerId = id;
  Input.startY = y;
  Input.jumpHeld = true;
  Input.jumpPressed = true;
}

function onMove(y) {
  if (!Input.down) return;
  const dy = y - Input.startY;
  if (dy > 48 && !Input.roarHeld) {
    Input.slamPressed = true;
  } else if (dy < -48) {
    Input.roarHeld = true;
    Input.jumpHeld = false;
  }
}

function onUp() {
  Input.down = false;
  Input.jumpHeld = false;
  Input.roarHeld = false;
  Input.pointerId = null;
}

canvas.addEventListener('pointerdown', e => {
  if (G.state !== 'playing') return;
  e.preventDefault();
  canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
  onDown(e.clientX, e.clientY, e.pointerId);
}, { passive: false });

canvas.addEventListener('pointermove', e => {
  if (!Input.down) return;
  onMove(e.clientY);
}, { passive: true });

canvas.addEventListener('pointerup', e => { onUp(); }, { passive: true });
canvas.addEventListener('pointercancel', () => { onUp(); }, { passive: true });

window.addEventListener('keydown', e => {
  if (e.repeat) {
    if (e.code === 'Space') e.preventDefault();
    return;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    Audio2.resume();
    if (G.state === 'playing') {
      if (e.code === 'Space') { Input.jumpPressed = true; Input.jumpHeld = true; }
      else { Input.roarHeld = true; Input.jumpHeld = false; }
    } else if (G.state === 'menu') {
      startLevel(0);
    }
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    if (G.state === 'playing') Input.slamPressed = true;
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (G.state === 'playing') pauseGame();
    else if (G.state === 'paused') resumeGame();
  }
});

window.addEventListener('keyup', e => {
  if (e.code === 'Space') Input.jumpHeld = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') Input.roarHeld = false;
});

/* ============================== UI ============================== */
const $ = id => document.getElementById(id);
const screens = {
  menu: $('screen-menu'), levels: $('screen-levels'), howto: $('screen-howto'),
  pause: $('screen-pause'), complete: $('screen-complete'), victory: $('screen-victory')
};

function showScreen(name) {
  Object.keys(screens).forEach(k => screens[k].classList.toggle('hidden', k !== name));
  $('hud').classList.toggle('hidden', name !== null);
}

function applyLang() {
  const pack = I18N[G.lang] || I18N.ar;
  document.documentElement.lang = G.lang;
  document.documentElement.dir = pack.dir;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (pack[k] != null) el.textContent = pack[k];
  });
  $('btn-lang').textContent = G.lang === 'ar' ? 'English' : 'عربي';
  $('btn-sound').textContent = (pack.sound || '') + ': ' + (G.sound ? pack.on : pack.off);
  $('btn-play').textContent = G.save.unlocked > 1 ? pack.play + ' · ' + pack.level + ' ' + G.save.unlocked : pack.play;
  buildLevelGrid();
}

function buildLevelGrid() {
  const grid = $('level-grid');
  grid.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const b = document.createElement('button');
    b.className = 'level-cell' + (i + 1 > G.save.unlocked ? ' locked' : '') + (i === 9 ? ' boss' : '');
    b.textContent = i + 1;
    b.disabled = i + 1 > G.save.unlocked;
    if (!b.disabled) b.addEventListener('click', () => { Audio2.sfx('ui'); startLevel(i); });
    grid.appendChild(b);
  }
}

$('btn-play').addEventListener('click', () => { Audio2.sfx('ui'); startLevel(clamp(G.save.unlocked - 1, 0, 9)); });
$('btn-levels').addEventListener('click', () => { Audio2.sfx('ui'); showScreen('levels'); });
$('btn-howto').addEventListener('click', () => { Audio2.sfx('ui'); showScreen('howto'); });
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { Audio2.sfx('ui'); showScreen('menu'); }));
$('btn-lang').addEventListener('click', () => {
  G.lang = G.lang === 'ar' ? 'en' : 'ar';
  G.save.lang = G.lang;
  persist();
  applyLang();
  if (G.state === 'menu') showScreen('menu');
});
$('btn-sound').addEventListener('click', () => {
  Audio2.setOn(!G.sound);
  applyLang();
  if (G.sound) Audio2.sfx('ui');
});
$('btn-pause').addEventListener('click', () => { if (G.state === 'playing') pauseGame(); });
$('btn-resume').addEventListener('click', resumeGame);
$('btn-restart').addEventListener('click', () => startLevel(G.level));
$('btn-quit').addEventListener('click', toMenu);
$('btn-next').addEventListener('click', () => {
  if (G.level >= 9) { showVictory(); }
  else startLevel(G.level + 1);
});
$('btn-again').addEventListener('click', () => startLevel(G.level));
$('btn-menu2').addEventListener('click', toMenu);
$('btn-menu3').addEventListener('click', toMenu);
$('btn-endless').addEventListener('click', () => startLevel(9, true));

function toMenu() {
  G.state = 'menu';
  Audio2.stopMusic();
  showScreen('menu');
  applyLang();
}

function pauseGame() {
  if (G.state !== 'playing') return;
  G.state = 'paused';
  showScreen('pause');
}

function resumeGame() {
  if (G.state !== 'paused') return;
  G.state = 'playing';
  showScreen(null);
  $('hud').classList.remove('hidden');
  Audio2.resume();
}

function showVictory() {
  G.state = 'victory';
  Audio2.stopMusic();
  showScreen('victory');
  $('hud').classList.add('hidden');
}

/* ============================== world build ============================== */
function buildWorld(levelIndex, endless) {
  const spec = endless
    ? { zone: 2, births: 40, types: ['thorny', 'crawler', 'flyer', 'stone', 'springer'], obstacles: 60, pits: 24, speed: 1.0, moving: true }
    : LEVEL_SPECS[Math.min(levelIndex, 9)];
  const rand = mulberry32(endless ? 4242 : 1000 + levelIndex * 77);
  const zone = spec.zone;
  const level = endless ? 11 : levelIndex;
  const runLen = endless ? 400000 : (21000 + levelIndex * 650);
  const length = endless ? 1e9 : runLen;
  const gateX = runLen;

  const world = {
    length, gateX, zone, spec, level, endless: !!endless,
    pits: [], obstacles: [], spikes: [],
    waves: [], females: [], bossArena: null,
    hpMult: 1 + 0.15 * level,
    speedMult: (1 + 0.10 * Math.min(level, 9)) * (spec.speed || 1)
  };

  const waveCount = endless ? 120 : 4 + (levelIndex >= 6 ? 1 : 0);
  const waveTypes = spec.types;
  const blocked = [];

  const firstWave = 1900;
  const waveSpan = (runLen - firstWave - 2200) / waveCount;
  for (let i = 0; i < waveCount; i++) {
    const x = firstWave + waveSpan * i + rand() * 200;
    const count = endless
      ? clamp(3 + Math.floor(i / 6) + (rand() < 0.4 ? 1 : 0), 3, 7)
      : clamp(3 + Math.floor(levelIndex * 0.5) + (rand() < 0.3 ? 1 : 0), 3, 7);
    const types = [];
    for (let k = 0; k < count; k++) types.push(waveTypes[Math.floor(rand() * waveTypes.length)]);
    world.waves.push({ x, types, spawned: false, cleared: false });
    blocked.push(x, x + 300);
  }

  // females: after the second wave, then spaced out
  const births = endless ? 60 : (spec.births || 2);
  const anchor = world.waves[1] ? world.waves[1].x + 520 : 4200;
  for (let i = 0; i < births; i++) {
    const x = anchor + i * (runLen / (births + 1)) * 0.72;
    world.females.push({ x, color: MOTHER_COLORS[i % MOTHER_COLORS.length], used: false, phase: 'wait' });
    blocked.push(x);
  }

  // obstacles (barriers to jump) and pits, away from waves/females
  const isFree = (x, pad) => !blocked.some(b => Math.abs(b - x) < pad);
  let guard = 0;
  for (let i = 0; i < spec.obstacles && guard < 800; i++) {
    let x = 0, tries = 0;
    do { x = 1500 + rand() * (runLen - 3000); tries++; } while (!isFree(x, 260) && tries < 60);
    guard++;
    if (!isFree(x, 200)) continue;
    blocked.push(x);
    world.obstacles.push({ x, w: 44, h: 46 + Math.floor(rand() * 3) * 6, moving: !!spec.moving && rand() < 0.4, baseY: 0, phase: rand() * 6.28, amp: 26 });
  }
  guard = 0;
  for (let i = 0; i < spec.pits && guard < 800; i++) {
    let x = 0, tries = 0;
    do { x = 2600 + rand() * (runLen - 4200); tries++; } while (!isFree(x, 320) && tries < 60);
    guard++;
    if (!isFree(x, 240)) continue;
    const w = 80 + rand() * 45;
    world.pits.push({ x1: x, x2: x + w });
    blocked.push(x + w / 2);
  }
  // a few spike patches
  const spikeCount = endless ? 30 : Math.min(4, 1 + Math.floor(levelIndex / 3));
  for (let i = 0; i < spikeCount; i++) {
    let x = 0, tries = 0;
    do { x = 3000 + rand() * (runLen - 4600); tries++; } while (!isFree(x, 300) && tries < 60);
    if (!isFree(x, 240)) continue;
    world.spikes.push({ x1: x, x2: x + 90 });
    blocked.push(x + 45);
  }

  if (spec.boss && !endless) {
    const arenaX = runLen - 1800;
    world.bossArena = { x1: arenaX, x2: runLen - 200 };
    world.waves = world.waves.filter(w => w.x < arenaX - 600);
    world.pits = world.pits.filter(p => p.x2 < arenaX - 300);
    world.spikes = world.spikes.filter(s => s.x2 < arenaX - 300);
    world.obstacles = world.obstacles.filter(o => o.x < arenaX - 300);
    world.females = world.females.filter(f => f.x < arenaX - 500);
  }

  world.waves.sort((a, b) => a.x - b.x);
  world.pits.sort((a, b) => a.x1 - b.x1);
  world.females.sort((a, b) => a.x - b.x);
  return world;
}

function isPit(x) {
  if (!G.world) return false;
  const pits = G.world.pits;
  for (let i = 0; i < pits.length; i++) {
    if (x > pits[i].x1 && x < pits[i].x2) return true;
  }
  return false;
}

function isSpike(x) {
  if (!G.world) return false;
  const sp = G.world.spikes;
  for (let i = 0; i < sp.length; i++) {
    if (x > sp[i].x1 && x < sp[i].x2) return true;
  }
  return false;
}
