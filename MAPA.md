# MAPA del código — cómo se enganchan los módulos

Este archivo describe **cómo está armado el juego hoy** (no es un historial: eso está en
`COORDINACION.md`). Actualizalo cuando cambies cómo se conectan los módulos.

## Regla principal: no envolver funciones del juego

Ningún módulo reemplaza `game.update`, `game.doAction`, `game.loadRoom`,
`game.updateNearbyNote`, `game.checkRoomExits`, `game.togglePause` ni `player.update`.
Todos se enganchan con **`window.GameHooks`**: `main.js` llama a cada lista en un momento
fijo y en el orden en que se registraron (orden de carga de `index.html`).

Registrá los hooks **dentro de `onInit`** (cuando el juego ya existe):

```js
window.GameHooks = window.GameHooks || {};
(window.GameHooks.onInit = window.GameHooks.onInit || []).push((game) => {
  const H = window.GameHooks;   // main.js ya creó todas las listas
  H.onBeforeUpdate.push((g, running) => { if (running) { /* ... */ } });
  H.onAction.push((g, action) => action === 'miAccion' ? (hacerAlgo(g), true) : false);
});
```

## GameHooks (contrato)

| Hook | Firma | Cuándo / qué devuelve |
|---|---|---|
| `onInit` | `(game)` | Una vez, al crear el juego. Acá se registran los demás hooks. |
| `onBeforeUpdate` | `(game, running)` | Cada cuadro, antes de la lógica. **También en pausa** (`running = false`), para sonidos ambiente. |
| `onAfterUpdate` | `(game, running)` | Cada cuadro, después de la lógica (también en pausa). |
| `onUpdate` | `(game, dt)` | (Antiguo) cada cuadro, después de `onAfterUpdate`. |
| `onAction` | `(game, action) → true` | Antes de que `main.js` procese `jump / attack / grab / interact / waterGuide…`. Devolver `true` **consume** la acción (no llega a los siguientes ni a main). Solo se llama si el juego corre (no en pausa ni muriendo). |
| `onBeforeRoomLoad` | `(game, index, sx, sy)` | Antes de cambiar de sala (limpiar estado de la sala que se deja). |
| `onRoomLoad` | `(game, room, index, prevIndex, sx, sy)` | Después de cambiar de sala (ya hay enemigos, cámara y HUD nuevos). |
| `onFreezeInput` | `(game) → true` | Ruben no recibe teclas este cuadro (viento plantado, esfera guiada, animación de llegada). |
| `onAfterPlayerUpdate` | `(game)` | Justo después de mover a Ruben y antes de revisar salidas (nado, animación de llegada). |
| `onBlockExits` | `(game) → true` | No revisar salidas de sala este cuadro. |
| `onKeepDialog` | `(game) → true` | No cerrar por distancia el diálogo abierto (`game.activeNote`). |
| `onBeforeTogglePause` | `(game, force) → true` | Consume la pausa (el Diario abierto se cierra en vez de pausar). |
| `onPlayerHurt` | `(game, amount)` | Ruben recibió daño (lo llama `player.takeDamage`; el Diario reinicia la regeneración). |
| `onRestartGame` | `(game)` | "Reiniciar juego": borrar **solo el progreso propio** (guardados, habilidades). Las salas ya vuelven solas a su estado inicial. |
| `onEnemyTarget` | `(game, enemy) → objeto` | A quién persigue y ataca cada enemigo este cuadro (`{x, y, width, height, takeDamage}`). Sin respuesta → `game.player`. Lo usa el multijugador (jugador más cercano). |
| `onPlayerFall` | `(game) → true` | Ruben cayó al vacío. Devolver `true` consume la muerte (los abismos de `abyss.js` lo llevan a una gruta). |
| `onRenderWorld` | `(game, ctx, cam)` | Dibujo en coordenadas del mundo, por delante de Ruben. Para dibujar **detrás** de Ruben usá la capa `world` de `AnimationRegistry.registerLayer`. |
| `onRenderScene` | `(game, ctx) → true` | Dibuja una pantalla propia **en lugar** del mundo (flashbacks). El estilo pixel art se le aplica igual. |
| `onAfterRender` | `(game, ctx)` | Cuadro completamente dibujado en `#gameCanvas`. Lo usa `pixel-art.js` para convertirlo. |

Orden de un cuadro (`main.update`): `onBeforeUpdate` → [si corre: `onFreezeInput` →
`player.update` → `onAfterPlayerUpdate` → notas (`onKeepDialog`) → salidas (`onBlockExits`)
→ enemigos, piedras, partículas, cámara] → `onAfterUpdate` → `onUpdate`.

## Textos: ningún diálogo pasa solo

- `game.showDialog(quién, texto, true, hayMás)`: con `hayMás` aparece el botón con ▼ al terminar de escribirse. **Nunca pasar una línea por tiempo:** la pasa el jugador.
- Al recibir el toque: `if (game.passDialog()) siguiente();`. Si se está escribiendo lo completa y devuelve `false`; recién completado espera un instante, para que un toque que llega justo no se saltee la línea.
- Velocidad: `Game.LETTERS_PER_FRAME` (45 letras por segundo, con respiro en comas y puntos). La escribe `game.stepDialog()` en cada cuadro, también en pausa.
- Lo abierto se cierra a `Game.stillReading(dx, dy)` de distancia (120 px), más lejos que para abrirlo.

## Cruzar una salida conserva el impulso

- `game.crossExit` pasa a `loadRoom` un cuarto dato, `carry = { vx, vy, height }`: Ruben entra con la velocidad que traía y, por los costados, a la misma altura sobre el piso (`height`, o `null` para usar `targetY`).
- `loadRoom(i, x, y)` sin `carry` lo deja quieto en ese punto: muerte, CONTINUAR, puertas, atajos, multijugador.
- `respawnPoint` es siempre `targetX, targetY`, aunque haya entrado saltando.
- Las salidas hacia arriba siguen con su animación de llegada, y el túnel de las grutas deja a Ruben quieto.

## Salas: cada partida tiene su propia copia

`World.registerRoom(cfg)` hace una **copia profunda de los datos** de la sala (arreglos y
objetos planos; funciones y clases se comparten). Por eso todo lo que se guarde en la sala
o en sus objetos (`b.lit`, `npc.lineIdx`, `room.potQuest`, `room.puddles`, muros rotos,
objetos juntados) vuelve solo a su estado inicial con "Reiniciar juego". No hace falta
resetearlo a mano.

## Salas altas y ramas que se atraviesan

- **Sala alta:** `height` mayor que 540 (ejemplo: sala 31, `levels-raices.js`). La cámara sube y baja sola. `RoomKit.ground / wall` miden para 540: en una sala alta, escribir las piezas con sus medidas. Un salto completo sube 144 px; los escalones van a unos 108.
- Una salida pegada al costado funciona a **cualquier altura por encima** de su borde de abajo: si está en el fondo, poner un muro arriba de ella.
- `cave: true`: fondo de gruta. `paintBackdrop(ctx, cam)`: decorado propio entre el fondo y las plataformas (el paisaje no se mueve en vertical, así que una sala alta lo necesita para que se note la subida).
- **Rama** = `RoomKit.branch(x, y, ancho)` (`type: 'branch'`, `oneWay: true`): se cruza desde abajo y de costado, y frena solo a lo que cae desde arriba. Abajo + saltar → `player.dropDown()`. Voladores, viento y esfera de agua las cruzan; de ellas no salen pilares de Tierra.
- **Código nuevo que choque con `getPlatforms()`:** de costado, saltear `plat.oneWay`; en vertical, saltear si `passesThrough(plat, piesAntes, vy)` (`enemies.js`).

## Guardado

- **Progreso nuevo:** una entrada en `KEYS` (`js/progress.js`) y `Progress.read('algo') || { ...valores iniciales }` / `Progress.write('algo', datos)`. No usar `localStorage` directo. El borrado al reiniciar es automático; en el `onRestartGame` propio solo hay que volver las variables a su valor inicial.
- **No cambiar los nombres guardados ni la forma de los datos:** hay partidas hechas con ellos.
- Las preferencias (volumen, controles, estilo, mi música, nombre) siguen en sus archivos: no son progreso y no se borran al reiniciar.

## Cartas de Angelo (puntos de guardado y flashbacks)

- **Carta** = nota con `letter: 'id'` en `room.tablets`. Al leerla se guarda ahí (`SaveGame.setPoint`): al morir y con CONTINUAR, Ruben vuelve a la **última carta leída** (sin ninguna, al principio). Llaves, monedas, muros y poderes se guardan siempre: nada obtenido se pierde.
- La primera vez trae un flashback: la carta empieza a leerse, oscurece, recuerdo, y vuelve la carta entera. La primera (`viento`, sala 1) da el viento **al terminar** el recuerdo: el juego sigue en pausa hasta pasar la carta y de ahí va directo a la tarjeta del poder (así con toda carta `style: 'aire'`).
- **Carta nueva:** `letter: 'id'` en la sala y una entrada con ese id en `SCENES` (`js/flashback-scenes.js`). Que el texto diga hacia dónde siguió Angelo, y que ningún enemigo la alcance (Ruben reaparece ahí).
- Hoy: salas 1, 4, 6, 8, 10, 17, 21, 24 y 27.
- Carteles (`style: 'cartel'`) y lápidas (`style: 'inscripcion'`): solo texto; no guardan ni cuentan como cartas.

## Pruebas

- `node scripts/check-project.js`: sintaxis y salas, al instante. Después de cada edición.
- `node scripts/play-test.js` (~25 s, hasta cinco navegadores a la vez): juega solo en Chrome o Edge sin ventana: moverse, pelear, cambiar de sala, dibujar todas las salas y los flashbacks en los dos estilos, morir, leer una carta, vencer a Terrón a golpes y con agua y viento, planear, abrir los caminos de los poderes, cruzar los peligros, vencer a los enemigos que piden ingenio, guardar, partidas viejas y reiniciar. Correrla antes de subir cambios en `js/`. No cubre multijugador, mando, táctil, sonido ni cómo se ve. Si se agrega una función importante, sumarle su control ahí.

## Archivos (en el orden de carga de `index.html`)

Si una flecha dice "→ usa X", X tiene que cargarse antes.

| Archivo | Dueño | Qué hace | Expone |
|---|---|---|---|
| `progress.js` | Claude | Único lugar que lee, escribe y borra el progreso en localStorage (tabla `KEYS`). "Reiniciar juego" borra todo lo de `KEYS` menos `partida`. Ver "Guardado" | `Progress.read(name) / write(name, valor) / remove(name)` · hook `onRestartGame` |
| `ui-icons.js` | Claude | Íconos SVG de la interfaz | `UIIcons` |
| `audio.js` | Gemini | Música por bioma y efectos (Web Audio) | `soundManager` |
| `particles.js` | Gemini | Partículas (pool fijo) | `particleSystem` |
| `code-art-engine.js` | Gemini | Fondos procedurales y molino | `CodeArt` |
| `terrain-art.js` | Claude | Suelo, plataformas y muros pintados por zona; pasto que dobla el viento | `TerrainArt` |
| `enemies.js` | ambos | Escarabajo, polilla, piedras arrojables | clases |
| `enemies-plus.js` | Claude | Avispa (dash), alacrán (picadura venenosa) y veneno de Ruben | `WaspEnemy`, `ScorpionEnemy`, `window.Poison` · hooks `onAfterUpdate`, `onRenderWorld`, `onRestartGame` |
| `enemies-wit.js` | Claude | Enemigos que piden ingenio: escudero (el viento le saca el escudo), sapo (su cascote se devuelve) y armadura vacía (se rearma). `RoomKit.shield / frog / armor`. Un enemigo que resiste el viento define `onWind(fuente) → true`; `harmless` = no lastima por contacto; `drawMargin` = aire para dibujarlo | `ShieldEnemy`, `FrogEnemy`, `ArmorEnemy`, `WoodShield` · hooks `onAfterPlayerUpdate`, `onRoomLoad`, `onRenderWorld` |
| `boss-terron.js` | Claude | Jefe Terrón (sala 7): ataques, barro, raíces que cierran las salidas y barra de vida. `heavy` = el viento y la tierra no lo mueven, `onWater(vx, vy)` = el agua lo ablanda, `harmless` = tocarlo no lastima (también en multijugador). Otro jefe puede usar las mismas tres. Vencido: Progress `viento` → `boss` · usa `WindPull.bands/forceFrom/strongestAt`, `SoundKit` | `TerronBoss`, `Terron.isDefeated() / boss() / fighting()` |
| `controls.js` | Gemini | Teclas reasignables y menú de controles | `ControlsManager` |
| `player.js` | ambos | Ruben: física, salto regulable, ataque, pose de viento/agua | `Player` |
| `world.js` | ambos | Salas 0-3, biomas, colisiones; copia las salas por partida | `World` |
| `menu-nav.js` | Claude | Navegación de menús con teclado/mando | `MenuNavigator` |
| `bg-continuity.js` | Claude | Fondo continuo entre salas; molino con aspas del viento | `BgContinuity` |
| `room-kit.js` | Claude | Piezas para armar salas que comparten `levels-*.js` y `abyss.js`: suelo, techo, muro, ruina, rama, enemigos y piedras | `RoomKit { addRoom, ground, ceiling, wall, ruin, branch, crawler, scorpion, shade, wasp, stone }` |
| `levels-expansion.js` | Claude | Salas 4-6, 8-12 y 28 (`PendingRooms`), parches a 0-3, animación de llegada por un hueco | `LevelsExpansion` |
| `levels-torre.js` | Claude | Torre del Este: salas 16-19 (`PendingRooms`) detrás de la puerta tapiada del Salón del Trono; parche a la sala 10 (pared → `breakables` + salida a la 16) en onInit / onRestartGame | `LevelsTorre` |
| `levels-canteras.js` | Claude | Canteras del Este: salas 20-23 (`PendingRooms`); la salida 19 → 20 está en `levels-torre.js` | — |
| `levels-viento.js` | Claude | Camino del Maestro del Viento: 6 → 28 Cornisa → 27 Barrizal → 7 Terrón → 8 Puente; del Puente se sube a la Hondonada (11) y de ahí 30 → 29. La 26 es un rincón de la Laguna (12), sin salida. Las salas 6, 8, 11, 12 y 28 están en `levels-expansion.js`. Decorados `reeds` y `stone-basin` | — |
| `levels-raices.js` | Claude | Pozo de las Raíces: sala 31, tres pantallas de alto, rincón al este de la sala 5 (la salida 5 → 31 está en `levels-expansion.js`). Ejemplo de sala alta | — |
| `levels-copas.js` | Claude | Copas de los Susurros: sala 32, arriba de la 3 (la salida 3 → 32 está en `world.js`). Se sube y se cruza planeando por corrientes de aire; el que cae vuelve al bosque | — |
| `abyss.js` | Claude | Abismos: caer por un barranco lleva a una gruta con enemigos y un objeto (salas 13-15, `room.abyss`, `hideOnMap`); túnel de vuelta a la sala de origen (hook `onPlayerFall`). En la 13, `mothRow()`: fila de polillas quietas para cruzar rebotando con el tajo hacia abajo | `Abyss` |
| `gear-stage.js` | Claude | Probador de la pestaña OBJETOS: Ruben con el dibujo del juego probando lo elegido (tajos al ritmo real, correr, bloquear, levantar) → usa `Player`, `TerrainArt`, `PixelArt` | `GearStage.create(drawIcon)` |
| `journal.js` | Claude | Diario: objetos, notas leídas, estadísticas de Ruben (solo objetos equipados: arma, vestimenta, recuerdos). **Emblemas:** cada 4, una mejora fija (tabla `RANKS`: vida, energía, tercer recuerdo, daño). Se calculan contando los emblemas juntados: no se guardan aparte. Vida máxima nueva = sumarla en `applyPassives`, no escribir `player.maxHp` | `game.journal` · `emblemCount() / nextRank() / slotMax(ranura)` |
| `animation-registry.js` | Gemini | Capas, skins y FX de animación | `AnimationRegistry` |
| `aim.js` | Claude | Apuntado compartido: ratón sobre el canvas y stick derecho (un solo lector) | `Aim` |
| `sound-kit.js` | Claude | Sonidos sintetizados compartidos: ruidos blanco/rosado/marrón, bucles con filtro, golpes y tonos | `SoundKit` |
| `sunset-theme.js` | Claude | Tema del Atardecer: shuffle original sintetizado (melodía, armonía, bajo, acordes y batería) que suena en las salas de pradera (una tanda, descanso, repite) | `SunsetTheme` · hooks `onRoomLoad`, `onAfterUpdate`, `onRestartGame` |
| `stamina.js` | Claude | Barra de energía elemental (gasta según la intensidad: `WindPull.getPower()`; la capacidad crece con el uso hasta el doble, más lo que suman los emblemas: `setBonus(fracción)`) y cansancio de Ruben (`player.fatigue`: cansado / de rodillas / agotado 5 s) | `Stamina` |
| `potions.js` + `css/potions.css` | Claude | Pociones: cura, cura fuerte y energizante (`TYPES`: efecto, precio, ícono y color). La tecla bebe la elegida, sin avisos en pantalla; se elige en el Diario → OBJETOS (bolsillo POCIONES, ranura POCIÓN; dibujos y textos en `journal.js`). Energizante → `boost()`, lo aplica `journal.js` (`applyPassives`). Poción nueva = una entrada en `TYPES` (aparece sola en la pausa, la tienda y el guardado) | `Potions.get(id) / add(n, id) / select(id) / selected / drink() / save() / restore(datos)` |
| `coins.js` | Claude | Monedas: cada enemigo que deja de estar vivo en `game.enemies` suelta 12-21 (más = más raro; uno de cada 20 da 21 seguro) que vuelan solas a Ruben. Contador junto a las pociones. Un enemigo nuevo no necesita hacer nada: alcanza con `alive = false`. Al morir (`player.dead`), Ruben pierde la mitad. Guardado `ruben_monedas_v1` | `Coins.total / add(n) / spend(n)` · hooks `onAfterUpdate`, `onBeforeRoomLoad`, `onRestartGame`, `onRenderWorld` |
| `wind-pull.js` | Claude | Jalar / soplar el aire, aturdir enemigos, molino → usa `Aim`, `SoundKit`. `WindPull.forceAt(x, y, roce)` = fuerza del viento propio en un punto; `bands()` = todas las franjas activas (propia + otros jugadores; las usan pasto, agua y molino); `strongestAt(x, y, roce)` = la más fuerte en un punto (maestros); `forceFrom(fuente, x, y)` = la de una franja. En el anfitrión el viento de todos atrapa/empuja enemigos; `netFxOf` / `applyNetFx` muestran en el invitado si un enemigo está atrapado o mareado | `WindPull` |
| `ambience.js` | Claude | Brisa de sala (`ambience: 'breeze'`) con sonido → usa `SoundKit` | `Ambience` |
| `props.js` | Claude | Decorados de sala (`props`: cabaña, ovejas) → usa `Ambience` | — |
| `quarry.js` | Claude | Decorados de la cantera (`props`: `quarry-crane`, `stone-blocks`, `mine-mouth`; capa world orden 48) y el dibujo del cantero (`NPCLooks.stonecutter`) | `Quarry`, `NPCLooks.stonecutter` |
| `npcs.js` | Claude | NPC, diálogos, burbuja de texto; dibujos del pastor y el maestro (leen `npc.fx`). Otros dibujos: `window.NPCLooks[look](ctx, n, cam, t, hablando, mira, bocaAbierta)` | `NPCs` |
| `npc-reactions.js` | Claude | Reacciones de los maestros a los poderes: mojados (el Maestro del Agua junta el agua en una bola y la devuelve; el pastor se sacude) y con viento (pelo y ojos). Escribe `npc.fx` → usa `WindPull.strongestAt`, `WaterCore`, `NPCs.drawBubble`. `splash(g, npc, vol, vx, quién)`: el maestro devuelve el agua al que lo mojó | `NpcReactions` |
| `notes.js` | Claude | Cartel "↑ Leer / Guardar" de cartas y carteles → usa `NPCs.drawBubble`. Leer una carta guarda y abre su flashback | `Notes` |
| `flashbacks.js` | Claude | Pasa los flashbacks de las cartas: oscurecer, escena, volver. En multijugador no se ven (no se puede pausar a los demás). Se carga **antes** que `pixel-art.js` | `Flashbacks` |
| `flashback-scenes.js` | Claude | Las 9 escenas: textos, hermanos y dibujo. Ver "Cartas de Angelo" | `FlashbackScenes` |
| `water-core.js` | Claude | Superficie con olas, nado, gotas / bruma / burbujas, charcos, esfera de agua (`drawOrb`), viento de cualquier jugador sobre el agua, salpicaduras de los demás jugadores al nadar / pisar charcos, sonidos → usa `SoundKit`, `WindPull.bands/forceFrom` | `WaterCore` (interna) |
| `water-quest.js` | Claude | Campanas y escena de las macetas (sala 12) → usa `WaterCore`. `saveState(room)` / `restoreState(room, datos)`: los usa `save-game.js` para guardar campanas y macetas | `WaterQuest` (interna) |
| `water-power.js` | Claude | Dominio del Agua: orbe, disparo, esfera guiada, maestría (cada lanzamiento da tamaño y alcance: `orbRadius`, `shotSpeed`, `shotLife`; +77% = mejora, tope +150%). Saca agua de `room.water`, de charcos y de `room.springs: [{ x, y, w }]` (agua de decorados que no se agota: y = superficie) → usa `WaterCore`, `WaterQuest`, `Aim` | `WaterControl` |
| `earth-power.js` | Claude | Dominio de la Tierra: acción `earth` (Q / V, RT; antes de aprenderla RT ataca) levanta pilares de roca (`type: 'earth'` en `room.platforms`, pool de 3, 12 s) que alzan a Ruben, lanzan enemigos y abren la mina de la sala 23 (`prop.earthSeal` → salida a la 24). Maestra vía `window.ElementTeachers.earth`. Guardado `ruben_tierra_v1` → usa `Aim.mousePoint`, `Stamina.spend`, `SoundKit` | `EarthPower` |
| `master-shop.js` + `css/master-shop.css` | Claude | Casa del Maestro Arroyo: puerta de la sala 12 (se abre con `room.potQuest.phase === 'finished'`), interior (sala 25, `hideOnMap`, pintado en la capa world 47 y 51) y tienda: un botón por poción de `Potions.TYPES`, con su precio. Un NPC con `shop: true` la abre después de sus líneas (`npcs.js`) | `MasterShop.open(g) / close() / isOpen()` |
| `wind-glide.js` | Claude | Planeo (saltar otra vez en el aire y mantener) y Tobías como Maestro del Viento (`ElementTeachers.air`, sala 11). Guardado: Progress `viento` → `glide` · `stamina.js` lee `isGliding()` | `WindGlide.isLearned() / learn(g) / isGliding() / drawSail(...)` |
| `power-paths.js` | Claude | Caminos que abren los poderes: corrientes de aire (`room.updrafts`, solo suben a quien planea) y compuerta que abre una rueda de agua (`room.waterGate`, plataforma `type: 'gate'`). Cómo ponerlas en otra sala: encabezado del archivo. Guardado: Progress `caminos` | `PowerPaths.updraftAt(jugador) / isOpen(idSala)` |
| `hazards.js` | Claude | Peligros: piso flojo (`RoomKit.crumble`), plataforma móvil (`RoomKit.mover`) y pinches (`room.spikes`). Medidas y cuidados para ubicarlos: encabezado del archivo. Salas 4, 8, 16, 18, 20, 22 y 28 | — |
| `memories.js` | Claude | Recuerdos de Ruben: al aprender el agua muestra un recuerdo con Angelo (viñeta sepia y líneas que se pasan con Interactuar, sin bloquear). Elemento nuevo = una entrada en `MEMORIES` | `Memories` |
| `power-demos.js` | Claude | Escenas animadas de los poderes (Ruben con su ropa, un bicho y el poder con los dibujos del juego) para la tarjeta. Poder nuevo = una entrada en `DEMOS` → usa `Player`, enemigos, `TerrainArt`, `WindPull.drawBand / applyNetFx`, `WaterControl.drawStream`, `WaterCore.drawOrb`, `EarthPower.drawPillar` | `PowerDemos.create(id)` |
| `element-card.js` | Claude | Tarjeta al aprender un poder: nombre, escena, una frase y las teclas (teclado o mando, según lo último que se usó) que se iluminan con la escena. Poder nuevo = una entrada en `CARDS` con el mismo id que su escena. Si `announces()` es true, no mostrar además una notificación | `ElementCard.isOpen() / busy() / show(id) / takeOver(g) / announces()` |
| `multiplayer.js` | Claude | Cooperativo hasta 4 (PeerJS/WebRTC, CDN): anfitrión = servidor de enemigos, mundo y sala; los demás se dibujan como Ruben con su color · `Multiplayer.others()` = los demás de esta sala | `Multiplayer` |
| `coop-elements.js` | Claude | Viento y agua entre jugadores: el viento de un compañero te arrastra (jalar) o te empuja (soplar), sus bolas de agua te empapan; dibuja el agua ajena (revienta en enemigos y moja a los maestros) y pasa el viento ajeno a `wind-pull.js`. Escribe `player.windHit` (pose en `player.js`) → usa `WindPull.netState/setRemotes/forceFrom`, `WaterControl.netState/shots`, `WaterCore` | `CoopElements` |
| `my-music.js` | Claude | MI MÚSICA (pausa → OPCIONES): el jugador usa una canción de su PC como tema principal, en todas partes menos la Laguna. Queda solo en su navegador (IndexedDB), nunca se publica. `audio.js` y `sunset-theme.js` callan si `MyMusic.isOn()` | `MyMusic.isOn() / playing() / use(File)` |
| `volume.js` | Claude | Barras MÚSICA y EFECTOS (0 a 100 %) en cada `[data-volumes]` de `index.html`: pausa → OPCIONES y ventana de controles. El valor lo guarda y aplica `audio.js` (`ruben_volumen_v1`) → usa `soundManager`, `UIIcons`; `menu-nav.js` le avisa izquierda / derecha con el evento `menu-step` (vale para cualquier botón con `role="slider"`) | — |
| `pause-menu.js` | Claude | Menú de pausa: vista principal (5 botones) y OPCIONES (`#pause-options`), dentro de la misma ventana `#pause-modal`. Un botón nuevo va en OPCIONES, antes de `#my-music-row` | `PauseMenu.inOptions() / back()` |
| `fullscreen.js` | Claude | Agranda `#game-container` (siempre 960×540 por dentro) hasta ocupar la ventana y maneja la pantalla completa (botón en inicio y en pausa → OPCIONES). API `GameScreen.scale / isFull() / toggle()`. Ventanas nuevas: ponerlas dentro de `#game-container`, medir en px de 960×540 (no `vw`/`vh`) y leer el ratón con `getBoundingClientRect()`. |
| `pixel-art.js` + `css/pixel-art.css` | Claude | Estilo pixel art (por defecto; se cambia en OPCIONES → ESTILO, guardado `ruben_estilo_v1`). Convierte cada cuadro a 480×270 (celdas de 2 px) con un solo tratamiento de color (`grade`) y paleta fija de 64, en un canvas encima de `#gameCanvas` (WebGL; 2D de respaldo). Reemplaza `fillText/strokeText/measureText` **solo en `game.ctx`** por una letra de píxeles. Lienzos sueltos: `PixelArt.pixelate(canvas)`. Figuras: `PixelArt.sprite(...)` (contorno, luz y sombra), `.eyes(...)`, `.stamp(...)`. Redondear a la cuadrícula: `PixelArt.snap(v)` | `PixelArt` · hook `onAfterRender` |
| `touch-controls.js` + `css/touch-controls.css` | Claude | Controles táctiles: stick y botones en pantalla (celular, tableta o el primer toque en una pantalla táctil; se esconden al usar teclado, ratón o mando). Lo que se mantiene apretado va a `game.keys['Touch:<acción>']` (lo lee `ControlsManager.isActive`), los toques a `game.doAction` y el arrastre desde un poder a `Aim.touch(ángulo)`. **Poder nuevo:** una entrada en `BUTTONS` y `touch` en su tarjeta (`element-card.js`). La capa cuelga de `<body>` y mide en píxeles del teléfono. Un texto que nombra teclas fijas necesita su regla en `RULES`; mejor usar `getPrimaryDisplayKey`, que ya devuelve el nombre del botón | `TouchControls.active() / label(acción) / text(texto)` · clase `html.touch-ui` · hook `onBeforeUpdate` |
| `main.js` | ambos | Bucle, cámara, entradas, GameHooks | `Game`, `gameInstance` |

## Ruben (player.js): APIs para habilidades y estadísticas

- **Pose del brazo extendido**: `player.setArmPose(fuente, pose 0..1, ángulo)` (fuentes: `'wind'`, `'water'`). Cada habilidad escribe la suya cada cuadro y `player.armPose()` devuelve la más fuerte; el orden de los hooks no importa.
- **Modificadores** `player.mods`: `attackDamage`, `attackCooldown`, `attackRange` (alcance del tajo), `throwDamage`, `throwSpeed`, `throwLift`, `hurtInvuln`, `blockChance`. Los ajusta el Diario (`journal.js → applyPassives`) según las estadísticas (daño, velocidad de ataque, defensa = `blockChance`); `player.js` los usa al atacar, lanzar y recibir daño (`takeDamage` puede bloquear el golpe). La velocidad de movimiento se aplica directo a `player.speed`. Nadie envuelve los métodos del jugador.
- **Equipo visible** `player.gear = { weapon, outfit }` (ids de `WEAPON_LOOKS` / `OUTFIT_LOOKS` en `player.js`): lo escribe el Diario (`applyPassives`) según lo equipado y el multijugador lo copia a los fantasmas. Para un arma o prenda nueva: su look en `player.js` y el objeto en `journal.js` (`ITEMS`, `BAG`, `ICONS`, `EQUIP` con `slot: 'weapon'|'outfit'` y `look`). Las estadísticas solo suben con objetos (los maestros ya no entrenan).

## Pixel art: qué tener en cuenta al dibujar algo nuevo

- Se dibuja igual que siempre (vectores en 960×540): la conversión es automática. Un detalle de menos de 2 px se pierde. El tamaño de la celda es `PixelArt.CELL`: **no escribir 2 ni 3 a mano**, usar `CELL` y `snap()`.
- **Efectos encima del paisaje (viento, magia): nada de manchas translúcidas grandes ni degradados.** Al pasar a la paleta, el fondo de atrás cambia de color en parches. Usar celdas de color liso, como `pixelBand()` en `wind-pull.js`, y apagarlas achicándolas, no con transparencia.
- Texto dentro del canvas: usar `ctx.fillText` normal. Si aparece un carácter que la letra no tiene, agregarlo en `G` (`pixel-art.js`).
- Entidades nuevas en `main.js`: dibujarlas con `renderSnapped`. La cámara de dibujo ya viene alineada a la cuadrícula.
- Personajes, bichos, vecinos u objetos que dibuje otro archivo: envolver el dibujo en `PixelArt.sprite(ctx, x, y, ancho, alto, (c) => dibujar(c))` (caja en pantalla con margen; lo que se salga se corta). Usar el `c` que recibe, no `ctx`. Les pone el mismo contorno, luz y sombra que a Ruben. Mantener la caja chica: el costo crece con su tamaño.
- **Contraste fondo / juego:** el paisaje es claro, frío y con poco detalle (colores en la tabla `LAND` de `code-art-engine.js`); el terreno es oscuro, cálido y con filo de luz (paleta `PIXEL` y `PixelArt.terrain()` en `terrain-art.js`). No usar malvas en plataformas ni marrones o verdes de terreno en el fondo.
- **Paisaje de fondo:** cada plano es de un color liso que sale de `LAND` (tonos de `PALETTE`, uno por plano y por hora; `PixelArt.source('#hex')` da el color a dibujar). Formas en celdas enteras: `cellRidge`, `cellEllipse`, `fillBands`. No ponerle velos en degradado encima (cortan montañas y colinas en franjas) ni bordes suavizados entre tonos parecidos (dejan puntitos).
- **Luz de la hora con pixel art:** `renderTimeOfDayTint` se aplica dos veces, 0,32 sobre el terreno y 0,16 al final, para que los personajes se tiñan menos. En las grutas la oscuridad va detrás del terreno.
- Ojos: `if (!(window.PixelArt && PixelArt.eyes(ctx, x, y, 'side'|'pair'|'dot'|'shut'|'wide', mira))) { ...ojo en vector... }`. Los ojos dibujados a mano se embarran a esta escala.
- Ventanas nuevas: usar los marcos `--px-panel`, `--px-papel`, `--px-boton`, `--px-boton-si`, `--px-casilla` de `css/pixel-art.css` (no cambian el tamaño de nada). No inventar otros bordes.
- Lienzos fuera del juego (ventanas): llamar a `PixelArt.pixelate(canvas, PixelArt.CELL)` después de dibujar. Interfaz HTML: reglas bajo `html.pixel-art` en `css/pixel-art.css`.

## Multijugador (multiplayer.js)

- Si `Multiplayer.isGuest()`, el mundo es del anfitrión: no guardar partida propia ni simular enemigos (en `game.enemies` hay envoltorios `NetEnemy` cuyo `takeDamage` manda el golpe al anfitrión).
- Colores de jugador: `player.palette = { tunic, scarf }` (lo pone una capa de `AnimationRegistry`).
- Con la ventana oculta, un Worker sigue simulando (sin dibujar) para no congelar a los demás.

## Reglas para no perderse

- **Ninguna función del juego ni del jugador está envuelta** por otro archivo. Si necesitás engancharte en algo que no tiene hook, agregá el hook en `main.js` (en `HOOK_NAMES` y en esta tabla) en vez de envolver.
- Apuntado con ratón / stick: usar `Aim`, no agregar otro listener de `mousemove`.
- Maestros nuevos: `npcs.js` llama a `window.ElementTeachers[teaches] = { isLearned(), learn(g), blockedText?(g), farewellText?(g, n) }` (el agua sigue con su código propio). Dibujo de un NPC nuevo: `window.NPCLooks[look]`.
- Poderes de un solo uso que gastan energía: `Stamina.spend(n)` (devuelve false si no alcanza).
- Sonidos de ruido o tonos sintetizados: usar `SoundKit` (música y efectos clásicos siguen en `audio.js`).
- **Volumen:** nunca conectar a `ctx.destination`. Un efecto va a `soundManager.out('sfx')` y la música a `soundManager.out('music')`; un `new Audio()` multiplica su `volume` por `soundManager.level('sfx' | 'music')`.
- Al cambiar cómo se conectan los archivos, actualizar este `MAPA.md`.
