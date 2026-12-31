/* ============================================================
   أبو القطط — entities: father, army, monsters, births, boss
   ============================================================ */

let MONSTER_ID = 1;

function startLevel(levelIndex, endless) {
  G.level = clamp(levelIndex, 0, 9);
  G.endless = !!endless;
  G.world = buildWorld(G.level, G.endless);
  G.time = 0;
  G.levelTime = 0;
  G.monsters = [];
  G.particles = [];
  G.floaters = [];
  G.army = [];
  G.birth = null;
  G.boss = null;
  G.arena = false;
  G.gateOpen = false;
  G.banner = null;
  G.seen = {};
  G.shake = 0;
  G.flash = 0;
  G.stats = { maxArmy: 0, kills: 0, births: 0 };
  G.hint = G.world.spec.hint || null;
  G.hintT = G.hint ? 7 : 0;

  const carried = G.endless ? Math.round(G.carryPower * 0.5) : Math.round((G.carryPower || 0) * 0.5);
  const startPower = clamp(carried, 0, POWER_CAP);

  G.father = {
    x: 300, y: GROUND_Y, vy: 0, w: 62, h: 70,
    onGround: true, hearts: 5, maxHearts: 5,
    power: startPower, invuln: 0, jumping: false, slamming: false,
    roaring: false, attackCd: 0, anim: 0, dazed: 0, scale: 1,
    attackFlash: 0, roarT: 0
  };
  G.father.maxHearts = clamp(5 + Math.floor(startPower / 10), 5, HEART_MAX);
  G.father.hearts = G.father.maxHearts;

  G.checkpoint = {
    x: 300, power: startPower, colors: [], hearts: G.father.maxHearts
  };

  G.camX = Math.max(0, G.father.x - W * 0.32);
  G.state = 'playing';
  showScreen(null);
  $('hud').classList.remove('hidden');
  Input.reset();
  Audio2.resume();
  Audio2.startMusic(G.world.zone);
  syncHUD(true);
}

function fatherSpeed() {
  const f = G.father;
  if (!f || G.arena || f.dazed > 0) return 0;
  const stumble = (f.stumble > 0 && f.onGround) ? 0.25 : 1;
  return RUN_SPEED * (1 + Math.min(0.15, 0.005 * f.power)) * stumble;
}

function maxHeartsFor(power) {
  return clamp(5 + Math.floor(power / 10), 5, HEART_MAX);
}

function addPower(n) {
  const f = G.father;
  if (!f) return;
  const before = f.maxHearts;
  f.power = Math.min(POWER_CAP, f.power + n);
  f.maxHearts = maxHeartsFor(f.power);
  if (f.maxHearts > before) {
    f.hearts = Math.min(f.maxHearts, f.hearts + (f.maxHearts - before));
    floatText(f.x, f.y - 120, '+♥', '#ff6b6b');
  }
}

/* ------------------------------ father ------------------------------ */
function updateFather(dt) {
  const f = G.father;
  f.anim += dt;
  f.invuln = Math.max(0, f.invuln - dt);
  f.attackFlash = Math.max(0, f.attackFlash - dt);

  if (f.dazed > 0) {
    f.dazed -= dt;
    if (f.dazed <= 0) respawnAtCheckpoint();
    return;
  }

  const x0 = f.x;
  f.roaring = Input.roarHeld && f.onGround;
  if (f.roaring) {
    f.roarT += dt;
    if (f.roarT > 0.45) { f.roarT = 0; Audio2.sfx('roar'); }
  } else f.roarT = 0;

  const spd = fatherSpeed();
  f.x += spd * dt;

  if (Input.jumpPressed) {
    Input.jumpPressed = false;
    if (f.onGround && !f.roaring) {
      f.vy = -JUMP_V;
      f.onGround = false;
      f.jumping = true;
      f.slamming = false;
      Audio2.sfx('jump');
      puff(f.x, f.y, 6, '#ffffff');
    }
  }
  if (f.jumping && !Input.jumpHeld && !f.autoJump && f.vy < -180) {
    f.vy *= 0.42;
    f.jumping = false;
  }

  if (Input.slamPressed) {
    Input.slamPressed = false;
    if (!f.onGround && f.vy > -300) {
      f.vy = 1500;
      f.slamming = true;
      Audio2.sfx('slam');
    }
  }

  f.vy += GRAVITY * dt;
  f.y += f.vy * dt;

  if (!isPit(f.x) && f.y >= GROUND_Y) {
    const wasFalling = f.vy > 400;
    f.y = GROUND_Y;
    f.vy = 0;
    if (!f.onGround) {
      if (f.slamming) groundPound();
      else if (wasFalling) Audio2.sfx('land');
    }
    f.onGround = true;
    f.jumping = false;
    f.autoJump = false;
  } else if (f.y < GROUND_Y) {
    f.onGround = false;
  }

  if (isPit(f.x) && f.y > GROUND_Y + 40) {
    // fell into a pit: lose a heart and get back on the track
    const pit = G.world.pits.find(p => f.x > p.x1 && f.x < p.x2);
    hurtFather(1, true);
    if (f.hearts > 0 && pit) {
      f.x = pit.x2 + 60;
      f.y = GROUND_Y - 120;
      f.vy = 0;
      f.onGround = false;
      f.invuln = 1.2;
    }
  }

  if (isSpike(f.x) && f.onGround && f.invuln <= 0) {
    hurtFather(1, true);
    f.vy = -520;
    f.onGround = false;
  }

  // auto attack
  f.attackCd -= dt;
  if (f.attackCd <= 0 && !f.roaring) {
    const range = 55 * (1 + 0.01 * f.power);
    let target = nearestMonster(f.x, f.y - 40, range + 30, 80);
    if (!target && G.boss && !G.boss.dead && Math.abs(G.boss.x - f.x) < range + 110) target = G.boss;
    if (target) {
      const dmg = 12 + 0.4 * f.power;
      hitMonster(target, dmg, 'father');
      f.attackCd = 0.45;
      f.attackFlash = 0.18;
      clawPuff(target.x - 20, target.y - 40);
    }
  }

  // barriers: a stumble, never a heart
  f.stumble = Math.max(0, (f.stumble || 0) - dt);
  for (const o of G.world.obstacles) {
    if (Math.abs(o.x - f.x) < 28 && f.y > GROUND_Y - o.h + 6) {
      f.x = o.x - 36;
      if ((f.stumble || 0) <= 0) {
        f.stumble = 0.55;
        G.shake = Math.max(G.shake, 5);
        Audio2.sfx('land');
        puff(f.x + 30, f.y - 20, 5, '#c8a06a');
      }
    }
  }

  // if he makes no forward progress on the ground, hop him over it
  if (f.x > (f.progressX || 0) + 0.5) { f.progressX = f.x; f.stuckT = 0; }
  else if (f.onGround && fatherSpeed() > 10) f.stuckT = (f.stuckT || 0) + dt;
  if (f.stuckT > 0.85 && f.onGround && !f.dazed) {
    f.stuckT = 0;
    f.stumble = 0;
    f.vy = -JUMP_V;
    f.onGround = false;
    f.jumping = true;
    f.autoJump = true;
    Audio2.sfx('jump');
  }
}

function groundPound() {
  const f = G.father;
  G.shake = Math.max(G.shake, 10);
  Audio2.sfx('slam');
  ring(f.x, GROUND_Y, 120, '#ffd166');
  for (const m of G.monsters) {
    if (m.dead) continue;
    if (Math.abs(m.x - f.x) < 130 && Math.abs(m.y - GROUND_Y) < 140) {
      hitMonster(m, (12 + 0.4 * f.power) * 2, 'slam');
      if (m.def !== MONSTERS.boss) m.stun = Math.max(m.stun, 1.0);
    }
  }
  for (const k of G.army) { /* no friendly fire */ }
  f.slamming = false;
}

function hurtFather(n, silentShake) {
  const f = G.father;
  if (f.invuln > 0 || f.dazed > 0) return;
  f.hearts -= n;
  f.invuln = 1.3;
  G.shake = Math.max(G.shake, 12);
  G.flash = 0.25;
  Audio2.sfx('hurt');
  floatText(f.x, f.y - 110, '-' + n, '#ff5252');
  if (f.hearts <= 0) {
    f.hearts = 0;
    f.dazed = 1.5;
    f.roaring = false;
    Audio2.stopMusic();
    showBanner(T('youDied'), T('backToCheckpoint'), 1.6);
  }
}

function respawnAtCheckpoint() {
  const f = G.father;
  const cp = G.checkpoint;
  if (G.arena) {
    // the boss fight restarts from the arena entrance
    G.arena = false;
    if (G.boss) { G.boss.dead = true; G.boss = null; }
    G.monsters = G.monsters.filter(m => m.type === 'boss' ? false : true);
    G.gateOpen = false;
    cp.x = Math.max(200, G.world.bossArena.x1 - 260);
    cp.power = Math.min(cp.power, f.power);
  }
  f.x = cp.x;
  f.y = GROUND_Y;
  f.vy = 0;
  f.onGround = true;
  f.power = cp.power;
  f.maxHearts = maxHeartsFor(f.power);
  f.hearts = f.maxHearts;
  f.invuln = 2;
  f.dazed = 0;
  f.progressX = cp.x;
  f.stuckT = 0;
  G.army = cp.colors.map((c, i) => makeKitten(c.color, c.pattern, cp.x - 40 * (i + 1)));
  G.monsters = G.monsters.filter(m => m.x > cp.x + 500 || m.x < cp.x - 700);
  G.camX = Math.max(0, cp.x - W * 0.32);
  Audio2.startMusic(G.world.zone);
  syncHUD(true);
}

/* ------------------------------ army ------------------------------ */
function makeKitten(color, pattern, x) {
  return {
    x: x || (G.father ? G.father.x - 40 : 200),
    y: GROUND_Y,
    color, pattern,
    hp: KITTEN_HP,
    attackCd: Math.random() * 0.4,
    lunge: 0, wobble: Math.random() * 6.28, dead: false, phase: Math.random() * 6.28
  };
}

function kittenColor() {
  const used = new Set([FATHER_COLOR, ...MOTHER_COLORS, ...G.army.map(k => k.color)]);
  const free = KITTEN_COLORS.filter(c => !used.has(c));
  return free.length ? pick(free) : pick(KITTEN_COLORS);
}

function spawnKitten() {
  if (G.army.length >= MAX_ARMY) {
    addPower(1);
    return null;
  }
  const last = G.army[G.army.length - 1];
  const k = makeKitten(kittenColor(), pick(KITTEN_PATTERNS), last ? last.x - 20 : G.father.x - 30);
  k.y = last ? last.y : G.father.y;
  k.wobble = Math.random() * 6.28;
  G.army.push(k);
  G.stats.maxArmy = Math.max(G.stats.maxArmy, G.army.length);
  return k;
}

function armyGap() {
  const n = Math.max(1, G.army.length);
  return clamp(700 / n, 20, ARMY_GAP);
}

function nearestGround(k, range) {
  let best = null, bd = Infinity;
  for (const m of G.monsters) {
    if (m.dead || m.intro > 0) continue;
    const dy = Math.abs(m.y - k.y);
    if (dy > 90) continue;
    const dx = Math.abs(m.x - k.x);
    if (dx < range && dx < bd) { bd = dx; best = m; }
  }
  return best;
}

function updateArmy(dt) {
  const f = G.father;
  const gap = armyGap();
  const roaring = f.roaring && !f.dazed;
  for (let i = 0; i < G.army.length; i++) {
    const k = G.army[i];
    k.wobble += dt * 8;
    let tx, ty;
    if (roaring) {
      const a = (i / Math.max(1, G.army.length)) * Math.PI * 2 + G.time * 0.6;
      tx = f.x + Math.cos(a) * 62;
      ty = f.y - 30 + Math.sin(a) * 26;
      k.target = null;
    } else {
      const leader = i === 0 ? f : G.army[i - 1];
      tx = leader.x - gap;
      ty = leader.y;
      if (!k.target || k.target.dead) k.target = nearestGround(k, 150);
      const tgt = k.target;
      if (tgt && !tgt.dead && Math.abs(tgt.x - k.x) < 150) {
        tx = clamp(tgt.x - 46, tx - 26, tx + 110);
        ty = Math.min(ty, tgt.y);
      }
    }
    const dx = tx - k.x;
    const speed = 620;
    k.x += clamp(dx, -speed * dt, speed * dt);
    k.y = lerp(k.y, ty, Math.min(1, dt * 11));

    if (!roaring) {
      if (isPit(k.x) && k.y >= GROUND_Y - 2) { killKitten(k, 'pit'); continue; }
      if (isSpike(k.x) && k.y > GROUND_Y - 8) { killKitten(k, 'spike'); continue; }
      if (!isPit(k.x) && k.y > GROUND_Y) k.y = GROUND_Y;
    }

    k.attackCd -= dt;
    k.lunge = Math.max(0, k.lunge - dt * 4);
    if (!roaring && k.attackCd <= 0) {
      const tgt = k.target;
      if (tgt && !tgt.dead && Math.abs(tgt.x - k.x) < 74 && Math.abs(tgt.y - k.y) < 90) {
        k.attackCd = 0.9;
        k.lunge = 1;
        const fromBehind = k.x < tgt.x;
        if (tgt.type === 'thorny' && tgt.spikesUp && !fromBehind) { killKitten(k, 'spike'); continue; }
        hitMonster(tgt, 3, 'kitten');
      } else {
        const any = nearestMonster(k.x, k.y - 20, 90, 80);
        if (any) {
          k.attackCd = 0.9;
          k.lunge = 1;
          const fromBehind = k.x < any.x;
          if (any.type === 'thorny' && any.spikesUp && !fromBehind) { killKitten(k, 'spike'); continue; }
          hitMonster(any, 3, 'kitten');
        }
      }
    }
  }
  G.army = G.army.filter(k => !k.dead);
}

function killKitten(k, cause) {
  if (k.dead) return;
  k.dead = true;
  addPower(1);
  Audio2.sfx('kittenDie');
  furBall(k.x, k.y - 14, k.color);
  floatText(k.x, k.y - 50, '+1', '#ffd166');
}

/* ------------------------------ monsters ------------------------------ */
function spawnMonster(type, x, yOverride) {
  const def = MONSTERS[type];
  if (!def) return null;
  const world = G.world;
  const hp = def.hp * (type === 'boss' ? 1 : world.hpMult);
  const m = {
    id: MONSTER_ID++,
    type,
    def,
    x,
    y: yOverride != null ? yOverride : GROUND_Y,
    vy: 0,
    vx: 0,
    hp,
    maxHp: hp,
    speed: def.speed * world.speedMult,
    intro: 0.5,
    attackCd: def.rate * 0.6,
    state: 'walk',
    t: 0,
    stun: 0,
    spikesUp: false,
    spikeT: 0,
    dead: false,
    phase: 1,
    hitFlash: 0,
    labelT: 0,
    carried: null,
    jumpCd: 1.2
  };
  if (type === 'flyer') m.y = GROUND_Y - 170;
  if (type === 'boss') { m.y = GROUND_Y; m.phase = 1; m.spawnCd = 8; }
  G.monsters.push(m);
  if (!G.seen[type] && type !== 'mini') {
    G.seen[type] = true;
    m.labelT = 2.6;
    showBanner(T(def.name), '', 1.4);
  }
  return m;
}

function nearestMonster(x, y, range, yRange) {
  let best = null, bd = Infinity;
  for (const m of G.monsters) {
    if (m.dead) continue;
    const d = Math.abs(m.x - x);
    const dy = Math.abs((m.y - 40) - y);
    if (d < range && dy < (yRange || 90)) {
      if (d < bd) { bd = d; best = m; }
    }
  }
  return best;
}

function hitMonster(m, dmg, source) {
  if (m.dead) return;
  m.hp -= dmg;
  m.hitFlash = 0.12;
  Audio2.sfx('hit');
  if (m.hp <= 0) killMonster(m, source);
}

function killMonster(m, source) {
  if (m.dead) return;
  m.dead = true;
  G.stats.kills++;
  Audio2.sfx('monsterDie');
  burst(m.x, m.y - 30, m.def.color, 10);
  if (m.type === 'crawler' && source !== 'slam' && source !== 'pound') {
    for (let i = 0; i < 2; i++) {
      const mini = spawnMonster('mini', m.x + (i ? 26 : -26));
      if (mini) mini.intro = 0.2;
    }
  }
  if (m.type === 'boss') onBossDead(m);
  if (m.carried) { m.carried = null; }
}

function updateMonsters(dt) {
  const f = G.father;
  for (const m of G.monsters) {
    if (m.dead) continue;
    m.t += dt;
    m.hitFlash = Math.max(0, m.hitFlash - dt);
    m.labelT = Math.max(0, m.labelT - dt);
    if (m.intro > 0) { m.intro -= dt; continue; }
    if (m.stun > 0) { m.stun -= dt; continue; }

    switch (m.type) {
      case 'thorny': updateThorny(m, dt); break;
      case 'crawler': updateWalker(m, dt, 1); break;
      case 'mini': updateWalker(m, dt, 1.15); break;
      case 'flyer': updateFlyer(m, dt); break;
      case 'stone': updateStone(m, dt); break;
      case 'springer': updateSpringer(m, dt); break;
      case 'boss': updateBoss(m, dt); break;
      default: updateWalker(m, dt, 1);
    }

    if (m.dead) continue;

    if (m.type === 'thorny' || m.type === 'crawler' || m.type === 'mini' || m.type === 'springer') {
      meleeTick(m, dt, m.def.rate, (m.def.range || 50) + 12);
    }
  }
  G.monsters = G.monsters.filter(m => !m.dead);
}

function meleeTick(m, dt, rate, range) {
  if (m.meleeCd == null) m.meleeCd = rate;
  m.meleeCd -= dt;
  if (m.meleeCd > 0) return;
  const f = G.father;
  if (Math.abs(m.x - f.x) < range && Math.abs(m.y - f.y) < 90) {
    m.meleeCd = rate;
    hurtFather(1, false);
    return;
  }
  for (const k of G.army) {
    if (k.dead) continue;
    if (Math.abs(k.x - m.x) < range && Math.abs(k.y - m.y) < 90) {
      m.meleeCd = rate;
      killKitten(k, 'monster');
      return;
    }
  }
}

function chase(m, dt, mult) {
  const f = G.father;
  const dir = f.x > m.x ? 1 : -1;
  m.x += dir * m.speed * mult * dt;
  if (m.y < GROUND_Y) { m.vy += GRAVITY * dt; m.y += m.vy * dt; }
  if (m.y > GROUND_Y) { m.y = GROUND_Y; m.vy = 0; }
}

function updateWalker(m, dt, mult) {
  chase(m, dt, mult);
}

function updateThorny(m, dt) {
  const f = G.father;
  chase(m, dt, 1);
  m.spikeT -= dt;
  const near = Math.abs(f.x - m.x) < 90 || G.army.some(k => Math.abs(k.x - m.x) < 70);
  if (m.spikeT <= 0) {
    m.spikesUp = near && !m.spikesUp;
    m.spikeT = m.spikesUp ? 0.9 : 0.6;
  }
}

function updateFlyer(m, dt) {
  const f = G.father;
  const baseY = GROUND_Y - 170;
  if (m.state === 'dive') {
    const tgt = m.target;
    if (!tgt || tgt.dead) { m.state = 'rise'; m.target = null; }
    else {
      const dx = tgt.x - m.x, dy = (tgt.y - 12) - m.y;
      const d = Math.hypot(dx, dy) || 1;
      m.x += dx / d * 420 * dt;
      m.y += dy / d * 420 * dt;
      if (d < 26) {
        killKitten(tgt, 'flyer');
        m.carried = tgt.color;
        m.state = 'rise';
      }
    }
  } else if (m.state === 'rise') {
    m.y -= 300 * dt;
    if (m.y <= baseY) { m.y = baseY; m.state = 'hover'; m.carried = null; }
  } else {
    m.x += (f.x + 120 - m.x) * Math.min(1, dt * 1.2);
    m.y = baseY + Math.sin(m.t * 2.4) * 18;
    m.attackCd -= dt;
    if (m.attackCd <= 0 && G.army.length) {
      m.attackCd = m.def.rate;
      const tgt = G.army[G.army.length - 1];
      if (tgt) { m.target = tgt; m.state = 'dive'; }
    }
  }
}

function updateStone(m, dt) {
  const f = G.father;
  chase(m, dt, 1);
  m.attackCd -= dt;
  if (m.attackCd <= 0 && Math.abs(f.x - m.x) < 170) {
    m.attackCd = m.def.rate;
    m.stun = 1.0;
    G.shake = Math.max(G.shake, 9);
    Audio2.sfx('slam');
    ring(m.x, GROUND_Y, 100, '#b9bec7');
    for (const k of G.army) {
      if (Math.abs(k.x - m.x) < 100) killKitten(k, 'stone');
    }
    if (Math.abs(f.x - m.x) < 100 && f.onGround) hurtFather(1, false);
  }
}

function updateSpringer(m, dt) {
  const f = G.father;
  m.jumpCd -= dt;
  if (m.y >= GROUND_Y && m.jumpCd <= 0 && Math.abs(f.x - m.x) < 340) {
    m.vy = -760;
    m.y -= 1;
    m.jumpCd = 1.8;
  }
  m.vy += GRAVITY * dt;
  m.y += m.vy * dt;
  if (m.y > GROUND_Y) { m.y = GROUND_Y; m.vy = 0; }
  const dir = f.x > m.x ? 1 : -1;
  m.x += dir * m.speed * 0.55 * dt;
}

/* ------------------------------ boss ------------------------------ */
function spawnBoss() {
  // nothing follows the father into the arena
  G.monsters.forEach(m => { m.dead = true; });
  G.monsters = [];
  const b = spawnMonster('boss', G.world.bossArena.x1 + 420, GROUND_Y);
  if (!b) return;
  b.intro = 1.2;
  G.boss = b;
  Audio2.sfx('boss');
  G.shake = 14;
  showBanner(T('bossName'), T('bossIncoming'), 2.2);
}

function updateBoss(m, dt) {
  const f = G.father;
  const standoff = f.x + 150;
  m.x += (standoff - m.x) * Math.min(1, dt * 1.1);
  m.y = GROUND_Y;
  const hpPct = m.hp / m.maxHp;
  const phase = hpPct > 0.66 ? 1 : hpPct > 0.33 ? 2 : 3;
  if (phase !== m.phase) {
    m.phase = phase;
    G.shake = 12;
    Audio2.sfx('boss');
    burst(m.x, m.y - 80, m.def.color, 18);
  }

  m.attackCd -= dt;
  if (m.attackCd <= 0) {
    if (m.phase === 1 || m.phase === 2) {
      m.attackCd = 3.2;
      G.shake = Math.max(G.shake, 10);
      Audio2.sfx('slam');
      ring(m.x - 90, GROUND_Y, 120, '#c9a0ff');
      for (const k of G.army) if (Math.abs(k.x - (m.x - 90)) < 120) killKitten(k, 'boss');
      if (Math.abs(f.x - (m.x - 90)) < 120 && f.onGround) hurtFather(1, false);
    } else {
      m.attackCd = 2.4;
      m.state = 'suck';
      m.t = 0;
    }
  }

  if (m.phase >= 2) {
    m.spawnCd -= dt;
    if (m.spawnCd <= 0) {
      m.spawnCd = 15;
      const pool = ['crawler', 'springer', 'thorny'];
      for (let i = 0; i < 6; i++) {
        const mm = spawnMonster(pick(pool), m.x - 140 - i * 40, GROUND_Y);
        if (mm) mm.intro = 0.3;
      }
    }
  }

  if (m.state === 'suck') {
    m.t += dt;
    for (const k of G.army) {
      const dx = m.x - 160 - k.x, dy = (m.y - 60) - k.y;
      const d = Math.hypot(dx, dy) || 1;
      k.x += dx / d * 220 * dt;
      k.y += dy / d * 160 * dt;
      if (d < 60) killKitten(k, 'boss');
    }
    if (Math.abs(f.x - (m.x - 160)) < 90) f.x -= 90 * dt;
    if (m.t > 2.2) m.state = 'walk';
  }
}

function onBossDead() {
  G.gateOpen = true;
  G.arena = false;
  Audio2.sfx('levelDone');
  setTimeout(() => { if (G.state === 'playing') completeLevel(); }, 700);
}

/* ------------------------------ waves & births ------------------------------ */
function updateWaves(dt) {
  const f = G.father;
  for (const w of G.world.waves) {
    if (w.spawned || f.x < w.x) continue;
    w.spawned = true;
    for (let i = 0; i < w.types.length; i++) {
      const type = w.types[i];
      const x = w.x + 620 + i * 90 + Math.random() * 120;
      spawnMonster(type, x);
    }
    showBanner(T('wave') + ' ' + (G.world.waves.indexOf(w) + 1), '', 1.3);
  }
}

function updateBirth(dt) {
  const f = G.father;
  if (!G.birth) {
    for (const fem of G.world.females) {
      if (fem.used || fem.phase !== 'wait') continue;
      if (f.x > fem.x - 420 && f.x < fem.x + 200) {
        G.birth = { fem, phase: 'wait', t: 0, belly: 0, kittensLeft: 0, deliverT: 0 };
        G.checkpoint = { x: fem.x, power: f.power, colors: G.army.map(k => ({ color: k.color, pattern: k.pattern })), hearts: f.maxHearts };
        break;
      }
    }
  }
  if (!G.birth) return;
  const b = G.birth;
  b.t += dt;

  switch (b.phase) {
    case 'wait':
      if (Math.abs(f.x - b.fem.x) < 70 && f.y > GROUND_Y - 90) {
        b.phase = 'mate';
        b.t = 0;
        Audio2.sfx('mate');
        for (let i = 0; i < 8; i++) heartPuff(b.fem.x, GROUND_Y - 90);
      }
      break;
    case 'mate':
      b.fem.x = lerp(b.fem.x, f.x - 96, Math.min(1, dt * 5));
      if (b.t > 2) { b.phase = 'pregnant'; b.t = 0; }
      break;
    case 'pregnant': {
      b.fem.x = lerp(b.fem.x, f.x - 132, Math.min(1, dt * 3.2));
      b.belly = clamp(b.t / 20, 0, 1);
      if (b.t > 20) { b.phase = 'contract'; b.t = 0; }
      break;
    }
    case 'contract':
      b.fem.x = lerp(b.fem.x, f.x - 120, Math.min(1, dt * 3));
      if (b.t > 3) { b.phase = 'deliver'; b.t = 0; b.deliverT = 0; b.kittensLeft = 5; }
      break;
    case 'deliver':
      b.deliverT -= dt;
      if (b.deliverT <= 0 && b.kittensLeft > 0) {
        spawnKitten();
        b.kittensLeft--;
        b.deliverT = 0.4;
        Audio2.sfx('birth');
        heartPuff(b.fem.x, GROUND_Y - 40);
      }
      if (b.kittensLeft <= 0 && b.deliverT <= -0.6) {
        b.phase = 'wave';
        b.t = 0;
        G.stats.births++;
        Audio2.sfx('mate');
      }
      break;
    case 'wave':
      b.fem.x = lerp(b.fem.x, f.x - 320, Math.min(1, dt * 1.4));
      if (b.t > 2.2) {
        b.fem.used = true;
        b.fem.phase = 'gone';
        G.birth = null;
        syncHUD(true);
      }
      break;
  }
}

/* ------------------------------ effects ------------------------------ */
function puff(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    G.particles.push({ x, y, vx: rnd(-60, 60), vy: rnd(-80, -10), life: 0.5, max: 0.5, color, size: rnd(4, 9), type: 'dot' });
  }
}
function furBall(x, y, color) {
  G.particles.push({ x, y, vx: 0, vy: -60, life: 0.8, max: 0.8, color, size: 16, type: 'fur' });
  for (let i = 0; i < 5; i++) G.particles.push({ x, y, vx: rnd(-90, 90), vy: rnd(-140, -40), life: 0.7, max: 0.7, color, size: rnd(3, 7), type: 'dot' });
}
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28;
    G.particles.push({ x, y, vx: Math.cos(a) * rnd(60, 220), vy: Math.sin(a) * rnd(60, 200) - 60, life: 0.7, max: 0.7, color, size: rnd(4, 10), type: 'dot' });
  }
}
function ring(x, y, r, color) {
  G.particles.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, color, size: r, type: 'ring' });
}
function heartPuff(x, y) {
  G.particles.push({ x: x + rnd(-40, 40), y: y + rnd(-30, 10), vx: rnd(-20, 20), vy: rnd(-70, -30), life: 1.1, max: 1.1, color: '#ff6b8a', size: rnd(8, 14), type: 'heart' });
}
function clawPuff(x, y) {
  G.particles.push({ x, y, vx: 0, vy: -20, life: 0.2, max: 0.2, color: '#fff3c4', size: 26, type: 'claw' });
}
function floatText(x, y, text, color) {
  G.floaters.push({ x, y, text, color, life: 0.9, max: 0.9 });
}
function showBanner(title, sub, dur) {
  G.banner = { title, sub, t: dur || 1.6, max: dur || 1.6 };
}

/* ------------------------------ main update ------------------------------ */
function update(dt) {
  if (G.state !== 'playing') return;
  G.time += dt;
  G.levelTime += dt;
  G.shake = Math.max(0, G.shake - dt * 40);
  G.flash = Math.max(0, G.flash - dt * 3);

  updateFather(dt);
  updateArmy(dt);
  updateMonsters(dt);
  updateWaves(dt);
  updateBirth(dt);

  if (G.hintT > 0) G.hintT -= dt;
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  if (G.banner2) { G.banner2.t -= dt; if (G.banner2.t <= 0) G.banner2 = null; }

  // boss arena
  const wa = G.world.bossArena;
  if (wa && !G.arena && G.father.x >= wa.x1 && !G.boss) {
    G.arena = true;
    spawnBoss();
  }
  if (G.arena && G.father.x > wa.x1 + 200) G.father.x = wa.x1 + 200;

  // particles
  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'dot' || p.type === 'fur') p.vy += 600 * dt;
  }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const t of G.floaters) { t.life -= dt; t.y -= 40 * dt; }
  G.floaters = G.floaters.filter(t => t.life > 0);

  // camera
  const target = G.arena && wa
    ? wa.x1 + 260 - W * 0.5
    : G.father.x - W * 0.32;
  G.camX = lerp(G.camX, Math.max(0, target), Math.min(1, dt * 6));

  // level end
  if (!G.endless && G.father.x >= G.world.gateX) completeLevel();
  if (G.endless && G.father.x > G.world.length - 5000) G.world.length += 5000;

  syncHUD(false);
}

function completeLevel() {
  if (G.state !== 'playing') return;
  G.state = 'complete';
  Audio2.stopMusic();
  Audio2.sfx('levelDone');
  const score = Math.round(G.stats.maxArmy * 10 + G.stats.kills * 5 + G.father.power * 3);
  G.carryPower = G.father.power;
  if (G.level + 1 >= G.save.unlocked && G.level + 1 < 10) G.save.unlocked = G.level + 2;
  if (G.level === 9) G.save.unlocked = 10;
  if (score > G.save.best) G.save.best = score;
  persist();
  $('complete-title').textContent = T('levelDone') + ' ' + (G.level + 1);
  $('complete-stats').innerHTML =
    '<div class="stat"><b>' + G.stats.maxArmy + '</b><span>' + T('statArmy') + '</span></div>' +
    '<div class="stat"><b>' + G.father.power + '</b><span>' + T('statPower') + '</span></div>' +
    '<div class="stat"><b>' + Math.round(G.levelTime) + 's</b><span>' + T('statTime') + '</span></div>';
  $('btn-next').classList.toggle('hidden', G.level >= 9);
  showScreen('complete');
  $('hud').classList.add('hidden');
}
