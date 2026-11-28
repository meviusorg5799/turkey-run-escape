// Hazards and pickups: falling carving knives, the oven's heat, fences and
// crates to jump, hay to hide in, corn to eat. Everything here is plain data
// built from the stage layout in config.js; world.js moves and tests it.
import { CORN, FIELD, KNIFE, OVEN, STAGES } from './config.js';

export const OBSTACLE_FENCE = 'fence';
export const OBSTACLE_CRATE = 'crate';

const FENCE = { width: 70, height: 54 };
const CRATE = { width: 58, height: 58 };
const HAY = { width: 110, height: 64 };

/** Build one stage's fixed scenery: obstacles, hay piles, ovens, corn, exit. */
export function buildStage(index) {
  const layout = STAGES[index];
  const obstacles = [];
  for (const x of layout.fences) {
    obstacles.push({ kind: OBSTACLE_FENCE, x, y: FIELD.groundY - FENCE.height, width: FENCE.width, height: FENCE.height });
  }
  for (const x of layout.crates) {
    obstacles.push({ kind: OBSTACLE_CRATE, x, y: FIELD.groundY - CRATE.height, width: CRATE.width, height: CRATE.height });
  }
  const hay = layout.hay.map((x) => ({ x, y: FIELD.groundY - HAY.height, width: HAY.width, height: HAY.height }));
  const ovens = layout.ovens.map((x) => ({
    x,
    y: FIELD.groundY - OVEN.height,
    width: OVEN.width,
    height: OVEN.height,
    heatX: x + 18,
    heatWidth: OVEN.width - 36,
  }));
  const corn = layout.corn.map((x) => ({
    x,
    y: FIELD.groundY - CORN.size - 46,
    width: CORN.size,
    height: CORN.size,
    taken: false,
    bob: (x % 7) * 0.4,
  }));
  return { index, name: layout.name, short: layout.short, obstacles, hay, ovens, corn, exitX: layout.exitX };
}

/** A pool of falling carving knives, allocated once. */
export function createKnives(count) {
  const knives = [];
  for (let i = 0; i < count; i += 1) {
    knives.push({ active: false, x: 0, y: 0, width: KNIFE.width, height: KNIFE.height, spin: 0 });
  }
  return knives;
}

export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** Is the turkey's centre inside a hay pile (hidden when crouching there)? */
export function insideHay(stage, player) {
  const cx = player.x + player.width / 2;
  for (const pile of stage.hay) {
    if (cx > pile.x + 8 && cx < pile.x + pile.width - 8) return true;
  }
  return false;
}

/** The oven whose heat the turkey is standing in, or null. Airborne = safe. */
export function ovenUnder(stage, player) {
  if (player.y + player.height < FIELD.groundY - 6) return null;
  const cx = player.x + player.width / 2;
  for (const oven of stage.ovens) {
    if (cx > oven.heatX && cx < oven.heatX + oven.heatWidth) return oven;
  }
  return null;
}
