// config.js — Gravity Yard tuning constants: world size, gravity presets, materials.
// One job: every number the rest of the game agrees on lives here.
export const WORLD = {
  width: 1280,
  height: 720,
  floorTop: 640,
  pitFloorTop: 700,
  gapLeft: 560,
  gapRight: 720,
  skylineY: 220,
  maxBodies: 160,
};

export const PHYSICS = {
  stepSeconds: 1 / 60,
  substeps: 2,
  solverIterations: 3,
  positionCorrection: 0.8,
  slop: 0.5,
  airDrag: 0.9995,
  angularDrag: 0.9995,
};

export const GRAVITY_MODES = {
  earth: { label: 'Earth', x: 0, y: 1400 },
  moon: { label: 'Moon', x: 0, y: 230 },
  zero: { label: 'Zero-G', x: 0, y: 0 },
  flip: { label: 'Flipped', x: 0, y: -1400 },
};
export const GRAVITY_ORDER = ['earth', 'moon', 'zero', 'flip'];

export const MATERIALS = {
  ball: { density: 1.0, restitution: 0.55, friction: 0.4 },
  box: { density: 0.8, restitution: 0.2, friction: 0.6 },
  plank: { density: 0.6, restitution: 0.15, friction: 0.7 },
  bomb: { density: 1.2, restitution: 0.3, friction: 0.4 },
  target: { density: 0.5, restitution: 0.4, friction: 0.5 },
};

export const PALETTE = {
  skyTop: '#1d3a5f',
  skyBottom: '#7fb2d9',
  ground: '#5b4632',
  groundTop: '#8a6d4b',
  pit: '#3a2c1e',
  ball: ['#e74c3c', '#f39c12', '#2ecc71', '#3498db', '#9b59b6', '#1abc9c'],
  box: '#d98e32',
  boxEdge: '#8a5a1d',
  plank: '#c89b5e',
  plankEdge: '#7d5a2a',
  bomb: '#2c2c34',
  target: '#ffd93b',
  skyline: '#ffffff',
};
