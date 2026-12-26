// FOOTFALL — world and rule constants. One job: every number the other files share.

// Tiles are square; the world is WORLD_W x WORLD_H of them.
export const TILE = 36;
export const WORLD_W = 128;
export const WORLD_H = 128;

// Biomes, by index, as stored in the world tile array.
export const BIOME = {
  WATER: 0,
  SAND: 1,
  MEADOW: 2,
  FOREST: 3,
  MARSH: 4,
  DESERT: 5,
  SNOW: 6,
  EMBER: 7,
};

export const BIOME_NAMES = ['Open water', 'Shore sand', 'Meadow', 'Forest', 'Marsh', 'Desert', 'Snowfield', 'Ember waste'];

// Base ground colours per biome, and the fog colour a tile falls back to when its proof fades.
export const BIOME_COLORS = {
  [BIOME.WATER]: '#2e5f7a',
  [BIOME.SAND]: '#d9c27a',
  [BIOME.MEADOW]: '#79a84f',
  [BIOME.FOREST]: '#3d6b35',
  [BIOME.MARSH]: '#5d7a52',
  [BIOME.DESERT]: '#e0aa5e',
  [BIOME.SNOW]: '#e8edf2',
  [BIOME.EMBER]: '#6e3b32',
};
export const FOG_COLOR = '#262233';
export const ROAD_TINT = '#e8d9a8';

// The core rule numbers. A road proved today is at PROVE_FRESH; every dawn it loses
// DECAY_PER_DAWN, so an unwalked road is fog again after three dawns.
export const PROVE_FRESH = 100;
export const DECAY_PER_DAWN = 34;
export const DAY_STEPS = 460;
export const LAST_DAY = 40;
export const SHRINES_TO_LINK = 8;

// Landmark plan: 8 sunshrines to link, plus towers, stones and caravanserais to find — 24 in all.
export const LANDMARK_PLAN = [
  { type: 'shrine', count: 8, label: 'Sunshrine' },
  { type: 'tower', count: 6, label: 'Watchtower' },
  { type: 'stone', count: 5, label: 'Standing Stone' },
  { type: 'caravan', count: 5, label: 'Caravanserai' },
];

// Name parts for landmarks: 12 x 12 = 144 possible names, of which a world uses 24.
export const NAME_A = ['Ember', 'Hollow', 'Amber', 'Silent', 'Thorn', 'Golden', 'Broken', 'Velvet', 'Iron', 'Pale', 'Cinder', 'Low'];
export const NAME_B = ['fall', 'mere', 'watch', 'gate', 'spire', 'field', 'marsh', 'crest', 'reach', 'choir', 'hollow', 'fen'];
