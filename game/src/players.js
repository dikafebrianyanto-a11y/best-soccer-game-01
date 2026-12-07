// Senja Liga — players: creation, movement, stamina, tackling, passing
// and shooting, plus the AI that runs the other nine players on the pitch.
// The controlled player is whoever on the user's team is nearest the ball.

import {
  PITCH, PLAYER_R, BALL_R, WALK_SPEED, SPRINT_SPEED, GK_SPEED,
  STAMINA_MAX, SPRINT_DRAIN, STAMINA_REGEN, TIRED_BELOW,
  FORMATION, SQUAD_NAMES, PASS_SPEED, SHOT_SPEED, MAX_SHOT_SPEED,
} from './config.js';
import { clamp, dist, angleTo } from './random.js';
import { clampToPitch, kickBall, ballSpeed } from './physics.js';
import { playKick, playPass } from './audio.js';

export function makePlayer(team, slot, attackRight) {
  const form = FORMATION[slot];
  const names = SQUAD_NAMES[team.id] || SQUAD_NAMES.PEL;
  return {
    team,
    slot,
    role: form.role,
    num: form.num,
    name: names[slot] || 'Pemain',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: attackRight ? 0 : Math.PI,
    speed: WALK_SPEED,
    stamina: STAMINA_MAX,
    staminaMax: STAMINA_MAX,
    homeX: 0,
    homeY: 0,
    controlled: false,
    tackleTimer: 0,
    stealCooldown: 0,
    aiThink: Math.random() * 0.2,
    hasBallFlash: 0,
  };
}

// Place both teams in formation, each on its own side: a team lines up
// from its own goal, so its own attackRight decides which half it starts in.
export function lineUp(players) {
  for (const p of players) {
    const f = FORMATION[p.slot];
    const fx = p.team.attackRight ? f.x : 1 - f.x;
    p.homeX = PITCH.x + PITCH.w * fx;
    p.homeY = PITCH.y + PITCH.h * f.y;
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.facing = p.team.attackRight ? 0 : Math.PI;
    p.stamina = p.staminaMax;
  }
}

export function goalCenter(attackRight) {
  const cy = PITCH.y + PITCH.h / 2;
  return attackRight
    ? { x: PITCH.x + PITCH.w, y: cy }
    : { x: PITCH.x, y: cy };
}

export function speedOf(p, upgrades) {
  let s = p.slot === 0 ? GK_SPEED : WALK_SPEED;
  if (p.team.id === 'PEL') s *= 1 + 0.08 * (upgrades.pace || 0);
  s *= p.team.strength;
  if (p.stamina < TIRED_BELOW) s *= 0.78; // tired legs are slow legs
  return s;
}

function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const step = Math.min(d, speed * dt);
  const nx = p.x + ((tx - p.x) / d) * step;
  const ny = p.y + ((ty - p.y) / d) * step;
  p.facing = Math.atan2(ny - p.y, nx - p.x);
  p.x = nx;
  p.y = ny;
  const c = clampToPitch(p.x, p.y, PLAYER_R);
  p.x = c.x;
  p.y = c.y;
}

// The human's player: WASD/arrows run, Shift sprints, Space passes,
// X or a mouse click shoots toward the goal (or toward the click).
export function updateControlled(p, match, dt, upgrades) {
  const { input } = match;
  const axis = input.axis();
  const wantSprint = input.sprint() && p.stamina > 1 && (axis.x !== 0 || axis.y !== 0);
  let speed = speedOf(p, upgrades);
  if (wantSprint) {
    speed = SPRINT_SPEED * (1 + 0.08 * (upgrades.pace || 0));
    p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN * dt);
  } else {
    p.stamina = Math.min(p.staminaMax, p.stamina + STAMINA_REGEN * dt);
  }
  const nx = p.x + axis.x * speed * dt;
  const ny = p.y + axis.y * speed * dt;
  if (axis.x !== 0 || axis.y !== 0) p.facing = Math.atan2(axis.y, axis.x);
  const c = clampToPitch(nx, ny, PLAYER_R);
  p.x = c.x;
  p.y = c.y;

  const ball = match.ball;
  if (ball.owner === p) {
    if (input.pressed(' ') || input.pressed('space')) {
      doPass(match, p);
    } else if (input.pressed('x') || input.mouse.clicked) {
      doShoot(match, p, upgrades, input.mouse.clicked
        ? { x: input.mouse.clickX, y: input.mouse.clickY }
        : null);
    }
  } else if (input.pressed(' ') || input.pressed('space')) {
    tryTackle(match, p);
  }
  if (input.pressed('tab')) {
    match.switchControl();
  }
}

// Pick the teammate best placed to receive: ahead of the passer, open.
export function pickPassTarget(match, passer) {
  const mates = match.players.filter((q) => q.team === passer.team && q !== passer);
  const attackRight = passer.team.attackRight;
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.sqrt(dx * dx + dy * dy) || 1;
    const forward = attackRight ? dx / d : -dx / d;
    const towardGoal = attackRight ? m.x : PITCH.x + PITCH.w - m.x;
    const opponentsNear = match.players.filter(
      (q) => q.team !== passer.team && dist(q.x, q.y, m.x, m.y) < 70,
    ).length;
    const score = forward * 2 + (towardGoal / PITCH.w) * 1.2 - opponentsNear * 0.9 - d / 900;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function doPass(match, passer) {
  const target = pickPassTarget(match, passer);
  if (!target) return false;
  const lead = 0.25;
  const tx = target.x + target.vx * lead;
  const ty = target.y + target.vy * lead;
  const d = dist(passer.x, passer.y, tx, ty);
  const angle = angleTo(passer.x, passer.y, tx, ty);
  const power = Math.min(PASS_SPEED + d * 0.45, 640);
  kickBall(match.ball, angle, power, 0.08, passer);
  match.ball.intendedReceiver = target;
  playPass();
  match.onPass(passer, target);
  return true;
}

export function doShoot(match, shooter, upgrades, aimPoint) {
  const attackRight = shooter.team.attackRight;
  const goal = goalCenter(attackRight);
  let tx = goal.x;
  let ty = goal.y;
  if (aimPoint) {
    // A mouse click aims the shot; clamp it inside the goal mouth.
    tx = attackRight ? PITCH.x + PITCH.w + 10 : PITCH.x - 10;
    ty = clamp(aimPoint.y, PITCH.y + PITCH.h / 2 - 62, PITCH.y + PITCH.h / 2 + 62);
  } else {
    // Keyboard shot: pick a corner, away from the keeper. AI shooters
    // are not perfect: their aim wobbles and one in eight goes wide.
    const keeper = match.players.find((q) => q.team !== shooter.team && q.slot === 0);
    const corner = keeper && keeper.y > PITCH.y + PITCH.h / 2 ? -1 : 1;
    ty = goal.y + corner * 52;
    if (!shooter.controlled) {
      ty += (Math.random() - 0.5) * 36;
      if (Math.random() < 0.12) ty = goal.y + corner * (95 + Math.random() * 35);
    }
  }
  const d = dist(shooter.x, shooter.y, tx, ty);
  const angle = angleTo(shooter.x, shooter.y, tx, ty);
  const shotBonus = 1 + 0.1 * (upgrades.shot || 0);
  const power = Math.min(SHOT_SPEED * shotBonus + d * 0.12, MAX_SHOT_SPEED);
  kickBall(match.ball, angle, power, 0.45, shooter);
  playKick(0.8);
  match.onShot(shooter);
}

// A fast ball on target meets the goalkeeper: if he is on its line he
// parries it away instead of letting it through. Returns true on a save.
export function tryGoalkeeperSave(match) {
  const ball = match.ball;
  if (ball.owner || ball.z > 26) return false;
  if (ballSpeed(ball) < 300) return false;
  for (const gk of match.players.filter((p) => p.slot === 0)) {
    const towardGoal = gk.team.attackRight ? ball.vx > 0 : ball.vx < 0;
    if (!towardGoal) continue;
    if (dist(gk.x, gk.y, ball.x, ball.y) > PLAYER_R + BALL_R + 12) continue;
    // Parry: kill the shot, deflect it wide, keeper claims the moment.
    ball.vx = -ball.vx * 0.22 + (Math.random() - 0.5) * 120;
    ball.vy = (Math.random() - 0.5) * 320;
    ball.vz = 50;
    ball.lastTouch = gk;
    match.onSave(gk);
    return true;
  }
  return false;
}

// A defender standing on the ball carrier can win it back.
export function tryTackle(match, defender) {
  const ball = match.ball;
  if (!ball.owner || ball.owner.team === defender.team) return false;
  if (dist(defender.x, defender.y, ball.owner.x, ball.owner.y) > 34) return false;
  if (defender.stealCooldown > 0) return false;
  defender.stealCooldown = 0.6;
  const chance = defender.controlled ? 0.55 : 0.38;
  if (Math.random() < chance) {
    ball.owner = defender;
    ball.lastTouch = defender;
    match.onSteal(defender);
    return true;
  }
  return false;
}

// AI for one outfield player or goalkeeper.
export function updateAI(p, match, dt, upgrades) {
  const ball = match.ball;
  const attackRight = p.team.attackRight;
  const myGoal = goalCenter(!attackRight);
  const theirGoal = goalCenter(attackRight);
  p.aiThink -= dt;
  p.stealCooldown = Math.max(0, p.stealCooldown - dt);

  // Goalkeeper: hold the line, track the ball, dive at fast shots.
  if (p.slot === 0) {
    const guardX = myGoal.x + (attackRight ? -26 : 26);
    let gy = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45;
    const shotComing = !ball.owner && ballSpeed(ball) > 380 &&
      ((attackRight && ball.vx < 0) || (!attackRight && ball.vx > 0));
    if (shotComing) {
      // Dive at where the ball will cross the line, not where it is now.
      const tGoal = Math.abs((myGoal.x - ball.x) / ball.vx);
      gy = ball.y + ball.vy * Math.min(tGoal, 0.6);
    }
    const speed = GK_SPEED * (p.team.id === 'PEL' ? 1 + 0.12 * (upgrades.keeper || 0) : 1);
    moveToward(p, guardX, clamp(gy, PITCH.y + 60, PITCH.y + PITCH.h - 60), speed, dt);
    p.facing = attackRight ? Math.PI : 0;
    return;
  }

  const speed = speedOf(p, upgrades) * 0.94;
  const mates = match.players.filter((q) => q.team === p.team);
  const foes = match.players.filter((q) => q.team !== p.team);

  if (ball.owner === p) {
    // With the ball: drive at goal, pass when pressed, shoot in range.
    const dGoal = dist(p.x, p.y, theirGoal.x, theirGoal.y);
    const nearestFoe = Math.min(...foes.map((q) => dist(q.x, q.y, p.x, p.y)));
    if (dGoal < 240 && Math.random() < dt * 1.1) {
      doShoot(match, p, upgrades, null);
      return;
    }
    if (nearestFoe < 55 && Math.random() < dt * 1.6) {
      doPass(match, p);
      return;
    }
    if (p.aiThink <= 0) {
      p.aiThink = 0.5 + Math.random() * 0.4;
      // Dribble toward goal, veering away from the nearest defender.
      const foe = foes.reduce((a, b) => (dist(a.x, a.y, p.x, p.y) < dist(b.x, b.y, p.x, p.y) ? a : b));
      let tx = theirGoal.x;
      let ty = theirGoal.y + (Math.random() - 0.5) * 160;
      if (dist(foe.x, foe.y, p.x, p.y) < 90) {
        ty += p.y < foe.y ? -70 : 70;
      }
      p.aiTarget = { x: tx, y: ty };
    }
    const t = p.aiTarget || theirGoal;
    moveToward(p, t.x, t.y, speed, dt);
    return;
  }

  if (!ball.owner) {
    // Loose ball: the nearest player of each team chases it.
    const nearestMate = mates.reduce((a, b) => (dist(a.x, a.y, ball.x, ball.y) < dist(b.x, b.y, ball.x, ball.y) ? a : b));
    if (nearestMate === p) {
      const lead = 0.18;
      moveToward(p, ball.x + ball.vx * lead, ball.y + ball.vy * lead, speed * 1.06, dt);
    } else {
      holdShape(p, match, dt, speed);
    }
    return;
  }

  if (ball.owner.team === p.team) {
    // Teammate has it: make a run, spread wide, offer a pass.
    const anchor = anchorFor(p, attackRight, ball);
    moveToward(p, anchor.x, anchor.y, speed * 0.85, dt);
    return;
  }

  // Defending: nearest presses the carrier, the rest hold shape and mark.
  const carrier = ball.owner;
  const nearestMate = mates.reduce((a, b) => (dist(a.x, a.y, carrier.x, carrier.y) < dist(b.x, b.y, carrier.x, carrier.y) ? a : b));
  if (nearestMate === p) {
    moveToward(p, carrier.x, carrier.y, speed * 1.04, dt);
    if (dist(p.x, p.y, carrier.x, carrier.y) < 30) tryTackle(match, p);
  } else {
    holdShape(p, match, dt, speed);
  }
}

// Formation anchor, shifted toward the ball so the shape breathes with play.
function anchorFor(p, attackRight, ball) {
  const fx = attackRight ? FORMATION[p.slot].x : 1 - FORMATION[p.slot].x;
  const shift = ((ball.x - (PITCH.x + PITCH.w / 2)) / PITCH.w) * 130;
  return {
    x: PITCH.x + PITCH.w * fx + shift * (p.slot >= 3 ? 1 : 0.4),
    y: PITCH.y + PITCH.h * FORMATION[p.slot].y + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.18,
  };
}

function holdShape(p, match, dt, speed) {
  const ball = match.ball;
  const a = anchorFor(p, p.team.attackRight, ball);
  moveToward(p, a.x, a.y, speed * 0.8, dt);
}

// After a tackle or a loose ball, the first player on it takes possession.
export function collectLooseBall(match) {
  const ball = match.ball;
  if (ball.owner || ball.z > 14) return;
  if (ballSpeed(ball) > 320) return; // too hot to trap
  for (const p of match.players) {
    if (dist(p.x, p.y, ball.x, ball.y) < PLAYER_R + BALL_R + 2) {
      ball.owner = p;
      ball.lastTouch = p;
      if (p.team.id === 'PEL' && !p.controlled) match.switchControlTo(p);
      break;
    }
  }
}
