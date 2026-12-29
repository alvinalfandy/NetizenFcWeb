// Kendali replay: waktu, kecepatan, kamera, lapisan, dan kartu pemain.
import type { Actor } from '../stage/replay';
import { clockAt, halfAt, M, playerAt } from '../stage/ticks';
import { num, onName, state, T } from './state';
type Ev = [number, string, number, number, number, number, number, number | null, string | null];
const $ = <E extends HTMLElement = HTMLElement>(id: string): E => document.getElementById(id) as E;
const nameOf = (slot: number, tick: number): string => { const p = M.players[playerAt(slot, tick)]; return !p ? '' : p.no === 99 ? state.name : p.n; };
const minute = (tick: number): string => { const s = clockAt(tick), half = halfAt(tick), cap = half === 1 ? 45 : 90, m = Math.floor(s / 60) + 1; return m > cap ? `${cap}+${m - cap}’` : `${m}’`; };
/** Panggung 3D atau versi 2D: keduanya punya posisi pemain dan cara memetakannya ke layar. */
export interface View { actors: Actor[]; project: (x: number, y: number, z: number, out: { x: number; y: number; z: number }) => void }
export function setupReplay(stage: () => View | null): void {
  const r = state.replay, ui = $('ulang-ui'), main = $('u-main'), time = $<HTMLInputElement>('u-waktu'), now = $('u-kini'), card = $('kartu'), marks = $('garis-tanda'), last = Number(time.max), w = T.replay.ev;
  const list = (M.events as unknown as Ev[]).flatMap((e): { t: number; c: string; k: string; s: string; g: boolean }[] => { const [t, k, side, p] = e, col = side ? '#f5c542' : '#f97316', n = p >= 0 ? nameOf(p, t) : ''; const kind = k === 'goal' ? w.goal : k === 'shot_saved' ? w.save : k === 'shot_wide' || k === 'shot_post' ? w.off : k === 'yellow' ? w.yellow : k === 'corner' ? w.corner : k === 'half_time' ? w.half : k === 'full_time' ? w.full : k === 'kickoff' && t < 100 ? w.kick : k === 'substitution' ? w.sub : ''; return kind ? [{ t: Math.min(t, last), c: k === 'half_time' || k === 'full_time' || k === 'kickoff' ? '#f4f8ff' : k === 'yellow' ? '#ffe27a' : col, k: kind, s: n, g: k === 'goal' }] : []; });
  marks.replaceChildren(...list.map((e) => { const i = document.createElement('i'); i.style.left = `${(e.t / last) * 100}%`; i.style.setProperty('--w', e.c); if (e.g) i.className = 'g'; return i; }));
  const seek = (t: number): void => { r.tick = Math.max(0, Math.min(last, t)); }, toggle = (on = !r.playing): void => { if (on && r.tick >= last - 2) r.tick = 43; r.playing = on; };
  main.addEventListener('click', () => toggle()); time.addEventListener('input', () => { seek(Number(time.value)); ui.classList.add('main'); });
  $('u-lanjut').addEventListener('click', () => { const e = list.find((x) => x.t - 60 > r.tick + 2); if (e) { seek(e.t - 60); toggle(true); } }); $('u-lalu').addEventListener('click', () => { const e = [...list].reverse().find((x) => x.t - 60 < r.tick - 45); seek(e ? e.t - 60 : 43); toggle(true); });
  const group = (sel: string, on: (b: HTMLButtonElement) => void): void => { const bs = [...ui.querySelectorAll<HTMLButtonElement>(sel)]; bs.forEach((b) => b.addEventListener('click', () => { bs.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); on(b); })); };
  group('[data-laju]', (b) => { r.speed = Number(b.dataset.laju); }); group('[data-kamera]', (b) => { r.cam = b.dataset.kamera!; if (r.cam === 'ikut' && r.picked < 0) pick(9); });
  ui.querySelectorAll<HTMLButtonElement>('[data-lapis]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.lapis!; r.layers[k] = !r.layers[k]; b.setAttribute('aria-pressed', String(r.layers[k])); }));
  let shownId = -2;
  function pick(e: number): void { r.picked = e; if (e >= 0) r.follow = e; draw(); }
  function draw(): void {
    const id = r.picked < 0 ? -1 : playerAt(r.picked, r.tick), p = M.players[id]; if (!p) return; shownId = id; const st = p.st as Record<string, number>, L = T.replay.player, art = document.createElement('article'), team = M.teams[p.s as 0 | 1]!; art.style.setProperty('--w', p.no === 99 ? '#1df27a' : p.s ? '#f5c542' : '#f97316');
    const h = document.createElement('h3'), sub = document.createElement('p'), dl = document.createElement('dl'); h.textContent = p.no === 99 ? state.name : p.n; sub.textContent = `${p.pos}, ${p.no}, ${team.name}`;
    ([[L[0]!, num(st.r ?? 0, 1)], [L[1]!, `${st.pc ?? 0}/${st.pa ?? 0}`], [L[2]!, `${num(st.km ?? 0, 2)} km`], [L[3]!, `${num(st.top ?? 0, 1)} ${T.engine.kmh}`]] as [string, string][]).forEach(([a, b]) => { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = a; dd.textContent = b; d.append(dt, dd); dl.append(d); }); art.append(h, sub, dl); card.replaceChildren(art);
  }
  onName(() => { if (r.picked >= 0) draw(); });
  // Klik pemain: cari yang terdekat di layar.
  document.addEventListener('pointerup', (e) => { const s = stage(); if (!s || !r.open || state.chapter !== 'ulang' || (e.target as HTMLElement).closest('button, input, a, dialog, .ulang-bawah')) return; const o = { x: 0, y: 0, z: 0 }; let best = 46, who = -1; for (let i = 0; i < 22; i++) { const a = s.actors[i]!; if (!a.on) continue; s.project(a.x, 1, -a.y, o); const d = Math.hypot(o.x - e.clientX, o.y - e.clientY); if (o.z > 0 && d < best) { best = d; who = i; } } if (who >= 0) pick(who); });
  addEventListener('keydown', (e) => { if (!r.open || state.chapter !== 'ulang' || (e.target as HTMLElement).closest('input, button, a')) return; if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight') seek(r.tick + 60); else if (e.key === 'ArrowLeft') seek(r.tick - 60); });
  let was = false, text = ''; const loop = (): void => {
    requestAnimationFrame(loop); if (!r.open) { if (was) { r.playing = false; ui.classList.remove('main'); was = false; } return; } was = true; if (r.playing) ui.classList.add('main'); main.setAttribute('aria-label', r.playing ? main.dataset.pause! : main.dataset.play!); ui.classList.toggle('jalan', r.playing);
    if (document.activeElement !== time || r.playing) time.value = String(Math.round(r.tick)); time.style.setProperty('--v', `${(r.tick / last) * 100}%`); const v = minute(r.tick); if (time.getAttribute('aria-valuetext') !== v) time.setAttribute('aria-valuetext', v);
    const e = [...list].reverse().find((x) => x.t <= r.tick && r.tick - x.t < 220), t = e ? `${minute(e.t)} ${e.k}${e.s ? `, ${e.s}` : ''}` : r.layers.panas ? `${minute(r.tick)} ${T.replay.layer.panas}: ${nameOf(r.picked < 0 ? 9 : r.picked, r.tick)}` : minute(r.tick); if (t !== text) now.textContent = text = t; if (r.picked >= 0 && playerAt(r.picked, r.tick) !== shownId) draw();
  }; loop();
}
