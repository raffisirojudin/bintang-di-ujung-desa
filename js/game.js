/* ============================================================
   Bintang di Ujung Desa — core game state, input & quests.
   Render functions live in render.js; debug/test helpers in debug.js.
   ============================================================ */
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const VW = 320;
const VH = 180;
const TILE = 16;
const SPEED = 64;

const $ = (id) => document.getElementById(id);
const dom = {
  frame: $('frame'),
  ui: $('ui'),
  questText: $('quest-text'),
  questCount: $('quest-count'),
  bagSlots: $('bag-slots'),
  muteBtn: $('mute-btn'),
  toast: $('toast'),
  prompt: $('prompt'),
  promptLabel: $('prompt-label'),
  dialog: $('dialog'),
  dialogName: $('dialog-name'),
  dialogText: $('dialog-text'),
  dialogHint: $('dialog-hint'),
  titleScreen: $('title-screen'),
  startBtn: $('start-btn'),
  endingScreen: $('ending-screen'),
  againBtn: $('again-btn'),
  titleBtn: $('title-btn'),
  pauseScreen: $('pause-screen'),
  resumeBtn: $('resume-btn'),
  restartBtn: $('restart-btn'),
  controlsHint: $('controls-hint'),
  touchAction: $('touch-action')
};

const ITEM_INFO = {
  letter: { name: 'Surat Tugas' },
  flour: { name: 'Tepung Gandum' },
  bread: { name: 'Roti Hangat' },
  lantern: { name: 'Lentera Tua' }
};

const NAME_STYLES = {
  'Pak Budi': { bg: 'linear-gradient(180deg,#f0cc84,#d3a252)', fg: '#2a1b10' },
  'Bu Sari': { bg: 'linear-gradient(180deg,#c2e39c,#84b06b)', fg: '#1e2a16' },
  'Raka': { bg: 'linear-gradient(180deg,#aec8ec,#7591ba)', fg: '#14202e' },
  'Narasi': { bg: 'linear-gradient(180deg,#dbc9f2,#a98fd0)', fg: '#211428' },
  'Surat Tugas': { bg: 'linear-gradient(180deg,#f4e6c8,#d8c39b)', fg: '#2a2118' },
  'Tas': { bg: 'linear-gradient(180deg,#e8dcc4,#c8b58f)', fg: '#2a2118' },
  'Sumur Desa': { bg: 'linear-gradient(180deg,#b9c6d0,#8e9ca8)', fg: '#151c22' },
  'Papan Toko': { bg: 'linear-gradient(180deg,#d3b184,#a98554)', fg: '#241a10' },
  'Papan Jembatan': { bg: 'linear-gradient(180deg,#d3b184,#a98554)', fg: '#241a10' },
  'Papan Hutan': { bg: 'linear-gradient(180deg,#c9d8a6,#93ad74)', fg: '#1c2416' },
  'Kasur': { bg: 'linear-gradient(180deg,#d9c6e8,#ad94c4)', fg: '#241a2e' }
};

const G = {
  scene: 'title',
  paused: false,
  maps: null,
  map: null,
  mapId: 'home',
  player: { x: 0, y: 0, dir: 'down', moving: false, walkT: 0, grace: 0 },
  flags: {},
  inventory: [],
  dialog: {
    open: false, lines: [], i: 0, shown: 0, lastShown: -1,
    speaker: '', onEnd: null
  },
  fade: { active: false, t: 0, phase: 'out', cb: null, dur: 0.24 },
  time: 0,
  last: 0,
  target: null,
  endingT: 0,
  endingShown: false,
  endingTimer: null,
  toastTimer: null,
  debug: false,
  testResults: null
};

const keys = { up: false, down: false, left: false, right: false };
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right'
};
const ACTION_KEYS = new Set(['Space', 'Enter', 'KeyZ', 'KeyE']);

const slotEls = [];

/* ---------------- helpers ---------------- */
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function distance(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function hasItem(id) { return G.inventory.includes(id); }
function addItem(id) {
  if (hasItem(id) || G.inventory.length >= 3) return false;
  G.inventory.push(id);
  syncBag();
  return true;
}
function removeItem(id) {
  const i = G.inventory.indexOf(id);
  if (i >= 0) {
    G.inventory.splice(i, 1);
    syncBag();
  }
}
function tcx(tx) { return tx * TILE + TILE / 2; }
function tcy(ty) { return ty * TILE + TILE / 2; }

/* ---------------- ui setup ---------------- */
function resizeStage() {
  const sw = window.innerWidth;
  const sh = window.innerHeight;
  let s = Math.min((sw * 0.97) / VW, (sh * 0.94) / VH);
  if (s >= 2) s = Math.floor(s);
  const w = Math.round(VW * s);
  const h = Math.round(VH * s);
  dom.frame.style.width = w + 'px';
  dom.frame.style.height = h + 'px';
  dom.frame.style.setProperty('--s', s.toFixed(2));
}

function buildSlots() {
  if (slotEls.length) return;
  for (let i = 0; i < 3; i++) {
    const slot = document.createElement('div');
    slot.className = 'slot empty';
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 32;
    slot.appendChild(cv);
    dom.bagSlots.appendChild(slot);
    slotEls.push({ el: slot, cv, c: cv.getContext('2d') });
  }
}

function syncBag() {
  buildSlots();
  for (let i = 0; i < 3; i++) {
    const s = slotEls[i];
    const id = G.inventory[i];
    s.c.clearRect(0, 0, 32, 32);
    s.c.imageSmoothingEnabled = false;
    s.el.classList.toggle('empty', !id);
    s.el.title = id ? ITEM_INFO[id].name : 'Slot kosong';
    if (id) {
      s.c.drawImage(Gfx.item(id), 0, 0, 16, 16, 0, 0, 32, 32);
    }
  }
}

function objectiveText() {
  const f = G.flags;
  if (!f.letterTaken) return 'Ambil Surat Tugas di meja rumah.';
  if (!f.budiDone && !f.budiStarted) return 'Temui Pak Budi di toko roti.';
  if (!f.budiDone) {
    if (hasItem('flour')) return 'Antar Tepung Gandum ke Pak Budi.';
    return 'Cari Tepung Gandum di dekat sumur desa.';
  }
  if (!f.sariDone) {
    if (hasItem('bread')) return 'Berikan Roti Hangat ke Bu Sari di jalur timur.';
    return 'Temui Bu Sari di jalur timur desa.';
  }
  if (!f.rakaDone) {
    if (hasItem('lantern')) return 'Kembalikan Lentera Tua ke Raka di gerbang utara.';
    return 'Cari Lentera Tua di Hutan Pinggir Desa.';
  }
  return 'Lewati Gerbang Utara untuk melihat senja.';
}

function updateHud() {
  const f = G.flags;
  const done = (f.budiDone ? 1 : 0) + (f.sariDone ? 1 : 0) + (f.rakaDone ? 1 : 0);
  dom.questCount.textContent = done + '/3';
  dom.questText.textContent = objectiveText();
  syncBag();
}

function toast(msg) {
  dom.toast.innerHTML = '<span class="spark">✦</span>' + msg;
  dom.toast.classList.add('show');
  clearTimeout(G.toastTimer);
  G.toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2700);
}

function setPrompt(show, label) {
  if (show) {
    dom.prompt.classList.remove('hidden');
    if (label) dom.promptLabel.textContent = label;
  } else {
    dom.prompt.classList.add('hidden');
  }
}

function updateMuteButton() {
  const muted = AudioEngine.isMuted();
  dom.muteBtn.textContent = muted ? '×' : '♪';
  dom.muteBtn.classList.toggle('muted', muted);
  dom.muteBtn.title = muted ? 'Nyalakan musik (M)' : 'Matikan musik (M)';
}

function toggleMute() {
  AudioEngine.init();
  AudioEngine.toggleMute();
  updateMuteButton();
}

/* ---------------- game reset ---------------- */
function resetGame() {
  G.maps = World.createMaps();
  G.mapId = 'home';
  G.map = G.maps.home;
  G.player = { x: G.map.spawn.x, y: G.map.spawn.y, dir: 'down', moving: false, walkT: 0, grace: 0.4 };
  G.flags = {
    letterTaken: false,
    budiStarted: false,
    budiDone: false,
    sariDone: false,
    rakaDone: false,
    gateOpen: false,
    ending: false
  };
  G.inventory = [];
  G.dialog = { open: false, lines: [], i: 0, shown: 0, lastShown: -1, speaker: '', onEnd: null };
  G.fade = { active: false, t: 0, phase: 'out', cb: null, dur: 0.24 };
  G.target = null;
  G.paused = false;
  G.endingT = 0;
  G.endingShown = false;
  clearTimeout(G.endingTimer);
  clearTimeout(G.toastTimer);
  keys.up = keys.down = keys.left = keys.right = false;
  dom.dialog.classList.add('hidden');
  dom.prompt.classList.add('hidden');
  dom.pauseScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  dom.toast.classList.remove('show');
  document.body.classList.remove('ending-mode', 'hud-off', 'playing');
  updateHud();
}

function startGame() {
  if (G.scene !== 'title') return;
  AudioEngine.init();
  AudioEngine.playMusic();
  updateMuteButton();
  resetGame();
  G.scene = 'play';
  G.debug = false;
  document.body.classList.add('playing');
  dom.titleScreen.classList.add('hidden');
  G.fade = { active: true, t: 0, phase: 'in', cb: null, dur: 0.3 };
  openDialog('Narasi', [
    'Matahari mulai condong ke barat. Di ujung desa, menara pengawas menunggu.',
    'Kamu asisten kurir baru. Ambil Surat Tugas di meja, lalu bantu tiga warga sebelum senja tiba.'
  ]);
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function restartGame() {
  clearTimeout(G.endingTimer);
  resetGame();
  G.scene = 'play';
  document.body.classList.add('playing');
  dom.titleScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  G.fade = { active: true, t: 0, phase: 'in', cb: null, dur: 0.3 };
  openDialog('Narasi', [
    'Matahari mulai condong ke barat. Di ujung desa, menara pengawas menunggu.',
    'Kamu asisten kurir baru. Ambil Surat Tugas di meja, lalu bantu tiga warga sebelum senja tiba.'
  ]);
}

function showTitle() {
  clearTimeout(G.endingTimer);
  resetGame();
  G.scene = 'title';
  document.body.classList.remove('playing', 'ending-mode');
  document.body.classList.add('hud-off');
  dom.titleScreen.classList.remove('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
}

/* ---------------- dialog ---------------- */
function openDialog(speaker, lines, opts = {}) {
  const style = NAME_STYLES[speaker] || { bg: 'linear-gradient(180deg,#f0cc84,#d3a252)', fg: '#2a1b10' };
  G.dialog = {
    open: true,
    lines: lines.slice(),
    i: 0,
    shown: 0,
    lastShown: -1,
    speaker,
    onEnd: opts.onEnd || null
  };
  dom.dialogName.textContent = speaker;
  dom.dialogName.style.background = opts.nameBg || style.bg;
  dom.dialogName.style.color = opts.nameFg || style.fg;
  dom.dialogText.textContent = '';
  dom.dialog.classList.remove('hidden');
  dom.prompt.classList.add('hidden');
  setPrompt(false);
  AudioEngine.blip();
}

function currentDialogLine() {
  return G.dialog.lines[G.dialog.i] || '';
}

function advanceDialog() {
  if (!G.dialog.open) return;
  const line = currentDialogLine();
  if (G.dialog.shown < line.length - 0.001) {
    G.dialog.shown = line.length;
    G.dialog.lastShown = line.length;
    dom.dialogText.textContent = line;
    return;
  }
  G.dialog.i++;
  if (G.dialog.i >= G.dialog.lines.length) {
    closeDialog();
    return;
  }
  G.dialog.shown = 0;
  G.dialog.lastShown = -1;
  dom.dialogText.textContent = '';
  AudioEngine.blip();
}

function closeDialog() {
  if (!G.dialog.open) return;
  G.dialog.open = false;
  const cb = G.dialog.onEnd;
  G.dialog.onEnd = null;
  dom.dialog.classList.add('hidden');
  if (cb) cb();
  updateHud();
}

function updateDialog(dt) {
  if (!G.dialog.open) return;
  const line = currentDialogLine();
  if (G.dialog.shown < line.length) {
    G.dialog.shown = Math.min(line.length, G.dialog.shown + dt * 46);
    const n = Math.floor(G.dialog.shown);
    if (n !== G.dialog.lastShown) {
      G.dialog.lastShown = n;
      dom.dialogText.textContent = line.slice(0, n);
      if (n > 0 && n % 6 === 0) AudioEngine.blip();
    }
  } else if (G.dialog.lastShown !== line.length) {
    G.dialog.lastShown = line.length;
    dom.dialogText.textContent = line;
  }
}

/* ---------------- input ---------------- */
function clearKeys() {
  keys.up = keys.down = keys.left = keys.right = false;
  document.querySelectorAll('.dpad-btn.active').forEach((b) => b.classList.remove('active'));
}

function togglePause(force) {
  if (G.scene !== 'play') return;
  const next = typeof force === 'boolean' ? force : !G.paused;
  if (next === G.paused) return;
  G.paused = next;
  dom.pauseScreen.classList.toggle('hidden', !G.paused);
  if (G.paused) {
    clearKeys();
    document.body.classList.remove('playing');
    AudioEngine.duck(true);
  } else {
    document.body.classList.add('playing');
    AudioEngine.duck(false);
  }
}

function onAction() {
  AudioEngine.init();
  if (G.scene === 'title') {
    startGame();
    return;
  }
  if (G.scene === 'ending') {
    if (G.endingShown) restartGame();
    return;
  }
  if (G.scene !== 'play' || G.paused || G.fade.active) return;
  if (G.dialog.open) {
    advanceDialog();
    return;
  }
  if (G.target) useTarget(G.target);
}

function bindInput() {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      togglePause();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      toggleMute();
      return;
    }
    if (KEYMAP[e.code]) {
      e.preventDefault();
      if (!G.paused) keys[KEYMAP[e.code]] = true;
      return;
    }
    if (ACTION_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat) onAction();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) {
      keys[KEYMAP[e.code]] = false;
    }
  });

  window.addEventListener('blur', clearKeys);

  dom.startBtn.addEventListener('click', () => startGame());
  dom.againBtn.addEventListener('click', () => restartGame());
  dom.titleBtn.addEventListener('click', () => showTitle());
  dom.resumeBtn.addEventListener('click', () => togglePause(false));
  dom.restartBtn.addEventListener('click', () => {
    dom.pauseScreen.classList.add('hidden');
    restartGame();
  });
  dom.muteBtn.addEventListener('click', () => toggleMute());
  dom.dialog.addEventListener('click', () => advanceDialog());

  document.querySelectorAll('.dpad-btn').forEach((btn) => {
    const k = btn.dataset.key;
    const press = (e) => {
      e.preventDefault();
      if (G.paused) return;
      keys[k] = true;
      btn.classList.add('active');
    };
    const release = (e) => {
      e.preventDefault();
      keys[k] = false;
      btn.classList.remove('active');
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  });

  dom.touchAction.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onAction();
  });

  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
    document.body.classList.add('touch');
    const pk = dom.prompt.querySelector('kbd');
    if (pk) pk.textContent = 'A';
    const dk = dom.dialogHint.querySelector('kbd');
    if (dk) dk.textContent = 'A';
  }

  window.addEventListener('resize', resizeStage);
}

/* ---------------- collision & movement ---------------- */
function playerBox(x = G.player.x, y = G.player.y) {
  return { x: x - 5, y: y - 7, w: 10, h: 9 };
}
function npcBox(n) {
  return { x: n.x - 6, y: n.y - 8, w: 12, h: 10 };
}
function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function isSolidTile(tx, ty) {
  const map = G.map;
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return World.SOLID.has(map.tiles[ty][tx]);
}

function boxBlocked(box, ignoreNpc = null) {
  const map = G.map;
  const x0 = Math.floor(box.x / TILE);
  const x1 = Math.floor((box.x + box.w - 0.01) / TILE);
  const y0 = Math.floor(box.y / TILE);
  const y1 = Math.floor((box.y + box.h - 0.01) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isSolidTile(tx, ty)) return true;
    }
  }
  for (const p of map.props) {
    if (!p.solid) continue;
    if (p.gate && G.flags.gateOpen) continue;
    const pr = { x: p.tx * TILE, y: p.ty * TILE, w: p.tw * TILE, h: p.th * TILE };
    if (rectsOverlap(box, pr)) return true;
  }
  for (const n of map.npcs) {
    if (ignoreNpc && n.id === ignoreNpc) continue;
    if (rectsOverlap(box, npcBox(n))) return true;
  }
  return false;
}

function movePlayer(dx, dy) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 1.5));
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    G.player.x += sx;
    if (boxBlocked(playerBox())) G.player.x -= sx;
    G.player.y += sy;
    if (boxBlocked(playerBox())) G.player.y -= sy;
  }
}

function updatePlayer(dt) {
  G.player.grace = Math.max(0, G.player.grace - dt);
  const dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (dx || dy) {
    if (Math.abs(dx) > Math.abs(dy)) G.player.dir = dx > 0 ? 'right' : 'left';
    else G.player.dir = dy > 0 ? 'down' : 'up';
    const len = Math.hypot(dx, dy) || 1;
    movePlayer((dx / len) * SPEED * dt, (dy / len) * SPEED * dt);
    G.player.moving = true;
    G.player.walkT += dt;
  } else {
    G.player.moving = false;
  }
  if (!G.fade.active && G.player.grace <= 0) checkExits();
}

/* ---------------- maps & transitions ---------------- */
function enterMap(id, spawn) {
  G.mapId = id;
  G.map = G.maps[id];
  G.player.x = spawn.x;
  G.player.y = spawn.y;
  G.player.dir = 'down';
  G.player.moving = false;
  G.player.walkT = 0;
  G.player.grace = 0.5;
  G.target = null;
  setPrompt(false);
  AudioEngine.door();
  updateHud();
}

function beginFade(cb, dur = 0.24) {
  if (G.fade.active) return;
  G.fade = { active: true, t: 0, phase: 'out', cb, dur };
  G.target = null;
  setPrompt(false);
}

function updateFade(dt) {
  if (!G.fade.active) return;
  G.fade.t += dt;
  if (G.fade.t >= G.fade.dur) {
    if (G.fade.phase === 'out') {
      const cb = G.fade.cb;
      G.fade.cb = null;
      G.fade.phase = 'in';
      G.fade.t = 0;
      if (cb) cb();
    } else {
      G.fade.active = false;
      G.fade.t = 0;
    }
  }
}

function fadeAlpha() {
  if (!G.fade.active) return 0;
  const k = clamp(G.fade.t / G.fade.dur, 0, 1);
  return G.fade.phase === 'out' ? k : 1 - k;
}

function checkExits() {
  const box = playerBox();
  for (const ex of G.map.exits) {
    if (ex.requires && !G.flags[ex.requires]) continue;
    const r = { x: ex.tx * TILE, y: ex.ty * TILE, w: ex.tw * TILE, h: ex.th * TILE };
    if (!rectsOverlap(box, r)) continue;
    if (ex.to === 'ending') {
      startEnding();
    } else {
      beginFade(() => enterMap(ex.to, ex.spawn));
    }
    return;
  }
}

function startEnding() {
  if (G.flags.ending) return;
  G.flags.ending = true;
  G.target = null;
  setPrompt(false);
  dom.dialog.classList.add('hidden');
  G.dialog.open = false;
  clearKeys();
  AudioEngine.door();
  beginFade(() => {
    G.scene = 'ending';
    G.endingT = 0;
    G.endingShown = false;
    document.body.classList.remove('playing');
    document.body.classList.add('hud-off', 'ending-mode');
    dom.endingScreen.classList.remove('hidden');
    G.endingTimer = setTimeout(() => {
      if (G.scene !== 'ending') return;
      dom.endingScreen.classList.add('show');
      G.endingShown = true;
      AudioEngine.success();
    }, 2100);
  }, 0.5);
}

/* ---------------- targeting & interactions ---------------- */
function updateTarget() {
  if (G.scene !== 'play' || G.paused || G.dialog.open || G.fade.active) {
    G.target = null;
    setPrompt(false);
    return;
  }
  const p = G.player;
  let best = null;
  let bestD = Infinity;

  for (const n of G.map.npcs) {
    const d = distance(p.x, p.y, n.x, n.y);
    if (d < 36 && d < bestD) {
      bestD = d;
      best = { kind: 'npc', ref: n, label: 'Bicara · ' + n.name, tipX: n.x, tipY: n.y - 30 };
    }
  }
  for (const item of G.map.items) {
    if (item.taken) continue;
    if (item.requires && !G.flags[item.requires]) continue;
    const d = distance(p.x, p.y, item.x, item.y);
    if (d < 30 && d < bestD) {
      bestD = d;
      best = { kind: 'item', ref: item, label: item.label, tipX: item.x, tipY: item.y - 22 };
    }
  }
  for (const it of G.map.interactables) {
    const d = distance(p.x, p.y, it.x, it.y);
    if (d < 34 && d < bestD) {
      bestD = d;
      best = { kind: 'interact', id: it.id, label: it.label, tipX: it.x, tipY: it.y - 22 };
    }
  }

  G.target = best;
  if (best) setPrompt(true, best.label);
  else setPrompt(false);
}

function useTarget(t) {
  if (t.kind === 'npc') talkNpc(t.ref);
  else if (t.kind === 'item') pickupItem(t.ref);
  else if (t.kind === 'interact') interactWith(t.id);
}

/* ---------------- items ---------------- */
function pickupItem(item) {
  if (!item || item.taken || G.dialog.open) return;
  if (item.requires && !G.flags[item.requires]) return;
  item.taken = true;
  setPrompt(false);
  G.target = null;

  if (item.id === 'letter') {
    G.flags.letterTaken = true;
    addItem('letter');
    AudioEngine.pickup();
    toast('Surat Tugas masuk tas');
    openDialog('Surat Tugas', [
      '「Untuk asisten kurir baru: bantu tiga warga desa sebelum matahari terbenam.」',
      'Pak Budi tukang roti, Bu Sari penjaga hutan, dan Raka penjaga gerbang utara.',
      'Setelah ketiganya terbantu, gerbang menuju menara pengawas akan dibuka.'
    ]);
  } else if (item.id === 'flour') {
    addItem('flour');
    AudioEngine.pickup();
    toast('Tepung Gandum masuk tas');
    openDialog('Tas', [
      'Tepung Gandum. Karungnya masih tersegel rapi.',
      'Sepertinya ini milik Pak Budi di toko roti.'
    ]);
  } else if (item.id === 'lantern') {
    addItem('lantern');
    AudioEngine.pickup();
    toast('Lentera Tua masuk tas');
    openDialog('Tas', [
      'Lentera Tua. Kacanya retak halus, tapi nyalanya masih hangat.',
      'Ini pasti lentera yang hilang dari Raka.'
    ]);
  }
  updateHud();
}

/* ---------------- npc dialogue ---------------- */
function talkNpc(npc) {
  if (G.dialog.open) return;
  if (npc.id === 'budi') talkBudi(npc);
  else if (npc.id === 'sari') talkSari(npc);
  else if (npc.id === 'raka') talkRaka(npc);
}

function talkBudi(npc) {
  if (!G.flags.letterTaken) {
    openDialog('Pak Budi', [
      'Eh, kamu anak baru ya? Selamat datang di desa kami.',
      'Sebelum bekerja, baca dulu Surat Tugasmu di meja rumah. Nanti kita bicara lagi.'
    ]);
    return;
  }
  if (G.flags.budiDone) {
    openDialog('Pak Budi', [
      'Roti di toko selalu hangat sampai senja.',
      'Bu Sari di jalur timur suka roti isi keju. Sayang stok kejunya habis, haha.'
    ]);
    return;
  }
  if (hasItem('flour')) {
    openDialog('Pak Budi', [
      'Oh! Itu Tepung Gandumku. Terima kasih banyak!',
      'Tunggu sebentar... Ini Roti Hangat untuk Bu Sari. Dia sedang berjaga di jalur timur desa.',
      'Sampaikan salamku, ya. Jangan sampai rotinya dingin!'
    ], {
      onEnd: () => {
        removeItem('flour');
        addItem('bread');
        G.flags.budiStarted = true;
        G.flags.budiDone = true;
        AudioEngine.success();
        toast('Misi selesai — Roti Hangat didapat');
        updateHud();
      }
    });
    return;
  }
  if (G.flags.budiStarted) {
    openDialog('Pak Budi', [
      'Tepungnya tertinggal di dekat sumur desa, di tengah alun-alun.',
      'Tolong ambilkan, ya. Adonan rotinya sudah menunggu.'
    ]);
    return;
  }
  openDialog('Pak Budi', [
    'Selamat datang, asisten kurir baru! Aku sedang membuat roti, tapi Tepung Gandumku habis.',
    'Mungkin masih ada karung tepung di dekat sumur desa.',
    'Tolong ambilkan, nanti kuberi Roti Hangat untuk Bu Sari yang sedang berjaga di jalur timur.'
  ], {
    onEnd: () => {
      G.flags.budiStarted = true;
      AudioEngine.success();
      toast('Misi baru — Cari Tepung Gandum');
      updateHud();
    }
  });
}

function talkSari(npc) {
  if (G.flags.sariDone) {
    openDialog('Bu Sari', [
      'Jalur hutan sudah terbuka. Lentera tua Raka ada di sana, di sudut timur laut.',
      'Hati-hati dengan akar pohon yang menjulur, ya.'
    ]);
    return;
  }
  if (hasItem('bread')) {
    openDialog('Bu Sari', [
      'Aroma roti hangat! Apakah itu untukku?',
      'Ah, hangat sekali... Terima kasih. Aku sudah setengah hari menahan lapar.',
      'Kamu ingin ke hutan? Aku bukakan jalurnya. Raka bilang lentera tuanya hilang di sana.'
    ], {
      onEnd: () => {
        removeItem('bread');
        G.flags.sariDone = true;
        npc.tx = 25;
        npc.ty = 14;
        npc.x = tcx(25);
        npc.y = tcy(14);
        npc.dir = 'down';
        AudioEngine.success();
        toast('Jalur Hutan Pinggir Desa terbuka!');
        updateHud();
      }
    });
    return;
  }
  if (G.flags.budiDone) {
    openDialog('Bu Sari', [
      'Aku lapar... Seharian menjaga batas hutan membuat perutku keroncongan.',
      'Kalau kamu bertemu Pak Budi, titip pesan: aku ingin Roti Hangatnya.'
    ]);
  } else {
    openDialog('Bu Sari', [
      'Halo, kurir baru. Maaf, aku sedang lapar dan jalur hutan kujaga ketat.',
      'Pak Budi punya roti hangat paling enak di desa. Coba tanya dia, ya.'
    ]);
  }
}

function talkRaka(npc) {
  if (G.flags.rakaDone) {
    openDialog('Raka', [
      'Gerbang sudah terbuka. Menara pengawas itu menunggu di atas bukit.',
      'Pergilah. Matahari tidak akan menunggu siapa pun.'
    ]);
    return;
  }
  if (hasItem('lantern')) {
    openDialog('Raka', [
      'Lentera tuaku! Kamu menemukannya. Masih menyala... bagus.',
      'Sebagai balas budi, kubuka Gerbang Utara. Lewatlah, pemandangan senja di menara itu luar biasa.'
    ], {
      onEnd: () => {
        removeItem('lantern');
        G.flags.rakaDone = true;
        G.flags.gateOpen = true;
        AudioEngine.success();
        toast('Gerbang Utara terbuka!');
        updateHud();
      }
    });
    return;
  }
  if (G.flags.sariDone) {
    openDialog('Raka', [
      'Lentera tuaku hilang di hutan pinggir desa.',
      'Bu Sari sudah membuka jalurnya. Coba cari di sudut timur laut hutan.'
    ]);
  } else {
    openDialog('Raka', [
      'Aku kehilangan lentera tuaku di hutan...',
      'Sayangnya jalur hutan ditutup Bu Sari. Bicaralah dengannya dulu.'
    ]);
  }
}

function interactWith(id) {
  if (G.dialog.open) return;
  if (id === 'bed') {
    openDialog('Kasur', [
      'Kasur empuk dengan sarung bantal bergambar bintang.',
      'Tapi matahari belum terbenam. Aku belum boleh tidur.'
    ]);
  } else if (id === 'well') {
    if (G.flags.budiStarted && !hasItem('flour') && !G.flags.budiDone) {
      openDialog('Sumur Desa', [
        'Sumur tua dengan air sebening kaca.',
        'Di balik batu... ada karung Tepung Gandum!'
      ]);
    } else {
      openDialog('Sumur Desa', [
        'Sumur tua dengan air sebening kaca.',
        'Koin-koin kecil berkilau di dasarnya. Entah siapa yang melempar.'
      ]);
    }
  } else if (id === 'signBakery') {
    openDialog('Papan Toko', [
      '「TOKO ROTI PAK BUDI」',
      'Roti hangat · kue lapis · pesanan desa'
    ]);
  } else if (id === 'signBridge') {
    openDialog('Papan Jembatan', [
      '「← ALUN-ALUN · HUTAN →」',
      'Di bawahnya: "Hati-hati, jembatan licin setelah hujan."'
    ]);
  } else if (id === 'signForest') {
    openDialog('Papan Hutan', [
      '「HUTAN PINGGIR DESA」',
      'Jangan memetik bunga yang bersinar di malam hari.'
    ]);
  }
}

/* ---------------- update loop ---------------- */
function update(dt) {
  if (G.scene === 'play') {
    if (!G.paused) {
      updateFade(dt);
      updateDialog(dt);
      if (!G.dialog.open && !G.fade.active) updatePlayer(dt);
      updateTarget();
    }
  } else if (G.scene === 'ending') {
    G.endingT += dt;
    updateFade(dt);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (G.last || now)) / 1000);
  G.last = now;
  G.time += dt;
  update(dt);
  render(now / 1000);
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */
function boot() {
  resizeStage();
  buildSlots();
  bindInput();
  resetGame();
  G.scene = 'title';
  document.body.classList.add('hud-off');
  updateMuteButton();
  if (!document.body.classList.contains('debug')) render(performance.now() / 1000);
  requestAnimationFrame(frame);
  if (typeof setupDebugOrTests === 'function') setupDebugOrTests();
}
