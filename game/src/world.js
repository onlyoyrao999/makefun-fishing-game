// The lake's rules and state, with no drawing and no browser in it.
// Phases: aim -> charging -> flying -> waiting -> bite -> reeling ->
// caught (card) -> aim ... plus shop/log overlays and the day's end.
// step() advances one fixed step and returns event flags for sound/announce.
import { ANGLER, CAST, DAY_SECONDS, FIELD, FIGHT, RARITY, SPECIES, UPGRADES, WEATHERS, WEATHER_SECONDS } from './config.js';

export const EV = {
  CAST: 1, PLOP: 2, NIBBLE: 4, BITE: 8, HOOKED: 16, CAUGHT: 32,
  SNAPPED: 64, ESCAPED: 128, MISSED: 256, WEATHER: 512, DAY_END: 1024, REEL: 2048,
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const lakeX = (metres) => 360 + (metres / CAST.maxM) * 860; // cast distance -> scene x
export const depthY = (depth) => FIELD.surfaceY + 26 + depth * (FIELD.height - FIELD.surfaceY - 70);

export function createWorld(random) {
  const state = {
    phase: 'aim', overlay: null, // null | 'shop' | 'log'
    time: 0, dayLeft: DAY_SECONDS, clock: 6, weather: WEATHERS[0], weatherTimer: WEATHER_SECONDS,
    aimM: 24, power: 0, powerDir: 1, charging: false,
    bobber: { x: ANGLER.rodTipX, y: ANGLER.rodTipY, vx: 0, vy: 0, targetM: 24, dip: 0 },
    lureDepth: 0.45, waitTimer: 0, nibbles: 0, biteTimer: 0, biteAge: 0,
    fish: null, // hooked fish {species, kg, value, x, y, distM, stamina, surge, surgeTimer}
    tension: 0, strain: 0, slack: 0, perfect: false,
    coins: 30, caught: [], totalValue: 0, combo: 0, bestCombo: 0, casts: 0,
    levels: { rod: 0, line: 0, bait: 0, basket: 0 },
    message: '', messageTimer: 0, lastCatch: null, cardTimer: 0,
    swimmers: [], ripples: [], particles: [], bubbles: [],
    rodBend: 0, shake: 0, castSweet: 0,
  };

  function spawnSwimmers() {
    state.swimmers = [];
    for (let i = 0; i < 9; i += 1) {
      const sp = random.weighted(SPECIES, SPECIES.map((s) => 10 / (1 + s.rarity * 2.2)));
      state.swimmers.push({
        species: sp, x: random.range(380, 1240), depth: clamp(sp.depth + random.range(-0.12, 0.12), 0.08, 0.95),
        dir: random() < 0.5 ? -1 : 1, speed: random.range(14, 34), phase: random.range(0, 6.28),
        size: random.range(0.7, 1.25),
      });
    }
  }

  function reset() {
    state.phase = 'aim'; state.overlay = null;
    state.time = 0; state.dayLeft = DAY_SECONDS; state.clock = 6;
    state.weather = WEATHERS[0]; state.weatherTimer = WEATHER_SECONDS;
    state.aimM = 24; state.power = 0; state.charging = false;
    state.bobber.x = ANGLER.rodTipX; state.bobber.y = ANGLER.rodTipY; state.bobber.dip = 0;
    state.fish = null; state.tension = 0; state.strain = 0; state.slack = 0;
    state.coins = 30; state.caught = []; state.totalValue = 0;
    state.combo = 0; state.bestCombo = 0; state.casts = 0;
    state.levels = { rod: 0, line: 0, bait: 0, basket: 0 };
    state.message = ''; state.lastCatch = null; state.ripples = []; state.particles = []; state.bubbles = [];
    spawnSwimmers();
  }

  function say(text, seconds = 2.6) { state.message = text; state.messageTimer = seconds; }

  // Which species takes the bait: distance, lure depth, bait tier, weather
  // and time of day all bend the weights toward the deep, shy, valuable end.
  function rollSpecies(distM) {
    const bait = state.levels.bait;
    const far = distM / CAST.maxM;
    const weights = SPECIES.map((sp) => {
      let w = 26 / (1 + sp.rarity * sp.rarity * 2.6);
      w *= 1 + far * sp.rarity * 0.9; // long casts reach rarer water
      w *= 1 + bait * sp.rarity * 0.55;
      w *= state.weather.rare ** sp.rarity;
      const depthGap = Math.abs(sp.depth - state.lureDepth);
      w *= Math.max(0.25, 1.35 - depthGap * 1.5);
      if (sp.id === 'moonfish' && (state.clock < 7.5 || state.clock > 17.5)) w *= 3;
    // Golden hour: the first and last hour stir every rare fish in the lake.
    if (state.clock < 7 || state.clock > 18) w *= 1 + sp.rarity * 0.45;
      if (sp.id === 'golden-carp' && Math.abs(distM - 34) < 5) w *= 2.4; // the far weed bed
      return w;
    });
    return random.weighted(SPECIES, weights);
  }

  function makeFish(distM) {
    const species = rollSpecies(distM);
    const kg = species.minKg + (species.maxKg - species.minKg) * random() ** 1.6;
    const comboMult = 1 + state.combo * 0.12 * (1 + state.levels.basket * 0.35);
    const value = Math.max(2, Math.round(kg * species.coinsPerKg * (1 + species.rarity * 0.3) * comboMult));
    return {
      species, kg, value, distM, x: lakeX(distM), y: depthY(species.depth),
      stamina: 0.55 + species.strength * 0.5 + kg * 0.06, maxStamina: 0,
      surge: 0, surgeTimer: random.range(0.8, 1.8), phase: random.range(0, 6.28), splashTimer: 0,
    };
  }
  function setAim(metres) {
    if (state.phase === 'aim') state.aimM = clamp(metres, CAST.minM, CAST.maxM);
  }

  function toggleOverlay(name) {
    if (state.phase === 'dayend') return;
    state.overlay = state.overlay === name ? null : name;
  }

  function buy(index) {
    const up = UPGRADES[index];
    if (!up) return false;
    const level = state.levels[up.id];
    if (level >= 3 || state.coins < up.costs[level]) return false;
    state.coins -= up.costs[level];
    state.levels[up.id] = level + 1;
    say(`${up.tiers[level + 1]} — yours.`, 2.2);
    return true;
  }

  // The one button: press starts a charge (or strikes / confirms), release casts.
  function press() {
    if (state.overlay) { state.overlay = null; return 0; }
    if (state.phase === 'aim') {
      state.phase = 'charging'; state.charging = true;
      state.power = 0; state.powerDir = 1;
      return 0;
    }
    if (state.phase === 'bite') return strike();
    if (state.phase === 'waiting') { // struck too soon: spooked, reel in empty
      state.combo = 0;
      say('Too soon — you spooked it.', 2);
      backToAim();
      return EV.MISSED;
    }
    if (state.phase === 'caught') { backToAim(); return 0; }
    return 0;
  }

  function release() {
    if (state.phase !== 'charging') return 0;
    state.charging = false;
    const sweet = 1 - Math.abs(state.power - CAST.sweetSpot);
    const distM = clamp(CAST.minM + (state.aimM - CAST.minM) * (0.35 + state.power * 0.75), CAST.minM, CAST.maxM);
    state.bobber.targetM = distM;
    state.bobber.x = ANGLER.rodTipX; state.bobber.y = ANGLER.rodTipY;
    const tx = lakeX(distM);
    const flight = 0.85 + distM / 60;
    state.bobber.vx = (tx - state.bobber.x) / flight;
    state.bobber.vy = (FIELD.surfaceY - state.bobber.y) / flight - 0.5 * 620 * flight;
    state.phase = 'flying';
    state.casts += 1;
    state.castSweet = sweet;
    return EV.CAST;
  }

  function backToAim() {
    state.phase = 'aim'; state.fish = null; state.tension = 0;
    state.strain = 0; state.slack = 0; state.bobber.dip = 0;
    state.bobber.x = ANGLER.rodTipX; state.bobber.y = ANGLER.rodTipY;
  }

  function landBobber() {
    state.phase = 'waiting';
    state.bobber.y = FIELD.surfaceY;
    state.lureDepth = clamp(0.2 + (state.bobber.targetM / CAST.maxM) * 0.65 + random.range(-0.08, 0.08), 0.1, 0.95);
    const baitSpeed = 1 + state.levels.bait * 0.22;
    state.waitTimer = random.range(1.6, 4.6) / (state.weather.bite * baitSpeed);
    state.nibbles = random.int(0, 2);
    ripple(state.bobber.x, 1);
    splash(state.bobber.x, FIELD.surfaceY, 10, '#dff3f2');
    if (state.castSweet > 0.93) say('Perfect cast — right on the spot!', 1.8);
    return EV.PLOP;
  }

  function strike() {
    const fish = makeFish(state.bobber.targetM);
    fish.maxStamina = fish.stamina;
    state.fish = fish;
    state.phase = 'reeling';
    state.perfect = state.biteAge <= FIGHT.perfectWindow;
    state.tension = 34; state.strain = 0; state.slack = 0;
    splash(fish.x, FIELD.surfaceY, 16, '#ffffff');
    ripple(fish.x, 1.6);
    say(state.perfect ? 'Perfect hook! Keep the tension in the green.' : 'Hooked! Hold to reel, ease off in the red.', 2.4);
    return EV.HOOKED;
  }
  function ripple(x, scale) {
    state.ripples.push({ x, r: 4, scale, alpha: 0.75 });
    if (state.ripples.length > 24) state.ripples.shift();
  }
  function splash(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-90, 90), vy: random.range(-190, -40),
        life: random.range(0.35, 0.8), color, size: random.range(1.6, 3.6),
      });
    }
  }
  function bubble(x, y) {
    state.bubbles.push({ x: x + random.range(-8, 8), y, r: random.range(1.5, 4), speed: random.range(24, 52) });
  }

  function landFish() {
    const fish = state.fish;
    const entry = {
      species: fish.species, kg: fish.kg, value: fish.value,
      clock: state.clock, perfect: state.perfect,
    };
    state.caught.push(entry);
    state.lastCatch = entry;
    state.coins += fish.value;
    state.totalValue += fish.value;
    if (state.perfect) { state.combo += 1; state.bestCombo = Math.max(state.bestCombo, state.combo); }
    else state.combo = 0;
    state.phase = 'caught';
    state.cardTimer = 4.2;
    state.tension = 0;
    splash(ANGLER.x + 70, FIELD.surfaceY, 22, '#ffe9b8');
    return EV.CAUGHT;
  }

  function loseFish(kind) {
    state.combo = 0;
    say(kind === 'snap' ? 'The line snapped! Ease off when it surges.' : 'It shook free — keep some tension on.', 2.6);
    backToAim();
    return kind === 'snap' ? EV.SNAPPED : EV.ESCAPED;
  }

  // The fight: holding reels the fish in and loads the line; the fish
  // surges in bursts. Red-zone strain snaps the line, slack lets it escape,
  // and a tired fish (stamina spent) comes in far more easily.
  function stepFight(dt, held) {
    const fish = state.fish;
    let events = 0;
    fish.phase += dt * (4 + fish.species.strength);
    fish.surgeTimer -= dt;
    if (fish.surgeTimer <= 0) {
      fish.surge = random.range(0.5, 1) * fish.species.strength;
      fish.surgeTimer = random.range(0.9, 2.1);
      if (fish.y < FIELD.surfaceY + 90) { splash(fish.x, FIELD.surfaceY, 8, '#eaf7f5'); ripple(fish.x, 1.2); }
    }
    fish.surge = Math.max(0, fish.surge - dt * 0.9);
    const tired = 1 - fish.stamina / fish.maxStamina;
    const rod = state.levels.rod;
    const safe = FIGHT.tensionSafe + state.levels.line * 6;

    if (held) {
      state.tension += dt * (30 - rod * 4 + fish.surge * 34 * (1 - tired * 0.55));
      const reelRate = (2.6 + rod * 0.75) * (0.55 + tired * 0.8);
      fish.distM -= reelRate * dt * (state.tension > safe ? 0.45 : 1);
      fish.stamina -= dt * (0.16 + rod * 0.03);
      if (Math.random() < dt * 14) events |= EV.REEL;
    } else {
      state.tension -= dt * 46;
      fish.distM += dt * fish.surge * 1.5 * (1 - tired * 0.6);
      fish.stamina = Math.min(fish.maxStamina, fish.stamina + dt * 0.02);
    }
    state.tension = clamp(state.tension + fish.surge * dt * 9, 0, 118);
    fish.distM = clamp(fish.distM, 0, CAST.maxM + 4);
    fish.x = lakeX(Math.max(CAST.minM * 0.4, fish.distM));
    const targetY = depthY(fish.species.depth * (0.35 + fish.distM / CAST.maxM));
    fish.y += (targetY - fish.y) * Math.min(1, dt * 2.2);
    if (random() < dt * 6) bubble(fish.x, fish.y);

    if (state.tension > safe) {
      state.strain += dt * (state.tension - safe) / 26;
      state.shake = Math.min(1, state.strain);
      if (state.strain > FIGHT.strainLimit) return events | loseFish('snap');
    } else {
      state.strain = Math.max(0, state.strain - dt * 1.6);
      state.shake = Math.max(0, state.shake - dt * 3);
    }
    if (state.tension < 7) {
      state.slack += dt;
      if (state.slack > FIGHT.slackLimit) return events | loseFish('escape');
    } else state.slack = Math.max(0, state.slack - dt * 2);

    if (fish.distM <= 2.2 || fish.stamina <= -0.25) return events | landFish();
    return events;
  }
  function stepAmbient(dt) {
    for (const s of state.swimmers) {
      s.phase += dt * 3;
      s.x += s.dir * s.speed * dt;
      if (s.x < 350) { s.x = 350; s.dir = 1; }
      if (s.x > 1252) { s.x = 1252; s.dir = -1; }
      if (random() < dt * 0.25) bubble(s.x, depthY(s.depth));
      // Occasional surface rise: a ring where a fish sips an insect.
      if (s.depth < 0.4 && random() < dt * 0.06) ripple(s.x, 0.8);
    }
    for (const r of state.ripples) { r.r += dt * 46 * r.scale; r.alpha -= dt * 0.55; }
    state.ripples = state.ripples.filter((r) => r.alpha > 0);
    for (const p of state.particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0 && p.y < FIELD.surfaceY + 26);
    for (const b of state.bubbles) b.y -= b.speed * dt;
    state.bubbles = state.bubbles.filter((b) => b.y > FIELD.surfaceY + 8);
    if (state.messageTimer > 0) state.messageTimer -= dt;
    const bendTarget = state.phase === 'reeling' ? clamp(state.tension / 95, 0, 1.15)
      : state.phase === 'charging' ? 0.35 + state.power * 0.3 : 0.08;
    state.rodBend += (bendTarget - state.rodBend) * Math.min(1, dt * 7);
  }

  function step(dt, held, aimDir) {
    let events = 0;
    state.time += dt;
    stepAmbient(dt);
    if (state.overlay || state.phase === 'dayend') return events;

    state.dayLeft -= dt;
    state.clock = 6 + (1 - state.dayLeft / DAY_SECONDS) * 13;
    if (state.dayLeft <= 0) {
      state.phase = 'dayend';
      return events | EV.DAY_END;
    }
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = WEATHER_SECONDS;
      state.weather = random.pick(WEATHERS);
      say(`Weather turns: ${state.weather.name.toLowerCase()}.`, 2.4);
      events |= EV.WEATHER;
    }

    if (state.phase === 'aim') {
      if (aimDir) setAim(state.aimM + aimDir * dt * 16);
    } else if (state.phase === 'charging') {
      state.power += state.powerDir * dt / CAST.chargeSeconds;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    } else if (state.phase === 'flying') {
      const b = state.bobber;
      b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y >= FIELD.surfaceY && b.vy > 0) events |= landBobber();
    } else if (state.phase === 'waiting') {
      state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
      state.waitTimer -= dt;
      // A swimmer drifts toward the lure as the bite approaches.
      const lureX = state.bobber.x;
      let nearest = null;
      for (const s of state.swimmers) {
        if (!nearest || Math.abs(s.x - lureX) < Math.abs(nearest.x - lureX)) nearest = s;
      }
      if (nearest && state.waitTimer < 1.6) {
        nearest.x += clamp(lureX - nearest.x, -1, 1) * dt * 42;
        nearest.depth += (state.lureDepth - nearest.depth) * dt * 0.8;
      }
      if (state.waitTimer <= 0) {
        if (state.nibbles > 0) {
          state.nibbles -= 1;
          state.waitTimer = random.range(0.7, 1.6);
          state.bobber.dip = 1;
          ripple(state.bobber.x, 0.7);
          events |= EV.NIBBLE;
        } else {
          state.phase = 'bite';
          state.biteTimer = FIGHT.biteWindow;
          state.biteAge = 0;
          state.bobber.dip = 1.6;
          splash(state.bobber.x, FIELD.surfaceY, 12, '#ffffff');
          ripple(state.bobber.x, 1.4);
          events |= EV.BITE;
        }
      }
    } else if (state.phase === 'bite') {
      state.biteAge += dt;
      state.biteTimer -= dt;
      state.bobber.dip = 1.6;
      if (state.biteTimer <= 0) {
        state.combo = 0;
        say('It took the bait and left. Strike when the bobber dives!', 2.6);
        backToAim();
        events |= EV.MISSED;
      }
    } else if (state.phase === 'reeling') {
      events |= stepFight(dt, held);
    } else if (state.phase === 'caught') {
      state.cardTimer -= dt;
      if (state.cardTimer <= 0) backToAim();
    }
    return events;
  }
  reset();
  return { state, reset, step, press, release, buy, toggleOverlay, setAim };
}
