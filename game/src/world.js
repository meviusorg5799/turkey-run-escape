// The game's rules and state, with no drawing and no browser in it: the
// turkey, the farmer, the knives, the score, the lives, the stages. step()
// advances one fixed step and returns what happened as bit flags, so the
// caller can react (sound, screens) without the world knowing about them.
import { CORN, FARMER, FIELD, KNIFE, LIVES, MAX_LIVES, OVEN, PLAYER, SCORE, STAGE_WIDTH, STAGES } from './config.js';
import { createFarmer } from './farmer.js';
import { buildStage, createKnives, insideHay, ovenUnder, overlaps } from './hazards.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_JUMP = 4;
export const EVENT_GOBBLE = 8;
export const EVENT_SPOTTED = 16;
export const EVENT_STAGE = 32;
export const EVENT_CAUGHT = 64;
export const EVENT_ESCAPED = 128;
export const EVENT_STEP = 256;

const KNIFE_POOL = 14;

export function createWorld(random) {
  const player = {
    x: 140,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    facing: 1,
    grounded: true,
    hidden: false,
    crouching: false,
    invulnerable: 0,
    gobbleTimer: 0,
    heatTimer: 0,
    runPhase: 0,
  };
  const farmerApi = createFarmer();
  const knives = createKnives(KNIFE_POOL);
  const state = {
    player,
    farmer: farmerApi.farmer,
    knives,
    stage: buildStage(0),
    stageIndex: 0,
    score: 0,
    lives: LIVES,
    cornEaten: 0,
    distance: 0, // metres run, across all stages
    maxX: 140,
    elapsed: 0,
    knifeTimer: 1,
    cameraX: 0,
    banner: '',
    bannerTimer: 0,
    over: false,
    escaped: false,
  };

  function loadStage(index) {
    state.stageIndex = index;
    state.stage = buildStage(index);
    player.x = 140;
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0;
    player.invulnerable = 1;
    player.heatTimer = 0;
    state.maxX = 140;
    state.knifeTimer = 1.2;
    state.cameraX = 0;
    for (const knife of knives) knife.active = false;
    farmerApi.reset(index);
    state.banner = state.stage.name;
    state.bannerTimer = 2.2;
  }

  function reset() {
    state.score = 0;
    state.lives = LIVES;
    state.cornEaten = 0;
    state.distance = 0;
    state.elapsed = 0;
    state.over = false;
    state.escaped = false;
    player.gobbleTimer = 0;
    player.hidden = false;
    loadStage(0);
  }

  function hurt(events) {
    if (player.invulnerable > 0 || state.over) return events;
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    player.heatTimer = 0;
    events |= EVENT_HIT;
    // A fair knockback: the turkey bursts forward, the farmer stumbles back.
    player.x = Math.min(STAGE_WIDTH - player.width - 40, player.x + 90);
    farmerApi.farmer.x = Math.max(-200, farmerApi.farmer.x - 70);
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  function spawnKnife() {
    for (const knife of knives) {
      if (knife.active) continue;
      knife.active = true;
      // Knives fall near the turkey's path, never exactly on it: dodgeable.
      const lead = (random() - 0.5) * 420;
      knife.x = Math.max(20, Math.min(STAGE_WIDTH - knife.width - 20, player.x + 260 + lead));
      knife.y = -knife.height - random() * 80;
      knife.spin = (random() - 0.5) * 2;
      return;
    }
  }

  /**
   * One fixed step. `controls` is { direction, jump, gobble, hide }.
   * With `harmless` set (the title screen's backdrop) the turkey runs on the
   * spot and nothing can hurt it.
   */
  function step(dt, controls, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.gobbleTimer > 0) player.gobbleTimer = Math.max(0, player.gobbleTimer - dt);

    const direction = harmless ? 1 : controls.direction;
    player.crouching = !harmless && controls.hide && player.grounded;
    player.hidden = player.crouching && insideHay(state.stage, player);

    // --- the turkey -------------------------------------------------------
    const speed = player.crouching ? PLAYER.runSpeed * 0.35 : PLAYER.runSpeed;
    if (direction !== 0) {
      player.facing = direction;
      player.x += direction * speed * dt;
      player.runPhase += dt * (player.grounded ? 11 : 4);
      if (player.grounded && !harmless && Math.floor(player.runPhase * 2) !== Math.floor((player.runPhase - dt * 11) * 2)) {
        events |= EVENT_STEP;
      }
    }
    player.x = Math.max(8, Math.min(STAGE_WIDTH - player.width - 8, player.x));

    if (!harmless && controls.jump && player.grounded) {
      player.vy = -PLAYER.jumpVelocity;
      player.grounded = false;
      events |= EVENT_JUMP;
    }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;

    // Land on the ground or on top of a crate/fence.
    let floorY = FIELD.groundY;
    for (const obstacle of state.stage.obstacles) {
      const feet = player.y + player.height;
      if (player.x + player.width > obstacle.x + 4 && player.x < obstacle.x + obstacle.width - 4 && feet >= obstacle.y && feet <= obstacle.y + 26 && player.vy >= 0) {
        floorY = obstacle.y;
      }
    }
    if (player.y + player.height >= floorY) {
      player.y = floorY - player.height;
      player.vy = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }
    // Bump into the side of an obstacle: stop, do not pass through.
    if (player.grounded || player.vy > 0) {
      for (const obstacle of state.stage.obstacles) {
        if (!overlaps(player, obstacle)) continue;
        if (player.y + player.height <= obstacle.y + 10) continue; // standing on top
        if (direction > 0) player.x = obstacle.x - player.width;
        else if (direction < 0) player.x = obstacle.x + obstacle.width;
      }
    }

    if (!harmless && controls.gobble && player.gobbleTimer <= 0) {
      player.gobbleTimer = PLAYER.gobbleCooldown;
      farmerApi.distract(PLAYER.gobbleDistract);
      events |= EVENT_GOBBLE;
    }

    // Distance and score: only forward progress counts, once.
    if (player.x > state.maxX) {
      const metres = (player.x - state.maxX) / 40;
      state.distance += metres;
      state.score += Math.floor(metres * SCORE.perMeter);
      state.maxX = player.x;
    }

    // --- the farmer -------------------------------------------------------
    if (!harmless) {
      const spotted = farmerApi.step(dt, player, player.hidden);
      if (spotted) events |= EVENT_SPOTTED;
      if (!player.hidden && farmerApi.distanceTo(player) < FARMER.catchDistance) {
        events = hurt(events);
        if (state.over) return events;
      }
    } else {
      farmerApi.farmer.x = player.x - 330;
      farmerApi.farmer.facing = 1;
      farmerApi.farmer.stepPhase += dt * 9;
    }

    // --- knives -----------------------------------------------------------
    const knifeInterval = KNIFE.interval[state.stageIndex];
    if (knifeInterval > 0) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        spawnKnife();
        state.knifeTimer += knifeInterval * (0.75 + random() * 0.5);
      }
    }
    for (const knife of knives) {
      if (!knife.active) continue;
      knife.y += KNIFE.fallSpeed * dt;
      knife.spin += dt * 3;
      if (knife.y > FIELD.groundY - 10) {
        knife.active = false;
        if (!harmless) state.score += KNIFE.points;
        continue;
      }
      if (!harmless && overlaps(knife, player)) {
        knife.active = false;
        events = hurt(events);
        if (state.over) return events;
      }
    }

    // --- oven heat --------------------------------------------------------
    if (!harmless) {
      if (ovenUnder(state.stage, player)) {
        player.heatTimer += dt;
        if (player.heatTimer >= OVEN.heatTime) events = hurt(events);
        if (state.over) return events;
      } else {
        player.heatTimer = Math.max(0, player.heatTimer - dt * 2);
      }
    }

    // --- corn -------------------------------------------------------------
    for (const cob of state.stage.corn) {
      if (cob.taken) continue;
      if (overlaps(cob, player)) {
        cob.taken = true;
        state.cornEaten += 1;
        state.score += CORN.points;
        if (state.cornEaten % CORN.perLife === 0 && state.lives < MAX_LIVES) state.lives += 1;
        events |= EVENT_CORN;
      }
    }

    // --- the exit ---------------------------------------------------------
    if (!harmless && player.x + player.width >= state.stage.exitX) {
      if (state.stageIndex >= STAGES.length - 1) {
        state.score += SCORE.escapeBonus;
        state.over = true;
        state.escaped = true;
        events |= EVENT_ESCAPED;
        return events;
      }
      state.score += SCORE.stageBonus;
      loadStage(state.stageIndex + 1);
      events |= EVENT_STAGE;
    }

    // Camera follows the turkey, clamped to the stage.
    const target = player.x - FIELD.width * 0.38;
    state.cameraX = Math.max(0, Math.min(STAGE_WIDTH - FIELD.width, target));
    return events;
  }

  /** Danger 0..1 for the HUD meter: 1 when the farmer's hands are on the turkey. */
  function danger() {
    const d = farmerApi.distanceTo(player);
    return Math.max(0, Math.min(1, 1 - d / 560));
  }

  reset();
  return { state, reset, loadStage, step, danger };
}
