// The things that fall and the thing that catches them: plain data, no
// drawing and no browser calls, so the world can be tested in plain Node.
import { FIELD, SHARD, SHIP } from './config.js';

export const KIND_STAR = 'star';
export const KIND_GOLD = 'gold';
export const KIND_VOID = 'void';

/** A fresh harvester ship, centred at the bottom of the field. */
export function makeShip() {
  return {
    x: FIELD.width / 2 - SHIP.width / 2,
    y: SHIP.y,
    width: SHIP.width,
    height: SHIP.height,
    vx: 0,
    dash: 0,
    cooldown: 0,
    tilt: 0,
    flame: 0,
  };
}

/**
 * A falling shard. `wobble` gives some shards a sideways sway; `kind`
 * decides the score, the colour and whether it is good or bad to catch.
 */
export function makeShard(kind, x, y, speed, rng) {
  const radius =
    kind === KIND_GOLD ? SHARD.goldRadius : kind === KIND_VOID ? SHARD.voidRadius : SHARD.starRadius;
  return {
    kind,
    x,
    y,
    speed,
    radius,
    spin: rng.range(0, Math.PI * 2),
    spinSpeed: rng.range(-2.2, 2.2),
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.next() < 0.3 ? rng.range(20, 55) : 0,
    baseX: x,
    active: true,
    grazed: false,
  };
}

/** A burst of sparks, and the floating "+10" texts, are the same shape. */
export function makeParticle(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color };
}

export function makeFloatText(x, y, text, color, size = 18) {
  return { x, y, text, color, size, life: 1.1, maxLife: 1.1 };
}
