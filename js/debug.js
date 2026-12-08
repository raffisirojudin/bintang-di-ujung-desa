/* ============================================================
   Debug harness & self-tests.
   ?debug=title|home|village|forest|hill|cave|dialog|ending|pause|shop|book
   ?debug=hill&m=0..3
   ?debug=cave&cr=0..3
   ?debug=shop&coins=20
   ?debug=book
   &side=1  (unlock side-quest pickups)
   &upg=1   (own all shop upgrades)
   ?test=1
   ============================================================ */
'use strict';

window.addEventListener('error', (e) => {
  console.error('GAME ERROR', e.message, e.filename, e.lineno, e.colno);
  if (!G.debug) return;
  G.testResults = [{ name: 'ERROR ' + e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno, ok: false }];
  G.scene = 'test';
  document.body.classList.add('debug', 'hud-off');
  dom.toast.classList.remove('show');
  try { render(performance.now() / 1000); } catch (err) { /* ignore */ }
});

function advanceAllDialogs() {
  let guard = 0;
  while (G.dialog.open && guard++ < 500) advanceDialog();
}

function setupDebugOrTests() {
  const params = new URLSearchParams(location.search);
  const mode = params.get('debug');

  if (params.get('test') === '1') {
    runQuestTests();
    return;
  }
  if (!mode) return;

  document.body.classList.add('debug');
  if (mode === 'title') {
    render(performance.now() / 1000);
    return;
  }

  document.body.classList.add('playing');
  document.body.classList.remove('hud-off');
  dom.titleScreen.classList.add('hidden');
  G.scene = 'play';
  G.debug = true;

  if (mode === 'ending') {
    const ff = parseInt(params.get('ff'), 10);
    if (Number.isFinite(ff)) {
      const ids = [];
      Object.keys(G.maps).forEach((id) => {
        (G.maps[id].fireflies || []).forEach((f) => ids.push(f.id));
      });
      G.fireflies = ids.slice(0, clamp(ff, 0, ids.length));
    }
    G.scene = 'ending';
    G.endingT = 8;
    G.endingShown = true;
    G.completedAt = Date.now();
    document.body.classList.remove('playing');
    document.body.classList.add('hud-off', 'ending-mode');
    dom.endingScreen.classList.remove('hidden');
    updateEndingCopy();
    dom.endingScreen.classList.add('show');
    G.last = performance.now();
    G.fade = { active: false, t: 0, phase: 'in', cb: null, dur: 0.3 };
    render(performance.now() / 1000);
    return;
  }

  let mapId = params.get('map') || 'village';
  if (mode === 'home') mapId = 'home';
  if (mode === 'forest') mapId = 'forest';
  if (mode === 'hill') mapId = 'hill';
  if (mode === 'cave') mapId = 'cave';
  if (mode === 'dialog') mapId = 'village';

  if (mapId === 'village') {
    G.flags.letterTaken = true;
    addItem('letter');
    if (mode === 'dialog') {
      G.flags.budiStarted = true;
      enterMap('village', { x: tcx(7), y: tcy(11) });
    } else if (mode === 'book') {
      G.flags.budiStarted = true;
      G.flags.budiDone = true;
      G.flags.sariDone = true;
      G.flags.rakaDone = true;
      G.flags.gateOpen = true;
      G.flags.ch2Started = true;
      G.flags.memory1 = true;
      G.flags.memory2 = true;
      G.flags.sideBudiStarted = true;
      G.flags.sideSariStarted = true;
      G.flags.sideRakaStarted = true;
      G.flags.flower1 = true;
      G.flags.flower2 = true;
      G.flags.mushroom1 = true;
      G.flags.medalFirstStep = true;
      G.flags.medalHelper = true;
      G.coins = 11;
      G.hearts = { budi: 2, sari: 1, raka: 1, laras: 1, guardian: 0, merchant: 0 };
      enterMap('village', { x: tcx(13), y: tcy(11) });
    } else {
      G.flags.budiStarted = true;
      enterMap('village', { x: tcx(13), y: tcy(11) });
    }
  } else if (mapId === 'home') {
    enterMap('home', { x: tcx(5), y: tcy(7) });
  } else if (mapId === 'forest') {
    G.flags.letterTaken = true;
    G.flags.budiDone = true;
    G.flags.sariDone = true;
    addItem('letter');
    enterMap('forest', { x: tcx(19), y: tcy(4) });
  } else if (mapId === 'hill') {
    const m = clamp(parseInt(params.get('m'), 10) || 0, 0, 3);
    G.flags.letterTaken = true;
    G.flags.budiStarted = true;
    G.flags.budiDone = true;
    G.flags.sariDone = true;
    G.flags.rakaDone = true;
    G.flags.gateOpen = true;
    G.flags.ch2Started = true;
    G.flags.memory1 = m >= 1;
    G.flags.memory2 = m >= 2;
    G.flags.memory3 = m >= 3;
    const echo = G.maps.hill.npcs.find((n) => n.id === 'laras');
    if (echo) echo.hidden = m < 3;
    enterMap('hill', { x: tcx(14), y: tcy(24) });
  } else if (mapId === 'cave') {
    const cr = clamp(parseInt(params.get('cr'), 10) || 0, 0, 3);
    G.flags.letterTaken = true;
    G.flags.budiStarted = true;
    G.flags.budiDone = true;
    G.flags.sariDone = true;
    G.flags.rakaDone = true;
    G.flags.gateOpen = true;
    G.flags.ch2Started = true;
    G.flags.memory1 = true;
    G.flags.memory2 = true;
    G.flags.memory3 = true;
    G.flags.ch2Done = true;
    G.flags.caveEntered = true;
    G.flags.crystal1 = cr >= 1;
    G.flags.crystal2 = cr >= 2;
    G.flags.crystal3 = cr >= 3;
    const echo = G.maps.hill.npcs.find((n) => n.id === 'laras');
    if (echo) echo.hidden = false;
    G.maps.cave.items.forEach((item, i) => { item.taken = i < cr; });
    enterMap('cave', { x: tcx(9), y: tcy(9) });
  }

  const px = parseFloat(params.get('x'));
  const py = parseFloat(params.get('y'));
  if (Number.isFinite(px) && Number.isFinite(py)) {
    G.player.x = px * TILE + 8;
    G.player.y = py * TILE + 8;
  }

  if (params.get('side') === '1') {
    G.flags.sideBudiStarted = true;
    G.flags.sideSariStarted = true;
    G.flags.sideRakaStarted = true;
  }
  if (params.get('upg') === '1') {
    G.flags.upgSpeed = true;
    G.flags.upgLantern = true;
    G.flags.upgCharm = true;
  }

  const pdir = params.get('dir');
  if (pdir) G.player.dir = pdir;

  G.player.grace = 999;
  G.fade = { active: false, t: 0, phase: 'in', cb: null, dur: 0.3 };
  const coinParam = parseInt(params.get('coins'), 10);
  if (Number.isFinite(coinParam)) G.coins = clamp(coinParam, 0, 999);
  updateHud();

  if (mode === 'pause') togglePause(true);
  if (mode === 'book') openJournal();
  if (mode === 'shop') openShop();

  if (mode === 'dialog') {
    openDialog('Pak Budi', Story.budi(storyState()));
    G.dialog.shown = G.dialog.lines[0].length;
    G.dialog.lastShown = G.dialog.lines[0].length;
    dom.dialogText.textContent = G.dialog.lines[0];
  }

  G.last = performance.now();
  render(performance.now() / 1000);
}

function runQuestTests() {
  document.body.classList.add('debug', 'playing');
  document.body.classList.remove('hud-off');
  dom.titleScreen.classList.add('hidden');
  resetGame();
  G.scene = 'play';
  G.debug = true;

  const results = [];
  const ok = (name, cond) => results.push({ name, ok: !!cond });

  ok('mulai di rumah', G.mapId === 'home');
  ok('surat belum diambil', !G.flags.letterTaken);
  ok('data cerita terpisah dimuat',
    Array.isArray(Story.prologue) && Story.prologue.length >= 5 &&
    Array.isArray(Story.memories['memory-storm']));

  const letter = G.maps.home.items.find((i) => i.id === 'letter');
  G.player.x = 144;
  G.player.y = 57;
  updateTarget();
  ok('surat bisa ditargetkan', G.target && G.target.kind === 'item' && G.target.ref.id === 'letter');
  if (G.target) useTarget(G.target);
  advanceAllDialogs();
  ok('surat bisa diambil', G.flags.letterTaken && hasItem('letter'));
  ok('medali langkah pertama terbuka', G.flags.medalFirstStep);

  const homeCoin = G.maps.home.items.find((i) => i.id === 'coin-home');
  G.player.x = homeCoin.x;
  G.player.y = homeCoin.y + 4;
  updateTarget();
  ok('koin bisa ditargetkan',
    G.target && G.target.kind === 'item' && G.target.ref === homeCoin);
  if (G.target) useTarget(G.target);
  ok('koin bertambah & HUD diperbarui',
    G.coins === 2 && /2/.test(dom.coinCount.textContent));
  ok('koin tercatat di tas cerita', storyState().coins === 2);

  const homeFirefly = G.maps.home.fireflies[0];
  G.player.x = homeFirefly.x;
  G.player.y = homeFirefly.y + 4;
  updateTarget();
  ok('kunang-kunang bisa ditargetkan',
    G.target && G.target.kind === 'firefly' && G.target.ref.id === homeFirefly.id);
  if (G.target) useTarget(G.target);
  ok('kunang-kunang tertangkap', G.fireflies.includes(homeFirefly.id));
  ok('HUD kunang-kunang diperbarui', /1\/6/.test(dom.fireflyCount.textContent));

  const budi = G.maps.village.npcs.find((n) => n.id === 'budi');
  talkBudi(budi);
  advanceAllDialogs();
  ok('misi Pak Budi dimulai', G.flags.budiStarted);

  const flour = G.maps.village.items.find((i) => i.id === 'flour');
  pickupItem(flour);
  advanceAllDialogs();
  ok('tepung masuk tas', hasItem('flour'));

  talkBudi(budi);
  advanceAllDialogs();
  ok('roti diterima dari Pak Budi',
    G.flags.budiDone && hasItem('bread') && !hasItem('flour'));

  const sari = G.maps.village.npcs.find((n) => n.id === 'sari');
  talkSari(sari);
  advanceAllDialogs();
  ok('Bu Sari membuka jalur', G.flags.sariDone && !hasItem('bread'));
  ok('Bu Sari menepi dari jalur', sari.tx === 25 && sari.ty === 14);

  enterMap('village', { x: tcx(29), y: tcy(13) });
  G.player.grace = 0;
  checkExits();
  const forestFade = G.fade.active;
  updateFade(0.3);
  updateFade(0.3);
  ok('jalur hutan menuju hutan', forestFade && G.mapId === 'forest');

  G.player.x = tcx(0);
  G.player.y = tcy(8);
  G.player.grace = 0;
  checkExits();
  updateFade(0.3);
  updateFade(0.3);
  ok('pintu hutan kembali ke desa', G.mapId === 'village');

  const lantern = G.maps.forest.items.find((i) => i.id === 'lantern');
  pickupItem(lantern);
  advanceAllDialogs();
  ok('lentera ditemukan', hasItem('lantern'));

  enterMap('village', { x: tcx(13), y: tcy(12) });
  G.player.grace = 999;

  ok('gerbang awalnya terkunci',
    boxBlocked({ x: tcx(14) - 5, y: tcy(1) - 7, w: 10, h: 9 }));
  ok('air menghalangi',
    boxBlocked({ x: tcx(21) - 5, y: tcy(5) - 7, w: 10, h: 9 }));
  ok('pohon menghalangi',
    boxBlocked({ x: 8, y: 8, w: 10, h: 9 }));
  ok('jalur hutan bisa dilewati',
    !boxBlocked({ x: tcx(26) - 5, y: tcy(13) - 7, w: 10, h: 9 }));

  const raka = G.maps.village.npcs.find((n) => n.id === 'raka');
  talkRaka(raka);
  advanceAllDialogs();
  ok('Raka membuka gerbang',
    G.flags.rakaDone && G.flags.gateOpen && !hasItem('lantern'));
  ok('gerbang terbuka bisa dilewati',
    !boxBlocked({ x: tcx(14) - 5, y: tcy(1) - 7, w: 10, h: 9 }));

  // save round-trip (pure data, never written to localStorage)
  ok('save tidak valid ditolak', SaveSystem.applyData({ v: 999 }) === null);
  const snap = SaveSystem.serialize();
  snap.playTime = 123.4;
  const loaded = SaveSystem.applyData(snap);
  ok('save memuat misi & kunang-kunang',
    snap.flags.rakaDone && snap.flags.gateOpen && snap.fireflies.length === 1);
  ok('save dapat dipulihkan',
    !!loaded && G.flags.rakaDone && G.flags.gateOpen && hasItem('letter') && !hasItem('lantern'));
  ok('waktu bermain dipulihkan', Math.abs(G.playTime - 123.4) < 0.1);
  ok('pemain dipulihkan di peta desa', G.mapId === 'village' && G.scene === 'play');
  ok('save mencatat koin, hati & peta',
    snap.coins === 2 && snap.hearts.budi >= 1 && snap.visited.includes('forest'));
  ok('koin, hati & peta dipulihkan',
    G.coins === 2 && G.hearts.budi === snap.hearts.budi &&
    G.visited.includes('forest') && G.visited.includes('home'));

  // house door transition
  G.player.grace = 0;
  G.player.x = tcx(5);
  G.player.y = tcy(20);
  checkExits();
  ok('pintu memicu transisi', G.fade.active);
  updateFade(0.3);
  updateFade(0.3);
  ok('pindah ke dalam rumah', G.mapId === 'home');

  // chapter 2: the opened gate leads to the hill, not straight to the ending
  G.flags.gateOpen = true;
  enterMap('village', { x: tcx(14), y: tcy(1) });
  G.player.grace = 0;
  checkExits();
  ok('gerbang memicu transisi bukit', G.fade.active);
  updateFade(0.3);
  updateFade(0.3);
  ok('gerbang menuju Bukit Menara', G.mapId === 'hill');
  ok('Bab 2 dimulai otomatis', G.flags.ch2Started);
  ok('intro Bab 2 tampil', G.dialog.open);
  advanceAllDialogs();
  ok('HUD menampilkan Bab 2', dom.chapterTag.textContent === 'BAB 2');
  ok('HUD memori dimulai 0/3', dom.questCount.textContent === '0/3');

  const hill = G.maps.hill;
  ok('peta bukit punya 3 kenangan', hill.memories.length === 3);
  ok('cahaya ibu awalnya tersembunyi',
    hill.npcs.find((n) => n.id === 'laras').hidden === true);

  for (let i = 0; i < hill.memories.length; i++) {
    const m = hill.memories[i];
    G.player.x = m.x;
    G.player.y = m.y + 4;
    updateTarget();
    ok('kenangan ' + (i + 1) + ' bisa ditargetkan',
      G.target && G.target.kind === 'memory' && G.target.ref === m);
    if (G.target) useTarget(G.target);
    advanceAllDialogs();
    ok('kenangan ' + (i + 1) + ' tersimpan',
      G.flags[m.flag] && memoryCount() === i + 1);
  }
  ok('ketiga kenangan menyatu', allMemories());
  ok('cahaya ibu muncul di menara',
    hill.npcs.find((n) => n.id === 'laras').hidden === false);
  ok('papan bukit bisa dibaca', (() => {
    interactWith('signHill');
    const okSign = G.dialog.open && G.dialog.speaker === 'Papan Bukit';
    advanceAllDialogs();
    return okSign;
  })());

  const ch2snap = SaveSystem.serialize();
  const ch2load = SaveSystem.applyData(ch2snap);
  ok('save mencatat Bab 2 & kenangan',
    ch2snap.flags.ch2Started && ch2snap.flags.memory1 &&
    ch2snap.flags.memory3 && !!ch2snap.maps.hill);
  ok('Bab 2 & kenangan dapat dipulihkan',
    !!ch2load && G.mapId === 'hill' && G.flags.ch2Started && memoryCount() === 3);
  const echo = G.maps.hill.npcs.find((n) => n.id === 'laras');
  ok('cahaya ibu pulih dari save', echo && !echo.hidden);
  G.player.x = echo.x;
  G.player.y = echo.y + 8;
  updateTarget();
  ok('cahaya ibu bisa diajak bicara',
    G.target && G.target.kind === 'npc' && G.target.ref.id === 'laras');
  if (G.target) useTarget(G.target);
  advanceAllDialogs();
  ok('Bab 3 terbuka setelah dialog ibu',
    G.flags.ch2Done && !G.flags.ending);
  ok('HUD pindah ke Bab 3', dom.chapterTag.textContent === 'BAB 3');
  ok('HUD kristal dimulai 0/3', dom.questCount.textContent === '0/3');

  // cave transition opens from the top of the hill
  enterMap('hill', { x: tcx(14), y: tcy(0) });
  G.player.grace = 0;
  checkExits();
  ok('celah gua memicu transisi', G.fade.active);
  updateFade(0.3);
  updateFade(0.3);
  ok('masuk Gua Tersembunyi', G.mapId === 'cave' && G.flags.caveEntered);
  ok('intro Bab 3 tampil', G.dialog.open);
  advanceAllDialogs();
  const guardian = G.maps.cave.npcs.find((n) => n.id === 'guardian');
  ok('Penjaga Gua muncul', guardian && !guardian.hidden);
  talkGuardian(guardian);
  advanceAllDialogs();

  const caveItems = G.maps.cave.items;
  ok('gua punya 3 kristal', caveItems.length === 3);
  for (let i = 0; i < caveItems.length; i++) {
    const c = caveItems[i];
    G.player.x = c.x;
    G.player.y = c.y + 4;
    updateTarget();
    ok('kristal ' + (i + 1) + ' bisa ditargetkan',
      G.target && G.target.kind === 'item' && G.target.ref === c);
    if (G.target) useTarget(G.target);
    advanceAllDialogs();
    ok('kristal ' + (i + 1) + ' tersimpan',
      G.flags[c.id] && crystalCount() === i + 1);
  }
  ok('ketiga kristal terkumpul', allCrystals());
  ok('HUD kristal 3/3', dom.questCount.textContent === '3/3');

  /* ---------------- side quests, coins & shop ---------------- */
  const sideBudiNpc = G.maps.village.npcs.find((n) => n.id === 'budi');
  const sideSariNpc = G.maps.village.npcs.find((n) => n.id === 'sari');
  const sideRakaNpc = G.maps.village.npcs.find((n) => n.id === 'raka');
  const sideMerchantNpc = G.maps.village.npcs.find((n) => n.id === 'merchant');

  enterMap('village', { x: tcx(13), y: tcy(11) });
  talkBudi(sideBudiNpc);
  advanceAllDialogs();
  ok('misi sampingan Budi dimulai', G.flags.sideBudiStarted);
  talkSari(sideSariNpc);
  advanceAllDialogs();
  ok('misi sampingan Sari dimulai', G.flags.sideSariStarted);
  talkRaka(sideRakaNpc);
  advanceAllDialogs();
  ok('misi sampingan Raka dimulai', G.flags.sideRakaStarted);

  const mapsToClear = ['home', 'village', 'forest', 'hill'];
  for (const id of mapsToClear) {
    const m = G.maps[id];
    enterMap(id, { x: m.spawn.x, y: m.spawn.y });
    for (const it of m.items.slice()) {
      if (it.taken) continue;
      if (it.icon === 'coin') {
        pickupItem(it);
      } else if (it.icon === 'flower' && G.flags.sideBudiStarted) {
        pickupItem(it);
        advanceAllDialogs();
      } else if (it.icon === 'mushroom' && G.flags.sideSariStarted) {
        pickupItem(it);
        advanceAllDialogs();
      } else if (it.icon === 'oldmap' && G.flags.sideRakaStarted) {
        pickupItem(it);
        advanceAllDialogs();
      }
    }
    for (const f of m.fireflies || []) catchFirefly(f);
  }
  ok('tiga bunga liar terkumpul', flowerCount() === 3);
  ok('dua jamur hutan terkumpul', mushroomCount() === 2);
  ok('peta lama ditemukan', G.flags.oldMapFound);
  ok('peta membuka minimap', !dom.minimapWrap.classList.contains('hidden'));
  ok('koin terkumpul dari peta', G.coins === 15);
  ok('medali kantong belum terbuka', !G.flags.medalRich);

  drawMinimap(100);
  const mm = dom.minimap.getContext('2d').getImageData(0, 0, 72, 48).data;
  let litPixels = 0;
  for (let i = 0; i < mm.length; i += 4) {
    if (mm[i] + mm[i + 1] + mm[i + 2] > 60) litPixels++;
  }
  ok('minimap tergambar', litPixels > 100);

  enterMap('village', { x: tcx(13), y: tcy(11) });
  talkBudi(sideBudiNpc);
  advanceAllDialogs();
  ok('bunga untuk toko selesai',
    G.flags.sideBudiDone && G.coins === 19 && G.hearts.budi === 3);
  talkSari(sideSariNpc);
  advanceAllDialogs();
  ok('ramuan sore selesai',
    G.flags.sideSariDone && G.coins === 22 && G.hearts.sari === 3);
  ok('medali kantong berkilau terbuka', G.flags.medalRich);
  enterMap('hill', { x: tcx(14), y: tcy(24) });
  talkRaka(sideRakaNpc);
  advanceAllDialogs();
  ok('peta lama selesai',
    G.flags.sideRakaDone && G.coins === 27 && G.hearts.raka === 3);
  ok('semua misi sampingan selesai',
    allSideQuests() && G.flags.medalFriend && sideQuestDoneCount() === 3);
  ok('hati tidak melebihi tiga', (() => {
    awardHeart('budi', 'bonus-test');
    return G.hearts.budi === 3;
  })());

  openJournal();
  ok('buku perjalanan terbuka',
    G.bookOpen && !dom.journalScreen.classList.contains('hidden'));
  ok('buku menampilkan alur utama',
    dom.journalMain.textContent.includes('BAB 1') &&
    dom.journalMain.textContent.includes('BAB 3'));
  ok('buku menampilkan misi sampingan',
    dom.journalSide.textContent.includes('Bunga untuk Toko') &&
    dom.journalSide.textContent.includes('Peta Lama'));
  ok('buku menampilkan medali & hati',
    dom.journalMedals.querySelectorAll('.medal').length === 9 &&
    dom.journalStats.textContent.includes('Pak Budi'));
  closeJournal();
  ok('buku perjalanan tertutup',
    !G.bookOpen && dom.journalScreen.classList.contains('hidden'));

  talkMerchant(sideMerchantNpc);
  advanceAllDialogs();
  ok('pedagang membuka toko',
    G.shopOpen && dom.shopList.children.length === 3 && G.flags.shopVisited);
  buyUpgrade('upgSpeed');
  ok('sepatu ringan dibeli', G.flags.upgSpeed && G.coins === 19);
  const coinsBeforeRepeat = G.coins;
  buyUpgrade('upgSpeed');
  ok('upgrade tidak terbeli dua kali',
    G.coins === coinsBeforeRepeat && G.flags.upgSpeed);
  buyUpgrade('upgLantern');
  buyUpgrade('upgCharm');
  ok('semua upgrade dimiliki',
    allUpgrades() && G.coins === 3 && G.hearts.merchant === 3);
  closeShop();
  ok('toko tertutup', !G.shopOpen);

  const sideSnap = SaveSystem.serialize();
  const sideLoad = SaveSystem.applyData(sideSnap);
  ok('save mencatat koin, medali & misi sampingan',
    sideSnap.coins === 3 && sideSnap.hearts.budi === 3 &&
    sideSnap.flags.sideBudiDone && sideSnap.visited.length === 5);
  ok('koin, hati & upgrade dipulihkan',
    !!sideLoad && G.coins === 3 && G.hearts.budi === 3 &&
    G.flags.upgSpeed && G.flags.upgLantern && G.flags.upgCharm &&
    G.flags.oldMapFound);
  ok('misi sampingan pulih dari save',
    G.flags.sideBudiDone && G.flags.sideSariDone &&
    G.flags.sideRakaDone && allSideQuests());
  ok('medali pulih dari save', medalCount() === 8);
  ok('minimap tetap terbuka setelah load',
    !dom.minimapWrap.classList.contains('hidden'));
  ok('peta yang dikunjungi pulih',
    G.visited.length === 5 && G.visited.includes('cave'));

  // return to the tower light for the true ending
  enterMap('hill', { x: tcx(14), y: tcy(1) });
  const echo2 = G.maps.hill.npcs.find((n) => n.id === 'laras');
  ok('cahaya ibu tetap menunggu di puncak', echo2 && !echo2.hidden);
  G.player.x = echo2.x;
  G.player.y = echo2.y + 8;
  updateTarget();
  ok('cahaya ibu menerima kristal',
    G.target && G.target.kind === 'npc' && G.target.ref.id === 'laras');
  if (G.target) useTarget(G.target);
  advanceAllDialogs();
  updateFade(0.6);
  updateFade(0.6);
  ok('menara menyala & cerita tamat',
    G.flags.ending && G.flags.ch2Done && G.scene === 'ending');
  ok('teks ending dari data cerita',
    /menara/i.test(dom.endingLine.textContent));
  ok('medali pulang terbuka', G.flags.medalHome && medalCount() === 9);
  ok('ending menampilkan statistik',
    /3 koin/.test(dom.endingBonus.textContent) &&
    /9\/9 medali/.test(dom.endingBonus.textContent) &&
    /3\/3 misi sampingan/.test(dom.endingBonus.textContent));

  G.testResults = results;
  G.scene = 'test';
  document.body.classList.remove('playing');
  document.body.classList.add('hud-off');
  dom.toast.classList.remove('show');
  console.log('SELF TEST', results);
  render(performance.now() / 1000);
}

boot();
