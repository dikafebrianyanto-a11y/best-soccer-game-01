// Senja Liga — ball physics: rolling, friction, the shot's rise (z height
// with a shadow), bounces off the touchlines and goal detection.
// The ball is the only object with z; players stay on the ground.

import { PITCH, GOAL_MOUTH, GOAL_DEPTH, BALL_R } from './config.js';
import { clamp } from './random.js';

export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0, // height above the pitch; a rising shot lifts and shrinks its shadow
    vz: 0,
    vx: 0,
    vy: 0,
    owner: null, // the player dribbling it, or null when loose
    lastTouch: null,
    spin: 0,
  };
}

export function resetBall(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.z = 0;
  ball.vz = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
}

// Kick the ball in a direction. power is px/s; lift 0..1 raises it.
export function kickBall(ball, angle, power, lift, kicker) {
  ball.owner = null;
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = lift * 260;
  ball.z = 0.5;
  ball.lastTouch = kicker || null;
}

export function updateBall(ball, dt) {
  if (ball.owner) {
    // Dribbling: the ball rides just ahead of its owner's run.
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 16;
    ball.y = o.y + Math.sin(o.facing) * 16;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 620 * dt; // gravity pulls a rising shot back down
  if (ball.z <= 0) {
    ball.z = 0;
    ball.vz = 0;
  }
  // Rolling friction; a ball in the air keeps more of its speed.
  const friction = ball.z > 2 ? 0.35 : 1.6;
  const damp = Math.max(0, 1 - friction * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;
  ball.spin += Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy) * dt * 0.02;

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_MOUTH / 2;
  const top = PITCH.y + BALL_R;
  const bottom = PITCH.y + PITCH.h - BALL_R;

  // Touchlines: the ball bounces back, except through a goal mouth.
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.55;
  }
  if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }
  // Goal lines.
  const leftLine = PITCH.x - GOAL_DEPTH;
  const rightLine = PITCH.x + PITCH.w + GOAL_DEPTH;
  if (ball.x < PITCH.x + BALL_R && !inMouth) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.55;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  // Through the mouth and past the line: a goal, left or right.
  if (inMouth && ball.x <= leftLine) return 'left';
  if (inMouth && ball.x >= rightLine) return 'right';
  // Inside the net, kill the ball's speed so it drops behind the line.
  if (inMouth && (ball.x < PITCH.x || ball.x > PITCH.x + PITCH.w)) {
    ball.vx *= 0.86;
    ball.vy *= 0.86;
  }
  return null;
}

export function ballSpeed(ball) {
  return Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
}

// Where the ball will be in `t` seconds, for pass leading and GK dives.
export function predictBall(ball, t) {
  return { x: ball.x + ball.vx * t, y: ball.y + ball.vy * t };
}

export function clampToPitch(x, y, r) {
  return {
    x: clamp(x, PITCH.x + r, PITCH.x + PITCH.w - r),
    y: clamp(y, PITCH.y + r, PITCH.y + PITCH.h - r),
  };
}
