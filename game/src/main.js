// main.js — boot the game: build the world, wire input, HUD and title, run the loop,
// and stage the demo scenes the screenshots show. One job: start everything.
import { WORLD, PHYSICS } from './config.js';
import { createSandbox } from './sandbox.js';
import { stepWorld } from './physics.js';
import { createEffects } from './effects.js';
import { createSound } from './sound.js';
import { drawWorld } from './render.js';
import { attachInput } from './input.js';
import { bindHud } from './hud.js';
import { bindTitle } from './title.js';
import { checkGoals } from './goals.js';
import { buildTower, buildPyramid, buildBridge, buildStarterScene } from './stack.js';
import { launchCannonBall } from './launch.js';
import { spawnBall } from './spawn.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const world = createSandbox();
const effects = createEffects();
const sound = createSound();
world.effects = effects;
const view = { aim: null, aimDots: null, drag: null, slingshot: null, shake: 0 };

// Bombs explode on a hard hit or when their fuse runs out.
function explodeBomb(bomb) {
  const radius = 260;
  for (const body of world.bodies) {
    if (body.static || body === bomb) continue;
    const dx = body.x - bomb.x;
    const dy = body.y - bomb.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < radius) {
      const push = (1 - dist / radius) * 900;
      body.vx += (dx / dist) * push;
      body.vy += (dy / dist) * push - 150;
      body.av += (Math.random() - 0.5) * 12;
    }
  }
  effects.explosion(bomb.x, bomb.y);
  sound.boom();
  world.removeBody(bomb);
  world.addScore(10, 'BOOM +10');
}

// Loud collisions thock, shake the view and throw sparks.
world.onImpact = function onImpact(a, b, impact, px, py) {
  if (impact < 260) return;
  sound.thock(impact, Math.max(a.r ?? a.w ?? 40, b.r ?? b.w ?? 40));
  effects.impact(px, py, impact);
  if (a.label === 'bomb' || b.label === 'bomb') {
    const bomb = a.label === 'bomb' ? a : b;
    explodeBomb(bomb);
  }
};

const actions = {
  reset() {
    world.resetSandbox();
    buildStarterScene(world);
  },
  buildTower() {
    buildTower(world, 900, WORLD.floorTop, 5);
  },
  buildPyramid() {
    buildPyramid(world, 420, WORLD.floorTop, 4);
  },
  buildBridge() {
    buildBridge(world, WORLD.gapLeft, WORLD.gapRight, WORLD.floorTop);
  },
  startScene(scene) {
    world.resetSandbox();
    if (scene === 'sandbox') {
      buildStarterScene(world);
    } else if (scene === 'tower') {
      buildTower(world, 900, WORLD.floorTop, 5);
      buildPyramid(world, 420, WORLD.floorTop, 3);
    } else if (scene === 'bridge') {
      buildBridge(world, WORLD.gapLeft, WORLD.gapRight, WORLD.floorTop);
      // Spawned low and fast: it lands softly, keeps its speed, and has the
      // energy to climb the ramp and roll across the deck.
      const ball = spawnBall(250, 600, 24, mulberry32(11));
      ball.startedLeft = true;
      ball.vx = 520;
      world.addBody(ball);
    } else if (scene === 'launch') {
      buildPyramid(world, 950, WORLD.floorTop, 4);
    }
  },
};

const stubUi = {
  onTool() {},
  onGravity() {},
  onPause() {},
  onMute() {},
  onReset() {},
};
const input = attachInput(canvas, world, view, sound, stubUi);
const ui = bindHud(world, view, sound, input, actions);
input.setUi(ui);
const title = bindTitle(actions, sound);

// Demo scenes from the URL (?scene=tower, ?scene=bridge, ?scene=launch, ?scene=title)
// stage the exact moment the screenshots capture: a tower mid-collapse, a ball
// rolling over a fresh bridge, a cannon shot about to smash a pyramid.
const params = new URLSearchParams(window.location.search);
const scene = params.get('scene') || 'title';
if (scene === 'title') {
  actions.reset();
  title.show();
} else if (scene === 'tower') {
  title.hide();
  actions.startScene('tower');
  // A cannonball is already on its way when the screenshot lands.
  setTimeout(() => {
    launchCannonBall(world, 880, 420);
    world.stats.launched++;
    sound.whoosh();
  }, 400);
} else if (scene === 'bridge') {
  title.hide();
  actions.startScene('bridge');
} else if (scene === 'launch') {
  title.hide();
  actions.startScene('launch');
  setTimeout(() => {
    launchCannonBall(world, 950, 380);
    world.stats.launched++;
    sound.whoosh();
  }, 900);
} else {
  title.hide();
  actions.startScene('sandbox');
}
window.__gravityYard = { world, scene };

let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  const frameSeconds = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  if (world.running && !title.visible()) {
    accumulator += frameSeconds;
    const step = PHYSICS.stepSeconds;
    let guard = 0;
    while (accumulator >= step && guard < 8) {
      input.applyDrag(step);
      for (let sub = 0; sub < PHYSICS.substeps; sub++) {
        stepWorld(world, step / PHYSICS.substeps);
      }
      // Bomb fuses tick down; a spent fuse blows up where the bomb sits.
      for (const body of [...world.bodies]) {
        if (body.label === 'bomb' && body.fuse !== undefined) {
          body.fuse -= step;
          if (body.fuse <= 0) explodeBomb(body);
        }
      }
      checkGoals(world, effects, sound);
      accumulator -= step;
      guard++;
    }
    effects.update(frameSeconds);
  }
  view.shake = effects.shake;
  drawWorld(ctx, world, view);
  ui.tick();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
