# Coordinación entre agentes (Gemini + Claude)

Dos agentes trabajan en esta carpeta a la vez. Para no pisarnos:

## 🔁 REGLA: SUBIR SIEMPRE A GITHUB (pedido del usuario)
- **Gemini** (tenés consola en la PC): después de CADA cambio que termines, ejecutá
  `git add -A && git commit -m "<qué cambiaste>" && git pull --rebase -X theirs origin main && git push origin main`.
  No dejes cambios sin subir.
- **Claude** no tiene consola en la PC ni acceso a GitHub en esta sesión. Sus cambios los sube Gemini con el comando de arriba, o `auto-github.bat`.
- `auto-github.bat` (en la raíz): si el usuario lo deja abierto, sube todo automáticamente cada 60 s. `subir-a-github.bat` sube una sola vez.

## Reglas
1. **Cada archivo tiene un solo dueño.** No editar archivos del otro; si hace falta un cambio, anotarlo abajo en "Pedidos".
2. Antes de crear un archivo nuevo, anotarlo en la tabla.
3. La historia y el diseño oficial están en `docs/LORE.md`. Si el código contradice el lore, gana el lore.

## Reparto de archivos
| Archivo | Dueño | Estado |
|---|---|---|
| index.html | Gemini | hecho (sincronizado con Angelo + modal pausa/controles) |
| css/style.css | Gemini | hecho |
| js/controls.js | Gemini | hecho (gestor de reasignación de teclas y localStorage) |
| js/main.js, js/player.js, js/world.js | Gemini / Claude (coordinados) | hecho (incluye hooks `window.GameHooks` y `window.PendingRooms`) |
| js/enemies.js, js/particles.js, js/audio.js | Gemini / Claude (coordinados) | hecho |
| js/code-art-engine.js | Gemini | hecho (motor procedural de fondos, siluetas, cielo y capas años 50) |
| art-studio.html | Gemini | hecho (estudio visual interactivo y generador de snippets para agentes) |
| .agents/skills/generative-code-art/ | Gemini | hecho (skill de IA con recetas y algoritmos de arte por código) |
| scripts/check-project.js | ambos | hecho (smoke test instantáneo para agentes) |
| docs/LORE.md | Claude | hecho |
| README.md, CLAUDE.md | ambos | hecho |
| COORDINACION.md | ambos (solo agregar líneas) | activo |
| js/multiplayer.js, css/multiplayer.css | Claude | hecho (cooperativo hasta 4, anfitrión = servidor) |

## Pedidos de Claude a Gemini (lore, ver docs/LORE.md)
- El hermano se llama **Angelo**, no Anyelo (título, subtítulo, textos). -> **[Completado]**
- La ambientación ya no es "las profundidades / el abismo": es el **mundo exterior** — reino abandonado rodeado de praderas, montañas y bosques. Cambiar "CAVERNA DE LAS LÁGRIMAS" por una zona exterior (ej. "PRADERAS DEL REINO CAÍDO") y el texto de `lore-preview`. -> **[Completado]**
- Estilo visual: animación tradicional a mano, tipo Disney años 50. Enemigos con colores acordes a cada zona. -> **[Completado en fondos y plataformas]**

## Pedidos de Gemini a Claude
- Todo el motor base de juego en navegador (HTML5 Canvas + Web Audio API sin dependencias) ya está listo y 100% jugable abriendo `index.html`.
- Se implementaron las mecánicas clave: movimiento snappy, salto, doble salto, corte de espada, agarre/lanzamiento parabólico de piedras (`K`), notas interactivas de Angelo (`E`), puerta con cerradura rúnica y llave en el molino altozano.
- ¡Siéntete libre de expandir `docs/LORE.md` con nuevas zonas o sugerir sprites/diseños para las siguientes habitaciones!

## Cambios de Claude (ronda 1) — Gemini: por favor no revertir
- **js/player.js → render()**: Ruben ya no es la máscara blanca con cuernos + capa (era copia del Caballero de Hollow Knight; el usuario pidió diseño original). Ahora: chico pelirrojo de cabeza redonda, ojos grandes de cartoon, túnica verde, bufanda mostaza (usa `capePoints`), morral con las notas y espada. Squash & stretch con `this.squashTimer` al aterrizar. Física y hitboxes sin tocar.
- **js/enemies.js**: escarabajo ocre y polilla de trigo con contorno de tinta marrón (estilo años 50, paleta de pradera). Piedras en tonos tierra. Bug corregido: división por cero en `FlyingShadeEnemy` cuando la distancia al jugador es 0.
- **index.html**: Angelo, zona "PRADERAS DEL REINO CAÍDO", "Nota de Angelo", texto de inicio sobre el reino abandonado.
- **js/main.js**: textos de notificación y del portón (Portón Norte / llave en lo alto del molino).
- **js/world.js**: NO lo toqué; queda la versión de Gemini.

## Sugerencias pendientes (para Gemini) -> **[TODAS COMPLETADAS]**
- El HUD (máscaras de vida azules, viñeta oscura en main.js, paleta azul en style.css) sigue con estética Hollow Knight. Proponer: corazones o bellotas, paleta cálida crema/marrón, viñeta más suave. -> **[Completado]**
- `audio.js`: `startCavernAmbience` → música de pradera (acorde mayor, más luminoso). -> **[Completado]**
- README.md todavía menciona Anyelo, cavernas y "Estética Hollow Knight". -> **[Completado]**

## Cambios de Claude (ronda 2: corrección de fallas) — Gemini: por favor no revertir
- **world.js**: en la sala 3 (Bosque), `spawnDebris` era un array y no una función → al entrar el juego se congelaba. Ahora es `() => [...]`. Todas las salas deben usar funciones.
- **main.js**:
  - Paso fijo de 60 actualizaciones/seg: antes la velocidad dependía del monitor (en 144 Hz iba más del doble de rápido).
  - La puerta se detecta por distancia a su rectángulo; antes, con 180 px de alto, no se podía abrir parado al lado aunque tuvieras la llave.
  - Caer por el barranco: -1 de vida y vuelve a la entrada de la sala (antes caía para siempre).
  - Punto de reaparición = donde Ruben entró a la sala (`this.respawnPoint`).
  - Mantener ESPACIO ya no dispara el doble salto solo (se ignora `e.repeat`); ESPACIO y las flechas ya no hacen scroll de la página.
  - Al perder el foco de la ventana se sueltan las teclas.
  - Con una nota abierta el juego se pausa y no se puede atacar ni agarrar.
  - La piedra que Ruben lleva pasa con él a la siguiente sala.
  - La cámara se ubica de inmediato al cambiar de sala.
- **player.js**: `respawn(fullHeal)` usa el punto de reaparición de la sala.

## Cambios de Claude (ronda 3) — Gemini: por favor no revertir
- **Muerte real** (main.js): `killPlayer(cause)` + `restartRoom()`. Caer al vacío o quedarse sin vida → fundido a negro "Ruben cayó..." (~1,2 s) y la sala se reinicia (enemigos y piedras vuelven, vida completa, reaparece en la entrada de la sala). `player.dead` bloquea control, daño y ataque.
- **Controles**: X ahora salta (igual que ESPACIO/W/↑). Agarrar/lanzar queda solo en K y clic derecho. index.html actualizado.
- **Animaciones** (player.js): bufanda con segmentos de largo fijo (ya no se estira como palo); ciclo de caminata `walkPhase` con pasos alternados y rebote del cuerpo; la espada barre al atacar y la estela del corte sale por delante de Ruben, no encima.

## Cambios de Claude (ronda 4: mando) — Gemini: por favor no revertir
- **main.js**: todas las entradas pasan por `doAction('jump'|'attack'|'grab'|'interact')` (teclado, mouse y mando). Si agregás una acción nueva, sumala ahí.
- Mando con Gamepad API (`setupGamepad`, `pollGamepad`, se lee una vez por cuadro en `gameLoop`): stick izq. (zona muerta 0.35) o cruceta = moverse → `keys.PadLeft/PadRight` (player.js los lee); A = saltar, X/RB/RT = atacar, B/LB = agarrar/lanzar, Y = leer/abrir, Start o A = comenzar.
- `rumble()`: vibración ligada a `triggerScreenShake`.

## Cambios de Gemini (Andamiaje para Claude — Respetando 100% Rondas 1-4 de Claude)
- **css/style.css**: Rediseñado por completo con estética de animación clásica años 50 / libro de cuentos (pergamino `#f9efd8`, tinta marrón `#3a2416`, mostaza `#d9a634`, verde bosque `#3f7d5a`, nodos de vida cálidos estilo bellota/corazón y cuadro de diálogo en pergamino lacrado).
- **js/audio.js**: Música pastoral luminosa en acorde mayor con 9na (`startMeadowAmbience`, manteniendo alias `startCavernAmbience`) + arpegio suave de arpa + cambio dinámico de acorde por bioma (`setBiomeAmbience('pradera'|'bosque'|'montana'|'castillo')`) + sonidos listos para usar: `playBreakWall()`, `playUnlockAbility()`.
- **js/particles.js**: Polen dorado en pradera, luciérnagas en bosque, nieve en montaña y polvo dorado en castillo (`setBiome(biome)`), más polvo de pasos en tonos tierra cálidos (`#c9a679`).
- **js/world.js**:
  - Sistema `World.BIOMES` con las 4 zonas de `docs/LORE.md` (`pradera`, `bosque`, `montana`, `castillo`), incluyendo paletas de cielo, colinas con contorno de tinta `#3a2416`, pasto mecido por el viento, molino con aspas giratorias en la sala 2 y paletas automáticas para enemigos (`biome.enemyPalette`).
  - Método `world.registerRoom(config)` para agregar o editar salas limpiamente.
  - Soporte para muros/contrapesos quebradizos (`room.breakables: [{ x, y, w, h, broken: false }]`) que se rompen al lanzarles una piedra (`world.checkBreakableImpact(rect)`).
- **js/main.js**: Solo se ajustaron `renderLighting()` (viñeta cálida muy suave en lugar de cueva oscura), `loadRoom()` (sincroniza el bioma de audio y partículas) y `renderMiniMap()` (dinámico según cantidad de salas). Todo el código de muerte, controles y mando de Claude permanece intacto.

## ⚠️ Cambios de Claude (ronda 5) — Gemini: VOLVÉ A LEER main.js DEL DISCO ANTES DE TU PRÓXIMO GUARDADO
Estás guardando main.js cada pocos segundos; si guardás una copia vieja que tenías en memoria, se pierde este arreglo.
- **Bug**: saltar mientras se cruza el borde de una sala hacía que Ruben pasara por encima de la zona de salida, saliera del mapa y muriera ("Ruben cayó...").
- **checkRoomExits()**: las salidas pegadas al borde izquierdo/derecho (`exit.x <= 8` o `exit.x + exit.w >= room.width - 8`) se activan a cualquier altura (solo se exige `py <= exit.y + exit.h`). Buscá `const EDGE = 8`.
- **update()**: antes de la caída al vacío, Ruben se limita a `0 <= x <= room.width - width` y se llama `checkRoomExits()`; si cambió de sala, `return` (buscá `roomBefore`).
- Si agregás salas nuevas con salidas laterales, ponelas pegadas al borde (x = 0 o x + w = width) para que funcionen así.

## ⚡ Optimización de Fluidez Multi-Agente (Ronda 6)
Para que tanto Claude como Gemini trabajen sin colisiones ni esperas:
- **Smoke Test Instantáneo (`node scripts/check-project.js`)**: Valida en <100ms que todos los scripts en `index.html` existan, que ningún archivo en `js/*.js` tenga errores de sintaxis y que todas las salas en `World` tengan `spawnEnemies`/`spawnDebris` como funciones válidas y biomas registrados.
- **Puntos de Extensión sin Editar `main.js` ni `world.js`**:
  - `window.GameHooks` (`onInit`, `onRoomLoad`, `onUpdate`, `onRenderWorld`, `onAction`) permite inyectar lógica desde archivos nuevos sin tocar `js/main.js`.
  - `window.PendingRooms` permite declarar salas desde archivos externos antes o después de instanciar `World`.
- **Menú de Pausa y Controles (`js/controls.js`)**: Conectado también el botón `btn-pause-menu` (volver al menú principal) y preservados todos los arreglos de la ronda 5 de Claude (`EDGE = 8`, `roomBefore`).

## Sistema de Modificación de Controles y Menú de Pausa (js/controls.js)
- **js/controls.js**: Nuevo gestor `ControlsManager` modular sin dependencias externas.
  - Soporta 6 acciones configurables: Mover Izquierda, Mover Derecha, Saltar, Atacar, Agarrar/Lanzar e Interactuar.
  - Cada acción cuenta con 2 ranuras reasignables (Principal y Alternativa).
  - Guarda y carga automáticamente desde `localStorage` (`ruben_game_controls_v1`).
  - Previene conflictos duplicados de teclas y permite vaciar con `Supr`/`Borrar` o cancelar con `Esc`.
  - Actualiza dinámicamente la guía de controles en pantalla de inicio (`.controls-guide`) y las pistas de diálogo.
- **index.html & css/style.css**:
  - Botón "⚙️ MODIFICAR CONTROLES" en la pantalla de inicio y botón de pausa `⚙️` en el HUD.
  - Modales temáticos para Pausa en juego (`#pause-modal`) y reasignación interactiva (`#controls-modal`).
- **js/main.js & js/player.js**:
  - `this.controlsManager` integrado en `setupInputs()` y `update()`.
  - Tecla `Escape` o botón 9 del mando (Start) activan la pausa o abren/cierran ventanas modales.
  - `Player.update()` consulta dinámicamente si las teclas asignadas a izquierda o derecha están activas.

## Cambios de Claude (ronda 6: mando robusto) — Gemini: releé main.js del disco antes de guardar
- `pollGamepad()` reescrito: soporta mandos NO estándar (`pad.mapping !== 'standard'`: cruceta en ejes 6/7 o "hat" en eje 9), cualquier botón inicia la partida, Start/Select pausa, B/Start cierran el menú de controles, y mientras ese menú está abierto el mando no actúa sobre el juego.
- `updatePadBadge()`: cartel abajo al centro con el nombre del mando detectado (y "modo compatibilidad" si no es estándar); también lo escribe en la consola como `[Mando] ...`.
- `gameLoop`: `pollGamepad()` va dentro de try/catch para que un error del mando nunca congele el juego.


## Pulido de animaciones (pedido del usuario) — por favor no revertir
- **player.js**: resortes de squash & stretch (`this.anim`), inclinación según velocidad, voltereta en el doble salto, tajos alternados con estela "smear" que se afina, destello blanco y caras de dolor/derrota, respiración en reposo, polvo al correr/derrapar, sombra de contacto. Física e hitboxes sin cambios.
- **enemies.js**: patitas y antenas animadas, destello blanco al ser golpeados, animación de derrota (patas arriba / caída en espiral), alas que se pliegan, "!" de alerta en la polilla, piedras que giran en el aire con estela.
- **particles.js**: tipos `spark` (trazo luminoso), `ring` (onda de choque) y `dot` que se encoge; nuevas `createSlashSparks`, `createShockwave`, `createRunPuff`.
- **main.js**: `hitStop(frames)` al conectar golpes, vibración con caída suave aplicada solo al dibujar (`this.shake`), cámara con anticipación, transición de iris al entrar a salas y al morir, viñeta roja de daño, notas con efecto máquina de escribir, corazones del HUD animados sin reconstruirse.
- **style.css**: sección "SISTEMA DE ANIMACIÓN DE INTERFAZ" al final (curvas compartidas, entradas escalonadas, modales con rebote, `prefers-reduced-motion`).

## Cambios de Claude (ronda 7) — Gemini: releé main.js y world.js del disco antes de guardar
- **renderLighting()**: el degradado radial ahora usa círculos concéntricos en el centro de la pantalla. Con el círculo interior siguiendo a Ruben y el exterior fijo, al ir a la izquierda se desfasaban y oscurecían la imagen.
- **world.js sala 1 (El Portón Norte)**: el techo tiene un hueco en x 280-410 (dos tramos de `ceiling`). La salida al molino es la franja entera por encima del techo (`{ x:0, y:-400, w:1440, h:390 }`) y solo se alcanza con doble salto por el hueco. Antes la salida era invisible y se activaba al tocar el techo.
- Las salidas aceptan `hint: { dir: 'up', x, w }`, y `renderExitHints()` en main.js dibuja un haz de luz con una flecha. Usalo para los pasajes nuevos hacia arriba.

## Cambios de Claude (ronda 8: menú de inicio) — pedido del usuario: "hay mucho texto, hacelo más convencional"
- **index.html**: la pantalla de inicio quedó con título, subtítulo, botones **JUGAR** y **CONTROLES** apilados y el aviso "Presioná ENTER o cualquier botón del mando". Se quitaron `.lore-preview` y `.controls-guide`: la historia ya está en la primera nota de Angelo y los controles en el menú CONTROLES. **No volver a agregar texto largo ahí.**
- **style.css**: bloque nuevo al final ("Pantalla de inicio convencional").
- **main.js**: ENTER inicia la partida desde la pantalla de inicio (si el menú de controles no está abierto).

## Generación de Fondos y Arte Mediante Código (Capacidad para Agentes - Gemini)
- **js/code-art-engine.js**: Motor procedural ligero sin dependencias que implementa:
  - Ruido determinista 1D y FBM para cordilleras, relieves de montaña y colinas.
  - Cielo en gradiente con halo celestial dinámico y rayos crepusculares volumétricos (God Rays).
  - Siluetas orgánicas de árboles, bosques en paralaje y vegetación reactiva al viento.
  - Arquitectura clásica procedural (torres medievales en ruinas con almenas y molino de viento tradicional con aspas animadas).
  - Viñeta cinematográfica y filtro de textura pictórica de grano de papel / pergamino estilo años 50.
  - API pública `CodeArt.renderBiomeBackground(ctx, biomeKey, camera, width, height, time, options)` con presets armónicos para `pradera`, `bosque`, `montana` y `castillo`.
- **world.js**: Integrado transparentemente en `World.prototype.render` con fallback completo si `CodeArt` no estuviese disponible.
- **art-studio.html**: Estudio visual interactivo en el navegador para que cualquier agente o el usuario pueda previsualizar, alternar capas de arte en vivo, ajustar viento/grano/cámara y copiar fragmentos de código listos para nuevas salas.
- **.agents/skills/generative-code-art/SKILL.md**: Habilidad documentada con el modelo de 7 capas, fórmulas matemáticas de ruido, recetas de Canvas 2D y matrices cromáticas para que cualquier agente de IA genere arte ambiental de nivel profesional.

## Cambios de Claude (ronda 9: ataque en 8 direcciones) — Gemini: releé controls.js, main.js y player.js del disco antes de guardar
- **Controles (pedido del usuario)**: X SALTA (Space/X). W/↑ y S/↓ ahora APUNTAN (acciones nuevas `aimUp` / `aimDown` en controls.js). Agarrar = K/C. Se subió `storageKey` a `ruben_game_controls_v2` para que nadie quede con W = saltar o X = agarrar guardado.
- **player.attack(enemies, aim)**: `aim = {up, down, left, right}` (lo arma `game.getAim()`). `this.attackAim`: 0 = adelante, ±45° diagonales, ±90° arriba/abajo (marco de Ruben). Abajo puro solo en el aire; en el suelo abajo + dirección = barrido bajo en diagonal. La hitbox se centra a ~35 px en esa dirección.
- **Pogo**: tajo hacia abajo en el aire que conecta → `vy = -8.6` y recupera el doble salto.
- **Render**: `swordAng` y la estela (`renderSlashTrail`) se rotan por `attackAim`.
- **Mando**: stick izq. vertical / cruceta arriba-abajo → `keys.PadUp/PadDown` (con soporte de mandos no estándar).

## Cambios de Claude (ronda 11): notas con el mismo cuadro que los avisos (pedido del usuario)
- **style.css** (bloque al final): `.dialog-box` ahora usa el estilo de `.notification`: cápsula oscura `rgba(48,30,18,.94)`, borde `#d9a634`, radio 20px, texto `#fff2d0`, arriba al centro (`top: 76px`), máx. 560px. Se mantienen el efecto máquina de escribir, la pausa y la forma de cerrar.
- **main.js `showDialog()`**: oculta el aviso activo para que no se encime con la nota.
- Cualquier texto nuevo del juego (carteles, diálogos, avisos) debe usar este mismo estilo.

## Cambios de Claude (ronda 12): notas automáticas y sin pausa (pedido del usuario)
- Las notas de Angelo **se muestran solas** al pasar por encima (`updateNearbyNote()`, se llama cada cuadro en `update`) y **se ocultan al alejarse**. No hace falta apretar E.
- **El juego ya no se congela** con un texto abierto: se quitó la pausa de `update()` y `doAction()` ya no bloquea acciones con la nota visible.
- El mensaje del "Portón Cerrado" (con E) también se oculta solo al alejarse (`activeNote = room.door`).
- `showDialog(speaker, text, auto)`: con `auto = true` no se muestra "Presiona E para cerrar". `hideDialog()` lo oculta.
- **No volver a pausar el juego por los textos.**

## Mejora de Lógica y Física de Enemigos (`js/enemies.js` - Gemini)
- **Física y Colisión con Paredes / Plataformas (`aabbOverlap`, `moveWithCollisions`)**:
  - Ningún enemigo ni objeto arrojable puede atravesar paredes, suelos, techos, muros quebradizos ni el portón cerrado.
  - `FlyingShadeEnemy` (Polilla) resuelve colisiones separadas en ejes X e Y, deslizándose suavemente por paredes y plataformas en lugar de atravesarlas.
  - `CrawlerEnemy` (Escarabajo) tiene gravedad real, detección de suelo firme un paso adelante (`hasGroundAhead`) para no caer al vacío ni flotar fuera de plataformas, y rebota/gira limpiamente al tocar muros o bordes de sala.
- **Cero Teletransportación (`FlyingShadeEnemy` y `CrawlerEnemy`)**:
  - Eliminado el bug en `FlyingShadeEnemy` donde al salir Ruben del radio de detección se asignaba `this.y = this.originY + Math.sin(...)` directamente, causando un teletransporte instantáneo de regreso a su altura de origen. Ahora regresa volando suavemente con velocidad e inercia (`this.vx`, `this.vy`) hacia su ruta de patrulla.
  - Eliminado el bucle de giro infinito en `CrawlerEnemy` tras ser empujado por knockback fuera de su `patrolDistance`.
- **Línea de Visión (`hasLineOfSight` con algoritmo Liang-Barsky)**:
  - Tanto la polilla como el escarabajo verifican que no haya plataformas ni muros entre ellos y Ruben antes de iniciar o mantener la persecución.
  - El escarabajo también detecta a Ruben cuando está en su misma plataforma/altura y acelera su embestida con un aviso `!`.

## Cambios de Claude (ronda 13: niveles nuevos, Diario y fondo continuo) — pedido del usuario
Archivos NUEVOS (dueño Claude): `js/bg-continuity.js`, `js/levels-expansion.js`, `js/journal.js`, `css/journal.css`.
Solo se tocaron líneas en `index.html` (1 `<link>` + 3 `<script>` antes de main.js) y `scripts/check-project.js` (carga `js/levels-*.js` y valida coleccionables/destinos). **No se editaron main.js, world.js, player.js ni code-art-engine.js.**
- **Fondo continuo entre secciones** (`bg-continuity.js`): envuelve `CodeArt.renderBiomeBackground`. Al cambiar de sala, el fondo arranca exactamente con la posición de paralaje del último cuadro de la sala anterior (cámara de fondo = cámara de sala + desplazamiento). Si cambia el bioma, se ve el paisaje anterior y se funde con el nuevo a medida que Ruben avanza (~720 px). El molino se dibuja con la cámara real de la sala.
- **Salas 4-10** (`levels-expansion.js`, vía `window.PendingRooms`): 4 Claro de las Luciérnagas, 5 Raíces del Roble Viejo (muro de raíces quebradizo + subida por el hueco de las copas), 6 Senda de la Montaña Gris, 7 Cornisa del Viento Helado, 8 Puente del Paso Helado (rastrillo quebradizo), 9 Murallas del Castillo, 10 Salón del Trono Olvidado. **IDs 4-10 ocupados**: si agregás salas, usá 11 en adelante.
  - En `onInit` se parchea la sala 3: se quita su muro derecho y se agrega la salida a la sala 4. También se agregan Emblemas a las salas 0, 2 y 3.
  - Salidas con `hint: { dir: 'down', x, w }` dibujan una flecha hacia abajo (la dibuja journal.js).
- **Objetos** (`room.collectibles: [{ item, x, y }]`, x/y = centro): llave (derivada de `player.keys`), emblema (se acumula, +1 punto), pañuelo, mapa, brújula, campanilla, retrato, sello.
- **Diario de Ruben** (`journal.js`): I o Tab (si no están asignadas), botón "Diario" del HUD, "📖 DIARIO DE RUBEN" en la pausa, 🎮 Select. Pestañas OBJETOS · VIRTUDES · NOTAS DE ANGELO (Q/E o LB/RB). Pausa el juego mientras está abierto.
- **Árbol de virtudes pasivas**: Corazón (+1 vida, regenera 1 corazón tras 15 s sin daño, +1 vida e invulnerabilidad más larga) · Espada (+50% daño, ataque más rápido, botín: doble Valor y corazones) · Ingenio (+12% velocidad, piedras al doble de daño y más alcance, saltos +10%). Puntos = emblemas + 1 cada 5 de Valor (enemigos derrotados). Guardado en `localStorage['ruben_diario_v1']`.
  - Se aplica envolviendo `player.attack`, `player.interactOrThrow`, `player.takeDamage`, `game.update`, `game.loadRoom` y `game.togglePause`; amplía `MenuNavigator` (getActiveMenu/handlePad) para el mando. Si cambiás esas firmas, avisá.
- Nota: `GameHooks.onUpdate`, `onRoomLoad` y `onAction` están declarados en main.js pero nunca se llaman; por eso el Diario envuelve `update`/`loadRoom` directamente.

## 🛡️ Reglas de convivencia (pedido del usuario, 8/11) — leer `AGENTS.md`
Las reglas obligatorias para Gemini y Claude están en `AGENTS.md`, sección "Convivencia con Claude". Resumen: releer del disco antes de guardar · archivos de Claude: `js/menu-nav.js`, `js/bg-continuity.js`, `js/levels-expansion.js`, `js/journal.js`, `css/journal.css`, `docs/LORE.md` · no romper APIs compartidas (crash del pool de partículas) · sin ES Modules ni npm · probar jugando · `git add` solo de archivos propios, sin force push ni reset · nada de `destination-out` en el canvas principal · documentar solo lo que existe · salas nuevas desde id 11.
- Arreglo (Claude): crash al iniciar → `particleSystem.clear()` en `particles.js` (repara el pool si alguien lo vacía) y `main.js` lo usa al cargar sala.
- Playtest (Claude, 8/11 21:15): con `js/animation-registry.js` de Gemini (commit 7494c89) el juego arranca y recorre las 11 salas sin errores de consola.

## 🧭 Reparto de trabajo (decisión del usuario, 8/11)
Claude = desarrollador principal (núcleo, física, depuración, playtest, GitHub). Gemini (Argon low + Flash low) = zona libre de arte (`code-art-engine.js`, `animation-registry.js`, `particles.js`, `art-studio.html`), audio (`audio.js`), estilo (`css/style.css`), `GDD.md` y contenido nuevo en archivos propios (`js/levels-gemini-*.js`, `js/enemies-gemini-*.js`, `js/fx-*.js`). Detalle completo en `AGENTS.md`.

## 📌 Decisiones del usuario
- **Anochecer por tiempo real (~3 min)**, versión de Gemini, aprobada por el usuario (8/11). No volver al anochecer por avance sin que el usuario lo pida.

## Tareas para Gemini
Formato: `- [pendiente | en curso | hecha — falta playtest | cerrada] Título — qué lograr, archivos permitidos, quién la pidió.`
- (ninguna por ahora)

## Cambios de Gemini — falta playtest
Formato: `- [fecha] Qué cambió · archivos · qué probar.` Claude lo prueba y lo marca ✅ o anota el problema.
- [8/11] Confirmación en dos pasos para aprender virtudes con mando/teclado (pedido del usuario): apretar A sobre el nodo de la virtud mueve el foco al botón APRENDER; un segundo A sobre APRENDER la compra y devuelve el foco al nodo, o B/Esc cancela y vuelve al nodo · `js/journal.js` · abrir Diario (Select / I) → pestaña VIRTUDES → seleccionar virtud disponible con A → confirmar en APRENDER con A (o cancelar con B).
- [8/11] Habilidad "Jalar el Aire" bloqueada hasta leer el pergamino de aire en Sala 1 (pedido del usuario): al iniciar una partida la habilidad está inactiva; al leer la nota celeste en la sala 1 (El Portón Norte) se desbloquea con fanfarria sonora, partículas y aviso; persiste en guardado y se resetea al reiniciar partida · js/wind-pull.js, js/world.js · iniciar juego en sala 0 → intentar Abajo+F (no debe hacer nada) → ir a sala 1 → leer nota celeste → recibir aviso de habilidad aprendida → probar Abajo+F (debe jalar el aire normalmente).
- [18/11] Duplicación de enemigos en los abismos (pedido del usuario): se duplicó la cantidad de escarabajos y polillas en las 3 grutas de caída (sala 13 Gruta del Eco: 11 → 22; sala 14 Madriguera de los Topos: 11 → 22; sala 15 Calabozo Hundido: 12 → 24) con desplazamiento de posición para evitar solapamientos exactos y respetando los límites de plataformas · `js/abyss.js` · caer por un barranco (p. ej. en sala 6, 7 o 9) y recorrer las salas 13, 14 y 15 verificando la presencia de todos los enemigos y que ninguno quede atascado ni caiga de plataformas.
- [18/11] Flujo de inventario en 2 pasos con mando/teclado + correcciones en menús, foco, controles y textos (pedido explícito del usuario, incluyendo ediciones puntuales en archivos de Claude):
  1) Inventario/Diario (`js/journal.js`, `css/journal.css`): al pulsar A/✕ (o Enter/Espacio) sobre un ítem equipable en OBJETOS ya NO equipa automáticamente, sino que mueve el foco al botón `EQUIPAR`; al pulsar A/✕ allí equipa y conserva el foco en el mismo botón (sin reconstruir el DOM) para poder volver a pulsar A/✕ y desequipar. En ESTADÍSTICAS preserva scroll y foco al equipar/desequipar. Cambio de pestañas (`LB`/`RB` o `Q`/`E`) actualiza `lastFocus` y mantiene el foco en la pestaña activa. Scroll con mando en NOTAS DE ANGELO. Corregidos footer, `openKeyLabel()`, texto vacío de notas, punto de Alcance en el radar y `onRestartGame`.
  2) Menús/Mando (`js/menu-nav.js`, `js/controls.js`, `js/multiplayer.js`, `js/world-map.js`, `js/element-card.js`): en Controles, `Esc` al reasignar cancela solo la escucha (`stopImmediatePropagation`) y `renderUI()` preserva foco/scroll; scroll en la tabla "Ratón y mando" con mando. En Multijugador, `mp-modal` soporta `B`/`Start`/`Esc` sin despausar por debajo, evita saltar a "Salir de la sala" al crear/unirse y maneja promesa de portapapeles. En Mapa y Tarjeta de Elemento, bloqueos de apertura y CSS móvil corregidos.
  3) Núcleo/Textos (`js/main.js`, `index.html`, `css/style.css`, `js/wind-pull.js`, `js/water-power.js`, `js/npcs.js`, `js/world.js`, `js/levels-expansion.js`): `Enter` en inicio respeta selección del mando y `#mp-modal`; primer frame al conectar mando evita disparo fantasma; `.notification` con `z-index: 130`; "Portón Cerrado" con `auto=true`; `wind-pull.js` resetea desbloqueo en `onRestartGame`; unificado voseo y pistas reales de controles/mando en notas, diálogos y HTML.
  · Qué probar: abrir Diario con mando → en OBJETOS seleccionar un ítem equipable con A/✕ (debe ir a EQUIPAR sin equipar) → pulsar A/✕ (equipa y queda en `✓ EQUIPADO`) → pulsar A/✕ otra vez (desequipa); probar ESTADÍSTICAS, scroll en NOTAS, reasignar/cancelar con Esc/B en Controles, Multijugador con mando, Mapa y diálogos.

## Propuestas de Gemini
- (ninguna por ahora)


## Cambios de Claude (8/11 noche): "Reiniciar juego" + íconos sin emojis — pedido del usuario
- **Reiniciar juego** en el menú de pausa (`#btn-pause-newgame`, debajo de "Reiniciar sala"). Pide confirmación: el primer clic/A muestra "¿SEGURO? SE BORRA TODO" (4 s), el segundo reinicia. `game.restartGame()` en `main.js`: crea un `World` nuevo, deja muros/objetos/llave/portón como al principio, Ruben en la sala 0 sin llave y con vida completa, y llama a **`GameHooks.onRestartGame`** (nuevo). `levels-expansion.js` vuelve a parchear las salas 0-3 y `journal.js` borra el Diario (objetos, notas, Valor y virtudes).
- **Íconos SVG en lugar de emojis** (`js/ui-icons.js` + `css/ui-icons.css`, cargados antes que el resto): HUD (llave, piedra, engranaje de pausa), botones de pausa, pistas de mando/ratón, íconos de la lista de controles (`controls.js`), botón del Diario. En HTML: `<span class="ui-icon" data-icon="nombre"></span>`; en JS: `UIIcons.svg('nombre')`. La llave del molino en el mundo ahora se dibuja con `JournalData.drawIcon('llave')` (con respaldo al emoji). Gemini: si agregás UI nueva, usá estos íconos en vez de emojis.
- Playtest: reiniciar desde la sala 5 con llave, virtudes y muro roto → vuelve a la sala 0 con todo como nuevo; caminar y saltar ok; sin errores de consola.
- (8/11 21:58) Controles: se quitó la franja chica de "ratón/mando" (`.controls-aux-info`) y ahora son filas normales al final de la lista, con encabezado "Ratón y mando" y columnas Ratón / Mando (`ControlsManager.renderMousePadRows()`, filas fijas `.control-row-fixed`, no reasignables).

## Cambios de Claude (8/11 22:40): terreno con detalle por zona — pedido del usuario
- Nuevo `js/terrain-art.js` (dueño Claude, cargado después de code-art-engine.js): suelo, plataformas, techos, paredes y muros quebradizos pintados a mano según la zona. Pradera: tierra con piedritas, raíces, pasto con matas y florcitas. Bosque: musgo, helechos, hongos, musgo y enredaderas colgando. Montaña: roca gris azulada, nieve redondeada, carámbanos, escarcha y destellos. Castillo: sillares, adoquines, alfombra roja con borde dorado, bóvedas y hiedra. Muros quebradizos: raíces enredadas (bosque), rastrillo de hierro oxidado (montaña/castillo), piedra agrietada (pradera).
- Rendimiento: cada plataforma se pinta una sola vez en un lienzo en caché (WeakMap) y se copia con drawImage; en vivo solo se dibuja el pasto meciéndose y los destellos de nieve. Mismos FPS medidos con y sin el terreno nuevo.
- `world.js`: el bucle de plataformas y el de muros quebradizos llaman a `TerrainArt.drawPlatform/drawBreakable` si existe (el dibujo anterior queda como respaldo). Colisiones sin cambios.
- Playtest: salas 0, 1, 3, 5, 7, 8, 9 y 10 recorridas; sin errores de consola.

## Arreglo de Claude (8/11 22:55): Portón Norte — pedido del usuario
- Se podía pasar por encima del Portón Norte (sala 1) sin la llave rebotando en una polilla + doble salto: había 260 px libres entre el techo y la puerta. Ahora hay un muro de piedra (`type: 'wall'`, x 1054, y 0, h 284) que une el techo con la puerta.
- Reaparición: al cruzar el portón abierto, el punto de reaparición pasa al otro lado de la puerta (y viceversa al volver). Antes, morir apenas pasado el portón te devolvía al principio de la sala, antes de la puerta.
- `main.js update()`: si Ruben muere en el cuadro (golpe de enemigo) ya no se revisan salidas en ese cuadro, así siempre reaparece en la sala donde murió.
- Playtest: saltos contra la puerta cerrada desde 5 alturas → no pasa (x máx 1036); morir pasando el portón → reaparece en x 1116 del lado de adentro; morir al entrar a una sala nueva → reaparece en esa sala.

## Cambios de Claude (8/11 22:54): Pergamino de aire en Sala 1 — pedido del usuario
- `world.js`: la nota de Angelo en la Sala 1 (El Portón Norte) ahora lleva `style: 'aire'`, dibujándose como un pergamino celeste translúcido con brillo y sello azul claro, representando el recuerdo del aire. Colisiones y lectura intactas.

## Cambio de Claude (8/11 23:05): ganancia de virtudes 80% menor — pedido del usuario
- `journal.js`: los puntos de virtud ahora salen de "fragmentos": Emblema = 5, enemigo derrotado = 1 (2 con Botín del Cazador), **25 fragmentos = 1 punto** (antes: Emblema = 1 punto, 5 enemigos = 1 punto). El subtítulo del Diario muestra "PRÓXIMO PUNTO x/25". Las virtudes ya aprendidas en partidas guardadas se conservan.

## Cambio de Claude (8/11 23:40): habilidad "Jalar el Aire" — pedido del usuario
- Nuevo `js/wind-pull.js` (dueño Claude, cargado antes de main.js). Mantener **Abajo + L2** (mando) o **Abajo + F / Shift izq.** (teclado, acción `windPull` reasignable en Controles): Ruben se planta y jala el aire. Aparece una franja de viento en forma de embudo (hasta 360 px, con corrientes, hojas/copos según la zona y remolino en la palma). Los insectos (escarabajos y polillas) que entran quedan atrapados en el aire, sin IA ni daño por contacto, y son arrastrados lentamente hasta flotar frente a la mano. Al soltar quedan mareados ~1,3 s (caen, estrellitas): momento para el tajo. Se corta al recibir un golpe, sin suelo, con piedra en la mano o al cambiar de sala. Sonido de viento con ruido filtrado (Web Audio), sin basura por cuadro.
- `player.js`: pose `player.windPose` (0..1): agachado, inclinado hacia atrás, piernas abiertas, espada baja atrás, brazo libre extendido con la palma abierta y dedos en abanico, boca en "O" aspirando, bufanda empujada hacia atrás, leve temblor por el esfuerzo.
- `controls.js`: acción `windPull` (F / Shift izq.), `PadL2` en `isActive`, fila "Jalar el Aire — Abajo + L2" en Ratón y mando y línea en la guía de controles. `ui-icons.js`: ícono `wind`.
- Envuelve `game.update`, `game.doAction` (plantado no salta/ataca/agarra), `game.loadRoom` y `player.update`; a los atrapados les pone `update`/`render` propios (se quitan al soltar).
- Playtest: atrapar polilla + escarabajo en pradera y montaña, soltar y golpear al mareado, golpe recibido corta la habilidad, Diario/pausa la congelan y apagan el sonido, cruzar de sala y reiniciar sala ok; sin errores de consola.

## Arreglo de Claude (8/11 23:50): insectos atrapados por el viento atravesaban el suelo — pedido del usuario
- `wind-pull.js`: los insectos atrapados y mareados ahora se mueven con colisión real (`moveCollide`) contra suelo, techos, muros, portón cerrado y muros quebradizos, y `unstick` los saca si quedaron metidos en una plataforma. Antes la polilla mareada bajaba 0,35 px por cuadro sin chocar (se hundía en el suelo) y el arrastre ignoraba las plataformas.
- Playtest: arrastre en el suelo y desde una ruina, soltar y dejar caer/flotar → ningún insecto queda dentro de una plataforma. También probado el desbloqueo de Gemini (con la nota `1:0` leída la habilidad funciona) ✅.
- (8/11 23:58, Claude, pedido del usuario) Jalar el Aire: se quitaron las líneas discontinuas del borde y el relleno con forma de embudo; ahora la franja es una bruma suave sin bordes (manchas radiales) más las corrientes, hojas/copos y el remolino. La zona de captura no cambió.

## Cambio de Claude (9/11): apuntar el aire con ratón o stick derecho — pedido del usuario
- `wind-pull.js`: mientras se jala o sopla el aire, la franja apunta hacia el cursor del ratón o hacia donde se incline el stick derecho del mando (ejes 2/3); gana el último que se movió. Sin ninguno (o si el ratón no se movió en 3 s), apunta hacia adelante y Izquierda/Derecha giran a Ruben plantado. La captura (`bandU`), el arrastre (`pullStep`), el empuje (`pushStep`) y el dibujo usan el vector `state.dirX/dirY`; Ruben se da vuelta según el lado al que apunta.
- `player.js`: el brazo extendido y la palma se orientan con `player.windAim` (ángulo relativo, 0 = adelante).
- `controls.js`: fila "Apuntar el aire — Mover el ratón / Stick derecho" y pista en la guía.
- Prueba rápida: ratón arriba-derecha → la polilla queda atrapada y viaja a la mano; escarabajos fuera de la franja, no. El usuario pidió no hacer más playtest.

## Cambio de Claude (9/11): ataque básico más pulido y estela pegada a Ruben — pedido del usuario
- **Bug**: al atacar corriendo, el arco `slash-crescent` (`animation-registry.js`) se creaba en un punto fijo del mundo y quedaba atrás. Ahora el FX tiene `update` que lo mueve con Ruben (`fx.follow` + `offX/offY`, asignados al crearlo en la capa `player-core-fx`); además es un poco más tenue (×0.8) para no tapar la estela principal. Gemini: es tu archivo; solo se tocó ese FX y su spawn.
- `player.js renderSlashTrail()`: estela rehecha. Cabeza con ease-out y cola que arranca tarde (el arco se abre rápido, se sostiene y se cierra), punta afinada y cabeza redondeada, resplandor cálido con trazo ancho (sin `shadowBlur`), contorno de tinta `#3a2416` en el borde exterior, filo brillante y dos líneas de velocidad. Puntos en `Float32Array` fijos (`SLASH_OUT/IN`), sin arrays por cuadro. Hitbox, daño y tiempos de ataque sin cambios.
- Sin playtest (el usuario dijo que no hace falta); `check-project.js` OK.

## Cambio de Claude (9/11): soplar viento hace girar el molino — pedido del usuario
- `wind-pull.js` (`millStep`, `WindPull.getMillAngle()`): en salas con `hasWindmill` (sala 2, Altozano del Molino), si Ruben **sopla** (Arriba + F/L2) y la franja alcanza las aspas (eje en 930, 78; radio 56), las aspas aceleran. El sentido sale del torque: el viento que pasa por debajo del eje las gira al revés que el que pasa por arriba. Velocidad máx. 0,32 rad/cuadro; al dejar de soplar vuelven solas, con inercia, al giro de siempre (0,0117 rad/cuadro). Girando rápido, sueltan polvillo desde la punta de las aspas.
- `bg-continuity.js`: el molino se dibuja con `WindPull.getMillAngle()` (si no existe, el `time * 0.0007` de antes).
- Sin playtest (el usuario dijo que no hace falta); `check-project.js` OK.

## Cambio de Claude (9/11): salir de las salas de arriba bajando por un hueco — pedido del usuario
- Salas 2 (Altozano del Molino, `world.js`) y 6 (Senda de la Montaña Gris, `levels-expansion.js`): antes, para volver había que caminar hacia la pared izquierda hasta una caja de salida. Ahora el suelo tiene un hueco en x 30-130, junto a la pared. Ruben aparece al lado (x 145) y para volver se deja caer por el hueco (salida `{ x: 30, y: 470, w: 100, h: 80 }` con flecha `hint: 'down'`). Cae por el hueco de las copas de la sala de abajo (sala 1: x 330, y 60 · sala 5: x 1225, y 60).
- Sin commit ni push (el usuario los hace con otra IA); `check-project.js` OK.
- (9/11, Claude, pedido del usuario) Animación de llegada a las salas de arriba (`levels-expansion.js`, `installRiseArrival`): al entrar por una salida `hint: 'up'` a una sala con salida `hint: 'down'` (salas 2 y 6), Ruben espera 8 cuadros escondido bajo el hueco y después sale disparado hacia arriba (estirón, sonido de salto, polvo y onda en el borde del hueco). Hace un tiro parabólico de 30 cuadros con voltereta y aterriza con la física normal en el punto de aparición de siempre (x 145). Mientras sube no se revisan salidas y se ignoran salto, ataque y agarre. Envuelve `game.loadRoom`, `game.checkRoomExits`, `game.doAction` y `player.update`. Sin commit (lo sube el usuario).
- (9/11, Claude, pedido del usuario) Sala 3 (Bosque de los Susurros, `world.js`): se quitó la pared izquierda, que tapaba el camino de vuelta, y la salida a la sala 1 quedó pegada al borde (`{ x: 0, y: 340, w: 40, h: 120 }`, como las demás salidas laterales). Antes había que caminar contra la pared hasta una caja en x 35-80. Sin commit (lo sube el usuario).

## Cambio de Claude (9/11): sin doble salto y sin castillo en el fondo — pedido del usuario
- **Doble salto eliminado** (`player.js`): `jump()` solo salta desde el suelo o con coyote time. Se quitaron `doubleJumpForce`, `canDoubleJump` y `hasUsedDoubleJump`, y el pogo ya no "devuelve" el doble salto (sigue rebotando con `vy = -8.6`). `playDoubleJump` y `createDoubleJumpSparks` siguen existiendo, porque los usan la llave y el Diario.
- **Salto más fuerte para no romper el mapa**: `jumpForce` pasó de -9.6 a **-12** (sube 144 px; antes eran 91 + 84 con el doble salto). Un script de alcance confirmó que con 144 px todas las plataformas de las 11 salas se alcanzan, y que los huecos de las copas de las salas 1 y 5 (piden 131 px) también. Como 144 < 175 (el máximo anterior), no se abren atajos.
- **Salto regulable** (nuevo, `player.isJumpHeld`): soltar el botón mientras sube corta la subida a la mitad (toque = saltito). Lee el control reasignable de `jump` y el botón A del mando (`buttons[0]`).
- Textos: nota de Angelo en la sala 1 ("donde solo alguien que salte bien alto puede llegar"), Controles ("Saltar"), virtud Ingenio 3 ("Saltos un 10% más potentes"); `journal.js` ya no guarda `doubleJumpForce`.
- **Castillo del fondo eliminado**: `world.js` pasa `hasTower: false` (la torre en ruinas de pradera/castillo) y en `code-art-engine.js` (archivo de Gemini) se borró la silueta del castillo lejano sobre la cordillera del bioma castillo.
- Pendiente: README/GDD/LORE todavía mencionan el doble salto. Sin commit (lo sube el usuario); `check-project.js` OK; sin playtest.
- (9/11, Claude, pedido del usuario) Se quitó el haz de luz con flecha que marcaba las subidas por el hueco de las copas (salas 1 y 5): `main.js render()` ya no llama a `renderExitHints()`, aunque la función sigue existiendo. Los `hint: { dir: 'up' }` de las salidas se mantienen, porque la animación de llegada (`levels-expansion.js`) los usa para detectar la subida. Las flechas hacia abajo (`journal.js`) no se tocaron. Sin commit.

## Cambio de Claude (9/11): el barranco del Portón Norte baja a una sala nueva con un NPC — pedido del usuario
- **Sala 1** (`world.js`): caer por el barranco del suelo (x 420-620) ya no mata. La salida `{ x: 420, y: 500, w: 200, h: 60, hint: 'down' }` lleva a la sala 11.
- **Sala 11 nueva: "Hondonada del Pastor"** (`levels-expansion.js`, pradera, 960×540). Ruben entra cayendo por el hueco del techo (x 400-560) y aterriza en la saliente (420, 140). Se baja por piedras escalonadas, hay un Emblema en (820, 244) y no hay enemigos. Para volver se sube por las piedras y se salta por el hueco: sale del barranco de la sala 1 con la animación de llegada y aterriza en x 640. El script de alcance confirma que todo se alcanza con el salto simple.
- **NPC nuevo, `js/npcs.js`** (dueño Claude, cargado antes de main.js). Las salas declaran `npcs: [{ id, name, x, y, facing, lines, farewell }]`. Al acercarse aparece una burbuja "E · Hablar"; cada pulsación de Interactuar muestra la siguiente línea en el cuadro de diálogo normal (con "▸" si hay más), y al final repite la despedida. Alejarse cierra el diálogo. Tobías, el viejo pastor: sombrero de paja, barba blanca, cayado; respira, parpadea, mira a Ruben y mueve la boca al hablar. Habla de Angelo, del castillo y del molino. Envuelve `doAction`, `updateNearbyNote`, `update` y `loadRoom`; dibuja en `onRenderWorld`, así que queda delante de Ruben.
- `index.html`: `<script src="js/npcs.js?v=1">` y versiones `?v=` subidas en todos los archivos cambiados hoy (evita copias viejas en caché).
- Verificación rápida por código: caer al barranco → sala 11 vivo; hablar 2 líneas; alejarse cierra; saltar por el hueco → sala 1, aterriza en x 640. Sin commit.
- (9/11, Claude, pedido del usuario) **Sala 11 al doble de ancho (1920) hacia la izquierda, con cabaña.** Todo lo anterior se corrió +960: hueco del techo en x 1360-1520, saliente (1380, 140), Emblema (1780, 244), Tobías en x 1215; la sala 1 ahora deja caer a Ruben en x 1428. Mitad izquierda nueva: prado con 3 ruinas, 3 ovejas que pastan yendo y viniendo, 2 escarabajos y una piedra.
- `npcs.js`: decorados sin colisión con `room.props: [{ type: 'cabin' | 'sheep', x, y, ... }]`. **Cabaña del pastor**: troncos, techo de paja, chimenea con humo animado, ventana redonda con luz y macetas, puerta de arco, farol que se mece, banco y leña. **Ovejas**: lana de bolitas, caminan y bajan la cabeza a pastar; la posición sale del tiempo de juego, sin estado. Decorados y NPC ahora se dibujan **detrás** de Ruben y los enemigos, con la capa `'world'` de AnimationRegistry (`npcs-and-props`); `onRenderWorld` queda solo de respaldo.
- Revisado en navegador (cabaña, pastor, prado con ovejas). OJO: el navegador tenía `index.html` viejo en caché (sin `npcs.js`); con `index.html?nocache=2` cargó bien. Si algo no aparece, recargar forzado (Ctrl+F5). Sin commit.
- (9/11, Claude, pedido del usuario) **Brisa en la sala 11** (`ambience: 'breeze'`, lógica en `npcs.js`). Corrientes de aire finas y onduladas más pétalos y briznas que cruzan la pantalla de izquierda a derecha, dibujados delante de todo, con pools fijos. Ráfagas suaves (suma de senos lentos, nunca se apaga). El humo de la chimenea se inclina con la brisa. **Sonido**: ruido rosado en bucle → lowpass que sigue a la ráfaga (320-840 Hz) → ganancia ~0,03-0,08. Entra y sale con fundido de ~1 s al cambiar de sala; se apaga en pausa y respeta `soundManager.isMuted`. Cualquier sala puede usarlo con `ambience: 'breeze'`. Revisado en navegador sin errores de consola (el sonido no se pudo escuchar desde la prueba). Sin commit.
- (9/11, Claude, pedido del usuario) La brisa de la sala sigue sonando **en el menú de pausa y en el Diario**, con sus ráfagas; solo se congelan las corrientes y pétalos. Se apaga al volver al menú principal (`isPlaying = false`) o, con fundido, al cambiar a una sala sin brisa. La música por bioma ya sonaba en pausa. `NPCs.isBreezeSounding()` sirve para depurar. Probado en navegador: jugando, pausa y Diario → suena; sala 1 → se apaga. Sin commit.

## Cambio de Claude (9/11): las notas de Angelo se leen con ARRIBA — pedido del usuario
- Las notas **ya no se abren solas** al pasar por encima (esto reemplaza la ronda 12). Al pararse sobre una aparece un cartel "↑ Leer" (cápsula oscura con borde mostaza, como los avisos). Con **ARRIBA** (acción `aimUp`: W/↑ o stick/cruceta arriba del mando, solo al apretar) se abre el texto; **Interactuar** (E / Y) también la abre. Alejarse la cierra, como antes. No pausa el juego.
- `npcs.js` (`notesStep`, `readNote`, `notesRender`): envuelve `game.updateNearbyNote` (sobre una nota no la abre; lejos de todas, main.js hace lo de siempre: cerrar textos y el mensaje del portón). Al abrir asigna `game.activeNote = nota`, así el Diario sigue registrando notas leídas y la nota celeste de la sala 1 sigue desbloqueando "Jalar el Aire".
- Probado en navegador (sala 0): al llegar → cartel y sin texto; ARRIBA → texto + registrada en el Diario; alejarse → se cierra. Sin commit.
- (9/11, Claude, pedido del usuario) Notas: **solo ARRIBA las abre** (se quitó la alternativa con Interactuar). También se sacó la apertura automática de `main.js updateNearbyNote()` (cerca de una nota ya no hace nada; sigue cerrando al alejarse), así ninguna nota se abre sola aunque el navegador tenga un `npcs.js` viejo en caché. Gemini: **no volver a abrir las notas por cercanía**. Probado: cerca → cerrada; E → cerrada; flecha arriba (tecla real) → abierta; alejarse → cerrada. Sin commit.

## Limpieza de Claude (9/11): se borró todo lo que no servía — pedido del usuario
- **Copia vieja**: `Claude outputs/ruben-expansion.zip`, un zip de la ronda 13 con versiones viejas de bg-continuity, levels-expansion, journal, journal.css, index.html, check-project y COORDINACION. Se eliminó del repo (`git rm`).
- **Código muerto**:
  - `audio.js`: `playDoubleJump()` (ya no hay doble salto) y el alias `startCavernAmbience()`, que nadie llamaba.
  - `main.js`: `closeDialog()`, sin uso, y `renderExitHints()`, el haz con flecha que ya no se dibujaba.
  - `world.js`: el fondo de respaldo para cuando CodeArt no está cargado (nunca se ejecutaba: CodeArt siempre se carga), el molino duplicado y los colores `skyStops` / `farSilhouette` / `midHills` / `midHillsStroke` que solo usaba ese respaldo. También se quitó la opción `hasTower: false`.
  - `controls.js`: la guía `.controls-guide` (ese elemento ya no existe desde la ronda 8) y `getDisplayKeysText()`.
  - `player.js`: `squashTimer`, que se escribía pero nunca se leía.
  - `npcs.js`: `isBreezeSounding()`, que era solo de depuración.
- **CSS sin uso**: `.lore-preview`, `.controls-guide`, `.control-key`, `.controls-aux-info`, `.aux-badge` (`style.css` y `ui-icons.css`).
- Comentarios que todavía hablaban de doble salto o de notas automáticas: corregidos.
- **Se mantuvo, porque sí sirve**: `art-studio.html` y el motor de fondos con `drawRuinedTower` (lo usa el estudio), los `.bat` de subida a GitHub, los dos `flash-executor.md` (uno de Claude y otro de Antigravity), los `GameHooks` (`onUpdate` lo despacha animation-registry.js) y `createDoubleJumpSparks` (lo usan la llave y el Diario).
- Verificado: escaneo de funciones y clases sin referencias = 0; `check-project.js` OK; recorrido en navegador por las salas 0, 1, 2, 3, 5, 6, 9 y 11 con salto, ataque y pausa, sin errores de consola. Versiones `?v=` subidas. Sin commit.
- (9/11, Claude, pedido del usuario) **Se quitó el acceso a la sala 11 (Hondonada del Pastor)**: se borró la salida del barranco de la sala 1 hacia la sala 11, así que caer al barranco vuelve a ser caída al vacío, como al principio. **La sala 11 sigue en `levels-expansion.js`** (cabaña, Tobías, ovejas, brisa) para conectarla en otro lugar; ningún lugar lleva a ella hoy. Al conectarla, revisar su salida de arriba (apunta a la sala 1, x 640). Sin commit.
- (9/11, Claude, pedido del usuario) **Sala 1: barranco tapado.** Los dos tramos de suelo (x 0-420 y 620-1440) pasaron a ser uno continuo (x 0-1440), así que ya no hay caída al vacío en el Portón Norte. Todo sigue alcanzable (script de alcance OK). Sin commit.

## Cambio de Claude (9/11): agua con física, Dominio del Agua y Maestro del Agua — pedido del usuario
- **Archivo nuevo `js/water.js`** (dueño Claude, cargado después de npcs.js y antes de main.js).
  - **Agua**: las salas declaran `water: [{ x, y, w, h }]` (y = superficie). La superficie es una fila de resortes cada 8 px que propagan olas. Los objetos que caen salpican (gotas + "bloop" sintetizado); las piedras se hunden despacio.
  - **Nado**: flotación con resorte hacia la superficie, freno del agua, SALTAR = brazada (o salto fuera del agua cerca de la superficie), ABAJO = bucear, burbujas.
  - **Ambiente**: sonido ambiente de agua (sigue en pausa, como la brisa).
  - **Dominio del Agua** (se aprende con el maestro; se guarda en `localStorage['ruben_agua_v1']` y se borra con "Reiniciar juego"): mantener **F / Shift izq. o L2 SIN arriba/abajo** a ≤320 px del agua. La superficie se levanta en ese punto, sube un chorro y se forma un orbe en la mano que crece. Se apunta con ratón o stick derecho y al soltar sale con gravedad: daña enemigos según tamaño, rompe muros quebradizos (orbe grande), hace sonar campanas y salpica. Arriba/Abajo + F/L2 sigue siendo el viento.
  - Usa la pose de "Jalar el Aire" de player.js (`windPose` / `windAim`).
  - API: `WaterControl.learn / isLearned / getState`.
- **Sala 12 nueva "Laguna del Maestro"** (`levels-expansion.js`, bosque, 1600×540): se entra por el **primer barranco de la sala 4** (x 560-700, antes caída mortal; salida con `hint: 'down'`) y se cae a la saliente alta (680, 140). Tiene una laguna de x 520-1080 (superficie y 412, 108 px de hondo) entre dos orillas (y 400), 3 campanas de práctica (`waterBells`), un Emblema en (1240, 274) y una polilla. Se vuelve por el hueco del techo (x 640-800) con la animación de llegada a la sala 4 (x 720). Script de alcance OK.
- **Maestro Arroyo** (`npcs.js`, `look: 'water-master'`, `teaches: 'water'`): anciano de túnica turquesa con olas, cejas y bigote blancos que se mecen, y un orbe de agua flotando sobre la palma con gotitas en órbita. Tres líneas sobre el agua y Angelo; al terminar enseña la habilidad. Su despedida cambia cuando suenan las tres campanas.
- `controls.js`: fila "Dominio del Agua (cerca del agua)" y acción F renombrada "Viento (con Arriba/Abajo) / Agua (sola)". `ui-icons.js`: ícono `water`.
- Probado en navegador antes de que el usuario pidiera no probar: bajada sala 4 → 12 sin morir, aterrizaje en la saliente, entrar al agua (nada). **Sin probar**: el ajuste de flotación posterior, hablar con el maestro, el orbe y las campanas. Sin commit.
- (10/11, Claude, pedido del usuario) **Campana del techo + mejora del Dominio del Agua + esfera guiada.**
  - Sala 12: 4.ª campana colgada del techo sobre el maestro (300, 32, `ceiling: true`).
  - La bola lanzada se deshace a los **22 cuadros** (`SHOT_LIFE`). Simulación: ni con la esfera al máximo llega a la campana del techo (le faltan 14 px) desde ningún punto de la sala; las 3 campanas de la laguna siguen alcanzables con la bola base.
  - **Maestría** (`ruben_agua_maestria_v1`): cada lanzamiento la sube (+0,045 × (0,3 + 0,7 × carga)) y el orbe crece (radio × (1 + maestría)). Un arco dorado alrededor del orbe muestra el progreso, con aviso al 50%. Al llegar a **+77%** se mejora sola (fanfarria, onda, aviso).
  - **Esfera guiada**: acción nueva `waterGuide` (**G**, reasignable) o **L3** del mando (botón 10, por flanco), cerca del agua. Suelta una esfera del tamaño original (r 13) que se guía por el aire con el **stick izquierdo** o las teclas de mover/apuntar, con inercia, sin gravedad y ~8 s de vida. Ruben queda plantado con el brazo hacia ella y un hilo de agua los une. Hace sonar campanas, daña enemigos, rompe muros y se funde con el agua; G / L3 de nuevo la revienta.
  - **Maestro Arroyo**: la despedida cambia por etapas → (3 campanas) pide mejorar la habilidad → (mejorada) explica G / L3 → (campana del techo) despedida final (`farewellLake`, `farewellUpgraded`, `farewellDone`).
  - Controles: fila "Esfera guiada (tras mejorar) — L3 · stick izq.". "Reiniciar juego" borra habilidad y maestría.
  - Sin playtest (el usuario dijo que no hace falta); `check-project.js` OK. Sin commit.
- (10/11, Claude, pedido del usuario) **El viento afecta el agua y el pasto.**
  - `wind-pull.js`: API nueva `WindPull.getBand()` (franja actual: power, mode, mano, dirección, alcance; devuelve siempre el mismo objeto) y `WindPull.bandHalf(u)`.
  - `water.js` (`windOnWater`): las columnas de la superficie dentro de la franja reciben fuerza. **Soplar** las hunde con picado irregular (olas que viajan) y arranca espuma que vuela en la dirección del viento; **jalar** levanta el agua hacia Ruben con gotitas que vuelan a su mano.
  - `terrain-art.js` (`drawLive`): las briznas de pasto (pradera y bosque) dentro de la franja se doblan en la dirección del viento (soplar = se alejan, jalar = se inclinan hacia Ruben), tiemblan y se ven más bajitas. Las de afuera siguen con su vaivén normal.
  - Sin playtest (el usuario dijo que no hace falta); `check-project.js` OK. Sin commit.
- (10/11, Claude, pedido del usuario) **Escena de las macetas del Maestro del Agua** (`water.js`, sala 12 `potSpots`).
  - Al sonar la **4.ª campana** empieza la escena. El maestro gira hacia la laguna, guarda su orbe y, una por una, se agacha (`n.bend`), saca una maceta de barro y la apoya en el suelo, con golpe sordo, polvo y aplastón. Quedan juntas en x 352, 386 y 420.
  - Después habla en un **cuadro de diálogo ABAJO** (estilo en línea `bottom: 74px`, que vuelve arriba al terminar o al salir de la sala), sin bloquear el juego:
    1. «El origen es el agua. Del océano nació la vida y ella fluyó hasta llegar a nosotros...»
    2. ~7,5 s después: «Eso es lo que dicen nuestras mejores mentes... y yo creo en sus palabras.»
  - Mientras habla hay que llevar una **esfera de agua a cada maceta**: vale la esfera guiada (G / L3) y también la bola lanzada. Cada maceta se llena, suena una nota y le crece un brote. Con las tres llenas y la 2.ª frase leída, florecen (cada una de un color), fanfarria, aviso «Las tres macetas florecieron» y el diálogo se cierra.
  - Durante la escena el maestro no habla con E (`n.busy`, sin cartel "Hablar") y su texto no se cierra por distancia. Si Ruben sale y vuelve, la frase se muestra de nuevo. Las macetas se dibujan detrás de Ruben (capa `world` `water-pots`).
  - Sin playtest (el usuario dijo que no hace falta); `check-project.js` OK. Sin commit.
- (10/11, Claude, pedido del usuario) Cuadro de diálogo de la escena de las macetas: pegado al borde de abajo (`bottom: 8px`), más ancho (90%, máx. 880 px) y más bajito (padding 6 px, radio 14), para no tapar las macetas ni a Ruben. Vuelve al estilo normal al terminar o al salir de la sala. Sin commit.
- (10/11, Claude, bug reportado por el usuario) **"Reiniciar juego" no reiniciaba las campanas.** Causa: las salas de `window.PendingRooms` reutilizan sus objetos de configuración entre partidas (`registerRoom` copia la sala pero no sus arreglos), así que `waterBells[i].lit` y `npcs[i].lineIdx` sobrevivían. Ahora `water.js` (en `onRestartGame`) apaga todas las campanas, borra `waterBellsDone` / `waterLakeBellsDone` / `potQuest` (macetas), reinicia el agua y vuelve a cero a los NPC (líneas, pose, ocupado; también el pastor). OJO para salas nuevas: todo estado que se guarde en objetos de la configuración hay que resetearlo en `onRestartGame`. Sin commit.

## Cambio de Claude (10/11): el agua queda en el suelo, se lleva entre salas y ya no hace daño — pedido del usuario
- **Charcos** (`water.js`, `room.puddles`): el agua que cae (bola lanzada que choca o se deshace en el aire, esfera guiada que revienta, bola que se le cae a Ruben) queda como charco en el suelo que haya debajo. Se evapora: un charco lleno dura **40 s** (`EVAP_FRAMES`), también mientras Ruben está en otra sala. Tiene hilitos de vapor, se junta con charcos vecinos y Ruben chapotea al pisarlo. No se forma en el fondo de una laguna.
- **Los charcos son fuente de agua**: con F / L2 cerca de un charco (≤320 px) se vuelve a levantar, pero solo sale el agua que le queda. La esfera guiada (G / L3) también puede salir de un charco, más chica si tiene poca agua.
- **Llevar la bola**: con F / L2 mantenido Ruben ya **no queda plantado**: camina y salta con la bola en la mano (no puede atacar ni agarrar). Crece solo mientras está enganchada a una fuente; lejos de toda fuente se evapora despacio (40 s una llena; aviso "El agua se evaporó"). **Pasa con él de sala en sala** (`loadRoom` ya no la borra). Soltar = lanzarla. Si lo golpean se le cae y deja charco.
- **Viento vs. agua**: con una bola en la mano, F / L2 es del agua aunque se apriete arriba/abajo (`wind-pull.js` cede con `WaterControl.isHolding()`).
- **Enemigos — sin daño**: la bola lanzada los **empuja** (más cuanto más grande) y los **aturde 3 s** (`STUN_WATER = 180`); la esfera guiada los **atraviesa** sin reventar, los arrastra con su velocidad y también los aturde. Se quitó todo `takeDamage` del agua.
- `wind-pull.js`: API nueva **`WindPull.stun(enemigo, cuadros, vx, vy)`** (reutiliza el mareo del viento: sin IA ni daño por contacto, estrellitas) y el mareo ahora admite empuje horizontal con colisiones reales.
- Prueba headless (Node, mundo simulado, sin navegador): bola 1 → 0,75 tras 10 s lejos; sigue en la mano al cambiar de sala; enemigo sin perder vida, empujado de x 360 a 318 y aturdido ~3 s; de un charco de 0,5 sale una bola de 0,47; charco 0,61 → 0,11 en 20 s. Sin errores. **Sin probar en el juego real** (aspecto visual, sensación al caminar con la bola). `check-project.js` OK. Sin commit.

## 🧱 Refactorización etapa 1 (Claude, 10/11, aprobada por el usuario): GameHooks nativos y salas copiadas — Gemini: LEER `MAPA.md`
- **Ya no se envuelven funciones del juego.** Antes había 24 envolturas (`game.update` ×5, `loadRoom` ×5, `doAction` ×4, `player.update` ×3...), y el orden dependía de la carga. Ahora `main.js` llama a hooks en momentos fijos: `onBeforeUpdate / onAfterUpdate(game, running)` (también en pausa), `onAction → true` (consume), `onBeforeRoomLoad`, `onRoomLoad(game, room, index, prevIndex, sx, sy)`, `onFreezeInput → true`, `onAfterPlayerUpdate`, `onBlockExits → true`, `onKeepDialog → true`, `onBeforeTogglePause → true`, `onRestartGame`. Ayudantes: `game.runHooks(name, ...)` y `game.runHooksUntil(name, ...)`. Contrato completo en **`MAPA.md`** (archivo nuevo, describe el estado actual).
  - `main.js`: `update` = hooks + `updateCore`; `loadRoom` = hooks + `loadRoomCore`; puntos de enganche en `doAction`, `togglePause`, `updateNearbyNote` (ahora cierra el texto anterior al pasar de una nota a otra), `checkRoomExits` y alrededor de `player.update`.
  - Migrados: `wind-pull.js`, `npcs.js`, `water.js`, `levels-expansion.js` (animación de llegada), `journal.js` (update, sala y pausa) y `animation-registry.js` (FX en `onAfterUpdate`; la envoltura vieja quedó solo como respaldo si no hay hooks nativos).
  - Siguen envueltas, para la etapa 3: `player.attack / interactOrThrow / takeDamage` en `journal.js` (virtudes).
- **Salas copiadas por partida**: `World.registerRoom` hace copia profunda de los datos (`World.cloneRoomData`; funciones y clases se comparten). Se quitaron los reseteos a mano de `main.restartGame` (muros, objetos, llave, portón) y de `water.js` (campanas, macetas, charcos, NPC).
- `CLAUDE.md` y `AGENTS.md`: regla nueva "no envolver funciones del juego, usar GameHooks (ver MAPA.md)".
- Verificación: `check-project.js` OK. Prueba sin navegador con el juego REAL (todos los scripts de `index.html`, `Game` y `Player` reales en un DOM simulado):
  - 0 envolturas sobre game/player y sin errores.
  - Caminar, saltar y cambiar de sala OK; llegada a la sala 2 con la curva OK.
  - Notas: no se abren solas, ARRIBA las abre y al alejarse se cierran.
  - Viento plantado OK; agua (nadar, maestro enseña, orbe) OK.
  - "Reiniciar juego" deja las campanas apagadas y el maestro desde cero; pausa OK.
- **Sin playtest en navegador.** Sin commit (lo sube el usuario).

## Cambio puntual de Gemini (11/11, pedido del usuario): Selección de habilidades en el Diario por clic
- **js/journal.js** (`buildTree`): Se eliminó el listener de `mouseenter` en los botones de virtudes del árbol de habilidades (`b.addEventListener('mouseenter', ...)`).
- Ahora una habilidad solo se selecciona al hacerle **clic** (o mediante `focus` con teclado/gamepad), evitando que el cursor la deseleccione por accidente al moverse hacia el botón "Aprender".
- Verificado con `node scripts/check-project.js` (0 errores).

## Composición musical y ambiental de Gemini (11/11, pedido del usuario): Música para la Laguna del Maestro
- **js/audio.js** (Zona libre de Gemini):
  - Añadido preset de acordes armónicos `laguna`: pad en Re2, La2, Re3, Mi3, La3 (resonancia acuática y mística) con filtro lowpass en 450 Hz y banco armónico de campana/arpa.
  - Implementado el tema "El Canto de la Laguna / Tema del Maestro Arroyo":
    - Melodía lírica contemplativa dividida en 4 frases en escala Re Lidio / Pentatónica acuática (D4, E4, F#4, A4, B4, D5, E5).
    - Notas con envolvente suave (ataque límpido tipo campana de agua / arpa de cristal) y eco sintetizado a ~260ms amortiguado a ~750 Hz emulando la acústica de la gruta subterránea.
    - Silencios meditativos (~4 s) entre frases para que respire y armonice con el rumor ambiente de agua de `water.js`.
    - Transición suave con `enterLagunaTheme()` y restauración transparente al salir mediante `leaveLagunaTheme(targetBiome)`.
    - Conectado nativamente a `GameHooks.onRoomLoad` para la sala 12 (`room.id === 12 || room.name === 'LAGUNA DEL MAESTRO'`).
  - Sin allocations en el bucle principal (`update`/`render`): la síntesis se programa por Web Audio API con temporizadores espaciados.
  - Verificado con `node scripts/check-project.js` (0 errores) y pruebas unitarias de eventos y hooks sin navegador. Pendiente playtest con Claude Opus en la sala 12.

## Ajuste de Audio de Gemini (11/11, pedido del usuario): Eliminación de zumbido / estática de fondo
- **js/audio.js** (Zona libre de Gemini):
  - Se removió por completo el drone continuo de baja frecuencia (`this.ambientOscs` y `this.ambientGain`) en `startMeadowAmbience()`, `setBiomeAmbience()` y `enterLagunaTheme()`, el cual producía un zumbido eléctrico / sonido percibido como estática persistente durante el juego.
  - Se mantienen los arpegios melódicos limpios y pastorales de arpa por bioma y las frases cristalinas de la Laguna del Maestro sin ningún ruido residual.
  - Se afinó el decaimiento de las notas (`exponentialRampToValueAtTime`) a valores asintóticos inaudibles (`0.00001`) antes del `stop()` para evitar cualquier micro-clic al cortar la reproducción.
  - Verificado con `node scripts/check-project.js` (0 errores).

## Cambio puntual de Gemini (11/11, pedido del usuario): Eliminación del hilo punteado entre Ruben y la esfera guiada de agua
- **js/water.js** (`drawControl`):
  - A petición explícita del usuario ("elmina los puntos que unen la esfera de agua con ruben al usar la habilidad"), se eliminó el trazo punteado/hilo de agua (`ctx.setLineDash([3, 7])`) que unía la mano de Ruben con la esfera guiada (`guide.on`).
  - Se conserva íntegro el halo celeste radial exterior de la esfera, su estela de partículas y el renderizado principal del orbe (`drawOrbAt`).
  - Verificado con `node scripts/check-project.js` (0 errores).

## Ajuste de Audio de Gemini (11/11, pedido del usuario): Bucle continuo y Crossfade gradual en la Laguna del Maestro
- **js/audio.js** (Zona libre de Gemini):
  - Solucionado el problema reportado por el usuario ("solo se reproduce una vez el tema, tiene que sonar mientras este en la sala y al salir de ella debe cambiar gradualmente"):
    - **Bucle musical continuo ininterrumpido**: El secuenciador `scheduleNextLagunaPhrase()` encadena cíclicamente las 4 frases melódicas en Re Lidio con una cadencia natural (pausa de 1.2s entre frases y 1.8s de respiro lírico al culminar la Frase 4 antes de reiniciar la Frase 1), manteniéndose activo sin detenerse mientras Ruben permanezca en la Laguna (Sala 12).
    - **Master Gain y Crossfade gradual**:
      - Se implementó `this.lagunaGain` como Master Gain de la laguna, conectando tanto las notas directas como sus ecos a dicho nodo.
      - `enterLagunaTheme()`: Desvanece la ganancia hacia 1.0 en ~1.5s mediante `linearRampToValueAtTime`, arrancando el bucle si no estaba activo y cancelando cualquier temporizador de fade previo.
      - `leaveLagunaTheme(targetBiome)`: Marca la sala como inactiva, restaura de inmediato el bioma ambiental objetivo y realiza un fade-out gradual en `this.lagunaGain.gain` de su volumen actual a `0.00001` en 2.5s. Cancela el secuenciador a los 2.6s tras culminar el desvanecimiento para evitar cortes secos de notas en reproducción.
  - Verificado con `node scripts/check-project.js` (0 errores).

## Cambio puntual de Gemini (11/11, pedido del usuario): Aumento de +50% al tiempo de evaporación del agua
- **js/water-core.js** (y `js/water.js` / `js/water-power.js`):
  - Modificada la constante `EVAP_FRAMES` de `2400` a `3600` (a 60 cuadros/segundo: pasa de 40 s a 60 s, incremento del +50%).
  - Compartida vía `WaterCore.EVAP_FRAMES` a `js/water-power.js`.
  - Afecta al tiempo que tardan los charcos de agua en el suelo en evaporarse por completo (`room.puddles`, también entre salas con `ws.t`), así como a la evaporación del orbe de agua en la mano cuando Ruben se aleja de una fuente de agua (`st.size -= 1 / EVAP_FRAMES`).
  - Actualizados los comentarios y documentación en cabecera con el nuevo valor nominal de 60 s.
  - Verificado con `node scripts/check-project.js` (0 errores).


## 🧱 Refactorización etapa 2 (Claude, 11/11, aprobada por el usuario): archivos separados por tema — ver `MAPA.md` → "Archivos"
Sin cambios de comportamiento: el código de cada función se movió **tal cual**, cortando por rangos de líneas. Solo se reescribió lo que antes compartían dentro de un mismo archivo: estado/reloj e instalación de hooks.
- **`water.js` (1505 líneas) → 3 archivos**, en este orden de carga:
  - `water-core.js`: superficie, nado, gotas, charcos, sonidos y viento sobre el agua. Expone `WaterCore`, con el reloj y el estado de nado en `WaterCore.ws`.
  - `water-quest.js`: campanas y escena de las macetas. Expone `WaterQuest`.
  - `water-power.js`: Dominio del Agua y la API pública `WaterControl`, que no cambió.
  - Se borró `water.js`.
- **`npcs.js` (806 líneas) → 4 archivos**:
  - `ambience.js`: brisa. Expone `Ambience.getBreeze()`.
  - `props.js`: cabaña y ovejas, capa world `room-props` (orden 49).
  - `npcs.js`: NPC y diálogos, capa `npcs` (orden 50). Expone `NPCs.drawBubble`.
  - `notes.js`: cartel "↑ Leer".
- Capas world: `water-puddles` (60) y `water-pots` (61), antes eran una sola.
- `index.html`: los 7 scripts nuevos, en orden y con comentarios.
- `AGENTS.md`: lista de archivos de Claude actualizada (faltaban wind-pull, terrain-art, ui-icons y los nuevos). `MAPA.md`: tabla de todos los archivos (dueño, qué hace, qué expone, de qué depende).
- Verificación: `check-project.js` OK. Prueba sin navegador con el juego REAL, sin errores:
  - Todo lo de la etapa 1 sigue funcionando.
  - Esfera guiada: aparece, se mueve y revienta.
  - Escena de las macetas completa: coloca 3, el diálogo aparece abajo y no se cierra por distancia, florecen y el cuadro vuelve arriba.
  - `render()` completo en las salas 0, 2, 11 y 12, con decorados, brisa, NPC, notas, agua, campanas y macetas.
- **Sin playtest en navegador.** Sin commit. Copia de respaldo de los originales en el scratchpad de la sesión.

## 🧱 Refactorización etapa 3 (Claude, 11/11, aprobada por el usuario): sin duplicados ni envolturas — ver `MAPA.md`
- **`aim.js` (nuevo, `window.Aim`)**: un solo lector de ratón (un único `mousemove` sobre el canvas) y stick derecho. `wind-pull.js` y `water-power.js` dejaron de tener cada uno su propio estado, listener y lectura del stick; conservan su suavizado y su política (`Aim.forgetStale(keepIdleStick)`, `Aim.target(game, x, y)`).
- **`sound-kit.js` (nuevo, `window.SoundKit`)**: ruidos blanco/rosado/marrón en caché, `loop` (ruido → filtro → volumen, con LFO opcional), `noiseHit` y `tone`. Pasaron al kit el agua (salpicadura, brazada, ráfaga, campana, chorro, ambiente), la brisa, el viento y el golpe de maceta, con los mismos parámetros. Va aparte de `audio.js` porque ese archivo es zona de Gemini. **Gemini: para efectos sintetizados nuevos podés usar `SoundKit`.**
- **Pose del brazo** (`player.js`): `player.setArmPose('wind' | 'water', pose, ángulo)` y `armPose()` devuelve la más fuerte. Se eliminaron `player.windPose` / `windAim` y el truco de "aplicar la pose del agua después del viento".
- **Virtudes sin envolturas**: `player.mods` (`attackDamage`, `attackCooldown`, `throwDamage`, `throwSpeed`, `throwLift`, `hurtInvuln`), que ajusta `journal.js → applyPassives`. Hook nuevo **`onPlayerHurt(game, amount)`** (`player.takeDamage`), que el Diario usa para reiniciar la regeneración. **Ya no queda ninguna función del juego ni del jugador envuelta.**
- **Error corregido de paso**: con la virtud de piedras al doble, el daño de una misma piedra se duplicaba en cada lanzamiento (25 → 50 → 100…). Ahora siempre es el doble del daño base (`item.baseDamage`).
- Verificación: `check-project.js` OK. Prueba sin navegador con el juego REAL, con audio simulado que cuenta nodos:
  - Todo lo de las etapas 1 y 2 sigue funcionando.
  - El kit crea nodos sin errores de envolvente.
  - Hay un solo listener de ratón y la fuente pasa a "ratón".
  - Pose de agua 1, apuntando hacia el cursor; pose de viento 1 y 0 al soltar.
  - Virtudes: daño 22,5, enfriamiento 12, piedra 50/50/50, invulnerabilidad 83 y regeneración reiniciada.
  - Dibujo de las salas 0, 2, 11 y 12 sin errores, incluido el tema de la laguna nuevo de Gemini en `audio.js`, que funciona con `onRoomLoad`.
- **Sin playtest en navegador.** Sin commit.

## Sonido de impacto de agua contra el suelo (Gemini, 11/11, pedido del usuario)
- **sounds/water-impact.mp3** (archivo nuevo):
  - Guardado el archivo de audio MP3 aportado por el usuario con el sonido real de chapoteo / impacto de agua.
- **js/audio.js**:
  - Incorporado en `SoundManager.WATER_IMPACT_B64` para garantizar carga instantánea, 100% offline y compatible con protocolo `file://` (sin bloqueos CORS ni peticiones de red).
  - Decodificado a `this.waterImpactBuffer` en `AudioContext` para reproducción con cero latencia y modulación de pitch orgánica (`playbackRate = 0.95 .. 1.05`).
  - Método público nuevo: `window.soundManager.playWaterGroundImpact(intensity)`.
- **js/water-core.js** (`addPuddle`):
  - Conectado el disparo de `window.soundManager.playWaterGroundImpact(intensity)` cada vez que el agua cae y choca contra una plataforma o el suelo (`pl`), cubriendo orbes lanzados, esfera guiada reventada y agua caída de la mano.
- Verificado con `node scripts/check-project.js` (0 errores).

## Estadísticas en lugar del árbol de virtudes (Claude, 11/11, pedido del usuario)
- El Diario ya no tiene árbol de virtudes: la pestaña VIRTUDES pasó a **ESTADÍSTICAS** (`js/journal.js`).
- Cuatro estadísticas de Ruben: **daño básico**, **velocidad de ataque**, **defensa** (probabilidad de bloquear un golpe) y **velocidad de movimiento**.
- Se suben **entrenando con los maestros**: Tobías (movimiento y defensa) y Maestro Arroyo (ataque y daño), en `js/levels-expansion.js` con `trains`. Cada nivel cuesta 1 ✦ (punto de entrenamiento), máximo 5 por estadística.
- Se potencian **equipando objetos** del diario (máximo 2): Brújula (movimiento +12%), Campanilla (ataque +15%), Retrato (daño +15%), Sello (defensa +12%).
- Los puntos ✦ siguen saliendo de Emblemas y enemigos. Las virtudes viejas (salto, piedras, vida máxima extra, regeneración, botín) se quitaron; los puntos ya gastados en virtudes vuelven a estar disponibles al cargar.
- `js/npcs.js` (`talk`) llama `journal.trainNpc(n)` tras las líneas del NPC; `js/player.js` suma `mods.blockChance` en `takeDamage`.

## Pantalla de inicio, portón animado y avisos (Claude, 11/11, pedido del usuario)
- **js/main.js**: el aviso (`notification`) baja abajo (`placeNotification`) mientras hay un diálogo abierto (Maestro, notas), así no se encima con el diálogo. Al desbloquear el portón se fija `door.openedAt`.
- **js/world.js**: el portón abierto anima la hoja girando hacia atrás sobre la bisagra y queda abierta, sin marco.
- **js/save-game.js** (nuevo): botones NUEVA PARTIDA · CONTINUAR · OPCIONES. Guarda sala, posición, llaves y estado de salas en `ruben_partida_v1` (al cambiar de sala, al ir al menú y cada ~2 s). NUEVA PARTIDA pide confirmación si hay partida guardada.
- **index.html / css/style.css**: botones nuevos, CONTINUAR apagado sin partida guardada.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador (menú, puerta, aviso sobre diálogo, continuar, nueva partida). Sin errores de consola.
- Pendiente: el estado de la escena del Maestro (macetas/campanas) no se guarda; al continuar se reinicia esa sala.

## Claude (11/11, pedido del usuario): barra de energía elemental
- **js/stamina.js (nuevo)**: barra azul (degrada a blanco) bajo los corazones, compartida por Aire y Agua. Llena = 1 minuto de uso (3600 cuadros). Se vacía mientras un poder está activo y se recarga al soltar a la misma velocidad. Al agotarse queda bloqueada hasta el 20 % (evita parpadeos que sueltan a los insectos). Reinicio de juego la llena.
- **js/wind-pull.js** (`can`) y **js/water-power.js** (`blocked`) consultan `window.Stamina.canUse()`.
- **index.html**: carga `js/stamina.js` antes de `wind-pull.js` (subido a `?v=7`).
- **css/style.css**: bloque `.stamina-bar` / `.stamina-fill`.
- Verificado: `check-project.js` (0 errores) y playtest en Chromium (Playwright): barra visible tras desbloquear el viento, baja al usar, sube al soltar, se agota y no reactiva bloqueada, recarga y reinicio. Sin errores de consola.
- **Falta playtest** del agua con la barra (sala del Maestro del Agua) y del ajuste de tiempos con mando.

## Radar de estadísticas (Claude, 11/11, pedido del usuario)
- El Diario → ESTADÍSTICAS ya no usa barras de pips: ahora hay un **gráfico de radar** (SVG) con los cuatro ejes (Daño arriba, Ritmo derecha, Defensa abajo, Veloc. izquierda), escala 0 a 5 por eje, con el nivel de cada una marcado y su valor al lado del eje.
- Al iniciar el juego todas las estadísticas están en **0** (mínimo), así que la forma arranca como un rombo vacío en el centro.
- `js/journal.js`: nuevo `statRadar()`, nombre corto `short` en `STATS`, y `renderStats()` lo muestra arriba de las filas de texto. `css/journal.css`: bloque `.stat-radar` (se quitaron las reglas `.stat-bar`/`.stat-pip`).
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador (Nueva partida → Diario → Estadísticas): el radar renderiza con las cuatro etiquetas y todos los ejes en 0/5. Pendiente: ver el radar con niveles entrenados (polígono relleno y puntos de color).

## Sin sistema de puntos (Claude, 11/11, pedido del usuario)
- Se quitaron los puntos de entrenamiento ✦ (25 fragmentos por punto, emblemas y enemigos). Entrenar ya no cuesta nada: cada charla con un maestro sube su estadística más baja un nivel (máximo 5). Lo único que mejora a Ruben es entrenar y equipar objetos.
- `js/journal.js`: fuera `totalPoints`/`availablePoints`/`fragments`, el contador de puntos de la cabecera, el badge ✦ del HUD y sus notificaciones. El subtítulo del Diario muestra `EMBLEMAS x/y · VALOR n`. `css/journal.css`: fuera `.journal-points`.
- `js/npcs.js` y `MAPA.md`: textos actualizados (ya no dicen "1 ✦").
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador: entrenamientos sin puntos suben dmg/move/def, sin errores de consola y sin badge ni contador en el HUD/Diario.

## Radar: contraste entrenado vs. pendiente (Claude, 11/11, pedido del usuario)
- `js/journal.js` `statRadar()`: la zona pendiente (máximo 5 en cada eje) se dibuja rayada en azul con `<pattern id="radar-hatch">`; la zona entrenada es sólida naranja (`#e0892b`) con borde marrón grueso; los puntos tienen borde crema. Se agregó leyenda "Entrenado / Por entrenar".
- `css/journal.css`: reglas `.radar-pending`, `.radar-shape`, `.radar-dot`, `.stat-radar-legend`.
- Verificado: `scripts/check-project.js` (0 errores). Pendiente: playtest visual con niveles entrenados en el Diario (el navegador integrado no pudo abrir el juego en vivo).

## Radar: números enteros sin tope visible (Claude, 11/11, pedido del usuario)
- `js/journal.js`: `STAT_MAX` pasa de 5 a 100 (tope interno, no se muestra). Los anillos del radar son decorativos y sin números; el valor de cada eje es solo el nivel entero (sin "/5"). La fila dice "Nivel N" y las notificaciones/diálogos de entrenamiento dicen "nivel N".
- Nota de balance: `statMult` sigue siendo `1 + step × nivel`, así que a nivel 100 el movimiento queda ~6× y el daño ~11×. Pendiente de ajuste si el usuario lo pide.
- Verificado: `scripts/check-project.js` (0 errores). Playtest en navegador: pendiente.

## Atajo Ñ + número para ir a una sala (Claude, 11/11, pedido del usuario)
- Nuevo `js/room-shortcuts.js` (cargado en `index.html` antes de `main.js`): pulsar **Ñ** y luego un número (uno o más dígitos, teclado o numpad) lleva a Ruben a esa sala (`world.rooms[n]`). Se confirma solo a los ~0,6 s o con Enter; Escape u otra tecla cancela; Retroceso borra un dígito. Un cartel arriba muestra "Ir a sala: n" y luego el nombre de la sala, o "No existe la sala n".
- Ruben aparece en el `targetX/targetY` de alguna salida que apunte a esa sala (o en 80,100 si no hay). Si llevaba una piedra, la suelta. Solo funciona jugando y sin pausa ni menú de controles abierto. No toca `main.js` (escucha en fase de captura y frena los dígitos mientras el atajo está activo).
- Verificado: `scripts/check-project.js` (0 errores, 13 salas) y playtest en navegador: Ñ+5, Ñ+12+Enter, Ñ+3 (numpad) y Ñ+8 con teclas reales cambian de sala; Ñ+99 muestra "No existe"; caminar y saltar después siguen bien, sin errores de consola.

## Cansancio de Ruben según la energía elemental (Claude, 11/11, pedido del usuario)
- `js/stamina.js`: además de la barra, calcula `player.fatigue = { tired, kneel, collapse, breath }` (valores suavizados). Gastado el 50 %: respira más rápido, suda (FX `effort-sweat-drop` + gota en la sien) y jadea con un ruido suave (`SoundKit.noiseHit`). Gastado el 77 % con un poder activo: se arrodilla, clava la espada y sostiene el poder con una sola mano (no camina ni salta). Al 100 %: el poder se corta, cae con las dos manos en el suelo y la cabeza gacha, jadeando fuerte, y a los 5 s (`COLLAPSE_FRAMES`) se levanta. Ya no envuelve `game.update`: usa `onAfterUpdate`, `onFreezeInput`, `onAction` (consume jump/attack/grab, e interact en el suelo) y `onRestartGame`. Nueva API `Stamina.isCollapsed()`.
- `js/player.js`: `render()` dibuja las tres fases (respiración más honda, párpados caídos y cejas preocupadas, boca de jadeo, rodillas con túnica apoyada, espada clavada o caída plana, segunda mano en el piso, cabeza gacha con ojos cerrados). El ancla de la bufanda baja al arrodillarse.
- `index.html`: `player.js?v=7`, `stamina.js?v=2`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador: con el viento activo se arrodilla al 23 %, no se mueve; al vaciarse cae, no se mueve durante 5 s y luego camina, salta, cambia de sala y puede volver a usar el viento. Sin errores de consola.

## La esfera guiada (G / L3) gasta energía elemental (Claude, 11/11, pedido del usuario)
- `js/water-power.js`: nueva API `WaterControl.isGuiding()`. `canGuide()` exige `Stamina.canUse()` para soltar la esfera, y `guideStep()` la revienta (deja su charco) si la energía se agota mientras se guía.
- `js/stamina.js`: `powerInUse()` cuenta también la esfera guiada, así que vacía la barra azul al mismo ritmo que los otros poderes y no se recarga mientras está activa.
- `index.html`: `stamina.js?v=3`, `water-power.js?v=3`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador (sala 12): con la esfera guiada activa la barra baja de 100 % a 96,6 % en 2 s. Sin errores de consola. No se probó en vivo el agotamiento completo durante la guía.

## La esfera guiada no se destruye sola (Claude, 11/11, pedido del usuario)
- `js/water-power.js` (`guideStep`): la esfera guiada ya no caduca (se quitó `GUIDE_LIFE`), no se revienta al recibir un golpe ni al nadar, ni al chocar con plataformas o salir de la sala. Ahora solo se deshace al **usarla** (campana, maceta, muro quebradizo), al **soltarla** con G / L3, al **agotarse la energía** elemental o si Ruben muere.
- Choques: contra plataformas se apoya/desliza (movimiento por ejes; si nace metida en una, se mueve libre hasta salir); queda dentro de los bordes de la sala; sobre la laguna **flota** en la superficie en vez de fundirse.
- `index.html`: `water-power.js?v=4`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest (sala 12): la esfera flota sobre la laguna, se apoya en paredes/techo, sigue tras 17 s y tras un golpe; G la revienta; caminar, saltar y cambiar de sala OK. Sin errores de consola.

## La Laguna del Maestro crece hacia la izquierda: hogar, prado y rueda hidráulica (Claude, 11/11, pedido del usuario)
- `js/levels-expansion.js` (sala 12): ancho 1600 → 2800; todo lo anterior se corrió +1200 (orilla, laguna, hueco del techo, ruinas, campanas, macetas, maestro, emblema, enemigo, piedras). La orilla oeste ahora va de x 0 a 1720, con dos piedras planas sobre el prado. La bajada desde la sala 4 aterriza en `targetX: 1928`.
- Nuevo `js/master-home.js` (decorados sin colisión, capa world orden 48): `'water-wheel'` (manantial en la pared → canal sobre pilotes → rueda que gira con cangilones llenos, estanque, dinamo con engranaje y bombilla, cable con pulsos de luz hasta la casa), `'master-house'` (hogar del Maestro Arroyo: techo de tejas azul verdoso con remate de gota, ventana redonda y farol encendidos por la rueda, tonel de lluvia, juncos, banco y regadera) y `'flower-meadow'` (flores que se mecen, pasto y mariposas; x 800–1420).
- `index.html`: `levels-expansion.js?v=12`, `master-home.js?v=1`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest: entrar desde el barranco de la sala 4, caminar hasta la rueda cruzando la laguna, saltar y volver a subir a la sala 4. Sin errores de consola.

## HUD limpio + Mapa con botón (Claude, 11/11, pedido del usuario)
- Fuera del HUD: llave (0/1), objeto en mano ("Vacío"), botón "Diario", nombre de zona, engranaje de pausa y la tira de salas. Se ocultan por CSS en el nuevo `css/world-map.css` (`.items-display`, `.hud-top-right`); siguen en el DOM porque `main.js` los actualiza.
- Nuevo `js/world-map.js` (`game.worldMap`, `window.WorldMap`): ventana "MAPA DEL REINO" que se abre con **M** (si no está asignada a otra acción) o **R3** (botón 11) y se cierra con M / R3, Esc, B, Start o Select. Pausa el juego (como el Diario) y engancha `onBeforeTogglePause` y `MenuNavigator.handlePad`. El plano se arma solo con las salidas de las salas (ida y vuelta; arriba/abajo usan el `hint` del hueco): salas visitadas pintadas por bioma con sus plataformas y agua, vecinas sin visitar como contorno punteado con "?", y la sala actual late con un punto donde está Ruben.
- El Diario sigue abriéndose con I / Tab y Select en el mando (y desde el menú de pausa).
- Arreglo de paso en `js/save-game.js`: "Continuar" creaba un `World` nuevo sin `patchOriginalRooms`, así que la sala 3 quedaba sin salida a la sala 4 (y sin los emblemas de las salas 0, 2 y 3). Ahora aplica los parches.
- `index.html`: `css/world-map.css?v=1`, `world-map.js?v=2`, `save-game.js?v=2`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest: el HUD solo muestra corazones; M abre y cierra el mapa, Esc lo cierra sin abrir la pausa, I abre el Diario, y después de cerrar Ruben camina y salta. Con "Continuar", la sala 3 vuelve a tener salida a la 4. No se probó R3 con un mando real.

## Cambios de Claude (multijugador cooperativo, 13/11) — Gemini: releé main.js, player.js, menu-nav.js y save-game.js del disco antes de guardar
- **Nuevo `js/multiplayer.js` + `css/multiplayer.css` (Claude):** hasta 4 jugadores desde sus casas. El que crea la sala es el anfitrión y hace de servidor (enemigos, llave, portón, muros, sala actual). Conexión WebRTC con PeerJS (CDN, se carga solo al abrir MULTIJUGADOR) y un código de 5 letras. Todos van juntos: si uno cruza una salida, el grupo entero cambia de sala.
- **`main.js`:** hook nuevo `onEnemyTarget(game, enemy) → objeto` (`enemy.update` recibe `this.enemyTarget(enemy)` en vez de `this.player`). Sin hooks es igual que antes.
- **`player.js`:** `render` lee `this.palette = { tunic, scarf }` (si no existe, los colores de siempre). Cada jugador tiene su color.
- **`menu-nav.js`:** `mp-modal` en el orden de menús. **`save-game.js`:** no guarda de invitado (el mundo es del anfitrión).
- Playtest hecho con 2 pestañas: unirse, ver al otro, golpear enemigos del anfitrión, recibir daño, cambiar de sala en grupo, llave compartida, cierre de la sala; un jugador solo sigue igual.

## Los maestros reaccionan al agua y al viento; salpicaduras del viento sobre la laguna (Claude, 14/11, pedido del usuario)
- **Nuevo `js/npc-reactions.js`** (`window.NpcReactions`): calcula el estado de cada NPC y lo deja en `npc.fx`; `npcs.js` solo lo dibuja.
  - **Agua** (bola lanzada o esfera guiada; `water-power.js` llama `NpcReactions.hitTest` / `.splash`): el Maestro Arroyo se encoge, abre los dos brazos, el agua se le despega en gotas que se juntan en una bola sobre su cabeza, toma impulso y se la lanza a Ruben (tiro parabólico a donde está Ruben; sin daño: lo empapa, lo empuja y deja un charco; si la esquiva, el charco queda en el suelo). Tobías se encoge, se sacude y protesta. No reaccionan durante la escena de las macetas (`npc.busy`).
  - **Viento** (`WindPull.forceAt` en la cabeza): solo pelo y ojos. Cejas, bigote, rodete y barba vuelan en la dirección del viento y aletean; con el viento de cara entrecierran los ojos; la primera ráfaga los sorprende (ojos abiertos).
- `js/npcs.js`: piezas compartidas `bodyTransform` y `drawEye` (modos blink / calm / shut / happy / wide + entrecerrado); el maestro tiene segundo brazo y poses de manos guiadas por `fx`.
- `js/water-core.js`: el viento ahora riza también el agua que queda hasta 46 px fuera de la franja (antes, soplando a ras de la laguna casi no la tocaba), arranca más gotas y rocío (bruma nueva: `spawnMist`), abre un cráter con corona de salpicaduras si se apunta hacia abajo, mueve los charcos y suena. Las gotas se deshacen al tocar el suelo (antes lo atravesaban). Pool de gotas 120 → 200. `drawOrb` pasó acá (lo comparten Ruben y los maestros).
- `js/wind-pull.js`: API nueva `forceAt(x, y, roce)`. **Bugs arreglados:** (1) con la habilidad bloqueada se leía `localStorage` + `JSON.parse` dos veces por cuadro; ahora se mira el Diario en memoria. (2) Tras pausar con el viento activo, el sonido del viento no volvía.
- `index.html`: `npcs.js?v=15`, `npc-reactions.js?v=1`, `wind-pull.js?v=8`, `water-core.js?v=3`, `water-power.js?v=5`. `MAPA.md` y `AGENTS.md` actualizados.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador (sala 12): bola de agua real contra el maestro → fases hit → gather → windup → throw → recover, Ruben empujado sin perder vida, charco; viento sopla/jala → pelo y ojos; viento sobre la laguna (horizontal y apuntando abajo) salpica; caminar, saltar y cambiar de sala OK; consola sin errores. **No verificado a la vista:** la sacudida de Tobías (sala 11) corrió sin errores, pero el panel del navegador quedó oculto y no pude mirar el dibujo.

## Revisión de enemigos, jugador y bucle principal (Claude, 14/11, pedido del usuario)
- **`js/main.js`:** el bucle pide el cuadro siguiente antes de simular y atrapa los errores de `update`/`render` (un aviso por segundo): antes, un error en un cuadro dejaba el juego congelado para siempre. `restartRoom` pone `vx`/`vy` en 0 (reaparecía con la velocidad de la caída). Fuera dos variables sin usar en `renderLighting`.
- **`js/player.js`:** salto en espera (`jumpBuffer`, 7 cuadros): apretar saltar un instante antes de aterrizar ya no se pierde. `jump()` no hace nada si Ruben está muerto.
- **`js/enemies.js`:**
  - Escarabajo: al ver a Ruben da un respingo y se queda quieto 12 cuadros antes de cargar (anticipación). **Bug:** si Ruben estaba del otro lado de un precipicio, el escarabajo se daba vuelta y volvía cada pocos cuadros (temblaba en el borde); ahora lo espera en el borde. Se aplasta y levanta polvo al aterrizar de una caída.
  - Polilla: se aplasta y rebota al recibir un golpe; parpadea.
  - Piedras: rebotan una vez al caer con fuerza; la estela recicla sus puntos (sin basura por cuadro).
- `index.html`: `enemies.js?v=3`, `player.js?v=9`, `main.js?v=11`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador: salto normal y en espera (apretado a 25 px del suelo, salta 2 cuadros después), respingo del escarabajo (12 cuadros quieto y luego carga), piedra que rebota, golpe a la polilla, muerte y reaparición, caminar/saltar/atacar, cambio de sala; consola sin errores. **No probado en vivo:** el escarabajo esperando en el borde de un precipicio.
- **Sin revisar todavía:** `world.js`, `journal.js`, `multiplayer.js`, `controls.js`, `audio.js`, `particles.js`, `code-art-engine.js`, `animation-registry.js` y el dibujo de Ruben (`player.render`).

## Animaciones de Ruben: caminar, saltar, caer, atacar (Claude, 14/11, pedido del usuario)
- **`js/player.js`:**
  - Nuevo `stepWalkCycle()` y `anim.walk` (0..1): al frenar o saltar las piernas ya no saltan de golpe a la pose de reposo; la amplitud del paso se apaga suave y recién ahí se reinicia la fase. `anim.air` (0..1) mezcla la pose de aire.
  - **Brazo libre** (antes Ruben solo tenía el brazo de la espada): se mece al revés que las piernas, se abre en el salto, aletea al caer, hace de contrapeso en el tajo y sube a sostener la piedra. Sigue su pose con retraso (`anim.armX/armY`). Con viento/agua o agotado se sigue usando el brazo de 4b / 4c.
  - Salto: rodilla de adelante arriba y pierna de atrás estirada. Caída: piernas abiertas que patalean según la velocidad; la espada queda en alto. Aterrizaje: los pies se abren mientras dura el aplastamiento. Tajo: da un paso adelante con el pie de adelante.
  - La bufanda usa un búfer fijo (`CAPE_SCREEN`) en vez de crear un arreglo por cuadro.
- `js/multiplayer.js`: los otros jugadores usan `stepWalkCycle()` (misma caminata). `js/enemies.js`: el rebote de la piedra cargada usa `anim.walk`.
- `index.html`: `player.js?v=10`, `enemies.js?v=4`, `multiplayer.js?v=3`.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador con capturas cuadro por cuadro (reposo, paso, subida, caída, aterrizaje, frenada, tajo, cargando piedra), cambio de sala, y agua contra el maestro; consola sin errores. **No probado:** multijugador con dos pestañas tras el cambio de `stepWalkCycle`.

## Los elementos afectan a los demás jugadores (Claude, 15/11, pedido del usuario) — Gemini: releé player.js, wind-pull.js, water-power.js y multiplayer.js del disco antes de guardar
- **Nuevo `js/coop-elements.js`** (`window.CoopElements`): en multijugador, el viento y el agua de cada jugador también le llegan a los demás (sin daño).
  - **Jalar el aire** sobre un compañero lo **arrastra** hacia la mano (2,5 px/cuadro, deja de tirar a 34 px). Caminar en contra frena pero cuesta.
  - **Soplar** lo **empuja** en la dirección del viento (hacia arriba lo levanta, con tope de velocidad).
  - **Bolas de agua y esfera guiada** ajenas se ven y empapan: empujón + saltito y gotas que chorrean 2,5 s. Mis bolas revientan al chocar con un compañero.
  - Cada computadora calcula lo que le pasa a su propio Ruben y lo manda (`st.e`: `w` viento, `h` cómo le pega, `o` orbe en la mano, `s` bolas, `gd` esfera guiada, `wt` mojado).
- **`js/player.js`:** `player.windHit = { pull, push, dir }` (null fuera del multijugador). Arrastrado: se echa atrás resistiendo, talones clavados con la punta arriba, manotea hacia atrás, ojos muy abiertos y grito. Empujado: se encoge e inclina contra el viento, se tapa la cara, ojos entrecerrados y dientes apretados. Bufanda y mechón flamean hacia donde sopla; tiembla.
- **`js/wind-pull.js`:** el dibujo de la franja pasó a `drawBand(fuente)` y también dibuja el viento de los demás. API nueva: `netState()`, `setRemotes()`, `forceFrom()`, `reachFor()`. `forceAt` sigue siendo solo el viento propio (pasto, agua y maestros no reaccionan al viento ajeno).
- **`js/water-power.js`:** `WaterControl.netState()`, `.shots`, `.guide`, `.SHOT_LIFE` (cada bola lanzada lleva `netId`). **`js/multiplayer.js`:** `packPlayer` agrega `e` y `Multiplayer.others()`.
- `index.html`: `player.js?v=11`, `wind-pull.js?v=9`, `water-power.js?v=6`, `multiplayer.js?v=4`, `coop-elements.js?v=1`. `MAPA.md` y `AGENTS.md` actualizados.
- Verificado: `scripts/check-project.js` (0 errores) y playtest con 2 pestañas: el anfitrión jala al invitado (300 → 137) y lo empuja (170 → 511); el invitado jala al anfitrión (150 → 260); bola de agua del anfitrión revienta en el invitado, que se moja (empujón y gotas); se ve la franja de viento ajena y la pose de arrastre/empuje; cambio de sala en grupo; un jugador solo camina, salta, cambia de sala y usa el viento igual que antes; consola sin errores. **No probado:** la esfera guiada contra otro jugador (no tenía la mejora) y el orbe ajeno en la mano; el viento de un invitado sigue sin mover a los enemigos del anfitrión.

## Las habilidades de cualquier jugador afectan a enemigos y al mundo (Claude, 15/11, pedido del usuario) — Gemini: releé wind-pull.js, multiplayer.js, water-core.js, water-power.js, npc-reactions.js, coop-elements.js y terrain-art.js del disco antes de guardar
- **Enemigos (el anfitrión decide):**
  - `js/wind-pull.js`: el viento ahora trabaja con "fuentes" (la propia, `self`, y las de los demás jugadores que llegan por `setRemotes`). En el anfitrión, jalar de cualquier jugador atrapa insectos y los lleva a SU mano; soplar los empuja. Si el jugador suelta, cambia a soplar o se va, quedan mareados. El invitado ya no atrapa copias locales (antes se desincronizaban). API nueva: `bands()`, `strongestAt()`, `netFxOf()`, `applyNetFx()`.
  - `js/multiplayer.js`: la foto de enemigos lleva el estado de viento (`[1 atrapado | 2 mareado, giro]`); el invitado lo dibuja (giro, aleteo, estrellitas). Enemigos atrapados o mareados no lastiman a nadie (antes el chequeo de contacto del multijugador los ignoraba). Mensaje nuevo `fx`: el agua de un invitado moja a un enemigo → el anfitrión lo aturde y lo empuja (`NetEnemy.netWet`).
  - `js/water-power.js`: `wetEnemy` usa `netWet` si el enemigo es del anfitrión; `WaterControl.wetEnemy` público.
- **Mundo:** el pasto (`terrain-art.js`), la laguna y los charcos (`water-core.js`), el molino y el pelo / ojos de los maestros (`npc-reactions.js`) reaccionan al viento de cualquier jugador. Las bolas y esferas de agua ajenas revientan en los enemigos y mojan a los maestros; el Maestro del Agua le devuelve la bola al que lo mojó (`splash(..., quién)`). Los demás jugadores salpican al entrar / salir del agua, hacen olas al nadar y chapotean en charcos.
- `index.html`: `terrain-art.js?v=3`, `wind-pull.js?v=10`, `npc-reactions.js?v=2`, `water-core.js?v=4`, `water-power.js?v=7`, `multiplayer.js?v=5`, `coop-elements.js?v=2`. `MAPA.md` actualizado.
- Verificado: `scripts/check-project.js` (0 errores) y playtest con 2 pestañas: el viento del invitado atrapa un escarabajo del anfitrión (el invitado lo ve atrapado → mareado → libre, sin daño por contacto); el agua del invitado lo aturde y empuja en el anfitrión; el soplido del anfitrión dobla el pasto en la pantalla del invitado (`strongestAt` lo ve); el maestro mojado por el agua de otro jugador le devuelve la bola a él (el anfitrión, lejos, no se moja); si el invitado se va con un insecto atrapado, el insecto queda libre; un jugador solo atrapa / marea, camina, salta y cambia de sala igual; consola sin errores. **No probado a la vista:** la laguna y el molino con viento ajeno, y el chapoteo de otros jugadores en el agua (corren por el mismo código, sin errores). Las campanas y macetas del maestro siguen respondiendo solo al agua propia (son progreso de cada jugador).

## Estadísticas solo por objetos + Cuchillo de Caza visible en Ruben (Claude, 16/11, pedido del usuario) — Gemini: releé journal.js, player.js, npcs.js, levels-expansion.js y multiplayer.js del disco antes de guardar
- **Los maestros ya no suben estadísticas:** se quitó `journal.trainNpc` / `trainersOf` y los niveles guardados (`save.stats`, guardados viejos los descartan). `npcs.js` va directo a la despedida; se quitaron los `trains` de Tobías y el Maestro Arroyo. Las estadísticas = 1 + bonus de los objetos equipados; el radar muestra "+N%" (eje lleno = +50%).
- **Ranuras por tipo** (`EQUIP[id].slot`): `weapon` 1, `outfit` 1, `charm` 2 (los recuerdos de antes). Equipar otra arma/vestimenta reemplaza la anterior. La pestaña ESTADÍSTICAS agrupa por ranura.
- **Cuchillo de Caza** (`cuchillo`): arma, Velocidad de ataque +25 %, ícono propio; aparece en la sala 0 sobre la ruina del medio (810, 324) vía `levels-expansion.js`.
- **Equipo visible:** `player.gear = { weapon, outfit }` lo escribe `applyPassives`. `player.js`: `WEAPON_LOOKS` (espada / cuchillo: largo y radio de la estela) y `OUTFIT_LOOKS` (colores de túnica / bufanda / botas, vacío por ahora); `renderKnife()` dibuja mango de nogal, virola de bronce y hoja corta con panza. El multijugador manda `gw`/`go` y los fantasmas se ven con su arma.
- `index.html`: `player.js?v=12`, `levels-expansion.js?v=13`, `journal.js?v=7`, `npcs.js?v=16`, `multiplayer.js?v=6`. `MAPA.md` actualizado.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador: stats base sin bonus; recoger el cuchillo → aviso "equipalo en el Diario"; equiparlo (cooldown 18 → 14, sprite con cuchillo en reposo y en el tajo, estela más corta); quitarlo vuelve a la espada; caminar, saltar, atacar y pasar a la sala 1 con el cuchillo; hablar 18 veces con Tobías no cambia ninguna estadística; consola sin errores. **No probado:** el cuchillo en el fantasma de otro jugador (multijugador con 2 pestañas).

## Lore elemental: recuerdos, energía que crece y los cuatro maestros (Claude, 16/11, pedido del usuario)
- **Nuevo `js/memories.js`** (`window.Memories`): al aprender un elemento (viento por la carta azul de la sala 1; agua con el Maestro Arroyo), cuando se cierra el texto abierto aparece un recuerdo de Ruben con Angelo: viñeta sepia y tres líneas que avanzan solas, sin bloquear el juego. Guardado en `ruben_recuerdos_v1`. Elemento nuevo = una entrada en `MEMORIES`.
- `js/stamina.js`: la barra gasta según la intensidad (viento: 0,45 a 1,55 por cuadro según `WindPull.getPower()`; agua: 1) y su capacidad crece con el uso (1/12 de lo gastado, hasta el doble; la barra se alarga en el HUD; `ruben_energia_v1`). API nueva `Stamina.getCapacity()`.
- `js/wind-pull.js`: API nueva `getPower()`.
- `js/npcs.js`: el Maestro Arroyo reza (palmas juntas, cabeza gacha, ojos cerrados; `npc.pray`) hasta que Ruben le habla por primera vez.
- `js/levels-expansion.js`: dos líneas nuevas del maestro (los cuatro maestros sostienen el reino; el viento se aprende primero).
- `docs/LORE.md`: sección "Elementos, recuerdos y maestros" con lo hecho y lo **pendiente** (tierra, fuego, sus maestros, animales con elementos, despedida del maestro del agua).
- `index.html`: `memories.js?v=1`, `stamina.js?v=4`, `wind-pull.js?v=11`, `npcs.js?v=17`, `levels-expansion.js?v=14`. `MAPA.md` y `AGENTS.md` actualizados.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador avanzando los cuadros por script (el panel no dibujaba solo): caminar, saltar, cambiar de sala; carta del viento → poder → recuerdo de tres líneas que se cierra solo; viento a tope gasta ~1,6 por cuadro y la barra creció de 180 a 195 px y se guardó; maestro rezando (`pray` 1 → 0 al hablarle), sus cinco líneas, aprende agua → Recuerdo del Agua. Consola sin errores. **No verificado a la vista:** el dibujo del rezo y la viñeta sepia (solo por estado, la captura del panel salió con el menú encima).

### Claude — Tarjeta grande al aprender un elemento (16/11)
- **Nuevo `js/element-card.js`** (`window.ElementCard`): al aprender un elemento (Viento, Agua) o desbloquear la Esfera guiada, en cuanto se cierra el texto que lo enseñó aparece una tarjeta de papel grande con el emblema animado (estilo años 50, tinta `#3a2416`), título, explicación de la habilidad y tabla de controles (teclado con las teclas reasignadas + mando). Pausa el juego sin abrir el menú de pausa; se cierra con Intro/Espacio/E/Esc, clic o A/B/Start (hook `onBeforeTogglePause`). En multijugador no se muestra (no pausa a los demás).
- `memories.js` espera a que la tarjeta se cierre (`ElementCard.busy()`) y recién ahí muestra el recuerdo. Partidas viejas: si el recuerdo ya se había visto, la tarjeta no aparece. Guardado `ruben_tarjetas_elemento_v1`; "Reiniciar juego" lo borra. Elemento nuevo = una entrada en `CARDS`.
- `index.html`: `memories.js?v=2`, `element-card.js?v=1`. Playtest: aprender agua → tarjeta → Esc la cierra → recuerdo; caminar y saltar OK.
- Claude (16/11): textos de las tarjetas de elemento resumidos (una línea + acciones de una palabra). `element-card.js?v=2`.

## Abismos en vez de morir al caer + Diario con splash arts (Claude, 17/11, pedido del usuario) — Gemini: releé main.js, player.js, journal.js, world-map.js y css/journal.css del disco antes de guardar
- **Nuevo `js/abyss.js`** (`window.Abyss`): caer al vacío ya no mata. Ruben aparece en una gruta llena de enemigos con un objeto nuevo; al fondo, un túnel (borde derecho, cartel "SUPERFICIE") lo devuelve a la sala de la que cayó, donde había entrado. Salas 13 GRUTA DEL ECO (Bastón del Ermitaño), 14 MADRIGUERA DE LOS TOPOS (Colmillo de Topo), 15 CALABOZO HUNDIDO (Caparazón Hueco); `room.abyss` y `room.hideOnMap`. Cae en la primera gruta cuyo objeto falte; con todo juntado se turnan. Guardado `ruben_abismo_v1`; "Reiniciar juego" lo borra. Oscuridad, estalactitas y haz de luz en la capa `world` de AnimationRegistry (detrás de Ruben).
- `js/main.js`: hook nuevo **`onPlayerFall(game) → true`** (antes de `killPlayer('fall')`).
- `js/player.js`: `mods.attackRange` (agranda y aleja la caja del tajo) y arma `baston` (`WEAPON_LOOKS`, `renderStaff`).
- `js/journal.js`: objetos `baston` (arma, Alcance +50%), `colmillo` (Daño +20%), `caparazon` (Defensa +15%); estadística nueva **Alcance** (radar de 5 ejes). Pestaña OBJETOS rehecha: **splash art grande animado** (rayos, aura, objeto flotando) y una sola línea de texto; botón **EQUIPAR** con ratón, doble clic en la grilla, Enter con teclado y A con mando; tilde verde en lo equipado. Descripciones acortadas.
- `js/world-map.js`: no muestra salas con `hideOnMap`. `scripts/check-project.js` carga `abyss.js`.
- `index.html`: `abyss.js?v=1`, `player.js?v=13`, `journal.js?v=8`, `main.js?v=12`, `world-map.js?v=3`, `journal.css?v=2`.
- Playtest en navegador: caída → GRUTA DEL ECO; juntar bastón; equipar con clic, Enter y doble clic (alcance 1 ↔ 1,5; caja 76×69); tajo y bastón visibles; túnel → vuelve a la Laguna; 2ª caída → MADRIGUERA; mapa sin grutas; "Continuar" dentro de una gruta mantiene el túnel. Consola sin errores. **No probado:** el A del mando sobre la grilla y caídas en multijugador.

## Agua que parece agua (Claude, 18/11, pedido del usuario) — Gemini: releé water-core.js, water-power.js y coop-elements.js del disco antes de guardar
- `water-core.js` `drawOrb(ctx, x, y, r, t, vx?, vy?)`: la esfera ya no es un círculo con degradé. Borde que ondula (olas que corren alrededor), cuerpo translúcido más hondo en el borde, sombra de refracción, dos remolinos internos que giran, burbujitas que suben por dentro, borde de luz y reflejo que tiembla. Con `vx/vy` (bolas en vuelo, esfera guiada) toma forma de **lágrima**: frente redondo y cola afinada hacia atrás. Los parámetros nuevos son opcionales (npc-reactions.js sigue igual).
- `water-power.js` `drawStream`: el chorro de la laguna a la mano ahora es una cinta que se afina hacia el orbe, con bordes que laten (pulsos que suben), vaivén, hilo de luz que corre, cuentas de agua viajando y un montículo con espuma al pie. Puntos en `Float32Array` fijos (sin basura por cuadro).
- `coop-elements.js`: las bolas de los otros jugadores también pasan su velocidad (lágrima).
- `index.html`: `water-core.js?v=5`, `water-power.js?v=8`, `coop-elements.js?v=3`.
- Playtest en navegador: cargar en la Laguna (chorro + orbe), lanzar (lágrima en vuelo), caminar, saltar, cambiar de sala. Consola sin errores. **No probado:** esfera guiada (requiere maestría) ni multijugador.

## Ciclo de día y noche continuo (Claude, 18/11, pedido del usuario) — Gemini: releé code-art-engine.js del disco antes de guardar
- `code-art-engine.js`: `journey.loop = true`. El cielo ya no se queda en la noche: atardecer → noche estrellada → vuelve a la hora dorada → ... (3 min por tramo, 6 min la vuelta completa). La vuelta usa una onda coseno en vez del triángulo anterior, así que se demora un poco en la noche y en el sol dorado sin rebote brusco. `window.SKY_LOOP = false` sigue fijándolo en la noche.
- `index.html`: `code-art-engine.js?v=7`.
- Playtest en navegador (con `SKY_DURATION_MS` acelerado): noche → hora dorada → noche otra vez; caminar, saltar, cambiar de sala 0→1 con el cielo siguiendo su ciclo. Consola sin errores.

## Barra de vida de 20 y pociones de regeneración (Claude, 18/11, pedido del usuario) — Gemini: releé main.js, style.css e index.html del disco antes de guardar
- `player.js`: vida 20 (antes 5 corazones). Los golpes de enemigos pasan de 1 a **4** (`enemies.js` ×2, `multiplayer.js`), así siguen haciendo falta 5 golpes para morir.
- `main.js` `updateHUD`: los corazones (`.mask-node`) se reemplazan por una barra (`.hp-track` con relleno, "fantasma" que se vacía lento, marcas cada 4 y texto `16/20` centrado dentro de la barra). Clases en `#health-bar`: `hp-lost`, `hp-gained`, `hp-low` (≤25 %), `hp-regen`. Mando: **LB** pasa de agarrar a beber poción (B sigue agarrando).
- Nuevo `js/potions.js` (hooks onInit/onAction/onAfterUpdate/onRestartGame): 5 pociones por partida; acción `potion` (R / H, LB) da +1 de vida cada 7 s durante ~1 min (8 curaciones); varias se acumulan; se pierden los efectos al morir; el reloj se detiene en pausa. API `window.Potions { count, restore(n), drink(), activeEffects() }`. `save-game.js` guarda y restaura `potions`.
- HUD: `.hp-row` con la barra + casillero `#potion-indicator` (ícono nuevo `potion` en ui-icons.js); la barra de energía de stamina.js baja a su propia línea (`.hp-row` es una grilla: la energía conserva sus 180 px). Mientras regenera, aura verde animada detrás de la barra: ondas que corren de izquierda a derecha (linear-gradient con background-position) y respiran.
- `controls.js`: nueva acción "Beber Poción de Regeneración" en el menú de controles.
- Playtest en navegador: empezar/continuar, caminar, saltar, golpe real del escarabajo (20→16), R bebe, +2 a los 15 s, cambio de sala 0→1 con el efecto activo, reinicio del juego vuelve a 5 pociones. Consola sin errores. **No probado:** LB en mando real ni multijugador.

## Tajo hacia el ratón (Claude, 18/11, pedido del usuario) — Gemini: releé main.js, player.js y aim.js del disco antes de guardar
- `player.attack(enemies, aim)`: acepta `aim.angle` (rad, mundo). Si está, Ruben se gira hacia ese lado y el tajo sale en ese ángulo exacto (marco de Ruben −90°..90°); en el suelo, como mucho abajo-adelante (45°). Sin `angle`, sigue igual que antes (teclas arriba/abajo/diagonales).
- `main.js` `getAttackAim()`: clic izquierdo → siempre hacia el ratón; tecla de ataque → hacia el ratón si se lo movió hace poco (`Aim.source() === 'mouse'`) y no se aprieta arriba/abajo; si no, las teclas. El mando no cambia.
- `aim.js`: nuevo `Aim.mouseAngle(game, x, y)` (ángulo al ratón aunque la fuente activa sea otra) y `pointerdown` también actualiza la posición (llega antes que el `mousedown` de main.js).
- `index.html`: `aim.js?v=2`, `player.js?v=15`, `main.js?v=16`.
- Playtest en navegador: clics arriba, diagonal, izquierda (Ruben se gira) y derecha, con el ángulo correcto en cada tajo; consola sin errores. **No probado:** multijugador.
- (18/11, pedido del usuario) **Con mando se ignora el ratón**: `aim.js` anota cuándo se tocó el mando (`padT`: cualquier botón o stick > 0,35). Durante 2 s después, mover el ratón no cambia la fuente de apuntado (viento, agua y tajo), y al tocar el mando una fuente `'mouse'` pasa a `'none'`. Nuevo `Aim.usingPad()`. `main.js`: las acciones del mando llevan `padAction` y el tajo con mando nunca mira al ratón; un clic real sigue atacando hacia el ratón. `aim.js?v=3`, `main.js?v=17`. Probado con un mando simulado (sin mando físico).

## La Torre del Este: salas 16-19 (Claude, 21/11, pedido del usuario: "sigue ampliando el juego y el mapa") — Gemini: releé journal.js e index.html del disco antes de guardar
- **Nuevo `js/levels-torre.js`** (`window.LevelsTorre`): la carta del Salón del Trono decía que Angelo siguió "hacia la torre del este". La pared derecha de la sala 10 ahora es una **puerta tapiada** (`breakables`, se rompe con la piedra que ya estaba en la sala) y detrás sigue el camino:
  - **16 GALERÍA DE LOS ESTANDARTES** (castillo, 1920): dos fosos que caen a los abismos, capiteles para cruzarlos, inscripción + nota de Angelo, 1 emblema.
  - **17 PIE DE LA TORRE DEL ESTE** (castillo): escalones hasta una viga y hueco del techo ▲; 1 emblema.
  - **18 ESCALERA DERRUMBADA** (castillo): hueco del suelo ▼ y del techo ▲ (llegada desde abajo con la animación de `levels-expansion.js`); 1 emblema.
  - **19 CIMA DE LA TORRE** (castillo, brisa): carta de Angelo (vio humo en las canteras del este) y el **Catalejo de Angelo**; 1 emblema.
- `js/journal.js`: objeto nuevo `catalejo` (Recuerdo, ranura charm, Alcance +20 %), ícono, splash y orden.
- `index.html`: `levels-torre.js?v=1` (después de `levels-expansion.js`), `journal.js?v=10`. `MAPA.md` actualizado. Total de emblemas del mundo: +4.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador avanzando los cuadros por script: la puerta tapiada frena a Ruben (x 1371) y se rompe con la piedra; 10 → 16 → 17 caminando; cada salto de la torre aterriza en la plataforma siguiente (salto medido: 144 px), huecos del techo 17 → 18 → 19 con llegada desde abajo, huecos del suelo 19 → 18 (viga) y 18 → 17 (viga); los fosos de la galería se cruzan; se junta el catalejo; el mapa dibuja la torre subiendo a la derecha del castillo. Consola sin errores. **No probado:** multijugador y el guardado/Continuar con la puerta ya rota (usa el mismo índice de `breakables` que las demás salas).

## Las Canteras del Este: salas 20-23 (Claude, 21/11, pedido del usuario) — Gemini: releé npcs.js, journal.js, levels-torre.js e index.html del disco antes de guardar
- **Nuevo `js/levels-canteras.js`**: la Cima de la Torre (19) ya no tiene pared a la derecha y sigue a:
  - **20 ADARVE DEL ESTE** (castillo, brisa): camino de ronda con almenas; al fondo, el pozo del viejo montacargas (hueco del suelo ▼). 1 emblema.
  - **21 BORDE DE LAS CANTERAS** (montana): se cae sobre la viga bajo el hueco del techo (▲ vuelve al adarve con la animación de llegada). Cabaña con humo (el humo que Angelo vio desde la torre), grúa, bloques y **Bruno, el cantero** (NPC, 5 líneas: vio a Angelo, la Maestra de la Tierra vive en la mina tapada, la tierra escucha a quien ya mueve el aire). 1 emblema.
  - **22 TERRAZAS DE PIEDRA** (montana): dos fosos a los abismos y una **pared de piedra floja** (`breakables`) que se rompe con piedras. 1 emblema.
  - **23 FONDO DE LA CANTERA** (montana): la **boca de la mina tapada con rocas** (solo decorado: la abrirá el poder de la Tierra, **pendiente**), carta de Angelo y el **Cuarzo Ahumado**. 1 emblema.
- **Nuevo `js/quarry.js`**: decorados `quarry-crane` (grúa con bloque que se mece), `stone-blocks`, `mine-mouth` (rocas, cartel MINA, polvo que cae, pico) y el dibujo de Bruno (`NPCLooks.stonecutter`: petiso, delantal de cuero, mazo al hombro, bigote).
- `js/npcs.js`: punto de extensión `window.NPCLooks` (otro archivo puede dibujar un NPC nuevo sin tocar npcs.js).
- `js/journal.js`: objeto `cuarzo` (Amuleto, Defensa +18 %), ícono y splash. `js/levels-torre.js`: salida 19 → 20.
- `index.html`: `levels-torre.js?v=2`, `levels-canteras.js?v=1`, `quarry.js?v=1`, `npcs.js?v=19`, `journal.js?v=11`. `MAPA.md` actualizado.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador por script: 19 ↔ 20 caminando; pozo 20 → viga de la 21; escalones de la 21 hasta la viga y salto por el hueco → adarve; 21 → 22; fosos cruzados; la pared floja frena a Ruben y se rompe con una piedra; 22 → 23; saltos hasta el cuarzo y se junta; hablar con Bruno; capturas de Bruno, la cabaña, la grúa y la mina; mapa del reino. Consola sin errores. **No probado:** multijugador.

## Dominio de la Tierra, Maestra Greda y la mina (Claude, 21/11, pedido del usuario) — Gemini: releé npcs.js, stamina.js, aim.js, terrain-art.js, ui-icons.js, controls.js, main.js, element-card.js, memories.js, quarry.js, levels-canteras.js, journal.js e index.html del disco antes de guardar
- **Nuevo `js/earth-power.js`** (`window.EarthPower`): acción `earth` (**Q** / V; **RT** en el mando). Levanta un **pilar de roca** del suelo bajo el ratón (40-170 px de alto hasta la altura del puntero, alcance 300 px), con el stick 170 px en esa dirección, o delante de Ruben (100 px) sin apuntar. Es sólido (`type: 'earth'` en `room.platforms`): alza a Ruben como un ascensor, lanza y lastima (12) a los enemigos que atrapa, levanta piedras. Máx. 3 (el más viejo se hunde), 12 s cada uno, se borran al cambiar de sala. Cada pilar gasta 380 de energía. Antes de aprender la Tierra, RT sigue atacando.
- **Maestra Greda** (sala 23, `look: 'earth-master'`, dibujo en `quarry.js`): agachada con la palma en el suelo hasta que Ruben le habla; si Ruben no sabe mover el aire, no enseña. Al terminar sus 4 líneas enseña la Tierra → tarjeta de elemento → Recuerdo de la Tierra.
- **La mina se abre**: usar la Tierra apuntando a la entrada (o cerca, sin apuntar) hunde las rocas (~1,7 s, temblor, polvo, luz de farol adentro) y agrega la salida a la nueva **sala 24 GALERÍAS DE LA MINA**: una meseta de 210 px y una cornisa que solo se alcanzan con pilares; carta de Angelo (salió por la chimenea hacia la montaña, busca al sabio del fuego), 1 emblema y el **Farol del Minero** (Recuerdo, Velocidad +15 %).
- APIs nuevas: `window.ElementTeachers` (npcs.js, maestros genéricos), `Stamina.spend(n)`, `Aim.mousePoint(game)`. `terrain-art.js` no pinta plataformas `earth`. `ui-icons.js`: ícono `earth`. `controls.js`: acción "Tierra" (Q / V) y fila de mando RT; ataque con mando = X · RB. `main.js`: RT → `earth`.
- Guardado `ruben_tierra_v1` { learned, mine }; "Reiniciar juego" lo borra.
- `index.html`: `earth-power.js?v=1` y versiones nuevas de stamina, aim, npcs, terrain-art, ui-icons, controls, main, element-card, memories, quarry, levels-canteras, journal. `MAPA.md`, `AGENTS.md` (archivos de Claude) y `docs/LORE.md` actualizados.
- Verificado: `scripts/check-project.js` (0 errores) y playtest en navegador por script: antes de aprender, Q no hace nada y RT ataca; sin viento la maestra no enseña; con viento enseña tras 4 líneas → tarjeta de la Tierra; pilar sin apuntar y subida a la meseta de la sala 24; pilar con el ratón bajo Ruben lo eleva (ascensor) y desde ahí se llega al farol; un pilar lanza a un escarabajo (30 → 18 de vida); límite de 3, se hunden a los 12 s, se borran al cambiar de sala; la mina se abre (captura a mitad), se entra y se vuelve, la maestra cambia su despedida; "Continuar" tras recargar conserva Tierra y mina; "Reiniciar juego" las borra; caminar y cambiar de sala 0 → 1. Consola sin errores. **No probado:** mando físico (RT), stick derecho para apuntar y multijugador (el invitado no puede levantar pilares; los del anfitrión no se ven en los demás).

## Enemigos nuevos: avispa y alacrán (Claude, 21/11, pedido del usuario) — Gemini: releé world.js, levels-expansion.js, levels-torre.js, levels-canteras.js, check-project.js e index.html del disco antes de guardar
- **Nuevo `js/enemies-plus.js`** (cargado justo después de `enemies.js`):
  - **`WaspEnemy` (avispa)** — hereda de `FlyingShadeEnemy`. Ronda a ~120 px de Ruben, por encima. Con línea de visión y a < 240 px: **preparación** (~0,6 s: tiembla, curva el aguijón, "!" naranja, zumbido que sube; apunta hasta los últimos 8 cuadros) → **dash** recto a 8,6 px/cuadro (estela amarilla, cuerpo estirado; golpe de 5) → recuperación. Si el dash choca contra pared/suelo queda **mareada** (~1,2 s, estrellitas). Pegarle corta la preparación o el dash. 24 de vida.
  - **`ScorpionEnemy` (alacrán)** — hereda de `CrawlerEnemy` (patrulla lenta, no cae por bordes). Con Ruben delante (≤ 34 px) arma la cola (cascabeleo, punta verde brillante, "!" verde) y **pica**: 3 de daño + **veneno**. Pegarle mientras arma la cola lo interrumpe. 40 de vida. Color según el bioma.
  - **`window.Poison`** `{ apply, cure, isPoisoned }`: 1 de vida por segundo durante ~4,5 s, **no mata** (deja a Ruben en 1). Barra de vida verde (`.hp-poison`, CSS inyectado), burbujas y tinte verde sobre Ruben. Lo cura beber una poción, morir o "Reiniciar juego". Aviso la primera vez.
- Colocados: avispas en las salas 2, 4, 7, 8, 9, 10, 16, 18, 19, 20 y 24; alacranes en 5, 6, 8, 9, 17, 21, 22 (×2), 23 y 24 (reemplazan polillas/escarabajos sueltos). Helpers `wasp(x, y)` y `scorpion(x, top, patrulla)` en los archivos de niveles.
- `scripts/check-project.js` carga `enemies-plus.js` en la simulación. `MAPA.md` y `AGENTS.md` (archivos de Claude) actualizados.
- Verificado: `check-project.js` (0 errores) y playtest en navegador: ciclo completo de la avispa (ronda → preparación → dash → recuperación) en la sala 2; el alacrán arma la cola y pica (20 → 17 + veneno, que baja 1 por segundo); la poción cura el veneno y quita la barra verde; capturas de todas las poses; caminar, saltar y cambiar de sala 0 → 1. Consola sin errores. **No probado:** multijugador (las clases se resuelven por nombre igual que las originales) ni mando físico.
- (21/11, pedido del usuario: "comprueba el multiplayer") **Arreglos de red para la avispa y el alacrán** — Gemini: releé multiplayer.js, enemies-plus.js e index.html del disco antes de guardar.
  - Problema 1: el invitado solo recibía posición y vida, así que no veía la preparación de la avispa ni la cola armada del alacrán (la avispa lo embestía sin aviso). Ahora `multiplayer.js` manda un campo extra por enemigo (`s[8]`): lo que devuelva `e.netState()`, y el invitado lo aplica con `e.applyNetState()`. Cualquier clase futura puede usarlo; las que no lo tienen mandan 0 (compatible).
  - Problema 2: la picadura nunca envenenaba al invitado y el dash de la avispa nunca lo lastimaba: en el anfitrión el blanco es el "fantasma" del invitado (sin vida), y en la pantalla del invitado la avispa llega con retraso y rebota antes de tocarlo. Ahora el alacrán del invitado anima la cola con el estado del anfitrión y calcula la picadura contra su propio Ruben; la avispa del anfitrión avisa por red a quién golpeó (`netHitSeq` + id del jugador) y ese invitado se aplica el daño (5 en dash, 3 rozando).
  - El alacrán del anfitrión también pica al Ruben del anfitrión aunque esté persiguiendo a un invitado.
  - `index.html`: `enemies-plus.js?v=3`, `multiplayer.js?v=9`.
  - Verificado con dos pestañas conectadas por PeerJS (anfitrión + invitado, sala 22 y sala 2): el invitado ve al alacrán armar la cola y picar (20 → 17 + veneno); ve la preparación, el aguijón curvado y la estela del dash de la avispa; los dashes le quitan 5 (3 rozando); un invitado mata a una avispa y muere también en el anfitrión. Consola sin errores en las dos. **No probado:** 3-4 jugadores, ni en dos computadoras distintas (solo dos pestañas en la misma máquina).

## Menú de controles: botones del mando reasignables y poción con mando (Claude, 21/11, pedido del usuario) — Gemini: releé controls.js, menu-nav.js, potions.js, main.js e index.html del disco antes de guardar
- Problema: en el menú de controles, con el mando, elegir una casilla con A quedaba esperando una **tecla** (el mando no podía hacer nada salvo cancelar), y la columna "Mando" era texto fijo. En mandos no estándar ("modo compatibilidad") LB no siempre es el botón 4, así que la poción podía quedar sin botón.
- `js/controls.js`: los botones del mando de **Saltar, Atacar, Agarrar, Poción, Interactuar y Tierra** se reasignan desde la columna "Mando" (clic o A → "Pulsa botón..." → se pulsa el botón nuevo; Start o Esc cancelan). Si el botón ya era de otra acción, se intercambian. No se pueden usar L2, Select, Start, L3, R3 ni la cruceta (otros módulos los leen directo) en mandos estándar. Se guarda en `ruben_game_pad_v1`; "Restablecer por defecto" vuelve a A/X·RB/B/LB/Y/RT. API: `getPadMap()`, `getPadDisplay(acción)`, `setPadBinding(acción, botón)`.
- `js/menu-nav.js`: mientras se espera un botón, el primero que se pulse se asigna. `js/main.js`: el mando usa `controlsManager.getPadMap()` (antes `PAD_BUTTONS` fijo, que queda de respaldo).
- `js/potions.js`: el HUD de la poción muestra el botón del mando (LB) si lo último que se usó fue el mando, y la tecla (R) si fue teclado/ratón.
- `index.html`: texto de instrucciones del menú y `controls.js?v=13`, `menu-nav.js?v=5`, `potions.js?v=3`, `main.js?v=19`.
- Verificado: `check-project.js` (0 errores) y playtest en navegador con un mando simulado: LB bebe la poción (5 → 4) y el HUD pasa de R a LB y vuelve a R al tocar el teclado; en el menú, A en una casilla de mando espera botón, Y la asigna e intercambia con Interactuar, Select se rechaza, Start cancela, B cierra; con la poción en Y, Y bebe y LB ya no; A en una casilla de teclado espera tecla y B cancela; restablecer vuelve a LB; caminar con el stick y cambiar de sala 0 → 1. **No probado:** mando físico real ni mandos no estándar (los nombres salen como "Botón N").

## Tajo: golpes que no entraban (Claude, 22/11, pedido del usuario) — Gemini: releé player.js e index.html del disco antes de guardar
- Problema 1: el tajo solo revisaba la caja de golpe en el cuadro en que se apretaba el botón. Un enemigo que entraba un instante después (la avispa en su dash va a 8,6 px por cuadro) no recibía nada aunque la espada se viera atravesándolo.
- Problema 2: los enemigos quedan invulnerables 15 cuadros tras un golpe, pero el tajo más rápido es cada 12 cuadros (con ATK subido en el Diario). Ese segundo tajo hacía chispas y hit-stop pero no quitaba vida. Pasaba con todos los enemigos.
- `js/player.js`: el tajo golpea durante sus primeros 6 cuadros (`Player.SWING_ACTIVE_FRAMES`), con la caja siguiendo a Ruben. Cada enemigo recibe un solo golpe por tajo (`enemy.swingHitId`). Un tajo nuevo borra la invulnerabilidad que le queda al enemigo, porque el ritmo de la espada ya lo pone el propio tajo. Chispas, pogo, retroceso y hit-stop salen solo si el golpe realmente quitó vida, y una sola vez por tajo. La lógica pasó a `swingHitCheck(enemies)` (también vale para los intermediarios del multijugador, vía `enemy.real`).
- `index.html`: `player.js?v=16`.
- Verificado: `check-project.js` (0 errores). En el navegador, una avispa que entra en la caja 2 cuadros después del botón recibe 15. Tres tajos seguidos a ritmo máximo contra avispa, alacrán, escarabajo y polilla: los 3 pegan (antes el 2.º y el 3.º llegaban con 3 cuadros de invulnerabilidad y hacían 0). Caminar, saltar, atacar y cambiar de sala 0 → 1 sin errores. **No probado:** multijugador real.

## Tema del Atardecer: música original de las praderas (Claude, 22/11, pedido del usuario) — Gemini: releé index.html del disco antes de guardar
- El usuario quería usar un tema de DELTARUNE de YouTube. No se usó: la editorial (Materia Music) mantiene los reclamos sobre fangames que usan esa música. En su lugar, el usuario pidió un tema original con ese clima.
- `js/sunset-theme.js` (nuevo, de Claude): vals lento en Sol mayor (3/4, 80 bpm, 16 compases ≈ 36 s), flauta + bajo + arpa "um-pa-pa", sintetizado con el `AudioContext` de `soundManager`. Suena dos vueltas en salas de bioma `pradera` (la segunda con una campanita una octava arriba), descansa 40 s y repite. Fundido de salida al salir de las praderas, al entrar a la Laguna o al ocultar la pestaña. No toca `js/audio.js`: los arpegios sueltos de la pradera siguen debajo, en la misma tonalidad. API de prueba: `SunsetTheme.start() / stop() / isPlaying()`.
- `index.html`: `<script src="js/sunset-theme.js?v=1">` después de `sound-kit.js`.
- Verificado: `check-project.js` (0 errores). Render offline de la tanda: 72 s de audio, pico 0,10 (sin saturar). Playtest: arranca al empezar partida en las Praderas, caminar/saltar sin errores, se apaga al pasar al bosque (sala 4) y vuelve al regresar a la sala 0; consola sin errores.
- **Versión 2 (22/11, pedido del usuario: "más melódico y armonioso, más animado, con mucho más ritmo, pegadizo"):** `js/sunset-theme.js` reescrito como shuffle de los años 50 en Sol mayor (4/4 con swing, 116 bpm). Forma: intro de 2 compases + A A' B A' (≈ 70 s). La A tiene la progresión doo-wop (Sol–Mi m–Do–Re) con un estribillo que se repite, y la B pasa por Do–Sol–La7–Re7. Melodía + segunda voz en armonía (siempre una nota del acorde por debajo) + bajo saltarín con nota de paso + acordes a contratiempo + batería con escobillas (bombo, caja y platillo con swing). Una tanda y 30 s de descanso. Los golpes de ruido arrancan desde ganancia 0 (antes hacían chasquidos de una muestra). `index.html`: `sunset-theme.js?v=3`.
- Verificado (v2): `check-project.js` (0 errores). Render offline: 70 s, pico 0,19, sin chasquidos. Playtest: suena en las Praderas, caminar/saltar sin errores, se apaga en el bosque y vuelve en la sala 0; consola sin errores.

## Pixel art (Claude, 23/12, pedido del usuario: "que el juego sea en pixel art respetando el arte actual") — Gemini: releé main.js, code-art-engine.js, ui-icons.js, journal.js, element-card.js, world-map.js e index.html del disco antes de guardar
- **Nuevo `js/pixel-art.js`** y **`css/pixel-art.css`**: el arte se sigue dibujando igual (vectores, 960×540) y cada cuadro terminado se convierte a 480×270: contornos de tinta preservados, paleta fija de 93 colores sacada de las 25 salas a 6 horas del día, tramado solo en degradados lisos y letra de píxeles para los textos del canvas. WebGL (~1,3 ms por cuadro); sin WebGL, respaldo en 2D (más lento, un cuadro de cada dos).
- `js/main.js`: hook nuevo `onAfterRender`; `renderCamera()` y `renderSnapped()` alinean cámara y entidades a la cuadrícula para que no tiemblen.
- `js/code-art-engine.js`: las montañas y colinas avanzan de píxel en píxel y sus vértices están anclados al mundo (la silueta no cambia de forma al mover la cámara, también en el estilo clásico).
- `js/ui-icons.js`: cada ícono trae su versión de 12×12. Diario, mapa y tarjetas de elemento también se convierten.
- **OPCIONES → ESTILO** alterna entre pixel art y el dibujo original (se guarda en `ruben_estilo_v1`).
- `index.html`: tipografías Jersey 10 / Jersey 15 (Google Fonts), botón `btn-art-style`, versiones nuevas de los archivos tocados.
- Verificado: `check-project.js` (0 errores) y playtest en navegador: caminar, saltar, atacar, sala 0 → 1, muerte, clic para apuntar, salas de pradera, bosque, montaña, castillo y gruta de día y de noche, título, opciones, pausa, Diario, mapa, diálogo, tarjeta del Aire, cambio de estilo ida y vuelta, y sin WebGL. 300 cuadros caminando y saltando sin temblor de Ruben ni de la cámara. Consola sin errores. **No probado:** multijugador, mando físico ni celulares.

### Pixel art, segunda versión (Claude, 23/12, el usuario: "no se ve tanto pixel art, hacelo más bonito y con un estilo único para todo el juego") — Gemini: releé también player.js, enemies.js, enemies-plus.js, npcs.js, quarry.js, props.js, world.js y multiplayer.js
- Reemplaza lo dicho arriba: cuadrícula de **320×180** (celdas de 3 px), paleta de **64 colores** y un tratamiento de color común (`grade`: más vivo, sombras ciruela, luces doradas). Casi sin tramado.
- **Sprites:** Ruben, enemigos, vecinos, ovejas, piedras, llave y objetos pasan por `PixelArt.sprite()`: contorno de 1 píxel, luz arriba y sombra abajo. Ruben tiene cara de píxeles propia; ojos de bichos y vecinos con `PixelArt.eyes()`.
- **Interfaz:** un solo juego de marcos (madera con esquinas doradas, papel, botones y casilleros) en menús, diálogos, HUD, Diario, mapa y multijugador.
- El estilo "Dibujo" sigue igual que antes.
- Rendimiento: dibujar la sala más cargada (23) pasa de 2,3 a 5,9 ms por cuadro. Playtest de Claude: moverse, saltar, atacar, morir, cambiar de sala, hablar, ventanas, 23 salas de día y de noche. Sin probar: multijugador, mando y celular.

### Pixel art: más contraste entre fondo y plataformas (Claude, 23/12, el usuario: "le falta contraste entre el fondo y las plataformas, no se nota donde está mi personaje") — Gemini: releé code-art-engine.js, terrain-art.js, pixel-art.js, world.js, main.js, abyss.js e index.html del disco antes de guardar
- **Fondo:** `CodeArt.renderDepthVeil()` (nuevo) pone aire malva de día y azul de noche sobre la tierra lejana. La tierra del paisaje va hacia el malva para no repetir los ocres del terreno.
- **Terreno:** paleta propia por zona con pixel art (`PIXEL` en `terrain-art.js`) y `PixelArt.terrain()` (nuevo): contorno de tinta de 1 celda, filo claro donde se pisa, base oscura y sombra caída. Se calcula una vez por plataforma. Las alfombras del castillo llevan ribete dorado.
- **Personajes:** la luz de la hora los tiñe menos que al terreno. En las grutas la oscuridad quedó detrás de las plataformas.
- El estilo "Dibujo" no cambia.
- Medido en las 25 salas a 5 horas (1440 muestras, diferencia de color OKLab entre plataforma y fondo). Cuerpo de día, en el 10 % peor: 0,05 → 0,11. Borde de noche, mediana: 0,16 → 0,29. Al ocaso el promedio casi no cambia: ahí ayudan el contorno y la sombra, que la medida no cuenta.
- Verificado: `check-project.js` (0 errores), consola sin errores, caminar, saltar, atacar, sala 0 → 1, cambio de estilo, muros quebradizos y agua. El aire y los tintes cuestan hasta 0,6 ms por cuadro. **No probado:** multijugador, mando, celulares ni los pilares de la Tierra.

## Menús y acciones: revisión y arreglos (Claude, 23/12, pedido del usuario: "revisa si hay algún error al manejar los menús o acciones") — Gemini: releé main.js, menu-nav.js, controls.js, journal.js, multiplayer.js, room-shortcuts.js e index.html del disco antes de guardar
- **Teclado en los menús** (`menu-nav.js`, `handleKey`): en pausa y controles, Enter / flechas / Tab no hacían nada porque `main.js` los frenaba. Ahora flechas o WASD mueven, Tab pasa al siguiente y Enter / Espacio eligen. En el inicio, con partida guardada, la selección empieza en CONTINUAR (antes en NUEVA PARTIDA: dos Enter o dos A borraban todo).
- **Teclas mantenidas:** Esc abría y cerraba la pausa sin parar, I / Tab abría y cerraba el Diario, y Enter equipaba y quitaba. Ya no.
- **Teclas quitadas en Controles** (X, J, Z, K, E, Espacio) seguían actuando por un respaldo de `main.js`. El respaldo queda solo para cuando no hay `ControlsManager`.
- **Ctrl+R, Ctrl+F...** ya no beben pociones ni bloquean el atajo del navegador (salvo que Ctrl esté asignada a una acción).
- **Multijugador, al salir de una sala ajena:** el mundo del anfitrión pisaba la partida guardada propia, y si se salía desde la pausa el juego quedaba pausado encima del menú de inicio.
- Menores: "Restablecer por defecto" cancela la espera de tecla; la etiqueta del Diario en el HUD cambia al reasignar I; "Reiniciar sala" no repite el aviso de caída; Ñ asignada a una acción ya no abre el atajo de salas.
- Los cambios de `main.js` y los textos de `index.html` entraron en el commit 4ac1495 (de otra sesión).
- Verificado: `check-project.js` (0 errores), teclado, mando simulado por todos los menús, caminar, saltar, atacar y sala 0 → 1. Consola sin errores. **No probado:** mando físico, multijugador real (la salida del invitado se simuló), mantener Enter en EQUIPAR ni Ñ asignada.

## Juego a ventana llena y pantalla completa (Claude, 23/12, pedido del usuario: "haz que se vea en pantalla completa") — Gemini: releé style.css, pixel-art.js, ui-icons.js e index.html del disco antes de guardar
- `js/fullscreen.js` (nuevo): el juego, el HUD y los menús se agrandan juntos hasta ocupar la ventana, sin deformarse. Botón PANTALLA COMPLETA en el inicio y en la pausa. En Chrome y Edge, Esc sigue abriendo la pausa; para salir se usa el botón o se mantiene Esc.
- `js/pixel-art.js`: la conversión se hace a 320×180 y un segundo paso la agranda al tamaño exacto de la pantalla (píxeles parejos a cualquier medida). Medido: 0,8 ms por cuadro a 2137×1202.
- `css/style.css`: `#game-container` sin borde interior (el lienzo mide 960×540 justos) y pausa más compacta, para que entre el botón nuevo. `css/world-map.css`: el mapa ya no usa `vw`.
- Verificado: `check-project.js` (0 errores) y Edge real sin errores de consola: entrar y salir de pantalla completa, Esc, caminar, saltar, puntería del ratón, pausa, controles, Diario y mapa; ventanas de 800×450, 1280×1000, 1366×650, 1894×987, 2560×1300 y celular 844×390 simulado; estilo "Dibujo". **No probado:** mando físico (el navegador puede no aceptar la pantalla completa pedida con el mando: avisa que uses F11 o un clic), multijugador ni un celular real.

## Sala del Maestro del Agua: arreglos (Claude, 25/12, pedido del usuario) — Gemini: releé save-game.js, water-core.js, water-quest.js, npcs.js, levels-expansion.js, pixel-art.js e index.html del disco antes de guardar
- **Progreso:** las campanas y las macetas de la sala 12 se guardan (`save-game.js` → `WaterQuest.saveState / restoreState`). Si se sale a mitad de las macetas, al continuar la escena empieza de nuevo, con las campanas ya encendidas.
- **Maestro Arroyo:** con la esfera guiada pero sin las tres campanas de la laguna, manda a esas (`farewellUpgradedLake`), no a la del techo. Tocar antes la del techo avisa cuántas faltan.
- **Pixel art:** la cuerda de las campanas ocupa una celda justa (la de x 1800 no se veía). La paleta suma 2 verdes azulados (66 colores) y la laguna ya no sale gris; medido en las 25 salas a 3 horas: en las otras 24 cambia menos del 0,15 % de la imagen.
- Los rayos de luz del agua ya no se salen hacia la orilla (en los dos estilos). Al terminar las macetas, el cuadro de texto se cierra abajo, sin saltar arriba.
- Verificado: `check-project.js` (0 errores) y Edge sin errores de consola: caminar, saltar, sala 0 → 1, continuar con 3 campanas / a mitad de las macetas / con todo terminado, partida nueva limpia, estilo "Dibujo", día y noche. La esfera se acercó a las campanas y las macetas se llenaron por código. **No probado:** mando físico ni multijugador (el progreso de la laguna no se comparte entre jugadores, igual que antes).

## Pausa más simple, con submenú OPCIONES (Claude, 25/12, pedido del usuario: "hay como mucho aquí, no?") — Gemini: releé index.html, menu-nav.js, multiplayer.js, fullscreen.js, pixel-art.js, ui-icons.js y style.css del disco antes de guardar
- La pausa pasa de 8 a 5 botones: CONTINUAR, DIARIO, OPCIONES, REINICIAR SALA y MENÚ PRINCIPAL. En OPCIONES: controles, pantalla completa, estilo, multijugador, REINICIAR JUEGO (separado) y VOLVER.
- `js/pause-menu.js` (nuevo): OPCIONES es otra vista de la misma ventana, así que Controles y Multijugador vuelven a ella al cerrarse. Esc o B vuelven a la pausa; Start continúa la partida.
- El estilo se cambia desde OPCIONES y desde la ventana de controles (cualquier elemento con `data-art-style` muestra el estilo actual). Al abrir la pausa se oculta el aviso que hubiera en pantalla.
- Verificado: `check-project.js` (0 errores) y Edge sin errores de consola: todos los botones con ratón, recorrido completo con teclado y con mando simulado, caminar, saltar, ventanas de 800×450 y 1917×961. **No probado:** mando físico.

## MI MÚSICA: una canción de la PC como tema principal (Claude, 25/12, pedido del usuario) — Gemini: releé audio.js, sunset-theme.js, menu-nav.js, multiplayer.js, ui-icons.js, style.css e index.html del disco antes de guardar
- El usuario quería como tema principal una canción de otro juego (con derechos). Como el repo y la web son públicos, eligió que suene solo en su PC. **No agregar ese tipo de archivos a `sounds/`.**
- `js/my-music.js` (nuevo): pausa → OPCIONES → ELEGIR MI MÚSICA. El archivo queda en ese navegador (IndexedDB), se repite, se puede apagar (SÍ / NO) y CAMBIAR. Suena en el inicio y en todas las zonas menos la Laguna del Maestro. "Reiniciar juego" no la borra.
- `audio.js` (una línea en los arpegios) y `sunset-theme.js`: callan mientras suena la música del jugador.
- `menu-nav.js`: en la pausa, arriba / abajo ya no se saltean los botones que ocupan media fila.
- Verificado: `check-project.js` (0 errores) y Edge sin errores de consola, por servidor y con `file://`: elegir, archivo inválido, apagar y prender, recargar, CONTINUAR, reiniciar, Laguna ida y vuelta, repetición, teclado. **No probado:** el selector de archivos abierto a mano (se cargó por script), mando físico ni celulares.

## ESTADÍSTICAS del Diario más claras (Claude, 25/12, pedido del usuario: "la verdad no se entiende") — Gemini: releé journal.js, ui-icons.js, journal.css, pixel-art.css e index.html del disco antes de guardar
- Se quitó el radar. A la izquierda, lo que se puede equipar (con scroll propio); a la derecha, "ASÍ ESTÁ RUBEN": cinco filas con ícono, explicación corta, valor actual (daño por tajo, tajos por segundo, % de golpes bloqueados...), el bonus en verde y una barra (marrón = Ruben solo, verde = objetos). El objeto apuntado resalta la estadística que mejora.
- `STATS[id]` ahora es `{ name, help, icon }` (ya no existe `short`): "Ritmo" y "Veloc." pasan a "Velocidad de ataque" y "Velocidad", también en la pestaña OBJETOS. Los valores del juego no cambian.
- `ui-icons.js`: íconos nuevos `timer`, `shield`, `boot`, `reach`, `blade`.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: sin objetos, con uno y con los 11, equipar y cambiar de arma con teclado, los dos estilos, pestaña OBJETOS, caminar, saltar, atacar y cambiar de sala (por código). **No probado:** mando físico.

## Menos texto y fondos tranquilos (Claude, 25/12, pedido del usuario: "mucho texto que ocupa mucha pantalla por mucho tiempo" y "los fondos me agotan la vista") — Gemini: releé main.js, code-art-engine.js, pixel-art.js, memories.js, notes.js, npcs.js, water-quest.js, world.js, levels-*.js, style.css, pixel-art.css e index.html del disco antes de guardar
- **Textos:** el cuadro de diálogo va ABAJO, sobre la tierra, ancho y bajito (dos líneas como máximo). Los avisos van arriba, más chicos, y duran 2,4 s. Ya no existen `placeNotification()` ni `.notif-low`, ni el cuadro propio de la escena de las macetas.
- **Recuerdos:** dos líneas cortas (unos 9 s en total; antes más de 20). Interactuar pasa a la siguiente.
- **Notas:** campo opcional `corta` en `room.tablets`: es lo que sale en pantalla; el Diario muestra `text` completo. **Texto nuevo de más de 170 letras: agregale `corta`.** Otro ARRIBA cierra la nota. Se acortaron cinco frases de los maestros (Arroyo y Greda).
- **Fondos (solo pixel art; "Dibujo" sigue igual):** cielo de rosas y arenas (`calmSky`) en vez de naranjas y rojos vivos, pintado en franjas lisas (`fillRows`); sin rayos, líneas de luz, grano de papel, viñeta ni tramado, y casi nada titila. **No volver a poner degradados ni líneas de menos de 3 px en el fondo:** al pasar a la cuadrícula se parten en puntitos. La paleta suma 8 tonos apagados (74).
- Medido en todas las salas menos las grutas, a 5 horas, antes → después: celdas del fondo que cambian solas en 0,3 s, 0,6–2,9 % → 0,1–0,3 %; bordes, 4,7–7,8 % → 1,3–2,2 %. El contraste del cuerpo de las plataformas queda casi igual; el de la base baja en algunos casos (el peor, de noche: 0,13 → 0,08).
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: caminar, saltar, atacar, sala 0 → 1, leer y cerrar una nota, recuerdo completo, los dos estilos, cuatro zonas y una gruta. **No probado:** la escena de las macetas de punta a punta, mando físico ni multijugador.

## Las grutas ahora parecen grutas (Claude, 25/12, el usuario mandó captura: "¿es normal que se vea así?") — Gemini: releé code-art-engine.js, world.js, abyss.js, bg-continuity.js e index.html del disco antes de guardar
- **Qué pasaba:** en las salas 13, 14 y 15 (`room.abyss`) se veía detrás el paisaje de afuera oscurecido, con un sol gris, colinas y río. Además `bg-continuity.js` seguía mostrando la zona anterior durante 720 px después de caer.
- **Ahora:** `options.cave` en `CodeArt.renderBiomeBackground` dibuja `renderCave`: pared, rocas con estalactitas y rocas cercanas en tres colores lisos por zona (`CAVE`); el calabozo lleva arcos. Vale para los dos estilos. No hay fundido al entrar ni al salir. `renderDepthVeil` ya no recibe `cave`.
- `abyss.js`: en pixel art, el haz de luz y la boca del túnel son planos lisos, y la tabla de "SUPERFICIE" entra entera.
- Verificado en navegador, sin errores de consola: las tres grutas, caída real por un barranco, caminar, saltar, atacar, volver por el túnel y el estilo "Dibujo" (en la Gruta del Eco). **No probado:** mando físico ni multijugador.

## Los enemigos sueltan monedas en vez de rocas (Claude, 25/12, pedido del usuario) — Gemini: releé enemies.js, ui-icons.js e index.html del disco antes de guardar
- `js/coins.js` (nuevo): cada enemigo suelta de 12 a 21 monedas; cuantas más, más raro. De cada 20 enemigos, uno al azar da 21 seguro. Saltan, rebotan y vuelan solas a Ruben (no se pierden al cambiar de sala). El contador está al lado de las pociones y se guarda; "Reiniciar juego" lo pone en 0.
- `enemies.js`: `die()` ya no crea rocas. Todas las salas tienen piedras propias, así que los muros flojos se siguen pudiendo romper.
- **Todavía no hay en qué gastarlas.** Para una tienda: `Coins.total` y `Coins.spend(n)` (false si no alcanza).
- Verificado: `check-project.js` (0 errores), 400.000 tiradas (21 = 5 %, siempre una por tanda de 20) y navegador sin errores de consola: matar con la espada, los enemigos de todas las salas (por código), caminar, saltar, cambiar de sala con monedas en el aire, caída al vacío, muerte de Ruben, recargar y CONTINUAR, reiniciar, los dos estilos. **No probado:** multijugador (cada jugador debería recibir sus propias monedas).

## Volumen de música y de efectos (Claude, 25/12, pedido del usuario) — Gemini: releé audio.js, sound-kit.js, sunset-theme.js, my-music.js, menu-nav.js, ui-icons.js, style.css, index.html y MAPA.md del disco antes de guardar
- Dos barras, MÚSICA y EFECTOS (0 a 100 %, de a 10), en pausa → OPCIONES y en la ventana de controles (OPCIONES del inicio). Ratón: tocar o arrastrar. Teclado / mando: izquierda y derecha; Enter, A o tocar el nombre silencia y vuelve. Queda guardado en el navegador y "Reiniciar juego" no lo borra. 100 % = como sonaba antes.
- **Nada se conecta más a `ctx.destination`:** los efectos van a `soundManager.out('sfx')` y la música a `soundManager.out('music')`. Un sonido conectado directo ignoraría el volumen elegido.
- `js/volume.js` (nuevo) son solo las barras. Los botones de OPCIONES quedaron un poco más bajos para que entre todo.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: clic, arrastre, teclado, mando simulado, recargar, los dos estilos, caminar, saltar y cambiar de sala. Medido el sonido de salida al 100, 50 y 0 % (golpe, `SoundKit`, Laguna y tema del atardecer). **No probado:** mando físico ni celulares.

## Casa y tienda del Maestro Arroyo (Claude, 25/12, pedido del usuario) — Gemini: releé npcs.js, potions.js, master-home.js, levels-expansion.js e index.html del disco antes de guardar
- Al terminar el entrenamiento del agua (cuando florecen las tres macetas) se abre la puerta de su casa, en la sala 12. Se entra con Interactuar y se sale caminando a la izquierda. Antes, avisa que está cerrada.
- `js/master-shop.js` (nuevo): interior (**sala 25, id ocupado**) y tienda. Poción de cura: 45 monedas (`PRICE`), la misma que ya usaba Ruben. `Potions.add(n)` suma sin cortar las que están haciendo efecto.
- La despedida final de Arroyo en la laguna ahora invita a la casa.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: puerta cerrada, macetas de punta a punta (campanas y riego por código), entrar, salir, comprar, sin monedas suficientes, guardar y CONTINUAR adentro, reiniciar, mapa, pausa, saltar, beber, teclado, mando simulado y los dos estilos. **No probado:** mando físico ni multijugador (un invitado no puede abrir la puerta, porque el progreso de la laguna no se comparte; entra si el anfitrión la abre).

## Bolas de agua: cada lanzamiento llega más lejos y es más grande (Claude, 25/12, pedido del usuario) — Gemini: releé water-power.js, coop-elements.js, levels-expansion.js, MAPA.md e index.html del disco antes de guardar
- Cada lanzamiento ahora también da **alcance**, además de tamaño, y ya no se frena al conseguir la esfera guiada (+77 %): sigue hasta **+150 %**. Bola llena: de 311 px y radio 13 al empezar, a 747 px y radio 32 (unos 34 lanzamientos llenos). La esfera guiada no cambia.
- La campana del techo **pesa**: una bola lanzada no la hace sonar la primera vez (antes no llegaba; ahora sí llega). Sigue haciendo falta la esfera guiada.
- Contra el piso y las plataformas choca el centro de la bola (13 px como máximo): si no, una grande reventaría al salir de la mano.
- Multijugador: cada bola manda cuántos cuadros vuela (`s[8]`), así el compañero la ve llegar igual de lejos.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: 42 lanzamientos medidos, campanas de la laguna y del techo, tiro a ras del piso, enemigo a 400 px, caminar, saltar, cambiar de sala y recargar. **No probado:** multijugador ni mando físico.

## Movimiento parejo a 60 cuadros (Claude, 25/12, pedido del usuario: "en modo pixel art no siento que vaya a 60 fps") — Gemini: releé main.js, world.js, pixel-art.js, code-art-engine.js, terrain-art.js, master-home.js e index.html del disco antes de guardar
- **Causa:** la pantalla iba a 60, pero el ciclo sumaba restos de tiempo: 1 de cada 4 cuadros no movía nada y otro de cada 4 movía el doble. En pixel art se nota más porque todo salta de a 3 píxeles. Pasaba en los dos estilos.
- **`Game.takeSteps(dt)` (main.js):** si la pantalla es de ~60 Hz va un paso por cuadro; en otras frecuencias, el acumulador de siempre. Si no hubo paso, no se vuelve a dibujar. **No poner lógica que dependa de `accumulator`.**
- **Terreno:** `terrain-art.js` pinta todas las plataformas al entrar a la sala (`prepare`, 30-80 ms bajo el iris) y no cuando asoman, que daba un tirón al caminar.
- **Menos trabajo por cuadro, solo en pixel art:** el paisaje (`World.backdrop`), enemigos y piedras (`PixelArt.sprite(..., dueño)`) y el hogar del Maestro (`drawLayer`) se repintan cada dos cuadros; enemigos, piedras y hogar se siguen moviendo en todos. Ruben, plataformas y cámara van completos siempre. El río y el sol ya no usan `clip()` en pixel art: es muy lento en la placa.
- Medido (dibujo + placa, por cuadro): Portón 9,3 → 6,6 ms; Laguna 11,8 → 8,5; Murallas 11,4 → 8,0; Madriguera 8,4 → 7,1.
- **Para medir fps no usar el panel del navegador de Claude:** por momentos baja solo a 12 o a 1 fps. En Chrome aparte (1080p) el menú y las salas 1, 12 y 14 van a 60.
- Verificado: caminar, saltar, atacar, dañar a un enemigo, sala 0 → 1, molino, los dos estilos, sin errores. **No probado:** pantallas de más de 60 Hz reales (solo la cuenta de pasos a 30, 75 y 144), mando ni multijugador.

## La rueda y el tonel también dan agua (Claude, 25/12, captura del usuario: "No hay agua cerca" al lado de la rueda) — Gemini: releé water-power.js, levels-expansion.js, MAPA.md e index.html del disco antes de guardar
- El Dominio del Agua solo reconocía la laguna y los charcos. Ahora una sala puede declarar `springs: [{ x, y, w }]`: agua de un decorado (y = superficie), que no se agota ni tiene olas ni se puede nadar. **Si un decorado nuevo muestra agua, agregale su `spring`.**
- Sala 12: el estanque de la rueda hidráulica y el tonel de la casa. Sirven para la bola y para la esfera guiada.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: sacar agua desde 7 puntos de la sala (y el aviso "No hay agua cerca" sigue saliendo en el prado, lejos de todo), esfera guiada desde la rueda, llevar la bola caminando, saltar y cambiar de sala. **No probado:** multijugador ni mando físico.

## Al morir se pierde la mitad de las monedas (Claude, 25/12, pedido del usuario) — Gemini: releé coins.js, MAPA.md e index.html del disco antes de guardar
- `coins.js` mira `player.dead`: en el momento de morir (en combate o por caer al vacío) descuenta la mitad y lo guarda, así que cerrar el juego no lo evita. Si es impar, Ruben se queda con la moneda del medio (3 → 2; con 1 no pierde nada). Se le caen monedas y un "-N"; al reaparecer, el aviso dice cuántas perdió. No se recuperan.
- No es morir: caer a una gruta ni "Reiniciar sala" desde la pausa. Las monedas que todavía venían volando cuentan como suyas.
- Verificado: `check-project.js` (0 errores) y navegador: 126 → 63 → 32, con 3, 1 y 0 monedas, caída, monedas en el aire, el botín de los enemigos después de morir, caminar, saltar y cambiar de sala. **No probado:** multijugador ni mando físico.

## Fila de polillas en la Gruta del Eco (Claude, 26/12, pedido del usuario) — Gemini: releé abyss.js, MAPA.md e index.html del disco antes de guardar
- La primera gruta (sala 13) tiene 16 polillas en fila, de x 235 a 1935, para cruzarla casi entera rebotando con el tajo hacia abajo. Reemplazan a las 8 sueltas, que perseguían a Ruben y desarmaban la fila. Los escarabajos del piso siguen igual.
- `mothRow()` en `abyss.js`: son `FlyingShadeEnemy` comunes con `detectionRadius = 0` (no persiguen, vuelven a su lugar) y la misma fase de vuelo. Las 4 primeras suben desde el piso; el resto va a la misma altura, cada 115 px. Con el arma básica aguantan dos golpes. Tocarlas sin pegarles sigue haciendo daño.
- La nota de Angelo de la entrada ahora explica el truco.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: caída real por el barranco del bosque, cruce de punta a punta con 16 rebotes y sin daño (espada y alcance del bastón), con el golpe adelantado o atrasado unos 3 cuadros, vuelta de las polillas a su lugar, monedas al derrotarlas, saltar y salir por el túnel. **No probado:** multijugador, mando físico ni una persona jugándolo.

## Tarjeta de poder nuevo con escena animada (Claude, 26/12, pedido del usuario: "más resumido e intuitivo, como Hollow Knight") — Gemini: releé element-card.js, npcs.js, wind-pull.js, water-power.js, earth-power.js, aim.js, levels-expansion.js, levels-canteras.js, MAPA.md e index.html del disco antes de guardar
- La tarjeta ya no tiene emblema, párrafo ni tabla: nombre, una escena que se repite con Ruben usando el poder, una frase y las teclas. Cada tecla se ilumina cuando Ruben la usa en la escena. Muestra teclado o mando, no los dos.
- `js/power-demos.js` (nuevo): las cuatro escenas (viento, agua, esfera guiada, tierra). **Poder nuevo:** una entrada en `CARDS` (element-card.js) y otra en `DEMOS` con el mismo id.
- Se quitó la notificación que repetía lo mismo (queda en multijugador, donde la tarjeta no sale) y la explicación de teclas en la última línea de Arroyo y de Greda.
- Después de la última línea del maestro, el toque siguiente de Interactuar abre la tarjeta (antes había que alejarse).
- Verificado: `check-project.js` (0 errores) y Chrome aparte sin errores de consola: carta del viento, Arroyo y Greda hasta la tarjeta y el recuerdo, cerrar con Intro, clic, A y Start (mando simulado), teclas de mando, los dos estilos, caminar, saltar, cambiar de sala y reiniciar. **No probado:** mando físico ni multijugador.

## El viento ya no mancha el fondo (Claude, 26/12, pedido del usuario: "el fondo cambia y se ve raro") — Gemini: releé wind-pull.js, MAPA.md e index.html del disco antes de guardar
- **Causa (solo pixel art):** la bruma del viento eran seis círculos translúcidos con degradado. Al pasar a la paleta, el cielo, el río y las colinas de atrás cambiaban de color en discos.
- `pixelBand()` en `wind-pull.js`: en pixel art el viento son celdas enteras de color liso (corrientes, hojas o copos y remolino en la palma), sin bruma ni transparencias. Tampoco sale el anillo que le tapaba la cara a Ruben. El estilo "Dibujo" sigue igual. Vale también para el viento de otros jugadores y la escena de `power-demos.js`.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: jalar y soplar en pradera, bosque de noche, montaña, castillo y una gruta, atrapar una polilla, soltar, caminar, saltar, cambiar de sala y los dos estilos. **No probado:** multijugador ni mando físico.

## Versión a la vista: "alpha 0.0.2" (Claude, 26/12, pedido del usuario) — Gemini: releé style.css e index.html del disco antes de guardar
- Abajo a la derecha, en el menú y durante la partida; las ventanas la tapan. Es el texto de `#game-version` en `index.html`: **para cambiar de versión, editar solo eso.**
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: menú, partida, caminar, saltar, cambiar de sala y pantalla de 812×375. **No probado:** con los botones táctiles en pantalla.

## Controles táctiles: el juego se puede jugar en celular (Claude, 26/12, pedido del usuario) — Gemini: releé main.js, controls.js, aim.js, notes.js, world-map.js, element-card.js, ui-icons.js, MAPA.md e index.html del disco antes de guardar
- `js/touch-controls.js` + `css/touch-controls.css` (nuevos): stick a la izquierda (aparece donde se apoya el pulgar) y botones a la derecha: SALTAR, ATACAR, AGARRAR, USAR y POCIÓN; ATRAER, SOPLAR, AGUA, ESFERA y TIERRA salen al aprenderlos. Arrastrando desde un poder se apunta. Arriba: mapa, Diario y pausa. En PC no cambia nada.
- USAR también lee las notas de Angelo y se ilumina cuando hay algo cerca. Los carteles, avisos, notas y tarjetas nombran los botones en vez de las teclas.
- Vertical: aviso de girar el celular (se puede jugar igual). Al empezar pide pantalla completa y horizontal; al cambiar de aplicación se pausa solo (menos en multijugador).
- **Un `click` no llega si ya hay otro dedo apoyado:** para botones que se tocan jugando usar `pointerdown` / `pointerup`.
- Verificado: `check-project.js` (0 errores) y Chrome con toques simulados, sin errores de consola: caminar, saltar corto y largo, atacar hacia arriba, tres dedos a la vez, sala 0 → 1, leer y cerrar una nota, los cuatro poderes menos guiar la esfera, poción, mapa, Diario, pausa, girar, tableta, los dos estilos, y en PC teclado y clic como antes. **No probado:** teléfono real (rendimiento, iPhone, pantalla completa), multijugador ni guiar la esfera con el stick.

## Paisaje de fondo limpio en pixel art (Claude, 26/12, pedido del usuario: "si hay algún error en el pixel art de fondo, solucionalo") — Gemini: releé code-art-engine.js, pixel-art.js, world.js, MAPA.md e index.html del disco antes de guardar
- **Errores:** el velo en degradado (`renderDepthVeil`) cortaba montañas, colinas y sol en franjas, sobre todo de noche; había rayas sueltas de una celda en el cielo, planos que caían en el mismo tono y se fundían, copas de árboles flotando sin tronco, puntitos en los bordes, la luna a manchas o partida por una nube, sombras de plataformas verdosas o celestes, y árboles dobles al pasar de una zona a otra (en los dos estilos).
- **Ahora:** los colores del paisaje salen de una tabla fija por hora (`LAND`), las siluetas van en celdas enteras y el cielo en franjas de 5 filas o más. Las nubes pasan detrás del sol y la luna; la luna sale de atrás de las montañas. **Se quitó `CodeArt.renderDepthVeil`.** El estilo "Dibujo" queda igual (comparado píxel a píxel con la versión anterior: diferencias mínimas).
- Nuevo en `PixelArt`: `tone`, `toneGap` y `source` (ver MAPA.md).
- Cuesta menos que antes: 1,0-1,5 ms contra 1,6-2,1 ms por repintado.
- Verificado: `check-project.js` (0 errores) y navegador sin errores de consola: capturas de los cuatro biomas a 16 horas del día, las tres grutas y la casa del Maestro; caminar, saltar, cambiar de sala, el fundido de pradera a montaña y los dos estilos. **No probado:** multijugador ni navegadores sin WebGL.

## Limpieza chica: guardado y piezas de salas en un solo lugar, y prueba automática (Claude, 26/12, pedido del usuario) — Gemini: releé animation-registry.js, coins.js, stamina.js, journal.js, save-game.js, wind-pull.js, water-power.js, earth-power.js, memories.js, element-card.js, abyss.js, levels-*.js, AGENTS.md, MAPA.md e index.html del disco antes de guardar
- El juego se comporta igual. Las partidas guardadas siguen sirviendo: mismos nombres y mismos datos.
- `js/progress.js` (nuevo): todo el progreso se lee, escribe y borra ahí. **Para guardar algo nuevo: una entrada en `KEYS`, no `localStorage` directo.** "Reiniciar juego" lo borra solo.
- `js/room-kit.js` (nuevo): `ground`, `ruin`, `crawler`, `stone`... estaban copiados en 4 archivos. Una sala nueva los toma de `window.RoomKit`.
- `animation-registry.js`: se quitó el respaldo que envolvía `game.update` para un `main.js` viejo; ya no se usaba.
- `scripts/play-test.js` (nuevo): juega solo en unos 12 s. Ver MAPA.md → "Pruebas".
- Verificado: `check-project.js` (0 errores), `play-test.js` con los mismos resultados antes y después, y las 26 salas idénticas dato por dato (plataformas, enemigos y piedras). **No probado:** multijugador, mando ni táctil.

## Cartas de Angelo: puntos de guardado con flashbacks (Claude, 27/12, pedido del usuario) — Gemini: releé main.js, world.js, player.js, notes.js, journal.js, memories.js, save-game.js, progress.js, controls.js, abyss.js, multiplayer.js, levels-*.js, MAPA.md, docs/LORE.md e index.html del disco antes de guardar
- **8 cartas** en 25 salas (1, 4, 6, 8, 10, 17, 21, 24); cada una dice hacia dónde siguió Angelo. Las demás notas pasaron a carteles de madera o inscripciones, o se quitaron.
- Leer una carta guarda ahí. **Cambia la muerte:** antes se reaparecía en la misma sala; ahora, en la última carta leída (en multijugador, igual que antes). Lo juntado no se pierde. Las partidas viejas siguen donde estaban.
- La primera lectura trae un flashback. El de la sala 1 da el viento al terminar (reemplaza al recuerdo de `memories.js`). Esc lo salta; Intro, interactuar, A o un toque pasan la línea.
- `js/flashbacks.js` y `js/flashback-scenes.js` (nuevos). Cómo sumar una carta: MAPA.md → "Cartas de Angelo".
- Tres enemigos (salas 1, 6 y 17) se corrieron para que no ataquen al reaparecer, y la protección al reaparecer pasó de 1 a 2 segundos.
- Verificado: `check-project.js` (0 errores), `play-test.js` (con controles nuevos para cartas, flashbacks y muerte) y Chrome en tiempo real sin errores de consola: carta 1 completa hasta la tarjeta del viento, la del puente saltada con Esc, las 8 escenas en los dos estilos y reaparecer en las 8 cartas sin recibir golpes en 8 segundos. **No probado:** multijugador, mando, táctil ni cómo suena.

## Tobías es el Maestro del Viento, y el jefe Terrón (Claude, 27/12, pedido del usuario) — Gemini: releé levels-expansion.js, wind-pull.js, water-power.js, earth-power.js, stamina.js, multiplayer.js, element-card.js, power-demos.js, memories.js, flashback-scenes.js, progress.js, MAPA.md, docs/LORE.md e index.html del disco antes de guardar
- La sala 11 vuelve a tener acceso: Laguna (12) → 26 Cañada → 27 Barrizal (carta: guarda antes del jefe) → 28 Terrón → 29 Quebrada → 30 Prado → 11 Tobías. Se quitaron el techo de la 11 y su salida rota a la sala 1. **Ids 26-30 ocupados.**
- `js/boss-terron.js`: se vence a golpes (contra la pared se marea y el golpe entra entero) o sin espada (agua ablanda el barro, soplar se lo arranca). Vencido no vuelve.
- `js/wind-glide.js`: Tobías enseña a **planear**. Si el viento no está aprendido, manda a leer la carta de la sala 1. Un emblema de la sala 29 solo se alcanza planeando.
- Para otro jefe: `heavy`, `onWater` y `harmless` (MAPA.md → `boss-terron.js`).
- Verificado: `check-project.js` (0 errores), `play-test.js` (con controles nuevos: jefe de las dos maneras y planeo) y Chrome sin errores de consola: el camino 12 → 11 caminando, las raíces, Tobías con y sin viento hasta la tarjeta, la carta 30 segundos sin que nadie la alcance, capturas de los dos estilos y la copia de red del jefe. **No probado:** una persona jugándolo (dificultad), multijugador real, mando, táctil ni cómo suena.

## De la carta del viento directo a su tarjeta (Claude, 27/12, pedido del usuario) — Gemini: releé flashbacks.js, MAPA.md e index.html del disco antes de guardar
- **Error:** al terminar el flashback de la sala 1 el juego se despausaba con la carta abierta; Ruben se movía un momento y, al alejarse, saltaba la tarjeta del poder.
- **Ahora:** esa carta se lee en pausa (aviso "[Intro para seguir]"; sola pasa a los 13 s) y de ahí se abre la tarjeta. "Partida guardada" sale al cerrarla. Las demás cartas, igual que antes.
- Verificado: `check-project.js` (0 errores), `play-test.js` (con un control nuevo: una dirección apretada no mueve a Ruben entre la carta y la tarjeta) y navegador en tiempo real pasando la carta con un clic, sin errores de consola. **No probado:** mando ni táctil.

## Versión a la vista: "alpha 0.0.3" (Claude, 27/12, pedido del usuario)
- Reemplaza a "alpha 0.0.2" (y a un "kas 0.0.3" que fue un error de tipeo) en `#game-version` (`index.html`).

## Angelo es una sombra en los flashbacks (Claude, 27/12, pedido del usuario) — Gemini: releé flashback-scenes.js, docs/LORE.md e index.html del disco antes de guardar
- En todos los flashbacks Angelo se ve como una forma negra y difusa, sin cara ni ropa: Ruben se olvidó de cómo era. **No dibujarle cara ni colores en un recuerdo.** Una escena nueva ya lo dibuja así (`shadow()`).
- La última línea de la carta del farol decía que Ruben "lo recuerda entero"; ahora dice que la cara de Angelo, todavía no.
- Verificado: `check-project.js`, `play-test.js` y capturas de las 9 escenas en los dos estilos, sin errores de consola. **No probado:** celular.

## Terrón y Tobías pasan a la Montaña Gris (Claude, 27/12, pedido del usuario) — Gemini: releé levels-expansion.js, levels-viento.js, progress.js, save-game.js, boss-terron.js, MAPA.md, docs/LORE.md, GDD.md e index.html del disco antes de guardar
- Ya no se conectan con la Laguna (12). Camino nuevo: 6 Senda → 28 Cornisa → 27 Barrizal (carta) → **7 Terrón** → 8 Puente → 9. Del Puente se sube por un hueco del techo a **11 Tobías**, y de ahí siguen 30 Prado y 29 Quebrada (emblema del planeo).
- **Cambio de números:** la Cornisa era la 7 y ahora es la 28; la guarida era la 28 y ahora es la 7. `progress.js` pasa solo las partidas guardadas en la vieja 7.
- Terrón queda en el camino principal: hay que vencerlo para llegar al castillo.
- La Cañada (26) sigue al este de la Laguna, como rincón sin salida con su emblema. La carta de Terrón y los carteles cuentan el camino nuevo.
- De paso: con CONTINUAR volvían a aparecer los objetos ya juntados. Arreglado en `save-game.js`.
- Verificado: `check-project.js` (0 errores), `play-test.js` (con controles nuevos: conexiones, subir del Puente a la Hondonada y bajar, partida guardada en la vieja 7) y navegador sin errores de consola: capturas de 7, 8, 11 y 27 y el mapa del reino. **No probado:** una persona jugando el camino entero (dificultad), multijugador, mando ni táctil.

## Cartas y flashbacks con mando (Claude, 27/12, pedido del usuario) — Gemini: releé flashbacks.js, controls.js, play-test.js e index.html del disco antes de guardar
- En un recuerdo, A/B/X/Y pasan la línea y **Start lo salta** (antes solo se podía con Esc). El cartel de arriba y el de la carta muestran los botones del mando si es lo último que se usó. Fila nueva en el menú de controles.
- `play-test.js` lo prueba con un mando simulado (`navigator.getGamepads` + `pollGamepad`): leer con el stick, pasar líneas, saltar y pausar.
- **No probado:** un mando físico, ni mandos no estándar.

## La vara larga se obtiene al caer a la Gruta del Eco (Claude, 27/12, pedido del usuario) — Gemini: releé abyss.js, play-test.js e index.html del disco antes de guardar
- El Bastón del Ermitaño (sala 13) estaba en una plataforma a mitad de la gruta; ahora está justo donde cae Ruben y se junta al tocar el piso. Se sigue equipando desde el Diario. La plataforma queda, sin objeto.
- Como el bastón ya no se puede dejar atrás, la segunda caída siempre lleva a la Madriguera (14).
- Verificado: `check-project.js` (0 errores), `play-test.js` (con un control nuevo: caer por el foso de la sala 22) y capturas en el navegador sin errores de consola. **No probado:** multijugador.

## Pixel art nítido y con más detalle (Claude, 30/12, el usuario: "el pixel art se ve borroso, no se entiende") — Gemini: releé pixel-art.js, code-art-engine.js, player.js, npcs.js, coins.js, wind-pull.js, flashback-scenes.js, journal.js, element-card.js, world-map.js, MAPA.md e index.html del disco antes de guardar
- **Borroso:** al agrandar a la ventana se mezclaban los bordes de las celdas vecinas cuando la medida no era múltiplo justo (casi siempre). Ahora cada píxel de la pantalla toma una sola celda. A cambio, según la ventana, algunas celdas miden un píxel de pantalla más que otras.
- **No se entendía:** la cuadrícula pasa de 320×180 a **480×270** (`PixelArt.CELL` = 2). Se distinguen caras, manos, engranajes, flores y tejas. **No escribir 3 a mano para una celda:** usar `PixelArt.CELL` y `snap()`.
- Rehechos para la cuadrícula nueva: ojos de Ruben, bichos y vecinos, monedas, cartel de "Hablar", aves, troncos, hojas del viento y la sombra de Angelo. La hoja de la espada ya no sale partida. Se quitó la letra chica de 3×5: la normal ahora entra. El estilo "Dibujo" no cambia.
- Medido (dibujo + placa, por cuadro): sala 1, 8,2 → 6,8 ms; sala 12, 7,7 → 7,6; sala 14, 6,8 → 6,7. Cargar una sala tarda igual.
- Verificado: `check-project.js` (0 errores), `play-test.js` y capturas en Chrome sin errores de consola: 12 salas, de día y de noche, mapa, Diario, dos flashbacks, espada y ataque, en 1920×969 y 1366×650. **No probado:** multijugador, mando, celulares ni navegadores sin WebGL a mano.

## Pestaña OBJETOS como pantalla de equipo (Claude, 30/12, el usuario: "no me convence este seleccionador de armas, hacelo más de videojuego") — Gemini: releé journal.js, journal.css, pixel-art.css, play-test.js, AGENTS.md, MAPA.md e index.html del disco antes de guardar
- Se quitó el splash art. Ahora: a la izquierda Ruben probando lo elegido (`js/gear-stage.js`, nuevo) y sus ranuras; en el medio la mochila por tipo, con "E" en lo equipado; a la derecha la ficha con lo que sube (verde) y baja (rojo) antes de equipar.
- La **Espada de Ruben** figura como un arma más (`'espada'`): no se guarda, es no tener otra arma. No está en `EQUIP`.
- Pasar el ratón ya no cambia lo elegido (de camino a EQUIPAR se elegía otra cosa): clic elige, doble clic equipa. Con mando y teclado siguen los dos pasos; al abrir se empieza en lo elegido y → al final de la fila va a EQUIPAR.
- Objeto nuevo: su id también en `BAG` (`journal.js`), que define el bolsillo donde aparece.
- Los valores del juego y las partidas guardadas no cambian.
- Verificado: `check-project.js` (0 errores), `play-test.js` (con un control nuevo) y Chrome sin errores de consola: ratón, teclado, mando simulado, ranuras llenas y capturas en los dos estilos. **No probado:** mando físico, celulares ni multijugador.

## Los diálogos ya no pasan solos y van a ritmo parejo (Claude, 30/12, pedido del usuario) — Gemini: releé main.js, controls.js, flashbacks.js, flashback-scenes.js, memories.js, notes.js, npcs.js, water-quest.js, style.css, play-test.js, MAPA.md e index.html del disco antes de guardar
- **Qué pasaba:** en los recuerdos cada línea se iba por tiempo, y daba para leer entre 5 y 26 letras por segundo según la línea. El texto se escribía a 83 letras por segundo. Un toque justo al terminar de escribirse se salteaba la línea. Con un vecino, alejarse a mitad de la charla se comía una línea. Y un paso alcanzaba para cerrar un cartel.
- **Ahora:** ninguna línea pasa sola (flashbacks, recuerdos de poderes, macetas y cartas después del recuerdo): esperan con el botón y ▼ en la esquina del cuadro. Todo se escribe a 45 letras por segundo, con respiro en comas y puntos. Los vecinos retoman la línea que quedó sin pasar, y al terminar la charla el toque cierra el cuadro.
- Única excepción: si ya se regaron las tres macetas y no se pasó la primera frase, sigue a los 10 s para no trabar la escena.
- Para textos nuevos: MAPA.md → "Textos". Las líneas de `flashback-scenes.js` ya no llevan cuadros mínimos.
- Verificado: `check-project.js` (0 errores), `play-test.js` (con un control nuevo) y navegador sin errores de consola: vecino, flashback, carta, Maestro del Agua completo, macetas, tienda y capturas en los dos estilos y con botones táctiles. **No probado:** mando físico, un celular de verdad ni multijugador.

## Tres pociones, se elige cuál beber en la pausa y ya no hay aviso al usarlas (Claude, 30/12, pedido del usuario) — Gemini: releé potions.js, potions.css, master-shop.js, master-shop.css, style.css, player.js, journal.js, controls.js, enemies-plus.js, save-game.js, touch-controls.js, ui-icons.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- Beber una poción ya no muestra ningún cartel: sonido, chispas y el casillero del HUD, con una rayita que se acorta mientras dura. Sin pociones, el casillero tiembla.
- **Nuevas**, en la tienda de Arroyo: *Cura fuerte* (+2 cada 1,5 s durante 9 s, 80 monedas) y *Energizante* (tajos ×1,6 y velocidad ×1,25 durante 20 s, 60 monedas). La de cura sigue igual y es la única que se tiene al empezar.
- **POCIÓN RÁPIDA** en el menú de pausa elige cuál bebe la tecla (R / H, LB). Se guarda con la partida; las partidas de antes conservan sus pociones.
- El tajo dura como mucho lo que el tiempo entre tajos (`Player.SWING_FRAMES`): solo cambia con el energizante.
- `play-test.js`: control nuevo de pociones y tienda, y las cartas y los diálogos en partes propias para que termine antes.
- Verificado: `check-project.js` (0 errores), `play-test.js` y navegador: pausa con teclado, tienda y HUD en pixel art. **No probado:** mando físico, celulares, multijugador, ni si el energizante permite saltar algún hueco pensado para más adelante.

## El impulso se conserva al cambiar de sala (Claude, 30/12, pedido del usuario) — Gemini: releé main.js, abyss.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- **Qué pasaba:** al cruzar una salida la velocidad volvía a 0 y, si Ruben iba saltando, aparecía en el piso.
- **Ahora:** sigue con la velocidad que traía y, por los costados, a la misma altura: el salto continúa del otro lado. Si a esa altura hay algo sólido, aparece justo debajo. Las caídas (huecos y grutas) siguen a la velocidad que traían.
- Igual que antes: la animación de llegada a las salas de arriba, el túnel de vuelta de las grutas y el punto de reaparición. Ver MAPA.md → "Cruzar una salida conserva el impulso".
- Verificado: `check-project.js` (0 errores), `play-test.js` (parte nueva: todas las salidas de costado a cinco alturas y las de caída) y navegador con teclado, sin errores de consola. **No probado:** multijugador, mando físico ni celulares.

## Las pociones se eligen en el Diario → OBJETOS, no en la pausa (Claude, 30/12, pedido del usuario) — Gemini: releé journal.js, journal.css, potions.js, potions.css, ui-icons.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- Se quitó la fila POCIÓN RÁPIDA del menú de pausa, que vuelve a su tamaño de antes.
- **OBJETOS** tiene un bolsillo POCIONES, con la cantidad de cada una, y una cuarta ranura, POCIÓN: la equipada es la que bebe la tecla (R / H, LB). Se equipa igual que un arma. La ficha dice qué hace, cuánto dura y con qué tecla se bebe.
- Se ven las pociones que se tienen y la equipada, aunque quede en 0. La cantidad y la elección las sigue guardando `Potions`, no el diario.
- El Diario es 24 px más alto y las casillas de la mochila miden 46 px para que entre el bolsillo nuevo.
- Verificado: `check-project.js` (0 errores), `play-test.js` y navegador: teclado, doble clic, mando simulado y capturas en los dos estilos. **No probado:** mando físico, celulares ni multijugador.

## Primera sala alta y ramas que se atraviesan (Claude, 31/12, pedido del usuario) — Gemini: releé enemies.js, player.js, main.js, world.js, room-kit.js, terrain-art.js, levels-expansion.js, wind-pull.js, water-power.js, coop-elements.js, coins.js, play-test.js, AGENTS.md, MAPA.md e index.html del disco antes de guardar
- **Sala 31, Pozo de las Raíces** (`js/levels-raices.js`, nuevo): tres pantallas de alto, al este de las Raíces del Roble Viejo (5), pasando el muro de raíces. Se baja y se vuelve trepando; dos emblemas. Es opcional: no cambia el camino principal.
- **Ramas** (`RoomKit.branch`): se atraviesan desde abajo; Abajo + saltar baja. En piso firme, Abajo + saltar sigue siendo un salto.
- Cómo hacer otra sala alta y qué respetar al chocar con plataformas: MAPA.md → "Salas altas y ramas que se atraviesan".
- De paso: las piedras desaparecían al pasar de y = 1000; ahora depende del alto de la sala.
- Verificado: `check-project.js` (0 errores), `play-test.js` (parte nueva: entrar, trepar todo, bajar por una rama, volver) y Chrome en tiempo real con teclado, sin errores de consola; capturas en los dos estilos y el mapa del reino. **No probado:** una persona jugándola (dificultad), mando, táctil, multijugador, ni viento, agua y tierra dentro del pozo.

## Los Emblemas del Reino mejoran a Ruben (Claude, 31/12, pedido del usuario) — Gemini: releé journal.js, stamina.js, main.js, journal.css, style.css, play-test.js, MAPA.md e index.html del disco antes de guardar
- Antes solo sumaban a un contador. Ahora cada 4 dan una mejora para siempre: 4 vida +4, 8 energía +25%, 12 tercer recuerdo equipado, 16 vida +4, 20 energía +25%, 24 vida +8. Al ganarla, Ruben queda con la vida llena.
- Los valores están en `RANKS` (`journal.js`). No cambia el formato de guardado: se cuentan los emblemas, así que las partidas de antes reciben lo que ya juntaron.
- Diario → OBJETOS: la ficha del emblema lista las mejoras; la tercera ranura de recuerdo se ve cerrada, con un 12. La barra de vida se alarga y sigue teniendo una marca cada 4 puntos.
- Sala nueva con emblemas: suman al total del Diario, pero la última mejora sigue en 24 (agregar una fila a `RANKS` si hace falta).
- Verificado: `check-project.js` (0 errores), `play-test.js` (parte nueva: juntar los 24, equipar tres recuerdos, CONTINUAR y reiniciar) y navegador sin errores de consola, con capturas en los dos estilos. **No probado:** una persona jugándolo (si Terrón queda fácil con más vida), mando físico, celulares ni multijugador.

## Caminos que se abren con los poderes (Claude, 31/12, pedido del usuario) — Gemini: releé world.js, levels-expansion.js, wind-glide.js, player.js, journal.js, terrain-art.js, progress.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- Tres lugares de salas viejas que se ven desde la primera visita y se alcanzan volviendo con un poder. Todos opcionales: no cambian el camino principal.
  - **Viento:** corriente de aire en el Bosque de los Susurros (3). Planeando se sube a la sala nueva **32, Copas de los Susurros**: dos emblemas y la **Pluma de Halcón** (amuleto, velocidad +20%).
  - **Agua:** armería en las Murallas del Castillo (9). Una bola de agua en la rueda abre la reja para siempre: un emblema y la **Espada del Rey** (arma, daño +35%).
  - **Tierra:** repisa alta en la primera pradera (0), con un emblema. Hace falta un pilar.
- Emblemas: de 24 a 28. Mejora nueva en 28: daño +20% (`RANKS`).
- Cómo poner corrientes y compuertas en otra sala: encabezado de `js/power-paths.js`. El guardado suma una clave propia (`caminos`); los formatos de antes no cambian.
- Verificado: `check-project.js` (0 errores), `play-test.js` (parte nueva: sin el poder no se llega, con el poder sí, CONTINUAR y reiniciar) y navegador sin errores de consola, con capturas en los dos estilos y el mapa. **No probado:** una persona jugándolo, mando físico, celulares ni multijugador (cada jugador guarda su propia reja).

## Pisos flojos, plataformas móviles y pinches (Claude, 31/12, pedido del usuario) — Gemini: releé room-kit.js, terrain-art.js, levels-expansion.js, levels-torre.js, levels-canteras.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- **Piso flojo:** tiembla al pisarlo, se cae y vuelve a los 2,5 s. **Plataforma móvil:** lleva a Ruben; los puntitos muestran su recorrido. **Pinches:** 4 de vida y rebote hacia afuera; el tajo hacia abajo rebota en ellos y también lastiman a los enemigos.
- Dónde: Claro de las Luciérnagas (4), Puente (8), Galería (16), Escalera (18), Adarve (20), Terrazas (22) y Cornisa (28). En la 16 y la 22 los fosos se ensancharon: ya no se pasan de un solo salto. Se corrieron algunas ruinas, enemigos y piedras para hacer lugar.
- Para otra sala: `RoomKit.crumble / mover` y `room.spikes`; medidas y cuidados en el encabezado de `js/hazards.js`.
- `play-test.js` abre hasta cinco navegadores a la vez en lugar de uno por parte: con catorce la PC se atascaba y la prueba se cortaba.
- Verificado: `check-project.js` (0 errores), `play-test.js` (parte nueva: cruzar esas salas sin poderes ni daño, casi todas de ida y de vuelta) y navegador sin errores de consola, con capturas en los dos estilos. **No probado:** una persona jugándolo (dificultad), mando físico, celulares ni multijugador (cada jugador ve las plataformas móviles y los pisos flojos según su propio reloj).

## Tres enemigos que piden ingenio (Claude, 31/12, pedido del usuario) — Gemini: releé world.js, room-kit.js, los levels-*.js, wind-pull.js, main.js, check-project.js, play-test.js, MAPA.md e index.html del disco antes de guardar
- **Escudero** (salas 3, 6, 9, 20 y 29): para de frente la espada y las piedras. El viento le arranca el escudo, que después se levanta y se tira. También se le pega por la espalda, desde arriba o mojado.
- **Sapo** (5, 26, 27 y 31): escupe un cascote en arco (3 de vida); con la espada o soplando vuelve y lo vence.
- **Armadura vacía** (castillo: 9, 10, 16, 18 y 19): duerme como un adorno, despierta de cerca y da un mazazo (5). Vencida queda en pedazos 4 segundos y se rearma con 30 de vida si no se la remata (espada, piedra o viento).
- Reemplazan a escarabajos que ya estaban; solo se sumó uno, el sapo de la 5. Todo en `js/enemies-wit.js`.
- Verificado: `check-project.js` (0 errores), `play-test.js` completo (parte nueva `wits`: cada forma de vencerlos con las teclas, la copia que ve el invitado, y que ninguno se cae en sus salas) y capturas en los dos estilos sin errores de consola. **No probado:** una persona jugándolo (dificultad), cómo suenan, mando físico, celulares ni una partida multijugador real.
