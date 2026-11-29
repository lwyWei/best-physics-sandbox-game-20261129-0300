// gravity.js — gravity is a vector the player can change. One job: gravity modes
// and applying gravity to a body each step.
import { GRAVITY_MODES, GRAVITY_ORDER } from './config.js';

export function gravityForMode(mode) {
  return GRAVITY_MODES[mode] ?? GRAVITY_MODES.earth;
}

export function nextGravityMode(mode) {
  const i = GRAVITY_ORDER.indexOf(mode);
  return GRAVITY_ORDER[(i + 1) % GRAVITY_ORDER.length];
}

export function applyGravity(body, gravity, dt) {
  if (body.static) return;
  body.vy += gravity.y * dt;
  body.vx += gravity.x * dt;
}

export function flipGravity(world) {
  world.gravity.y = -world.gravity.y;
  world.gravity.x = -world.gravity.x;
}
