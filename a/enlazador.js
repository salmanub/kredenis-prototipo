// Enlazador: el único JavaScript del CRM. Une las marcas del HTML estático con el almacén (Firestore), en vivo y en los dos sentidos.
//   data-pn / data-doc  → un documento del almacén; dentro, las rutas son relativas a él (y, en una fila, a la fila)
//   data-dato="ruta"    → texto · data-si → se ve o no · data-atr="atributo:ruta …" → atributos · data-actual (y data-entre) → paso actual entre [data-valor]
//   <template data-lista="ruta"> → una fila por elemento, con clave (id): entra, cambia y sale sin repintar las demás
//   data-edita="ruta"   → se guarda al cambiar: guardando → guardada → (se va) o no guardada · data-accion="FN-xxx" → una orden
// Solo se toca el nodo cuyo dato cambia. El movimiento es de CSS (data-destello, data-entra, data-sale): aquí solo se ponen y se quitan marcas.
// almacen = { escucha(id, contexto, (doc, error) => …) → cancelar, escribe(id, ruta, valor, contexto) → Promise, accion(fn, contexto) → Promise }
const AMBITO = '[data-k], [data-pn], [data-doc]', T = { destello: 1200, sale: 260, guardada: 1600, aviso: 4000, avanza: 280 };

// Una pregunta por pantalla (Albert, 4 dic 2026): elegir una opción de [data-avanza] con el dedo o el ratón pasa al [data-paso] siguiente (su ancla),
// tras un instante para ver lo elegido, y le lleva el foco. Con el teclado elegir no es confirmar: se sigue con «Continuar», que funciona también sin JS.
// En los pasos de campos, Intro hace de «Continuar» (13:05: «cuando se termina de rellenar los datos, no pasa nada»).
export function avanzar(raiz, { espera = (ms, f) => setTimeout(f, ms), ventana = globalThis.window } = {}) {
  let puntero = false;
  const pasa = paso => { let sig = paso.nextElementSibling; while (sig && !sig.matches('[data-paso]')) sig = sig.nextElementSibling;
    if (sig?.id) espera(T.avanza, () => { ventana.location.hash = '#' + sig.id; sig.querySelector('input, select, textarea, button')?.focus({ preventScroll: true }); }); };
  const marca = ev => { puntero = ev.type === 'pointerdown';   // Intro en un campo de un paso: como «Continuar» si está completo; nunca envía a medias ni corta un texto en composición (IME)
    const c = ev.target, paso = ev.key === 'Enter' && !ev.isComposing && c.matches?.('input:not([type=radio], [type=checkbox], [type=submit], [type=button], [type=reset], [type=image])')
      && c.closest('[data-paso]:not(:has([type=submit]))'); if (!paso) return;   // el paso del envío lo decide el navegador (no salta a «hecho» sin enviar)
    ev.preventDefault(); const falta = [...paso.querySelectorAll('input, select, textarea')].find(e => !(e.checkValidity?.() ?? true));
    falta ? falta.reportValidity?.() : pasa(paso); };   // si falta un dato, el navegador dice cuál (nunca «no pasa nada»)
  const ir = ev => {   // una pulsación vale para un solo clic: otro clic sin puntero ni tecla (un lector de pantalla) no avanza
    const r = ev.target; if (r.type !== 'radio') return;
    const paso = puntero && r.closest('[data-avanza]')?.closest('[data-paso]'); puntero = false; if (paso) pasa(paso);
  };
  raiz.addEventListener('pointerdown', marca); raiz.addEventListener('keydown', marca); raiz.addEventListener('click', ir);
  return () => { raiz.removeEventListener('pointerdown', marca); raiz.removeEventListener('keydown', marca); raiz.removeEventListener('click', ir); };
}

export function enlazar(raiz, almacen, { contexto = {}, t = {}, espera = (ms, f) => setTimeout(f, ms), ventana = globalThis.window } = {}) {
  const lee = (o, ruta) => ruta.split('.').reduce((a, k) => a?.[k], o), rutas = new WeakMap(), filas = new WeakMap(), propio = new WeakMap(), cancelar = [];
  const propios = (ambito, sel) => [...(ambito.matches(sel) ? [ambito] : []), ...[...ambito.querySelectorAll(sel)].filter(el => el.closest(AMBITO) === ambito)];
  const marca = (el, a, ms) => { el.setAttribute(a, ''); espera(ms, () => el.removeAttribute(a)); };
  const pon = (el, v, vivo) => { const s = v == null ? '' : String(v); if (el.textContent !== s) { el.textContent = s; if (vivo) marca(el, 'data-destello', T.destello); } };
  const campo = (el, v, vivo) => {
    const caja = el.closest('label') ?? el;
    if (el.type === 'checkbox') { if (el.checked !== !!v) { el.checked = !!v; if (vivo) marca(caja, 'data-destello', T.destello); } return; }
    const s = v == null ? '' : String(v);
    if (el.value !== s && el.ownerDocument.activeElement !== el) { el.value = s; if (vivo) marca(caja, 'data-destello', T.destello); }
  };
  // mientras se guarda un dato (o si no se ha guardado), su estado y su nota los pone el enlazador, no lo que llega; el valor, solo tras guardarse
  const di = (el, e, s) => { const caja = el.closest('label') ?? el, nota = caja.querySelector('[role="status"]'); caja.setAttribute('data-estado', e); if (nota) nota.textContent = s ?? ''; el.toggleAttribute('aria-busy', e === 'guardando'); };
  const actual = (el, v, entre) => { for (const h of el.querySelectorAll('[data-valor]')) h.toggleAttribute('hidden', Array.isArray(entre) && !entre.includes(h.dataset.valor));
    const hs = [...el.querySelectorAll('[data-valor]:not([hidden])')], i = hs.findIndex(h => h.dataset.valor === String(v));
    hs.forEach((h, j) => { h.toggleAttribute('data-hecho', j < i); j === i ? (h.setAttribute('aria-current', 'step'), h.setAttribute('data-de', `${j + 1} ${t.de ?? '/'} ${hs.length}`)) : (h.removeAttribute('aria-current'), h.removeAttribute('data-de')); }); };
  const lista = (tpl, datos, vivo, ruta) => {
    const padre = tpl.parentNode, tengo = filas.get(tpl) ?? filas.set(tpl, new Map()).get(tpl), veo = new Set();
    let ancla = tpl;
    (Array.isArray(datos) ? datos : []).forEach((f, i) => {
      const k = String(f?.id ?? i), nueva = !tengo.has(k); veo.add(k);
      const n = tengo.get(k) ?? tengo.set(k, tpl.content.firstElementChild.cloneNode(true)).get(k);
      if (nueva) { n.setAttribute('data-k', k); if (vivo) marca(n, 'data-entra', T.sale); }
      if (ancla.nextSibling !== n) padre.insertBefore(n, ancla.nextSibling);
      pinta(n, f, vivo && !nueva, [...ruta, k]); ancla = n;
    });
    for (const [k, n] of tengo) if (!veo.has(k)) { tengo.delete(k); n.setAttribute('data-sale', ''); espera(T.sale, () => n.remove()); }
  };
  const pinta = (ambito, d, vivo, ruta) => {
    for (const el of propios(ambito, '[data-dato]')) pon(el, lee(d, el.dataset.dato), vivo);
    for (const el of propios(ambito, '[data-si]')) el.toggleAttribute('hidden', !lee(d, el.dataset.si));
    for (const el of propios(ambito, '[data-atr]')) for (const par of el.dataset.atr.split(/\s+/).filter(Boolean)) { const [a, r] = par.split(':'), v = lee(d, r); v == null || v === false || v === '' ? el.removeAttribute(a) : el.setAttribute(a, v === true ? '' : v); }
    for (const el of propios(ambito, '[data-edita]')) { rutas.set(el, [...ruta, el.dataset.edita]); const p = propio.get(el); if (!p || p.e === 'guardada') campo(el, lee(d, el.dataset.edita), vivo); if (p) di(el, p.e, p.s); }
    for (const el of propios(ambito, '[data-actual]')) actual(el, lee(d, el.dataset.actual), el.dataset.entre && lee(d, el.dataset.entre));
    for (const tpl of propios(ambito, 'template[data-lista]')) lista(tpl, lee(d, tpl.dataset.lista), vivo, [...ruta, tpl.dataset.lista]);
  };
  for (const r of raiz.querySelectorAll('[data-pn], [data-doc]')) {
    const id = r.dataset.pn ?? r.dataset.doc; let visto = false;
    const estado = e => { if (!r.dataset.pn) return; r.setAttribute('data-estado-panel', e); const el = r.querySelector('[data-estado-texto]'); if (el && e !== 'listo') pon(el, r.getAttribute('data-' + e) ?? t[e], false); };
    cancelar.push(almacen.escucha(id, contexto, (d, error) => {
      if (error) return estado({ 'permission-denied': 'sinpermiso', unimplemented: 'sin_conectar' }[error.code] ?? 'error');
      pinta(r, d ?? {}, visto, []);
      estado(d == null || (Array.isArray(d.filas) && !d.filas.length && d.titulo == null) ? 'vacio' : 'listo'); visto = true;
    }));
  }
  let fuera = false;   // sin conexión: su aviso vuelve cuando se va uno pasajero
  const cartel = raiz.querySelector('.aviso'), avisa = (s, seVa) => { if (!cartel) return; s ??= fuera ? t.sin_conexion : ''; cartel.textContent = s; cartel.toggleAttribute('hidden', !s); if (s && seVa) espera(T.aviso, () => cartel.textContent === s && avisa()); };
  const fallo = e => ({ 'permission-denied': t.rechazado, 'invalid-argument': t.no_valido, 'failed-precondition': e?.message && e.message !== 'failed-precondition' ? `${t.faltan}: ${e.message}` : t.ya_cerrado }[e?.code] ?? null);
  const cambia = async ev => {
    const el = ev.target; if (!el.matches?.('[data-edita]') || !rutas.has(el)) return;
    const r = el.closest('[data-pn], [data-doc]'), yo = {}, fija = (e, s) => { propio.set(el, { e, s, yo }); di(el, e, s); }, mio = () => propio.get(el)?.yo === yo;   // manda la última escritura
    fija('guardando', t.guardando);
    try { await almacen.escribe(r.dataset.pn ?? r.dataset.doc, rutas.get(el).join('.'), el.type === 'checkbox' ? el.checked : el.value, contexto);
      if (!mio()) return;
      fija('guardada', t.guardado); marca(el.closest('label') ?? el, 'data-destello', T.destello); espera(T.guardada, () => mio() && (propio.delete(el), di(el, 'editable'))); }
    catch (e) { if (mio()) fija('no-guardada', fallo(e) ?? t.sin_guardar); }
  };
  const pulsa = async ev => {
    const b = ev.target.closest?.('[data-accion]'); if (!b || b.getAttribute('aria-busy') === 'true') return;
    b.setAttribute('aria-busy', 'true');
    try { const r = await almacen.accion(b.dataset.accion, { ...contexto, pn: b.closest('[data-pn]')?.dataset.pn, k: b.closest('[data-k]')?.dataset.k }); if (r?.aviso) avisa(r.aviso, true); }
    catch (e) { avisa(fallo(e) ?? t.sin_guardar_accion, true); }
    finally { b.removeAttribute('aria-busy'); }
  };
  const sin = () => { fuera = true; avisa(); }, con = () => { fuera = false; avisa(); }, alta = ev => { const d = ev.target.closest?.('.alta[open]'), k = ev.type === 'keydown'; if (!d || (k && ev.key !== 'Escape') || (ev.type === 'click' && !ev.target.closest('.alta a')) || (ev.type === 'focusout' && (!ev.relatedTarget || d.contains(ev.relatedTarget)))) return; d.removeAttribute('open'); if (k) d.querySelector('summary')?.focus?.(); };   // «Dar de alta» sobre el velo: Escape, elegir o sacar el foco la cierran (no se queda tapando la página)
  raiz.addEventListener('change', cambia); raiz.addEventListener('click', pulsa); for (const e of ['click', 'keydown', 'focusout']) raiz.addEventListener(e, alta); const sinAvanzar = avanzar(raiz, { espera, ventana });
  ventana?.addEventListener('offline', sin); ventana?.addEventListener('online', con);
  if (ventana?.navigator?.onLine === false) sin();
  return () => { sinAvanzar(); cancelar.forEach(f => f?.()); raiz.removeEventListener('change', cambia); raiz.removeEventListener('click', pulsa); for (const e of ['click', 'keydown', 'focusout']) raiz.removeEventListener(e, alta); ventana?.removeEventListener('offline', sin); ventana?.removeEventListener('online', con); };
}
