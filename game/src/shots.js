// The screenshot scenes behind ?shot=title|play|wave|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (score every lane by the hazards rushing down it, keep to the safest,
// jump the paper walls and the high fireflies), so the frame is what a real game
// looks like and the same seed always gives the same frame.
//
// The pilot thinks in x, not in lanes: the runner glides between lanes over a tenth
// of a second, and a hazard in the lane it glides through can still catch it, so the
// danger of a lane is judged by where the runner will actually be when each hazard
// arrives, not by the lane it is heading for.
import { FIELD, RUNNER, STEP } from './config.js';
import { EVENT_OVER, KIND_FIREFLY, KIND_MOTH, KIND_STONE, KIND_SWARM, KIND_WALL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 40;
const END_LIMIT_SECONDS = 600;
const LOOKAHEAD_SECONDS = 2.0;

const laneX = (lane) => FIELD.width / 2 + (lane - 1) * FIELD.laneGap;
const laneSpeed = FIELD.laneGap / RUNNER.laneTime;

function isHazard(kind) {
  return kind === KIND_STONE || kind === KIND_WALL || kind === KIND_SWARM;
}

/** The runner's x when a hazard arriving in `t` seconds reaches it, gliding toward `target`. */
function xAtArrival(state, target, t) {
  const from = state.runner.x;
  const to = laneX(target);
  const step = Math.sign(to - from) * laneSpeed * t;
  return Math.abs(step) >= Math.abs(to - from) ? to : from + step;
}

/** Danger of heading for `target`: every hazard whose rush down meets the runner on the way there. */
function laneDanger(state, target, speed) {
  let danger = 0;
  const bandTop = FIELD.playerY - RUNNER.height;
  const bandBottom = FIELD.playerY;
  for (const e of state.entities) {
    if (!e.active) continue;
    if (e.kind === KIND_FIREFLY || e.kind === KIND_MOTH) {
      const t = (FIELD.playerY - e.y) / speed;
      if (t >= 0 && t <= LOOKAHEAD_SECONDS && e.lane === target) danger -= 0.15;
      continue;
    }
    if (!isHazard(e.kind)) continue;
    // The hazard overlaps the runner's height band for a whole window, not one
    // instant: a tall stone is dangerous from when its foot reaches the runner's
    // head until its head passes the runner's feet. Sample the runner's glide
    // through that window and charge the lane if they ever meet.
    const tEnter = (bandTop - e.h - e.y) / speed;
    const tExit = (bandBottom - e.y) / speed;
    if (tExit < 0 || tEnter > LOOKAHEAD_SECONDS) continue;
    const start = Math.max(0, tEnter);
    const end = Math.min(tExit, LOOKAHEAD_SECONDS);
    const weight = e.kind === KIND_STONE ? 1.5 : 0.6;
    for (let s = 0; s < 6; s += 1) {
      const t = start + ((end - start) * s) / 5;
      const x = xAtArrival(state, target, t);
      if (Math.abs(e.x - x) < (RUNNER.width + e.w) / 2 + 6) {
        danger += (1 - Math.max(0, tEnter) / LOOKAHEAD_SECONDS) * weight;
        break;
      }
    }
  }
  return danger;
}

/** The autopilot's move for one step: the safest lane, and a jump when a wall, a swarm or a high firefly is about to arrive. */
export function autopilot(state, world) {
  const speed = world.speed();
  const runner = state.runner;
  const effLane = Math.min(2, Math.max(0, Math.round((runner.x - FIELD.width / 2) / FIELD.laneGap) + 1));
  const dangers = [0, 1, 2].map((lane) => laneDanger(state, lane, speed));
  let target = effLane;
  for (let lane = 0; lane < 3; lane += 1) {
    if (dangers[lane] < dangers[target] - 0.12) target = lane;
  }
  let jump = false;
  if (runner.jumpT <= 0) {
    for (const e of state.entities) {
      if (!e.active) continue;
      const t = (FIELD.playerY - (e.y - e.alt)) / speed;
      if (t < 0.12 || t > 0.5) continue;
      if (Math.abs(e.x - runner.x) >= (RUNNER.width + e.w) / 2 + 8) continue;
      if (e.kind === KIND_WALL || e.kind === KIND_SWARM) { jump = true; break; }
      if ((e.kind === KIND_FIREFLY || e.kind === KIND_MOTH) && e.alt > 0) { jump = true; break; }
    }
  }
  return { move: Math.sign(target - runner.lane), jump };
}

/** A reckless pilot: never moves, never jumps. It is caught out within seconds. */
function recklessPilot() {
  return { move: 0, jump: false };
}

/**
 * Set `world` to the named scene (title, play, wave or end; any other name is title)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      const p = autopilot(state, world);
      world.step(STEP, p.move, p.jump, true);
    }
    return { screen: SCREEN_TITLE, best: Math.floor(state.score) };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = name === 'end' ? recklessPilot : autopilot;
  let over = false;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const p = pilot(state, world);
    const events = world.step(STEP, p.move, p.jump, false);
    if (events & EVENT_OVER) { over = true; break; }
  }
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(state.score) };
}
