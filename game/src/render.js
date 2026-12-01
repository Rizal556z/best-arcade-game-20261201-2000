// Everything the eye sees: the nebula backdrop, the ship, the shards, the
// particles, the HUD (score top centre, lives top left, wave top right)
// and the title / paused / game-over screens. One canvas, logical field
// 960x540, scaled to whatever window it opens in.
import { FIELD } from './config.js';
import { KIND_STAR, KIND_GOLD, KIND_VOID } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** Fixed backdrop stars, so the sky does not reshuffle every frame. */
const SKY_STARS = (() => {
  let s = 1234567;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({
      x: next() * FIELD.width,
      y: next() * FIELD.height,
      r: 0.6 + next() * 1.7,
      layer: 1 + Math.floor(next() * 3),
      tw: next() * Math.PI * 2,
    });
  }
  return stars;
})();

const NEBULAE = [
  { x: 180, y: 120, r: 260, color: 'rgba(88, 40, 180, 0.20)' },
  { x: 780, y: 200, r: 300, color: 'rgba(16, 120, 160, 0.18)' },
  { x: 520, y: 430, r: 240, color: 'rgba(190, 40, 120, 0.12)' },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { scale: 1, ox: 0, oy: 0 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    view = { scale, ox: (w - FIELD.width * scale) / 2, oy: (h - FIELD.height * scale) / 2 };
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * view.ox, dpr * view.oy);
  }

  /** Map a client (mouse) point to field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.ox) / view.scale,
      y: (clientY - rect.top - view.oy) / view.scale,
    };
  }

  function text(str, x, y, size, color, align = 'center', weight = 700, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function drawBackground(now) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#0b0626');
    grad.addColorStop(0.55, '#120a33');
    grad.addColorStop(1, '#05030f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const neb of NEBULAE) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, neb.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    for (const star of SKY_STARS) {
      const drift = (now * 0.006 * star.layer) % FIELD.height;
      const y = (star.y + drift) % FIELD.height;
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.0012 + star.tw));
      ctx.globalAlpha = twinkle * (0.35 + star.layer * 0.2);
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(star.x, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function starPath(cx, cy, points, outer, inner, rotation) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i += 1) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rotation + (i * Math.PI) / points;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawShard(shard, now) {
    const { x, y, radius: r } = shard;
    ctx.save();
    ctx.translate(x, y);
    if (shard.kind === KIND_STAR) {
      ctx.shadowColor = '#5ff2ff';
      ctx.shadowBlur = 14;
      starPath(0, 0, 4, r + 3, r * 0.38, shard.spin);
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#d8fbff');
      g.addColorStop(0.5, '#5ff2ff');
      g.addColorStop(1, '#1b9ec4');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (shard.kind === KIND_GOLD) {
      ctx.shadowColor = '#ffd94d';
      ctx.shadowBlur = 20;
      starPath(0, 0, 5, r + 5, r * 0.45, shard.spin);
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#fff7cf');
      g.addColorStop(0.5, '#ffd94d');
      g.addColorStop(1, '#e08a00');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.7, 0);
      ctx.moveTo(0, -r * 0.7);
      ctx.lineTo(0, r * 0.7);
      ctx.stroke();
    } else {
      // Void shard: a spiked dark orb with a pulsing ring — unmistakably bad.
      const pulse = 1 + 0.12 * Math.sin(now * 0.006 + shard.phase);
      ctx.shadowColor = '#ff4dd2';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#3a0a2e';
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = shard.spin + (i * Math.PI) / 4;
        const tip = r + 7;
        const x1 = Math.cos(a) * tip;
        const y1 = Math.sin(a) * tip;
        const x2 = Math.cos(a + Math.PI / 8) * r * 0.72;
        const y2 = Math.sin(a + Math.PI / 8) * r * 0.72;
        if (i === 0) ctx.moveTo(x1, y1);
        else ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ff4dd2';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 77, 210, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, (r + 9) * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawShip(ship) {
    const cx = ship.x + ship.width / 2;
    const cy = ship.y + ship.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ship.tilt);
    // Engine flame, flickering.
    const flameLen = 14 + ship.flame * 16 + (ship.dash > 0 ? 14 : 0);
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flameLen);
    fg.addColorStop(0, '#fff3a0');
    fg.addColorStop(0.5, '#ffb347');
    fg.addColorStop(1, 'rgba(255, 90, 0, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-7, 10);
    ctx.lineTo(0, 10 + flameLen);
    ctx.lineTo(7, 10);
    ctx.closePath();
    ctx.fill();
    // The catching scoop: an open arc above the hull.
    ctx.shadowColor = '#5ff2ff';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = '#8ff7ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -6, 34, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Hull: a sleek dart.
    const hg = ctx.createLinearGradient(0, -16, 0, 14);
    hg.addColorStop(0, '#bdf6ff');
    hg.addColorStop(0.45, '#37c8e8');
    hg.addColorStop(1, '#0d5f8a');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(26, -6, 34, 10);
    ctx.quadraticCurveTo(18, 13, 12, 8);
    ctx.quadraticCurveTo(0, 14, -12, 8);
    ctx.quadraticCurveTo(-18, 13, -34, 10);
    ctx.quadraticCurveTo(-26, -6, 0, -16);
    ctx.closePath();
    ctx.fill();
    // Cockpit.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -4, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(particles) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTexts(texts) {
    for (const t of texts) {
      text(t.text, t.x, t.y, t.size, t.color, 'center', 800, Math.min(1, (t.life / t.maxLife) * 1.6));
    }
  }

  function heart(x, y, size, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
    ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5d8f' : 'rgba(255, 93, 143, 0.18)';
    ctx.shadowColor = filled ? '#ff5d8f' : 'transparent';
    ctx.shadowBlur = filled ? 8 : 0;
    ctx.fill();
    ctx.restore();
  }

  function bar(x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.15)') {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  }

  function drawHud(state, best) {
    // Top band so the numbers stay readable over bright shards.
    const band = ctx.createLinearGradient(0, 0, 0, 70);
    band.addColorStop(0, 'rgba(4, 2, 16, 0.55)');
    band.addColorStop(1, 'rgba(4, 2, 16, 0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, FIELD.width, 70);

    // Lives, top left.
    for (let i = 0; i < 3; i += 1) heart(30 + i * 30, 26, 20, i < state.lives);
    text('LIVES', 24, 52, 10, 'rgba(255,255,255,0.65)', 'left', 700);

    // Score, top centre.
    text('SCORE', FIELD.width / 2, 14, 11, 'rgba(255,255,255,0.65)', 'center', 700);
    text(String(state.score), FIELD.width / 2, 38, 32, '#ffffff', 'center', 800);
    if (state.fever > 0) {
      const pulse = 0.7 + 0.3 * Math.sin(performance.now() * 0.012);
      text(`FEVER ×2 — ${Math.max(0, state.fever).toFixed(1)}s`, FIELD.width / 2, 60, 14, '#ffd94d', 'center', 800, pulse);
    } else if (state.combo >= 2) {
      text(`COMBO ×${state.combo}`, FIELD.width / 2, 60, 13, '#8ff7ff', 'center', 800);
      bar(FIELD.width / 2 - 55, 70, 110, 4, state.combo / 8, '#5ff2ff');
    }

    // Wave, top right.
    text(`WAVE ${state.wave}`, FIELD.width - 24, 26, 20, '#ffffff', 'right', 800);
    const waveFrac = (state.elapsed % 25) / 25;
    bar(FIELD.width - 134, 44, 110, 4, waveFrac, '#b78cff');

    // Dash, bottom left.
    const ready = state.ship.cooldown <= 0;
    text('DASH', 24, FIELD.height - 34, 10, 'rgba(255,255,255,0.65)', 'left', 700);
    bar(24, FIELD.height - 26, 90, 5, ready ? 1 : 1 - state.ship.cooldown / 1.6, ready ? '#5ff2ff' : '#7d8aa8');
    text(ready ? 'READY — SPACE / CLICK' : 'CHARGING…', 120, FIELD.height - 22, 10, 'rgba(255,255,255,0.6)', 'left', 600);

    // Hints, bottom right.
    text('M SOUND · P PAUSE', FIELD.width - 24, FIELD.height - 22, 10, 'rgba(255,255,255,0.5)', 'right', 600);

    if (state.fever > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 217, 77, ${0.25 + 0.15 * Math.sin(performance.now() * 0.008)})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, FIELD.width - 4, FIELD.height - 4);
      ctx.restore();
    }
  }

  function overlay(alpha) {
    ctx.fillStyle = `rgba(3, 2, 12, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best) {
    overlay(0.45);
    const blink = 0.55 + 0.45 * Math.sin(performance.now() * 0.004);
    const grad = ctx.createLinearGradient(FIELD.width / 2 - 260, 0, FIELD.width / 2 + 260, 0);
    grad.addColorStop(0, '#5ff2ff');
    grad.addColorStop(0.5, '#b78cff');
    grad.addColorStop(1, '#ff8ae2');
    ctx.save();
    ctx.font = `800 62px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#5ff2ff';
    ctx.shadowBlur = 26;
    ctx.fillStyle = grad;
    ctx.fillText('NOVA HARVEST', FIELD.width / 2, 150);
    ctx.restore();
    text('Catch the starfall. Dodge the void.', FIELD.width / 2, 200, 19, '#dfe9ff', 'center', 600);
    text('★  star shard  +10      ◆  supernova  +50      ✕  void shard  −1 life', FIELD.width / 2, 252, 15, '#ffffff', 'center', 600);
    text('Catch 8 in a row for FEVER ×2 points. Dash (Space / click) to shatter a void shard.', FIELD.width / 2, 282, 15, '#c9b8ff', 'center', 600);
    text('Move with the mouse or ← → keys. Every 25 seconds the sky gets faster.', FIELD.width / 2, 308, 14, 'rgba(255,255,255,0.65)', 'center', 600);
    text('CLICK OR PRESS SPACE TO PLAY', FIELD.width / 2, 372, 20, '#ffffff', 'center', 800, blink);
    if (best > 0) text(`BEST  ${best}`, FIELD.width / 2, 414, 16, '#ffd94d', 'center', 800);
  }

  function drawPaused() {
    overlay(0.6);
    text('PAUSED', FIELD.width / 2, FIELD.height / 2 - 20, 44, '#ffffff', 'center', 800);
    text('Press P to keep harvesting', FIELD.width / 2, FIELD.height / 2 + 26, 16, '#c9b8ff', 'center', 600);
  }

  function drawOver(state, best) {
    overlay(0.68);
    text('GAME OVER', FIELD.width / 2, 140, 52, '#ff5d8f', 'center', 800);
    text('FINAL SCORE', FIELD.width / 2, 208, 13, 'rgba(255,255,255,0.65)', 'center', 700);
    text(String(state.score), FIELD.width / 2, 248, 48, '#ffffff', 'center', 800);
    text(`WAVE ${state.wave}  ·  BEST COMBO ×${state.bestCombo}  ·  SHARDS CAUGHT ${state.stats.caught}`, FIELD.width / 2, 300, 15, '#dfe9ff', 'center', 600);
    if (state.score >= best && state.score > 0) {
      text('★ NEW BEST ★', FIELD.width / 2, 336, 17, '#ffd94d', 'center', 800);
    } else if (best > 0) {
      text(`BEST  ${best}`, FIELD.width / 2, 336, 16, '#ffd94d', 'center', 800);
    }
    const blink = 0.55 + 0.45 * Math.sin(performance.now() * 0.004);
    text('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 396, 18, '#ffffff', 'center', 800, blink);
  }

  function draw(state, screen, best) {
    resize();
    const now = performance.now();
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(now);
    for (const shard of state.shards) drawShard(shard, now);
    drawShip(state.ship);
    drawParticles(state.particles);
    drawTexts(state.texts);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawHud(state, best);
    }
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 40, 90, ${state.flash * 0.35})`;
      ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    }
    ctx.restore();
  }

  return { draw, toField };
}
