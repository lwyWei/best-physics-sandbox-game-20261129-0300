// effects.js — particles, impact flashes and screen shake: the feedback that makes
// weight and force visible. One job: short-lived visual effects.
import { mulberry32 } from './random.js';

export function createEffects() {
  const effects = {
    particles: [],
    shake: 0,
    flashes: [],
  };
  effects.burst = function burst(x, y, color, count = 16, speed = 260) {
    const random = mulberry32((Math.random() * 1e9) | 0);
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      effects.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0.5 + random() * 0.5,
        age: 0,
        size: 2 + random() * 4,
        color,
      });
    }
  };
  effects.impact = function impact(x, y, strength) {
    const count = Math.min(22, 4 + Math.floor(strength / 60));
    effects.burst(x, y, '#ffffff', count, 180);
    effects.shake = Math.min(14, effects.shake + strength / 90);
  };
  effects.flash = function flash(x, y, radius) {
    effects.flashes.push({ x, y, radius, age: 0, life: 0.25 });
  };
  effects.explosion = function explosion(x, y) {
    effects.burst(x, y, '#ff9f1c', 40, 420);
    effects.burst(x, y, '#ff5714', 26, 300);
    effects.burst(x, y, '#ffe66d', 18, 200);
    effects.flash(x, y, 160);
    effects.shake = 18;
  };
  effects.update = function update(dt) {
    for (const p of effects.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.vx *= 0.99;
    }
    effects.particles = effects.particles.filter((p) => p.age < p.life);
    for (const f of effects.flashes) f.age += dt;
    effects.flashes = effects.flashes.filter((f) => f.age < f.life);
    effects.shake = Math.max(0, effects.shake - dt * 30);
  };
  effects.draw = function draw(ctx) {
    for (const f of effects.flashes) {
      const alpha = 1 - f.age / f.life;
      const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      gradient.addColorStop(0, `rgba(255, 230, 150, ${0.7 * alpha})`);
      gradient.addColorStop(1, 'rgba(255, 230, 150, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of effects.particles) {
      const alpha = 1 - p.age / p.life;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  return effects;
}
