// Almacén de EJEMPLO: datos inventados en memoria (definicion/ejemplo/v5.yml), con la misma interfaz que tendrá el de Firestore.
// Sirve para ver y medir el DS aplicado: guarda con un retardo, devuelve el cambio a quien escucha y, cada cierto tiempo, cambia un dato
// «desde fuera» para que se vea la interfaz viva. Nunca va a producción.
const datos = await (await fetch(new URL('ejemplo.json', import.meta.url))).json(), oyentes = new Map();
const di = id => oyentes.get(id)?.forEach(cb => cb(structuredClone(datos[id] ?? null)));
const pon = c => Object.entries(c ?? {}).forEach(([id, v]) => { Object.assign(datos[id] ??= {}, v); di(id); });
const tras = (ms, f) => new Promise(ok => setTimeout(() => ok(f?.()), ms));
export const almacen = {
  escucha(id, contexto, cb) { (oyentes.get(id) ?? oyentes.set(id, new Set()).get(id)).add(cb); tras(80, () => oyentes.get(id).has(cb) && cb(structuredClone(datos[id] ?? null))); return () => oyentes.get(id).delete(cb); },
  escribe(id, ruta, valor) { return tras(450, () => { const p = ruta.split('.'), campo = p.pop(); let o = datos[id] ??= {}; for (const k of p) o = Array.isArray(o) ? o.find(f => String(f.id) === k) : (o[k] ??= {}); o[campo] = valor; di(id); }); },
  // cada botón hace lo que dice definicion/ejemplo/v5.yml › acciones: ir a otra pantalla, quitar la fila, cambiar datos (ahora y «luego») y avisar
  accion(fn, { pn, k, pt }) { let a = datos.acciones?.[fn] ?? {}; return tras(450, () => {
    if (a.va === pt && a.aqui) a = a.aqui;   // ya está en esa pantalla
    else if (a.va) { const u = JSON.parse(document.querySelector('[data-urls]')?.dataset.urls ?? '{}')[a.va]; if (u != null) return void (location.href = u + (a.va === 'PT-003' ? '#' + (k ?? 'KR-26-0041') : '')); }
    const d = datos[pn];
    if (a.quita && d?.filas) { d.filas = k != null ? d.filas.filter(f => String(f.id) !== k) : d.filas.slice(1); if (typeof d.n === 'number') d.n = Math.max(0, d.n - 1); di(pn); }
    pon(a.cambia); if (a.luego) setTimeout(() => pon(a.luego), 2500); if (a.cierra) location.hash = '';
    return a.aviso ? { aviso: a.aviso } : undefined; }); },
};
// algo cambia «desde fuera»: llega un mensaje y se mueve una cifra
setInterval(() => { datos.menu['PT-026'] = (datos.menu['PT-026'] ?? 0) + 1; di('menu'); const c = datos['PN-003']?.filas?.[0]; if (c) { c.valor = String(+c.valor + 1); di('PN-003'); } }, 9000);
