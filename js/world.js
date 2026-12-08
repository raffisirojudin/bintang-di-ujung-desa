/* ============================================================
   World — five hand-built maps: rumah, desa, hutan, bukit, gua.
   Tile chars:
     g grass   d dirt path   s stone   w water   b bridge
     . wood floor   # interior wall   r roof   h house wall
     N window   x exit door   D closed door   t tree   f fence
     u bush   n sign   p flowers   v tall grass   m mushrooms
     P potted plant
   ============================================================ */
const World = (() => {
  const TILE = 16;

  const SOLID = new Set(['t', 'f', 'u', 'h', 'r', '#', 'w', 'n', 'N', 'D', 'P', 'c']);

  function tcx(tx) { return tx * TILE + TILE / 2; }
  function tcy(ty) { return ty * TILE + TILE / 2; }

  function grid(w, h, ch) {
    return Array.from({ length: h }, () => Array(w).fill(ch));
  }
  function rect(g, x, y, w, h, ch) {
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        if (g[j] && i >= 0 && i < g[0].length) g[j][i] = ch;
      }
    }
  }
  function put(g, x, y, ch) {
    if (g[y] && x >= 0 && x < g[0].length) g[y][x] = ch;
  }
  function decorate(g, list, ch) {
    for (const [x, y] of list) {
      if (g[y] && g[y][x] === 'g') g[y][x] = ch;
    }
  }

  /* Pre-compute render lists once per map so the frame loop never sorts. */
  function finalizeMap(map) {
    map.rugs = map.props.filter((p) => p.type === 'rug');
    map.propsBack = map.props
      .filter((p) => p.type !== 'rug')
      .slice()
      .sort((a, b) => (a.ty + (a.th || 1)) - (b.ty + (b.th || 1)));
    map.waterTiles = [];
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        const ch = map.tiles[ty][tx];
        if (ch === 'w' || ch === 'b') map.waterTiles.push({ ch, tx, ty });
      }
    }
    map.fireflies = (map.fireflies || []).map((f, i) => Object.assign({ phase: i * 1.37 }, f));
    return map;
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- Rumah Pemain ---------------- */
  function buildHome() {
    const w = 12, h = 10;
    const g = grid(w, h, '.');
    rect(g, 0, 0, w, 1, '#');
    rect(g, 0, h - 1, w, 1, '#');
    rect(g, 0, 0, 1, h, '#');
    rect(g, w - 1, 0, 1, h, '#');
    put(g, 5, 9, 'x');
    put(g, 2, 7, 'P');

    return {
      id: 'home',
      name: 'Rumah Pemain',
      ambient: 'home',
      w, h,
      tiles: g,
      spawn: { x: tcx(5), y: tcy(8) },
      props: [
        { type: 'bed', tx: 2, ty: 2, tw: 2, th: 2, solid: true },
        { type: 'table', tx: 8, ty: 2, tw: 2, th: 1, solid: true },
        { type: 'rug', tx: 4, ty: 5, tw: 4, th: 2, solid: false }
      ],
      npcs: [],
      items: [
        { id: 'letter', icon: 'letter', x: 144, y: 42, label: 'Baca surat' },
        { id: 'coin-home', icon: 'coin', value: 2, x: tcx(9), y: tcy(7), label: 'Ambil koin' }
      ],
      fireflies: [
        { id: 'home-kunang', x: tcx(6), y: tcy(6) }
      ],
      interactables: [
        { id: 'bed', x: 48, y: 50, label: 'Periksa kasur' },
        { id: 'journal', x: tcx(10), y: tcy(3), label: 'Baca buku catatan' }
      ],
      exits: [
        { tx: 5, ty: 9, tw: 1, th: 1, to: 'village', spawn: { x: tcx(5), y: tcy(21) } }
      ]
    };
  }

  /* ---------------- Desa Utama ---------------- */
  function buildVillage() {
    const w = 30, h = 25;
    const g = grid(w, h, 'g');

    // border
    rect(g, 0, 0, w, 1, 't');
    rect(g, 0, h - 1, w, 1, 't');
    rect(g, 0, 0, 1, h, 't');
    rect(g, w - 1, 0, 1, h, 't');

    // north fence with a gate in the middle
    rect(g, 1, 1, 13, 1, 'f');
    rect(g, 16, 1, 13, 1, 'f');
    put(g, 14, 0, 'd');
    put(g, 15, 0, 'd');
    put(g, 14, 1, 'd');
    put(g, 15, 1, 'd');

    // main paths
    rect(g, 14, 2, 2, 7, 'd');      // north path
    rect(g, 3, 13, 27, 1, 'd');     // east-west path
    rect(g, 5, 9, 6, 1, 'd');       // bakery front
    rect(g, 5, 21, 6, 1, 'd');      // house doorstep
    rect(g, 10, 14, 1, 8, 'd');     // south connector

    // plaza
    rect(g, 11, 9, 8, 8, 's');

    // stream + bridge
    rect(g, 21, 2, 2, 22, 'w');
    rect(g, 21, 13, 2, 1, 'b');

    // player's house
    rect(g, 3, 17, 6, 3, 'r');
    rect(g, 3, 20, 6, 1, 'h');
    put(g, 4, 20, 'N');
    put(g, 5, 20, 'x');
    put(g, 7, 20, 'N');

    // bakery
    rect(g, 4, 5, 5, 3, 'r');
    rect(g, 4, 8, 5, 1, 'h');
    put(g, 6, 8, 'D');
    put(g, 7, 8, 'N');
    put(g, 4, 9, 'n');

    // forest corridor (keeps Bu Sari a real gatekeeper)
    rect(g, 23, 12, 6, 1, 't');
    rect(g, 23, 14, 6, 1, 't');
    put(g, 25, 14, 'g');
    put(g, 29, 13, 'd');
    put(g, 20, 12, 'n');

    // scenery
    const trees = [
      [2, 4], [2, 7], [9, 4], [12, 6], [17, 4], [18, 6],
      [2, 10], [9, 11], [20, 10], [23, 9], [26, 8], [28, 5],
      [2, 14], [8, 15], [19, 16], [23, 18], [26, 18],
      [2, 22], [8, 23], [13, 18], [16, 18], [19, 22], [23, 21], [26, 21], [28, 17],
      [27, 10], [24, 4], [20, 20], [17, 22], [11, 23], [27, 20]
    ];
    const bushes = [
      [9, 7], [13, 7], [19, 7], [24, 7], [25, 8], [23, 16],
      [12, 20], [16, 22], [9, 19], [27, 16], [20, 18], [23, 23],
      [26, 19], [8, 12], [24, 11]
    ];
    const flowers = [
      [8, 10], [9, 10], [24, 10], [25, 10], [8, 12], [9, 17],
      [24, 16], [25, 16], [9, 18], [13, 22], [17, 20], [26, 16],
      [10, 15], [10, 18], [19, 20], [27, 16], [24, 20]
    ];
    const tall = [
      [8, 16], [18, 18], [19, 18], [23, 17], [24, 17], [8, 22], [27, 19], [17, 23]
    ];
    const shrooms = [[25, 20], [12, 21]];

    decorate(g, trees, 't');
    decorate(g, bushes, 'u');
    decorate(g, flowers, 'p');
    decorate(g, tall, 'v');
    decorate(g, shrooms, 'm');

    // make sure the trapezoid in front of the exit is walkable
    put(g, 29, 13, 'd');

    return {
      id: 'village',
      name: 'Desa Utama',
      ambient: 'village',
      w, h,
      tiles: g,
      spawn: { x: tcx(5), y: tcy(21) },
      props: [
        { type: 'well', tx: 14, ty: 9, tw: 2, th: 2, solid: true },
        { type: 'gate', tx: 14, ty: 1, tw: 2, th: 1, solid: true, gate: true },
        { type: 'lamp', tx: 9, ty: 11, tw: 1, th: 1, solid: true, rise: 16 },
        { type: 'lamp', tx: 19, ty: 12, tw: 1, th: 1, solid: true, rise: 16 },
        { type: 'lamp', tx: 13, ty: 17, tw: 1, th: 1, solid: true, rise: 16 }
      ],
      npcs: [
        { id: 'budi', name: 'Pak Budi', x: tcx(6), y: tcy(9), tx: 6, ty: 9, dir: 'down', phase: 0.3 },
        { id: 'sari', name: 'Bu Sari', x: tcx(26), y: tcy(13), tx: 26, ty: 13, dir: 'left', phase: 1.4 },
        { id: 'raka', name: 'Raka', x: tcx(13), y: tcy(3), tx: 13, ty: 3, dir: 'down', phase: 2.1 },
        { id: 'merchant', name: 'Pedagang Keliling', x: tcx(18), y: tcy(10), tx: 18, ty: 10, dir: 'left', phase: 0.9 }
      ],
      items: [
        { id: 'flour', icon: 'flour', x: 200, y: 200, label: 'Ambil tepung', requires: 'budiStarted' },
        { id: 'coin-village-1', icon: 'coin', value: 2, x: tcx(12), y: tcy(10), label: 'Ambil koin' },
        { id: 'coin-village-2', icon: 'coin', value: 1, x: tcx(17), y: tcy(10), label: 'Ambil koin' },
        { id: 'coin-village-3', icon: 'coin', value: 1, x: tcx(12), y: tcy(15), label: 'Ambil koin' },
        { id: 'coin-village-4', icon: 'coin', value: 1, x: tcx(24), y: tcy(15), label: 'Ambil koin' },
        { id: 'flower1', icon: 'flower', x: tcx(24), y: tcy(10), label: 'Ambil bunga liar', requires: 'sideBudiStarted' }
      ],
      fireflies: [
        { id: 'village-well', x: tcx(15), y: tcy(8) },
        { id: 'village-bridge', x: tcx(22), y: tcy(13) },
        { id: 'village-flowers', x: tcx(25), y: tcy(16) }
      ],
      interactables: [
        { id: 'well', x: tcx(15), y: tcy(10), label: 'Periksa sumur' },
        { id: 'signBakery', x: tcx(4), y: tcy(9), label: 'Baca papan' },
        { id: 'signBridge', x: tcx(20), y: tcy(12), label: 'Baca papan' }
      ],
      exits: [
        { tx: 5, ty: 20, tw: 1, th: 1, to: 'home', spawn: { x: tcx(5), y: tcy(8) } },
        { tx: 29, ty: 13, tw: 1, th: 1, to: 'forest', spawn: { x: tcx(2), y: tcy(8) }, requires: 'sariDone' },
        { tx: 14, ty: 0, tw: 2, th: 2, to: 'hill', spawn: { x: tcx(14), y: tcy(24) }, requires: 'gateOpen' }
      ]
    };
  }

  /* ---------------- Hutan Pinggir Desa ---------------- */
  function buildForest() {
    const w = 25, h = 20;
    const g = grid(w, h, 'g');

    rect(g, 0, 0, w, 1, 't');
    rect(g, 0, h - 1, w, 1, 't');
    rect(g, 0, 0, 1, h, 't');
    rect(g, w - 1, 0, 1, h, 't');

    // entrance
    put(g, 0, 8, 'd');
    put(g, 0, 9, 'd');
    rect(g, 0, 8, 8, 1, 'd');

    // winding path
    rect(g, 7, 4, 1, 5, 'd');
    rect(g, 7, 4, 6, 1, 'd');
    rect(g, 12, 2, 1, 3, 'd');
    rect(g, 12, 2, 8, 1, 'd');
    rect(g, 19, 2, 1, 5, 'd');
    rect(g, 10, 4, 1, 7, 'd');

    // pond
    rect(g, 8, 11, 4, 2, 'w');

    // little sign near the pond
    put(g, 9, 10, 'n');

    // keep the lantern nook open
    rect(g, 18, 4, 5, 5, 'g');

    // scatter the forest
    const rng = mulberry32(20251205);
    const isPathish = (ch) => ch === 'd' || ch === 'w' || ch === 'b' || ch === 'n';
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (g[y][x] !== 'g') continue;
        if (x >= 18 && x <= 22 && y >= 4 && y <= 8) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const yy = y + dy, xx = x + dx;
            if (!g[yy] || !g[yy][xx]) continue;
            if (isPathish(g[yy][xx])) { near = true; break; }
          }
        }
        if (near) {
          const r = rng();
          if (r < 0.18) g[y][x] = 'v';
          else if (r < 0.27) g[y][x] = 'p';
          else if (r < 0.30) g[y][x] = 'm';
          continue;
        }
        const r = rng();
        if (r < 0.44) g[y][x] = 't';
        else if (r < 0.55) g[y][x] = 'u';
        else if (r < 0.68) g[y][x] = 'v';
        else if (r < 0.74) g[y][x] = 'p';
        else if (r < 0.78) g[y][x] = 'm';
      }
    }

    // a few hand-placed details in the clearing
    put(g, 20, 7, 'p');
    put(g, 18, 6, 'p');
    put(g, 21, 8, 'm');
    put(g, 8, 8, 'p');
    put(g, 6, 10, 'v');

    return {
      id: 'forest',
      name: 'Hutan Pinggir Desa',
      ambient: 'forest',
      w, h,
      tiles: g,
      spawn: { x: tcx(2), y: tcy(8) },
      props: [
        { type: 'log', tx: 12, ty: 8, tw: 2, th: 1, solid: true }
      ],
      npcs: [],
      items: [
        { id: 'lantern', icon: 'lantern', x: tcx(21), y: 6 * TILE + 6, label: 'Ambil lentera' },
        { id: 'coin-forest-1', icon: 'coin', value: 1, x: tcx(9), y: tcy(6), label: 'Ambil koin' },
        { id: 'coin-forest-2', icon: 'coin', value: 2, x: tcx(20), y: tcy(3), label: 'Ambil koin' },
        { id: 'flower2', icon: 'flower', x: tcx(17), y: tcy(7), label: 'Ambil bunga liar', requires: 'sideBudiStarted' },
        { id: 'mushroom1', icon: 'mushroom', x: tcx(7), y: tcy(9), label: 'Ambil jamur hutan', requires: 'sideSariStarted' }
      ],
      fireflies: [
        { id: 'forest-pond', x: tcx(10), y: tcy(10) },
        { id: 'forest-nook', x: tcx(19), y: tcy(7) }
      ],
      interactables: [
        { id: 'signForest', x: tcx(9), y: tcy(10), label: 'Baca papan' }
      ],
      exits: [
        { tx: 0, ty: 8, tw: 1, th: 2, to: 'village', spawn: { x: tcx(28), y: tcy(13) } }
      ]
    };
  }

  /* ---------------- Bukit Menara (Chapter 2) ---------------- */
  function buildHill() {
    const w = 28, h = 26;
    const g = grid(w, h, 'g');

    // border
    rect(g, 0, 0, w, 1, 't');
    rect(g, 0, h - 1, w, 1, 't');
    rect(g, 0, 0, 1, h, 't');
    rect(g, w - 1, 0, 1, h, 't');

    // entrance from the village gate
    put(g, 13, h - 1, 'd');
    put(g, 14, h - 1, 'd');

    // hidden cave opening at the top of the hill (Chapter 3)
    put(g, 14, 0, 'd');
    put(g, 15, 0, 'd');
    put(g, 14, 1, 'd');
    put(g, 15, 1, 'd');

    // winding hill path
    rect(g, 13, 20, 2, 6, 'd');
    rect(g, 7, 18, 8, 2, 'd');
    rect(g, 7, 14, 2, 5, 'd');
    rect(g, 7, 13, 14, 2, 'd');
    rect(g, 19, 8, 2, 6, 'd');
    rect(g, 12, 7, 9, 2, 'd');
    rect(g, 11, 5, 2, 3, 'd');

    // tower courtyard
    rect(g, 10, 3, 10, 4, 's');

    // scenery (hand placed so the path and memories stay reachable)
    const trees = [
      [2, 2], [4, 2], [7, 2], [13, 2], [22, 2], [25, 2], [26, 3],
      [2, 5], [3, 6], [6, 4], [7, 3], [2, 9], [3, 10], [5, 9],
      [2, 12], [4, 12], [3, 15], [2, 16], [5, 20], [4, 21], [2, 23],
      [6, 24], [9, 24], [19, 24], [22, 24], [24, 23], [26, 21],
      [25, 19], [24, 17], [25, 13], [26, 10], [24, 9], [26, 6],
      [23, 7], [22, 9], [21, 6], [20, 10], [15, 11], [17, 12],
      [14, 16], [16, 17], [18, 17], [20, 18], [18, 20], [16, 22],
      [11, 20], [10, 22], [8, 12], [10, 12], [11, 9], [9, 9]
    ];
    const bushes = [
      [5, 3], [8, 2], [15, 2], [19, 2], [23, 3], [4, 8], [6, 8],
      [2, 14], [5, 14], [9, 15], [12, 15], [16, 15], [20, 15],
      [23, 14], [24, 12], [22, 18], [19, 17], [15, 19], [12, 21],
      [6, 22], [10, 23], [21, 22], [25, 22], [26, 18], [3, 21]
    ];
    const flowers = [
      [4, 5], [6, 6], [8, 7], [9, 8], [5, 11], [4, 13], [6, 15],
      [9, 17], [11, 16], [13, 17], [15, 16], [17, 18], [21, 16],
      [22, 12], [23, 13], [24, 14], [21, 9], [23, 9], [10, 10],
      [12, 12], [14, 12], [16, 12], [18, 12], [8, 6], [10, 5],
      [13, 5], [14, 4], [12, 3], [17, 21], [7, 23], [21, 24]
    ];
    const tall = [
      [5, 7], [6, 10], [9, 13], [11, 13], [13, 13], [15, 13],
      [17, 13], [18, 15], [20, 12], [22, 15], [24, 11], [5, 18],
      [9, 21], [12, 18], [14, 20], [17, 16], [21, 20], [24, 18],
      [7, 11], [10, 14], [6, 20]
    ];
    const shrooms = [[4, 16], [8, 10], [19, 11], [22, 20], [11, 22]];
    const rocks = [
      [3, 4], [5, 5], [2, 8], [4, 10], [2, 18], [3, 19],
      [24, 8], [25, 9], [26, 12], [24, 16], [25, 17], [23, 23],
      [6, 12], [8, 13], [20, 19], [21, 21], [5, 23], [12, 23]
    ];

    decorate(g, trees, 't');
    decorate(g, bushes, 'u');
    decorate(g, flowers, 'p');
    decorate(g, tall, 'v');
    decorate(g, shrooms, 'm');
    decorate(g, rocks, 'c');

    // trailside sign near the entrance
    put(g, 12, 22, 'n');

    return {
      id: 'hill',
      name: 'Bukit Menara',
      ambient: 'hill',
      w, h,
      tiles: g,
      spawn: { x: tcx(14), y: tcy(24) },
      props: [
        { type: 'tower', tx: 16, ty: 1, tw: 3, th: 4, solid: true },
        { type: 'ruin', tx: 4, ty: 17, tw: 2, th: 1, solid: true, rise: 8 },
        { type: 'ruin', tx: 8, ty: 4, tw: 2, th: 1, solid: true, rise: 8 },
        { type: 'lamp', tx: 21, ty: 11, tw: 1, th: 1, solid: true, rise: 16 },
        { type: 'lamp', tx: 23, ty: 15, tw: 1, th: 1, solid: true, rise: 16 }
      ],
      npcs: [
        { id: 'laras', name: 'Cahaya Ibu', x: tcx(19), y: tcy(5), tx: 19, ty: 5, dir: 'left', phase: 2.4, hidden: true }
      ],
      items: [
        { id: 'coin-hill-1', icon: 'coin', value: 2, x: tcx(8), y: tcy(15), label: 'Ambil koin' },
        { id: 'coin-hill-2', icon: 'coin', value: 1, x: tcx(20), y: tcy(9), label: 'Ambil koin' },
        { id: 'coin-hill-3', icon: 'coin', value: 2, x: tcx(13), y: tcy(3), label: 'Ambil koin' },
        { id: 'flower3', icon: 'flower', x: tcx(11), y: tcy(13), label: 'Ambil bunga liar', requires: 'sideBudiStarted' },
        { id: 'mushroom2', icon: 'mushroom', x: tcx(6), y: tcy(16), label: 'Ambil jamur hutan', requires: 'sideSariStarted' },
        { id: 'oldmap', icon: 'oldmap', x: tcx(11), y: tcy(4), label: 'Ambil peta lama', requires: 'sideRakaStarted' }
      ],
      fireflies: [],
      memories: [
        { id: 'memory-beginning', flag: 'memory1', x: tcx(6), y: tcy(17) },
        { id: 'memory-festival', flag: 'memory2', x: tcx(22), y: tcy(13) },
        { id: 'memory-storm', flag: 'memory3', x: tcx(9), y: tcy(6) }
      ],
      interactables: [
        { id: 'signHill', x: tcx(12), y: tcy(22), label: 'Baca papan' }
      ],
      exits: [
        { tx: 13, ty: h - 1, tw: 2, th: 1, to: 'village', spawn: { x: tcx(14), y: tcy(3) } },
        // secret entrance to the hidden cave (Chapter 3)
        { tx: 14, ty: 0, tw: 2, th: 1, to: 'cave', spawn: { x: tcx(9), y: tcy(9) }, requires: 'ch2Done' }
      ]
    };
  }

  function buildCave() {
    const w = 18, h = 12;
    const g = grid(w, h, 'c');
    // stone chamber inside solid rock walls
    rect(g, 1, 1, w - 2, h - 2, 's');
    // entrance / exit clearing at the bottom
    put(g, 9, h - 1, 's');
    put(g, 10, h - 1, 's');
    // place crystals as items
    const items = [
      { id: 'crystal1', icon: 'crystal1', x: tcx(4), y: tcy(5), label: 'Ambil kristal biru' },
      { id: 'crystal2', icon: 'crystal2', x: tcx(10), y: tcy(6), label: 'Ambil kristal hijau' },
      { id: 'crystal3', icon: 'crystal3', x: tcx(7), y: tcy(9), label: 'Ambil kristal merah' }
    ];
    // guardian NPC, hidden until player enters cave
    const npcs = [
      { id: 'guardian', name: 'Penjaga Gua', x: tcx(9), y: tcy(3), tx: 9, ty: 3, dir: 'down', phase: 1.2, hidden: true }
    ];
    // exit back to hill
    const exits = [
      { tx: 9, ty: h-1, tw: 2, th: 1, to: 'hill', spawn: { x: tcx(14), y: tcy(1) } }
    ];
    return {
      id: 'cave',
      name: 'Gua Tersembunyi',
      ambient: 'cave',
      w, h,
      tiles: g,
      spawn: { x: tcx(9), y: tcy(9) },
      props: [],
      npcs,
      items,
      fireflies: [],
      memories: [],
      interactables: [],
      exits
    };
  }

function createMaps() {
    return {
      home: finalizeMap(buildHome()),
      village: finalizeMap(buildVillage()),
      forest: finalizeMap(buildForest()),
      hill: finalizeMap(buildHill()),
      cave: finalizeMap(buildCave())
    };
  }

  return { createMaps, SOLID, TILE };
})();
