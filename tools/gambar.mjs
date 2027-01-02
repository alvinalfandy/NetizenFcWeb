// Gambar diam dari panggung 3D: poster tanpa WebGL, gambar bagikan, dan ikon.
// Jalankan `npm run dev` dulu, lalu: node tools/gambar.mjs [poster] [og] [ikon]. Nama babak di belakang `poster` membatasi yang dibuat ulang.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const mau = process.argv.slice(2), semua = !mau.length, hanya = mau.filter((x) => !['poster', 'og', 'ikon'].includes(x)), pub = new URL('../public/', import.meta.url);
const simpan = (f, isi) => { writeFileSync(new URL(f, pub), isi); return Math.round(isi.length / 1024); };

if (semua || mau.includes('ikon')) {
  const svg = readFileSync(new URL('logo-mark.svg', pub)); writeFileSync(new URL('favicon.svg', pub), svg);
  const kecil = (n) => sharp(svg, { density: 72 * (n / 256) * 4 }).resize(n, n).png({ compressionLevel: 9 }).toBuffer();
  const alas = async (n, isi) => sharp({ create: { width: n, height: n, channels: 4, background: '#070f1f' } }).composite([{ input: await kecil(Math.round(n * isi)), gravity: 'centre' }]).png({ compressionLevel: 9, palette: true }).toBuffer();
  const ukuran = [16, 32, 48], png = await Promise.all(ukuran.map(kecil)); const kepala = Buffer.alloc(6 + 16 * png.length); kepala.writeUInt16LE(1, 2); kepala.writeUInt16LE(png.length, 4); let geser = kepala.length;
  png.forEach((b, i) => { const o = 6 + 16 * i; kepala.writeUInt8(ukuran[i], o); kepala.writeUInt8(ukuran[i], o + 1); kepala.writeUInt16LE(1, o + 4); kepala.writeUInt16LE(32, o + 6); kepala.writeUInt32LE(b.length, o + 8); kepala.writeUInt32LE(geser, o + 12); geser += b.length; });
  simpan('favicon.ico', Buffer.concat([kepala, ...png])); simpan('apple-touch-icon.png', await alas(180, 0.78)); simpan('ikon-96.png', await kecil(96)); simpan('ikon-192.png', await kecil(192)); simpan('ikon-512.png', await kecil(512)); simpan('ikon-512-penuh.png', await alas(512, 0.62)); console.log('ikon selesai');
}

if (semua || mau.includes('poster') || mau.includes('og')) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] });
  const h = await b.newPage({ viewport: { width: 1280, height: 720 } }); await h.goto('http://localhost:4321/'); await h.waitForFunction(() => window.nfc && document.documentElement.classList.contains('siap'));
  const potret = (a) => h.evaluate(({ ch, p, sempit, w, t }) => {
    const { stage, scenes, state } = window.nfc, dulu = state.narrow, cv = document.createElement('canvas'); cv.width = w; cv.height = t; state.narrow = sempit;
    try { stage.shoot(w, t, () => { for (let i = 0; i < 20; i++) scenes.run(ch, p, 0.1, 2); stage.hypeNow = stage.hype; }, cv.getContext('2d')); } finally { state.narrow = dulu; }
    return cv.toDataURL('image/png').split(',')[1];
  }, a).then((s) => Buffer.from(s, 'base64'));
  if (semua || mau.includes('poster')) {
    mkdirSync(new URL('poster/', pub), { recursive: true }); const stop = await h.evaluate(() => import('/src/scripts/form.ts').then((m) => m.STOPS)); let kb = 0, n = 0;
    for (const [ch, daftar] of Object.entries(stop)) { if (ch === 'taktik' || ch === 'ulang' || (hanya.length && !hanya.includes(ch))) continue; for (let i = 0; i < daftar.length; i++) for (const sempit of [false, true]) { const png = await potret({ ch, p: daftar[i][1], sempit, w: sempit ? 780 : 1600, t: sempit ? 1560 : 900 }); kb += simpan(`poster/${ch}-${i}${sempit ? '-t' : ''}.webp`, await sharp(png).webp({ quality: 68, effort: 6, smartSubsample: true }).toBuffer()); n++; } }
    console.log(n, 'poster', kb, 'KB');
  }
  if (semua || mau.includes('og')) for (const lang of ['id', 'en']) {
    const s = await h.evaluate((l) => import('/tools/og.ts').then((m) => m.og(window.nfc, l)), lang); console.log(`og-${lang}.jpg`, simpan(`og-${lang}.jpg`, await sharp(Buffer.from(s, 'base64')).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toBuffer()), 'KB');
  }
  await b.close();
}
