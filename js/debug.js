/* ============================================================
   Debug harness & self-tests.
   ?debug=title|home|village|forest|dialog|ending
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
  if (mode === 'dialog') mapId = 'village';

  if (mapId === 'village') {
    G.flags.letterTaken = true;
    addItem('letter');
    if (mode === 'dialog') {
      G.flags.budiStarted = true;
      enterMap('village', { x: tcx(7), y: tcy(11) });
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
  }

  const px = parseFloat(params.get('x'));
  const py = parseFloat(params.get('y'));
  if (Number.isFinite(px) && Number.isFinite(py)) {
    G.player.x = px * TILE + 8;
    G.player.y = py * TILE + 8;
  }

  const pdir = params.get('dir');
  if (pdir) G.player.dir = pdir;

  G.player.grace = 999;
  G.fade = { active: false, t: 0, phase: 'in', cb: null, dur: 0.3 };
  updateHud();

  if (mode === 'pause') togglePause(true);

  if (mode === 'dialog') {
    openDialog('Pak Budi', [
      'Selamat datang, asisten kurir baru! Aku Pak Budi. Adonan roti bintangku berhenti karena tepung habis.',
      'Semalam karung tepungku kutaruh di dekat sumur alun-alun. Entah kenapa pagi ini hilang.',
      'Tolong ambilkan. Nanti kuberi Roti Hangat untuk Bu Sari yang berjaga di jalur timur.'
    ]);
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

  const letter = G.maps.home.items.find((i) => i.id === 'letter');
  G.player.x = 144;
  G.player.y = 57;
  updateTarget();
  ok('surat bisa ditargetkan', G.target && G.target.kind === 'item' && G.target.ref.id === 'letter');
  if (G.target) useTarget(G.target);
  advanceAllDialogs();
  ok('surat bisa diambil', G.flags.letterTaken && hasItem('letter'));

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

  // house door transition
  G.player.grace = 0;
  G.player.x = tcx(5);
  G.player.y = tcy(20);
  checkExits();
  ok('pintu memicu transisi', G.fade.active);
  updateFade(0.3);
  updateFade(0.3);
  ok('pindah ke dalam rumah', G.mapId === 'home');

  // ending trigger
  G.flags.gateOpen = true;
  enterMap('village', { x: tcx(14), y: tcy(1) });
  G.player.grace = 0;
  checkExits();
  ok('gerbang memicu ending', G.flags.ending);

  G.testResults = results;
  G.scene = 'test';
  document.body.classList.remove('playing');
  document.body.classList.add('hud-off');
  dom.toast.classList.remove('show');
  console.log('SELF TEST', results);
  render(performance.now() / 1000);
}

boot();
