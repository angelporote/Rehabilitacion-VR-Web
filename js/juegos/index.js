/* =========================================================
   juegos/index.js · Catálogo de salas de juego
   Cada juego con sala 3D tiene su carpeta js/juegos/<id>/ con escena.js
   (la sala, los objetos que se tocan y la cinemática) y su contenido en
   datos/juegos/<id>.json. Se cargan bajo demanda.
   Para añadir una sala: crea la carpeta, añade aquí su línea y pon
   "sala": true en su entrada de datos/vr.json.
   ========================================================= */
export const SALAS = {
  bingo: () => import('./bingo/escena.js?v=202612221335'),
  memoria: () => import('./memoria/escena.js?v=202612221335'),
  cocina: () => import('./cocina/escena.js?v=202612221335'),
  hamburgueseria: () => import('./hamburgueseria/escena.js?v=202612221335'),
  pizzeria: () => import('./pizzeria/escena.js?v=202612221335'),
  quenecesito: () => import('./quenecesito/escena.js?v=202612221335'),
};
