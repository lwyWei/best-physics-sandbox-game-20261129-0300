// goals.js — challenges beyond free play: knock the targets down, stack above the
// sky-line, and roll a ball across the gap. One job: watch the world and pay out.
import { WORLD } from './config.js';

export function checkGoals(world, effects, sound) {
  // Knockdown: a star target counts when it has been shoved off its perch.
  for (const body of world.bodies) {
    if (!body.target || body.knocked) continue;
    const moved = Math.hypot(body.x - body.homeX, body.y - body.homeY);
    const fell = body.y > body.homeY + 60;
    if (moved > 70 || fell) {
      body.knocked = true;
      world.stats.knocked++;
      world.addScore(150, 'TARGET DOWN +150');
      effects.burst(body.x, body.y, '#ffd93b', 26);
      sound.chime();
      if (world.bodies.filter((b) => b.target && !b.knocked).length === 0) {
        world.addScore(500, 'ALL TARGETS DOWN +500');
        effects.burst(640, 300, '#ffd93b', 60);
        sound.fanfare();
      }
    }
  }
  // Skyline: any free body whose centre rises above the dashed line.
  for (const body of world.bodies) {
    if (body.static || body.skyHigh || body.label === 'bomb') continue;
    if (body.y < WORLD.skylineY) {
      body.skyHigh = true;
      world.stats.skyHigh++;
      world.addScore(100, 'SKY HIGH +100');
      effects.burst(body.x, body.y, '#7fe0ff', 18);
      sound.chime();
    }
  }
  // Bridge: a ball that rolls from the left slab to the right one without falling in.
  for (const body of world.bodies) {
    if (body.kind !== 'circle' || body.label !== 'ball' || body.crossed) continue;
    if (body.x > WORLD.gapRight + 30 && body.y < WORLD.floorTop - 10 && body.startedLeft) {
      body.crossed = true;
      world.stats.crossed++;
      world.addScore(300, 'BRIDGE CROSSED +300');
      effects.burst(body.x, body.y, '#2ecc71', 30);
      sound.fanfare();
    }
    if (body.x < WORLD.gapLeft - 40) body.startedLeft = true;
  }
}

export function goalsSummary(world) {
  const targets = world.bodies.filter((b) => b.target);
  const left = targets.filter((b) => !b.knocked).length;
  return {
    targetsLeft: left,
    targetsTotal: targets.length,
    skyHigh: world.stats.skyHigh,
    crossed: world.stats.crossed,
  };
}
