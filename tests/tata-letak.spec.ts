import { expect, test } from '@playwright/test';
import { buka, ke } from './bantu';

// Gerak dikurangi: tiap babak langsung diam di tempatnya, jadi semua ukuran bisa diperiksa cepat.
test.use({ contextOptions: { reducedMotion: 'reduce' } });
const UKURAN = [[360, 740], [390, 844], [768, 1024], [820, 1180], [844, 390], [1024, 768], [1366, 640], [1440, 900], [1920, 1080]] as const;

for (const [w, h] of UKURAN) for (const url of [390, 844, 1366].includes(w) ? ['/', '/en/'] : ['/']) {
  test(`${w}×${h} ${url}: tidak ada teks yang bertumpuk atau keluar layar`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(() => localStorage.setItem('nfc-nama', 'Mas Bro Gaming'));
    await buka(page, url);
    const titik = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.bab')].flatMap((b) => {
      // Awal, tengah, dan akhir tiap tulisan, karena yang bertumpuk biasanya justru saat berganti.
      const p = [...b.querySelectorAll<HTMLElement>('.fase')].flatMap((f) => { const [a, z] = f.dataset.at!.split(' ').map(Number); return [a! + 0.012, (a! + z!) / 2, Math.min(z!, 0.98) - 0.012]; });
      return [...new Set(p.map((v) => v.toFixed(2)))].map((v) => [b.dataset.bab!, Number(v)] as const);
    }));
    const masalah: string[] = [];
    for (const [babak, p] of titik) {
      await ke(page, babak, p);
      masalah.push(...(await page.evaluate(([id, dalam]) => {
        const out: string[] = [], sel = '.hero, .hero-catatan, .gulir, .kata, .ukur, .fakta, .ekor-kata, .pilihan, .gol-teriak, .gol-nama, .gol ul, .taktik-kepala, .taktik-kendali, .taktik-hasil, .sim-judul, .aksi, .ulang-kepala, .kartu, .ulang-bawah, .xg, .banding, .seribu li, .tek-judul, .lapis, .sidik, .akhir-kiri, .akhir-kanan';
        const tampak = (e: Element): boolean => { for (let x: Element | null = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.5) return false; } return true; };
        const kotak = (e: Element): DOMRect | null => { const r: DOMRect[] = []; const jalan = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (jalan.nextNode()) { const n = jalan.currentNode, ibu = n.parentElement!; if (!n.textContent!.trim() || ibu.closest('.hanya-suara') || !tampak(ibu)) continue; const g = document.createRange(); g.selectNodeContents(n); const gulung = ibu.closest('.tab, .ulang-tombol, .gulung'); for (const q of g.getClientRects()) { const b = gulung && gulung.scrollWidth > gulung.clientWidth + 2 ? gulung.getBoundingClientRect() : q; r.push(new DOMRect(Math.max(b.x, q.x), q.y, Math.max(0, Math.min(b.right, q.right) - Math.max(b.x, q.x)), q.height)); } } const ada = r.filter((q) => q.width > 1); if (!ada.length) return null; const x0 = Math.min(...ada.map((q) => q.left)), y0 = Math.min(...ada.map((q) => q.top)), x1 = Math.max(...ada.map((q) => q.right)), y1 = Math.max(...ada.map((q) => q.bottom)); return new DOMRect(x0, y0, x1 - x0, y1 - y0); };
        const nama = (e: Element): string => `.${String(e.className).replace(/ (fase|on|kiri|kanan)/g, '').trim().replace(/ /g, '.')}`;
        const blok = [...document.querySelectorAll(`.bab .fase.on:is(${sel}), .bab .fase.on :is(${sel})`)].concat([...document.querySelectorAll('.papan-skor, .alat, .siar')]).filter(tampak).map((e) => [nama(e), kotak(e), e] as const).filter((b) => b[1]) as [string, DOMRect, Element][];
        for (const [n, r] of blok) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`${id} ${dalam} ${n} keluar layar [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.right)},${Math.round(r.bottom)}]`);
        for (let i = 0; i < blok.length; i++) for (let j = i + 1; j < blok.length; j++) { const [a, r, x] = blok[i]!, [b, s, y] = blok[j]!; if (x.contains(y) || y.contains(x) || `${a}${b}` === '.gol-teriak.gol-nama') continue; // nama pencetak gol sengaja menempel di bawah GOOOOAL
          const dx = Math.min(r.right, s.right) - Math.max(r.left, s.left), dy = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if (dx > 3 && dy > 5) out.push(`${id} ${dalam} ${a} menimpa ${b} (${Math.round(dx)}×${Math.round(dy)})`); }
        return out;
      }, [babak, p] as const)));
    }
    // Babak datar: tidak ada teks yang terpotong tepi layar.
    for (const id of ['karier', 'perjalanan', 'rencana']) {
      await ke(page, id, 0.5); await page.waitForTimeout(80);
      masalah.push(...(await page.evaluate((b) => { const out: string[] = [], t = document.createTreeWalker(document.getElementById(b)!, NodeFilter.SHOW_TEXT); while (t.nextNode()) { const n = t.currentNode, i = n.parentElement!; if (!n.textContent!.trim() || i.closest('.gulung')) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1)) out.push(`${b} "${n.textContent!.trim().slice(0, 30)}" keluar layar ${Math.round(r.left)}..${Math.round(r.right)}`); } return out; }, id)));
    }
    expect(masalah).toEqual([]);
  });
}
