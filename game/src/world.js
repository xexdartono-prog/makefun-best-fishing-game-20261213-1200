// world.js — Lantern Tide's simulation: one day on the pier.
// Owns the day clock, the cast, the waiting bobber, the bite, the
// tension reel-in fight, the creel, the shop economy and the quests.
// Rendering reads this state; input feeds it actions. No drawing here.

import { makeRng, range, weightedPick, clamp } from './random.js';
import { SPOTS, SPECIES, BAITS, RODS, QUESTS, fishValue } from './species.js';
import { sfx } from './audio.js';

export const VIEW = { w: 1280, h: 480, waterY: 302, deckY: 272, sandY: 458 };
export const DAY_START = 6;      // 06:00, first light
export const DAY_END = 20;       // 20:00, lanterns lit, day over
export const DAY_SECONDS = 300;  // a full day in five real minutes

export function createWorld(seed) {
  const rng = makeRng(seed || 7);
  const state = {
    rng, seed: seed || 7, t: 0, hour: DAY_START + 0.4,
    mode: 'title',            // title | aim | charging | flying | waiting | bite | reel | caught | dayend
    overlay: null,            // null | log | shop | help | pause
    spotIndex: 1,             // start at the Old Pilings
    coins: 25, earned: 0, soldCount: 0, rareCaught: 0,
    baitIndex: 0, rodIndex: 0, ownedBait: [true, false, false], ownedRod: [true, false, false],
    creel: [], log: [],       // log: every catch of the day, sold or not
    questsDone: {}, toast: null, toastT: 0,
    aimAngle: -0.72, power: 0, powerDir: 1,
    bobber: null,             // {x, y, vx, vy, landed}
    hook: null,               // the fish on the line, once bitten
    waitT: 0, biteIn: 0, biteWindow: 0, nibbles: 0,
    tension: 0, reelProgress: 0, surgeT: 0, surge: 0, clickT: 0,
    lastCatch: null, caughtT: 0, message: '', messageT: 0,
    wind: 0, windT: 0, ripples: [], splashes: [], birds: [], clouds: [],
    fish: [],                 // ambient underwater fish
    best: loadBest(), newBest: false,
    stats: { casts: 0, bites: 0, landed: 0, snapped: 0, escaped: 0 },
  };
  for (let i = 0; i < 7; i++) {
    state.clouds.push({ x: rng() * VIEW.w, y: 26 + rng() * 90, s: 0.7 + rng() * 1.1, v: 3 + rng() * 6 });
  }
  for (let i = 0; i < 14; i++) state.fish.push(spawnAmbient(state, true));
  return state;
}

function loadBest() {
  try {
    const raw = window.localStorage.getItem('lantern-tide-best');
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function saveBest(state) {
  const worth = dayWorth(state);
  if (!state.best || worth > state.best.worth) {
    state.best = { worth, fish: state.log.length, date: new Date().toISOString().slice(0, 10) };
    state.newBest = true;
    try { window.localStorage.setItem('lantern-tide-best', JSON.stringify(state.best)); } catch (e) { /* private mode */ }
  }
}

export function dayWorth(state) {
  return state.earned + state.creel.reduce((sum, f) => sum + f.value, 0);
}

export function spot(state) { return SPOTS[state.spotIndex]; }
export function bait(state) { return BAITS[state.baitIndex]; }
export function rod(state) { return RODS[state.rodIndex]; }

export function anglerX(state) {
  return [250, 392, 512][state.spotIndex];
}
export function rodTip(state) {
  const x = anglerX(state);
  const bend = state.mode === 'reel' ? state.tension * 26 : state.mode === 'charging' ? state.power * 14 : 0;
  return { x: x + 96 - bend * 0.4, y: VIEW.deckY - 118 + bend };
}

function spawnAmbient(state, anywhere) {
  const rng = state.rng;
  const candidates = SPECIES.filter((s) => s.spots.includes(spot(state).id));
  const species = weightedPick(rng, candidates, (s) => rarityWeight(s.rarity));
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    species, dir,
    x: anywhere ? 60 + rng() * 1160 : (dir > 0 ? -60 : VIEW.w + 60),
    y: VIEW.waterY + 26 + species.depth * 118 + range(rng, -12, 12),
    speed: range(rng, 14, 34) * (1.15 - species.fight * 0.4),
    size: range(rng, 0.7, 1.25),
    phase: rng() * Math.PI * 2,
  };
}

function rarityWeight(rarity) {
  return { common: 10, uncommon: 4.5, rare: 1.4, legendary: 0.35 }[rarity] || 1;
}

// Which species can bite right now: spot, hour and bait all matter.
export function biteTable(state) {
  const h = state.hour;
  return SPECIES
    .filter((s) => s.spots.includes(spot(state).id) && h >= s.hours[0] && h <= s.hours[1])
    .map((s) => {
      let w = rarityWeight(s.rarity);
      if (s.rarity === 'rare' || s.rarity === 'legendary') w *= 1 + bait(state).rareBonus;
      const depthGap = Math.abs(s.depth - spot(state).depth);
      w *= 1.25 - depthGap * 0.8;
      return { species: s, weight: Math.max(0.05, w) };
    });
}

function say(state, text, seconds) {
  state.message = text;
  state.messageT = seconds || 3;
}

function toast(state, text) {
  state.toast = text;
  state.toastT = 4;
}

export function startDay(state) {
  state.mode = 'aim';
  say(state, 'Hold SPACE (or mouse) to charge your cast, release to throw!', 5);
}

export function moveSpot(state, delta) {
  if (!['aim'].includes(state.mode) || state.overlay) return;
  const next = clamp(state.spotIndex + delta, 0, SPOTS.length - 1);
  if (next !== state.spotIndex) {
    state.spotIndex = next;
    say(state, spot(state).name + ' — ' + spot(state).note, 3);
    state.fish = state.fish.slice(0, 6);
    for (let i = 0; i < 8; i++) state.fish.push(spawnAmbient(state, true));
  }
}

export function beginCharge(state) {
  if (state.mode !== 'aim' || state.overlay) return;
  state.mode = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

export function releaseCast(state) {
  if (state.mode !== 'charging') return;
  const tip = rodTip(state);
  const speed = (330 + state.power * 560) * rod(state).power;
  const angle = state.aimAngle;
  state.bobber = {
    x: tip.x, y: tip.y,
    vx: Math.cos(angle) * speed + state.wind * 26,
    vy: Math.sin(angle) * speed,
    landed: false,
  };
  state.mode = 'flying';
  state.stats.casts++;
  sfx.castWhoosh();
}

function landBobber(state) {
  const b = state.bobber;
  b.landed = true;
  b.y = VIEW.waterY;
  state.mode = 'waiting';
  state.waitT = 0;
  state.nibbles = 0;
  const table = biteTable(state);
  const depthBonus = table.length ? 1 : 1.6;
  state.biteIn = range(state.rng, 2.2, 6.5) / (1 + bait(state).biteBonus) * depthBonus;
  addRipple(state, b.x, 1);
  splash(state, b.x, VIEW.waterY, 10);
  sfx.plop();
  say(state, 'Waiting… watch the bobber. Strike with SPACE when it plunges!', 4);
}

export function strike(state) {
  if (state.mode === 'bite') {
    state.mode = 'reel';
    state.tension = 0.35;
    state.reelProgress = 0;
    state.surgeT = range(state.rng, 0.8, 1.6);
    state.surge = 0;
    say(state, 'Fish on! HOLD to reel — keep tension in the green, ease off on surges!', 4.5);
    splash(state, state.bobber.x, VIEW.waterY, 16);
  } else if (state.mode === 'waiting') {
    // Struck at nothing: scare the fish, recast.
    say(state, 'Too soon — you scared it off. Cast again.', 2.5);
    state.bobber = null;
    state.mode = 'aim';
    sfx.escape();
  }
}

function startBite(state) {
  const table = biteTable(state);
  if (!table.length) { state.biteIn = 3; return; }
  const picked = weightedPick(state.rng, table, (row) => row.weight).species;
  const kg = Math.round(range(state.rng, picked.minKg, picked.maxKg) * 10) / 10;
  state.hook = { species: picked, kg, value: fishValue(picked, kg), x: state.bobber.x, y: VIEW.waterY + 30 };
  state.mode = 'bite';
  state.biteWindow = 1.15 - picked.fight * 0.35;
  state.stats.bites++;
  addRipple(state, state.bobber.x, 2.2);
  splash(state, state.bobber.x, VIEW.waterY, 14);
  sfx.bite();
}

function landFish(state) {
  const fish = state.hook;
  const entry = {
    speciesId: fish.species.id, name: fish.species.name, rarity: fish.species.rarity,
    kg: fish.kg, value: fish.value, hour: state.hour, spot: spot(state).name, sold: false,
  };
  state.creel.push(entry);
  state.log.push(entry);
  state.lastCatch = entry;
  state.stats.landed++;
  if (fish.species.rarity === 'rare' || fish.species.rarity === 'legendary') state.rareCaught++;
  state.hook = null;
  state.bobber = null;
  state.mode = 'caught';
  state.caughtT = 0;
  sfx.caught(fish.species.rarity !== 'common');
  checkQuests(state);
}

function loseFish(state, snapped) {
  if (snapped) { state.stats.snapped++; sfx.snap(); say(state, 'The line snapped! Ease off when the fish surges.', 3.5); }
  else { state.stats.escaped++; sfx.escape(); say(state, 'It slipped the hook… keep some tension on the line.', 3.5); }
  state.hook = null;
  state.bobber = null;
  state.mode = 'aim';
}

export function checkQuests(state) {
  for (const quest of QUESTS) {
    if (!state.questsDone[quest.id] && quest.measure(state) >= quest.target) {
      state.questsDone[quest.id] = true;
      state.coins += quest.reward;
      toast(state, 'Quest complete: ' + quest.text + '  +' + quest.reward + ' coins');
      sfx.coin();
    }
  }
}

export function sellAll(state) {
  if (!state.creel.length) { sfx.denied(); return 0; }
  const total = state.creel.reduce((sum, f) => sum + f.value, 0);
  for (const f of state.creel) f.sold = true;
  state.soldCount += state.creel.length;
  state.creel = [];
  state.coins += total;
  state.earned += total;
  sfx.coin();
  checkQuests(state);
  return total;
}

export function buyItem(state, kind, index) {
  const list = kind === 'bait' ? BAITS : RODS;
  const owned = kind === 'bait' ? state.ownedBait : state.ownedRod;
  const item = list[index];
  if (!owned[index]) {
    if (state.coins < item.cost) { sfx.denied(); return false; }
    state.coins -= item.cost;
    owned[index] = true;
    sfx.buy();
  }
  if (kind === 'bait') state.baitIndex = index; else state.rodIndex = index;
  return true;
}

export function addRipple(state, x, strength) {
  state.ripples.push({ x, r: 4, strength: strength || 1, a: 0.7 });
}

export function splash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.splashes.push({
      x: x + range(state.rng, -8, 8), y,
      vx: range(state.rng, -55, 55), vy: range(state.rng, -150, -50),
      life: range(state.rng, 0.35, 0.7),
    });
  }
}

// The per-frame simulation. input = { held: boolean } for the reel/charge.
export function updateWorld(state, dt, input) {
  state.t += dt;
  if (state.messageT > 0) state.messageT -= dt;
  if (state.toastT > 0) state.toastT -= dt;

  for (const cloud of state.clouds) {
    cloud.x += (cloud.v + state.wind * 4) * dt;
    if (cloud.x > VIEW.w + 160) cloud.x = -160;
  }
  if (state.rng() < dt * 0.05 && state.birds.length < 4) {
    state.birds.push({ x: -30, y: 40 + state.rng() * 80, v: 46 + state.rng() * 30, phase: state.rng() * 6 });
    if (state.rng() < 0.4) sfx.gull();
  }
  for (const bird of state.birds) bird.x += bird.v * dt;
  state.birds = state.birds.filter((b) => b.x < VIEW.w + 40);

  state.windT -= dt;
  if (state.windT <= 0) {
    state.windT = range(state.rng, 6, 14);
    state.wind = Math.round(range(state.rng, -2, 2));
  }

  for (const fish of state.fish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 3;
    if (fish.x < -90 || fish.x > VIEW.w + 90) Object.assign(fish, spawnAmbient(state, false));
  }
  for (const ripple of state.ripples) { ripple.r += 42 * dt * ripple.strength; ripple.a -= dt * 0.55; }
  state.ripples = state.ripples.filter((r) => r.a > 0);
  for (const drop of state.splashes) {
    drop.x += drop.vx * dt; drop.y += drop.vy * dt; drop.vy += 520 * dt; drop.life -= dt;
  }
  state.splashes = state.splashes.filter((d) => d.life > 0);

  if (state.overlay || state.mode === 'title' || state.mode === 'dayend') return;

  // The day clock runs while you fish.
  state.hour += dt * (DAY_END - DAY_START) / DAY_SECONDS;
  if (state.hour >= DAY_END) {
    state.hour = DAY_END;
    state.mode = 'dayend';
    state.overlay = null;
    saveBest(state);
    return;
  }

  if (state.mode === 'aim') {
    state.aimAngle = -0.72 + Math.sin(state.t * 0.9) * 0.13;
  } else if (state.mode === 'charging') {
    state.power += state.powerDir * dt * 1.15;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === 'flying') {
    const b = state.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= VIEW.waterY && b.vy > 0) {
      b.x = clamp(b.x, 470, 1245);
      landBobber(state);
    }
  } else if (state.mode === 'waiting') {
    state.waitT += dt;
    if (state.rng() < dt * 0.35) { addRipple(state, state.bobber.x + range(state.rng, -26, 26), 0.6); }
    // Nibbles telegraph the real bite: read them, do not mash.
    if (state.waitT > state.biteIn * 0.55 && state.nibbles === 0) {
      state.nibbles = 1; sfx.nibble(); addRipple(state, state.bobber.x, 1.2);
    }
    if (state.waitT > state.biteIn * 0.82 && state.nibbles === 1) {
      state.nibbles = 2; sfx.nibble(); addRipple(state, state.bobber.x, 1.6);
    }
    if (state.waitT >= state.biteIn) startBite(state);
  } else if (state.mode === 'bite') {
    state.biteWindow -= dt;
    if (state.bobber) state.bobber.y = VIEW.waterY + 9;
    if (state.rng() < dt * 8) splash(state, state.bobber.x, VIEW.waterY, 3);
    if (state.biteWindow <= 0) {
      say(state, 'It spat the hook — strike the moment the bobber plunges!', 3);
      state.hook = null; state.bobber = null; state.mode = 'aim';
      sfx.escape();
    }
  } else if (state.mode === 'reel') {
    updateReel(state, dt, input);
  } else if (state.mode === 'caught') {
    state.caughtT += dt;
    if (state.caughtT > 3.4) { state.mode = 'aim'; say(state, 'Cast again, or press B for the shop, L for your log.', 3.5); }
  }
}

function updateReel(state, dt, input) {
  const fish = state.hook;
  const fight = fish.species.fight * (0.55 + fish.kg / (fish.species.maxKg * 1.6));
  state.surgeT -= dt;
  if (state.surgeT <= 0) {
    state.surgeT = range(state.rng, 1.1, 2.4) / (0.6 + fight);
    state.surge = range(state.rng, 0.5, 1.15) * fight;
    splash(state, fish.x, VIEW.waterY, 8);
  }
  state.surge = Math.max(0, state.surge - dt * 0.85);

  if (input.held) {
    state.tension += dt * (0.62 + state.surge * 0.85);
    state.reelProgress += dt * (0.16 + rod(state).power * 0.05) * (1.15 - fight * 0.45);
    state.clickT -= dt;
    if (state.clickT <= 0) { state.clickT = 0.09 - Math.min(0.05, state.tension * 0.05); sfx.reelClick(state.tension); }
  } else {
    state.tension -= dt * (0.75 - state.surge * 0.4);
    state.reelProgress -= dt * 0.028 * fight;
  }
  state.tension = clamp(state.tension, 0, 1.15);
  state.reelProgress = clamp(state.reelProgress, 0, 1);

  // The fish is drawn toward the pier as progress grows, thrashing at the surface.
  const startX = state.bobber.x;
  fish.x = startX - state.reelProgress * (startX - (anglerX(state) + 130));
  fish.y = VIEW.waterY + 16 + Math.sin(state.t * 9) * 7 - state.reelProgress * 6;
  if (state.rng() < dt * (4 + state.surge * 14)) splash(state, fish.x, VIEW.waterY, 4);
  if (state.rng() < dt * 3) addRipple(state, fish.x, 1.1);

  if (state.tension >= 1) return loseFish(state, true);
  if (state.tension <= 0.02 && state.reelProgress < 0.92 && state.surge > 0.25) return loseFish(state, false);
  if (state.reelProgress >= 1) return landFish(state);
}
