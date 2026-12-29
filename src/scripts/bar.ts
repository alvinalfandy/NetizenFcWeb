// Bilah komentar: perintah asli game dipakai untuk menjelajah halaman.
import { setName, state, T, withName } from './state';
export function setupBar(go: (id: string, at?: number) => void, rename: (n: string) => void): void {
  const f = document.getElementById('siar') as HTMLFormElement, i = document.getElementById('perintah') as HTMLInputElement, out = document.getElementById('balas') as HTMLOutputElement, list = document.getElementById('saran')!; const keys = Object.keys(T.cmd); let timer = 0, sel = -1;
  const reply = (s: string): void => { out.hidden = true; void out.offsetWidth; out.textContent = withName(s); out.hidden = false; clearTimeout(timer); timer = window.setTimeout(() => { out.hidden = true; }, 5200); };
  const open = (on: boolean): void => { list.hidden = !on; i.setAttribute('aria-expanded', String(on)); if (!on) { sel = -1; i.removeAttribute('aria-activedescendant'); } };
  const fill = (): void => { const q = i.value.trim().toLowerCase(), m = keys.filter((k) => !q || k.startsWith(q) || k.startsWith(`!${q}`)).slice(0, 8); list.replaceChildren(...m.map((k, n) => { const li = document.createElement('li'); li.role = 'option'; li.id = `sr-${n}`; li.textContent = k; li.ariaSelected = 'false'; li.addEventListener('pointerdown', (e) => { e.preventDefault(); i.value = k; run(); }); return li; })); sel = -1; open(m.length > 0 && !(m.length === 1 && m[0] === q)); };
  function run(): void {
    const raw = i.value.trim(); if (!raw) return; const q = (raw.startsWith('!') ? raw : `!${raw}`).toLowerCase().replace(/\s+/g, ' '), nick = q.startsWith('!nama ') ? raw.slice(raw.indexOf(' ') + 1) : ''; i.value = ''; open(false);
    if (nick) { rename(nick); setName(nick); reply(`${state.name}, 99.`); return; }
    const k = keys.find((x) => x.toLowerCase() === q) ?? (q.startsWith('!join') ? keys[0] : keys.find((x) => x.length > 3 && q.startsWith(x))); if (!k) { reply(T.ui.unknown); return; }
    const [to, msg] = T.cmd[k]!; reply(msg); if (to) go(to); if (matchMedia('(pointer: coarse)').matches) i.blur();
  }
  i.addEventListener('focus', () => { out.hidden = true; fill(); }); i.addEventListener('input', fill); i.addEventListener('blur', () => open(false));
  i.addEventListener('keydown', (e) => { const n = list.children.length; if (e.key === 'Escape') { open(false); return; } if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !n) return; e.preventDefault(); if (list.hidden) fill(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; [...list.children].forEach((c, j) => { c.ariaSelected = String(j === sel); }); i.setAttribute('aria-activedescendant', `sr-${sel}`); i.value = list.children[sel]!.textContent!; });
  f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
}
