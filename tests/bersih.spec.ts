// Isi dist/ yang akan terbit: tidak ada data internal, tautan ke repo privat, atau peta sumber.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const akar = join(import.meta.dirname, '..', 'dist'), isi = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? isi(join(d, e.name)) : [join(d, e.name)]));
const LARANGAN: [string, RegExp][] = [
  ['jalur komputer', /[A-Za-z]:[\\/](?:Users|NETIZEN|Windows)|\/Users\/|\/home\/\w/], ['peta sumber', /sourceMappingURL/], ['alamat email', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ['kunci atau sandi', /api[_-]?key|secret|passw|private key|DATABASE_URL|postgres:\/\/|sk-[A-Za-z0-9]{16}|gh[pousr]_[A-Za-z0-9]{20}|AKIA[0-9A-Z]{16}|AIza[\w-]{30}/i], ['variabel lingkungan', /process\.env|import\.meta\.env\./], ['alamat lokal', /localhost|127\.0\.0\.1/], ['repo privat', /github\.com\/[\w-]+\/[\w-]+/], ['basis data', /\.sqlite|netizenfc\.db/], ['sisa kerja', /\b(?:TODO|FIXME|HACK)\b|\bdebugger\b|console\.debug/],
];

test('isi dist bersih dari data internal', async () => {
  const semua = isi(akar), temuan: string[] = []; expect(semua.length).toBeGreaterThan(60);
  for (const f of semua) {
    const nama = relative(akar, f).replaceAll('\\', '/'); if (/\.(map|ts|astro|env|db|sqlite|log)$/.test(nama)) temuan.push(`${nama} tidak boleh ikut terbit`);
    if (/\.(html|js|css|json|svg|xml|txt|webmanifest)$/.test(nama)) { const t = readFileSync(f, 'utf8'); for (const [apa, pola] of LARANGAN) { const m = pola.exec(t); if (m) temuan.push(`${nama}: ${apa} (${m[0]})`); } }
    if (/\.(webp|png|jpg)$/.test(nama)) { const m = await sharp(f).metadata(); if (m.exif || m.xmp || m.iptc) temuan.push(`${nama}: gambar membawa metadata`); }
  }
  expect(temuan).toEqual([]); expect(semua.reduce((n, f) => n + statSync(f).size, 0) / 1048576, 'ukuran total, MB').toBeLessThan(12);
});
