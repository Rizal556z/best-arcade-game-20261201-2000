// Nova Harvest — tuning constants. One place for every number the game
// balances on, so a play-test can change the feel without touching logic.
export const FIELD = { width: 960, height: 540 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'nova-harvest-best-v1';

export const SHIP = {
  width: 86,
  height: 28,
  y: 478,
  speed: 620,
  dashSpeed: 1500,
  dashTime: 0.32,
  dashCooldown: 1.6,
};

export const SHARD = {
  starRadius: 13,
  goldRadius: 12,
  voidRadius: 16,
  baseFall: 150,
  fallPerWave: 22,
  goldFall: 1.8,
};

export const SCORE = { star: 10, gold: 50, shatter: 15, graze: 5 };
export const FEVER_COMBO = 8;
export const FEVER_TIME = 10;
export const WAVE_SECONDS = 25;
export const GRAZE_DISTANCE = 34;
