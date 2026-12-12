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

// The canvas backing store is rendered at device resolution, so keep the
// logical-to-device scale here for render.js to apply every frame.
let canvasScaleX = 1;
let canvasScaleY = 1;

const $ = (id) => document.getElementById(id);
const dom = {
  frame: $('frame'),
  ui: $('ui'),
  questText: $('quest-text'),
  questCount: $('quest-count'),
  fireflyCount: $('firefly-count'),
  coinCount: $('coin-count'),
  bagSlots: $('bag-slots'),
  muteBtn: $('mute-btn'),
  bookBtn: $('book-btn'),
  minimap: $('minimap'),
  minimapWrap: $('minimap-wrap'),
  journalScreen: $('journal-screen'),
  journalMain: $('journal-main'),
  journalSide: $('journal-side'),
  journalMedals: $('journal-medals'),
  journalStats: $('journal-stats'),
  journalClose: $('journal-close'),
  journalBtn: $('journal-btn'),
  shopScreen: $('shop-screen'),
  shopCoins: $('shop-coins'),
  shopCopy: $('shop-copy'),
  shopList: $('shop-list'),
  shopClose: $('shop-close'),
  chapterTag: $('chapter-tag'),
  chapterBanner: $('chapter-banner'),
  toast: $('toast'),
  prompt: $('prompt'),
  promptLabel: $('prompt-label'),
  dialog: $('dialog'),
  dialogName: $('dialog-name'),
  dialogText: $('dialog-text'),
  dialogHint: $('dialog-hint'),
  titleScreen: $('title-screen'),
  startBtn: $('start-btn'),
  continueBtn: $('continue-btn'),
  saveNote: $('save-note'),
  endingScreen: $('ending-screen'),
  endingLine: $('ending-line'),
  endingBonus: $('ending-bonus'),
  againBtn: $('again-btn'),
  titleBtn: $('title-btn'),
  pauseScreen: $('pause-screen'),
  resumeBtn: $('resume-btn'),
  saveBtn: $('save-btn'),
  pauseSaveNote: $('pause-save-note'),
  quitBtn: $('quit-btn'),
  restartBtn: $('restart-btn'),
  controlsHint: $('controls-hint'),
  touchAction: $('touch-action'),
  fpsMeter: $('fps-meter')
};

const ITEM_INFO = Story.items;

const NAME_STYLES = Story.nameStyles;

const G = {
  scene: 'title',
  paused: false,
  maps: null,
  map: null,
  mapId: 'home',
  player: { x: 0, y: 0, dir: 'down', moving: false, walkT: 0, grace: 0 },
  flags: {},
  inventory: [],
  fireflies: [],
  coins: 0,
  hearts: {},
  visited: [],
  heartMilestones: [],
  bookOpen: false,
  shopOpen: false,
  minimapFrame: -1,
  playTime: 0,
  autoSaveT: 0,
  dayT: 0,
  completedAt: 0,
  lastSaveAt: 0,
  saveReason: '',
  saveTimer: null,
  captureFx: null,
  fps: 60,
  fpsAcc: 0,
  fpsFrames: 0,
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
  chapterTimer: null,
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

function defaultFlags() {
  return {
    letterTaken: false,
    budiStarted: false,
    budiDone: false,
    sariDone: false,
    rakaDone: false,
    gateOpen: false,
    ch2Started: false,
    memory1: false,
    memory2: false,
    memory3: false,
    ch2Done: false,
    // Chapter 3 (Cave) flags
    caveEntered: false,
    crystal1: false,
    crystal2: false,
    crystal3: false,
    finalDone: false,
    // Side quests
    sideBudiStarted: false,
    sideBudiDone: false,
    sideSariStarted: false,
    sideSariDone: false,
    sideRakaStarted: false,
    sideRakaDone: false,
    flower1: false,
    flower2: false,
    flower3: false,
    mushroom1: false,
    mushroom2: false,
    oldMapFound: false,
    // Shop
    shopVisited: false,
    upgSpeed: false,
    upgLantern: false,
    upgCharm: false,
    // Medals
    medalFirstStep: false,
    medalHelper: false,
    medalLight: false,
    medalExplorer: false,
    medalMemory: false,
    medalCrystal: false,
    medalFriend: false,
    medalRich: false,
    medalHome: false,
    ending: false
  };
}

function defaultHearts() {
  return { budi: 0, sari: 0, raka: 0, laras: 0, guardian: 0, merchant: 0 };
}

function memoryCount() {
  const f = G.flags;
  return (f.memory1 ? 1 : 0) + (f.memory2 ? 1 : 0) + (f.memory3 ? 1 : 0);
}

function allMemories() {
  return memoryCount() >= 3;
}

function crystalCount() {
  const f = G.flags;
  return (f.crystal1 ? 1 : 0) + (f.crystal2 ? 1 : 0) + (f.crystal3 ? 1 : 0);
}

function allCrystals() {
  return crystalCount() >= 3;
}

function collectibleCount(prefix) {
  let n = 0;
  for (let i = 1; i <= 3; i++) {
    if (G.flags[prefix + i]) n++;
  }
  return n;
}

function flowerCount() {
  return collectibleCount('flower');
}

function mushroomCount() {
  return collectibleCount('mushroom');
}

function sideQuestDoneCount() {
  const f = G.flags;
  return (f.sideBudiDone ? 1 : 0) + (f.sideSariDone ? 1 : 0) + (f.sideRakaDone ? 1 : 0);
}

function allSideQuests() {
  return sideQuestDoneCount() >= 3;
}

function allUpgrades() {
  const f = G.flags;
  return f.upgSpeed && f.upgLantern && f.upgCharm;
}

function medalCount() {
  let n = 0;
  for (const a of Story.achievements) {
    if (G.flags[a.flag]) n++;
  }
  return n;
}

function heartsTotal() {
  let n = 0;
  for (const k of Object.keys(G.hearts)) n += G.hearts[k] || 0;
  return n;
}

function storyState() {
  return {
    flags: G.flags,
    has: hasItem,
    fireflies: G.fireflies.length,
    fireflyTotal: fireflyTotal(),
    coins: G.coins,
    hearts: G.hearts,
    flowerCount: flowerCount(),
    mushroomCount: mushroomCount(),
    medals: medalCount(),
    sideDone: sideQuestDoneCount()
  };
}

function addCoins(amount, reason) {
  const n = Math.max(0, Math.round(amount || 0));
  if (!n) return;
  G.coins += n;
  AudioEngine.coin();
  updateHud();
  if (reason !== 'silent') toast('+' + n + ' koin');
  checkAchievements();
  queueSave(reason || 'coins');
}

function awardHeart(npc, key) {
  const token = npc + ':' + key;
  if (!G.hearts[npc]) G.hearts[npc] = 0;
  if (G.heartMilestones.includes(token)) return false;
  G.heartMilestones.push(token);
  G.hearts[npc] = Math.min(3, G.hearts[npc] + 1);
  updateHud();
  return true;
}

function achievementMet(id) {
  const f = G.flags;
  if (id === 'firstStep') return !!f.letterTaken;
  if (id === 'helper') return !!(f.budiDone && f.sariDone && f.rakaDone);
  if (id === 'lightkeeper') return G.fireflies.length >= fireflyTotal();
  if (id === 'explorer') return G.visited.length >= 5;
  if (id === 'memory') return allMemories();
  if (id === 'crystal') return allCrystals();
  if (id === 'friend') return allSideQuests();
  if (id === 'rich') return G.coins >= 20;
  if (id === 'home') return !!f.ending;
  return false;
}

function checkAchievements(silent) {
  let unlocked = 0;
  let lastName = '';
  for (const a of Story.achievements) {
    if (G.flags[a.flag]) continue;
    if (!achievementMet(a.id)) continue;
    G.flags[a.flag] = true;
    unlocked++;
    lastName = a.name;
  }
  if (!unlocked) return 0;
  if (!silent) {
    toast(unlocked > 1
      ? unlocked + ' medali terbuka — ' + lastName + ' dan lainnya'
      : 'Medali terbuka — ' + lastName);
    AudioEngine.fanfare();
    queueSave('medal');
  }
  updateHud();
  return unlocked;
}

function fireflyTotal() {
  if (!G.maps) return 6;
  let n = 0;
  for (const id of Object.keys(G.maps)) n += (G.maps[id].fireflies || []).length;
  return n;
}

function recomputeDayT() {
  const f = G.flags;
  const done = (f.budiDone ? 1 : 0) + (f.sariDone ? 1 : 0) + (f.rakaDone ? 1 : 0);
  const total = Math.max(1, fireflyTotal());
  const k = (done / 3) * 0.62 + (G.fireflies.length / total) * 0.38;
  G.dayT = clamp(k, 0, 1);
  if (f.gateOpen) G.dayT = Math.max(G.dayT, 0.82);
  if (f.ch2Started) G.dayT = Math.max(G.dayT, 0.94);
}

function formatClock(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '';
  }
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  const m = Math.floor(s / 60);
  if (m < 1) return s + ' detik';
  return m + ' menit';
}

function queueSave(reason) {
  if (typeof SaveSystem === 'undefined' || G.debug) return;
  if (G.scene !== 'play' && G.scene !== 'ending') return;
  clearTimeout(G.saveTimer);
  G.saveTimer = setTimeout(() => {
    G.saveTimer = null;
    SaveSystem.save(reason || 'auto');
    updatePauseSaveNote();
  }, 220);
}

function flushSave(reason) {
  clearTimeout(G.saveTimer);
  G.saveTimer = null;
  if (typeof SaveSystem === 'undefined') return false;
  const ok = SaveSystem.save(reason || 'flush');
  updatePauseSaveNote();
  return ok;
}

function updatePauseSaveNote(extra) {
  if (!dom.pauseSaveNote) return;
  if (extra) {
    dom.pauseSaveNote.textContent = extra;
    return;
  }
  if (!G.lastSaveAt) {
    dom.pauseSaveNote.textContent = 'Progres tersimpan otomatis saat misi selesai.';
    return;
  }
  dom.pauseSaveNote.textContent = 'Tersimpan ' + formatClock(G.lastSaveAt) + ' · ' +
    Math.floor(G.playTime / 60) + ' menit bermain';
}

/* ---------------- ui setup ---------------- */
function resizeStage() {
  const sw = window.innerWidth;
  const sh = window.innerHeight;
  const dpr = Math.max(1, window.devicePixelRatio || 1);

  let s = Math.min((sw * 0.97) / VW, (sh * 0.94) / VH);
  if (s >= 2) s = Math.floor(s);
  // Keep the stage at a sane size on very large displays.
  s = Math.min(s, 6);

  let cssW = Math.round(VW * s);
  let cssH = Math.round(VH * s);

  // Render into a backing store sized in real device pixels. A small canvas
  // stretched to a fractional CSS scale can leave a one-scanline seam across
  // the whole screen on some GPUs, so we never let the compositor resample.
  let bw = Math.max(VW, Math.round(cssW * dpr));
  let bh = Math.max(VH, Math.round(cssH * dpr));

  // When the device size is close to a whole number of game pixels, snap to
  // it so every art pixel is exactly the same size (crisper pixel art).
  const k = Math.round(bw / VW);
  const nearK = k >= 1 &&
    Math.abs(VW * k - bw) <= bw * 0.08 &&
    Math.abs(VH * k - bh) <= bh * 0.08;
  if (nearK && (VW * k) / dpr <= sw && (VH * k) / dpr <= sh) {
    bw = VW * k;
    bh = VH * k;
  }
  cssW = bw / dpr;
  cssH = bh / dpr;

  dom.frame.style.width = cssW + 'px';
  dom.frame.style.height = cssH + 'px';
  dom.frame.style.setProperty('--s', (cssW / VW).toFixed(2));

  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  canvasScaleX = bw / VW;
  canvasScaleY = bh / VH;
  ctx.setTransform(canvasScaleX, 0, 0, canvasScaleY, 0, 0);
  ctx.imageSmoothingEnabled = false;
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
  if (!f.budiStarted) return 'Temui Pak Budi di toko roti, di barat alun-alun.';
  if (!f.budiDone) {
    if (hasItem('flour')) return 'Antar Tepung Gandum ke Pak Budi.';
    return 'Cari Tepung Gandum di dekat sumur alun-alun.';
  }
  if (!f.sariDone) {
    if (hasItem('bread')) return 'Berikan Roti Hangat ke Bu Sari di jalur timur.';
    return 'Temui Bu Sari di jalur timur desa.';
  }
  if (!f.rakaDone) {
    if (hasItem('lantern')) return 'Kembalikan Lentera Tua ke Raka di gerbang utara.';
    return 'Cari Lentera Tua di Hutan Pinggir Desa.';
  }
  if (f.ch2Done || G.mapId === 'cave') {
    if (!allCrystals()) {
      return 'Cari Kristal Penjaga di Gua Tersembunyi (' + crystalCount() + '/3).';
    }
    return 'Bawa ketiga kristal ke cahaya ibu di puncak menara.';
  }
  if (f.ch2Started || G.mapId === 'hill') {
    if (!allMemories()) {
      return 'Kumpulkan pecahan kenangan di Bukit Menara (' + memoryCount() + '/3).';
    }
    return 'Temui cahaya di depan menara.';
  }
  if (G.fireflies.length < fireflyTotal()) {
    return 'Kunang-kunang masih berserakan. Lewati Gerbang Utara bila siap.';
  }
  return 'Lewati Gerbang Utara dan naik ke Bukit Menara.';
}

function updateHud() {
  const f = G.flags;
  const chapter3 = f.caveEntered || G.mapId === 'cave' || f.ch2Done;
  const chapter2 = !chapter3 && (f.ch2Started || G.mapId === 'hill');
  const done = (f.budiDone ? 1 : 0) + (f.sariDone ? 1 : 0) + (f.rakaDone ? 1 : 0);
  recomputeDayT();
  if (dom.chapterTag) {
    dom.chapterTag.textContent = chapter3 ? 'BAB 3' : (chapter2 ? 'BAB 2' : 'BAB 1');
  }
  if (dom.questCount) {
    if (chapter3) dom.questCount.textContent = crystalCount() + '/3';
    else if (chapter2) dom.questCount.textContent = memoryCount() + '/3';
    else dom.questCount.textContent = done + '/3';
  }
  if (dom.questText) dom.questText.textContent = objectiveText();
  if (dom.fireflyCount) {
    const total = fireflyTotal();
    dom.fireflyCount.textContent = '✦ ' + G.fireflies.length + '/' + total;
    dom.fireflyCount.classList.toggle('complete', G.fireflies.length >= total);
  }
  if (dom.coinCount) {
    dom.coinCount.textContent = '◈ ' + G.coins;
  }
  syncMinimap();
  syncBag();
}

function syncMinimap() {
  if (!dom.minimapWrap) return;
  const show = !!G.flags.oldMapFound;
  dom.minimapWrap.classList.toggle('hidden', !show);
  document.body.classList.toggle('has-map', show);
}

function toast(msg) {
  dom.toast.innerHTML = '<span class="spark">✦</span>' + msg;
  dom.toast.classList.add('show');
  clearTimeout(G.toastTimer);
  G.toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2700);
}

function showChapterBanner(kicker, title) {
  if (!dom.chapterBanner) return;
  if (/[?&]test=1/.test(location.search)) return;
  const kick = dom.chapterBanner.querySelector('.chapter-kicker');
  const head = dom.chapterBanner.querySelector('h3');
  if (kick) kick.textContent = kicker;
  if (head) head.textContent = title;
  clearTimeout(G.chapterTimer);
  dom.chapterBanner.classList.remove('hidden', 'show');
  requestAnimationFrame(() => dom.chapterBanner.classList.add('show'));
  G.chapterTimer = setTimeout(() => {
    dom.chapterBanner.classList.remove('show');
    G.chapterTimer = setTimeout(() => dom.chapterBanner.classList.add('hidden'), 450);
  }, 3200);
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
  clearTimeout(G.saveTimer);
  G.saveTimer = null;
  G.maps = World.createMaps();
  G.mapId = 'home';
  G.map = G.maps.home;
  G.player = { x: G.map.spawn.x, y: G.map.spawn.y, dir: 'down', moving: false, walkT: 0, grace: 0.4 };
  G.flags = defaultFlags();
  G.inventory = [];
  G.fireflies = [];
  G.coins = 0;
  G.hearts = defaultHearts();
  G.visited = ['home'];
  G.heartMilestones = [];
  G.bookOpen = false;
  G.shopOpen = false;
  G.minimapFrame = -1;
  G.playTime = 0;
  G.autoSaveT = 0;
  G.dayT = 0;
  G.completedAt = 0;
  G.lastSaveAt = 0;
  G.saveReason = '';
  G.captureFx = null;
  G.dialog = { open: false, lines: [], i: 0, shown: 0, lastShown: -1, speaker: '', onEnd: null };
  G.fade = { active: false, t: 0, phase: 'out', cb: null, dur: 0.24 };
  G.target = null;
  G.paused = false;
  G.endingT = 0;
  G.endingShown = false;
  clearTimeout(G.endingTimer);
  clearTimeout(G.toastTimer);
  clearTimeout(G.chapterTimer);
  keys.up = keys.down = keys.left = keys.right = false;
  dom.dialog.classList.add('hidden');
  dom.prompt.classList.add('hidden');
  dom.pauseScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  if (dom.journalScreen) dom.journalScreen.classList.add('hidden');
  if (dom.shopScreen) dom.shopScreen.classList.add('hidden');
  dom.toast.classList.remove('show');
  if (dom.chapterBanner) dom.chapterBanner.classList.add('hidden');
  if (dom.chapterBanner) dom.chapterBanner.classList.remove('show');
  document.body.classList.remove('ending-mode', 'hud-off', 'playing', 'book-open', 'shop-open');
  updateHud();
}

function refreshTitleSave() {
  if (typeof SaveSystem === 'undefined') return;
  const info = SaveSystem.summary();
  if (!info) {
    dom.continueBtn.classList.add('hidden');
    dom.startBtn.textContent = 'MULAI PETUALANGAN';
    dom.startBtn.classList.remove('secondary');
    dom.saveNote.classList.add('hidden');
    return;
  }
  dom.continueBtn.classList.remove('hidden');
  dom.continueBtn.textContent = info.completed ? 'LIHAT KENANGAN' : 'LANJUTKAN PERJALANAN';
  dom.startBtn.textContent = 'MULAI BARU';
  dom.startBtn.classList.add('secondary');
  dom.saveNote.classList.remove('hidden');
  const progress = info.chapter === 3
    ? info.crystals + '/3 kristal'
    : info.chapter === 2
      ? info.memories + '/3 kenangan'
      : info.questDone + '/3 misi';
  dom.saveNote.innerHTML = 'Progres tersimpan · <strong>' + progress + '</strong> · ' +
    '<strong>' + info.fireflies + '/6</strong> kunang-kunang · ' +
    '<strong>◈ ' + (info.coins || 0) + '</strong> · ' +
    '<strong>❖ ' + (info.medals || 0) + '/9</strong> · ' + formatDuration(info.playTime);
}

function newGame(showIntro) {
  AudioEngine.init();
  AudioEngine.playMusic();
  updateMuteButton();
  resetGame();
  G.scene = 'play';
  G.debug = false;
  G.completedAt = 0;
  document.body.classList.add('playing');
  document.body.classList.remove('hud-off', 'ending-mode');
  dom.titleScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  dom.pauseScreen.classList.add('hidden');
  G.fade = { active: true, t: 0, phase: 'in', cb: null, dur: 0.3 };
  updateHud();
  updatePauseSaveNote();
  if (typeof SaveSystem !== 'undefined') SaveSystem.save('new');
  if (showIntro !== false) {
    openDialog('Narasi', Story.prologue, {
      onEnd: () => {
        showChapterBanner('BAB 1', 'SURAT YANG MENUNGGU');
        queueSave('chapter1');
      }
    });
  }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function startGame() {
  if (G.scene !== 'title') return;
  if (typeof SaveSystem !== 'undefined' && SaveSystem.exists()) {
    if (!window.confirm('Mulai petualangan baru? Progres yang tersimpan akan ditimpa.')) return;
  }
  newGame(true);
}

function loadGame() {
  if (typeof SaveSystem === 'undefined') return;
  const data = SaveSystem.applyAll();
  if (!data) {
    refreshTitleSave();
    return;
  }
  AudioEngine.init();
  AudioEngine.playMusic();
  updateMuteButton();
  document.body.classList.add('playing');
  document.body.classList.remove('hud-off');
  dom.titleScreen.classList.add('hidden');
  dom.pauseScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  updateHud();
  updatePauseSaveNote();

  if (G.scene === 'ending') {
    G.endingT = 12;
    G.endingShown = true;
    document.body.classList.remove('playing');
    document.body.classList.add('hud-off', 'ending-mode');
    dom.endingScreen.classList.remove('hidden');
    updateEndingCopy();
    dom.endingScreen.classList.add('show');
  } else {
    G.scene = 'play';
    G.fade = { active: true, t: 0, phase: 'in', cb: null, dur: 0.35 };
    toast('Selamat datang kembali — perjalananmu tersimpan.');
  }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function restartGame() {
  clearTimeout(G.endingTimer);
  newGame(true);
}

function showTitle() {
  clearTimeout(G.endingTimer);
  resetGame();
  G.scene = 'title';
  document.body.classList.remove('playing', 'ending-mode');
  document.body.classList.add('hud-off');
  dom.titleScreen.classList.remove('hidden');
  dom.pauseScreen.classList.add('hidden');
  dom.endingScreen.classList.add('hidden');
  dom.endingScreen.classList.remove('show');
  refreshTitleSave();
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
    updatePauseSaveNote();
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
  if (G.scene !== 'play' || G.paused || G.fade.active || G.bookOpen || G.shopOpen) return;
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
      if (G.bookOpen) { closeJournal(); return; }
      if (G.shopOpen) { closeShop(); return; }
      togglePause();
      return;
    }
    if (e.code === 'KeyQ' || e.code === 'KeyB') {
      e.preventDefault();
      if (!e.repeat) toggleJournal();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      toggleMute();
      return;
    }
    if (G.bookOpen || G.shopOpen) {
      if (KEYMAP[e.code] || ACTION_KEYS.has(e.code)) e.preventDefault();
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
  dom.continueBtn.addEventListener('click', () => loadGame());
  dom.againBtn.addEventListener('click', () => restartGame());
  dom.titleBtn.addEventListener('click', () => {
    flushSave('title');
    showTitle();
  });
  dom.resumeBtn.addEventListener('click', () => togglePause(false));
  dom.saveBtn.addEventListener('click', () => {
    const ok = flushSave('manual');
    updatePauseSaveNote(ok ? 'Tersimpan pada ' + formatClock(Date.now()) + '.' : 'Penyimpanan tidak tersedia di browser ini.');
    if (ok) AudioEngine.saveChime();
  });
  dom.quitBtn.addEventListener('click', () => {
    flushSave('quit');
    showTitle();
  });
  dom.restartBtn.addEventListener('click', () => {
    const hasProgress = G.flags.letterTaken || G.flags.ending || G.playTime > 20;
    if (hasProgress && !window.confirm('Mulai ulang dari rumah? Progres saat ini akan ditimpa.')) return;
    dom.pauseScreen.classList.add('hidden');
    restartGame();
  });
  dom.muteBtn.addEventListener('click', () => toggleMute());
  if (dom.bookBtn) dom.bookBtn.addEventListener('click', () => toggleJournal());
  if (dom.journalBtn) dom.journalBtn.addEventListener('click', () => {
    if (G.paused) togglePause(false);
    openJournal();
  });
  if (dom.journalClose) dom.journalClose.addEventListener('click', () => closeJournal());
  if (dom.shopClose) dom.shopClose.addEventListener('click', () => closeShop());
  dom.dialog.addEventListener('click', () => advanceDialog());

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushSave('hidden');
  });
  window.addEventListener('pagehide', () => flushSave('pagehide'));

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
    if (n.hidden) continue;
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
    const speed = SPEED * (G.flags.upgSpeed ? 1.18 : 1);
    movePlayer((dx / len) * speed * dt, (dy / len) * speed * dt);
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
  if (!G.visited.includes(id)) G.visited.push(id);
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
  checkAchievements();

  if (id === 'hill' && !G.flags.ch2Started) {
    G.flags.ch2Started = true;
    updateHud();
    openDialog('Narasi', Story.chapter2Intro, {
      onEnd: () => {
        showChapterBanner('BAB 2', 'CAHAYA DI BUKIT MENARA');
        queueSave('chapter2');
      }
    });
  }

  if (id === 'cave') {
    const guardian = G.maps.cave.npcs.find((n) => n.id === 'guardian');
    if (guardian) guardian.hidden = false;
    if (!G.flags.caveEntered) {
      G.flags.caveEntered = true;
      updateHud();
      openDialog('Narasi', Story.chapter3Intro, {
        onEnd: () => {
          showChapterBanner('BAB 3', 'KRISTAL PENJAGA');
          queueSave('chapter3');
        }
      });
    } else {
      updateHud();
    }
  }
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

function updateEndingCopy() {
  const copy = Story.ending({ fireflies: G.fireflies.length, fireflyTotal: fireflyTotal() });
  if (dom.endingLine) dom.endingLine.innerHTML = copy.line;
  if (dom.endingBonus) {
    const stats = Story.endingStats({
      coins: G.coins,
      medals: medalCount(),
      sideDone: sideQuestDoneCount()
    });
    dom.endingBonus.innerHTML = copy.bonus + '<br><span class="ending-stats">' + stats + '</span>';
  }
}

function startEnding() {
  if (G.flags.ending) return;
  G.flags.ending = true;
  G.flags.ch2Done = true;
  G.completedAt = Date.now();
  checkAchievements();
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
    updateEndingCopy();
    if (typeof SaveSystem !== 'undefined') SaveSystem.save('ending');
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
  if (G.scene !== 'play' || G.paused || G.dialog.open || G.fade.active || G.bookOpen || G.shopOpen) {
    G.target = null;
    setPrompt(false);
    return;
  }
  const p = G.player;
  let best = null;
  let bestD = Infinity;

  for (const f of G.map.fireflies || []) {
    if (G.fireflies.includes(f.id)) continue;
    const d = distance(p.x, p.y, f.x, f.y);
    if (d < 28 && d < bestD) {
      bestD = d;
      best = { kind: 'firefly', ref: f, label: 'Tangkap kunang-kunang', tipX: f.x, tipY: f.y - 14 };
    }
  }
  for (const n of G.map.npcs) {
    if (n.hidden) continue;
    const d = distance(p.x, p.y, n.x, n.y);
    if (d < 36 && d < bestD) {
      bestD = d;
      best = { kind: 'npc', ref: n, label: 'Bicara · ' + n.name, tipX: n.x, tipY: n.y - 30 };
    }
  }
  for (const m of G.map.memories || []) {
    if (G.flags[m.flag]) continue;
    const d = distance(p.x, p.y, m.x, m.y);
    if (d < 30 && d < bestD) {
      bestD = d;
      best = { kind: 'memory', ref: m, label: 'Sentuh kenangan', tipX: m.x, tipY: m.y - 22 };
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
  else if (t.kind === 'firefly') catchFirefly(t.ref);
  else if (t.kind === 'memory') touchMemory(t.ref);
  else if (t.kind === 'interact') interactWith(t.id);
}

/* ---------------- fireflies ---------------- */
function catchFirefly(f) {
  if (!f || G.fireflies.includes(f.id)) return;
  G.fireflies.push(f.id);
  G.captureFx = { x: f.x, y: f.y, mapId: G.mapId, t: 0 };
  setPrompt(false);
  G.target = null;
  AudioEngine.sparkle();
  if (navigator.vibrate) {
    try { navigator.vibrate(12); } catch (e) { /* ignore */ }
  }
  const total = fireflyTotal();
  if (G.fireflies.length >= total) {
    toast('Semua kunang-kunang berkumpul — menara menunggu!');
  } else {
    toast('Kunang-kunang ' + G.fireflies.length + '/' + total + ' mengikuti langkahmu');
  }
  updateHud();
  checkAchievements();
  queueSave('firefly');
}

/* ---------------- memory shards (chapter 2) ---------------- */
function touchMemory(m) {
  if (!m || G.flags[m.flag]) return;
  G.flags[m.flag] = true;
  G.captureFx = { x: m.x, y: m.y, mapId: G.mapId, t: 0 };
  setPrompt(false);
  G.target = null;
  AudioEngine.sparkle();
  updateHud();
  openDialog('Kenangan', Story.memories[m.id] || [], {
    onEnd: () => {
      if (allMemories()) {
        const echo = G.maps.hill && G.maps.hill.npcs.find((n) => n.id === 'laras');
        if (echo) echo.hidden = false;
        toast('Jalan ke menara terbuka — cahaya itu menunggumu');
        AudioEngine.success();
      } else {
        toast('Pecahan kenangan ' + memoryCount() + '/3 menyatu');
      }
      updateHud();
      checkAchievements();
      queueSave('memory');
    }
  });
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
    openDialog('Surat Tugas', Story.letter);
  } else if (item.id === 'flour') {
    addItem('flour');
    AudioEngine.pickup();
    toast('Tepung Gandum masuk tas');
    openDialog('Tas', Story.pickup.flour);
  } else if (item.id === 'lantern') {
    addItem('lantern');
    AudioEngine.pickup();
    toast('Lentera Tua masuk tas');
    openDialog('Tas', Story.pickup.lantern);
  } else if (item.id.indexOf('crystal') === 0) {
    G.flags[item.id] = true;
    AudioEngine.sparkle();
    toast(crystalCount() >= 3
      ? 'Ketiga kristal penjaga berkumpul!'
      : 'Kristal penjaga ' + crystalCount() + '/3');
    openDialog('Kristal', Story.cavePickup[item.id] || []);
  } else if (item.id.indexOf('coin') === 0) {
    addCoins(item.value || 1, 'coin');
  } else if (item.id.indexOf('flower') === 0) {
    G.flags[item.id] = true;
    AudioEngine.pickup();
    const n = flowerCount();
    toast(n >= 3 ? 'Tiga bunga liar terkumpul' : 'Bunga liar ' + n + '/3');
    openDialog('Bunga Liar', Story.flowerPickup(n));
  } else if (item.id.indexOf('mushroom') === 0) {
    G.flags[item.id] = true;
    AudioEngine.pickup();
    const n = mushroomCount();
    toast(n >= 2 ? 'Dua jamur hutan terkumpul' : 'Jamur hutan ' + n + '/2');
    openDialog('Jamur', Story.mushroomPickup(n));
  } else if (item.id === 'oldmap') {
    G.flags.oldMapFound = true;
    AudioEngine.sparkle();
    toast('Peta Perjalanan terbuka di buku catatan');
    openDialog('Peta Lama', Story.oldMap);
  }
  updateHud();
  checkAchievements();
  queueSave('item');
}

/* ---------------- npc dialogue ---------------- */
function talkNpc(npc) {
  if (G.dialog.open) return;
  if (npc.id === 'budi') talkBudi(npc);
  else if (npc.id === 'sari') talkSari(npc);
  else if (npc.id === 'raka') talkRaka(npc);
  else if (npc.id === 'laras') talkLaras(npc);
  else if (npc.id === 'guardian') talkGuardian(npc);
  else if (npc.id === 'merchant') talkMerchant(npc);
}

function talkBudi(npc) {
  if (G.flags.budiDone && !G.flags.sideBudiDone) {
    openDialog('Pak Budi', Story.sideBudi(storyState()), {
      onEnd: () => resolveSideBudi()
    });
    return;
  }
  openDialog('Pak Budi', Story.budi(storyState()), {
    onEnd: () => {
      awardHeart('budi', 'talk');
      if (!G.flags.letterTaken || G.flags.budiDone) {
        checkAchievements();
        return;
      }
      if (hasItem('flour')) {
        removeItem('flour');
        addItem('bread');
        G.flags.budiStarted = true;
        G.flags.budiDone = true;
        awardHeart('budi', 'quest');
        AudioEngine.success();
        toast('Misi selesai — Roti Hangat didapat');
        updateHud();
        checkAchievements();
        queueSave('quest-budi');
      } else if (!G.flags.budiStarted) {
        G.flags.budiStarted = true;
        AudioEngine.success();
        toast('Misi baru — Cari Tepung Gandum');
        updateHud();
        checkAchievements();
        queueSave('quest-budi-start');
      }
    }
  });
}

function resolveSideBudi() {
  const f = G.flags;
  if (!f.sideBudiStarted) {
    f.sideBudiStarted = true;
    AudioEngine.success();
    toast('Misi sampingan — cari 3 bunga liar');
  } else if (flowerCount() >= 3 && !f.sideBudiDone) {
    f.sideBudiDone = true;
    awardHeart('budi', 'side');
    addCoins(4, 'silent');
    AudioEngine.success();
    toast('Bunga untuk Toko selesai — 4 koin');
  }
  updateHud();
  checkAchievements();
  queueSave('side-budi');
}

function talkSari(npc) {
  if (G.flags.sariDone && !G.flags.sideSariDone) {
    openDialog('Bu Sari', Story.sideSari(storyState()), {
      onEnd: () => resolveSideSari(npc)
    });
    return;
  }
  openDialog('Bu Sari', Story.sari(storyState()), {
    onEnd: () => {
      awardHeart('sari', 'talk');
      if (G.flags.sariDone || !hasItem('bread')) {
        checkAchievements();
        return;
      }
      removeItem('bread');
      G.flags.sariDone = true;
      awardHeart('sari', 'quest');
      npc.tx = 25;
      npc.ty = 14;
      npc.x = tcx(25);
      npc.y = tcy(14);
      npc.dir = 'down';
      AudioEngine.success();
      toast('Jalur Hutan Pinggir Desa terbuka!');
      updateHud();
      checkAchievements();
      queueSave('quest-sari');
    }
  });
}

function resolveSideSari(npc) {
  const f = G.flags;
  if (!f.sideSariStarted) {
    f.sideSariStarted = true;
    AudioEngine.success();
    toast('Misi sampingan — cari 2 jamur hutan');
  } else if (mushroomCount() >= 2 && !f.sideSariDone) {
    f.sideSariDone = true;
    awardHeart('sari', 'side');
    addCoins(3, 'silent');
    AudioEngine.success();
    toast('Ramuan Sore selesai — 3 koin');
  }
  updateHud();
  checkAchievements();
  queueSave('side-sari');
}

function talkRaka(npc) {
  if (G.flags.rakaDone && !G.flags.sideRakaDone) {
    openDialog('Raka', Story.sideRaka(storyState()), {
      onEnd: () => resolveSideRaka()
    });
    return;
  }
  openDialog('Raka', Story.raka(storyState()), {
    onEnd: () => {
      awardHeart('raka', 'talk');
      if (G.flags.rakaDone || !hasItem('lantern')) {
        checkAchievements();
        return;
      }
      removeItem('lantern');
      G.flags.rakaDone = true;
      G.flags.gateOpen = true;
      awardHeart('raka', 'quest');
      AudioEngine.success();
      toast('Gerbang Utara terbuka — Bukit Menara menunggu');
      updateHud();
      checkAchievements();
      queueSave('quest-raka');
    }
  });
}

function resolveSideRaka() {
  const f = G.flags;
  if (!f.sideRakaStarted) {
    f.sideRakaStarted = true;
    AudioEngine.success();
    toast('Misi sampingan — cari Peta Lama di bukit');
  } else if (f.oldMapFound && !f.sideRakaDone) {
    f.sideRakaDone = true;
    awardHeart('raka', 'side');
    addCoins(5, 'silent');
    AudioEngine.success();
    toast('Peta Lama selesai — 5 koin');
  }
  updateHud();
  checkAchievements();
  queueSave('side-raka');
}

function talkLaras(npc) {
  awardHeart('laras', 'talk');
  if (!allMemories()) {
    openDialog('Ibu', [
      'Suaranya masih terlalu jauh. Kumpulkan dulu tiga pecahan kenangan di bukit.'
    ]);
    return;
  }
  if (!G.flags.ch2Done) {
    openDialog('Narasi', Story.towerIntro, {
      onEnd: () => {
        openDialog('Ibu', Story.towerWords, {
          onEnd: () => {
            openDialog('Ibu', Story.towerCave, {
              onEnd: () => {
                G.flags.ch2Done = true;
                awardHeart('laras', 'chapter');
                updateHud();
                toast('Gua Tersembunyi terbuka di utara bukit');
                AudioEngine.success();
                checkAchievements();
                queueSave('chapter3-start');
              }
            });
          }
        });
      }
    });
    return;
  }
  if (!allCrystals()) {
    openDialog('Ibu', Story.towerReminder(storyState()));
    return;
  }
  awardHeart('laras', 'ending');
  openDialog('Narasi', Story.towerFarewell, {
    onEnd: () => startEnding()
  });
}

function talkGuardian(npc) {
  awardHeart('guardian', 'talk');
  if (allCrystals()) awardHeart('guardian', 'crystals');
  openDialog('Penjaga Gua', Story.guardian(storyState()), {
    onEnd: () => {
      updateHud();
      checkAchievements();
      queueSave('guardian');
    }
  });
}

function talkMerchant(npc) {
  awardHeart('merchant', 'talk');
  openDialog('Pedagang Keliling', Story.merchant(storyState()), {
    onEnd: () => {
      openShop();
      queueSave('merchant');
    }
  });
}

function interactWith(id) {
  if (G.dialog.open) return;
  if (id === 'bed') {
    const saved = flushSave('bed');
    AudioEngine.saveChime();
    openDialog('Kasur', Story.bed(saved));
  } else if (id === 'journal') {
    openDialog('Buku Catatan', Story.journal);
  } else if (id === 'well') {
    openDialog('Sumur Desa', Story.well(storyState()));
  } else if (id === 'signBakery') {
    openDialog('Papan Toko', Story.signBakery);
  } else if (id === 'signBridge') {
    openDialog('Papan Jembatan', Story.signBridge);
  } else if (id === 'signForest') {
    openDialog('Papan Hutan', Story.signForest);
  } else if (id === 'signHill') {
    openDialog('Papan Bukit', Story.signHill);
  }
}

/* ---------------- journal (quest log) ---------------- */
function heartBar(n) {
  let s = '';
  for (let i = 0; i < 3; i++) s += i < n ? '♥' : '♡';
  return s;
}

function mainQuestSteps() {
  const f = G.flags;
  return [
    { group: 'BAB 1 — SURAT YANG MENUNGGU' },
    { label: 'Baca Surat Tugas di meja rumah', done: !!f.letterTaken },
    { label: 'Bantu Pak Budi membuat roti', done: !!f.budiDone, active: !!f.budiStarted || !!f.letterTaken },
    { label: 'Antar Roti Hangat ke Bu Sari', done: !!f.sariDone, active: !!f.budiDone },
    { label: 'Kembalikan Lentera Tua ke Raka', done: !!f.rakaDone, active: !!f.sariDone },
    { group: 'BAB 2 — CAHAYA DI BUKIT MENARA' },
    { label: 'Naiki Bukit Menara lewat Gerbang Utara', done: !!f.ch2Started, active: !!f.rakaDone },
    { label: 'Sentuh 3 pecahan kenangan', done: allMemories(), active: !!f.ch2Started, progress: memoryCount() + '/3' },
    { label: 'Temui cahaya Ibu di depan menara', done: !!f.ch2Done, active: allMemories() },
    { group: 'BAB 3 — KRISTAL PENJAGA' },
    { label: 'Masuk Gua Tersembunyi', done: !!f.caveEntered, active: !!f.ch2Done },
    { label: 'Pulihkan 3 Kristal Penjaga', done: allCrystals(), active: !!f.caveEntered, progress: crystalCount() + '/3' },
    { label: 'Nyalakan menara di puncak', done: !!f.ending, active: allCrystals() }
  ];
}

function renderJournal() {
  const steps = mainQuestSteps();
  let seenCurrent = false;
  const mainHtml = steps.map((s) => {
    if (s.group) return '<li class="jq-group">' + s.group + '</li>';
    let state;
    if (s.done) { state = 'done'; }
    else if (!seenCurrent && s.active !== false) { state = 'current'; seenCurrent = true; }
    else { state = 'todo'; }
    const mark = state === 'done' ? '✓' : (state === 'current' ? '▸' : '·');
    const prog = s.progress ? ' <em>' + s.progress + '</em>' : '';
    return '<li class="jq ' + state + '"><span class="jq-mark">' + mark + '</span>' +
      '<span>' + s.label + prog + '</span></li>';
  }).join('');
  dom.journalMain.innerHTML = mainHtml;

  const sideHtml = Story.sideQuests.map((q) => {
    const f = G.flags;
    const done = !!f[q.done];
    const started = !!f[q.started];
    const unlocked = q.id === 'budi' ? f.budiDone
      : q.id === 'sari' ? f.sariDone
        : q.id === 'raka' ? f.rakaDone : true;
    let progress = '';
    if (q.id === 'budi') progress = flowerCount() + '/3';
    if (q.id === 'sari') progress = mushroomCount() + '/2';
    if (q.id === 'raka') progress = f.oldMapFound ? '1/1' : '0/1';
    let state = done ? 'done' : (started ? 'current' : (unlocked ? 'available' : 'locked'));
    let mark = done ? '✓' : (started ? '▸' : (unlocked ? '!' : '·'));
    return '<li class="jq ' + state + '"><span class="jq-mark">' + mark + '</span><span>' +
      '<b>' + q.name + '</b> · ' + q.giver + (done || started ? ' <em>' + progress + '</em>' : '') +
      '<br><small>' + q.desc + '</small></span></li>';
  }).join('');
  dom.journalSide.innerHTML = sideHtml;

  dom.journalMedals.innerHTML = Story.achievements.map((a) => {
    const on = !!G.flags[a.flag];
    return '<div class="medal' + (on ? ' on' : '') + '">' +
      '<span class="medal-icon">' + (on ? '❖' : '·') + '</span>' +
      '<b>' + a.name + '</b><small>' + a.desc + '</small></div>';
  }).join('');

  const heartNames = [
    ['budi', 'Pak Budi'], ['sari', 'Bu Sari'], ['raka', 'Raka'],
    ['laras', 'Ibu'], ['guardian', 'Penjaga Gua'], ['merchant', 'Pedagang']
  ];
  const hearts = heartNames.map((h) =>
    '<span class="heart-row">' + h[1] + ' <em>' + heartBar(G.hearts[h[0]] || 0) + '</em></span>'
  ).join('');
  dom.journalStats.innerHTML =
    '<div class="stat-grid">' +
    '<span>Waktu <b>' + formatDuration(G.playTime) + '</b></span>' +
    '<span>Koin <b>◈ ' + G.coins + '</b></span>' +
    '<span>Kunang-kunang <b>' + G.fireflies.length + '/' + fireflyTotal() + '</b></span>' +
    '<span>Medali <b>' + medalCount() + '/' + Story.achievements.length + '</b></span>' +
    '<span>Misi sampingan <b>' + sideQuestDoneCount() + '/3</b></span>' +
    '<span>Peta <b>' + G.visited.length + '/5</b></span>' +
    '</div><div class="heart-grid">' + hearts + '</div>';
}

function openJournal() {
  if (G.scene !== 'play' || G.dialog.open || G.fade.active || G.shopOpen) return;
  G.bookOpen = true;
  clearKeys();
  setPrompt(false);
  renderJournal();
  document.body.classList.add('book-open');
  dom.journalScreen.classList.remove('hidden');
  AudioEngine.blip();
}

function closeJournal() {
  if (!G.bookOpen) return;
  G.bookOpen = false;
  dom.journalScreen.classList.add('hidden');
  document.body.classList.remove('book-open');
  AudioEngine.blip();
}

function toggleJournal() {
  if (G.bookOpen) { closeJournal(); return; }
  if (G.scene !== 'play' || G.dialog.open || G.fade.active || G.shopOpen) return;
  if (G.paused) togglePause(false);
  openJournal();
}

/* ---------------- shop ---------------- */
function openShop() {
  if (G.scene !== 'play') return;
  G.shopOpen = true;
  G.flags.shopVisited = true;
  clearKeys();
  setPrompt(false);
  renderShop();
  document.body.classList.add('shop-open');
  dom.shopScreen.classList.remove('hidden');
  AudioEngine.blip();
}

function closeShop() {
  if (!G.shopOpen) return;
  G.shopOpen = false;
  dom.shopScreen.classList.add('hidden');
  document.body.classList.remove('shop-open');
  AudioEngine.blip();
}

function renderShop() {
  if (dom.shopCoins) dom.shopCoins.textContent = '◈ ' + G.coins + ' koin';
  if (dom.shopCopy) {
    dom.shopCopy.textContent = allUpgrades()
      ? 'Semua barang sudah menemukan pemiliknya. Terima kasih sudah mampir.'
      : 'Koin yang kau temukan di jalan bisa ditukar dengan benda yang berguna untuk perjalananmu.';
  }
  dom.shopList.innerHTML = '';
  for (const u of Story.upgrades) {
    const owned = !!G.flags[u.id];
    const row = document.createElement('div');
    row.className = 'shop-row' + (owned ? ' owned' : '');

    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 32;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(Gfx.item(u.icon), 0, 0, 16, 16, 0, 0, 32, 32);
    row.appendChild(cv);

    const info = document.createElement('div');
    info.className = 'shop-info';
    info.innerHTML = '<b>' + u.name + '</b><small>' + u.desc + '</small>';
    row.appendChild(info);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pixel-btn small' + (owned ? ' ghost' : '');
    btn.textContent = owned ? 'DIMILIKI' : '◈ ' + u.price;
    btn.disabled = owned;
    btn.addEventListener('click', () => buyUpgrade(u.id));
    row.appendChild(btn);

    dom.shopList.appendChild(row);
  }
}

function buyUpgrade(id) {
  const u = Story.upgrades.find((x) => x.id === id);
  if (!u) return;
  if (G.flags[u.id]) {
    AudioEngine.deny();
    toast('Barang ini sudah kau miliki');
    return;
  }
  if (G.coins < u.price) {
    AudioEngine.deny();
    toast('Koin belum cukup — butuh ◈ ' + u.price);
    return;
  }
  G.coins -= u.price;
  G.flags[u.id] = true;
  awardHeart('merchant', 'buy');
  if (allUpgrades()) awardHeart('merchant', 'all');
  AudioEngine.success();
  toast(u.name + ' sekarang menjadi milikmu');
  updateHud();
  renderShop();
  checkAchievements();
  queueSave('shop');
}

/* ---------------- update loop ---------------- */
function update(dt) {
  if (G.scene === 'play') {
    if (!G.paused && !G.bookOpen && !G.shopOpen) {
      G.playTime += dt;
      updateFade(dt);
      updateDialog(dt);
      if (!G.dialog.open && !G.fade.active) updatePlayer(dt);
      updateTarget();
      if (G.captureFx) {
        G.captureFx.t += dt;
        if (G.captureFx.t > 0.75) G.captureFx = null;
      }
      G.autoSaveT += dt;
      if (G.autoSaveT > 18) {
        G.autoSaveT = 0;
        if (!G.dialog.open && !G.fade.active) queueSave('interval');
      }
    }
  } else if (G.scene === 'ending') {
    G.endingT += dt;
    updateFade(dt);
    if (G.captureFx) {
      G.captureFx.t += dt;
      if (G.captureFx.t > 0.75) G.captureFx = null;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (G.last || now)) / 1000);
  G.last = now;
  G.time += dt;
  G.fpsAcc += dt;
  G.fpsFrames++;
  if (G.fpsAcc >= 0.5) {
    const fps = Math.round(G.fpsFrames / G.fpsAcc);
    G.fps = fps;
    G.fpsAcc = 0;
    G.fpsFrames = 0;
    if (dom.fpsMeter && !dom.fpsMeter.classList.contains('hidden')) {
      dom.fpsMeter.textContent = fps + ' FPS';
    }
  }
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
  refreshTitleSave();
  updatePauseSaveNote();
  try {
    if (new URLSearchParams(location.search).get('fps') === '1') {
      dom.fpsMeter.classList.remove('hidden');
    }
  } catch (e) { /* ignore */ }
  if (!document.body.classList.contains('debug')) render(performance.now() / 1000);
  requestAnimationFrame(frame);
  if (typeof setupDebugOrTests === 'function') setupDebugOrTests();
}
