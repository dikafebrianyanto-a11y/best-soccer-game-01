// Senja Liga — rendering: the dusk stadium, the pitch, the players, the
// ball with its shadow, the scoreboard, and every screen's backdrop.
// Everything is drawn with canvas paths; there are no image assets.

import {
  VIEW_W, VIEW_H, HUD_H, PITCH, GOAL_MOUTH, GOAL_DEPTH,
  PLAYER_R, BALL_R, TEAMS, UPGRADES,
} from './config.js';
import { clamp } from './random.js';
import { playerScore, opponentScore, clockText, shootoutScoreText } from './match.js';
import { sortedTable, playerFixture } from './season.js';

let crowdDots = null;

function buildCrowd() {
  const dots = [];
  for (let i = 0; i < 420; i++) {
    dots.push({
      x: Math.random() * VIEW_W,
      y: Math.random() < 0.5 ? 78 + Math.random() * 26 : 668 + Math.random() * 26,
      c: ['#fbbf24', '#f87171', '#60a5fa', '#a78bfa', '#34d399', '#f472b6'][i % 6],
      ph: Math.random() * Math.PI * 2,
      s: 2 + Math.random() * 2,
    });
  }
  return dots;
}

export function drawBackground(ctx, crowd, t) {
  if (!crowdDots) crowdDots = buildCrowd();
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1e1b4b');
  sky.addColorStop(0.45, '#7c2d12');
  sky.addColorStop(0.75, '#431407');
  sky.addColorStop(1, '#0f172a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun.
  const sun = ctx.createRadialGradient(1080, 92, 4, 1080, 92, 90);
  sun.addColorStop(0, 'rgba(251,191,36,0.9)');
  sun.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(960, 0, 260, 190);
  // Stands, top and bottom, with a crowd that bounces when excited.
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 66, VIEW_W, 44);
  ctx.fillRect(0, 664, VIEW_W, 44);
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 66, VIEW_W, 4);
  ctx.fillRect(0, 660, VIEW_W, 4);
  for (const d of crowdDots) {
    const bounce = crowd * Math.abs(Math.sin(t * 9 + d.ph)) * 7;
    ctx.fillStyle = d.c;
    ctx.beginPath();
    ctx.arc(d.x, d.y - bounce, d.s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPitch(ctx) {
  // Mow stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(PITCH.x + (PITCH.w / 12) * i, PITCH.y, PITCH.w / 12 + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const left of [true, false]) {
    const bx = left ? PITCH.x : PITCH.x + PITCH.w - 150;
    ctx.strokeRect(bx, PITCH.y + 120, 150, PITCH.h - 240);
    const sx = left ? PITCH.x : PITCH.x + PITCH.w - 62;
    ctx.strokeRect(sx, PITCH.y + 190, 62, PITCH.h - 380);
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 108 : PITCH.x + PITCH.w - 108, PITCH.y + PITCH.h / 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI],
    [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

export function drawGoal(ctx, left) {
  const cy = PITCH.y + PITCH.h / 2;
  const gx = left ? PITCH.x - GOAL_DEPTH : PITCH.x + PITCH.w;
  const gy = cy - GOAL_MOUTH / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(left ? gx : PITCH.x + PITCH.w, gy, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(left ? gx : PITCH.x + PITCH.w, gy, GOAL_DEPTH, GOAL_MOUTH);
  // Net mesh.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const x = gx + (GOAL_DEPTH / 6) * i;
    ctx.beginPath();
    ctx.moveTo(left ? x : PITCH.x + PITCH.w + GOAL_DEPTH - (GOAL_DEPTH / 6) * i, gy);
    ctx.lineTo(left ? x : PITCH.x + PITCH.w + GOAL_DEPTH - (GOAL_DEPTH / 6) * i, gy + GOAL_MOUTH);
    ctx.stroke();
  }
  for (let j = 1; j < 8; j++) {
    const y = gy + (GOAL_MOUTH / 8) * j;
    ctx.beginPath();
    ctx.moveTo(left ? gx : PITCH.x + PITCH.w, y);
    ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.w + GOAL_DEPTH, y);
    ctx.stroke();
  }
}

export function drawPlayer(ctx, p, t) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + PLAYER_R * 0.85, PLAYER_R * 0.9, PLAYER_R * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit: circle, darker ring, number.
  ctx.fillStyle = p.team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Facing tick: the direction the player runs.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER_R + 5), p.y + Math.sin(p.facing) * (PLAYER_R + 5));
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Name tag for the ball carrier and the controlled player.
  if (p.controlled) {
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 5, 0, Math.PI * 2);
    ctx.stroke();
    // Stamina bar under the controlled player.
    const w = 40;
    const frac = p.stamina / p.staminaMax;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 8, w, 5);
    ctx.fillStyle = frac > 0.3 ? '#4ade80' : '#f87171';
    ctx.fillRect(p.x - w / 2, p.y + PLAYER_R + 8, w * frac, 5);
  }
}

export function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 260;
  const shadowR = BALL_R * (1 - Math.min(0.45, lift / 500));
  const shadowY = ball.y + BALL_R * 0.9;
  ctx.fillStyle = `rgba(0,0,0,${0.35 - Math.min(0.2, lift / 900)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, shadowY, shadowR, shadowR * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift * 0.45;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon patches so the ball reads while spinning.
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  const a = ball.spin;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(ang) * 5.5 * scale, by + Math.sin(ang) * 5.5 * scale, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScoreboard(ctx, match) {
  const home = match.homeTeam;
  const away = match.awayTeam;
  const w = 560;
  const x = (VIEW_W - w) / 2;
  ctx.fillStyle = 'rgba(2,6,23,0.82)';
  roundRect(ctx, x, 8, w, 48, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251,191,36,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, 8, w, 48, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home kit chip, name, score, away name, kit chip.
  ctx.fillStyle = home.color;
  ctx.beginPath();
  ctx.arc(x + 26, 32, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(home.short, x + 44, 32);
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.scoreH} - ${match.scoreA}`, VIEW_W / 2, 33);
  ctx.font = 'bold 19px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(away.short, x + w - 44, 32);
  ctx.fillStyle = away.color;
  ctx.beginPath();
  ctx.arc(x + w - 26, 32, 10, 0, Math.PI * 2);
  ctx.fill();
  // Clock and matchday, right of the board.
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(clockText(match), x + w + 14, 33);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px sans-serif';
  ctx.fillText(`MD ${match.season.matchday}/5`, x + w + 66, 33);
  // Coins, left of the board.
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Koin ${match.season.coins}`, x - 14, 33);
}

export function drawCommentary(ctx, text) {
  ctx.fillStyle = 'rgba(2,6,23,0.75)';
  roundRect(ctx, 64, 668, 1152, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'italic 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, 689);
}

export function drawBanner(ctx, text, t) {
  const scale = 1 + 0.12 * Math.sin(t * 6);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.font = '900 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#7c2d12';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#fde047';
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = '900 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JEDA', VIEW_W / 2, 320);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('P — lanjut  •  R — ulang pertandingan  •  M — suara', VIEW_W / 2, 370);
}

export function drawControlsHint(ctx) {
  ctx.fillStyle = 'rgba(226,232,240,0.85)';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD/←↑↓→ gerak  •  Shift lari  •  Spasi oper  •  X/klik tembak  •  Tab ganti pemain  •  P jeda', 70, 700);
}

// --- Season hub ------------------------------------------------------

export function drawHub(ctx, season, hover) {
  drawBackground(ctx, 0.25, 0);
  ctx.fillStyle = 'rgba(2,6,23,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SENJA LIGA', 70, 78);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Musim 2026/27  •  Pekan ${season.matchday}/5  •  Koin: ${season.coins}`, 72, 110);

  // League table.
  const rows = sortedTable(season);
  const tx = 70;
  const ty = 140;
  const tw = 560;
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  roundRect(ctx, tx, ty, tw, 44 + rows.length * 40, 12);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KLASEMEN', tx + 16, ty + 28);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'right';
  ctx.fillText('M  M  S  SG  Poin', tx + tw - 16, ty + 28);
  rows.forEach((r, i) => {
    const y = ty + 44 + i * 40 + 20;
    const team = TEAMS.find((t) => t.id === r.id);
    ctx.fillStyle = r.id === 'PEL' ? '#fbbf24' : '#e2e8f0';
    ctx.font = (r.id === 'PEL' ? 'bold ' : '') + '16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}.`, tx + 16, y);
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(tx + 52, y - 1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = r.id === 'PEL' ? '#fbbf24' : '#e2e8f0';
    ctx.fillText(team.name, tx + 68, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${r.p}  ${r.w}  ${r.d}  ${r.gf - r.ga}  ${r.pts}`, tx + tw - 16, y);
    // Form: last five results.
    const form = (season.form[r.id] || []).join(' ');
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.fillText(form, tx + tw - 150, y);
  });

  // Next fixture card.
  const fx = playerFixture(season);
  const fx2 = fx ? { home: TEAMS.find((t) => t.id === fx.home), away: TEAMS.find((t) => t.id === fx.away) } : null;
  const cx = 670;
  const cy = 140;
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  roundRect(ctx, cx, cy, 540, 150, 12);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LAGA BERIKUTNYA', cx + 18, cy + 28);
  if (fx2) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`${fx2.home.name}  vs  ${fx2.away.name}`, cx + 18, cy + 68);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '16px sans-serif';
    ctx.fillText(fx2.home.id === 'PEL' || fx2.away.id === 'PEL'
      ? (fx2.home.id === 'PEL' ? 'Kandang — Stadion Pelita' : 'Tandang')
      : '', cx + 18, cy + 100);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('ENTER — mainkan laga', cx + 18, cy + 128);
  }

  // Upgrade shop.
  const sx = 670;
  const sy = 310;
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  roundRect(ctx, sx, sy, 540, 250, 12);
  ctx.fill();
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TOKO PENINGKATAN  (tekan 1-4 atau klik)', sx + 18, sy + 28);
  UPGRADES.forEach((u, i) => {
    const level = season.upgrades[u.id] || 0;
    const y = sy + 58 + i * 46;
    const maxed = level >= u.max;
    const cost = maxed ? 0 : u.costs[level];
    const afford = !maxed && season.coins >= cost;
    ctx.fillStyle = afford ? 'rgba(74,222,128,0.16)' : 'rgba(148,163,184,0.10)';
    roundRect(ctx, sx + 12, y - 18, 516, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${u.name}  ${'●'.repeat(level)}${'○'.repeat(u.max - level)}`, sx + 24, y - 2);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px sans-serif';
    ctx.fillText(u.desc, sx + 24, y + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = maxed ? '#94a3b8' : afford ? '#4ade80' : '#f87171';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(maxed ? 'MAKS' : `${cost} koin`, sx + 516, y + 5);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '15px sans-serif';
  ctx.fillText('Koin didapat dari hasil laga: menang 120, seri 50, kalah 20, +15 per gol.', 70, 640);
  ctx.fillText('Stamina terkuras saat lari cepat; jaga pemain bintangnya tetap segar.', 70, 664);
  void hover;
}

// --- Title, result, champion, shootout -------------------------------

export function drawTitle(ctx, t) {
  drawBackground(ctx, 0.4, t);
  drawPitch(ctx);
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '900 96px sans-serif';
  ctx.fillText('SENJA LIGA', VIEW_W / 2, 260);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Liga sepak bola lima lawan lima di bawah langit senja', VIEW_W / 2, 312);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Satu musim, lima pekan, satu trofi. Bawa Pelita FC jadi juara.', VIEW_W / 2, 350);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 24px sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan ENTER untuk memulai musim', VIEW_W / 2, 430);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD gerak  •  Shift lari  •  Spasi oper  •  X / klik tembak  •  P jeda  •  M suara', VIEW_W / 2, 480);
}

export function drawResult(ctx, match, coins, t) {
  drawBackground(ctx, 0.5, t);
  ctx.fillStyle = 'rgba(2,6,23,0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const mine = playerScore(match);
  const theirs = opponentScore(match);
  const verdict = mine > theirs ? 'MENANG!' : mine === theirs ? 'SERI' : 'KALAH';
  const color = mine > theirs ? '#4ade80' : mine === theirs ? '#fde047' : '#f87171';
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = '900 64px sans-serif';
  ctx.fillText(verdict, VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`${match.homeTeam.name}  ${match.scoreH} - ${match.scoreA}  ${match.awayTeam.name}`, VIEW_W / 2, 260);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  const scorers = match.scorers.length
    ? match.scorers.map((s) => `${s.name} ${s.minute}`).join('   •   ')
    : 'Tanpa gol';
  ctx.fillText(`Pencetak gol: ${scorers}`, VIEW_W / 2, 310);
  if (match.shootout) {
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`Adu penalti: ${shootoutScoreText(match)} — ${match.shootoutWinner === 'player' ? 'Pelita menang adu penalti!' : 'Lawan menang adu penalti.'}`, VIEW_W / 2, 344);
  }
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`+${coins} koin`, VIEW_W / 2, 396);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan ENTER untuk kembali ke markas', VIEW_W / 2, 460);
  ctx.globalAlpha = 1;
}

export function drawChampion(ctx, season, t) {
  drawBackground(ctx, 1, t);
  ctx.fillStyle = 'rgba(2,6,23,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const won = season.champion === 'PEL';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#fde047' : '#e2e8f0';
  ctx.font = '900 72px sans-serif';
  ctx.fillText(won ? 'JUARA SENJA LIGA!' : 'MUSIM BERAKHIR', VIEW_W / 2, 210);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#fff';
  const champ = TEAMS.find((x) => x.id === season.champion);
  ctx.fillText(`Trofi musim 2026/27: ${champ ? champ.name : ''}`, VIEW_W / 2, 270);
  // Trophy.
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 390, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 46, 380);
  ctx.quadraticCurveTo(VIEW_W / 2 - 84, 380, VIEW_W / 2 - 70, 420);
  ctx.moveTo(VIEW_W / 2 + 46, 380);
  ctx.quadraticCurveTo(VIEW_W / 2 + 84, 380, VIEW_W / 2 + 70, 420);
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(VIEW_W / 2 - 8, 436, 16, 26);
  ctx.fillRect(VIEW_W / 2 - 30, 462, 60, 10);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  const pelRow = season.table.find((r) => r.id === 'PEL');
  const pelRank = sortedTable(season).findIndex((r) => r.id === 'PEL') + 1;
  ctx.fillText(`Pelita FC finis di peringkat ${pelRank} dengan ${pelRow.pts} poin.`, VIEW_W / 2, 520);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 22px sans-serif';
  const pulse = 0.7 + 0.3 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  ctx.fillText('Tekan ENTER untuk musim baru', VIEW_W / 2, 580);
  ctx.globalAlpha = 1;
}

export function drawShootout(ctx, match, t) {
  const s = match.shootout;
  drawBackground(ctx, 0.7, t);
  drawPitch(ctx);
  drawGoal(ctx, true);
  drawGoal(ctx, false);
  // The goal the player attacks, with aim zones.
  const cy = PITCH.y + PITCH.h / 2;
  const gx = PITCH.x + PITCH.w;
  ctx.fillStyle = 'rgba(2,6,23,0.78)';
  roundRect(ctx, 340, 60, 600, 84, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ADU PENALTI  •  ${shootoutScoreText(match)}`, VIEW_W / 2, 96);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(s.message, VIEW_W / 2, 126);
  // Aim target.
  if (s.state === 'aim' && s.turn === 'player') {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.aim.x, s.aim.y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.aim.x - 22, s.aim.y);
    ctx.lineTo(s.aim.x + 22, s.aim.y);
    ctx.moveTo(s.aim.x, s.aim.y - 22);
    ctx.lineTo(s.aim.x, s.aim.y + 22);
    ctx.stroke();
  }
  // Kicks tally.
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  const kicks = s.kicks.map((k) => (k.scored ? '●' : '○')).join(' ');
  ctx.fillText(`Tendangan: ${kicks || '—'}`, VIEW_W / 2, 640);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
