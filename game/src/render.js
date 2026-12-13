// Drawing only: world state in, pixels out. A painted dawn lake — gradient
// sky that follows the clock, layered hills and pines, a cross-section of
// water so the fish shadows show, a plank dock, and the angler with a
// bending rod. Everything is canvas paths; there are no image assets.
import { ANGLER, CAST, DAY_GOAL, FIELD, FONT, PALETTE, RARITY, SANS, UPGRADES } from './config.js';
import { depthY, lakeX } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// Sky keyframes by clock hour: dawn, morning, noon, afternoon, dusk.
const SKY = [
  { h: 6, top: '#3d4a7a', mid: '#c96f6a', low: '#f7c873', sun: '#ffd9a0' },
  { h: 9, top: '#5f9fd6', mid: '#a8d3ea', low: '#fdeec9', sun: '#fff3c4' },
  { h: 13, top: '#4a90d9', mid: '#9fd0ee', low: '#eaf7ff', sun: '#ffffff' },
  { h: 17, top: '#5a7fc0', mid: '#e8a878', low: '#ffd9a3', sun: '#ffe3ae' },
  { h: 19, top: '#2e3560', mid: '#a85a72', low: '#f2996b', sun: '#ffb37a' },
];
function skyAt(clock) {
  for (let i = 0; i < SKY.length - 1; i += 1) {
    if (clock <= SKY[i + 1].h) {
      const t = (clock - SKY[i].h) / (SKY[i + 1].h - SKY[i].h);
      const out = {};
      for (const k of ['top', 'mid', 'low', 'sun']) out[k] = mix(SKY[i][k], SKY[i + 1][k], t);
      return out;
    }
  }
  return SKY[SKY.length - 1];
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function text(value, x, y, size, color, align = 'left', font = SANS, weight = '') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
    roundRect(x, y, w, h, 16); ctx.stroke();
  }

  function drawSky(state) {
    const sky = skyAt(state.clock);
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.surfaceY);
    g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.surfaceY);
    // Sun arcs across the day.
    const t = clamp((state.clock - 6) / 13, 0, 1);
    const sunX = lerp(180, 1120, t);
    const sunY = FIELD.surfaceY - 40 - Math.sin(t * Math.PI) * 300;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, sky.sun); glow.addColorStop(0.25, 'rgba(255,220,160,0.55)');
    glow.addColorStop(1, 'rgba(255,220,160,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = sky.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 263 + state.time * (6 + i * 2)) % 1420) - 90;
      const cy = 52 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 58, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy + 5, 42, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 38, cy + 6, 38, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Birds at dawn and dusk.
    if (state.clock < 8.5 || state.clock > 17) {
      ctx.strokeStyle = 'rgba(30,45,60,0.8)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 5; i += 1) {
        const bx = 760 + i * 52 + Math.sin(state.time * 0.7 + i) * 14;
        const by = 96 + (i % 2) * 26 + Math.cos(state.time * 1.3 + i * 2) * 5;
        const flap = Math.sin(state.time * 7 + i * 1.7) * 6;
        ctx.beginPath();
        ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
        ctx.stroke();
      }
    }
    // Layered hills and a pine shoreline.
    const hill = (base, amp, color, seed) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(0, FIELD.surfaceY);
      for (let x = 0; x <= FIELD.width; x += 32) {
        ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3);
      }
      ctx.lineTo(FIELD.width, FIELD.surfaceY); ctx.closePath(); ctx.fill();
    };
    hill(FIELD.surfaceY - 66, 120, 'rgba(74,102,128,0.75)', 1.3);
    hill(FIELD.surfaceY - 26, 78, 'rgba(52,88,84,0.9)', 4.1);
    ctx.fillStyle = '#274b42';
    for (let x = 330; x < FIELD.width; x += 26) {
      const h = 34 + ((x * 37) % 29);
      const y = FIELD.surfaceY - 4;
      ctx.beginPath();
      ctx.moveTo(x, y - h); ctx.lineTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.closePath(); ctx.fill();
      ctx.fillRect(x - 2, y - 6, 4, 8);
    }
  }
  function drawFish(x, y, size, dir, species, phase, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * size, size);
    ctx.globalAlpha = alpha;
    const wig = Math.sin(phase) * 0.16;
    // Tail
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(-44, -16 + wig * 30, -48, -20 + wig * 40);
    ctx.quadraticCurveTo(-40, 0, -48, 20 + wig * 40);
    ctx.quadraticCurveTo(-44, 16 + wig * 30, -26, 0);
    ctx.fill();
    // Body
    const g = ctx.createLinearGradient(0, -18, 0, 18);
    g.addColorStop(0, species.body); g.addColorStop(0.72, species.belly);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.quadraticCurveTo(-8, -19, 22, -11);
    ctx.quadraticCurveTo(38, -4, 38, 0);
    ctx.quadraticCurveTo(38, 5, 20, 12);
    ctx.quadraticCurveTo(-10, 19, -30, 0);
    ctx.fill();
    // Dorsal fin, gill, eye, stripes for perch-like fish
    ctx.fillStyle = species.fin;
    ctx.beginPath();
    ctx.moveTo(-12, -13); ctx.quadraticCurveTo(2, -26, 14, -12); ctx.quadraticCurveTo(0, -9, -12, -13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,50,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(16, 0, 11, -1.1, 1.1); ctx.stroke();
    if (species.id === 'perch' || species.id === 'trout') {
      ctx.strokeStyle = 'rgba(30,50,40,0.4)';
      for (const sx of [-14, -2, 8]) {
        ctx.beginPath(); ctx.moveTo(sx, -13); ctx.quadraticCurveTo(sx + 4, 0, sx, 13); ctx.stroke();
      }
    }
    ctx.fillStyle = '#12242e';
    ctx.beginPath(); ctx.arc(27, -4, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(28.2, -5.2, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWater(state) {
    const g = ctx.createLinearGradient(0, FIELD.surfaceY, 0, FIELD.height);
    g.addColorStop(0, '#3d8fa8'); g.addColorStop(0.35, '#2a6d8c'); g.addColorStop(1, '#123a56');
    ctx.fillStyle = g;
    ctx.fillRect(0, FIELD.surfaceY, FIELD.width, FIELD.height - FIELD.surfaceY);
    // Light rays slanting into the depths.
    ctx.fillStyle = 'rgba(255,240,200,0.07)';
    for (let i = 0; i < 7; i += 1) {
      const x = 380 + i * 135 + Math.sin(state.time * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.surfaceY); ctx.lineTo(x + 42, FIELD.surfaceY);
      ctx.lineTo(x + 118, FIELD.height); ctx.lineTo(x + 40, FIELD.height);
      ctx.closePath(); ctx.fill();
    }
    // Lake bed, weed and stones.
    ctx.fillStyle = '#1d4258';
    ctx.beginPath(); ctx.moveTo(0, FIELD.height);
    for (let x = 0; x <= FIELD.width; x += 40) ctx.lineTo(x, FIELD.height - 16 - Math.sin(x * 0.02) * 7);
    ctx.lineTo(FIELD.width, FIELD.height); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(64,150,110,0.8)'; ctx.lineWidth = 3;
    for (let x = 360; x < FIELD.width; x += 47) {
      const h = 34 + ((x * 53) % 44);
      ctx.beginPath();
      ctx.moveTo(x, FIELD.height - 12);
      ctx.quadraticCurveTo(x + Math.sin(state.time * 1.4 + x) * 9, FIELD.height - 12 - h * 0.6, x + Math.sin(state.time + x) * 13, FIELD.height - 12 - h);
      ctx.stroke();
    }
    // Swimming fish shadows, then bubbles.
    for (const s of state.swimmers) {
      drawFish(s.x, depthY(s.depth) + Math.sin(s.phase * 0.7) * 5, s.size, s.dir, s.species, s.phase, 0.82);
    }
    ctx.strokeStyle = 'rgba(220,245,250,0.65)'; ctx.lineWidth = 1.4;
    for (const b of state.bubbles) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
    }
    // Surface: sun glitter and moving wavelets.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = FIELD.surfaceY + Math.sin(x * 0.045 + state.time * 2.4) * 2.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,190,0.75)';
    for (let i = 0; i < 26; i += 1) {
      const x = 340 + ((i * 97 + state.time * 26) % 920);
      const y = FIELD.surfaceY + 5 + (i % 4) * 6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 15 + (i % 3) * 7, y); ctx.stroke();
    }
    // Distance ruler along the surface so cast length reads at a glance.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `13px ${SANS}`; ctx.textAlign = 'center';
    for (let m = 10; m <= 40; m += 10) {
      const x = lakeX(m);
      ctx.fillRect(x, FIELD.surfaceY + 8, 2, 9);
      ctx.fillText(`${m}m`, x, FIELD.surfaceY + 32);
    }
    // Lily pads near the reeds.
    for (const [x, r] of [[1150, 26], [1206, 20], [1096, 16]]) {
      ctx.fillStyle = '#3f7d4e';
      ctx.beginPath(); ctx.ellipse(x, FIELD.surfaceY + 4, r, r * 0.32, 0, 0.3, Math.PI * 2 - 0.3); ctx.fill();
    }
    ctx.fillStyle = '#f6b8d0';
    ctx.beginPath(); ctx.ellipse(1150, FIELD.surfaceY - 3, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Ripples and splash particles.
    ctx.lineWidth = 2;
    for (const r of state.ripples) {
      ctx.strokeStyle = `rgba(235,250,250,${clamp(r.alpha, 0, 1)})`;
      ctx.beginPath(); ctx.ellipse(r.x, FIELD.surfaceY + 3, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    }
    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }

  function rodTip(state) {
    const bend = state.rodBend;
    return { x: ANGLER.rodTipX - bend * 26, y: ANGLER.rodTipY + bend * 44 };
  }

  function drawDockAndAngler(state) {
    // Shore grass, dock planks and posts.
    ctx.fillStyle = '#3d6b4a';
    ctx.fillRect(0, FIELD.surfaceY - 14, 150, 40);
    ctx.fillStyle = '#8a6844';
    for (let i = 0; i < 7; i += 1) ctx.fillRect(96 + i * 34, FIELD.surfaceY - 8, 30, 10);
    ctx.fillStyle = '#6e5234';
    for (const x of [120, 200, 300]) ctx.fillRect(x, FIELD.surfaceY, 13, 120);
    ctx.fillStyle = '#7a5c3a';
    ctx.fillRect(92, FIELD.surfaceY + 2, 246, 7);
    // Reeds at the dock end and far shore.
    ctx.strokeStyle = '#2f6b46'; ctx.lineWidth = 3.4;
    for (const baseX of [330, 1246]) {
      for (let i = 0; i < 7; i += 1) {
        const x = baseX + i * 7 - 20;
        const h = 58 + ((i * 29) % 36);
        ctx.beginPath();
        ctx.moveTo(x, FIELD.surfaceY + 16);
        ctx.quadraticCurveTo(x + Math.sin(state.time + i) * 5, FIELD.surfaceY - h * 0.6, x + Math.sin(state.time * 1.2 + i) * 9, FIELD.surfaceY - h);
        ctx.stroke();
      }
    }
    // Tackle box and basket of the day's catch.
    ctx.fillStyle = '#b84a3a'; roundRect(118, FIELD.surfaceY - 34, 46, 27, 4); ctx.fill();
    ctx.fillStyle = '#8f3629'; ctx.fillRect(118, FIELD.surfaceY - 34, 46, 8);
    ctx.fillStyle = '#c9a15e';
    ctx.beginPath();
    ctx.moveTo(252, FIELD.surfaceY - 8); ctx.lineTo(262, FIELD.surfaceY - 34);
    ctx.lineTo(300, FIELD.surfaceY - 34); ctx.lineTo(310, FIELD.surfaceY - 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9a783f'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath(); ctx.moveTo(256 + i * 2, FIELD.surfaceY - 14 - i * 6);
      ctx.lineTo(306 - i * 2, FIELD.surfaceY - 14 - i * 6); ctx.stroke();
    }
    if (state.caught.length) {
      const top = state.caught[state.caught.length - 1];
      drawFish(282, FIELD.surfaceY - 40, 0.55, 1, top.species, state.time * 6);
    }
    // The angler: boots, trousers, jacket, hat, arms to the rod.
    const ax = ANGLER.x; const feet = FIELD.surfaceY - 8;
    const lean = state.rodBend * 7;
    ctx.strokeStyle = '#33424e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax - 4, feet - 52); ctx.lineTo(ax - 12, feet - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 8, feet - 52); ctx.lineTo(ax + 20, feet - 2); ctx.stroke();
    ctx.fillStyle = '#26313a';
    ctx.fillRect(ax - 24, feet - 7, 24, 8); ctx.fillRect(ax + 12, feet - 7, 26, 8);
    ctx.fillStyle = '#c95f3a';
    roundRect(ax - 19 + lean * 0.4, feet - 112, 42, 64, 13); ctx.fill();
    ctx.fillStyle = '#a84c2d'; ctx.fillRect(ax - 19 + lean * 0.4, feet - 66, 42, 9);
    ctx.fillStyle = '#e8b48c';
    ctx.beginPath(); ctx.arc(ax + 4 + lean, feet - 128, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e3c878';
    ctx.beginPath(); ctx.ellipse(ax + 4 + lean, feet - 140, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
    roundRect(ax - 12 + lean, feet - 158, 33, 19, 7); ctx.fill();
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(ax - 12 + lean, feet - 144, 33, 5);
    // Rod: a tapered curve that bends under load, reel at the grip.
    const tip = rodTip(state);
    const grip = { x: ax + 34 + lean, y: feet - 84 };
    ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(grip.x - 22, grip.y + 14);
    ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.55) - 16, tip.x, tip.y);
    ctx.stroke();
    ctx.strokeStyle = '#8a6844'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(grip.x, grip.y);
    ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.6), lerp(grip.y, tip.y, 0.6) - 13, tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#39434c';
    ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9d4da'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 13, 6, state.time * (state.phase === 'reeling' ? 9 : 0), state.time * (state.phase === 'reeling' ? 9 : 0) + 4); ctx.stroke();
    // Arms over the rod.
    ctx.strokeStyle = '#c95f3a'; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(ax + 14 + lean, feet - 100); ctx.lineTo(grip.x + 8, grip.y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 10 + lean, feet - 92); ctx.lineTo(grip.x - 12, grip.y + 12); ctx.stroke();
    ctx.fillStyle = '#e8b48c';
    ctx.beginPath(); ctx.arc(grip.x + 9, grip.y - 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(grip.x - 13, grip.y + 13, 7, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'butt';
  }
  function drawLineAndBobber(state) {
    const tip = rodTip(state);
    ctx.strokeStyle = 'rgba(245,250,250,0.92)';
    ctx.lineWidth = state.phase === 'reeling' ? 2.2 : 1.6;
    if (state.phase === 'aim' || state.phase === 'charging') {
      // Aim marker on the water with the target distance.
      const x = lakeX(state.aimM);
      ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, FIELD.surfaceY + 4, 30 + Math.sin(state.time * 4) * 4, 8, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([5, 7]);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, FIELD.surfaceY) - 120 - state.aimM * 2, x, FIELD.surfaceY);
      ctx.stroke(); ctx.setLineDash([]);
      text(`${Math.round(state.aimM)} m`, x, FIELD.surfaceY - 18, 19, '#fff6e3', 'center', SANS, 'bold');
      return;
    }
    if (state.phase === 'flying' || state.phase === 'waiting' || state.phase === 'bite') {
      const b = state.bobber;
      const dipY = b.dip * 9;
      ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 26, b.x, b.y + dipY);
      ctx.stroke();
      if (state.phase !== 'flying') {
        // Lure hanging below the bobber, bait visible to the fish.
        const lureY = depthY(state.lureDepth);
        ctx.strokeStyle = 'rgba(245,250,250,0.5)';
        ctx.beginPath(); ctx.moveTo(b.x, b.y + dipY); ctx.lineTo(b.x + Math.sin(state.time * 2) * 5, lureY); ctx.stroke();
        ctx.fillStyle = state.levels.bait >= 2 ? '#b8ff9e' : '#e8d8a8';
        ctx.beginPath(); ctx.ellipse(b.x + Math.sin(state.time * 2) * 5, lureY, 7, 4.4, 0.5, 0, Math.PI * 2); ctx.fill();
      }
      // Bobber: red top, white bottom.
      ctx.fillStyle = '#f4f1e8';
      ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e23b2e';
      ctx.beginPath(); ctx.arc(b.x, b.y + dipY, 9, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillRect(b.x - 1.6, b.y + dipY - 17, 3.2, 10);
      if (state.phase === 'bite') {
        const pulse = 1 + Math.sin(state.time * 18) * 0.16;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.arc(b.x, b.y - 58, 24 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b84a1e'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y - 58, 24 * pulse, 0, Math.PI * 2); ctx.stroke();
        text('!', b.x, b.y - 45, 36, '#7a2d12', 'center', SANS, 'bold');
        text('STRIKE!', b.x, b.y - 94, 24, '#ffffff', 'center', SANS, 'bold');
      }
      return;
    }
    if (state.phase === 'reeling' && state.fish) {
      const f = state.fish;
      const shakeX = state.shake * Math.sin(state.time * 55) * 3;
      ctx.beginPath(); ctx.moveTo(tip.x + shakeX, tip.y);
      const sag = clamp(60 - state.tension * 0.55, 2, 60);
      ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.max(tip.y, f.y) - 40 + sag, f.x - 34, f.y - 4);
      ctx.stroke();
      const size = clamp(0.75 + f.kg * 0.09, 0.8, 1.9);
      drawFish(f.x, f.y + Math.sin(f.phase) * 6, size, -1, f.species, f.phase);
      // Rarity sparkle on a special fish.
      if (f.species.rarity >= 2) {
        ctx.fillStyle = RARITY[f.species.rarity].color;
        for (let i = 0; i < 5; i += 1) {
          const a = state.time * 3 + i * 1.26;
          const sx = f.x + Math.cos(a) * 52; const sy = f.y + Math.sin(a) * 26;
          ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  function drawWeather(state) {
    if (state.weather.id === 'rain') {
      ctx.strokeStyle = 'rgba(200,230,245,0.55)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 130; i += 1) {
        const x = (i * 173 + state.time * 420) % 1340 - 30;
        const y = (i * 97 + state.time * 760) % 720;
        ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
      }
      ctx.stroke();
    } else if (state.weather.id === 'mist') {
      for (let i = 0; i < 5; i += 1) {
        const y = FIELD.surfaceY - 26 - i * 30;
        const x = ((state.time * (9 + i * 3) + i * 340) % 1560) - 280;
        const g = ctx.createRadialGradient(x, y, 10, x, y, 280);
        g.addColorStop(0, 'rgba(240,248,248,0.34)'); g.addColorStop(1, 'rgba(240,248,248,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 280, y - 60, 560, 120);
      }
    } else if (state.weather.id === 'breeze') {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i += 1) {
        const x = ((state.time * 150 + i * 380) % 1500) - 120;
        const y = 130 + i * 56;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 44, y - 12, x + 92, y); ctx.stroke();
      }
    }
  }

  function clockLabel(clock) {
    const h = Math.floor(clock);
    const m = Math.floor((clock - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function drawHud(state, best, muted) {
    // Top-left: coins, catch count, combo. Top-right: clock, weather, day bar.
    panel(18, 16, 330, 86);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(46, 44, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f12'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(46, 44, 9, 0, Math.PI * 2); ctx.stroke();
    text(`${state.coins}`, 68, 54, 30, PALETTE.text, 'left', SANS, 'bold');
    text(`caught ${state.caught.length}`, 150, 52, 21, PALETTE.muted);
    if (state.combo > 0) text(`combo x${state.combo + 1}`, 150, 82, 20, PALETTE.gold, 'left', SANS, 'bold');
    else text(`day ${state.totalValue} / ${DAY_GOAL} · best ${best}`, 42, 86, 18, PALETTE.muted);
    panel(FIELD.width - 348, 16, 330, 86);
    text(clockLabel(state.clock), FIELD.width - 322, 54, 30, PALETTE.text, 'left', SANS, 'bold');
    text(state.weather.name, FIELD.width - 196, 52, 20, PALETTE.muted);
    const dayT = clamp(1 - state.dayLeft / 210, 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(FIELD.width - 322, 68, 278, 12, 6); ctx.fill();
    const dg = ctx.createLinearGradient(FIELD.width - 322, 0, FIELD.width - 44, 0);
    dg.addColorStop(0, '#f7c873'); dg.addColorStop(1, '#e8703a');
    ctx.fillStyle = dg;
    roundRect(FIELD.width - 322, 68, Math.max(12, 278 * dayT), 12, 6); ctx.fill();

    // Bottom hint bar, contextual to the phase.
    const hints = {
      aim: '← → or mouse: aim    HOLD Space / mouse: charge cast    S shop · L log · M ' + (muted ? 'unmute' : 'mute'),
      charging: 'Release in the gold zone for a perfect cast!',
      flying: '…',
      waiting: 'Wait for the bobber to dive… do not strike early',
      bite: 'NOW! Press Space / click to strike!',
      reeling: 'HOLD to reel · RELEASE when tension hits the red · keep some tension on',
      caught: 'Space / click to cast again',
      dayend: 'The light is gone.',
    };
    ctx.fillStyle = 'rgba(14,34,44,0.78)';
    roundRect(290, FIELD.height - 46, 700, 34, 17); ctx.fill();
    text(hints[state.phase] || '', FIELD.width / 2, FIELD.height - 23, 19, PALETTE.text, 'center');

    if (state.message && state.messageTimer > 0) {
      ctx.globalAlpha = clamp(state.messageTimer, 0, 1);
      ctx.fillStyle = 'rgba(14,34,44,0.82)';
      const w = Math.max(320, state.message.length * 11.4);
      roundRect(FIELD.width / 2 - w / 2, 118, w, 42, 21); ctx.fill();
      text(state.message, FIELD.width / 2, 147, 21, '#ffe9b8', 'center', SANS, 'bold');
      ctx.globalAlpha = 1;
    }
    // Power meter while charging.
    if (state.phase === 'charging') {
      const x = 470; const y = 560; const w = 340;
      panel(x - 18, y - 44, w + 36, 86);
      text('CAST POWER', x + w / 2, y - 16, 18, PALETTE.muted, 'center', SANS, 'bold');
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(x, y, w, 22, 11); ctx.fill();
      ctx.fillStyle = 'rgba(255,209,102,0.85)';
      roundRect(x + w * 0.74, y, w * 0.16, 22, 8); ctx.fill();
      const pg = ctx.createLinearGradient(x, 0, x + w, 0);
      pg.addColorStop(0, '#7fd08a'); pg.addColorStop(0.7, '#ffd166'); pg.addColorStop(1, '#ff7a6b');
      ctx.fillStyle = pg;
      roundRect(x, y, Math.max(14, w * state.power), 22, 11); ctx.fill();
    }
    // Tension gauge while reeling.
    if (state.phase === 'reeling' && state.fish) {
      const x = 440; const y = 606; const w = 400;
      panel(x - 18, y - 48, w + 36, 98);
      const f = state.fish;
      text(`${f.species.name} · ${f.distM.toFixed(1)} m`, x + w / 2, y - 20, 20, RARITY[f.species.rarity].color, 'center', SANS, 'bold');
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(x, y, w, 20, 10); ctx.fill();
      ctx.fillStyle = 'rgba(127,208,138,0.8)';
      roundRect(x + w * 0.18, y, w * 0.5, 20, 8); ctx.fill();
      ctx.fillStyle = 'rgba(255,122,107,0.85)';
      roundRect(x + w * 0.78, y, w * 0.22, 20, 8); ctx.fill();
      const tx = x + w * clamp(state.tension / 118, 0, 1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(tx, y - 6); ctx.lineTo(tx - 8, y - 18); ctx.lineTo(tx + 8, y - 18); ctx.closePath(); ctx.fill();
      ctx.fillRect(tx - 2, y - 4, 4, 28);
      // Fish stamina.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(x, y + 28, w, 9, 4); ctx.fill();
      ctx.fillStyle = '#62b6e8';
      roundRect(x, y + 28, w * clamp(f.stamina / f.maxStamina, 0, 1), 9, 4); ctx.fill();
      if (state.strain > 0.25) text('LINE STRAINING!', x + w / 2, y - 52, 20, PALETTE.bad, 'center', SANS, 'bold');
      else if (state.slack > 0.8) text('TOO SLACK — REEL!', x + w / 2, y - 52, 20, PALETTE.gold, 'center', SANS, 'bold');
    }
  }
  function drawCatchCard(state) {
    const c = state.lastCatch;
    if (!c) return;
    const w = 520; const h = 300;
    const x = FIELD.width / 2 - w / 2; const y = 120;
    panel(x, y, w, h);
    const rar = RARITY[c.species.rarity];
    text(c.perfect ? 'PERFECT CATCH!' : 'CAUGHT!', FIELD.width / 2, y + 52, 34, PALETTE.gold, 'center', FONT, 'bold');
    drawFish(FIELD.width / 2, y + 128, clamp(1 + c.kg * 0.08, 1.05, 1.9), 1, c.species, state.time * 7);
    text(c.species.name, FIELD.width / 2, y + 196, 34, PALETTE.text, 'center', FONT, 'bold');
    text(`${rar.name} · ${c.kg.toFixed(2)} kg · caught at ${clockLabel(c.clock)}`, FIELD.width / 2, y + 228, 20, rar.color, 'center');
    text(`+${c.value} coins   ·   ${state.caught.length} fish today   ·   day worth ${state.totalValue}`, FIELD.width / 2, y + 264, 21, '#ffe9b8', 'center', SANS, 'bold');
  }

  function drawShop(state) {
    const w = 760; const h = 470;
    const x = FIELD.width / 2 - w / 2; const y = 96;
    panel(x, y, w, h);
    text('Lakeside Tackle Shop', FIELD.width / 2, y + 56, 36, PALETTE.text, 'center', FONT, 'bold');
    text(`You have ${state.coins} coins — press 1–4 to buy, S or Esc to close`, FIELD.width / 2, y + 88, 19, PALETTE.muted, 'center');
    UPGRADES.forEach((up, i) => {
      const rowY = y + 118 + i * 82;
      const level = state.levels[up.id];
      const maxed = level >= 3;
      const cost = maxed ? null : up.costs[level];
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      roundRect(x + 34, rowY, w - 68, 70, 12); ctx.fill();
      text(up.key, x + 66, rowY + 46, 28, PALETTE.gold, 'center', SANS, 'bold');
      text(`${up.name}: ${up.tiers[level]}`, x + 104, rowY + 30, 23, PALETTE.text, 'left', SANS, 'bold');
      text(maxed ? 'Best there is.' : `Next: ${up.tiers[level + 1]} — ${up.blurb}`, x + 104, rowY + 56, 18, PALETTE.muted);
      for (let p = 0; p < 3; p += 1) {
        ctx.fillStyle = p < level ? PALETTE.gold : 'rgba(255,255,255,0.2)';
        ctx.beginPath(); ctx.arc(x + w - 190 + p * 26, rowY + 35, 8, 0, Math.PI * 2); ctx.fill();
      }
      text(maxed ? 'MAX' : `${cost} coins`, x + w - 58, rowY + 44, 22, !maxed && state.coins >= cost ? PALETTE.good : PALETTE.bad, 'right', SANS, 'bold');
    });
  }

  function drawLog(state) {
    const w = 720; const h = 500;
    const x = FIELD.width / 2 - w / 2; const y = 84;
    panel(x, y, w, h);
    text("Today's Catch Log", FIELD.width / 2, y + 54, 36, PALETTE.text, 'center', FONT, 'bold');
    const speciesCount = new Set(state.caught.map((c) => c.species.id)).size;
    text(`${state.caught.length} fish · ${speciesCount} species · day worth ${state.totalValue} coins · best combo x${state.bestCombo + 1}`,
      FIELD.width / 2, y + 86, 19, '#ffe9b8', 'center', SANS, 'bold');
    if (!state.caught.length) {
      text('The basket is empty. The lake is waiting…', FIELD.width / 2, y + 170, 22, PALETTE.muted, 'center', FONT);
    }
    const rows = [...state.caught].sort((a, b) => b.value - a.value).slice(0, 9);
    rows.forEach((c, i) => {
      const rowY = y + 122 + i * 38;
      drawFish(x + 78, rowY - 7, 0.52, 1, c.species, i * 1.7);
      text(c.species.name + (c.perfect ? '  ★' : ''), x + 128, rowY, 21, PALETTE.text, 'left', SANS, 'bold');
      text(RARITY[c.species.rarity].name, x + 380, rowY, 18, RARITY[c.species.rarity].color);
      text(`${c.kg.toFixed(2)} kg`, x + 500, rowY, 19, PALETTE.muted);
      text(`${c.value}`, x + w - 44, rowY, 21, PALETTE.gold, 'right', SANS, 'bold');
    });
    text('L or Esc to close · S for the tackle shop', FIELD.width / 2, y + h - 24, 18, PALETTE.muted, 'center');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(10,26,38,0.34)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 700; const h = 448;
    const x = FIELD.width / 2 - w / 2; const y = 74;
    panel(x, y, w, h);
    text('FIRST LIGHT', FIELD.width / 2, y + 84, 66, PALETTE.text, 'center', FONT, 'bold');
    text('F I S H I N G', FIELD.width / 2, y + 132, 40, PALETTE.gold, 'center', FONT, 'bold');
    text('One dawn-to-dusk day on the lake. Cast far, strike on the dive,', FIELD.width / 2, y + 178, 21, PALETTE.muted, 'center');
    text('play the tension, and fill the basket before the light goes.', FIELD.width / 2, y + 206, 21, PALETTE.muted, 'center');
    const lines = [
      '← → / mouse — aim the cast        HOLD + release — cast',
      'Strike when the bobber dives — fast for a perfect hook & combo',
      'HOLD to reel, ease off in the red — a snapped line loses the fish',
      'S — tackle shop        L — catch log        P — pause        M — mute',
    ];
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 252 + i * 34, 20, PALETTE.text, 'center'));
    if (best > 0) text(`Best day so far: ${best} coins`, FIELD.width / 2, y + 396, 20, PALETTE.gold, 'center', SANS, 'bold');
    const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
    ctx.globalAlpha = pulse;
    text('Press Space or click to start the day', FIELD.width / 2, y + h - 26, 24, '#ffffff', 'center', SANS, 'bold');
    ctx.globalAlpha = 1;
  }

  function drawDayEnd(state, best) {
    ctx.fillStyle = 'rgba(10,20,36,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640; const h = 420;
    const x = FIELD.width / 2 - w / 2; const y = 108;
    panel(x, y, w, h);
    text('Dusk. The lake goes quiet.', FIELD.width / 2, y + 66, 36, PALETTE.text, 'center', FONT, 'bold');
    const biggest = [...state.caught].sort((a, b) => b.kg - a.kg)[0];
    const lines = [
      `Fish caught: ${state.caught.length} of ${state.casts} casts`,
      `Species found: ${new Set(state.caught.map((c) => c.species.id)).size} of 12`,
      biggest ? `Biggest: ${biggest.species.name}, ${biggest.kg.toFixed(2)} kg` : 'Biggest: the one that got away',
      `Best combo: x${state.bestCombo + 1}`,
      `The day was worth ${state.totalValue} coins`,
      state.totalValue >= best && state.totalValue > 0 ? 'A new best day!' : `Best day: ${best} coins`,
    ];
    lines.forEach((line, i) => {
      text(line, FIELD.width / 2, y + 124 + i * 40, i === 4 ? 28 : 22,
        i === 4 ? PALETTE.gold : PALETTE.text, 'center', i === 4 ? SANS : FONT, i === 4 ? 'bold' : '');
    });
    text('Press Space or click for another dawn', FIELD.width / 2, y + h - 30, 23, '#ffffff', 'center', SANS, 'bold');
  }

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0d2233';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shake = state.shake || 0;
    ctx.setTransform(view.scale, 0, 0, view.scale,
      view.x + shake * Math.sin(state.time * 61) * 3, view.y + shake * Math.cos(state.time * 53) * 2);
    drawSky(state);
    drawWater(state);
    drawDockAndAngler(state);
    drawLineAndBobber(state);
    drawWeather(state);
    if (screen === SCREEN_TITLE) { drawTitle(state, best); return; }
    drawHud(state, best, muted);
    if (state.phase === 'caught') drawCatchCard(state);
    if (state.overlay === 'shop') drawShop(state);
    else if (state.overlay === 'log') drawLog(state);
    if (state.phase === 'dayend') drawDayEnd(state, best);
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10,26,38,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('Paused — the fish wait', FIELD.width / 2, 340, 44, PALETTE.text, 'center', FONT, 'bold');
      text('Press P to resume', FIELD.width / 2, 392, 24, PALETTE.muted, 'center');
    }
  }

  return { draw, toLogical };
}
