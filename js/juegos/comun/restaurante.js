/* =========================================================
   juegos/comun/restaurante.js · Lo que comparten la Hamburguesería y la Pizzería
   (como KitchenOrderGameBase y sus escenas en Unity)
   Una cocina con su encimera y una ventana al comedor, donde espera el cliente;
   el bocadillo con lo que pide y la comanda con lo que falta.
   Medidas en metros, las de Unity con el eje Z cambiado de signo (U()).
   ========================================================= */
import * as THREE from 'three';
import { mesh, canvasTex, basicGlow, gamaBaja } from '../../nucleo/util.js?v=202612221335';
import { U, MESA_Y, lit, texMadera, texTexto } from './sala.js?v=202612221335';

export const LIMITES = { x0:-1.55, x1:1.55, z0:-3.8, z1:2.15, alto:2.6 };
const PASO_Z = -0.75;                                              // la pared con la ventana
const VENTANA = { x:0.85, y0:0.74, y1:1.98 };
export const PUESTO = { entra:U(-1.35, 0, 1.05), pide:U(0.05, 0, 1.05) };   // por dónde llega el cliente y dónde se para
export const CENTRO_ALTO = MESA_Y + 0.002;

const srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
const T = gamaBaja ? 0.5 : 1;

/* ---------- Texturas ---------- */
export const texLadrillo = () => srgb(canvasTex(512*T, 512*T, (g, w, h) => {
  g.fillStyle = '#CDB9A2'; g.fillRect(0, 0, w, h);
  const filas = 8, a = h/filas, l = w/4, junta = 5*T;
  for(let f = 0; f < filas; f++) for(let c = -1; c < 5; c++){
    const k = Math.random()*22 - 11; g.fillStyle = `rgb(${164 + k},${78 + k*0.7},${58 + k*0.6})`;
    g.fillRect(c*l + (f % 2)*l/2 + junta/2, f*a + junta/2, l - junta, a - junta);
  }
}));
const texDamero = () => srgb(canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#F1ECE2'; g.fillRect(0, 0, w, w); g.fillStyle = '#3A322D'; g.fillRect(0, 0, w/2, w/2); g.fillRect(w/2, w/2, w/2, w/2);
}));
const texAzulejo = () => srgb(canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#C9BFAF'; g.fillRect(0, 0, w, w); g.fillStyle = '#EFE8DB';
  for(let i = 0; i < 2; i++) for(let j = 0; j < 2; j++) g.fillRect(i*w/2 + 2, j*w/2 + 2, w/2 - 4, w/2 - 4);
}));
const texVichy = () => srgb(canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#FBF5EC'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(200,44,40,.5)';
  for(let i = 0; i < 4; i++){ g.fillRect(i*w/4, 0, w/8, w); g.fillRect(0, i*w/4, w, w/8); }
}));

// tema = { texto, fondo, borde, color, ladrillo:bool, cuadros:[fn(g,w,h)…] }
export function crearRestaurante(scene, tema){
  const sala = new THREE.Group(); scene.add(sala);
  const obstaculos = [];
  const caja = (cx, cz, w, d) => obstaculos.push({ x0:cx - w/2, x1:cx + w/2, z0:cz - d/2, z1:cz + d/2 });
  const { x0, x1, z0, z1, alto } = LIMITES, ancho = x1 - x0;
  const madera = new THREE.MeshStandardMaterial({ map:texMadera('#6B452A', '40,22,10', 256, 256), roughness:0.6 });

  // Plano con su textura a escala real (metros por repetición)
  const plano = (w, h, base, m, x, y, z, ry = 0, rx = 0) => {
    let mat = base;
    if(base.isTexture){ const t = base.clone(); t.repeat.set(w/m, h/m); t.needsUpdate = true; mat = new THREE.MeshStandardMaterial({ map:t, roughness:0.85 }); }
    const p = mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, sala); p.rotation.set(rx, ry, 0); return p;
  };

  /* ---------- Cocina: donde está el paciente ---------- */
  const fondoC = z1 - PASO_Z, zC = (z1 + PASO_Z)/2;
  const muro = tema.ladrillo ? texLadrillo() : texAzulejo(), mMuro = tema.ladrillo ? 1.0 : 0.4;
  const suelo = texDamero();
  plano(ancho, z1 - z0, suelo, 0.6, 0, 0, (z0 + z1)/2, 0, -Math.PI/2);
  plano(ancho, z1 - z0, lit(0xF4EEE4, 1), 1, 0, alto, (z0 + z1)/2, 0, Math.PI/2);
  plano(fondoC, alto, muro, mMuro, x0, alto/2, zC, Math.PI/2);
  plano(fondoC, alto, muro, mMuro, x1, alto/2, zC, -Math.PI/2);
  plano(ancho, alto, muro, mMuro, 0, alto/2, z1, Math.PI);
  // La pared de la ventana: cuatro trozos, por los dos lados
  const lado = x1 - VENTANA.x, cxL = VENTANA.x + lado/2, hTop = alto - VENTANA.y1;
  [[lado, alto, -cxL, alto/2], [lado, alto, cxL, alto/2], [VENTANA.x*2, hTop, 0, VENTANA.y1 + hTop/2], [VENTANA.x*2, VENTANA.y0, 0, VENTANA.y0/2]].forEach(([w, h, x, y]) => {
    plano(w, h, muro, mMuro, x, y, PASO_Z);
    plano(w, h, lit(0xE9CFA2, 0.9), 1, x, y, PASO_Z - 0.12, Math.PI);
  });
  // Marco de madera de la ventana
  [[0.09, VENTANA.y1 - VENTANA.y0 + 0.09, -VENTANA.x, (VENTANA.y0 + VENTANA.y1)/2 + 0.045], [0.09, VENTANA.y1 - VENTANA.y0 + 0.09, VENTANA.x, (VENTANA.y0 + VENTANA.y1)/2 + 0.045], [VENTANA.x*2, 0.09, 0, VENTANA.y1 + 0.045]]
    .forEach(([w, h, x, y]) => mesh(new THREE.BoxGeometry(w, h, 0.17), madera, x, y, PASO_Z - 0.06, sala));
  mesh(new THREE.BoxGeometry(VENTANA.x*2, 0.03, 0.2), lit(0xF3ECE0, 0.4), 0, VENTANA.y0 - 0.012, PASO_Z - 0.06, sala);
  caja(0, PASO_Z - 0.06, ancho, 0.17);

  // Letrero sobre la ventana
  const letrero = texTexto(1280, 256, (g, w, h) => {
    g.fillStyle = tema.fondo; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 60); g.fill();
    g.strokeStyle = tema.borde; g.lineWidth = 12; g.beginPath(); g.roundRect(26, 26, w - 52, h - 52, 46); g.stroke();
    g.fillStyle = tema.color; g.font = '800 118px Sora, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tema.texto, w/2, h/2 + 6, w - 120);
  });
  mesh(new THREE.PlaneGeometry(1.5, 0.3), new THREE.MeshStandardMaterial({ map:letrero, transparent:true, roughness:0.6 }), 0, 2.27, PASO_Z + 0.03, sala);

  /* ---------- Comedor, al otro lado ---------- */
  const fondoD = PASO_Z - 0.12 - z0, zD = (PASO_Z - 0.12 + z0)/2, H_ZOC = 0.95;
  const yeso = lit(tema.ladrillo ? 0xEBCB93 : 0xEFD9B0, 0.95), zoc = tema.ladrillo ? muro : lit(0x7A4A2E, 0.7);
  [[ancho, 0, z0 + 0.005, 0], [fondoD, x0 + 0.005, zD, Math.PI/2], [fondoD, x1 - 0.005, zD, -Math.PI/2]].forEach(([w, x, z, ry]) => {
    plano(w, alto - H_ZOC, yeso, 1, x, H_ZOC + (alto - H_ZOC)/2, z, ry);
    plano(w, H_ZOC, zoc, 1, x, H_ZOC/2, z, ry);
    const banda = mesh(new THREE.BoxGeometry(w, 0.05, 0.03), tema.ladrillo ? madera : lit(0xC23A2C, 0.6), x, tema.ladrillo ? H_ZOC : 1.42, z, sala); banda.rotation.y = ry;
    if(!tema.ladrillo) mesh(new THREE.BoxGeometry(w, 0.04, 0.03), madera, x, H_ZOC, z, sala).rotation.y = ry;
  });
  // Cuadros
  [[-1.05, z0 + 0.03, 0], [-0.42, z0 + 0.03, 0], [0.42, z0 + 0.03, 0], [1.05, z0 + 0.03, 0], [x0 + 0.03, -2.4, Math.PI/2], [x1 - 0.03, -2.4, -Math.PI/2]].forEach(([x, z, ry], i) => {
    const c = new THREE.Group(); c.position.set(x, 1.72, z); c.rotation.y = ry; sala.add(c);
    mesh(new THREE.BoxGeometry(0.42, 0.5, 0.025), madera, 0, 0, 0, c);
    mesh(new THREE.PlaneGeometry(0.36, 0.44), new THREE.MeshStandardMaterial({ map:texTexto(216, 264, tema.cuadros[i % tema.cuadros.length]), roughness:0.8 }), 0, 0, 0.014, c);
  });
  // Mesas y sillas
  const silM = lit(0xC23A2C, 0.6), hierro = lit(0x26211E, 0.5, 0.3), vichy = tema.ladrillo ? new THREE.MeshStandardMaterial({ map:texVichy(), roughness:0.9 }) : null;
  [-0.85, 0.85].forEach(x => {
    const m = new THREE.Group(); m.position.set(x, 0, -2.6); sala.add(m);
    mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 32), vichy || new THREE.MeshStandardMaterial({ map:texMadera('#C98A4E', '120,70,40', 256, 128), roughness:0.6 }), 0, 0.75, 0, m);
    if(vichy) mesh(new THREE.CylinderGeometry(0.345, 0.37, 0.16, 32, 1, true), vichy, 0, 0.685, 0, m);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 12), hierro, 0, 0.37, 0, m); mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 24), hierro, 0, 0.015, 0, m);
    [-1, 1].forEach(s => {
      const z = -s*0.12, sx = s*0.45;
      mesh(new THREE.BoxGeometry(0.34, 0.04, 0.34), silM, sx, 0.45, z, m); mesh(new THREE.BoxGeometry(0.04, 0.3, 0.32), silM, sx + s*0.16, 0.82, z, m);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a, b]) => mesh(new THREE.CylinderGeometry(0.012, 0.012, a*s > 0 ? 0.95 : 0.45, 8), hierro, sx + a*0.15, a*s > 0 ? 0.475 : 0.225, z + b*0.14, m));
    });
  });
  if(tema.ladrillo){                                               // banderines de fiesta
    const col = [0x3E8A4A, 0xF4EEE4, 0xC23A2C].map(c => new THREE.MeshStandardMaterial({ color:c, roughness:0.8, side:THREE.DoubleSide }));
    const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.06,0,0, 0,-0.13,0, 0.06,0,0], 3)); tri.computeVertexNormals();
    for(let i = 0; i < 19; i++){ const u = i/18*2 - 1; mesh(tri, col[i % 3], u*1.5, 2.2 + u*u*0.2, z0 + 0.12, sala); }
  }

  /* ---------- Encimera, cubo y silla ---------- */
  const tablero = new THREE.MeshStandardMaterial({ map:texMadera('#B67C48', '100,58,30'), roughness:0.6 });
  mesh(new THREE.BoxGeometry(1.5, 0.04, 0.57), tablero, 0, MESA_Y - 0.02, -0.465, sala);
  mesh(new THREE.BoxGeometry(1.42, MESA_Y - 0.04, 0.45), lit(tema.ladrillo ? 0x7C4A35 : 0x8C8378, 0.9), 0, (MESA_Y - 0.04)/2, -0.5, sala);
  caja(0, -0.465, 1.5, 0.57);
  const cubo = new THREE.Group(); cubo.position.set(0.97, 0, -0.42); sala.add(cubo);
  mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.62, 28), lit(0xB52F28, 0.5), 0, 0.31, 0, cubo);
  mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.03, 28), lit(0xC9433A, 0.45), 0, 0.63, 0, cubo);
  caja(0.97, -0.42, 0.34, 0.34);
  const silla = new THREE.Group(); silla.position.set(0, 0, 0.62); sala.add(silla);
  const tapiz = lit(0x4F6E8E, 0.9);
  mesh(new THREE.BoxGeometry(0.5, 0.08, 0.48), tapiz, 0, 0.46, 0, silla); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), tapiz, 0, 0.75, 0.24, silla).rotation.x = -0.1;
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a, b]) => mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 10), madera, a*0.21, 0.22, b*0.2, silla));
  caja(0, 0.62, 0.55, 0.55);

  /* ---------- Luces: una en la cocina y otra en el comedor ---------- */
  [[0, -0.1, 3.0], [0, -2.2, 3.4]].forEach(([x, z, f]) => {
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), basicGlow(0xFFF1D8, 1.05), x, alto - 0.03, z, sala);
    const l = new THREE.PointLight(0xFFE8C8, f, 9, 1.5); l.position.set(x, alto - 0.35, z); sala.add(l);
  });

  // La zona verde de «Entregar»
  const entrega = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.004, 40), new THREE.MeshStandardMaterial({ color:0x35A46B, roughness:0.5, emissive:0x35E08A, emissiveIntensity:0 }), 0, MESA_Y + 0.002, -0.62, sala);

  return { sala, obstaculos, silla, caja, entrega };
}

/* ---------- Sombra suave bajo un objeto (el motor no calcula sombras) ---------- */
let sombraT = null;
export function sombra(padre, x, z, w, d = w, fuerza = 0.42){
  sombraT = sombraT || texTexto(128, 128, (g, w2) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(30,14,4,1)'); r.addColorStop(0.6, 'rgba(30,14,4,.55)'); r.addColorStop(1, 'rgba(30,14,4,0)'); g.fillStyle = r; g.fillRect(0, 0, w2, w2); });
  const s = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map:sombraT, transparent:true, depthWrite:false, opacity:fuerza }), x, MESA_Y + 0.001, z, padre);
  s.rotation.x = -Math.PI/2; return s;
}

/* ---------- Humo o vapor: sprites que suben ---------- */
export function crearHumo(padre, n = 10){
  const tex = texTexto(64, 64, (g, w) => { const r = g.createRadialGradient(w/2, w/2, 0, w/2, w/2, w/2); r.addColorStop(0, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const s = Array.from({ length:n }, (_, i) => { const v = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthWrite:false, opacity:0 })); v.userData.o = i/n; padre.add(v); return v; });
  const humo = { fuerza:0, animar(t){
    s.forEach(v => {
      v.visible = humo.fuerza > 0.01; if(!v.visible) return;
      const k = (t*0.45 + v.userData.o) % 1, o = v.userData.o;
      v.position.set(Math.sin(o*40)*0.04 + Math.sin(t + o*9)*0.012, 0.02 + k*0.22, Math.cos(o*31)*0.03);
      v.scale.setScalar(0.04 + k*0.09); v.material.opacity = Math.sin(k*Math.PI)*0.4*humo.fuerza;
    });
  } };
  return humo;
}

/* ---------- Bocadillo y comanda ----------
   Los dos se pintan con la misma lista: [{ nombre, icono(g, x, y, r) }] */
export function crearPedido(sala, lista, saludo, gracias){
  const lienzoB = document.createElement('canvas'); lienzoB.width = 760; lienzoB.height = 420;
  const texB = srgb(new THREE.CanvasTexture(lienzoB)); texB.anisotropy = 8;
  const bocadillo = mesh(new THREE.PlaneGeometry(0.62, 0.343), new THREE.MeshBasicMaterial({ map:texB, transparent:true, toneMapped:false, depthWrite:false }), 0.5, 1.6, -0.98, sala);
  bocadillo.renderOrder = 5; bocadillo.visible = false;
  function pintarB(n, fin){
    const g = lienzoB.getContext('2d'), W = 760, H = 420; g.clearRect(0, 0, W, H);
    g.fillStyle = '#FFFDF7'; g.strokeStyle = '#3A2318'; g.lineWidth = 8;
    g.beginPath(); g.roundRect(50, 14, W - 66, H - 34, 54); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(54, 190); g.lineTo(8, 262); g.lineTo(54, 262); g.closePath(); g.fill();     // el pico, hacia el cliente
    g.beginPath(); g.moveTo(50, 188); g.lineTo(8, 262); g.lineTo(50, 262); g.stroke();
    g.fillStyle = '#3A2318'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if(fin){ g.font = '800 62px Sora, system-ui, sans-serif'; g.fillText(gracias[0], W/2 + 18, 160); g.fillText(gracias[1], W/2 + 18, 240); return void (texB.needsUpdate = true); }
    g.font = '700 38px Sora, system-ui, sans-serif'; g.fillText(saludo, W/2 + 18, 78, W - 130);
    const paso = Math.min(150, (W - 110)/lista.length);
    lista.forEach((it, i) => {
      if(i >= n) return;
      const x = W/2 + 18 + (i - (lista.length - 1)/2)*paso;
      it.icono(g, x, 205, 50); g.fillStyle = '#3A2318'; g.font = '600 27px Sora, system-ui, sans-serif'; g.fillText(it.nombre, x, 315, paso - 8);
    });
    texB.needsUpdate = true;
  }

  // Comanda: la pantalla de la izquierda, con lo que ya está puesto en verde
  const comanda = new THREE.Group(); comanda.position.copy(U(-0.56, 1.12, 0.50)); comanda.rotation.y = 0.42; sala.add(comanda);
  const lienzoC = document.createElement('canvas'); lienzoC.width = 440; lienzoC.height = 560;
  const texC = srgb(new THREE.CanvasTexture(lienzoC)); texC.anisotropy = 8;
  mesh(new THREE.BoxGeometry(0.29, 0.365, 0.014), lit(0x1A1E2A, 0.5), 0, 0, -0.009, comanda);
  mesh(new THREE.PlaneGeometry(0.275, 0.35), new THREE.MeshBasicMaterial({ map:texC, toneMapped:false }), 0, 0, 0, comanda);
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.24, 10), lit(0x26211E, 0.5), 0, -0.27, -0.012, comanda);
  function pintarC(vistos, hechos, aviso){
    const g = lienzoC.getContext('2d'), W = 440, H = 560;
    g.fillStyle = '#161B2A'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#F4CD5E'; g.font = '700 38px Sora, system-ui, sans-serif'; g.fillText('Comanda', W/2, 48);
    const paso = Math.min(82, 410/lista.length);
    lista.forEach((it, i) => {
      if(i >= vistos) return;
      const y = 122 + i*paso, ok = i < hechos;
      g.fillStyle = ok ? '#1F8A55' : '#262D42'; g.beginPath(); g.roundRect(24, y - paso/2 + 5, W - 48, paso - 10, 16); g.fill();
      it.icono(g, 72, y, paso*0.34);
      g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = '600 31px Sora, system-ui, sans-serif'; g.fillText(it.nombre, 122, y + 2, 220);
      g.textAlign = 'right'; g.font = '700 28px Sora, system-ui, sans-serif'; g.fillText(ok ? 'OK' : '×1', W - 42, y + 2); g.textAlign = 'center';
    });
    if(aviso){ g.fillStyle = '#7CF0A8'; g.font = '700 32px Sora, system-ui, sans-serif'; g.fillText(aviso, W/2, H - 32); }
    texC.needsUpdate = true;
  }
  let visB = [0, false], visC = [0, 0, ''];
  const bocad = (n, fin = false) => { visB = [n, fin]; pintarB(n, fin); };
  const coma = (v, h, a = '') => { visC = [v, h, a]; pintarC(v, h, a); };
  bocad(0); coma(lista.length, 0);
  document.fonts && document.fonts.ready.then(() => { pintarB(...visB); pintarC(...visC); });      // si la fuente llega después
  return { bocadillo, comanda, pintarBocadillo:bocad, pintarComanda:coma };
}

/* ---------- Dibujos de los ingredientes para el bocadillo, la comanda y los cuadros ---------- */
const disco = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const DIBUJO = {
  carne(g, x, y, r){ g.fillStyle = '#6B3A22'; g.beginPath(); g.ellipse(x, y, r*0.95, r*0.62, 0, 0, 7); g.fill(); g.strokeStyle = '#4A2513'; g.lineWidth = r*0.1; [-0.35, 0, 0.35].forEach(d => { g.beginPath(); g.moveTo(x + (d - 0.2)*r, y + r*0.35); g.lineTo(x + (d + 0.2)*r, y - r*0.35); g.stroke(); }); },
  queso(g, x, y, r){ g.fillStyle = '#F6B92C'; g.beginPath(); g.moveTo(x - r*0.95, y + r*0.55); g.lineTo(x + r*0.95, y + r*0.55); g.lineTo(x + r*0.95, y - r*0.1); g.lineTo(x - r*0.1, y - r*0.65); g.lineTo(x - r*0.95, y); g.closePath(); g.fill(); disco(g, x - r*0.4, y + r*0.2, r*0.15, '#D9951A'); disco(g, x + r*0.35, y + r*0.12, r*0.2, '#D9951A'); },
  tomate(g, x, y, r){ disco(g, x, y, r*0.85, '#D6352B'); disco(g, x, y, r*0.7, '#EE6A55'); for(let i = 0; i < 5; i++){ const a = i*1.257; disco(g, x + Math.cos(a)*r*0.4, y + Math.sin(a)*r*0.4, r*0.17, '#FBD9A0'); } },
  lechuga(g, x, y, r){ g.fillStyle = '#5BB04A'; g.beginPath(); for(let i = 0; i <= 40; i++){ const a = i/40*Math.PI*2, k = r*(0.78 + 0.12*Math.sin(a*9)); g.lineTo(x + Math.cos(a)*k, y + Math.sin(a)*k); } g.fill(); g.strokeStyle = '#A5DB8C'; g.lineWidth = r*0.09; [-0.6, 0, 0.6].forEach(a => { g.beginPath(); g.moveTo(x, y + r*0.5); g.lineTo(x + Math.sin(a)*r*0.6, y - r*0.4); g.stroke(); }); },
  ketchup(g, x, y, r){ g.fillStyle = '#C9261F'; g.beginPath(); g.roundRect(x - r*0.38, y - r*0.35, r*0.76, r*1.2, r*0.16); g.fill(); g.fillStyle = '#F6EFE2'; g.beginPath(); g.moveTo(x - r*0.28, y - r*0.38); g.lineTo(x + r*0.28, y - r*0.38); g.lineTo(x + r*0.07, y - r*0.95); g.lineTo(x - r*0.07, y - r*0.95); g.fill(); },
  pepperoni(g, x, y, r){ disco(g, x, y, r*0.8, '#A32A22'); disco(g, x, y, r*0.68, '#C9443A'); [[-0.3,-0.2],[0.25,-0.3],[0.1,0.3],[-0.25,0.28]].forEach(([a, b]) => disco(g, x + a*r, y + b*r, r*0.09, '#F0B49A')); },
  champinon(g, x, y, r){ g.fillStyle = '#EFE2CC'; g.fillRect(x - r*0.2, y - r*0.05, r*0.4, r*0.8); g.fillStyle = '#B98B62'; g.beginPath(); g.arc(x, y, r*0.8, Math.PI, 0); g.fill(); g.fillStyle = '#EFE2CC'; g.beginPath(); g.arc(x, y, r*0.6, Math.PI, 0); g.fill(); },
  aceituna(g, x, y, r){ disco(g, x, y, r*0.68, '#2E2A2E'); disco(g, x, y, r*0.28, '#C9443A'); },
};
export const CUADRO = {
  hamburguesa(g, w, h){ g.fillStyle = '#2E7F86'; g.fillRect(0, 0, w, h); const x = w/2, y = h/2; g.fillStyle = '#E3A14B'; g.beginPath(); g.arc(x, y - 8, 62, Math.PI, 0); g.fill(); g.fillStyle = '#5BB04A'; g.fillRect(x - 68, y - 6, 136, 12); g.fillStyle = '#6B3A22'; g.fillRect(x - 62, y + 6, 124, 20); g.fillStyle = '#F6B92C'; g.fillRect(x - 64, y + 26, 128, 8); g.fillStyle = '#E3A14B'; g.beginPath(); g.roundRect(x - 62, y + 34, 124, 24, [0, 0, 14, 14]); g.fill(); },
  paisaje(g, w, h){ g.fillStyle = '#A9D6E8'; g.fillRect(0, 0, w, h); disco(g, w*0.72, h*0.25, 24, '#F9DB74'); disco(g, w*0.25, h*1.02, 110, '#6FB26A'); disco(g, w*0.85, h*1.08, 120, '#4E8F55'); },
  taza(g, w, h){ g.fillStyle = '#D9583C'; g.fillRect(0, 0, w, h); g.fillStyle = '#F6EFE2'; g.beginPath(); g.roundRect(w*0.26, h*0.38, w*0.4, h*0.3, 16); g.fill(); g.strokeStyle = '#F6EFE2'; g.lineWidth = 10; g.beginPath(); g.arc(w*0.68, h*0.52, 18, -1.5, 1.5); g.stroke(); },
  pizza(g, w, h){ g.fillStyle = '#F3E3C2'; g.fillRect(0, 0, w, h); disco(g, w/2, h/2, 76, '#D9984A'); disco(g, w/2, h/2, 63, '#F2C14E'); [[-24,-22],[26,-14],[-6,26],[30,28],[-36,14]].forEach(([a, b]) => disco(g, w/2 + a, h/2 + b, 12, '#B93A2E')); },
  olivo(g, w, h){ g.fillStyle = '#EADBB8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5E6B3A'; g.lineWidth = 6; g.beginPath(); g.moveTo(w*0.5, h*0.9); g.quadraticCurveTo(w*0.45, h*0.5, w*0.6, h*0.12); g.stroke(); for(let i = 0; i < 9; i++){ const y = h*(0.82 - i*0.078), s = i % 2 ? 1 : -1; g.fillStyle = '#7C8C4C'; g.beginPath(); g.ellipse(w*0.5 + s*30, y, 28, 9, s*-0.5, 0, 7); g.fill(); } },
};

/* ---------- Bandeja de acero con el fondo hundido ---------- */
const aceroO = lit(0x3C4046, 0.45, 0.35), aceroF = lit(0x565B63, 0.5, 0.3);
export function bandeja(padre, x, z, w, d = w, y = 0){
  const b = new THREE.Group(); b.position.set(x, y, z); padre.add(b);
  mesh(new THREE.BoxGeometry(w, 0.005, d), aceroF, 0, 0.003, 0, b);
  [[w, 0.006, 0, d/2], [w, 0.006, 0, -d/2], [0.006, d, w/2, 0], [0.006, d, -w/2, 0]].forEach(([a, c, bx, bz]) => mesh(new THREE.BoxGeometry(a, 0.018, c), aceroO, bx, 0.009, bz, b));
  return b;
}

export function crearPlatoLoza(padre, r){
  const pts = [[0, 0.004], [r*0.6, 0.004], [r*0.72, 0.008], [r, 0.017], [r, 0.02], [r*0.7, 0.012], [r*0.58, 0.008], [0, 0.008]].map(([a, b]) => new THREE.Vector2(a, b));
  return mesh(new THREE.LatheGeometry(pts, 56), new THREE.MeshStandardMaterial({ color:0xF5EFE3, roughness:0.3, side:THREE.DoubleSide }), 0, 0, 0, padre);
}

// Un salto en arco: el ingrediente va por el aire de un sitio a otro
export function salto(tl, pos, a, t, dur = 0.5, alto = 0.12){
  tl.to(pos, { x:a.x, z:a.z, duration:dur, ease:'sine.inOut' }, t)
    .to(pos, { keyframes:[{ y:`+=${alto}`, duration:dur*0.45, ease:'sine.out' }, { y:a.y, duration:dur*0.55, ease:'sine.in' }] }, t);
}

/* ---------- La parte de la cinemática que es igual en los dos: llega el cliente y pide ----------
   Devuelve el segundo en el que termina de pedir. */
export const SENTADO = new THREE.Vector3(0, 1.37, 0.60), MIRA = new THREE.Vector3(0, 1.02, -0.82), FOV = 54;
export const vistaMesa = () => ({ pos:SENTADO.clone(), mira:MIRA.clone(), fov:FOV });
export function llegaYPide(tl, cam, cliente, pedido, n, setTitulo){
  const g = cliente.grupo;
  tl.set(cam.pos, { x:0, y:1.62, z:1.75 }, 0).set(cam.mira, { x:0, y:1.55, z:-0.9 }, 0).set(cam, { fov:46 }, 0)
    .to(cam.pos, { x:SENTADO.x, y:1.42, z:SENTADO.z - 0.1, duration:3.0, ease:'sine.inOut' }, 0)
    .to(cam.mira, { x:0.18, y:1.36, z:-1.05, duration:3.0, ease:'sine.inOut' }, 0)
    .to(cam, { fov:40, duration:3.0, ease:'sine.inOut' }, 0)
    .to(g.position, { x:PUESTO.pide.x, duration:1.7, ease:'none' }, 0.6)
    .call(() => { cliente.hacer('Pedir'); cliente.gesto(0.6); }, null, 2.25)
    .to(g.rotation, { y:0, duration:0.4, ease:'sine.inOut' }, 2.2)
    .call(() => { setTitulo('Dice lo que quiere'); pedido.pintarBocadillo(0); pedido.bocadillo.visible = true; cliente.hablar(true); }, null, 2.7)
    .fromTo(pedido.bocadillo.scale, { x:0.2, y:0.2 }, { x:1, y:1, duration:0.4, ease:'back.out(1.6)' }, 2.7);
  for(let i = 1; i <= n; i++) tl.call(() => { pedido.pintarBocadillo(i); pedido.pintarComanda(i, 0); }, null, 2.9 + i*0.5);
  const fin = 3.4 + n*0.5;
  tl.call(() => { cliente.hablar(false); cliente.hacer('Esperar'); cliente.gesto(0.25); }, null, fin);
  return fin + 0.5;
}
// …y el final: el cliente lo recibe, da las gracias y la vista se abre a toda la mesa
export function daLasGracias(tl, cam, cliente, pedido, t, setTitulo){
  tl.to(cam.mira, { x:0.18, y:1.32, z:-1.05, duration:0.9, ease:'sine.inOut' }, t)
    .to(cam, { fov:42, duration:0.9, ease:'sine.inOut' }, t)
    .call(() => { setTitulo('¡Muchas gracias!'); cliente.hacer('Contento'); cliente.gesto(1); cliente.hablar(true); pedido.pintarBocadillo(0, true); pedido.bocadillo.visible = true; }, null, t + 0.5)
    .fromTo(pedido.bocadillo.scale, { x:0.2, y:0.2 }, { x:1, y:1, duration:0.4, ease:'back.out(1.6)', immediateRender:false }, t + 0.5)
    .call(() => cliente.hablar(false), null, t + 1.6)
    .to(pedido.bocadillo.scale, { x:0.01, y:0.01, duration:0.3, ease:'power2.in' }, t + 2.5)
    .to(cam.pos, { x:SENTADO.x, y:SENTADO.y, z:SENTADO.z, duration:1.3, ease:'power2.inOut' }, t + 2.5)
    .to(cam.mira, { x:MIRA.x, y:MIRA.y, z:MIRA.z, duration:1.3, ease:'power2.inOut' }, t + 2.5)
    .to(cam, { fov:FOV, duration:1.3, ease:'power2.inOut' }, t + 2.5);
}
// Cómo se ve al cliente al empezar (entrando por la izquierda) y al acabar (en su sitio)
export function ponerCliente(cliente, enSuSitio){
  const g = cliente.grupo; cliente.hablar(false); cliente.gesto(0.25);
  g.position.copy(enSuSitio ? PUESTO.pide : PUESTO.entra); g.rotation.y = enSuSitio ? 0 : Math.PI/2;
  cliente.hacer(enSuSitio ? 'Esperar' : 'Caminar', enSuSitio ? 0.35 : 0);
}
// El cliente no se trae a la cámara: es la cámara la que se acerca a él
export const tocableCliente = cliente => ({
  id:'cliente', nombre:'El cliente', ayuda:'Cómo se hizo y cómo actúa', objeto:cliente.zona, estilo:'acercar',
  vista:() => ({ pos:new THREE.Vector3(0.05, 1.45, -0.28), mira:new THREE.Vector3(0.05, 1.40, -1.05), fov:42 }),
  ancla:() => cliente.grupo.localToWorld(new THREE.Vector3(0.42, 1.42, 0.1)), resaltar:cliente.resaltar,
});
