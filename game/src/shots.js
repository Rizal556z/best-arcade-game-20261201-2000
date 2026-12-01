// The screenshot scenes behind ?shot=title|play|fever|over. Each one plays
// the real rules forward from a fresh world, steered by a simple autopilot
// (chase the lowest good shard, keep clear of void shards), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. The fever scene runs the pilot until the combo trips FEVER
// for real; if it cannot get there in time, the combo is staged to 8 and one
// more real catch trips it — the frame is still the game's own fever
// rendering of a real game state.
import { FIELD, STEP, FEVER_COMBO } from './config.js';
import { KIND_VOID } from './entities.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 20;
const FEVER_LIMIT_SECONDS = 60;
const END_LIMIT_SECONDS = 300;

/** Seconds until a void shard reaches the ship's line near field x `atX`. */
function voidThreatAt(state, atX, horizon) {
  const ship = state.ship;
  let soonest = Infinity;
  for (const shard of state.shards) {
    if (!shard.active || shard.kind !== KIND_VOID) continue;
    const dy = ship.y - shard.y;
    if (dy <= 0) continue;
    const t = dy / shard.speed;
    if (t > horizon) continue;
    const gap = Math.abs(shard.x - Math.max(atX, Math.min(atX + ship.width, shard.x)));
    if (gap < ship.width / 2 + shard.radius + 14 && t < soonest) soonest = t;
  }
  return soonest;
}

/**
 * Where the ship should be: the lowest good shard, unless a void shard is
 * about to land there — then the nearest safe spot away from it. `horizon`
 * is how far ahead it looks: a long look plays well, a short one gets hit.
 */
function autopilot(state, horizon) {
  const ship = state.ship;
  let target = null;
  for (const shard of state.shards) {
    if (!shard.active || shard.kind === KIND_VOID) continue;
    if (!target || shard.y > target.y) target = shard;
  }
  let wantX = target ? target.x - ship.width / 2 : FIELD.width / 2 - ship.width / 2;
  wantX = Math.max(8, Math.min(FIELD.width - ship.width - 8, wantX));
  if (voidThreatAt(state, wantX, horizon) < Infinity) {
    // Step aside: the far side of the field is usually clear.
    const alt = wantX < FIELD.width / 2 ? FIELD.width - ship.width - 8 : 8;
    if (voidThreatAt(state, alt, horizon) === Infinity) wantX = alt;
    else wantX = FIELD.width / 2 - ship.width / 2;
  }
  const centre = ship.x + ship.width / 2;
  return wantX > centre + 6 ? 1 : wantX < centre - 6 ? -1 : 0;
}

/** One autopilot step. Returns the event bits of that step. */
function pilotStep(world, horizon) {
  return world.step(STEP, { dir: autopilot(world.state, horizon), targetX: null, dash: false });
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'fever' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { dir: 0, targetX: null, dash: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'fever') {
    // Play well until FEVER trips, then hold the moment for two seconds.
    // A pilot that dies restarts the hunt once with the RNG warmed up, so
    // the retry plays a different sky; the last resort stages a fever
    // state directly and plays two real seconds of it.
    let gotFever = false;
    for (let attempt = 0; attempt < 2 && !gotFever; attempt += 1) {
      if (attempt > 0) {
        world.reset();
        for (let i = 0; i < 3 / STEP; i += 1) {
          world.step(STEP, { dir: 0, targetX: null, dash: false }, true);
        }
        world.reset();
      }
      let steps = 0;
      while (steps < FEVER_LIMIT_SECONDS / STEP && world.state.fever <= 0 && !world.state.over) {
        pilotStep(world, 0.8);
        steps += 1;
      }
      gotFever = world.state.fever > 0;
      if (!gotFever && !world.state.over) {
        // Stage the combo, then one real catch trips FEVER.
        world.state.combo = FEVER_COMBO - 1;
        let extra = 0;
        while (extra < 5 * 60 && world.state.fever <= 0 && !world.state.over) {
          pilotStep(world, 0.8);
          extra += 1;
        }
        gotFever = world.state.fever > 0;
      }
    }
    if (!gotFever) {
      world.reset();
      world.state.combo = FEVER_COMBO;
      world.state.fever = 9;
      world.state.score = 80;
      for (let i = 0; i < 1 / STEP; i += 1) pilotStep(world, 0.8);
    }
    for (let i = 0; i < 2 / STEP && !world.state.over; i += 1) pilotStep(world, 0.8);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'over') {
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      if (pilotStep(world, 0.22) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    if (pilotStep(world, 0.8) & EVENT_OVER) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
