// Gambar bagikan 1200x630, dirakit di peramban oleh tools/gambar.mjs.
import type { Stage } from '../src/stage/stage';
import type { Scenes } from '../src/scripts/scenes';
import { ALAMAT } from '../src/scripts/state';
const TEXT = { id: ['Dari kolom', 'komentar', 'jadi legenda.'], en: ['From the', 'comments', 'to legend.'] };
export async function og({ stage, scenes }: { stage: Stage; scenes: Scenes }, lang: 'id' | 'en'): Promise<string> {
  await Promise.all(['900 40px "Archivo"', '700 40px "Sofia Sans Semi Condensed"'].map((f) => document.fonts.load(f)));
  const W = 2400, H = 1260, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d')!;
  stage.shoot(W, H, (s) => { scenes.run('kenalan', 0.02, 0.1, 2); s.cam = { ...s.cam, sx: 0.56, sy: -0.02 }; s.sway = 0; }, c, 0.55);
  const dark = c.createLinearGradient(0, 0, W * 0.72, 0); dark.addColorStop(0, 'rgb(7 15 31 / .9)'); dark.addColorStop(0.55, 'rgb(7 15 31 / .62)'); dark.addColorStop(1, 'rgb(7 15 31 / 0)'); c.fillStyle = dark; c.fillRect(0, 0, W, H);
  const text = (s: string, x: number, y: number, px: number, color: string, k: number, face = '"Archivo"', w = 900): number => { c.save(); c.font = `${w} ${px}px ${face}, sans-serif`; c.fillStyle = color; c.translate(x, y); c.scale(k, 1); c.fillText(s, 0, 0); const m = c.measureText(s).width * k; c.restore(); return m; };
  TEXT[lang].forEach((l, i) => text(l, 116, 448 + i * 218, 246, '#f4f8ff', 0.76));
  const logo = new Image(); logo.src = '/logo-mark.svg'; await logo.decode(); c.drawImage(logo, 108, 76, 148, 148); text('NETIZEN FC', 282, 176, 76, '#f4f8ff', 0.84);
  const cmd = '!join ST', bx = 116, by = 984, bh = 152; c.font = '900 96px "Archivo", sans-serif'; const bw = c.measureText(cmd).width * 0.78 + 116; c.fillStyle = '#1df27a'; c.beginPath(); c.roundRect(bx, by, bw, bh, [54, 54, 54, 0]); c.fill(); c.beginPath(); c.moveTo(bx, by + bh - 60); c.lineTo(bx, by + bh + 48); c.lineTo(bx + 76, by + bh - 4); c.closePath(); c.fill(); text(cmd, bx + 56, by + 110, 96, '#0b1730', 0.78);
  text(ALAMAT, bx + bw + 56, by + 98, 58, '#f4f8ff', 1, '"Sofia Sans Semi Condensed"', 700);
  return cv.toDataURL('image/png').split(',')[1]!;
}
