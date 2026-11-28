// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title, play, paused, over (caught
// or escaped), each with restart. Sounds fire from the world's event flags.
//
// ?seed=N fixes the knife pattern. ?shot=title|cover|farmyard|end stages that
// scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_ESCAPED, EVENT_GOBBLE, EVENT_HIT, EVENT_JUMP, EVENT_SPOTTED, EVENT_STAGE, EVENT_STEP } from './world.js';
import { ACTION_CONFIRM, ACTION_GOBBLE, ACTION_JUMP, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, world.danger());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  window.addEventListener('keydown', () => audio.unlock());
  canvas.addEventListener('pointerdown', () => audio.unlock());

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Running! The farmer is behind you. Reach the exit!');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (world.state.escaped) {
      audio.win();
      announce(`You escaped! Score ${world.state.score}. Best ${best}.`);
    } else {
      audio.lose();
      announce(`Caught! Score ${world.state.score}. Best ${best}.`);
    }
  }

  function playSounds(events) {
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_GOBBLE) audio.gobble();
    if (events & EVENT_CORN) audio.corn();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_SPOTTED) audio.alarm();
    if (events & EVENT_STAGE) audio.stageClear();
    if (events & EVENT_STEP) audio.step();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if ((actions & ACTION_CONFIRM) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if ((actions & ACTION_PAUSE) && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if ((actions & (ACTION_PAUSE | ACTION_CONFIRM)) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Running!');
    }

    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, { direction: 1, jump: false, gobble: false, hide: false }, true);
        if (world.state.player.x > 2400) world.reset();
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const controls = {
          direction: input.direction(),
          jump: first && (actions & ACTION_JUMP) !== 0,
          gobble: first && (actions & ACTION_GOBBLE) !== 0,
          hide: input.hiding(),
        };
        first = false;
        const events = world.step(STEP, controls, false);
        playSounds(events);
        if (events & EVENT_STAGE) announce(`${world.state.stage.name}. Keep running!`);
        if (events & EVENT_HIT) announce(world.state.lives === 1 ? 'Hit! 1 life left.' : `Hit! ${world.state.lives} lives left.`);
        if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) endGame();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, screen, best, world.danger());
  }

  // A small handle for automated play-tests: read the state, start a run.
  window.__gobble = {
    world,
    getScreen: () => screen,
    start: startGame,
  };

  announce('Gobble Run. Press space or click to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
