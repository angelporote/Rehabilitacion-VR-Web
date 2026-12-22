/* =========================================================
   datos.js · Ayudas sin 3D: cargar contenido JSON y escapar texto
   (las usan la portada y las páginas de proyecto)
   ========================================================= */

// ¿Está el navegador enseñando una página guardada de antes de publicar? Los textos llegan
// siempre nuevos, y con el código viejo no encajan: se renueva la página, una vez por versión.
const MIA = new URL(import.meta.url).searchParams.get('v');
const CLAVE = 'rvr-version:' + location.pathname;      // cada página se guarda por separado
const alDia = (async () => {
  try{
    const r = await fetch(new URL('../../datos/version.json', import.meta.url), { cache:'no-cache' });
    const { version } = await r.json();
    if(!MIA || version === MIA || sessionStorage.getItem(CLAVE) === version) return;
    sessionStorage.setItem(CLAVE, version);
    await fetch(location.href, { cache:'reload' });
    location.reload();
    return new Promise(() => {});          // no se pinta nada: la página ya se está renovando
  }catch(e){ /* sin version.json o sin sessionStorage: se sigue con lo que hay */ }
})();

// Carga un JSON relativo a la página
export async function cargarJSON(ruta){
  await alDia;
  const r = await fetch(ruta, { cache:'no-cache' });   // revalida siempre: los textos cambian sin tocar el código
  if(!r.ok) throw new Error(`No se pudo cargar ${ruta} (${r.status})`);
  return r.json();
}

// Escapa texto para meterlo en HTML sin riesgo
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
