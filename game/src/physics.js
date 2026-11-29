// physics.js — the simulation step: gravity, motion, collisions, rest.
// One job: advance the whole sandbox by one fixed step.
import { PHYSICS } from './config.js';
import { applyGravity } from './gravity.js';
import { collidePair, resolveCollision } from './collision.js';

export function stepWorld(world, dt) {
  const bodies = world.bodies;
  for (const body of bodies) {
    applyGravity(body, world.gravity, dt);
  }
  for (const body of bodies) {
    if (body.static) continue;
    body.vx *= PHYSICS.airDrag;
    body.vy *= PHYSICS.airDrag;
    body.av *= PHYSICS.angularDrag;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.av * dt;
  }
  // A few solver passes so a stack of planks settles instead of sinking.
  for (let pass = 0; pass < PHYSICS.solverIterations; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        if (a.static && b.static) continue;
        const contact = collidePair(a, b);
        if (!contact) continue;
        const impact = resolveCollision(a, b, contact);
        if (impact > 260 && world.onImpact) {
          world.onImpact(a, b, impact, contact.px, contact.py);
        }
      }
    }
  }
  world.time += dt;
}
