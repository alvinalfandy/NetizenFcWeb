import { chromium, expect, test } from '@playwright/test';
import sharp from 'sharp';
import { copy } from '../src/i18n/copy';
import { buka, ke, pantau, SITUS } from './bantu';

test('tanpa WebGL: gambar diam, papan taktik dan replay 2D, kartu tetap terunduh', async ({ page }) => {
  const masalah = await pantau(page); const unduh: string[] = []; page.on('request', (r) => { if (/stage\.|arena\./.test(r.url())) unduh.push(r.url()); });
  await buka(page, '/?tanpa3d'); await expect(page.locator('html')).toHaveClass(/tanpa/); expect(unduh, 'Three.js tidak perlu diunduh').toEqual([]);
  await ke(page, 'mesin', 0.7); await expect.poll(() => page.locator('#poster').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('/poster/mesin-1'); await expect(page.locator('[data-ukur="2"]')).not.toHaveText('0');
  await ke(page, 'taktik', 0.5); await expect(page.locator('.datar2d')).toBeVisible();
  await ke(page, 'ulang', 0.5); await page.click('#u-main'); const t = page.locator('#u-waktu'), a = Number(await t.inputValue()); await expect.poll(async () => Number(await t.inputValue())).toBeGreaterThan(a + 30); await page.click('#u-main');
  await ke(page, 'statistik', 0.9); await expect(page.locator('.seribu')).toBeVisible();
  await ke(page, 'kredit', 0.9); const [d] = await Promise.all([page.waitForEvent('download'), page.click('#simpan-kartu')]); expect(d.suggestedFilename()).toBe('netizen-fc-alvin.jpg'); expect(masalah).toEqual([]);
});

test('tanpa kartu grafis: WebGL ada tapi digambar prosesor, jadi halaman memakai gambar diam', async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    const page = await b.newPage({ viewport: { width: 1280, height: 720 } }), masalah = await pantau(page), unduh: string[] = []; page.on('request', (r) => { if (/(stage|arena|scenes|flat2d)\.|laga\.bin/.test(r.url())) unduh.push(r.url()); });
    await buka(page, 'http://127.0.0.1:4322/'); await expect(page.locator('html')).toHaveClass(/tanpa/); expect(unduh, 'panggung 3D dan rekaman tidak diunduh sebelum digulir').toEqual([]);
    expect(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')), 'WebGL sebenarnya bisa dibuka').toBe(true);
    await ke(page, 'mesin', 0.7); await expect.poll(() => page.locator('#poster').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('/poster/mesin-1'); await ke(page, 'taktik', 0.5); await expect(page.locator('.datar2d')).toBeVisible();
    expect(unduh.filter((u) => /stage|arena|scenes/.test(u)), 'Three.js tidak perlu diunduh').toEqual([]); expect(masalah).toEqual([]);
  } finally { await b.close(); }
});

test('WebGL gagal dibuka: halaman pindah ke gambar diam', async ({ page }) => {
  const galat: string[] = []; page.on('pageerror', (e) => galat.push(e.message));
  await page.addInitScript(() => { const asli = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, ...a: unknown[]) => unknown; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, jenis: string, ...a: unknown[]) { return /webgl/.test(jenis) ? null : asli.call(this, jenis, ...a); } as never; });
  await buka(page); await expect(page.locator('html')).toHaveClass(/tanpa/); await ke(page, 'mesin', 0.7); await expect.poll(() => page.locator('#poster').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('/poster/mesin-1'); await ke(page, 'taktik', 0.5); await expect(page.locator('.datar2d')).toBeVisible(); expect(galat).toEqual([]);
});

test('kartu grafis terputus di tengah jalan: halaman tetap jalan', async ({ page }) => {
  const galat: string[] = []; page.on('pageerror', (e) => galat.push(e.message));
  await buka(page); await expect(page.locator('html')).not.toHaveClass(/tanpa/); await ke(page, 'ulang', 0.5);
  await page.evaluate(() => (document.getElementById('panggung') as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(page.locator('html')).toHaveClass(/tanpa/); await expect(page.locator('.datar2d')).toBeVisible(); await page.click('#u-main'); const t = page.locator('#u-waktu'), a = Number(await t.inputValue()); await expect.poll(async () => Number(await t.inputValue())).toBeGreaterThan(a + 20); expect(galat).toEqual([]);
});

test('skrip utama gagal terunduh: halaman kembali ke versi baca', async ({ page }) => {
  await page.route(/\/_a\/Situs.*\.js/, (r) => r.abort()); await page.goto('/'); await expect(page.locator('html')).not.toHaveClass(/js|gl/);
  for (const s of [copy.id.hero.p, copy.id.engine.p, copy.id.tactics.p, copy.id.stats.c[1]!, copy.id.credits.status]) await expect(page.getByText(s.slice(0, 40)).first()).toBeVisible();
  await expect(page.locator('#buka-menu')).toBeHidden();
});

test('bagian yang dimuat belakangan gagal sekali: dicoba lagi', async ({ page }) => {
  const galat: string[] = []; page.on('pageerror', (e) => galat.push(e.message)); const mulai: Record<string, number> = {}, lolos = new Set<string>();
  await page.route(/\/_a\/(stage|pages-ui)\..*\.js/, (r) => { const n = /(stage|pages-ui)/.exec(r.request().url())![1]!; mulai[n] ??= Date.now(); if (Date.now() - mulai[n]! < 800) return r.abort(); lolos.add(n); return r.continue(); });
  await buka(page); await expect(page.locator('html')).not.toHaveClass(/tanpa/); await ke(page, 'karier', 0.4); await expect.poll(() => [...lolos].sort()).toEqual(['pages-ui', 'stage']); await expect.poll(() => page.locator('.karpet canvas').evaluate((c) => (c as HTMLCanvasElement).width)).toBeGreaterThan(300); expect(galat).toEqual([]);
});

test.describe('gerak dikurangi', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('semua babak lewat menu, tanpa animasi', async ({ page }) => {
    const masalah = await pantau(page); await buka(page); await expect(page.locator('html')).toHaveClass(/tenang/);
    const babak = await page.locator('#menu ol a').evaluateAll((a) => a.map((x) => (x as HTMLAnchorElement).hash.slice(1))); expect(babak).toHaveLength(12);
    for (const b of babak) { await page.click('#buka-menu'); await page.click(`#menu ol a[href="#${b}"]`); await expect.poll(() => page.evaluate(() => document.body.dataset.kini)).toBe(b); await expect(page.locator(`#${b} .judul:visible, #${b} .sim-judul:visible`).first()).toBeInViewport(); }
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0); expect(masalah).toEqual([]);
  });
  test('semua perintah komentar mendarat di babaknya', async ({ page }) => {
    await buka(page); const isi = page.locator('#perintah');
    for (const [k, [tujuan, jawab]] of Object.entries(copy.id.cmd)) {
      await ke(page, 'kenalan', 0.4); await isi.fill(k); await isi.press('Enter'); await expect(page.locator('#balas')).toHaveText(jawab.replaceAll('{n}', 'Alvin'));
      if (tujuan) await expect.poll(() => page.evaluate(() => document.body.dataset.kini), { message: k }).toBe(tujuan === 'klasemen' ? 'karier' : tujuan);
      if (tujuan === 'klasemen') await expect(page.locator('#musim-no')).toBeInViewport();
    }
  });
});

test.describe('tanpa JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const [lang, url] of [['id', '/'], ['en', '/en/']] as const) test(`isi lengkap terbaca (${lang})`, async ({ page }) => {
    await page.goto(url); const c = copy[lang];
    for (const s of [c.hero.p, c.intro.p, c.engine.p, c.mind.c[1]!, c.tactics.p, c.sim.words[0]![1]!.replace('{n}', 'Alvin'), c.replay.p, c.career.note, c.stats.c[1]!, c.tech.end[1]!, c.journey.p, c.roadmap.benchP, c.credits.status]) await expect(page.getByText(s.slice(0, 40)).first()).toBeVisible();
    for (const s of ['#buka-menu', '#suara', '#siar', '#gabung', '#u-main', '#pilih-formasi', '#simpan-kartu', '#musim']) await expect(page.locator(s)).toBeHidden();
    await expect(page.locator('.alat-bahasa')).toBeVisible(); await expect(page.locator('.dev')).toBeVisible();
  });
});

test('halaman 404 dua bahasa', async ({ page }) => {
  for (const [url, lang, pulang] of [['/tidak-ada/', 'id', '/'], ['/en/nothing-here/', 'en', '/en/']] as const) {
    const r = await page.goto(url); expect(r!.status()).toBe(404); await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.locator('h1')).toHaveText('Offside.'); await expect(page.getByText(copy[lang].notfound.p)).toBeVisible(); await page.getByRole('link', { name: copy[lang].notfound.back }).click(); await expect(page).toHaveURL(`http://127.0.0.1:4322${pulang}`);
  }
});

test('SEO: meta, bahasa, gambar bagikan, sitemap, dan robots', async ({ page, request }) => {
  const ambil = async (u: string): Promise<string> => { const r = await request.get(u); expect(r.status(), u).toBe(200); return r.text(); };
  expect(await ambil('/robots.txt')).toContain(`Sitemap: ${SITUS}/sitemap-index.xml`); expect(await ambil('/sitemap-index.xml')).toContain(`${SITUS}/sitemap-0.xml`); const peta = await ambil('/sitemap-0.xml'); for (const u of [`${SITUS}/`, `${SITUS}/en/`]) expect(peta).toContain(`<loc>${u}</loc>`); expect(peta).not.toContain('404');
  for (const [lang, url] of [['id', '/'], ['en', '/en/']] as const) {
    await page.goto(url); const isi = (s: string, a = 'content'): Promise<string | null> => page.locator(s).getAttribute(a);
    expect(await page.title()).toBe(copy[lang].meta.title); const d = (await isi('meta[name="description"]'))!; expect(d.length).toBeGreaterThan(70); expect(d.length).toBeLessThan(165);
    expect(await isi('link[rel="canonical"]', 'href')).toBe(`${SITUS}${url}`); for (const h of ['id', 'en', 'x-default']) await expect(page.locator(`link[hreflang="${h}"][rel="alternate"]`)).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1); const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!); expect(ld['@graph'].map((g: { '@type': string }) => g['@type'])).toEqual(['WebSite', 'VideoGame', 'Person']); expect(ld['@graph'][0].url).toBe(`${SITUS}/`);
    const ikon = await sharp(await (await request.get((await isi('link[rel="icon"][type="image/png"]', 'href'))!)).body()).metadata(); expect([ikon.format, ikon.width, ikon.height], 'ikon untuk hasil pencarian: PNG, kelipatan 48').toEqual(['png', 96, 96]);
    const og = (await isi('meta[property="og:image"]'))!.replace(SITUS, ''), m = await sharp(await (await request.get(og)).body()).metadata(); expect([m.width, m.height]).toEqual([1200, 630]); expect(await isi('meta[property="og:image:alt"]')).toBeTruthy();
  }
  const w = JSON.parse(await ambil('/site.webmanifest')) as { icons: { src: string }[] }; for (const i of w.icons) expect((await request.get(i.src)).status(), i.src).toBe(200);
});

test('semua tautan dan berkas yang dirujuk ada', async ({ page, request }) => {
  const luar = new Set<string>();
  for (const url of ['/', '/en/', '/tidak-ada/']) {
    await page.goto(url); const { jangkar, dalam, keluar } = await page.evaluate(() => { const a = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')], b = [...document.querySelectorAll<HTMLElement>('link[href], script[src], img[src]')].map((e) => e.getAttribute('href') ?? e.getAttribute('src')!); return { jangkar: a.filter((x) => x.getAttribute('href')!.startsWith('#')).map((x) => x.hash.slice(1)).filter((h) => !document.getElementById(h)), dalam: [...a.filter((x) => x.origin === location.origin).map((x) => x.pathname), ...b.filter((x) => x.startsWith('/'))], keluar: a.filter((x) => x.origin !== location.origin).map((x) => x.href) }; });
    expect(jangkar, `jangkar mati di ${url}`).toEqual([]); for (const u of new Set(dalam)) if (u !== '/tidak-ada/') expect((await request.get(u)).status(), u).toBe(200); keluar.forEach((k) => luar.add(k));
  }
  expect([...luar]).toEqual(['https://alvinalfandy.dev/']);
});
