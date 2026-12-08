/* ============================================================
   Story — all narrative text lives here, separate from game logic.
   Functions receive a small state object:
     { flags, has(id), fireflies, fireflyTotal }
   so dialogue can react to progress without touching the DOM.
   ============================================================ */
'use strict';

const Story = (() => {
  const items = {
    letter: { name: 'Surat Tugas' },
    flour: { name: 'Tepung Gandum' },
    bread: { name: 'Roti Hangat' },
    lantern: { name: 'Lentera Tua' },
    crystal1: { name: 'Kristal Biru' },
    crystal2: { name: 'Kristal Hijau' },
    crystal3: { name: 'Kristal Merah' },
    coin: { name: 'Koin' },
    flower: { name: 'Bunga Liar' },
    mushroom: { name: 'Jamur Hutan' },
    oldmap: { name: 'Peta Lama' },
    boot: { name: 'Sepatu Ringan' },
    silverlantern: { name: 'Lentera Perak' },
    charm: { name: 'Jimat Bintang' }
  };

  const nameStyles = {
    'Pak Budi': { bg: 'linear-gradient(180deg,#f0cc84,#d3a252)', fg: '#2a1b10' },
    'Bu Sari': { bg: 'linear-gradient(180deg,#c2e39c,#84b06b)', fg: '#1e2a16' },
    'Raka': { bg: 'linear-gradient(180deg,#aec8ec,#7591ba)', fg: '#14202e' },
    'Narasi': { bg: 'linear-gradient(180deg,#dbc9f2,#a98fd0)', fg: '#211428' },
    'Ibu': { bg: 'linear-gradient(180deg,#ffe7a0,#d8a94e)', fg: '#2a1d08' },
    'Kenangan': { bg: 'linear-gradient(180deg,#bfeee0,#7fc9b8)', fg: '#10251f' },
    'Surat Tugas': { bg: 'linear-gradient(180deg,#f4e6c8,#d8c39b)', fg: '#2a2118' },
    'Buku Catatan': { bg: 'linear-gradient(180deg,#d9c6e8,#ad94c4)', fg: '#241a2e' },
    'Tas': { bg: 'linear-gradient(180deg,#e8dcc4,#c8b58f)', fg: '#2a2118' },
    'Sumur Desa': { bg: 'linear-gradient(180deg,#b9c6d0,#8e9ca8)', fg: '#151c22' },
    'Papan Toko': { bg: 'linear-gradient(180deg,#d3b184,#a98554)', fg: '#241a10' },
    'Papan Jembatan': { bg: 'linear-gradient(180deg,#d3b184,#a98554)', fg: '#241a10' },
    'Papan Hutan': { bg: 'linear-gradient(180deg,#c9d8a6,#93ad74)', fg: '#1c2416' },
    'Papan Bukit': { bg: 'linear-gradient(180deg,#c9d8e8,#8fa6b8)', fg: '#171f28' },
    'Kasur': { bg: 'linear-gradient(180deg,#d9c6e8,#ad94c4)', fg: '#241a2e' },
    'Kunang-kunang': { bg: 'linear-gradient(180deg,#ffe7a0,#d8a94e)', fg: '#2a1d08' },
    'Penjaga Gua': { bg: 'linear-gradient(180deg,#a6c4b0,#6f9480)', fg: '#121e18' },
    'Kristal': { bg: 'linear-gradient(180deg,#bfe3ff,#7aaed6)', fg: '#101f2a' },
    'Pedagang Keliling': { bg: 'linear-gradient(180deg,#e8c98a,#bd8f52)', fg: '#241708' },
    'Peta Lama': { bg: 'linear-gradient(180deg,#e4d3ac,#bda26f)', fg: '#241a0e' },
    'Bunga Liar': { bg: 'linear-gradient(180deg,#f3c6dd,#cf87a9)', fg: '#2b1320' },
    'Jamur': { bg: 'linear-gradient(180deg,#e0c9a4,#b99768)', fg: '#271c10' },
    'Buku Perjalanan': { bg: 'linear-gradient(180deg,#d9c6e8,#ad94c4)', fg: '#241a2e' }
  };

  /* ---------------- Chapter 1 ---------------- */
  const prologue = [
    'Tujuh tahun lalu, pada malam Festival Bintang, ibumu menaiki menara tua di ujung desa. Ia berjanji kembali sebelum fajar.',
    'Yang kembali hanya lentera retak, ditemukan di tepi hutan. Sejak malam itu, bintang di menara tidak pernah menyala lagi.',
    'Kau pergi dari desa, menjadi kurir, dan belajar tidak menatap langit terlalu lama. Rumah ini terlalu sunyi untuk ditinggali.',
    'Pagi ini sebuah surat sampai. Bukan dari kepala desa — dari tiga orang yang dulu menyebutmu "anak Laras".',
    'Di dalamnya hanya satu kalimat: "Menara kembali gelap. Kami menunggumu pulang."',
    'Kau membuka pintu rumah tua itu. Di meja ada debu, buku catatan ibu, dan tugas yang belum pernah selesai.'
  ];

  const letter = [
    '「Untuk anak Laras — penjaga menara berikutnya.」',
    'Tiga warga menyimpan satu bagian jalan pulang: Pak Budi di toko roti, Bu Sari di jalur timur, Raka di gerbang utara.',
    'Bantu mereka sebelum matahari terbenam. Kunang-kunang penuntun akan mengingat jalan yang tidak kau ingat.',
    'Di halaman terakhir ada tulisan tangan ibu: "Kalau kau membaca ini, jangan menyalakan menara untuk memanggilku. Nyalakan untuk mereka yang masih berjalan pulang."'
  ];

  const journal = [
    'Buku catatan Ibu Laras. Halaman-halamannya berbau kayu dan hujan.',
    '"Menara bukan untuk melihat bintang. Menara adalah bintang yang menjaga desa tetap tahu arah pulang."',
    '"Kalau suatu hari aku tidak kembali, jangan biarkan api itu dingin. Api kecil yang dijaga akan tumbuh menjadi fajar."',
    'Di halaman terakhir ada gambar menara dengan enam titik cahaya di sekelilingnya — dan satu nama yang belum selesai ditulis.'
  ];

  const bed = (saved) => [
    'Kamu merapikan selimut dan mengecek tas sejenak. Napas menjadi tenang.',
    saved
      ? 'Perjalanan tersimpan. Saatnya kembali mengejar senja.'
      : 'Perjalanan akan tersimpan otomatis saat kamu menyelesaikan misi.'
  ];

  function well(s) {
    if (s.flags.budiStarted && !s.has('flour') && !s.flags.budiDone) {
      return [
        'Sumur tua dengan air sebening kaca. Di balik batunya, ada karung kecil terikat tali merah.',
        'Tepung Gandum! Pak Budi pasti senang. Di dasar sumur, koin-koin kecil berkilau seperti bintang.'
      ];
    }
    if (s.fireflies < s.fireflyTotal) {
      return [
        'Sumur tua dengan air sebening kaca. Koin-koin kecil berkilau di dasarnya.',
        'Seekor kunang-kunang hinggap di tepi batu, lalu terbang ke arah alun-alun.'
      ];
    }
    return [
      'Sumur tua dengan air sebening kaca.',
      'Koin-koin kecil berkilau di dasarnya. Entah siapa yang melempar, dan permintaan apa yang mereka titipkan.'
    ];
  }

  const signBakery = [
    '「TOKO ROTI PAK BUDI」',
    'Roti hangat · roti bintang · pesanan desa',
    'Tulisan kecil di bawahnya: "Selama adonan masih hangat, harapan belum dingin."'
  ];

  const signBridge = [
    '「← ALUN-ALUN · HUTAN →」',
    'Di bawahnya: "Hati-hati, jembatan licin setelah hujan. Jangan lupa menoleh ke langit."'
  ];

  const signForest = [
    '「HUTAN PINGGIR DESA」',
    'Jangan memetik bunga yang bersinar di malam hari. Biarkan kunang-kunang memilih rumahnya sendiri.',
    'Di sudut papan, seseorang menggambar menara kecil dengan bintang di puncaknya.'
  ];

  const signHill = [
    '「BUKIT MENARA — JALAN PULANG」',
    'Tulisan di bawahnya sudah lapuk: "Naiklah perlahan. Yang menunggu di atas tidak pernah buru-buru."',
    'Kau mengenali goresan huruf itu. Ibu yang menulisnya.'
  ];

  const pickup = {
    flour: [
      'Tepung Gandum. Karungnya masih tersegel rapi, berbau gandum hangat.',
      'Pak Budi menyebut adonan roti bintangnya butuh tepung ini sebelum senja.'
    ],
    lantern: [
      'Lentera Tua. Kacanya retak halus, tetapi nyalanya masih hangat seperti ingatan.',
      'Di gagangnya ada ukiran kecil: nama ibumu. Kunang-kunang berkerumun, seolah mengenali lentera ini.'
    ]
  };

  function fireflyWhisper(s) {
    if (s.fireflies >= s.fireflyTotal) {
      return 'Kunang-kunang di tasmu bernyanyi pelan. Mereka sudah tidak sabar melihat menara.';
    }
    if (s.fireflies > 0) {
      return 'Kunang-kunang di tasmu berkedip. Katanya masih ada cahaya yang menunggu di jalan.';
    }
    return 'Kunang-kunang penuntun suka tempat hangat. Coba cari di sekitar sumur, jembatan, dan hutan.';
  }

  function budi(s) {
    if (!s.flags.letterTaken) {
      return [
        'Kau... anak Laras, ya? Kau pulang. Aku hampir tidak mengenalimu.',
        'Toko belum buka. Tapi adonan roti bintangku sudah menunggu sejak pagi — sama seperti aku menunggu kabar dari menara.',
        'Baca dulu Surat Tugas di meja rumahmu. Setelah itu, kita bicara soal tepung dan hal-hal yang belum selesai.'
      ];
    }
    if (s.flags.budiDone) {
      return [
        'Roti bintang sudah di rak. Wanginya membuat alun-alun terasa seperti dulu.',
        fireflyWhisper(s),
        'Ibumu selalu membeli roti ini sebelum naik ke menara. Katanya, penjaga tidak boleh berangkat dengan perut kosong.'
      ];
    }
    if (s.has('flour')) {
      return [
        'Tepungku! Kau menemukannya. Terima kasih, kurir muda.',
        'Tunggu... kau masih memakai cara ibumu membawa karung: di bahu kiri, tali terlipat dua. Kau memang anak Laras.',
        'Ini Roti Hangat untuk Bu Sari. Dia berjaga di jalur timur, menahan lapar sejak siang.',
        'Sampaikan salamku. Dan kalau melihat kunang-kunang, jangan diusir — mereka penuntun yang baik.'
      ];
    }
    if (s.flags.budiStarted) {
      return [
        'Tepungnya ada di dekat sumur alun-alun. Karung kecil, terikat tali merah.',
        'Adonan sudah mengembang. Kalau telat, rotinya jadi batu, haha.'
      ];
    }
    return [
      'Selamat datang kembali, anak Laras. Aku Pak Budi. Adonan roti bintangku berhenti karena tepung habis.',
      'Semalam karung tepungku kutaruh di dekat sumur alun-alun. Entah kenapa pagi ini hilang.',
      'Tolong ambilkan. Nanti kuberi Roti Hangat untuk Bu Sari yang berjaga di jalur timur.'
    ];
  }

  function sari(s) {
    if (s.flags.sariDone) {
      return [
        'Jalur hutan terbuka. Lentera tua itu ada di sudut timur laut, dekat tempat kunang-kunang berkumpul.',
        fireflyWhisper(s),
        'Hutan ini ingat setiap orang yang berjalan pelan. Ibumu dulu juga begitu — tidak pernah terburu-buru, tidak pernah lupa menoleh.'
      ];
    }
    if (s.has('bread')) {
      return [
        'Aroma roti hangat! Kau benar-benar membawanya.',
        'Ah... hangat. Aku sudah setengah hari menahan lapar di bawah pohon.',
        'Jalur hutan kubuka. Raka bilang lentera tua itu hilang di sana. Bawa pulang, ya.',
        'Kunang-kunang di sekitar lentera akan menuntunmu. Mereka selalu tahu jalan pulang, bahkan ketika manusia lupa.'
      ];
    }
    if (s.flags.budiDone) {
      return [
        'Perutku masih bernyanyi. Kalau kau bertemu Pak Budi, titip pesan: aku menunggu roti hangatnya.',
        fireflyWhisper(s)
      ];
    }
    return [
      'Halo, kurir yang pulang. Maaf, aku sedang lapar dan jalur hutan kujaga ketat.',
      'Pak Budi punya roti hangat paling enak di desa. Kalau kau bisa membawanya, jalur ini akan terbuka.',
      'Kunang-kunang di sekitarmu terdengar tenang. Itu pertanda baik — atau mungkin mereka mengenalimu.'
    ];
  }

  function raka(s) {
    if (s.flags.rakaDone) {
      return [
        'Gerbang terbuka. Bukit Menara ada di baliknya.',
        s.fireflies >= s.fireflyTotal
          ? 'Bawa kunang-kunangmu ke puncak. Ibumu dulu bilang, bintang pertama bukan bintang — ia cahaya yang pulang.'
          : 'Kumpulkan kunang-kunang bila kau punya waktu. Menara tua itu kesepian tanpa mereka.',
        'Naiklah perlahan. Jalan itu mengingat kakimu.'
      ];
    }
    if (s.has('lantern')) {
      const lines = [
        'Lentera itu... lentera Ibu Laras. Aku menemukannya di hutan pada malam ia tidak kembali.',
        'Aku tidak pernah berani menyalakannya. Setiap kali kucoba, nyalanya berkedip seperti menunggumu.',
        'Kunang-kunang di sekitarmu ikut berkedip. Mereka mengingat menara ini.'
      ];
      if (s.fireflies >= s.fireflyTotal) {
        lines.push('Kunang-kunang di tasmu sudah cukup untuk menyalakan langit.');
      }
      lines.push('Kubuka Gerbang Utara. Naiklah, dan bawa cahaya itu pulang.');
      return lines;
    }
    if (s.flags.sariDone) {
      return [
        'Lentera Ibu Laras hilang di hutan pinggir desa. Bu Sari sudah membuka jalurnya.',
        'Cari di sudut timur laut. Kalau kunang-kunang mengerumuni sesuatu, biasanya itu tempat yang hangat.'
      ];
    }
    return [
      'Aku Raka, penjaga gerbang utara. Dulu aku belajar menyalakan menara dari ibumu, Laras.',
      'Lentera tuanya hilang di hutan, dan tanpa lentera itu menara tidak bisa kunyalakan.',
      'Bu Sari menutup jalur hutan karena sedang berjaga. Bicaralah padanya dulu.',
      'Kunang-kunang penuntun masih berkeliaran. Mereka tahu jalan pulang ke menara.'
    ];
  }

  /* ---------------- Chapter 2 ---------------- */
  const chapter2Intro = [
    'Di balik gerbang, angin berbau hujan dan bunga liar. Bukit Menara menjulang seperti punggung raksasa yang tertidur.',
    'Kau belum pernah naik ke sini sejak malam itu. Jalan setapaknya masih ada — sempit, tetapi tidak pernah hilang.',
    'Di sepanjang jalan, cahaya kecil berkedip. Bukan kunang-kunang biasa. Mereka menunggu untuk kau sentuh.',
    'Kumpulkan tiga pecahan kenangan, lalu naik ke menara.'
  ];

  const memories = {
    'memory-beginning': [
      'Puing rumah penjaga. Dinding batu ini dulu menjadi tempatmu belajar membaca langit bersama ibu.',
      '"Lihat itu, Bintang Utara. Kalau kau tersesat, cari yang tidak pernah berpindah," kata ibu.',
      'Kau kecil menjawab: "Kalau aku tersesat, aku cari Ibu."',
      'Kenangan itu hangat, lalu menghilang ke dalam dadamu.'
    ],
    'memory-festival': [
      'Deretan lentera tua bergoyang tanpa angin. Ini taman yang kau tanami bersama ibu setiap Festival Bintang.',
      '"Satu lentera untuk setiap orang yang kau harap pulang," katanya.',
      'Malam itu kau menyalakan lentera ketujuh, untuk ayahmu yang tidak pernah kembali. Ibu tidak menertawakanmu. Ia hanya memelukmu lebih lama.'
    ],
    'memory-storm': [
      'Tangga batu menuju puncak. Di salah satu anak tangga, ukiran namamu masih terbaca samar.',
      'Kau ingat malam itu: hujan, kilat, dan ibu yang mencium keningmu sebelum naik. "Tidurlah. Pagi akan datang."',
      'Pagi datang tanpa dirinya. Sejak itu kau membenci janji yang tidak bisa ditepati.',
      'Pecahan kenangan terakhir menyatu. Di atas bukit, menara itu menunggu.'
    ]
  };

  const towerIntro = [
    'Di depan pintu menara, cahaya berkumpul menjadi sosok yang kau kenal. Ibu. Atau sesuatu yang memakai suaranya.',
    'Ia tidak terlihat seperti hantu. Ia terlihat seperti pagi — hangat, tenang, dan terlalu cepat pergi.'
  ];

  const towerWords = [
    'Kau tumbuh tinggi, anakku.',
    'Aku tidak pernah pergi jauh. Malam itu badai memadamkan tubuhku, tetapi menara menyimpan cukup cahaya untuk menunggumu.',
    'Menara hanya menyala untuk nama yang memilih menjaga.',
    'Jangan nyalakan untuk memanggilku. Nyalakan untuk mereka yang masih berjalan pulang.'
  ];

  const towerFarewell = [
    'Kau menatap lentera retak di tanganmu. Untuk pertama kalinya setelah tujuh tahun, langit tidak terasa seperti kehilangan.',
    'Kau mengangguk. Ibu tersenyum, lalu memudar seperti embun yang mengingat matahari.',
    'Di kejauhan, jendela-jendela desa mulai menyala satu per satu.'
  ];

  /* ---------------- Chapter 3 ---------------- */
  const towerCave = [
    'Ibu menunjuk ke celah batu di balik menara. "Tiga kristal penjaga masih tertidur di gua bawah bukit."',
    '"Mereka menyimpan cahaya yang kupinjam pada malam badai. Bawa ketiganya kembali, dan menara akan menyala penuh."',
    'Saat kau berbalik, suara ibu terdengar lagi: "Aku menunggumu di puncak, anakku."'
  ];

  const chapter3Intro = [
    'Celah batu di balik menara membuka jalan turun ke gua tua. Udara berbau tanah dan batu basah.',
    'Di dinding gua, tiga ukiran bintang berkedip samar — masing-masing menunjuk ke satu kristal penjaga.',
    'Penjaga Gua membuka mata. "Aku sudah lama menunggu penjaga menara berikutnya."'
  ];

  const cavePickup = {
    crystal1: [
      'Kristal Biru berdenyut seperti jantung kecil. Di permukaannya, kau melihat pantulan langit malam.',
      'Satu dari tiga cahaya yang dipinjam ibumu dari menara.'
    ],
    crystal2: [
      'Kristal Hijau terasa hangat di telapak tanganmu. Rumput di sekitarnya tumbuh lebih tinggi.',
      'Dua dari tiga cahaya telah kembali.'
    ],
    crystal3: [
      'Kristal Merah menyala terang, lalu meredup. Ketiga kristal kini berdenyut seirama.',
      'Kau merasakan jalan pulang ke menara terbuka di dadamu.'
    ]
  };

  function guardian(s) {
    const got = (s.flags.crystal1 ? 1 : 0) + (s.flags.crystal2 ? 1 : 0) + (s.flags.crystal3 ? 1 : 0);
    if (got >= 3) {
      return [
        'Ketiga kristal telah kembali. Gua ini tidak lagi menyimpan apa pun selain kenangan.',
        'Naiklah ke puncak. Cahaya ibu menunggumu untuk menyalakan menara.',
        'Dan anak muda — penjaga sejati bukan yang paling kuat, melainkan yang memilih kembali.'
      ];
    }
    if (got > 0) {
      return [
        'Kau sudah menemukan ' + got + ' dari 3 kristal penjaga.',
        'Dengarkan dinding gua. Kristal yang tersisa berdenyut paling pelan, seperti menahan napas.',
        'Jangan terburu-buru. Gua ini menghargai langkah yang tenang.'
      ];
    }
    return [
      'Aku Penjaga Gua. Dahulu aku menjaga lentera yang kini kau bawa.',
      'Tiga kristal penjaga tersembunyi di gua ini. Tanpa mereka, menara hanya akan menyala separuh.',
      'Cari Kristal Biru, Hijau, dan Merah. Bawa semuanya kepada cahaya ibu di puncak.'
    ];
  }

  function towerReminder(s) {
    const got = (s.flags.crystal1 ? 1 : 0) + (s.flags.crystal2 ? 1 : 0) + (s.flags.crystal3 ? 1 : 0);
    if (got >= 3) {
      return [
        'Ketiga kristal berdenyut di tasmu. Menara siap menerima cahayanya.',
        'Letakkan kristal di lentera, dan bantu aku menyalakan langit.'
      ];
    }
    return [
      'Celah batu di utara bukit menuju Gua Tersembunyi.',
      'Cari ' + (3 - got) + ' kristal penjaga lagi, lalu kembali kepadaku.',
      'Jangan takut pada gua. Ia hanya gelap karena menunggu cahaya.'
    ];
  }

  /* ---------------- Side quests ---------------- */
  function sideBudi(s) {
    if (!s.flags.sideBudiStarted) {
      return [
        'Kau sudah menolongku, tapi meja tokoku masih terasa kosong.',
        'Di desa, hutan, dan bukit tumbuh bunga liar yang hanya mekar menjelang sore.',
        'Bawakan tiga bunga liar. Aku ingin toko ini terasa seperti rumah lagi — seperti saat ibumu masih datang membeli roti.'
      ];
    }
    if (s.flowerCount >= 3) {
      return [
        'Tiga bunga liar! Wanginya... ah, seperti dapur ibumu dulu.',
        'Taruh di meja itu. Sekarang toko ini punya alasan untuk tetap buka.',
        'Ini upahmu. Dan ingat: meja ini selalu punya kursi untukmu.'
      ];
    }
    return [
      'Bunga liar ' + s.flowerCount + ' dari 3 sudah di tanganmu.',
      'Yang terakhir biasanya bersembunyi di dekat puncak bukit, tempat angin lebih dingin.',
      'Tidak perlu buru-buru. Bunga tidak suka dipetik dengan tergesa.'
    ];
  }

  function sideSari(s) {
    if (!s.flags.sideSariStarted) {
      return [
        'Jalur hutan sudah terbuka, tapi ramuan soreku belum lengkap.',
        'Aku butuh dua jamur hutan untuk obat pegal para penjaga gerbang.',
        'Jamur itu tumbuh di tempat lembap: dekat kolam hutan dan di balik batu bukit. Bawakan, ya.'
      ];
    }
    if (s.mushroomCount >= 2) {
      return [
        'Dua jamur hutan, masih basah oleh embun. Sempurna.',
        'Ramuan ini akan menghangatkan punggung Raka yang sering kedinginan di gerbang.',
        'Ambil ini. Sedikit koin, dan satu hati yang berterima kasih.'
      ];
    }
    return [
      'Jamur hutan ' + s.mushroomCount + ' dari 2. Yang satunya lagi menunggu di tempat yang lembap.',
      'Kalau kau melihat kunang-kunang berkerumun rendah, biasanya di bawahnya ada jamur.'
    ];
  }

  function sideRaka(s) {
    if (!s.flags.sideRakaStarted) {
      return [
        'Kau membuka gerbang, tapi aku masih menyimpan satu rahasia.',
        'Dulu ibumu menggambar peta jalan lama menuju menara. Aku menyembunyikannya di halaman menara agar tidak hilang.',
        'Cari Peta Lama itu. Kalau kau menemukannya, jalan desa ini tidak akan pernah terasa asing lagi.'
      ];
    }
    if (s.flags.oldMapFound) {
      return [
        'Itu dia. Goresan tangan ibumu masih sama — jalur yang tidak pernah ia lewati dua kali.',
        'Simpan peta itu. Mulai sekarang, kau bisa membaca jalan desa kapan pun kau mau.',
        'Ini upahmu. Dan Raka berutang padamu satu malam jaga gerbang.'
      ];
    }
    return [
      'Peta Lama itu ada di halaman menara, di antara batu-batu tua.',
      'Ibumu bilang, peta bukan untuk menunjukkan tempat, melainkan mengingatkan dari mana kau berasal.'
    ];
  }

  const oldMap = [
    'Selembar peta lusuh terlipat di antara batu. Garis-garisnya digambar tangan, tintanya sudah memudar.',
    'Kau mengenali tulisan di sudut: "Jalan pulang tidak pernah lurus. Itu sebabnya aku menggambarnya."',
    'Sejak sekarang, Peta Perjalanan terbuka di buku catatanmu.'
  ];

  function flowerPickup(n) {
    return [
      n >= 3
        ? 'Tiga bunga liar terkumpul. Wanginya mengingatkan pada meja kayu di toko Pak Budi.'
        : 'Bunga liar ' + n + ' dari 3. Kelopaknya masih hangat oleh matahari sore.',
      n >= 3 ? 'Bawalah kembali kepada Pak Budi.' : 'Masih ada bunga lain di desa, hutan, dan bukit.'
    ];
  }

  function mushroomPickup(n) {
    return [
      'Jamur hutan, tebal dan berbau tanah basah.',
      n >= 2
        ? 'Dua jamur sudah cukup untuk ramuan Bu Sari.'
        : 'Jamur hutan ' + n + ' dari 2. Satu lagi menunggu di tempat lembap.'
    ];
  }

  /* ---------------- Shop & upgrades ---------------- */
  const upgrades = [
    {
      id: 'upgSpeed',
      name: 'Sepatu Ringan',
      icon: 'boot',
      price: 8,
      desc: 'Langkahmu 18% lebih cepat, ke mana pun kau pergi.'
    },
    {
      id: 'upgLantern',
      name: 'Lentera Perak',
      icon: 'silverlantern',
      price: 6,
      desc: 'Cahaya terang di hutan dan gua, bahkan tanpa lentera tua.'
    },
    {
      id: 'upgCharm',
      name: 'Jimat Bintang',
      icon: 'charm',
      price: 10,
      desc: 'Tiga kunang-kunang kecil selalu mengitarimu.'
    }
  ];

  function merchant(s) {
    const all = s.flags.upgSpeed && s.flags.upgLantern && s.flags.upgCharm;
    if (all) {
      return [
        'Barangku habis — atau lebih tepatnya, sudah menemukan pemilik yang tepat.',
        'Kalau kau mau, aku bisa duduk di sini sebentar dan mendengarkan cerita menara.',
        'Pedagang keliling tidak butuh banyak. Cukup jalan, koin, dan cerita yang bagus.'
      ];
    }
    if (!s.flags.shopVisited) {
      return [
        'Halo, kurir! Aku pedagang keliling. Barangku tidak banyak, tapi tahan lama.',
        'Koin yang kau temukan di jalan bisa ditukar dengan tiga benda berguna.',
        'Lihat-lihat dulu. Tidak ada yang memaksa, kecuali perutku yang lapar.'
      ];
    }
    if (s.coins < 4) {
      return [
        'Koinmu masih sedikit, tapi jangan malu. Jalan masih panjang.',
        'Kunang-kunang dan sudut desa menyimpan koin bagi yang mau menunduk.'
      ];
    }
    return [
      'Kembali lagi? Bagus. Barang yang baik menunggu pemilik yang sabar.',
      'Pilih yang kau butuhkan. Aku akan menjaga sisanya sampai kau kembali.'
    ];
  }

  /* ---------------- Medals ---------------- */
  const achievements = [
    { id: 'firstStep', flag: 'medalFirstStep', name: 'Langkah Pertama', desc: 'Baca Surat Tugas di rumah.' },
    { id: 'helper', flag: 'medalHelper', name: 'Tangan Penolong', desc: 'Selesaikan tiga misi warga desa.' },
    { id: 'lightkeeper', flag: 'medalLight', name: 'Penjaga Cahaya', desc: 'Kumpulkan semua kunang-kunang.' },
    { id: 'explorer', flag: 'medalExplorer', name: 'Penjelajah', desc: 'Kunjungi kelima peta desa.' },
    { id: 'memory', flag: 'medalMemory', name: 'Pendengar Kenangan', desc: 'Sentuh tiga pecahan kenangan.' },
    { id: 'crystal', flag: 'medalCrystal', name: 'Penjaga Kristal', desc: 'Pulihkan tiga kristal penjaga.' },
    { id: 'friend', flag: 'medalFriend', name: 'Sahabat Desa', desc: 'Selesaikan semua misi sampingan.' },
    { id: 'rich', flag: 'medalRich', name: 'Kantong Berkilau', desc: 'Kumpulkan dua puluh koin.' },
    { id: 'home', flag: 'medalHome', name: 'Pulang', desc: 'Nyalakan menara di puncak bukit.' }
  ];

  const sideQuests = [
    {
      id: 'budi',
      name: 'Bunga untuk Toko',
      giver: 'Pak Budi',
      desc: 'Bawakan tiga bunga liar untuk meja toko roti.',
      started: 'sideBudiStarted',
      done: 'sideBudiDone'
    },
    {
      id: 'sari',
      name: 'Ramuan Sore',
      giver: 'Bu Sari',
      desc: 'Cari dua jamur hutan untuk ramuan pegal para penjaga.',
      started: 'sideSariStarted',
      done: 'sideSariDone'
    },
    {
      id: 'raka',
      name: 'Peta Lama',
      giver: 'Raka',
      desc: 'Temukan Peta Lama di halaman menara.',
      started: 'sideRakaStarted',
      done: 'sideRakaDone'
    }
  ];

  function endingStats(s) {
    return '◈ ' + s.coins + ' koin · ❖ ' + s.medals + '/9 medali · ♥ ' +
      s.sideDone + '/3 misi sampingan';
  }

  function ending(s) {
    const all = s.fireflies >= s.fireflyTotal;
    if (all) {
      return {
        line: 'Kau menyalakan menara. Enam kunang-kunang naik ke langit dan berhenti di atas desa —<br>' +
          'bintang pertama yang pulang, dan kali ini tidak ada yang harus menunggu sendirian.<br>' +
          'Kau tidak kembali menjadi kurir. Kau tinggal menjaga menara, menyalakan cahaya untuk siapa pun yang pulang.',
        bonus: '✦ Kunang-kunang penuntun ' + s.fireflies + '/' + s.fireflyTotal +
          ' — namamu tertulis di langit, di samping nama ibumu'
      };
    }
    return {
      line: 'Kau menyalakan menara. Cahaya merambat dari puncak bukit ke setiap jendela desa,<br>' +
        'dan untuk pertama kalinya setelah tujuh tahun, malam tidak terasa dingin.<br>' +
        'Kau tidak kembali menjadi kurir. Kau tinggal menjaga menara, dan setiap senja menyalakan cahaya untuk mereka yang pulang.',
      bonus: '✦ Kunang-kunang penuntun ' + s.fireflies + '/' + s.fireflyTotal +
        ' — cahaya yang kau bawa sudah cukup untuk memulai'
    };
  }

  return {
    items,
    nameStyles,
    prologue,
    letter,
    journal,
    bed,
    well,
    signBakery,
    signBridge,
    signForest,
    signHill,
    pickup,
    fireflyWhisper,
    budi,
    sari,
    raka,
    chapter2Intro,
    memories,
    towerIntro,
    towerWords,
    towerCave,
    chapter3Intro,
    cavePickup,
    guardian,
    towerReminder,
    sideBudi,
    sideSari,
    sideRaka,
    oldMap,
    flowerPickup,
    mushroomPickup,
    upgrades,
    merchant,
    achievements,
    sideQuests,
    endingStats,
    towerFarewell,
    ending
  };
})();
