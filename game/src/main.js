// main.js — boot, the frame loop, screen routing and screenshot staging.
// Lantern Tide: one day of pier fishing, dawn to lantern-light.
//   ?shot=cover|catch|log|shop&seed=7   stages a deterministic frame
//   window.__lantern                     a small hook for play-tests

import { createWorld, updateWorld, startDay, moveSpot, beginCharge, releaseCast, strike, sellAll, buyItem, VIEW } from './world.js';
import { drawScene } from './render.js';
import { drawHud, drawCatchCard, drawLog, drawShop, drawTitle, drawHelp, drawPause, drawDayEnd } from './hud.js';
import { attachInput } from './input.js';
import { ensureAudio } from './audio.js';
import { speciesById, fishValue } from './species.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;
const shot = params.get('shot');

let state = createWorld(seed);
let shopCursor = 0;

function restart() {
  state = createWorld(seed + Math.floor(Math.random() * 100000));
  startDay(state);
}

const input = attachInput(canvas, {
  onPress() {
    ensureAudio();
    if (state.overlay) return;
    if (state.mode === 'title') { startDay(state); return; }
    if (state.mode === 'dayend') { restart(); return; }
    if (state.mode === 'aim') beginCharge(state);
    else if (state.mode === 'bite' || state.mode === 'waiting') strike(state);
    // In reel mode, holding is read straight from input.held.
  },
  onRelease() {
    if (state.mode === 'charging') releaseCast(state);
  },
  onKey(key) {
    ensureAudio();
    if (key === 'enter') {
      if (state.mode === 'title') startDay(state);
      else if (state.mode === 'dayend') restart();
      else if (state.overlay === 'shop') shopChoose();
      return;
    }
    if (key === 'escape') { state.overlay = null; return; }
    if (key === 'p') { state.overlay = state.overlay === 'pause' ? null : 'pause'; return; }
    if (key === 'h') { state.overlay = state.overlay === 'help' ? null : 'help'; return; }
    if (key === 'l') { state.overlay = state.overlay === 'log' ? null : 'log'; return; }
    if (key === 'b') { state.overlay = state.overlay === 'shop' ? null : 'shop'; shopCursor = 0; return; }
    if (state.overlay === 'shop') {
      if (key === 'arrowdown' || key === 's') shopCursor = Math.min(6, shopCursor + 1);
      if (key === 'arrowup' || key === 'w') shopCursor = Math.max(0, shopCursor - 1);
      return;
    }
    if (key === 'a' || key === 'arrowleft') moveSpot(state, -1);
    if (key === 'd' || key === 'arrowright') moveSpot(state, 1);
  },
});

function shopChoose() {
  if (shopCursor === 0) sellAll(state);
  else if (shopCursor <= 3) buyItem(state, 'bait', shopCursor - 1);
  else buyItem(state, 'rod', shopCursor - 4);
}

function draw() {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawScene(ctx, state);
  drawHud(ctx, state);
  if (state.mode === 'caught') drawCatchCard(ctx, state);
  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'dayend') drawDayEnd(ctx, state);
  if (state.overlay === 'log') drawLog(ctx, state);
  if (state.overlay === 'shop') drawShop(ctx, state, shopCursor);
  if (state.overlay === 'help') drawHelp(ctx);
  if (state.overlay === 'pause') drawPause(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) updateWorld(state, dt, input);
  draw();
  requestAnimationFrame(frame);
}

// --- Screenshot staging -------------------------------------------------
// Each shot is a real game state, built with the game's own data, then
// frozen: the frame loop draws it but never advances it.

function stagedCatch(speciesId, kg, hour, spotName, sold) {
  const species = speciesById(speciesId);
  return {
    speciesId, name: species.name, rarity: species.rarity, kg,
    value: fishValue(species, kg), hour, spot: spotName, sold: !!sold,
  };
}

function stageDay() {
  state.mode = 'aim';
  state.hour = 17.6;
  state.spotIndex = 2;
  state.coins = 148;
  state.earned = 186;
  state.soldCount = 3;
  state.rareCaught = 1;
  state.baitIndex = 1; state.ownedBait = [true, true, false];
  state.rodIndex = 1; state.ownedRod = [true, true, false];
  state.log = [
    stagedCatch('perch', 1.1, 7.2, 'Lantern Shallows', true),
    stagedCatch('sprat', 0.4, 8.1, 'Lantern Shallows', true),
    stagedCatch('bream', 2.1, 10.4, 'Old Pilings', true),
    stagedCatch('bass', 2.8, 12.6, 'Old Pilings', false),
    stagedCatch('snapper', 3.4, 15.3, 'Deep Channel', false),
    stagedCatch('mullet', 1.7, 16.8, 'Deep Channel', false),
  ];
  state.creel = state.log.filter((f) => !f.sold);
  state.t = 42.5;
  state.wind = 1;
  state.messageT = 0;
}

function stageShot(name) {
  stageDay();
  if (name === 'cover') {
    // Mid-fight at golden hour: line taut, snapper thrashing, tension high.
    state.mode = 'reel';
    state.hour = 18.1;
    const species = speciesById('snapper');
    state.bobber = { x: 1010, y: VIEW.waterY, landed: true };
    state.hook = { species, kg: 3.4, value: fishValue(species, 3.4), x: 958, y: VIEW.waterY + 8 };
    state.tension = 0.68;
    state.reelProgress = 0.57;
    state.surge = 0.8;
    state.message = '';
  } else if (name === 'catch') {
    state.mode = 'caught';
    state.hour = 18.4;
    state.caughtT = 1;
    const moon = stagedCatch('koi', 2.6, 18.4, 'Deep Channel', false);
    state.log.push(moon);
    state.creel.push(moon);
    state.lastCatch = moon;
  } else if (name === 'log') {
    state.overlay = 'log';
  } else if (name === 'shop') {
    state.overlay = 'shop';
    shopCursor = 0;
  }
  draw();
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);

// A narrow hook so an automated play-test can drive the real game:
// read the mode, force a bite, and check the catch is counted.
window.__lantern = {
  get state() { return state; },
  start() { if (state.mode === 'title') startDay(state); },
  press() { input.held = true; if (state.mode === 'aim') beginCharge(state); else strike(state); },
  release() { input.held = false; if (state.mode === 'charging') releaseCast(state); },
  forceBite() { if (state.mode === 'waiting') state.biteIn = 0; },
  setHeld(v) { input.held = !!v; },
};
