/**
 * Prueba automática del juego (Claude): lo abre en un navegador sin ventana y lo juega.
 *
 *   node scripts/play-test.js              prueba esta carpeta
 *   node scripts/play-test.js <carpeta>    prueba otra copia del juego (para comparar)
 *   CHROME_PATH=<ejecutable>               si no encuentra Chrome ni Edge
 *
 * Complementa a check-project.js (sintaxis y salas). Revisa: menú, caminar, saltar, atacar,
 * cambiar de sala, conservar el impulso al cruzar cada salida, recorrer todas las salas y los flashbacks de las cartas dibujándolos en los
 * dos estilos, trepar y bajar la sala alta, monedas, muerte, las pociones y la tienda, las mejoras por emblemas, los caminos que abren el viento, el agua y la tierra, los pisos flojos, plataformas móviles y pinches, los enemigos que piden ingenio, el jefe Terrón a golpes y con agua y viento, el planeo, leer una carta (flashback, viento y guardado), CONTINUAR, partidas guardadas viejas y que "Reiniciar juego" borre todo.
 * Falla si aparece cualquier error de consola.
 *
 * No prueba: multijugador, mando, pantallas táctiles, sonido ni cómo se ve.
 *
 * Usa el Chrome o Edge instalado con un perfil temporal (no toca partidas ni pestañas del
 * usuario) y el protocolo de depuración del navegador: sin npm. Necesita Node 22 o más nuevo.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { pathToFileURL } = require('url');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const LIMIT_MS = 90000;
const AT_ONCE = Math.max(2, Math.min(5, Math.floor(os.cpus().length / 3)));   // navegadores abiertos a la vez

const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
].filter(Boolean);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const open = new Set();   // navegadores abiertos por esta prueba

// Cada parte corre en su propio navegador con su propio perfil, así van todas a la vez.
// Lo que imprime se junta y sale entero al terminar. Emular la placa de video (WebGL) es lento:
// solo la usa la parte de pixel art; las demás prueban de paso el respaldo sin WebGL.
async function part(body) {
  const out = [];
  const title = (t) => out.push(`\n· ${t}`);
  function check(name, pass, detail) {
    if (pass) out.push(`  [OK] ${name}`);
    else { failures++; out.push(`  [ERROR] ${name}${detail === undefined ? '' : ' → ' + JSON.stringify(detail)}`); }
  }

  // ---------------- navegador ----------------
  let browser = null, profile = null, ws = null, nextId = 0;
  const pending = new Map();
  const consoleErrors = [];

  async function openBrowser() {
    const exe = BROWSERS.find((p) => fs.existsSync(p));
    if (!exe) throw new Error('No encontré Chrome ni Edge. Indicalo con CHROME_PATH.');
    profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ruben-prueba-'));
    browser = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
      '--no-first-run', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--no-default-browser-check', '--mute-audio', '--window-size=1280,760',
      '--autoplay-policy=no-user-gesture-required', ...(body.webgl ? [] : ['--disable-gpu']), 'about:blank'], { stdio: 'ignore' });
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 150 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').includes('\n')); i++) await wait(100);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('No pude conectarme al navegador')); });
    ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id) {
        const p = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) p.no(new Error(m.error.message)); else p.ok(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        consoleErrors.push((d.exception && d.exception.description) || d.text);
      } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
        consoleErrors.push(m.params.args.map((a) => a.description || a.value).join(' '));
      }
    };
    await send('Runtime.enable');
    await send('Page.enable');
    // Sin red: la prueba no depende de internet (letras de Google) y carga más rápido
    await send('Network.enable');
    await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*'] });
  }

  function send(method, params = {}) {
    return new Promise((ok, no) => {
      const id = ++nextId;
      pending.set(id, { ok, no });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async function run(code) {
    const r = await send('Runtime.evaluate', { expression: `(() => { ${code} })()`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      const d = r.exceptionDetails;
      throw new Error((d.exception && d.exception.description) || d.text);
    }
    return r.result.value;
  }

  const key = (code, down) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: code });

  async function closeBrowser() {
    try { if (ws) await Promise.race([send('Browser.close'), wait(2000)]); } catch (e) { /* ya cerrado */ }
    // Solo el navegador que abrió esta prueba
    if (browser && browser.exitCode === null) { await wait(300); browser.kill(); }
    for (let i = 0; profile && i < 10; i++) {
      try { fs.rmSync(profile, { recursive: true, force: true }); break; } catch (e) { await wait(200); }
    }
  }

  // ---------------- el juego ----------------
  // Abre el juego y espera al menú. Con el ciclo frenado, los cuadros los da la prueba:
  // step(n) = n cuadros de lógica (y un dibujo al final), siempre igual en cualquier máquina.
  async function openGame(freeze = true) {
    await send('Page.navigate', { url: pathToFileURL(path.join(root, 'index.html')).href });
    for (let i = 0; i < 200; i++) {
      await wait(50);
      const ready = await run('return document.readyState === "complete" && !!window.gameInstance').catch(() => false);
      if (ready) break;
      if (i === 199) throw new Error('El juego no terminó de cargar');
    }
    if (freeze) await freezeLoop();
  }

  function freezeLoop() {
    return run(`
      const g = window.gameInstance;
      g.gameLoop = () => {};
      window.step = (n) => { for (let i = 0; i < n; i++) g.update(g.STEP); g.render(); };
    `);
  }

  const started = Date.now();
  open.add(closeBrowser);
  try {
    await openBrowser();
    await body({ openGame, freezeLoop, run, key, check, title });
  } catch (e) {
    failures++;
    out.push(`  [ERROR] La prueba se cortó: ${e.stack || e.message}`);
  }
  check('Sin errores de consola', !consoleErrors.length, [...new Set(consoleErrors)].slice(0, 8));
  await closeBrowser();
  open.delete(closeBrowser);
  console.log(out.join('\n') + `\n  (${((Date.now() - started) / 1000).toFixed(1)} s)`);
}

const SAVES = 'JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^ruben_/.test(k))))';
const STATE = `
  const g = gameInstance;
  return { room: g.world.currentRoomIndex, coins: Coins.total, keys: g.player.keys, key: !!g.world.rooms[2].keyItem.collected,
    wind: WindPull.isUnlocked(), water: WaterControl.isLearned(), earth: EarthPower.isLearned() };`;

async function playing({ openGame, freezeLoop, run, key, check, title }) {
  title('Menú y movimiento');
  await openGame(false);
  await run(`window.__frames = 0; window.GameHooks.onAfterRender.push(() => { window.__frames++; });`);
  await wait(700);
  check('El ciclo del juego corre solo', (await run('return window.__frames')) > 5, await run('return window.__frames'));
  await freezeLoop();
  check('CONTINUAR apagado sin partida guardada', await run('return document.getElementById("btn-continue").disabled'));
  await run('document.getElementById("btn-start").click(); step(60);');
  check('NUEVA PARTIDA arranca', await run('return gameInstance.isPlaying && gameInstance.world.currentRoomIndex === 0'));

  const x0 = await run('return gameInstance.player.x');
  await key('ArrowRight', true);
  await run('step(30)');
  await key('ArrowRight', false);
  const x1 = await run('step(30); return gameInstance.player.x');
  check('Camina a la derecha y frena', x1 > x0 + 30 && (await run('step(5); return gameInstance.player.x')) === x1, { x0, x1 });

  const y0 = await run('return gameInstance.player.y');
  await key('Space', true);
  const y1 = await run('step(12); return gameInstance.player.y');
  await key('Space', false);
  const land = await run('step(40); return { y: gameInstance.player.y, grounded: gameInstance.player.isGrounded }');
  check('Salta y vuelve al suelo', y1 < y0 - 20 && land.grounded && Math.abs(land.y - y0) < 2, { y0, y1, land });

  title('Combate y monedas');
  const fight = [];
  for (let i = 0; i < 25; i++) {
    await run(`
      const g = gameInstance, p = g.player;
      const e = window.__foe = window.__foe || g.enemies.find((o) => o instanceof CrawlerEnemy);
      p.hp = p.maxHp; p.facing = 1;
      p.x = e.x - p.width - 8; p.y = e.y + e.height - p.height; p.vx = 0; p.vy = 0;
    `);
    await key('KeyJ', true);
    await key('KeyJ', false);
    fight.push(await run('step(30); return window.__foe.hp'));
    if (await run('return !window.__foe.alive')) break;
  }
  check('La espada derrota a un enemigo', await run('return !window.__foe.alive'), fight);
  const coins = await run('step(5); return Coins.total');
  check('El enemigo da entre 12 y 21 monedas', coins >= 12 && coins <= 21, coins);

  title('Cambio de sala');
  await run(`
    const g = gameInstance, p = g.player, r = g.world.getCurrentRoom();
    const ex = r.exits.find((e) => e.x + e.w >= r.width - 8);
    p.hp = p.maxHp; p.x = ex.x - 60; p.y = 410; p.vx = 0; p.vy = 0;
  `);
  await key('ArrowRight', true);
  const crossed = await run('for (let i = 0; i < 120 && gameInstance.world.currentRoomIndex === 0; i++) step(1); return gameInstance.world.currentRoomIndex');
  await key('ArrowRight', false);
  check('Caminando pasa de la sala 0 a la 1', crossed === 1, crossed);

  title('Muerte');
  const death = await run(`
    const g = gameInstance;
    step(30);
    Coins.add(101 - Coins.total);
    g.player.invulnerableTimer = 0;
    g.killPlayer('hit');
    step(20);
    const dead = g.player.dead;
    step(120);
    return { dead, alive: !g.player.dead, full: g.player.hp === g.player.maxHp, coins: Coins.total, room: g.world.currentRoomIndex };
  `);
  check('Sin cartas leídas, muere y vuelve al principio con la mitad de las monedas',
    death.dead && death.alive && death.full && death.coins === 51 && death.room === 0, death);

  title('Caída a la gruta');
  const cave = await run(`
    const g = gameInstance, p = g.player;
    g.loadRoom(22, 60, 410);
    const before = g.journal.ownsItem('baston');
    p.x = 600; p.y = 480;   // adentro del primer foso, debajo del borde
    let n = 0;
    while (g.world.currentRoomIndex !== 13 && n++ < 200) step(1);
    const room = g.world.currentRoomIndex;
    for (n = 0; !p.isGrounded && n < 200; n++) step(1);
    step(2);
    return { before, room, x: Math.round(p.x), hp: p.hp, owns: g.journal.ownsItem('baston'), told: g.notification.textContent };
  `);
  check('La primera caída lleva a la Gruta del Eco y da la vara larga al tocar el piso',
    !cave.before && cave.room === 13 && cave.owns && /Bastón/.test(cave.told), cave);

  const gear = await run(`
    const g = gameInstance, j = g.journal, p = g.player, q = (s) => document.querySelector('#journal-modal ' + s);
    const now = () => ({ weapon: p.gear.weapon, range: p.mods.attackRange, slot: q('.gear-slots .journal-slot').dataset.item });
    j.tab = 'items'; j.open();
    const r = { start: now(), stage: !!q('.gear-stage') };
    q('.gear-bag [data-item="baston"]').click();
    r.preview = [q('.gear-stat.up b').textContent, p.gear.weapon];
    q('.journal-equip-btn').click(); r.on = now();
    q('.gear-bag [data-item="espada"]').click(); q('.journal-equip-btn').click(); r.back = now();
    j.close();
    return { ...r, paused: g.isPaused };
  `);
  check('Diario: elegir la vara muestra lo que cambia sin equiparla, EQUIPAR la pone y la espada la reemplaza',
    gear.stage && gear.start.slot === 'espada' && /150%/.test(gear.preview[0]) && !gear.preview[1] &&
    gear.on.weapon === 'baston' && gear.on.range === 1.5 && gear.on.slot === 'baston' &&
    gear.back.weapon === null && gear.back.range === 1 && gear.back.slot === 'espada' && !gear.paused, gear);

}

async function crossing({ openGame, run, check, title }) {
  title('Impulso entre salas');
  await openGame();
  await run('document.getElementById("btn-start").click(); step(30);');
  // Todas las salidas de costado (saltando, corriendo) y las de caída, sin tocar teclas
  const momentum = await run(`
    const g = gameInstance, p = g.player, bad = [];
    let tried = 0;
    const jumps = [[0, 0], [25, -9], [90, -4], [140, 3], [60, 8]];   // altura sobre el piso, velocidad vertical
    g.world.rooms.forEach((r, i) => ((r && r.exits) || []).forEach((ex) => {
      const dir = ex.hint && ex.hint.dir;
      if (dir === 'up' || ex.abyssReturn) return;
      const left = ex.x <= 8;
      for (const [h, vy] of dir === 'down' ? [[0, 9]] : jumps) {
        const vx = dir === 'down' ? 3 : left ? -4.8 : 4.8;
        g.respawning = true; g.loadRoom(i, 200, 300); g.respawning = false; g.enemies = [];   // (sin la animación de subida)
        p.hp = p.maxHp; p.facing = Math.sign(vx); p.vx = vx; p.vy = vy; p.isGrounded = !h;
        p.x = ex.x + ex.w / 2 - 12; p.y = dir === 'down' ? ex.y + 20 : ex.y + ex.h - h - p.height;
        g.checkRoomExits(); g.enemies = [];
        tried++;
        const fail = (why) => bad.push([i, ex.targetRoom, h, vy, why, Math.round(p.x), Math.round(p.y)]);
        if (g.world.currentRoomIndex !== ex.targetRoom) { fail('no cruzo'); continue; }
        if (p.vx !== vx || p.vy !== vy) fail('velocidad');
        const box = (q) => p.x < q.x + q.w && p.x + p.width > q.x && p.y < q.y + q.h && p.y + p.height > q.y;
        const plats = g.world.getPlatforms().slice();
        if (plats.some(box)) fail('dentro de un muro');
        if (dir !== 'down' && !plats.some((q) => p.x < q.x + q.w && p.x + p.width > q.x &&
          (Math.abs(q.y - p.y - p.height - h) < 0.01 || (h && Math.abs(q.y + q.h - p.y) < 0.01)))) fail('altura');   // o la cabeza contra un techo
        if (g.respawnPoint.x !== ex.targetX || g.respawnPoint.y !== ex.targetY) fail('reaparicion');
        for (let k = 0; k < 70; k++) { g.update(g.STEP); g.enemies.length = 0; }   // sin dibujar: son muchas
        if (g.world.currentRoomIndex !== ex.targetRoom || p.dead) fail('no se quedo');
        else if (!p.isGrounded && !WaterControl.getState().swimming) fail('no aterrizo');
      }
    }));
    g.loadRoom(1, 60, 410);
    return { tried, still: p.vx === 0 && p.vy === 0, bad };`);
  check('Al cruzar una salida sigue con la velocidad y la altura que traía', momentum.tried > 100 && momentum.still && !momentum.bad.length, momentum);
}

async function tallRoom({ openGame, run, check, title }) {
  title('Sala alta y ramas que se atraviesan');
  await openGame();
  const r = await run(`
    document.getElementById("btn-start").click(); step(30);
    const g = gameInstance, p = g.player, K = g.keys, out = { bad: [] };
    const tick = () => { g.update(g.STEP); p.hp = p.maxHp; };
    const feet = () => Math.round(p.y + p.height);
    const settle = () => { K.ArrowLeft = K.ArrowRight = K.Space = false; for (let i = 0; i < 90 && !(p.isGrounded && Math.abs(p.vx) < 0.1); i++) tick(); };
    // Caminar en la sala 5 hasta el pozo
    g.loadRoom(5, 1330, 410); g.enemies = []; settle();
    K.ArrowRight = true; for (let i = 0; i < 90 && g.world.currentRoomIndex === 5; i++) tick();
    settle(); out.enter = g.world.currentRoomIndex; g.enemies = [];
    const room = g.world.getCurrentRoom(), at = (x, y) => room.platforms.find((q) => q.y === y && x >= q.x && x < q.x + q.w);
    // Salta hasta la plataforma (x, y) con las teclas; si hace falta, primero va al borde
    const hop = (x, y) => {
      const q = at(x, y), dir = Math.sign(q.x + q.w / 2 - p.x - 12), from = p.standingOn;
      const over = p.x + p.width > q.x + 10 && p.x < q.x + q.w - 10;
      const steer = () => { const d = Math.max(q.x + 14, Math.min(q.x + q.w - 38, p.x)) - p.x; K.ArrowRight = d > 3; K.ArrowLeft = d < -3; };
      if (!over) for (let i = 0; i < 120 && (dir > 0 ? p.x + p.width < from.x + from.w - 2 : p.x > from.x + 2) && !(p.x + p.width > q.x + 10 && p.x < q.x + q.w - 10); i++) { K[dir > 0 ? 'ArrowRight' : 'ArrowLeft'] = true; tick(); }
      K.Space = true; g.doAction('jump');
      for (let i = 0; i < 90; i++) { steer(); tick(); if (p.isGrounded) break; }
      settle();
      if (feet() !== y) out.bad.push([x, y, Math.round(p.x), feet()]);
    };
    const put = (x, y) => { p.x = x; p.y = y - p.height; p.vx = p.vy = 0; p.isGrounded = false; settle(); };
    // Trepar del fondo a la entrada, el nicho y la repisa del este
    put(600, 1540);
    for (const s of [[400, 1432], [200, 1324], [150, 1216], [350, 1108], [350, 1000], [600, 892], [600, 784], [400, 676], [350, 568], [100, 460]]) hop(...s);
    out.top = feet(); out.camTop = Math.round(g.camera.y);
    put(100, 784); hop(400, 676);
    put(1000, 1000); hop(600, 892);
    // Abajo + saltar: baja una rama por vez; en piso firme salta como siempre
    put(400, 1000); K.ArrowDown = true; g.doAction('jump'); tick(); out.falling = !p.isGrounded && p.vy > 0;
    settle(); out.dropped = feet();
    put(900, 1000); g.doAction('jump'); tick(); out.solid = p.vy < 0; K.ArrowDown = false; settle();
    // Una piedra que cae en el fondo no desaparece, y la cámara llega abajo
    put(700, 1540); for (let i = 0; i < 120; i++) tick();
    out.camLow = Math.round(g.camera.y); out.stones = g.debrisItems.filter((d) => d.active).length;
    // Los enemigos se quedan en lo suyo
    g.enemies = room.spawnEnemies(); put(60, 460);
    for (let i = 0; i < 360; i++) tick();
    out.foes = g.enemies.map((e) => [e.alive, Math.round(e.y + e.height)]);
    K.ArrowLeft = true; for (let i = 0; i < 60 && g.world.currentRoomIndex === 31; i++) tick();
    settle(); out.back = g.world.currentRoomIndex;
    return out;`);
  check('Del Roble Viejo se entra al pozo y se vuelve', r.enter === 31 && r.back === 5, r);
  check('Se trepa entero, de rama en rama, con saltos comunes', r.top === 460 && !r.bad.length, r);
  check('Abajo + saltar baja una rama; en piso firme salta', r.falling && r.dropped === 1108 && r.solid, r);
  check('La cámara acompaña, y piedras y enemigos siguen en su lugar',
    r.camTop < 260 && r.camLow === 1080 && r.stones === 2 && r.foes.every((f) => f[0]) && r.foes[1][1] === 1000 && r.foes[3][1] === 1540, r);
}

async function letters({ openGame, run, key, check, title }) {
  title('Carta de Angelo');
  await openGame();
  await run('document.getElementById("btn-start").click(); step(60);');
  const near = await run(`
    const g = gameInstance;
    g.loadRoom(1, 350, 410); step(20);
    return { wind: WindPull.isUnlocked(), saved: !!g.savePoint };
  `);
  await key('ArrowUp', true);
  await run('step(2)');
  await key('ArrowUp', false);
  const read = await run('step(40); return { phase: Flashbacks.phase(), paused: gameInstance.isPaused, wind: WindPull.isUnlocked(), at: gameInstance.savePoint, text: !gameInstance.dialogBox.classList.contains("hidden") };');
  check('Leer la carta guarda ahí y empieza el recuerdo, todavía sin viento',
    !near.wind && !near.saved && read.phase === 'read' && read.text && read.paused && !read.wind && read.at && read.at.room === 1, { near, read });
  await key('Escape', true);
  await key('Escape', false);
  const skipped = await run('const p = Flashbacks.phase(); step(160); return { p, now: Flashbacks.phase(), paused: gameInstance.isPaused, wind: WindPull.isUnlocked(), menu: !gameInstance.pauseModal.classList.contains("hidden") };');
  check('Esc salta el recuerdo, no abre la pausa y la carta espera en pausa',
    skipped.p === 'out' && skipped.now === 'letter' && skipped.paused && !skipped.wind && !skipped.menu, skipped);
  // Con una dirección apretada: Ruben no se tiene que mover entre la carta y la tarjeta
  await key('ArrowRight', true);
  await key('Enter', true);
  await key('Enter', false);
  const card = await run(`
    const g = gameInstance, x = g.player.x;
    let frames = 0;
    while (!ElementCard.isOpen() && frames < 60) { g.keys.ArrowRight = true; step(1); frames++; }
    const r = { frames, moved: g.player.x - x, open: ElementCard.isOpen(), paused: g.isPaused, wind: WindPull.isUnlocked(),
      noted: !!(Progress.read('diario') || { notes: {} }).notes['1:0'], text: !g.dialogBox.classList.contains('hidden') };
    ElementCard.close(); step(2);
    r.after = { paused: g.isPaused, told: g.notification.textContent, phase: Flashbacks.phase() };
    return r;
  `);
  await key('ArrowRight', false);
  check('De la carta se pasa a la tarjeta del viento sin poder moverse en el medio',
    card.open && card.paused && card.frames <= 3 && card.moved === 0 && card.wind && card.noted && !card.text &&
    !card.after.paused && !card.after.phase && card.after.told === 'Partida guardada', card);
}

async function dialogs({ openGame, run, key, check, title }) {
  title('Recuerdos y diálogos');
  await openGame();
  // La primera carta (la del viento) ya leída y su tarjeta cerrada: la prueba "Carta de Angelo"
  await run(`document.getElementById("btn-start").click(); step(60);
    const g = gameInstance;
    g.loadRoom(1, 350, 410); step(20); Notes.read(g); step(40);
    Flashbacks.skip(); step(160); Flashbacks.advance();
    for (let i = 0; i < 60 && !ElementCard.isOpen(); i++) step(1);
    ElementCard.close(); step(2);`);
  const again = await run(`
    const g = gameInstance;
    g.loadRoom(4, 260, 310); step(20); Notes.read(g);
    let frames = 0;
    while (Flashbacks.isPlaying() && frames < 6000) { Flashbacks.advance(); step(10); frames += 10; }
    const first = { frames, at: g.savePoint.room, seen: Flashbacks.seen('luciernagas') };
    g.activeNote = null; g.hideDialog(); step(5); Notes.read(g);
    return { first, repeats: Flashbacks.isPlaying(), open: !!g.activeNote };
  `);
  check('Un recuerdo se pasa a toques y no se repite al volver a leer', again.first.seen && again.first.at === 4 && again.first.frames < 6000 && !again.repeats && again.open, again);
  // Los textos los pasa siempre el jugador
  const pace = await run(`
    const g = gameInstance, r = {}, shown = () => g.dialogText.textContent, open = () => !g.dialogBox.classList.contains('hidden');
    const typed = () => { let n = 0; while (g.dialogTyping && n < 2000) { g.update(g.STEP); n++; } return n; };   // sin dibujar: más rápido
    // Flashback: la línea espera, y un toque justo al terminar de escribirse no se la saltea
    const i = g.world.rooms.findIndex((o) => ((o && o.tablets) || []).some((t) => t.letter && !Flashbacks.seen(t.letter)));
    const tab = g.world.rooms[i].tablets.find((t) => t.letter && !Flashbacks.seen(t.letter));
    g.loadRoom(i, tab.x, tab.y - 10); step(5); Flashbacks.play(g, tab);
    while (Flashbacks.phase() !== 'scene' || Flashbacks.line() < 0) g.update(g.STEP);
    r.speed = g.dialogFullText.length / (typed() / 60);
    Flashbacks.advance(); r.early = Flashbacks.line();
    step(3000); r.waits = Flashbacks.line();
    Flashbacks.advance(); r.passes = Flashbacks.line();
    Flashbacks.skip(); step(3000); r.letter = Flashbacks.phase();
    Flashbacks.advance(); step(3); r.closed = !Flashbacks.isPlaying() && !open() && !g.isPaused;
    // Vecino: alejarse a mitad de la charla no se come una línea; al final, el toque cierra
    const j = g.world.rooms.findIndex((o) => ((o && o.npcs) || []).some((n) => n.lines.length > 2 && !n.teaches && !n.shop));
    if (j >= 0) {
      const n = g.world.rooms[j].npcs.find((o) => o.lines.length > 2 && !o.teaches && !o.shop), use = () => { g.doAction('interact'); step(1); };
      const at = (dx) => { g.player.x = n.x + dx - g.player.width / 2; g.player.y = n.y - g.player.height; g.player.vx = g.player.vy = 0; step(1); };
      g.loadRoom(j, n.x, n.y - 60); g.enemies = []; at(20); use(); typed(); step(20); use(); typed();
      r.second = shown() === n.lines[1];
      at(80); r.near = open();
      at(200); r.away = open();
      at(20); use(); typed(); r.resumes = shown() === n.lines[1];
      let k = 0; while (open() && k++ < 20) { typed(); step(20); at(20); use(); }
      r.ends = !open() && k <= n.lines.length + 2;
    }
    // Recuerdo de un poder: espera a Interactuar
    WaterControl.learn(g); g.loadRoom(0, 200, 410); ElementCard.close();
    for (let k = 0; k < 200 && !Memories.isPlaying(); k++) { if (ElementCard.isOpen()) ElementCard.close(); step(1); }
    typed(); const first = shown();
    step(1500); r.memory = Memories.isPlaying() && shown() === first;
    g.doAction('interact'); typed(); r.memoryNext = shown() !== first;
    step(20); g.doAction('interact'); r.memoryEnds = !Memories.isPlaying() && !open();
    return r;
  `);
  check('Los textos se escriben a ritmo parejo y ninguno pasa ni se saltea solo',
    pace && pace.speed > 28 && pace.speed < 46 && pace.early === 0 && pace.waits === 0 && pace.passes === 1 && pace.letter === 'letter' && pace.closed &&
    pace.second && pace.near && !pace.away && pace.resumes && pace.ends && pace.memory && pace.memoryNext && pace.memoryEnds, pace);
  const back = await run(`
    const g = gameInstance;
    g.loadRoom(4, 260, 310); step(20); Notes.read(g); step(5);
    g.loadRoom(5, 80, 410); step(20);
    g.player.invulnerableTimer = 0; g.killPlayer('hit'); step(150);
    return { room: g.world.currentRoomIndex, alive: !g.player.dead, playing: !g.isPaused };
  `);
  check('Al morir vuelve a la última carta leída', back.room === 4 && back.alive && back.playing, back);

  // Mando simulado: se aprieta y se suelta un botón pasando por pollGamepad, como en gameLoop
  const pad = await run(`
    const g = gameInstance, real = navigator.getGamepads, r = {};
    const p = { id: 'Prueba', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    const frames = (n) => { for (let i = 0; i < n; i++) { g.pollGamepad(); step(1); } };
    const press = (b) => { p.buttons[b] = { pressed: true, value: 1 }; frames(2); p.buttons[b] = { pressed: false, value: 0 }; frames(2); };
    const menu = () => !g.pauseModal.classList.contains('hidden');
    navigator.getGamepads = () => [p];
    try {
      g.activeNote = null; g.hideDialog();
      // Una carta sin leer con más líneas que botones a probar
      const long = (t) => t.letter && !Flashbacks.seen(t.letter) && FlashbackScenes[t.letter].lines.length > 4;
      const rooms = g.world.rooms, i = rooms.findIndex((o) => ((o && o.tablets) || []).some(long));
      const tab = rooms[i].tablets.find(long);
      g.loadRoom(i, tab.x, tab.y - 10); frames(20);
      p.axes[1] = -1; frames(2); p.axes[1] = 0; frames(2);
      r.opened = Flashbacks.phase();
      for (let k = 0; k < 400 && !(Flashbacks.phase() === 'scene' && Flashbacks.line() === 0); k++) frames(1);
      r.lines = [0, 1, 2, 3].map((b) => { g.finishTyping(); frames(10); const from = Flashbacks.line(); press(b); return Flashbacks.line() - from; });
      press(8); press(11);
      r.still = Flashbacks.phase();
      press(9);
      r.start = Flashbacks.phase(); r.menu = menu();
      for (let k = 0; k < 300 && Flashbacks.phase() !== 'letter'; k++) frames(1);
      press(0);
      r.seen = Flashbacks.seen(tab.letter); r.paused = g.isPaused;
      press(9); r.pauses = menu(); press(9); r.resumes = !g.isPaused;
    } finally { navigator.getGamepads = real; }
    g.pollGamepad(); g.activeNote = null; g.hideDialog();
    return r;
  `);
  check('Con mando se lee la carta, A/B/X/Y pasan la línea y Start salta el recuerdo sin abrir la pausa',
    pad && pad.opened === 'read' && pad.lines.every((n) => n === 1) && pad.still === 'scene' && pad.start === 'out' && !pad.menu &&
    pad.seen && !pad.paused && pad.pauses && pad.resumes, pad);
}

const allRooms = (pixel) => async ({ openGame, run, check, title }) => {
  title(`Todas las salas en estilo ${pixel ? 'pixel art' : 'dibujo'}`);
  await openGame();
  const rooms = await run(`
    document.getElementById('btn-start').click();
    const g = gameInstance;
    if (PixelArt.enabled !== ${pixel}) document.getElementById('btn-pause-style').click();
    const bad = [];
    let n = 0;
    g.world.rooms.forEach((r, i) => {
      if (!r) return;
      n++;
      // Una entrada real a la sala (o la izquierda, si nadie sale hacia ella)
      let at = null;
      for (const o of g.world.rooms) for (const e of (o && o.exits) || []) if (!at && e.targetRoom === i) at = [e.targetX, e.targetY];
      at = at || [80, 410];
      g.loadRoom(i, at[0], at[1]);
      for (let k = 0; k < 4; k++) { g.player.hp = g.player.maxHp; step(10); }
      const p = g.player;
      if (![p.x, p.y, p.vx, p.vy, g.camera.x, g.camera.y].every(Number.isFinite)) bad.push(i);
    });
    return { n, bad, pixel: PixelArt.enabled };
  `);
  check(`Se recorren y se dibujan las ${rooms.n} salas`, rooms.n >= 25 && !rooms.bad.length && rooms.pixel === pixel, rooms);
  const letters = await run(`
    const g = gameInstance, bad = [], ids = [];
    g.world.rooms.forEach((r, i) => (r ? r.tablets || [] : []).forEach((tab) => {
      if (!tab.letter) return;
      ids.push(tab.letter);
      g.loadRoom(i, tab.x, 410); step(1);
      if (!Flashbacks.play(g, tab)) { bad.push(tab.letter); return; }
      const lines = new Set();
      for (let k = 0; k < 400 && Flashbacks.isPlaying(); k++) { Flashbacks.advance(); step(20); lines.add(Flashbacks.line()); }
      if (Flashbacks.isPlaying() || !Flashbacks.seen(tab.letter) || !lines.has(FlashbackScenes[tab.letter].lines.length - 1)) bad.push(tab.letter);
      g.activeNote = null; g.hideDialog();
    }));
    return { n: ids.length, bad, extra: FlashbackScenes.ids.filter((id) => !ids.includes(id)) };
  `);
  check(`Se ven enteros los ${letters.n} flashbacks de las cartas`, letters.n >= 8 && !letters.bad.length && !letters.extra.length, letters);
};

// El camino del Maestro del Viento (js/levels-viento.js): el jefe se vence de las dos maneras.
// Ruben no recibe daño: se prueba que las dos llegan al final, no la dificultad.
async function windRoad({ openGame, run, check, title }) {
  title('Terrón y el Maestro del Viento');
  await openGame();
  await run(`document.getElementById('btn-start').click(); step(30);
    window.fight = (turn) => {
      const g = gameInstance, p = g.player;
      g.loadRoom(7, 300, 410);
      g.player.x = 560;
      const b = Terron.boss();
      let frames = 0, gates = 0;
      for (; b.alive && frames < 60 * 150; frames++) {
        g.isPaused = false; p.hp = p.maxHp; p.invulnerableTimer = 30; g.keys = {};
        turn(g, p, b, frames);
        g.update(g.STEP);
        if (frames === 200) gates = g.world.getCurrentRoom().platforms.filter((o) => o.gate).length;
      }
      g.keys = {}; Aim.touch(null); step(30);
      return { won: !b.alive, seconds: Math.round(frames / 60), gates, open: !g.world.getCurrentRoom().platforms.some((o) => o.gate), saved: Terron.isDefeated() };
    };`);
  // El jefe (7) y el Maestro del Viento (11) están en la montaña, no del lado de la Laguna (12)
  const road = await run(`
    const g = gameInstance, p = g.player, rooms = g.world.rooms;
    const to = (i) => rooms[i].exits.map((e) => e.targetRoom);
    // Salas a las que se llega desde la Laguna sin volver a subir al Claro (sala 4)
    const seen = new Set([12]), queue = [12];
    while (queue.length) for (const j of to(queue.pop())) if (j !== 4 && !seen.has(j)) { seen.add(j); queue.push(j); }
    const walk = (room, x, y, k, goal) => {
      g.loadRoom(room, x, y); g.enemies.length = 0;
      let n = 0;
      for (; g.world.currentRoomIndex !== goal && n < 1500; n++) {
        g.isPaused = false; p.hp = p.maxHp; g.keys = { [k]: true };
        if (n % 20 === 0) g.doAction('jump');
        g.update(g.STEP);
      }
      g.keys = {}; step(90);
      return g.world.currentRoomIndex;
    };
    const r = { lagoon: [...seen].filter((j) => j === 7 || j === 11), road: [to(6).includes(28), to(28).includes(27), to(27).includes(7), to(7).includes(8)] };
    // Del Puente a lo de Tobías: piedra de la campanilla → último escalón → hueco del techo
    g.loadRoom(8, 850, 170); g.enemies.length = 0; step(30);
    const press = (n, k) => { for (let i = 0; i < n; i++) { g.keys = { [k]: true, Space: true }; g.update(g.STEP); } g.keys = {}; };
    g.doAction('jump'); press(18, 'ArrowRight'); g.doAction('jump'); press(16, 'ArrowRight'); step(50);
    r.step = { x: Math.round(p.x), feet: Math.round(p.y + p.height) };
    g.doAction('jump'); press(20, 'none'); g.doAction('jump'); press(30, 'none'); step(120);
    r.up = g.world.currentRoomIndex; r.stands = p.isGrounded && p.x > 130;
    r.down = walk(11, 145, 410, 'ArrowLeft', 8);
    return r;`);
  check('Terrón y Tobías quedan en la montaña: del Puente se sube a la Hondonada y se vuelve a bajar',
    !road.lagoon.length && road.road.every(Boolean) && road.step.feet === 140 && road.up === 11 && road.stands && road.down === 8, road);
  const ok = (r) => r.won && r.gates === 2 && r.open && r.saved;
  const sword = await run(`return fight((g, p, b, f) => {
    const dx = b.cx - (p.x + 12), k = dx > 0 ? 'ArrowRight' : 'ArrowLeft';
    if (Math.abs(dx) > 82 || Math.sign(dx) !== p.facing) g.keys[k] = true;
    if (Math.abs(dx) < 112 && f % 4 === 0) g.doAction('attack');
  });`);
  check('Terrón cae solo a golpes', ok(sword), sword);
  await openGame();
  const again = await run(`
    const kept = Terron.isDefeated(), b = document.getElementById('btn-start');
    b.click(); if (!gameInstance.isPlaying) b.click();   // con partida guardada pide confirmar
    step(30); return { kept, now: Terron.isDefeated(), playing: gameInstance.isPlaying };`);
  check('Vencido queda vencido, y en una partida nueva vuelve a estar', again.kept && !again.now && again.playing, again);
  const power = await run(`
    const g0 = gameInstance;
    g0.journal.save.notes['1:0'] = true; WindPull.isUnlocked(); WaterControl.learn(g0);
    let hold = 0;
    g0.loadRoom(7, 300, 410); g0.player.x = 560;
    const b = Terron.boss();
    let frames = 0, swings = 0;
    for (; b.alive && frames < 60 * 150; frames++) {
      const g = g0, p = g.player;
      g.isPaused = false; p.hp = p.maxHp; p.invulnerableTimer = 30; g.keys = {}; Stamina.refill();
      const px = p.x + 12, dx = b.cx - px, basin = Math.abs(px - 300) < Math.abs(px - 1140) ? 300 : 1140;
      Aim.touch(Math.atan2(b.cy - p.y - 19, dx));
      if (b.wet < 40) {
        if (hold || Math.abs(px - basin) < 200) { hold++; if (hold < 34) g.keys.KeyF = true; else hold = 0; }
        else g.keys[basin > px ? 'ArrowRight' : 'ArrowLeft'] = true;
      } else {
        hold = 0;
        if (Math.abs(dx) > 240) g.keys[dx > 0 ? 'ArrowRight' : 'ArrowLeft'] = true;
        else g.keys.KeyW = g.keys.KeyF = true;
      }
      if (p.isAttacking) swings++;
      g.update(g.STEP);
    }
    g0.keys = {}; Aim.touch(null);
    return { won: !b.alive, seconds: Math.round(frames / 60), swings, hp: b.hp };`);
  check('Terrón cae solo con agua y viento, sin espada', power.won && power.swings === 0, power);
  const glide = await run(`
    const g = gameInstance, p = g.player;
    const fall = (hold) => {
      g.loadRoom(29, 900, 60); g.enemies.length = 0;
      p.vy = 0; p.isGrounded = false; p.coyoteTime = 0; p.invulnerableTimer = 0;
      let n = 0;
      g.keys = hold ? { Space: true } : {};
      if (hold) g.doAction('jump');
      for (; !p.isGrounded && n < 600; n++) { g.isPaused = false; g.update(g.STEP); }
      g.keys = {};
      return n;
    };
    const before = fall(true);
    WindGlide.learn(g);
    return { before, free: fall(false), glide: fall(true), saved: localStorage.getItem('ruben_viento_v1') };`);
  check('El planeo hay que aprenderlo y frena la caída', glide.before < 90 && glide.free < 90 && glide.glide > glide.free * 2 && glide.saved.includes('"glide":true'), glide);
}

async function drinking({ openGame, run, check, title }) {
  title('Pociones');
  await openGame();
  await run('document.getElementById("btn-start").click(); step(60);');
  const potions = await run(`
    const g = gameInstance, p = g.player, q = (s) => document.querySelector(s), r = {};
    g.loadRoom(0, 80, 410); g.enemies = []; step(30);
    g.notification.textContent = ''; Potions.restore(); Potions.add(2, 'fuerte'); Potions.add(1, 'energia');
    const drink = () => { g.doAction('potion'); step(1); };
    p.hp = 1; drink(); step(420); r.cura = [p.hp, Potions.get('cura')];
    Potions.restore(Potions.save()); p.hp = 1;
    g.journal.open(); q('.gear-bag [data-item="fuerte"]').click(); q('.journal-equip-btn').click();
    r.slot = q('.gear-slots [data-kind="potion"]').dataset.item; g.journal.close();
    drink(); step(600); r.fuerte = [p.hp, Potions.get('fuerte'), Potions.activeEffects()];
    r.hud = q('#potion-count').textContent;
    const swings = () => { let n = 0; for (let i = 0, was = -1; i < 120; i++) { g.doAction('attack'); if (p.swingId !== was) { was = p.swingId; n++; } step(1); } return n; };
    const calm = [swings(), p.speed];
    Potions.select('energia'); drink(); r.faster = [swings() / calm[0], p.speed / calm[1]];
    step(1200); r.over = p.speed === calm[1] && p.mods.attackCooldown === 18;
    drink(); r.empty = Potions.get('energia');
    r.told = g.notification.textContent;
    r.saved = JSON.stringify(Potions.save());
    return r;
  `);
  check('Cada poción hace lo suyo, se elige en el Diario y se bebe sin avisos',
    potions.slot === 'fuerte' && potions.cura.join() === '2,4' && potions.fuerte.join() === '13,1,0' && potions.hud === '1' && potions.faster[0] > 1.4 &&
    potions.faster[1] === 1.25 && potions.over && potions.empty === 0 && potions.told === '' &&
    potions.saved === '{"pick":"energia","cura":4,"fuerte":1,"energia":0}', potions);
  const shop = await run(`
    const g = gameInstance, q = (s) => document.querySelector('#shop-modal ' + s), had = Coins.total;
    Coins.add(200 - had); MasterShop.open(g);
    q('[data-potion="fuerte"]').click(); q('[data-potion="energia"]').click(); q('[data-potion="fuerte"]').click();
    const r = { coins: Coins.total, fuerte: Potions.get('fuerte'), energia: Potions.get('energia'), msg: q('#shop-msg').textContent };
    MasterShop.close(); Coins.spend(Coins.total); Coins.add(had); Potions.restore();
    return r;
  `);
  check('La tienda cobra cada poción a su precio y no fía', shop.coins === 60 && shop.fuerte === 2 && shop.energia === 1 && /faltan 20/.test(shop.msg), shop);
}

// Juntar los emblemas de verdad (Ruben parado encima de cada uno), sala por sala
async function emblems({ openGame, run, check, title }) {
  title('Emblemas y mejoras');
  await openGame();
  const r = await run(`
    document.getElementById('btn-start').click(); step(30);
    const g = gameInstance, p = g.player, j = g.journal, q = (s) => document.querySelector('#journal-modal ' + s), all = (s) => document.querySelectorAll('#journal-modal ' + s).length;
    const r = { start: [p.maxHp, Stamina.getCapacity(), j.slotMax('charm')], at: {}, told: {} };
    let n = 0;
    g.world.rooms.forEach((room, id) => (room && room.collectibles || []).forEach((c) => {
      if (c.item !== 'emblema') return;
      if (g.world.currentRoomIndex !== id) g.loadRoom(id, c.x - 10, c.y - 20);
      g.enemies = []; p.dead = false; g.deathTimer = 0; p.hp = 5; p.vx = p.vy = 0; p.x = c.x - p.width / 2; p.y = c.y - p.height / 2;
      j.tick(); n++;
      if (n === 27) r.dmg = [j.statMult('dmg')];
      if (n === 28) r.dmg.push(j.statMult('dmg'));
      r.told[n] = g.notification.textContent;
      r.at[n] = [p.maxHp, p.hp, Stamina.getCapacity(), j.slotMax('charm')].join();
      if (n === 4 || n === 12) {
        j.selectedItem = 'emblema'; j.open();
        r['card' + n] = [all('.gear-rank.up'), all('.gear-rank.next'), all('.gear-slot .locked'), q('#journal-subtitle').textContent];
        j.close();
      }
    }));
    r.n = n;
    for (const [i, item] of ['brujula', 'retrato', 'farol', 'sello'].entries()) { j.save.collected['90:' + i] = item; j.toggleEquip(item); }
    r.equipped = j.save.equipped.join();
    j.persist(); SaveGame.saveNow();
    return r;`);
  check('Cada 4 emblemas, una mejora: vida, energía y un tercer recuerdo', r.start.join() === '20,1,2' && r.n === 28 &&
    r.at[3] === '20,5,1,2' && r.at[4] === '24,24,1,2' && r.at[5] === '24,5,1,2' && r.at[8] === '24,24,1.25,2' && r.at[12] === '24,24,1.25,3' &&
    r.at[16] === '28,28,1.25,3' && r.at[20] === '28,28,1.5,3' && r.at[24] === '36,36,1.5,3' && r.dmg.join() === '1,1.2', [r.at, r.dmg]);
  check('El aviso dice cuánto falta y qué se ganó', /3\/28 · falta 1 /.test(r.told[3]) && /Vida \+4/.test(r.told[4]) && /faltan 3/.test(r.told[5]), r.told);
  check('El Diario muestra las ganadas, la próxima y la ranura cerrada', r.card4.join('|') === '1|1|1|EMBLEMAS 4/28 · PRÓXIMA MEJORA: 8 · VALOR 0' &&
    r.card12.slice(0, 3).join() === '3,1,0', [r.card4, r.card12]);
  check('Entran tres recuerdos y no cuatro', r.equipped === 'brujula,retrato,farol', r.equipped);
  await openGame();
  const back = await run(`document.getElementById('btn-continue').click(); step(10);
    const p = gameInstance.player, j = gameInstance.journal;
    const r = [p.hp, p.maxHp, Stamina.getCapacity(), j.save.equipped.length].join();
    gameInstance.restartGame(); step(10);
    return [r, [p.hp, p.maxHp, Stamina.getCapacity(), j.save.equipped.length].join()];`);
  check('Siguen al CONTINUAR y se van al reiniciar', back[0] === '36,36,1.5,3' && back[1] === '20,20,1,0', back);
}

// Lugares de salas viejas a los que se vuelve con un poder (js/power-paths.js), con las teclas
async function powerPaths({ openGame, run, check, title }) {
  title('Caminos que abren los poderes');
  await openGame();
  const HELP = `
    // (aprender un poder o cambiar de sala reemplaza g.keys: se escribe siempre en el actual)
    const g = gameInstance, p = g.player, K = new Proxy({}, { set: (_, k, v) => { g.keys[k] = v; return true; } });
    const feet = () => Math.round(p.y + p.height), here = () => g.world.currentRoomIndex;
    const tick = () => { g.isPaused = false; p.hp = p.maxHp; Stamina.refill(); g.update(g.STEP); };
    const let_go = () => { g.keys = {}; };
    const settle = () => { let_go(); for (let i = 0; i < 200 && !(p.isGrounded && Math.abs(p.vx) < 0.1); i++) tick(); };
    const go = (room, x, floor) => { g.respawning = true; g.loadRoom(room, x, floor - 38); g.respawning = false; g.enemies = []; settle(); };
    const steer = (x) => { K.ArrowRight = p.x + 12 < x - 4; K.ArrowLeft = p.x + 12 > x + 4; };
    // Salta hacia x, vuelve a apretar en el aire y sigue así. Si hay corriente en rise, primero sube por ella
    const fly = (x, rise) => {
      const from = here(), base = p.standingOn, dir = Math.sign((rise || x) - p.x - 12);
      if (rise !== undefined && base) for (let i = 0; i < 150 && (dir > 0 ? p.x + 24 < base.x + base.w - 4 : p.x > base.x + 4); i++) { steer(rise); tick(); }
      K.Space = true; g.doAction('jump');
      let up = rise === undefined, top = feet();
      for (let i = 0; i < 900 && here() === from; i++) {
        if (i === 18) K.Space = false;
        if (i === 20) { K.Space = true; g.doAction('jump'); }
        const u = PowerPaths.updraftAt(p);
        if (rise !== undefined && u && p.y + 19 < u.y + 40) up = true;
        steer(up ? x : rise); tick(); top = Math.min(top, feet());
        if (i > 25 && p.isGrounded) break;
      }
      settle(); return top;
    };`;
  const air = await run(`${HELP}
    document.getElementById('btn-start').click(); step(30);
    const r = {};
    go(3, 1098, 460); r.before = [fly(1110), here()];
    Progress.write('tarjetas', { wind: true, water: true, guide: true, earth: true });
    WindGlide.learn(g);
    go(3, 1098, 460); fly(1110); r.up = [here(), feet(), Math.round(p.x)]; g.enemies = [];
    fly(275, 485); r.back = [here(), feet(), Math.round(p.x)];
    fly(700, 485); r.mid = [here(), feet(), Math.round(p.x)];
    fly(1250, 1045); r.nest = [here(), feet(), Math.round(p.x)];
    fly(1685, 1480); r.end = [here(), feet(), Math.round(p.x)];
    r.items = Object.keys(g.journal.save.collected).filter((k) => k.startsWith('32:')).length;
    K.ArrowLeft = true; for (let i = 0; i < 200 && here() === 32; i++) tick();
    settle(); r.fall = [here(), p.dead, feet()];
    return r;`);
  check('Corriente del bosque: sin planear no sube; planeando se llega a las copas, a sus tres premios y se vuelve cayendo',
    air.before[0] > 300 && air.before[1] === 3 && air.up[0] === 32 && air.up[1] === 460 && air.back[1] === 190 && air.mid[1] === 210 && air.nest[1] === 150 &&
    air.end[1] === 330 && air.items === 3 && air.fall.join() === '3,false,460', air);

  const water = await run(`${HELP}
    const r = { hits: [] };
    const walk = () => { go(9, 1520, 210); K.ArrowRight = true; for (let i = 0; i < 90; i++) tick(); const x = Math.round(p.x); settle(); return x; };
    r.shut = walk(); r.got = Object.keys(g.journal.save.collected).filter((k) => k.startsWith('9:')).length;
    WaterControl.learn(g);
    const toss = (x, deg) => {
      go(9, x, 270); Aim.touch(deg * Math.PI / 180);
      for (let i = 0; i < 70; i++) { K.KeyF = true; tick(); }
      K.KeyF = false; for (let i = 0; i < 100; i++) tick();
      Aim.touch(null);
      return PowerPaths.isOpen(9);
    };
    r.wrong = toss(1340, -150);
    for (const deg of [-55, -50, -45, -40, -35, -30]) if (toss(1380, deg)) { r.hits.push(deg); break; }
    for (let i = 0; i < 60; i++) tick();
    r.open = walk();
    r.items = Object.values(g.journal.save.collected).includes('espadon');
    r.emblem = g.world.rooms[9].collectibles[3].collected;
    r.saved = localStorage.getItem('ruben_caminos_v1');
    g.journal.toggleEquip('espadon'); tick(); g.render(); r.sword = p.gear.weapon;
    return r;`);
  check('Armería: la reja frena a Ruben, el agua en la rueda la abre y se saca la espada',
    water.shut <= 1536 && water.shut > 1520 && !water.wrong && water.hits.length === 1 && water.open > 1640 && water.items && water.emblem && water.sword === 'espadon', water);

  const earth = await run(`${HELP}
    const r = { best: 999 };
    // Sin pilar: saltos hacia la repisa desde todos los puntos de las dos ruinas vecinas
    const ledge = () => g.world.rooms[0].collectibles[2].collected;
    for (const [a, b, y] of [[480, 606, 290], [720, 876, 350], [970, 1106, 270]]) for (let x = a; x <= b; x += 14) for (const wait of [0, 12]) {
      go(0, x, y); K.Space = true; g.doAction('jump');
      for (let i = 0; i < 90; i++) { if (i >= wait) steer(700); tick(); r.best = Math.min(r.best, feet()); if (i > 5 && p.isGrounded) break; }
      let_go(); if (feet() === 110) r.cheat = [x, y];
    }
    r.before = !!ledge();
    EarthPower.learn(g);
    go(0, 500, 290); p.facing = 1; g.doAction('earth'); for (let i = 0; i < 60; i++) tick();
    const pl = EarthPower.pillars.find((q) => q.state);
    r.pillar = pl && [pl.x, pl.y];
    const cx = pl ? pl.x + 28 : 600;
    K.Space = true; g.doAction('jump'); for (let i = 0; i < 90; i++) { steer(cx); tick(); if (i > 5 && p.isGrounded) break; } settle(); r.on = feet();
    K.Space = true; g.doAction('jump'); for (let i = 0; i < 90; i++) { steer(690); tick(); if (i > 5 && p.isGrounded) break; } settle(); r.top = feet();
    r.after = !!ledge(); SaveGame.saveNow();
    return r;`);
  check('Repisa de la pradera: saltando no se llega; con un pilar sí', !earth.before && !earth.cheat && earth.on < 290 && earth.top === 110 && earth.after, earth);

  await openGame();
  const kept = await run(`document.getElementById('btn-continue').click(); step(10);
    const g = gameInstance, gate = () => { g.loadRoom(9, 1100, 410); return g.world.getCurrentRoom().platforms.some((q) => q.type === 'gate'); };
    const r = [gate()]; g.restartGame(); step(10); r.push(gate()); return r;`);
  check('La armería sigue abierta al CONTINUAR y se cierra al reiniciar', kept.join() === 'false,true', kept);
}

// Pisos flojos, plataformas móviles y pinches (js/hazards.js), con las teclas y sin ningún poder
async function hazards({ openGame, run, check, title }) {
  title('Peligros de las salas');
  await openGame();
  const HELP = `
    const g = gameInstance, p = g.player, K = new Proxy({}, { set: (_, k, v) => { g.keys[k] = v; return true; } });
    const feet = () => Math.round(p.y + p.height), room = () => g.world.getCurrentRoom(), here = () => g.world.currentRoomIndex;
    const tick = () => { g.isPaused = false; g.update(g.STEP); };
    const settle = () => { g.keys = {}; for (let i = 0; i < 60 && !(p.isGrounded && Math.abs(p.vx) < 0.1); i++) tick(); };
    const go = (id, x, floor) => { g.respawning = true; g.loadRoom(id, x, floor - 38); g.respawning = false; g.enemies = []; p.hp = p.maxHp; p.invulnerableTimer = 0; g.keys = {}; tick(); for (let i = 0; i < 20 && !p.isGrounded; i++) tick(); };
    const piece = (x) => room().platforms.find((q) => (q.x0 === undefined ? q.x : q.x0) === x && q.y > 25);
    // Corre hasta el borde y salta a la pieza q. Si se mueve, espera a que esté cerca
    const hop = (q) => {
      const from = p.standingOn, id = here();
      if (!q || !from) return false;      // ya se había caído
      const dir = Math.sign(q.x + q.w / 2 - p.x - 12);
      const gap = () => (dir > 0 ? q.x - p.x - 24 : p.x - q.x - q.w);
      const edge = () => (gap() < 60 && gap() > 0) || (dir > 0 ? from.x + from.w - p.x - 24 : p.x - from.x) < 10;
      for (let i = 0; i < 700 && !(edge() && gap() < 110 && q.y > feet() - 125); i++) {
        K.ArrowRight = dir > 0 && !edge(); K.ArrowLeft = dir < 0 && !edge();
        tick();
      }
      K.Space = true; g.doAction('jump');
      for (let i = 0; i < 90; i++) {
        const d = Math.max(q.x + 34, Math.min(q.x + q.w - 34, p.x + 12)) - p.x - 12; K.ArrowRight = d > 5; K.ArrowLeft = d < -5;
        tick();
        if (i > 4 && p.isGrounded) break;
      }
      g.keys = {};
      return p.isGrounded && here() === id && p.standingOn !== from;   // también vale una ruina de más arriba
    };
    const cross = (id, x, floor, path) => { go(id, x, floor); const bad = path.filter((n) => !hop(piece(n))); return [bad.join(), here(), p.hp === p.maxHp].join('/'); };`;
  const crossed = await run(`${HELP}
    document.getElementById('btn-start').click(); step(30);
    const r = {};
    r.go22 = cross(22, 60, 460, [525, 640, 740]); r.lift = cross(22, 1000, 460, [1140, 1310]);
    r.back22 = [cross(22, 1340, 460, [1140, 660 + 80]), cross(22, 760, 460, [640, 525, 0])];
    r.go28 = cross(28, 60, 460, [440, 640, 780, 1030, 1230, 1400, 1560]); r.back28 = cross(28, 1700, 460, [1400, 1230, 1030, 780, 640, 440, 0]);
    r.go16 = cross(16, 1240, 460, [1330, 1580]); r.back16 = cross(16, 1620, 460, [1330, 780]);
    r.stairs = cross(18, 200, 460, [250, 430, 250, 460, 680, 880, 1060]); r.top = feet();
    r.emblem22 = cross(22, 745, 460, [800, 940, 780]); r.emblemTop = feet();
    r.go4 = cross(4, 1000, 460, [1195, 1300]);
    return r;`);
  const clean = (s, id) => s === `/${id}/true`;
  check('Las salas con peligros se cruzan sin poderes y sin un rasguño, de ida y de vuelta', clean(crossed.go22, 22) && clean(crossed.lift, 22) && crossed.back22.every((s) => clean(s, 22)) &&
    clean(crossed.go28, 28) && clean(crossed.back28, 28) && clean(crossed.go16, 16) && clean(crossed.back16, 16) && clean(crossed.go4, 4) && clean(crossed.stairs, 18) && crossed.top === 140 && crossed.emblemTop === 170, crossed);

  const slab = await run(`${HELP}
    const r = {};
    go(18, 470, 300); const c = piece(430);
    r.on = p.standingOn === c;
    let n = 0; for (; n < 120 && p.isGrounded; n++) tick();
    r.falls = n; r.gone = !room().platforms.includes(c);
    for (n = 0; n < 60 && !p.isGrounded; n++) tick(); r.floor = feet();
    // Parado justo donde vuelve: espera a que se corra
    for (let i = 0; i < 160; i++) { p.x = 470; p.y = 290; p.vy = 0; tick(); } r.waits = !room().platforms.includes(c);
    p.x = 700; for (let i = 0; i < 4; i++) tick(); r.back = room().platforms.includes(c);
    go(18, 470, 300); for (let i = 0; i < 50; i++) tick(); g.loadRoom(19, 200, 410); g.loadRoom(18, 200, 410); r.reenter = room().platforms.includes(c);
    // La plataforma móvil lleva a Ruben quieto de punta a punta, y con Abajo + saltar se baja
    go(28, 820, 400); const m = piece(780); let lo = 1e9, hi = 0, off = 0; const dx = p.x - m.x;
    for (let i = 0; i < 260; i++) { tick(); lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); if (p.standingOn !== m || Math.abs(p.x - m.x - dx) > 0.01) off++; }
    r.ride = [Math.round(hi - lo), off];
    go(22, 1170, 420); const l = piece(1140); lo = 1e9; hi = 0; off = 0;
    for (let i = 0; i < 260; i++) { tick(); lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); if (p.standingOn !== l) off++; }
    r.lift = [Math.round(hi - lo), off];
    r.drop = [20, 80, 140, 200].map((k) => { go(22, 1170, 420); for (let i = 0; i < k; i++) tick(); K.ArrowDown = true; g.doAction('jump'); for (let i = 0; i < 12; i++) tick(); g.keys = {}; return p.y + 38 > l.y + 14; });
    return r;`);
  check('El piso flojo tiembla, se cae y vuelve, nunca encima de Ruben', slab.on && slab.falls >= 34 && slab.falls <= 40 && slab.gone && slab.floor === 460 && slab.waits && slab.back && slab.reenter, slab);
  check('Las plataformas móviles llevan a Ruben y se puede bajar de ellas', slab.ride.join() === '120,0' && slab.lift.join() === '130,0' && slab.drop.every(Boolean), slab);

  const thorns = await run(`${HELP}
    const r = {};
    go(20, 810, 460); K.ArrowRight = true; let hits = 0, hp = p.hp;
    for (let i = 0; i < 40; i++) { tick(); if (p.hp < hp) { hits++; hp = p.hp; g.keys = {}; } }
    settle(); r.hurt = [hits, p.maxHp - p.hp, p.x + 12 < 876];
    // Los de todas las salas se saltan de los dos lados
    r.jumped = [];
    g.world.rooms.forEach((q, id) => ((q && q.spikes) || []).forEach((s) => [1, -1].forEach((dir) => {
      go(id, dir > 0 ? s.x - 100 : s.x + s.w + 76, 460);
      const far = () => (dir > 0 ? s.x - p.x - 24 : p.x - s.x - s.w);
      K[dir > 0 ? 'ArrowRight' : 'ArrowLeft'] = true; for (let i = 0; i < 60 && far() > 22; i++) tick();
      K.Space = true; g.doAction('jump'); for (let i = 0; i < 60; i++) { tick(); if (i > 4 && p.isGrounded) break; }
      r.jumped.push(p.hp === p.maxHp && here() === id && (dir > 0 ? p.x > s.x + s.w : p.x + 24 < s.x));
    })));
    // Tajo hacia abajo: rebota sin lastimarse
    go(20, 780, 460); p.x = 900; p.y = 310; p.vy = 4; p.isGrounded = false; let up = false;
    for (let i = 0; i < 40 && !up; i++) { K.ArrowDown = true; if (p.y > 350) g.doAction('attack'); tick(); if (p.vy < -5) up = true; }
    r.pogo = [up, p.hp === p.maxHp, p.swingDY]; g.keys = {};
    // Un enemigo que cae encima se lastima, y las patrullas no los pisan solas
    r.safe = [8, 16, 20].map((id) => { go(id, 60, 460); g.enemies = room().spawnEnemies(); const h = g.enemies.map((e) => e.hp); for (let i = 0; i < 700; i++) { p.hp = p.maxHp; p.x = 60; tick(); if (here() !== id) return 'salio'; } return g.enemies.every((e, i) => e.hp === h[i]); });
    go(20, 60, 460); const e = new CrawlerEnemy(900, 436, 20), h = e.hp; g.enemies = [e]; for (let i = 0; i < 10; i++) tick(); r.foe = e.hp < h;
    return r;`);
  check('Los pinches lastiman una vez y rebotan; se saltan, y el tajo hacia abajo rebota', thorns.hurt.join() === '1,4,true' && thorns.jumped.length === 6 && thorns.jumped.every(Boolean) && thorns.pogo.every(Boolean), thorns);
  check('Lastiman a un enemigo que cae encima, y ninguna patrulla los pisa', thorns.foe && thorns.safe.every((s) => s === true), thorns);
}

async function wits({ openGame, run, check, title }) {
  title('Escudero, sapo y armadura');
  await openGame();
  const HELP = `
    const g = gameInstance, p = g.player, K = new Proxy({}, { set: (_, k, v) => { g.keys[k] = v; return true; } });
    const tick = (n = 1) => { for (let i = 0; i < n; i++) { g.isPaused = false; g.update(g.STEP); } };
    // Salón del Trono vacío, con Ruben en x y un solo enemigo
    const arena = (x, e, f = 1) => { g.respawning = true; g.loadRoom(10, x, 422); g.respawning = false; g.enemies = []; g.debrisItems = []; p.hp = p.maxHp; p.invulnerableTimer = 0; p.swingFrames = 0; p.vx = 0; g.keys = {}; tick(12); p.x = x; p.facing = f; g.enemies = [e]; return e; };
    const hit = () => { g.doAction('attack'); tick(34); };
    const blow = (dir, n) => { K[dir] = true; K.KeyF = true; tick(n); g.keys = {}; tick(8); };
    const shots = () => FrogShots.pool.filter((s) => s.on);`;
  const sh = await run(`${HELP}
    document.getElementById('btn-start').click(); step(30);
    g.journal.save.notes['1:0'] = true; tick(5);
    const r = {}, make = (x, f) => { const e = new ShieldEnemy(x, 436, 0); e.facing = f; e.speed = e.chaseSpeed = 0; return e; };
    let e = arena(640, make(690, -1)); hit(); r.front = [e.hp, e.shield];
    e = arena(640, make(690, 1)); hit(); r.back = e.hp;
    e = arena(696, make(690, -1)); p.y = 350; p.isGrounded = false; p.vy = 3; for (let i = 0; i < 30 && e.hp === 30; i++) { K.ArrowDown = true; if (e.y - p.y < 75) g.doAction('attack'); tick(); } r.above = [e.hp, p.vy < 0]; g.keys = {};
    e = arena(500, make(690, -1)); g.debrisItems = [new ThrowableDebris(505, 440)]; g.doAction('grab'); tick(3); g.doAction('grab'); tick(40); r.stone = [e.hp, g.debrisItems.filter((d) => d.active).length];
    // Con Ruben a la espalda tarda en darse vuelta, pero se da
    e = arena(640, new ShieldEnemy(700, 436, 100)); e.facing = 1; let n = 0; for (; n < 90 && e.facing === 1; n++) { p.x = e.x - 90; tick(); } r.turns = n;
    // El viento le saca el escudo sin llevárselo a él; después sí lo atrapa
    for (const [k, dir] of [['push', 'ArrowUp'], ['pull', 'ArrowDown']]) {
      e = arena(560, make(760, -1)); const x0 = e.x; let lost = 0;
      K[dir] = true; K.KeyF = true; for (n = 0; n < 160 && !lost; n++) { Stamina.refill && Stamina.refill(); tick(); if (!e.shield) lost = n; } const held = Math.round(Math.abs(e.x - x0)); tick(60);
      r[k] = [lost, held, k === 'pull' ? !!e.__wind : e.x > x0 + 20, g.debrisItems.filter((d) => d instanceof WoodShield).length]; g.keys = {}; tick(5);
    }
    e = arena(640, make(690, -1)); WindPull.stun(e, 100, 0, 0); hit(); r.wet = e.hp;
    // El escudo se levanta y se tira
    e = arena(640, make(690, -1)); e.disarm(-1); e.shield = false; tick(40); const s = g.debrisItems[0]; p.x = s.x; p.facing = 1; e.x = p.x + 310; e.grace = 0; tick(2); g.doAction('grab'); tick(3); r.held = p.carriedItem === s; g.doAction('grab'); tick(40); r.thrown = e.hp;
    e = arena(640, make(690, 1)); for (let i = 0; i < 2; i++) { hit(); p.x = e.x - 50; e.facing = 1; } r.dead = [e.alive, g.debrisItems.length];
    return r;`);
  check('El escudo para de frente; por la espalda, desde arriba y mojado no', sh.front.join() === '30,true' && sh.back === 15 && sh.above.join() === '15,true' && sh.stone.join() === '30,0' && sh.wet === 15 && sh.turns >= 38 && sh.turns < 60, sh);
  check('El viento le arranca el escudo, y el escudo se levanta y se tira', [sh.push, sh.pull].every((q) => q[0] > 5 && q[0] < 90 && q[1] < 6 && q[2] && q[3] === 1) && sh.held && sh.thrown === 5 && sh.dead.join() === 'false,1', sh);

  const fr = await run(`${HELP}
    const r = {}, wait = (e, n = 260) => { let i = 0; for (; i < n && !shots().length; i++) tick(); return i; };
    let e = arena(560, new FrogEnemy(860, 434)); r.waits = wait(e); for (let i = 0; i < 120 && shots().length; i++) tick(); r.hurt = [p.maxHp - p.hp, e.hp];
    // Con la espada vuelve, de lejos y de cerca, por arriba y de frente
    r.sword = [260, 340, 420, 150].map((d) => { e = arena(860 - d, new FrogEnemy(860, 434)); wait(e); for (let i = 0; i < 120 && shots().length && !shots()[0].back; i++) { if (shots()[0].x - p.x < 66) g.doAction('attack'); tick(); } const back = shots().length; for (let i = 0; i < 120 && shots().length; i++) tick(); return [back, p.maxHp - p.hp, e.alive].join(); });
    e = arena(1160, new FrogEnemy(860, 434), -1); wait(e); K.ArrowUp = true; K.KeyF = true; for (let i = 0; i < 150 && shots().length; i++) tick(); r.wind = [p.maxHp - p.hp, e.alive]; g.keys = {};
    // El escudero también para un cascote devuelto
    e = arena(560, new ShieldEnemy(760, 436, 0)); e.facing = -1; e.speed = e.chaseSpeed = 0; const s = FrogShots.fire({ mouthX: () => 650, mouthY: () => 445 }, 5, 0); s.g = 0; s.back = true; tick(30); r.shield = [e.hp, s.on];
    // Muy cerca salta para atrás; sin piso atrás se queda; no escupe a través de un muro
    e = arena(800, new FrogEnemy(860, 434)); const x0 = e.x; tick(40); r.hop = Math.round(e.x - x0) > 20 && e.alive;
    e = arena(560, new FrogEnemy(860, 434)); g.world.getCurrentRoom().platforms.push({ x: 700, y: 300, w: 20, h: 160, type: 'ruins' }); r.wall = wait(e) === 260; g.world.getCurrentRoom().platforms.pop();
    e = arena(560, new FrogEnemy(860, 434)); wait(e); g.loadRoom(9, 60, 410); r.clear = shots().length === 0;
    return r;`);
  check('El cascote del sapo lastima, y con la espada o soplando vuelve y lo vence', fr.waits > 60 && fr.waits < 200 && fr.hurt.join() === '3,25' && fr.sword.every((s) => s === '1,0,false') && fr.wind.join() === '0,false' && fr.shield.join() === '30,false', fr);
  check('El sapo salta para atrás, no escupe paredes y no quedan cascotes al cambiar de sala', fr.hop && fr.wall && fr.clear, fr);

  const ar = await run(`${HELP}
    const r = {}, till = (e, st, n = 400) => { let i = 0; for (; i < n && e.state !== st; i++) tick(); return i; };
    const make = (x = 700) => new ArmorEnemy(x, 414, 100);
    let e = arena(400, make()); tick(200); r.sleeps = [e.state, e.x]; p.x = e.x - 60; tick(10); r.wakes = e.state; p.x = e.x; tick(10); r.soft = p.maxHp - p.hp;
    e = arena(650, make()); till(e, 'slam'); tick(12); r.slam = p.maxHp - p.hp;
    e = arena(650, make()); till(e, 'lift'); tick(8); K.ArrowLeft = true; tick(34); g.keys = {}; r.dodge = p.maxHp - p.hp;
    const drop = () => { e = arena(664, make()); let n = 0; for (; n < 8 && e.state !== 'heap'; n++) { p.x = e.x - 34; p.invulnerableTimer = 90; hit(); } return n; };
    const coins = Coins.total; r.hits = drop(); r.heap = [e.state, e.alive, e.height, Math.round(e.y + e.height)]; p.x = 300; tick(6); r.unpaid = Coins.total === coins;
    r.again = till(e, 'walk'); r.risen = [e.hp, e.height, Math.round(e.y + e.height), e.alive];
    drop(); tick(20); p.x = e.x - 34; hit(); r.dead = e.alive; tick(3); r.paid = Coins.total > coins;
    drop(); p.x = e.x - 110; p.facing = 1; tick(20); K.ArrowUp = true; K.KeyF = true; for (let i = 0; i < 160 && e.alive; i++) tick(); g.keys = {}; r.blown = e.alive;
    e = arena(500, make()); e.setState('walk'); const x0 = e.x; K.ArrowDown = true; K.KeyF = true; tick(50); r.heavy = !e.__wind; g.keys = {};
    return r;`);
  check('La armadura duerme sin molestar, despierta y su mazazo se esquiva', ar.sleeps.join() === 'sleep,700' && ar.wakes === 'wake' && ar.soft === 0 && ar.slam === 5 && ar.dodge === 0, ar);
  check('Vencida se desarma y se vuelve a armar; en pedazos la vencen la espada o el viento', ar.hits === 3 && ar.heap.join() === 'heap,true,24,460' && ar.unpaid && ar.again > 200 && ar.risen.join() === '30,46,460,true' && !ar.dead && ar.paid && !ar.blown && ar.heavy, ar);

  // Copia del invitado del multijugador: solo recibe lo que manda netState()
  const net = await run(`${HELP}
    const r = {}, wire = (a, b) => b.applyNetState(JSON.parse(JSON.stringify(a.netState())));
    let a = arena(560, new FrogEnemy(860, 434)), b = new FrogEnemy(860, 434); wire(a, b); let most = 0; for (let i = 0; i < 200; i++) { tick(); b.facing = a.facing; if (i % 3 === 0) wire(a, b); b.update(g.world, WitKit.NOBODY); most = Math.max(most, shots().length); } r.frog = [most, a.shotN === b.shotN];
    a = arena(560, new ShieldEnemy(760, 436, 0)); b = new ShieldEnemy(760, 436, 0); wire(a, b); a.disarm(1); wire(a, b); b.update(g.world, WitKit.NOBODY); r.shield = [a.shield, b.shield];
    const late = new ShieldEnemy(760, 436, 0), d = g.debrisItems.length; wire(a, late); r.late = [late.shield, g.debrisItems.length === d];
    a = arena(650, new ArmorEnemy(700, 414, 100)); b = new ArmorEnemy(700, 414, 100); const seen = new Set(); r.same = true;
    for (let i = 0; i < 900; i++) { p.invulnerableTimer = 9; p.x = a.x - 34; if (i === 200) { a.hp = 0; a.die(); } tick(); wire(a, b); b.x = a.x; b.y = a.y; b.facing = a.facing; b.update(g.world, WitKit.NOBODY); seen.add(b.state); if (a.state !== b.state || a.height !== b.height) r.same = false; } r.seen = seen.size;
    // Cada estado se dibuja en los dos estilos
    for (const on of [true, false]) { PixelArt.setEnabled(on); for (const st of ArmorEnemy.STATES) { a = arena(560, new ArmorEnemy(700, 414, 100)); a.setState(st); g.render(); } for (const st of ['sit', 'gulp', 'spit']) { a = arena(560, new FrogEnemy(860, 434)); a.state = st; a.puff = 0.7; FrogShots.fire(a, -2, 0); g.render(); } a = arena(560, new ShieldEnemy(700, 436, 0)); a.disarm(1); g.render(); for (const k of [ShieldEnemy, FrogEnemy, ArmorEnemy]) { a = arena(560, new k(700, 400)); a.hp = 0; if (a.setState) a.setState('heap'); a.die(); a.dyingTimer = 12; g.render(); } }
    PixelArt.setEnabled(true);
    // En sus salas nadie se cae ni se muere solo
    r.rooms = []; g.world.rooms.forEach((q, id) => { const l = q && q.spawnEnemies ? q.spawnEnemies() : []; if (!l.some((e) => e instanceof ShieldEnemy || e instanceof FrogEnemy || e instanceof ArmorEnemy)) return; g.respawning = true; g.loadRoom(id, 60, 422); g.respawning = false; g.enemies = l; const f = Math.round(p.y); for (let i = 0; i < 700; i++) { for (const e of l) e.update(g.world, WitKit.NOBODY); } r.rooms.push([id, l.every((e) => e.alive)].join(':')); });
    return r;`);
  check('En multijugador el invitado ve lo mismo que el anfitrión', net.frog[0] >= 2 && net.frog[1] && net.shield.join() === 'false,false' && net.late.join() === 'false,true' && net.same && net.seen >= 7, net);
  check('En sus salas ninguno se cae ni se muere solo', net.rooms.length >= 13 && net.rooms.every((s) => s.endsWith('true')), net);
}

async function saves({ openGame, run, check, title }) {
  title('Guardar y CONTINUAR');
  await openGame();
  const before = await run(`
    document.getElementById('btn-start').click();
    const g = gameInstance;
    g.loadRoom(4, 200, 410); step(10);
    SaveGame.setPoint(g, g.world.rooms[4].tablets.find((t) => t.letter));
    g.loadRoom(5, 80, 410); step(10);
    g.world.rooms[2].keyItem.collected = true; g.player.keys = 1;
    WaterControl.learn(g); EarthPower.learn(g);
    g.journal.save.notes['1:0'] = true; g.journal.persist();
    Coins.add(26); SaveGame.saveNow();
    return { room: 4, coins: Coins.total };
  `);
  await openGame();
  const after = await run(`document.getElementById('btn-continue').click(); step(10); ${STATE}`);
  check('Vuelve a la última carta con monedas, llave y poderes', after.room === before.room && after.coins === before.coins &&
    after.keys === 1 && after.key && after.wind && after.water && after.earth, after);

  // El formato de los guardados no puede cambiar: hay partidas reales hechas con él
  title('Partidas guardadas viejas');
  await run(`
    gameInstance.isPlaying = false;
    localStorage.clear();
    const old = {
      ruben_partida_v1: '{"v":1,"room":13,"x":300,"y":400,"keys":1,"potions":3,"visited":[0,1,3,13],"rooms":{"1":{"door":1},"2":{"key":1}}}',
      ruben_diario_v1: '{"collected":{"0:0":"emblema"},"notes":{"1:0":true},"valor":7,"equipped":[]}',
      ruben_monedas_v1: '{"total":123,"n":4,"lucky":9}',
      ruben_abismo_v1: '{"falls":2,"back":{"room":3,"x":500,"y":410}}',
      ruben_tierra_v1: '{"learned":true,"mine":true}',
      ruben_tarjetas_elemento_v1: '{"wind":true,"water":true,"guide":true,"earth":true}',
      ruben_recuerdos_v1: '{"wind":true,"water":true}',
      ruben_agua_v1: '1', ruben_agua_maestria_v1: '0.8', ruben_energia_v1: '99999'
    };
    for (const k in old) localStorage.setItem(k, old[k]);
  `);
  await openGame();
  const old = await run(`document.getElementById('btn-continue').click(); step(10);
    const g = gameInstance;
    return { room: g.world.currentRoomIndex, keys: g.player.keys, key: g.world.rooms[2].keyItem.collected, door: !g.world.rooms[1].door.isLocked, potions: Potions.count,
      coins: Coins.total, valor: g.journal.save.valor, emblem: g.journal.save.collected['0:0'], falls: Abyss.state().falls,
      back: Abyss.state().back, wind: WindPull.isUnlocked(), water: WaterControl.isLearned(), upgraded: WaterControl.isUpgraded(),
      earth: EarthPower.isLearned(), mine: EarthPower.isMineOpen(), memory: Memories.seen('wind'), card: ElementCard.isOpen(),
      energy: Stamina.getCapacity() > 1 };`);
  const want = { room: 13, keys: 1, key: true, door: true, potions: 3, coins: 123, valor: 7, emblem: 'emblema', falls: 2,
    back: { room: 3, x: 500, y: 410 }, wind: true, water: true, upgraded: true, earth: true, mine: true, memory: true, card: false, energy: true };
  const diff = Object.keys(want).filter((k) => JSON.stringify(want[k]) !== JSON.stringify(old[k]));
  check('Se leen completas', !diff.length, diff.map((k) => `${k}: ${JSON.stringify(old[k])}, esperaba ${JSON.stringify(want[k])}`));

  // 27/12: la Cornisa pasó de la sala 7 a la 28
  title('Partida guardada en la vieja sala 7');
  await run(`gameInstance.isPlaying = false;
    localStorage.clear();
    localStorage.setItem('ruben_partida_v1', '{"v":1,"room":7,"x":1800,"y":410,"keys":0,"visited":[0,7],"rooms":{}}');
    localStorage.setItem('ruben_diario_v1', '{"collected":{"7:0":"emblema"},"notes":{},"valor":0,"equipped":[]}');
    localStorage.setItem('ruben_abismo_v1', '{"falls":1,"back":{"room":7,"x":60,"y":410}}');`);
  await openGame();
  const r = await run(`document.getElementById('btn-continue').click(); step(10);
    const g = gameInstance;
    return { room: g.world.currentRoomIndex, taken: g.world.rooms[28].collectibles[0].collected, emblems: g.journal.save.collected, back: Abyss.state().back.room };`);
  check('Sigue en la Cornisa (28), con su emblema', r.room === 28 && r.taken && JSON.stringify(r.emblems) === '{"28:0":"emblema"}' && r.back === 28, r);
}

async function resetting({ openGame, run, check, title }) {
  title('Guardado dañado');
  await openGame();
  await run(`localStorage.clear();
    for (const k of ['partida', 'diario', 'monedas', 'abismo', 'tierra', 'tarjetas_elemento', 'recuerdos', 'cartas', 'agua', 'agua_maestria', 'energia'])
      localStorage.setItem('ruben_' + k + '_v1', '{roto');`);
  await openGame();
  const broken = await run(`document.getElementById('btn-start').click(); step(30); ${STATE}`);
  check('Un guardado dañado no traba el juego', broken.room === 0 && broken.coins === 0 && !broken.wind && !broken.water && !broken.earth, broken);

  title('Reiniciar juego');
  await run(`const g = gameInstance;
    WaterControl.learn(g); EarthPower.learn(g); WindGlide.learn(g); g.journal.save.notes['1:0'] = true; g.journal.persist(); Coins.add(50);
    for (const k of ['agua_maestria', 'energia', 'recuerdos', 'cartas', 'tarjetas_elemento']) localStorage.setItem('ruben_' + k + '_v1', '1');
    localStorage.setItem('ruben_volumen_v1', '{"music":0.3,"sfx":0.6}');
    g.togglePause(true);
    const b = document.getElementById('btn-pause-newgame'); b.click(); b.click(); step(120);`);
  const reset = await run(STATE);
  check('Vuelve a la sala 0 sin monedas, llave ni poderes', reset.room === 0 && reset.coins === 0 && reset.keys === 0 && !reset.key &&
    !reset.wind && !reset.water && !reset.earth, reset);
  const kept = JSON.parse(await run(`return ${SAVES}`));
  // Diario, monedas y partida se vuelven a guardar en cero; lo demás no tiene que quedar
  const left = Object.keys(kept).filter((k) => /_(agua|agua_maestria|viento|energia|tierra|recuerdos|cartas|tarjetas_elemento)_v1$/.test(k));
  check('No queda guardado ningún poder, recuerdo ni tarjeta', !left.length, left);
  check('Las opciones (volumen) se conservan', kept.ruben_volumen_v1 === '{"music":0.3,"sfx":0.6}', kept.ruben_volumen_v1);
  await openGame();
  const clean = await run(`document.getElementById('btn-continue').click(); step(10); ${STATE}`);
  check('Sigue borrado después de recargar', clean.room === 0 && clean.coins === 0 && !clean.wind && !clean.water && !clean.earth, clean);
}

(async () => {
  console.log(`=== Prueba jugando (Ruben: En Busca de Angelo) ===\n${root}`);
  const t0 = Date.now();
  const timer = setTimeout(async () => {
    console.error(`\n[ERROR] La prueba pasó de ${LIMIT_MS / 1000} s: algo se trabó.`);
    await Promise.all([...open].map((close) => close()));
    process.exit(1);
  }, LIMIT_MS);
  // De a pocas a la vez, las más largas primero: con un navegador por parte la PC se atasca
  const queue = [Object.assign(allRooms(true), { webgl: true }), dialogs, windRoad, crossing, drinking, allRooms(false), saves, powerPaths, hazards, wits, emblems, resetting, playing, letters, tallRoom];
  const worker = async () => { while (queue.length) await part(queue.shift()); };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  clearTimeout(timer);
  console.log(`\n------------------------------------------------------------\nResultado: ${failures ? failures + ' error(es)' : '¡Todo en orden!'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(failures ? 1 : 0);
})();
