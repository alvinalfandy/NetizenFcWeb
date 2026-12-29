// Seluruh naskah situs, dua bahasa. {n} diganti nama pengunjung.
const id = {
  lang: 'id', other: 'en', otherPath: '/en/', path: '/',
  meta: { title: 'NETIZEN FC: dari kolom komentar menjadi legenda', desc: 'Simulasi sepak bola yang dimainkan bareng lewat komentar. Ketik !join ST, dapat pemain tetap yang bertanding, mencetak gol, dan berkarier di liga 20 klub.', og: 'Stadion NETIZEN FC, tribunnya berisi gelembung komentar' },
  ui: {
    skip: 'Langsung ke isi', menu: 'Babak', close: 'Tutup', soundOn: 'Matikan suara', soundOff: 'Nyalakan suara', sound: 'Suara', switchLang: 'Read in English', chapters: 'Daftar babak', you: 'Kamu', send: 'Kirim',
    barLabel: 'Tulis perintah', barHint: 'Coba !klasemen', unknown: 'Perintah itu belum ada. Coba !bantuan.', loading: ['Membuka rekaman laga', 'Menyalakan lampu stadion', 'Mengisi tribun dengan komentar', 'Memanggil 22 pemain dan satu wasit'], home: 'NETIZEN FC, kembali ke awal', score: 'Skor', sample: 'Rekaman laga',
  },
  chapters: [['awal', 'Stadion'], ['kenalan', 'Kenalan'], ['mesin', 'Mesin laga'], ['pikiran', 'Pikiran pemain'], ['taktik', 'Papan taktik'], ['laga', 'Simulasi laga'], ['karier', 'Manajemen'], ['statistik', 'Statistik'], ['teknologi', 'Teknologi'], ['perjalanan', 'Perjalanan'], ['rencana', 'Rencana'], ['kredit', 'Kredit']],
  hero: { h: ['Dari kolom', 'komentar', 'menjadi legenda.'], p: 'NETIZEN FC adalah simulasi sepak bola yang dimainkan bareng lewat komentar. Kirim satu perintah, dan kamu punya pemain sendiri di lapangan.', name: 'Nama kamu', cta: 'Masuk lapangan', note: 'Laga di halaman ini rekaman asli dari mesin simulasinya: Bekasi United lawan Jakarta Garuda, musim 4 pekan 2.', scroll: 'Gulir untuk kick-off' },
  intro: {
    h: '{n}, nomor 99.', p: 'Satu komentar membuat satu pemain tetap. Nama, nomor, dan seluruh catatannya tersimpan dari laga pertama sampai pensiun.',
    list: [['Skornya tidak pernah diatur.', 'Hasil laga lahir dari fisika bola dan keputusan 22 pemain. Tidak ada naskah, tidak ada pemenang yang dipilih dulu.'], ['Pemainmu tetap punyamu.', 'Dia bertanding, cedera, pindah klub, lalu pensiun. Ceritanya tetap tercatat atas namamu.'], ['Uang tidak membeli kemenangan.', 'Hadiah dari penonton hanya mengubah tampilan, dan fitur itu mati sejak awal.']],
  },
  engine: {
    h: 'Bola ini dihitung 120 kali per detik.', p: 'Setiap titik adalah satu langkah fisika asli dari serangan di menit 24. Hambatan udara, gravitasi, pantulan, gesekan rumput, putaran, tiang, dan jaring ikut dihitung.',
    live: ['Kecepatan bola', 'Tinggi bola', 'Pembawa bola'], loose: 'bola lepas', kmh: 'km/jam', cm: 'cm',
    facts: [['120 Hz', 'langkah fisika bola'], ['30 Hz', 'gerak dan keputusan pemain'], ['0,2 ms', 'rata-rata waktu hitung satu langkah laga'], ['276 byte', 'isi satu kiriman posisi: 22 pemain, wasit, dan bola']],
    end: 'Tanpa gambar, satu laga penuh selesai dihitung dalam sekitar 0,2 detik.',
  },
  mind: {
    a: ['Sekarang masuk ke kepalanya.', 'Waktu berhenti di menit 26. Mulyana membawa bola di sayap kanan dan harus memilih.'],
    b: ['Dia tidak melihat semuanya.', 'Pandangannya sekitar 240 derajat. Pemain di luar itu cuma dia perkirakan dari ingatan yang terlambat 0,45 detik. Bayangan biru adalah tebakannya.'],
    c: ['Setiap pilihan punya nilai.', 'Mengoper, menggiring, menembak, dan menahan bola diukur dengan satuan yang sama.'], formula: 'peluang berhasil × nilai tujuan − peluang gagal × kerugian',
    d: ['0,3 detik sebelumnya, jawabannya lain.', 'Umpan ke {n} baru bernilai 0,026. Lalu larinya membuka ruang, nilainya naik ke 0,219, dan Mulyana mengoper.'],
    opt: { 'pass': 'Oper ke {x}', 'loft': 'Lambung ke {x}', 'dribble': 'Giring', 'shoot': 'Tembak', 'hold': 'Tahan bola' }, chance: 'peluang', unseen: 'tebakan', best: 'dipilih',
    goal: 'GOOOOAL', goalBy: '{n} 26’', goalInfo: ['Voli', '102 km/jam', '15 meter', 'xG 0,37', 'Umpan Mulyana'],
  },
  tactics: {
    h: 'Papan taktiknya hidup.', p: 'Enam formasi, lima gaya main. Pilih satu, lihat bentuknya, lalu baca akibatnya.', formation: 'Formasi', style: 'Gaya main', attack: 'Menyerang', defend: 'Bertahan', phase: 'Fase',
    styles: { 'possession': ['Penguasaan bola', 'Umpan pendek, sabar, bola lebih lama di kaki.'], 'counter': ['Serangan balik', 'Menunggu, lalu menusuk lewat umpan terobosan.'], 'high-press': ['Tekanan tinggi', 'Garis naik, bola direbut di daerah lawan.'], 'low-block': ['Blok rendah', 'Garis turun, ruang di belakang ditutup.'], 'balanced': ['Seimbang', 'Patokan untuk membandingkan gaya lain.'] },
    m: { s: 'Tembakan', sa: 'Tembakan lawan', w: 'Menang', p: 'Penguasaan', l: 'Garis bek', th: 'Umpan terobosan', ps: 'Umpan', pr: 'Rebut di atas' }, unit: { w: '%', p: '%', l: ' m' },
    noteF: 'Rata-rata 150 laga uji lawan 4-3-3 seimbang, skuad kedua tim identik.', noteS: 'Rata-rata 200 laga uji lawan tim seimbang, skuad kedua tim identik.', base: 'garis: hasil 4-3-3 seimbang',
  },
  sim: {
    h: 'Menit 69. Kurang dari tujuh detik.', words: [['Rebut.', '{n} mengambil bola dari kaki Arrieta di tengah lapangan.'], ['Umpan.', 'Satu bola terobosan. Peluang sampainya cuma 40 persen.'], ['Lari.', 'Mulyana mengejarnya lebih dulu dari siapa pun.'], ['Cetak.', 'Bola kembali ke {n}. Voli 89 km/jam, dan Bekasi unggul 2-0.']],
  },
  replay: {
    h: 'Sekarang kamu yang pegang kamera.', p: 'Laga penuh, 8 menit 25 detik, dalam berkas 190 KB. Klik pemain mana pun untuk mengikutinya.', play: 'Putar', pause: 'Jeda', restart: 'Dari awal', speed: 'Kecepatan', cam: 'Kamera', cams: { siaran: 'Siaran', taktik: 'Taktik', ikut: 'Ikuti pemain', gawang: 'Belakang gawang' }, layers: 'Lapisan', layer: { pikiran: 'Pikiran', umpan: 'Umpan', panas: 'Peta panas' }, timeline: 'Waktu laga', next: 'Kejadian berikutnya', prev: 'Kejadian sebelumnya',
    ev: { goal: 'Gol', save: 'Penyelamatan', off: 'Melebar', yellow: 'Kartu kuning', sub: 'Pergantian', half: 'Turun minum', full: 'Peluit panjang', kick: 'Kick-off', corner: 'Sepak pojok' }, player: ['Nilai', 'Umpan', 'Jarak', 'Lari tercepat'], none: 'Pilih pemain di lapangan',
  },
  career: {
    h: 'Kariernya jalan terus.', p: 'Mesin yang sama menjalankan dua belas musim tanpa disentuh: 4.560 laga dan 11.250 gol. Satu kotak adalah satu pekan dalam karier {n}.', note: 'Data milik pemain simulasi bernama Alvin. Di halaman ini namanya mengikuti namamu.',
    legend: ['Main', 'Mencetak gol', 'Pemain terbaik laga', 'Tidak main'], season: 'Musim', prev: 'Musim sebelumnya', next: 'Musim berikutnya', age: 'Umur', ovr: 'Nilai', value: 'Harga', apps: 'Laga', goals: 'Gol', assists: 'Assist', motm: 'Terbaik', table: 'Klasemen akhir', cols: ['Klub', 'M', 'S', 'K', 'GM', 'GK', 'Poin'], top: 'Top skor', transfers: 'Transfer termahal', champion: 'Juara', moved: 'Pindah ke Papua Stars, 14,5 juta', million: 'jt',
    facts: [['Dari 58 ke 86', 'Debut umur 17. Dua belas musim latihan dan laga membawanya sampai batas potensinya.'], ['Klub punya kebutuhan sendiri', 'Kontrak, pinjaman, akademi, dan bursa transfer berjalan sepanjang musim. Papua Stars membeli Alvin sebagai investasi jangka panjang.'], ['Netizen lain ikut hidup', 'Umar, Kiki, dan Tukang Gol dari simulator chat pernah jadi top skor liga.']], hall: 'Musim 7 dia masuk Hall of Fame.', tip: { week: 'pekan', goal: ['gol', 'gol'], res: ['kalah', 'seri', 'menang'], rate: 'nilai', out: 'tidak main' },
  },
  stats: {
    a: ['Menurut peluang, Bekasi harusnya kalah.', 'Satu lingkaran adalah satu tembakan, dan besarnya adalah xG. Modelnya dipasang dari sekitar 2.900 tembakan mesin ini sendiri dan tidak pernah menentukan gol.'],
    b: ['Umpan membentuk tim.', 'Makin tebal garisnya, makin sering dua pemain itu bertukar bola. Bekasi menyelesaikan 61 umpan, Jakarta 79.'],
    c: ['Jadi laganya diulang 1.000 kali.', 'Pemain sama, taktik sama, keberuntungan beda. Satu gelembung adalah satu hasil akhir.'], out: ['Bekasi menang', 'Seri', 'Jakarta menang'], exact: 'Skor 2-1 untuk Bekasi, seperti yang barusan kamu tonton, muncul 49 kali.', which: 'Peta umpan tim',
    shots: 'Tembakan', poss: 'Penguasaan', passes: 'Umpan selesai', saves: 'Penyelamatan', shotsOn: 'Tepat sasaran',
  },
  tech: {
    h: 'Lima lapis di balik satu tendangan.', layers: [['Fisika', 'Bola dihitung 120 Hz dengan tabrakan kontinu, jadi tidak ada bola yang menembus tiang.'], ['Pikiran', 'Tiap pemain punya pandangan, ingatan, reaksi 0,17 sampai 0,34 detik, dan penilaian sendiri.'], ['Taktik', 'Formasi dan gaya main menggeser garis, lebar, dan tekanan seluruh tim.'], ['Dunia', 'Liga 20 klub, 380 laga semusim, transfer, cedera, dan pensiun, tersimpan di SQLite.'], ['Siaran', 'Three.js menggambar laga dari 276 byte per langkah lewat WebSocket, tegak maupun mendatar.']],
    end: ['Seed sama, laga sama.', 'Dengan seed dan perintah yang sama, mesin menghasilkan laga yang persis sama. Sidik jarinya membuktikan itu, dan karena itu juga halaman ini bisa diputar mundur.'], seed: 'Seed', checksum: 'Sidik jari', ticks: 'Langkah', local: 'Semuanya jalan di komputer sendiri, tanpa layanan berbayar dan tanpa API AI.',
  },
  journey: {
    h: 'Yang salah, lalu dibetulkan.', p: 'Mesinnya diperiksa lewat ribuan laga uji. Ini temuan dari laporan ujinya, sebelum dan sesudah.', before: 'Sebelum', after: 'Sesudah',
    nums: [['Tuan rumah menang', '35%', '44%', 'Dari 459 laga liga, main di kandang hampir tidak ada gunanya.'], ['Gol dari sundulan', '35–38%', '26%', 'Terlalu banyak gol lahir dari bola udara.'], ['Sepak pojok per laga', '1,9', '3,3', 'Bola jarang dibuang ke garis belakang.']],
    fixes: [['Laga yang direkam bisa berakhir beda dari yang tidak direkam.', 'Sekarang identik, diuji dengan lima seed.'], ['Satu komentar yang gagal membatalkan seluruh rombongannya.', 'Tiap komentar sekarang berdiri sendiri.'], ['Dua server bisa membuka satu database.', 'Server kedua menolak menyala.'], ['Layar kosong saat laga dijeda.', 'Server mengirim ulang posisi terakhir.']],
    tests: [['96/96', 'tes otomatis lolos'], ['29/29', 'ukuran laga dalam rentang wajar, 300 laga'], ['175', 'laga nonstop di kecepatan 8×, nol error'], ['1.000', 'komentar serentak beres dalam sekitar 1,5 detik']], date: 'Rilis lokal pertama, versi 0.1.0, 24 Desember 2026.',
  },
  roadmap: {
    h: 'Sebelas utama.', p: 'Semua ini sudah jalan di versi 0.1.0.', xi: [['1', 'Pulih setelah mati mendadak', 'GK'], ['2', 'Fisika bola', 'RB'], ['4', 'Mesin laga', 'CB'], ['5', 'Laga identik per seed', 'CB'], ['3', 'Penyimpanan liga', 'LB'], ['6', 'Pikiran pemain', 'CDM'], ['8', 'Formasi dan gaya main', 'CM'], ['10', 'Liga 20 klub', 'CM'], ['7', 'Karier dan transfer', 'RW'], ['99', 'Perintah komentar', 'ST'], ['11', 'Siaran 3D', 'LW']],
    bench: 'Bangku cadangan.', benchP: 'Direncanakan, belum jalan.', list: [['Komentar TikTok LIVE', 'Sambungannya sudah ditulis tapi sengaja dimatikan. Sekarang komentar datang dari simulator chat.'], ['Siaran 24 jam', 'Berjalan nonstop di server sewaan, dengan uji ketahanan sehari penuh.'], ['Server PostgreSQL', 'Ekspor datanya sudah bisa, servernya belum.'], ['Komentator bersuara', 'Suara dan narasi yang lebih enak didengar.'], ['Piala dan divisi dua', 'Kompetisi di luar liga utama.'], ['Halaman profil pemain', 'Supaya tiap netizen bisa pamer kariernya.'], ['Aturan advantage', 'Termasuk variasi tendangan bebas.'], ['Laga 45 menit waktu nyata', 'Modenya ada, setelannya belum matang.']],
  },
  credits: {
    a: ['Menit 90+4.', 'Umpan silang terakhir, delapan lawan delapan di kotak penalti. Sundulan Queiroz diblok, dan Bekasi bertahan.'], h: 'Peluit panjang.', p: 'Bekasi United 2, Jakarta Garuda 1. Pemain terbaik laga: {n}, nilai 8,0.', save: 'Simpan kartu pemain', saved: 'Kartu tersimpan', failed: 'Gagal, coba lagi', again: 'Ulang dari kick-off', by: 'Dirancang dan dibangun oleh', dev: 'Alvin Alfandy', visit: 'Lihat karya lainnya', card: ['Penyerang', 'Gol', 'Tembakan', 'Jarak', 'Nilai'],
    colophon: 'Semua klub, pemain, dan sponsor di NETIZEN FC fiktif. Situs ini dibuat dengan Astro, TypeScript, Three.js, dan GSAP, memakai huruf Archivo dan Sofia Sans.', status: 'Versi 0.1.0 berjalan lokal dan belum dibuka untuk umum.',
  },
  notfound: { h: 'Offside.', p: 'Halaman ini sudah lewat garis. Kembali ke lapangan.', back: 'Ke stadion' },
  cmd: { '!join ST': ['awal', 'Kamu sudah di tim: ST, nomor 99.'], '!profil': ['kenalan', '{n}, ST, nomor 99, Bekasi United.'], '!stat': ['statistik', '{n}: 2 gol dari 4 tembakan, nilai 8,0.'], '!karier': ['karier', '416 laga, 161 gol, 12 musim.'], '!klasemen': ['klasemen', 'Musim 4: Jakarta Garuda juara, 100 poin.'], '!topskor': ['klasemen', 'Musim 4: Seong 33 gol, {n} 30.'], '!trofi': ['karier', 'Hall of Fame di musim 7.'], '!transfer': ['klasemen', 'Ke Papua Stars, 14,5 juta.'], '!replay': ['ulang', 'Kamera milikmu.'], '!taktik': ['taktik', 'Papan taktik dibuka.'], '!bantuan': ['', 'Perintah: !join ST, !profil, !stat, !karier, !klasemen, !topskor, !trofi, !transfer. Khusus situs ini: !taktik dan !replay.'] } as Record<string, [string, string]>,
};
export type Copy = typeof id;
const en: Copy = {
  lang: 'en', other: 'id', otherPath: '/', path: '/en/',
  meta: { title: 'NETIZEN FC: from the comment section to legend', desc: 'A football simulation played together through comments. Type !join ST for a permanent player who competes, scores and builds a career in a 20-club league.', og: 'The NETIZEN FC stadium, its stands filled with comment bubbles' },
  ui: {
    skip: 'Skip to content', menu: 'Chapters', close: 'Close', soundOn: 'Turn sound off', soundOff: 'Turn sound on', sound: 'Sound', switchLang: 'Baca dalam bahasa Indonesia', chapters: 'Chapters', you: 'You', send: 'Send',
    barLabel: 'Type a command', barHint: 'Try !klasemen', unknown: 'No such command yet. Try !bantuan.', loading: ['Opening the match recording', 'Switching on the floodlights', 'Filling the stands with comments', 'Calling 22 players and a referee'], home: 'NETIZEN FC, back to the start', score: 'Score', sample: 'Match recording',
  },
  chapters: [['awal', 'Stadium'], ['kenalan', 'Introduction'], ['mesin', 'Match engine'], ['pikiran', 'Player intelligence'], ['taktik', 'Tactics board'], ['laga', 'Match simulation'], ['karier', 'Management'], ['statistik', 'Statistics'], ['teknologi', 'Technology'], ['perjalanan', 'Development'], ['rencana', 'Roadmap'], ['kredit', 'Credits']],
  hero: { h: ['From the', 'comments', 'to legend.'], p: 'NETIZEN FC is a football simulation people play together through comments. Send one command and you have a player of your own on the pitch.', name: 'Your name', cta: 'Take the pitch', note: 'The match on this page is an original recording from the simulation engine: Bekasi United against Jakarta Garuda, season 4, matchday 2.', scroll: 'Scroll for kick-off' },
  intro: {
    h: '{n}, number 99.', p: 'One comment creates one permanent player. The name, the number and the whole record are kept from the first match to retirement.',
    list: [['The score is never decided for you.', 'Results come from ball physics and the decisions of 22 players. There is no script and no winner chosen in advance.'], ['Your player stays yours.', 'They play, get injured, change clubs and retire. The story stays recorded under your name.'], ['Money cannot buy a win.', 'Gifts from viewers only change how things look, and that feature is off by default.']],
  },
  engine: {
    h: 'This ball is computed 120 times a second.', p: 'Each dot is one real physics step from the attack in minute 24. Air drag, gravity, bounce, grass friction, spin, posts and net are all part of the sum.',
    live: ['Ball speed', 'Ball height', 'On the ball'], loose: 'loose ball', kmh: 'km/h', cm: 'cm',
    facts: [['120 Hz', 'ball physics steps'], ['30 Hz', 'player movement and decisions'], ['0.2 ms', 'average time to compute one match step'], ['276 bytes', 'one position message: 22 players, referee and ball']],
    end: 'Without pictures, a full match is computed in about 0.2 seconds.',
  },
  mind: {
    a: ['Now step inside his head.', 'Time stops in minute 26. Mulyana has the ball on the right wing and has to choose.'],
    b: ['He does not see everything.', 'His view covers about 240 degrees. Anyone outside it is only estimated from a memory 0.45 seconds old. The blue figures are his guesses.'],
    c: ['Every option gets a value.', 'Passing, dribbling, shooting and holding the ball are all measured in the same unit.'], formula: 'chance of success × value of target − chance of failure × loss',
    d: ['0.3 seconds earlier, the answer was different.', 'The pass to {n} was worth only 0.026. Then the run opened up space, the value rose to 0.219, and Mulyana played it.'],
    opt: { 'pass': 'Pass to {x}', 'loft': 'Lofted to {x}', 'dribble': 'Dribble', 'shoot': 'Shoot', 'hold': 'Hold the ball' }, chance: 'chance', unseen: 'guess', best: 'chosen',
    goal: 'GOOOOAL', goalBy: '{n} 26’', goalInfo: ['Volley', '102 km/h', '15 metres', 'xG 0.37', 'Mulyana assist'],
  },
  tactics: {
    h: 'A tactics board that plays.', p: 'Six formations, five styles of play. Pick one, see its shape, then read what it leads to.', formation: 'Formation', style: 'Style', attack: 'Attacking', defend: 'Defending', phase: 'Phase',
    styles: { 'possession': ['Possession', 'Short passes, patience, more time on the ball.'], 'counter': ['Counter-attack', 'Wait, then break with through balls.'], 'high-press': ['High press', 'The line moves up and the ball is won in their half.'], 'low-block': ['Low block', 'The line drops and the space behind it closes.'], 'balanced': ['Balanced', 'The baseline for comparing the other styles.'] },
    m: { s: 'Shots', sa: 'Shots against', w: 'Wins', p: 'Possession', l: 'Back line', th: 'Through balls', ps: 'Passes', pr: 'High recoveries' }, unit: { w: '%', p: '%', l: ' m' },
    noteF: 'Average of 150 test matches against a balanced 4-3-3, both squads identical.', noteS: 'Average of 200 test matches against a balanced team, both squads identical.', base: 'line: balanced 4-3-3 result',
  },
  sim: {
    h: 'Minute 69. Under seven seconds.', words: [['Win it.', '{n} takes the ball off Arrieta in the middle of the pitch.'], ['Pass.', 'One through ball, with only a 40 percent chance of arriving.'], ['Run.', 'Mulyana gets there before anyone else.'], ['Score.', 'Back to {n}. An 89 km/h volley, and Bekasi lead 2-0.']],
  },
  replay: {
    h: 'Now you hold the camera.', p: 'The full match, 8 minutes 25 seconds, in a 190 KB file. Click any player to follow them.', play: 'Play', pause: 'Pause', restart: 'From the start', speed: 'Speed', cam: 'Camera', cams: { siaran: 'Broadcast', taktik: 'Tactical', ikut: 'Follow player', gawang: 'Behind the goal' }, layers: 'Layers', layer: { pikiran: 'Thoughts', umpan: 'Passes', panas: 'Heatmap' }, timeline: 'Match time', next: 'Next event', prev: 'Previous event',
    ev: { goal: 'Goal', save: 'Save', off: 'Off target', yellow: 'Yellow card', sub: 'Substitution', half: 'Half-time', full: 'Full-time', kick: 'Kick-off', corner: 'Corner' }, player: ['Rating', 'Passes', 'Distance', 'Top speed'], none: 'Pick a player on the pitch',
  },
  career: {
    h: 'The career carries on.', p: 'The same engine ran twelve seasons untouched: 4,560 matches and 11,250 goals. One square is one matchday in the career of {n}.', note: 'The data belongs to a simulated player called Alvin. On this page the name follows yours.',
    legend: ['Played', 'Scored', 'Player of the match', 'Did not play'], season: 'Season', prev: 'Previous season', next: 'Next season', age: 'Age', ovr: 'Rating', value: 'Value', apps: 'Matches', goals: 'Goals', assists: 'Assists', motm: 'Best player', table: 'Final table', cols: ['Club', 'W', 'D', 'L', 'GF', 'GA', 'Pts'], top: 'Top scorers', transfers: 'Biggest transfers', champion: 'Champions', moved: 'Moved to Papua Stars for 14.5 million', million: 'm',
    facts: [['From 58 to 86', 'A debut at 17. Twelve seasons of training and matches took him to the limit of his potential.'], ['Clubs have needs of their own', 'Contracts, loans, academies and a transfer market run all season. Papua Stars bought Alvin as a long-term investment.'], ['Other netizens live here too', 'Umar, Kiki and Tukang Gol from the chat simulator have each finished as the league’s top scorer.']], hall: 'He entered the Hall of Fame in season 7.', tip: { week: 'matchday', goal: ['goal', 'goals'], res: ['lost', 'drew', 'won'], rate: 'rated', out: 'did not play' },
  },
  stats: {
    a: ['On chances, Bekasi should have lost.', 'One circle is one shot, and its size is the xG. The model was fitted to about 2,900 of this engine’s own shots and never decides a goal.'],
    b: ['Passing shapes the team.', 'The thicker the line, the more often two players exchanged the ball. Bekasi completed 61 passes, Jakarta 79.'],
    c: ['So the match was run 1,000 more times.', 'Same players, same tactics, different luck. One bubble is one final score.'], out: ['Bekasi win', 'Draw', 'Jakarta win'], exact: 'The 2-1 you have just watched came up 49 times.', which: 'Passing map for',
    shots: 'Shots', poss: 'Possession', passes: 'Passes completed', saves: 'Saves', shotsOn: 'On target',
  },
  tech: {
    h: 'Five layers behind one kick.', layers: [['Physics', 'The ball runs at 120 Hz with continuous collision, so it never slips through a post.'], ['Mind', 'Each player has their own view, memory, judgement and a reaction time of 0.17 to 0.34 seconds.'], ['Tactics', 'Formation and style move the line, the width and the pressure of the whole team.'], ['World', 'A 20-club league, 380 matches a season, transfers, injuries and retirement, stored in SQLite.'], ['Broadcast', 'Three.js draws the match from 276 bytes per step over WebSocket, portrait or landscape.']],
    end: ['Same seed, same match.', 'Given the same seed and commands, the engine produces exactly the same match. The checksum proves it, and it is also why this page can run backwards.'], seed: 'Seed', checksum: 'Checksum', ticks: 'Steps', local: 'All of it runs on your own computer, with no paid services and no AI API.',
  },
  journey: {
    h: 'What was wrong, then fixed.', p: 'The engine was checked across thousands of test matches. These findings come from its test report, before and after.', before: 'Before', after: 'After',
    nums: [['Home wins', '35%', '44%', 'Across 459 league matches, playing at home was worth almost nothing.'], ['Headed goals', '35–38%', '26%', 'Too many goals came from balls in the air.'], ['Corners per match', '1.9', '3.3', 'The ball was rarely put behind the goal line.']],
    fixes: [['A recorded match could end differently from an unrecorded one.', 'Now identical, tested with five seeds.'], ['One failed comment cancelled its whole batch.', 'Each comment now stands on its own.'], ['Two servers could open one database.', 'The second server refuses to start.'], ['The screen went blank while a match was paused.', 'The server sends the last position again.']],
    tests: [['96/96', 'automated tests passing'], ['29/29', 'match measures in a realistic range over 300 matches'], ['175', 'matches back to back at 8× speed, zero errors'], ['1,000', 'simultaneous comments handled in about 1.5 seconds']], date: 'First local release, version 0.1.0, 24 December 2026.',
  },
  roadmap: {
    h: 'Starting eleven.', p: 'All of this already works in version 0.1.0.', xi: [['1', 'Crash recovery', 'GK'], ['2', 'Ball physics', 'RB'], ['4', 'Match engine', 'CB'], ['5', 'Identical match per seed', 'CB'], ['3', 'League storage', 'LB'], ['6', 'Player minds', 'CDM'], ['8', 'Formations and styles', 'CM'], ['10', '20-club league', 'CM'], ['7', 'Careers and transfers', 'RW'], ['99', 'Comment commands', 'ST'], ['11', '3D broadcast', 'LW']],
    bench: 'On the bench.', benchP: 'Planned, not working yet.', list: [['TikTok LIVE comments', 'The connection is written but switched off on purpose. For now, comments come from a chat simulator.'], ['24-hour broadcast', 'Running non-stop on a rented server, with a full-day endurance test.'], ['PostgreSQL server', 'The data export works, the server does not yet.'], ['Voiced commentator', 'Better sounding voice and narration.'], ['Cup and second division', 'Competitions beyond the top league.'], ['Player profile pages', 'So every netizen can show off a career.'], ['Advantage rule', 'Along with more varied free kicks.'], ['45-minute real-time matches', 'The mode exists, but still needs tuning.']],
  },
  credits: {
    a: ['Minute 90+4.', 'The last cross, eight against eight in the box. Queiroz’s header is blocked, and Bekasi hold on.'], h: 'Full-time.', p: 'Bekasi United 2, Jakarta Garuda 1. Player of the match: {n}, rated 8.0.', save: 'Save player card', saved: 'Card saved', failed: 'Failed, try again', again: 'Back to kick-off', by: 'Designed and built by', dev: 'Alvin Alfandy', visit: 'See more work', card: ['Striker', 'Goals', 'Shots', 'Distance', 'Rating'],
    colophon: 'All clubs, players and sponsors in NETIZEN FC are fictional. This site is made with Astro, TypeScript, Three.js and GSAP, and set in Archivo and Sofia Sans.', status: 'Version 0.1.0 runs locally and is not open to the public yet.',
  },
  notfound: { h: 'Offside.', p: 'This page has strayed past the line. Back to the pitch.', back: 'To the stadium' },
  cmd: { '!join ST': ['awal', 'You are already in: ST, number 99.'], '!profil': ['kenalan', '{n}, ST, number 99, Bekasi United.'], '!stat': ['statistik', '{n}: 2 goals from 4 shots, rated 8.0.'], '!karier': ['karier', '416 matches, 161 goals, 12 seasons.'], '!klasemen': ['klasemen', 'Season 4: Jakarta Garuda won it with 100 points.'], '!topskor': ['klasemen', 'Season 4: Seong 33 goals, {n} 30.'], '!trofi': ['karier', 'Hall of Fame in season 7.'], '!transfer': ['klasemen', 'To Papua Stars for 14.5 million.'], '!replay': ['ulang', 'The camera is yours.'], '!taktik': ['taktik', 'Tactics board open.'], '!bantuan': ['', 'Commands: !join ST, !profil, !stat, !karier, !klasemen, !topskor, !trofi, !transfer. Only on this site: !taktik and !replay.'] },
};
export const copy: Record<'id' | 'en', Copy> = { id, en };
