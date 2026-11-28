// The farmer: the turkey's pursuer. He has three moods — chase (he can see the
// turkey and runs at it), search (the turkey hid, so he patrols around the last
// place he saw it, looking left and right) and distracted (a gobble confused
// him; he stands still shaking his head). He never teleports and never leaves
// the stage: hiding well and gobbling at the right moment are how you shake him.
import { FARMER, FIELD, STAGE_WIDTH } from './config.js';

export const MOOD_CHASE = 'chase';
export const MOOD_SEARCH = 'search';
export const MOOD_DISTRACTED = 'distracted';

export function createFarmer() {
  const farmer = {
    x: -160,
    y: FIELD.groundY - FARMER.height,
    width: FARMER.width,
    height: FARMER.height,
    vx: 0,
    facing: 1,
    mood: MOOD_CHASE,
    lastSeenX: 0,
    searchTimer: 0,
    distractedTimer: 0,
    stepPhase: 0,
  };

  function reset(stageIndex) {
    farmer.x = -160;
    farmer.y = FIELD.groundY - FARMER.height;
    farmer.vx = 0;
    farmer.facing = 1;
    farmer.mood = MOOD_CHASE;
    farmer.lastSeenX = 120;
    farmer.searchTimer = 0;
    farmer.distractedTimer = 0;
    farmer.stepPhase = 0;
    farmer.speed = FARMER.chaseSpeed[stageIndex] || FARMER.chaseSpeed[0];
  }

  /** Distance from the farmer's hands to the turkey's centre, in pixels. */
  function distanceTo(player) {
    const fx = farmer.x + farmer.width / 2;
    const px = player.x + player.width / 2;
    return Math.abs(px - fx);
  }

  /**
   * Advance the farmer one step. `playerHidden` is true while the turkey is
   * crouched inside hay (or a flour sack). Returns true on the step he spots
   * the turkey again after searching, so the caller can sound the alarm.
   */
  function step(dt, player, playerHidden) {
    let spotted = false;
    farmer.stepPhase += dt * (farmer.mood === MOOD_CHASE ? 9 : 5);

    if (farmer.distractedTimer > 0) {
      farmer.distractedTimer = Math.max(0, farmer.distractedTimer - dt);
      farmer.mood = MOOD_DISTRACTED;
      farmer.vx = 0;
      return false;
    }
    // The gobble wore off: if the turkey is hidden he searches, else he chases.
    if (farmer.mood === MOOD_DISTRACTED) {
      farmer.mood = playerHidden ? MOOD_SEARCH : MOOD_CHASE;
      farmer.searchTimer = 0;
    }

    const px = player.x + player.width / 2;
    const fx = farmer.x + farmer.width / 2;
    const canSee = !playerHidden && Math.abs(px - fx) < FARMER.spotRange;

    if (canSee) {
      if (farmer.mood === MOOD_SEARCH) spotted = true;
      farmer.mood = MOOD_CHASE;
      farmer.lastSeenX = px;
      farmer.searchTimer = 0;
    } else if (farmer.mood === MOOD_CHASE && playerHidden) {
      farmer.mood = MOOD_SEARCH;
      farmer.searchTimer = 0;
    }

    if (farmer.mood === MOOD_CHASE) {
      const dir = px >= fx ? 1 : -1;
      farmer.vx = dir * farmer.speed;
      farmer.facing = dir;
    } else {
      // Search: walk to the last place he saw the turkey, then pace around it.
      farmer.searchTimer += dt;
      const target = farmer.lastSeenX + Math.sin(farmer.searchTimer * 0.9) * 140;
      const dir = target >= fx ? 1 : -1;
      farmer.vx = Math.abs(target - fx) < 12 ? 0 : dir * FARMER.searchSpeed;
      if (farmer.vx !== 0) farmer.facing = dir;
      else farmer.facing = Math.sin(farmer.searchTimer * 1.7) >= 0 ? 1 : -1;
    }

    farmer.x += farmer.vx * dt;
    if (farmer.x < -200) farmer.x = -200;
    if (farmer.x > STAGE_WIDTH - farmer.width) farmer.x = STAGE_WIDTH - farmer.width;
    return spotted;
  }

  /** A gobble within earshot: he stops, confused, for a moment. */
  function distract(seconds) {
    farmer.distractedTimer = Math.max(farmer.distractedTimer, seconds);
    farmer.mood = MOOD_DISTRACTED;
  }

  reset(0);
  return { farmer, reset, step, distanceTo, distract };
}
