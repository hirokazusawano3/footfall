// FOOTFALL — drawing. One job: turn the state into the picture — fog where no living road
// runs, ground where your feet have proved it, the landmarks, the walker, the HUD, the
// footprint map, and the ledger that totals what your walking has built.

import {
  BIOME, BIOME_COLORS, DAY_STEPS, FOG_COLOR, LAST_DAY, ROAD_TINT, SHRINES_TO_LINK, TILE, WORLD_H, WORLD_W,
} from './config.js';
import { tileHash } from './random.js';
import { idx } from './world.js';

function channels(color) {
  if (color.startsWith('#')) return [0, 1, 2].map((i) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16));
  return color.match(/[\d.]+/g).slice(0, 3).map(Number);
}

function mix(hexA, hexB, t) {
  const a = channels(hexA);
  const b = channels(hexB);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
}

export const SCREEN_TITLE = 'title';

export function drawGame(ctx, state, w, h) {
  const { world } = state;
  const camX = state.player.x * TILE + TILE / 2 - w / 2;
  const camY = state.player.y * TILE + TILE / 2 - h / 2;
  const x0 = Math.max(0, Math.floor(camX / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((camX + w) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((camY + h) / TILE));

  ctx.fillStyle = FOG_COLOR;
  ctx.fillRect(0, 0, w, h);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const i = idx(x, y);
      const px = x * TILE - camX;
      const py = y * TILE - camY;
      const fresh = state.fresh[i];
      if (fresh === 0) {
        const shade = tileHash(x, y, 3) * 0.05;
        ctx.fillStyle = mix(FOG_COLOR, '#3a3450', shade * 4);
        ctx.fillRect(px, py, TILE + 1, TILE + 1);
        if (state.provedEver[i]) {
          // A ghost of the road that died here: two faint wheel-ruts in the fog.
          ctx.fillStyle = 'rgba(232,217,168,0.13)';
          ctx.fillRect(px + TILE * 0.3, py + TILE * 0.44, TILE * 0.4, 2);
          ctx.fillRect(px + TILE * 0.3, py + TILE * 0.58, TILE * 0.4, 2);
        }
        continue;
      }
      const biome = world.tiles[i];
      const lift = (world.elev[i] - 0.45) * 0.16;
      let color = mix(BIOME_COLORS[biome], ROAD_TINT, (fresh / 100) * 0.38);
      if (lift > 0) color = mix(color, '#ffffff', lift);
      else color = mix(color, '#101018', -lift);
      ctx.fillStyle = color;
      ctx.fillRect(px, py, TILE + 1, TILE + 1);
      if (biome === BIOME.FOREST) {
        ctx.fillStyle = 'rgba(20,46,20,0.5)';
        ctx.beginPath();
        ctx.arc(px + TILE * (0.3 + tileHash(x, y, 5) * 0.4), py + TILE * 0.4, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (fresh > 55) {
        ctx.fillStyle = 'rgba(84,62,32,0.35)';
        ctx.fillRect(px + TILE * 0.46, py + 3, 3, TILE - 6);
      }
    }
  }

  // The camp: a tent and a fire, the one place the network is rooted.
  drawCamp(ctx, world.camp.x * TILE - camX, world.camp.y * TILE - camY);
  for (const l of world.landmarks) {
    if (!state.provedEver[idx(l.x, l.y)]) continue;
    drawLandmark(ctx, state, l, l.x * TILE - camX, l.y * TILE - camY);
  }
  drawPlayer(ctx, state, state.player.x * TILE - camX, state.player.y * TILE - camY);
  drawMinimap(ctx, state, w);
  drawHud(ctx, state, w, h);
  if (state.banner && state.messageT > 3.4) drawBanner(ctx, state.banner, w, h);
  if (state.ledgerOpen) drawLedger(ctx, state, w, h);
  if (state.phase === 'title') drawTitle(ctx, state, w, h);
  if (state.phase === 'won') drawEnd(ctx, state, w, h, true);
  if (state.phase === 'lost') drawEnd(ctx, state, w, h, false);
}

function drawCamp(ctx, px, py) {
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(px + 6, py + TILE - 7);
  ctx.lineTo(px + TILE / 2, py + 7);
  ctx.lineTo(px + TILE - 6, py + TILE - 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.arc(px + TILE - 8, py + TILE - 9, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLandmark(ctx, state, l, px, py) {
  const linked = state.linked.has(l.id);
  const found = state.found.has(l.id);
  ctx.save();
  if (l.type === 'shrine') {
    if (linked) {
      ctx.fillStyle = 'rgba(255,196,64,0.3)';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, TILE * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = linked ? '#ffc440' : '#c9c2ae';
    ctx.fillRect(px + 8, py + 12, 4, 16);
    ctx.fillRect(px + TILE - 12, py + 12, 4, 16);
    ctx.fillRect(px + 5, py + 8, TILE - 10, 5);
    ctx.beginPath();
    ctx.arc(px + TILE / 2, py + 16, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = linked ? '#ffdf7e' : '#8f887a';
    ctx.fill();
  } else if (l.type === 'tower') {
    ctx.fillStyle = '#9a938a';
    ctx.beginPath();
    ctx.moveTo(px + 11, py + TILE - 6);
    ctx.lineTo(px + TILE / 2, py + 5);
    ctx.lineTo(px + TILE - 11, py + TILE - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d574f';
    ctx.fillRect(px + TILE / 2 - 2, py + 12, 4, 5);
  } else if (l.type === 'stone') {
    ctx.fillStyle = '#8d8d94';
    ctx.fillRect(px + TILE / 2 - 5, py + 9, 10, TILE - 15);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(px + TILE / 2 - 5, py + 9, 3, TILE - 15);
  } else {
    ctx.fillStyle = '#b5793a';
    ctx.beginPath();
    ctx.moveTo(px + 5, py + TILE - 8);
    ctx.lineTo(px + TILE / 2, py + 10);
    ctx.lineTo(px + TILE - 5, py + TILE - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7c4f22';
    ctx.fillRect(px + TILE / 2 - 1.5, py + TILE - 16, 3, 8);
  }
  ctx.restore();
  if (found) {
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,14,24,0.72)';
    const label = l.name;
    ctx.fillText(label, px + TILE / 2 + 1, py - 3);
    ctx.fillStyle = linked ? '#ffe9a8' : '#e8e2cf';
    ctx.fillText(label, px + TILE / 2, py - 4);
  }
}

function drawPlayer(ctx, state, px, py) {
  const cxp = px + TILE / 2;
  const cyp = py + TILE / 2;
  if (state.mode === 'cart') {
    ctx.fillStyle = '#7c4f22';
    ctx.fillRect(px + 2, py + TILE - 13, TILE - 4, 9);
    ctx.fillStyle = '#3d2c17';
    ctx.beginPath();
    ctx.arc(px + 9, py + TILE - 3, 3.4, 0, Math.PI * 2);
    ctx.arc(px + TILE - 9, py + TILE - 3, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2c3440';
  ctx.beginPath();
  ctx.arc(cxp, cyp + 3, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d9a8';
  ctx.beginPath();
  ctx.arc(cxp, cyp - 5, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c33d21';
  const dir = { east: [9, 0], west: [-9, 0], south: [0, 9], north: [0, -9] }[state.player.dir];
  ctx.fillRect(cxp + dir[0] - 2, cyp + dir[1] - 2, 4, 4);
}

function drawMinimap(ctx, state, w) {
  const S = 168;
  const mx = w - S - 14;
  const my = 14;
  const cell = S / WORLD_W;
  ctx.fillStyle = 'rgba(20,17,30,0.88)';
  ctx.fillRect(mx - 4, my - 4, S + 8, S + 22);
  for (let y = 0; y < WORLD_H; y += 1) {
    for (let x = 0; x < WORLD_W; x += 1) {
      const i = idx(x, y);
      if (!state.provedEver[i]) continue;
      const f = state.fresh[i] / 100;
      ctx.fillStyle = mix(BIOME_COLORS[state.world.tiles[i]], FOG_COLOR, 0.35 + (1 - f) * 0.55);
      ctx.fillRect(mx + x * cell, my + y * cell, cell + 0.6, cell + 0.6);
    }
  }
  for (const l of state.world.landmarks) {
    if (l.type !== 'shrine' || !state.linked.has(l.id)) continue;
    ctx.fillStyle = '#ffc440';
    ctx.fillRect(mx + l.x * cell - 1.5, my + l.y * cell - 1.5, 4, 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mx + state.world.camp.x * cell - 1.5, my + state.world.camp.y * cell - 1.5, 4, 4);
  ctx.fillStyle = '#ff5a3c';
  ctx.fillRect(mx + state.player.x * cell - 1.5, my + state.player.y * cell - 1.5, 4, 4);
  ctx.font = '10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfc7a8';
  ctx.fillText('THE MAP IS YOUR FOOTPRINTS', mx + S / 2, my + S + 14);
}

function drawHud(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(20,17,30,0.88)';
  ctx.fillRect(12, 12, 252, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8d9a8';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('FOOTFALL', 24, 36);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#f2ecd9';
  ctx.fillText(`Day ${Math.min(state.day, LAST_DAY)} of ${LAST_DAY} — the Long Night comes`, 24, 57);
  ctx.fillText(`Sunshrines linked: ${state.linked.size} / ${SHRINES_TO_LINK}`, 24, 75);
  ctx.fillStyle = '#57492a';
  ctx.fillRect(24, 82, 150, 6);
  ctx.fillStyle = '#ffc440';
  ctx.fillRect(24, 82, 150 * Math.max(0, state.stepsLeft / DAY_STEPS), 6);
  ctx.fillStyle = '#cfc7a8';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.mode === 'cart' ? 'by handcart (C: walk)' : 'on foot (C: handcart)', 252, 36);
  ctx.textAlign = 'left';
  if (state.message) {
    ctx.fillStyle = 'rgba(20,17,30,0.85)';
    ctx.fillRect(0, h - 40, w, 40);
    ctx.fillStyle = '#f2ecd9';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, w / 2, h - 15);
  }
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(242,236,217,0.75)';
  ctx.fillText('Arrows/WASD walk · E sleep · L ledger', w - 14, h - 48);
}

function drawBanner(ctx, text, w, h) {
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,14,24,0.8)';
  ctx.fillText(text, w / 2 + 2, h * 0.3 + 2);
  ctx.fillStyle = '#ffc440';
  ctx.fillText(text, w / 2, h * 0.3);
}

function ledgerRows(state) {
  let alive = 0;
  let full = 0;
  for (let i = 0; i < state.fresh.length; i += 1) {
    if (state.fresh[i] > 0) alive += 1;
    if (state.fresh[i] > 55) full += 1;
  }
  const byType = {};
  for (const l of state.world.landmarks) {
    byType[l.type] = byType[l.type] || { found: 0, total: 0 };
    byType[l.type].total += 1;
    if (state.found.has(l.id)) byType[l.type].found += 1;
  }
  return { alive, full, byType };
}

export function drawLedger(ctx, state, w, h) {
  const { alive, full, byType } = ledgerRows(state);
  const pw = 620;
  const ph = 430;
  const px = (w - pw) / 2;
  const py = (h - ph) / 2;
  ctx.fillStyle = 'rgba(14,12,22,0.94)';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = '#e8d9a8';
  ctx.strokeRect(px + 6, py + 6, pw - 12, ph - 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8d9a8';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('THE LEDGER', px + pw / 2, py + 46);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#cfc7a8';
  ctx.fillText('every road below was walked, faded, and re-walked by one pair of feet', px + pw / 2, py + 68);
  ctx.textAlign = 'left';
  ctx.font = '16px Georgia, serif';
  const rows = [
    ['Tiles your feet have proved', `${state.stats.provedTotal.toLocaleString('en-US')} of 16,384`],
    ['Tiles alive on the network now', `${alive.toLocaleString('en-US')}`],
    ['Tiles at full strength (walked within a day)', `${full.toLocaleString('en-US')}`],
    ['Steps walked', `${state.stats.stepsWalked.toLocaleString('en-US')}`],
    ['Dawns survived', `${state.stats.dawns} of ${LAST_DAY}`],
    ['Sunshrines linked', `${state.linked.size} of ${SHRINES_TO_LINK}`],
    ['Watchtowers found', `${byType.tower.found} of ${byType.tower.total}`],
    ['Standing stones found', `${byType.stone.found} of ${byType.stone.total}`],
    ['Caravanserais found', `${byType.caravan.found} of ${byType.caravan.total}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = py + 108 + i * 27;
    ctx.fillStyle = '#f2ecd9';
    ctx.fillText(k, px + 44, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffc440';
    ctx.fillText(v, px + pw - 44, y);
    ctx.textAlign = 'left';
  });
  const names = state.world.landmarks.filter((l) => state.linked.has(l.id)).map((l) => l.name);
  ctx.font = 'italic 11.5px Georgia, serif';
  ctx.fillStyle = '#cfc7a8';
  if (!names.length) {
    ctx.fillText('No sunshrine linked yet — walk a road to one, and keep it walked.', px + 44, py + ph - 26);
  } else {
    const mid = Math.ceil(names.length / 2);
    ctx.fillText(`Linked: ${names.slice(0, mid).join(' · ')}`, px + 44, py + ph - 42);
    if (names.length > mid) ctx.fillText(names.slice(mid).join(' · '), px + 44, py + ph - 24);
  }
}

function drawTitle(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(14,12,22,0.82)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8d9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('FOOTFALL', w / 2, h * 0.3);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#f2ecd9';
  ctx.fillText('The world exists only where you keep walking.', w / 2, h * 0.3 + 42);
  ctx.font = '15.5px Georgia, serif';
  ctx.fillStyle = '#cfc7a8';
  const lines = [
    'Every road you lay crumbles in three dawns unless your feet prove it again.',
    'Push into the fog and your network starves; patrol it, and the frontier waits.',
    `Link all ${SHRINES_TO_LINK} sunshrines to the camp before the dawn of day ${LAST_DAY + 1} —`,
    'on 16,384 tiles, in 6 biomes, past 24 landmarks, with one pair of feet.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.3 + 84 + i * 24));
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#ffc440';
  ctx.fillText('Press ENTER to walk', w / 2, h * 0.3 + 206);
  ctx.font = '12.5px Georgia, serif';
  ctx.fillStyle = '#cfc7a8';
  ctx.fillText('Arrows / WASD walk · C handcart · E sleep (a dawn takes its tax) · L the ledger', w / 2, h * 0.3 + 234);
}

function drawEnd(ctx, state, w, h, wonGame) {
  ctx.fillStyle = 'rgba(14,12,22,0.86)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = wonGame ? '#ffc440' : '#8f887a';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(wonGame ? 'THE NETWORK HOLDS' : 'THE LONG NIGHT', w / 2, h * 0.36);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#f2ecd9';
  const lines = wonGame
    ? [`All ${SHRINES_TO_LINK} sunshrines linked on day ${state.daysUsed} of ${LAST_DAY}.`,
      `${state.stats.provedTotal.toLocaleString('en-US')} tiles proved · ${state.stats.stepsWalked.toLocaleString('en-US')} steps walked · every road on the ledger was walked by one pair of feet.`]
    : [`The fog took the roads. ${state.linked.size} of ${SHRINES_TO_LINK} sunshrines were linked when the dark came.`,
      `${state.stats.provedTotal.toLocaleString('en-US')} tiles proved · ${state.stats.stepsWalked.toLocaleString('en-US')} steps walked. The map was your footprints; now it is the fog's.`];
  lines.forEach((line, i) => ctx.fillText(line, w / 2, h * 0.36 + 44 + i * 26));
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffc440';
  ctx.fillText('Press ENTER to walk it again', w / 2, h * 0.36 + 116);
}
