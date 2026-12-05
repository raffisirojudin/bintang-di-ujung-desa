/* ============================================================
   Rendering — world, title scenery, sunset ending, self-test page.
   ============================================================ */
'use strict';

function hashN(x, y) { return Gfx.hash(x, y); }

function getCamera() {
  const map = G.map;
  const mw = map.w * TILE;
  const mh = map.h * TILE;
  let x, y;
  if (mw <= VW) x = (mw - VW) / 2;
  else x = clamp(G.player.x - VW / 2, 0, mw - VW);
  if (mh <= VH) y = (mh - VH) / 2;
  else y = clamp(G.player.y - VH / 2 - 6, 0, mh - VH);
  return { x: Math.round(x), y: Math.round(y) };
}

function render(t) {
  if (G.scene === 'title') {
    renderTitle(t);
    return;
  }
  if (G.scene === 'ending') {
    renderEnding(t);
    return;
  }
  if (G.scene === 'test') {
    renderTestResults();
    return;
  }
  renderWorld(t);
}

/* ============================================================
   WORLD
   ============================================================ */
function renderWorld(t) {
  const map = G.map;
  const cam = getCamera();
  const waterFrame = Math.floor(t * 2.4) % 2;

  ctx.fillStyle = '#0b0c14';
  ctx.fillRect(0, 0, VW, VH);

  const tx0 = Math.floor(cam.x / TILE);
  const tx1 = Math.ceil((cam.x + VW) / TILE);
  const ty0 = Math.floor(cam.y / TILE);
  const ty1 = Math.ceil((cam.y + VH) / TILE);

  for (let ty = ty0; ty <= ty1; ty++) {
    for (let tx = tx0; tx <= tx1; tx++) {
      if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) continue;
      const ch = map.tiles[ty][tx];
      if (!ch) continue;
      const frame = (ch === 'w' || ch === 'b') ? waterFrame : 0;
      ctx.drawImage(Gfx.tile(ch, tx, ty, frame), tx * TILE - cam.x, ty * TILE - cam.y);
    }
  }

  // little room framing when the map is smaller than the viewport
  if (map.w * TILE < VW || map.h * TILE < VH) {
    ctx.strokeStyle = 'rgba(6,6,12,0.9)';
    ctx.lineWidth = 4;
    ctx.strokeRect(cam.x - 2, cam.y - 2, map.w * TILE + 4, map.h * TILE + 4);
  }

  drawProps(cam, t, true);
  drawProps(cam, t, false);
  drawItems(cam, t);
  drawEntities(cam, t);
  drawQuestMarks(cam, t);

  // map tint
  if (map.ambient === 'forest') {
    ctx.fillStyle = 'rgba(22,56,40,0.10)';
    ctx.fillRect(0, 0, VW, VH);
  } else if (map.ambient === 'home') {
    ctx.fillStyle = 'rgba(255,182,110,0.05)';
    ctx.fillRect(0, 0, VW, VH);
  } else {
    ctx.fillStyle = 'rgba(255,198,120,0.025)';
    ctx.fillRect(0, 0, VW, VH);
  }

  drawAmbient(cam, t);
  ctx.drawImage(Gfx.getVignette(), 0, 0);
  drawLampGlow(cam, t);

  if (G.target && !G.dialog.open) drawBubble(cam, t);

  const a = fadeAlpha();
  if (a > 0.001) {
    ctx.fillStyle = 'rgba(8,7,14,' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
}

function drawProps(cam, t, rugs) {
  const list = G.map.props
    .filter((p) => (rugs ? p.type === 'rug' : p.type !== 'rug'))
    .slice()
    .sort((a, b) => (a.ty + (a.th || 1)) - (b.ty + (b.th || 1)));
  for (const p of list) {
    let frame = 0;
    if (p.gate) frame = G.flags.gateOpen ? 1 : 0;
    const img = Gfx.prop(p.type, frame);
    const rise = p.rise || 0;
    ctx.drawImage(img, Math.round(p.tx * TILE - cam.x), Math.round(p.ty * TILE - cam.y - rise));
  }
}

function drawItems(cam, t) {
  for (let i = 0; i < G.map.items.length; i++) {
    const item = G.map.items[i];
    if (item.taken) continue;
    if (item.requires && !G.flags[item.requires]) continue;
    const bob = Math.sin(t * 2.6 + i * 1.7) * 1.3;
    const sx = Math.round(item.x - 8 - cam.x);
    const sy = Math.round(item.y - 14 + bob - cam.y);

    if (item.id !== 'letter') {
      ctx.fillStyle = 'rgba(22,18,20,0.24)';
      ctx.beginPath();
      ctx.ellipse(item.x - cam.x, item.y + 1 - cam.y, 7, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (item.id === 'lantern') {
      const g = ctx.createRadialGradient(item.x - cam.x, item.y - 6 - cam.y, 1, item.x - cam.x, item.y - 6 - cam.y, 20 + Math.sin(t * 3) * 2);
      g.addColorStop(0, 'rgba(255,206,110,0.30)');
      g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(item.x - cam.x - 26, item.y - cam.y - 32, 52, 52);
    }

    ctx.drawImage(Gfx.item(item.icon), sx, sy);

    // sparkle
    const phase = (t * 0.7 + i * 0.41) % 1;
    if (phase < 0.42) {
      const a = Math.sin((phase / 0.42) * Math.PI);
      const px = Math.round(item.x - cam.x + 8);
      const py = Math.round(item.y - cam.y - 17);
      ctx.fillStyle = 'rgba(255,244,200,' + (a * 0.9).toFixed(2) + ')';
      ctx.fillRect(px, py, 2, 1);
      ctx.fillRect(px + 1, py - 1, 1, 3);
    }
  }
}

function drawEntities(cam, t) {
  const list = [];
  for (const n of G.map.npcs) {
    if (n.hidden) continue;
    list.push({ kind: 'npc', ref: n, y: n.y });
  }
  list.push({ kind: 'player', y: G.player.y });
  list.sort((a, b) => a.y - b.y);

  for (const e of list) {
    const x = e.kind === 'npc' ? e.ref.x : G.player.x;
    const y = e.kind === 'npc' ? e.ref.y : G.player.y;

    ctx.fillStyle = 'rgba(22,17,26,0.26)';
    ctx.beginPath();
    ctx.ellipse(x - cam.x, y + 1 - cam.y, 7.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    let img;
    let bob = 0;
    if (e.kind === 'npc') {
      const n = e.ref;
      bob = Math.sin(t * 1.7 + n.phase) > 0.2 ? 0 : 1;
      img = Gfx.character(n.id, n.dir, 0);
    } else {
      const walkFrame = G.player.moving ? Math.floor(G.player.walkT * 7) % 2 : 0;
      bob = G.player.moving ? walkFrame : 0;
      img = Gfx.character('player', G.player.dir, walkFrame);
    }
    ctx.drawImage(img, Math.round(x - 8 - cam.x), Math.round(y - 20 - cam.y) - bob);
  }
}

function drawQuestMarks(cam, t) {
  const f = G.flags;
  for (const n of G.map.npcs) {
    let active = false;
    if (n.id === 'budi') active = f.letterTaken && !f.budiDone;
    else if (n.id === 'sari') active = f.budiDone && !f.sariDone;
    else if (n.id === 'raka') active = f.sariDone && !f.rakaDone;
    if (!active) continue;

    const x = Math.round(n.x - cam.x);
    const y = Math.round(n.y - 32 - cam.y - Math.abs(Math.sin(t * 3 + n.phase)) * 2);

    ctx.fillStyle = 'rgba(21,14,24,0.9)';
    ctx.fillRect(x - 3, y - 2, 7, 13);
    ctx.fillStyle = '#f7d97e';
    ctx.fillRect(x - 1, y, 3, 6);
    ctx.fillRect(x - 1, y + 7, 3, 2);
    ctx.fillStyle = '#fff3c6';
    ctx.fillRect(x - 1, y, 1, 2);
    ctx.fillStyle = 'rgba(21,14,24,0.35)';
    ctx.fillRect(x - 3, y + 11, 7, 1);
  }
}

function drawBubble(cam, t) {
  const tg = G.target;
  if (!tg) return;
  const x = Math.round(tg.tipX - cam.x);
  const y = Math.round(tg.tipY - cam.y - Math.sin(t * 4) * 1.5);
  ctx.fillStyle = '#1a1222';
  ctx.fillRect(x - 6, y - 8, 13, 13);
  ctx.fillStyle = '#f8edd4';
  ctx.fillRect(x - 5, y - 7, 11, 11);
  ctx.fillStyle = '#1a1222';
  ctx.fillRect(x - 2, y + 5, 5, 2);
  ctx.fillStyle = '#f8edd4';
  ctx.fillRect(x - 2, y + 4, 4, 2);
  ctx.fillStyle = '#b5453c';
  ctx.fillRect(x - 1, y - 5, 2, 4);
  ctx.fillRect(x - 1, y + 1, 2, 2);
}

function drawAmbient(cam, t) {
  const mapId = G.mapId;
  if (mapId === 'home') return;
  let count = 14;
  let color = '255,228,170';
  if (mapId === 'forest') {
    count = 22;
    color = '214,244,168';
  }
  for (let i = 0; i < count; i++) {
    const baseX = hashN(i + 1, 31) * 360;
    const baseY = hashN(i + 7, 57) * 200;
    const x = ((baseX + Math.sin(t * 0.32 + i * 1.7) * 16 + t * 5) % 360 + 360) % 360 - 20;
    const y = ((baseY + Math.cos(t * 0.26 + i * 2.1) * 12) % 200 + 200) % 200 - 10;
    const a = 0.10 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 2.3));
    ctx.fillStyle = 'rgba(' + color + ',' + a.toFixed(3) + ')';
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
}

function drawLampGlow(cam, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of G.map.props) {
    if (p.type !== 'lamp') continue;
    const cx = p.tx * TILE + 8 - cam.x;
    const cy = p.ty * TILE - 7 - cam.y;
    const flicker = 0.9 + 0.1 * Math.sin(t * 5 + p.tx);
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 42);
    g.addColorStop(0, 'rgba(255,196,96,' + (0.16 * flicker).toFixed(3) + ')');
    g.addColorStop(0.5, 'rgba(255,170,70,' + (0.06 * flicker).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 44, cy - 44, 88, 88);
  }
  ctx.restore();
}

/* ============================================================
   TITLE SCENE
   ============================================================ */
function pixelDisc(cx, cy, r, color) {
  ctx.fillStyle = color;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) ctx.fillRect(cx + x, cy + y, 1, 1);
    }
  }
}

function drawSkyHill(baseY, color, amp, phase, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VH);
  for (let x = 0; x <= VW; x += 4) {
    const y = baseY + Math.sin(x * 0.021 + phase) * amp + Math.sin(x * 0.061 + phase * 1.7) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VW, VH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderTitle(t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, '#070919');
  sky.addColorStop(0.42, '#1b1938');
  sky.addColorStop(0.68, '#3a2a4c');
  sky.addColorStop(0.84, '#6b4052');
  sky.addColorStop(1, '#8d5751');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, VH);

  // stars
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(hashN(i + 1, 3) * VW);
    const y = Math.floor(hashN(i + 17, 11) * 118);
    const tw = 0.5 + 0.5 * Math.sin(t * (0.6 + hashN(i, 5) * 1.8) + i * 1.9);
    const a = (0.2 + hashN(i, 7) * 0.7) * Math.max(0.15, tw);
    ctx.fillStyle = 'rgba(255,243,208,' + a.toFixed(3) + ')';
    if (hashN(i, 21) > 0.9) {
      ctx.fillRect(x, y, 2, 2);
      ctx.fillStyle = 'rgba(255,243,208,' + (a * 0.5).toFixed(3) + ')';
      ctx.fillRect(x - 2, y + 1, 6, 1);
      ctx.fillRect(x + 1, y - 2, 1, 6);
    } else {
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // constellation
  const constellation = [[40, 30], [58, 22], [72, 40], [62, 55], [46, 52]];
  ctx.strokeStyle = 'rgba(255,235,180,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  constellation.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  });
  ctx.stroke();
  for (const p of constellation) {
    ctx.fillStyle = 'rgba(255,246,210,0.85)';
    ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
  }

  // moon glow + pixel moon
  const moonX = 258, moonY = 39;
  const glow = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 34);
  glow.addColorStop(0, 'rgba(255,235,180,0.24)');
  glow.addColorStop(1, 'rgba(255,230,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(moonX - 40, moonY - 40, 80, 80);
  pixelDisc(moonX, moonY, 13, '#f7e9c2');
  pixelDisc(moonX + 5, moonY - 3, 11, '#191732');
  ctx.fillStyle = 'rgba(230,215,170,0.55)';
  ctx.fillRect(moonX - 7, moonY + 2, 3, 2);
  ctx.fillRect(moonX - 2, moonY - 6, 2, 2);

  // shooting star
  const cycle = t % 7.5;
  if (cycle < 0.55) {
    const k = cycle / 0.55;
    ctx.strokeStyle = 'rgba(255,238,190,' + (0.7 * (1 - k)).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const sx = 60 + k * 60;
    const sy = 22 + k * 22;
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 18, sy - 8);
    ctx.stroke();
  }

  drawSkyHill(112, '#22213a', 7, 0.4);
  drawSkyHill(126, '#181a2e', 9, 1.9, 0.96);

  // sleeping village silhouettes
  drawHouseSil(48, 140, 24, 13, 9, '#0e1120', t, 0.2);
  drawHouseSil(82, 143, 18, 10, 7, '#0d0f1d', t, 1.9);
  drawHouseSil(152, 141, 22, 12, 8, '#0e1120', t, 3.1);
  drawHouseSil(196, 144, 16, 9, 6, '#0d0f1d', t, 4.4);
  drawTowerSil(280, 142, 9, 38, t);

  // tree silhouettes
  for (const [x, r] of [[20, 9], [36, 6], [110, 7], [122, 9], [240, 8], [314, 7]]) {
    ctx.fillStyle = '#0b0d19';
    ctx.fillRect(x - 1, 138, 2, 8);
    ctx.beginPath();
    ctx.arc(x, 132, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - r, 132, r * 2, 8);
  }

  // foreground hill
  drawSkyHill(150, '#0a0c18', 6, 2.7, 1);

  // fireflies
  for (let i = 0; i < 14; i++) {
    const x = (hashN(i, 44) * VW + Math.sin(t * 0.4 + i * 2) * 8 + 320) % 320;
    const y = 146 + hashN(i, 63) * 24 + Math.cos(t * 0.5 + i) * 2;
    const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.4));
    ctx.fillStyle = 'rgba(255,216,120,' + a.toFixed(2) + ')';
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    ctx.fillStyle = 'rgba(255,210,110,0.08)';
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
  }

  ctx.drawImage(Gfx.getVignette(), 0, 0);
}

function drawHouseSil(x, baseY, w, h, roofH, color, t, phase) {
  ctx.fillStyle = color;
  ctx.fillRect(x, baseY - h, w, h);
  ctx.beginPath();
  ctx.moveTo(x - 4, baseY - h);
  ctx.lineTo(x + w / 2, baseY - h - roofH);
  ctx.lineTo(x + w + 4, baseY - h);
  ctx.closePath();
  ctx.fill();
  const flick = 0.55 + 0.35 * Math.sin(t * 2 + phase);
  ctx.fillStyle = 'rgba(255,201,107,' + flick.toFixed(2) + ')';
  ctx.fillRect(x + w * 0.3, baseY - h * 0.62, 3, 3);
  ctx.fillRect(x + w * 0.66, baseY - h * 0.45, 2, 2);
}

function drawTowerSil(x, baseY, w, h, t) {
  ctx.fillStyle = '#0c0f1c';
  ctx.fillRect(x - w / 2, baseY - h, w, h);
  ctx.fillRect(x - w * 0.84, baseY - h + 5, w * 1.68, 3);
  ctx.fillRect(x - w * 0.72, baseY - h + 16, w * 1.44, 2);
  ctx.beginPath();
  ctx.moveTo(x - w * 0.8, baseY - h);
  ctx.lineTo(x, baseY - h - 12);
  ctx.lineTo(x + w * 0.8, baseY - h);
  ctx.closePath();
  ctx.fill();
  const flick = 0.5 + 0.4 * Math.sin(t * 2.6);
  ctx.fillStyle = 'rgba(255,201,107,' + flick.toFixed(2) + ')';
  ctx.fillRect(x - 1, baseY - h + 9, 3, 3);
  ctx.fillStyle = 'rgba(255,201,107,0.1)';
  ctx.fillRect(x - 5, baseY - h + 5, 11, 11);
}

/* ============================================================
   ENDING SCENE
   ============================================================ */
function hexRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16)
  ];
}
function mixColor(a, b, k) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return 'rgb(' +
    Math.round(A[0] + (B[0] - A[0]) * k) + ',' +
    Math.round(A[1] + (B[1] - A[1]) * k) + ',' +
    Math.round(A[2] + (B[2] - A[2]) * k) + ')';
}

function renderEnding(t) {
  const p = clamp(G.endingT / 16, 0, 1);

  const sky = ctx.createLinearGradient(0, 0, 0, VH);
  sky.addColorStop(0, mixColor('#3b3568', '#0b1030', p));
  sky.addColorStop(0.45, mixColor('#a55d70', '#3a2a55', p));
  sky.addColorStop(0.72, mixColor('#e08a60', '#8a4a5e', p));
  sky.addColorStop(0.88, mixColor('#f6cf8a', '#d3785c', p));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VW, VH);

  // stars slowly appear
  const starA = clamp((p - 0.35) / 0.65, 0, 1);
  if (starA > 0) {
    for (let i = 0; i < 60; i++) {
      const x = Math.floor(hashN(i + 5, 71) * VW);
      const y = Math.floor(hashN(i + 13, 41) * 92);
      const tw = 0.5 + 0.5 * Math.sin(t * (0.7 + hashN(i, 9)) + i * 2);
      ctx.fillStyle = 'rgba(255,240,205,' + (starA * (0.25 + 0.6 * hashN(i, 3)) * Math.max(0.2, tw)).toFixed(3) + ')';
      ctx.fillRect(x, y, 1, 1);
    }
  }

  // sun sinking toward the horizon
  const sunX = 242;
  const sunY = 98 + p * 30;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 58);
  sunGlow.addColorStop(0, 'rgba(255,230,160,0.42)');
  sunGlow.addColorStop(0.5, 'rgba(255,190,110,0.14)');
  sunGlow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 64, sunY - 64, 128, 128);
  pixelDisc(sunX, sunY, 15, mixColor('#ffe6a6', '#ffc47a', p));
  pixelDisc(sunX, sunY, 11, mixColor('#fff3c8', '#ffdca0', p));

  // banded clouds
  for (let i = 0; i < 4; i++) {
    const cy = 78 + i * 15 + Math.sin(t * 0.08 + i) * 2;
    const cw = 58 + i * 14;
    const cx = ((i * 97 + t * 2.2) % (VW + cw)) - cw;
    ctx.fillStyle = 'rgba(255,208,160,' + (0.10 * (1 - p)).toFixed(3) + ')';
    ctx.fillRect(Math.round(cx), Math.round(cy), cw, 2);
  }

  // birds
  if (p < 0.55) {
    for (let i = 0; i < 3; i++) {
      const bx = ((t * 9 + i * 34 + 30) % 360) - 20;
      const by = 50 + i * 8 + Math.sin(t * 1.3 + i) * 2;
      ctx.strokeStyle = 'rgba(35,28,45,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx - 3, by);
      ctx.lineTo(bx, by - 2);
      ctx.lineTo(bx + 3, by);
      ctx.stroke();
    }
  }

  drawSkyHill(118, mixColor('#7a4a62', '#3c3054', p), 7, 0.9);
  drawSkyHill(132, mixColor('#4a3a58', '#2b2542', p), 8, 2.1);
  drawSkyHill(146, mixColor('#2b2440', '#171327', p), 6, 3.4);

  // the watchtower on the right hill
  drawTowerSil(276, 147, 8, 30, t);

  // two tiny silhouettes on the hill
  drawPersonSil(142, 150, '#120f1d', 1.0);
  drawPersonSil(154, 150, '#120f1d', 1.15);
  // small lantern glow between them
  const g = ctx.createRadialGradient(149, 144, 1, 149, 144, 16);
  g.addColorStop(0, 'rgba(255,214,130,0.5)');
  g.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = g;
  ctx.fillRect(132, 128, 34, 32);
  ctx.fillStyle = '#120f1d';
  ctx.fillRect(146, 143, 6, 4);

  // foreground grass blades
  const base = 160;
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(hashN(i + 3, 91) * VW);
    const h = 3 + Math.floor(hashN(i + 9, 33) * 6);
    ctx.fillStyle = 'rgba(10,9,18,0.85)';
    ctx.fillRect(x, base + 8 - h, 1, h);
  }

  // fireflies
  for (let i = 0; i < 16; i++) {
    const x = (hashN(i, 77) * VW + Math.sin(t * 0.35 + i * 1.6) * 10 + 320) % 320;
    const y = 132 + hashN(i, 92) * 34 + Math.cos(t * 0.45 + i) * 2;
    const a = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + i * 1.2));
    ctx.fillStyle = 'rgba(255,224,140,' + a.toFixed(2) + ')';
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }

  ctx.drawImage(Gfx.getVignette(), 0, 0);
  const a = fadeAlpha();
  if (a > 0.001) {
    ctx.fillStyle = 'rgba(8,7,14,' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
}

function drawPersonSil(x, baseY, color, s) {
  ctx.fillStyle = color;
  // head
  ctx.fillRect(Math.round(x - 2 * s), Math.round(baseY - 16 * s), Math.round(4 * s), Math.round(4 * s));
  // body
  ctx.fillRect(Math.round(x - 3 * s), Math.round(baseY - 12 * s), Math.round(6 * s), Math.round(8 * s));
  // legs
  ctx.fillRect(Math.round(x - 2.5 * s), Math.round(baseY - 4 * s), Math.round(2 * s), Math.round(4 * s));
  ctx.fillRect(Math.round(x + 0.5 * s), Math.round(baseY - 4 * s), Math.round(2 * s), Math.round(4 * s));
}

/* ============================================================
   SELF-TEST PAGE
   ============================================================ */
function renderTestResults() {
  ctx.fillStyle = '#0d0f1a';
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = '#f4e6c8';
  ctx.font = 'bold 9px monospace';
  ctx.fillText('SELF TEST — Bintang di Ujung Desa', 10, 15);

  const results = G.testResults || [];
  const pass = results.filter((r) => r.ok).length;
  ctx.font = '7px monospace';
  ctx.fillStyle = pass === results.length ? '#8fe0a0' : '#e8a07a';
  ctx.fillText(pass + '/' + results.length + ' pemeriksaan lulus', 10, 27);

  const half = Math.ceil(results.length / 2);
  const colX = [10, 168];
  ctx.font = '6px monospace';
  results.forEach((r, i) => {
    const col = i < half ? 0 : 1;
    const row = i < half ? i : i - half;
    const x = colX[col];
    const y = 42 + row * 12;
    const label = (r.ok ? 'OK   ' : 'FAIL ') + r.name;
    ctx.fillStyle = r.ok ? '#9fe6ac' : '#ff9b8a';
    ctx.fillText(label.slice(0, 42), x, y);
    if (label.length > 42) ctx.fillText(label.slice(42, 84), x + 17, y + 6);
  });
}
