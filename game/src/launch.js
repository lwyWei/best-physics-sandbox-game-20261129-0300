// launch.js — fire things: the cannon in the corner and the slingshot drag.
// One job: turn a player's aim into a flying body.
import { spawnBall, spawnBomb } from './spawn.js';

export const CANNON = { x: 70, y: 590 };

export function cannonMuzzle(aimX, aimY) {
  const dx = aimX - CANNON.x;
  const dy = aimY - CANNON.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { nx: dx / dist, ny: dy / dist, dist };
}

// Fire a ball from the cannon toward (aimX, aimY). Speed grows with aim distance.
export function launchCannonBall(world, aimX, aimY, power = 1) {
  const { nx, ny, dist } = cannonMuzzle(aimX, aimY);
  const speed = Math.min(1150, 420 + dist * 0.9) * power;
  const ball = spawnBall(CANNON.x + nx * 34, CANNON.y + ny * 34, 22);
  ball.vx = nx * speed;
  ball.vy = ny * speed;
  world.addBody(ball);
  return { ball, speed };
}

export function launchCannonBomb(world, aimX, aimY) {
  const { nx, ny } = cannonMuzzle(aimX, aimY);
  const bomb = spawnBomb(CANNON.x + nx * 34, CANNON.y + ny * 34);
  bomb.vx = nx * 800;
  bomb.vy = ny * 800;
  world.addBody(bomb);
  return bomb;
}

// Slingshot: the player drags a body back from its grab point; releasing flings it
// away from the drag with a speed proportional to the stretch.
export function slingshotVelocity(grabX, grabY, releaseX, releaseY) {
  const dx = grabX - releaseX;
  const dy = grabY - releaseY;
  const stretch = Math.hypot(dx, dy);
  if (stretch < 12) return null;
  const power = Math.min(900, stretch * 6);
  return { vx: (dx / stretch) * power, vy: (dy / stretch) * power, power };
}

// Dots along a cannon shot's path, for the aim preview.
export function trajectoryDots(aimX, aimY, gravity, steps = 14) {
  const { nx, ny, dist } = cannonMuzzle(aimX, aimY);
  const speed = Math.min(1150, 420 + dist * 0.9);
  let x = CANNON.x + nx * 34;
  let y = CANNON.y + ny * 34;
  let vx = nx * speed;
  let vy = ny * speed;
  const dt = 1 / 30;
  const dots = [];
  for (let i = 0; i < steps; i++) {
    vy += gravity.y * dt;
    vx += gravity.x * dt;
    x += vx * dt;
    y += vy * dt;
    dots.push({ x, y });
    if (y > 640) break;
  }
  return dots;
}
