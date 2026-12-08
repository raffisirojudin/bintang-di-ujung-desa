# Bintang di Ujung Desa

Game piksel 2D top-down bertema *cozy adventure* untuk browser. Tujuh tahun setelah ibunya menghilang di menara tua, seorang kurir pulang ke desa untuk menyalakan kembali bintang yang padam. Bantu tiga warga di Bab 1, kumpulkan kenangan di Bukit Menara pada Bab 2, lalu pulihkan tiga kristal penjaga di Bab 3. Di sela perjalanan, temukan koin, kerjakan misi sampingan, dan tukarkan koin kepada pedagang keliling. Satu sesi selesai dalam ±30–45 menit. Progres tersimpan otomatis di perangkat.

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
| Buka / tutup **Buku Perjalanan** | `Q` atau `B` |
| Tutup buku, toko, atau jeda | `Esc` |
| Nyalakan / matikan musik | `M` |
| Jeda | `Esc` |

Di perangkat sentuh, tombol arah dan tombol **A** muncul otomatis. Ikon buku di HUD juga membuka Buku Perjalanan. Mode lanskap memberi area bermain yang lebih lega. Interaksi dengan kasur di rumah menyimpan progres secara manual, tetapi permainan juga menyimpan otomatis saat misi, item, koin, medali, dan kunang-kunang berubah.

## Alur Cerita (spoiler)

### Bab 1 — Surat yang Menunggu

1. Baca prolog di rumah, lalu ambil **Surat Tugas** di meja.
2. Temui **Pak Budi** di toko roti, lalu cari **Tepung Gandum** di dekat sumur alun-alun.
3. Antar tepung ke Pak Budi untuk mendapat **Roti Hangat**.
4. Berikan roti ke **Bu Sari** di jalur timur desa — jalur hutan terbuka.
5. Cari **Lentera Tua** di sudut timur laut **Hutan Pinggir Desa**.
6. Kembalikan lentera ke **Raka** di gerbang utara. Gerbang pun terbuka.
7. **Opsional:** kumpulkan 6 **Kunang-kunang Penuntun** (1 di rumah, 3 di desa, 2 di hutan) untuk akhir yang lebih terang.

### Bab 2 — Cahaya di Bukit Menara

8. Lewati Gerbang Utara untuk masuk ke **Bukit Menara**.
9. Susuri jalan setapak dan sentuh **3 pecahan kenangan** tentang masa kecil bersama Ibu Laras.
10. Setelah ketiga kenangan menyatu, **cahaya Ibu** muncul di depan menara. Bicaralah padanya.

### Bab 3 — Kristal Penjaga

11. Cahaya Ibu membuka celah batu di utara bukit menuju **Gua Tersembunyi**.
12. Bicara dengan **Penjaga Gua**, lalu ambil **3 Kristal Penjaga** (Biru, Hijau, Merah).
13. Kembali ke puncak dan berikan kristal kepada cahaya Ibu untuk menyalakan menara.
14. Ending berubah sesuai jumlah kunang-kunang yang kau bawa.

### Misi Sampingan, Koin & Toko

Setelah misi utama tiap warga selesai, mereka membuka misi sampingan. Buka **Buku Perjalanan** (`Q`) untuk melihat daftar misi, medali, hati kedekatan, dan statistik perjalanan.

1. **Bunga untuk Toko** — Pak Budi meminta tiga bunga liar dari desa, hutan, dan bukit.
2. **Ramuan Sore** — Bu Sari meminta dua jamur hutan dari tempat lembap.
3. **Peta Lama** — Raka menyembunyikan peta gambar tangan ibumu di halaman menara.

Koin tersebar di rumah, desa, hutan, dan bukit. Setelah **Peta Lama** ditemukan, minimap terbuka di HUD. Temui **Pedagang Keliling** di alun-alun desa untuk menukar koin dengan tiga upgrade permanen: **Sepatu Ringan** (gerak lebih cepat), **Lentera Perak** (cahaya terang di hutan dan gua), dan **Jimat Bintang** (tiga kunang-kunang kecil mengitari pemain). Selesaikan semuanya untuk membuka medali **Sahabat Desa** dan melihat statistik lengkap di layar ending.

## Fitur

- 5 peta: **Rumah Pemain** (12×10), **Desa Utama** (30×25), **Hutan Pinggir Desa** (25×20), **Bukit Menara** (28×26), **Gua Tersembunyi** (18×12).
- **3 bab** dengan banner transisi, tujuan HUD yang berganti, dan penutup cerita.
- **Pecahan kenangan** di Bab 2: tiga objek interaktif yang membuka cahaya Ibu di depan menara.
- **Kristal Penjaga** di Bab 3: tiga kristal berwarna di gua, masing-masing dengan glow dan dialog penemuan.
- NPC baru **Penjaga Gua** dengan dialog yang berubah sesuai jumlah kristal yang sudah dikumpulkan.
- **Koin & toko:** koin tersebar di lima peta; **Pedagang Keliling** menjual tiga upgrade permanen (kecepatan, lentera perak, jimat bintang).
- **Tiga misi sampingan** dengan dialog, progres, hadiah koin, dan hati kedekatan untuk Pak Budi, Bu Sari, dan Raka.
- **Buku Perjalanan** (`Q`) berisi alur utama, misi sampingan, sembilan medali, hati kedekatan, serta statistik koin/waktu/peta.
- **Sembilan medali pencapaian** dengan notifikasi dan suara fanfare saat terbuka.
- **Minimap** yang terbuka setelah menemukan Peta Lama, menampilkan tile, NPC, item, exit, dan posisi pemain.
- **Hati kedekatan** (maksimal tiga per NPC) yang bertambah lewat dialog, misi, dan pembelian.
- Gerak + collision terhadap dinding, air, pohon, properti, dan NPC.
- Kotak dialog dengan nama pembicara, efek teks berjalan, penanda misi di atas NPC, dan dialog yang berubah mengikuti progres.
- **Seluruh teks cerita dipisahkan** ke `js/story.js`; logika game hanya memanggil fungsi cerita berdasarkan flag progres.
- Tas 3 slot dengan ikon item yang digambar prosedural.
- **6 kunang-kunang penuntun** sebagai koleksi eksplorasi; jumlahnya tampil di HUD dan memengaruhi teks serta suasana ending.
- **Siklus senja** ringan: warna dunia menghangat seiring misi dan kunang-kunang yang dikumpulkan.
- **Lentera tua** memberi cahaya hangat di hutan; **Lentera Perak** dari pedagang memperluas cahaya itu hingga ke gua.
- **Save/load otomatis** ke `localStorage`: posisi pemain, peta, inventaris, misi, kenangan, kunang-kunang, item yang sudah diambil, posisi NPC, koin, hati kedekatan, upgrade toko, medali, dan peta yang sudah dikunjungi. Tersedia tombol **Lanjutkan**, **Simpan Sekarang**, dan kembali ke judul.
- Transisi peta dengan fade dan suara pintu.
- Layar judul animasi (langit malam, bintang jatuh, siluet desa) dengan ringkasan progres tersimpan.
- Layar ending berupa pemandangan bukit saat senja + kredit, dengan variasi bonus bila semua kunang-kunang terkumpul.
- BGM pentatonik lembut yang di-sintesis dengan WebAudio, plus SFX dialog, ambil item, kunang-kunang, simpan, sukses, pintu, dan gerbang.
- Semua pixel art (tile, karakter, properti, ikon) digambar runtime di canvas — tanpa file gambar eksternal.
- Optimasi render: layer peta statis di-cache, sprite tile/properti/karakter di-cache, urutan properti dihitung sekali, dan glow memakai sprite radial yang sudah dipra-render.

## Simpan Progres

- Progres disimpan otomatis setelah mengambil item, menyelesaikan misi, menangkap kunang-kunang, membeli upgrade, membuka medali, berpindah peta, dan saat halaman ditutup.
- Dari layar jeda (`Esc`) tersedia **Simpan Sekarang**, **Simpan & kembali ke judul**, dan **Mulai ulang dari rumah**.
- Di layar judul, tombol **Lanjutkan Perjalanan** memuat save terakhir. Bila petualangan sudah tamat, tombol berubah menjadi **Lihat Kenangan**.
- **Mulai Baru** akan menimpa save lama setelah konfirmasi.
- Menyentuh kasur di rumah juga menyimpan progres (save point diegetik).
- Save bersifat lokal per browser/perangkat, tidak disinkronkan ke server.

## Struktur Proyek

```
index.html          Markup canvas, HUD, dialog, buku, toko, layar judul/ending/pause
style.css           Tampilan UI, font pixel, layout responsif, kontrol sentuh
assets/fonts/       Font lokal (Pixelify Sans, Press Start 2P)
js/audio.js         Mesin audio WebAudio (BGM + SFX)
js/gfx.js           Generator pixel art prosedural (tile, karakter, item, properti, glow)
js/world.js         Definisi 5 peta, collision set, NPC, koin, item misi, kenangan, kristal, kunang-kunang, exit
js/story.js         Data cerita & dialog terpisah (prolog, NPC, misi sampingan, medali, ending)
js/save.js          Save/load localStorage (versi, sanitasi, ringkasan progres)
js/game.js          State game, input, movement, dialog, misi, buku perjalanan, toko, medali, minimap
js/render.js        Render dunia, layar judul, ending, dan halaman self-test
js/debug.js         Debug view + self-test otomatis 118 pemeriksaan, memanggil boot()
```

## Debug & Pengujian

| URL | Fungsi |
| --- | --- |
| `?debug=title` | Tampilkan layar judul |
| `?debug=home` | Mulai di rumah |
| `?debug=village` | Mulai di desa |
| `?debug=forest` | Mulai di hutan |
| `?debug=hill` | Mulai di Bukit Menara (Bab 2); tambahkan `&m=1..3` untuk jumlah kenangan |
| `?debug=cave` | Mulai di Gua Tersembunyi (Bab 3); tambahkan `&cr=1..3` untuk jumlah kristal |
| `?debug=dialog` | Desa + dialog Pak Budi terbuka |
| `?debug=book` | Buku Perjalanan dengan contoh progres |
| `?debug=shop&coins=20` | Toko pedagang dengan 20 koin |
| `?debug=ending` | Layar ending (tambahkan `&ff=6` untuk semua kunang-kunang) |
| `?debug=pause` | Layar jeda |
| `?test=1` | Jalankan 118 pemeriksaan logika (misi Bab 1, collision, transisi, Bab 2, Bab 3, kristal, koin, misi sampingan, toko, medali, minimap, save, ending) |
| `&fps=1` | Tampilkan penghitung FPS di pojok kanan atas |

Parameter tambahan untuk debug peta: `&x=14&y=12` (posisi tile), `&dir=up|down|left|right`, `&side=1` (buka item misi sampingan), dan `&upg=1` (miliki semua upgrade toko).

Contoh:

```
http://localhost:8000/index.html?debug=village&x=26&y=13
http://localhost:8000/index.html?debug=village&fps=1
http://localhost:8000/index.html?debug=hill&m=2&x=21&y=14
http://localhost:8000/index.html?debug=hill&side=1&x=11&y=6
http://localhost:8000/index.html?debug=cave&cr=1&upg=1
http://localhost:8000/index.html?debug=book
http://localhost:8000/index.html?debug=shop&coins=20
http://localhost:8000/index.html?test=1
```

## Catatan Teknis

- Tidak ada sistem combat atau cuaca. Fokus tambahan ada pada eksplorasi, koin, misi sampingan, toko upgrade, medali, dan buku perjalanan. Siklus senja hanya memengaruhi warna dan suasana.
- Save memakai `localStorage` dengan versi data; save lama tetap dapat dimuat dan flag baru (Bab 2/kenangan/Bab 3/kristal/koin/misi sampingan/upgrade/medali) diisi nilai bawaan. Save yang rusak/tidak cocok diabaikan tanpa menghentikan game. Mode debug dan self-test tidak pernah menulis save.
- Tanpa framework, bundler, maupun CDN.
- Font **Pixelify Sans** dan **Press Start 2P** disertakan dalam format WOFF2 (SIL Open Font License).
- Skrip dimuat berurutan sebagai classic script agar tetap berjalan dari `file://`.

## Kredit

- **Cerita, desain, pixel art, dan musik sintetis:** Bintang di Ujung Desa
- **Font:** Pixelify Sans & Press Start 2P (SIL OFL)
- Terima kasih sudah bermain sampai senja.
