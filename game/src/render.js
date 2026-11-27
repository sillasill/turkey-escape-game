// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 field is scaled to fit the window and centred. Every character, prop
// and backdrop is drawn from flat shapes — no image files, no fonts to fetch.
import { DIFFICULTY, FIELD, GATE_METERS, KNIFE, METERS_PER_PIXEL, PALETTE, STAGES } from './config.js';
import { distanceMeters } from './level.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const DIFFICULTY_KEYS = ['easy', 'normal', 'hard'];
const PILL = { width: 150, height: 46, gap: 18, y: 592 };

export function titleDifficultyRects() {
  const total = PILL.width * 3 + PILL.gap * 2;
  const firstX = (FIELD.width - total) / 2;
  return DIFFICULTY_KEYS.map((key, index) => ({
    key,
    x: firstX + index * (PILL.width + PILL.gap),
    y: PILL.y,
    width: PILL.width,
    height: PILL.height,
  }));
}

function hash(index) {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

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

  function text(value, x, y, size, color, align = 'left', font = 'bold Verdana, sans-serif') {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  // ---- scenery -----------------------------------------------------------

  function drawSky(stage) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(0.55, stage.sky[1]);
    gradient.addColorStop(1, stage.sky[2]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    context.fillStyle = 'rgba(255, 236, 180, 0.95)';
    context.beginPath();
    context.arc(1060, 110, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 214, 130, 0.5)';
    context.beginPath();
    context.arc(1060, 110, 74, 0, Math.PI * 2);
    context.fill();
  }

  function drawClouds(scroll, elapsed, stageIndex) {
    if (stageIndex !== 0) return; // Clouds belong to the farmyard sky, not indoors.
    context.fillStyle = 'rgba(255, 248, 235, 0.85)';
    for (let index = 0; index < 6; index += 1) {
      const speed = 0.12 + hash(index) * 0.1;
      const span = FIELD.width + 360;
      let x = (hash(index + 20) * span - scroll * speed + elapsed * 6) % span;
      if (x < -180) x += span;
      const y = 56 + hash(index + 40) * 150;
      const size = 34 + hash(index + 60) * 26;
      context.beginPath();
      context.ellipse(x, y, size, size * 0.42, 0, 0, Math.PI * 2);
      context.ellipse(x + size * 0.7, y + 6, size * 0.7, size * 0.36, 0, 0, Math.PI * 2);
      context.ellipse(x - size * 0.7, y + 8, size * 0.6, size * 0.32, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFarLayer(world, stageIndex) {
    const scroll = world.level.scroll;
    if (stageIndex === 0) {
      // Rolling hills, a tree line and the red barn on the horizon.
      context.fillStyle = '#7c8a45';
      context.beginPath();
      context.moveTo(0, FIELD.groundY);
      for (let x = 0; x <= FIELD.width; x += 80) {
        context.lineTo(x, FIELD.groundY - 46 - Math.sin((x + scroll * 0.3) * 0.008) * 26);
      }
      context.lineTo(FIELD.width, FIELD.groundY);
      context.closePath();
      context.fill();
      context.fillStyle = '#5d6b34';
      for (let index = 0; index < 14; index += 1) {
        const span = FIELD.width + 200;
        let x = (hash(index + 80) * span - scroll * 0.45) % span;
        if (x < -100) x += span;
        const height = 60 + hash(index + 90) * 50;
        context.beginPath();
        context.moveTo(x, FIELD.groundY - 40);
        context.lineTo(x + 26, FIELD.groundY - 40 - height);
        context.lineTo(x + 52, FIELD.groundY - 40);
        context.closePath();
        context.fill();
      }
      // The barn the turkey is running from.
      const barnX = 880 - ((scroll * 0.45) % (FIELD.width + 500));
      context.fillStyle = '#a63d2f';
      context.fillRect(barnX, FIELD.groundY - 150, 150, 110);
      context.fillStyle = '#7e2d22';
      context.beginPath();
      context.moveTo(barnX - 12, FIELD.groundY - 150);
      context.lineTo(barnX + 75, FIELD.groundY - 205);
      context.lineTo(barnX + 162, FIELD.groundY - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#f3e2c7';
      context.fillRect(barnX + 58, FIELD.groundY - 80, 34, 40);
    } else if (stageIndex === 1) {
      // Barn interior: plank walls, a round window and hanging lanterns.
      context.fillStyle = '#6b4423';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = 'rgba(0,0,0,0.16)';
      for (let x = -((scroll * 0.2) % 96); x < FIELD.width; x += 96) context.fillRect(x, 0, 4, FIELD.groundY);
      context.fillStyle = '#f7d774';
      context.beginPath();
      context.arc(240, 150, 62, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#3a2412';
      context.beginPath();
      context.arc(240, 150, 62, 0, Math.PI * 2);
      context.lineWidth = 10;
      context.strokeStyle = '#3a2412';
      context.stroke();
      context.beginPath();
      context.moveTo(178, 150);
      context.lineTo(302, 150);
      context.moveTo(240, 88);
      context.lineTo(240, 212);
      context.stroke();
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.ellipse(1020, FIELD.groundY - 30, 130, 62, 0, Math.PI, 0);
      context.fill();
      // A ladder against the wall and feed sacks by the door.
      const ladderX = 640 - ((scroll * 0.2) % 1400);
      context.strokeStyle = '#8a6b3f';
      context.lineWidth = 8;
      context.beginPath();
      context.moveTo(ladderX, FIELD.groundY - 20);
      context.lineTo(ladderX + 40, 180);
      context.moveTo(ladderX + 44, FIELD.groundY - 20);
      context.lineTo(ladderX + 84, 180);
      context.stroke();
      context.lineWidth = 5;
      for (let rung = 0; rung < 5; rung += 1) {
        const y = FIELD.groundY - 60 - rung * 72;
        context.beginPath();
        context.moveTo(ladderX + 6 + rung * 5, y);
        context.lineTo(ladderX + 50 + rung * 5, y);
        context.stroke();
      }
      context.fillStyle = '#c9a86a';
      for (const sackX of [880, 950]) {
        roundRect(sackX, FIELD.groundY - 52, 62, 52, 12);
        context.fill();
      }
      context.strokeStyle = '#a08050';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(880, FIELD.groundY - 30);
      context.lineTo(942, FIELD.groundY - 30);
      context.moveTo(950, FIELD.groundY - 30);
      context.lineTo(1012, FIELD.groundY - 30);
      context.stroke();
    } else {
      // Kitchen: cream walls, tile wainscot, a window and hanging pans.
      context.fillStyle = '#f3e2c7';
      context.fillRect(0, 0, FIELD.width, FIELD.groundY);
      context.fillStyle = '#c9b18c';
      context.fillRect(0, FIELD.groundY - 150, FIELD.width, 150);
      context.fillStyle = '#e8dcc3';
      for (let x = -((scroll * 0.2) % 64); x < FIELD.width; x += 64) {
        for (let y = FIELD.groundY - 150; y < FIELD.groundY; y += 64) {
          if (((x / 64 + y / 64) | 0) % 2 === 0) context.fillRect(x, y, 60, 60);
        }
      }
      context.fillStyle = '#bcd6e8';
      context.fillRect(150, 90, 170, 130);
      context.strokeStyle = '#7d5230';
      context.lineWidth = 8;
      context.strokeRect(150, 90, 170, 130);
      context.beginPath();
      context.moveTo(235, 90);
      context.lineTo(235, 220);
      context.moveTo(150, 155);
      context.lineTo(320, 155);
      context.stroke();
      // Hanging pans.
      context.fillStyle = '#5d4037';
      for (let index = 0; index < 4; index += 1) {
        const x = 700 + index * 90;
        context.beginPath();
        context.arc(x, 130, 30, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#3e2723';
        context.beginPath();
        context.arc(x, 130, 18, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#5d4037';
      }
    }
  }

  function drawGround(world, stageIndex) {
    const stage = STAGES[stageIndex];
    const scroll = world.level.scroll;
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = stage.path;
    context.fillRect(0, FIELD.groundY, FIELD.width, 26);
    context.fillStyle = 'rgba(0,0,0,0.18)';
    context.fillRect(0, FIELD.groundY + 24, FIELD.width, 4);
    if (stageIndex === 0) {
      context.fillStyle = '#6b7c3f';
      for (let index = 0; index < 40; index += 1) {
        const span = FIELD.width + 120;
        let x = (hash(index + 120) * span - scroll) % span;
        if (x < -60) x += span;
        const y = FIELD.groundY + 40 + hash(index + 130) * 66;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + 5, y - 12);
        context.lineTo(x + 10, y);
        context.closePath();
        context.fill();
      }
      // Fence posts scrolling past.
      context.fillStyle = '#7d5230';
      for (let x = -((scroll) % 180); x < FIELD.width; x += 180) {
        context.fillRect(x, FIELD.groundY - 58, 10, 58);
        context.fillRect(x + 10, FIELD.groundY - 48, 170, 7);
        context.fillRect(x + 10, FIELD.groundY - 30, 170, 7);
      }
    } else if (stageIndex === 1) {
      context.fillStyle = 'rgba(0,0,0,0.22)';
      for (let x = -((scroll) % 110); x < FIELD.width; x += 110) context.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
      context.fillStyle = 'rgba(255, 220, 150, 0.25)';
      for (let index = 0; index < 12; index += 1) {
        const span = FIELD.width + 120;
        let x = (hash(index + 140) * span - scroll) % span;
        if (x < -60) x += span;
        context.beginPath();
        context.ellipse(x, FIELD.groundY + 60 + hash(index + 150) * 40, 14, 4, 0, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      context.fillStyle = '#bfae8a';
      for (let x = -((scroll) % 80); x < FIELD.width; x += 80) context.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
      for (let y = FIELD.groundY + 30; y < FIELD.height; y += 56) context.fillRect(0, y, FIELD.width, 3);
    }
  }

  // ---- entities ----------------------------------------------------------

  function drawTurkey(turkey, elapsed) {
    if (turkey.hidden) return; // The haystack hides it; only tail feathers peek out.
    const cx = turkey.x + turkey.width / 2;
    const base = turkey.y + turkey.height;
    const blink = turkey.invulnerable > 0 && Math.floor(elapsed * 12) % 2 === 0;
    if (blink) return;
    const sliding = turkey.sliding;
    const airborne = !turkey.onGround;
    const legSwing = Math.sin(turkey.runPhase) * (airborne ? 0.3 : 1);
    const squash = sliding ? 0.62 : 1;

    context.save();
    context.translate(cx, base);
    context.scale(1, squash);
    // Tail fan.
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI / 2 + (index - 2) * 0.42;
      context.fillStyle = PALETTE.tail[index];
      context.save();
      context.rotate(angle);
      context.beginPath();
      context.ellipse(0, -34, 9, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Legs.
    context.strokeStyle = '#f39c12';
    context.lineWidth = 5;
    context.lineCap = 'round';
    const legLift = airborne ? 10 : 0;
    context.beginPath();
    context.moveTo(-6, -12);
    context.lineTo(-6 + legSwing * 10, -legLift);
    context.moveTo(8, -12);
    context.lineTo(8 - legSwing * 10, -legLift);
    context.stroke();
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(0, -24, 26, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyBelly;
    context.beginPath();
    context.ellipse(4, -18, 16, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping when airborne.
    const flap = airborne ? Math.sin(elapsed * 22) * 0.5 : 0;
    context.save();
    context.translate(-4, -26);
    context.rotate(-0.5 + flap);
    context.fillStyle = '#6e4520';
    context.beginPath();
    context.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Head, beak, wattle, eye.
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(20, -46, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(28, -48);
    context.lineTo(40, -44);
    context.lineTo(28, -40);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.ellipse(30, -36, 4, 7, 0.3, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1a1a1a';
    context.beginPath();
    context.arc(23, -49, 2.6, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawHiddenTuft(x, width) {
    // Tail feathers poking out of the haystack the turkey hides in.
    const cx = x + width / 2;
    const top = FIELD.groundY - 92;
    for (let index = 0; index < 3; index += 1) {
      context.fillStyle = PALETTE.tail[index + 1];
      context.beginPath();
      context.ellipse(cx + (index - 1) * 12, top - 6, 7, 16, (index - 1) * 0.3, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFarmer(farmer, turkeyX, elapsed) {
    const width = 64;
    const height = 118;
    const x = turkeyX - farmer.gap - width;
    if (x < -140 || x > FIELD.width + 40) return;
    const base = FIELD.groundY;
    const sprinting = farmer.mode === 'sprint';
    const searching = farmer.mode === 'search';
    const swing = Math.sin(farmer.walkPhase) * (sprinting ? 16 : 10);
    const lean = sprinting ? 0.22 : searching ? Math.sin(elapsed * 3) * 0.08 : 0.06;

    context.save();
    context.translate(x + width / 2, base);
    context.rotate(lean);
    // Legs and boots.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 12;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(-8, -52);
    context.lineTo(-8 + swing, -4);
    context.moveTo(8, -52);
    context.lineTo(8 - swing, -4);
    context.stroke();
    context.fillStyle = PALETTE.farmerBoots;
    context.fillRect(-14 + swing, -8, 16, 9);
    context.fillRect(2 - swing, -8, 16, 9);
    // Body: overalls over a red shirt.
    context.fillStyle = PALETTE.farmerShirt;
    roundRect(-22, -104, 44, 56, 10);
    context.fill();
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(-20, -78, 40, 30);
    context.fillRect(-20, -104, 8, 30);
    context.fillRect(12, -104, 8, 30);
    // Arms, pumping when sprinting.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(-20, -96);
    context.lineTo(-34, -70 + (sprinting ? -swing : swing * 0.5));
    context.moveTo(20, -96);
    context.lineTo(34, -70 + (sprinting ? swing : -swing * 0.5));
    context.stroke();
    // Head, hat, moustache.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(2, -116, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(2, -126, 26, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(2, -130, 13, Math.PI, 0);
    context.fill();
    context.fillStyle = '#5d4037';
    context.fillRect(-4, -108, 14, 4);
    context.fillStyle = '#1a1a1a';
    context.beginPath();
    context.arc(8, -119, 2.2, 0, Math.PI * 2);
    context.fill();
    if (sprinting) {
      context.strokeStyle = '#1a1a1a';
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(2, -126);
      context.lineTo(14, -123);
      context.stroke();
    }
    context.restore();

    // Thought bubbles.
    if (sprinting) {
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(x + width / 2, base - 168, 18, 0, Math.PI * 2);
      context.fill();
      text('!', x + width / 2, base - 160, 26, PALETTE.alert, 'center');
    } else if (searching) {
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(x + width / 2, base - 168, 18, 0, Math.PI * 2);
      context.fill();
      text('?', x + width / 2, base - 160, 26, PALETTE.text, 'center');
    }
    // Motion lines while sprinting.
    if (sprinting) {
      context.strokeStyle = 'rgba(255,255,255,0.55)';
      context.lineWidth = 3;
      for (let index = 0; index < 3; index += 1) {
        const y = base - 40 - index * 30;
        context.beginPath();
        context.moveTo(x - 14 - index * 8, y);
        context.lineTo(x - 44 - index * 8, y);
        context.stroke();
      }
    }
  }

  function drawObstacle(world, obstacle, elapsed) {
    const x = obstacle.worldX - world.level.scroll;
    if (x < -220 || x > FIELD.width + 220) return;
    const top = FIELD.groundY - obstacle.height;
    if (obstacle.kind === 'fence') {
      context.fillStyle = '#7d5230';
      context.fillRect(x, top, 8, obstacle.height);
      context.fillRect(x + obstacle.width - 8, top, 8, obstacle.height);
      context.fillRect(x, top + 12, obstacle.width, 8);
      context.fillRect(x, top + 34, obstacle.width, 8);
    } else if (obstacle.kind === 'pumpkin') {
      context.fillStyle = '#e67e22';
      context.beginPath();
      context.ellipse(x + 24, FIELD.groundY - 22, 24, 22, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c85a10';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x + 16, FIELD.groundY - 42);
      context.quadraticCurveTo(x + 14, FIELD.groundY - 22, x + 16, FIELD.groundY - 4);
      context.moveTo(x + 32, FIELD.groundY - 42);
      context.quadraticCurveTo(x + 34, FIELD.groundY - 22, x + 32, FIELD.groundY - 4);
      context.stroke();
      context.fillStyle = '#27ae60';
      context.fillRect(x + 20, FIELD.groundY - 50, 7, 10);
    } else if (obstacle.kind === 'bale') {
      context.fillStyle = '#d9a441';
      roundRect(x, top, obstacle.width, obstacle.height, 12);
      context.fill();
      context.strokeStyle = '#b9822a';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x + obstacle.width / 2, FIELD.groundY - 28, 16, 0, Math.PI * 1.5);
      context.stroke();
    } else if (obstacle.kind === 'line') {
      context.fillStyle = '#7d5230';
      context.fillRect(x, FIELD.groundY - 58, 7, 58);
      context.fillRect(x + obstacle.width - 7, FIELD.groundY - 58, 7, 58);
      context.strokeStyle = '#5d4037';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, FIELD.groundY - 46);
      context.quadraticCurveTo(x + obstacle.width / 2, FIELD.groundY - 34, x + obstacle.width, FIELD.groundY - 46);
      context.stroke();
      // A shirt pegged to the line — slide under it.
      context.fillStyle = '#4a90d9';
      context.fillRect(x + obstacle.width / 2 - 16, FIELD.groundY - 44, 32, 26);
      context.fillStyle = '#e8e8e8';
      context.fillRect(x + obstacle.width / 2 - 16, FIELD.groundY - 44, 32, 6);
    } else if (obstacle.kind === 'mud') {
      context.fillStyle = '#6b4a2b';
      context.beginPath();
      context.ellipse(x + obstacle.width / 2, FIELD.groundY - 4, obstacle.width / 2, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.ellipse(x + obstacle.width / 2 - 18, FIELD.groundY - 6, 22, 3, 0, 0, Math.PI * 2);
      context.fill();
    } else if (obstacle.kind === 'oven') {
      const rattle = obstacle.telegraph > 0 ? Math.sin(elapsed * 40) * 3 : 0;
      context.save();
      context.translate(rattle, 0);
      context.fillStyle = PALETTE.ovenBody;
      roundRect(x, top, obstacle.width, obstacle.height, 8);
      context.fill();
      context.fillStyle = '#5d6d7e';
      context.fillRect(x + obstacle.width - 34, top - 26, 22, 26);
      const glow = obstacle.steam > 0 || obstacle.telegraph > 0 ? PALETTE.ovenGlow : '#c0392b';
      context.fillStyle = glow;
      roundRect(x + 16, top + 18, obstacle.width - 32, 42, 6);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.5)';
      context.fillRect(x + 16, top + 18, obstacle.width - 32, 8);
      context.fillStyle = '#2c3e50';
      for (let index = 0; index < 3; index += 1) {
        context.beginPath();
        context.arc(x + 26 + index * 26, top + 8, 4, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
      if (obstacle.steam > 0) {
        const steamX = x + obstacle.width / 2;
        for (let index = 0; index < 7; index += 1) {
          const progress = ((elapsed * 1.4 + index / 7) % 1);
          const y = FIELD.groundY - obstacle.height - progress * 150;
          const radius = 10 + progress * 18;
          context.fillStyle = `rgba(255,255,255,${0.75 * (1 - progress)})`;
          context.beginPath();
          context.arc(steamX + Math.sin((elapsed * 3 + index) * 2) * 10, y, radius, 0, Math.PI * 2);
          context.fill();
        }
      }
      if (obstacle.telegraph > 0) {
        text('!', x + obstacle.width / 2, top - 14, 30, PALETTE.alert, 'center');
      }
    } else if (obstacle.kind === 'haystack') {
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.ellipse(x + obstacle.width / 2, FIELD.groundY, obstacle.width / 2, obstacle.height, 0, Math.PI, 0);
      context.fill();
      context.strokeStyle = PALETTE.hayDark;
      context.lineWidth = 2;
      for (let index = -2; index <= 2; index += 1) {
        context.beginPath();
        context.moveTo(x + obstacle.width / 2 + index * 22, FIELD.groundY - 88);
        context.quadraticCurveTo(x + obstacle.width / 2 + index * 30, FIELD.groundY - 44, x + obstacle.width / 2 + index * 34, FIELD.groundY - 4);
        context.stroke();
      }
      if (world.turkey.hidden) drawHiddenTuft(x, obstacle.width);
      else {
        context.fillStyle = 'rgba(62, 39, 35, 0.85)';
        roundRect(x + obstacle.width / 2 - 62, FIELD.groundY - 118, 124, 22, 11);
        context.fill();
        text('HIDE! hold ↓', x + obstacle.width / 2, FIELD.groundY - 102, 13, PALETTE.cream, 'center');
      }
    }
  }

  function drawKnife(world, knife) {
    const x = knife.worldX - world.level.scroll;
    if (x < -80 || x > FIELD.width + 80) return;
    // The shadow on the ground telegraphs where it will land.
    const fall = Math.min(1, (knife.y + KNIFE.height) / (FIELD.groundY - KNIFE.height + KNIFE.height));
    context.fillStyle = `rgba(0,0,0,${0.12 + fall * 0.25})`;
    context.beginPath();
    context.ellipse(x + KNIFE.width / 2, FIELD.groundY + 4, 12 + fall * 12, 4 + fall * 2, 0, 0, Math.PI * 2);
    context.fill();
    const tilt = knife.landed ? 0.35 : Math.sin(knife.y * 0.01) * 0.08;
    context.save();
    context.translate(x + KNIFE.width / 2, knife.y + KNIFE.height / 2);
    context.rotate(tilt);
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(-5, -KNIFE.height / 2, 10, 22);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(-11, -KNIFE.height / 2 + 20);
    context.lineTo(11, -KNIFE.height / 2 + 20);
    context.lineTo(0, KNIFE.height / 2);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawPickup(world, pickup, elapsed) {
    const x = pickup.worldX - world.level.scroll;
    if (x < -80 || x > FIELD.width + 80) return;
    const bob = Math.sin(elapsed * 4 + pickup.bob) * 4;
    const y = pickup.y + bob;
    if (pickup.kind === 'corn') {
      context.fillStyle = '#ffd23f';
      context.beginPath();
      context.ellipse(x + 13, y + 13, 9, 13, 0.3, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d9a400';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x + 8, y + 4);
      context.lineTo(x + 8, y + 22);
      context.moveTo(x + 14, y + 2);
      context.lineTo(x + 14, y + 24);
      context.moveTo(x + 20, y + 4);
      context.lineTo(x + 20, y + 22);
      context.stroke();
      context.fillStyle = '#27ae60';
      context.beginPath();
      context.moveTo(x + 4, y + 22);
      context.lineTo(x + 13, y + 30);
      context.lineTo(x + 22, y + 22);
      context.closePath();
      context.fill();
    } else if (pickup.kind === 'feather') {
      context.fillStyle = '#f39c12';
      context.beginPath();
      context.ellipse(x + 15, y + 15, 7, 15, 0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d35400';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x + 8, y + 28);
      context.lineTo(x + 22, y + 2);
      context.stroke();
    } else {
      // A slice of pumpkin pie.
      context.fillStyle = '#d35400';
      context.beginPath();
      context.moveTo(x + 2, y + 26);
      context.lineTo(x + 32, y + 26);
      context.lineTo(x + 30, y + 8);
      context.closePath();
      context.fill();
      context.fillStyle = '#f5cba7';
      context.beginPath();
      context.moveTo(x + 2, y + 26);
      context.lineTo(x + 32, y + 26);
      context.lineTo(x + 30, y + 20);
      context.lineTo(x + 4, y + 20);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(x + 26, y + 12, 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawGate(world) {
    if (!world.level.gateSpawned) return;
    const x = world.level.gateWorldX - world.level.scroll;
    if (x < -260 || x > FIELD.width + 260) return;
    // An arch of trees and a wooden sign: the forest, and freedom.
    context.fillStyle = '#2e5d34';
    context.beginPath();
    context.arc(x - 40, FIELD.groundY - 190, 90, 0, Math.PI * 2);
    context.arc(x + 160, FIELD.groundY - 190, 90, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#3e7a44';
    context.beginPath();
    context.arc(x + 60, FIELD.groundY - 230, 110, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7d5230';
    context.fillRect(x - 10, FIELD.groundY - 190, 14, 190);
    context.fillRect(x + 116, FIELD.groundY - 190, 14, 190);
    context.fillStyle = '#a9743f';
    context.fillRect(x - 30, FIELD.groundY - 210, 180, 34);
    text('FOREST →', x + 60, FIELD.groundY - 186, 20, '#fff3d6', 'center');
  }

  // ---- HUD and panels ----------------------------------------------------

  function drawHeart(x, y, filled, size) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.font = `${size}px Verdana, sans-serif`;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(filled ? '♥' : '♡', x, y);
  }

  function drawHud(world, ui) {
    const meters = Math.floor(distanceMeters(world.level));
    context.fillStyle = 'rgba(43, 26, 18, 0.55)';
    roundRect(12, 10, FIELD.width - 24, 66, 12);
    context.fill();
    text(`Score ${Math.floor(world.score)}`, 28, 40, 26, PALETTE.cream);
    text(`${meters} m`, 28, 66, 18, PALETTE.muted);
    text(STAGES[world.stageIndex].name, FIELD.width / 2, 40, 24, PALETTE.cream, 'center');
    text(`Stage ${world.stageIndex + 1} of 3`, FIELD.width / 2, 66, 16, PALETTE.muted, 'center');
    for (let index = 0; index < world.lives; index += 1) drawHeart(FIELD.width - 160 + index * 30, 42, true, 26);
    for (let index = world.lives; index < 3; index += 1) drawHeart(FIELD.width - 160 + index * 30, 42, false, 26);
    text(`Corn ${world.corn}`, FIELD.width - 160, 68, 18, PALETTE.corn, 'left');

    // The farmer meter: how close he is, and how suspicious.
    const meterX = 28;
    const meterY = FIELD.height - 52;
    const meterWidth = 240;
    text('FARMER', meterX, meterY - 8, 15, PALETTE.cream);
    context.fillStyle = 'rgba(43, 26, 18, 0.6)';
    roundRect(meterX, meterY, meterWidth, 16, 8);
    context.fill();
    const suspicion = world.farmer.suspicion / 100;
    const color = suspicion < 0.5 ? '#27ae60' : suspicion < 0.8 ? '#f39c12' : '#e74c3c';
    context.fillStyle = color;
    if (suspicion > 0.02) {
      roundRect(meterX + 2, meterY + 2, (meterWidth - 4) * suspicion, 12, 6);
      context.fill();
    }
    // A marker shows the gap: right means he is far behind, left means close.
    const gapFraction = Math.min(1, world.farmer.gap / 600);
    context.fillStyle = '#fff3d6';
    context.beginPath();
    context.arc(meterX + 8 + gapFraction * (meterWidth - 16), meterY + 8, 6, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#3e2723';
    context.beginPath();
    context.arc(meterX + 8 + gapFraction * (meterWidth - 16), meterY + 8, 2.5, 0, Math.PI * 2);
    context.fill();
    text(world.farmer.mode === 'sprint' ? 'SPOTTED!' : world.farmer.mode === 'search' ? 'SEARCHING…' : world.turkey.hidden ? 'HIDDEN' : 'HUNTING', meterX + meterWidth + 14, meterY + 13, 15, PALETTE.cream);

    if (world.alertTimer > 0 && Math.floor(world.elapsed * 6) % 2 === 0) {
      text('SPOTTED! RUN!', FIELD.width / 2, 130, 40, PALETTE.alert, 'center', 'Georgia, serif');
    }
    if (world.banner) {
      context.fillStyle = 'rgba(43, 26, 18, 0.75)';
      const width = 560;
      roundRect((FIELD.width - width) / 2, 150, width, 58, 12);
      context.fill();
      text(world.banner.text, FIELD.width / 2, 190, 30, PALETTE.corn, 'center', 'Georgia, serif');
    }
    if (ui.muted) text('Muted (M)', FIELD.width - 28, FIELD.height - 40, 15, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt, titleColor, panelWidth = 640) {
    const height = 150 + lines.length * 34 + 64;
    const width = panelWidth;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, titleColor || PALETTE.cream, 'center', 'Georgia, serif');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * 34, 19, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.corn, 'center');
  }

  function drawTitle(world, ui) {
    drawPanel(
      "GOBBLE'S GREAT ESCAPE",
      [
        'Thanksgiving morning. The farmer is coming — and you are dinner.',
        'Run the farmyard, slip through the barn, dodge the kitchen oven,',
        'and reach the forest gate. Hide in the hay when he looks your way.',
        '',
        '← → speed up & slow down   •   SPACE / click jump   •   ↓ slide & hide',
        `Best escape: ${Math.floor(ui.best)} points`,
      ],
      'Press SPACE or click to start',
      undefined,
      700,
    );
    const rects = titleDifficultyRects();
    for (let index = 0; index < rects.length; index += 1) {
      const rect = rects[index];
      const selected = DIFFICULTY_KEYS[index] === ui.difficulty;
      context.fillStyle = selected ? PALETTE.corn : 'rgba(255,243,214,0.16)';
      roundRect(rect.x, rect.y, rect.width, rect.height, 10);
      context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = selected ? 3 : 1.5;
      context.stroke();
      text(`${index + 1} · ${DIFFICULTY[DIFFICULTY_KEYS[index]].label}`, rect.x + rect.width / 2, rect.y + 30, 19, selected ? PALETTE.text : PALETTE.cream, 'center');
    }
    text('M mute  •  P pause', FIELD.width / 2, PILL.y + PILL.height + 30, 15, PALETTE.muted, 'center');
  }

  function drawOver(world, ui) {
    const escaped = world.over === 'escaped';
    const meters = Math.floor(distanceMeters(world.level));
    const lines = [
      escaped ? 'You burst through the forest gate — free, and just in time.' : world.overReason === 'caught'
        ? 'The farmer caught up with you in the end.'
        : world.overReason === 'oven' ? 'The oven got you. Thanksgiving is off the menu.'
        : world.overReason === 'steam' ? 'A jet of oven steam did what the farmer could not.'
        : 'Too many carving knives. The farmer collects the pieces.',
      '',
      `Score ${Math.floor(world.score)}    •    Distance ${meters} m    •    Corn ${world.corn}`,
      `Stage reached: ${STAGES[world.stageIndex].name}    •    Best ${Math.floor(ui.best)}`,
    ];
    if (ui.newBest) lines.push('★ NEW BEST ESCAPE! ★');
    drawPanel(
      escaped ? 'ESCAPED TO THE FOREST!' : 'CAUGHT FOR DINNER!',
      lines,
      'Press SPACE or click to run again',
      escaped ? '#7dd87d' : '#ff8a7a',
    );
  }

  // ---- frame -------------------------------------------------------------

  function draw(world, ui) {
    const stageIndex = world.stageIndex;
    const stage = STAGES[stageIndex];
    const elapsed = world.elapsed;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = world.shake > 0 ? Math.sin(elapsed * 91) * world.shake * 14 : 0;
    const shakeY = world.shake > 0 ? Math.cos(elapsed * 83) * world.shake * 10 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);

    drawSky(stage);
    drawClouds(world.level.scroll, elapsed, stageIndex);
    drawFarLayer(world, stageIndex);
    drawGround(world, stageIndex);
    drawGate(world);
    for (const obstacle of world.level.obstacles) drawObstacle(world, obstacle, elapsed);
    for (const knife of world.level.knives) drawKnife(world, knife);
    for (const pickup of world.level.pickups) drawPickup(world, pickup, elapsed);
    drawFarmer(world.farmer, world.turkey.x, elapsed);
    drawTurkey(world.turkey, elapsed);

    if (ui.screen === SCREEN_TITLE) {
      drawHud(world, ui);
      drawTitle(world, ui);
    } else if (ui.screen === SCREEN_PLAY) {
      drawHud(world, ui);
    } else if (ui.screen === SCREEN_PAUSED) {
      drawHud(world, ui);
      drawPanel('Paused', ['The knives will wait for you. The farmer, mostly.'], 'Press P to keep running');
    } else if (ui.screen === SCREEN_OVER) {
      drawHud(world, ui);
      drawOver(world, ui);
    }
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const deviceX = (clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const deviceY = (clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
