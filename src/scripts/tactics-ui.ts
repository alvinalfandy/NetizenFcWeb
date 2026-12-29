// Papan taktik: pilihan pengunjung menggeser pemain, angkanya dari laga uji sungguhan.
import data from '../data/tactics.json';
import { num, state, T } from './state';
type Row = (typeof data.formations)[number]; type Key = 's' | 'sa' | 'w' | 'l' | 'th' | 'p' | 'pr';
const MAX: Record<Key, number> = { s: 11, sa: 11, w: 40, l: 46, th: 11, p: 60, pr: 3 };
export function setupTactics(): void {
  const dl = document.getElementById('hasil')!, note = document.getElementById('hasil-catatan')!, blurb = document.getElementById('gaya-teks')!; const base = data.formations.find((f) => f.k === '4-3-3')!, even = data.styles.find((f) => f.k === 'balanced')!; let mode: 'f' | 's' = 'f';
  const draw = (): void => {
    const t = state.tactic, row: Row = mode === 'f' ? data.formations.find((x) => x.k === t.formation)! : data.styles.find((x) => x.k === t.style)!, ref = mode === 'f' ? base : even, keys: Key[] = mode === 'f' ? ['s', 'sa', 'w', 'th', 'l'] : ['s', 'p', 'th', 'pr', 'l'];
    blurb.hidden = mode === 'f'; blurb.textContent = mode === 'f' ? '' : `${T.tactics.styles[t.style as 'balanced'][0]}. ${T.tactics.styles[t.style as 'balanced'][1]}`; note.textContent = `${mode === 'f' ? T.tactics.noteF : T.tactics.noteS} ${T.tactics.base.charAt(0).toUpperCase()}${T.tactics.base.slice(1)}.`;
    if (dl.children.length !== keys.length) dl.replaceChildren(...keys.map(() => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd><span></span><i></i></dd>'; return d; }));
    keys.forEach((k, i) => { const d = dl.children[i] as HTMLElement, v = row[k] as number, [val, bar] = [...d.children[1]!.children] as HTMLElement[]; d.children[0]!.textContent = T.tactics.m[k]; val!.textContent = num(v, k === 'pr' ? 2 : 1) + ((T.tactics.unit as Record<string, string>)[k] ?? ''); bar!.style.setProperty('--v', String(v / MAX[k])); bar!.style.setProperty('--b', String((ref[k] as number) / MAX[k])); });
  };
  document.querySelectorAll<HTMLInputElement>('input[name="formasi"]').forEach((r) => r.addEventListener('change', () => { state.tactic.formation = r.value; mode = 'f'; draw(); }));
  document.querySelectorAll<HTMLInputElement>('input[name="gaya"]').forEach((r) => r.addEventListener('change', () => { state.tactic.style = r.value; mode = 's'; draw(); }));
  document.querySelectorAll<HTMLInputElement>('input[name="fase"]').forEach((r) => r.addEventListener('change', () => { state.tactic.phase = r.value as 'att'; }));
  draw();
}
