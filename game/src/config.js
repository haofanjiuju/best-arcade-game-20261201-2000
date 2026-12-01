// Lantern Run tuning: every number that shapes how the night bridge plays.
// One place to tune speed, spawn rhythm, scoring and difficulty per wave.
export const FIELD = {
  width: 1280,
  height: 800,
  horizonY: 150, // where the bridge vanishes into the night mist
  playerY: 620, // the lane line the runner stands on
  laneGap: 230, // horizontal distance between neighbouring lanes
};

export const RUNNER = {
  width: 64,
  height: 88,
  laneTime: 0.14, // seconds to glide into the next lane
  jumpTime: 0.55, // seconds a jump lasts, up and down
  jumpHeight: 150, // pixels the lantern rises at the top of a jump
  graceTime: 1.4, // invulnerable seconds after a hit
};

export const SPAWN = {
  firstGapSeconds: 1.1,
  baseGapSeconds: 1.05, // gap between spawn rows at wave 1
  minGapSeconds: 0.5,
  gapShrinkPerWave: 0.05,
  baseSpeed: 300, // pixels per second the world rushes down at wave 1
  speedPerWave: 28,
  maxSpeed: 620,
};

export const SCORE = {
  distancePerSecond: 12, // trickle for staying alive
  firefly: 10,
  moth: 50,
  nearMiss: 25,
  comboWindowSeconds: 2.5, // a pickup inside this window keeps the chain alive
  comboMax: 5,
  waveBonus: 100, // paid once when a new wave begins
};

export const LIVES = 3;

export const COLORS = {
  skyTop: '#0b1026',
  skyMid: '#1b2350',
  skyLow: '#3a2b5c',
  mist: '#8f7fb8',
  bridge: '#2c2137',
  bridgeEdge: '#6b5578',
  moon: '#ffe9a8',
  moonGlow: 'rgba(255, 233, 168, 0.35)',
  lanternBody: '#ffd166',
  lanternGlow: 'rgba(255, 209, 102, 0.55)',
  runnerGlow: 'rgba(255, 170, 80, 0.5)',
  firefly: '#b8ff9e',
  moth: '#ffd700',
  stone: '#7d7390',
  stoneDark: '#554a68',
  wall: '#c96f4a',
  wallTop: '#e8a87c',
  swarm: '#b388ff',
  hudText: '#fff6d8',
  hudDim: '#c9b8e8',
  danger: '#ff5d5d',
  panel: 'rgba(10, 8, 24, 0.78)',
};

export const STEP = 1 / 60;
