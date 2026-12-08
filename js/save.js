/* ============================================================
   SaveSystem — localStorage progress for Bintang di Ujung Desa.
   Saves are versioned, sanitised on load, and never written while
   debug or self-test modes are active.
   ============================================================ */
'use strict';

const SaveSystem = (() => {
  const KEY = 'bintang-di-ujung-desa.save.v1';
  const VERSION = 1;
  let usable = null;

  function canUse() {
    if (usable !== null) return usable;
    try {
      const probe = '__bintang_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      usable = true;
    } catch (e) {
      usable = false;
    }
    return usable;
  }

  function writeAllowed() {
    if (!canUse() || G.debug || G.testResults) return false;
    return G.scene === 'play' || G.scene === 'ending';
  }

  function serialize() {
    const maps = {};
    Object.keys(G.maps).forEach((id) => {
      const map = G.maps[id];
      maps[id] = {
        items: map.items.map((it) => !!it.taken),
        npcs: map.npcs.map((n) => [n.tx, n.ty, n.dir, !!n.hidden])
      };
    });
    return {
      v: VERSION,
      savedAt: Date.now(),
      scene: G.scene === 'ending' ? 'ending' : 'play',
      mapId: G.mapId,
      player: {
        x: Math.round(G.player.x * 10) / 10,
        y: Math.round(G.player.y * 10) / 10,
        dir: G.player.dir
      },
      flags: Object.assign({}, G.flags),
      inventory: G.inventory.slice(),
      fireflies: G.fireflies.slice(),
      playTime: Math.round(G.playTime * 10) / 10,
      dayT: G.dayT,
      completedAt: G.completedAt || 0,
      maps
    };
  }

  function save(reason) {
    if (!writeAllowed() || !G.maps || !G.map) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify(serialize()));
      G.lastSaveAt = Date.now();
      G.saveReason = reason || 'auto';
      return true;
    } catch (e) {
      usable = false;
      return false;
    }
  }

  function readRaw() {
    if (!canUse()) return null;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.v !== VERSION || !data.player || !data.maps) return null;
      if (!data.mapId || !data.maps[data.mapId]) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function exists() {
    return !!readRaw();
  }

  function summary() {
    const data = readRaw();
    if (!data) return null;
    const f = data.flags || {};
    const questDone = (f.budiDone ? 1 : 0) + (f.sariDone ? 1 : 0) + (f.rakaDone ? 1 : 0);
    const memories = (f.memory1 ? 1 : 0) + (f.memory2 ? 1 : 0) + (f.memory3 ? 1 : 0);
    const crystals = (f.crystal1 ? 1 : 0) + (f.crystal2 ? 1 : 0) + (f.crystal3 ? 1 : 0);
    const chapter = (f.caveEntered || f.ch2Done) ? 3 : (f.ch2Started ? 2 : 1);
    return {
      savedAt: data.savedAt || 0,
      questDone,
      memories,
      crystals,
      chapter,
      fireflies: Array.isArray(data.fireflies) ? data.fireflies.length : 0,
      playTime: data.playTime || 0,
      mapId: data.mapId,
      completed: data.scene === 'ending' || !!data.completedAt
    };
  }

  function applyData(data) {
    if (!data || data.v !== VERSION || !data.player || !data.maps || !data.mapId) return null;
    if (!G.maps || !G.maps[data.mapId]) return null;

    resetGame();

    const inFlags = data.flags && typeof data.flags === 'object' ? data.flags : {};
    const flags = defaultFlags();
    Object.keys(flags).forEach((k) => {
      if (typeof inFlags[k] === 'boolean') flags[k] = inFlags[k];
    });
    G.flags = flags;

    G.inventory = [];
    (Array.isArray(data.inventory) ? data.inventory : []).forEach((id) => {
      if (ITEM_INFO[id] && !G.inventory.includes(id) && G.inventory.length < 3) {
        G.inventory.push(id);
      }
    });

    const allFireflies = new Set();
    Object.keys(G.maps).forEach((id) => {
      (G.maps[id].fireflies || []).forEach((f) => allFireflies.add(f.id));
    });
    G.fireflies = [];
    (Array.isArray(data.fireflies) ? data.fireflies : []).forEach((id) => {
      if (allFireflies.has(id) && !G.fireflies.includes(id)) G.fireflies.push(id);
    });

    Object.keys(data.maps).forEach((id) => {
      const map = G.maps[id];
      const state = data.maps[id];
      if (!map || !state) return;
      if (Array.isArray(state.items)) {
        map.items.forEach((item, i) => { item.taken = !!state.items[i]; });
      }
      if (Array.isArray(state.npcs)) {
        map.npcs.forEach((npc, i) => {
          const s = state.npcs[i];
          if (!Array.isArray(s) || s.length < 2) return;
          const tx = Number(s[0]);
          const ty = Number(s[1]);
          if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
          npc.tx = tx;
          npc.ty = ty;
          npc.x = tcx(tx);
          npc.y = tcy(ty);
          if (typeof s[2] === 'string') npc.dir = s[2];
          npc.hidden = !!s[3];
        });
      }
    });

    // The tower echo is a story state, not a saved NPC position.
    const echo = G.maps.hill && G.maps.hill.npcs.find((n) => n.id === 'laras');
    if (echo) {
      echo.hidden = !(G.flags.memory1 && G.flags.memory2 && G.flags.memory3);
    }
    const guardian = G.maps.cave && G.maps.cave.npcs.find((n) => n.id === 'guardian');
    if (guardian) {
      guardian.hidden = !G.flags.caveEntered;
    }

    G.mapId = data.mapId;
    G.map = G.maps[data.mapId];
    const px = Number(data.player.x);
    const py = Number(data.player.y);
    const dirs = new Set(['up', 'down', 'left', 'right']);
    G.player = {
      x: Number.isFinite(px) ? px : G.map.spawn.x,
      y: Number.isFinite(py) ? py : G.map.spawn.y,
      dir: dirs.has(data.player.dir) ? data.player.dir : 'down',
      moving: false,
      walkT: 0,
      grace: 0.7
    };
    if (boxBlocked(playerBox())) {
      G.player.x = G.map.spawn.x;
      G.player.y = G.map.spawn.y;
    }

    G.playTime = Math.max(0, Number(data.playTime) || 0);
    G.dayT = clamp(Number(data.dayT) || 0, 0, 1);
    G.completedAt = Number(data.completedAt) || (data.scene === 'ending' ? data.savedAt || 0 : 0);
    G.lastSaveAt = data.savedAt || Date.now();
    G.scene = data.scene === 'ending' ? 'ending' : 'play';

    updateHud();
    return data;
  }

  function applyAll() {
    return applyData(readRaw());
  }

  function clear() {
    if (!canUse()) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }

  return { KEY, VERSION, canUse, exists, summary, save, serialize, applyAll, applyData, clear };
})();
