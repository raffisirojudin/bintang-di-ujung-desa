/* ============================================================
   Gfx — procedural pixel art. Everything is drawn at runtime:
   16x16 tiles, tiny characters, props and item icons.
   ============================================================ */
const Gfx = (() => {
  const TILE = 16;

  const C = {
    grass: '#5d9a58',
    grassDark: '#4e8650',
    grassLight: '#74b368',
    dirt: '#c8a06f',
    dirtDark: '#b28757',
    dirtLight: '#dcb98b',
    stone: '#989fa5',
    stoneDark: '#7c838a',
    stoneLight: '#b3b9bd',
    water: '#3f6db8',
    waterDeep: '#34599b',
    waterLight: '#6d99dd',
    foam: '#c7e0fa',
    wood: '#ae7a4d',
    woodDark: '#865a37',
    woodLight: '#c99561',
    plaster: '#e8d9b8',
    plasterDark: '#cdbb93',
    plasterLight: '#f5e9cc',
    roof: '#bc5743',
    roofDark: '#974232',
    roofLight: '#d9785c',
    leafDark: '#2e6a3d',
    leaf: '#3f8651',
    leafLight: '#5ea962',
    trunk: '#6b4a30',
    trunkDark: '#513522',
    gold: '#e9bd6e',
    goldDark: '#b88a44'
  };

  /* ---------------- small helpers ---------------- */
  function sheet(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    return {
      cv,
      c,
      px(x, y, col, w2 = 1, h2 = 1) {
        c.fillStyle = col;
        c.fillRect(Math.round(x), Math.round(y), w2, h2);
      }
    };
  }

  function hash(x, y) {
    let n = (x | 0) * 374761393 + (y | 0) * 668265263;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967296;
  }

  function disc(p, cx, cy, r, col) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.15) p.px(cx + x, cy + y, col);
      }
    }
  }

  function flower(p, x, y, petal) {
    p.px(x, y + 1, '#3d7644', 1, 2);
    p.px(x - 1, y, petal);
    p.px(x + 1, y, petal);
    p.px(x, y - 1, petal);
    p.px(x, y + 1, petal);
    p.px(x, y, '#f4d268');
  }

  function grassBase(p, v) {
    p.px(0, 0, C.grass, 16, 16);
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(hash(i + 2, v + 4) * 15);
      const y = Math.floor(hash(i + 21, v + 9) * 15);
      p.px(x, y, i % 2 ? C.grassDark : C.grassLight, 2, 1);
    }
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(hash(i + 41, v + 2) * 14) + 1;
      const y = Math.floor(hash(i + 62, v + 7) * 13) + 2;
      p.px(x, y, C.grassLight, 1, 2);
      p.px(x + 1, y + 1, C.grassDark);
    }
    if (v === 2) {
      flower(p, 4, 5, '#f0a4bd');
      flower(p, 11, 11, '#f6efdc');
      p.px(8, 2, C.grassDark, 2, 1);
    } else if (v === 1 && hash(3, 5) > 0.45) {
      flower(p, 10, 4, '#f2d06b');
    }
  }

  function dirtBase(p, v) {
    p.px(0, 0, C.dirt, 16, 16);
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(hash(i + 5, v + 11) * 16);
      const y = Math.floor(hash(i + 15, v + 3) * 16);
      p.px(x, y, i % 3 === 0 ? C.dirtLight : C.dirtDark);
    }
    for (let i = 0; i < 3; i++) {
      const x = Math.floor(hash(i + 31, v + 6) * 13) + 1;
      const y = Math.floor(hash(i + 44, v + 8) * 14) + 1;
      p.px(x, y, C.dirtDark, 2, 1);
      p.px(x, y + 1, '#9c7449');
    }
  }

  function stoneBase(p, v) {
    p.px(0, 0, C.stone, 16, 16);
    p.px(0, 7, C.stoneDark, 16, 1);
    p.px(0, 15, C.stoneDark, 16, 1);
    const seamA = (v * 5 + 3) % 13 + 1;
    const seamB = (v * 5 + 9) % 13 + 1;
    p.px(seamA, 0, C.stoneDark, 1, 7);
    p.px(seamB, 8, C.stoneDark, 1, 7);
    p.px(seamA + 1, 0, C.stoneLight, 1, 1);
    p.px(seamB + 1, 8, C.stoneLight, 1, 1);
    p.px(0, 6, C.stoneLight, 16, 1);
    p.px(0, 14, C.stoneLight, 16, 1);
    for (let i = 0; i < 4; i++) {
      p.px(Math.floor(hash(i + 3, v + 19) * 15), Math.floor(hash(i + 8, v + 23) * 15), C.stoneDark);
    }
  }

  function waterBase(p, v, frame) {
    p.px(0, 0, C.water, 16, 16);
    for (let row = 2; row < 16; row += 5) {
      const off = ((frame * 6 + row * 3 + v * 5) % 12);
      p.px(off, row, C.waterLight, 4, 1);
      p.px((off + 7) % 14, row + 1, C.waterDeep, 3, 1);
      if ((row + v) % 2 === 0) p.px((off + 3) % 15, row, C.foam, 1, 1);
    }
    if (v === 1 && frame === 0) {
      p.px(3, 10, '#4d8a4f', 5, 1);
      p.px(4, 9, '#5b9c58', 3, 1);
      p.px(6, 9, '#f0b8c9');
    }
    if (v === 2) p.px(11, 4, C.waterDeep, 2, 1);
  }

  function floorBase(p, v) {
    p.px(0, 0, C.wood, 16, 16);
    p.px(0, 5, C.woodDark, 16, 1);
    p.px(0, 11, C.woodDark, 16, 1);
    p.px(0, 0, C.woodLight, 16, 1);
    for (let i = 0; i < 4; i++) {
      const x = (i * 5 + v * 3) % 14 + 1;
      const y = i % 2 ? 6 : 0;
      p.px(x, y + 2, C.woodDark, 3, 1);
    }
    p.px(v % 2 ? 2 : 12, 3, C.woodDark);
    p.px(v % 2 ? 3 : 13, 3, '#7a4f2f');
    p.px(v % 2 ? 2 : 12, 9, C.woodDark);
  }

  function wallBase(p, v) {
    p.px(0, 0, C.plaster, 16, 16);
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(hash(i + 7, v + 5) * 15);
      const y = Math.floor(hash(i + 12, v + 9) * 12);
      p.px(x, y, C.plasterDark);
    }
    p.px(0, 12, C.plasterDark, 16, 1);
    p.px(0, 13, C.wood, 16, 3);
    p.px(0, 13, C.woodLight, 16, 1);
    p.px(0, 15, C.woodDark, 16, 1);
  }

  function houseWallBase(p, v) {
    p.px(0, 0, C.plaster, 16, 16);
    for (let i = 0; i < 5; i++) {
      p.px(Math.floor(hash(i + 4, v + 8) * 15), Math.floor(hash(i + 9, v + 4) * 13), C.plasterDark);
    }
    p.px(0, 14, C.stone, 16, 2);
    p.px(0, 14, C.stoneLight, 16, 1);
    p.px(0, 0, C.woodDark, 16, 1);
    p.px(0, 1, C.wood, 1, 13);
    p.px(15, 1, C.wood, 1, 13);
    p.px(1, 1, C.woodLight, 1, 1);
  }

  function roofBase(p, v) {
    p.px(0, 0, C.roofDark, 16, 16);
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      const off = ((row + v) % 2) * 4;
      for (let x = -off; x < 16; x += 8) {
        p.px(x, y, row === 0 ? C.roofLight : C.roof, 7, 3);
        p.px(x, y + 3, C.roofDark, 8, 1);
        p.px(x + 1, y, C.roofLight, 2, 1);
      }
    }
    p.px(0, 0, C.roofDark, 16, 1);
  }

  /* ---------------- tiles ---------------- */
  function buildTile(ch, v, frame) {
    const p = sheet(16, 16);
    switch (ch) {
      case 'g': grassBase(p, v); break;
      case 'd': dirtBase(p, v); break;
      case 's': stoneBase(p, v); break;
      case 'w': waterBase(p, v, frame); break;

      case 'b': {
        waterBase(p, v, frame);
        p.px(0, 2, C.woodDark, 16, 11);
        p.px(0, 3, C.wood, 16, 9);
        p.px(0, 3, C.woodLight, 16, 1);
        for (let x = 1; x < 16; x += 4) p.px(x, 3, C.woodDark, 1, 9);
        p.px(0, 12, C.woodDark, 16, 1);
        p.px(0, 0, C.woodDark, 16, 2);
        p.px(0, 1, C.wood, 16, 1);
        p.px(0, 14, C.woodDark, 16, 2);
        p.px(0, 14, C.wood, 16, 1);
        p.px(2, 0, C.woodDark, 1, 3);
        p.px(12, 0, C.woodDark, 1, 3);
        p.px(2, 13, C.woodDark, 1, 3);
        p.px(12, 13, C.woodDark, 1, 3);
        break;
      }

      case '.': floorBase(p, v); break;
      case '#': wallBase(p, v); break;
      case 'r': roofBase(p, v); break;
      case 'h': houseWallBase(p, v); break;

      case 'N': {
        houseWallBase(p, v);
        p.px(3, 2, C.woodDark, 10, 10);
        p.px(4, 3, '#ffd98a', 8, 8);
        p.px(5, 4, '#ffe9b6', 3, 3);
        p.px(8, 3, C.woodDark, 1, 8);
        p.px(4, 7, C.woodDark, 8, 1);
        p.px(2, 11, C.wood, 12, 2);
        p.px(2, 11, C.woodLight, 12, 1);
        p.px(3, 12, C.woodDark, 10, 1);
        break;
      }

      case 'x':
      case 'D': {
        houseWallBase(p, v);
        p.px(2, 2, C.woodDark, 12, 14);
        p.px(4, 4, C.wood, 8, 12);
        p.px(5, 5, C.woodLight, 2, 10);
        p.px(7, 5, C.woodDark, 1, 11);
        p.px(10, 5, C.woodDark, 1, 11);
        p.px(10, 9, C.gold, 1, 2);
        p.px(9, 9, C.goldDark);
        p.px(3, 3, C.woodDark, 1, 1);
        p.px(12, 3, C.woodDark, 1, 1);
        break;
      }

      case 't': {
        grassBase(p, v);
        p.px(4, 14, 'rgba(25,38,24,0.22)', 8, 2);
        p.px(7, 9, C.trunk, 2, 6);
        p.px(6, 13, C.trunkDark, 4, 2);
        p.px(8, 10, C.trunkDark, 1, 4);
        p.px(4, 1, C.leafDark, 8, 3);
        p.px(2, 3, C.leafDark, 12, 5);
        p.px(1, 5, C.leafDark, 14, 4);
        p.px(2, 9, C.leafDark, 12, 2);
        p.px(5, 2, C.leaf, 6, 2);
        p.px(3, 4, C.leaf, 9, 3);
        p.px(2, 6, C.leaf, 12, 2);
        p.px(3, 9, C.leaf, 10, 1);
        const sh = v === 1 ? 1 : 0;
        p.px(4 + sh, 3, C.leafLight, 3, 2);
        p.px(9 - sh, 2, C.leafLight, 3, 2);
        p.px(2, 5, C.leafLight, 3, 2);
        p.px(6, 6, C.leafLight, 2, 1);
        p.px(11, 7, C.leaf, 3, 2);
        p.px(10, 10, C.leafDark, 2, 1);
        break;
      }

      case 'f': {
        grassBase(p, v);
        p.px(2, 3, C.woodDark, 2, 12);
        p.px(12, 3, C.woodDark, 2, 12);
        p.px(2, 3, C.wood, 1, 11);
        p.px(12, 3, C.wood, 1, 11);
        p.px(0, 5, C.woodDark, 16, 3);
        p.px(0, 6, C.wood, 16, 1);
        p.px(0, 9, C.woodDark, 16, 3);
        p.px(0, 10, C.wood, 16, 1);
        p.px(4, 4, '#c9a06f', 1, 1);
        p.px(10, 4, '#c9a06f', 1, 1);
        break;
      }

      case 'u': {
        grassBase(p, v);
        p.px(4, 14, 'rgba(25,40,24,0.2)', 9, 2);
        p.px(3, 5, C.leafDark, 10, 8);
        p.px(2, 7, C.leafDark, 12, 4);
        p.px(4, 6, C.leaf, 8, 5);
        p.px(3, 8, C.leaf, 10, 3);
        p.px(5, 5, C.leafLight, 4, 2);
        p.px(3, 7, C.leafLight, 2, 2);
        p.px(10, 8, C.leafLight, 2, 1);
        if (v === 1) {
          p.px(5, 8, '#c14b3f');
          p.px(9, 7, '#c14b3f');
          p.px(11, 10, '#a83f35');
        }
        break;
      }

      case 'n': {
        grassBase(p, v);
        p.px(7, 8, C.woodDark, 2, 7);
        p.px(7, 8, C.wood, 1, 6);
        p.px(2, 3, C.woodDark, 12, 7);
        p.px(3, 4, C.wood, 10, 5);
        p.px(3, 4, C.woodLight, 10, 1);
        p.px(8, 6, '#f4e6c8', 3, 1);
        p.px(10, 5, '#f4e6c8', 1, 1);
        p.px(10, 7, '#f4e6c8', 1, 1);
        p.px(4, 6, '#c9a06f');
        break;
      }

      case 'p': {
        grassBase(p, v);
        flower(p, 3, 4, '#f0a4bd');
        flower(p, 10, 5, '#f6efdc');
        flower(p, 6, 11, '#f2d06b');
        flower(p, 12, 12, '#e98fa8');
        p.px(1, 9, C.grassLight, 1, 2);
        p.px(14, 8, C.grassLight, 1, 2);
        break;
      }

      case 'v': {
        grassBase(p, v);
        const spots = [[2, 5], [7, 9], [12, 4], [4, 12]];
        spots.forEach((s, i) => {
          const [x, y] = s;
          p.px(x, y, i % 2 ? C.grassDark : C.grassLight, 1, 4);
          p.px(x + 1, y + 1, C.grassLight, 1, 3);
          p.px(x + 2, y + 2, C.grassDark, 1, 2);
        });
        break;
      }

      case 'c': {
        p.px(0, 0, '#59635d', 16, 16);
        p.px(0, 0, '#6b766e', 16, 2);
        p.px(0, 13, '#49524d', 16, 3);
        p.px(1, 3, '#6b766e', 6, 3);
        p.px(8, 3, '#4f5953', 7, 4);
        p.px(2, 7, '#7a857b', 5, 3);
        p.px(9, 8, '#5d665f', 5, 4);
        p.px(4, 11, '#4a534d', 4, 2);
        p.px(12, 12, '#717b72', 3, 2);
        p.px(1, 12, '#4f7a4d', 3, 2);
        p.px(7, 2, '#4f7a4d', 2, 1);
        p.px(13, 6, '#4f7a4d', 2, 1);
        p.px(3, 9, '#3f4a44', 1, 2);
        p.px(11, 4, '#3f4a44', 1, 2);
        break;
      }

      case 'm': {
        grassBase(p, v);
        p.px(4, 10, '#e9ddc2', 1, 3);
        p.px(3, 8, '#c14b3f', 3, 2);
        p.px(3, 8, '#e16a5a', 2, 1);
        p.px(11, 12, '#e9ddc2', 1, 2);
        p.px(10, 11, '#b8763f', 3, 1);
        break;
      }

      case 'P': {
        floorBase(p, v);
        p.px(4, 13, 'rgba(20,15,20,0.25)', 8, 2);
        p.px(5, 11, '#b56a4a', 6, 2);
        p.px(6, 13, '#96500f', 4, 2);
        p.px(6, 13, '#a55c35', 3, 2);
        p.px(5, 8, C.leafDark, 6, 4);
        p.px(4, 6, C.leaf, 3, 3);
        p.px(9, 5, C.leaf, 3, 3);
        p.px(5, 5, C.leafLight, 2, 2);
        p.px(9, 4, C.leafLight, 1, 2);
        break;
      }

      default:
        grassBase(p, v);
    }
    return p.cv;
  }

  const tileCache = new Map();
  function tile(ch, tx, ty, frame = 0) {
    const v = Math.floor(hash(tx + 13, ty + 7) * 3);
    const key = ch + '|' + v + '|' + frame;
    let img = tileCache.get(key);
    if (!img) {
      img = buildTile(ch, v, frame);
      tileCache.set(key, img);
    }
    return img;
  }

  /* ---------------- props ---------------- */
  function buildProp(type, frame) {
    if (type === 'rug') {
      const p = sheet(64, 32);
      p.px(1, 2, '#a84f47', 62, 28);
      p.px(2, 3, '#bf5d52', 60, 26);
      p.px(3, 4, '#e8c98d', 58, 1);
      p.px(3, 27, '#e8c98d', 58, 1);
      p.px(3, 4, '#e8c98d', 1, 24);
      p.px(60, 4, '#e8c98d', 1, 24);
      p.px(5, 6, '#d9a066', 54, 1);
      p.px(5, 25, '#d9a066', 54, 1);
      for (let k = 0; k < 4; k++) {
        const cx = 10 + k * 15;
        p.px(cx, 15, '#e8c98d', 2, 2);
        p.px(cx - 2, 14, '#d9a066', 2, 1);
        p.px(cx + 2, 14, '#d9a066', 2, 1);
        p.px(cx - 2, 17, '#d9a066', 2, 1);
        p.px(cx + 2, 17, '#d9a066', 2, 1);
        p.px(cx, 13, '#d9a066', 2, 1);
        p.px(cx, 18, '#d9a066', 2, 1);
      }
      for (let y = 4; y < 28; y += 3) {
        p.px(0, y, '#e8c98d');
        p.px(63, y + 1, '#e8c98d');
      }
      return p.cv;
    }

    if (type === 'bed') {
      const p = sheet(32, 32);
      p.px(2, 26, 'rgba(20,15,25,0.28)', 28, 5);
      p.px(2, 2, C.woodDark, 28, 28);
      p.px(3, 3, C.wood, 26, 26);
      p.px(4, 4, C.woodLight, 24, 1);
      p.px(5, 6, '#f0e5ca', 22, 21);
      p.px(5, 6, '#fbf2dc', 22, 1);
      p.px(5, 14, '#b5514e', 22, 12);
      p.px(5, 14, '#d36a62', 22, 2);
      p.px(5, 15, '#8f3f3e', 22, 1);
      for (let x = 7; x < 26; x += 4) {
        p.px(x, 18, '#e6a09a', 2, 1);
        p.px(x + 1, 22, '#e6a09a', 1, 1);
        p.px(x + 1, 24, '#8f3f3e', 1, 1);
      }
      p.px(5, 26, '#8f3f3e', 22, 1);
      p.px(7, 8, '#fdf7e6', 9, 6);
      p.px(7, 8, '#ffffff', 9, 1);
      p.px(10, 10, '#e6dcc4', 3, 1);
      p.px(7, 13, '#ded2b8', 9, 1);
      return p.cv;
    }

    if (type === 'table') {
      const p = sheet(32, 16);
      p.px(3, 13, 'rgba(20,15,25,0.28)', 26, 3);
      p.px(4, 11, C.woodDark, 3, 5);
      p.px(25, 11, C.woodDark, 3, 5);
      p.px(1, 2, C.woodDark, 30, 9);
      p.px(2, 3, C.wood, 28, 7);
      p.px(2, 3, C.woodLight, 28, 1);
      p.px(5, 5, C.woodDark, 6, 1);
      p.px(16, 7, C.woodDark, 8, 1);
      p.px(23, 5, C.woodDark, 4, 1);
      p.px(10, 9, C.woodDark, 1, 1);
      p.px(2, 10, C.woodDark, 28, 1);
      return p.cv;
    }

    if (type === 'well') {
      const p = sheet(32, 32);
      p.px(5, 29, 'rgba(20,15,25,0.28)', 22, 2);
      // wooden posts + roof
      p.px(5, 10, C.trunk, 2, 15);
      p.px(25, 10, C.trunk, 2, 15);
      p.px(4, 9, C.trunkDark, 4, 2);
      p.px(24, 9, C.trunkDark, 4, 2);
      p.px(1, 4, C.roofDark, 30, 3);
      p.px(2, 3, C.roof, 28, 2);
      p.px(4, 2, C.roofLight, 24, 1);
      p.px(0, 6, C.roofDark, 32, 1);
      // crossbar & bucket
      p.px(6, 10, C.wood, 20, 1);
      p.px(15, 11, '#6f5636', 1, 3);
      p.px(13, 14, C.woodDark, 5, 3);
      p.px(14, 14, C.wood, 3, 2);
      p.px(15, 15, '#3f6db8', 1, 1);
      // stone ring
      disc(p, 16, 21, 10, C.stoneDark);
      disc(p, 16, 21, 9, C.stone);
      disc(p, 16, 21, 7, C.stoneDark);
      disc(p, 16, 21, 6, C.waterDeep);
      disc(p, 16, 21, 5, C.water);
      p.px(13, 18, C.waterLight, 3, 1);
      p.px(18, 22, C.waterLight, 2, 1);
      // rim stones
      for (let a = 0; a < 10; a++) {
        const x = 16 + Math.round(Math.cos(a * 0.63) * 8);
        const y = 21 + Math.round(Math.sin(a * 0.63) * 8);
        p.px(x, y, C.stoneLight);
      }
      return p.cv;
    }

    if (type === 'gate') {
      const p = sheet(32, 16);
      p.px(0, 0, C.woodDark, 3, 16);
      p.px(29, 0, C.woodDark, 3, 16);
      p.px(1, 0, C.wood, 1, 15);
      p.px(30, 0, C.wood, 1, 15);
      p.px(1, 0, C.woodLight, 1, 2);
      p.px(30, 0, C.woodLight, 1, 2);
      if (!frame) {
        p.px(2, 3, C.woodDark, 28, 10);
        p.px(3, 4, C.wood, 26, 8);
        for (let x = 5; x < 28; x += 5) p.px(x, 4, C.woodDark, 1, 8);
        p.px(3, 4, C.woodLight, 26, 1);
        p.px(3, 11, C.woodDark, 26, 1);
        p.px(5, 5, C.woodDark, 1, 6);
        p.px(26, 5, C.woodDark, 1, 6);
        p.px(15, 5, C.woodDark, 2, 6);
        p.px(14, 7, C.gold, 1, 2);
        p.px(17, 7, C.gold, 1, 2);
        p.px(4, 7, C.iron || '#5b6570', 2, 1);
        p.px(26, 7, '#5b6570', 2, 1);
      } else {
        p.px(2, 3, C.woodDark, 5, 10);
        p.px(3, 4, C.wood, 4, 8);
        p.px(4, 5, C.woodDark, 1, 6);
        p.px(25, 3, C.woodDark, 5, 10);
        p.px(25, 4, C.wood, 4, 8);
        p.px(27, 5, C.woodDark, 1, 6);
        p.px(15, 5, C.gold, 1, 2);
      }
      return p.cv;
    }

    if (type === 'lamp') {
      const p = sheet(16, 32);
      p.px(4, 30, 'rgba(20,15,25,0.3)', 8, 2);
      p.px(7, 14, C.woodDark, 2, 16);
      p.px(8, 14, C.wood, 1, 15);
      p.px(6, 28, C.woodDark, 4, 2);
      p.px(3, 12, C.woodDark, 10, 2);
      p.px(4, 11, C.wood, 8, 1);
      p.px(4, 5, '#5b4430', 8, 6);
      p.px(5, 6, '#ffd98a', 6, 4);
      p.px(6, 7, '#fff0b8', 3, 2);
      p.px(3, 4, '#5b4430', 10, 1);
      p.px(5, 3, '#5b4430', 6, 1);
      p.px(6, 2, '#5b4430', 4, 1);
      p.px(6, 4, '#5b4430', 1, 1);
      p.px(9, 4, '#5b4430', 1, 1);
      p.px(5, 10, '#5b4430', 6, 1);
      return p.cv;
    }

    if (type === 'log') {
      const p = sheet(32, 16);
      p.px(3, 12, 'rgba(20,30,20,0.25)', 27, 3);
      p.px(1, 5, C.woodDark, 30, 8);
      p.px(2, 6, '#7b5234', 28, 5);
      p.px(3, 7, '#9a6b41', 22, 2);
      disc(p, 29, 9, 4, C.woodDark);
      disc(p, 29, 9, 3, '#9a6b41');
      p.px(29, 9, '#6b4a30', 2, 1);
      p.px(6, 5, '#5d8a4b', 5, 2);
      p.px(9, 4, '#6fa05a', 3, 1);
      p.px(4, 13, '#6fa05a', 2, 1);
      p.px(12, 6, '#5d8a4b', 2, 1);
      return p.cv;
    }

    if (type === 'tower') {
      const p = sheet(48, 64);
      p.px(8, 61, 'rgba(15,18,24,0.3)', 34, 3);
      // stone base
      p.px(2, 44, '#5b534a', 44, 18);
      p.px(4, 44, '#7a7164', 40, 16);
      p.px(4, 44, '#918777', 40, 1);
      p.px(4, 59, '#4b443c', 40, 1);
      for (let y = 47; y < 59; y += 4) p.px(4, y, '#5b534a', 40, 1);
      // door + warm light
      p.px(19, 48, '#2a2024', 11, 16);
      p.px(21, 50, '#5b3b27', 7, 14);
      p.px(23, 52, '#ffd98a', 2, 7);
      p.px(21, 50, '#7a5134', 7, 1);
      p.px(24, 55, '#c9a15f', 1, 1);
      // tower body
      p.px(8, 18, '#6b6257', 32, 27);
      p.px(10, 18, '#8a8072', 28, 26);
      p.px(10, 18, '#a59a88', 28, 1);
      p.px(10, 43, '#5b534a', 28, 1);
      p.px(8, 24, '#4f4438', 32, 2);
      p.px(8, 34, '#4f4438', 32, 2);
      p.px(12, 18, '#4f4438', 2, 26);
      p.px(34, 18, '#4f4438', 2, 26);
      // windows
      p.px(20, 26, '#3a2e35', 8, 8);
      p.px(21, 27, '#ffd98a', 6, 6);
      p.px(22, 28, '#fff0b8', 3, 4);
      p.px(20, 36, '#3a2e35', 8, 6);
      p.px(21, 37, '#ffd98a', 6, 4);
      // balcony
      p.px(2, 16, '#4f4438', 44, 4);
      p.px(4, 16, '#7a5a3a', 40, 2);
      p.px(4, 14, '#4f4438', 2, 2);
      p.px(42, 14, '#4f4438', 2, 2);
      // roof
      p.px(6, 6, '#5a2f26', 36, 4);
      p.px(10, 3, '#7a3f32', 28, 4);
      p.px(14, 1, '#a2533e', 20, 3);
      p.px(18, 0, '#c96a4f', 12, 2);
      p.px(10, 3, '#b56046', 6, 1);
      p.px(30, 3, '#b56046', 5, 1);
      // little weather vane
      p.px(23, 0, '#6b4a30', 2, 4);
      p.px(25, 0, '#ffd98a', 3, 1);
      p.px(26, 1, '#c9a15f', 1, 1);
      return p.cv;
    }

    if (type === 'ruin') {
      const p = sheet(32, 24);
      p.px(2, 20, 'rgba(20,25,22,0.28)', 28, 3);
      p.px(2, 10, '#5b534a', 28, 11);
      p.px(3, 11, '#7a7164', 26, 9);
      p.px(3, 11, '#918777', 26, 1);
      p.px(5, 7, '#5b534a', 8, 4);
      p.px(6, 8, '#7a7164', 6, 3);
      p.px(17, 9, '#5b534a', 6, 2);
      p.px(18, 10, '#7a7164', 4, 1);
      p.px(21, 6, '#5b534a', 4, 5);
      p.px(22, 7, '#7a7164', 2, 3);
      p.px(9, 14, '#4b443c', 5, 4);
      p.px(18, 15, '#4b443c', 4, 3);
      p.px(4, 18, '#4f7a4d', 4, 2);
      p.px(14, 19, '#4f7a4d', 3, 1);
      p.px(25, 18, '#4f7a4d', 3, 2);
      return p.cv;
    }

    return sheet(16, 16).cv;
  }

  const propCache = new Map();
  function prop(type, frame = 0) {
    const key = type + '|' + frame;
    let img = propCache.get(key);
    if (!img) {
      img = buildProp(type, frame);
      propCache.set(key, img);
    }
    return img;
  }

  /* ---------------- characters ---------------- */
  const CHARS = {
    player: {
      kind: 'player',
      skin: '#f0b98f', skinD: '#d79a70',
      hair: '#4b2f24', hairL: '#6b4432',
      eye: '#2c2220',
      shirt: '#e9ddc2', shirtD: '#cdbf9f',
      accent: '#3f7d74', accentD: '#2f625b',
      pants: '#4b5169', shoe: '#332d33',
      bag: '#8a5a3a', bagD: '#6b412a'
    },
    budi: {
      kind: 'budi',
      skin: '#e8ad84', skinD: '#cf9269',
      hair: '#5a3a28', hairL: '#7a5238',
      eye: '#2c2220',
      shirt: '#d9c8a8', shirtD: '#baa987',
      accent: '#8a5a3a', accentD: '#6b412a',
      pants: '#5a4a3a', shoe: '#3a2e26',
      rambut: '#5a3a28'
    },
    sari: {
      kind: 'sari',
      skin: '#f0bb92', skinD: '#d79a70',
      hair: '#4b2f24', hairL: '#6b4432',
      eye: '#2c2220',
      shirt: '#7aa06a', shirtD: '#608553',
      accent: '#4f8f74', accentD: '#3d725c',
      dress: '#7aa06a', dressD: '#5f8455',
      scarf: '#4f8f74', scarfD: '#3d725c',
      pants: '#4b5169', shoe: '#4a3a32'
    },
    raka: {
      kind: 'raka',
      skin: '#e3a97e', skinD: '#c98e63',
      hair: '#3c2a20', hairL: '#5a3f2e',
      eye: '#2c2220',
      shirt: '#4a6b9a', shirtD: '#3a547a',
      accent: '#c9a15f', accentD: '#9c7940',
      jacket: '#4a6b9a', jacketD: '#3a547a',
      cap: '#3c5a8a', capD: '#2d446a',
      pants: '#3a4a63', shoe: '#2c2f3a'
    },
    laras: {
      kind: 'laras',
      skin: '#f3d9c6', skinD: '#d9b8a3',
      hair: '#3d2f46', hairL: '#6a5878',
      eye: '#2c2220',
      shirt: '#e2e8f4', shirtD: '#bcc7dc',
      accent: '#a8cdef', accentD: '#7fa5c9',
      pants: '#93a7c2', shoe: '#5d6f87'
    },
    guardian: {
      kind: 'guardian',
      skin: '#d9c6a8', skinD: '#bda985',
      hair: '#d8d3c2', hairL: '#f0ecdc',
      eye: '#253028',
      shirt: '#5f7f5f', shirtD: '#4a644a',
      accent: '#9cc784', accentD: '#72955f',
      pants: '#4a5a4a', shoe: '#38463a'
    },
    merchant: {
      kind: 'merchant',
      skin: '#d9a77c', skinD: '#bd8c62',
      hair: '#4a3428', hairL: '#6a4c38',
      eye: '#2c2220',
      shirt: '#a8743f', shirtD: '#8a5a2e',
      accent: '#e0b25f', accentD: '#b8893f',
      pants: '#5a4636', shoe: '#3a2c22',
      pack: '#6b4a2e', packD: '#4f3520'
    }
  };

  function drawHead(p, pal, dir) {
    const { skin, skinD, hair, hairL, eye } = pal;
    if (pal.kind === 'sari') {
      const scarf = pal.scarf, scarfD = pal.scarfD;
      if (dir === 'up') {
        p.px(3, 1, scarf, 10, 8);
        p.px(4, 0, scarf, 8, 2);
        p.px(4, 2, scarfD, 5, 2);
        p.px(2, 5, scarf, 2, 8);
        p.px(12, 5, scarf, 2, 8);
        p.px(2, 12, scarfD, 2, 2);
        p.px(12, 12, scarfD, 2, 2);
        p.px(6, 7, scarfD, 4, 1);
        return;
      }
      if (dir === 'down') {
        p.px(3, 1, scarf, 10, 8);
        p.px(4, 0, scarf, 8, 2);
        p.px(4, 2, scarfD, 6, 1);
        p.px(2, 5, scarf, 2, 8);
        p.px(12, 5, scarf, 2, 8);
        p.px(5, 4, skin, 6, 4);
        p.px(6, 5, eye, 1, 2);
        p.px(9, 5, eye, 1, 2);
        p.px(7, 7, skinD, 2, 1);
        p.px(4, 8, scarf, 8, 1);
        return;
      }
      // side
      p.px(3, 1, scarf, 10, 8);
      p.px(4, 0, scarf, 8, 2);
      p.px(2, 5, scarf, 2, 8);
      p.px(9, 4, scarfD, 4, 6);
      p.px(12, 6, scarf, 2, 7);
      p.px(4, 4, skin, 5, 4);
      p.px(5, 5, eye, 1, 2);
      p.px(4, 7, skinD, 1, 1);
      p.px(4, 8, scarf, 5, 1);
      return;
    }

    if (dir === 'up') {
      p.px(4, 2, hair, 8, 7);
      p.px(3, 4, hair, 1, 5);
      p.px(12, 4, hair, 1, 5);
      p.px(5, 3, hairL, 3, 2);
      p.px(6, 8, hair, 4, 1);
      p.px(7, 9, skinD, 2, 1);
      return;
    }

    if (dir === 'down') {
      p.px(4, 3, skin, 8, 6);
      p.px(3, 5, skin, 1, 2);
      p.px(12, 5, skin, 1, 2);
      p.px(4, 2, hair, 8, 2);
      p.px(3, 4, hair, 1, 2);
      p.px(12, 4, hair, 1, 2);
      p.px(4, 4, hair, 1, 2);
      p.px(11, 4, hair, 1, 2);
      p.px(4, 3, hair, 8, 1);
      p.px(5, 3, hairL, 3, 1);
      p.px(6, 6, eye, 1, 2);
      p.px(9, 6, eye, 1, 2);
      p.px(7, 8, skinD, 2, 1);
      return;
    }

    // left profile (right is mirrored later)
    p.px(4, 3, skin, 8, 6);
    p.px(4, 2, hair, 8, 2);
    p.px(9, 3, hair, 3, 6);
    p.px(4, 3, hair, 4, 1);
    p.px(5, 2, hairL, 3, 1);
    p.px(4, 4, hair, 1, 2);
    p.px(6, 6, eye, 1, 2);
    p.px(4, 6, skinD, 1, 1);
    p.px(5, 8, skinD, 1, 1);
  }

  function drawChar(p, pal, dir, frame) {
    const { skin, skinD, shirt, shirtD, pants, shoe, eye } = pal;
    const walking = frame === 1;

    // legs
    if (walking) {
      p.px(4, 16, pants, 3, 3);
      p.px(4, 19, shoe, 3, 1);
      p.px(9, 17, pants, 2, 3);
      p.px(9, 20, shoe, 3, 1);
    } else {
      p.px(5, 16, pants, 2, 4);
      p.px(5, 20, shoe, 3, 1);
      p.px(9, 16, pants, 2, 4);
      p.px(8, 20, shoe, 3, 1);
    }

    // torso
    p.px(4, 10, shirt, 8, 6);
    p.px(4, 10, shirtD, 8, 1);
    p.px(4, 15, '#6b4a32', 8, 1);

    // arms
    if (dir === 'left') {
      p.px(4, 11, shirtD, 2, 4);
      p.px(4, 15, skin, 2, 1);
      p.px(11, 11, shirtD, 1, 4);
      p.px(11, 15, skin, 1, 1);
    } else {
      p.px(3, 11, shirtD, 1, 4);
      p.px(3, 15, skin, 1, 1);
      p.px(12, 11, shirtD, 1, 4);
      p.px(12, 15, skin, 1, 1);
    }

    // outfit specifics
    if (pal.kind === 'player') {
      p.px(4, 10, pal.accent, 2, 5);
      p.px(10, 10, pal.accent, 2, 5);
      p.px(4, 10, pal.accentD, 8, 1);
      p.px(5, 11, pal.accentD, 1, 1);
      p.px(10, 11, pal.accentD, 1, 1);
      if (dir !== 'up') {
        p.px(9, 10, pal.bagD, 1, 1);
        p.px(8, 11, pal.bagD, 1, 1);
        p.px(7, 12, pal.bagD, 1, 1);
        p.px(10, 12, pal.bag, 3, 3);
        p.px(10, 12, pal.bagD, 3, 1);
        p.px(11, 13, pal.accent, 1, 1);
      } else {
        p.px(10, 11, pal.bag, 3, 3);
        p.px(10, 11, pal.bagD, 3, 1);
        p.px(8, 11, pal.bagD, 2, 1);
      }
    } else if (pal.kind === 'budi') {
      p.px(4, 11, pal.accent, 8, 4);
      p.px(5, 10, pal.accent, 1, 1);
      p.px(10, 10, pal.accent, 1, 1);
      p.px(4, 14, pal.accentD, 8, 1);
      p.px(6, 11, '#a97a52', 4, 1);
      p.px(5, 13, pal.accentD, 6, 1);
    } else if (pal.kind === 'sari') {
      p.px(3, 10, pal.dress, 10, 6);
      p.px(2, 15, pal.dress, 12, 4);
      p.px(2, 18, pal.dressD, 12, 1);
      p.px(4, 12, pal.accent, 8, 1);
      p.px(4, 11, pal.accentD, 1, 1);
      p.px(11, 11, pal.accentD, 1, 1);
      p.px(3, 10, pal.dressD, 10, 1);
      p.px(6, 10, skin, 4, 1);
    } else if (pal.kind === 'raka') {
      p.px(4, 10, pal.jacket, 2, 6);
      p.px(10, 10, pal.jacket, 2, 6);
      p.px(4, 10, pal.jacketD, 8, 1);
      p.px(6, 10, '#d9c8a8', 4, 1);
      p.px(6, 12, pal.accent, 1, 1);
      p.px(9, 12, pal.accent, 1, 1);
      p.px(4, 13, pal.jacketD, 8, 1);
      p.px(7, 14, pal.accentD, 2, 1);
    } else if (pal.kind === 'merchant') {
      p.px(4, 11, pal.accent, 8, 3);
      p.px(4, 10, pal.accentD, 8, 1);
      p.px(6, 12, pal.accentD, 1, 1);
      p.px(9, 12, pal.accentD, 1, 1);
      p.px(10, 11, pal.pack, 3, 4);
      p.px(10, 11, pal.packD, 3, 1);
      p.px(6, 14, pal.accentD, 4, 1);
    }

    // neck
    p.px(7, 9, skinD, 2, 1);

    drawHead(p, pal, dir);

    // hats / extras on top of head
    if (pal.kind === 'budi') {
      p.px(4, 0, '#f6efdd', 8, 2);
      p.px(3, 1, '#f6efdd', 10, 2);
      p.px(3, 3, '#ddcfb4', 10, 1);
      p.px(5, 0, '#fffaf0', 2, 1);
      p.px(7, 0, '#fffaf0', 3, 1);
      if (dir !== 'up') {
        p.px(6, 8, pal.hair, 4, 1);
        p.px(5, 8, pal.hair, 1, 1);
        p.px(10, 8, pal.hair, 1, 1);
      }
    } else if (pal.kind === 'raka') {
      p.px(3, 1, pal.cap, 10, 3);
      p.px(2, 3, pal.capD, 12, 1);
      p.px(7, 2, pal.accent, 2, 1);
      p.px(4, 1, '#5a79aa', 3, 1);
    } else if (pal.kind === 'sari') {
      p.px(2, 10, pal.scarf, 2, 3);
      p.px(12, 10, pal.scarf, 2, 3);
    } else if (pal.kind === 'merchant') {
      p.px(2, 2, pal.accent, 12, 2);
      p.px(4, 0, pal.accentD, 8, 2);
      p.px(3, 3, pal.accentD, 10, 1);
      if (dir !== 'up') p.px(3, 4, pal.accentD, 10, 1);
    }
  }

  const charCache = new Map();
  function character(palId, dir, frame) {
    const pal = CHARS[palId] || CHARS.player;
    const key = palId + '|' + dir + '|' + frame;
    let img = charCache.get(key);
    if (img) return img;
    if (dir === 'right') {
      const left = character(palId, 'left', frame);
      const m = sheet(16, 22);
      m.c.translate(16, 0);
      m.c.scale(-1, 1);
      m.c.drawImage(left, 0, 0);
      img = m.cv;
    } else {
      const p = sheet(16, 22);
      drawChar(p, pal, dir, frame);
      img = p.cv;
    }
    charCache.set(key, img);
    return img;
  }

  /* ---------------- items ---------------- */
  function buildItem(id) {
    const p = sheet(16, 16);
    if (id === 'letter') {
      p.px(2, 5, '#f7f0dc', 12, 7);
      p.px(2, 5, '#d8cdb4', 12, 1);
      p.px(2, 11, '#c9bca2', 12, 1);
      p.px(3, 6, '#cfc3a7');
      p.px(4, 7, '#cfc3a7');
      p.px(5, 8, '#cfc3a7');
      p.px(6, 8, '#cfc3a7');
      p.px(7, 9, '#cfc3a7');
      p.px(8, 9, '#cfc3a7');
      p.px(9, 8, '#cfc3a7');
      p.px(10, 7, '#cfc3a7');
      p.px(11, 6, '#cfc3a7');
      p.px(7, 9, '#c14b3f', 2, 2);
      p.px(7, 9, '#e06a59');
      p.px(10, 7, '#b9ac92', 3, 1);
      p.px(10, 9, '#b9ac92', 2, 1);
    } else if (id.indexOf('crystal') === 0) {
      const col = id === 'crystal2' ? '#8fe0a0'
        : id === 'crystal3' ? '#ff9a8a' : '#7fb8ff';
      const light = id === 'crystal2' ? '#d6ffe0'
        : id === 'crystal3' ? '#ffd6cc' : '#d6ebff';
      const dark = id === 'crystal2' ? '#4f9a62'
        : id === 'crystal3' ? '#b85a4a' : '#4f7fb8';
      p.px(7, 2, light, 2, 2);
      p.px(5, 4, col, 6, 5);
      p.px(6, 9, col, 4, 3);
      p.px(7, 12, dark, 2, 2);
      p.px(5, 5, light, 2, 3);
      p.px(9, 4, dark, 2, 4);
      p.px(6, 9, dark, 1, 2);
      p.px(8, 3, '#ffffff', 1, 1);
    } else if (id === 'coin') {
      p.px(4, 3, '#b88a44', 8, 10);
      p.px(3, 5, '#c98f45', 10, 6);
      p.px(5, 4, '#e9bd6e', 6, 8);
      p.px(6, 5, '#f7dc9a', 4, 2);
      p.px(5, 7, '#f7dc9a', 2, 3);
      p.px(9, 9, '#b88a44', 2, 2);
      p.px(7, 6, '#fff3c6', 2, 1);
      p.px(8, 5, '#fff3c6', 1, 3);
      p.px(7, 9, '#fff3c6', 1, 1);
    } else if (id === 'flower') {
      p.px(7, 7, '#4f8653', 2, 8);
      p.px(5, 11, '#5ea962', 2, 1);
      p.px(9, 9, '#5ea962', 2, 1);
      p.px(5, 3, '#f0a8c8', 6, 2);
      p.px(4, 4, '#f0a8c8', 2, 4);
      p.px(10, 4, '#f0a8c8', 2, 4);
      p.px(6, 8, '#f0a8c8', 4, 2);
      p.px(6, 4, '#f7c6dd', 2, 2);
      p.px(7, 5, '#ffd76e', 2, 2);
      p.px(7, 6, '#c98f45', 2, 1);
    } else if (id === 'mushroom') {
      p.px(6, 8, '#e0c9a4', 4, 5);
      p.px(5, 11, '#c9ae85', 6, 2);
      p.px(3, 5, '#c96a52', 10, 4);
      p.px(4, 3, '#e08a6a', 8, 2);
      p.px(5, 2, '#e8a07a', 6, 1);
      p.px(4, 6, '#f7d9b0', 2, 1);
      p.px(9, 4, '#f7d9b0', 1, 1);
      p.px(7, 7, '#f7d9b0', 2, 1);
    } else if (id === 'oldmap') {
      p.px(2, 4, '#bda26f', 12, 9);
      p.px(2, 3, '#e4d3ac', 12, 9);
      p.px(3, 4, '#f0e3c2', 10, 2);
      p.px(3, 7, '#a98a58', 6, 1);
      p.px(4, 9, '#a98a58', 7, 1);
      p.px(9, 5, '#a98a58', 1, 4);
      p.px(5, 10, '#b85a4a', 2, 2);
      p.px(11, 8, '#b85a4a', 1, 1);
      p.px(2, 11, '#c9b184', 12, 1);
    } else if (id === 'boot') {
      p.px(5, 3, '#7a5a8a', 6, 7);
      p.px(4, 6, '#8a6a9a', 7, 3);
      p.px(3, 9, '#6a4a7a', 9, 3);
      p.px(3, 12, '#3a2c44', 10, 1);
      p.px(6, 4, '#e0b25f', 2, 1);
      p.px(6, 6, '#e0b25f', 4, 1);
      p.px(7, 10, '#c9a15f', 2, 1);
    } else if (id === 'silverlantern') {
      p.px(6, 0, '#8a9aa8', 4, 1);
      p.px(5, 1, '#8a9aa8', 1, 2);
      p.px(10, 1, '#8a9aa8', 1, 2);
      p.px(4, 3, '#aab8c4', 8, 2);
      p.px(5, 2, '#d6e2ec', 6, 1);
      p.px(4, 5, '#8a9aa8', 8, 7);
      p.px(5, 5, '#d6ebff', 6, 6);
      p.px(6, 6, '#f2f9ff', 3, 3);
      p.px(3, 12, '#8a9aa8', 10, 2);
      p.px(5, 14, '#6f7f8c', 6, 1);
      p.px(7, 8, '#ffffff', 2, 1);
    } else if (id === 'charm') {
      p.px(7, 1, '#e9bd6e', 2, 2);
      p.px(5, 3, '#e9bd6e', 6, 2);
      p.px(3, 5, '#e9bd6e', 10, 2);
      p.px(4, 7, '#e9bd6e', 8, 2);
      p.px(5, 9, '#e9bd6e', 6, 2);
      p.px(6, 11, '#e9bd6e', 4, 2);
      p.px(7, 13, '#e9bd6e', 2, 2);
      p.px(7, 5, '#fff3c6', 2, 4);
      p.px(5, 6, '#f7dc9a', 2, 1);
      p.px(9, 6, '#f7dc9a', 2, 1);
      p.px(6, 8, '#fff3c6', 4, 1);
      p.px(7, 9, '#f7dc9a', 2, 1);
    } else if (id === 'flour') {
      p.px(3, 4, '#e3cfa4', 10, 11);
      p.px(3, 4, '#f0dfba', 10, 1);
      p.px(4, 14, '#c7ae7e', 8, 1);
      p.px(5, 2, '#d6bd8c', 6, 2);
      p.px(6, 1, '#bda071', 4, 1);
      p.px(5, 4, '#c9b184', 8, 1);
      p.px(6, 5, '#c9b184', 1, 1);
      p.px(9, 5, '#c9b184', 1, 1);
      p.px(5, 7, '#c1a06f', 6, 5);
      p.px(6, 8, '#8a6b3f', 1, 3);
      p.px(7, 7, '#8a6b3f', 1, 1);
      p.px(8, 8, '#8a6b3f', 1, 1);
      p.px(9, 7, '#8a6b3f', 1, 1);
      p.px(7, 10, '#8a6b3f', 3, 1);
      p.px(4, 11, '#c7ae7e', 1, 3);
      p.px(12, 10, '#c7ae7e', 1, 4);
    } else if (id === 'bread') {
      p.px(2, 7, '#c98a45', 12, 6);
      p.px(3, 5, '#e6b45f', 10, 3);
      p.px(4, 4, '#e6b45f', 8, 2);
      p.px(2, 8, '#e6b45f', 12, 3);
      p.px(2, 11, '#b97a37', 12, 2);
      p.px(4, 5, '#f0c979', 5, 1);
      p.px(5, 7, '#a86b2f');
      p.px(7, 8, '#a86b2f');
      p.px(9, 7, '#a86b2f');
      p.px(10, 9, '#a86b2f');
      p.px(6, 10, '#a86b2f');
      p.px(3, 12, '#8f5a28', 10, 1);
    } else if (id === 'lantern') {
      p.px(6, 0, '#6f5636', 4, 1);
      p.px(5, 1, '#6f5636', 1, 2);
      p.px(10, 1, '#6f5636', 1, 2);
      p.px(4, 3, '#8a6b3f', 8, 2);
      p.px(5, 2, '#c9a15f', 6, 1);
      p.px(4, 5, '#8a6b3f', 8, 7);
      p.px(5, 5, '#ffd27a', 6, 6);
      p.px(6, 6, '#fff2b0', 3, 3);
      p.px(5, 10, '#ffd27a', 2, 1);
      p.px(9, 10, '#ffd27a', 2, 1);
      p.px(3, 12, '#8a6b3f', 10, 2);
      p.px(5, 14, '#6f5636', 6, 1);
      p.px(4, 5, '#6f5636');
      p.px(11, 5, '#6f5636');
      p.px(7, 8, '#fff7cf', 2, 1);
    } else {
      p.px(4, 4, '#f4e6c8', 8, 8);
    }
    return p.cv;
  }

  const itemCache = new Map();
  function item(id) {
    let img = itemCache.get(id);
    if (!img) {
      img = buildItem(id);
      itemCache.set(id, img);
    }
    return img;
  }

  /* ---------------- glows & collectibles ---------------- */
  const glowCache = new Map();
  function glow(rgb, radius) {
    const key = rgb + '|' + radius;
    let img = glowCache.get(key);
    if (img) return img;
    const size = radius * 2;
    const p = sheet(size, size);
    const g = p.c.createRadialGradient(radius, radius, 1, radius, radius, radius);
    g.addColorStop(0, 'rgba(' + rgb + ',0.55)');
    g.addColorStop(0.45, 'rgba(' + rgb + ',0.16)');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    p.c.fillStyle = g;
    p.c.fillRect(0, 0, size, size);
    img = p.cv;
    glowCache.set(key, img);
    return img;
  }

  const fireflyCache = [];
  function firefly(frame = 0) {
    if (fireflyCache[frame]) return fireflyCache[frame];
    const p = sheet(16, 16);
    const halo = p.c.createRadialGradient(8, 8, 1, 8, 8, 7);
    halo.addColorStop(0, 'rgba(255,241,175,0.55)');
    halo.addColorStop(0.42, 'rgba(255,216,110,0.16)');
    halo.addColorStop(1, 'rgba(255,200,90,0)');
    p.c.fillStyle = halo;
    p.c.fillRect(1, 1, 14, 14);
    const ox = frame ? 1 : 0;
    p.px(6 + ox, 7, '#fff8d4', 3, 2);
    p.px(7 + ox, 6, '#ffe08a', 2, 4);
    p.px(5 + ox, 8, '#f4bd56');
    p.px(9 + ox, 8, '#f4bd56');
    p.px(6 + ox, 6, 'rgba(255,255,255,0.8)');
    p.px(10 - ox, 7, 'rgba(255,236,170,0.35)');
    p.cv.frame = frame;
    fireflyCache[frame] = p.cv;
    return p.cv;
  }

  const memoryCache = [];
  function memory(frame = 0) {
    if (memoryCache[frame]) return memoryCache[frame];
    const p = sheet(16, 16);
    const halo = p.c.createRadialGradient(8, 8, 1, 8, 8, 8);
    halo.addColorStop(0, 'rgba(198,255,235,0.6)');
    halo.addColorStop(0.45, 'rgba(126,220,200,0.18)');
    halo.addColorStop(1, 'rgba(100,200,180,0)');
    p.c.fillStyle = halo;
    p.c.fillRect(0, 0, 16, 16);
    const ox = frame ? 1 : 0;
    // diamond shard with a tiny star glint
    p.px(7 + ox, 3, '#e6fff7', 2, 2);
    p.px(6 + ox, 5, '#bff4e2', 4, 3);
    p.px(5 + ox, 8, '#8fd8c6', 6, 3);
    p.px(6 + ox, 11, '#6fb8a8', 4, 2);
    p.px(7 + ox, 13, '#5a9c90', 2, 1);
    p.px(8 + ox, 7, '#ffffff', 1, 2);
    p.px(6 + ox, 8, 'rgba(255,250,210,0.85)');
    p.px(11 - ox, 6, 'rgba(255,246,190,0.5)');
    p.cv.frame = frame;
    memoryCache[frame] = p.cv;
    return p.cv;
  }

  /* ---------------- prerendered overlays ---------------- */
  let vignette = null;
  function getVignette() {
    if (vignette) return vignette;
    const p = sheet(320, 180);
    const g = p.c.createRadialGradient(160, 92, 60, 160, 92, 190);
    g.addColorStop(0, 'rgba(8,8,18,0)');
    g.addColorStop(0.62, 'rgba(8,8,18,0.08)');
    g.addColorStop(1, 'rgba(8,8,18,0.5)');
    p.c.fillStyle = g;
    p.c.fillRect(0, 0, 320, 180);
    vignette = p.cv;
    return vignette;
  }

  function clearCaches() {
    tileCache.clear();
    propCache.clear();
    itemCache.clear();
    charCache.clear();
  }

  return {
    TILE,
    COLORS: C,
    CHARS,
    tile,
    prop,
    character,
    item,
    glow,
    firefly,
    memory,
    getVignette,
    clearCaches,
    hash
  };
})();
