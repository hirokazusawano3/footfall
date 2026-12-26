// FOOTFALL — the boot and the loop. One job: grow the world, wire the keys to the rules,
// and keep the frame moving. All rule changes live in state.js; all drawing in render.js.

import { DAY_STEPS } from './config.js';
import { heldDirection, initInput, wasPressed } from './input.js';
import { drawGame } from './render.js';
import { setupShot } from './shots.js';
import { dawn, newGame, say, step } from './state.js';
import { cartBlocked, genWorld } from './world.js';
import { idx } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

let world = genWorld(seed);
let state = newGame(world);
if (shot) setupShot(state, shot);

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();
initInput();

let moveTimer = 0;
let tiredWarned = false;
let lastStatus = '';

function restart() {
  world = genWorld(seed);
  state = newGame(world);
  state.phase = 'play';
  tiredWarned = false;
  say(state, 'A new pair of feet. The fog is patient.');
}

function toggleCart() {
  if (state.mode === 'cart') {
    state.mode = 'foot';
    say(state, 'On foot. The cart waits where wheels can follow.');
    return;
  }
  const biome = world.tiles[idx(state.player.x, state.player.y)];
  if (cartBlocked(biome)) {
    say(state, 'The handcart cannot come here — wheels bog, freeze or sink.');
    return;
  }
  state.mode = 'cart';
  say(state, 'By handcart: faster, wider proof, but only where wheels can go.');
}

function update(dt) {
  if (state.messageT > 0 && state.messageT < 90) state.messageT = Math.max(0, state.messageT - dt);
  if (state.phase === 'title') {
    if (wasPressed('Enter')) {
      state.phase = 'play';
      say(state, 'Walk. Every tile you stand on is proved — until the dawns take it back.');
    }
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    if (wasPressed('Enter')) restart();
    return;
  }
  if (wasPressed('l') || wasPressed('L') || wasPressed('Tab')) state.ledgerOpen = !state.ledgerOpen;
  if (state.ledgerOpen) return;
  if (wasPressed('c') || wasPressed('C')) toggleCart();
  if (wasPressed('e') || wasPressed('E')) {
    dawn(state);
    tiredWarned = false;
    return;
  }
  moveTimer -= dt * 1000;
  const dir = heldDirection();
  if (dir && moveTimer <= 0) {
    const onRoad = state.fresh[idx(state.player.x, state.player.y)] > 55;
    moveTimer = state.mode === 'cart' ? (onRoad ? 78 : 140) : 112;
    const event = step(state, dir.dx, dir.dy);
    if (event === 'tired' && !tiredWarned) {
      tiredWarned = true;
      say(state, `Spent — ${DAY_STEPS} steps is a day. Press E to sleep where you stand; the dawn will take its tax.`);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawGame(ctx, state, canvas.width, canvas.height);
  const line = state.phase === 'play'
    ? `Day ${state.day}. ${state.linked.size} of 8 sunshrines linked. ${state.stepsLeft} steps left today.`
    : `FOOTFALL: ${state.phase}.`;
  if (line !== lastStatus) {
    lastStatus = line;
    if (status) status.textContent = line;
  }
  window.__footfallReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
