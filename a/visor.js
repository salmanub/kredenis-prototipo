// Visor del plano: deshacer, rehacer y compartir (Albert, 4 dic 2026, 14:22: «con su script mínimo», el del Visor3D de reformar.barcelona).
// Sin él el visor funciona entero y estos botones no salen. La combinación elegida va tras el encargo en la dirección (#KR-…/vista.zoom.luz.acabado.suelo.pintura).
const v = document.querySelector('k-plano'), a = v?.querySelector('.acciones');
if (a) {
  const [bu, br, bc] = a.querySelectorAll('button'), N = ['vista', 'zoom', 'luz', 'acabado', 'suelo', 'pintura'], U = [], R = [], id = location.hash.slice(1).split('/')[0];
  const q = (n, x) => v.querySelector(`[name="pv-${n}"]` + (x == null ? ':checked' : `[value="${x}"]`)), leer = () => N.map(n => q(n)?.value ?? '');
  const poner = e => e.forEach((x, i) => { const r = q(N[i], x); if (r) r.checked = true; });
  const marca = () => { bu.disabled = !U.length; br.disabled = !R.length; history.replaceState(null, '', `#${id}/${act.join('.')}`); };
  const mover = (de, en) => { if (!de.length) return; en.push(act); act = de.pop(); poner(act); marca(); };
  let act = leer(); const h = decodeURIComponent(location.hash.split('/')[1] ?? '').split('.');
  if (h.length === N.length) { poner(h); act = leer(); }
  v.addEventListener('change', e => { if (!N.includes(e.target.name?.slice(3))) return; U.push(act); if (U.length > 20) U.shift(); R.length = 0; act = leer(); marca(); });
  bu.onclick = () => mover(U, R); br.onclick = () => mover(R, U);
  v.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? mover(R, U) : mover(U, R); } });
  bc.onclick = async () => { const d = { title: document.title, url: location.href }; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); bc.dataset.ok = ''; setTimeout(() => delete bc.dataset.ok, 2500); } } catch { /* cancelado */ } };
  a.hidden = false; marca();
}
