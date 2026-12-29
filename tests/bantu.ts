import type { Page } from '@playwright/test';

/** Alamat yang harus tertulis di canonical, sitemap, robots, dan gambar bagikan. */
export const SITUS = 'https://www.netizenfc.web.id';

/** Kumpulkan semua masalah halaman: error konsol, pelanggaran CSP, dan berkas yang hilang. */
export async function pantau(page: Page): Promise<string[]> {
  const masalah: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) masalah.push(`konsol ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => masalah.push(`galat: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400) masalah.push(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => addEventListener('securitypolicyviolation', (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`)));
  return masalah;
}

/** Buka halaman dan tunggu panggung 3D (atau gambar cadangannya) tampil. */
export async function buka(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.waitForSelector('html.siap', { state: 'attached', timeout: 30_000 });
}

/** Lompat langsung ke dalam satu babak; `dalam` 0..1. */
export async function ke(page: Page, babak: string, dalam = 0.5): Promise<void> {
  await page.evaluate(([id, p]) => {
    const el = document.querySelector<HTMLElement>(`[data-bab="${id}"]`)!, datar = el.classList.contains('datar-bab');
    const atas = el.getBoundingClientRect().top + scrollY, vh = document.querySelector<HTMLElement>('.pin')!.clientHeight;
    scrollTo(0, atas + (el.offsetHeight - (datar ? 0 : vh)) * p);
  }, [babak, dalam] as const);
  await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok)))));
}

export const kini = (page: Page): Promise<string | undefined> => page.evaluate(() => document.body.dataset.kini);
export const lebih = (page: Page): Promise<number> => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
