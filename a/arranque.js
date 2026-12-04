// Arranque: une la pantalla (k-app o k-puerta) con su almacén. En la construcción de ejemplo, ./almacen.js es marco/almacen-ejemplo.js;
// en producción será el adaptador de Firestore (pendiente: docs/DS-V5-APLICADO.md › Lo que falta).
import { enlazar } from './enlazador.js';
import { almacen } from './almacen.js';
const raiz = document.querySelector('[data-t]');
enlazar(raiz, almacen, { t: JSON.parse(raiz.dataset.t), contexto: { pt: raiz.dataset.pt, rol: raiz.dataset.rol, id: location.hash.slice(1).split('/')[0] } });
if (document.querySelector('k-plano')) import('./visor.js');
import('./cintas.js');   // las cintas se arrastran con el ratón   // deshacer, rehacer y compartir del visor del plano
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('../sw.js', import.meta.url)).catch(() => {});   // instalable y sin red (definicion/pwa.yml)
