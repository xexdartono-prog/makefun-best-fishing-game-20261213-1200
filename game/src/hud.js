// hud.js — everything the angler reads: the top bar, power and tension
// meters, the counted-catch card, the catch log, the harbour shop,
// and the title / help / pause / day-end screens.

import { VIEW, spot, bait, rod, dayWorth } from './world.js';
import { BAITS, RODS, QUESTS, RARITY_STYLE, speciesById } from './species.js';
import { drawFish } from './render.js';
import { clamp } from './random.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

export function clockText(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(16,30,44,' + (alpha === undefined ? 0.88 : alpha) + ')';
  ctx.strokeStyle = 'rgba(255,213,79,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align || 'left';
  ctx.fillStyle = color || '#f2f6f8';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, state) {
  // Top bar: clock, spot, coins, creel, gear.
  panel(ctx, 14, 12, VIEW.w - 28, 52, 0.82);
  text(ctx, 'LANTERN TIDE', 30, 46, 24, '#ffd54f', 'left', 900);
  text(ctx, clockText(state.hour), 252, 46, 26, '#ffffff', 'left', 900);
  const dayT = clamp((state.hour - 6) / 14, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(252, 52, 120, 5);
  ctx.fillStyle = '#ffb74d';
  ctx.fillRect(252, 52, 120 * dayT, 5);
  text(ctx, spot(state).name, 396, 46, 20, '#bfe3f2');
  drawCoin(ctx, 640, 38);
  text(ctx, String(state.coins), 662, 47, 24, '#ffe082', 'left', 900);
  drawCreelIcon(ctx, 756, 38);
  text(ctx, 'Creel ' + state.creel.length, 782, 47, 21, '#ffffff', 'left', 900);
  text(ctx, bait(state).name + ' · ' + rod(state).name, 1136, 47, 17, '#cfd8dc', 'right');
  const wind = state.wind === 0 ? 'calm' : (state.wind > 0 ? 'wind →'.repeat(1) + Math.abs(state.wind) : 'wind ←' + Math.abs(state.wind));
  text(ctx, wind, 1246, 47, 17, '#a9c6d4', 'right');

  // Quest tracker, top-left under the bar.
  const quest = QUESTS.find((q) => !state.questsDone[q.id]);
  if (quest && state.mode !== 'title') {
    panel(ctx, 14, 74, 352, 40, 0.72);
    text(ctx, 'Quest: ' + quest.text, 28, 100, 16, '#ffe9b0');
    text(ctx, Math.min(quest.measure(state), quest.target) + '/' + quest.target, 352, 100, 16, '#ffffff', 'right', 900);
  }

  if (state.messageT > 0 && state.mode !== 'title' && !state.overlay) {
    ctx.font = '800 21px ' + FONT;
    const w = ctx.measureText(state.message).width + 44;
    panel(ctx, (VIEW.w - w) / 2, VIEW.h - 58, w, 42, 0.85);
    text(ctx, state.message, VIEW.w / 2, VIEW.h - 30, 21, '#ffffff', 'center', 800);
  }
  if (state.toastT > 0) {
    ctx.font = '900 22px ' + FONT;
    const w = ctx.measureText(state.toast).width + 48;
    panel(ctx, (VIEW.w - w) / 2, 122, w, 46, 0.92);
    text(ctx, state.toast, VIEW.w / 2, 152, 22, '#ffd54f', 'center', 900);
  }

  if (state.mode === 'charging') drawPowerMeter(ctx, state);
  if (state.mode === 'reel') drawTensionMeter(ctx, state);
  if (state.mode === 'bite') {
    text(ctx, 'STRIKE!  SPACE', VIEW.w / 2, 128, 40, '#ffd54f', 'center', 900);
  }
  drawControlsHint(ctx, state);
}

function drawCoin(ctx, x, y) {
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c4901a';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'c', x, y + 5, 13, '#ffe082', 'center', 900);
}

function drawCreelIcon(ctx, x, y) {
  ctx.fillStyle = '#b07f45';
  ctx.beginPath();
  ctx.moveTo(x - 15, y - 8); ctx.lineTo(x + 15, y - 8); ctx.lineTo(x + 10, y + 13); ctx.lineTo(x - 10, y + 13);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7c5a38'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y - 8, 13, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,30,0.7)';
  ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.stroke();
}

function drawPowerMeter(ctx, state) {
  const w = 460, x = (VIEW.w - w) / 2, y = VIEW.h - 118;
  panel(ctx, x - 16, y - 38, w + 32, 84, 0.88);
  text(ctx, 'CAST POWER — release to throw!', VIEW.w / 2, y - 12, 19, '#ffffff', 'center', 900);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#66bb6a'); g.addColorStop(0.65, '#ffee58'); g.addColorStop(1, '#ef5350');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, 24);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w * state.power, 24);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 24);
}

function drawTensionMeter(ctx, state) {
  const w = 560, x = (VIEW.w - w) / 2, y = VIEW.h - 104;
  panel(ctx, x - 18, y - 52, w + 36, 108, 0.9);
  const fish = state.hook;
  text(ctx, 'FISH ON — ' + fish.species.name + '  ·  HOLD to reel!',
    VIEW.w / 2, y - 24, 21, '#ffd54f', 'center', 900);
  // Tension bar with its safe green zone; red past the rod's limit snaps.
  const safe = rod(state).safeTension;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, 26);
  ctx.fillStyle = '#43a047';
  ctx.fillRect(x + w * 0.12, y, w * (safe - 0.12), 26);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(x + w * safe, y, w * (1 - safe), 26);
  text(ctx, 'SAFE', x + w * (0.12 + safe) / 2, y + 19, 14, '#e8f5e9', 'center', 900);
  text(ctx, 'SNAP!', x + w * (safe + 1) / 2, y + 19, 14, '#ffffff', 'center', 900);
  const nx = x + w * clamp(state.tension, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 22); ctx.lineTo(nx + 9, y - 22);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 34);
  // Reel progress.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y + 34, w, 13);
  ctx.fillStyle = '#4fc3f7';
  ctx.fillRect(x, y + 34, w * state.reelProgress, 13);
  text(ctx, 'REELING IN ' + Math.round(state.reelProgress * 100) + '%', VIEW.w / 2, y + 45, 13, '#e1f5fe', 'center', 900);
  if (state.surge > 0.45) text(ctx, 'SURGE!', x + w + 8, y + 20, 20, '#ef5350', 'left', 900);
}

function drawControlsHint(ctx, state) {
  if (state.mode === 'title' || state.overlay) return;
  text(ctx, 'A/D spot · SPACE cast/strike/reel · L log · B shop · H help · P pause',
    18, VIEW.h - 12, 15, 'rgba(255,255,255,0.75)');
}

export function drawCatchCard(ctx, state) {
  const fish = state.lastCatch;
  if (!fish) return;
  const species = speciesById(fish.speciesId);
  const pop = clamp(state.caughtT * 3.2, 0, 1);
  const w = 520, h = 196, x = (VIEW.w - w) / 2, y = 120 - (1 - pop) * 26;
  ctx.save();
  ctx.globalAlpha = pop;
  panel(ctx, x, y, w, h, 0.94);
  text(ctx, 'CAUGHT!  Fish #' + state.log.length + ' of the day', VIEW.w / 2, y + 40, 27, '#ffd54f', 'center', 900);
  drawFish(ctx, VIEW.w / 2, y + 86, species, 140 + fish.kg * 8, 1, state.t * 5, 1);
  const rarity = RARITY_STYLE[fish.rarity];
  text(ctx, fish.name + '  ·  ' + fish.kg.toFixed(1) + ' kg', VIEW.w / 2, y + 152, 25, '#ffffff', 'center', 900);
  text(ctx, rarity.label + '   ·   worth ' + fish.value + ' coins   ·   creel now holds ' + state.creel.length,
    VIEW.w / 2, y + 180, 18, rarity.color, 'center', 800);
  ctx.restore();
}

export function drawLog(ctx, state) {
  panel(ctx, 250, 58, 780, 396, 0.95);
  text(ctx, "TODAY'S CATCH LOG", VIEW.w / 2, 100, 30, '#ffd54f', 'center', 900);
  if (!state.log.length) {
    text(ctx, 'Nothing yet — the bay is waiting. Cast your line!', VIEW.w / 2, 220, 21, '#cfd8dc', 'center');
  }
  const rows = state.log.slice(-9);
  rows.forEach((fish, i) => {
    const y = 140 + i * 30;
    const rarity = RARITY_STYLE[fish.rarity];
    drawFish(ctx, 330, y - 6, speciesById(fish.speciesId), 44, 1, i * 1.7, 1);
    text(ctx, fish.name, 372, y, 20, '#ffffff');
    text(ctx, fish.kg.toFixed(1) + ' kg', 610, y, 19, '#bfe3f2');
    text(ctx, rarity.label, 700, y, 17, rarity.color, 'left', 800);
    text(ctx, clockText(fish.hour) + ' · ' + fish.spot.replace('Lantern ','').replace('Old ','').replace('Deep ',''), 786, y, 16, '#90a4ae');
    text(ctx, fish.sold ? 'sold ' + fish.value + 'c' : fish.value + 'c', 1000, y, 19, '#ffe082', 'right', 900);
  });
  const worth = dayWorth(state);
  ctx.strokeStyle = 'rgba(255,213,79,0.5)';
  ctx.beginPath(); ctx.moveTo(290, 398); ctx.lineTo(990, 398); ctx.stroke();
  text(ctx, 'Day so far: ' + state.log.length + ' fish · earned ' + state.earned +
    'c · in creel ' + state.creel.reduce((s, f) => s + f.value, 0) + 'c · total worth ' + worth + ' coins',
    VIEW.w / 2, 426, 19, '#ffffff', 'center', 900);
  text(ctx, 'L or ESC to close', 1000, 100, 15, '#90a4ae', 'right');
}

export function drawShop(ctx, state, cursor) {
  panel(ctx, 190, 58, 900, 396, 0.95);
  text(ctx, 'HARBOUR SHOP', VIEW.w / 2, 100, 32, '#ffd54f', 'center', 900);
  drawCoin(ctx, 952, 90);
  text(ctx, String(state.coins) + ' coins', 974, 99, 22, '#ffe082', 'left', 900);
  const creelValue = state.creel.reduce((s, f) => s + f.value, 0);
  shopRow(ctx, 0, cursor, 'Sell the creel (' + state.creel.length + ' fish)', creelValue ? '+' + creelValue + 'c' : 'empty',
    'the day is worth ' + dayWorth(state) + ' coins so far', creelValue > 0);
  BAITS.forEach((item, i) => {
    const owned = state.ownedBait[i];
    shopRow(ctx, 1 + i, cursor, 'Bait: ' + item.name + (state.baitIndex === i ? '  (in use)' : ''),
      owned ? 'owned' : item.cost + 'c', item.note, owned || state.coins >= item.cost);
  });
  RODS.forEach((item, i) => {
    const owned = state.ownedRod[i];
    shopRow(ctx, 4 + i, cursor, 'Rod: ' + item.name + (state.rodIndex === i ? '  (in use)' : ''),
      owned ? 'owned' : item.cost + 'c', item.note, owned || state.coins >= item.cost);
  });
  text(ctx, '↑ ↓ choose · ENTER buy / equip / sell · B or ESC to close', VIEW.w / 2, 440, 16, '#90a4ae', 'center');
}

function shopRow(ctx, index, cursor, label, price, note, enabled) {
  const y = 142 + index * 40;
  if (index === cursor) {
    ctx.fillStyle = 'rgba(255,213,79,0.18)';
    ctx.beginPath(); ctx.roundRect(228, y - 26, 824, 38, 9); ctx.fill();
    text(ctx, '▶', 244, y, 20, '#ffd54f');
  }
  text(ctx, label, 278, y, 21, enabled ? '#ffffff' : '#78909c', 'left', 800);
  text(ctx, note, 700, y, 16, '#90a4ae');
  text(ctx, price, 1036, y, 20, enabled ? '#ffe082' : '#78909c', 'right', 900);
}

export function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,22,36,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 74, 680, 330, 0.92);
  text(ctx, 'LANTERN TIDE', VIEW.w / 2, 148, 58, '#ffd54f', 'center', 900);
  text(ctx, 'one day on the pier — dawn to lantern-light', VIEW.w / 2, 182, 20, '#bfe3f2', 'center', 600);
  const lines = [
    'Cast into three spots; species feed at their own hours and depths.',
    'Read the nibbles, strike as the bobber plunges, then work the',
    'tension meter — hold to reel, ease off when the fish surges.',
    'Sell your creel, upgrade bait and rod, finish the day\'s quests.',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.w / 2, 222 + i * 27, 18, '#eceff1', 'center', 600));
  if (state.best) {
    text(ctx, 'Best day so far: ' + state.best.worth + ' coins (' + state.best.fish + ' fish)',
      VIEW.w / 2, 344, 17, '#ffe082', 'center', 800);
  }
  const pulse = 0.72 + Math.sin(state.t * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to start fishing', VIEW.w / 2, 382, 24, '#ffffff', 'center', 900);
  ctx.globalAlpha = 1;
}

export function drawHelp(ctx) {
  panel(ctx, 290, 66, 700, 368, 0.95);
  text(ctx, 'HOW TO FISH', VIEW.w / 2, 110, 30, '#ffd54f', 'center', 900);
  const rows = [
    ['A / D or ← →', 'move between Shallows, Pilings and Channel'],
    ['Hold SPACE / mouse', 'charge the cast — longer casts reach deeper water'],
    ['Release', 'throw; wind pushes the bobber as it flies'],
    ['SPACE on the plunge', 'strike! Nibbles are warnings, not the bite'],
    ['Hold / release SPACE', 'reel in: keep tension green, ease off on SURGE'],
    ['L', 'catch log — what the day is worth'],
    ['B', 'harbour shop — sell the creel, buy bait and rods'],
    ['P', 'pause        H  this help'],
  ];
  rows.forEach(([key, what], i) => {
    text(ctx, key, 350, 152 + i * 34, 18, '#ffe082', 'left', 900);
    text(ctx, what, 590, 152 + i * 34, 18, '#eceff1');
  });
  text(ctx, 'Rare fish feed at dawn, dusk and in deep water. H or ESC to close.',
    VIEW.w / 2, 420, 16, '#90a4ae', 'center');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,22,36,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'PAUSED', VIEW.w / 2, 232, 48, '#ffffff', 'center', 900);
  text(ctx, 'P or ESC to keep fishing', VIEW.w / 2, 272, 20, '#bfe3f2', 'center');
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,18,34,0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 320, 62, 640, 368, 0.95);
  text(ctx, 'LANTERNS LIT — DAY OVER', VIEW.w / 2, 112, 32, '#ffd54f', 'center', 900);
  const biggest = state.log.reduce((best, f) => (!best || f.kg > best.kg ? f : best), null);
  const rows = [
    ['Fish landed', String(state.log.length)],
    ['Biggest catch', biggest ? biggest.name + ' · ' + biggest.kg.toFixed(1) + ' kg' : '—'],
    ['Earned at the shop', state.earned + ' coins'],
    ['Still in the creel', state.creel.reduce((s, f) => s + f.value, 0) + ' coins'],
    ['THE DAY WAS WORTH', dayWorth(state) + ' coins'],
    ['Lines snapped / fish lost', state.stats.snapped + ' / ' + state.stats.escaped],
    ['Quests finished', Object.keys(state.questsDone).length + ' of ' + QUESTS.length],
  ];
  rows.forEach(([label, value], i) => {
    const y = 156 + i * 34;
    const strong = label.startsWith('THE DAY');
    text(ctx, label, 380, y, strong ? 21 : 18, strong ? '#ffd54f' : '#b0bec5', 'left', strong ? 900 : 700);
    text(ctx, value, 900, y, strong ? 24 : 19, '#ffffff', 'right', 900);
  });
  if (state.newBest) text(ctx, '★ A new best day! ★', VIEW.w / 2, 402, 20, '#ffe082', 'center', 900);
  text(ctx, 'Press ENTER to fish a new day', VIEW.w / 2, 428, 18, '#ffffff', 'center', 800);
}
