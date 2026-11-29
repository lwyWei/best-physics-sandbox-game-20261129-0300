// sandbox.js — the sandbox itself: the world, its bodies, score and resets.
// One job: hold the state every other module reads and writes.
import { WORLD, GRAVITY_MODES } from './config.js';
import { gravityForMode } from './gravity.js';
import { spawnStaticBox } from './spawn.js';

export function createSandbox() {
  const world = {
    bodies: [],
    gravity: { ...GRAVITY_MODES.earth },
    gravityMode: 'earth',
    time: 0,
    score: 0,
    running: true,
    muted: false,
    onImpact: null,
    events: [],
    stats: { spawned: 0, launched: 0, knocked: 0, crossed: 0, skyHigh: 0 },
  };
  // Floor in two slabs with a gap to bridge, a pit floor under the gap, and walls.
  const floorY = WORLD.floorTop;
  world.addBody = function addBody(body) {
    if (world.bodies.length >= WORLD.maxBodies) return null;
    world.bodies.push(body);
    if (!body.static) world.stats.spawned++;
    return body;
  };
  world.removeBody = function removeBody(body) {
    const i = world.bodies.indexOf(body);
    if (i >= 0) world.bodies.splice(i, 1);
  };
  world.clearSandbox = function clearSandbox() {
    world.bodies = world.bodies.filter((b) => b.static);
    world.score = 0;
    world.stats = { spawned: 0, launched: 0, knocked: 0, crossed: 0, skyHigh: 0 };
    world.events = [];
  };
  world.resetSandbox = function resetSandbox() {
    world.clearSandbox();
    world.gravityMode = 'earth';
    world.gravity = { ...GRAVITY_MODES.earth };
  };
  world.objectCount = function objectCount() {
    return world.bodies.filter((b) => !b.static).length;
  };
  world.addScore = function addScore(points, label) {
    world.score += points;
    world.events.push({ label, points, at: world.time });
    if (world.events.length > 6) world.events.shift();
  };
  world.setGravityMode = function setGravityMode(mode) {
    world.gravityMode = mode;
    world.gravity = { ...gravityForMode(mode) };
  };

  const leftFloorWidth = WORLD.gapLeft;
  const rightFloorX = WORLD.gapRight;
  const rightFloorWidth = WORLD.width - WORLD.gapRight;
  world.addBody(spawnStaticBox(leftFloorWidth / 2, floorY + 40, leftFloorWidth, 80, 'ground'));
  world.addBody(spawnStaticBox(rightFloorX + rightFloorWidth / 2, floorY + 40, rightFloorWidth, 80, 'ground'));
  world.addBody(spawnStaticBox(WORLD.width / 2, WORLD.pitFloorTop + 10, WORLD.width, 20, 'pit'));
  world.addBody(spawnStaticBox(-10, WORLD.height / 2, 20, WORLD.height, 'wall'));
  world.addBody(spawnStaticBox(WORLD.width + 10, WORLD.height / 2, 20, WORLD.height, 'wall'));
  return world;
}
