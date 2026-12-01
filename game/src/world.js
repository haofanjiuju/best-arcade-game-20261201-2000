// Lantern Run's rules and state, with no drawing and no browser in it: the runner,
// the three lanes, the spawn rows, collisions, combo scoring, waves and lives.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound.
import { COLORS, FIELD, LIVES, RUNNER, SCORE, SPAWN, STEP } from './config.js';
import { createRandom, randomPick } from './random.js';

export const KIND_STONE = 0; // a tall stone lantern: switch lanes, never jump it
export const KIND_WALL = 1; // a low paper wall: jump it or switch lanes
export const KIND_SWARM = 2; // a drifting moth swarm: jump it or dodge it
export const KIND_FIREFLY = 3; // a pickup worth 10 x combo
export const KIND_MOTH = 4; // a golden moth worth 50, always placed in harm's way

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_MOTH = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_NEAR_MISS = 32;

const WAVE_SECONDS = 18; // seconds of play per wave
const POOL_SIZE = 96;
const PARTICLE_POOL = 160;
const FLOAT_POOL = 12;
const LANES = [0, 1, 2];

function laneCentre(lane) {
  return FIELD.width / 2 + (lane - 1) * FIELD.laneGap;
}

function overlaps(ax, aw, ay, ah, bx, bw, by, bh) {
  return Math.abs(ax - bx) < (aw + bw) / 2 && ay < by + bh && ay + ah > by;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.horizonY * 0.9,
      r: 0.6 + random() * 1.6,
      phase: random() * Math.PI * 2,
    });
  }
  const entities = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    entities.push({ active: false, kind: KIND_STONE, lane: 1, x: 0, y: 0, w: 0, h: 0, alt: 0, drift: 0, driftPhase: 0, counted: false });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, ttl: 0, maxTtl: 1, color: COLORS.firefly, size: 3 });
  }
  const floats = [];
  for (let i = 0; i < FLOAT_POOL; i += 1) {
    floats.push({ active: false, x: 0, y: 0, text: '', color: COLORS.hudText, ttl: 0 });
  }

  const runner = { lane: 1, x: laneCentre(1), jumpT: 0, grace: 0 };
  const state = {
    runner, entities, particles, floats, stars,
    score: 0, lives: LIVES, wave: 1, elapsed: 0, distance: 0,
    combo: 0, comboTimer: 0, spawnTimer: SPAWN.firstGapSeconds,
    scroll: 0, shake: 0, time: 0, best: 0,
  };

  function reset() {
    runner.lane = 1;
    runner.x = laneCentre(1);
    runner.jumpT = 0;
    runner.grace = 0;
    for (const e of entities) e.active = false;
    for (const p of particles) p.active = false;
    for (const f of floats) f.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.distance = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.spawnTimer = SPAWN.firstGapSeconds;
    state.scroll = 0;
    state.shake = 0;
    state.time = 0;
  }

  function freeEntity() {
    for (let i = 0; i < entities.length; i += 1) if (!entities[i].active) return entities[i];
    return null;
  }

  function spawn(kind, lane, y, alt) {
    const e = freeEntity();
    if (!e) return null;
    e.active = true;
    e.kind = kind;
    e.lane = lane;
    e.x = laneCentre(lane);
    e.y = y;
    e.alt = alt || 0;
    e.counted = false;
    e.driftPhase = random() * Math.PI * 2;
    if (kind === KIND_STONE) { e.w = 76; e.h = 170; }
    else if (kind === KIND_WALL) { e.w = 150; e.h = 46; }
    else if (kind === KIND_SWARM) { e.w = 130; e.h = 70; e.drift = 1; }
    else if (kind === KIND_FIREFLY) { e.w = 26; e.h = 26; }
    else { e.w = 34; e.h = 34; }
    return e;
  }

  function speed() {
    return Math.min(SPAWN.maxSpeed, SPAWN.baseSpeed + SPAWN.speedPerWave * (state.wave - 1));
  }

  function gap() {
    return Math.max(SPAWN.minGapSeconds, SPAWN.baseGapSeconds - SPAWN.gapShrinkPerWave * (state.wave - 1));
  }

  function spawnRow() {
    const wave = state.wave;
    const roll = random();
    const top = -120;
    if (wave >= 3 && roll < 0.14) {
      // A drifting swarm with a firefly trail in the lane it leaves open.
      const swarmLane = randomPick(random, LANES);
      spawn(KIND_SWARM, swarmLane, top, 0);
      const free = LANES.filter((l) => l !== swarmLane);
      spawn(KIND_FIREFLY, randomPick(random, free), top - 90, 0);
      return;
    }
    if (wave >= 2 && roll < 0.34) {
      // Two stone lanterns: exactly one lane stays open.
      const open = randomPick(random, LANES);
      for (const lane of LANES) if (lane !== open) spawn(KIND_STONE, lane, top, 0);
      spawn(KIND_FIREFLY, open, top - 70, 0);
      return;
    }
    if (wave >= 2 && roll < 0.48) {
      // A stone and a wall side by side, with a golden moth in the gap.
      const stoneLane = randomPick(random, LANES);
      const wallLane = (stoneLane + (random() < 0.5 ? 1 : 2)) % 3;
      const mothLane = 3 - stoneLane - wallLane;
      spawn(KIND_STONE, stoneLane, top, 0);
      spawn(KIND_WALL, wallLane, top, 0);
      spawn(KIND_MOTH, mothLane, top - 40, 90);
      return;
    }
    if (roll < 0.62) {
      spawn(KIND_STONE, randomPick(random, LANES), top, 0);
      if (random() < 0.5) spawn(KIND_FIREFLY, randomPick(random, LANES), top - 160, 0);
      return;
    }
    if (roll < 0.8) {
      spawn(KIND_WALL, randomPick(random, LANES), top, 0);
      if (random() < 0.4) spawn(KIND_FIREFLY, randomPick(random, LANES), top - 60, 90);
      return;
    }
    // A trail of three fireflies down one lane: free points, and the combo's fuel.
    const lane = randomPick(random, LANES);
    const high = random() < 0.35;
    for (let i = 0; i < 3; i += 1) spawn(KIND_FIREFLY, lane, top - i * 78, high ? 90 : 0);
  }

  function burst(x, y, color, count, power) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const v = (0.3 + random() * 0.7) * power;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - power * 0.35;
      p.ttl = p.maxTtl = 0.4 + random() * 0.35;
      p.color = color;
      p.size = 2 + random() * 3;
      made += 1;
    }
  }

  function floatText(x, y, text, color) {
    for (let i = 0; i < floats.length; i += 1) {
      const f = floats[i];
      if (f.active) continue;
      f.active = true;
      f.x = x;
      f.y = y;
      f.text = text;
      f.color = color;
      f.ttl = 0.9;
      return;
    }
  }

  function jumpLift() {
    if (runner.jumpT <= 0) return 0;
    const t = 1 - runner.jumpT / RUNNER.jumpTime;
    return RUNNER.jumpHeight * Math.sin(Math.PI * t);
  }

  /**
   * One fixed step. `move` is -1, 0 or 1 (change lane), `jump` asks for a jump.
   * With `harmless` set (the title screen's backdrop) things rush past but nothing
   * touches the runner and nothing scores.
   */
  function step(dt, move, jump, harmless) {
    let events = 0;
    state.time += dt;
    state.elapsed += dt;
    const wave = 1 + Math.floor(state.elapsed / WAVE_SECONDS);
    if (wave !== state.wave) {
      state.wave = wave;
      state.score += SCORE.waveBonus;
      events |= EVENT_WAVE;
    }
    const spd = speed();
    state.distance += spd * dt;
    state.scroll += spd * dt;
    if (!harmless) state.score += SCORE.distancePerSecond * dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (runner.grace > 0) runner.grace = Math.max(0, runner.grace - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);

    if (move !== 0) {
      const next = Math.min(2, Math.max(0, runner.lane + move));
      if (next !== runner.lane) runner.lane = next;
    }
    const targetX = laneCentre(runner.lane);
    const laneSpeed = FIELD.laneGap / RUNNER.laneTime;
    if (runner.x < targetX) runner.x = Math.min(targetX, runner.x + laneSpeed * dt);
    else if (runner.x > targetX) runner.x = Math.max(targetX, runner.x - laneSpeed * dt);

    if (jump && runner.jumpT <= 0) runner.jumpT = RUNNER.jumpTime;
    if (runner.jumpT > 0) runner.jumpT = Math.max(0, runner.jumpT - dt);
    const lift = jumpLift();

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnRow();
      state.spawnTimer += gap() * (0.85 + random() * 0.3);
    }

    const runnerTop = FIELD.playerY - lift - RUNNER.height;
    for (let i = 0; i < entities.length; i += 1) {
      const e = entities[i];
      if (!e.active) continue;
      e.y += spd * dt;
      if (e.kind === KIND_SWARM) {
        e.x = laneCentre(e.lane) + Math.sin(state.time * 2.1 + e.driftPhase) * FIELD.laneGap * 0.55;
      }
      if (e.y - e.h > FIELD.height + 60) {
        e.active = false;
        continue;
      }
      const boxY = e.y - e.alt;
      const boxH = e.h;
      // A hazard that rushes past in the next lane is a near miss: pay for the nerve.
      if ((e.kind === KIND_STONE || e.kind === KIND_WALL || e.kind === KIND_SWARM) && !e.counted && e.y > FIELD.playerY + 30) {
        e.counted = true;
        if (!harmless && Math.abs(e.x - runner.x) < 150 && Math.abs(e.x - runner.x) > 60) {
          state.score += SCORE.nearMiss;
          floatText(runner.x, FIELD.playerY - 150, `BRAVE +${SCORE.nearMiss}`, COLORS.moth);
          events |= EVENT_NEAR_MISS;
        }
        continue;
      }
      if (harmless) continue;
      if (!overlaps(runner.x, RUNNER.width, runnerTop, RUNNER.height, e.x, e.w, boxY, boxH)) continue;
      if (e.kind === KIND_FIREFLY || e.kind === KIND_MOTH) {
        e.active = false;
        const golden = e.kind === KIND_MOTH;
        state.combo = Math.min(SCORE.comboMax, state.combo + 1);
        state.comboTimer = SCORE.comboWindowSeconds;
        const mult = state.combo;
        const points = (golden ? SCORE.moth : SCORE.firefly) * mult;
        state.score += points;
        burst(e.x, boxY + boxH / 2, golden ? COLORS.moth : COLORS.firefly, golden ? 16 : 8, 220);
        floatText(e.x, boxY - 12, `+${points}`, golden ? COLORS.moth : COLORS.firefly);
        events |= golden ? EVENT_MOTH : EVENT_PICKUP;
      } else if (runner.grace === 0) {
        e.active = false;
        state.lives -= 1;
        state.combo = 0;
        state.comboTimer = 0;
        runner.grace = RUNNER.graceTime;
        state.shake = 0.6;
        burst(runner.x, FIELD.playerY - 40, COLORS.danger, 22, 320);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          runner.grace = 0; // the runner stands still for the game-over frame
          events |= EVENT_OVER;
          break;
        }
      }
    }

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.ttl -= dt;
      if (p.ttl <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
    }
    for (let i = 0; i < floats.length; i += 1) {
      const f = floats[i];
      if (!f.active) continue;
      f.ttl -= dt;
      if (f.ttl <= 0) { f.active = false; continue; }
      f.y -= 42 * dt;
    }
    return events;
  }

  reset();
  return { state, reset, step, laneCentre, jumpLift, speed };
}
