// Cintas que se arrastran (Albert, 4 dic 2026, 15:50: «ídem las cintas arrastrables»): toda fila que se desplaza de lado (opciones del visor, pasos,
// filtros…) se arrastra con el ratón como con el dedo. Con el dedo ya lo hace el navegador; aquí solo el ratón. Si se arrastra, no cuenta como clic.
const cinta = el => { for (; el && el !== document.body; el = el.parentElement) { const s = getComputedStyle(el); if (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1) return el; } return null; };
let a = null;
document.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; const c = cinta(e.target); if (c) a = { c, x: e.clientX, s: c.scrollLeft, movido: false }; });
document.addEventListener('pointermove', e => { if (!a) return; const d = e.clientX - a.x; if (Math.abs(d) > 4) { a.movido = true; a.c.dataset.arrastra = ''; } if (a.movido) a.c.scrollLeft = a.s - d; });
document.addEventListener('pointerup', () => { if (a?.movido) { const c = a.c; delete c.dataset.arrastra; c.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true }); } a = null; });
