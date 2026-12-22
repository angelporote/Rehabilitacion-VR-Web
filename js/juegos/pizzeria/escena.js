/* =========================================================
   juegos/pizzeria/escena.js · La Pizzería, como en Unity (PizzaKitchen.unity)
   Encimera: horno de ladrillo a la izquierda, la masa en el centro y las
   bandejas de ingredientes a la derecha; el cliente, al otro lado de la ventana.
   Se tocan tres cosas:
   - el plato con la pizza: cómo se juega
   - los ingredientes: qué datos se guardan
   - el cliente: cómo se hizo en Blender y cómo se comporta
   ========================================================= */
import * as THREE from 'three';
import { mesh, basicGlow } from '../../nucleo/util.js?v=202612221342';
import { MESA_Y, U, lit, texTexto } from '../comun/sala.js?v=202612221342';
import { crearRestaurante, crearPedido, crearHumo, sombra, bandeja, crearPlatoLoza, salto, llegaYPide, daLasGracias, ponerCliente, tocableCliente, vistaMesa, texLadrillo, LIMITES, DIBUJO, CUADRO } from '../comun/restaurante.js?v=202612221342';
import { cargarCliente } from '../comun/cliente.js?v=202612221342';

const PLATO = U(0, MESA_Y + 0.004, 0.62), MASA = U(0, MESA_Y, 0.35);       // donde se entrega y donde se prepara
const HORNO = U(-0.42, MESA_Y, 0.45), BANDEJAS = U(0.37, MESA_Y, 0.36);
const R = 0.115;
const PEDIDO = [['Queso', 'queso'], ['Pepperoni', 'pepperoni'], ['Champiñón', 'champinon'], ['Aceitunas', 'aceituna']].map(([nombre, d]) => ({ nombre, icono:DIBUJO[d] }));

/* ---------- Trozos de ingrediente (los mismos en las bandejas y en la pizza) ---------- */
const plano = (forma, prof) => { const g = new THREE.ExtrudeGeometry(forma, { depth:prof, bevelEnabled:false, curveSegments:10 }); g.rotateX(-Math.PI/2); return g; };
const setaF = new THREE.Shape(); setaF.moveTo(-0.004, -0.014); setaF.lineTo(-0.004, -0.001); setaF.lineTo(-0.013, -0.001); setaF.absarc(0, 0, 0.013, Math.PI, 0, true); setaF.lineTo(0.004, -0.001); setaF.lineTo(0.004, -0.014); setaF.closePath();
const hojaF = new THREE.Shape(); hojaF.moveTo(0, -0.016); hojaF.quadraticCurveTo(0.013, 0, 0, 0.018); hojaF.quadraticCurveTo(-0.013, 0, 0, -0.016);
const cil = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 22); g.translate(0, h/2, 0); return g; };
const toro = (r, a, corte = Math.PI*2) => { const g = new THREE.TorusGeometry(r, a, 8, 20, corte); g.rotateX(Math.PI/2); g.translate(0, a, 0); return g; };
let pepT = null;
const pepperoniM = () => { pepT = pepT || texTexto(96, 96, g => DIBUJO.pepperoni(g, 48, 48, 60)); const c = new THREE.MeshStandardMaterial({ map:pepT, roughness:0.45 }); return [lit(0x9A2820, 0.5), c, c]; };
const TIPOS = {
  queso:     { geo:new THREE.BoxGeometry(0.022, 0.003, 0.005).translate(0, 0.0015, 0), m:lit(0xF7DE93, 0.6) },
  pepperoni: { geo:cil(0.0165, 0.003), m:pepperoniM() },
  champinon: { geo:plano(setaF, 0.004), m:lit(0xE3CBA6, 0.7) },
  aceituna:  { geo:toro(0.0065, 0.003), m:lit(0x2A262B, 0.35) },
  pimiento:  { geo:toro(0.013, 0.003, 4.4), m:lit(0x3F9A45, 0.4) },
  jamon:     { geo:new THREE.BoxGeometry(0.02, 0.004, 0.02).translate(0, 0.002, 0), m:lit(0xEE9C9C, 0.55) },
  maiz:      { geo:new THREE.SphereGeometry(0.0055, 10, 8).scale(1, 0.75, 1.1).translate(0, 0.004, 0), m:lit(0xF5C62F, 0.4) },
  albahaca:  { geo:plano(hojaF, 0.0015), m:lit(0x3C8B3F, 0.6) },
};

export async function crear({ scene }){
  const { sala, obstaculos, silla, entrega } = crearRestaurante(scene, { texto:'PIZZERÍA', fondo:'#2F6B45', borde:'#F4E3C0', color:'#FFF6E6', ladrillo:true, cuadros:[CUADRO.pizza, CUADRO.olivo] });
  const cliente = await cargarCliente(sala);
  const pedido = crearPedido(sala, PEDIDO, '¡Buenas! Quiero una pizza con…', ['¡Muchas', 'gracias!']);
  pedido.comanda.position.set(-0.60, 1.27, -0.60);                 // por encima del horno

  /* ---------- Horno de ladrillo con la boca en arco ---------- */
  const horno = new THREE.Group(); horno.position.copy(HORNO); sala.add(horno); sombra(sala, HORNO.x, HORNO.z + 0.03, 0.56, 0.5);
  const AN = 0.40, AL = 0.21, FO = 0.36, BOCA = 0.30, H_BOCA = 0.13;
  const lad = texLadrillo(); lad.repeat.set(4.5, 4.5); const ladM = new THREE.MeshStandardMaterial({ map:lad, roughness:0.9 }), lad2 = lad.clone(), techoM = new THREE.MeshStandardMaterial({ map:lad2, roughness:0.9 }); lad2.repeat.set(2, 1.8); const negroM = new THREE.MeshStandardMaterial({ color:0x2A1A12, roughness:1, side:THREE.BackSide });
  const frente = new THREE.Shape(); frente.moveTo(-AN/2, 0); frente.lineTo(-AN/2, AL); frente.lineTo(AN/2, AL); frente.lineTo(AN/2, 0); frente.closePath();
  const hueco = new THREE.Path(); hueco.moveTo(-BOCA/2, 0.008); hueco.lineTo(-BOCA/2, H_BOCA*0.55); hueco.quadraticCurveTo(-BOCA/2, H_BOCA, 0, H_BOCA); hueco.quadraticCurveTo(BOCA/2, H_BOCA, BOCA/2, H_BOCA*0.55); hueco.lineTo(BOCA/2, 0.008); hueco.closePath(); frente.holes.push(hueco);
  const cuerpoG = new THREE.ExtrudeGeometry(frente, { depth:FO, bevelEnabled:false, curveSegments:16 });
  mesh(cuerpoG, ladM, 0, 0, -FO/2, horno);
  mesh(new THREE.BoxGeometry(AN - 0.01, AL - 0.01, 0.02), ladM, 0, AL/2, -FO/2 + 0.005, horno);
  mesh(new THREE.BoxGeometry(BOCA + 0.02, H_BOCA + 0.02, FO - 0.04), negroM, 0, H_BOCA/2, -0.02, horno);
  mesh(new THREE.BoxGeometry(AN + 0.04, 0.025, FO + 0.04), techoM, 0, AL + 0.012, 0, horno);
  mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 20), lit(0x8E4A38, 0.95), 0, AL + 0.08, -0.08, horno);
  mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.014, 20), lit(0x3A2A24, 0.9), 0, AL + 0.145, -0.08, horno);
  mesh(new THREE.BoxGeometry(AN - 0.02, 0.01, FO), lit(0x5A4A42, 0.95), 0, 0.006, 0.004, horno);        // la piedra donde se apoya la pizza
  // Brasas y llamas, al fondo a los lados
  const brasaM = basicGlow(0xFF5A1C, 1), llamaM = new THREE.MeshBasicMaterial({ color:0xFFA53A, transparent:true, opacity:0.9, toneMapped:false, depthWrite:false });
  const llamas = [-0.135, -0.105, 0.105, 0.135].map((x, i) => { mesh(new THREE.SphereGeometry(0.018, 10, 8), brasaM, x, 0.018, i % 3 ? -0.13 : -0.04, horno); const l = mesh(new THREE.ConeGeometry(0.016, 0.07, 10), llamaM, x, 0.05, i % 3 ? -0.13 : -0.04, horno); l.userData.o = i*1.7; return l; });
  const fuego = new THREE.PointLight(0xFF7A2C, 0.12, 0.9, 1.6); fuego.position.set(0, 0.09, 0.02); horno.add(fuego);
  const humo = crearHumo(horno, 8); let calor = 0.35; const control = { get calor(){ return calor; }, set calor(v){ calor = v; } };

  /* ---------- El plato y la pizza ---------- */
  const plato = new THREE.Group(); plato.position.copy(PLATO); sala.add(plato);
  crearPlatoLoza(plato, 0.145); sombra(plato, 0, 0, 0.34).position.y = 0.001;
  const pizza = new THREE.Group(); plato.add(pizza);
  const masaM = lit(0xF0D9AC, 0.8), salsaM = lit(0xC7301F, 0.5), fundidoM = new THREE.MeshStandardMaterial({ color:0xF7DE93, roughness:0.45, transparent:true, opacity:0 });
  mesh(new THREE.CylinderGeometry(R, R*0.97, 0.008, 48), masaM, 0, 0.004, 0, pizza);
  mesh(new THREE.TorusGeometry(R*0.94, 0.0085, 10, 48), masaM, 0, 0.0095, 0, pizza).rotation.x = Math.PI/2;
  mesh(new THREE.CylinderGeometry(R*0.87, R*0.87, 0.002, 48), salsaM, 0, 0.009, 0, pizza);
  const manchas = texTexto(256, 256, (g) => { g.clearRect(0, 0, 256, 256); for(let i = 0; i < 46; i++){ const a = i*2.4, r = Math.sqrt(i/46)*104; g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(128 + Math.cos(a)*r, 128 + Math.sin(a)*r, 12 + (i*7 % 9), 0, 7); g.fill(); } });
  fundidoM.map = manchas;
  mesh(new THREE.CircleGeometry(R*0.86, 48), fundidoM, 0, 0.0112, 0, pizza).rotation.x = -Math.PI/2;
  // Los trozos: cada ingrediente repartido en espiral para que no se amontone
  const CANT = { queso:20, pepperoni:6, champinon:5, aceituna:7 }, trozos = [];
  Object.entries(CANT).forEach(([tipo, n], k) => {
    for(let i = 0; i < n; i++){
      const a = i*(tipo === 'queso' ? 2.4 : Math.PI*2/n) + k*0.75, r = R*(tipo === 'queso' ? 0.12 + 0.68*Math.sqrt(i/n) : (i % 2 ? 0.62 : 0.36) + k*0.03);
      const o = mesh(TIPOS[tipo].geo, TIPOS[tipo].m, 0, 0, 0, pizza); o.rotation.y = a*1.7 + i;
      trozos.push({ o, tipo, i, fin:new THREE.Vector3(Math.cos(a)*r, tipo === 'queso' ? 0.0115 : 0.0128, Math.sin(a)*r) });
    }
  });

  /* ---------- Ocho bandejas: los ingredientes del nivel Difícil ---------- */
  const ingredientes = new THREE.Group(); ingredientes.position.copy(BANDEJAS); sala.add(ingredientes); sombra(sala, BANDEJAS.x, BANDEJAS.z, 0.54, 0.34);
  const sitio = {};
  Object.keys(TIPOS).forEach((tipo, i) => {
    const x = (i % 4 - 1.5)*0.101, fila = i < 4 ? 0 : 1, y = fila*0.035, z = fila ? -0.055 : 0.055;
    if(fila && i === 4) mesh(new THREE.BoxGeometry(0.41, 0.034, 0.108), lit(0x3C4046, 0.5, 0.3), 0, 0.017, z, ingredientes);
    bandeja(ingredientes, x, z, 0.096, 0.104, y); sitio[tipo] = new THREE.Vector3(BANDEJAS.x + x, MESA_Y + y + 0.02, BANDEJAS.z + z);
    const n = tipo === 'maiz' ? 22 : tipo === 'queso' ? 20 : 11, t = TIPOS[tipo];
    for(let j = 0; j < n; j++){ const a = j*2.4, r = Math.sqrt(j/n)*0.034; const o = mesh(t.geo, t.m, x + Math.cos(a)*r, y + 0.007 + (1 - j/n)*0.009, z + Math.sin(a)*r, ingredientes); o.rotation.set(Math.sin(j*3)*0.25, j*1.9, Math.cos(j*2)*0.25); }
  });

  /* ---------- Lo que se toca ---------- */
  const brillo = g => { let ms = null; return (on, gs) => {
    if(!ms){ const s = new Set(); g.traverse(o => o.isMesh && [].concat(o.material).forEach(m => m.emissive && s.add(m))); ms = [...s]; }
    ms.forEach(m => { m.emissive.setHex(0xFFB060); gs.to(m, { emissiveIntensity:on ? 0.2 : 0, duration:0.25 }); });
  }; };
  const tocables = [
    { id:'plato', nombre:'El plato', ayuda:'Cómo se juega', objeto:plato, estilo:'desplegar', tamPanel:new THREE.Vector3(0.29, 0.2, 0.29),
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(1.0, 0, 0)), ancla:() => plato.localToWorld(new THREE.Vector3(0, 0.06, 0)), resaltar:brillo(plato) },
    { id:'ingredientes', nombre:'Los ingredientes', ayuda:'Qué datos se guardan', objeto:ingredientes, estilo:'acercar',
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(0.95, 0, 0)), ancla:() => ingredientes.localToWorld(new THREE.Vector3(0.02, 0.09, 0)), resaltar:brillo(ingredientes) },
    tocableCliente(cliente),
  ];

  /* ---------- Estados y cinemática ---------- */
  const MASA_L = MASA.clone().sub(PLATO).add(new THREE.Vector3(0, 0.002, 0)), FIN_L = new THREE.Vector3(0, 0.011, 0);     // vistos desde el plato
  const color = (m, c) => m.color.setHex(c);
  function hecha(si){
    trozos.forEach(p => { p.o.visible = si; p.o.position.copy(p.fin); });
    pizza.position.copy(si ? FIN_L : MASA_L); pizza.rotation.y = 0;
    color(masaM, si ? 0xD9A05A : 0xF0D9AC); color(salsaM, si ? 0xB92C1B : 0xC7301F); fundidoM.opacity = si ? 0.95 : 0; fundidoM.color.setHex(si ? 0xF3C95F : 0xF7DE93);
    humo.fuerza = 0; calor = 0.35; entrega.material.emissiveIntensity = 0; pedido.bocadillo.visible = false; pedido.bocadillo.scale.set(1, 1, 1);
    pedido.pintarComanda(si ? PEDIDO.length : 0, si ? PEDIDO.length : 0, si ? '¡Perfecto!' : '');
  }
  function cinematica(tl, cam, { setTitulo }){
    hecha(false); ponerCliente(cliente, false);
    let t = llegaYPide(tl, cam, cliente, pedido, PEDIDO.length, setTitulo);
    // Los ingredientes caen sobre la masa
    tl.call(() => { setTitulo('Los ingredientes, sobre la masa'); pedido.bocadillo.visible = false; }, null, t)
      .to(cam.mira, { x:0.12, y:MESA_Y + 0.02, z:-0.36, duration:1.0, ease:'sine.inOut' }, t).to(cam, { fov:32, duration:1.0, ease:'sine.inOut' }, t);
    t += 0.7;
    Object.entries(CANT).forEach(([tipo, n], k) => {
      const t0 = t + k*0.62;
      trozos.filter(p => p.tipo === tipo).forEach(p => {
        const s = t0 + p.i/n*0.35, de = sitio[tipo].clone().sub(PLATO).sub(MASA_L);
        tl.set(p.o.position, { x:de.x, y:de.y, z:de.z }, s).set(p.o, { visible:true }, s);
        salto(tl, p.o.position, p.fin, s, 0.45, 0.1);
      });
      tl.call(() => pedido.pintarComanda(PEDIDO.length, k + 1), null, t0 + 0.8);
    });
    // Al horno: entra pálida y sale dorada
    t += CANT_T;
    const boca = new THREE.Vector3(HORNO.x, MESA_Y + 0.014, HORNO.z + 0.27).sub(PLATO), dentro = new THREE.Vector3(HORNO.x, MESA_Y + 0.014, HORNO.z + 0.03).sub(PLATO);
    const F = new THREE.Color(0xD9A05A), S = new THREE.Color(0xB92C1B), Q = new THREE.Color(0xF3C95F);
    tl.call(() => { setTitulo('Al horno'); pedido.pintarComanda(PEDIDO.length, PEDIDO.length, 'Horneando…'); }, null, t)
      .to(cam.mira, { x:-0.34, y:MESA_Y + 0.07, z:-0.36, duration:1.1, ease:'sine.inOut' }, t).to(cam, { fov:30, duration:1.1, ease:'sine.inOut' }, t)
      .to(pizza.position, { x:boca.x, z:boca.z, duration:0.8, ease:'sine.inOut' }, t + 0.1)
      .to(pizza.position, { keyframes:[{ y:'+=0.05', duration:0.4 }, { y:boca.y, duration:0.4 }] }, t + 0.1)
      .to(pizza.position, { z:dentro.z, duration:0.6, ease:'sine.inOut' }, t + 0.95)
      .to(control, { calor:1, duration:0.6 }, t + 1.3).to(humo, { fuerza:0.8, duration:0.6 }, t + 1.7)
      .to(masaM.color, { r:F.r, g:F.g, b:F.b, duration:1.7 }, t + 1.5).to(salsaM.color, { r:S.r, g:S.g, b:S.b, duration:1.7 }, t + 1.5)
      .to(fundidoM, { opacity:0.95, duration:1.5 }, t + 1.5).to(fundidoM.color, { r:Q.r, g:Q.g, b:Q.b, duration:1.7 }, t + 1.5)
      .to(control, { calor:0.35, duration:0.6 }, t + 3.2).to(humo, { fuerza:0, duration:0.6 }, t + 3.2)
      .to(pizza.position, { z:boca.z, duration:0.6, ease:'sine.inOut' }, t + 3.2);
    // Al plato y al cliente
    t += 3.8;
    tl.call(() => setTitulo('Y se entrega'), null, t)
      .to(pizza.position, { x:0, z:0, duration:0.9, ease:'sine.inOut' }, t).to(pizza.position, { keyframes:[{ y:0.12, duration:0.45, ease:'sine.out' }, { y:FIN_L.y, duration:0.45, ease:'sine.in' }] }, t)
      .to(cam.mira, { x:0, y:MESA_Y + 0.1, z:-0.6, duration:0.9, ease:'sine.inOut' }, t)
      .to(entrega.material, { emissiveIntensity:0.9, duration:0.3, yoyo:true, repeat:1 }, t + 0.8)
      .call(() => pedido.pintarComanda(PEDIDO.length, PEDIDO.length, '¡Perfecto!'), null, t + 0.8);
    daLasGracias(tl, cam, cliente, pedido, t + 1.1, setTitulo);
    return tl;
  }
  const CANT_T = Object.keys(CANT).length*0.62 + 0.4;              // lo que tardan en caer todos
  function finCinematica(){ hecha(true); ponerCliente(cliente, true); }
  finCinematica();

  return { limites:LIMITES, obstaculos, silla, vistaMesa, tocables, cinematica, finCinematica,
    animar(t, dt){
      cliente.animar(t, dt); humo.animar(t);
      llamas.forEach(l => { const k = 0.6 + calor*0.7 + Math.sin(t*11 + l.userData.o)*0.14 + Math.sin(t*7.3 + l.userData.o*2)*0.1; l.scale.set(1, k, 1); l.position.y = 0.015 + 0.035*k; });
      fuego.intensity = (0.10 + calor*0.35)*(1 + Math.sin(t*9)*0.12);
    },
    dibujarPlano(g, X, Z, k){ g.fillStyle = '#2F8A55'; g.beginPath(); g.arc(X(cliente.grupo.position.x), Z(cliente.grupo.position.z), Math.max(3, 0.2*k), 0, 7); g.fill(); },
    inicioLibre:{ x:-0.75, z:0.7, mira:new THREE.Vector3(0, 1.1, -0.7) } };
}
