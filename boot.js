/* ============================================================
   أبو القطط — boot, loop, rotate handling, debug hooks
   ============================================================ */

let lastT = 0;
let loopPaused = false;
let rotateVisible = false;

function isPortraitPhone() {
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  return coarse && window.innerHeight > window.innerWidth * 1.02 && window.innerWidth < 900;
}

function checkRotate() {
  const need = isPortraitPhone() && (G.state === 'playing' || G.state === 'paused');
  const el = document.getElementById('rotate');
  if (need !== rotateVisible) {
    rotateVisible = need;
    el.classList.toggle('hidden', !need);
  }
}

function stepFrame(dt) {
  if (G.state === 'playing' && !rotateVisible) update(dt);
}

function loop(ts) {
  requestAnimationFrame(loop);
  if (loopPaused) { lastT = ts; return; }
  if (!lastT) lastT = ts;
  let dt = (ts - lastT) / 1000;
  lastT = ts;
  if (dt > 0.05) dt = 0.05;
  if (dt < 0) dt = 0;
  checkRotate();
  stepFrame(dt);
  render();
}

window.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'playing') pauseGame();
});

window.addEventListener('blur', () => {
  if (G.state === 'playing') { Input.reset(); }
});

/* ---- boot ---- */
loadSave();
applyLang();
resize();
viewDpr = Math.min(window.devicePixelRatio || 1, 2);
showScreen('menu');
requestAnimationFrame(loop);

/* ---- debug / test hooks ---- */
window.__G = {
  get state() { return G.state; },
  get level() { return G.level; },
  G,
  start(n, endless) { startLevel(n || 0, endless); },
  advance(seconds) {
    const step = 1 / 60;
    for (let t = 0; t < seconds; t += step) stepFrame(step);
    render();
  },
  hold(kind, on) {
    if (kind === 'jump') { Input.jumpHeld = on; if (on) Input.jumpPressed = true; }
    if (kind === 'roar') { Input.roarHeld = on; }
    if (kind === 'slam' && on) Input.slamPressed = true;
  },
  tap() { Input.jumpPressed = true; Input.jumpHeld = true; },
  release() { Input.jumpHeld = false; Input.roarHeld = false; },
  pauseLoop(v) { loopPaused = !!v; },
  snapshot() {
    const f = G.father;
    return {
      state: G.state, level: G.level, endless: G.endless,
      fx: f ? Math.round(f.x) : null, fy: f ? Math.round(f.y) : null,
      hearts: f ? f.hearts : null, maxHearts: f ? f.maxHearts : null,
      power: f ? f.power : null, army: G.army.length,
      monsters: G.monsters.length, kills: G.stats.kills,
      births: G.stats.births, arena: G.arena, camX: Math.round(G.camX),
      time: Math.round(G.levelTime), gate: G.world ? G.world.gateX : null,
      boss: G.boss ? Math.round(G.boss.hp) : null,
      banner: G.banner ? G.banner.title : null
    };
  },
  god(on) { window.__god = !!on; },
  killAll() { G.monsters.slice().forEach(m => killMonster(m, 'test')); },
  hurt(n) { G.father.invuln = 0; hurtFather(n || 1, false); },
  skipTo(x) { G.father.x = x; G.camX = Math.max(0, x - W * 0.32); },
  forceBirth() {
    const fem = G.world.females.find(f => !f.used);
    if (fem) { G.father.x = fem.x - 40; G.birth = null; }
  },
  setPower(p) { G.father.power = p; G.father.maxHearts = maxHeartsFor(p); G.father.hearts = G.father.maxHearts; syncHUD(true); },
  spawn(type, x) { return spawnMonster(type, x || (G.father.x + 300)); },
  scan() {
    const f = G.father;
    const ahead = (arr, getX) => {
      let best = Infinity;
      for (const it of arr) { const x = getX(it) - f.x; if (x > -20 && x < best) best = x; }
      return best === Infinity ? null : Math.round(best);
    };
    return {
      monster: ahead(G.monsters.filter(m => !m.dead && m.type !== 'flyer'), m => m.x - 30),
      flyer: ahead(G.monsters.filter(m => !m.dead && m.type === 'flyer'), m => m.x),
      obstacle: ahead(G.world.obstacles, o => o.x - 26),
      pit: ahead(G.world.pits, p => p.x1),
      spike: ahead(G.world.spikes, s => s.x1),
      onGround: f.onGround, female: ahead(G.world.females.filter(x => !x.used), x => x.x),
      gate: G.world.gateX - f.x
    };
  },
  giveArmy(n) { for (let i = 0; i < (n || 10); i++) spawnKitten(); return G.army.length; },
  clearWaves() { G.world.waves.forEach(w => { w.spawned = true; }); },
  openBoss() {
    if (!G.world.bossArena) return false;
    G.father.x = G.world.bossArena.x1 - 10;
    G.camX = G.world.bossArena.x1 - W * 0.5 + 260;
    return true;
  }
};
