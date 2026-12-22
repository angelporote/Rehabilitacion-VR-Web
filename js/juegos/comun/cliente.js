/* =========================================================
   juegos/comun/cliente.js · Los clientes de la Hamburguesería y la Pizzería
   Son los mismos personajes del juego, hechos en Blender. Los pasa a la web
   herramientas/exportar_clientes.py (modelos/clientes/<id>.glb) con sus cinco
   animaciones (Caminar, Esperar, Pedir, Contento, Impaciente) y tres gestos de
   la cara (Exp_Sonrisa, Exp_Ceno, Exp_Boca_Abierta).
   Solo se descarga el cliente que toca, elegido al azar como en el juego.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const CLIENTES = ['hombre30', 'mujer30', 'hombre65', 'mujer65'];

// Al azar, pero sin repetir el de la visita anterior
function elegir(){
  let ultimo = ''; try{ ultimo = sessionStorage.getItem('rvr-cliente') || ''; }catch{}
  const lista = CLIENTES.filter(c => c !== ultimo), id = lista[Math.floor(Math.random()*lista.length)];
  try{ sessionStorage.setItem('rvr-cliente', id); }catch{}
  return id;
}

export async function cargarCliente(padre, id = elegir()){
  const url = new URL(`../../../modelos/clientes/${id}.glb`, import.meta.url);
  url.search = new URL(import.meta.url).search;                    // la misma versión que el código (version.py)
  const gltf = await new GLTFLoader().loadAsync(url.href);
  const grupo = gltf.scene; padre.add(grupo);

  const materiales = new Set(), caras = [];
  grupo.traverse(o => {
    if(!o.isMesh) return;
    o.frustumCulled = false;                                       // la caja de una malla con huesos no sigue a la animación
    materiales.add(o.material);
    if(o.morphTargetDictionary && 'Exp_Sonrisa' in o.morphTargetDictionary) caras.push(o);
  });
  materiales.forEach(m => { m.metalness = 0; m.emissive = m.color.clone(); m.emissiveIntensity = 0; });

  /* Lo que se toca: una caja invisible. Buscar el dedo en la malla con huesos sería mucho más lento */
  const zona = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.34), new THREE.MeshBasicMaterial({ visible:false }));
  zona.position.y = 1.2; grupo.add(zona);

  /* ---------- Animaciones: se funden de una a otra ---------- */
  const mezcla = new THREE.AnimationMixer(grupo), acciones = {};
  gltf.animations.forEach(c => { acciones[c.name] = mezcla.clipAction(c); });
  let actual = null;
  function hacer(nombre, fundido = 0.35){
    const a = acciones[nombre]; if(!a || a === actual) return;
    a.reset().play();
    if(actual && fundido){ a.crossFadeFrom(actual, fundido); } else if(actual) actual.stop();
    actual = a;
  }

  /* ---------- Cara: la boca se mueve al hablar y los gestos llegan poco a poco ---------- */
  const meta = { Exp_Sonrisa:0.25, Exp_Ceno:0, Exp_Boca_Abierta:0 }, valor = { ...meta };
  let hablando = false;
  const hablar = si => { hablando = si; };
  const gesto = (sonrisa, ceno = 0) => { meta.Exp_Sonrisa = sonrisa; meta.Exp_Ceno = ceno; };

  function animar(t, dt){
    mezcla.update(dt);
    // Sílabas: dos ondas de distinto ritmo, para que no parezca una máquina
    meta.Exp_Boca_Abierta = hablando ? Math.max(0, Math.sin(t*17)*0.5 + Math.sin(t*10.3)*0.45 + 0.15) : 0;
    const k = 1 - Math.exp(-dt*9), kBoca = 1 - Math.exp(-dt*26);
    for(const n in meta){
      valor[n] += (meta[n] - valor[n])*(n === 'Exp_Boca_Abierta' ? kBoca : k);
      caras.forEach(c => { c.morphTargetInfluences[c.morphTargetDictionary[n]] = valor[n]; });
    }
  }
  const resaltar = (on, gsap) => materiales.forEach(m => gsap.to(m, { emissiveIntensity:on ? 0.35 : 0, duration:0.25 }));

  hacer('Esperar', 0);
  return { id, grupo, zona, hacer, hablar, gesto, animar, resaltar };
}
