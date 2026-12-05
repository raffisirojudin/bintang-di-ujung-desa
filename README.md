# Bintang di Ujung Desa

Game piksel 2D top-down bertema *cozy adventure* untuk browser. Kamu adalah asisten kurir baru yang harus membantu tiga warga desa sebelum matahari terbenam. Satu sesi selesai dalam ±10–15 menit.

- **Genre:** 2D top-down cozy / adventure pixel RPG
- **Platform:** Browser modern (HTML5 Canvas)
- **Resolusi internal:** 320 × 180 piksel, tile 16 × 16
- **Tanpa build step:** cukup buka `index.html`

## Cara Menjalankan

### Langsung dari file

Buka `index.html` di browser (double-click). Seluruh aset, font, dan audio sudah lokal, jadi game berjalan tanpa koneksi internet.

### Lewat server lokal (disarankan)

```bash
cd /home/rafisiro/project
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

> Musik baru berbunyi setelah kamu menekan tombol **MULAI PETUALANGAN** (kebijakan autoplay browser).

## Kontrol

| Aksi | Tombol |
| --- | --- |
| Jalan 4 arah | `WASD` atau `↑ ↓ ← →` |
| Bicara / ambil item / lanjut dialog | `Space`, `Enter`, `Z`, atau `E` |
| Nyalakan / matikan musik | `M` |
| Jeda | `Esc` |

Di perangkat sentuh, tombol arah dan tombol **A** muncul otomatis. Mode lanskap memberi area bermain yang lebih lega.

## Alur Misi (spoiler)

1. Ambil **Surat Tugas** di meja rumah.
2. Temui **Pak Budi** di toko roti, lalu cari **Tepung Gandum** di dekat sumur alun-alun.
3. Antar tepung ke Pak Budi untuk mendapat **Roti Hangat**.
4. Berikan roti ke **Bu Sari** di jalur timur desa — jalur hutan terbuka.
5. Cari **Lentera Tua** di sudut timur laut **Hutan Pinggir Desa**.
6. Kembalikan lentera ke **Raka** di gerbang utara.
7. Lewati gerbang yang terbuka untuk melihat senja dan kredit.

## Fitur

- 3 peta: **Rumah Pemain** (12×10), **Desa Utama** (30×25), **Hutan Pinggir Desa** (25×20).
- Gerak + collision terhadap dinding, air, pohon, properti, dan NPC.
- Kotak dialog dengan nama pembicara, efek teks berjalan, dan penanda misi di atas NPC.
- Tas 3 slot dengan ikon item yang digambar prosedural.
- Transisi peta dengan fade dan suara pintu.
- Layar judul animasi (langit malam, bintang jatuh, siluet desa).
- Layar ending berupa pemandangan bukit saat senja + kredit, lalu bisa **Main Lagi**.
- BGM pentatonik lembut yang di-sintesis dengan WebAudio, plus SFX dialog, ambil item, sukses, pintu, dan gerbang.
- Semua pixel art (tile, karakter, properti, ikon) digambar runtime di canvas — tanpa file gambar eksternal.

## Struktur Proyek

```
index.html          Markup canvas, HUD, dialog, layar judul/ending/pause
style.css           Tampilan UI, font pixel, layout responsif, kontrol sentuh
assets/fonts/       Font lokal (Pixelify Sans, Press Start 2P)
js/audio.js         Mesin audio WebAudio (BGM + SFX)
js/gfx.js           Generator pixel art prosedural (tile, karakter, item, properti)
js/world.js         Definisi 3 peta, collision set, NPC, item, exit
js/game.js          State game, input, movement, dialog, misi, transisi, HUD
js/render.js        Render dunia, layar judul, ending, dan halaman self-test
js/debug.js         Debug view + self-test otomatis, memanggil boot()
```

## Debug & Pengujian

| URL | Fungsi |
| --- | --- |
| `?debug=title` | Tampilkan layar judul |
| `?debug=home` | Mulai di rumah |
| `?debug=village` | Mulai di desa |
| `?debug=forest` | Mulai di hutan |
| `?debug=dialog` | Desa + dialog Pak Budi terbuka |
| `?debug=ending` | Layar ending |
| `?debug=pause` | Layar jeda |
| `?test=1` | Jalankan 21 pemeriksaan logika (misi, collision, transisi, ending) |

Parameter tambahan untuk debug peta: `&x=14&y=12` (posisi tile) dan `&dir=up|down|left|right`.

Contoh:

```
http://localhost:8000/index.html?debug=village&x=26&y=13
http://localhost:8000/index.html?test=1
```

## Catatan Teknis

- Tidak ada sistem combat, siklus siang-malam, cuaca, atau save/load.
- Tidak memakai framework, bundler, maupun CDN.
- Font **Pixelify Sans** dan **Press Start 2P** disertakan dalam format WOFF2 (SIL Open Font License).
- Skrip dimuat berurutan sebagai classic script agar tetap berjalan dari `file://`.

## Kredit

- **Cerita, desain, pixel art, dan musik sintetis:** Bintang di Ujung Desa
- **Font:** Pixelify Sans & Press Start 2P (SIL OFL)
- Terima kasih sudah bermain sampai senja.
