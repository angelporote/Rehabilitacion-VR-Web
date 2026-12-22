# Bitácora

Diario del trabajo en la web: qué se hizo, qué se decidió (y por qué) y qué queda pendiente. La entrada más reciente va arriba.

---

## 22/12/2026 · La web se renueva sola al publicar

**Hecho**
- Recién publicada la versión con recetas, «Receta de Cocina» abría la ficha antigua: el navegador tenía guardada la página anterior (hasta 10 minutos) y la mezclaba con los textos nuevos. Ahora `version.py` escribe `datos/version.json` y la web, si no coincide con su versión, se renueva sola antes de pintar nada (`js/nucleo/datos.js`).

---

## 22/12/2026 · Recetas, Hamburguesería y Pizzería con sus clientes, y transiciones

**Hecho**
- **Recetas**: «Receta de Cocina» abre en la pantalla del Lobby «Elige tu receta» (Pasta, Hamburguesería y Pizzería), como en las gafas. Al volver de una receta se vuelve a esa pantalla.
- **Dos salas nuevas** con su animación de entrada: llega un cliente, pide, se prepara su plato (plancha o horno de ladrillo) y da las gracias. Después se toca el **plato** (cómo se juega), los **ingredientes** (qué datos se guardan) y el **cliente** (cómo se hizo en Blender y cómo actúa).
- **Los clientes son los de verdad**: los cuatro `.blend` se exportan a `modelos/clientes/` con `herramientas/exportar_clientes.py` (malla al 42 %, unos 650 KB cada uno). Sale uno distinto cada vez.
- **Pasta al día**: cuatro pasos (se añade el tomate), capturas nuevas y el vídeo de tutorial.
- **Versión en texto**: recetas, tutoriales en vídeo, panel del terapeuta, Pico y Meta, y créditos.
- **Transiciones**: ver «Transiciones entre páginas» en `ESTRUCTURA.md`.
- **Móvil**: las etiquetas ya no se salen de la pantalla ni se tapan entre ellas.

**Decidido**
- El panel del cliente es uno solo (`clientes.json`) para los dos restaurantes: son los mismos personajes.
- Al cliente no se le trae a la cámara como a los demás objetos: se acerca la cámara.
- La web no lleva las voces de los clientes: el pedido se lee en el bocadillo.

**Pendiente**
- Las capturas de los dos restaurantes son anteriores a los clientes nuevos y están recortadas para que no salga el antiguo. Cambiarlas cuando haya capturas nuevas de Unity.
- Las versiones actuales para Pico y Meta aún no se han probado en las gafas; actualizar «Estado del proyecto» cuando se prueben.
- Faltan los vídeos de tutorial de Hamburguesería y Pizzería en el juego.

---

## 05/12/2026 · Pulido visual 3D, métricas clínicas esenciales y bandeja en mesa

**Hecho**
- **Portada sin destellos de color reciclado**: sustituido el resto `#15103D` en `css/base.css` por `#2B1D14` y añadido fondo cálido opaco en `.loader` de `css/portada.css` para que la transición al salón sea limpia.
- **Sin deslumbramiento en los papeles**: eliminada la emisión blanca de `papelM` en Cocina (`js/juegos/cocina/escena.js`) y ajustados los materiales de hoja mate en *¿Qué necesito?* para que el texto de la receta y del papel se lea sin halo delante.
- **Bandeja sobre la mesa y acercamiento natural**: en `js/juegos/quenecesito/escena.js` los objetos (sello, lápiz dentro de su hueco y grapadora) pasan a una bandeja baja apoyada sobre la mesa detrás de los papeles (sin patas); y `js/juego/main.js` aplica `orientacionPanel` y `desplegarPapel` para que los papeles lleguen de frente y se abran antes del panel (y el paquete/cuchara de Cocina se encuadren de cara).
- **Métricas clínicas esenciales y capturas al día**: depuradas las medidas de ejemplo de Memoria, Bingo, Cocina y *¿Qué necesito?* eliminando redundancias y dejando las útiles para el terapeuta (incluyendo el cociente de precisión en Memoria basado en errores reales de memoria), junto con capturas actualizadas de Unity (`img/vr/`).

---

## 05/12/2026 · Sala 3D de «¿Qué necesito?», CSV y funcionalidades actuales

**Hecho**
- Nueva sala 3D para **¿Qué necesito?** (`vr/juego.html?id=quenecesito` y `js/juegos/quenecesito/escena.js`): vitrina con sello, lápiz y grapadora, panel lateral de consigna y papeles sueltos sobre la mesa. Su tarjeta ya aparece en la pantalla del Lobby (`icono: "grapadora"` en `js/lobby/pantalla.js`) y en `vr/info.html`.
- **Cinemática de ¿Qué necesito?**: se pide juntar los papeles; el paciente dice «lápiz» (sale de su vitrina, escribe sobre la hoja y suena una música de error porque las hojas siguen sueltas); después dice «grapadora» (sale de la vitrina, alinea y grapa los papeles, y queda junto a ellos). Al pulsar **Los papeles** explica cómo se juega (con 7 capturas reales de Unity en `img/vr/quenecesito/`) y al pulsar **La grapadora** explica qué se mide y cómo pasan los datos a **CSV**.
- Nueva vista **`csv`** en `js/juego/vistas.js` (`sesiones.csv` y `medidas.csv` con separador `;` y coma decimal para Excel) disponible en los cuatro juegos, además de actualizar las vistas `flujo` (`Datos_Pacientes` y vaciado automático de gafas) y `privacidad` (`SinPaciente` al inicio y niveles asignados por el terapeuta offline).
- Puesta al día de **Memoria**, **Bingo**, **Cocina** y `datos/vr.json`: métricas reales de memoria frente a exploración en Memoria, papelera de descarte y `tiempo_mirar_carton` en Bingo, vídeos en bucle y tutorial guiado con manos transparentes activable por botón, voz («tutorial», «qué hago») o inactividad, selección de nivel por voz y asignación de niveles por código de paciente (`P-000`..`P-999`).

---

## 26/11/2026 · Arreglos en la sala de Cocina

**Hecho**
- El paquete de pasta se hundía en la placa de la olla (la placa medía 44 cm y llegaba hasta el paquete). Ahora mide 30 cm, justa para la olla, y el paquete y la cuchara quedan en la madera.
- Las 9 capturas del panel «Cómo se juega» ya están en `img/vr/cocina/`, sacadas de las partidas simuladas en Unity (`Builds/capturas`).
- La receta: al estar doblada, su portada salía del revés y parpadeaba con la hoja de detrás. Ahora sale del derecho («Receta de cocina») y las dos mitades están separadas unos milímetros. La hoja se ve con más contraste.

---

## 25/11/2026 · La sala de Cocina

**Hecho**
- La tarjeta de **Receta de Cocina** del Lobby entra en su sala (`vr/juego.html?id=cocina`): la placa con la olla hirviendo (burbujas y vapor), el paquete de pasta azul a la izquierda y la cuchara de madera a la derecha, en las mismas cotas que `CreateCountertopAndPot.cs` y `CreatePackageAndSpoon.cs`. Un tomate y un salero de adorno.
- **Cinemática**: la receta «Macarrones con tomate» se levanta doblada de la mesa, se pone en un atril detrás de la olla y se despliega. Sus dos ingredientes se iluminan uno a uno y la cámara va a cada objeto, que da un saltito: «1 paquete de pasta → cómo se juega» y «1 cuchara de madera → cómo se guardan los datos». La preparación son los 3 pasos reales de `Recipe_Pasta.asset`.
- El **paquete** abre cómo se juega (receta, niveles, los 3 pasos, errores de orden, modo difícil con pistas). La **cuchara** abre los datos, con un registro por paso (latencia y duración).
- La vista de pasos (`vistas.js`) admite título, leyenda y duración que ya incluye la reacción (en Cocina la duración cuenta desde que se presenta el paso).
- Al acercar un objeto a la cámara se mide por su lado más largo, para que la cuchara tumbada o el paquete de pie no se salgan de la pantalla.
- Si una captura aún no está en la web, el panel dice «Captura pendiente» en vez de dejar el hueco vacío.

**Pendiente**
- Copiar las capturas de la cocina (`Builds/capturas/cocina_*`) a `img/vr/cocina/`: el PC de Ángel estaba desconectado.
- Que Ángel revise los textos.

**Decidido**
- Ángel habló de «bote de pasta»; en Unity es un paquete (caja azul), así que se ha dibujado como en el juego.

---

## 20/11/2026 · La sala de Memoria

**Hecho**
- La tarjeta de **Memoria** del Lobby entra en su sala (`vr/juego.html?id=memoria`): el tablero inclinado de Unity con su marcador y 12 cartas boca abajo (nivel Normal), con las mismas texturas de dorso y dibujos.
- **Cinemática**: la mirada va a una carta y se da la vuelta (un plátano), luego a otra (otro plátano) y las dos quedan con el borde verde: pareja. El marcador pasa a «Parejas 1/6 · Intentos 1».
- Los dos plátanos son lo que se toca: el de la **izquierda** explica cómo se juega (8 pasos con capturas de Unity) y el de la **derecha** cómo se guardan los datos (datos de ejemplo).
- La habitación, la mesa y la silla pasan a `js/juegos/comun/sala.js`, compartidas por todas las salas.
- Al abrir un objeto, ahora puede estar dentro de otro (las cartas están dentro del tablero) y siempre se pone de cara a la cámara.

**Decidido**
- En Unity no hay carta de plátano: se ha dibujado una nueva (`img/vr/memoria/cartas/cara-platano.png`) con el mismo estilo que las demás. Si se quiere en el juego, habría que añadirla en `MemoryAssets.cs`.
- Memoria hoy guarda parejas, intentos y fallos. Las medidas comunes (aciertos = parejas, errores = fallos) y el tiempo de reacción son lo que pide la guía de datos; se explica como pendiente.

---

## 19/11/2026 · Que el navegador coja siempre la versión nueva

**Hecho**
- `herramientas/version.py` añade `?v=<fecha>` a los CSS y a todos los `import` propios. Se ejecuta antes de cada commit. Los JSON de `datos/` se piden siempre revalidando.

**Por qué**
- Ángel no veía los cambios (el Esc del Lobby, entrar al Bingo) porque el navegador mezclaba la página nueva con scripts viejos guardados.

---

## 19/11/2026 · La sala del Bingo

**Hecho**
- Al tocar la tarjeta del **Bingo** en el Lobby se entra (fundido a negro) en su sala 3D: `vr/juego.html?id=bingo`. Copia de la escena de Unity con sus medidas: mesa, máquina con bombo, rampa, bandeja, descarte, cesta, cartón (3, 8, 18, 19) y monitor.
- **Cinemática**: sentado a la mesa con la mirada fija, el bombo acelera y suelta la bola 18; la cámara la sigue por la rampa hasta la bandeja y se abre a la mesa. Se puede saltar (`Enter`) o volver al Lobby (`Esc`).
- Después, **sentado a la mesa** con dos objetos que se tocan, o **moviéndose libremente** (`L`, como en el Lobby; `R` vuelve a la mesa).
- **Cartón → "Cómo se juega"**: se pone delante y se despliega en un panel del 90 %. Diez pasos a la izquierda y, a la derecha, la captura de Unity de cada paso (13 capturas en `img/vr/bingo/`).
- **Bola → "Cómo se guardan los datos"**: se acerca y se abre en círculo. Archivo de la partida, medidas comunes y propias, registro por número, cómo se evalúa, de las gafas al PC y privacidad, con **datos de ejemplo** (nunca de pacientes).
- Todo con teclado (tabla en `docs/ESTRUCTURA.md`).
- Orden para crecer: la sala es genérica (`js/juego/`) y cada juego pone la suya en `js/juegos/<id>/` y sus textos en `datos/juegos/<id>.json`. Pasos en `docs/AÑADIR_UN_PROYECTO.md`. `jugador.js` y el plano pasan a `js/nucleo/` para compartirlos con el Lobby.

**Decidido**
- Textos sacados de la README del Bingo y de `GUIA_MEDICION.md` del hilo de datos; **pendientes de que Ángel los revise**. Las medidas son las que define el hilo de datos.
- "Volver atrás" en la cinemática = volver al Lobby.

**Pendiente**
- Revisión de textos por Ángel.
- Las salas de Cocina y Memoria (con el mismo esquema).

---

## 19/11/2026 · Teclado de principio a fin

**Hecho**
- Portada: al cargar está seleccionado **"Conocer el proyecto"**; `→` selecciona las gafas, que **se encienden** (luz frontal y tira de luz más brillantes); `←` vuelve al botón; `Enter` entra con la cinemática de ponerse las gafas. El botón también usa la cinemática al pulsarlo con el ratón.
- Lobby: al llegar está seleccionada la primera tarjeta; `Esc` hace la cinemática de quitarse las gafas y vuelve a la portada (si hay una ficha abierta, `Esc` primero la cierra).
- Al volver a la portada, "Conocer el proyecto" queda seleccionado otra vez.

**Decidido**
- `↑↓` en las gafas siguen girándolas; `←→` pasan a moverse entre botón y gafas.

---

## 19/11/2026 · Seis huecos, cinemáticas y teclado

**Hecho**
- La pantalla del Lobby tiene **6 tarjetas en filas de 3**, como el Lobby nuevo del proyecto (`GameCatalog`: Cocina, Memoria, Bingo y tres "Próximamente" con candado). Se configura en `datos/vr.json` (`lobby.huecos`).
- **Cinemática de ponerse las gafas**: en vez de entrar por las lentes, las gafas se levantan, se giran, se acercan a la cara y la vista se cierra en las dos lentes. En el Lobby las lentes se abren.
- **Cinemática de quitarse las gafas**: "Quitarse las gafas" cierra las lentes; en la portada se abren, las gafas se apartan de la cara y vuelven a la mesita.
- **Cursor de mano como en Unity**: mano translúcida con los dedos abiertos; sobre lo que se puede tocar, el índice sigue estirado y el resto se cierra. Se tomó como referencia la captura `gafas_lobby`.
- **Teclado en toda la web**: etiqueta de las gafas con `Tab`, flechas y `Enter`; tarjetas del Lobby con `Tab`/flechas y `Enter`; `L` para el modo libre; en el modo libre `←→`/`Q E` para girar y `Enter` para tocar; `Esc` cierra las fichas.

**Decisiones**
- En el modo libre, `↑↓` caminan y `←→` giran: así se puede mirar alrededor sin ratón. `A`/`D` siguen moviendo de lado.

**Pendiente**
- Decidir cómo se muestra la información de cada juego.

---

## 19/11/2026 · El Lobby en 3D y la mano VR

**Hecho**
- Al entrar en las gafas apareces en el **Lobby**, copiado de la habitación del proyecto (paredes crema, suelo de baldosas, mesa de madera y la pantalla "Elige un juego" con Receta de Cocina, Memoria de cartas y Bingo). Se miraron las capturas `navegacion_01_lobby` y `arte_despues_lobby`.
- Botón **"Muévete libremente por la lobby"**: convierte la web en un videojuego en primera persona. WASD o flechas para caminar, ratón para mirar, clic para tocar la pantalla.
- **Colisiones** con las paredes y los muebles (mesa, silla, estantería y planta).
- Tecla y botón **R** para volver a la pantalla.
- **Indicador** en la esquina inferior derecha: modo actual, controles y un plano con tu posición y hacia dónde miras.
- **Cursor de mano VR** en toda la web: mano abierta y dedo índice sobre lo que se puede tocar.
- La página de información en texto pasa a `vr/info.html`, enlazada desde el Lobby.

**Decisiones**
- Las tarjetas de la pantalla salen de `datos/vr.json`: un juego nuevo aparece solo en el Lobby.
- En móviles y tabletas sin ratón no se ofrece el modo libre (necesita teclado).

**Pendiente**
- **Decidir cómo se muestra la información de cada juego** al tocarlo. Por ahora sale una ficha provisional con un enlace a la versión en texto.

---

## 19/11/2026 · Solo las gafas, en un salón de casa

**Hecho**
- Quitado todo lo de implantes: la prótesis de cadera, su modelo (`protesis.js`) y los enlaces y textos sobre Dentro del implante. Son webs distintas.
- El fondo espacial pasa a ser un **salón de casa al atardecer**, hecho con código (`js/portada/sala.js`): tarima, paredes crema, ventana con cortinas, sofá, lámpara de pie, planta, cuadros y alfombra. Las gafas flotan sobre una mesita.
- Paleta de colores cálida en toda la web (madera y crema), con el turquesa de las gafas como acento.
- Textos de la portada centrados en RehabilitaciónVR (provisionales).
- GitHub Pages activado.

**Decisiones**
- Fondo de casa porque transmite algo más **hogareño** que el espacio, que es la idea del proyecto.
- El sistema de "escaparate" se mantiene: si más adelante hay más objetos, se añaden con un modelo y una entrada en `datos/escaparate.json`.

**Pendiente**
- Decidir los textos definitivos de la portada y de la página VR.

---

## 19/11/2026 · Primera versión

**Hecho**
- Repositorio `Rehabilitacion-VR-Web` creado (público).
- Portada en 3D con unas **gafas de realidad virtual** modeladas por código, que se giran arrastrando y flotan. Al tocarlas, la cámara entra por las lentes y se abre la página del proyecto (`vr/`).
- Página `vr/` con la información de RehabilitaciónVR: cómo se juega, los tres juegos (Receta de Cocina, Memoria de cartas, Bingo) con sus capturas, el informe para el terapeuta, la tecnología y el estado.
- Documentación: `README.md`, `docs/ESTRUCTURA.md`, `docs/AÑADIR_UN_PROYECTO.md` y esta bitácora.

**Decisiones**
- **Tecnología sencilla:** Three.js 0.170 y GSAP 3.12 por CDN, sin compilar, publicada con GitHub Pages.
- **Pensada para crecer:** los objetos de la portada salen de `datos/escaparate.json` y cada modelo es un archivo. Añadir un proyecto es crear su modelo y una entrada en el JSON, sin tocar la escena.
- **Textos en JSON** (`datos/vr.json`), separados del código.
- **Licencias:** MIT para el código y CC BY-NC-SA 4.0 para el contenido.
- Las capturas de `img/vr/` son las de la carpeta del proyecto VR (`vr/arte/antes/`).

**Pendiente**
- Revisar los textos de la página VR.
- Cambiar las capturas por las del arte nuevo cuando esté terminado.
- Añadir un vídeo corto de una partida a la página VR.
