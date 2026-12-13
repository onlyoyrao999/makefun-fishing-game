// Screenshot scenes behind ?shot=start|play|catch|log&seed=N. Each stages a
// real moment of the game — same world, same renderer — so the frame is
// exactly what a player sees: title at dawn, a fish on the line mid-fight,
// the catch card, and the log + shop value of the day.
import { SPECIES, STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { depthY, lakeX } from './world.js';

function run(world, seconds, held = false) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, held, 0);
}

function seedCatch(state, speciesId, kg, value, clock, perfect) {
  const species = SPECIES.find((s) => s.id === speciesId);
  state.caught.push({ species, kg, value, clock, perfect });
  state.totalValue += value;
  state.coins += value;
}

function stagePlay(world) {
  const s = world.state;
  s.clock = 7.4; s.dayLeft = 210 * (1 - (7.4 - 6) / 13);
  s.coins = 148; s.combo = 2; s.bestCombo = 2; s.casts = 6;
  s.levels = { rod: 1, line: 1, bait: 1, basket: 0 };
  seedCatch(s, 'perch', 0.84, 14, 6.4, true);
  seedCatch(s, 'trout', 2.31, 96, 6.9, true);
  seedCatch(s, 'bream', 1.62, 31, 7.2, false);
  s.coins = 148;
  // Mid-fight: an Ember Koi on the line, tension in the green, rod bent.
  const koi = SPECIES.find((sp) => sp.id === 'koi');
  s.phase = 'reeling';
  s.perfect = true;
  s.tension = 56; s.strain = 0; s.slack = 0; s.rodBend = 0.62;
  s.fish = {
    species: koi, kg: 2.86, value: 212, distM: 21.5,
    x: lakeX(21.5), y: depthY(0.34), stamina: 0.72, maxStamina: 1.28,
    surge: 0.4, surgeTimer: 1.2, phase: 2.1, splashTimer: 0,
  };
  s.bobber.x = s.fish.x; s.bobber.y = 438;
  s.message = 'Perfect hook! Keep the tension in the green.';
  s.messageTimer = 3;
  s.weather = { id: 'clear', name: 'Clear dawn', bite: 1, rare: 1, icon: 'sun' };
  run(world, 0.4, true);
  // Re-pin the fight after ambient steps so the frame is exact.
  s.phase = 'reeling'; s.tension = 58; s.rodBend = 0.64; s.shake = 0;
  if (s.fish) { s.fish.distM = 20.8; s.fish.x = lakeX(20.8); s.fish.y = depthY(0.14); }
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    stagePlay(world);
    return { screen: SCREEN_PLAY, best: 412 };
  }
  if (name === 'catch') {
    stagePlay(world);
    const koi = SPECIES.find((sp) => sp.id === 'koi');
    s.phase = 'caught'; s.cardTimer = 4;
    s.lastCatch = { species: koi, kg: 2.86, value: 212, clock: 7.42, perfect: true };
    s.caught.push(s.lastCatch);
    s.totalValue += 212; s.coins += 212; s.combo = 3; s.bestCombo = 3;
    s.fish = null; s.tension = 0; s.rodBend = 0.1;
    s.message = ''; s.messageTimer = 0;
    run(world, 0.3);
    s.phase = 'caught'; s.cardTimer = 4;
    return { screen: SCREEN_PLAY, best: 412 };
  }
  if (name === 'log') {
    s.clock = 16.8; s.dayLeft = 210 * (1 - (16.8 - 6) / 13);
    s.coins = 96; s.casts = 17; s.combo = 1; s.bestCombo = 3;
    s.levels = { rod: 2, line: 1, bait: 2, basket: 1 };
    seedCatch(s, 'perch', 0.84, 14, 6.4, true);
    seedCatch(s, 'trout', 2.31, 96, 6.9, true);
    seedCatch(s, 'koi', 2.86, 212, 7.4, true);
    seedCatch(s, 'pike', 4.12, 118, 9.1, false);
    seedCatch(s, 'roach', 0.62, 9, 10.3, false);
    seedCatch(s, 'moonfish', 1.94, 238, 12.6, true);
    seedCatch(s, 'catfish', 6.4, 141, 14.2, false);
    seedCatch(s, 'bream', 1.62, 31, 15.5, false);
    s.coins = 96;
    s.phase = 'aim'; s.aimM = 34; s.overlay = 'log';
    run(world, 0.5);
    s.overlay = 'log'; s.phase = 'aim';
    return { screen: SCREEN_PLAY, best: 412 };
  }
  // start: title over a living dawn lake, bobber ready, fish below.
  run(world, 2.5);
  s.clock = 6.35; s.dayLeft = 210 * (1 - 0.35 / 13);
  s.phase = 'aim'; s.aimM = 30;
  return { screen: SCREEN_TITLE, best: 412 };
}
