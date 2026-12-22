/* =========================================================
   lobby/main.js · El Lobby: lo que se ve al entrar en las gafas
   Dos modos:
   - "pantalla": vista sentada frente a la pantalla "Elige un juego"
   - "libre":    primera persona por la habitación (WASD/flechas + ratón)
   La Receta de Cocina tiene varias recetas: al tocarla, la pantalla pasa a
   "Elige tu receta" y cada receta lleva a su sala.
   R vuelve siempre a la pantalla. El indicador de la esquina muestra
   el modo, los controles y un plano con la posición.
   ========================================================= */
import * as THREE from 'three';
import { crearMotor } from '../nucleo/motor.js?v=202612221335';
import { gsap, D, reduceMotion } from '../nucleo/util.js?v=202612221335';
import { cargarJSON, esc } from '../nucleo/datos.js?v=202612221335';
import { crearSala, LIMITES, MESA } from './sala.js?v=202612221335';
import { crearPantalla } from './pantalla.js?v=202612221335';
import { crearJugador } from '../nucleo/jugador.js?v=202612221335';
import { crearPlano } from '../nucleo/plano.js?v=202612221335';
import { SALAS } from '../juegos/index.js?v=202612221335';

const $ = id => document.getElementById(id);
const lienzo = $('scene');
const motor = crearMotor(lienzo);

/* ---------- Escena ---------- */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xD9C6A6);
scene.environment = motor.entorno; scene.environmentIntensity = 0.22;
scene.add(new THREE.HemisphereLight(0xFFF3E0, 0x8A6A4A, 0.72));
scene.add(new THREE.AmbientLight(0xFFE9D0, 0.15));
const camera = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.03, 50);

const { obstaculos, silla } = crearSala(scene);

/* ---------- Pantalla sobre la mesa ---------- */
let pantalla, juegos = [], opcionesLobby = {};
const centroPantalla = new THREE.Vector3(), normalPantalla = new THREE.Vector3();
function montarPantalla(){
  pantalla = crearPantalla(juegos, opcionesLobby);
  const p = pantalla.grupo;
  p.position.set(MESA.x, MESA.alto + 0.06 + pantalla.ALTO/2 + 0.05, MESA.z - 0.08);
  p.rotation.x = -0.16;                                                 // inclinada hacia atrás, como en las gafas
  scene.add(p);
  // Peana
  const peana = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.22), new THREE.MeshStandardMaterial({ color:0x2B2620, metalness:0.4, roughness:0.5 }));
  peana.position.set(MESA.x, MESA.alto + 0.015, MESA.z - 0.1); scene.add(peana);
  const pie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.04), peana.material);
  pie.position.set(MESA.x, MESA.alto + 0.08, MESA.z - 0.14); scene.add(pie);
  p.updateMatrixWorld();
  p.getWorldPosition(centroPantalla);
  normalPantalla.set(0, 0, 1).applyQuaternion(p.quaternion);
}

/* ---------- Vista "pantalla": la cámara encuadra el monitor ---------- */
function vistaPantalla(){
  // Distancia para que la pantalla ocupe ~90 % del ancho (o del alto) visible
  const vFov = THREE.MathUtils.degToRad(camera.fov), hFov = 2*Math.atan(Math.tan(vFov/2)*camera.aspect);
  const dist = Math.max((pantalla.ANCHO*0.72) / Math.tan(hFov/2), (pantalla.ALTO*0.95) / Math.tan(vFov/2));
  const pos = centroPantalla.clone().addScaledVector(normalPantalla, dist);
  const m = new THREE.Matrix4().lookAt(pos, centroPantalla, new THREE.Vector3(0,1,0));
  return { pos, rot:new THREE.Euler().setFromRotationMatrix(m, 'YXZ') };
}

/* ---------- Jugador en primera persona ---------- */
const jugador = crearJugador({ camera, limites:LIMITES, obstaculos });

/* ---------- Modos ---------- */
let modo = 'pantalla';           // 'pantalla' | 'libre' | 'viaje'
const cuerpo = document.body;
function ponerModo(m){
  modo = m; cuerpo.dataset.modo = m; pintarIndicador();
  silla.visible = m !== 'pantalla';      // sentados frente a la pantalla, la silla es la nuestra: no se ve
}

function animarCamara(destino, alTerminar){
  const desde = { p:camera.position.clone(), q:camera.quaternion.clone() };
  const qDestino = new THREE.Quaternion().setFromEuler(destino.rot);
  const t = { k:0 };
  gsap.to(t, { k:1, duration:D(1.1), ease:'power2.inOut',
    onUpdate:() => { camera.position.lerpVectors(desde.p, destino.pos, t.k); camera.quaternion.slerpQuaternions(desde.q, qDestino, t.k); },
    onComplete:alTerminar });
}

function entrarLibre(){
  if(modo !== 'pantalla') return;
  cerrarFicha();
  ponerModo('viaje');
  pantalla.pintar(-1);
  // Nos levantamos de la silla y damos un paso atrás
  jugador.colocar(0.55, 0.15, centroPantalla);
  pedirRaton();
  animarCamara(jugador.vista(), () => { jugador.activar(true); ponerModo('libre'); });
}

function volverPantalla(){
  if(modo === 'pantalla' || modo === 'viaje') return;
  jugador.activar(false);
  soltarRaton();
  ponerModo('viaje');
  animarCamara(vistaPantalla(), () => ponerModo('pantalla'));
}

/* ---------- Ratón capturado (pointer lock) ---------- */
const puedeCapturar = 'pointerLockElement' in document && lienzo.requestPointerLock;
function pedirRaton(){ if(puedeCapturar){ try{ const r = lienzo.requestPointerLock(); r && r.catch && r.catch(() => {}); }catch{} } }
function soltarRaton(){ if(document.pointerLockElement) document.exitPointerLock(); }
const capturado = () => document.pointerLockElement === lienzo;
document.addEventListener('pointerlockchange', () => { cuerpo.classList.toggle('capturado', capturado()); pintarIndicador(); });

/* ---------- Tocar la pantalla ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function tarjetaBajo(nx, ny){
  if(!pantalla) return -1;
  ndc.set(nx, ny); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(pantalla.pantalla)[0];
  return hit && hit.distance < 3.5 ? pantalla.tarjetaEn(hit.uv) : -1;   // en modo libre hay que acercarse
}
let resaltada = -1;
function resaltar(i){
  if(i === resaltada || pantalla.cambiando) return;
  resaltada = i; pantalla.pintar(i);
  const j = pantalla.tarjetas[i]?.juego; if(j && j.sala) precargar(j.id);
}
// La sala de la tarjeta señalada se va descargando: al tocarla, entra antes
const precargadas = new Set();
function precargar(id){
  if(precargadas.has(id) || !SALAS[id]) return;
  precargadas.add(id); SALAS[id]().catch(() => {}); fetch(`../datos/juegos/${id}.json`).catch(() => {});
}

/* ---------- Juegos ⇄ recetas ---------- */
let enRecetas = null;                   // el juego cuyas recetas se están viendo
function verRecetas(j, id){
  enRecetas = j; resaltada = -1;
  pantalla.verRecetas(j, D(0.5)); cambiarBotones(id || j.recetas[0].id);
}
function verJuegos(){
  if(!enRecetas) return;
  const id = enRecetas.id; enRecetas = null; resaltada = -1;
  pantalla.verJuegos(D(0.5)); cambiarBotones(id);
}
// Los botones del teclado son los de la página que se ve, con el foco en su tarjeta cuando termina el cambio
function cambiarBotones(id){
  $('tarjetasTeclado').innerHTML = ''; montarBotonesTarjeta(); pintarIndicador();
  $('salirTexto').textContent = enRecetas ? 'Volver a los juegos' : 'Quitarse las gafas';
  gsap.delayedCall(D(0.52), () => { if(modo === 'pantalla' && !cuerpo.dataset.saliendo) botonesTarjeta[pantalla.tarjetas.findIndex(t => t.juego && t.juego.id === id)]?.focus({ preventScroll:true }); });
}
function tocarTarjeta(i){
  if(pantalla.cambiando) return;
  const t = pantalla.tarjetas[i]; if(!t) return;
  if(t.volver) verJuegos();
  else if(t.juego.recetas) verRecetas(t.juego);
  else abrirFicha(t.juego);
}

lienzo.addEventListener('pointermove', e => {
  if(modo === 'libre'){
    if(capturado()) jugador.mirar(e.movementX, e.movementY);
    else if(e.buttons & 1) jugador.mirar(e.movementX * 1.6, e.movementY * 1.6);   // sin captura: mirar arrastrando
    return;
  }
  if(modo !== 'pantalla') return;
  const i = tarjetaBajo(e.clientX/innerWidth*2 - 1, -(e.clientY/innerHeight)*2 + 1);
  resaltar(i);
  lienzo.classList.toggle('sobre', i >= 0);
});
let pulsado = null;
lienzo.addEventListener('pointerdown', e => { pulsado = { x:e.clientX, y:e.clientY }; });
lienzo.addEventListener('click', e => {
  const movido = pulsado ? Math.hypot(e.clientX - pulsado.x, e.clientY - pulsado.y) : 0;
  if(modo === 'pantalla'){
    const i = tarjetaBajo(e.clientX/innerWidth*2 - 1, -(e.clientY/innerHeight)*2 + 1);
    if(i >= 0) tocarTarjeta(i);
  } else if(modo === 'libre'){
    if(!capturado() && puedeCapturar && movido < 6){ pedirRaton(); return; }       // volver a capturar el ratón
    const i = capturado() ? tarjetaBajo(0, 0) : tarjetaBajo(e.clientX/innerWidth*2 - 1, -(e.clientY/innerHeight)*2 + 1);
    if(i >= 0 && movido < 6){ tocar(); tocarTarjeta(i); }
  }
});
function tocar(){ const m = $('mano'); m.classList.remove('toca'); void m.offsetWidth; m.classList.add('toca'); }

/* ---------- Ficha del juego (provisional: aún está por decidir cómo se mostrará) ---------- */
const ficha = $('ficha');
let focoAntes = null;
function abrirFicha(j){
  if(j.sala){ irASala(j); return; }
  soltarRaton();
  focoAntes = document.activeElement;
  $('fichaCuerpo').innerHTML = `
    <span class="fam" style="--c:${esc(j.color)}">${esc(j.lema)}</span>
    <h2>${esc(j.nombre)}</h2>
    <p>${esc(j.texto)}</p>
    <p class="nota">Aquí irá la información completa del juego. Estamos decidiendo cómo mostrarla.</p>
    <a class="ghost" href="info.html#${esc(j.id)}">Leer la ficha en texto</a>`;
  ficha.classList.add('open');
  $('fichaCerrar').focus({ preventScroll:true });
}
function cerrarFicha(){
  if(!ficha.classList.contains('open')) return;
  ficha.classList.remove('open');
  if(focoAntes && document.contains(focoAntes)) focoAntes.focus({ preventScroll:true });   // el foco vuelve a donde estaba
}
$('fichaCerrar').addEventListener('click', () => { cerrarFicha(); if(modo === 'libre') pedirRaton(); });

/* ---------- Juegos con sala 3D propia: fundido a negro y a su sala ---------- */
function irASala(j){
  if(cuerpo.dataset.saliendo) return;
  cuerpo.dataset.saliendo = '1';
  jugador.activar(false); soltarRaton();
  const ir = () => { location.href = `juego.html?id=${encodeURIComponent(j.id)}`; };
  if(reduceMotion){ ir(); return; }
  setTimeout(ir, 1500);
  // Nos acercamos a la pantalla mientras se funde: se entra en el juego, no se cambia de página
  if(modo === 'pantalla'){ const p = camera.position.clone().lerp(centroPantalla, 0.45); gsap.to(camera.position, { x:p.x, y:p.y, z:p.z, duration:0.6, ease:'power2.in' }); }
  gsap.to('.lobby-ui > *', { autoAlpha:0, duration:0.25 });
  gsap.to('.fundido-negro', { autoAlpha:1, duration:0.45, delay:0.12, ease:'power1.in', onComplete:ir });
}

/* ---------- Teclado y botones ---------- */
addEventListener('keydown', e => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const enFicha = ficha.classList.contains('open');
  if(e.code === 'Escape' && enFicha){ cerrarFicha(); return; }
  // Esc: quitarse las gafas y volver a la portada (con el ratón capturado, el primer Esc solo lo suelta: lo hace el navegador)
  if(e.code === 'Escape' && !enFicha){ enRecetas ? verJuegos() : quitarseGafas(); return; }
  if(enFicha) return;                                                    // con la ficha abierta, el teclado es para ella
  if(e.code === 'KeyR'){ volverPantalla(); return; }
  if(modo === 'pantalla'){
    if(e.code === 'KeyL'){ entrarLibre(); return; }
    // Flechas: moverse entre las tarjetas (rejilla de 3 columnas)
    const mov = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-3, ArrowDown:3 }[e.code];
    if(mov !== undefined){
      e.preventDefault();
      const disponibles = botonesTarjeta.filter(Boolean);
      if(enRecetas && Math.abs(mov) === 3){ (mov > 0 ? disponibles[disponibles.length - 1] : disponibles[0]).focus(); return; }     // abajo está «Juegos»
      const actual = botonesTarjeta.indexOf(document.activeElement);
      if(actual < 0){ disponibles[0] && disponibles[0].focus(); return; }   // la primera vez, a la primera tarjeta
      let i = actual + mov;
      while(i >= 0 && i < botonesTarjeta.length && !botonesTarjeta[i]) i += Math.sign(mov);
      (botonesTarjeta[i] || disponibles[0]).focus();
    }
  } else if(modo === 'libre' && (e.code === 'Enter' || e.code === 'Space')){
    e.preventDefault();
    const i = tarjetaBajo(0, 0);
    tocar();
    if(i >= 0) tocarTarjeta(i);
  }
});

/* ---------- Tarjetas con teclado: un botón invisible por tarjeta (Tab y Enter) ---------- */
let botonesTarjeta = [];
function montarBotonesTarjeta(){
  const nav = $('tarjetasTeclado');
  botonesTarjeta = pantalla.tarjetas.map((t, i) => {
    if(!t.juego && !t.volver) return null;
    const b = document.createElement('button');
    b.className = 'solo-lector';
    b.textContent = t.volver ? `Volver a ${t.volver}` : `${t.juego.nombre}: ${t.juego.lema}`;
    b.addEventListener('focus', () => { if(modo === 'pantalla') resaltar(i); });
    b.addEventListener('blur', () => { if(modo === 'pantalla') resaltar(-1); });
    b.addEventListener('click', () => { if(modo === 'pantalla') tocarTarjeta(i); });
    nav.appendChild(b);
    return b;
  });
}
$('libre').addEventListener('click', entrarLibre);
$('volver').addEventListener('click', () => { cerrarFicha(); volverPantalla(); });

/* ---------- Indicador de la esquina: modo, controles y plano ---------- */
function pintarIndicador(){
  const libre = modo === 'libre';
  $('indModo').textContent = libre ? 'Modo libre' : modo === 'viaje' ? '…' : 'Modo pantalla';
  $('indAyuda').innerHTML = libre
    ? `<li><kbd>W A S D</kbd> o <kbd>↑↓</kbd> moverte</li><li><kbd>Ratón</kbd>, <kbd>←→</kbd> o <kbd>Q E</kbd> mirar</li><li><kbd>Clic</kbd> o <kbd>Enter</kbd> tocar la pantalla</li><li><kbd>R</kbd> volver a la pantalla</li><li><kbd>Esc</kbd> ${capturado() ? 'soltar el ratón' : enRecetas ? 'volver a los juegos' : 'quitarse las gafas'}</li>`
    : `<li><kbd>Clic</kbd> en ${enRecetas ? 'una receta' : 'un juego'}, o <kbd>←↑↓→</kbd> y <kbd>Enter</kbd></li><li><kbd>L</kbd> moverte libremente</li><li><kbd>Esc</kbd> ${enRecetas ? 'volver a los juegos' : 'quitarse las gafas'}</li>`;
}
// Plano: la habitación desde arriba, con la pantalla en verde
const pintarPlano = crearPlano($('plano'), LIMITES, obstaculos, (g, X, Z, k) => {
  g.fillStyle = '#5FF2D2'; g.fillRect(X(-pantalla.ANCHO/2), Z(MESA.z - 0.12), pantalla.ANCHO*k, 3);
});

/* ---------- Tamaño de pantalla y bucle ---------- */
function redimensionar(){
  camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
  motor.redimensionar(innerWidth, innerHeight);
  if(pantalla && modo === 'pantalla'){ const v = vistaPantalla(); camera.position.copy(v.pos); camera.rotation.copy(v.rot); }
}
addEventListener('resize', redimensionar);

const reloj = new THREE.Clock();
function bucle(){
  const dt = Math.min(reloj.getDelta(), 0.1);
  jugador.actualizar(dt);
  // En modo libre, la tarjeta que hay en el centro de la vista (donde apunta la mano) se resalta
  if(modo === 'libre') resaltar(tarjetaBajo(0, 0));
  pintarPlano(camera);
  motor.dibujar(scene, camera, { fuerza:0 });
  motor.vigilarRendimiento(dt);
}

/* ---------- Llegada desde la cinemática: las lentes se abren ---------- */
function abrirVisor(){
  const html = document.documentElement;
  if(!html.classList.contains('cinematica')) return;
  try{ sessionStorage.removeItem('rvr-cinematica'); }catch{}
  const visor = $('visor');
  gsap.fromTo(visor, { '--r':'0vmax' }, { '--r':'80vmax', duration:D(1.6), ease:'power2.out', delay:D(0.3),
    onComplete:() => { html.classList.remove('cinematica'); gsap.set(visor, { autoAlpha:0 }); } });
}

/* ---------- Quitarse las gafas: las lentes se cierran y volvemos al salón ---------- */
function quitarseGafas(e){
  e && e.preventDefault();
  if(cuerpo.dataset.saliendo) return;
  cuerpo.dataset.saliendo = '1';
  jugador.activar(false); soltarRaton(); cerrarFicha();
  const destino = new URL('../', location.href).href;
  const ir = () => { try{ sessionStorage.setItem('rvr-quitar', '1'); }catch{} location.href = destino; };
  if(reduceMotion){ ir(); return; }
  setTimeout(ir, 3000);
  gsap.timeline({ onComplete:ir })
    .to('.lobby-ui > *', { autoAlpha:0, duration:0.3 }, 0)
    .fromTo($('visor'), { autoAlpha:1, '--r':'80vmax' }, { '--r':'0vmax', duration:0.9, ease:'power2.in' }, 0.1)
    .to({}, { duration:0.15 });
}
$('salir').addEventListener('click', e => { if(enRecetas){ e.preventDefault(); verJuegos(); } else quitarseGafas(e); });

/* ---------- Arranque ---------- */
let desde = '';                         // de qué juego volvemos
// Seleccionada de inicio la primera tarjeta (Enter ya la abre), cuando la interfaz ya se ve
function seleccionarInicio(){
  if(document.activeElement !== document.body || modo !== 'pantalla') return;
  // Si volvemos de la sala de un juego, queda seleccionada su tarjeta
  const i = pantalla.tarjetas.findIndex(t => t.juego && t.juego.id === desde);
  const boton = botonesTarjeta[i] || botonesTarjeta.find(Boolean); boton && boton.focus({ preventScroll:true });
}

(async () => {
  try{
    const datos = await cargarJSON('../datos/vr.json');
    juegos = datos.juegos; opcionesLobby = datos.lobby || {};
    montarPantalla();
    // Si volvemos de una receta, la pantalla sigue en las recetas
    try{ desde = sessionStorage.getItem('rvr-desde-juego') || ''; sessionStorage.removeItem('rvr-desde-juego'); }catch{}
    const con = juegos.find(j => j.recetas && j.recetas.some(r => r.id === desde));
    if(con){ enRecetas = con; pantalla.verRecetas(con, 0); $('salirTexto').textContent = 'Volver a los juegos'; }
    montarBotonesTarjeta();
    redimensionar();
    ponerModo('pantalla');
    await motor.preparar(scene, camera);
    motor.renderer.setAnimationLoop(bucle);
    $('loader').classList.add('done');
    // Moverse libremente necesita teclado: en pantallas táctiles sin ratón no se ofrece
    if(matchMedia('(hover: none) and (pointer: coarse)').matches) cuerpo.classList.add('tactil');
    gsap.from('.lobby-ui > *', { autoAlpha:0, y:12, duration:D(0.6), stagger:0.08, delay:D(0.2), onComplete:seleccionarInicio });
    abrirVisor();
    gsap.to('.fundido-negro', { autoAlpha:0, duration:D(0.6), onComplete:() => document.documentElement.classList.remove('fundido') });
  }catch(err){
    console.error(err);
    document.documentElement.classList.remove('fundido', 'cinematica');
    $('loader').innerHTML = 'No se pudo cargar el Lobby. <a href="info.html">Ver la información en texto</a>';
  }
})();
