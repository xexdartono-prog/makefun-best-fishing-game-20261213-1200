// render.js — painting Lantern Bay: sky, sea, pier, angler and fish.
// Everything is drawn with canvas paths; there are no image assets.
// The water is a cutaway, so the fish below the surface stay visible
// and a hooked fish reads clearly against the deep.

import { VIEW, anglerX, rodTip } from './world.js';
import { clamp, lerp } from './random.js';

const SKY_STOPS = [
  { h: 6, top: '#3d4a7a', mid: '#c97b5a', low: '#f2c184', sun: '#ffd9a0' },
  { h: 9, top: '#4a90c4', mid: '#8fc7e8', low: '#d8eef2', sun: '#fff3c4' },
  { h: 15, top: '#3f83bd', mid: '#7fb8dd', low: '#cfe9ec', sun: '#fff0b8' },
  { h: 18, top: '#4a5a94', mid: '#d98a5f', low: '#f6c177', sun: '#ffb26b' },
  { h: 20, top: '#232946', mid: '#6a4a6e', low: '#c96f4a', sun: '#ff9e5e' },
];

function skyPalette(hour) {
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    const a = SKY_STOPS[i], b = SKY_STOPS[i + 1];
    if (hour >= a.h && hour <= b.h) {
      const t = (hour - a.h) / (b.h - a.h);
      return {
        top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t),
        low: mix(a.low, b.low, t), sun: mix(a.sun, b.sun, t),
      };
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1];
}

function mix(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',') + ')';
}

export function drawScene(ctx, state) {
  const pal = skyPalette(state.hour);
  drawSky(ctx, state, pal);
  drawHills(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawUnderwater(ctx, state);
  drawPier(ctx, state);
  drawAngler(ctx, state);
  drawLineAndBobber(ctx, state);
  drawEffects(ctx, state);
}

function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  g.addColorStop(0, pal.top); g.addColorStop(0.62, pal.mid); g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY);

  // Sun travelling its arc; a moon takes over near dusk.
  const dayT = clamp((state.hour - 6) / 14, 0, 1);
  const sunX = lerp(150, 1140, dayT);
  const sunY = VIEW.waterY - 36 - Math.sin(dayT * Math.PI) * 185;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 110);
  glow.addColorStop(0, pal.sun); glow.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  for (const cloud of state.clouds) drawCloud(ctx, cloud.x, cloud.y, cloud.s);

  ctx.strokeStyle = 'rgba(30,40,60,0.75)';
  ctx.lineWidth = 2.4;
  for (const bird of state.birds) {
    const flap = Math.sin(state.t * 7 + bird.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(bird.x - 11, bird.y + flap);
    ctx.quadraticCurveTo(bird.x, bird.y - 4, bird.x + 2, bird.y);
    ctx.quadraticCurveTo(bird.x + 6, bird.y - 4, bird.x + 15, bird.y + flap);
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 5 * s, 30 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 32 * s, y + 5 * s, 34 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, state, pal) {
  ctx.fillStyle = 'rgba(52,72,96,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.quadraticCurveTo(240, VIEW.waterY - 74, 520, VIEW.waterY - 30);
  ctx.quadraticCurveTo(820, VIEW.waterY - 88, 1080, VIEW.waterY - 38);
  ctx.quadraticCurveTo(1200, VIEW.waterY - 20, VIEW.w, VIEW.waterY - 34);
  ctx.lineTo(VIEW.w, VIEW.waterY);
  ctx.closePath(); ctx.fill();

  // The little lighthouse that gives the bay its name.
  const lx = 1178, ly = VIEW.waterY - 34;
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(lx - 13, ly - 86, 26, 86);
  ctx.fillStyle = '#b8452f';
  ctx.fillRect(lx - 13, ly - 66, 26, 15);
  ctx.fillRect(lx - 13, ly - 36, 26, 15);
  ctx.fillStyle = '#333a4a';
  ctx.fillRect(lx - 16, ly - 98, 32, 12);
  const lit = state.hour > 17.4 || state.hour < 7;
  ctx.fillStyle = lit ? '#ffe9a3' : '#9fb6c4';
  ctx.fillRect(lx - 8, ly - 94, 16, 9);
  if (lit) {
    const beam = ctx.createLinearGradient(lx, ly - 90, lx - 330, ly - 40);
    beam.addColorStop(0, 'rgba(255,233,163,0.5)');
    beam.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx - 8, ly - 94); ctx.lineTo(lx - 340, ly - 78); ctx.lineTo(lx - 340, ly - 6);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  g.addColorStop(0, '#2e7fa8');
  g.addColorStop(0.35, '#1d5f86');
  g.addColorStop(1, '#0e3552');
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);

  // Sun glitter path on the surface.
  const dayT = clamp((state.hour - 6) / 14, 0, 1);
  const sunX = lerp(150, 1140, dayT);
  ctx.fillStyle = 'rgba(255,226,160,0.20)';
  for (let i = 0; i < 26; i++) {
    const y = VIEW.waterY + 6 + i * 6.4;
    const w = 26 + i * 5 + Math.sin(state.t * 2.2 + i * 1.7) * 14;
    ctx.fillRect(sunX - w / 2 + Math.sin(i * 3.1 + state.t) * 9, y, w, 2.4);
  }

  // Layered wave crests.
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 - layer * 0.13) + ')';
    ctx.lineWidth = 2.4 - layer * 0.5;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = VIEW.waterY + 2 + layer * 13 + Math.sin(x * 0.021 + state.t * (1.6 + layer * 0.5) + layer * 2) * 3.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawUnderwater(ctx, state) {
  // Light rays slanting into the deep.
  ctx.fillStyle = 'rgba(190,230,240,0.07)';
  for (let i = 0; i < 6; i++) {
    const x = 120 + i * 205 + Math.sin(state.t * 0.4 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY); ctx.lineTo(x + 54, VIEW.waterY);
    ctx.lineTo(x + 130, VIEW.sandY); ctx.lineTo(x + 40, VIEW.sandY);
    ctx.closePath(); ctx.fill();
  }
  // Sandy floor, rocks and swaying kelp.
  ctx.fillStyle = '#8a7a55';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.h);
  ctx.lineTo(0, VIEW.sandY + 8);
  for (let x = 0; x <= VIEW.w; x += 80) ctx.lineTo(x, VIEW.sandY + Math.sin(x * 0.01) * 5);
  ctx.lineTo(VIEW.w, VIEW.h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a72';
  for (const [rx, rw] of [[180, 70], [640, 96], [1010, 78], [420, 52]]) {
    ctx.beginPath(); ctx.ellipse(rx, VIEW.sandY + 6, rw / 2, 15, 0, Math.PI, 0); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,125,90,0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const kx = 70 + i * 108 + (i % 3) * 22;
    const sway = Math.sin(state.t * 1.3 + i * 1.4) * 9;
    ctx.beginPath();
    ctx.moveTo(kx, VIEW.sandY + 10);
    ctx.quadraticCurveTo(kx + sway, VIEW.sandY - 34, kx + sway * 1.7, VIEW.sandY - 62 - (i % 4) * 9);
    ctx.stroke();
  }
  for (const fish of state.fish) {
    const bob = Math.sin(fish.phase) * 3;
    drawFish(ctx, fish.x, fish.y + bob, fish.species, 34 * fish.size, fish.dir, fish.phase, 0.92);
  }
}

// One fish, drawn to look like its species: pattern, fins, whiskers, armour.
export function drawFish(ctx, x, y, species, len, dir, phase, alpha) {
  const h = len * (species.pattern === 'eel' ? 0.2 : 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const wag = Math.sin(phase * 2.4) * len * 0.1;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -h * 0.85 + wag);
  ctx.lineTo(-len * 0.62, wag * 0.4);
  ctx.lineTo(-len * 0.72, h * 0.85 + wag);
  ctx.closePath(); ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 1.05, len * 0.2, -h * 0.4);
  ctx.closePath(); ctx.fill();

  // Body.
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, species.body); g.addColorStop(0.62, species.body); g.addColorStop(1, species.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.3, -h * 0.34);
  ctx.quadraticCurveTo(len * 0.52, -h * 0.1, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, h * 0.16, len * 0.28, h * 0.4);
  ctx.quadraticCurveTo(-len * 0.12, h * 0.62, -len * 0.46, 0);
  ctx.fill();

  // Species pattern, clipped to the body silhouette.
  ctx.save();
  ctx.clip();
  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(30,40,40,0.35)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -h * 0.6, len * 0.07, h * 1.2);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(40,30,20,0.4)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.32 + (i % 4) * len * 0.2, -h * 0.22 + Math.floor(i / 4) * h * 0.42, len * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#d96f35';
    for (const [px, py, pr] of [[-0.2, -0.1, 0.17], [0.14, 0.14, 0.2], [0.36, -0.18, 0.12]]) {
      ctx.beginPath(); ctx.ellipse(len * px, h * py, len * pr, h * pr * 1.15, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'armour') {
    ctx.strokeStyle = 'rgba(240,245,245,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.34 + i * len * 0.16, -h * 0.42);
      ctx.lineTo(-len * 0.3 + i * len * 0.16, h * 0.42);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Pectoral fin, gill, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.08, h * 0.22, len * 0.13, h * 0.2, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,35,0.45)';
  ctx.lineWidth = Math.max(1.4, len * 0.03);
  ctx.beginPath(); ctx.arc(len * 0.3, 0, h * 0.36, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.14, Math.max(2, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.18, Math.max(0.8, len * 0.016), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,35,0.6)';
  ctx.beginPath(); ctx.arc(len * 0.5, h * 0.08, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (species.pattern === 'whiskers') {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.48, h * 0.1);
      ctx.quadraticCurveTo(len * 0.72, h * 0.1 + s * h * 0.3, len * 0.86, h * 0.02 + s * h * 0.52);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPier(ctx, state) {
  const deckY = VIEW.deckY;
  // Pilings down into the water.
  ctx.fillStyle = '#5b4230';
  for (let x = 36; x < 600; x += 92) ctx.fillRect(x, deckY, 17, VIEW.sandY - deckY + 12);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let x = 36; x < 600; x += 92) ctx.fillRect(x + 11, deckY, 6, VIEW.sandY - deckY + 12);
  // Deck planks.
  ctx.fillStyle = '#8a6544';
  ctx.fillRect(0, deckY - 12, 612, 14);
  ctx.fillStyle = '#755335';
  for (let x = 0; x < 612; x += 46) ctx.fillRect(x, deckY - 12, 3, 14);
  ctx.fillStyle = 'rgba(255,235,200,0.25)';
  ctx.fillRect(0, deckY - 12, 612, 3);
  // Crates, a bucket and the creel basket.
  ctx.fillStyle = '#a67c52';
  ctx.fillRect(66, deckY - 52, 42, 40);
  ctx.strokeStyle = '#7c5a38'; ctx.lineWidth = 3;
  ctx.strokeRect(66, deckY - 52, 42, 40);
  ctx.beginPath(); ctx.moveTo(66, deckY - 52); ctx.lineTo(108, deckY - 12); ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.moveTo(126, deckY - 34); ctx.lineTo(156, deckY - 34); ctx.lineTo(151, deckY - 12); ctx.lineTo(131, deckY - 12);
  ctx.closePath(); ctx.fill();
  // Lantern posts along the pier; they glow as the light fails.
  for (const lx of [168, 452, 588]) {
    ctx.fillStyle = '#4a3626';
    ctx.fillRect(lx, deckY - 108, 7, 96);
    const lit = state.hour > 16.8 || state.hour < 7.4;
    if (lit) {
      const glow = ctx.createRadialGradient(lx + 3, deckY - 116, 2, lx + 3, deckY - 116, 52);
      glow.addColorStop(0, 'rgba(255,214,130,0.85)');
      glow.addColorStop(1, 'rgba(255,214,130,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 52, deckY - 170, 110, 110);
    }
    ctx.fillStyle = '#2e2a33';
    ctx.fillRect(lx - 6, deckY - 128, 19, 24);
    ctx.fillStyle = lit ? '#ffd98a' : '#b9cdd6';
    ctx.fillRect(lx - 2, deckY - 124, 11, 16);
  }
  // Spot markers: three worn boards where anglers stand.
  const names = ['SHALLOWS', 'PILINGS', 'CHANNEL'];
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  [250, 392, 512].forEach((x, i) => {
    const active = state.spotIndex === i;
    ctx.fillStyle = active ? '#ffd54f' : 'rgba(240,230,210,0.55)';
    ctx.fillRect(x - 44, deckY + 4, 88, 17);
    ctx.fillStyle = '#4a3626';
    ctx.fillText(names[i], x, deckY + 17);
  });
}

function drawAngler(ctx, state) {
  const x = anglerX(state);
  const deckY = VIEW.deckY - 12;
  const lean = state.mode === 'charging' ? -state.power * 9 : state.mode === 'reel' ? state.tension * 10 : Math.sin(state.t * 1.6) * 1.6;
  ctx.save();
  ctx.translate(x, deckY);
  // Boots and legs.
  ctx.fillStyle = '#3c4a57';
  ctx.fillRect(-13, -46, 11, 42); ctx.fillRect(4, -46, 11, 42);
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(-16, -6, 17, 7); ctx.fillRect(3, -6, 17, 7);
  // Raincoat body, leaning with the cast.
  ctx.translate(lean * 0.4, 0);
  ctx.rotate(lean * 0.006);
  ctx.fillStyle = '#e0a32e';
  ctx.beginPath();
  ctx.moveTo(-17, -44); ctx.lineTo(-13, -96); ctx.quadraticCurveTo(0, -104, 14, -96);
  ctx.lineTo(18, -44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c78d22';
  ctx.fillRect(-2, -98, 4, 54);
  // Head with sou'wester hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(3, -108, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a32e';
  ctx.beginPath(); ctx.ellipse(2, -117, 21, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -118, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#33302a';
  ctx.beginPath(); ctx.arc(10, -107, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#e0a32e';
  ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10, -88); ctx.lineTo(34, -72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -80); ctx.lineTo(26, -60); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(35, -72, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod: a bending quadratic from grip to tip.
  const tip = rodTip(state);
  const grip = { x: x + 34 + lean * 0.4, y: deckY - 72 };
  const bend = state.mode === 'reel' ? state.tension * 30 : state.mode === 'charging' ? state.power * 16 : 4;
  ctx.strokeStyle = '#5a4030';
  ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 12);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 26 + bend, tip.x, tip.y);
  ctx.stroke();
  // Reel drum.
  ctx.fillStyle = '#39424e';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 9, 3.4, 0, Math.PI * 2); ctx.fill();

  // Aim guide while deciding the cast.
  if (state.mode === 'aim' || state.mode === 'charging') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 1; i <= 7; i++) {
      const px = tip.x + Math.cos(state.aimAngle) * i * 30;
      const py = tip.y + Math.sin(state.aimAngle) * i * 30 + i * i * 2.6;
      ctx.beginPath(); ctx.arc(px, py, 3.4 - i * 0.28, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state);
  ctx.strokeStyle = 'rgba(245,248,250,0.9)';
  ctx.lineWidth = 1.8;

  if (state.mode === 'reel' && state.hook) {
    const fish = state.hook;
    const sag = 26 - state.tension * 24;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + fish.x) / 2, (tip.y + fish.y) / 2 + sag, fish.x + 18, fish.y - 4);
    ctx.stroke();
    // The hooked fish thrashes half out of the water.
    const thrash = Math.sin(state.t * 13) * 0.35;
    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(thrash - 0.25);
    drawFish(ctx, 0, 0, fish.species, 56 + fish.kg * 7, -1, state.t * 6, 1);
    ctx.restore();
    return;
  }
  if (!state.bobber) return;
  const b = state.bobber;
  const bobY = b.landed ? VIEW.waterY + Math.sin(state.t * 2.6) * 2.6 + (state.mode === 'bite' ? 9 : state.nibbles ? 3.5 : 0) : b.y;
  const sag = b.landed ? 34 : 8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, bobY) + sag, b.x, bobY);
  ctx.stroke();
  // Red-and-white bobber.
  ctx.save();
  ctx.translate(b.x, bobY);
  ctx.rotate(Math.sin(state.t * 2.6) * 0.14);
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d23c2e';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (state.mode === 'bite') {
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd54f';
    ctx.strokeStyle = 'rgba(90,40,0,0.85)';
    ctx.lineWidth = 6;
    const pop = 1 + Math.sin(state.t * 16) * 0.08;
    ctx.save();
    ctx.translate(b.x, VIEW.waterY - 64);
    ctx.scale(pop, pop);
    ctx.strokeText('!', 0, 0);
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawEffects(ctx, state) {
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  for (const ripple of state.ripples) {
    ctx.globalAlpha = Math.max(0, ripple.a);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, VIEW.waterY + 4, ripple.r, ripple.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(240,250,255,0.95)';
  for (const drop of state.splashes) {
    ctx.beginPath(); ctx.arc(drop.x, drop.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}
