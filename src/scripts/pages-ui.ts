// Bagian datar: karpet karier, musim per musim, grafik perjalanan, dan susunan pemain.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import data from '../data/career.json';
import { calm, num, onName, state, T } from './state';

type Log = [md: number, goals: number, res: number, rating: number, motm: number];
interface Season { n: number; club: number; age: number; ovr: number; value: number; apps: number; goals: number; assists: number; motm: number; rank: number; champion: number; points: number; table: number[][]; top: [string, number, number, number][]; deals: [string, number, number, number, number][]; log: Log[] }
const seasons = data.seasons as unknown as Season[], clubs = data.clubs as unknown as [string, string, string, string, string][], C = T.career;
const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
const el = (tag: string, text = '', cls = ''): HTMLElement => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const million = (v: number): string => `${num(Math.round(v / 1e5) / 10, v < 1e7 ? 1 : v % 1e6 ? 1 : 0)} ${C.million}`;

/** Tunggu saat peramban senggang, supaya penyiapan ini tidak menyela gulir. */
const idle = (): Promise<void> => new Promise((ok) => { if ('requestIdleCallback' in window) requestIdleCallback(() => ok(), { timeout: 300 }); else setTimeout(ok, 40); });
export async function setup(): Promise<void> {
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
  for (const step of [season, carpet, headlines, journey, lineup]) { await idle(); step(); }
  new ResizeObserver(() => ScrollTrigger.refresh()).observe(document.querySelector('main')!);
}

// --- Karpet: satu kotak satu pekan ---
function carpet(): void {
  const cv = $<HTMLCanvasElement>('karpet'), c = cv.getContext('2d')!, fig = cv.parentElement!, tip = el('p', '', 'karpet-kata'); tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); fig.append(tip);
  const grid = seasons.map((s) => { const m = new Map(s.log.map((l) => [l[0], l])); return Array.from({ length: 38 }, (_, i) => m.get(i + 1) ?? ([i + 1, -1, 0, 0, 0] as Log)); });
  const crest = new Map<number, HTMLImageElement>(); let W = 0, H = 0, tall = false, shown = calm ? 1 : 0, hot = -1;
  /** Kotak ke-i: musim lalu pekan. Di ponsel arahnya diputar supaya tetap terbaca. */
  const cell = (s: number, m: number): [number, number, number, number] => { if (tall) { const u = W / 13, h = H / 40; return [(s + 1) * u, (m + 2) * h, u, h]; } const u = W / 40, h = H / 12; return [(m + 2) * u, s * h, u, h]; };
  const draw = (): void => {
    c.clearRect(0, 0, W, H); const k = shown * 456 * 1.06, f = getComputedStyle(document.documentElement).getPropertyValue('--judul');
    for (let s = 0; s < 12; s++) {
      const S = seasons[s]!, on = Math.max(0, Math.min(1, (k - s * 38) / 6)), [x0, y0, w, h] = cell(s, 0); c.globalAlpha = on; c.fillStyle = '#0b1730'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (tall) { c.font = `900 ${w * 0.6}px ${f}`; c.fillText(String(S.n), x0 + w / 2, h * 1.05); } else { c.font = `900 ${h * 0.62}px ${f}`; c.fillText(String(S.n), w * 0.42, y0 + h * 0.52); const im = crest.get(S.club); if (im?.complete) c.drawImage(im, w * 0.92, y0 + h * 0.09, h * 0.8, h * 0.8); }
      if (tall && s === 0) { c.font = `700 ${h * 1.15}px ${f}`; for (const m of [1, 10, 20, 30, 38]) { const [, y] = cell(0, m - 1); c.fillText(String(m), w * 0.45, y + h * 0.55); } }
      for (let m = 0; m < 38; m++) {
        const i = s * 38 + m, t = Math.max(0, Math.min(1, (k - i) / 14)); if (!t) continue; const [x, y, cw, ch] = cell(s, m), l = grid[s]![m]!, g = l[1], pop = 1 - Math.pow(1 - t, 3), pad = Math.max(1, cw * 0.055), bw = (cw - pad * 2) * pop, bh = (ch - pad * 2) * pop, bx = x + (cw - bw) / 2, by = y + (ch - bh) / 2; c.globalAlpha = 1;
        if (g < 0) { c.strokeStyle = '#b9c9e6'; c.lineWidth = 1.2; c.strokeRect(bx + 0.6, by + 0.6, bw - 1.2, bh - 1.2); } else { c.fillStyle = l[4] ? '#f5c542' : g > 0 ? '#f97316' : '#c9d7ef'; c.fillRect(bx, by, bw, bh); if (l[4]) { c.strokeStyle = '#0b1730'; c.lineWidth = Math.max(1.5, cw * 0.075); const q = c.lineWidth / 2; c.strokeRect(bx + q, by + q, bw - q * 2, bh - q * 2); } if (g > 1 && t > 0.6) { c.fillStyle = '#0b1730'; c.font = `900 ${Math.min(cw * 0.62, ch * 0.72)}px ${f}`; c.fillText(String(g), x + cw / 2, y + ch * 0.54); } }
        if (i === hot) { c.strokeStyle = '#0b1730'; c.lineWidth = 3; c.strokeRect(x - 1, y - 1, cw + 2, ch + 2); }
      }
    }
    c.globalAlpha = 1;
  };
  const size = (): void => { const d = Math.min(2, devicePixelRatio || 1); tall = innerWidth <= 720; W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); draw(); };
  for (const id of new Set(seasons.map((s) => s.club))) { const im = new Image(); im.onload = draw; im.src = `/klub/${clubs[id]![4]}.svg`; crest.set(id, im); }
  const find = (e: PointerEvent): number => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const s = tall ? Math.floor((x / W) * 13) - 1 : Math.floor((y / H) * 12), m = tall ? Math.floor((y / H) * 40) - 2 : Math.floor((x / W) * 40) - 2; return s < 0 || s > 11 || m < 0 || m > 37 ? -1 : s * 38 + m; };
  const point = (e: PointerEvent): void => {
    const i = find(e); if (i === hot) return; hot = i; draw(); tip.hidden = i < 0; if (i < 0) return; const s = Math.floor(i / 38), l = grid[s]![i % 38]!, [x, y, w] = cell(s, i % 38), t = C.tip;
    tip.textContent = `${C.season} ${s + 1}, ${t.week} ${l[0]}: ${l[1] < 0 ? t.out : `${l[1]} ${l[1] === 1 ? t.goal[0] : t.goal[1]}, ${t.res[l[2]]}, ${t.rate} ${num(l[3] / 10, 1)}`}`; tip.style.left = `${Math.max(0, Math.min(W - tip.offsetWidth, x + w / 2 - 24))}px`; tip.style.top = `${y - 6}px`;
  };
  cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', point); cv.addEventListener('pointerleave', () => { hot = -1; tip.hidden = true; draw(); });
  cv.addEventListener('click', (e) => { const i = find(e as PointerEvent); if (i >= 0) pickSeason(Math.floor(i / 38)); });
  size(); addEventListener('resize', size); void document.fonts.load('900 20px "Archivo"').then(draw);
  if (!calm) ScrollTrigger.create({ trigger: cv, start: 'top 88%', end: 'bottom 72%', scrub: 0.6, animation: gsap.to({ v: 0 }, { v: 1, ease: 'none', onUpdate() { shown = (this.targets()[0] as { v: number }).v; draw(); } }) });
}

// --- Musim per musim ---
let pickSeason: (i: number) => void = () => { /* diisi season() */ };
function season(): void {
  const input = $<HTMLInputElement>('musim'), no = $('musim-no'), me = $('musim-aku'), body = $('tabel'), top = $('top'), deals = $('transfer'); let cur = 3; const count = { ovr: 0 };
  // Baris klasemen dipakai ulang per klub supaya bisa bergeser ke posisi barunya.
  const rows = new Map<number, HTMLTableRowElement>(); [...body.querySelectorAll('tr')].forEach((tr, i) => rows.set(seasons[3]!.table[i]![0]!, tr as HTMLTableRowElement));
  const badge = el('div', '', 'lambang'), img = new Image(), club = el('span'), big = el('p', '', 'besar'), ovr = el('span'), dl = el('dl'), note = el('p', '', 'catat'); img.alt = ''; img.width = img.height = 54; badge.append(img, club); big.append(ovr, el('small', C.ovr)); me.append(badge, big, dl, note);
  const cells = [C.age, C.value, C.apps, C.goals, C.assists, C.motm].map((k) => { const d = el('div'), v = el('dd'); d.append(el('dt', k), v); dl.append(d); return v; });
  const list = (box: HTMLElement, items: [string, string, boolean][]): void => box.replaceChildren(...items.map(([a, b, mine]) => { const li = el('li', '', mine ? 'aku' : ''); li.append(el('span', a), el('b', b)); return li; }));
  const draw = (move = true): void => {
    const s = seasons[cur]!, k = clubs[s.club]!; input.value = String(cur + 1); no.textContent = String(cur + 1); input.setAttribute('aria-valuetext', `${C.season} ${cur + 1}, ${k[0]}`);
    img.src = `/klub/${k[4]}.svg`; club.textContent = k[0]; [String(s.age), million(s.value), String(s.apps), String(s.goals), String(s.assists), String(s.motm)].forEach((v, i) => { cells[i]!.textContent = v; });
    gsap.to(count, { ovr: s.ovr, duration: calm || !move ? 0 : 0.5, ease: 'power2.out', overwrite: true, onUpdate: () => { ovr.textContent = String(Math.round(count.ovr)); } }); if (calm || !move) { count.ovr = s.ovr; ovr.textContent = String(s.ovr); }
    note.textContent = s.n === 4 ? C.moved : s.n === 7 ? C.hall : `${C.champion}: ${clubs[s.champion]![0]}, ${s.points} ${C.cols[6]!.toLowerCase()}`;
    list(top, s.top.map((t) => [t[3] ? state.name : t[0], String(t[2]), !!t[3]])); list(deals, s.deals.map((d) => [d[4] ? state.name : d[0], million(d[3]), !!d[4]]));
    const before = new Map([...rows].map(([id, tr]) => [id, tr.offsetTop])); s.table.forEach((r, i) => { const tr = rows.get(r[0]!)!; tr.className = r[0] === s.club ? 'aku' : ''; tr.children[0]!.textContent = String(i + 1); for (let j = 1; j < 7; j++) tr.children[j + 1]!.textContent = String(r[j]); body.append(tr); });
    if (move && !calm) for (const [id, tr] of rows) { const d = before.get(id)! - tr.offsetTop; if (d) gsap.fromTo(tr, { y: d }, { y: 0, duration: 0.55, ease: 'power3.out', overwrite: true, clearProps: 'transform' }); }
  };
  pickSeason = (i) => { const n = Math.max(0, Math.min(11, i)); if (n === cur) return; cur = n; draw(); };
  input.addEventListener('input', () => pickSeason(Number(input.value) - 1)); $('m-lalu').addEventListener('click', () => pickSeason(cur - 1)); $('m-lanjut').addEventListener('click', () => pickSeason(cur + 1)); onName(() => draw(false)); draw(false);
}

// --- Judul besar: selebar halaman, hurufnya melebar mengikuti gulir ---
function headlines(): void {
  const END = 80; for (const h of document.querySelectorAll<HTMLElement>('.datar-bab h2.judul')) {
    const text = h.textContent!.trim(), fit = !h.closest('.susunan'); let tw: gsap.core.Tween | null = null, width = 0;
    const build = (): void => {
      const box = h.parentElement!.clientWidth; if (box === width) return; width = box; tw?.scrollTrigger?.kill(); tw?.kill(); h.style.cssText = `font-stretch:${END}%;transition:none`; h.textContent = text;
      if (fit && innerWidth > 720) { h.style.whiteSpace = 'nowrap'; h.style.width = 'max-content'; const px = parseFloat(getComputedStyle(h).fontSize); h.style.fontSize = `${Math.min(210, (px * box * 0.995) / h.offsetWidth)}px`; } else {
        // Baris dikunci pada lebar akhir supaya kata tidak melompat saat huruf melebar.
        h.replaceChildren(...text.split(' ').flatMap((w, i) => [...(i ? [document.createTextNode(' ')] : []), el('span', w)])); const lines: string[][] = []; let y = -1; for (const s of h.querySelectorAll('span')) { if (Math.abs(s.offsetTop - y) > 6) { lines.push([]); y = s.offsetTop; } lines[lines.length - 1]!.push(s.textContent!); }
        h.replaceChildren(...lines.map((l) => el('span', `${l.join(' ')} `, 'baris')));
      }
      if (!calm) tw = gsap.fromTo(h, { fontStretch: '62%' }, { fontStretch: `${END}%`, ease: 'none', scrollTrigger: { trigger: h, start: 'top 98%', end: 'top 34%', scrub: 0.5 } });
    };
    void document.fonts.ready.then(build); addEventListener('resize', build);
  }
}

function journey(): void {
  const figs = document.querySelectorAll<HTMLElement>('.lereng figure'); if (calm) { figs.forEach((f) => f.classList.add('on')); return; }
  figs.forEach((f, i) => ScrollTrigger.create({ trigger: f, start: 'top 78%', once: true, onEnter: () => setTimeout(() => f.classList.add('on'), innerWidth > 720 ? i * 140 : 0) }));
  gsap.from('.betul div', { yPercent: 26, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: '.betul', start: 'top 82%', once: true } });
}
function lineup(): void {
  if (calm) return; const li = [...document.querySelectorAll<HTMLElement>('.lapangan li')]; li.sort((a, b) => parseFloat(b.style.top) - parseFloat(a.style.top));
  gsap.from(li.map((l) => l.querySelector('b')), { scale: 0, duration: 0.5, ease: 'back.out(1.7)', stagger: 0.07, scrollTrigger: { trigger: '.lapangan', start: 'top 66%', once: true } });
  gsap.from(li.map((l) => l.querySelector('span')), { opacity: 0, duration: 0.4, stagger: 0.07, delay: 0.12, scrollTrigger: { trigger: '.lapangan', start: 'top 66%', once: true } });
}
