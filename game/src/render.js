// render.js — draw the yard: sky, ground, the gap, the sky-line, every body, the
// cannon and the aim preview. One job: turn the world into a picture.
import { WORLD, PALETTE } from './config.js';
import { CANNON } from './launch.js';

function drawStar(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCircleBody(ctx, body) {
  const gradient = ctx.createRadialGradient(
    body.x - body.r * 0.35,
    body.y - body.r * 0.35,
    body.r * 0.1,
    body.x,
    body.y,
    body.r,
  );
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.25, body.color);
  gradient.addColorStop(1, '#222222');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // A spin marker so rotation reads.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(body.x, body.y);
  ctx.lineTo(body.x + Math.cos(body.angle) * body.r, body.y + Math.sin(body.angle) * body.r);
  ctx.stroke();
}

function drawBoxBody(ctx, body) {
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  const hw = body.w / 2;
  const hh = body.h / 2;
  ctx.fillStyle = body.color;
  ctx.fillRect(-hw, -hh, body.w, body.h);
  ctx.strokeStyle = body.label === 'plank' ? PALETTE.plankEdge : PALETTE.boxEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(-hw, -hh, body.w, body.h);
  // Wood grain: two lines along the length, plus end bolts.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-hw + 4, -hh / 3);
  ctx.lineTo(hw - 4, -hh / 3);
  ctx.moveTo(-hw + 4, hh / 3);
  ctx.lineTo(hw - 4, hh / 3);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sx * (hw - 6), 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBomb(ctx, body, time) {
  drawCircleBody(ctx, body);
  const fuseAngle = -Math.PI / 3 + Math.sin(time * 6) * 0.15;
  const fx = body.x + Math.cos(fuseAngle) * body.r;
  const fy = body.y + Math.sin(fuseAngle) * body.r;
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(body.x + Math.cos(fuseAngle) * (body.r - 4), body.y + Math.sin(fuseAngle) * (body.r - 4));
  ctx.lineTo(fx, fy);
  ctx.stroke();
  ctx.fillStyle = '#ffdd55';
  ctx.beginPath();
  ctx.arc(fx, fy, 3 + Math.sin(time * 20) * 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx) {
  const floorY = WORLD.floorTop;
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, floorY, WORLD.gapLeft, WORLD.height - floorY);
  ctx.fillRect(WORLD.gapRight, floorY, WORLD.width - WORLD.gapRight, WORLD.height - floorY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, floorY, WORLD.gapLeft, 10);
  ctx.fillRect(WORLD.gapRight, floorY, WORLD.width - WORLD.gapRight, 10);
  // The pit under the gap.
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(WORLD.gapLeft, floorY, WORLD.gapRight - WORLD.gapLeft, WORLD.height - floorY);
  ctx.fillStyle = '#2a1f14';
  ctx.fillRect(WORLD.gapLeft, WORLD.pitFloorTop, WORLD.gapRight - WORLD.gapLeft, WORLD.height - WORLD.pitFloorTop);
  // Grass tufts on the slabs.
  ctx.strokeStyle = '#4e9b47';
  ctx.lineWidth = 2;
  for (let x = 20; x < WORLD.gapLeft; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(x - 4, floorY - 9);
    ctx.moveTo(x + 5, floorY);
    ctx.lineTo(x + 8, floorY - 8);
    ctx.stroke();
  }
  for (let x = WORLD.gapRight + 20; x < WORLD.width; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, floorY);
    ctx.lineTo(x - 4, floorY - 9);
    ctx.moveTo(x + 5, floorY);
    ctx.lineTo(x + 8, floorY - 8);
    ctx.stroke();
  }
  // Gap warning chevrons.
  ctx.fillStyle = '#ffd93b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▼ GAP — BRIDGE IT ▼', (WORLD.gapLeft + WORLD.gapRight) / 2, floorY + 26);
}

function drawSkyline(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, WORLD.skylineY);
  ctx.lineTo(WORLD.width, WORLD.skylineY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('— SKY-LINE: stack anything above this line for +100 —', 16, WORLD.skylineY - 10);
  ctx.restore();
}

function drawCannon(ctx, aim) {
  const angle = aim ? Math.atan2(aim.y - CANNON.y, aim.x - CANNON.x) : -Math.PI / 4;
  ctx.save();
  ctx.translate(CANNON.x, CANNON.y);
  ctx.fillStyle = '#3d4451';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(angle);
  ctx.fillStyle = '#565e6d';
  ctx.fillRect(0, -11, 44, 22);
  ctx.fillStyle = '#2c313a';
  ctx.fillRect(38, -13, 8, 26);
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CANNON — click to fire', 8, CANNON.y + 48);
}

export function drawWorld(ctx, world, view) {
  const { width, height } = WORLD;
  ctx.save();
  if (view.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  }
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, width + 40, height + 40);
  // Sun and clouds.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [
    [220, 110, 1],
    [520, 70, 0.8],
    [820, 140, 0.9],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 26 * s, cy + 6, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 26 * s, cy + 6, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSkyline(ctx);
  drawGround(ctx);
  drawCannon(ctx, view.aim);
  // Aim trajectory dots.
  if (view.aimDots) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const dot of view.aimDots) {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bodies.
  for (const body of world.bodies) {
    if (body.static) continue;
    if (body.label === 'target') {
      drawStar(ctx, body.x, body.y, body.r + 4, body.knocked ? '#8a7d3a' : PALETTE.target);
      continue;
    }
    if (body.label === 'bomb') {
      drawBomb(ctx, body, world.time);
      continue;
    }
    if (body.kind === 'circle') drawCircleBody(ctx, body);
    else drawBoxBody(ctx, body);
  }
  // Drag line from a grabbed body to the mouse.
  if (view.drag) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(view.drag.bx, view.drag.by);
    ctx.lineTo(view.drag.mx, view.drag.my);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Slingshot band.
  if (view.slingshot) {
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(view.slingshot.gx, view.slingshot.gy);
    ctx.lineTo(view.slingshot.mx, view.slingshot.my);
    ctx.stroke();
  }
  world.effects.draw(ctx);
  ctx.restore();
  // Score banners (screen space, unshaken).
  ctx.textAlign = 'left';
  let bannerY = 92;
  for (const event of world.events.slice(-4)) {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(event.label, 18, bannerY + 2);
    ctx.fillStyle = '#ffe66d';
    ctx.fillText(event.label, 16, bannerY);
    bannerY += 28;
  }
}
