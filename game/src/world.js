// The rules of Nova Harvest: what falls, what the ship catches, what a
// catch is worth, and when the game ends. No drawing and no browser calls,
// so the whole loop can be stepped in plain Node for tests.
//
// The loop, in ten seconds: star shards fall — catch them. Void shards fall
// too — dodge them, or dash straight through one to shatter it. Catch 8 in
// a row and the harvest goes FEVER: double points for 10 seconds. Gold
// supernova shards fall fast and are worth 50. Three void hits end the run.
import {
  FIELD,
  SHIP,
  SHARD,
  SCORE,
  FEVER_COMBO,
  FEVER_TIME,
  WAVE_SECONDS,
  GRAZE_DISTANCE,
  LIVES,
} from './config.js';
import { KIND_STAR, KIND_GOLD, KIND_VOID, makeShard, makeShip } from './entities.js';
import { ageEffects, burst, floatText } from './particles.js';

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_FEVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_SHATTER = 32;
export const EVENT_GRAZE = 64;

const SHARD_COLORS = { [KIND_STAR]: '#5ff2ff', [KIND_GOLD]: '#ffd94d', [KIND_VOID]: '#ff4dd2' };

export function createWorld(rng) {
  const state = freshState();

  function freshState() {
    return {
      ship: makeShip(),
      shards: [],
      particles: [],
      texts: [],
      score: 0,
      lives: LIVES,
      wave: 1,
      combo: 0,
      bestCombo: 0,
      fever: 0,
      elapsed: 0,
      catches: 0,
      spawnTimer: 0.6,
      shake: 0,
      flash: 0,
      over: false,
      stats: { caught: 0, missed: 0, shattered: 0, grazed: 0 },
    };
  }

  function reset() {
    Object.assign(state, freshState());
  }

  function rollKind() {
    const voidChance = Math.min(0.4, 0.16 + state.wave * 0.03);
    const goldChance = 0.06 + (state.fever > 0 ? 0.06 : 0);
    const roll = rng.next();
    if (roll < voidChance) return KIND_VOID;
    if (roll < voidChance + goldChance) return KIND_GOLD;
    return KIND_STAR;
  }

  function spawnOne(kind, x, y) {
    const speed =
      (SHARD.baseFall + state.wave * SHARD.fallPerWave) *
      rng.range(0.9, 1.15) *
      (kind === KIND_GOLD ? SHARD.goldFall : 1);
    state.shards.push(makeShard(kind, x, y, speed, rng));
  }

  function spawnPattern(demo) {
    if (demo) {
      spawnOne(KIND_STAR, rng.range(40, FIELD.width - 40), -20);
      return;
    }
    const roll = rng.next();
    if (roll < 0.45) {
      spawnOne(rollKind(), rng.range(40, FIELD.width - 40), -20);
    } else if (roll < 0.7) {
      // A stream: three shards down one column, staggered.
      const x = rng.range(60, FIELD.width - 60);
      const kinds = [rollKind(), rollKind(), rollKind()];
      if (kinds.filter((k) => k === KIND_VOID).length > 1) kinds[1] = KIND_STAR;
      kinds.forEach((kind, i) => spawnOne(kind, x, -20 - i * 48));
    } else if (roll < 0.9) {
      // An arc: five shards across, the middle one lowest.
      const centre = rng.range(220, FIELD.width - 220);
      for (let i = 0; i < 5; i += 1) {
        spawnOne(rollKind(), centre + (i - 2) * 95, -20 - Math.abs(i - 2) * 30);
      }
    } else if (state.wave >= 3) {
      // Rain: six shards across the whole sky at once.
      for (let i = 0; i < 6; i += 1) spawnOne(rollKind(), rng.range(40, FIELD.width - 40), -20 - i * 14);
    } else {
      spawnOne(rollKind(), rng.range(40, FIELD.width - 40), -20);
    }
  }

  function catchShard(shard) {
    const mult = state.fever > 0 ? 2 : 1;
    const value = (shard.kind === KIND_GOLD ? SCORE.gold : SCORE.star) * mult;
    state.score += value;
    state.combo += 1;
    state.catches += 1;
    state.stats.caught += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    burst(state.particles, shard.x, shard.y, SHARD_COLORS[shard.kind], shard.kind === KIND_GOLD ? 22 : 14);
    floatText(state.texts, shard.x, shard.y - 10, `+${value}`, SHARD_COLORS[shard.kind]);
    if (state.combo >= FEVER_COMBO && state.fever <= 0) {
      state.fever = FEVER_TIME;
      floatText(state.texts, FIELD.width / 2, 150, 'FEVER ×2!', '#ffd94d', 30);
      return EVENT_CATCH | EVENT_FEVER;
    }
    return EVENT_CATCH;
  }

  function hitVoid(shard) {
    state.lives -= 1;
    state.combo = 0;
    state.shake = 14;
    state.flash = 0.55;
    burst(state.particles, shard.x, shard.y, '#ff4dd2', 24, 240);
    floatText(state.texts, shard.x, shard.y - 10, 'VOID HIT', '#ff4dd2');
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function shatterVoid(shard) {
    state.score += SCORE.shatter;
    state.stats.shattered += 1;
    burst(state.particles, shard.x, shard.y, '#ff4dd2', 26, 260);
    floatText(state.texts, shard.x, shard.y - 10, `SHATTER +${SCORE.shatter}`, '#ff8ae2');
    return EVENT_SHATTER;
  }

  function touchesShip(shard) {
    const ship = state.ship;
    const cx = Math.max(ship.x, Math.min(shard.x, ship.x + ship.width));
    const cy = Math.max(ship.y, Math.min(shard.y, ship.y + ship.height));
    const dx = shard.x - cx;
    const dy = shard.y - cy;
    return dx * dx + dy * dy < shard.radius * shard.radius;
  }

  function gapToShip(shard) {
    const ship = state.ship;
    const cx = Math.max(ship.x, Math.min(shard.x, ship.x + ship.width));
    return Math.abs(shard.x - cx);
  }

  /**
   * Advance the world one fixed step. `input` is { dir, targetX, dash }:
   * dir -1/0/1 from the keys, targetX a field x the mouse steers toward,
   * dash true on the frame the player dashes. `demo` runs the title-screen
   * backdrop: shards fall, nothing is caught or scored. Returns event bits.
   */
  function step(dt, input, demo = false) {
    ageEffects(state.particles, state.texts, dt);
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    if (!demo) {
      const wave = 1 + Math.floor(state.elapsed / WAVE_SECONDS);
      if (wave > state.wave) {
        state.wave = wave;
        events |= EVENT_WAVE;
        floatText(state.texts, FIELD.width / 2, 120, `WAVE ${wave}`, '#ffffff', 26);
      }
      if (state.fever > 0) state.fever -= dt;
    }

    // --- the ship ---
    const ship = state.ship;
    if (input.dash && ship.cooldown <= 0 && !demo) {
      ship.dash = SHIP.dashTime;
      ship.cooldown = SHIP.dashCooldown;
    }
    const speed = ship.dash > 0 ? SHIP.dashSpeed : SHIP.speed;
    const centre = ship.x + ship.width / 2;
    let moved = 0;
    if (demo) {
      const target = FIELD.width / 2 + Math.sin(state.elapsed * 0.45) * 190;
      moved = Math.max(-speed * dt, Math.min(speed * dt, target - centre));
    } else if (input.targetX !== null && input.targetX !== undefined) {
      moved = Math.max(-speed * dt, Math.min(speed * dt, input.targetX - centre));
    } else {
      moved = (input.dir || 0) * speed * dt;
    }
    ship.x = Math.max(8, Math.min(FIELD.width - ship.width - 8, ship.x + moved));
    ship.vx = dt > 0 ? moved / dt : 0;
    ship.tilt += (Math.max(-0.22, Math.min(0.22, ship.vx / 2400)) - ship.tilt) * Math.min(1, dt * 12);
    ship.flame = 0.6 + Math.random() * 0.4;
    if (ship.dash > 0) ship.dash -= dt;
    if (ship.cooldown > 0) ship.cooldown -= dt;

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnPattern(demo);
      const base = demo ? 0.9 : Math.max(0.3, 0.85 - state.wave * 0.055) * (state.fever > 0 ? 0.85 : 1);
      state.spawnTimer = base * rng.range(0.8, 1.25);
    }

    // --- shards fall, collide, miss, graze ---
    for (const shard of state.shards) {
      if (!shard.active) continue;
      shard.y += shard.speed * dt;
      shard.x = shard.baseX + Math.sin(state.elapsed * 1.6 + shard.phase) * shard.wobble;
      shard.spin += shard.spinSpeed * dt;
      if (demo) continue;
      if (touchesShip(shard)) {
        shard.active = false;
        if (shard.kind === KIND_VOID) {
          events |= ship.dash > 0 ? shatterVoid(shard) : hitVoid(shard);
        } else {
          events |= catchShard(shard);
        }
        if (state.over) break;
        continue;
      }
      if (shard.kind === KIND_VOID && !shard.grazed && shard.y > ship.y + ship.height + shard.radius) {
        if (gapToShip(shard) < GRAZE_DISTANCE) {
          shard.grazed = true;
          state.score += SCORE.graze;
          state.stats.grazed += 1;
          floatText(state.texts, shard.x, ship.y - 14, `GRAZE +${SCORE.graze}`, '#c9b8ff');
          events |= EVENT_GRAZE;
        }
      }
      if (shard.y - shard.radius > FIELD.height) {
        shard.active = false;
        if (shard.kind !== KIND_VOID) {
          state.combo = 0;
          state.stats.missed += 1;
        }
      }
    }
    state.shards = state.shards.filter((s) => s.active);

    if (state.shake > 0) state.shake = Math.max(0, state.shake - 42 * dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - 1.4 * dt);
    return events;
  }

  return { state, reset, step };
}
