// stack.js — build structures to knock down: towers, pyramids, walls and bridges.
// One job: turn a few spawn calls into a stack the player can topple.
import { spawnBox, spawnPlank, spawnStaticPlank, spawnTarget, spawnBall } from './spawn.js';
import { mulberry32 } from './random.js';

export function buildTower(world, baseX, baseY, floors = 5) {
  const random = mulberry32(20261129);
  const bodies = [];
  const box = 46;
  for (let floor = 0; floor < floors; floor++) {
    const y = baseY - box / 2 - floor * box;
    const count = floor % 2 === 0 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const x = baseX + (i - (count - 1) / 2) * (box + 2);
      bodies.push(spawnBox(x, y, box, random));
    }
    if (floor % 2 === 1) {
      bodies.push(spawnPlank(baseX, y - box / 2 - 8, 170, 0));
    }
  }
  const topY = baseY - floors * box - 60;
  bodies.push(spawnTarget(baseX - 60, topY));
  bodies.push(spawnTarget(baseX, topY - 8));
  bodies.push(spawnTarget(baseX + 60, topY));
  for (const body of bodies) world.addBody(body);
  return bodies;
}

export function buildPyramid(world, baseX, baseY, rows = 4) {
  const bodies = [];
  const size = 44;
  for (let row = 0; row < rows; row++) {
    const count = rows - row;
    for (let i = 0; i < count; i++) {
      const x = baseX + (i - (count - 1) / 2) * (size + 2);
      const y = baseY - size / 2 - row * (size + 1);
      bodies.push(spawnBox(x, y, size));
    }
  }
  bodies.push(spawnTarget(baseX, baseY - rows * (size + 1) - 40));
  for (const body of bodies) world.addBody(body);
  return bodies;
}

export function buildWall(world, baseX, baseY, columns = 6, rows = 4) {
  const bodies = [];
  const size = 44;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      bodies.push(spawnBox(baseX + col * (size + 2), baseY - size / 2 - row * (size + 1), size));
    }
  }
  for (const body of bodies) world.addBody(body);
  return bodies;
}

export function buildBridge(world, gapLeft, gapRight, floorTop) {
  // A deck across the gap with an approach ramp on each side: a ball rolling on
  // the floor cannot climb the deck's 16px edge, so the ramps lift it up onto it.
  // The deck is long enough that both ends rest on the slabs.
  const bodies = [];
  const midX = (gapLeft + gapRight) / 2;
  // The deck is heavy timber so a rolling ball crosses it instead of shoving
  // it aside; the ramps are fixed supports, like the ground they stand on.
  // Each ramp's high end meets the deck's corner exactly: any overlap with the
  // deck wedges the deck down into the slabs instead of letting it rest.
  bodies.push(spawnPlank(midX, floorTop - 8, 220, 0, 6));
  bodies.push(spawnStaticPlank(gapLeft - 51, floorTop - 8, 46, -0.38));
  // The exit ramp's high end tucks under the deck's right end, below deck-top
  // level: flush with the deck it would stand 8px proud of it and stop the ball.
  bodies.push(spawnStaticPlank(gapRight + 55, floorTop, 46, 0.38));
  for (const body of bodies) world.addBody(body);
  return bodies;
}

export function buildStarterScene(world) {
  buildTower(world, 900, 640, 4);
  buildPyramid(world, 420, 640, 3);
  world.addBody(spawnBall(180, 500, 26, mulberry32(7)));
  world.addBody(spawnBall(240, 420, 18, mulberry32(8)));
}
