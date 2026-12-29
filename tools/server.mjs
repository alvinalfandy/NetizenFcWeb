// Penyaji lokal untuk dist/ yang meniru Vercel: header dari vercel.json, kompresi, garis miring di akhir, dan 404.
// node tools/server.mjs [port]
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';
const root = fileURLToPath(new URL('../dist/', import.meta.url)), port = Number(process.argv[2] ?? 4322);
const jenis = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.bin': 'application/octet-stream' };
const simpan = new Map(), berkas = new URL('../vercel.json', import.meta.url); let aturan = [], umur = 0;
/** Build baru bisa mengganti sidik CSP di vercel.json, jadi header dibaca ulang begitu berkasnya berubah. */
const header = () => { const m = statSync(berkas).mtimeMs; if (m !== umur) { umur = m; aturan = JSON.parse(readFileSync(berkas, 'utf8')).headers.map((h) => [new RegExp(`^${h.source}$`), h.headers]); } return aturan; };
createServer((q, s) => {
  const jalur = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(root, normalize(jalur)), status = 200; if (!f.startsWith(root.slice(0, -1))) { s.writeHead(400).end(); return; }
  if (existsSync(f) && statSync(f).isDirectory()) { if (!jalur.endsWith('/')) { s.writeHead(308, { location: `${jalur}/` }).end(); return; } f = join(f, 'index.html'); }
  if (!existsSync(f)) { f = join(root, '404.html'); status = 404; }
  const tipe = jenis[extname(f)] ?? 'application/octet-stream', kepala = { 'content-type': tipe }; for (const [r, hs] of header()) if (r.test(jalur)) for (const h of hs) kepala[h.key.toLowerCase()] = h.value;
  let isi = readFileSync(f); if (/text|json|xml|svg/.test(tipe) && /br/.test(q.headers['accept-encoding'] ?? '')) { const k = `${f}${statSync(f).mtimeMs}`; if (!simpan.has(k)) simpan.set(k, brotliCompressSync(isi, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } })); isi = simpan.get(k); kepala['content-encoding'] = 'br'; }
  kepala['content-length'] = isi.length; s.writeHead(status, kepala); s.end(q.method === 'HEAD' ? undefined : isi);
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
