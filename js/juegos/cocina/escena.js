/* =========================================================
   juegos/cocina/escena.js · La sala de la Receta de Cocina, como en Unity
   (Assets/_Proyecto/Juegos/Cocina/Herramientas/CreateCountertopAndPot.cs y
   CreatePackageAndSpoon.cs)

   Sobre la mesa (a 0,74 m), lo mismo que en la cocina de Unity: la olla de acero
   con agua en el centro (a 45 cm del paciente) sobre la placa, el paquete de pasta
   azul a la izquierda y la cuchara de madera a la derecha. Detrás, en un atril,
   la receta "Macarrones con tomate", que en la cinemática sale doblada, se
   despliega y señala los dos objetos que se tocan:
   - el paquete de pasta: cómo se juega
   - la cuchara: cómo se guardan los datos
   ========================================================= */
import * as THREE from 'three';
import { mesh, basicGlow, gsap } from '../../nucleo/util.js?v=202612221335';
import { U, MESA_Y, LIMITES, lit, texMadera, texTexto, crearSalaComun } from '../comun/sala.js?v=202612221335';

const NARANJA = '#E8643C', AZUL = '#1F52A6';
const OLLA = U(0, MESA_Y, 0.45), R_OLLA = 0.125, ALTO_OLLA = 0.16;
const PAQUETE = U(-0.20, MESA_Y, 0.38), CUCHARA = U(0.20, MESA_Y + 0.009, 0.38);
const PAPEL = { w:0.26, h:0.36 };                                  // la receta (cuartilla)
const RECETA = new THREE.Vector3(0, MESA_Y + 0.29, -0.74);         // centro de la receta en su atril, detrás de la olla

const PASOS = ['Echa la pasta en la olla', 'Echa el tomate', 'Coge la cuchara de madera', 'Remueve en círculos'];

export function crear({ scene }){
  const { sala, obstaculos, silla } = crearSalaComun(scene, { texto:'COCINA', fondo:'#8C3A1E', borde:'#F2B33C', color:'#FFF6E6' });

  /* ---------- Placa y olla (CreateCountertopAndPot) ---------- */
  const placa = new THREE.Group(); placa.position.copy(OLLA); sala.add(placa);
  mesh(new THREE.BoxGeometry(0.30, 0.012, 0.30), lit(0x15171B, 0.25, 0.2), 0, 0.006, 0, placa);      // justa para la olla: el paquete y la cuchara quedan en la madera
  const fuegoM = basicGlow(0xFF4A1C, 0.9);
  const fuego = mesh(new THREE.RingGeometry(0.105, 0.125, 48), fuegoM, 0, 0.0125, 0, placa); fuego.rotation.x = -Math.PI/2;
  mesh(new THREE.RingGeometry(0.018, 0.024, 24), basicGlow(0x5A2A20, 1), 0.115, 0.0125, 0.105, placa).rotation.x = -Math.PI/2;

  const olla = new THREE.Group(); olla.position.set(0, 0.012, 0); placa.add(olla);
  const acero = lit(0xD0D4DB, 0.22, 0.95);
  mesh(new THREE.CylinderGeometry(R_OLLA, R_OLLA*0.97, ALTO_OLLA, 48, 1, true), new THREE.MeshStandardMaterial({ color:0xD0D4DB, roughness:0.22, metalness:0.95, side:THREE.DoubleSide }), 0, ALTO_OLLA/2, 0, olla);
  mesh(new THREE.CylinderGeometry(R_OLLA*0.97, R_OLLA*0.97, 0.006, 48), acero, 0, 0.003, 0, olla);
  mesh(new THREE.TorusGeometry(R_OLLA, 0.005, 8, 48), acero, 0, ALTO_OLLA, 0, olla).rotation.x = Math.PI/2;
  [-1, 1].forEach(s => { const asa = mesh(new THREE.TorusGeometry(0.03, 0.007, 8, 20, Math.PI), lit(0x2A2A2E, 0.5), s*(R_OLLA + 0.004), ALTO_OLLA - 0.03, 0, olla); asa.rotation.set(0, 0, -s*Math.PI/2); });
  const agua = mesh(new THREE.CircleGeometry(R_OLLA*0.96, 48), new THREE.MeshStandardMaterial({ color:0x5BB8DE, roughness:0.08, metalness:0.1, transparent:true, opacity:0.88 }), 0, 0.12, 0, olla);
  agua.rotation.x = -Math.PI/2;
  // Burbujas y vapor
  const burbujaM = new THREE.MeshStandardMaterial({ color:0xE6F6FF, roughness:0.1, transparent:true, opacity:0.8 });
  const burbujas = Array.from({ length:14 }, (_, i) => {
    const b = mesh(new THREE.SphereGeometry(0.006 + Math.random()*0.006, 8, 6), burbujaM, 0, 0.12, 0, olla);
    b.userData = { a:Math.random()*7, r:Math.random()*R_OLLA*0.8, f:0.6 + Math.random(), o:Math.random() }; return b;
  });
  const vaporT = texTexto(64, 64, (g, w) => { const gr = g.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const vapor = Array.from({ length:10 }, (_, i) => {
    const v = new THREE.Sprite(new THREE.SpriteMaterial({ map:vaporT, transparent:true, depthWrite:false, opacity:0 }));
    v.userData.o = i/10; olla.add(v); return v;
  });

  /* ---------- El paquete de pasta (CreatePackageAndSpoon: 8 x 14 x 4 cm, azul) ---------- */
  const paquete = new THREE.Group(); paquete.position.copy(PAQUETE); sala.add(paquete);
  const etiquetaT = texTexto(256, 448, (g, w, h) => {
    g.fillStyle = AZUL; g.fillRect(0, 0, w, h);
    g.fillStyle = '#FFFFFF'; g.font = '800 54px Sora, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('PASTA', w/2, 78);
    // Ventana con los macarrones (como Mat_PackageWindow)
    g.fillStyle = '#F4CD3E'; g.beginPath(); g.roundRect(30, 110, w - 60, 150, 18); g.fill();
    g.strokeStyle = '#D9A21E'; g.lineWidth = 9; g.lineCap = 'round';
    for(let i = 0; i < 9; i++){ const x = 55 + (i % 3)*72, y = 140 + Math.floor(i/3)*42; g.beginPath(); g.arc(x, y, 17, 0.3, 2.6); g.stroke(); }
    g.fillStyle = '#F3F1EA'; g.fillRect(30, 290, w - 60, 66);
    g.fillStyle = AZUL; g.font = '700 30px Sora, system-ui, sans-serif'; g.fillText('Macarrones', w/2, 334);
    g.fillStyle = '#9DB7E3'; g.font = '600 24px Sora, system-ui, sans-serif'; g.fillText('500 g', w/2, 410);
  });
  const ladoM = lit(0x1F52A6, 0.45), frenteM = new THREE.MeshStandardMaterial({ map:etiquetaT, roughness:0.45, emissive:0xFFFFFF, emissiveMap:etiquetaT, emissiveIntensity:0 });
  ladoM.emissive = new THREE.Color(0x3D7BE0); ladoM.emissiveIntensity = 0;
  const caja = mesh(new THREE.BoxGeometry(0.08, 0.14, 0.04), [ladoM, ladoM, ladoM, ladoM, frenteM, frenteM], 0, 0.07, 0, paquete);
  caja.rotation.y = 0.18;

  /* ---------- La cuchara de madera (mango de 18 cm a lo largo, cazo ovalado) ---------- */
  // Dibujada a lo largo de su eje X: al acercarse a la cámara se ve de lado, entera
  const cuchara = new THREE.Group(); cuchara.position.copy(CUCHARA); cuchara.rotation.y = Math.PI/2 - 0.35; sala.add(cuchara);
  const maderaC = new THREE.MeshStandardMaterial({ map:texMadera('#C3925F', '110,70,35', 256, 64), roughness:0.55, emissive:0xFFB060, emissiveIntensity:0 });
  mesh(new THREE.CylinderGeometry(0.0065, 0.0085, 0.19, 14), maderaC, -0.03, 0, 0, cuchara).rotation.z = Math.PI/2;
  const cazo = mesh(new THREE.SphereGeometry(1, 24, 14), maderaC, 0.09, 0, 0, cuchara); cazo.scale.set(0.03, 0.009, 0.023);
  const punta = new THREE.Object3D(); punta.position.x = 0.115; cuchara.add(punta);

  /* ---------- Adornos de la encimera (Aesthetics.cs: tomate, sal) ---------- */
  const tomate = mesh(new THREE.SphereGeometry(0.035, 20, 14), lit(0xD8281C, 0.35), -0.46, MESA_Y + 0.032, -0.62, sala); tomate.scale.y = 0.85;
  mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.012, 6), lit(0x3E8A3A, 0.6), -0.46, MESA_Y + 0.066, -0.62, sala);
  // El bote de tomate frito (paso 2 de la receta), a la izquierda del paquete
  const bote = new THREE.Group(); bote.position.set(-0.335, MESA_Y, -0.42); sala.add(bote);
  mesh(new THREE.LatheGeometry([[0, 0], [0.030, 0], [0.032, 0.006], [0.032, 0.10], [0.014, 0.128], [0.012, 0.14], [0, 0.14]].map(([a, b]) => new THREE.Vector2(a, b)), 28), lit(0xC9261F, 0.35), 0, 0, 0, bote);
  mesh(new THREE.CylinderGeometry(0.0326, 0.0326, 0.045, 28, 1, true), lit(0xF6EFE2, 0.6), 0, 0.055, 0, bote);
  mesh(new THREE.SphereGeometry(0.013, 16, 12), lit(0xD8281C, 0.5), 0, 0.056, 0.0265, bote).scale.z = 0.5;
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.018, 20), lit(0xF6EFE2, 0.5), 0, 0.146, 0, bote);
  const sal = new THREE.Group(); sal.position.set(0.47, MESA_Y, -0.64); sala.add(sal);
  mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.08, 20), new THREE.MeshStandardMaterial({ color:0xF1F4F7, roughness:0.15, transparent:true, opacity:0.75 }), 0, 0.04, 0, sal);
  mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.018, 20), lit(0xB8BCC4, 0.3, 0.8), 0, 0.089, 0, sal);

  /* ---------- La receta: cuartilla doblada por la mitad, en un atril ---------- */
  const lienzo = document.createElement('canvas'); lienzo.width = 1040; lienzo.height = 1440;
  const recetaT = new THREE.CanvasTexture(lienzo); recetaT.colorSpace = THREE.SRGBColorSpace; recetaT.anisotropy = 8;
  const arriba = recetaT.clone(), abajo = recetaT.clone();
  arriba.repeat.set(1, 0.5); arriba.offset.set(0, 0.5); abajo.repeat.set(1, 0.5); abajo.offset.set(0, 0);
  let resaltada = -1;
  function pintarReceta(){
    const g = lienzo.getContext('2d'), W = 1040, H = 1440;
    g.fillStyle = '#FBF5E8'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(160,120,80,.05)'; for(let i = 0; i < 400; i++) g.fillRect(Math.random()*W, Math.random()*H, 2, 2);
    g.fillStyle = NARANJA; g.fillRect(0, 0, W, 18);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = NARANJA; g.font = '700 34px Sora, system-ui, sans-serif'; g.fillText('RECETA · 4 PASOS', 70, 100);
    g.fillStyle = '#3A2318'; g.font = '800 76px Sora, system-ui, sans-serif'; g.fillText('Macarrones', 70, 190); g.fillText('con tomate', 70, 272);
    g.strokeStyle = '#E3CDB0'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 312); g.lineTo(W - 70, 312); g.stroke();
    g.fillStyle = '#3A2318'; g.font = '700 42px Sora, system-ui, sans-serif'; g.fillText('Ingredientes', 70, 380);
    g.fillStyle = '#6E4E36'; g.font = '500 32px Sora, system-ui, sans-serif'; g.fillText('y un bote de tomate', 372, 379);
    // Los dos ingredientes son los dos objetos que se tocan
    const ingr = [
      { y:410, t:'1 paquete de pasta', s:'Tócalo: cómo se juega', icono:(x, y) => { g.fillStyle = AZUL; g.beginPath(); g.roundRect(x - 26, y - 44, 52, 88, 6); g.fill(); g.fillStyle = '#F4CD3E'; g.fillRect(x - 17, y - 22, 34, 26); g.fillStyle = '#F3F1EA'; g.fillRect(x - 17, y + 12, 34, 14); } },
      { y:560, t:'1 cuchara de madera', s:'Tócala: cómo se guardan los datos', icono:(x, y) => { g.save(); g.translate(x, y); g.rotate(-0.6); g.fillStyle = '#B9834F'; g.beginPath(); g.roundRect(-46, -6, 64, 12, 6); g.fill(); g.beginPath(); g.ellipse(30, 0, 22, 15, 0, 0, 7); g.fill(); g.restore(); } },
    ];
    ingr.forEach((it, i) => {
      const on = resaltada === i;
      g.fillStyle = on ? NARANJA : '#F3E6D0'; g.beginPath(); g.roundRect(60, it.y, W - 120, 124, 22); g.fill();
      g.fillStyle = on ? '#FFFFFF' : '#FFF9EE'; g.beginPath(); g.arc(140, it.y + 62, 48, 0, 7); g.fill();
      it.icono(140, it.y + 62);
      g.fillStyle = on ? '#FFFFFF' : '#3A2318'; g.font = '700 44px Sora, system-ui, sans-serif'; g.fillText(it.t, 214, it.y + 56);
      g.fillStyle = on ? '#FFF1E0' : '#9A3E1C'; g.font = '600 32px Sora, system-ui, sans-serif'; g.fillText('→ ' + it.s, 214, it.y + 102);
    });
    // Línea del doblez
    g.strokeStyle = 'rgba(120,90,60,.18)'; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(0, H/2); g.lineTo(W, H/2); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#3A2318'; g.font = '700 42px Sora, system-ui, sans-serif'; g.fillText('Preparación', 70, H/2 + 90);
    PASOS.forEach((p, i) => {
      const y = H/2 + 140 + i*100;
      g.fillStyle = NARANJA; g.beginPath(); g.arc(110, y + 18, 32, 0, 7); g.fill();
      g.fillStyle = '#FFFFFF'; g.font = '800 38px Sora, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), 110, y + 32);
      g.textAlign = 'left'; g.fillStyle = '#3A2318'; g.font = '600 42px Sora, system-ui, sans-serif'; g.fillText(p, 170, y + 34);
    });
    g.fillStyle = '#6E4E36'; g.font = 'italic 500 31px Sora, system-ui, sans-serif';
    g.fillText('Fácil: la pantalla enseña un paso cada vez.', 70, H - 160);
    g.fillText('Difícil: se ven todos y luego, de memoria.', 70, H - 112);
    g.fillStyle = NARANJA; g.fillRect(0, H - 18, W, 18);
    recetaT.needsUpdate = arriba.needsUpdate = abajo.needsUpdate = true;
  }
  pintarReceta();
  const portadaT = texTexto(512, 360, (g, w, h) => {        // por fuera, la mitad de abajo es la portada de la receta doblada
    g.fillStyle = NARANJA; g.fillRect(0, 0, w, h);
    g.fillStyle = '#FFF6E6'; g.font = '800 72px Sora, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Receta', w/2, 150);
    g.font = '600 30px Sora, system-ui, sans-serif'; g.fillText('de cocina', w/2, 200);
    g.strokeStyle = '#F4CD3E'; g.lineWidth = 10; g.lineCap = 'round';
    for(let i = 0; i < 5; i++){ g.beginPath(); g.arc(w/2 - 100 + i*50, 265, 16, 0.3, 2.6); g.stroke(); }
  });
  const dorsoM = new THREE.MeshStandardMaterial({ color:0xE5DCC8, roughness:0.95 });
  const papelM = (map) => new THREE.MeshStandardMaterial({ map, color:0xCFC4B0, roughness:0.98, metalness:0 });
  const mitad = new THREE.PlaneGeometry(PAPEL.w, PAPEL.h/2);

  const atril = new THREE.Group(); atril.position.set(RECETA.x, MESA_Y, RECETA.z); sala.add(atril);
  const maderaA = new THREE.MeshStandardMaterial({ map:texMadera('#8E5A34', '70,40,20', 256, 128), roughness:0.6 });
  mesh(new THREE.BoxGeometry(0.30, 0.02, 0.12), maderaA, 0, 0.01, 0, atril);
  const respaldo = mesh(new THREE.BoxGeometry(0.30, 0.44, 0.015), maderaA, 0, 0.23, -0.04, atril); respaldo.rotation.x = -0.2;
  mesh(new THREE.BoxGeometry(0.30, 0.03, 0.03), maderaA, 0, 0.045, 0.02, atril);      // el tope donde apoya la hoja

  const receta = new THREE.Group(); receta.position.copy(RECETA); receta.rotation.x = -0.2; sala.add(receta);
  const hojaArriba = new THREE.Group(); hojaArriba.position.y = PAPEL.h/4; receta.add(hojaArriba);
  mesh(mitad, papelM(arriba), 0, 0, 0, hojaArriba);
  mesh(mitad, dorsoM, 0, 0, -0.002, hojaArriba).rotation.y = Math.PI;
  const bisagra = new THREE.Group(); receta.add(bisagra);                  // el doblez, en el centro de la hoja
  const hojaAbajo = new THREE.Group(); hojaAbajo.position.set(0, -PAPEL.h/4, -0.003); bisagra.add(hojaAbajo);   // separada unos mm: doblada, queda delante sin parpadear
  mesh(mitad, papelM(abajo), 0, 0, 0, hojaAbajo);
  mesh(mitad, new THREE.MeshStandardMaterial({ map:portadaT, roughness:0.85 }), 0, 0, -0.0015, hojaAbajo).rotation.x = Math.PI;   // del derecho cuando está doblada
  const DOBLADA = Math.PI - 0.02;       // la mitad de abajo, doblada hacia delante: se ve su portada

  /* ---------- Objetos que se tocan: el paquete y la cuchara ---------- */
  const brillo = (mats, k) => (on, gsap) => mats.forEach(m => gsap.to(m, { emissiveIntensity:on ? k : 0, duration:0.25 }));
  const tocables = [
    { id:'paquete', nombre:'El paquete de pasta', ayuda:'Cómo se juega', objeto:paquete, estilo:'desplegar',
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.18, 0)),
      tamPanel:new THREE.Vector3(0.08, 0.14, 0.04),
      ancla:() => paquete.localToWorld(new THREE.Vector3(0, 0.175, 0)), resaltar:brillo([frenteM, ladoM], 0.35) },
    { id:'cuchara', nombre:'La cuchara', ayuda:'Cómo se guardan los datos', objeto:cuchara, estilo:'acercar',
      orientacionPanel:new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0, -0.35)),
      ancla:() => cuchara.localToWorld(new THREE.Vector3(0.02, 0.06, 0)), resaltar:brillo([maderaC], 0.4) },
  ];

  /* ---------- Vistas ---------- */
  const SENTADO = new THREE.Vector3(0, 1.38, 0.34), MIRA_MESA = new THREE.Vector3(0, 0.86, -0.5);
  const vistaMesa = () => ({ pos:SENTADO.clone(), mira:MIRA_MESA.clone() });

  /* ---------- Cinemática: llega la receta, se despliega y señala el paquete y la cuchara ---------- */
  const resaltar = i => () => { resaltada = i; pintarReceta(); };
  function estadoInicial(){
    resaltada = -1; pintarReceta();
    receta.position.set(RECETA.x, MESA_Y + 0.02, RECETA.z + 0.12); receta.rotation.set(-Math.PI/2 + 0.05, 0, 0.5); receta.scale.setScalar(0.6);
    bisagra.rotation.x = DOBLADA; paquete.position.copy(PAQUETE); paquete.rotation.set(0, 0, 0);
    cuchara.position.copy(CUCHARA); cuchara.rotation.set(0, Math.PI/2 - 0.35, 0);
  }
  function cinematica(tl, cam){
    const centro = RECETA.clone(), ingr = RECETA.clone().add(new THREE.Vector3(0, 0.07, 0.015));
    const pq = PAQUETE.clone().add(new THREE.Vector3(0, 0.07, 0)), cu = CUCHARA.clone();
    tl.call(estadoInicial, null, 0)
      .set(cam.pos, { x:SENTADO.x, y:SENTADO.y, z:SENTADO.z }, 0)
      .set(cam.mira, { x:0, y:0.9, z:-0.55 }, 0)
      .set(cam, { fov:38 }, 0)
      // La receta, doblada, se levanta de la mesa y se pone en el atril
      .to(receta.position, { x:centro.x, y:centro.y, z:centro.z, duration:1.3, ease:'power2.inOut' }, 0.5)
      .to(receta.rotation, { x:-0.2, z:0, duration:1.3, ease:'power2.inOut' }, 0.5)
      .to(receta.scale, { x:1, y:1, z:1, duration:1.3, ease:'power2.inOut' }, 0.5)
      .to(cam.mira, { x:centro.x, y:centro.y, z:centro.z, duration:1.4, ease:'sine.inOut' }, 0.6)
      .to(cam, { fov:24, duration:1.4, ease:'sine.inOut' }, 0.6)
      // Se despliega
      .to(bisagra.rotation, { x:0, duration:0.9, ease:'back.out(1.3)' }, 2.0)
      // Ingrediente 1: el paquete de pasta → cómo se juega
      .call(resaltar(0), null, 3.1)
      .to(cam.mira, { x:ingr.x, y:ingr.y, z:ingr.z, duration:0.5, ease:'sine.inOut' }, 2.9)
      .to(cam, { fov:16, duration:0.5, ease:'sine.inOut' }, 2.9)
      .to(cam.mira, { x:pq.x, y:pq.y, z:pq.z, duration:1.2, ease:'sine.inOut' }, 4.0)
      .to(cam, { fov:20, duration:1.2, ease:'sine.inOut' }, 4.0)
      .call(() => tocables[0].resaltar(true, gsap), null, 5.0)
      .to(paquete.position, { y:PAQUETE.y + 0.05, duration:0.22, ease:'power1.out', yoyo:true, repeat:1 }, 5.1)
      .to(paquete.rotation, { z:0.25, duration:0.12, yoyo:true, repeat:3, ease:'sine.inOut' }, 5.1)
      .call(() => tocables[0].resaltar(false, gsap), null, 6.0)
      // Ingrediente 2: la cuchara → cómo se guardan los datos
      .to(cam.mira, { x:ingr.x, y:ingr.y - 0.05, z:ingr.z, duration:1.0, ease:'sine.inOut' }, 5.9)
      .to(cam, { fov:16, duration:1.0, ease:'sine.inOut' }, 5.9)
      .call(resaltar(1), null, 6.8)
      .to(cam.mira, { x:cu.x, y:cu.y, z:cu.z, duration:1.2, ease:'sine.inOut' }, 7.5)
      .to(cam, { fov:20, duration:1.2, ease:'sine.inOut' }, 7.5)
      .call(() => tocables[1].resaltar(true, gsap), null, 8.5)
      .to(cuchara.position, { y:CUCHARA.y + 0.05, duration:0.25, ease:'power1.out', yoyo:true, repeat:1 }, 8.6)
      .to(cuchara.rotation, { y:'+=0.6', duration:0.25, ease:'sine.inOut', yoyo:true, repeat:1 }, 8.6)
      .call(() => tocables[1].resaltar(false, gsap), null, 9.5)
      .call(() => { resaltada = -1; pintarReceta(); }, null, 9.6)
      // Y la vista se abre a toda la mesa
      .to(cam.mira, { x:MIRA_MESA.x, y:MIRA_MESA.y, z:MIRA_MESA.z, duration:1.4, ease:'power2.inOut' }, 9.6)
      .to(cam, { fov:50, duration:1.4, ease:'power2.inOut' }, 9.6);
    return tl;
  }
  function finCinematica(){
    estadoInicial();
    receta.position.copy(RECETA); receta.rotation.set(-0.2, 0, 0); receta.scale.setScalar(1); bisagra.rotation.x = 0;
  }

  /* ---------- Cada fotograma: hierve el agua y sale vapor ---------- */
  function animar(t){
    burbujas.forEach(b => {
      const u = b.userData, k = (t*u.f + u.o) % 1;
      b.position.set(Math.cos(u.a + t*0.3)*u.r, 0.121, Math.sin(u.a + t*0.3)*u.r);
      b.scale.setScalar(Math.sin(k*Math.PI)*1.2 + 0.01);
    });
    vapor.forEach(v => {
      const k = (t*0.18 + v.userData.o) % 1;
      v.position.set(Math.sin(t*0.6 + v.userData.o*9)*0.04, 0.14 + k*0.38, Math.cos(t*0.5 + v.userData.o*7)*0.03);
      v.scale.setScalar(0.06 + k*0.16); v.material.opacity = Math.sin(k*Math.PI)*0.35;
    });
    fuegoM.color.setRGB(0.9 + Math.sin(t*3)*0.08, 0.3, 0.12).multiplyScalar(1.2);
  }
  function dibujarPlano(g, X, Z, k){
    g.fillStyle = NARANJA; g.beginPath(); g.arc(X(OLLA.x), Z(OLLA.z), Math.max(3, R_OLLA*k), 0, 7); g.fill();
  }

  return { limites:LIMITES, obstaculos, silla, vistaMesa, tocables, cinematica, finCinematica, animar, dibujarPlano,
    inicioLibre:{ x:0.8, z:0.8, mira:OLLA.clone() } };
}
