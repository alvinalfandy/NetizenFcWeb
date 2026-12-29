import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { buka, ke } from './bantu';

test.use({ contextOptions: { reducedMotion: 'reduce' } });
// axe tidak bisa melihat gambar WebGL. Untuk dua babak berteks gelap di atas gambar terang, kontrasnya diperiksa kontras.spec.ts dari piksel.
const periksa = async (page: Page, nama: string): Promise<string[]> => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).disableRules(/^(mesin|taktik)/.test(nama) ? ['color-contrast'] : []).analyze()).violations.flatMap((v) => v.nodes.map((n) => `${nama}: ${v.id} [${v.impact}] ${n.target.join(' ')} | ${n.failureSummary?.split('\n')[1]?.trim()}`));
const TITIK: [string, number][] = [['awal', 0], ['kenalan', 0.12], ['kenalan', 0.4], ['mesin', 0.3], ['mesin', 0.75], ['pikiran', 0.1], ['pikiran', 0.46], ['pikiran', 0.94], ['taktik', 0.5], ['laga', 0.2], ['laga', 0.93], ['ulang', 0.5], ['karier', 0.3], ['karier', 0.7], ['statistik', 0.2], ['statistik', 0.47], ['statistik', 0.85], ['teknologi', 0.22], ['teknologi', 0.93], ['perjalanan', 0.5], ['rencana', 0.5], ['kredit', 0.25], ['kredit', 0.9]];

for (const [nama, w, h, url] of [['desktop', 1280, 720, '/'], ['ponsel', 390, 844, '/en/']] as const) test(`axe di semua babak, ${nama} ${url}`, async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: w, height: h }); await buka(page, url); const temuan: string[] = [];
  for (const [b, p] of TITIK) {
    await ke(page, b, p); if (b === 'taktik') await page.locator('input[name="gaya"][value="counter"]').check({ force: true }); if (b === 'ulang') { await page.click('[data-kamera="ikut"]'); await page.click('[data-kamera="siaran"]'); }
    temuan.push(...(await periksa(page, `${b} ${p}`)));
  }
  await ke(page, 'awal', 0); await page.click('#buka-menu'); temuan.push(...(await periksa(page, 'menu'))); await page.keyboard.press('Escape');
  await ke(page, 'kenalan', 0.4); await page.locator('#perintah').focus(); temuan.push(...(await periksa(page, 'saran')));
  expect([...new Set(temuan.map((t) => t.replace(/^[^:]*: /, '')))]).toEqual([]);
});

test('axe di halaman 404', async ({ page }) => { await page.goto('/tidak-ada/'); expect(await periksa(page, '404')).toEqual([]); });

test('papan ketik: tiap kontrol yang mendapat fokus terlihat dan punya nama', async ({ page }) => {
  await buka(page); const jejak: string[] = [], masalah: string[] = [];
  for (let i = 0; i < 110; i++) {
    await page.keyboard.press('Tab');
    const lihat = () => page.evaluate(() => { const e = document.activeElement as HTMLElement; if (!e || e === document.body) return null; const q = e.getBoundingClientRect(), f = e.closest('.fase'), gaya = getComputedStyle(e), sebelah = e.nextElementSibling ? getComputedStyle(e.nextElementSibling) : null; return { nama: `${e.tagName}#${e.id || e.getAttribute('name') || e.className}=${(e as HTMLInputElement).value ?? ''}${(e.textContent ?? '').trim().slice(0, 18)}`, label: e.getAttribute('aria-label') || e.textContent?.trim() || (e as HTMLInputElement).labels?.[0]?.textContent?.trim() || '', terlihat: q.width > 0 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth && (!f || f.classList.contains('on')), cincin: gaya.outlineStyle !== 'none' || gaya.boxShadow !== 'none' || (sebelah?.boxShadow ?? 'none') !== 'none' || !!e.closest('.siar, .gabung') }; });
    // Pindah babak butuh beberapa bingkai; di komputer yang sibuk bisa lebih lama.
    let r = await lihat(); for (let k = 0; k < 20 && r && !r.terlihat; k++) { await page.waitForTimeout(75); r = await lihat(); }
    if (!r) break; jejak.push(r.nama); if (!r.label) masalah.push(`${r.nama} tanpa nama`); if (!r.terlihat) masalah.push(`${r.nama} tidak terlihat`); if (!r.cincin) masalah.push(`${r.nama} tanpa tanda fokus`);
  }
  expect(jejak.length).toBeGreaterThan(30); expect(jejak.at(-1)).toContain('dev'); expect(masalah).toEqual([]);
});
