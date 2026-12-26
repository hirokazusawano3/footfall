// FOOTFALL — the rules of the walking. One job: the game state and every change to it —
// proving ground by standing on it, the dawn decay that takes unwalked roads back, the link
// test that says which sunshrines your living network still reaches, and the win and the loss.

import {
  DAY_STEPS, DECAY_PER_DAWN, LAST_DAY, PROVE_FRESH, SHRINES_TO_LINK, WORLD_H, WORLD_W,
} from './config.js';
import { cartBlocked, idx, inBounds, isLand, landmarkAt } from './world.js';

export function newGame(world) {
  const state = {
    world,
    fresh: new Uint8Array(WORLD_W * WORLD_H),
    provedEver: new Uint8Array(WORLD_W * WORLD_H),
    player: { x: world.camp.x, y: world.camp.y, dir: 'south' },
    mode: 'foot',
    day: 1,
    stepsLeft: DAY_STEPS,
    phase: 'title', // title | play | won | lost
    found: new Set(),
    linked: new Set(),
    stats: { provedTotal: 0, stepsWalked: 0, dawns: 0, relinked: 0 },
    message: '',
    messageT: 0,
    banner: '',
    ledgerOpen: false,
    daysUsed: 0,
  };
  proveAround(state, world.camp.x, world.camp.y, 2);
  computeLinks(state);
  return state;
}

export function say(state, text, banner = '') {
  state.message = text;
  state.messageT = 6;
  if (banner) state.banner = banner;
}

/** Prove the tiles around (x, y): your feet are the only survey this world gets. */
export function proveAround(state, x, y, radius) {
  for (let dy = -radius; dy <= radius; dy += 1) {
    for (let dx = -radius; dx <= radius; dx += 1) {
      const tx = x + dx;
      const ty = y + dy;
      if (!inBounds(tx, ty)) continue;
      const i = idx(tx, ty);
      if (!isLand(state.world.tiles[i])) continue;
      if (state.fresh[i] === 0 && state.provedEver[i] === 0) state.stats.provedTotal += 1;
      state.fresh[i] = PROVE_FRESH;
      state.provedEver[i] = 1;
    }
  }
}

export function canEnter(state, x, y) {
  if (!inBounds(x, y)) return false;
  const biome = state.world.tiles[idx(x, y)];
  if (!isLand(biome)) return false;
  if (state.mode === 'cart' && cartBlocked(biome)) return false;
  return true;
}

/**
 * Walk one tile. Returns a short event word: 'moved', 'blocked', 'tired', 'found',
 * 'linked' or 'won', so the caller can speak and draw accordingly.
 */
export function step(state, dx, dy) {
  if (state.phase !== 'play') return 'idle';
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  state.player.dir = dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north';
  if (!canEnter(state, nx, ny)) return 'blocked';
  if (state.stepsLeft <= 0) return 'tired';
  state.player.x = nx;
  state.player.y = ny;
  state.stepsLeft -= 1;
  state.stats.stepsWalked += 1;
  proveAround(state, nx, ny, state.mode === 'cart' ? 2 : 1);
  let event = 'moved';
  const lm = landmarkAt(state.world, nx, ny);
  if (lm && !state.found.has(lm.id)) {
    state.found.add(lm.id);
    event = 'found';
    say(state, `Found: ${lm.name}.`);
  }
  const before = state.linked.size;
  computeLinks(state);
  if (state.linked.size > before) {
    event = 'linked';
    const shrine = state.world.landmarks.find((l) => state.linked.has(l.id) && l.type === 'shrine');
    say(state, `A road holds: ${shrine ? shrine.name : 'a shrine'} is linked. ${state.linked.size} of ${SHRINES_TO_LINK}.`,
      `${state.linked.size} / ${SHRINES_TO_LINK} SUNSHRINES LINKED`);
    if (state.linked.size >= SHRINES_TO_LINK) {
      state.phase = 'won';
      state.daysUsed = state.day;
      event = 'won';
    }
  }
  return event;
}

/** Flood from the camp over living (fresh > 0) ground: the shrines it reaches are linked. */
export function computeLinks(state) {
  const { world } = state;
  const seen = new Uint8Array(WORLD_W * WORLD_H);
  const queue = [idx(world.camp.x, world.camp.y)];
  seen[queue[0]] = 1;
  while (queue.length > 0) {
    const cur = queue.pop();
    const cx = cur % WORLD_W;
    const cy = Math.floor(cur / WORLD_W);
    const next = [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]];
    for (const [nx, ny] of next) {
      if (!inBounds(nx, ny)) continue;
      const i = idx(nx, ny);
      if (seen[i] || state.fresh[i] === 0) continue;
      seen[i] = 1;
      queue.push(i);
    }
  }
  const linked = new Set();
  for (const l of world.landmarks) {
    if (l.type === 'shrine' && seen[idx(l.x, l.y)]) linked.add(l.id);
  }
  state.linked = linked;
  return linked;
}

/** Sleep: the night takes its tax from every road you did not walk today. */
export function dawn(state) {
  if (state.phase !== 'play') return;
  state.day += 1;
  state.stats.dawns += 1;
  const before = state.linked.size;
  for (let i = 0; i < state.fresh.length; i += 1) {
    if (state.fresh[i] > 0) state.fresh[i] = Math.max(0, state.fresh[i] - DECAY_PER_DAWN);
  }
  state.stepsLeft = DAY_STEPS;
  computeLinks(state);
  if (state.linked.size < before) {
    say(state, `Dawn ${state.day}: a road crumbled in the night — a shrine went dark. ${state.linked.size} of ${SHRINES_TO_LINK} still linked.`);
  } else {
    say(state, `Dawn ${state.day}: the unwalked roads faded. ${LAST_DAY - state.day + 1} dawns remain.`);
  }
  if (state.day > LAST_DAY && state.linked.size < SHRINES_TO_LINK) state.phase = 'lost';
}
