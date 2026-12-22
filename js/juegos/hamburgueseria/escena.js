/* =========================================================
   juegos/hamburgueseria/escena.js · La Hamburguesería, como en Unity
   (BurgerKitchen.unity)
   Encimera: carne cruda y plancha a la izquierda, plato en el centro,
   bandejas y botes a la derecha; el cliente, al otro lado de la ventana.
   Se tocan tres cosas:
   - el plato: cómo se juega
   - los ingredientes: qué datos se guardan
   - el cliente: cómo se hizo en Blender y cómo se comporta
   ========================================================= */
import * as THREE from 'three';
import { mesh } from '../../nucleo/util.js?v=202612221335';
import { MESA_Y, U, lit, texTexto } from '../comun/sala.js?v=202612221335';
import { crearRestaurante, crearPedido, crearHumo, sombra, bandeja, crearPlatoLoza, salto, llegaYPide, daLasGracias, ponerCliente, tocableCliente, vistaMesa, LIMITES, DIBUJO, CUADRO } from '../comun/restaurante.js?v=202612221335';
import { cargarCliente } from '../comun/cliente.js?v=202612221335';

const PLATO = U(0, MESA_Y, 0.33), PASE = U(0, MESA_Y + 0.004, 0.62);      // donde se monta y donde se entrega
const PLANCHA = U(-0.29, MESA_Y, 0.38), CRUDA = U(-0.50, MESA_Y, 0.30), BANDEJAS = U(0.27, MESA_Y, 0.36);
const PEDIDO = [['Carne', 'carne'], ['Queso', 'queso'], ['Tomate', 'tomate'], ['Lechuga', 'lechuga'], ['Kétchup', 'ketchup']].map(([nombre, d]) => ({ nombre, icono:DIBUJO[d] }));

/* ---------- Ingredientes (los de las bandejas y los del plato son iguales) ---------- */
const panM = lit(0xD9944A, 0.6), migaM = lit(0xF3DDB0, 0.9), quesoM = new THREE.MeshStandardMaterial({ color:0xF8B62A, roughness:0.45, side:THREE.DoubleSide });
const lechugaM = new THREE.MeshStandardMaterial({ color:0x62B548, roughness:0.6, side:THREE.DoubleSide }), semillaM = lit(0xFBEFD2, 0.7);
const R = 0.056;
function panArriba(){
  const g = new THREE.Group();
  const p = [[0, 0], [R, 0], [R*1.04, 0.008], [R*0.98, 0.02], [R*0.78, 0.034], [R*0.45, 0.043], [0, 0.046]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(p, 40), panM, 0, 0, 0, g);
  const s = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0026, 8, 6), semillaM, 22), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for(let i = 0; i < 22; i++){ const a = i*2.4, r = Math.sqrt(i/22)*R*0.72; m.compose(new THREE.Vector3(Math.cos(a)*r, 0.0455 - r*r*8.5, Math.sin(a)*r), q, new THREE.Vector3(1, 0.6, 1.5)); s.setMatrixAt(i, m); }
  g.add(s); return g;
}
function panAbajo(){ const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(R, R*0.94, 0.016, 40), panM, 0, 0.008, 0, g); mesh(new THREE.CylinderGeometry(R*0.95, R*0.95, 0.002, 40), migaM, 0, 0.0165, 0, g); return g; }
function carne(material){ const g = new THREE.Group(); const p = [[0, 0], [R*0.95, 0], [R*1.02, 0.006], [R*0.96, 0.013], [0, 0.014]].map(([a, b]) => new THREE.Vector2(a, b)); mesh(new THREE.LatheGeometry(p, 36), material, 0, 0, 0, g); return g; }
const lonchaRecta = () => { const g = new THREE.Group(); mesh(new THREE.BoxGeometry(0.092, 0.003, 0.092), quesoM, 0, 0.0015, 0, g); return g; };      // en la bandeja
function queso(){                                                  // en la hamburguesa, la loncha se dobla por las esquinas
  const geo = new THREE.PlaneGeometry(0.108, 0.108, 10, 10); geo.rotateX(-Math.PI/2); const a = geo.attributes.position;
  for(let i = 0; i < a.count; i++){ const r = Math.hypot(a.getX(i), a.getZ(i)); a.setY(i, r > R*0.92 ? -(r - R*0.92)*0.85 : 0); } geo.computeVertexNormals();
  const g = new THREE.Group(); mesh(geo, quesoM, 0, 0, 0, g).rotation.y = 0.5; return g;
}
let tomateT = null;
function tomate(){
  tomateT = tomateT || texTexto(128, 128, (g) => DIBUJO.tomate(g, 64, 64, 74));
  const g = new THREE.Group(), borde = lit(0xC92E25, 0.4), cara = new THREE.MeshStandardMaterial({ map:tomateT, roughness:0.35 });
  mesh(new THREE.CylinderGeometry(R*0.8, R*0.8, 0.006, 32), [borde, cara, cara], 0, 0.003, 0, g); return g;
}
function lechuga(semilla = 0){
  const anillos = new THREE.RingGeometry(0.001, R*1.22, 56, 5); anillos.rotateX(-Math.PI/2); const a = anillos.attributes.position;
  for(let i = 0; i < a.count; i++){ const x = a.getX(i), z = a.getZ(i), r = Math.hypot(x, z)/(R*1.22), t = Math.atan2(z, x); a.setY(i, Math.sin(t*9 + semilla)*0.007*r*r + Math.sin(t*4)*0.003*r); } anillos.computeVertexNormals();
  const g = new THREE.Group(); mesh(anillos, lechugaM, 0, 0.004, 0, g); return g;
}
function bote(color, x, z, padre){
  const g = new THREE.Group(); g.position.set(x, MESA_Y, z); padre.add(g);
  const p = [[0, 0], [0.026, 0], [0.028, 0.006], [0.028, 0.095], [0.02, 0.112], [0, 0.113]].map(([a, b]) => new THREE.Vector2(a, b));
  mesh(new THREE.LatheGeometry(p, 28), lit(color, 0.35), 0, 0, 0, g); mesh(new THREE.ConeGeometry(0.018, 0.04, 20), lit(0xF6EFE2, 0.5), 0, 0.132, 0, g);
  return g;
}

export async function crear({ scene }){
  const R1 = crearRestaurante(scene, { texto:'HAMBURGUESERÍA', fondo:'#8E2B22', borde:'#F2B33C', color:'#FFF6E6', cuadros:[CUADRO.hamburguesa, CUADRO.paisaje, CUADRO.taza] });
  const { sala, obstaculos, silla, entrega } = R1;
  const cliente = await cargarCliente(sala);
  const pedido = crearPedido(sala, PEDIDO, '¡Hola! Quiero una hamburguesa con…', ['¡Muchas', 'gracias!']);

  /* ---------- Plancha y carne cruda ---------- */
  const plancha = new THREE.Group(); plancha.position.copy(PLANCHA); sala.add(plancha); sombra(sala, PLANCHA.x, PLANCHA.z, 0.34, 0.32);
  mesh(new THREE.BoxGeometry(0.236, 0.022, 0.224), lit(0x55585E, 0.4, 0.5), 0, 0.011, 0, plancha);
  const chapaM = new THREE.MeshStandardMaterial({ color:0x1C1D20, roughness:0.35, metalness:0.3, emissive:0xFF5A1C, emissiveIntensity:0 });
  mesh(new THREE.BoxGeometry(0.205, 0.004, 0.18), chapaM, 0, 0.0225, -0.01, plancha);
  [-0.06, 0.06].forEach(x => { const m = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 18), lit(0xE2873A, 0.4), x, 0.011, 0.116, plancha); m.rotation.x = Math.PI/2; });
  const humo = crearHumo(plancha, 12);
  bandeja(sala, CRUDA.x, CRUDA.z, 0.135, 0.135, MESA_Y); sombra(sala, CRUDA.x, CRUDA.z, 0.2);
  const crudaM = lit(0xC4524A, 0.55), CRUDO = new THREE.Color(0xC4524A), HECHO = new THREE.Color(0x5A2E1A);
  const repuesto = carne(crudaM); repuesto.position.set(CRUDA.x, MESA_Y + 0.006, CRUDA.z); sala.add(repuesto);

  /* ---------- El plato y su hamburguesa ---------- */
  const plato = new THREE.Group(); sala.add(plato);
  crearPlatoLoza(plato, 0.105); const sombraP = sombra(plato, 0, 0, 0.27); sombraP.position.y = 0.001;
  const carneM = lit(0xC4524A, 0.6), salsaM = lit(0xC4211B, 0.25);
  const salsa = new THREE.Group(); mesh(new THREE.SphereGeometry(1, 24, 10), salsaM, 0, 0, 0, salsa).scale.set(R*0.62, 0.004, R*0.55);
  const capas = [                                                   // de abajo arriba: altura final y de dónde sale (en el mundo)
    { o:panAbajo(), y:0.008 },
    { o:carne(carneM), y:0.026, de:new THREE.Vector3(CRUDA.x, MESA_Y + 0.02, CRUDA.z) },
    { o:queso(), y:0.0415, de:new THREE.Vector3(BANDEJAS.x - 0.062, MESA_Y + 0.02, BANDEJAS.z + 0.062) },
    { o:tomate(), y:0.043, de:new THREE.Vector3(BANDEJAS.x + 0.062, MESA_Y + 0.02, BANDEJAS.z + 0.062) },
    { o:lechuga(2), y:0.047, de:new THREE.Vector3(BANDEJAS.x - 0.062, MESA_Y + 0.02, BANDEJAS.z - 0.062) },
    { o:salsa, y:0.055 },
    { o:panArriba(), y:0.055, de:new THREE.Vector3(BANDEJAS.x + 0.062, MESA_Y + 0.02, BANDEJAS.z - 0.062) },
  ];
  capas.forEach(c => { c.o.position.y = c.y; plato.add(c.o); });
  const [, CARNE, QUESO, TOMATE, LECHUGA, SALSA, TAPA] = capas;

  /* ---------- Bandejas de ingredientes y botes ---------- */
  const ingredientes = new THREE.Group(); ingredientes.position.copy(BANDEJAS); sala.add(ingredientes); sombra(sala, BANDEJAS.x, BANDEJAS.z, 0.34);
  const pon = (fn, x, z, n, dy) => { bandeja(ingredientes, x, z, 0.118); for(let i = 0; i < n; i++){ const o = fn(i*2); o.position.set(x + (i % 2)*0.004, 0.007 + i*dy, z); o.rotation.y = fn === lonchaRecta ? (i % 2)*0.06 : i*0.3; ingredientes.add(o); } };
  pon(lonchaRecta, -0.062, 0.062, 4, 0.0035); pon(tomate, 0.062, 0.062, 3, 0.006); pon(lechuga, -0.062, -0.062, 3, 0.006); pon(panArriba, 0.062, -0.062, 1, 0);
  const ketchup = bote(0xC9261F, 0.45, -0.31, sala); bote(0xE8B41E, 0.44, -0.40, sala); sombra(sala, 0.45, -0.31, 0.1); sombra(sala, 0.44, -0.40, 0.1);

  /* ---------- Lo que se toca ---------- */
  const materiales = g => { const s = new Set(); g.traverse(o => o.isMesh && [].concat(o.material).forEach(m => m.emissive && s.add(m))); return [...s]; };
  const brillo = g => { let ms = null; return (on, gs) => { ms = ms || materiales(g); ms.forEach(m => { m.emissive.setHex(0xFFB060); gs.to(m, { emissiveIntensity:on ? 0.22 : 0, duration:0.25 }); }); }; };
  const tocables = [
    { id:'plato', nombre:'El plato', ayuda:'Cómo se juega', objeto:plato, estilo:'desplegar', tamPanel:new THREE.Vector3(0.21, 0.13, 0.21),
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)), ancla:() => plato.localToWorld(new THREE.Vector3(0, 0.13, 0)), resaltar:brillo(plato) },
    { id:'ingredientes', nombre:'Los ingredientes', ayuda:'Qué datos se guardan', objeto:ingredientes, estilo:'acercar',
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0, 0)), ancla:() => ingredientes.localToWorld(new THREE.Vector3(0.02, 0.10, -0.06)), resaltar:brillo(ingredientes) },
    tocableCliente(cliente),
  ];

  /* ---------- Estados y cinemática ---------- */
  const local = v => v.clone().sub(PLATO);                          // del mundo al plato (que está en PLATO mientras se monta)
  const BOTE = ketchup.position.clone();
  function montada(si){
    capas.forEach(c => { c.o.visible = si || !c.de && c !== SALSA || c === CARNE; c.o.position.set(0, c.y, 0); c.o.scale.setScalar(1); if(!si && c.de) c.o.position.copy(local(c.de)); });
    carneM.color.copy(si ? HECHO : CRUDO); chapaM.emissiveIntensity = 0; humo.fuerza = 0; entrega.material.emissiveIntensity = 0;
    ketchup.position.copy(BOTE); ketchup.rotation.set(0, 0, 0);
    plato.position.copy(si ? PASE : PLATO); pedido.bocadillo.visible = false; pedido.bocadillo.scale.set(1, 1, 1);
    pedido.pintarComanda(si ? PEDIDO.length : 0, si ? PEDIDO.length : 0, si ? '¡Perfecto!' : '');
  }
  function cinematica(tl, cam, { setTitulo }){
    montada(false); ponerCliente(cliente, false);
    let t = llegaYPide(tl, cam, cliente, pedido, PEDIDO.length, setTitulo);
    const listo = n => () => pedido.pintarComanda(PEDIDO.length, n);
    const enChapa = local(new THREE.Vector3(PLANCHA.x, MESA_Y + 0.026, PLANCHA.z - 0.01));
    // La carne, a la plancha
    tl.call(() => { setTitulo('La carne, a la plancha'); pedido.bocadillo.visible = false; }, null, t)
      .to(cam.mira, { x:-0.27, y:MESA_Y + 0.04, z:-0.38, duration:1.0, ease:'sine.inOut' }, t).to(cam, { fov:28, duration:1.0, ease:'sine.inOut' }, t);
    salto(tl, CARNE.o.position, enChapa, t + 0.7, 0.6, 0.1);
    tl.to(chapaM, { emissiveIntensity:0.07, duration:0.5 }, t + 1.1).to(humo, { fuerza:1, duration:0.5 }, t + 1.3)
      .to(carneM.color, { r:HECHO.r, g:HECHO.g, b:HECHO.b, duration:1.7, ease:'sine.in' }, t + 1.3)
      .to(humo, { fuerza:0, duration:0.6 }, t + 3.1).to(chapaM, { emissiveIntensity:0, duration:0.6 }, t + 3.1);
    // Se monta en el plato
    t += 3.0;
    tl.call(() => setTitulo('Se monta en el plato'), null, t)
      .to(cam.mira, { x:0.06, y:MESA_Y + 0.05, z:-0.36, duration:0.9, ease:'sine.inOut' }, t).to(cam, { fov:30, duration:0.9, ease:'sine.inOut' }, t);
    salto(tl, CARNE.o.position, { x:0, y:CARNE.y, z:0 }, t + 0.1, 0.6, 0.1); tl.call(listo(1), null, t + 0.7);
    [QUESO, TOMATE, LECHUGA].forEach((c, i) => { const s = t + 0.75 + i*0.45; tl.set(c.o, { visible:true }, s); salto(tl, c.o.position, { x:0, y:c.y, z:0 }, s, 0.45, 0.1); tl.call(listo(i + 2), null, s + 0.45); });
    t += 2.15;
    tl.to(ketchup.position, { x:PLATO.x + 0.06, y:MESA_Y + 0.17, z:PLATO.z, duration:0.45, ease:'sine.inOut' }, t).to(ketchup.rotation, { z:2.4, duration:0.45, ease:'sine.inOut' }, t)
      .set(SALSA.o, { visible:true }, t + 0.45).fromTo(SALSA.o.scale, { x:0.05, y:0.4, z:0.05 }, { x:1, y:1, z:1, duration:0.4, ease:'sine.out', immediateRender:false }, t + 0.45).call(listo(5), null, t + 0.8)
      .to(ketchup.position, { x:BOTE.x, y:BOTE.y, z:BOTE.z, duration:0.5, ease:'sine.inOut' }, t + 0.9).to(ketchup.rotation, { z:0, duration:0.5, ease:'sine.inOut' }, t + 0.9)
      .set(TAPA.o, { visible:true }, t + 0.95);
    salto(tl, TAPA.o.position, { x:0, y:TAPA.y, z:0 }, t + 0.95, 0.5, 0.1);
    // Se entrega
    t += 1.6;
    tl.call(() => setTitulo('Y se entrega'), null, t)
      .to(plato.position, { x:PASE.x, y:PASE.y, z:PASE.z, duration:0.7, ease:'power2.inOut' }, t)
      .to(cam.mira, { x:0, y:MESA_Y + 0.12, z:-0.62, duration:0.7, ease:'sine.inOut' }, t)
      .to(entrega.material, { emissiveIntensity:0.9, duration:0.3, yoyo:true, repeat:1 }, t + 0.6)
      .call(() => pedido.pintarComanda(PEDIDO.length, PEDIDO.length, '¡Perfecto!'), null, t + 0.6);
    daLasGracias(tl, cam, cliente, pedido, t + 0.9, setTitulo);
    return tl;
  }
  function finCinematica(){ montada(true); ponerCliente(cliente, true); }
  finCinematica();

  return { limites:LIMITES, obstaculos, silla, vistaMesa, tocables, cinematica, finCinematica,
    animar(t, dt){ cliente.animar(t, dt); humo.animar(t); },
    dibujarPlano(g, X, Z, k){ g.fillStyle = '#C23A2C'; g.beginPath(); g.arc(X(cliente.grupo.position.x), Z(cliente.grupo.position.z), Math.max(3, 0.2*k), 0, 7); g.fill(); },
    inicioLibre:{ x:-0.75, z:0.7, mira:new THREE.Vector3(0, 1.1, -0.7) } };
}
