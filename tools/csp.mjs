// Jalan setelah build: pastikan sidik skrip sebaris di dist/ sama dengan yang diizinkan di vercel.json.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const url = (f) => new URL(`../${f}`, import.meta.url), sidik = new Set();
for (const f of ['index.html', 'en/index.html', '404.html']) for (const m of readFileSync(url(`dist/${f}`), 'utf8').matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/)[^>]*>([\s\S]*?)<\/script>/g)) sidik.add(`'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
const v = JSON.parse(readFileSync(url('vercel.json'), 'utf8')), h = v.headers.flatMap((x) => x.headers).find((x) => x.key === 'Content-Security-Policy');
const baru = h.value.replace(/script-src [^;]*/, `script-src 'self' ${[...sidik].sort().join(' ')}`);
if (baru !== h.value) { h.value = baru; writeFileSync(url('vercel.json'), `${JSON.stringify(v, null, 2)}\n`); console.log('vercel.json: sidik skrip diperbarui. Simpan perubahan ini bersama kode.'); if (process.env.VERCEL) { console.error('vercel.json di repo sudah basi.'); process.exit(1); } } else console.log('CSP cocok.');
