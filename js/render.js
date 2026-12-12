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
  // Re-apply the device-pixel transform every frame: resizing the canvas
  // resets the context state, and some debug paths render before the next
  // resize tick.
  ctx.setTransform(canvasScaleX, 0, 0, canvasScaleY, 0, 0);
  ctx.imageSmoothingEnabled = false;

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
function buildStaticLayer(map) {
  const cv = document.createElement('canvas');
  cv.width = map.w * TILE;
  cv.height = map.h * TILE;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const ch = map.tiles[ty][tx];
      if (!ch || ch === 'w' || ch === 'b') continue;
      c.drawImage(Gfx.tile(ch, tx, ty, 0), tx * TILE, ty * TILE);
    }
  }
  return cv;
}

function staticLayer(map) {
  if (!map._static) map._static = buildStaticLayer(map);
  return map._static;
}

function renderWorld(t) {
  const map = G.map;
  const cam = getCamera();
  const waterFrame = Math.floor(t * 2.4) % 2;

  ctx.fillStyle = '#0b0c14';
  ctx.fillRect(0, 0, VW, VH);

  const layer = staticLayer(map);
  const sx0 = Math.max(0, cam.x);
  const sy0 = Math.max(0, cam.y);
  const sw = Math.min(VW - (sx0 - cam.x), map.w * TILE - sx0);
  const sh = Math.min(VH - (sy0 - cam.y), map.h * TILE - sy0);
  if (sw > 0 && sh > 0) {
    ctx.drawImage(layer, sx0, sy0, sw, sh, sx0 - cam.x, sy0 - cam.y, sw, sh);
  }

  for (let i = 0; i < map.waterTiles.length; i++) {
    const w = map.waterTiles[i];
    const sx = w.tx * TILE - cam.x;
    const sy = w.ty * TILE - cam.y;
    if (sx < -TILE || sy < -TILE || sx > VW || sy > VH) continue;
    ctx.drawImage(Gfx.tile(w.ch, w.tx, w.ty, waterFrame), sx, sy);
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
  drawFireflies(cam, t);
  drawMemories(cam, t);
  drawEntities(cam, t);
  drawCharm(cam, t);
  drawQuestMarks(cam, t);

  // map tint
  if (map.ambient === 'forest') {
    ctx.fillStyle = 'rgba(22,56,40,0.10)';
    ctx.fillRect(0, 0, VW, VH);
  } else if (map.ambient === 'home') {
    ctx.fillStyle = 'rgba(255,182,110,0.05)';
    ctx.fillRect(0, 0, VW, VH);
  } else if (map.ambient === 'hill') {
    ctx.fillStyle = 'rgba(86,72,132,0.14)';
    ctx.fillRect(0, 0, VW, VH);
  } else if (map.ambient === 'cave') {
    ctx.fillStyle = 'rgba(30,30,50,0.12)';
    ctx.fillRect(0, 0, VW, VH);
  } else {
    ctx.fillStyle = 'rgba(255,198,120,0.025)';
    ctx.fillRect(0, 0, VW, VH);
  }

  drawAmbient(cam, t);
  drawDayTint();
  drawLanternLight(cam, t);
  drawCaptureFx(cam);
  ctx.drawImage(Gfx.getVignette(), 0, 0);
  drawLampGlow(cam, t);
  drawMinimap(t);

  if (G.target && !G.dialog.open) drawBubble(cam, t);

  const a = fadeAlpha();
  if (a > 0.001) {
    ctx.fillStyle = 'rgba(8,7,14,' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, VW, VH);
  }
}

function drawProps(cam, t, rugs) {
  const list = rugs ? G.map.rugs : G.map.propsBack;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    let frame = 0;
    if (p.gate) frame = G.flags.gateOpen ? 1 : 0;
    const img = Gfx.prop(p.type, frame);
    const rise = p.rise || 0;
    ctx.drawImage(img, Math.round(p.tx * TILE - cam.x), Math.round(p.ty * TILE - cam.y - rise));
  }
}

function drawFireflies(cam, t) {
  const list = G.map.fireflies || [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (G.fireflies.includes(f.id)) continue;
    const bob = Math.sin(t * 2.1 + f.phase) * 2;
    const pulse = 0.68 + 0.32 * Math.sin(t * 3.1 + f.phase * 2);
    const sx = Math.round(f.x - cam.x);
    const sy = Math.round(f.y + bob - cam.y);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pulse * 0.8;
    ctx.drawImage(Gfx.glow('255,216,120', 18), sx - 18, sy - 18);
    ctx.restore();
    const frame = Math.floor(t * 2.4 + f.phase) % 2;
    ctx.drawImage(Gfx.firefly(frame), sx - 8, sy - 8);
  }
}

function drawMemories(cam, t) {
  const list = G.map.memories || [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (G.flags[m.flag]) continue;
    const bob = Math.sin(t * 1.9 + i * 1.4) * 2;
    const pulse = 0.7 + 0.3 * Math.sin(t * 2.7 + i * 1.1);
    const sx = Math.round(m.x - cam.x);
    const sy = Math.round(m.y + bob - cam.y);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pulse * 0.8;
    ctx.drawImage(Gfx.glow('150,236,214', 20), sx - 20, sy - 20);
    ctx.restore();
    const frame = Math.floor(t * 2.2 + i) % 2;
    ctx.drawImage(Gfx.memory(frame), sx - 8, sy - 8);
  }
}

function drawCaptureFx(cam) {
  const fx = G.captureFx;
  if (!fx || fx.mapId !== G.mapId) return;
  const k = clamp(fx.t / 0.75, 0, 1);
  const a = 1 - k;
  const cx = fx.x - cam.x;
  const cy = fx.y - cam.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,236,170,' + (a * 0.7).toFixed(3) + ')';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 3 + k * 16, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const ang = i * 1.047 + k * 0.6;
    const r = 4 + k * 14;
    ctx.fillStyle = 'rgba(255,244,190,' + (a * 0.9).toFixed(3) + ')';
    ctx.fillRect(Math.round(cx + Math.cos(ang) * r), Math.round(cy + Math.sin(ang) * r), 1, 1);
  }
  ctx.restore();
}

function drawDayTint() {
  const d = G.dayT;
  if (d <= 0.02) return;
  ctx.fillStyle = 'rgba(255,146,78,' + (0.075 * d).toFixed(3) + ')';
  ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(84,56,120,' + (0.075 * d * d).toFixed(3) + ')';
  ctx.fillRect(0, 0, VW, VH);
}

function drawLanternLight(cam, t) {
  if (G.mapId !== 'forest' && G.mapId !== 'cave') return;
  const hasLight = hasItem('lantern') || G.flags.upgLantern;
  if (!hasLight) return;
  const radius = G.flags.upgLantern ? 76 : 56;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.55 + 0.06 * Math.sin(t * 4.2);
  ctx.drawImage(Gfx.glow(G.flags.upgLantern ? '208,232,255' : '255,198,102', radius),
    Math.round(G.player.x - radius - cam.x), Math.round(G.player.y - 12 - radius - cam.y));
  ctx.restore();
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
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.08 * Math.sin(t * 3);
      ctx.drawImage(Gfx.glow('255,206,110', 26),
        Math.round(item.x - 26 - cam.x), Math.round(item.y - 12 - 26 - cam.y));
      ctx.restore();
    }
    if (item.icon.indexOf('crystal') === 0) {
      const rgb = item.icon === 'crystal2' ? '150,235,170'
        : item.icon === 'crystal3' ? '255,160,140' : '130,190,255';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.18 * Math.sin(t * 2.4 + i);
      ctx.drawImage(Gfx.glow(rgb, 22),
        Math.round(item.x - 22 - cam.x), Math.round(item.y - 14 - 22 - cam.y));
      ctx.restore();
    }
    if (item.icon === 'coin') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 + 0.16 * Math.sin(t * 3 + i * 1.3);
      ctx.drawImage(Gfx.glow('255,214,110', 15),
        Math.round(item.x - 15 - cam.x), Math.round(item.y - 14 - 15 - cam.y));
      ctx.restore();
    }
    if (item.icon === 'oldmap') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t * 2.2 + i);
      ctx.drawImage(Gfx.glow('255,230,170', 18),
        Math.round(item.x - 18 - cam.x), Math.round(item.y - 14 - 18 - cam.y));
      ctx.restore();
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

    // The mother's echo glows softly instead of casting a normal shadow.
    if (e.kind === 'npc' && e.ref.id === 'laras') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.14 * Math.sin(t * 2.3);
      ctx.drawImage(Gfx.glow('188,226,255', 30),
        Math.round(x - 30 - cam.x), Math.round(y - 41 - cam.y));
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(22,17,26,0.26)';
      ctx.beginPath();
      ctx.ellipse(x - cam.x, y + 1 - cam.y, 7.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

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

function drawCharm(cam, t) {
  if (!G.flags.upgCharm) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const ang = t * 1.5 + i * 2.094;
    const x = G.player.x + Math.cos(ang) * 13;
    const y = G.player.y - 12 + Math.sin(ang * 1.3) * 4;
    const a = 0.55 + 0.3 * Math.sin(t * 3.1 + i * 1.7);
    ctx.globalAlpha = a;
    ctx.drawImage(Gfx.glow('255,216,120', 10),
      Math.round(x - 10 - cam.x), Math.round(y - 10 - cam.y));
    ctx.globalAlpha = Math.min(1, a + 0.3);
    ctx.fillStyle = '#ffec9a';
    ctx.fillRect(Math.round(x - cam.x), Math.round(y - cam.y), 1, 1);
  }
  ctx.restore();
}

function drawQuestMarks(cam, t) {
  const f = G.flags;
  for (const n of G.map.npcs) {
    let active = false;
    if (n.id === 'budi') active = (f.letterTaken && !f.budiDone) || (f.budiDone && !f.sideBudiDone);
    else if (n.id === 'sari') active = (f.budiDone && !f.sariDone) || (f.sariDone && !f.sideSariDone);
    else if (n.id === 'raka') active = (f.sariDone && !f.rakaDone) || (f.rakaDone && !f.sideRakaDone);
    else if (n.id === 'laras') active = allMemories() && !f.ending;
    else if (n.id === 'guardian') active = f.caveEntered && !allCrystals();
    else if (n.id === 'merchant') active = f.letterTaken && !f.shopVisited;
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
  } else if (mapId === 'hill') {
    count = 24;
    color = '190,226,255';
  } else if (mapId === 'cave') {
    count = 18;
    color = '150,196,255';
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
  const glow = Gfx.glow('255,196,96', 44);
  for (const p of G.map.props) {
    if (p.type !== 'lamp') continue;
    const cx = p.tx * TILE + 8 - cam.x;
    const cy = p.ty * TILE - 7 - cam.y;
    const flicker = 0.9 + 0.1 * Math.sin(t * 5 + p.tx);
    ctx.globalAlpha = 0.7 * flicker;
    ctx.drawImage(glow, Math.round(cx - 44), Math.round(cy - 44));
  }
  ctx.restore();
}

/* ---------------- minimap (unlocked by Raka's old map) ---------------- */
function minimapColor(ch) {
  if (ch === 'w') return '#3f6db8';
  if (ch === 'b') return '#9c7a4a';
  if (ch === 'd') return '#b08a58';
  if (ch === 's') return '#7a848c';
  if (ch === '.') return '#7a5a3a';
  if (ch === '#' || ch === 'h' || ch === 'r') return '#3a2c3e';
  if (World.SOLID.has(ch)) return '#2c4030';
  return '#4e8650';
}

function drawMinimap(t) {
  if (!dom.minimap || !dom.minimapWrap || dom.minimapWrap.classList.contains('hidden')) return;
  const frame = Math.floor(t * 8);
  if (frame === G.minimapFrame) return;
  G.minimapFrame = frame;

  const cv = dom.minimap;
  const c = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  const map = G.map;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0b0710';
  c.fillRect(0, 0, W, H);

  const scale = Math.min((W - 6) / map.w, (H - 6) / map.h);
  const ox = Math.floor((W - map.w * scale) / 2);
  const oy = Math.floor((H - map.h * scale) / 2);
  const cell = Math.max(1, Math.ceil(scale));

  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      c.fillStyle = minimapColor(map.tiles[ty][tx]);
      c.fillRect(ox + Math.floor(tx * scale), oy + Math.floor(ty * scale), cell, cell);
    }
  }

  const dot = (x, y, color, size) => {
    c.fillStyle = color;
    c.fillRect(
      ox + Math.floor((x / TILE) * scale),
      oy + Math.floor((y / TILE) * scale),
      size, size
    );
  };

  for (const ex of map.exits) {
    dot(ex.tx * TILE + 8, ex.ty * TILE + 8, '#7fe3e0', 2);
  }
  for (const item of map.items) {
    if (item.taken) continue;
    if (item.requires && !G.flags[item.requires]) continue;
    if (item.id === 'letter') continue;
    dot(item.x, item.y, '#ffd76e', 1);
  }
  for (const m of map.memories || []) {
    if (!G.flags[m.flag]) dot(m.x, m.y, '#8fe0c8', 2);
  }
  for (const n of map.npcs) {
    if (!n.hidden) dot(n.x, n.y, '#f2a8c8', 2);
  }

  const blink = Math.sin(t * 6) > -0.2;
  if (blink) dot(G.player.x, G.player.y, '#fff6d8', 2);

  c.strokeStyle = '#6f5470';
  c.lineWidth = 1;
  c.strokeRect(0.5, 0.5, W - 1, H - 1);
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

  // the beacon finally burning at the top of the tower
  const beacon = clamp((G.endingT - 1.2) / 5, 0, 1);
  if (beacon > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bx = 276, by = 117;
    const bgl = ctx.createRadialGradient(bx, by, 1, bx, by, 34);
    bgl.addColorStop(0, 'rgba(255,236,170,' + (0.55 * beacon).toFixed(3) + ')');
    bgl.addColorStop(0.4, 'rgba(255,206,120,' + (0.18 * beacon).toFixed(3) + ')');
    bgl.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = bgl;
    ctx.fillRect(bx - 36, by - 36, 72, 72);
    ctx.fillStyle = 'rgba(255,240,190,' + (0.5 * beacon).toFixed(3) + ')';
    ctx.fillRect(bx - 1, by - 3, 3, 3);
    ctx.fillStyle = 'rgba(255,226,150,' + (0.16 * beacon).toFixed(3) + ')';
    ctx.fillRect(bx - 2, by - 26, 5, 24);
    ctx.restore();
  }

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

  // collected fireflies spiral home toward the watchtower
  if (G.fireflies.length >= fireflyTotal()) {
    const rise = clamp(G.endingT / 10, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const k = (i / 26 + t * 0.028) % 1;
      const ang = i * 1.71 + t * 0.32;
      const radius = (7 + k * 26) * (1 - k * 0.35);
      const x = 276 + Math.cos(ang) * radius;
      const y = 149 - k * 112 + Math.sin(ang) * 3;
      const a = (0.25 + 0.55 * Math.sin(t * 2.2 + i * 1.3)) * rise;
      if (a <= 0) continue;
      ctx.fillStyle = 'rgba(255,226,140,' + a.toFixed(2) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      if (i % 4 === 0) {
        ctx.fillStyle = 'rgba(255,214,110,' + (a * 0.16).toFixed(2) + ')';
        ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
      }
    }
    ctx.restore();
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
  const colX = [8, 164];
  const rowH = 9.5;
  ctx.font = '6px monospace';
  results.forEach((r, i) => {
    const col = i < half ? 0 : 1;
    const row = i < half ? i : i - half;
    const x = colX[col];
    const y = 35 + row * rowH;
    const label = (r.ok ? 'OK   ' : 'FAIL ') + r.name;
    ctx.fillStyle = r.ok ? '#9fe6ac' : '#ff9b8a';
    ctx.fillText(label.slice(0, 41), x, y);
    if (label.length > 41) ctx.fillText(label.slice(41, 82), x + 17, y + 5);
  });
}
