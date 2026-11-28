// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. All art is
// canvas shapes drawn here — the turkey, the farmer, the farmyard, the barn,
// the kitchen, the oven and the carving knives — in an autumn palette.
import { FIELD, FONT, PALETTE, STAGE_WIDTH } from './config.js';
import { MOOD_DISTRACTED, MOOD_SEARCH } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function cachedLabel(prefix, suffix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next + (suffix || '');
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('', ' m');
  const cornLabel = cachedLabel('CORN x');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = (bold ? 'b' : '') + size;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  // ---------------------------------------------------------------- turkey
  function drawTurkey(player, sx) {
    const cx = sx + player.width / 2;
    const feet = player.y + player.height;
    const crouch = player.crouching ? 10 : 0;
    const bodyY = feet - 24 + crouch;
    const blink = player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.45;
    ctx.translate(cx, 0);
    ctx.scale(player.facing, 1);
    // Tail fan: four autumn feathers behind the body.
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = PALETTE.tail[i];
      ctx.save();
      ctx.translate(-14, bodyY - 6);
      ctx.rotate(-0.9 + i * 0.34);
      ctx.beginPath();
      ctx.ellipse(0, -20, 8, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs, scissoring while running.
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = 4;
    const legSwing = player.grounded ? Math.sin(player.runPhase) * 10 : 6;
    ctx.beginPath();
    ctx.moveTo(-6, bodyY + 12);
    ctx.lineTo(-6 + legSwing, feet);
    ctx.moveTo(8, bodyY + 12);
    ctx.lineTo(8 - legSwing, feet);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, bodyY, 28, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-2, bodyY + 2, 16, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.arc(24, bodyY - 18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(33, bodyY - 19);
    ctx.lineTo(44, bodyY - 15);
    ctx.lineTo(33, bodyY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(29, bodyY - 7, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(27, bodyY - 21, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#221408';
    ctx.beginPath();
    ctx.arc(28.5, bodyY - 21, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---------------------------------------------------------------- farmer
  function drawFarmer(farmer, sx, dangerLevel) {
    const cx = sx + farmer.width / 2;
    const feet = farmer.y + farmer.height;
    const swing = Math.sin(farmer.stepPhase) * (farmer.vx !== 0 ? 12 : 2);
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(farmer.facing, 1);
    // Legs in overalls.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14 + swing * 0.4, feet - 38, 11, 38);
    ctx.fillRect(4 - swing * 0.4, feet - 38, 11, 38);
    // Boots.
    ctx.fillStyle = '#3a2410';
    ctx.fillRect(-16 + swing * 0.4, feet - 6, 15, 6);
    ctx.fillRect(3 - swing * 0.4, feet - 6, 15, 6);
    // Shirt and overall bib.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-17, feet - 76, 34, 40);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-13, feet - 66, 26, 30);
    // Arms reaching for the turkey.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(14, feet - 70);
    ctx.lineTo(30, feet - 58 + swing * 0.3);
    ctx.moveTo(-14, feet - 70);
    ctx.lineTo(-26, feet - 54 - swing * 0.3);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, feet - 86, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(-18, feet - 97, 40, 6);
    ctx.fillRect(-9, feet - 106, 22, 10);
    // Face: angry when chasing, puzzled when searching, dizzy when distracted.
    ctx.fillStyle = '#221408';
    ctx.beginPath();
    ctx.arc(6, feet - 88, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#221408';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (farmer.mood === MOOD_SEARCH) {
      ctx.arc(7, feet - 78, 4, Math.PI * 1.15, Math.PI * 1.85);
    } else if (farmer.mood === MOOD_DISTRACTED) {
      ctx.moveTo(3, feet - 79);
      ctx.lineTo(11, feet - 81);
    } else {
      ctx.moveTo(2, feet - 80);
      ctx.lineTo(12, feet - 78);
    }
    ctx.stroke();
    ctx.restore();
    // Speech: what he is thinking, readable at a glance.
    if (farmer.mood === MOOD_SEARCH) {
      text('?', cx, farmer.y - 14, 30, PALETTE.textLight, 'center', true);
    } else if (farmer.mood === MOOD_DISTRACTED) {
      text('?!', cx, farmer.y - 14, 26, PALETTE.textLight, 'center', true);
    } else if (dangerLevel > 0.55) {
      roundRect(cx - 62, farmer.y - 44, 124, 28, 8, '#fff6e6');
      text('DINNER TIME!', cx, farmer.y - 24, 16, '#c0392b', 'center', true);
    }
  }

  // ---------------------------------------------------------------- hazards
  function drawKnife(knife, sx) {
    ctx.save();
    ctx.translate(sx + knife.width / 2, knife.y + knife.height / 2);
    ctx.rotate(Math.sin(knife.spin) * 0.25);
    ctx.fillStyle = PALETTE.handle;
    ctx.fillRect(-4, -knife.height / 2, 8, 20);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-9, -knife.height / 2 + 20);
    ctx.lineTo(9, -knife.height / 2 + 20);
    ctx.lineTo(2, knife.height / 2);
    ctx.lineTo(-6, knife.height / 2 - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeEdge;
    ctx.fillRect(-1, -knife.height / 2 + 22, 3, knife.height - 30);
    ctx.restore();
  }

  function drawOven(oven, sx, time) {
    const x = sx;
    const y = oven.y;
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fillRect(x, y, oven.width, oven.height);
    ctx.fillStyle = '#33333b';
    ctx.fillRect(x + 8, y + 8, oven.width - 16, 22);
    // The open oven mouth, glowing.
    ctx.fillStyle = '#1a0d05';
    ctx.fillRect(x + 18, y + 40, oven.width - 36, 58);
    const flicker = 0.85 + 0.15 * Math.sin(time * 9 + oven.x);
    ctx.fillStyle = PALETTE.flame;
    ctx.globalAlpha = flicker;
    ctx.beginPath();
    ctx.ellipse(x + oven.width / 2, y + 88, oven.width / 2 - 26, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.flameCore;
    ctx.beginPath();
    ctx.ellipse(x + oven.width / 2, y + 90, oven.width / 2 - 44, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Heat shimmer zone on the floor in front of the oven.
    ctx.fillStyle = 'rgba(255,122,26,0.30)';
    ctx.fillRect(oven.heatX - (oven.x - sx) + 0, FIELD.groundY - 8, oven.heatWidth, 8);
    text('OVEN', x + oven.width / 2, y + 26, 15, '#ffd23f', 'center', true);
  }

  function drawObstacle(obstacle, sx) {
    if (obstacle.kind === 'fence') {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(sx, obstacle.y + 8, obstacle.width, 10);
      ctx.fillRect(sx, obstacle.y + 30, obstacle.width, 10);
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(sx + 4, obstacle.y, 10, obstacle.height);
      ctx.fillRect(sx + obstacle.width - 14, obstacle.y, 10, obstacle.height);
    } else {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(sx, obstacle.y, obstacle.width, obstacle.height);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 2, obstacle.y + 2, obstacle.width - 4, obstacle.height - 4);
      ctx.beginPath();
      ctx.moveTo(sx, obstacle.y);
      ctx.lineTo(sx + obstacle.width, obstacle.y + obstacle.height);
      ctx.moveTo(sx + obstacle.width, obstacle.y);
      ctx.lineTo(sx, obstacle.y + obstacle.height);
      ctx.stroke();
    }
  }

  function drawHay(pile, sx, kitchen) {
    ctx.fillStyle = kitchen ? '#e6d3ae' : PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(sx + pile.width / 2, pile.y + pile.height, pile.width / 2, pile.height, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = kitchen ? '#c9b183' : PALETTE.hayDark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + 12 + i * 20, pile.y + pile.height - 4);
      ctx.lineTo(sx + 22 + i * 20, pile.y + 14);
      ctx.stroke();
    }
    if (kitchen) text('FLOUR', sx + pile.width / 2, pile.y + pile.height - 10, 13, '#8a6f45', 'center', true);
  }

  function drawCorn(cob, sx, time) {
    const bob = Math.sin(time * 3 + cob.bob) * 4;
    const cx = sx + cob.width / 2;
    const cy = cob.y + cob.height / 2 + bob;
    ctx.fillStyle = PALETTE.cornLeaf;
    ctx.beginPath();
    ctx.ellipse(cx - 8, cy + 8, 10, 5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy + 8, 10, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a521';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 8);
    ctx.lineTo(cx - 5, cy + 8);
    ctx.moveTo(cx + 5, cy - 8);
    ctx.lineTo(cx + 5, cy + 8);
    ctx.stroke();
  }

  function drawExit(stage, sx) {
    const x = sx;
    const top = FIELD.groundY - 150;
    if (stage.index === 2) {
      // The kitchen back door, daylight beyond.
      ctx.fillStyle = '#7c5228';
      ctx.fillRect(x - 6, top - 8, 96, 158);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x + 4, top + 2, 76, 148);
      text('EXIT', x + 42, top - 18, 22, '#c0392b', 'center', true);
      text('FREEDOM!', x + 42, top + 40, 15, '#8a5a2b', 'center', true);
    } else {
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(x, top, 12, 150);
      ctx.fillRect(x + 72, top, 12, 150);
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(x, top + 20, 84, 12);
      ctx.fillRect(x, top + 90, 84, 12);
      text(stage.index === 0 ? 'TO THE BARN' : 'TO THE KITCHEN', x + 42, top - 12, 16, PALETTE.textLight, 'center', true);
    }
  }

  // ---------------------------------------------------------------- scenery
  function drawBackground(state) {
    const stage = state.stage;
    const cam = state.cameraX;
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    if (stage.index === 0) {
      grad.addColorStop(0, '#f7c873');
      grad.addColorStop(1, '#e8833a');
    } else if (stage.index === 1) {
      grad.addColorStop(0, '#7a4a2b');
      grad.addColorStop(1, '#5b3418');
    } else {
      grad.addColorStop(0, '#f3e2c2');
      grad.addColorStop(1, '#e8cfa0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    if (stage.index === 0) {
      // Sun, clouds, the barn on the horizon, a fence line, pumpkins.
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(1080 - cam * 0.05, 110, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,246,230,0.85)';
      for (let i = 0; i < 5; i += 1) {
        const cx = ((i * 340 + 120 - cam * 0.12) % 1500 + 1500) % 1500 - 100;
        ctx.beginPath();
        ctx.ellipse(cx, 70 + (i % 3) * 34, 62, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const barnX = 820 - cam * 0.3;
      ctx.fillStyle = '#a93226';
      ctx.fillRect(barnX, FIELD.groundY - 170, 210, 170);
      ctx.fillStyle = '#7c241a';
      ctx.beginPath();
      ctx.moveTo(barnX - 14, FIELD.groundY - 170);
      ctx.lineTo(barnX + 105, FIELD.groundY - 238);
      ctx.lineTo(barnX + 224, FIELD.groundY - 170);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff6e6';
      ctx.fillRect(barnX + 78, FIELD.groundY - 96, 54, 96);
      ctx.fillStyle = '#8a5a2b';
      for (let x = -((cam * 0.6) % 90); x < FIELD.width; x += 90) ctx.fillRect(x, FIELD.groundY - 66, 8, 66);
      ctx.fillRect(0, FIELD.groundY - 54, FIELD.width, 7);
      ctx.fillStyle = '#e67e22';
      for (let i = 0; i < 6; i += 1) {
        const px = ((i * 520 + 260 - cam * 0.85) % (STAGE_WIDTH) + STAGE_WIDTH) % STAGE_WIDTH - cam * 0.15;
        if (px < -40 || px > FIELD.width + 40) continue;
        ctx.beginPath();
        ctx.ellipse(px, FIELD.groundY - 12, 20, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (stage.index === 1) {
      // Barn interior: plank walls, beams, windows, stalls, a lantern.
      ctx.strokeStyle = 'rgba(40,22,8,0.35)';
      ctx.lineWidth = 3;
      for (let x = -((cam * 0.5) % 110); x < FIELD.width; x += 110) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, FIELD.groundY);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a2c12';
      ctx.fillRect(0, 0, FIELD.width, 44);
      for (let i = 0; i < 3; i += 1) {
        const wx = ((i * 560 + 300 - cam * 0.4) % 1700 + 1700) % 1700 - 120;
        ctx.fillStyle = '#ffd98a';
        ctx.fillRect(wx, 90, 90, 110);
        ctx.strokeStyle = '#4a2c12';
        ctx.lineWidth = 6;
        ctx.strokeRect(wx, 90, 90, 110);
        ctx.beginPath();
        ctx.moveTo(wx + 45, 90);
        ctx.lineTo(wx + 45, 200);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b4a26';
      for (let x = -((cam * 0.7) % 260); x < FIELD.width; x += 260) ctx.fillRect(x, FIELD.groundY - 120, 16, 120);
      ctx.fillRect(0, FIELD.groundY - 120, FIELD.width, 12);
    } else {
      // Kitchen: tiles, counters, hanging pans, a window.
      ctx.strokeStyle = 'rgba(160,120,70,0.4)';
      ctx.lineWidth = 2;
      for (let x = -((cam * 0.5) % 64); x < FIELD.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, FIELD.groundY - 190);
        ctx.stroke();
      }
      for (let y = 40; y < FIELD.groundY - 190; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(FIELD.width, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(0, FIELD.groundY - 190, FIELD.width, 16);
      ctx.fillStyle = '#a97a4a';
      ctx.fillRect(0, FIELD.groundY - 174, FIELD.width, 60);
      for (let i = 0; i < 4; i += 1) {
        const px = ((i * 430 + 180 - cam * 0.45) % 1800 + 1800) % 1800 - 80;
        ctx.fillStyle = '#5a5a64';
        ctx.beginPath();
        ctx.arc(px, 120, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(px - 3, 60, 6, 40);
      }
      const wx = 980 - cam * 0.2;
      ctx.fillStyle = '#bfe3ff';
      ctx.fillRect(wx, 70, 150, 130);
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 6;
      ctx.strokeRect(wx, 70, 150, 130);
    }

    // Ground.
    ctx.fillStyle = stage.index === 0 ? '#8a5a2b' : stage.index === 1 ? '#6b4a26' : '#c8a878';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage.index === 0 ? '#6f4520' : stage.index === 1 ? '#523619' : '#a8875c';
    for (let x = -((cam * 1) % 120); x < FIELD.width; x += 120) ctx.fillRect(x, FIELD.groundY + 26, 60, 6);
    if (stage.index === 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let x = -((cam * 1) % 80); x < FIELD.width; x += 80) ctx.fillRect(x, FIELD.groundY + 4, 40, 14);
    }
  }

  function drawWorld(state, dangerLevel) {
    const cam = state.cameraX;
    const stage = state.stage;
    drawBackground(state);
    drawExit(stage, stage.exitX - cam);
    for (const oven of stage.ovens) drawOven(oven, oven.x - cam, state.elapsed);
    for (const pile of stage.hay) drawHay(pile, pile.x - cam, stage.index === 2);
    for (const obstacle of stage.obstacles) drawObstacle(obstacle, obstacle.x - cam);
    for (const cob of stage.corn) if (!cob.taken) drawCorn(cob, cob.x - cam, state.elapsed);
    for (const knife of state.knives) if (knife.active) drawKnife(knife, knife.x - cam);
    drawFarmer(state.farmer, state.farmer.x - cam, dangerLevel);
    drawTurkey(state.player, state.player.x - cam);
    if (state.player.hidden) {
      text('HIDDEN!', state.player.x - cam + state.player.width / 2, state.player.y - 16, 17, '#2e7d32', 'center', true);
    }
    if (state.player.heatTimer > 0.1) {
      text('HOT!', state.player.x - cam + state.player.width / 2, state.player.y - 16, 17, '#e74c3c', 'center', true);
    }
  }

  // ---------------------------------------------------------------- HUD
  function drawHud(state, dangerLevel) {
    roundRect(0, 0, FIELD.width, 58, 0, 'rgba(43,26,14,0.82)');
    text(scoreLabel(state.score), 22, 38, 26, PALETTE.textLight, 'left', true);
    text(distanceLabel(Math.floor(state.distance)), 300, 38, 26, PALETTE.textLight, 'left', true);
    text(cornLabel(state.cornEaten), 470, 38, 26, '#ffd23f', 'left', true);
    // Lives as little turkey feathers.
    for (let i = 0; i < state.lives; i += 1) {
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(650 + i * 26, 30, 9, 15, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    text(state.stage.name, 820, 38, 22, PALETTE.textLight, 'left', true);
    // Danger meter: how close the farmer is.
    text('FARMER', 1070, 24, 13, PALETTE.textLight, 'left', true);
    roundRect(1070, 30, 180, 16, 8, '#5b3418');
    const w = Math.max(0, Math.min(180, dangerLevel * 180));
    roundRect(1070, 30, w, 16, 8, dangerLevel > 0.66 ? PALETTE.danger : dangerLevel > 0.33 ? '#e67e22' : PALETTE.safe);
    // Gobble cooldown.
    if (state.player.gobbleTimer > 0) {
      text(`GOBBLE ${state.player.gobbleTimer.toFixed(1)}s`, 1070, 24 - 14, 13, '#ffd23f', 'left', true);
    } else {
      text('GOBBLE READY (G)', 1070, 10, 13, '#ffd23f', 'left', true);
    }
    // Progress to the exit.
    const progress = Math.max(0, Math.min(1, state.player.x / state.stage.exitX));
    roundRect(22, FIELD.height - 26, FIELD.width - 44, 10, 5, 'rgba(43,26,14,0.55)');
    roundRect(22, FIELD.height - 26, (FIELD.width - 44) * progress, 10, 5, '#f7c948');
    text('EXIT', FIELD.width - 66, FIELD.height - 30, 13, PALETTE.textLight, 'left', true);
  }

  function drawPanel(lines, title, titleColor) {
    const w = 680;
    const h = 120 + lines.length * 36;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 10;
    roundRect(x, y, w, h, 18, PALETTE.panel);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 62, 44, titleColor || PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 36, 21, PALETTE.text, 'center', false);
    }
  }

  function draw(state, screen, best, dangerLevel) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(view.x, view.y);
    ctx.scale(view.scale, view.scale);

    drawWorld(state, dangerLevel);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(43,26,14,0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      text('GOBBLE RUN', FIELD.width / 2, 122, 84, '#ffd23f', 'center', true);
      text('The Great Thanksgiving Escape', FIELD.width / 2, 168, 30, PALETTE.textLight, 'center', true);
      drawPanel([
        'You are the turkey. The farmer wants dinner. RUN!',
        'Farmyard → Barn → Kitchen: reach the EXIT in all 3 stages.',
        '← → or A/D run · SPACE/W jump · ↓/S hide in hay · G gobble',
        'Dodge the carving knives. Jump the oven heat. Eat corn!',
        '',
        'Press SPACE or CLICK to run!',
      ], 'ESCAPE DINNER!', '#c0392b');
      if (best > 0) text(bestLabel(best), FIELD.width / 2, 660, 22, PALETTE.textLight, 'center', true);
    } else if (screen === SCREEN_PLAY) {
      drawHud(state, dangerLevel);
      if (state.bannerTimer > 0) {
        ctx.globalAlpha = Math.min(1, state.bannerTimer);
        text(state.banner, FIELD.width / 2, 180, 52, PALETTE.textLight, 'center', true);
        ctx.globalAlpha = 1;
      }
      if (dangerLevel > 0.7) {
        ctx.fillStyle = 'rgba(231,76,60,0.14)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        text('HE IS RIGHT BEHIND YOU!', FIELD.width / 2, 96, 26, '#e74c3c', 'center', true);
      }
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, dangerLevel);
      drawPanel(['Press P or SPACE to keep running.'], 'PAUSED', PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      drawHud(state, dangerLevel);
      if (state.escaped) {
        drawPanel([
          `Score ${state.score} · Distance ${Math.floor(state.distance)} m · Corn ${state.cornEaten}`,
          bestLabel(best),
          'You outran the farmer, dodged every knife',
          'and jumped the oven. Thanksgiving is safe — for you!',
          '',
          'Press SPACE or CLICK to run again!',
        ], 'YOU ESCAPED!', '#2e7d32');
      } else {
        drawPanel([
          `Score ${state.score} · Distance ${Math.floor(state.distance)} m · Corn ${state.cornEaten}`,
          bestLabel(best),
          'The farmer caught you. The oven is preheating...',
          'Hide in hay, gobble to distract him, jump the heat!',
          '',
          'Press SPACE or CLICK to run again!',
        ], 'CAUGHT!', '#c0392b');
      }
    }
    ctx.restore();
  }

  return { draw, resize };
}
