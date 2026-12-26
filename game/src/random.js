// FOOTFALL — deterministic randomness. One job: the seeded RNG and the value noise the
// world is carved from, so a seed always grows the same world.

/** mulberry32: a small fast seeded PRNG. Returns a function giving floats in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable per-tile hash shade in [0, 1), used to vary fog and ground without state. */
export function tileHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Value noise over a coarse random grid, bilinearly interpolated. `cell` is the grid
 * spacing in tiles; the result is smooth hills of that wavelength, in [0, 1).
 */
export function makeNoise(rng, width, height, cell) {
  const gw = Math.ceil(width / cell) + 2;
  const gh = Math.ceil(height / cell) + 2;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i += 1) grid[i] = rng();
  return function noise(x, y) {
    const gx = x / cell;
    const gy = y / cell;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const i00 = grid[y0 * gw + x0];
    const i10 = grid[y0 * gw + x0 + 1];
    const i01 = grid[(y0 + 1) * gw + x0];
    const i11 = grid[(y0 + 1) * gw + x0 + 1];
    return (i00 * (1 - sx) + i10 * sx) * (1 - sy) + (i01 * (1 - sx) + i11 * sx) * sy;
  };
}

/** Fractal sum of a few noise octaves, roughly in [0, 1). */
export function fbm(noiseA, noiseB, noiseC, x, y) {
  return noiseA(x, y) * 0.55 + noiseB(x, y) * 0.3 + noiseC(x, y) * 0.15;
}
