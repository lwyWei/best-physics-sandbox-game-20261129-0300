// input.js — mouse and keyboard: grab and drag bodies, spawn parts, erase, fire the
// cannon, slingshot a body. One job: turn player gestures into sandbox actions.
import { spawnBall, spawnBox, spawnPlank, spawnBomb } from './spawn.js';
import { launchCannonBall, launchCannonBomb, slingshotVelocity, trajectoryDots } from './launch.js';
import { nextGravityMode } from './gravity.js';

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function bodyAt(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const body = world.bodies[i];
    if (body.static) continue;
    if (body.kind === 'circle') {
      if (Math.hypot(x - body.x, y - body.y) <= body.r + 4) return body;
    } else {
      const c = Math.cos(-body.angle);
      const s = Math.sin(-body.angle);
      const lx = (x - body.x) * c - (y - body.y) * s;
      const ly = (x - body.x) * s + (y - body.y) * c;
      if (Math.abs(lx) <= body.w / 2 + 4 && Math.abs(ly) <= body.h / 2 + 4) return body;
    }
  }
  return null;
}

export function attachInput(canvas, world, view, sound, ui) {
  // The HUD is bound after input, so the ui object is swapped in once it exists.
  let uiRef = ui;
  const state = {
    tool: 'grab',
    dragging: null,
    dragOffset: { x: 0, y: 0 },
    slingshot: null,
    mouse: { x: 0, y: 0, down: false },
  };

  canvas.addEventListener('pointerdown', (event) => {
    sound.ensure();
    const p = canvasPoint(canvas, event);
    state.mouse = { x: p.x, y: p.y, down: true };
    if (state.tool === 'ball') {
      const ball = world.addBody(spawnBall(p.x, p.y, 22));
      if (ball) sound.pop();
    } else if (state.tool === 'box') {
      const box = world.addBody(spawnBox(p.x, p.y, 46));
      if (box) sound.pop();
    } else if (state.tool === 'plank') {
      const plank = world.addBody(spawnPlank(p.x, p.y, 120, 0));
      if (plank) sound.pop();
    } else if (state.tool === 'bomb') {
      const bomb = world.addBody(spawnBomb(p.x, p.y));
      if (bomb) sound.pop();
    } else if (state.tool === 'erase') {
      const hit = bodyAt(world, p.x, p.y);
      if (hit) {
        world.removeBody(hit);
        sound.pop();
      }
    } else if (state.tool === 'cannon') {
      launchCannonBall(world, p.x, p.y);
      world.stats.launched++;
      sound.whoosh();
    } else if (state.tool === 'cannonBomb') {
      launchCannonBomb(world, p.x, p.y);
      world.stats.launched++;
      sound.whoosh();
    } else if (state.tool === 'slingshot') {
      const hit = bodyAt(world, p.x, p.y);
      if (hit) state.slingshot = { body: hit, gx: hit.x, gy: hit.y };
    } else {
      // Grab: drag the body with a spring.
      const hit = bodyAt(world, p.x, p.y);
      if (hit) {
        state.dragging = hit;
        state.dragOffset = { x: hit.x - p.x, y: hit.y - p.y };
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(canvas, event);
    state.mouse = { x: p.x, y: p.y, down: state.mouse.down };
    view.aim = state.tool === 'cannon' || state.tool === 'cannonBomb' ? p : null;
    view.aimDots =
      state.tool === 'cannon' && p.y < 640 ? trajectoryDots(p.x, p.y, world.gravity) : null;
    if (state.dragging) {
      view.drag = { bx: state.dragging.x, by: state.dragging.y, mx: p.x, my: p.y };
    }
    if (state.slingshot) {
      view.slingshot = { gx: state.slingshot.gx, gy: state.slingshot.gy, mx: p.x, my: p.y };
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    const p = canvasPoint(canvas, event);
    state.mouse.down = false;
    view.drag = null;
    view.slingshot = null;
    if (state.slingshot) {
      const v = slingshotVelocity(state.slingshot.gx, state.slingshot.gy, p.x, p.y);
      if (v) {
        state.slingshot.body.vx = v.vx;
        state.slingshot.body.vy = v.vy;
        state.slingshot.body.av = (Math.random() - 0.5) * 4;
        world.stats.launched++;
        sound.whoosh();
      }
      state.slingshot = null;
    }
    state.dragging = null;
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse.down = false;
    view.aim = null;
    view.aimDots = null;
    view.drag = null;
    view.slingshot = null;
    state.dragging = null;
    state.slingshot = null;
  });

  // The grab spring runs every frame: pull the held body toward the mouse.
  state.applyDrag = function applyDrag(dt) {
    if (!state.dragging) return;
    const body = state.dragging;
    const targetX = state.mouse.x + state.dragOffset.x;
    const targetY = state.mouse.y + state.dragOffset.y;
    const k = 60;
    body.vx += (targetX - body.x) * k * dt;
    body.vy += (targetY - body.y) * k * dt;
    body.vx *= 0.9;
    body.vy *= 0.9;
  };

  state.setUi = function setUi(nextUi) {
    uiRef = nextUi;
  };

  state.setTool = function setTool(tool) {
    state.tool = tool;
    state.dragging = null;
    state.slingshot = null;
    view.aim = null;
    view.aimDots = null;
    view.drag = null;
    view.slingshot = null;
    uiRef.onTool(tool);
  };

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'BUTTON')) {
      if (event.key !== ' ') return;
    }
    const keys = {
      1: 'grab',
      2: 'ball',
      3: 'box',
      4: 'plank',
      5: 'bomb',
      6: 'erase',
      7: 'cannon',
      8: 'cannonBomb',
      9: 'slingshot',
    };
    if (keys[event.key]) {
      state.setTool(keys[event.key]);
    } else if (event.key === 'g' || event.key === 'G') {
      world.setGravityMode(nextGravityMode(world.gravityMode));
      sound.pop();
      uiRef.onGravity(world.gravityMode);
    } else if (event.key === 'c' || event.key === 'C') {
      world.clearSandbox();
      sound.pop();
    } else if (event.key === 'r' || event.key === 'R') {
      uiRef.onReset();
    } else if (event.key === ' ') {
      event.preventDefault();
      world.running = !world.running;
      uiRef.onPause(world.running);
    } else if (event.key === 'm' || event.key === 'M') {
      sound.muted = !sound.muted;
      uiRef.onMute(sound.muted);
    }
  });

  return state;
}
