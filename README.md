# NETIZEN FC, situs resmi

Situs untuk [NETIZEN FC](https://www.netizenfc.web.id), simulasi sepak bola yang dimainkan bersama lewat kolom komentar.

![Dari kolom komentar menjadi legenda](public/og-id.jpg)

Seluruh halaman adalah satu pertandingan sungguhan: Bekasi United 2-1 Jakarta Garuda. Menggulir halaman memutar jam pertandingan, dari kick-off sampai peluit panjang. Pergerakan pemain, umpan, dan keputusan selama laga berasal dari rekaman mesin simulasinya, dan angka-angkanya dari hasil uji mesin yang sama.

**In English:** the official site of NETIZEN FC, a football simulation played through a live chat. The whole page is one real simulated match, and scrolling moves the match clock. Built with Astro, TypeScript, Three.js and GSAP. An English version of the site lives at `/en/`.

## Yang bisa dicoba pengunjung

- Mengetik nama di kotak komentar dan melihatnya masuk lapangan sebagai pemain nomor 99.
- Membaca keputusan pemain: pilihan umpan, nilainya, dan apa yang dia lihat saat itu.
- Mengganti formasi dan gaya main, lalu membaca hasil ratusan laga uji.
- Memutar ulang laga penuh 8 menit 25 detik dengan empat kamera, garis umpan, pikiran pemain, dan peta panas.
- Menelusuri dua belas musim karier, pekan demi pekan.
- Menyimpan kartu pemain bernama sendiri sebagai gambar.

## Menjalankan

Butuh Node.js 22.23.4 atau lebih baru.

```sh
npm install
npm run dev
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan di http://localhost:4321 |
| `npm run build` | Hasil statis di `dist/`, sekaligus memeriksa sidik CSP di `vercel.json` |
| `npm run preview` | Menyajikan `dist/` di http://localhost:4322 dengan header yang sama seperti Vercel |
| `npm run check` | Pemeriksaan tipe |
| `npm test` | Uji Playwright pada hasil build, memakai Chrome yang terpasang |
| `npm run gambar` | Membuat ulang poster, ikon, dan gambar bagikan dari panggung 3D. `npm run dev` harus menyala |

`KERJA=3 npm test` menjalankan tiga peramban sekaligus.

## Susunan

| Folder | Isi |
|---|---|
| `src/stage` | Panggung WebGL: lapangan, stadion, pemain, bola, dan pembaca rekaman laga |
| `src/scripts` | Alur gulir, kamera tiap babak, papan taktik, replay, karier, suara |
| `src/components`, `src/layouts`, `src/pages` | Halaman Indonesia dan Inggris |
| `src/i18n/copy.ts` | Seluruh naskah dua bahasa |
| `src/data`, `public/data` | Data laga, musim, dan percobaan yang diekspor dari mesin simulasi |
| `tests` | Interaksi, tata letak, aksesibilitas, kontras, dan versi cadangan |

Tanpa WebGL atau tanpa kartu grafis, halaman memakai gambar diam dengan papan taktik dan replay 2D. Yang kedua dikenali dari nama penggambar WebGL (`src/scripts/grafis.ts`), karena panggung 3D yang dihitung prosesor membuat halaman macet. Pengaturan gerak dikurangi dihormati, dan naskah lengkap tetap terbaca tanpa JavaScript atau saat skripnya gagal terunduh.

## Memasang di Vercel

1. Impor repo ini. Pengaturannya sudah ada di `vercel.json`, jadi tidak perlu diubah.
2. Tambahkan domain `netizenfc.web.id` di menu Domains, lalu ikuti catatan DNS yang ditampilkan. Alamat utamanya `www.netizenfc.web.id`; yang tanpa `www` diarahkan ke sana.

Alamat situs diatur satu kali di `astro.config.mjs` (`site`): canonical, sitemap, robots, dan kartu pemain mengikutinya. Kalau alamatnya berganti, buat ulang gambar bagikan dengan `node tools/gambar.mjs og` dan sesuaikan `SITUS` di `tests/bantu.ts`. Kalau skrip di kepala halaman berubah, jalankan `npm run build` dan simpan `vercel.json` yang ikut diperbarui.

## Kredit

Dirancang dan dibangun oleh [Alvin Alfandy](https://alvinalfandy.dev).

Semua klub, pemain, dan sponsor di NETIZEN FC fiktif. Huruf Archivo dan Sofia Sans Semi Condensed memakai SIL Open Font License, salinannya ada di `src/fonts`.
