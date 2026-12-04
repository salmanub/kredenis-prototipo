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
// Arrastrar con el dedo o el ratón (Albert, 4 dic 2026, 15:50): en 3D gira la vista (de lado a lado) y la inclina (arriba y abajo); en planta mueve
// el plano. Dos dedos o la rueda acercan y alejan. Lo arrastrado se guarda en variables de estilo y se borra al elegir otra vista en el menú.
const esc = v?.querySelector('.escena');
if (esc) {
  const P = new Map(), num = n => parseFloat(getComputedStyle(v).getPropertyValue(n)) || 0, pon = (n, x) => v.style.setProperty(n, x);
  const planta = () => v.querySelector('[name="pv-vista"]:checked')?.value === 'planta', dist = () => { const [a, b] = [...P.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  let d0 = 0, z0 = 1;
  esc.addEventListener('pointerdown', e => { esc.setPointerCapture(e.pointerId); v.toggleAttribute('data-arrastra', true); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (P.size === 2) { d0 = dist(); z0 = num('--zoom') || 1; } });
  esc.addEventListener('pointermove', e => {
    const a = P.get(e.pointerId); if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y; P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 2) return pon('--zoom', Math.min(4, Math.max(0.5, z0 * dist() / d0)).toFixed(2));
    if (planta()) { pon('--dx', `${(num('--dx') + dx / 16).toFixed(2)}rem`); pon('--dy', `${(num('--dy') + dy / 16).toFixed(2)}rem`); }
    else { pon('--rz', `${(num('--rz') + dx * 0.4).toFixed(1)}deg`); pon('--rx', `${Math.min(85, Math.max(10, num('--rx') - dy * 0.3)).toFixed(1)}deg`); }
  });
  for (const t of ['pointerup', 'pointercancel']) esc.addEventListener(t, e => { P.delete(e.pointerId); if (!P.size) v.removeAttribute('data-arrastra'); });
  esc.addEventListener('wheel', e => { e.preventDefault(); pon('--zoom', Math.min(4, Math.max(0.5, (num('--zoom') || 1) * (e.deltaY < 0 ? 1.1 : 0.9))).toFixed(2)); }, { passive: false });
  v.addEventListener('change', e => { if (/^pv-(vista|zoom)$/.test(e.target.name)) for (const n of ['--rx', '--rz', '--dx', '--dy', '--zoom']) v.style.removeProperty(n); });
}
