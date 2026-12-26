// FOOTFALL — world generation. One job: grow the island from a seed — elevation, moisture,
// biomes, lakes, the caldera, the camp, and the 24 named landmarks placed on fitting ground.

import { BIOME, LANDMARK_PLAN, NAME_A, NAME_B, WORLD_H, WORLD_W } from './config.js';
import { fbm, makeNoise, mulberry32 } from './random.js';

export const idx = (x, y) => y * WORLD_W + x;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < WORLD_W && y < WORLD_H;

/** Biomes a traveller can stand on (everything but open water). */
export function isLand(biome) {
  return biome !== BIOME.WATER;
}

/** Biomes the handcart cannot enter: wheels bog, freeze or sink. */
export function cartBlocked(biome) {
  return biome === BIOME.WATER || biome === BIOME.FOREST || biome === BIOME.MARSH
    || biome === BIOME.SNOW || biome === BIOME.EMBER;
}

const SUITABLE = {
  shrine: [BIOME.FOREST, BIOME.MARSH, BIOME.SNOW, BIOME.MEADOW],
  tower: [BIOME.MEADOW, BIOME.DESERT, BIOME.SNOW, BIOME.SAND],
  stone: [BIOME.MEADOW, BIOME.SAND, BIOME.DESERT],
  caravan: [BIOME.DESERT, BIOME.SAND, BIOME.MEADOW],
};

export function genWorld(seed) {
  const rng = mulberry32(seed);
  const elevNoise = [makeNoise(rng, WORLD_W, WORLD_H, 26), makeNoise(rng, WORLD_W, WORLD_H, 12), makeNoise(rng, WORLD_W, WORLD_H, 5)];
  const moistNoise = [makeNoise(rng, WORLD_W, WORLD_H, 30), makeNoise(rng, WORLD_W, WORLD_H, 13), makeNoise(rng, WORLD_W, WORLD_H, 6)];

  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const elev = new Float32Array(WORLD_W * WORLD_H);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  // The caldera: one fixed hot spot in the north-east that burns its hillside to ember waste.
  const caldera = { x: 96 + Math.floor(rng() * 14), y: 16 + Math.floor(rng() * 12) };

  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      const d = Math.hypot(x - cx, y - cy) / (WORLD_W * 0.5);
      const falloff = Math.max(0, 1 - Math.pow(Math.max(0, d - 0.55) / 0.45, 2));
      const e = fbm(elevNoise[0], elevNoise[1], elevNoise[2], x, y) * 0.75 + falloff * 0.35;
      const m = fbm(moistNoise[0], moistNoise[1], moistNoise[2], x, y);
      elev[idx(x, y)] = e;
      let biome;
      if (e < 0.34) biome = BIOME.WATER;
      else if (e < 0.375) biome = BIOME.SAND;
      else {
        const cold = y / WORLD_H + (e - 0.5) * 0.25;
        const dc = Math.hypot(x - caldera.x, y - caldera.y);
        if (dc < 9 && e > 0.45) biome = BIOME.EMBER;
        else if (cold < 0.22) biome = BIOME.SNOW;
        else if (m > 0.62 && e < 0.52) biome = BIOME.MARSH;
        else if (m < 0.3) biome = BIOME.DESERT;
        else if (m > 0.52) biome = BIOME.FOREST;
        else biome = BIOME.MEADOW;
      }
      tiles[idx(x, y)] = biome;
    }
  }

  // The camp: the meadow nearest the south-centre of the island.
  let camp = null;
  let campScore = Infinity;
  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      if (tiles[idx(x, y)] !== BIOME.MEADOW) continue;
      const score = Math.hypot(x - 64, y - 92);
      if (score < campScore) { campScore = score; camp = { x, y }; }
    }
  }
  if (camp === null) camp = { x: 64, y: 92 };

  // Landmarks: rejection-sample fitting ground, kept apart from each other and from camp.
  const usedNames = new Set();
  const landmarks = [];
  let id = 0;
  for (const plan of LANDMARK_PLAN) {
    let placed = 0;
    let guard = 0;
    while (placed < plan.count && guard < 6000) {
      guard += 1;
      const x = 4 + Math.floor(rng() * (WORLD_W - 8));
      const y = 4 + Math.floor(rng() * (WORLD_H - 8));
      if (!SUITABLE[plan.type].includes(tiles[idx(x, y)])) continue;
      if (Math.hypot(x - camp.x, y - camp.y) < 12) continue;
      if (landmarks.some((l) => Math.hypot(l.x - x, l.y - y) < 13)) continue;
      let name = null;
      for (let tries = 0; tries < 40 && name === null; tries += 1) {
        const a = NAME_A[Math.floor(rng() * NAME_A.length)];
        const b = NAME_B[Math.floor(rng() * NAME_B.length)];
        if (a.toLowerCase() === b) continue; // never "Hollowhollow"
        const candidate = `${a}${b}`;
        if (!usedNames.has(candidate)) { usedNames.add(candidate); name = candidate; }
      }
      if (name === null) continue;
      landmarks.push({ id, type: plan.type, label: plan.label, name: `${name} ${plan.label}`, x, y });
      id += 1;
      placed += 1;
    }
  }

  return { seed, tiles, elev, landmarks, camp, caldera };
}

/** The landmark standing on a tile, or null. */
export function landmarkAt(world, x, y) {
  for (const l of world.landmarks) if (l.x === x && l.y === y) return l;
  return null;
}
