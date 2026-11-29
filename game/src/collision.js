// collision.js — narrow-phase collision detection and impulse resolution.
// Circles, boxes and planks collide with each other; boxes use SAT so a stack of
// planks can stand. One job: find contacts and push bodies apart fairly.
import { PHYSICS } from './config.js';

function bodyCorners(box) {
  const c = Math.cos(box.angle);
  const s = Math.sin(box.angle);
  const hw = box.w / 2;
  const hh = box.h / 2;
  const local = [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
  return local.map(([lx, ly]) => ({
    x: box.x + lx * c - ly * s,
    y: box.y + lx * s + ly * c,
  }));
}

function boxAxes(box) {
  const c = Math.cos(box.angle);
  const s = Math.sin(box.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

function projectOnto(corners, axis) {
  let min = Infinity;
  let max = -Infinity;
  for (const p of corners) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function supportPoint(corners, dir) {
  let best = corners[0];
  let bestD = -Infinity;
  for (const p of corners) {
    const d = p.x * dir.x + p.y * dir.y;
    if (d > bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

// Circle vs circle. Returns a contact {nx, ny, penetration, px, py} or null.
export function circleVsCircle(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const distSq = dx * dx + dy * dy;
  const rSum = a.r + b.r;
  if (distSq >= rSum * rSum) return null;
  const dist = Math.sqrt(distSq) || 0.001;
  return {
    nx: dx / dist,
    ny: dy / dist,
    penetration: rSum - dist,
    px: a.x + (dx / dist) * a.r,
    py: a.y + (dy / dist) * a.r,
  };
}

// Circle vs box. The box is rotated; the closest point on the box decides.
export function circleVsBox(circle, box) {
  const c = Math.cos(-box.angle);
  const s = Math.sin(-box.angle);
  const dx = circle.x - box.x;
  const dy = circle.y - box.y;
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const hw = box.w / 2;
  const hh = box.h / 2;
  const clampedX = Math.max(-hw, Math.min(hw, lx));
  const clampedY = Math.max(-hh, Math.min(hh, ly));
  const inside = clampedX === lx && clampedY === ly;
  if (inside) {
    // Circle centre inside the box: push out along the smallest penetration axis.
    const pushLeft = lx + hw;
    const pushRight = hw - lx;
    const pushUp = ly + hh;
    const pushDown = hh - ly;
    const minPush = Math.min(pushLeft, pushRight, pushUp, pushDown);
    let nx = 0;
    let ny = 0;
    if (minPush === pushLeft) nx = -1;
    else if (minPush === pushRight) nx = 1;
    else if (minPush === pushUp) ny = -1;
    else ny = 1;
    const wc = Math.cos(box.angle);
    const ws = Math.sin(box.angle);
    return {
      nx: nx * wc - ny * ws,
      ny: nx * ws + ny * wc,
      penetration: minPush + circle.r,
      px: circle.x,
      py: circle.y,
    };
  }
  const ddx = lx - clampedX;
  const ddy = ly - clampedY;
  const distSq = ddx * ddx + ddy * ddy;
  if (distSq >= circle.r * circle.r) return null;
  const dist = Math.sqrt(distSq) || 0.001;
  const lnx = ddx / dist;
  const lny = ddy / dist;
  const wc = Math.cos(box.angle);
  const ws = Math.sin(box.angle);
  const wx = box.x + clampedX * wc - clampedY * ws;
  const wy = box.y + clampedX * ws + clampedY * wc;
  return {
    nx: lnx * wc - lny * ws,
    ny: lnx * ws + lny * wc,
    penetration: circle.r - dist,
    px: wx,
    py: wy,
  };
}

// Box vs box with the separating axis theorem. Returns a contact or null.
export function boxVsBox(a, b) {
  const cornersA = bodyCorners(a);
  const cornersB = bodyCorners(b);
  const axes = [...boxAxes(a), ...boxAxes(b)];
  let minOverlap = Infinity;
  let bestAxis = null;
  for (const axis of axes) {
    const pa = projectOnto(cornersA, axis);
    const pb = projectOnto(cornersB, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestAxis = axis;
    }
  }
  // Make the normal point from A to B.
  let nx = bestAxis.x;
  let ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  // Contact point: the middle of the overlap along the tangent, at the average
  // depth along the normal. Averaging the raw support points would put the
  // contact at a far corner (a floor's edge under a small box), which inflates
  // the spin term and swallows the impulse — a stack would sink through.
  const tx = -ny;
  const ty = nx;
  const interval = (corners) => {
    let min = Infinity;
    let max = -Infinity;
    for (const p of corners) {
      const d = p.x * tx + p.y * ty;
      if (d < min) min = d;
      if (d > max) max = d;
    }
    return { min, max };
  };
  const ia = interval(cornersA);
  const ib = interval(cornersB);
  const overlapMin = Math.max(ia.min, ib.min);
  const overlapMax = Math.min(ia.max, ib.max);
  const supportA = supportPoint(cornersA, { x: nx, y: ny });
  const supportB = supportPoint(cornersB, { x: -nx, y: -ny });
  const normalCoord = ((supportA.x * nx + supportA.y * ny) + (supportB.x * nx + supportB.y * ny)) / 2;
  const tangentCoord =
    overlapMax >= overlapMin ? (overlapMin + overlapMax) / 2 : (supportA.x * tx + supportA.y * ty + (supportB.x * tx + supportB.y * ty)) / 2;
  return {
    nx,
    ny,
    penetration: minOverlap,
    px: nx * normalCoord + tx * tangentCoord,
    py: ny * normalCoord + ty * tangentCoord,
  };
}

export function collidePair(a, b) {
  if (a.kind === 'circle' && b.kind === 'circle') return circleVsCircle(a, b);
  if (a.kind === 'circle' && b.kind === 'box') {
    const c = circleVsBox(a, b);
    return c ? { ...c, nx: -c.nx, ny: -c.ny } : null;
  }
  if (a.kind === 'box' && b.kind === 'circle') return circleVsBox(b, a);
  return boxVsBox(a, b);
}

function cross2D(omega, rx, ry) {
  return { x: -omega * ry, y: omega * rx };
}

// Push two bodies apart along the contact normal and trade velocity, with spin
// and friction, so a dropped plank tumbles and a stack settles instead of jittering.
export function resolveCollision(a, b, contact) {
  const { nx, ny, penetration, px, py } = contact;
  const invMass = a.invMass + b.invMass;
  if (invMass === 0) return 0;
  // Positional correction: split the overlap by inverse mass.
  const correction = Math.max(penetration - PHYSICS.slop, 0) * PHYSICS.positionCorrection / invMass;
  a.x -= nx * correction * a.invMass;
  a.y -= ny * correction * a.invMass;
  b.x += nx * correction * b.invMass;
  b.y += ny * correction * b.invMass;

  const rax = px - a.x;
  const ray = py - a.y;
  const rbx = px - b.x;
  const rby = py - b.y;
  const va = cross2D(a.av, rax, ray);
  const vb = cross2D(b.av, rbx, rby);
  const rvx = b.vx + vb.x - (a.vx + va.x);
  const rvy = b.vy + vb.y - (a.vy + va.y);
  const vn = rvx * nx + rvy * ny;
  if (vn > 0) return 0;
  const restitution = Math.min(a.rest, b.rest);
  const raCrossN = rax * ny - ray * nx;
  const rbCrossN = rbx * ny - rby * nx;
  const denom =
    invMass +
    a.invInertia * raCrossN * raCrossN +
    b.invInertia * rbCrossN * rbCrossN;
  const impulse = (-(1 + restitution) * vn) / denom;
  const ix = impulse * nx;
  const iy = impulse * ny;
  a.vx -= ix * a.invMass;
  a.vy -= iy * a.invMass;
  a.av -= a.invInertia * (rax * iy - ray * ix);
  b.vx += ix * b.invMass;
  b.vy += iy * b.invMass;
  b.av += b.invInertia * (rbx * iy - rby * ix);

  // Friction along the tangent, capped by the normal impulse.
  const tx = -ny;
  const ty = nx;
  const rvTx = b.vx + cross2D(b.av, rbx, rby).x - (a.vx + cross2D(a.av, rax, ray).x);
  const rvTy = b.vy + cross2D(b.av, rbx, rby).y - (a.vy + cross2D(a.av, rax, ray).y);
  const vt = rvTx * tx + rvTy * ty;
  const friction = Math.sqrt(a.fric * b.fric);
  const raCrossT = rax * ty - ray * tx;
  const rbCrossT = rbx * ty - rby * tx;
  const denomT =
    invMass +
    a.invInertia * raCrossT * raCrossT +
    b.invInertia * rbCrossT * rbCrossT;
  let jt = -vt / denomT;
  const maxFriction = friction * impulse;
  jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
  a.vx -= jt * tx * a.invMass;
  a.vy -= jt * ty * a.invMass;
  a.av -= a.invInertia * (rax * (jt * ty) - ray * (jt * tx));
  b.vx += jt * tx * b.invMass;
  b.vy += jt * ty * b.invMass;
  b.av += b.invInertia * (rbx * (jt * ty) - rby * (jt * tx));
  return Math.abs(vn);
}
