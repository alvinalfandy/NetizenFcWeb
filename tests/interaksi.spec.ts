import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import tactics from '../src/data/tactics.json' with { type: 'json' };
import { copy } from '../src/i18n/copy';
import { buka, ke, kini, lebih, pantau } from './bantu';

for (const [lang, url] of [['id', '/'], ['en', '/en/']] as const) {
  test(`gulir penuh ${lang}: tanpa galat, CSP bersih, tidak bergeser mendatar`, async ({ page }) => {
    const masalah = await pantau(page);
    await buka(page, url);
    const tinggi = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < tinggi; y += 1000) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(70); }
    for (let y = tinggi; y > 0; y -= 2400) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(70); }
    expect(await lebih(page)).toBeLessThanOrEqual(0);
    expect(masalah).toEqual([]);
  });
}

test('nama pengunjung: muncul di mana-mana, disaring, dan diingat', async ({ page }) => {
  await buka(page);
  await page.fill('#nama', '<b>Budi</b>');
  await expect(page.locator('.siar-nama')).toHaveText('bBudi/b');
  await page.fill('#nama', 'Budi Santoso');
  await page.getByRole('button', { name: 'Masuk lapangan' }).click();
  await expect.poll(() => kini(page), { timeout: 9000 }).toBe('kenalan');
  await expect(page.locator('#kenalan h2')).toHaveText('Budi Santoso, nomor 99.');
  await page.reload();
  await expect(page.locator('#nama')).toHaveValue('Budi Santoso');
  await page.goto('/en/');
  await expect(page.locator('#kenalan h2')).toHaveText('Budi Santoso, number 99.');
  await page.fill('#nama', '   ');
  await expect(page.locator('#kenalan h2')).toHaveText('Alvin, number 99.');
});

test('menu: buka, tutup, lalu gulir halus ke babak', async ({ page }) => {
  await buka(page);
  const menu = page.locator('#menu');
  await page.click('#buka-menu'); await expect(menu).toBeVisible();
  await page.keyboard.press('Escape'); await expect(menu).toBeHidden();
  await page.click('#buka-menu'); await page.getByRole('button', { name: 'Tutup' }).click(); await expect(menu).toBeHidden();
  for (const b of ['pikiran', 'karier', 'kredit']) {
    await page.click('#buka-menu'); await page.click(`#menu ol a[href="#${b}"]`); await expect(menu).toBeHidden();
    await expect.poll(() => kini(page)).toBe(b);
    expect(new URL(page.url()).hash).toBe(`#${b}`);
  }
});

test('bilah komentar: saran, papan ketik, dan perintah tak dikenal', async ({ page }) => {
  await buka(page); await ke(page, 'kenalan', 0.4);
  const isi = page.locator('#perintah'), saran = page.locator('#saran'), balas = page.locator('#balas');
  await isi.click(); await expect(saran).toBeVisible(); await expect(isi).toHaveAttribute('aria-expanded', 'true');
  await isi.fill('!t'); await expect(saran.locator('li')).toHaveText(['!topskor', '!trofi', '!transfer', '!taktik']);
  await isi.press('ArrowDown'); await isi.press('ArrowDown'); await expect(isi).toHaveValue('!trofi'); await expect(isi).toHaveAttribute('aria-activedescendant', 'sr-1');
  await isi.press('Escape'); await expect(saran).toBeHidden();
  await isi.fill('!ngawur'); await isi.press('Enter'); await expect(balas).toHaveText(copy.id.ui.unknown);
  await isi.fill('!nama Siti'); await isi.press('Enter'); await expect(balas).toHaveText('Siti, 99.'); await expect(page.locator('.siar-nama')).toHaveText('Siti');
  await isi.fill('stat'); await isi.press('Enter'); await expect(balas).toHaveText('Siti: 2 gol dari 4 tembakan, nilai 8,0.');
  await expect.poll(() => kini(page), { timeout: 9000 }).toBe('statistik');
});

test('papan taktik: angka mengikuti pilihan', async ({ page }) => {
  await buka(page); await ke(page, 'taktik', 0.5);
  const angka = page.locator('#hasil dd'), catatan = page.locator('#hasil-catatan'), koma = (v: number): string => v.toFixed(1).replace('.', ',');
  for (const f of tactics.formations) {
    await page.locator(`input[name="formasi"][value="${f.k}"]`).check({ force: true });
    await expect(angka.first()).toHaveText(koma(f.s)); await expect(angka.nth(2)).toHaveText(`${koma(f.w)}%`);
  }
  await expect(catatan).toContainText('150 laga');
  for (const g of tactics.styles) {
    await page.locator(`input[name="gaya"][value="${g.k}"]`).check({ force: true });
    await expect(angka.first()).toHaveText(koma(g.s)); await expect(page.locator('#gaya-teks')).toContainText(copy.id.tactics.styles[g.k as 'balanced'][0]!);
  }
  await expect(catatan).toContainText('200 laga');
  await page.locator('input[name="fase"][value="def"]').check({ force: true });
  await page.locator('input[name="formasi"]:checked').focus(); await page.keyboard.press('ArrowLeft'); await expect(catatan).toContainText('150 laga');
});

test('replay: putar, jeda, kecepatan, kamera, lapisan, lompatan, dan pilih pemain', async ({ page }) => {
  await buka(page); await ke(page, 'ulang', 0.5);
  const waktu = page.locator('#u-waktu'), main = page.locator('#u-main'), teks = page.locator('#u-kini'), detak = (): Promise<number> => waktu.evaluate((e) => Number((e as HTMLInputElement).value));
  const laju = async (): Promise<number> => { const [a, ta] = [await detak(), Date.now()]; await page.waitForTimeout(900); return ((await detak()) - a) / ((Date.now() - ta) / 1000) / 30; };
  await main.click(); await expect(main).toHaveAttribute('aria-label', 'Jeda');
  expect(await laju()).toBeGreaterThan(1.3);
  await page.click('[data-laju="8"]'); expect(await laju()).toBeGreaterThan(5.5);
  await page.click('[data-laju="1"]'); expect(await laju()).toBeLessThan(1.5);
  await main.click(); await expect(main).toHaveAttribute('aria-label', 'Putar'); const diam = await detak(); await page.waitForTimeout(400); expect(await detak()).toBe(diam);
  await waktu.fill('3640'); await expect(teks).toHaveText('26’ Gol, Alvin'); await expect(waktu).toHaveAttribute('aria-valuetext', '26’');
  await page.click('#u-lanjut'); await expect.poll(detak).toBeGreaterThan(3650); await main.click();
  await page.click('#u-lalu'); await expect.poll(detak).toBeLessThan(3650); await main.click();
  for (const k of ['taktik', 'gawang', 'ikut', 'siaran', 'taktik']) { await page.click(`[data-kamera="${k}"]`); await expect(page.locator(`[data-kamera="${k}"]`)).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('[data-kamera][aria-pressed="true"]')).toHaveCount(1); }
  for (const l of ['pikiran', 'umpan', 'panas']) { const b = page.locator(`[data-lapis="${l}"]`); await b.click(); await expect(b).toHaveAttribute('aria-pressed', 'true'); }
  await expect(teks).toContainText('Peta panas'); for (const l of ['pikiran', 'umpan', 'panas']) await page.click(`[data-lapis="${l}"]`);
  await expect(page.locator('#kartu h3')).toHaveText('Alvin');
  // Klik pemain lain di lapangan sampai kartunya berganti.
  await page.waitForTimeout(900); let ganti = false;
  for (let y = 180; y < 520 && !ganti; y += 60) for (let x = 200; x < 1000 && !ganti; x += 70) { await page.mouse.click(x, y); ganti = (await page.locator('#kartu h3').textContent()) !== 'Alvin'; }
  expect(ganti).toBe(true);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur()); await page.keyboard.press(' '); await expect(main).toHaveAttribute('aria-label', 'Jeda'); await page.keyboard.press(' '); await expect(main).toHaveAttribute('aria-label', 'Putar');
});

test('karier: musim berganti lewat slider, tombol, dan karpet', async ({ page }) => {
  await buka(page); await ke(page, 'karier', 0.4);
  const no = page.locator('#musim-no'), poin = page.locator('#tabel td:last-child');
  await expect(page.locator('#musim-aku .besar span')).toHaveText('78');
  await page.locator('#musim').fill('7'); await expect(no).toHaveText('7'); await expect(page.locator('#musim-aku .catat')).toContainText('Hall of Fame'); await expect(page.locator('#musim-aku .lambang')).toContainText('Papua Stars');
  for (const m of ['1', '7', '12']) { await page.locator('#musim').fill(m); await expect(no).toHaveText(m); await expect(page.locator('#tabel tr')).toHaveCount(20); const p = (await poin.allTextContents()).map(Number); expect(p).toEqual([...p].sort((a, b) => b - a)); }
  await page.locator('#m-lanjut').click(); await expect(no).toHaveText('12'); await page.locator('#m-lalu').click(); await expect(no).toHaveText('11');
  const k = page.locator('#karpet'); await k.scrollIntoViewIfNeeded(); await page.waitForTimeout(700); const b = (await k.boundingBox())!; await k.click({ position: { x: b.width * 0.5, y: b.height * (2.5 / 12) } }); await expect(no).toHaveText('3');
  await k.hover({ position: { x: b.width * 0.5, y: b.height * (4.5 / 12) } }); await expect(page.locator('.karpet-kata')).toContainText('Musim 5, pekan');
});

test('statistik: peta umpan bisa berganti tim', async ({ page }) => {
  await buka(page); await ke(page, 'statistik', 0.47);
  const j = page.getByRole('button', { name: 'Jakarta Garuda' }); await j.click(); await expect(j).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('[data-tim][aria-pressed="true"]')).toHaveCount(1);
});

test('suara: mati dari awal, menyala dan mati lewat tombol', async ({ page }) => {
  const masalah = await pantau(page); await buka(page); const s = page.locator('#suara');
  await expect(s).toHaveAttribute('aria-pressed', 'false'); await s.click(); await expect(s).toHaveAttribute('aria-pressed', 'true'); await expect(s).toHaveAccessibleName(copy.id.ui.soundOn);
  await ke(page, 'mesin', 0.4); await ke(page, 'pikiran', 0.9); await page.waitForTimeout(500); await s.click(); await expect(s).toHaveAttribute('aria-pressed', 'false'); expect(masalah).toEqual([]);
});

test('kartu pemain: terunduh sebagai JPG 1080×1350', async ({ page }) => {
  const masalah = await pantau(page); await buka(page); await page.fill('#nama', 'Dewi Ayu'); await ke(page, 'kredit', 0.9);
  // Tulisan "tersimpan" hanya tampil 2,6 detik, jadi ditunggu bersamaan dengan unduhannya.
  const [d] = await Promise.all([page.waitForEvent('download'), expect(page.locator('#simpan-kartu')).toHaveText('Kartu tersimpan'), page.click('#simpan-kartu')]); expect(d.suggestedFilename()).toBe('netizen-fc-dewi-ayu.jpg');
  const isi = await readFile(await d.path()), m = await sharp(isi).metadata(); expect([m.format, m.width, m.height]).toEqual(['jpeg', 1080, 1350]); expect(isi.length).toBeGreaterThan(60_000);
  await expect(page.locator('#simpan-kartu')).toHaveText('Simpan kartu pemain'); expect(masalah).toEqual([]);
});

test('ganti bahasa bolak-balik', async ({ page }) => {
  await buka(page); await expect(page.locator('html')).toHaveAttribute('lang', 'id'); await page.click('.alat-bahasa');
  await expect(page).toHaveURL(/\/en\/$/); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); await expect(page.locator('h1')).toContainText('From the'); await page.click('.alat-bahasa'); await expect(page).toHaveURL(/4322\/$/);
});
