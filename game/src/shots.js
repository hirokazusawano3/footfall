// FOOTFALL — screenshot scenes. One job: build the four honest frames the entry is judged
// by, each a real state of the real rules (a world grown from a seed, roads proved tile by
// tile, a dawn's decay applied by hand where the scene says the night already happened).

import { PROVE_FRESH, WORLD_W } from './config.js';
import { computeLinks, proveAround } from './state.js';
import { idx } from './world.js';

/** Prove a straight run of tiles between two points, at a given freshness. */
function proveRun(state, x0, y0, x1, y1, fresh) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let s = 0; s <= steps; s += 1) {
    const x = Math.round(x0 + (x1 - x0) * (s / steps));
    const y = Math.round(y0 + (y1 - y0) * (s / steps));
    proveAround(state, x, y, 1);
    state.fresh[idx(x, y)] = fresh;
  }
}

/** An L-shaped road from camp to a landmark: east-west first, then north-south. */
function proveRoadTo(state, target, fresh) {
  const { camp } = state.world;
  proveRun(state, camp.x, camp.y, target.x, camp.y, fresh);
  proveRun(state, target.x, camp.y, target.x, target.y, fresh);
}

function recount(state) {
  let proved = 0;
  for (let i = 0; i < state.provedEver.length; i += 1) if (state.provedEver[i]) proved += 1;
  state.stats.provedTotal = proved;
}

function shrines(world) {
  return world.landmarks.filter((l) => l.type === 'shrine');
}

export function setupShot(state, name) {
  const { world } = state;
  state.phase = 'play';
  if (name === 'inversion') {
    // Dawn 23. Five shrines hold. The walker stands six tiles from the sixth shrine —
    // and the night has taken a stretch of the road home, twelve tiles behind: fog again,
    // with only the wheel-ruts left in it. The shrine ahead, the dead road behind, one frame.
    const { camp } = world;
    const far = shrines(world).filter((l) => Math.abs(l.x - camp.x) >= 24);
    const target = (far.length ? far : shrines(world)).reduce((a, b) => {
      const da = Math.abs(a.y - camp.y) + Math.abs(a.x - camp.x) * 0.01;
      const db = Math.abs(b.y - camp.y) + Math.abs(b.x - camp.x) * 0.01;
      return db < da ? b : a;
    });
    const held = shrines(world).filter((l) => l.id !== target.id).slice(0, 5);
    for (const s of held) { proveRoadTo(state, s, PROVE_FRESH); state.found.add(s.id); }
    proveRoadTo(state, target, 80);
    state.found.add(target.id);
    computeLinks(state);
    const dy = target.y - camp.y;
    const dx = target.x - camp.x;
    let px;
    let py;
    if (Math.abs(dy) >= 7) {
      // On the final (vertical) leg, six tiles short of the shrine.
      px = target.x;
      py = target.y - Math.sign(dy) * 6;
      state.player.dir = dy > 0 ? 'south' : 'north';
      // The dead stretch: the horizontal leg near the corner, three rows tall.
      for (let gx = target.x - Math.sign(dx) * 7; Math.abs(gx - target.x) <= 13; gx -= Math.sign(dx)) {
        for (let gy = camp.y - 1; gy <= camp.y + 1; gy += 1) state.fresh[idx(gx, gy)] = 0;
      }
    } else {
      // The shrine is nearly level with camp: stand on the horizontal leg, six short.
      px = target.x - Math.sign(dx) * 6;
      py = camp.y;
      state.player.dir = dx > 0 ? 'east' : 'west';
      for (let gx = px - Math.sign(dx) * 9; Math.abs(gx - px) <= 14; gx -= Math.sign(dx)) {
        for (let gy = camp.y - 1; gy <= camp.y + 1; gy += 1) state.fresh[idx(gx, gy)] = 0;
      }
    }
    state.player.x = px;
    state.player.y = py;
    proveAround(state, px, py, 2);
    state.day = 23;
    state.stepsLeft = 288;
    state.stats.dawns = 22;
    state.stats.stepsWalked = 8412;
    state.banner = 'THE ROAD HOME IS GONE';
    state.message = 'Dawn 23 — the road home crumbled in the night. The shrine is close. It is always close, now.';
    state.messageT = 99;
    recount(state);
  } else if (name === 'ledger') {
    // Dawn 31. Six shrines hold; the ledger is open over the camp, totalling the network.
    const six = shrines(world).slice(0, 6);
    for (const s of six) { proveRoadTo(state, s, PROVE_FRESH); state.found.add(s.id); }
    for (const l of world.landmarks) state.found.add(l.id);
    computeLinks(state);
    state.day = 31;
    state.stats.dawns = 30;
    state.stats.stepsWalked = 12480;
    state.ledgerOpen = true;
    state.messageT = 0;
    recount(state);
  } else if (name === 'cart') {
    // Day 9 in the desert: the handcart rests where wheels can go, by a caravanserai.
    const caravan = world.landmarks.find((l) => l.type === 'caravan');
    const two = shrines(world).slice(0, 2);
    for (const s of two) { proveRoadTo(state, s, PROVE_FRESH); state.found.add(s.id); }
    computeLinks(state);
    if (caravan) {
      proveRun(state, world.camp.x, world.camp.y, caravan.x, world.camp.y, 80);
      state.player.x = caravan.x + 2;
      state.player.y = caravan.y + 1;
      proveAround(state, state.player.x, state.player.y, 2);
      state.found.add(caravan.id);
      state.message = `${caravan.name}: wheels rest here. Roads don't.`;
    }
    state.mode = 'cart';
    state.day = 9;
    state.stats.dawns = 8;
    state.stats.stepsWalked = 3905;
    state.messageT = 99;
    recount(state);
  } else if (name === 'climax') {
    // Day 37: the eighth road holds through the dawn. The network is complete.
    const all = shrines(world);
    for (const s of all) { proveRoadTo(state, s, PROVE_FRESH); state.found.add(s.id); }
    computeLinks(state);
    const last = all[all.length - 1];
    state.player.x = last.x + 1;
    state.player.y = last.y;
    state.player.dir = 'west';
    state.day = 37;
    state.stats.dawns = 36;
    state.stats.stepsWalked = 15930;
    state.banner = '8 / 8 — THE NETWORK HOLDS';
    state.message = `Dawn 37 — ${last.name} held through the night. Three dawns to spare.`;
    state.messageT = 99;
    recount(state);
  }
}
