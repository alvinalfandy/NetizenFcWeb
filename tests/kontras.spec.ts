import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { buka, ke } from './bantu';

// Kontras teks dihitung dari piksel yang benar-benar tergambar di belakangnya, termasuk panggung 3D.
const lin = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const terang = (r: number, g: number, b: number): number => 0.2126 * lin[r]! + 0.7152 * lin[g]! + 0.0722 * lin[b]!;
for (const [w, h] of [[1280, 720], [390, 844]] as const) test(`teks terbaca di atas gambar 3D, ${w}×${h}`, async ({ page }) => {
  test.setTimeout(180_000); await page.setViewportSize({ width: w, height: h }); await buka(page); await page.addStyleTag({ content: '.papan-skor.kilat .angka { animation: none !important; }' }); const lemah = new Map<string, string>(); let baris = 0;
  const titik = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.bab')].flatMap((s) => [...new Set([...s.querySelectorAll<HTMLElement>('.fase')].flatMap((f) => { const [a, z] = f.dataset.at!.split(' ').map(Number), e = Math.min(z!, 0.98); return [a! + (e - a!) * 0.4, a! + (e - a!) * 0.88].map((v) => Number(v.toFixed(2))); }))].sort((a, b) => a - b).filter((v, i, r) => !i || v - r[i - 1]! > 0.03).map((v) => [s.dataset.bab!, v] as const)));
  for (const [babak, p] of titik) {
    await ke(page, babak, p); await page.waitForTimeout(330);
    const teks = await page.evaluate(() => {
      const out: { t: string; c: number[]; besar: boolean; r: number[] }[] = [], jalan = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (jalan.nextNode()) {
        const n = jalan.currentNode, e = n.parentElement!; if (!n.textContent!.trim() || e.closest('script, dialog, noscript, .datar-bab, .hanya-suara, .muat, #tanda, .gol-teriak')) continue;
        let o = 1; for (let x: Element | null = e; x; x = x.parentElement) { const s = getComputedStyle(x); o *= s.display === 'none' || s.visibility === 'hidden' ? 0 : Number(s.opacity); } if (o < 0.9) continue;
        const s = getComputedStyle(e), px = parseFloat(s.fontSize), g = document.createRange(); g.selectNodeContents(n);
        for (const r of g.getClientRects()) if (r.width > 4 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight) out.push({ t: n.textContent!.trim().slice(0, 40), c: s.color.match(/[\d.]+/g)!.map(Number), besar: px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700), r: [r.left, r.top, r.width, r.height].map(Math.round) });
      }
      const st = document.createElement('style'); st.id = 'sembunyi'; st.textContent = '* { color: transparent !important; text-decoration-color: transparent !important; transition: none !important; }'; document.head.append(st); return out;
    });
    const { data, info } = await sharp(await page.screenshot({ type: 'jpeg', quality: 95 })).removeAlpha().raw().toBuffer({ resolveWithObject: true }); await page.evaluate(() => document.getElementById('sembunyi')!.remove()); baris += teks.length;
    for (const x of teks) {
      const a = terang(x.c[0]!, x.c[1]!, x.c[2]!), butuh = x.besar ? 3 : 4.5, [x0, y0, lebar, tinggi] = x.r as [number, number, number, number], tepi = Math.round(tinggi * 0.14); let n = 0, kurang = 0;
      for (let y = y0 + tepi; y < y0 + tinggi - tepi; y += 2) for (let q = x0; q < x0 + lebar; q += 2) { const i = (y * info.width + q) * 3, b = terang(data[i]!, data[i + 1]!, data[i + 2]!); n++; if ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < butuh) kurang++; }
      if (n && kurang / n > 0.15) lemah.set(`${babak} "${x.t}"`, `di ${p}: ${Math.round((kurang / n) * 100)}% latarnya kurang kontras`);
    }
  }
  expect(baris).toBeGreaterThan(400); expect([...lemah].map((x) => x.join(' '))).toEqual([]);
});
