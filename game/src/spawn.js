// spawn.js — make physics objects: balls, boxes, planks, bombs and star targets.
// One job: build a body with the right mass, spin resistance and look.
import { MATERIALS, PALETTE } from './config.js';
import { pick } from './random.js';

let nextId = 1;

function inertiaFor(body) {
  if (body.kind === 'circle') return 0.5 * body.mass * body.r * body.r;
  return (body.mass * (body.w * body.w + body.h * body.h)) / 12;
}

function finish(body, material) {
  body.id = nextId++;
  body.rest = material.restitution;
  body.fric = material.friction;
  body.invMass = body.static ? 0 : 1 / body.mass;
  const inertia = inertiaFor(body);
  body.invInertia = body.static || inertia === 0 ? 0 : 1 / inertia;
  body.angle = body.angle ?? 0;
  body.av = body.av ?? 0;
  body.vx = body.vx ?? 0;
  body.vy = body.vy ?? 0;
  return body;
}

export function spawnBall(x, y, radius = 22, random = Math.random) {
  const material = MATERIALS.ball;
  const mass = material.density * Math.PI * radius * radius / 1000;
  return finish(
    {
      kind: 'circle',
      x,
      y,
      r: radius,
      mass,
      color: pick(random, PALETTE.ball),
      label: 'ball',
    },
    material,
  );
}

export function spawnBox(x, y, size = 46, random = Math.random) {
  const material = MATERIALS.box;
  const mass = material.density * size * size / 1000;
  return finish(
    {
      kind: 'box',
      x,
      y,
      w: size,
      h: size,
      mass,
      color: PALETTE.box,
      label: 'box',
    },
    material,
  );
}

export function spawnPlank(x, y, length = 120, angle = 0, densityScale = 1) {
  const material = MATERIALS.plank;
  const mass = (material.density * length * 16) / 1000 * densityScale;
  return finish(
    {
      kind: 'box',
      x,
      y,
      w: length,
      h: 16,
      angle,
      mass,
      color: PALETTE.plank,
      label: 'plank',
    },
    material,
  );
}

export function spawnBomb(x, y) {
  const material = MATERIALS.bomb;
  return finish(
    {
      kind: 'circle',
      x,
      y,
      r: 20,
      mass: 1.5,
      color: PALETTE.bomb,
      label: 'bomb',
      fuse: 1.2,
    },
    material,
  );
}

export function spawnTarget(x, y) {
  const material = MATERIALS.target;
  return finish(
    {
      kind: 'circle',
      x,
      y,
      r: 20,
      mass: 0.6,
      color: PALETTE.target,
      label: 'target',
      target: true,
      homeX: x,
      homeY: y,
      knocked: false,
    },
    material,
  );
}

// A static plank: a bridge support or ramp that never moves, like the ground.
export function spawnStaticPlank(x, y, length, angle) {
  return finish(
    {
      kind: 'box',
      x,
      y,
      w: length,
      h: 16,
      angle,
      mass: 0,
      static: true,
      color: PALETTE.plank,
      label: 'plank',
    },
    MATERIALS.plank,
  );
}

// A static box: the floor, the walls, the pit. It never moves.
export function spawnStaticBox(x, y, w, h, label = 'ground') {
  return finish(
    {
      kind: 'box',
      x,
      y,
      w,
      h,
      mass: 0,
      static: true,
      color: PALETTE.ground,
      label,
    },
    MATERIALS.box,
  );
}
