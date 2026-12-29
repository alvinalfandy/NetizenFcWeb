// Kartu pemain: potret 3D pengunjung sebagai nomor 99, disimpan sebagai gambar.
import type { Stage } from '../stage/stage';
import { M } from '../stage/ticks';
import { num, state, T } from './state';
const W = 1080, H = 1350;
export async function makeCard(stage: Stage | null): Promise<Blob> {
  await Promise.all(['900 40px "Archivo"', 'italic 900 40px "Archivo"', '700 40px "Sofia Sans Semi Condensed"'].map((f) => document.fonts.load(f)));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!; c.fillStyle = '#070f1f'; c.fillRect(0, 0, W, H);
  if (stage) stage.shoot(W, H, (s) => {
    s.sample(15150); s.mood = ['last', 'last', 0]; s.showBall = false; s.hype = 1; s.sway = 0; s.bubble.mesh.visible = false; s.actors.forEach((a, i) => { a.on = i === 9; }); const a = s.actors[9]!; a.x = 0; a.y = 0; a.z = 0; a.face = 0.18; a.anim = 9; a.age = 1.35; a.speed = 0; a.glow = 0.5;
    s.cam = { p: [4.5, 0.95, 0.5], t: [0, 1.32, 0.02], fov: 38, sy: 0.26, wide: 0 };
  }, c);
  // Kata dengan lebar huruf padat; peramban tanpa fontStretch memakai skala.
  const text = (s: string, x: number, y: number, px: number, { color = '#f4f8ff', max = 9999, align = 'left', italic = false, face = '"Archivo"', weight = 900, squeeze = 0.68 }: { color?: string; max?: number; align?: CanvasTextAlign; italic?: boolean; face?: string; weight?: number; squeeze?: number } = {}): number => {
    c.save(); c.font = `${italic ? 'italic ' : ''}${weight} ${px}px ${face}, sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; const k = Math.min(squeeze, max / c.measureText(s).width); c.translate(x, y); c.scale(k, 1); c.fillText(s, 0, 0); const w = c.measureText(s).width * k; c.restore(); return w;
  };
  const slab = (x: number, y: number, w: number, h: number, fill: string, cut = 26): void => { c.fillStyle = fill; c.beginPath(); c.moveTo(x + cut, y); c.lineTo(x + w, y); c.lineTo(x + w - cut, y + h); c.lineTo(x, y + h); c.closePath(); c.fill(); };
  c.fillStyle = '#f97316'; c.beginPath(); c.moveTo(0, 930); c.lineTo(W, 812); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  text('99', 1034, 330, 380, { align: 'right', color: '#f97316', squeeze: 0.7 });
  // Gelembung nama.
  const nw = Math.min(820, (() => { c.font = '900 168px "Archivo", sans-serif'; return c.measureText(state.name).width * 0.7; })()), bw = nw + 96, by = 838, bh = 196; c.fillStyle = '#1df27a'; c.beginPath(); c.roundRect(56, by, bw, bh, [62, 62, 62, 0]); c.fill(); c.beginPath(); c.moveTo(56, by + bh - 70); c.lineTo(56, by + bh + 46); c.lineTo(132, by + bh - 4); c.closePath(); c.fill(); text(state.name, 104, by + 150, 168, { color: '#0b1730', max: 820, squeeze: 0.7 });
  const me = M.players.find((p) => p.no === 99)!, st = me.st as Record<string, number>, L = T.credits.card; const cells: [string, string][] = [[L[1]!, '2'], [L[2]!, '4'], [L[3]!, `${num(st.km ?? 1.82, 2)} km`], [L[4]!, num(st.r ?? 8, 1)]]; let x = 60;
  for (const [k, v] of cells) { const w = text(v, x, 1172, 104, { color: '#0b1730', italic: true, squeeze: 0.74 }); text(k, x + 4, 1230, 31, { color: '#0b1730', face: '"Sofia Sans Semi Condensed"', weight: 700, squeeze: 1 }); x += Math.max(w + 56, 170); }
  slab(38, 1262, 706, 58, '#0b1730', 18); text('Bekasi United 2-1 Jakarta Garuda', 76, 1303, 36, { squeeze: 0.82 }); text('netizenfc.my.id', 1030, 1304, 36, { align: 'right', color: '#0b1730', squeeze: 0.84 });
  slab(38, 48, 292, 64, '#f4f8ff', 20); text('NETIZEN FC', 72, 95, 42, { color: '#0b1730', squeeze: 0.76, max: 222 });
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('kartu kosong'))), 'image/jpeg', 0.93));
}
export async function saveCard(stage: Stage | null): Promise<void> {
  const b = await makeCard(stage), name = `netizen-fc-${state.name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pemain'}.jpg`, file = new File([b], name, { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
