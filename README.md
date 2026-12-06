# Bintang di Ujung Desa

Game piksel 2D top-down bertema *cozy adventure* untuk browser. Kamu adalah asisten kurir baru yang harus membantu tiga warga desa sebelum matahari terbenam — sekaligus memulangkan kunang-kunang penuntun ke menara tua. Satu sesi selesai dalam ±10–15 menit. Progres tersimpan otomatis di perangkat.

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
| Bicara / ambil item / tangkap kunang-kunang / lanjut dialog | `Space`, `Enter`, `Z`, atau `E` |
| Nyalakan / matikan musik | `M` |
| Jeda | `Esc` |

Di perangkat sentuh, tombol arah dan tombol **A** muncul otomatis. Mode lanskap memberi area bermain yang lebih lega. Interaksi dengan kasur di rumah menyimpan progres secara manual, tetapi permainan juga menyimpan otomatis saat misi, item, dan kunang-kunang berubah.

## Alur Misi (spoiler)

1. Ambil **Surat Tugas** di meja rumah.
2. Temui **Pak Budi** di toko roti, lalu cari **Tepung Gandum** di dekat sumur alun-alun.
3. Antar tepung ke Pak Budi untuk mendapat **Roti Hangat**.
4. Berikan roti ke **Bu Sari** di jalur timur desa — jalur hutan terbuka.
5. Cari **Lentera Tua** di sudut timur laut **Hutan Pinggir Desa**.
6. Kembalikan lentera ke **Raka** di gerbang utara.
7. **Opsional:** kumpulkan 6 **Kunang-kunang Penuntun** (1 di rumah, 3 di desa, 2 di hutan) untuk membuka akhir yang lebih terang.
8. Lewati gerbang yang terbuka untuk melihat senja dan kredit.

## Fitur

- 3 peta: **Rumah Pemain** (12×10), **Desa Utama** (30×25), **Hutan Pinggir Desa** (25×20).
- Gerak + collision terhadap dinding, air, pohon, properti, dan NPC.
- Kotak dialog dengan nama pembicara, efek teks berjalan, penanda misi di atas NPC, dan dialog yang berubah mengikuti progres.
- Tas 3 slot dengan ikon item yang digambar prosedural.
- **6 kunang-kunang penuntun** sebagai koleksi eksplorasi; jumlahnya tampil di HUD dan memengaruhi teks serta suasana ending.
- **Siklus senja** ringan: warna dunia menghangat seiring misi dan kunang-kunang yang dikumpulkan.
- **Lentera tua** memberi cahaya hangat di hutan setelah ditemukan.
- **Save/load otomatis** ke `localStorage`: posisi pemain, peta, inventaris, misi, kunang-kunang, item yang sudah diambil, dan posisi NPC. Tersedia tombol **Lanjutkan**, **Simpan Sekarang**, dan kembali ke judul.
- Transisi peta dengan fade dan suara pintu.
- Layar judul animasi (langit malam, bintang jatuh, siluet desa) dengan ringkasan progres tersimpan.
- Layar ending berupa pemandangan bukit saat senja + kredit, dengan variasi bonus bila semua kunang-kunang terkumpul.
- BGM pentatonik lembut yang di-sintesis dengan WebAudio, plus SFX dialog, ambil item, kunang-kunang, simpan, sukses, pintu, dan gerbang.
- Semua pixel art (tile, karakter, properti, ikon) digambar runtime di canvas — tanpa file gambar eksternal.
- Optimasi render: layer peta statis di-cache, sprite tile/properti/karakter di-cache, urutan properti dihitung sekali, dan glow memakai sprite radial yang sudah dipra-render.

## Simpan Progres

- Progres disimpan otomatis setelah mengambil item, menyelesaikan misi, menangkap kunang-kunang, berpindah peta, dan saat halaman ditutup.
- Dari layar jeda (`Esc`) tersedia **Simpan Sekarang**, **Simpan & kembali ke judul**, dan **Mulai ulang dari rumah**.
- Di layar judul, tombol **Lanjutkan Perjalanan** memuat save terakhir. Bila petualangan sudah tamat, tombol berubah menjadi **Lihat Kenangan**.
- **Mulai Baru** akan menimpa save lama setelah konfirmasi.
- Menyentuh kasur di rumah juga menyimpan progres (save point diegetik).
- Save bersifat lokal per browser/perangkat, tidak disinkronkan ke server.

## Struktur Proyek

```
index.html          Markup canvas, HUD, dialog, layar judul/ending/pause
style.css           Tampilan UI, font pixel, layout responsif, kontrol sentuh
assets/fonts/       Font lokal (Pixelify Sans, Press Start 2P)
js/audio.js         Mesin audio WebAudio (BGM + SFX)
js/gfx.js           Generator pixel art prosedural (tile, karakter, item, properti, glow)
js/world.js         Definisi 3 peta, collision set, NPC, item, kunang-kunang, exit
js/save.js          Save/load localStorage (versi, sanitasi, ringkasan progres)
js/game.js          State game, input, movement, dialog, misi, transisi, HUD, save trigger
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
| `?debug=ending` | Layar ending (tambahkan `&ff=6` untuk semua kunang-kunang) |
| `?debug=pause` | Layar jeda |
| `?test=1` | Jalankan 29 pemeriksaan logika (misi, collision, transisi, save, ending) |
| `&fps=1` | Tampilkan penghitung FPS di pojok kanan atas |

Parameter tambahan untuk debug peta: `&x=14&y=12` (posisi tile) dan `&dir=up|down|left|right`.

Contoh:

```
http://localhost:8000/index.html?debug=village&x=26&y=13
http://localhost:8000/index.html?debug=village&fps=1
http://localhost:8000/index.html?test=1
```

## Catatan Teknis

- Tidak ada sistem combat, cuaca, atau kebutuhan statistik. Siklus senja hanya memengaruhi warna dan suasana.
- Save memakai `localStorage` dengan versi data; save yang rusak/tidak cocok diabaikan tanpa menghentikan game. Mode debug dan self-test tidak pernah menulis save.
- Tanpa framework, bundler, maupun CDN.
- Font **Pixelify Sans** dan **Press Start 2P** disertakan dalam format WOFF2 (SIL Open Font License).
- Skrip dimuat berurutan sebagai classic script agar tetap berjalan dari `file://`.

## Kredit

- **Cerita, desain, pixel art, dan musik sintetis:** Bintang di Ujung Desa
- **Font:** Pixelify Sans & Press Start 2P (SIL OFL)
- Terima kasih sudah bermain sampai senja.
