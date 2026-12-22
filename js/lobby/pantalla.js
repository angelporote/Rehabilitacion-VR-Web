/* =========================================================
   pantalla.js · La pantalla del Lobby: "Elige un juego" y "Elige tu receta"
   Se pinta en un <canvas> que hace de textura del monitor.
   Cada tarjeta sale de datos/vr.json (juegos); los huecos libres salen como
   "Próximamente" con candado, como en las gafas (6 tarjetas en filas de 3).
   ========================================================= */
import * as THREE from 'three';
import { rrect, mesh, gsap } from '../nucleo/util.js?v=202612221342';

const W = 1600, H = 900;                       // resolución del lienzo (16:9)

// ---- Dibujos de las portadas (uno por 'icono' de datos/vr.json) ----
function estrella(g, x, y, r, color){
  g.fillStyle = color; g.beginPath();
  for(let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? r*0.45 : r; g.lineTo(x + Math.cos(a)*rr, y + Math.sin(a)*rr); }
  g.closePath(); g.fill();
}
const ICONOS = {
  olla(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x, y+h); gr.addColorStop(0,'#F0883A'); gr.addColorStop(1,'#D9493A'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h*0.6;
    g.fillStyle = '#E3E6F0'; g.fillRect(cx - w*0.2, cy - h*0.2, w*0.4, h*0.36);
    g.fillStyle = '#7FD3E6'; g.fillRect(cx - w*0.21, cy - h*0.24, w*0.42, h*0.05);
    g.fillStyle = '#4A5568'; g.fillRect(cx - w*0.27, cy - h*0.16, w*0.07, h*0.035); g.fillRect(cx + w*0.2, cy - h*0.16, w*0.07, h*0.035);
    g.fillStyle = 'rgba(255,230,210,.85)'; [[-0.1,0.42,0.045],[0,0.38,0.055],[0.1,0.42,0.045]].forEach(([dx,dy,r]) => { g.beginPath(); g.arc(cx + dx*w, y + dy*h - h*0.08, r*w, 0, 7); g.fill(); });
  },
  cartas(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x, y+h); gr.addColorStop(0,'#3FB6B8'); gr.addColorStop(1,'#13617E'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h/2;
    g.save(); g.translate(cx - w*0.1, cy); g.rotate(-0.08);
    g.fillStyle = '#F6F2E4'; g.fillRect(-w*0.13, -h*0.33, w*0.26, h*0.62); g.fillStyle = '#2B4C9B'; g.fillRect(-w*0.115, -h*0.3, w*0.23, h*0.56);
    g.strokeStyle = '#F2C34B'; g.lineWidth = 5; g.beginPath(); g.arc(0, -h*0.02, w*0.065, 0, 7); g.stroke(); estrella(g, 0, -h*0.02, w*0.045, '#F2C34B');
    g.restore();
    g.save(); g.translate(cx + w*0.12, cy + h*0.02); g.rotate(0.12);
    g.fillStyle = '#FBF7EA'; g.fillRect(-w*0.13, -h*0.33, w*0.26, h*0.62); estrella(g, 0, 0, w*0.08, '#F7C531');
    g.restore();
  },
  candado(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x, y+h); gr.addColorStop(0,'#5A6178'); gr.addColorStop(1,'#3A4058'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h*0.56, s = h*0.2;
    g.strokeStyle = '#D5D9E6'; g.lineWidth = s*0.28; g.beginPath(); g.arc(cx, cy - s*0.55, s*0.55, Math.PI, 0); g.lineTo(cx + s*0.55, cy); g.moveTo(cx - s*0.55, cy - s*0.55); g.lineTo(cx - s*0.55, cy); g.stroke();
    g.fillStyle = '#D5D9E6'; g.fillRect(cx - s*0.95, cy - s*0.1, s*1.9, s*1.5);
    g.fillStyle = '#3A4058'; g.beginPath(); g.arc(cx, cy + s*0.55, s*0.18, 0, 7); g.fill();
  },
  bolas(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x+w, y+h); gr.addColorStop(0,'#E98A3A'); gr.addColorStop(1,'#B23A5E'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    [[-0.2,0.58,'#3D7BE0'],[0.2,0.58,'#B54BC2'],[0,0.5,'#F2A33A']].forEach(([dx,dy,c]) => {
      const bx = x + w/2 + dx*w, by = y + dy*h, r = h*0.25;
      g.fillStyle = c; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill();
      g.fillStyle = '#FBF5E8'; g.beginPath(); g.arc(bx, by, r*0.55, 0, 7); g.fill();
    });
  },
  hamburguesa(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x, y+h); gr.addColorStop(0,'#F2A53C'); gr.addColorStop(1,'#C9481F'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h*0.52, r = Math.min(w*0.26, h*0.42);
    g.fillStyle = '#EDB25E'; g.beginPath(); g.moveTo(cx - r, cy - r*0.1); g.bezierCurveTo(cx - r, cy - r*1.05, cx + r, cy - r*1.05, cx + r, cy - r*0.1); g.fill();
    g.fillStyle = '#FFF3D6'; [[-0.45,-0.45],[-0.1,-0.6],[0.3,-0.5],[0.05,-0.35],[0.55,-0.3],[-0.62,-0.24]].forEach(([a, b]) => { g.beginPath(); g.ellipse(cx + a*r, cy + b*r, r*0.06, r*0.035, 0.4, 0, 7); g.fill(); });
    g.fillStyle = '#6FBE4E'; g.beginPath(); for(let i = 0; i <= 24; i++) g.lineTo(cx - r*1.08 + i/24*r*2.16, cy + (i % 2 ? 0.09 : 0.02)*r); g.lineTo(cx + r, cy - r*0.1); g.lineTo(cx - r, cy - r*0.1); g.fill();
    g.fillStyle = '#6B3A22'; g.beginPath(); g.roundRect(cx - r, cy + r*0.09, r*2, r*0.26, r*0.12); g.fill();
    g.fillStyle = '#F8C13A'; g.beginPath(); g.moveTo(cx - r, cy + r*0.08); g.lineTo(cx + r, cy + r*0.08); g.lineTo(cx + r*0.4, cy + r*0.3); g.lineTo(cx - r*0.1, cy + r*0.12); g.lineTo(cx - r*0.55, cy + r*0.28); g.fill();
    g.fillStyle = '#EDB25E'; g.beginPath(); g.roundRect(cx - r, cy + r*0.38, r*2, r*0.32, [r*0.05, r*0.05, r*0.2, r*0.2]); g.fill();
  },
  pizza(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x, y+h); gr.addColorStop(0,'#5DAF63'); gr.addColorStop(1,'#1F6B43'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h/2, r = Math.min(w, h)*0.42, d = (a, b, k, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx + a*r, cy + b*r, k*r, 0, 7); g.fill(); };
    d(0, 0, 1, '#D9984A'); d(0, 0, 0.84, '#C93A26'); d(0, 0, 0.78, '#F5CB5C');
    [[-0.35,-0.3],[0.3,-0.42],[0.45,0.18],[-0.1,0.45],[-0.52,0.2],[0.02,-0.02]].forEach(([a, b]) => { d(a, b, 0.16, '#A32A22'); d(a, b, 0.13, '#CE4A3C'); });
    [[0.02,-0.55],[0.2,0.62],[-0.28,0.08],[0.6,-0.12]].forEach(([a, b]) => { d(a, b, 0.07, '#2E2A2E'); d(a, b, 0.03, '#F5CB5C'); });
  },
  grapadora(g, x, y, w, h){
    const gr = g.createLinearGradient(x, y, x+w, y+h); gr.addColorStop(0,'#8B62E6'); gr.addColorStop(1,'#4E2E96'); g.fillStyle = gr; g.fillRect(x,y,w,h);
    const cx = x + w/2, cy = y + h*0.56;
    g.save(); g.translate(cx - w*0.04, cy);
    g.rotate(-0.08); g.fillStyle = '#EFE9DA'; g.fillRect(-w*0.22, -h*0.24, w*0.42, h*0.50);
    g.rotate(0.14); g.fillStyle = '#FAF6EB'; g.fillRect(-w*0.21, -h*0.26, w*0.42, h*0.50);
    g.fillStyle = '#8FB4E3'; g.beginPath(); g.moveTo(w*0.13, -h*0.26); g.lineTo(w*0.21, -h*0.26); g.lineTo(w*0.21, -h*0.13); g.closePath(); g.fill();
    g.restore();
    g.save(); g.translate(cx + w*0.08, cy + h*0.05); g.rotate(-0.22);
    g.fillStyle = '#B8BEC8'; g.fillRect(-w*0.16, h*0.02, w*0.32, h*0.09);
    g.fillStyle = '#D42E28'; g.fillRect(-w*0.15, -h*0.11, w*0.30, h*0.13);
    g.restore();
  }
};

export function crearPantalla(juegos, { huecos = juegos.length, bloqueado = { nombre:'Próximamente', lema:'Nuevo juego' } } = {}){
  const lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = H;
  const g = lienzo.getContext('2d');
  const tex = new THREE.CanvasTexture(lienzo); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;

  /* Una página es lo que enseña la pantalla: título, tarjetas y, en las recetas, el botón de volver.
     Hasta completar los huecos salen tarjetas "Próximamente" (sin juego: no se pueden tocar) */
  function crearPagina({ titulo, ayuda, juegos, huecos = juegos.length, volver }){
  const lista = juegos.slice();
  while(lista.length < huecos) lista.push(null);
  // Rejilla de 3 columnas, como en las gafas. Posiciones en píxeles del lienzo (sirven para saber cuál se toca)
  const cols = Math.min(3, lista.length), filas = Math.ceil(lista.length / cols);
  const hx = 50, hy = 44, y0 = 250, anchoT = 400;
  const altoT = Math.min(volver ? 400 : 320, (H - y0 - (volver ? 170 : 40) - hy*(filas - 1)) / filas);
  const x0 = (W - (anchoT*cols + hx*(cols - 1))) / 2;
  const tarjetas = lista.map((j, i) => ({ juego:j, x:x0 + (i % cols)*(anchoT + hx), y:y0 + Math.floor(i / cols)*(altoT + hy), w:anchoT, h:altoT }));
  if(volver) tarjetas.push({ volver, x:x0, y:H - 150, w:270, h:92 });
  return { titulo, ayuda, tarjetas };
  }
  const portada = crearPagina({ titulo:'Elige un juego', ayuda:'Toca la portada del juego al que quieras jugar', juegos, huecos:Math.max(huecos, juegos.length) });
  let pagina = portada;
  const trazar = (g, x, y, w, h, r) => {
    g.beginPath();
    if(g.roundRect) g.roundRect(x, y, w, h, r);
    else {
      g.moveTo(x+r,y); g.lineTo(x+w-r,y); g.quadraticCurveTo(x+w,y,x+w,y+r);
      g.lineTo(x+w,y+h-r); g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      g.lineTo(x+r,y+h); g.quadraticCurveTo(x,y+h,x,y+h-r);
      g.lineTo(x,y+r); g.quadraticCurveTo(x,y,x+r,y);
    }
    g.closePath();
  };
  function pintar(resaltada = -1){ pintarPagina(g, pagina, resaltada); tex.needsUpdate = true; }
  function pintarPagina(g, { titulo, ayuda, tarjetas }, resaltada){
    const bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#1C2232'); bgGrad.addColorStop(1, '#121622');
    g.fillStyle = bgGrad; g.fillRect(0,0,W,H);
    g.strokeStyle = 'rgba(255,255,255,0.10)'; g.lineWidth = 4; g.strokeRect(18, 18, W - 36, H - 36);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#FFFFFF'; g.font = '700 80px Sora, system-ui, sans-serif'; g.fillText(titulo, W/2, 114);
    g.fillStyle = '#B9C0DA'; g.font = '400 38px Sora, system-ui, sans-serif'; g.fillText(ayuda, W/2, 174);
    tarjetas.forEach((t, i) => {
      if(t.volver){
        const on = i === resaltada;
        trazar(g, t.x, t.y, t.w, t.h, 30); g.fillStyle = on ? '#5C6580' : '#444C63'; g.fill();
        g.strokeStyle = on ? '#5FF2D2' : 'rgba(255,255,255,0.2)'; g.lineWidth = on ? 5 : 2.5; g.stroke();
        g.fillStyle = '#FFFFFF'; g.font = '700 38px Sora, system-ui, sans-serif'; g.fillText('‹ ' + t.volver, t.x + t.w/2, t.y + t.h/2 + 13);
        return;
      }
      const j = t.juego || { ...bloqueado, color:'#727C99', icono:'candado' };
      const on = i === resaltada && t.juego;
      g.save(); g.translate(t.x + t.w/2, t.y + t.h/2); if(on) g.scale(1.04, 1.04); g.translate(-(t.x + t.w/2), -(t.y + t.h/2));
      if(on){ g.shadowColor = 'rgba(95,242,210,.7)'; g.shadowBlur = 32; }
      trazar(g, t.x, t.y, t.w, t.h, 24);
      g.fillStyle = '#222938'; g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = on ? '#5FF2D2' : 'rgba(255,255,255,0.12)'; g.lineWidth = on ? 5 : 2.5; g.stroke();
      trazar(g, t.x + 36, t.y + 12, t.w - 72, 7, 3.5);
      g.fillStyle = j.color || '#5FF2D2'; g.fill();
      const portada = { x:t.x + 22, y:t.y + 28, w:t.w - 44, h:t.h*0.54 };
      const dib = ICONOS[j.icono];
      if(dib) dib(g, portada.x, portada.y, portada.w, portada.h); else { g.fillStyle = '#4A5068'; g.fillRect(portada.x, portada.y, portada.w, portada.h); }
      g.fillStyle = '#FFFFFF'; g.font = '700 38px Sora, system-ui, sans-serif'; g.fillText(j.nombre, t.x + t.w/2, t.y + t.h*0.54 + 78, t.w - 36);
      g.fillStyle = '#C9CFE6'; g.font = '400 24px Sora, system-ui, sans-serif'; g.fillText(j.lema, t.x + t.w/2, t.y + t.h*0.54 + 116, t.w - 36);
      g.restore();
    });
  }

  // Cambio de página: la que sale se aparta y la nueva entra por el lado contrario (sentido 1 = avanzar)
  let cambio = null;
  function mostrar(nueva, sentido, seg){
    cambio && cambio.kill();
    if(!seg){ cambio = null; pagina = nueva; pintar(-1); return; }
    const foto = p => { const c = document.createElement('canvas'); c.width = W; c.height = H; pintarPagina(c.getContext('2d'), p, -1); return c; };
    const sale = foto(pagina), entra = foto(nueva), k = { v:0 };
    pagina = nueva;
    cambio = gsap.to(k, { v:1, duration:seg, ease:'power2.inOut', onUpdate:() => {
      g.drawImage(sale, 0, 0);
      g.globalAlpha = 1 - k.v*0.7; g.drawImage(sale, -sentido*k.v*W*0.25, 0);
      g.globalAlpha = 1; g.drawImage(entra, sentido*(1 - k.v)*W, 0);
      tex.needsUpdate = true;
    }, onComplete:() => { cambio = null; pintar(-1); } });
  }

  // ---- Monitor 3D: marco con bisel, pantalla y peana (mide 1,15 m de ancho) ----
  const ANCHO = 1.15, ALTO = ANCHO * H / W;
  const grupo = new THREE.Group();
  const marcoM = new THREE.MeshStandardMaterial({ color:0x2B2620, metalness:0.4, roughness:0.45 });
  mesh(new THREE.ExtrudeGeometry(rrect(ANCHO + 0.1, ALTO + 0.1, 0.03), { depth:0.04, bevelEnabled:true, bevelThickness:0.012, bevelSize:0.012, bevelSegments:3 }), marcoM, 0, 0, -0.045, grupo);
  const pantalla = mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ map:tex, toneMapped:false }), 0, 0, 0.012, grupo);
  pintar();
  // Si la fuente Sora llega después, repintamos con ella
  document.fonts && document.fonts.ready.then(() => pintar());

  // ¿Qué tarjeta hay en un punto de la pantalla? (uv de un rayo que la toca)
  function tarjetaEn(uv){
    const px = uv.x * W, py = (1 - uv.y) * H;
    return pagina.tarjetas.findIndex(t => (t.juego || t.volver) && px >= t.x && px <= t.x + t.w && py >= t.y && py <= t.y + t.h);   // los huecos 'Próximamente' no se tocan
  }

  return { grupo, pantalla, get tarjetas(){ return pagina.tarjetas; }, pintar, tarjetaEn, ANCHO, ALTO,
    get cambiando(){ return !!cambio; },
    // Las recetas de la cocina, como en el menú de las gafas; sin argumento, vuelve a los juegos
    verRecetas:(j, seg) => mostrar(crearPagina({ titulo:'Elige tu receta', ayuda:'Toca la receta que quieras cocinar', juegos:j.recetas, volver:'Juegos' }), 1, seg),
    verJuegos:seg => mostrar(portada, -1, seg) };
}
