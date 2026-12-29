// Keadaan bersama antara halaman dan panggung.
import type { Copy } from '../i18n/copy';
export type Text = Pick<Copy, 'lang' | 'ui' | 'mind' | 'tactics' | 'replay' | 'career' | 'engine' | 'credits' | 'cmd'>;
export const T = JSON.parse(document.getElementById('naskah')!.textContent!) as Text;
/** Alamat situs untuk ditulis di gambar, tanpa https dan www. Mengikuti `site` di astro.config.mjs. */
export const ALAMAT = new URL(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href).host.replace(/^www\./, '');
export const calm = document.documentElement.classList.contains('tenang');
export const state = {
  name: 'Alvin', chapter: 'awal', p: 0, tick: 20, narrow: false,
  team: 0 as 0 | 1,
  tactic: { formation: '4-3-3', style: 'balanced', phase: 'att' as 'att' | 'def' },
  replay: { tick: 43, playing: false, speed: 2, cam: 'siaran', follow: 9, picked: -1, layers: { pikiran: false, umpan: false, panas: false } as Record<string, boolean>, open: false },
};
type Fn = () => void; const subs: Fn[] = [];
export const onName = (f: Fn): void => { subs.push(f); };
export function setName(raw: string): void {
  const n = raw.normalize('NFC').replace(/[\p{C}<>{}[\]\\]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14); state.name = n || 'Alvin';
  document.querySelectorAll('[data-nama]').forEach((e) => { e.textContent = state.name; }); try { if (n) localStorage.setItem('nfc-nama', n); } catch { /* penyimpanan dimatikan */ }
  subs.forEach((f) => f());
}
export const withName = (s: string): string => s.replace(/\{n\}/g, state.name);
export const num = (v: number, d = 0): string => v.toLocaleString(T.lang === 'id' ? 'id-ID' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
