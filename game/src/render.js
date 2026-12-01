// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x800 playfield is scaled to fit the window and centred. Everything is drawn
// with canvas shapes and text: no images, no fonts, no network. The HUD is always
// part of the frame: score at the top, wave at the left, lives at the right.
import { COLORS, FIELD, LIVES, RUNNER } from './config.js';
import { KIND_FIREFLY, KIND_MOTH, KIND_STONE, KIND_SWARM, KIND_WALL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const PLANK_GAP = 64;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    ctx.font = `${weight || 700} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.45, COLORS.skyMid);
    g.addColorStop(0.75, COLORS.skyLow);
    g.addColorStop(1, COLORS.bridge);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const s of state.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.3 + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Moon, top right, with a soft halo.
    const mx = FIELD.width - 180;
    const my = 92;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
    glow.addColorStop(0, COLORS.moonGlow);
    glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 110, my - 110, 220, 220);
    ctx.fillStyle = COLORS.moon;
    ctx.beginPath();
    ctx.arc(mx, my, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(214, 178, 110, 0.5)';
    ctx.beginPath();
    ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2);
    ctx.arc(mx + 12, my + 14, 6, 0, Math.PI * 2);
    ctx.fill();

    // Distant rooftops and a pagoda silhouette on the horizon.
    ctx.fillStyle = '#171233';
    ctx.fillRect(0, FIELD.horizonY - 34, 220, 34);
    ctx.beginPath();
    ctx.moveTo(-10, FIELD.horizonY - 34);
    ctx.lineTo(110, FIELD.horizonY - 78);
    ctx.lineTo(230, FIELD.horizonY - 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(FIELD.width - 300, FIELD.horizonY - 26, 300, 26);
    ctx.beginPath();
    ctx.moveTo(FIELD.width - 310, FIELD.horizonY - 26);
    ctx.lineTo(FIELD.width - 150, FIELD.horizonY - 64);
    ctx.lineTo(FIELD.width + 10, FIELD.horizonY - 26);
    ctx.closePath();
    ctx.fill();
    // Mist band where the bridge vanishes.
    const mist = ctx.createLinearGradient(0, FIELD.horizonY - 30, 0, FIELD.horizonY + 46);
    mist.addColorStop(0, 'rgba(143, 127, 184, 0)');
    mist.addColorStop(0.5, 'rgba(143, 127, 184, 0.35)');
    mist.addColorStop(1, 'rgba(143, 127, 184, 0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, FIELD.horizonY - 30, FIELD.width, 76);
  }

  function drawBridge(state) {
    ctx.fillStyle = COLORS.bridge;
    ctx.fillRect(0, FIELD.horizonY, FIELD.width, FIELD.height - FIELD.horizonY);
    // Planks rushing toward the runner.
    ctx.strokeStyle = 'rgba(107, 85, 120, 0.55)';
    ctx.lineWidth = 3;
    const offset = state.scroll % PLANK_GAP;
    for (let y = FIELD.horizonY - PLANK_GAP + offset; y < FIELD.height; y += PLANK_GAP) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    // Lane guides.
    ctx.strokeStyle = 'rgba(255, 246, 216, 0.16)';
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 30]);
    for (const lane of [-0.5, 0.5]) {
      const x = FIELD.width / 2 + lane * FIELD.laneGap;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.horizonY + 10);
      ctx.lineTo(x, FIELD.height);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Stone curbs at the bridge edges.
    ctx.fillStyle = COLORS.bridgeEdge;
    ctx.fillRect(0, FIELD.horizonY, 26, FIELD.height - FIELD.horizonY);
    ctx.fillRect(FIELD.width - 26, FIELD.horizonY, 26, FIELD.height - FIELD.horizonY);
    ctx.fillStyle = 'rgba(255, 246, 216, 0.25)';
    ctx.fillRect(26, FIELD.horizonY, 4, FIELD.height - FIELD.horizonY);
    ctx.fillRect(FIELD.width - 30, FIELD.horizonY, 4, FIELD.height - FIELD.horizonY);
  }

  function drawEntity(e, time) {
    const alpha = Math.min(1, Math.max(0.25, (e.y - 40) / 140));
    ctx.globalAlpha = alpha;
    const cx = e.x;
    if (e.kind === KIND_STONE) {
      // A tall stone lantern: grey body, glowing window, cap.
      ctx.fillStyle = COLORS.stoneDark;
      roundRect(ctx, cx - e.w / 2 - 4, e.y - 8, e.w + 8, 26, 6);
      ctx.fill();
      ctx.fillStyle = COLORS.stone;
      roundRect(ctx, cx - e.w / 2, e.y + 14, e.w, e.h - 14, 8);
      ctx.fill();
      const glow = ctx.createRadialGradient(cx, e.y + e.h / 2, 4, cx, e.y + e.h / 2, 46);
      glow.addColorStop(0, COLORS.lanternGlow);
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 46, e.y + e.h / 2 - 46, 92, 92);
      ctx.fillStyle = COLORS.lanternBody;
      roundRect(ctx, cx - 22, e.y + e.h / 2 - 26, 44, 52, 6);
      ctx.fill();
      ctx.fillStyle = COLORS.stoneDark;
      ctx.fillRect(cx - e.w / 2, e.y + e.h - 12, e.w, 12);
    } else if (e.kind === KIND_WALL) {
      // A low paper screen: warm paper, wooden frame, painted wave.
      ctx.fillStyle = COLORS.wallTop;
      roundRect(ctx, cx - e.w / 2, e.y, e.w, e.h, 6);
      ctx.fill();
      ctx.fillStyle = COLORS.wall;
      ctx.fillRect(cx - e.w / 2, e.y, 8, e.h);
      ctx.fillRect(cx + e.w / 2 - 8, e.y, 8, e.h);
      ctx.fillRect(cx - e.w / 2, e.y, e.w, 8);
      ctx.strokeStyle = '#7a3b22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - e.w / 2 + 16, e.y + e.h - 12);
      ctx.quadraticCurveTo(cx - e.w / 4, e.y + 6, cx, e.y + e.h - 12);
      ctx.quadraticCurveTo(cx + e.w / 4, e.y + 6, cx + e.w / 2 - 16, e.y + e.h - 12);
      ctx.stroke();
    } else if (e.kind === KIND_SWARM) {
      // A drifting cloud of violet moths.
      for (let i = 0; i < 9; i += 1) {
        const a = time * 3 + (i * Math.PI * 2) / 9;
        const px = cx + Math.cos(a) * (e.w / 2 - 12) * (0.6 + 0.4 * Math.sin(a * 2));
        const py = e.y + e.h / 2 + Math.sin(a * 1.7) * (e.h / 2 - 10);
        ctx.fillStyle = i % 2 ? COLORS.swarm : '#d9c2ff';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(179, 136, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === KIND_FIREFLY) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 5 + e.driftPhase);
      const cy = e.y - e.alt + e.h / 2;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
      glow.addColorStop(0, `rgba(184, 255, 158, ${0.7 * pulse})`);
      glow.addColorStop(1, 'rgba(184, 255, 158, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 26, cy - 26, 52, 52);
      ctx.fillStyle = COLORS.firefly;
      ctx.beginPath();
      ctx.arc(cx, cy, 7 * pulse + 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === KIND_MOTH) {
      const cy = e.y - e.alt + e.h / 2;
      const flap = Math.sin(time * 9 + e.driftPhase) * 0.5;
      ctx.fillStyle = COLORS.moth;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(flap * 0.4);
      ctx.beginPath();
      ctx.ellipse(-11, -4, 13, 8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(11, -4, 13, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#8a6d00';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 4, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawRunner(state) {
    const runner = state.runner;
    // The jump arc, recomputed here from the runner's jump clock.
    let lift = 0;
    if (runner.jumpT > 0) {
      const t = 1 - runner.jumpT / RUNNER.jumpTime;
      lift = RUNNER.jumpHeight * Math.sin(Math.PI * t);
    }
    const top = FIELD.playerY - lift - RUNNER.height;
    const cx = runner.x;
    // Blink while invulnerable after a hit.
    if (runner.grace > 0 && Math.floor(state.time * 12) % 2 === 0) return;
    const glow = ctx.createRadialGradient(cx, top + 44, 6, cx, top + 44, 90);
    glow.addColorStop(0, COLORS.runnerGlow);
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 90, top - 46, 180, 180);
    // Little paper lantern body, warm and round, with a smiling face.
    ctx.fillStyle = '#ff9d3c';
    roundRect(ctx, cx - 30, top + 6, 60, 66, 26);
    ctx.fill();
    ctx.fillStyle = COLORS.lanternBody;
    roundRect(ctx, cx - 26, top + 12, 52, 54, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 90, 20, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 26, top + 28);
    ctx.lineTo(cx + 26, top + 28);
    ctx.moveTo(cx - 26, top + 48);
    ctx.lineTo(cx + 26, top + 48);
    ctx.stroke();
    // Cap, handle and tassel.
    ctx.fillStyle = '#8a4b1f';
    ctx.fillRect(cx - 12, top, 24, 8);
    ctx.strokeStyle = '#8a4b1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, top - 2, 10, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#e85d3d';
    ctx.fillRect(cx - 4, top + 72, 8, 14);
    // Face.
    ctx.fillStyle = '#4a2408';
    ctx.beginPath();
    ctx.arc(cx - 10, top + 34, 3.4, 0, Math.PI * 2);
    ctx.arc(cx + 10, top + 34, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a2408';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, top + 44, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(state) {
    for (const f of state.floats) {
      if (!f.active) continue;
      ctx.globalAlpha = Math.min(1, f.ttl / 0.5);
      text(f.text, f.x, f.y, 24, f.color, 'center');
    }
    ctx.globalAlpha = 1;
  }

  function drawFlame(x, y, size, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.bezierCurveTo(8, -4, 10, 4, 6, 9);
    ctx.bezierCurveTo(3, 12, -3, 12, -6, 9);
    ctx.bezierCurveTo(-10, 4, -8, -4, 0, -12);
    ctx.closePath();
    ctx.fillStyle = lit ? '#ff9d3c' : 'rgba(201, 184, 232, 0.25)';
    ctx.fill();
    if (lit) {
      ctx.fillStyle = COLORS.lanternBody;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.bezierCurveTo(5, 1, 5, 6, 0, 8);
      ctx.bezierCurveTo(-5, 6, -5, 1, 0, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state) {
    // Score, big, at the top centre.
    text(`SCORE ${Math.floor(state.score)}`, FIELD.width / 2, 52, 40, COLORS.hudText, 'center');
    if (state.combo >= 2) {
      text(`COMBO x${state.combo}`, FIELD.width / 2, 84, 22, COLORS.moth, 'center');
    }
    // Wave, top left.
    text(`WAVE ${state.wave}`, 28, 52, 28, COLORS.hudText, 'left');
    // Lives, top right, as little flames.
    for (let i = 0; i < LIVES; i += 1) {
      drawFlame(FIELD.width - 40 - i * 36, 44, 26, i < state.lives);
    }
    if (state.elapsed < 6 && state.wave === 1) {
      text('← →  switch lane      ↑ / SPACE  jump', FIELD.width / 2, FIELD.height - 28, 20, COLORS.hudDim, 'center', 600);
    }
  }

  function drawPanel(title, lines, prompt, accent, yOffset) {
    const width = 640;
    const height = 150 + lines.length * 36 + 84;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2 + (yOffset || 0);
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, width, height, 18);
    ctx.stroke();
    text(title, FIELD.width / 2, y + 72, 52, accent || COLORS.hudText, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 122 + i * 36, 22, COLORS.hudDim, 'center', 500);
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, COLORS.moth, 'center');
  }

  /** Paint one frame: the night bridge, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.skyTop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.shake > 0) {
      const s = state.shake * 9;
      ctx.translate(Math.sin(state.time * 97) * s, Math.cos(state.time * 89) * s);
    }
    drawSky(state);
    drawBridge(state);
    for (const e of state.entities) {
      if (!e.active) continue;
      drawEntity(e, state.time);
    }
    drawRunner(state);
    drawParticles(state);
    drawFloats(state);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawPanel('LANTERN RUN', [
        'Carry your little lantern down the night bridge.',
        'Switch lanes with ← → , jump the paper walls with ↑ or SPACE.',
        'Catch fireflies to build a combo — golden moths pay 50 x combo.',
        'Stone lanterns cannot be jumped. Three flames, then the night ends.',
        `BEST ${Math.floor(best)}`,
      ], 'Press SPACE or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The bridge will wait for you.'], 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      drawPanel('GAME OVER', [
        `FINAL SCORE  ${Math.floor(state.score)}`,
        `WAVE REACHED  ${state.wave}`,
        `BEST  ${Math.floor(best)}`,
      ], 'Press R or SPACE to run again', COLORS.danger, -70);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
