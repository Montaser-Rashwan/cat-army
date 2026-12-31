/* ============================================================
   أبو القطط — rendering
   ============================================================ */

const OUTLINE = '#2b1d12';
let viewDpr = 1;

function beginFrame() {
  const vw = window.innerWidth, vh = window.innerHeight;
  ctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);
  ctx.clearRect(0, 0, vw, vh);
  ctx.fillStyle = '#0b0d13';
  ctx.fillRect(0, 0, vw, vh);
  ctx.save();
  ctx.translate(viewOffX, viewOffY);
  ctx.scale(viewScale, viewScale);
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();
}

function endFrame() {
  ctx.restore();
}

/* ---------------------------- shapes ---------------------------- */
function rr(x, y, w, h, r) {
  ctx.beginPath();
  const rad = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function ell(x, y, rx, ry, fill, stroke, lw) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function circ(x, y, r, fill, stroke, lw) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function tri(x1, y1, x2, y2, x3, y3, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke; ctx.stroke(); }
}

/* ---------------------------- cats ---------------------------- */
function drawCat(x, y, s, color, opts) {
  const o = opts || {};
  const stripe = o.stripe || '#00000022';
  const face = o.faceRight !== false ? 1 : -1;
  const t = o.t || 0;
  const run = o.running ? Math.sin(t * 18) : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineJoin = 'round';

  // shadow
  const shOff = o.shadowOffset || 0;
  ctx.globalAlpha = clamp(0.2 - shOff / 900, 0.05, 0.2);
  ell(0, 2 + shOff, 26 * (1 - shOff / 1200), 6, '#000');
  ctx.globalAlpha = 1;

  // tail
  ctx.beginPath();
  ctx.lineWidth = 9;
  ctx.strokeStyle = color;
  ctx.moveTo(-20, -26);
  ctx.quadraticCurveTo(-44, -34 + Math.sin(t * 6) * 8, -40, -58 + Math.sin(t * 6) * 6);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();

  // back legs
  ctx.fillStyle = color;
  rr(-14 + run * 4, -14, 9, 16, 4); ctx.fill();
  rr(8 - run * 4, -14, 9, 16, 4); ctx.fill();

  // body
  ell(0, -26, 22, 17, color, OUTLINE, 4);

  // stripes
  if (o.pattern === 'stripes' || o.pattern === 'stripesLight') {
    ctx.strokeStyle = stripe;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, -40); ctx.lineTo(-6, -14);
    ctx.moveTo(2, -42); ctx.lineTo(3, -13);
    ctx.moveTo(12, -39); ctx.lineTo(12, -16);
    ctx.stroke();
  } else if (o.pattern === 'spots') {
    ctx.fillStyle = stripe;
    circ(-8, -30, 4, stripe);
    circ(6, -22, 3.4, stripe);
    circ(12, -34, 3, stripe);
  } else if (o.pattern === 'socks') {
    ctx.fillStyle = '#ffffff';
    rr(-14 + run * 4, -6, 9, 8, 3); ctx.fill();
    rr(8 - run * 4, -6, 9, 8, 3); ctx.fill();
  }

  // front legs
  ctx.fillStyle = color;
  rr(-18 - run * 5, -16, 9, 17, 4); ctx.fill();
  rr(4 + run * 5, -16, 9, 17, 4); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-18 - run * 5, -1); ctx.lineTo(-9 - run * 5, -1);
  ctx.moveTo(4 + run * 5, -1); ctx.lineTo(13 + run * 5, -1); ctx.stroke();

  // head
  const hx = 6 * face, hy = -52;
  tri(hx - 16, hy - 8, hx - 6, hy - 30, hx + 2, hy - 10, color, OUTLINE, 3.6);
  tri(hx + 16, hy - 8, hx + 8, hy - 30, hx, hy - 10, color, OUTLINE, 3.6);
  ctx.fillStyle = '#f6a6b8';
  tri(hx - 12, hy - 12, hx - 7, hy - 24, hx - 2, hy - 13, '#f6a6b8');
  tri(hx + 12, hy - 12, hx + 8, hy - 24, hx + 3, hy - 13, '#f6a6b8');
  ell(hx, hy, 19, 17, color, OUTLINE, 4);

  // eyes
  if (o.dazed) {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 9, hy - 4); ctx.lineTo(hx - 3, hy + 2);
    ctx.moveTo(hx - 3, hy - 4); ctx.lineTo(hx - 9, hy + 2);
    ctx.moveTo(hx + 3, hy - 4); ctx.lineTo(hx + 9, hy + 2);
    ctx.moveTo(hx + 9, hy - 4); ctx.lineTo(hx + 3, hy + 2);
    ctx.stroke();
  } else {
    circ(hx - 6, hy - 2, 4.6, '#fff');
    circ(hx + 7, hy - 2, 4.6, '#fff');
    circ(hx - 5.4, hy - 1.4, 2.6, OUTLINE);
    circ(hx + 7.6, hy - 1.4, 2.6, OUTLINE);
  }
  // muzzle + nose
  ell(hx + 1, hy + 8, 8, 6, '#ffffffaa');
  tri(hx - 2, hy + 6, hx + 4, hy + 6, hx + 1, hy + 10, '#e8899b', null);
  // whiskers
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(hx + 8, hy + 6); ctx.lineTo(hx + 20, hy + 3);
  ctx.moveTo(hx + 8, hy + 9); ctx.lineTo(hx + 20, hy + 11);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

/* ---------------------------- monsters ---------------------------- */
function drawMonster(m, camX) {
  const x = m.x - camX;
  if (x < -160 || x > W + 160) return;
  const s = m.intro > 0 ? clamp(1 - m.intro / 0.5, 0.2, 1) : 1;
  ctx.save();
  ctx.translate(x, m.y);
  ctx.scale(s, s);
  if (m.hitFlash > 0) ctx.globalAlpha = 0.75;
  ctx.lineJoin = 'round';

  ctx.globalAlpha *= 0.2;
  ell(0, 2, 26, 6, '#000');
  ctx.globalAlpha = m.hitFlash > 0 ? 0.75 : 1;

  switch (m.type) {
    case 'thorny': {
      const spikes = m.spikesUp;
      // legs
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5;
      for (let i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.moveTo(i * 10, -14);
        ctx.lineTo(i * 13, -1);
        ctx.stroke();
      }
      // spikes behind body
      if (spikes) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const cx = Math.cos(a) * 30, cy = -30 + Math.sin(a) * 26;
          tri(cx - 7, cy + 2, cx + 7, cy + 2, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, '#efe6ff', OUTLINE, 2.4);
        }
      }
      ell(0, -30, 27, 24, m.def.color, OUTLINE, 4);
      ell(-7, -34, 9, 7, '#ffffff33');
      circ(-9, -32, 6, '#fff'); circ(9, -32, 6, '#fff');
      circ(-8, -32, 3, OUTLINE); circ(10, -32, 3, OUTLINE);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -20, 9, 0.15, Math.PI - 0.15); ctx.stroke();
      break;
    }
    case 'crawler':
    case 'mini': {
      const wig = Math.sin(m.t * 14) * 3;
      ell(0, -14, 30, 13, m.def.color, OUTLINE, 4);
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(i * 10, -10);
        ctx.lineTo(i * 10 + wig * (i % 2 ? 1 : -1), 0);
        ctx.stroke();
      }
      circ(18, -20, 9, m.def.color, OUTLINE, 3);
      circ(21, -22, 3.4, '#fff'); circ(21.6, -22, 1.8, OUTLINE);
      ctx.fillStyle = '#fff';
      tri(14, -12, 22, -12, 18, -6, '#fff', OUTLINE, 2);
      break;
    }
    case 'flyer': {
      const flap = Math.sin(m.t * 14) * 0.5;
      ctx.save();
      ctx.translate(0, -30);
      ell(0, 0, 22, 18, m.def.color, OUTLINE, 4);
      ctx.save();
      ctx.rotate(-0.4 + flap);
      ell(-26, -6, 18, 8, m.def.dark, OUTLINE, 3);
      ctx.restore();
      ctx.save();
      ctx.rotate(0.4 - flap);
      ell(26, -6, 18, 8, m.def.dark, OUTLINE, 3);
      ctx.restore();
      circ(-7, -3, 4.6, '#fff'); circ(7, -3, 4.6, '#fff');
      circ(-6, -3, 2.2, OUTLINE); circ(8, -3, 2.2, OUTLINE);
      tri(-5, 8, 5, 8, 0, 14, '#ffcf6b', OUTLINE, 2);
      if (m.carried) {
        ctx.globalAlpha = 0.9;
        circ(0, 20, 8, m.carried, OUTLINE, 2.5);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      break;
    }
    case 'stone': {
      ctx.fillStyle = m.def.color;
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-34, 0); ctx.lineTo(-30, -44); ctx.lineTo(-12, -58);
      ctx.lineTo(14, -56); ctx.lineTo(32, -38); ctx.lineTo(34, 0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = m.def.dark;
      rr(-20, -40, 40, 12, 5); ctx.fill();
      circ(-10, -26, 5, '#ffe9a8'); circ(12, -26, 5, '#ffe9a8');
      circ(-10, -26, 2.4, OUTLINE); circ(12, -26, 2.4, OUTLINE);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(14, -10); ctx.stroke();
      break;
    }
    case 'springer': {
      const sq = clamp(1 + Math.sin(m.t * 8) * 0.08, 0.85, 1.15);
      ell(0, -20, 24 * sq, 22 / sq, m.def.color, OUTLINE, 4);
      circ(-8, -26, 6, '#fff'); circ(9, -26, 6, '#fff');
      circ(-7, -26, 3, OUTLINE); circ(10, -26, 3, OUTLINE);
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -12, 9, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      tri(-18, -44, -8, -44, -13, -56, '#ffe9a8', OUTLINE, 2.6);
      tri(8, -44, 18, -44, 13, -56, '#ffe9a8', OUTLINE, 2.6);
      break;
    }
    case 'boss': drawBossBody(m); break;
  }
  ctx.restore();

  // health bar for tough monsters
  if (m.maxHp > 40 && m.intro <= 0) {
    const w = m.type === 'boss' ? 260 : 70;
    const y = m.type === 'boss' ? m.y - 210 : m.y - 90;
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    rr(x - w / 2, y, w, 10, 5); ctx.fill();
    ctx.fillStyle = m.type === 'boss' ? '#c98bff' : '#ff8a5b';
    rr(x - w / 2, y, w * clamp(m.hp / m.maxHp, 0, 1), 10, 5); ctx.fill();
  }
  // name label on first appearance
  if (m.labelT > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(m.labelT, 0, 1);
    ctx.font = '700 20px system-ui, "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,12,18,.8)';
    const label = T(m.def.name);
    const tw = ctx.measureText(label).width + 24;
    rr(x - tw / 2, m.y - 128, tw, 34, 10); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, x, m.y - 105);
    ctx.restore();
  }
}

function drawBossBody(m) {
  const s = 1.42;
  ctx.save();
  ctx.scale(s, s);
  const breathe = 1 + Math.sin(m.t * 2) * 0.035;
  const angry = m.phase >= 3;

  // aura when enraged
  if (angry) {
    ctx.globalAlpha = 0.22 + Math.sin(m.t * 6) * 0.06;
    circ(0, -70, 118, '#ff4d6d');
    ctx.globalAlpha = 1;
  }

  // tail
  ctx.beginPath();
  ctx.lineWidth = 16;
  ctx.strokeStyle = m.def.dark;
  ctx.moveTo(-58, -34);
  ctx.quadraticCurveTo(-110, -20, -96, -78);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();

  // body
  ell(0, -58 * breathe, 74, 62 * breathe, m.def.color, OUTLINE, 4);
  // belly patch
  ctx.globalAlpha = 0.5;
  ell(0, -42, 50, 40, '#8a5f96');
  ctx.globalAlpha = 1;

  // mane of horns
  for (let i = -3; i <= 3; i++) {
    const hx = i * 20;
    const hy = -110 + Math.abs(i) * 6;
    tri(hx - 9, hy + 10, hx + 9, hy + 10, hx, hy - 26 + Math.abs(i) * 3, i % 2 ? '#c9a0ff' : '#efe6ff', OUTLINE, 3);
  }

  // eyes
  ctx.fillStyle = '#ffe45e';
  ell(-26, -76, 17, 15, '#ffe45e', OUTLINE, 3.5);
  ell(26, -76, 17, 15, '#ffe45e', OUTLINE, 3.5);
  circ(-22, -76, 7, OUTLINE);
  circ(30, -76, 7, OUTLINE);
  // brows
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-44, -96); ctx.lineTo(-14, -88);
  ctx.moveTo(44, -96); ctx.lineTo(14, -88);
  ctx.stroke();

  // mouth
  const open = angry ? 34 : 18;
  ctx.fillStyle = '#2a0d18';
  rr(-36, -50, 72, open, 12); ctx.fill();
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = '#fff';
  for (let i = -2; i <= 2; i++) {
    tri(i * 14 - 5, -50, i * 14 + 5, -50, i * 14, -50 + 12, '#fff', OUTLINE, 1.6);
    tri(i * 14 - 5, -50 + open, i * 14 + 5, -50 + open, i * 14, -50 + open - 11, '#fff', OUTLINE, 1.6);
  }
  // arms out to the sides
  ell(-86, -50, 28, 17, m.def.dark, OUTLINE, 4);
  ell(86, -50, 28, 17, m.def.dark, OUTLINE, 4);
  for (let i = -1; i <= 1; i++) {
    tri(-110 + i * 8, -62, -96 + i * 8, -64, -104 + i * 8, -80, '#efe6ff', OUTLINE, 2);
    tri(96 + i * 8, -64, 110 + i * 8, -62, 104 + i * 8, -80, '#efe6ff', OUTLINE, 2);
  }
  // feet
  ell(-34, -6, 24, 10, m.def.dark, OUTLINE, 3.5);
  ell(34, -6, 24, 10, m.def.dark, OUTLINE, 3.5);
  ctx.restore();
}

/* ---------------------------- world ---------------------------- */
function drawSky(zone) {
  const z = ZONES[zone] || ZONES[0];
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, z.sky[0]);
  g.addColorStop(1, z.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND_Y + 4);

  // sun
  ctx.save();
  ctx.globalAlpha = 0.85;
  circ(1010, 130, 62, '#fff4c2');
  ctx.globalAlpha = 0.35;
  circ(1010, 130, 92, '#fff4c2');
  ctx.restore();

  // clouds (slow parallax)
  const off = -(G.camX * 0.06) % 1600;
  ctx.fillStyle = 'rgba(255,255,255,.82)';
  for (let i = -1; i < 3; i++) {
    const bx = off + i * 560 + 90;
    cloud(bx, 110, 1);
    cloud(bx + 240, 200, 0.72);
  }
}

function cloud(x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 34 * s, 0, Math.PI * 2);
  ctx.arc(x + 40 * s, y + 6 * s, 26 * s, 0, Math.PI * 2);
  ctx.arc(x - 38 * s, y + 8 * s, 24 * s, 0, Math.PI * 2);
  ctx.arc(x + 8 * s, y - 18 * s, 26 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawParallax(zone, camX) {
  const z = ZONES[zone] || ZONES[0];
  const p1 = -(camX * 0.12) % 900;
  const p2 = -(camX * 0.3) % 560;

  // far hills
  ctx.globalAlpha = 0.55;
  for (let i = -1; i < 3; i++) {
    const bx = p1 + i * 900;
    ctx.fillStyle = z.hill2;
    ctx.beginPath();
    ctx.moveTo(bx - 60, GROUND_Y);
    ctx.quadraticCurveTo(bx + 210, GROUND_Y - 250, bx + 470, GROUND_Y);
    ctx.quadraticCurveTo(bx + 690, GROUND_Y - 180, bx + 960, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // near layer
  for (let i = -1; i < 4; i++) {
    const bx = p2 + i * 560;
    ctx.fillStyle = z.hill;
    ctx.strokeStyle = 'rgba(20,40,25,.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 40, GROUND_Y);
    ctx.quadraticCurveTo(bx + 130, GROUND_Y - 170, bx + 330, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (zone === 1) {
      // pine
      ctx.fillStyle = '#3a5c40';
      for (let k = 0; k < 3; k++) {
        tri(bx + 120, GROUND_Y - 110 - k * 58, bx + 70 + k * 6, GROUND_Y - 60 - k * 58,
            bx + 170 - k * 6, GROUND_Y - 60 - k * 58, '#3a5c40');
      }
      ctx.fillStyle = '#5b3a22';
      rr(bx + 113, GROUND_Y - 62, 14, 62, 3); ctx.fill();
      // bush
      circ(bx + 40, GROUND_Y - 18, 26, '#4a8a55');
      circ(bx + 68, GROUND_Y - 12, 20, '#4a8a55');
    } else if (zone === 2) {
      // mountain peak with snow
      ctx.fillStyle = z.hill;
      tri(bx + 60, GROUND_Y, bx + 200, GROUND_Y - 300, bx + 350, GROUND_Y, z.hill);
      tri(bx + 200, GROUND_Y - 300, bx + 168, GROUND_Y - 226, bx + 236, GROUND_Y - 226, '#ffffff');
      tri(bx + 300, GROUND_Y, bx + 400, GROUND_Y - 210, bx + 500, GROUND_Y, z.hill2);
    } else {
      circ(bx + 60, GROUND_Y - 16, 30, '#6ab05e');
      circ(bx + 96, GROUND_Y - 10, 22, '#6ab05e');
    }
  }
}

function drawGround(camX) {
  const z = ZONES[G.world.zone] || ZONES[0];
  const dirt = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  dirt.addColorStop(0, z.ground);
  dirt.addColorStop(1, '#1d2417');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);

  // grass top
  ctx.fillStyle = z.groundTop;
  ctx.fillRect(0, GROUND_Y, W, 18);
  ctx.fillStyle = '#ffffff22';
  ctx.fillRect(0, GROUND_Y, W, 4);

  // grass blades
  ctx.strokeStyle = z.groundTop;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const boff = -(camX % 46);
  for (let x = boff; x < W + 46; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.quadraticCurveTo(x + 5, GROUND_Y - 14, x + 12, GROUND_Y - 20);
    ctx.stroke();
  }

  // pebbles
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  const poff = -(camX % 180);
  for (let x = poff; x < W + 180; x += 180) {
    ell(x + 30, GROUND_Y + 70, 16, 8, 'rgba(0,0,0,.14)');
    ell(x + 110, GROUND_Y + 120, 22, 9, 'rgba(255,255,255,.05)');
  }

  // pits
  for (const p of G.world.pits) {
    const x1 = p.x1 - camX, x2 = p.x2 - camX;
    if (x2 < -50 || x1 > W + 50) continue;
    const g = ctx.createLinearGradient(0, GROUND_Y, 0, H);
    g.addColorStop(0, '#0a0c12');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(x1, GROUND_Y, x2 - x1, H - GROUND_Y);
    ctx.fillStyle = '#20242f';
    ctx.fillRect(x1 - 8, GROUND_Y, 8, H - GROUND_Y);
    ctx.fillRect(x2, GROUND_Y, 8, H - GROUND_Y);
  }

  // spikes
  for (const s of G.world.spikes) {
    const x1 = s.x1 - camX, x2 = s.x2 - camX;
    if (x2 < -50 || x1 > W + 50) continue;
    const n = Math.max(2, Math.round((x2 - x1) / 22));
    for (let i = 0; i < n; i++) {
      const bx = x1 + (i + 0.5) * ((x2 - x1) / n);
      tri(bx - 11, GROUND_Y, bx + 11, GROUND_Y, bx, GROUND_Y - 26, '#cfd6e4', OUTLINE, 2.4);
    }
  }

  // obstacles: wooden crates
  for (const o of G.world.obstacles) {
    const x = o.x - camX;
    if (x < -120 || x > W + 120) continue;
    const h = o.h, w = o.w;
    ctx.save();
    ctx.globalAlpha = 0.18;
    ell(x, GROUND_Y + 4, w * 0.6, 7, '#000');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#9a6b3f';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4;
    rr(x - w / 2, GROUND_Y - h, w, h, 7);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b5824f';
    rr(x - w / 2 + 6, GROUND_Y - h + 7, w - 12, h * 0.34, 4); ctx.fill();
    ctx.fillStyle = '#7d5330';
    rr(x - w / 2 + 6, GROUND_Y - h * 0.45, w - 12, h * 0.28, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(43,29,18,.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 6, GROUND_Y - h * 0.62);
    ctx.lineTo(x + w / 2 - 6, GROUND_Y - h * 0.62);
    ctx.stroke();
    ctx.restore();
  }

  // gate
  if (!G.endless) {
    const gx = G.world.gateX - camX;
    if (gx > -200 && gx < W + 200) {
      ctx.fillStyle = '#ffcf6b';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 5;
      rr(gx, GROUND_Y - 210, 26, 210, 8); ctx.fill(); ctx.stroke();
      rr(gx + 120, GROUND_Y - 210, 26, 210, 8); ctx.fill(); ctx.stroke();
      rr(gx - 6, GROUND_Y - 240, 158, 34, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a2a12';
      ctx.font = '700 22px system-ui, "Segoe UI", Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(T('gate'), gx + 73, GROUND_Y - 216);
    }
  }
}

/* ---------------------------- particles ---------------------------- */
function drawParticles(camX) {
  for (const p of G.particles) {
    const a = clamp(p.life / p.max, 0, 1);
    const x = p.x - camX;
    ctx.globalAlpha = a;
    if (p.type === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 6 * a;
      ctx.beginPath();
      ctx.arc(x, p.y, p.size * (1.2 - a * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'heart') {
      ctx.fillStyle = p.color;
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', x, p.y);
    } else if (p.type === 'fur') {
      circ(x, p.y, p.size, p.color, OUTLINE, 2);
      circ(x - 6, p.y - 6, p.size * 0.5, p.color);
      circ(x + 7, p.y - 4, p.size * 0.5, p.color);
    } else if (p.type === 'claw') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 9, p.y - 14);
        ctx.lineTo(x + i * 9 + 6, p.y + 12);
        ctx.stroke();
      }
    } else {
      circ(x, p.y, p.size * a, p.color);
    }
  }
  ctx.globalAlpha = 1;

  for (const t of G.floaters) {
    const a = clamp(t.life / t.max, 0, 1);
    ctx.globalAlpha = a;
    ctx.font = '800 24px system-ui, "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillText(t.text, t.x - camX + 1, t.y + 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x - camX, t.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------------------------- scene ---------------------------- */
function drawScene() {
  if (!G.world) return;
  const camX = G.camX;
  const sh = G.shake;
  ctx.save();
  if (sh > 0.2) ctx.translate(rnd(-sh, sh), rnd(-sh, sh));

  drawSky(G.world.zone);
  drawParallax(G.world.zone, camX);
  drawGround(camX);

  // females waiting
  for (const fem of G.world.females) {
    if (fem.used) continue;
    const x = fem.x - camX;
    if (x < -120 || x > W + 120) continue;
    const b = G.birth;
    const belly = b && b.fem === fem ? b.belly : 0;
    ctx.save();
    ctx.translate(x, GROUND_Y);
    // heart above head
    if (!b || b.fem !== fem) {
      const bob = Math.sin(G.time * 3) * 6;
      ctx.fillStyle = '#ff6b8a';
      ctx.font = '28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', 0, -120 + bob);
    }
    drawCat(0, 0, 1, fem.color, { faceRight: false, pattern: 'stripes', stripe: '#00000022', t: G.time, running: false });
    if (b && b.fem === fem && b.phase === 'wave') {
      const wave = Math.sin(G.time * 10) * 0.5;
      ctx.save();
      ctx.translate(-10, -58);
      ctx.rotate(-0.6 + wave);
      ctx.strokeStyle = fem.color;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, -14); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#ff6b8a';
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', 6, -126 + Math.sin(G.time * 4) * 5);
    }
    if (belly > 0) {
      const s = 1 + belly * 0.55;
      ctx.globalAlpha = 0.95;
      ell(-2, -22, 20 * s, 15 * s, fem.color, OUTLINE, 3.5);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  for (const m of G.monsters) drawMonster(m, camX);

  // army
  for (let i = G.army.length - 1; i >= 0; i--) {
    const k = G.army[i];
    const x = k.x - camX;
    if (x < -80 || x > W + 80) continue;
    const bob = Math.sin(k.wobble) * 2;
    const lungeX = k.lunge > 0 ? Math.sin(k.lunge * Math.PI) * 14 : 0;
    drawCat(x + lungeX, k.y + bob, 0.62, k.color, {
      pattern: k.pattern,
      stripe: '#00000026',
      t: G.time + i,
      running: true,
      faceRight: true,
      shadowOffset: Math.max(0, GROUND_Y - k.y)
    });
  }

  // father
  const f = G.father;
  const fx = f.x - camX;
  const scale = 1 + Math.min(0.6, f.power * 0.02);
  const inv = f.invuln > 0 && Math.floor(G.time * 12) % 2 === 0;
  if (!inv) {
    drawCat(fx, f.y, scale, FATHER_COLOR, {
      pattern: 'stripes',
      stripe: FATHER_STRIPE,
      t: G.time,
      running: f.onGround,
      faceRight: true,
      dazed: f.dazed > 0,
      shadowOffset: GROUND_Y - f.y
    });
    if (f.dazed > 0) {
      for (let i = 0; i < 3; i++) {
        const a = G.time * 4 + i * 2.1;
        const sx = fx + Math.cos(a) * 34;
        const sy = f.y - 96 * scale + Math.sin(a) * 12;
        ctx.fillStyle = '#ffd166';
        ctx.font = '22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('★', sx, sy);
      }
    }
    if (f.roaring) {
      ctx.strokeStyle = 'rgba(255,207,107,.75)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(fx, f.y - 45 * scale, 90 + Math.sin(G.time * 12) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // slam trail
  if (f.slamming) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#ffd166';
    rr(fx - 14, f.y - 260, 28, 240, 12); ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawParticles(camX);
  ctx.restore();

  // arena frame vignette
  if (G.arena) {
    ctx.globalAlpha = 0.25;
    const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 720);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(60,0,40,.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  if (G.flash > 0) {
    ctx.fillStyle = 'rgba(255,60,60,' + (G.flash * 0.5) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

function drawOverlayText() {
  const pack = I18N[G.lang];
  // banner
  const b = G.banner;
  if (b) {
    const a = clamp(b.t / 0.4, 0, 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,12,18,.72)';
    rr(W / 2 - 260, 120, 520, b.sub ? 108 : 74, 16); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 34px system-ui, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(b.title, W / 2, 170);
    if (b.sub) {
      ctx.fillStyle = '#e7ecf7';
      ctx.font = '600 20px system-ui, "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(b.sub, W / 2, 205);
    }
    ctx.globalAlpha = 1;
  }
  // hint
  if (G.hint && G.hintT > 0) {
    ctx.globalAlpha = clamp(G.hintT / 2, 0, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,12,18,.7)';
    rr(W / 2 - 240, H - 96, 480, 52, 14); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 20px system-ui, "Segoe UI", Tahoma, sans-serif';
    ctx.fillText(T(G.hint), W / 2, H - 62);
    ctx.globalAlpha = 1;
  }
}

/* ---------------------------- HUD ---------------------------- */
const hudCache = { hearts: -1, army: -1, power: -1, level: '', prog: -1 };

function syncHUD(force) {
  const f = G.father;
  if (!f) return;
  if (force || hudCache.hearts !== f.hearts) {
    hudCache.hearts = f.hearts;
    $('hearts-val').textContent = '♥'.repeat(Math.max(0, f.hearts)) + '·'.repeat(Math.max(0, f.maxHearts - f.hearts));
  }
  if (force || hudCache.army !== G.army.length) {
    hudCache.army = G.army.length;
    $('army-val').textContent = G.army.length + '/' + MAX_ARMY;
  }
  if (force || hudCache.power !== f.power) {
    hudCache.power = f.power;
    $('power-val').textContent = f.power + '/' + POWER_CAP;
  }
  const lvlTxt = T('level') + ' ' + (G.level + 1) + ' · ' + T('zone' + (G.world.zone + 1));
  if (force || hudCache.level !== lvlTxt) {
    hudCache.level = lvlTxt;
    $('level-val').textContent = lvlTxt;
  }
  const pct = G.endless ? 0 : clamp(f.x / G.world.gateX, 0, 1) * 100;
  if (force || Math.abs(hudCache.prog - pct) > 0.4) {
    hudCache.prog = pct;
    $('progress-fill').style.width = pct + '%';
  }
}

let menuClock = 0;

function drawMenuScene() {
  menuClock += 1 / 60;
  const cam = menuClock * 70;
  drawSky(0);
  drawParallax(0, cam);
  const z = ZONES[0];
  const dirt = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  dirt.addColorStop(0, z.ground);
  dirt.addColorStop(1, '#1d2417');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = z.groundTop;
  ctx.fillRect(0, GROUND_Y, W, 18);
  ctx.strokeStyle = z.groundTop;
  ctx.lineWidth = 4;
  const boff = -(cam % 46);
  for (let x = boff; x < W + 46; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.quadraticCurveTo(x + 5, GROUND_Y - 14, x + 12, GROUND_Y - 20);
    ctx.stroke();
  }

  const fx = W * 0.9;
  const bob = Math.sin(menuClock * 8) * 3;
  for (let i = 3; i >= 0; i--) {
    drawCat(fx - 56 - i * 44, GROUND_Y + Math.sin(menuClock * 8 + i) * 2, 0.64,
      KITTEN_COLORS[(i * 3 + 1) % KITTEN_COLORS.length],
      { pattern: KITTEN_PATTERNS[i % 3], stripe: '#00000026', t: menuClock + i, running: true });
  }
  drawCat(fx, GROUND_Y + bob, 1.12, FATHER_COLOR, {
    pattern: 'stripes', stripe: FATHER_STRIPE, t: menuClock, running: true
  });
}

function render() {
  beginFrame();
  const attract = G.state === 'menu' || G.state === 'levels' || G.state === 'howto' || G.state === 'victory';
  if (attract || !G.world || !G.father) drawMenuScene();
  else drawScene();
  if (G.state === 'playing' || G.state === 'paused') drawOverlayText();
  endFrame();
}
