// Particles and floating score texts: spawned by the world, aged by the
// world, drawn by the renderer. Nothing here knows about the canvas.
import { makeFloatText, makeParticle } from './entities.js';

/** A ring of sparks where a shard was caught, shattered or dropped. */
export function burst(particles, x, y, color, count = 14, power = 170) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = power * (0.4 + Math.random() * 0.8);
    particles.push(
      makeParticle(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 40,
        0.45 + Math.random() * 0.4,
        2 + Math.random() * 3.5,
        color,
      ),
    );
  }
}

/** A short-lived "+10" / "GRAZE +5" / "FEVER!" label over the playfield. */
export function floatText(texts, x, y, text, color, size) {
  texts.push(makeFloatText(x, y, text, color, size));
}

/** Age every particle and text by dt, dropping the dead ones. */
export function ageEffects(particles, texts, dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const t = texts[i];
    t.life -= dt;
    t.y -= 34 * dt;
    if (t.life <= 0) texts.splice(i, 1);
  }
}
