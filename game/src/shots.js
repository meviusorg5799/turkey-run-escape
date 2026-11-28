// The screenshot scenes behind ?shot=title|cover|farmyard|end. Each one sets
// the real world to a staged moment — the turkey mid-escape with the farmer
// on its tail, the oven ahead and a carving knife falling — then steps the
// real rules a few frames so legs, flames and the HUD are alive. The same
// seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const RUN = { direction: 1, jump: false, gobble: false, hide: false };
const HIDE = { direction: 0, jump: false, gobble: false, hide: true };

function stepFrames(world, controls, frames) {
  for (let i = 0; i < frames; i += 1) world.step(STEP, controls, false);
}

/** Stage 3, mid-run: farmer chasing, oven ahead, knife falling, corn to grab. */
function stageCover(world) {
  world.loadStage(2);
  const s = world.state;
  s.player.x = 1150;
  s.player.invulnerable = 0;
  s.maxX = 1150;
  s.farmer.x = 1000;
  s.score = 2450;
  s.distance = 87;
  s.cornEaten = 4;
  s.lives = 3;
  s.bannerTimer = 0;
  const knife = s.knives[0];
  knife.active = true;
  knife.x = 1470;
  knife.y = 210;
  knife.spin = 0.6;
  const knife2 = s.knives[1];
  knife2.active = true;
  knife2.x = 800;
  knife2.y = 90;
  knife2.spin = 2.1;
  stepFrames(world, RUN, 8);
  // Keep the staged knife in the air for the frame, just past the oven.
  knife.y = 250;
  knife.x = s.player.x + 280;
  s.cameraX = Math.max(0, Math.min(3200 - FIELD.width, s.player.x - FIELD.width * 0.38));
  return { screen: SCREEN_PLAY, best: 2450 };
}

/** Stage 1: the turkey hidden in hay while the farmer searches nearby. */
function stageFarmyard(world) {
  world.loadStage(0);
  const s = world.state;
  s.player.x = 1490; // inside the hay pile at 1450
  s.player.invulnerable = 0;
  s.maxX = 1490;
  s.farmer.x = 1280;
  s.score = 620;
  s.distance = 34;
  s.cornEaten = 2;
  s.lives = 3;
  s.bannerTimer = 0;
  stepFrames(world, HIDE, 24);
  s.cameraX = Math.max(0, Math.min(3200 - FIELD.width, s.player.x - FIELD.width * 0.38));
  return { screen: SCREEN_PLAY, best: 620 };
}

/** The escape ending: through the kitchen door, score banked. */
function stageEnd(world) {
  world.loadStage(2);
  const s = world.state;
  s.player.x = 2960;
  s.player.invulnerable = 0;
  s.maxX = 2960;
  s.farmer.x = 2620;
  s.score = 5120;
  s.distance = 238;
  s.cornEaten = 11;
  s.lives = 2;
  s.bannerTimer = 0;
  stepFrames(world, RUN, 10);
  s.over = true;
  s.escaped = true;
  s.cameraX = 3200 - FIELD.width;
  return { screen: SCREEN_OVER, best: 5120 };
}

/**
 * Set `world` to the named scene (title, cover, farmyard or end; any other
 * name is the title) and return the screen to draw and the best score.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'cover' || name === 'play') return stageCover(world);
  if (name === 'farmyard') return stageFarmyard(world);
  if (name === 'end') return stageEnd(world);
  for (let i = 0; i < 150; i += 1) world.step(STEP, RUN, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
