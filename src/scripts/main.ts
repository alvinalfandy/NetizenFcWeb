// Titik mulai halaman: gulir, babak, papan skor, lalu panggung 3D yang dimuat belakangan.
import Lenis from 'lenis';
import { rest } from '../stage/math';
import { clockAt, M, scoreAt } from '../stage/ticks';
import { calm, num, setName, state, T } from './state';
import type { Flat2D } from './flat2d';
import { type Item, type Option, rank, STOPS, stopOf } from './form';
import type { Scenes } from './scenes';
import type { Stage } from '../stage/stage';
import MO from '../data/moments.json';
import { setupBar } from './bar';
import { setupTactics } from './tactics-ui';
import { setupReplay } from './replay-ui';
import { LUNAK, penggambar } from './grafis';

const root = document.documentElement, $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
const gl = root.classList.contains('gl'), moments = { before: MO.before, umpan: MO.umpan };
interface Chapter { el: HTMLElement; key: string; flat: boolean; top: number; h: number; phases: { el: HTMLElement; a: number; b: number; on: boolean }[]; p: number }
const chapters: Chapter[] = [...document.querySelectorAll<HTMLElement>('[data-bab]')].map((el) => ({ el, key: el.dataset.bab!, flat: el.classList.contains('datar-bab'), top: 0, h: 0, p: 0, phases: [...el.querySelectorAll<HTMLElement>('.fase')].map((f) => { const [a, b] = f.dataset.at!.split(' ').map(Number); return { el: f, a: a!, b: b!, on: f.classList.contains('on') }; }) }));
let vh = innerHeight;
export const lenis = calm ? null : new Lenis({ lerp: 0.105, wheelMultiplier: 0.95, touchMultiplier: 1.2, prevent: (n) => n.closest?.('.menu, .gulung') !== null });

function measure(): void { lines(); vh = document.querySelector<HTMLElement>('.pin')?.clientHeight ?? innerHeight; state.narrow = innerWidth < 721 || innerWidth / innerHeight < 0.85; const y = scrollY; for (const c of chapters) { const r = c.el.getBoundingClientRect(); c.top = r.top + y; c.h = r.height; } stage?.resize(); flat?.resize(); }
/** Hitung tinggi asli satu bagian datar. Sebelum ini tingginya perkiraan, jadi letak babak di bawahnya belum pasti. */
const datar = chapters.filter((c) => c.flat).map((c) => c.el), bentang = (el: HTMLElement): void => { if (el.classList.contains('utuh')) return; el.classList.add('utuh'); void el.offsetHeight; };
// Dimuat ulang atau kembali dari halaman lain: peramban mengembalikan posisi gulir, jadi tinggi aslinya harus sudah ada.
if ((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type !== 'navigate') datar.forEach(bentang);
/** Gulir ke babak; `at` = seberapa dalam (0..1) supaya mendarat saat teksnya sudah ada. */
export function go(id: string, at = -1, slow = false): void {
  const el = document.getElementById(id); if (!el) return; if (datar.some((x) => !x.classList.contains('utuh'))) { datar.forEach(bentang); measure(); } const c = chapters.find((x) => x.key === id && x.el === el), y = c && !c.flat ? c.top + (c.h - vh) * (at >= 0 ? at : (c.phases[0]?.a ?? 0) + 0.03) : el.getBoundingClientRect().top + scrollY - (c ? 0 : 90);
  if (lenis) lenis.scrollTo(y, { duration: slow ? 3.4 : Math.min(2.2, 0.8 + Math.abs(y - scrollY) / 14000), easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), force: true }); else scrollTo({ top: y, behavior: 'auto' });
}
document.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest?.('a[href^="#"]') as HTMLAnchorElement | null; if (!a || a.classList.contains('lewati')) return; const id = a.hash.slice(1); if (!document.getElementById(id)) return; e.preventDefault(); ($('menu') as HTMLDialogElement).close(); lenis?.start(); go(id); history.replaceState(null, '', a.hash); const t = document.getElementById(id)!; t.tabIndex = -1; t.focus({ preventScroll: true }); });

/** Judul babak melebar saat muncul. Barisnya dikunci pada lebar akhir supaya kata tidak melompat ke baris lain. Judul di babak lain menunggu sampai tampil, supaya halaman tidak menghitung semuanya di awal. */
const heads = [...document.querySelectorAll<HTMLElement>('.bab .fase:not(.hero) .judul, .bab .judul.fase')].map((h) => ({ h, fase: h.closest<HTMLElement>('.fase')!, lama: true, src: [...h.childNodes].map((n) => n.cloneNode(true)) })); let lineKey = '';
let fontsIn = false;
function lines(force = false): void {
  if (!fontsIn) return; const key = `${innerWidth}x${innerHeight}`; if (key === lineKey && !force) return; lineKey = key;
  for (const q of heads) q.lama = true; susun(heads.filter((q) => q.fase.classList.contains('on')));
}
/** Dipanggil tepat sebelum satu bagian tampil. Judulnya kembali rapat dulu, supaya tetap melebar saat muncul. */
function siapkan(fase: HTMLElement): void { const daftar = fontsIn ? heads.filter((q) => q.lama && q.fase === fase) : []; if (!daftar.length) return; susun(daftar); for (const { h } of daftar) { h.style.transition = 'none'; void h.offsetWidth; h.style.transition = ''; } }
function susun(daftar: typeof heads): void {
  for (const q of daftar) q.lama = false; const all = daftar.map(({ h, src }) => {
    const words = src.flatMap((n) => (n instanceof HTMLElement ? [n.cloneNode(true) as HTMLElement] : n.textContent!.split(/(\s+)/).filter(Boolean).map((w) => (w.trim() ? Object.assign(document.createElement('span'), { textContent: w }) : ' ')))); for (const w of words) if (w instanceof HTMLElement && w.dataset.nama !== undefined) w.textContent = state.name;
    h.style.cssText = 'transition:none;font-stretch:74%'; h.replaceChildren(...words); return { h, words };
  });
  const rows = all.map(({ words }) => { const out: (HTMLElement | string)[][] = []; let y = -1e9; for (const w of words) { if (w instanceof HTMLElement) { const top = w.getClientRects()[0]?.top ?? y; if (Math.abs(top - y) > 8) { out.push([]); y = top; } } out[out.length - 1]?.push(w); } return out; });
  all.forEach(({ h }, i) => { h.replaceChildren(...rows[i]!.map((r) => { const s = document.createElement('span'); s.className = 'baris'; for (const w of r) s.append(w instanceof HTMLElement && w.dataset.nama === undefined ? w.textContent! : w); return s; })); });
  // Nama yang sangat lebar mengecilkan judulnya, bukan keluar layar.
  const fit = all.map(({ h }) => (h.scrollWidth > h.clientWidth + 1 ? parseFloat(getComputedStyle(h).fontSize) * (h.clientWidth / h.scrollWidth) : 0)); all.forEach(({ h }, i) => { h.style.cssText = fit[i] ? `font-size:${fit[i]!.toFixed(1)}px` : ''; });
}

// Kontrol yang sedang tidak tampil: begitu mendapat fokus, halaman pergi ke tempatnya.
document.addEventListener('focusin', (e) => { const f = (e.target as HTMLElement).closest?.<HTMLElement>('.bab .fase'); if (!f || f.classList.contains('on')) return; const c = chapters.find((x) => x.el.contains(f))!, q = c.phases.find((x) => x.el === f)!; go(c.key, q.a + Math.min(0.06, (q.b - q.a) / 2)); });

// --- Panggung ---
let stage: Stage | null = null, flat: Flat2D | null = null, scenes: Scenes | null = null, shown = 'awal', shownP = 0, wiping = 0;
const JUMPS = new Set(['kenalan>mesin', 'pikiran>taktik', 'taktik>laga', 'statistik>teknologi']);
const layar = document.querySelector<HTMLElement>('.layar')!, tabir = document.querySelector<HTMLElement>('.tabir')!;
const wipe = document.createElement('div'); wipe.className = 'sapu'; wipe.setAttribute('aria-hidden', 'true'); wipe.innerHTML = '<i></i><i></i><i></i>'; document.querySelector('.layar')!.append(wipe);
function toScene(key: string, now: number): void {
  if (shown === key) return; const k = `${shown}>${key}`, r = `${key}>${shown}`;
  if (calm || !JUMPS.has(k) && !JUMPS.has(r)) { shown = key; return; }
  if (!wiping) { wiping = now; wipe.classList.toggle('balik', JUMPS.has(r)); wipe.classList.remove('jalan'); void wipe.offsetWidth; wipe.classList.add('jalan'); } else if (now - wiping > 300) shown = key;
}
function veil(): void {
  const m = state.narrow, r = state.replay, still = shown === 'ulang' && !r.playing && r.tick < 60;
  layar.classList.toggle('putih', shown === 'taktik' && !m); layar.classList.toggle('hijau', shown === 'mesin');
  const dir = shown === 'ulang' ? (m ? 180 : 156) : m ? 0 : ({ awal: 78, kredit: 0, statistik: 64, pikiran: 96 } as Record<string, number>)[shown] ?? (shown === 'kenalan' && shownP > 0.5 && shownP < 0.76 ? -24 : 24);
  tabir.style.setProperty('--arah', `${dir}deg`); tabir.style.setProperty('--tabir', String(shown === 'ulang' ? (still ? 0.9 : m ? 0 : 0.12) : m ? (['taktik', 'teknologi'].includes(shown) ? 0 : 0.94) : VEIL[shown] ?? 0.5));
}
/** Seberapa gelap tabir di belakang teks, per babak. */
const VEIL: Record<string, number> = { awal: 0.92, kenalan: 0.62, mesin: 1, pikiran: 0.55, taktik: 1, laga: 0.35, ulang: 0.15, statistik: 0.35, teknologi: 0, kredit: 0.75 };

// --- Papan skor ---
const jam = $('jam'), sa = $('skor-a'), sb = $('skor-b'), papan = $('papan'); let shownClock = 0, lastScore = '', lastClock = '';
/** Laga jalan terus selama pengunjung membaca: gol Jakarta menit 87 masuk di tengah babak karier. */
const RUN: Record<string, [number, number]> = { karier: [10730, 13750], statistik: [13750, 14500], teknologi: [14500, 14900], perjalanan: [14900, 15000], rencana: [15000, 15034] };
function board(dt: number, p: number): void {
  const r = RUN[state.chapter], tick = r ? r[0] + (r[1] - r[0]) * Math.max(0, Math.min(1, p)) : state.tick, sec = tick < 43 ? 0 : clockAt(tick);
  shownClock += (sec - shownClock) * (Math.abs(sec - shownClock) < 40 ? 1 : 1 - Math.exp(-dt * 7)); const c = `${String(Math.floor(shownClock / 60)).padStart(2, '0')}:${String(Math.floor(shownClock % 60)).padStart(2, '0')}`; if (c !== lastClock) jam.textContent = lastClock = c;
  const [a, b] = scoreAt(tick), s = `${a}-${b}`; if (s !== lastScore) { const up = lastScore && a + b > Number(lastScore[0]) + Number(lastScore[2]); lastScore = s; sa.textContent = String(a); sb.textContent = String(b); if (up && !calm) { papan.classList.remove('kilat'); void papan.offsetWidth; papan.classList.add('kilat'); } }
}

// --- Putaran utama ---
const ukur = [...document.querySelectorAll<HTMLElement>('[data-ukur]')], pilihan = $('pilihan'), bar = $('siar'); const FULL = new Set(['awal', 'taktik', 'ulang']); let optKey = '', prev = 0, covered = false, readAt = 0;
function frame(now: number): void {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - prev) / 1000 || 0.016); prev = now; lenis?.raf(now); const y = scrollY;
  // Babak yang sedang memegang layar: yang terakhir dilewati ujung atasnya.
  let cur = chapters[0]!, flatOver = false; for (const c of chapters) { c.p = c.flat ? (y + vh - c.top) / (c.h + vh) : (y - c.top) / Math.max(1, c.h - vh); if (y + vh * (c.flat ? 0.45 : 0.5) >= c.top && (!c.flat || y + vh * 0.45 < c.top + c.h) ) cur = c; if (c.flat && c.top <= y + 1 && c.top + c.h >= y + vh - 1) flatOver = true; }
  if (cur.key !== state.chapter) { state.chapter = cur.key; document.body.dataset.nada = cur.el.dataset.nada!; document.body.dataset.kini = cur.key; }
  // Panggung mengikuti babak 3D terdekat.
  let sc = chapters[0]!; for (const c of chapters) if (!c.flat && y + vh * 0.02 >= c.top - (c.el.previousElementSibling?.classList.contains('datar-bab') ? vh : 0)) sc = c;
  toScene(sc.key, now); if (wiping && now - wiping > 900) { wiping = 0; wipe.classList.remove('jalan'); }
  for (const c of chapters) for (const f of c.phases) { const on = c.p >= f.a && c.p <= f.b && (c.p <= 1.0001 || f.b >= 1) && (f.b < 1 || c.p < 1.4) && (!stage || shown === c.key || !JUMPS.size || calm || c.flat); if (on !== f.on) { f.on = on; if (on) siapkan(f.el); f.el.classList.toggle('on', on); } }
  bar.classList.toggle('ringkas', cur.flat); const busy = chapters.some((c) => FULL.has(c.key) && c.phases.some((f) => f.on)); bar.classList.toggle('sembunyi', busy || FULL.has(state.chapter) || (state.narrow && state.chapter === 'mesin') || (state.chapter === 'kredit' && sc.p > 0.5));
  const S = chapters.find((c) => c.key === shown)!; const raw = Math.max(0, Math.min(1, S.p)), [stop, still] = stopOf(shown, raw), frozen = calm || !stage; shownP = frozen ? still : raw; state.p = shownP; veil();
  if (stage && scenes) {
    if (flatOver) { covered = true; } else { if (covered) { covered = false; stage.resume(); } scenes.flash = 0; const key = `${shown}${stop}${JSON.stringify(state.tactic)}${state.team}${state.name}${innerWidth}`; if (key !== calmKey) { calmKey = key; calmAt = now; } if (!calm || shown === 'ulang' || now - calmAt < 1600) stage.step(now); }
    if (shown === 'mesin' && now - readAt > 66) { readAt = now; gauge(scenes.readout); }
    if (shown === 'pikiran') options(scenes.options); if (shown === 'statistik' && scenes.heads.length) seribu.forEach((el, i) => { const h = scenes!.heads[i]!; stage!.project(h[0], h[1], h[2], spot); el.style.transform = `translate(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px) translateY(-100%)`; });
  } else {
    state.tick = shown === 'ulang' && flat ? state.replay.tick : fallbackTick(S.key, raw); state.replay.open = shown === 'ulang' && !!flat && raw > 0.06 && raw < 0.98;
    if (gl && !root.classList.contains('tanpa')) { if (!flatOver) still2d(shown, stop); } else if (!flatOver) { const two = flat && (shown === 'taktik' || shown === 'ulang'); root.classList.toggle('dua', !!two); if (two) flat!.draw(shown, dt); else still2d(shown, stop); if (shown === 'mesin' && flat && now - readAt > 66) { readAt = now; gauge(flat.read(state.tick)); } if (shown === 'pikiran') options(rank((raw > 0.54 && raw < 0.735 ? moments.before : moments.umpan).items as Item[], 3564)); }
  }
  board(dt, cur.p); tickers.forEach((f) => f(now, dt));
}
const seribu = [...document.querySelectorAll<HTMLElement>('.seribu li')], spot = { x: 0, y: 0, z: 0 };
document.querySelectorAll<HTMLButtonElement>('[data-tim]').forEach((b, _i, all) => b.addEventListener('click', () => { state.team = Number(b.dataset.tim) as 0 | 1; all.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); }));
const tickers: ((now: number, dt: number) => void)[] = []; export const onTick = (f: (now: number, dt: number) => void): void => { tickers.push(f); };
function ownerName(e: number): string { let id = -1; for (const [t, i, q] of M.lineup as unknown as [number, number, number][]) if (i === e && t <= state.tick) id = q; const p = M.players[id]; return p ? (p.no === 99 ? state.name : p.n) : ''; }
const gauge = (r: { kmh: number; cm: number; owner: number }): void => { ukur[0]!.textContent = `${num(Math.round(r.kmh))} ${T.engine.kmh}`; ukur[1]!.textContent = `${num(Math.round(r.cm))} ${T.engine.cm}`; ukur[2]!.textContent = r.owner >= 0 && r.owner < 22 ? ownerName(r.owner) : T.engine.loose; };
let calmKey = '', calmAt = 0, posterKey = '';
/** Gambar diam untuk perangkat tanpa WebGL, dimuat hanya saat babaknya tampil. */
function still2d(ch: string, i: number): void { const key = `${ch}-${i}${state.narrow ? '-t' : ''}`; if (key === posterKey || !STOPS[ch] || ch === 'taktik' || ch === 'ulang') return; posterKey = key; const im = new Image(); im.onload = () => { if (posterKey === key) $('poster').style.backgroundImage = `url("/poster/${key}.webp")`; }; im.src = `/poster/${key}.webp`; }
function options(list: Option[]): void {
  const key = list.map((o) => o.key + o.ev).join(); if (key === optKey || !list.length) return; optKey = key;
  while (pilihan.children.length > list.length) pilihan.lastElementChild!.remove(); list.forEach((o, i) => { let li = pilihan.children[i] as HTMLElement | undefined; if (!li) { li = document.createElement('li'); li.append(document.createElement('span'), document.createElement('small'), document.createElement('b')); pilihan.append(li); } li.className = o.best ? 'pilih' : ''; li.style.setProperty('--v', String(Math.max(0, Math.min(1, o.ev / Math.max(0.01, list[0]!.ev))))); li.children[0]!.textContent = o.label; li.children[1]!.textContent = o.p >= 0 ? `${T.mind.chance} ${Math.round(o.p * 100)}%` : ''; li.children[2]!.textContent = num(o.ev, 3); });
}
/** Tanpa WebGL jam pertandingan tetap jalan mengikuti gulir. */
function fallbackTick(k: string, p: number): number { const r: Record<string, [number, number]> = { awal: [0, 40], kenalan: [43, 372], mesin: [3326, 3555], pikiran: [3555, 3700], taktik: [7200, 7240], laga: [10425, 10730], ulang: [10730, 10730], statistik: [15158, 15158], teknologi: [15158, 15158], kredit: [15034, 15158] }; const [a, b] = r[k] ?? [0, 0]; return a + (b - a) * p; }

/** Bagian yang dimuat belakangan, dicoba sekali lagi kalau jaringan sempat putus. */
const ambil = <T>(muat: () => Promise<T>): Promise<T> => muat().catch(() => new Promise((ok) => { setTimeout(ok, 1200); }).then(muat));
/** Tunggu sampai halaman senggang, paling lama satu detik. Safari belum punya requestIdleCallback. */
const senggang = (): Promise<unknown> => new Promise((ok) => { if ('requestIdleCallback' in window) requestIdleCallback(ok, { timeout: 1000 }); else setTimeout(ok, 50); });
/** Panggung 3D hanya untuk perangkat dengan kartu grafis. Namanya ditanyakan dari pekerja terpisah; peramban lama yang tidak bisa menjawab ditanya sekali lagi dari halaman. */
async function adaKartuGrafis(): Promise<boolean> {
  const nama = await new Promise<string>((ok) => {
    const w = new Worker(new URL('./grafis-pekerja.ts', import.meta.url), { type: 'module' }), jawab = (n: string): void => { clearTimeout(batas); w.terminate(); ok(n); }, batas = setTimeout(jawab, 6000, '');
    w.onmessage = (e) => jawab(String(e.data)); w.onerror = (e) => { e.preventDefault(); jawab(''); };
  }) || penggambar(document.createElement('canvas'));
  return nama !== '' && !LUNAK.test(nama);
}
async function light(): Promise<void> {
  // Teks dan gambar pembuka lebih dulu. Bagian datar dan 3D menyusul setelah halaman selesai dimuat dan senggang.
  if (document.readyState !== 'complete') await new Promise((ok) => addEventListener('load', ok, { once: true })); await document.fonts.ready; for (const el of datar) { await senggang(); bentang(el); } measure(); await senggang();
  if (!gl || !(await adaKartuGrafis())) { await plain(); return; }
  const lines = [...document.querySelectorAll('#muat li')]; let n = 0; const say = (): void => { lines[n++]?.classList.add('on'); }; say();
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, tier = (navigator.hardwareConcurrency ?? 8) <= 4 || mem <= 3 ? 'low' : mem >= 8 && devicePixelRatio > 1.4 && !matchMedia('(pointer: coarse)').matches ? 'high' : 'mid';
  try {
    const fonts = Promise.all(['900 40px "Archivo"', 'italic 900 40px "Archivo"', '800 40px "Sofia Sans Semi Condensed"'].map((f) => document.fonts.load(f)));
    const [{ Stage }, { Scenes }] = await Promise.all([ambil(() => import('../stage/stage')), ambil(() => import('./scenes')), fonts]).then(([a, b]) => [a, b] as const); say();
    const s = new Stage($<HTMLCanvasElement>('panggung'), tier); s.calm = calm; say(); await s.build(); await rest(); await s.load('/data/laga.bin'); say(); await rest();
    s.players.visitor = state.name; s.bubble.write(state.name); s.players.dress(0, true); await s.warm();
    const c = new Scenes(s, $('tanda')); s.onFrame = (dt, t) => c.run(shown, shownP, dt, t); stage = s; scenes = c; measure(); if (import.meta.env.DEV) Object.assign(window, { nfc: { stage: s, scenes: c, state, go, chapters } });
    s.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stage = null; scenes = null; void plain(); });
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('siap')));
    dispatchEvent(new CustomEvent('nfc:siap'));
  } catch (e) { console.warn('Panggung 3D tidak bisa dimuat, halaman tampil dengan gambar.', e); await plain(); }
}
/** Versi tanpa WebGL: gambar diam per babak, papan taktik dan replay 2D. Papan dan rekamannya baru diunduh begitu pengunjung mulai menggulir. */
async function plain(): Promise<void> { root.classList.add('siap', 'tanpa'); if (scrollY < 1) await new Promise((ok) => addEventListener('scroll', ok, { once: true, passive: true })); try { const { Flat2D } = await ambil(() => import('./flat2d')); const f = new Flat2D(layar); await f.load('/data/laga.bin'); flat = f; } catch (e) { console.warn('Replay tidak bisa dimuat.', e); } }

// --- Nama pengunjung ---
const gabung = $<HTMLFormElement>('gabung'), nama = $<HTMLInputElement>('nama');
try { const n = localStorage.getItem('nfc-nama'); if (n) { nama.value = n; setName(n); } } catch { /* penyimpanan dimatikan */ }
const rename = (): void => { if (state.name !== stage?.players.visitor) { stage?.bubble.write(state.name); stage?.players.rename(state.name, state.tick); } };
nama.addEventListener('input', () => { setName(nama.value); rename(); lines(true); });
gabung.addEventListener('submit', (e) => { e.preventDefault(); setName(nama.value); rename(); nama.blur(); go('kenalan', 0.12, true); });

// --- Menu dan suara ---
const menu = $<HTMLDialogElement>('menu'); $('buka-menu').addEventListener('click', () => { menu.showModal(); lenis?.stop(); }); menu.addEventListener('close', () => lenis?.start());
const suara = $<HTMLButtonElement>('suara'); let sound: typeof import('./sound') | null = null, audio: AudioContext | null = null;
const tandai = (on: boolean): void => { suara.setAttribute('aria-pressed', String(on)); suara.setAttribute('aria-label', on ? suara.dataset.on! : suara.dataset.off!); };
suara.addEventListener('click', async () => { audio ??= new AudioContext(); void audio.resume(); const on = suara.getAttribute('aria-pressed') !== 'true'; tandai(on); try { sound ??= await ambil(() => import('./sound')); await sound.toggle(on, audio); } catch (e) { console.warn('Suara tidak bisa dimuat.', e); tandai(false); } });
onTick((now) => sound?.update(covered ? state.chapter : shown, shownP, state.tick, scenes?.flash ?? 0, now));

const simpan = $<HTMLButtonElement>('simpan-kartu'), simpanTeks = simpan.textContent!;
simpan.addEventListener('click', async () => { if (simpan.disabled) return; simpan.disabled = true; try { const { saveCard } = await ambil(() => import('./card')); await saveCard(stage); simpan.textContent = T.credits.saved; } catch (e) { console.warn(e); simpan.textContent = T.credits.failed; } simpan.disabled = false; setTimeout(() => { simpan.textContent = simpanTeks; }, 2600); });
setupBar(go, (n) => { nama.value = n; setName(n); rename(); lines(true); });
setupTactics(); setupReplay(() => stage ?? flat);
document.body.dataset.kini = 'awal'; document.body.dataset.nada = 'malam'; measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body); document.fonts.ready.then(() => { fontsIn = true; lines(true); measure(); });
if (location.hash.length > 1) requestAnimationFrame(() => go(location.hash.slice(1)));
requestAnimationFrame(frame); void light();
// Bagian datar (karier, perjalanan, rencana) memuat animasinya saat hampir terlihat.
const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); void ambil(() => import('./pages-ui')).then((m) => m.setup()).catch((e) => console.warn('Grafik tidak bisa dimuat.', e)); } }, { rootMargin: '300% 0px' }); for (const c of chapters) if (c.flat) io.observe(c.el);
