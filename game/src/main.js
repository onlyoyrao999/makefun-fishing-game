// Boot and the one loop: input every frame, the world in fixed 1/60 steps,
// the renderer paints. Screens: title, play, paused; the world's own phases
// (aim, cast, wait, bite, reel, caught, day end) run inside play.
//
// ?seed=N fixes the day. ?shot=start|play|catch|log (&seed=N) stages that
// scene, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CAST, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EV } from './world.js';
import { ACT, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  // Paint once synchronously too: headless screenshot tools may capture
  // before the first animation frame fires.
  renderer.draw(world.state, scene.screen, scene.best, false);
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let ambientTimer = 4;

  const announce = (msg) => { status.textContent = msg; };

  function startDay() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('A new day on the lake. Aim with arrow keys or mouse, hold Space to charge a cast.');
  }

  function onEvents(events) {
    if (events & EV.CAST) audio.castWhoosh();
    if (events & EV.PLOP) audio.plop();
    if (events & EV.NIBBLE) { audio.nibble(); announce('A nibble… wait for the dive.'); }
    if (events & EV.BITE) { audio.bite(); announce('Bite! Strike now!'); }
    if (events & EV.HOOKED) announce(`Hooked a ${world.state.fish.species.name}! Hold to reel, ease off in the red.`);
    if (events & EV.REEL) audio.reelTick();
    if (events & EV.CAUGHT) {
      const c = world.state.lastCatch;
      audio.fanfare(c.species.rarity);
      audio.coin();
      announce(`Caught a ${c.species.name}, ${c.kg.toFixed(2)} kilograms, worth ${c.value} coins. ${world.state.caught.length} fish today.`);
    }
    if (events & EV.SNAPPED) { audio.snap(); announce('The line snapped.'); }
    if (events & EV.ESCAPED) { audio.escape(); announce('The fish shook free.'); }
    if (events & EV.MISSED) announce('Missed it.');
    if (events & EV.WEATHER) announce(`Weather: ${world.state.weather.name}.`);
    if (events & EV.DAY_END) {
      audio.dayEnd();
      const total = world.state.totalValue;
      if (total > best) { best = total; saveBest(best); }
      announce(`Dusk. ${world.state.caught.length} fish, the day was worth ${total} coins. Press Space for another dawn.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (!actions) return;
    audio.unlock();
    if (actions & ACT.MUTE) announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    if (screen === SCREEN_TITLE) {
      if (actions & ACT.PRESS) startDay();
      return;
    }
    if (actions & ACT.PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); return; }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACT.PAUSE | ACT.PRESS | ACT.CLOSE)) { screen = SCREEN_PLAY; announce('Playing.'); }
      return;
    }
    const s = world.state;
    if (actions & ACT.RESTART) { startDay(); return; }
    if (s.phase === 'dayend') {
      if (actions & ACT.PRESS) startDay();
      return;
    }
    if (actions & ACT.SHOP) { world.toggleOverlay('shop'); return; }
    if (actions & ACT.LOG) { world.toggleOverlay('log'); return; }
    if (actions & ACT.CLOSE && s.overlay) { s.overlay = null; return; }
    if (s.overlay === 'shop') {
      const buys = [ACT.BUY1, ACT.BUY2, ACT.BUY3, ACT.BUY4];
      for (let i = 0; i < 4; i += 1) {
        if (actions & buys[i]) {
          if (world.buy(i)) audio.buy(); else audio.deny();
        }
      }
      return;
    }
    if (s.overlay) return;
    if (actions & ACT.PRESS) onEvents(world.press());
    if (actions & ACT.RELEASE) onEvents(world.release());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The lake lives behind the title: swimmers, ripples, dawn light.
      while (accumulator >= STEP) { world.step(STEP, false, 0); accumulator -= STEP; }
      world.state.clock = 6.35;
      world.state.dayLeft = 210;
    } else if (screen === SCREEN_PLAY) {
      const pointer = input.pointer();
      if (pointer && world.state.phase === 'aim') {
        const metres = ((pointer.x - 360) / 860) * CAST.maxM;
        world.setAim(metres);
      }
      while (accumulator >= STEP) {
        onEvents(world.step(STEP, input.held(), input.aimDirection()));
        accumulator -= STEP;
        if (world.state.phase === 'dayend') { accumulator = 0; break; }
      }
    } else {
      accumulator = 0;
    }
    // Sparse ambience: dawn birds and water lapping the dock.
    ambientTimer -= Math.min((now - last) / 1000 + 0.016, 0.05);
    if (ambientTimer <= 0) {
      ambientTimer = 3.5 + Math.random() * 5;
      if (screen !== SCREEN_PAUSED) {
        if (world.state.clock < 9 || world.state.clock > 17) audio.chirp();
        else audio.lapWater();
      }
    }
    renderer.draw(world.state, screen, best, audio.muted());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('First Light Fishing. Press Space or click to start the day.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
