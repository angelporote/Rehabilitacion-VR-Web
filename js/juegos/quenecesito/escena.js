/* =========================================================
   juegos/quenecesito/escena.js · La sala de ¿Qué necesito?
   Sobre la mesa: papeles sueltos, panel de consigna a la izquierda y vitrina con
   3 objetos (sello, lápiz y grapadora).
   Cinemática:
   1. Pide juntar los papeles ("Debe juntar estos papeles").
   2. El paciente dice «Lápiz»: el lápiz sale de su vitrina, escribe sobre los
      papeles y suena una música de error porque siguen sueltos.
   3. El paciente dice «Grapadora»: la grapadora sale, alinea y grapa los papeles,
      y queda junto a ellos como puerta a cómo se guardan los datos en CSV.
   Tocables:
   - papel     → Cómo se juega
   - grapadora → Cómo se guardan los datos en CSV
   ========================================================= */
import * as THREE from 'three';
import { mesh, gsap } from '../../nucleo/util.js?v=202612051609';
import { U, MESA_Y, LIMITES, lit, crearSalaComun } from '../comun/sala.js?v=202612051609';

const PAPELES_POS = U(0, MESA_Y, 0.27);
const VITRINA_POS = U(0, 1.03, 0.44);
const READY_POS = U(0.21, MESA_Y + 0.002, 0.27);
const PANEL_POS = U(-0.33, 1.01, 0.31);
const CUBBY_X = [-0.125, 0, 0.125];          // 0 = sello, 1 = lápiz, 2 = grapadora
const HOJA = { w:0.21, d:0.15 };

// ---- Audio Web sintetizado para la cinemática (no requiere archivos externos) ----
function crearAudio(){
  let ctx = null;
  const activos = [];
  function obtener(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    if(!ctx) try{ ctx = new AC(); }catch{ return null; }
    if(ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx.state === 'running' ? ctx : null;
  }
  const desbloquear = () => obtener();
  window.addEventListener('pointerdown', desbloquear, { once:true });
  window.addEventListener('keydown', desbloquear, { once:true });

  function nota(freq, inicio, dur, tipo = 'triangle', vol = 0.09){
    const c = obtener(); if(!c) return;
    const t0 = c.currentTime + inicio;
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = tipo; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
    activos.push(osc);
  }
  return {
    voz(){ nota(440, 0, 0.10, 'sine', 0.06); nota(554, 0.09, 0.12, 'sine', 0.05); },
    lapiz(){
      for(let i = 0; i < 6; i++) nota(950 + (i % 2)*180, i*0.13, 0.09, 'triangle', 0.025);
    },
    error(){
      // Música corta de error descendente (Mi4 → Re#4 → Do4)
      nota(330, 0.00, 0.20, 'triangle', 0.10);
      nota(311, 0.22, 0.20, 'triangle', 0.10);
      nota(220, 0.44, 0.42, 'sawtooth', 0.06);
    },
    grapa(){
      nota(220, 0.00, 0.06, 'square', 0.08);
      nota(760, 0.03, 0.05, 'triangle', 0.09);
    },
    acierto(){
      nota(523.25, 0.00, 0.16, 'sine', 0.07);
      nota(659.25, 0.14, 0.16, 'sine', 0.07);
      nota(783.99, 0.28, 0.34, 'sine', 0.08);
    },
    silenciar(){
      activos.forEach(o => { try{ o.stop(); }catch{} });
      activos.length = 0;
    },
  };
}

export function crear({ scene }){
  const { sala, obstaculos, silla } = crearSalaComun(scene, {
    texto:'¿QUÉ NECESITO?', fondo:'#4C2D8C', borde:'#D6B4FF', color:'#FFFFFF',
  });
  const audio = crearAudio();

  /* ---------- Papeles sueltos + trazo del lápiz + marca esquina + grapa ---------- */
  const papel = new THREE.Group(); papel.position.copy(PAPELES_POS); sala.add(papel);
  const maderaTapete = lit(0xD8BD80, 0.65);
  mesh(new THREE.BoxGeometry(HOJA.w + 0.02, 0.004, HOJA.d + 0.02), maderaTapete, -0.006, 0.002, 0.004, papel);

  const hojaM = new THREE.MeshStandardMaterial({ color:0xFAF8F2, roughness:0.85, emissive:0x8B62E6, emissiveIntensity:0 });
  const hojaInf = mesh(new THREE.BoxGeometry(HOJA.w, 0.0014, HOJA.d), hojaM, 0, 0.0048, 0, papel);

  // Textura dinámica de la hoja superior: renglones suaves, marca azul de grapado y trazo de lápiz
  const hojaCanvas = document.createElement('canvas'); hojaCanvas.width = 512; hojaCanvas.height = 384;
  const hojaTex = new THREE.CanvasTexture(hojaCanvas); hojaTex.colorSpace = THREE.SRGBColorSpace; hojaTex.anisotropy = 8;
  const hojaSupMat = new THREE.MeshStandardMaterial({ map:hojaTex, roughness:0.82, emissive:0xA685FF, emissiveMap:hojaTex, emissiveIntensity:0.04 });

  const TRAZO_PTS = [
    [130, 195], [160, 175], [188, 205], [218, 172], [250, 206], [282, 178], [312, 200], [344, 184],
  ];
  let ultimoProgreso = -1;
  function pintarHoja(progreso = 0){
    const p = Math.round(progreso * 40) / 40;
    if(p === ultimoProgreso) return;
    ultimoProgreso = p;
    const g = hojaCanvas.getContext('2d'), W = 512, H = 384;
    g.fillStyle = '#FCFBF6'; g.fillRect(0, 0, W, H);
    // Renglones sutiles de documento
    g.fillStyle = '#E5E1D5';
    g.fillRect(38, 46, 200, 10);
    for(let y = 96; y <= 310; y += 34) g.fillRect(38, y, W - 76, 3);
    // Marca azul en esquina superior derecha
    g.save(); g.translate(W - 44, 42); g.rotate(-Math.PI/4);
    g.fillStyle = '#9BB8E3'; g.fillRect(-26, -26, 52, 52);
    g.restore();
    // Garabato de lápiz animado (de 0 a 1)
    if(p > 0.01){
      const total = TRAZO_PTS.length - 1, exacto = p * total, lleno = Math.floor(exacto), frac = exacto - lleno;
      g.strokeStyle = '#363842'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(TRAZO_PTS[0][0], TRAZO_PTS[0][1]);
      for(let i = 1; i <= lleno; i++) g.lineTo(TRAZO_PTS[i][0], TRAZO_PTS[i][1]);
      if(lleno < total && frac > 0){
        const [x0, y0] = TRAZO_PTS[lleno], [x1, y1] = TRAZO_PTS[lleno + 1];
        g.lineTo(x0 + (x1 - x0)*frac, y0 + (y1 - y0)*frac);
      }
      g.stroke();
    }
    hojaTex.needsUpdate = true;
  }
  pintarHoja(0);

  const hojaSup = new THREE.Group(); hojaSup.position.set(0, 0.0066, 0); papel.add(hojaSup);
  mesh(new THREE.BoxGeometry(HOJA.w, 0.0014, HOJA.d), hojaM, 0, 0, 0, hojaSup);
  const caraSup = mesh(new THREE.PlaneGeometry(HOJA.w, HOJA.d), hojaSupMat, 0, 0.0008, 0, hojaSup);
  caraSup.rotation.x = -Math.PI/2;
  const grapa = mesh(new THREE.BoxGeometry(0.014, 0.0022, 0.0028), lit(0xD8DCE4, 0.25, 0.9), HOJA.w*0.5 - 0.019, 0.0016, -(HOJA.d*0.5 - 0.019), hojaSup);
  grapa.rotation.y = Math.PI/4;
  grapa.visible = false;

  /* ---------- Vitrina elevada con 3 cajitas (Sello, Lápiz, Grapadora) ---------- */
  const vitrina = new THREE.Group(); vitrina.position.copy(VITRINA_POS); sala.add(vitrina);
  const cristalM = new THREE.MeshStandardMaterial({ color:0xCEE8FF, roughness:0.12, transparent:true, opacity:0.24, depthWrite:false });
  const marcoV = lit(0x88BCE6, 0.4, 0.2), soporteV = lit(0x4E5668, 0.6, 0.4);
  mesh(new THREE.BoxGeometry(0.42, 0.012, 0.14), soporteV, 0, -0.006, 0, vitrina);
  [[-0.17, 0.14], [0.17, 0.14]].forEach(([sx]) => mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.29, 12), soporteV, sx, -0.145, 0, vitrina));

  const cw = 0.106, ch = 0.088, cd = 0.15;
  CUBBY_X.forEach(cx => {
    const c = new THREE.Group(); c.position.set(cx, 0, 0); vitrina.add(c);
    mesh(new THREE.BoxGeometry(cw, 0.006, cd), maderaTapete, 0, 0.003, 0, c);
    mesh(new THREE.BoxGeometry(cw, ch, 0.004), cristalM, 0, ch/2, -cd/2 + 0.002, c);
    mesh(new THREE.BoxGeometry(0.004, ch, cd), cristalM, -cw/2 + 0.002, ch/2, 0, c);
    mesh(new THREE.BoxGeometry(0.004, ch, cd), cristalM, cw/2 - 0.002, ch/2, 0, c);
    mesh(new THREE.BoxGeometry(cw, 0.004, cd), cristalM, 0, ch - 0.002, 0, c);
    [[cw, 0.005, 0, 0.006], [cw, 0.005, 0, ch]].forEach(([w, h, x, y]) => mesh(new THREE.BoxGeometry(w, h, 0.006), marcoV, x, y, cd/2, c));
    [[-cw/2], [cw/2]].forEach(([x]) => mesh(new THREE.BoxGeometry(0.005, ch, 0.006), marcoV, x, ch/2, cd/2, c));
  });

  // 1) Sello (en cajita izquierda, decorativo)
  const sello = new THREE.Group(); sello.position.set(CUBBY_X[0], 0.006, 0); vitrina.add(sello);
  mesh(new THREE.BoxGeometry(0.048, 0.003, 0.034), lit(0xCC222E, 0.5), 0, 0.0015, 0, sello);
  mesh(new THREE.BoxGeometry(0.052, 0.011, 0.038), lit(0x946138, 0.55), 0, 0.0085, 0, sello);
  mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.02, 14), lit(0xB8BCC4, 0.3, 0.8), 0, 0.024, 0, sello);
  mesh(new THREE.SphereGeometry(0.017, 16, 12), lit(0x946138, 0.5), 0, 0.046, 0, sello);

  // 2) Lápiz amarillo (en cajita central; en la cinemática sale a escribir sobre el papel)
  const LAPIZ_EN_VITRINA = new THREE.Vector3(CUBBY_X[1], 0.014, 0);
  const lapiz = new THREE.Group(); lapiz.position.copy(LAPIZ_EN_VITRINA); vitrina.add(lapiz);
  const lGoma = lit(0xDF5C66, 0.6), lMetal = lit(0xC0C4CC, 0.25, 0.85), lCuerpo = lit(0xF6C932, 0.4), lMad = lit(0xDEC384, 0.6), lMina = lit(0x2E3036, 0.4);
  mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.014, 12), lGoma, 0, 0.007, 0, lapiz);
  mesh(new THREE.CylinderGeometry(0.0050, 0.0050, 0.012, 12), lMetal, 0, 0.020, 0, lapiz);
  mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.110, 6), lCuerpo, 0, 0.081, 0, lapiz);
  mesh(new THREE.ConeGeometry(0.0048, 0.020, 12), lMad, 0, 0.146, 0, lapiz);
  mesh(new THREE.ConeGeometry(0.0018, 0.008, 10), lMina, 0, 0.158, 0, lapiz);
  lapiz.rotation.set(Math.PI/2, 0, 0.15);

  // 3) Grapadora roja (parte en cajita derecha, luego pasa a ReadySpot y es tocable)
  const GRAPADORA_EN_VITRINA = new THREE.Vector3(
    VITRINA_POS.x + CUBBY_X[2], VITRINA_POS.y + 0.006, VITRINA_POS.z,
  );
  const grapadora = new THREE.Group(); grapadora.position.copy(GRAPADORA_EN_VITRINA); sala.add(grapadora);
  const gRojo = new THREE.MeshStandardMaterial({ color:0xC72924, roughness:0.35, emissive:0xFF6A5A, emissiveIntensity:0 });
  const gMetal = new THREE.MeshStandardMaterial({ color:0xBDC2CC, roughness:0.25, metalness:0.85, emissive:0x9CC8FF, emissiveIntensity:0 });
  const gBase = lit(0x282B33, 0.7);
  mesh(new THREE.BoxGeometry(0.036, 0.008, 0.135), gBase, 0, 0.004, 0, grapadora);
  mesh(new THREE.BoxGeometry(0.022, 0.009, 0.125), gMetal, 0, 0.012, 0.002, grapadora);
  // Bisagra trasera del cabezal (abierto ~22°)
  const cabezal = new THREE.Group(); cabezal.position.set(0, 0.018, -0.056); grapadora.add(cabezal);
  mesh(new THREE.BoxGeometry(0.028, 0.016, 0.128), gRojo, 0, 0.011, 0.062, cabezal);
  mesh(new THREE.BoxGeometry(0.022, 0.006, 0.095), gMetal, 0, 0.001, 0.052, cabezal);
  cabezal.rotation.x = -0.38;

  /* ---------- Panel lateral izquierdo con la consigna y el feedback en vivo ---------- */
  const panelCanvas = document.createElement('canvas'); panelCanvas.width = 520; panelCanvas.height = 680;
  const panelTex = new THREE.CanvasTexture(panelCanvas); panelTex.colorSpace = THREE.SRGBColorSpace; panelTex.anisotropy = 8;
  function wrap(g, texto, x, y, maxW, lh){
    const words = texto.split(' '); let linea = '', yy = y;
    for(const w of words){
      const test = linea ? linea + ' ' + w : w;
      if(g.measureText(test).width > maxW){ g.fillText(linea, x, yy); linea = w; yy += lh; }
      else linea = test;
    }
    if(linea) g.fillText(linea, x, yy);
  }
  let estadoPanel = '';
  function pintarPanel(modoP){
    if(modoP === estadoPanel) return;
    estadoPanel = modoP;
    const cfg = {
      consigna:{ borde:'#8B62E6', tag:'🎤 Escuchando…', tagBg:'#293556', tagFg:'#9CD8FF', msg:'Debe juntar estos papeles. Diga en alto el nombre del objeto que necesitaría.' },
      voz_lapiz:{ borde:'#E8A93A', tag:'🎤 «Lápiz»', tagBg:'#4F3C1B', tagFg:'#FFD88A', msg:'Has pedido el lápiz. Probando sobre los papeles…' },
      error:{ borde:'#E85A4F', tag:'✕ Error · Siguen sueltos', tagBg:'#522020', tagFg:'#FFB5AE', msg:'El lápiz escribe, pero no junta los papeles. Pruebe con otro objeto.' },
      voz_grapadora:{ borde:'#8B62E6', tag:'🎤 «Grapadora»', tagBg:'#37255E', tagFg:'#D7C4FF', msg:'Has pedido la grapadora. Colocando en la esquina…' },
      ok:{ borde:'#38C455', tag:'✓ ¡Muy bien!', tagBg:'#194227', tagFg:'#9BF0AF', msg:'Los papeles ya están juntos. Toca los papeles o la grapadora para ver más.' },
    }[modoP];
    const g = panelCanvas.getContext('2d'), W = 520, H = 680;
    g.fillStyle = '#121722'; g.fillRect(0, 0, W, H);
    g.strokeStyle = cfg.borde; g.lineWidth = 10; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = '#8A95B2'; g.textAlign = 'left'; g.font = '700 24px Sora, system-ui, sans-serif';
    g.fillText('¿QUÉ NECESITO? · TAREA 1', 42, 68);
    g.fillStyle = cfg.tagBg; g.beginPath(); g.roundRect(42, 100, W - 84, 62, 14); g.fill();
    g.fillStyle = cfg.tagFg; g.font = '700 30px Sora, system-ui, sans-serif'; g.fillText(cfg.tag, 64, 141);
    g.fillStyle = '#FFFFFF'; g.font = '600 34px Sora, system-ui, sans-serif';
    wrap(g, cfg.msg, 42, 240, W - 84, 48);
    g.fillStyle = '#8FA0BE'; g.font = '500 22px Sora, system-ui, sans-serif';
    g.fillText('Voz offline (Vosk) o botón táctil', 42, H - 48);
    panelTex.needsUpdate = true;
  }
  pintarPanel('consigna');

  const panelConsigna = new THREE.Group(); panelConsigna.position.copy(PANEL_POS); panelConsigna.rotation.y = 0.42; sala.add(panelConsigna);
  mesh(new THREE.BoxGeometry(0.25, 0.33, 0.012), lit(0x161B26, 0.6), 0, 0, -0.008, panelConsigna);
  mesh(new THREE.PlaneGeometry(0.24, 0.315), new THREE.MeshBasicMaterial({ map:panelTex, toneMapped:false }), 0, 0, 0, panelConsigna);

  /* ---------- Objetos que se tocan ---------- */
  const brillo = (mats, k) => (on, gsap) => mats.forEach(m => gsap.to(m, { emissiveIntensity:on ? k : 0, duration:0.25 }));
  const tocables = [
    { id:'papel', nombre:'Los papeles', ayuda:'Cómo se juega', objeto:papel, estilo:'desplegar',
      ancla:() => papel.localToWorld(new THREE.Vector3(-0.02, 0.08, 0)), resaltar:brillo([hojaM, hojaSupMat], 0.35) },
    { id:'grapadora', nombre:'La grapadora', ayuda:'Cómo se guardan los datos en CSV', objeto:grapadora, estilo:'acercar',
      ancla:() => grapadora.localToWorld(new THREE.Vector3(0, 0.08, 0)), resaltar:brillo([gRojo, gMetal], 0.38) },
  ];

  /* ---------- Vistas ---------- */
  const SENTADO = new THREE.Vector3(0, 1.38, 0.34), MIRA_MESA = new THREE.Vector3(0, 0.89, -0.32);
  const vistaMesa = () => ({ pos:SENTADO.clone(), mira:MIRA_MESA.clone() });

  /* ---------- Estado inicial y cinemática ---------- */
  const estado = { trazo:0 };
  function estadoInicial(){
    audio.silenciar();
    estado.trazo = 0; pintarHoja(0);
    pintarPanel('consigna');
    grapa.visible = false;
    hojaSup.rotation.set(0, 0.08, 0);
    hojaInf.rotation.set(0, -0.03, 0);
    lapiz.position.copy(LAPIZ_EN_VITRINA); lapiz.rotation.set(Math.PI/2, 0, 0.15);
    grapadora.position.copy(GRAPADORA_EN_VITRINA); grapadora.rotation.set(0, 0, 0);
    cabezal.rotation.x = -0.38;
  }

  function cinematica(tl, cam, ctx){
    const sub = t => () => ctx && ctx.setTitulo && ctx.setTitulo(t);
    const puntoPapel = vitrina.worldToLocal(PAPELES_POS.clone().add(new THREE.Vector3(-0.04, 0.13, 0.02)));
    const cornerWorld = PAPELES_POS.clone().add(new THREE.Vector3(HOJA.w*0.5 - 0.018, 0.009, -(HOJA.d*0.5 - 0.018)));
    const grapaEnEsquina = cornerWorld.clone().add(new THREE.Vector3(0.035, 0.012, 0));

    tl.call(estadoInicial, null, 0)
      .call(sub('Consigna: Debe juntar estos papeles'), null, 0)
      .set(cam.pos, { x:SENTADO.x, y:SENTADO.y, z:SENTADO.z }, 0)
      .set(cam.mira, { x:PANEL_POS.x + 0.12, y:0.96, z:-0.34 }, 0)
      .set(cam, { fov:44 }, 0)
      // 1. El paciente dice «Lápiz»
      .call(() => { pintarPanel('voz_lapiz'); audio.voz(); }, null, 1.3)
      .call(sub('Paciente: «Lápiz»'), null, 1.3)
      .to(cam.mira, { x:0, y:0.94, z:-0.32, duration:0.9, ease:'sine.inOut' }, 1.5)
      .to(cam, { fov:34, duration:0.9, ease:'sine.inOut' }, 1.5)
      // El lápiz sale de la vitrina y escribe sobre el papel
      .to(lapiz.position, { x:puntoPapel.x, y:puntoPapel.y, z:puntoPapel.z, duration:1.0, ease:'power2.inOut' }, 1.8)
      .to(lapiz.rotation, { x:Math.PI + 0.45, y:0, z:-0.25, duration:1.0, ease:'power2.inOut' }, 1.8)
      .call(() => audio.lapiz(), null, 2.9)
      .to(lapiz.position, { x:puntoPapel.x + 0.08, y:puntoPapel.y - 0.005, duration:0.9, ease:'sine.inOut' }, 2.9)
      .to(estado, { trazo:1, duration:0.9, ease:'none', onUpdate:() => pintarHoja(estado.trazo) }, 2.9)
      // 2. Suena música de error: los papeles siguen sueltos
      .call(() => { pintarPanel('error'); audio.error(); }, null, 4.0)
      .call(sub('Música de error: el lápiz escribe, pero no junta los papeles'), null, 4.0)
      .to(hojaSup.rotation, { y:0.13, duration:0.10, yoyo:true, repeat:3, ease:'sine.inOut' }, 4.05)
      .to(lapiz.position, { x:LAPIZ_EN_VITRINA.x, y:LAPIZ_EN_VITRINA.y, z:LAPIZ_EN_VITRINA.z, duration:0.9, ease:'power2.inOut' }, 4.4)
      .to(lapiz.rotation, { x:Math.PI/2, y:0, z:0.15, duration:0.9, ease:'power2.inOut' }, 4.4)
      // 3. El paciente dice «Grapadora»
      .call(() => { pintarPanel('voz_grapadora'); audio.voz(); }, null, 5.7)
      .call(sub('Paciente: «Grapadora»'), null, 5.7)
      // La grapadora va a la esquina de los papeles, los alinea y grapa
      .to(grapadora.position, { x:grapaEnEsquina.x, y:grapaEnEsquina.y + 0.04, z:grapaEnEsquina.z, duration:1.0, ease:'power2.inOut' }, 6.0)
      .to(grapadora.rotation, { y:-Math.PI/2, duration:0.9, ease:'power2.inOut' }, 6.0)
      .to(hojaSup.rotation, { y:0, duration:0.45, ease:'power2.out' }, 6.8)
      .to(hojaInf.rotation, { y:0, duration:0.45, ease:'power2.out' }, 6.8)
      .to(grapadora.position, { y:grapaEnEsquina.y, duration:0.25, ease:'power2.in' }, 7.0)
      .to(cabezal.rotation, { x:0.02, duration:0.18, ease:'power2.in' }, 7.3)
      .call(() => { grapa.visible = true; audio.grapa(); }, null, 7.48)
      .to(cabezal.rotation, { x:-0.38, duration:0.25, ease:'power1.out' }, 7.58)
      .call(() => { pintarPanel('ok'); audio.acierto(); }, null, 7.9)
      .call(sub('Papeles grapados · Toca los objetos para saber cómo funciona y el CSV'), null, 7.9)
      // 4. La grapadora pasa a la derecha de los papeles (ReadySpot) y se abre el plano
      .to(grapadora.position, { x:READY_POS.x, y:READY_POS.y, z:READY_POS.z, duration:0.85, ease:'power2.inOut' }, 8.1)
      .to(cam.mira, { x:MIRA_MESA.x, y:MIRA_MESA.y, z:MIRA_MESA.z, duration:1.2, ease:'power2.inOut' }, 8.6)
      .to(cam, { fov:50, duration:1.2, ease:'power2.inOut' }, 8.6);
    return tl;
  }

  function finCinematica(){
    estadoInicial();
    estado.trazo = 1; pintarHoja(1);
    pintarPanel('ok');
    hojaSup.rotation.set(0, 0, 0);
    hojaInf.rotation.set(0, 0, 0);
    grapa.visible = true;
    grapadora.position.copy(READY_POS); grapadora.rotation.set(0, -Math.PI/2, 0);
    cabezal.rotation.x = -0.38;
  }

  function animar(){}
  function dibujarPlano(g, X, Z){
    g.fillStyle = '#8B62E6'; g.fillRect(X(PAPELES_POS.x) - 8, Z(PAPELES_POS.z) - 5, 16, 10);
  }

  return {
    limites:LIMITES, obstaculos, silla, vistaMesa, tocables, cinematica, finCinematica, animar, dibujarPlano,
    inicioLibre:{ x:0.75, z:0.75, mira:PAPELES_POS.clone() },
  };
}
