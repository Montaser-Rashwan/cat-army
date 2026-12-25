/* جيش القطط — Cat Army
   One-canvas HTML5 runner. No libraries, no external assets.
   Author: Montaser Rashwan */
(function () {
'use strict';

// ---------------------------------------------------------------- constants
var W = 1280, H = 720, GROUND = 600;
var C = {
  runSpeed: 240, jumpV: -690, gravity: 2000, maxFall: 1700,
  fatherReach: 55, fatherCd: 0.45, fatherDmg: 12, fatherHP: 100,
  kitten: { hp: 10, dmg: 3, cd: 0.9, reach: 90, spacing: 40, max: 24 },
  growth: { capPerLevel: 30, sizeStep: 0.02, sizeCap: 0.6, dmgStep: 0.4,
            reachStep: 0.01, speedStep: 0.005, speedCap: 0.15, hpPer10: 1 },
  birth: { grow: 20, babies: 5, gap: 0.4, cooldown: 45, mate: 2.0 },
  dazed: 2.2
};

// ---------------------------------------------------------------- language
var LANG = 'ar';
var STR = {
  ar: { title: 'جيش القطط', sub: 'قط بيكبر بأولاده: كل قطة صغيرة بتموت، هو بيبقى أكبر وأقوى.',
    how: 'دوسة = نطة  ·  اسحب لتحت في الهوا = انقضاض  ·  اسحب لفوق واستمر = زئير، الجيش يلتم',
    tip: 'الأب بيجري لوحده، والجيش بيهجم لوحده. إنت اللي بتقرر امتى تفتحه وامتى تلمّه.',
    start: 'ابدأ', clear: 'المستوى خلص', born: 'قطط اتولدت', lost: 'قطط ضاعت',
    power: 'قوة الأب', secs: 'ثانية', next: 'المستوى اللي بعده', tired: 'الأب تعب',
    tiredSub: 'مش موت، هو بس محتاج نفس. هترجع من آخر نقطة عند أنثى.', retry: 'كمّل من النقطة',
    paused: 'وقفة', resume: 'كمّل', best: 'أفضل نتيجة', rotate: 'لف الموبايل', rotateSub: 'Rotate your phone',
    lvl: 'المستوى', army: 'الجيش', roar: 'زئير', rallyOn: 'الجيش ملموم', rallyOff: 'الجيش بيهجم',
    hearts: 'قلوب', gate: 'البوابة', lastLevel: 'دي آخر مرحلة في النسخة الأولى' },
  en: { title: 'Cat Army', sub: 'A father cat who grows from his own kids: every kitten that falls makes him bigger and stronger.',
    how: 'Tap = jump  ·  swipe down in the air = dive slam  ·  swipe up and hold = roar, the army gathers',
    tip: 'He runs on his own and the army fights on its own. You decide when to send them in and when to pull them back.',
    start: 'Start', clear: 'Level clear', born: 'kittens born', lost: 'kittens lost',
    power: 'father power', secs: 'seconds', next: 'Next level', tired: 'The father is worn out',
    tiredSub: 'Not dead, just out of breath. You restart from the last checkpoint by a female.',
    retry: 'Continue from checkpoint', paused: 'Paused', resume: 'Resume', best: 'Best run',
    rotate: 'Rotate your phone', rotateSub: '', lvl: 'Level', army: 'Army', roar: 'Roar',
    rallyOn: 'Army held back', rallyOff: 'Army attacking', hearts: 'hearts', gate: 'Gate',
    lastLevel: 'This is the last level of this first build' }
};
function T(k) { return (STR[LANG] && STR[LANG][k]) || STR.ar[k] || k; }

// ---------------------------------------------------------------- save
var SAVE_KEY = 'catArmySave1';
var save = { level: 1, best: 0, muted: false, lang: null, power: 0, army: null };
function loadSave() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (raw) { var o = JSON.parse(raw); for (var k in save) if (k in o) save[k] = o[k]; }
  } catch (e) {}
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

// ---------------------------------------------------------------- canvas
var cv = document.getElementById('game');
var ctx = cv.getContext('2d');
var stage = document.getElementById('stage');
function fit() {
  var vw = window.innerWidth, vh = window.innerHeight;
  var s = Math.min(vw / W, vh / H);
  stage.style.width = W + 'px';
  stage.style.height = H + 'px';
  stage.style.transform = 'scale(' + s + ')';
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });

// ---------------------------------------------------------------- audio
var actx = null, muted = false;
function audioOn() {
  if (muted) return;
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume();
}
function beep(freq, dur, type, vol, slideTo) {
  if (muted) return; audioOn();
  if (!actx) return;
  var o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, actx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), actx.currentTime + dur);
  g.gain.setValueAtTime(vol == null ? 0.06 : vol, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0008, actx.currentTime + dur);
  o.connect(g); g.connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur + 0.02);
}
var SFX = {
  jump: function () { beep(520, 0.12, 'square', 0.05, 760); },
  dive: function () { beep(320, 0.18, 'sawtooth', 0.06, 90); },
  hit: function () { beep(180, 0.1, 'square', 0.05, 120); },
  poof: function () { beep(680, 0.16, 'triangle', 0.05, 240); },
  pop: function () { beep(900, 0.08, 'sine', 0.07, 1300); },
  birth: function () { beep(700, 0.1, 'sine', 0.06, 1000); },
  roar: function () { beep(140, 0.35, 'sawtooth', 0.07, 90); },
  hurt: function () { beep(220, 0.22, 'square', 0.07, 110); },
  clear: function () { beep(660, 0.12, 'sine', 0.07, 880); setTimeout(function () { beep(880, 0.18, 'sine', 0.07, 1180); }, 130); },
  power: function () { beep(1000, 0.12, 'sine', 0.05, 1500); },
  chomp: function () { beep(240, 0.07, 'square', 0.07, 90); setTimeout(function () { beep(180, 0.06, 'square', 0.05, 70); }, 70); }
};

// ---------------------------------------------------------------- input
var input = { down: false, jumpHeld: false, holdT: 0, startY: 0, startX: 0, swipe: 0, rally: false, tapped: false };
function bindInput() {
  var el = stage;
  function pos(e) {
    var t = e.touches ? e.touches[0] : e;
    return { x: t.clientX, y: t.clientY };
  }
  function down(e) {
    if (e.target && e.target.tagName === 'BUTTON') return;
    var p = pos(e);
    input.down = true; input.startX = p.x; input.startY = p.y; input.swipe = 0; input.holdT = 0;
    input.jumpHeld = true; input.rally = false;
    onTap();
    if (e.cancelable) e.preventDefault();
  }
  function move(e) {
    if (!input.down) return;
    var p = pos(e), dy = p.y - input.startY, dx = p.x - input.startX;
    if (Math.abs(dy) > Math.abs(dx)) {
      if (dy > 55 && input.swipe !== 1) { input.swipe = 1; onDive(); }
      else if (dy < -55 && input.swipe !== 2) { input.swipe = 2; setRally(true); }
    }
    if (e.cancelable) e.preventDefault();
  }
  function up(e) {
    if (!input.down) return;
    input.down = false; input.jumpHeld = false;
    if (input.swipe === 2) setRally(false);
    input.swipe = 0;
    if (e.cancelable) e.preventDefault();
  }
  el.addEventListener('pointerdown', down, { passive: false });
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', up, { passive: false });
  window.addEventListener('pointercancel', up, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' && e.shiftKey) { input.jumpHeld = true; onTap(); e.preventDefault(); }
    else if (e.code === 'Space') { input.jumpHeld = true; onTap(); e.preventDefault(); }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { onDive(); e.preventDefault(); }
    else if (e.code === 'KeyW' || e.code === 'ArrowUp') { setRally(true); e.preventDefault(); }
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'Space') input.jumpHeld = false;
    if (e.code === 'KeyW' || e.code === 'ArrowUp') setRally(false);
  });
}

// ---------------------------------------------------------------- helpers
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

// ---------------------------------------------------------------- levels
var LEVELS = [
  { region: 'valley', len: 17500, types: ['spiker'], waveGap: 3000, waveN: [2, 3], females: [5000, 12000] },
  { region: 'valley', len: 19500, types: ['spiker', 'crawler'], waveGap: 2850, waveN: [2, 4], females: [4600, 11600] },
  { region: 'valley', len: 21500, types: ['crawler', 'hawk', 'spiker'], waveGap: 2650, waveN: [3, 4], females: [4200, 11000, 16800] }
];
var PALETTE = {
  valley: { sky1: '#8ed1e8', sky2: '#cdeaf3', hill1: '#7fb98f', hill2: '#5f9e74', ground: '#c2a878',
            ground2: '#a98d5f', tree: '#3f7d58', accent: '#ffe6a7' }
};

// ---------------------------------------------------------------- state
var G = null;
function newState(level, carryPower, carry) {
  var def = LEVELS[clamp(level - 1, 0, LEVELS.length - 1)];
  var waves = [], d;
  for (d = 2400; d < def.len - 1400; d += def.waveGap) {
    waves.push({ at: d, types: def.types.slice(), n: Math.round(rand(def.waveN[0], def.waveN[1])), done: false });
  }
  var females = def.females.map(function (x) { return { at: x, spawned: false }; });
  var spikes = [];
  for (d = 1400; d < def.len - 900; d += rand(620, 1150)) spikes.push({ wx: d, w: rand(52, 92) });
  var mice = [];
  for (d = 900; d < def.len - 500; d += rand(760, 1250)) mice.push({ wx: d, eaten: false, t: rand(0, 6) });
  var power = Math.round((carryPower || 0) * 0.5);
  var hearts = 5 + Math.floor(power / 10);
  var st = {
    mode: 'play', level: level, def: def, pal: PALETTE[def.region],
    time: 0, dist: 0, cam: -360, speed: C.runSpeed,
    father: { wx: 0, y: GROUND, vy: 0, onGround: true, hp: hearts * 20, maxHp: hearts * 20,
              power: power, atkCd: 0, invuln: 0, dive: false, anim: 0, hitFlash: 0, dazed: 0 },
    kittens: [], monsters: [], females: [], particles: [], spikes: spikes, mice: mice, pops: [],
    waves: waves, femaleEvents: females, armyMode: 'free',
    stats: { born: 0, lost: 0, mice: 0 }, shake: 0, flash: 0, growPulse: 0,
    checkpoint: { dist: 0, power: power, kittens: 0 },
    gateX: def.len, gateShown: false, clearT: 0, birthCount: 0, femaleCd: 0,
    mateT: 0, mateWith: null, levelStartPower: power, carryOut: null
  };
  if (carry && carry.kittens && carry.kittens.length) {
    for (var ci = 0; ci < carry.kittens.length; ci++) {
      var ck = makeKitten(-40 * (ci + 1), carry.kittens[ci], ci);
      ck.grace = 1.5;
      st.kittens.push(ck);
    }
  }
  if (carry && carry.mother) {
    var cf = makeFemale(0);
    cf.color = carry.mother.color;
    cf.state = 'following';
    cf.belly = carry.mother.belly || 0;
    cf.growT = cf.belly * C.birth.grow;
    st.females.push(cf);
  }
  return st;
}

function maxKittens(level) { return C.kitten.max + (level - 1) * 12; }
function fatherScale(f) { return 1 + Math.min(C.growth.sizeCap, f.power * C.growth.sizeStep); }
function fatherDamage(f) { return C.fatherDmg + f.power * C.growth.dmgStep; }
function fatherReach(f) { return C.fatherReach * (1 + f.power * C.growth.reachStep); }
function fatherSpeed(f) { return C.runSpeed * (1 + Math.min(C.growth.speedCap, f.power * C.growth.speedStep)); }
function heartsOf(f) { return Math.max(1, Math.ceil(f.hp / 20)); }
function maxHeartsOf(f) { return Math.round(f.maxHp / 20); }

// ---------------------------------------------------------------- entity factories
var KITTEN_COLORS = ['#ffffff', '#b8b8c8', '#3b3b46', '#f6d7a7', '#d9a066', '#8ecae6', '#f4a6b8',
                     '#c1e1c1', '#e8c1f0', '#ffd166', '#a7c7e7', '#f2b8a2'];
function makeKitten(wx, color, idx) {
  return { wx: wx, y: GROUND, vy: 0, hp: C.kitten.hp, cd: rand(0, 0.5), color: color,
           lunge: 0, lungeVx: 0, wob: rand(0, 6.28), idx: idx, alive: true, hop: 0, grace: 0 };
}
function makeMonster(type, wx) {
  var m = { type: type, wx: wx, y: GROUND, vy: 0, t: 0, cd: rand(0.4, 1.2), hurt: 0, alive: true,
            spikes: false, carrying: null, state: 'walk', vx: 0, phase: 0 };
  if (type === 'spiker') { m.hp = m.maxHp = 20; m.speed = 90; m.dmg = 8; m.r = 34; }
  if (type === 'crawler') { m.hp = m.maxHp = 15; m.speed = 150; m.dmg = 8; m.r = 26; }
  if (type === 'mini') { m.hp = m.maxHp = 6; m.speed = 190; m.dmg = 6; m.r = 18; }
  if (type === 'hawk') { m.hp = m.maxHp = 12; m.speed = 120; m.dmg = 0; m.r = 24; m.flyY = GROUND - 150; m.y = m.flyY; m.state = 'soar'; }
  return m;
}
function makeFemale(wx) {
  return { wx: wx, y: GROUND, state: 'waiting', belly: 0, growT: 0, babies: 0, babyT: 0,
           color: pick(KITTEN_COLORS), wob: rand(0, 6.28), leaveT: 0, contraction: 0 };
}

// ---------------------------------------------------------------- particles
function puff(wx, y, color, n, spd) {
  for (var i = 0; i < n; i++) {
    G.particles.push({ wx: wx + rand(-10, 10), y: y - rand(0, 20), vx: rand(-1, 1) * (spd || 90),
      vy: rand(-220, -60), life: rand(0.5, 1.0), max: 1, r: rand(3, 8), color: color, kind: 'fur' });
  }
}
function star(wx, y, color, n) {
  for (var i = 0; i < n; i++) {
    G.particles.push({ wx: wx + rand(-14, 14), y: y - rand(0, 30), vx: rand(-60, 60), vy: rand(-200, -80),
      life: rand(0.5, 0.9), max: 0.9, r: rand(5, 10), color: color || '#ffd166', kind: 'star' });
  }
}
function heartBurst(wx, y, n) {
  for (var i = 0; i < n; i++) {
    G.particles.push({ wx: wx + rand(-20, 20), y: y - rand(0, 40), vx: rand(-50, 50), vy: rand(-140, -60),
      life: rand(0.8, 1.4), max: 1.4, r: rand(6, 12), color: '#ff7aa2', kind: 'heart' });
  }
}
function popText(wx, y, txt, color) {
  G.pops.push({ wx: wx, y: y, txt: txt, life: 1.1, color: color || '#fff' });
}

// ---------------------------------------------------------------- actions
function onTap() {
  if (!G || G.mode !== 'play') return;
  var f = G.father;
  if (f.dazed > 0) return;
  if (f.onGround) { f.vy = C.jumpV; f.onGround = false; f.dive = false; SFX.jump(); }
}
function onDive() {
  if (!G || G.mode !== 'play') return;
  var f = G.father;
  if (!f.onGround && !f.dive) { f.dive = true; f.vy = Math.max(f.vy, 1250); SFX.dive(); }
}
function setRally(on) {
  if (!G || G.mode !== 'play') return;
  if (G.armyMode === (on ? 'rally' : 'free')) return;
  G.armyMode = on ? 'rally' : 'free';
  if (on) SFX.roar();
  popText(G.father.wx, GROUND - 200, on ? T('rallyOn') : T('rallyOff'), on ? '#9fe6ff' : '#ffd166');
}

// ---------------------------------------------------------------- power
function gainPower(n) {
  var f = G.father, before = f.power;
  f.power = Math.min(C.growth.capPerLevel, f.power + n);
  if (f.power === before) return;
  var newMax = (5 + Math.floor(f.power / 10)) * 20;
  if (newMax > f.maxHp) { f.hp += (newMax - f.maxHp); f.maxHp = newMax; }
  G.flash = Math.min(0.5, G.flash + 0.18);
  G.growPulse = 0.35;
  star(f.wx, GROUND - 70, '#ffd166', 4);
}
function killKitten(k, reason) {
  if (!k.alive) return;
  k.alive = false;
  var i = G.kittens.indexOf(k); if (i >= 0) G.kittens.splice(i, 1);
  puff(k.wx, GROUND, k.color, 9);
  SFX.poof();
  G.stats.lost++;
  gainPower(1);
}
function killMonster(m, slam) {
  if (!m.alive) return;
  m.alive = false;
  var i = G.monsters.indexOf(m); if (i >= 0) G.monsters.splice(i, 1);
  puff(m.wx, m.y, m.type === 'hawk' ? '#c98b5a' : '#9b7bd4', 8);
  SFX.poof();
  if (m.type === 'crawler' && !slam) {
    for (var k = 0; k < 2; k++) {
      var mini = makeMonster('mini', m.wx + (k ? 22 : -22));
      mini.y = GROUND; G.monsters.push(mini);
    }
  }
  if (m.carrying) { m.carrying = null; }
}

// ---------------------------------------------------------------- update
function update(dt) {
  if (!G) return;
  if (G.mode === 'play') {
    G.time += dt;
    if (G.mateT > 0) {
      G.mateT -= dt;
      if (G.mateT <= 0 && G.mateWith) { G.mateWith.state = 'following'; G.mateWith = null; }
    } else {
      G.speed = fatherSpeed(G.father);
      G.dist += G.speed * dt;
    }
    G.cam = G.dist - 360;
    G.father.wx = G.dist;
    updateFather(dt);
    updateKittens(dt);
    updateMonsters(dt);
    updateFemales(dt);
    updateSpawns();
    updateMice(dt);
    if (G.dist >= G.gateX) levelClear();
  }
  updateParticles(dt);
  G.shake = Math.max(0, G.shake - dt * 2.2);
  G.flash = Math.max(0, G.flash - dt * 2);
  G.growPulse = Math.max(0, G.growPulse - dt * 2);
}

function updateSpawns() {
  for (var i = 0; i < G.waves.length; i++) {
    var w = G.waves[i];
    if (!w.done && G.dist >= w.at) {
      w.done = true;
      for (var k = 0; k < w.n; k++) {
        var type = w.types[k % w.types.length];
        var m = makeMonster(type, G.dist + 1150 + k * 150 + rand(-40, 40));
        if (type === 'hawk') m.y = m.flyY;
        G.monsters.push(m);
      }
    }
  }
  for (var j = 0; j < G.femaleEvents.length; j++) {
    var e = G.femaleEvents[j];
    if (!e.spawned && G.dist >= e.at && G.femaleCd <= 0) {
      e.spawned = true;
      G.females.push(makeFemale(G.dist + 900));
    }
  }
  G.femaleCd = Math.max(0, G.femaleCd - 0.016);
}

function updateMice(dt) {
  var f = G.father;
  for (var i = 0; i < G.mice.length; i++) {
    var m = G.mice[i];
    m.t += dt;
    if (m.eaten) continue;
    if (Math.abs(m.wx - f.wx) < 42 && f.y > GROUND - 110) {
      m.eaten = true;
      G.stats.mice++;
      f.hp = Math.min(f.maxHp, f.hp + 10);
      f.chew = 0.55;
      SFX.chomp();
      puff(m.wx, GROUND - 10, '#9a9aa5', 4, 60);
      popText(m.wx, GROUND - 110, LANG === 'ar' ? '+فأر' : '+mouse', '#ffd166');
    }
  }
}

function updateFather(dt) {
  var f = G.father;
  f.anim += dt;
  f.atkCd = Math.max(0, f.atkCd - dt);
  f.invuln = Math.max(0, f.invuln - dt);
  f.hitFlash = Math.max(0, f.hitFlash - dt * 3);
  f.chew = Math.max(0, (f.chew || 0) - dt);
  if (f.dazed > 0) {
    f.dazed -= dt;
    if (f.dazed <= 0) f.dazed = 0;
  }
  var g = C.gravity;
  if (input.down && f.vy < 0 && !input.rally && input.swipe !== 1) g *= 0.55;
  if (f.dive) g *= 1.5;
  f.vy = Math.min(C.maxFall, f.vy + g * dt);
  f.y += f.vy * dt;
  if (f.y >= GROUND) {
    var wasAir = !f.onGround;
    f.y = GROUND; f.vy = 0; f.onGround = true;
    if (f.dive) { slam(); f.dive = false; }
    else if (wasAir) puff(f.wx, GROUND, '#e9e2d0', 3, 40);
  }
  // ground spikes
  if (f.onGround) {
    for (var si = 0; si < G.spikes.length; si++) {
      var sp = G.spikes[si];
      if (Math.abs(sp.wx - f.wx) < sp.w / 2 + 20) { damageFather(6); break; }
    }
  }
  // claws
  if (f.atkCd <= 0 && f.dazed <= 0) {
    var best = null, bestD = 1e9;
    for (var i = 0; i < G.monsters.length; i++) {
      var m = G.monsters[i];
      var dx = m.wx - f.wx, dy = (m.y - 30) - (f.y - 40);
      if (Math.abs(dx) < fatherReach(f) + m.r && Math.abs(dy) < 90) {
        var d = Math.abs(dx);
        if (d < bestD) { bestD = d; best = m; }
      }
    }
    if (best) {
      f.atkCd = C.fatherCd;
      if (best.type === 'spiker' && best.spikes && f.wx < best.wx) {
        damageFather(6);
        popText(f.wx, GROUND - 130, '!', '#ff6b6b');
      } else {
        best.hp -= fatherDamage(f); best.hurt = 0.2; SFX.hit();
        star(best.wx, best.y - 20, '#fff', 2);
        if (best.hp <= 0) killMonster(best, false);
      }
    }
  }
  // enemy contact
  for (var j = 0; j < G.monsters.length; j++) {
    var mm = G.monsters[j];
    var shielded = false;
    for (var s3 = 0; s3 < G.kittens.length; s3++) {
      if (Math.abs(G.kittens[s3].wx - mm.wx) < mm.r + 40) { shielded = true; break; }
    }
    if (!shielded && Math.abs(mm.wx - f.wx) < mm.r + 26 && Math.abs((mm.y - 25) - (f.y - 35)) < 70) {
      if (mm.cd <= 0 && f.invuln <= 0) {
        damageFather(mm.dmg);
        mm.cd = 1.6;
      }
    }
  }
}

function damageFather(dmg) {
  var f = G.father;
  if (f.invuln > 0 || f.dazed > 0) return;
  f.hp -= dmg;
  f.invuln = 1.0;
  f.hitFlash = 1;
  G.shake = 0.5;
  SFX.hurt();
  if (f.hp <= 0) {
    f.hp = 0;
    f.dazed = C.dazed;
    G.mode = 'over';
    showOver();
  }
}

function slam() {
  var f = G.father;
  var r = 120 * fatherScale(f);
  SFX.dive();
  G.shake = 0.7;
  puff(f.wx, GROUND, '#e9e2d0', 12, 160);
  for (var i = G.monsters.length - 1; i >= 0; i--) {
    var m = G.monsters[i];
    if (m.type === 'hawk') continue;
    if (Math.abs(m.wx - f.wx) < r) {
      m.hp -= fatherDamage(f) * 2; m.hurt = 0.25; m.stun = 1.0;
      if (m.hp <= 0) killMonster(m, true);
    }
  }
}

function updateKittens(dt) {
  var f = G.father, list = G.kittens;
  for (var i = 0; i < list.length; i++) {
    var k = list[i];
    k.wob += dt * 6;
    k.cd = Math.max(0, k.cd - dt);
    if (k.grace > 0) k.grace -= dt;
    var target = f.wx - C.kitten.spacing * (i + 1) * 0.9;
    if (G.armyMode === 'rally') target = f.wx - 40 - (i % 4) * 26 - Math.floor(i / 4) * 18;
    if (k.lunge > 0) {
      k.lunge -= dt;
      k.wx += k.lungeVx * dt;
      k.y = GROUND - Math.sin((1 - k.lunge / 0.25) * Math.PI) * 26;
      if (k.lunge <= 0) k.y = GROUND;
    } else {
      k.y = GROUND;
      var dx = target - k.wx;
      k.wx += clamp(dx, -1, 1) * Math.min(Math.abs(dx), (260 + Math.abs(dx) * 4) * dt);
      if (Math.abs(dx) < 3) k.wx = target;
      // attack
      if (G.armyMode === 'free' && k.cd <= 0) {
        var best = null, bd = 1e9;
        for (var j = 0; j < G.monsters.length; j++) {
          var m = G.monsters[j];
          if (m.type === 'hawk') continue;
          var d = Math.abs(m.wx - k.wx);
          if (d < C.kitten.reach && d < bd) { bd = d; best = m; }
        }
        if (best) {
          k.cd = C.kitten.cd;
          k.lunge = 0.25;
          k.lungeVx = (best.wx - k.wx) * 6;
          best.hp -= C.kitten.dmg; best.hurt = 0.18;
          if (best.hp <= 0) killMonster(best, false);
          SFX.hit();
        }
      }
    }
    // spikes: kittens hop over them
    var hopNow = false;
    for (var sp2 = 0; sp2 < G.spikes.length; sp2++) {
      var s2 = G.spikes[sp2];
      if (Math.abs(s2.wx - k.wx) < s2.w / 2 + 48) hopNow = true;
    }
    if (hopNow && k.hop <= 0) k.hop = 0.42;
    if (k.hop > 0) {
      k.hop -= dt;
      k.y = GROUND - Math.sin(clamp(1 - k.hop / 0.42, 0, 1) * Math.PI) * 34;
    }
    // enemies kill kittens
    for (var q = 0; q < G.monsters.length; q++) {
      var mm = G.monsters[q];
      if (Math.abs(mm.wx - k.wx) < mm.r + 14 && mm.cd <= 0 && mm.type !== 'hawk' && k.grace <= 0) {
        mm.cd = 2.0;
        killKitten(k, 'hit');
        break;
      }
    }
  }
}

function updateMonsters(dt) {
  var f = G.father;
  for (var i = G.monsters.length - 1; i >= 0; i--) {
    var m = G.monsters[i];
    m.t += dt;
    m.cd = Math.max(0, m.cd - dt);
    m.hurt = Math.max(0, m.hurt - dt * 4);
    if (m.stun > 0) { m.stun -= dt; continue; }
    if (m.type === 'hawk') {
      if (m.state === 'soar') {
        m.y = m.flyY + Math.sin(m.t * 2.2) * 18;
        m.wx -= m.speed * dt * 0.55;
        if (m.cd <= 0 && G.kittens.length > 0) { m.state = 'dive'; m.cd = 4; m.target = pick(G.kittens); }
      } else if (m.state === 'dive') {
        m.wx += clamp(m.target.wx - m.wx, -260 * dt, 260 * dt);
        m.y += (GROUND - 60 - m.y) * dt * 3;
        if (Math.abs(m.wx - m.target.wx) < 20 && m.target.alive) {
          killKitten(m.target, 'hawk');
          m.state = 'escape';
        }
        if (m.t > 12) m.state = 'soar';
      } else if (m.state === 'escape') {
        m.y -= 260 * dt;
        m.wx += 60 * dt;
        if (m.y < -80) { m.alive = false; G.monsters.splice(i, 1); }
      }
      continue;
    }
    if (m.type === 'spiker') {
      var near = Math.abs(f.wx - m.wx) < 150;
      m.spikes = near;
      if (!near) m.wx -= m.speed * dt;
    } else {
      m.wx -= m.speed * dt;
    }
    if (m.wx < G.dist - 700) { m.alive = false; G.monsters.splice(i, 1); }
  }
}

function updateFemales(dt) {
  var f = G.father;
  for (var i = G.females.length - 1; i >= 0; i--) {
    var fe = G.females[i];
    fe.wob += dt * 5;
    if (fe.state === 'waiting') {
      fe.wx = fe.wx;
      if (G.mateT <= 0 && Math.abs(fe.wx - f.wx) < 70) {
        G.mateT = C.birth.mate;
        G.mateWith = fe;
        fe.state = 'mating';
        heartBurst(fe.wx, GROUND - 120, 10);
        SFX.birth();
        G.checkpoint = { dist: fe.wx, power: f.power, kittens: G.kittens.length, colors: G.kittens.map(function (k) { return k.color; }) };
      }
    } else if (fe.state === 'mating') {
      // waits for mateT
    } else if (fe.state === 'following') {
      var target = f.wx - 145;
      fe.wx += clamp(target - fe.wx, -1, 1) * Math.min(Math.abs(target - fe.wx), 420 * dt);
      fe.growT += dt;
      fe.belly = Math.min(1, fe.growT / C.birth.grow);
      if (fe.growT >= C.birth.grow && fe.state === 'following') {
        fe.state = 'birthing'; fe.babyT = 0; fe.babies = 0; fe.contraction = 0;
        var pool = KITTEN_COLORS.filter(function (c) { return c !== fe.color && c !== '#e8933c'; });
        fe.babyColors = [];
        for (var bi = 0; bi < C.birth.babies; bi++) {
          var pickI = Math.floor(Math.random() * pool.length);
          fe.babyColors.push(pool.splice(pickI, 1)[0]);
        }
        G.shake = 0.4;
      }
    } else if (fe.state === 'birthing') {
      fe.babyT -= dt;
      fe.contraction = Math.max(0, fe.contraction - dt);
      if (fe.babyT <= 0) {
        if (fe.babies < C.birth.babies) {
          fe.babies++;
          fe.babyT = C.birth.gap;
          fe.contraction = 0.18;
          G.shake = 0.25;
          addKitten(fe.babyColors && fe.babyColors[fe.babies - 1] ? fe.babyColors[fe.babies - 1] : fe.color);
          heartBurst(fe.wx, GROUND - 60, 3);
          SFX.pop();
        } else {
          fe.state = 'leaving'; fe.leaveT = 2.6;
          G.father.hp = Math.min(G.father.maxHp, G.father.hp + 20);
          popText(G.father.wx, GROUND - 170, '+', '#8ce99a');
          G.femaleCd = C.birth.cooldown;
        }
      }
    } else if (fe.state === 'leaving') {
      fe.leaveT -= dt;
      fe.wx += 120 * dt;
      if (fe.leaveT <= 0) { G.females.splice(i, 1); }
    }
  }
}

function addKitten(color) {
  if (G.kittens.length >= maxKittens(G.level)) { gainPower(1); return; }
  var k = makeKitten(G.father.wx - 60, color, G.kittens.length);
  k.grace = 2.5;
  G.kittens.push(k);
  G.stats.born++;
}

function updateParticles(dt) {
  if (!G) return;
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var p = G.particles[i];
    p.life -= dt;
    p.wx += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    if (p.life <= 0) G.particles.splice(i, 1);
  }
  for (var j = G.pops.length - 1; j >= 0; j--) {
    var q = G.pops[j];
    q.life -= dt; q.y -= 26 * dt;
    if (q.life <= 0) G.pops.splice(j, 1);
  }
}

function levelClear() {
  if (G.mode !== 'play') return;
  if (G.father.hp <= 0 || G.father.dazed > 0) return;
  G.father.dazed = 0;
  G.father.hitFlash = 0;
  G.mode = 'clear';
  SFX.clear();
  var mom = null;
  for (var i = 0; i < G.females.length; i++) {
    var f = G.females[i];
    if (f.state === 'following' || f.state === 'birthing') { mom = { color: f.color, belly: f.belly }; break; }
  }
  G.carryOut = { kittens: G.kittens.map(function (k) { return k.color; }), mother: mom };
  save.best = Math.max(save.best, G.level);
  save.level = Math.min(LEVELS.length, G.level + 1);
  save.power = G.father.power;
  save.army = G.carryOut;
  writeSave();
  showClear();
}

// ---------------------------------------------------------------- drawing helpers
function sx(wx) { return wx - G.cam; }
function outline(w) { ctx.lineWidth = w; ctx.strokeStyle = '#2b2118'; ctx.stroke(); }

function drawCat(x, feetY, s, color, o) {
  o = o || {};
  var t = o.phase || 0, air = o.air || false, dive = o.dive || false;
  ctx.save();
  ctx.translate(x, feetY);
  if (dive) ctx.rotate(0.35);
  var lw = Math.max(2, 4 * s);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 46 * s, 9 * s, 0, 0, 6.283); ctx.fill();
  // tail
  ctx.beginPath();
  ctx.moveTo(-34 * s, -52 * s);
  ctx.quadraticCurveTo(-70 * s, -70 * s, -58 * s, -104 * s + Math.sin(t * 3) * 6 * s);
  ctx.lineWidth = 12 * s; ctx.strokeStyle = '#2b2118'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.lineWidth = 7 * s; ctx.strokeStyle = color; ctx.stroke();
  // back legs
  var swing = air ? 0.5 : Math.sin(t * 10) * 0.6;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(-22 * s + swing * 8 * s, -14 * s, 9 * s, 16 * s, 0, 0, 6.283);
  ctx.fill(); outline(lw);
  ctx.beginPath(); ctx.ellipse(20 * s - swing * 8 * s, -14 * s, 9 * s, 16 * s, 0, 0, 6.283);
  ctx.fill(); outline(lw);
  // body
  ctx.beginPath(); ctx.ellipse(0, -48 * s, 44 * s, 32 * s, 0, 0, 6.283);
  ctx.fillStyle = color; ctx.fill(); outline(lw);
  // belly (pregnancy)
  if (o.belly) {
    var br = 10 * s + o.belly * 22 * s;
    ctx.beginPath(); ctx.ellipse(8 * s, -34 * s, br * 0.85, br, 0, 0, 6.283);
    ctx.fillStyle = o.bellyColor || '#ffe0e8'; ctx.fill(); outline(lw * 0.7);
  }
  // stripes
  if (o.stripes) {
    ctx.strokeStyle = 'rgba(60,40,25,.45)'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-16 * s + i * 15 * s, -70 * s);
      ctx.lineTo(-12 * s + i * 15 * s, -52 * s);
      ctx.stroke();
    }
  }
  // front legs
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(30 * s - swing * 10 * s, -16 * s, 8 * s, 15 * s, 0, 0, 6.283);
  ctx.fill(); outline(lw);
  // head
  var hx = 22 * s, hy = -84 * s, hr = 27 * s;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 6.283);
  ctx.fillStyle = color; ctx.fill(); outline(lw);
  // ears
  ctx.beginPath();
  ctx.moveTo(hx - 20 * s, hy - 18 * s); ctx.lineTo(hx - 26 * s, hy - 46 * s); ctx.lineTo(hx - 2 * s, hy - 30 * s);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); outline(lw);
  ctx.beginPath();
  ctx.moveTo(hx + 8 * s, hy - 30 * s); ctx.lineTo(hx + 24 * s, hy - 44 * s); ctx.lineTo(hx + 24 * s, hy - 14 * s);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); outline(lw);
  // face
  ctx.fillStyle = '#2b2118';
  if (o.dazed) {
    ctx.lineWidth = 3 * s; ctx.strokeStyle = '#2b2118';
    for (var e = 0; e < 2; e++) {
      var ex = hx + (e ? 12 : -4) * s;
      ctx.beginPath(); ctx.moveTo(ex - 4 * s, hy - 6 * s); ctx.lineTo(ex + 4 * s, hy + 2 * s);
      ctx.moveTo(ex + 4 * s, hy - 6 * s); ctx.lineTo(ex - 4 * s, hy + 2 * s); ctx.stroke();
    }
  } else {
    ctx.beginPath(); ctx.arc(hx - 2 * s, hy - 4 * s, 3.4 * s, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 13 * s, hy - 4 * s, 3.4 * s, 0, 6.283); ctx.fill();
  }
  if (o.chew > 0) {
    ctx.beginPath(); ctx.ellipse(hx + 9 * s, hy + 11 * s, 7 * s, 5 * s, 0, 0, 6.283);
    ctx.fillStyle = '#8a3b4d'; ctx.fill(); outline(lw * 0.6);
  } else {
    ctx.beginPath(); ctx.moveTo(hx + 6 * s, hy + 8 * s);
    ctx.lineTo(hx + 12 * s, hy + 8 * s); ctx.lineTo(hx + 9 * s, hy + 12 * s); ctx.closePath();
    ctx.fillStyle = '#e8798f'; ctx.fill();
  }
  // whiskers
  ctx.strokeStyle = 'rgba(43,33,24,.5)'; ctx.lineWidth = 1.6 * s;
  for (var w = -1; w <= 1; w++) {
    ctx.beginPath(); ctx.moveTo(hx + 10 * s, hy + 10 * s + w * 4 * s);
    ctx.lineTo(hx + 30 * s, hy + 8 * s + w * 9 * s); ctx.stroke();
  }
  ctx.restore();
}

function drawSpiker(m, x, y) {
  var s = 1;
  ctx.save(); ctx.translate(x, y);
  if (m.spikes) {
    ctx.fillStyle = '#6b4fa0';
    for (var a = 0; a < 10; a++) {
      var ang = (a / 10) * 6.283;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 26, -30 + Math.sin(ang) * 26);
      ctx.lineTo(Math.cos(ang) * 46, -30 + Math.sin(ang) * 46);
      ctx.lineTo(Math.cos(ang + 0.3) * 26, -30 + Math.sin(ang + 0.3) * 26);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.beginPath(); ctx.ellipse(0, -30, 30, 30, 0, 0, 6.283);
  ctx.fillStyle = m.hurt > 0 ? '#ffd9e0' : '#8f6fd0'; ctx.fill(); outline(4);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(-9, -36, 4, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -36, 4, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -20, 8, 5, 0, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawCrawler(m, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#2b2118';
  for (var i = -1; i <= 1; i += 2) {
    for (var j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.ellipse(i * 16, -12 + j * 7, 5, 9, 0, 0, 6.283); ctx.fill();
    }
  }
  ctx.beginPath(); ctx.ellipse(0, -22, 28, 22, 0, 0, 6.283);
  ctx.fillStyle = m.hurt > 0 ? '#d8fff2' : '#4fb3a5'; ctx.fill(); outline(4);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(-8, -26, 4, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -26, 4, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -14, 7, 0.2, 2.9); ctx.stroke();
  ctx.restore();
}
function drawMini(m, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.ellipse(0, -14, 18, 14, 0, 0, 6.283);
  ctx.fillStyle = m.hurt > 0 ? '#d8fff2' : '#4fb3a5'; ctx.fill(); outline(3.5);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(-5, -17, 3, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(5, -17, 3, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawHawk(m, x, y) {
  ctx.save(); ctx.translate(x, y);
  var flap = Math.sin(m.t * 12) * 0.5;
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath(); ctx.ellipse(-6, -18, 26, 14, flap, 0, 6.283); ctx.fill(); outline(3.5);
  ctx.beginPath(); ctx.ellipse(6, -18, 26, 14, -flap, 0, 6.283); ctx.fill(); outline(3.5);
  ctx.beginPath(); ctx.ellipse(0, -20, 20, 18, 0, 0, 6.283);
  ctx.fillStyle = m.hurt > 0 ? '#ffd9c0' : '#c98b5a'; ctx.fill(); outline(3.5);
  ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(30, -18); ctx.lineTo(16, -14); ctx.closePath();
  ctx.fillStyle = '#ffb703'; ctx.fill(); outline(2.5);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath(); ctx.arc(6, -26, 3, 0, 6.283); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- scene
function drawBackground() {
  var pal = G.pal, cam = G.cam;
  var g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, pal.sky1); g.addColorStop(1, pal.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND + 4);
  // sun
  ctx.fillStyle = 'rgba(255,240,180,.85)';
  ctx.beginPath(); ctx.arc(1010, 300, 46, 0, 6.283); ctx.fill();
  // far hills
  ctx.fillStyle = pal.hill1;
  ctx.beginPath(); ctx.moveTo(0, GROUND);
  for (var x = 0; x <= W; x += 20) {
    var wx = (x + cam * 0.18) / 260;
    ctx.lineTo(x, GROUND - 130 - Math.sin(wx) * 55 - Math.sin(wx * 2.3) * 22);
  }
  ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
  // mid layer trees
  ctx.fillStyle = pal.hill2;
  ctx.beginPath(); ctx.moveTo(0, GROUND);
  for (var x2 = 0; x2 <= W; x2 += 16) {
    var wx2 = (x2 + cam * 0.45) / 180;
    ctx.lineTo(x2, GROUND - 60 - Math.sin(wx2) * 30);
  }
  ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
  // trees
  var step = 420;
  var startW = Math.floor((cam * 0.45) / step) * step;
  for (var tx = startW; tx < cam * 0.45 + W + step; tx += step) {
    var px = tx - cam * 0.45;
    var seed = Math.abs(Math.sin(tx * 0.013)) ;
    var h = 90 + seed * 60;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(px, GROUND - 40 - h * 0.5, 12, h * 0.5);
    ctx.fillStyle = pal.tree;
    ctx.beginPath(); ctx.arc(px + 6, GROUND - 50 - h * 0.5, 34 + seed * 12, 0, 6.283); ctx.fill();
  }
  // ground
  ctx.fillStyle = pal.ground; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = pal.ground2;
  ctx.fillRect(0, GROUND, W, 10);
  ctx.fillStyle = 'rgba(90,70,45,.35)';
  var dstep = 90;
  var dstart = Math.floor(cam / dstep) * dstep;
  for (var dx = dstart; dx < cam + W + dstep; dx += dstep) {
    var px2 = dx - cam;
    ctx.beginPath(); ctx.ellipse(px2, GROUND + 42 + ((dx / dstep) % 3) * 16, 22, 5, 0, 0, 6.283); ctx.fill();
  }
}

function drawSpikes() {
  for (var i = 0; i < G.spikes.length; i++) {
    var sp = G.spikes[i], px = sx(sp.wx);
    if (px < -120 || px > W + 120) continue;
    var n = Math.max(2, Math.round(sp.w / 26));
    for (var k = 0; k < n; k++) {
      var x = px - sp.w / 2 + (k + 0.5) * (sp.w / n);
      ctx.beginPath();
      ctx.moveTo(x - sp.w / n / 2, GROUND);
      ctx.lineTo(x, GROUND - 34);
      ctx.lineTo(x + sp.w / n / 2, GROUND);
      ctx.closePath();
      ctx.fillStyle = '#b9c2cc'; ctx.fill(); outline(3);
    }
  }
}

function drawMice() {
  for (var i = 0; i < G.mice.length; i++) {
    var m = G.mice[i], px = sx(m.wx);
    if (m.eaten || px < -60 || px > W + 60) continue;
    var wig = Math.sin(m.t * 6) * 2;
    ctx.save();
    ctx.translate(px, GROUND - 2);
    ctx.beginPath(); ctx.ellipse(-14, -8, 10, 2.5, -0.3 + wig * 0.06, 0, 6.283);
    ctx.strokeStyle = '#6b6b75'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -9, 15, 9, 0, 0, 6.283);
    ctx.fillStyle = '#a8a8b3'; ctx.fill(); outline(2.5);
    ctx.beginPath(); ctx.arc(6, -14, 6, 0, 6.283); ctx.fillStyle = '#b8b8c3'; ctx.fill(); outline(2);
    ctx.beginPath(); ctx.arc(3, -21, 4.5, 0, 6.283); ctx.fillStyle = '#d0b0b8'; ctx.fill(); outline(1.8);
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(8, -15, 1.8, 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

function drawGate() {
  var gx = sx(G.gateX);
  if (gx < -200 || gx > W + 200) return;
  ctx.save();
  ctx.translate(gx, GROUND);
  ctx.fillStyle = '#c98b5a';
  ctx.fillRect(-70, -230, 22, 230);
  ctx.fillRect(48, -230, 22, 230);
  ctx.fillRect(-70, -250, 140, 24);
  ctx.fillStyle = 'rgba(255,214,102,.35)';
  ctx.fillRect(-48, -206, 96, 206);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(-48, -250); ctx.lineTo(-48, -300); ctx.lineTo(20, -275); ctx.lineTo(-48, -250);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawHUD() {
  var f = G.father;
  ctx.save();
  ctx.direction = LANG === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = LANG === 'ar' ? 'right' : 'left';
  // hearts
  var hx = LANG === 'ar' ? W - 30 : 30, dir = LANG === 'ar' ? -1 : 1;
  var hearts = heartsOf(f), maxH = maxHeartsOf(f);
  for (var i = 0; i < maxH; i++) {
    heart(hx + dir * i * 38, 46, 15, i < hearts ? '#ff5d73' : 'rgba(255,255,255,.28)');
  }
  // army
  ctx.font = '700 30px system-ui, Segoe UI, Tahoma, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = 'rgba(20,30,40,.55)'; ctx.lineWidth = 6;
  var armyX = LANG === 'ar' ? W - 40 : 40;
  var label = T('army') + ' ' + G.kittens.length + '/' + maxKittens(G.level);
  ctx.strokeText(label, armyX, 110); ctx.fillText(label, armyX, 110);
  // power
  var pw = 'قوة ' + f.power;
  if (LANG === 'en') pw = 'power ' + f.power;
  ctx.font = '700 24px system-ui, Segoe UI, Tahoma, sans-serif';
  ctx.strokeText(pw, armyX, 146); ctx.fillText(pw, armyX, 146);
  var mx = (LANG === 'ar' ? 'فئران ' : 'mice ') + G.stats.mice;
  ctx.strokeText(mx, armyX, 180); ctx.fillText(mx, armyX, 180);
  // progress bar
  var bw = 420, bx = (W - bw) / 2, by = 26;
  ctx.fillStyle = 'rgba(12,28,42,.35)';
  roundRect(bx, by, bw, 16, 8); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(bx, by, bw * clamp(G.dist / G.gateX, 0, 1), 16, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '700 20px system-ui, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeText(T('lvl') + ' ' + G.level, W / 2, by + 52);
  ctx.fillText(T('lvl') + ' ' + G.level, W / 2, by + 52);
  if (G.level === 1 && G.time < 8) {
    ctx.globalAlpha = clamp(1 - Math.max(0, G.time - 5) / 3, 0, 1);
    ctx.font = '700 26px system-ui, Tahoma, sans-serif';
    ctx.fillStyle = '#123';
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 7;
    ctx.textAlign = 'center';
    ctx.strokeText(T('how'), W / 2, H - 40);
    ctx.fillText(T('how'), W / 2, H - 40);
    ctx.globalAlpha = 1;
  }
  // roar state
  if (G.armyMode === 'rally') {
    ctx.fillStyle = 'rgba(159,230,255,.95)';
    ctx.strokeText(T('rallyOn'), W / 2, by + 84);
    ctx.fillText(T('rallyOn'), W / 2, by + 84);
  }
  ctx.restore();
}
function heart(x, y, r, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.4, -r * 0.3, -r * 0.6, -r * 1.4, 0, -r * 0.55);
  ctx.bezierCurveTo(r * 0.6, -r * 1.4, r * 1.4, -r * 0.3, 0, r * 0.9);
  ctx.fill(); ctx.restore();
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function render() {
  ctx.clearRect(0, 0, W, H);
  if (!G) { drawMenuScene(); return; }
  ctx.save();
  if (G.shake > 0) ctx.translate(rand(-1, 1) * 10 * G.shake, rand(-1, 1) * 10 * G.shake);
  drawBackground();
  drawSpikes();
  drawMice();
  drawGate();
  // females
  for (var i = 0; i < G.females.length; i++) {
    var fe = G.females[i], fx = sx(fe.wx);
    if (fx < -140 || fx > W + 140) continue;
    drawCat(fx, fe.y, 0.86, fe.color, { phase: fe.wob, stripes: true, belly: fe.belly, bellyColor: '#ffd9e2' });
    if (fe.state === 'waiting' || fe.state === 'mating') {
      heart(fx + 20, GROUND - 150 + Math.sin(fe.wob) * 6, 12, '#ff5d73');
    }
    if (fe.state === 'birthing') {
      ctx.fillStyle = 'rgba(255,214,102,.85)';
      ctx.beginPath(); ctx.arc(fx, GROUND - 60, 30 + fe.contraction * 40, 0, 6.283); ctx.fill();
    }
  }
  // monsters
  for (var j = 0; j < G.monsters.length; j++) {
    var m = G.monsters[j], mx = sx(m.wx);
    if (mx < -140 || mx > W + 140) continue;
    if (m.type === 'spiker') drawSpiker(m, mx, m.y);
    else if (m.type === 'crawler') drawCrawler(m, mx, m.y);
    else if (m.type === 'mini') drawMini(m, mx, m.y);
    else if (m.type === 'hawk') drawHawk(m, mx, m.y);
    if (m.hp < m.maxHp) {
      var w = 46, hp = clamp(m.hp / m.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(mx - w / 2, m.y - (m.type === 'hawk' ? 58 : 74), w, 6);
      ctx.fillStyle = '#8ce99a'; ctx.fillRect(mx - w / 2, m.y - (m.type === 'hawk' ? 58 : 74), w * hp, 6);
    }
  }
  // kittens
  for (var k = G.kittens.length - 1; k >= 0; k--) {
    var kk = G.kittens[k], kx = sx(kk.wx);
    if (kx < -80 || kx > W + 80) continue;
    drawCat(kx, kk.y, 0.42, kk.color, { phase: kk.wob, stripes: true, air: kk.y < GROUND - 2 });
  }
  // father
  var f = G.father, fs = fatherScale(f), fx2 = sx(f.wx);
  if (f.invuln > 0 && Math.floor(f.invuln * 20) % 2 === 0) ctx.globalAlpha = 0.55;
  drawCat(fx2, f.y, fs, f.hitFlash > 0 ? '#ffb3b3' : '#e8933c',
    { phase: f.anim, air: !f.onGround, dive: f.dive, stripes: true, chew: f.chew || 0, dazed: f.dazed > 0 && G.mode !== 'clear' });
  ctx.globalAlpha = 1;
  // particles
  for (var p = 0; p < G.particles.length; p++) {
    var pt = G.particles[p], px = sx(pt.wx);
    var a = clamp(pt.life / pt.max, 0, 1);
    ctx.globalAlpha = a;
    if (pt.kind === 'heart') { heart(px, pt.y, pt.r, pt.color); }
    else if (pt.kind === 'star') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      for (var s = 0; s < 5; s++) {
        var ang = (s / 5) * 6.283 - 1.57;
        ctx.lineTo(px + Math.cos(ang) * pt.r, pt.y + Math.sin(ang) * pt.r);
        ctx.lineTo(px + Math.cos(ang + 0.63) * pt.r * 0.45, pt.y + Math.sin(ang + 0.63) * pt.r * 0.45);
      }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(px, pt.y, pt.r, 0, 6.283); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // pop texts
  ctx.direction = LANG === 'ar' ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.font = '700 24px system-ui, Tahoma, sans-serif';
  for (var q = 0; q < G.pops.length; q++) {
    var po = G.pops[q];
    ctx.globalAlpha = clamp(po.life, 0, 1);
    ctx.strokeStyle = 'rgba(20,30,40,.6)'; ctx.lineWidth = 5;
    ctx.strokeText(po.txt, sx(po.wx), po.y);
    ctx.fillStyle = po.color; ctx.fillText(po.txt, sx(po.wx), po.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHUD();
  if (G.flash > 0) {
    ctx.fillStyle = 'rgba(255,214,102,' + (G.flash * 0.45) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

function drawMenuScene() {
  var g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8ed1e8'); g.addColorStop(0.8, '#cdeaf3');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7fb98f';
  ctx.beginPath(); ctx.moveTo(0, GROUND);
  for (var x = 0; x <= W; x += 20) ctx.lineTo(x, GROUND - 110 - Math.sin(x / 260) * 50);
  ctx.lineTo(W, GROUND); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c2a878'; ctx.fillRect(0, GROUND, W, H - GROUND);
  var t = performance.now() / 1000;
  drawCat(420, GROUND, 1.15, '#e8933c', { phase: t * 2, stripes: true });
  for (var i = 0; i < 5; i++) {
    drawCat(300 - i * 52, GROUND, 0.42, KITTEN_COLORS[i + 2], { phase: t * 2 + i, stripes: true });
  }
}

// ---------------------------------------------------------------- UI
var el = function (id) { return document.getElementById(id); };
function applyLang() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  el('tTitle').textContent = T('title');
  el('tSub').textContent = T('sub');
  el('tHow').textContent = T('how');
  el('tTip').textContent = T('tip');
  el('btnStart').textContent = T('start');
  el('cTitle').textContent = T('clear');
  el('cBornL').textContent = T('born');
  el('cLostL').textContent = T('lost');
  el('cPowL').textContent = T('power');
  el('cTimeL').textContent = T('secs');
  el('btnNext').textContent = T('next');
  el('oTitle').textContent = T('tired');
  el('oSub').textContent = T('tiredSub');
  el('btnRetry').textContent = T('retry');
  el('pTitle').textContent = T('paused');
  el('btnResume').textContent = T('resume');
  el('pBest').textContent = T('best') + ': ' + save.best;
  el('btnLang').textContent = LANG === 'ar' ? 'EN' : 'ع';
  el('btnSound').style.opacity = muted ? 0.45 : 1;
}
function hideScreens() {
  ['scrStart', 'scrClear', 'scrOver', 'scrPause'].forEach(function (id) { el(id).classList.add('hidden'); });
}
function startGame(level, carry, army) {
  G = newState(level, carry || 0, army || null);
  hideScreens();
  audioOn();
}
function showClear() {
  hideScreens();
  el('cBorn').textContent = G.stats.born;
  el('cLost').textContent = G.stats.lost;
  el('cPow').textContent = G.father.power;
  el('cTime').textContent = Math.round(G.time);
  el('scrClear').classList.remove('hidden');
  if (G.level >= LEVELS.length) el('cTitle').textContent = T('lastLevel');
  el('btnNext').textContent = G.level >= LEVELS.length ? T('start') : T('next');
}
function showOver() { hideScreens(); el('scrOver').classList.remove('hidden'); }
function applyPower(f, power) {
  f.power = clamp(power, 0, C.growth.capPerLevel);
  f.maxHp = (5 + Math.floor(f.power / 10)) * 20;
  f.hp = f.maxHp;
}
function restartCheckpoint() {
  var cp = G.checkpoint, lvl = G.level;
  G = newState(lvl, 0);
  applyPower(G.father, cp.power);
  G.dist = cp.dist;
  G.cam = G.dist - 360;
  G.father.wx = G.dist;
  G.checkpoint = { dist: cp.dist, power: cp.power, kittens: cp.kittens, colors: cp.colors };
  for (var i = 0; i < G.waves.length; i++) if (G.waves[i].at <= cp.dist) G.waves[i].done = true;
  for (var j = 0; j < G.femaleEvents.length; j++) if (G.femaleEvents[j].at <= cp.dist) G.femaleEvents[j].spawned = true;
  for (var k = 0; k < cp.kittens; k++) {
    var col = (cp.colors && cp.colors[k]) ? cp.colors[k] : KITTEN_COLORS[k % KITTEN_COLORS.length];
    G.kittens.push(makeKitten(G.father.wx - 40 * (k + 1), col, k));
  }
  hideScreens();
}
function togglePause() {
  if (!G) return;
  if (G.mode === 'play') { hideScreens(); G.mode = 'pause'; el('pBest').textContent = T('best') + ': ' + save.best; el('scrPause').classList.remove('hidden'); }
  else if (G.mode === 'pause') { G.mode = 'play'; el('scrPause').classList.add('hidden'); }
}

function showFatal(e) {
  var msg = 'خطأ: ' + (e && e.message ? e.message : e);
  try { el('tTip').textContent = msg; el('tTip').style.color = '#ff9a9a'; } catch (x) {}
  try { console.error(e); } catch (x) {}
}
function startSafely() {
  if (G && (G.mode === 'play' || G.mode === 'pause')) return;
  try { startGame(save.level || 1, save.power || 0, save.army || null); } catch (e) { showFatal(e); }
}
function wireUI() {
  el('btnStart').addEventListener('click', startSafely);
  el('btnStart').addEventListener('pointerup', startSafely);
  el('btnStart').addEventListener('touchend', startSafely);
  el('btnNext').addEventListener('click', function () {
    if (G.level >= LEVELS.length) {
      save.level = 1; save.power = 0; save.army = null; writeSave();
      startGame(1, 0, null);
    } else {
      var carry = G.carryOut || { kittens: G.kittens.map(function (k) { return k.color; }), mother: null };
      save.level = G.level + 1; save.power = G.father.power; save.army = carry; writeSave();
      startGame(G.level + 1, G.father.power, carry);
    }
  });
  el('btnRetry').addEventListener('click', function () { restartCheckpoint(); });
  el('btnResume').addEventListener('click', togglePause);
  el('btnPause').addEventListener('click', togglePause);
  el('btnSound').addEventListener('click', function () {
    muted = !muted; save.muted = muted; writeSave(); applyLang();
    if (!muted) SFX.pop();
  });
  el('btnLang').addEventListener('click', function () {
    LANG = LANG === 'ar' ? 'en' : 'ar'; save.lang = LANG; writeSave(); applyLang();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G && G.mode === 'play') togglePause();
    if (!document.hidden) { lastT = 0; audioOn(); }
  });
  window.addEventListener('pointerdown', function () { audioOn(); }, { passive: true });
  // watchdog: if the render loop ever dies, bring it back
  var lastFrame = performance.now();
  setInterval(function () {
    if (performance.now() - lastFrameAt > 1200) {
      lastT = 0;
      try { requestAnimationFrame(loop); } catch (e) {}
    }
  }, 700);
}

// ---------------------------------------------------------------- loop
var lastT = 0, timeScale = 1, lastFrameAt = 0;
function loop(now) {
  if (!lastT) lastT = now;
  var dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  var steps = timeScale | 0; if (steps < 1) steps = 1; if (steps > 8) steps = 8;
  for (var i = 0; i < steps; i++) {
    if (G && (G.mode === 'play' || G.mode === 'over' || G.mode === 'clear')) update(dt);
    else updateParticles(dt);
  }
  render();
  lastFrameAt = performance.now();
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- init
function init() {
  loadSave();
  LANG = save.lang || 'ar';
  muted = !!save.muted;
  applyLang();
  fit();
  bindInput();
  wireUI();
  if (save.level > LEVELS.length) save.level = 1;
  requestAnimationFrame(loop);
}

// small read/helper surface used to check the build end to end
window.CatArmy = {
  get state() { return G; },
  start: function (n, carry, army) { startGame(n || 1, carry || 0, army || null); },
  get cap() { return G ? maxKittens(G.level) : 0; },
  giveKittens: function (n) { for (var i = 0; i < n; i++) addKitten(pick(KITTEN_COLORS)); },
  setPower: function (p) { if (G) applyPower(G.father, p); },
  spawn: function (type) { if (G) G.monsters.push(makeMonster(type, G.dist + 500)); },
  forceFemale: function () { if (G) G.females.push(makeFemale(G.dist + 260)); },
  finishLevel: function () { if (G) G.dist = G.gateX - 5; },
  fast: function (k) { timeScale = k || 1; },
  lang: function (l) { LANG = l; save.lang = l; writeSave(); applyLang(); },
  levels: LEVELS.length,
  get input() { return input; }
};

init();
})();
