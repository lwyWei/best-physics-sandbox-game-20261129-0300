// hud.js — the heads-up display and the build toolbar: score, object count, gravity,
// challenges, and every button. One job: keep the DOM in step with the sandbox.
import { GRAVITY_MODES } from './config.js';
import { goalsSummary } from './goals.js';

const TOOL_LABELS = {
  grab: 'Grab / drag',
  ball: 'Spawn ball',
  box: 'Spawn box',
  plank: 'Spawn plank',
  bomb: 'Spawn bomb',
  erase: 'Erase',
  cannon: 'Cannon ball',
  cannonBomb: 'Cannon bomb',
  slingshot: 'Slingshot',
};

export function bindHud(world, view, sound, input, actions) {
  const $ = (id) => document.getElementById(id);
  const scoreEl = $('hud-score');
  const countEl = $('hud-count');
  const gravityEl = $('hud-gravity');
  const goalsEl = $('hud-goals');
  const toolEl = $('hud-tool');
  const pauseBtn = $('btn-pause');
  const muteBtn = $('btn-mute');

  const ui = {
    onTool(tool) {
      toolEl.textContent = `Tool: ${TOOL_LABELS[tool] ?? tool}`;
      for (const button of document.querySelectorAll('[data-tool]')) {
        button.classList.toggle('active', button.dataset.tool === tool);
      }
    },
    onGravity(mode) {
      gravityEl.textContent = `Gravity: ${GRAVITY_MODES[mode].label} (G)`;
    },
    onPause(running) {
      pauseBtn.textContent = running ? '⏸ Pause (Space)' : '▶ Resume (Space)';
    },
    onMute(muted) {
      muteBtn.textContent = muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)';
    },
    onReset() {
      actions.reset();
    },
  };

  for (const button of document.querySelectorAll('[data-tool]')) {
    button.addEventListener('click', () => {
      sound.ensure();
      sound.pop();
      input.setTool(button.dataset.tool);
    });
  }
  for (const button of document.querySelectorAll('[data-gravity]')) {
    button.addEventListener('click', () => {
      sound.ensure();
      world.setGravityMode(button.dataset.gravity);
      sound.pop();
      ui.onGravity(button.dataset.gravity);
    });
  }
  $('btn-clear').addEventListener('click', () => {
    sound.ensure();
    world.clearSandbox();
    sound.pop();
  });
  $('btn-reset').addEventListener('click', () => {
    sound.ensure();
    actions.reset();
    sound.pop();
  });
  pauseBtn.addEventListener('click', () => {
    sound.ensure();
    world.running = !world.running;
    ui.onPause(world.running);
  });
  muteBtn.addEventListener('click', () => {
    sound.ensure();
    sound.muted = !sound.muted;
    ui.onMute(sound.muted);
  });
  $('btn-tower').addEventListener('click', () => {
    sound.ensure();
    actions.buildTower();
    sound.pop();
  });
  $('btn-pyramid').addEventListener('click', () => {
    sound.ensure();
    actions.buildPyramid();
    sound.pop();
  });
  $('btn-bridge').addEventListener('click', () => {
    sound.ensure();
    actions.buildBridge();
    sound.pop();
  });

  ui.tick = function tick() {
    scoreEl.textContent = `Score: ${world.score}`;
    countEl.textContent = `Objects: ${world.objectCount()}`;
    const summary = goalsSummary(world);
    goalsEl.textContent =
      summary.targetsTotal > 0
        ? `⭐ Targets: ${summary.targetsTotal - summary.targetsLeft}/${summary.targetsTotal}  ·  Sky-high: ${summary.skyHigh}  ·  Bridged: ${summary.crossed}`
        : '⭐ No targets — build a tower to play Knockdown';
  };

  ui.onTool('grab');
  ui.onGravity(world.gravityMode);
  ui.onPause(true);
  ui.onMute(false);
  return ui;
}
