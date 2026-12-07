// Senja Liga — the match: kickoff, halves, goals, full time, and the
// penalty shootout that decides a drawn match on the final matchday.
// One object holds the whole match so players.js can call back into it.

import {
  PITCH, GOAL_MOUTH, MATCH_SECONDS, HALF_SECONDS, CLOCK_MINUTES,
  SHOOTOUT_KICKS, PLAYER_TEAM_ID,
} from './config.js';
import { clamp, dist } from './random.js';
import { makeBall, resetBall, updateBall, ballSpeed } from './physics.js';
import {
  makePlayer, lineUp, updateControlled, updateAI, goalCenter, collectLooseBall,
  tryGoalkeeperSave,
} from './players.js';
import {
  playWhistle, playGoalCheer, playSave, setCrowd,
} from './audio.js';
import {
  goalLine, saveLine, missLine, kickoffLine, halftimeLine, fulltimeLine,
} from './commentary.js';
import { teamById } from './season.js';

export function newMatch(season, fixture, input) {
  const homeTeam = teamById(fixture.home);
  const awayTeam = teamById(fixture.away);
  const playerIsHome = fixture.home === PLAYER_TEAM_ID;
  const match = {
    season,
    fixture,
    input,
    upgrades: season.upgrades,
    homeTeam,
    awayTeam,
    playerIsHome,
    players: [],
    ball: makeBall(),
    phase: 'kickoff', // kickoff | play | goal | halftime | fulltime | shootout | done
    phaseT: 0,
    clock: 0,
    half: 1,
    scoreH: 0,
    scoreA: 0,
    scorers: [],
    banner: null,
    bannerT: 0,
    commentary: kickoffLine(),
    crowd: 0.25,
    paused: false,
    controlled: null,
    kickoffTeam: homeTeam,
    shotInFlight: null,
    shootout: null,
    onFullTime: null, // set by boot: (match) => void
    onShootoutEnd: null,
  };
  // First half: the home team attacks to the right.
  homeTeam.attackRight = true;
  awayTeam.attackRight = false;
  for (let slot = 0; slot < 5; slot++) {
    match.players.push(makePlayer(homeTeam, slot, true));
    match.players.push(makePlayer(awayTeam, slot, false));
  }
  lineUp(match.players);
  // Home striker takes the opening kickoff.
  match.ball.owner = match.players.find((p) => p.team === homeTeam && p.slot === 4);
  match.ball.x = PITCH.x + PITCH.w / 2;
  match.ball.y = PITCH.y + PITCH.h / 2;
  setControlled(match, match.players.find((p) => p.team === homeTeam && p.slot === 3));
  match.switchControl = () => switchControl(match);
  match.switchControlTo = (p) => setControlled(match, p);
  match.onPass = () => {};
  match.onShot = (shooter) => { match.shotInFlight = shooter; };
  match.onSteal = () => {};
  match.onSave = () => {
    match.commentary = saveLine();
    playSave();
    match.crowd = Math.max(match.crowd, 0.5);
    match.shotInFlight = null;
  };
  return match;
}

function setControlled(match, p) {
  if (match.controlled) match.controlled.controlled = false;
  match.controlled = p;
  if (p) p.controlled = true;
}

function switchControl(match) {
  const mine = match.players.filter((p) => p.team.id === PLAYER_TEAM_ID && p.slot !== 0);
  const ball = match.ball;
  let best = mine[0];
  let bestD = Infinity;
  for (const p of mine) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  setControlled(match, best);
}

export function playerTeam(match) {
  return match.playerIsHome ? match.homeTeam : match.awayTeam;
}

export function playerScore(match) {
  return match.playerIsHome ? match.scoreH : match.scoreA;
}

export function opponentScore(match) {
  return match.playerIsHome ? match.scoreA : match.scoreH;
}

export function clockText(match) {
  const mins = Math.min(CLOCK_MINUTES, Math.floor((match.clock / MATCH_SECONDS) * CLOCK_MINUTES));
  return `${mins}'`;
}

export function scoreText(match) {
  return `${match.scoreH} - ${match.scoreA}`;
}

function showBanner(match, text, dur) {
  match.banner = text;
  match.bannerT = dur;
}

function resetKickoff(match, kickoffTeam) {
  match.kickoffTeam = kickoffTeam;
  lineUp(match.players);
  resetBall(match.ball);
  const kicker = match.players.find((p) => p.team === kickoffTeam && p.slot === 4);
  match.ball.owner = kicker;
  match.ball.x = PITCH.x + PITCH.w / 2;
  match.ball.y = PITCH.y + PITCH.h / 2;
  match.shotInFlight = null;
  match.phase = 'kickoff';
  match.phaseT = 1.4;
  // The player always controls their own midfielder after a kickoff.
  const mine = match.players.find((p) => p.team.id === PLAYER_TEAM_ID && p.slot === 3);
  setControlled(match, mine);
}

function concedeGoal(match, side) {
  // side is the goal the ball entered: 'left' or 'right'.
  const leftAttacker = match.homeTeam.attackRight ? match.awayTeam : match.homeTeam;
  const scorerTeam = side === 'left' ? leftAttacker : (leftAttacker === match.homeTeam ? match.awayTeam : match.homeTeam);
  if (scorerTeam === match.homeTeam) match.scoreH += 1;
  else match.scoreA += 1;
  const scorer = match.ball.lastTouch;
  const scorerName = scorer ? scorer.name : 'Penyerang';
  match.scorers.push({ name: scorerName, team: scorerTeam.id, minute: clockText(match) });
  match.commentary = goalLine(scorerName);
  match.crowd = 1;
  setCrowd(1);
  playGoalCheer();
  showBanner(match, 'GOOOL!', 2.6);
  match.phase = 'goal';
  match.phaseT = 2.6;
  match.shotInFlight = null;
  // The conceding team kicks off.
  match._nextKickoff = scorerTeam === match.homeTeam ? match.awayTeam : match.homeTeam;
}

function startSecondHalf(match) {
  match.half = 2;
  match.homeTeam.attackRight = false;
  match.awayTeam.attackRight = true;
  match.commentary = 'Babak kedua dimulai. Sisi lapangan bertukar.';
  resetKickoff(match, match.awayTeam);
}

function endMatch(match) {
  playWhistle(true);
  match.commentary = fulltimeLine();
  match.phase = 'fulltime';
  match.phaseT = 2.2;
  // A drawn final matchday goes to penalties for a bonus point.
  const drawn = match.scoreH === match.scoreA;
  match._needsShootout = drawn && match.season.matchday === 5;
}

function startShootout(match) {
  match.phase = 'shootout';
  match.phaseT = 0;
  match.shootout = {
    kicks: [], // { by: 'PEL'|'OPP', scored: bool }
    turn: 'player', // the player kicks first
    state: 'aim', // aim | flying | result
    stateT: 0,
    aim: { x: 0, y: 0 },
    gkDive: null,
    message: 'Adu penalti! Arahkan dengan mouse, klik untuk menendang.',
  };
  match.commentary = 'Adu penalti penentu juara dimulai!';
}

export function updateMatch(match, dt) {
  if (match.paused) return;
  match.crowd = Math.max(0.15, match.crowd - 0.1 * dt);
  setCrowd(match.crowd);
  if (match.bannerT > 0) {
    match.bannerT -= dt;
    if (match.bannerT <= 0) match.banner = null;
  }

  if (match.phase === 'kickoff') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) {
      match.phase = 'play';
      playWhistle(false);
    }
    return;
  }
  if (match.phase === 'goal') {
    match.phaseT -= dt;
    updateBall(match.ball, dt);
    if (match.phaseT <= 0) resetKickoff(match, match._nextKickoff);
    return;
  }
  if (match.phase === 'halftime') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) startSecondHalf(match);
    return;
  }
  if (match.phase === 'fulltime') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) {
      if (match._needsShootout) startShootout(match);
      else {
        match.phase = 'done';
        if (match.onFullTime) match.onFullTime(match);
      }
    }
    return;
  }
  if (match.phase === 'shootout') {
    updateShootout(match, dt);
    return;
  }
  if (match.phase !== 'play') return;

  match.clock += dt;
  const ball = match.ball;

  // Players.
  for (const p of match.players) {
    p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    if (p.controlled && p.team.id === PLAYER_TEAM_ID) updateControlled(p, match, dt, match.upgrades);
    else updateAI(p, match, dt, match.upgrades);
  }

  // Ball.
  const goalSide = updateBall(ball, dt);
  if (goalSide) {
    concedeGoal(match, goalSide);
    return;
  }
  tryGoalkeeperSave(match);
  // A shot that dies without a goal is a miss; one the keeper gathers is a save.
  if (match.shotInFlight && !ball.owner && ballSpeed(ball) < 100) {
    match.commentary = missLine();
    match.shotInFlight = null;
  }
  if (match.shotInFlight && ball.owner && ball.owner.slot !== 0) {
    match.shotInFlight = null; // intercepted by an outfield player
  }
  collectLooseBall(match);
  // The keeper gathering a shot is a save.
  if (match.shotInFlight && ball.owner && ball.owner.slot === 0) {
    match.commentary = saveLine();
    playSave();
    match.shotInFlight = null;
  }

  // Halftime and full time.
  if (match.half === 1 && match.clock >= HALF_SECONDS) {
    playWhistle(false);
    match.commentary = halftimeLine();
    match.phase = 'halftime';
    match.phaseT = 3;
    return;
  }
  if (match.clock >= MATCH_SECONDS) {
    endMatch(match);
  }
}

// --- Penalty shootout -------------------------------------------------
// Zones of the goal mouth: 3 columns x 2 rows. The shooter picks one,
// the keeper dives to one; different zones score, unless the keeper
// guesses right (15% of the time he still misses it).

function shootoutZone(x, y) {
  const cy = PITCH.y + PITCH.h / 2;
  const col = x < PITCH.x + PITCH.w * 0.42 ? 0 : x > PITCH.x + PITCH.w * 0.58 ? 2 : 1;
  const row = y < cy ? 0 : 1;
  return row * 3 + col;
}

function shootoutTallies(s) {
  let p = 0;
  let a = 0;
  for (const k of s.kicks) {
    if (k.scored && k.by === 'player') p += 1;
    if (k.scored && k.by === 'ai') a += 1;
  }
  return { p, a };
}

function shootoutOver(s) {
  const { p, a } = shootoutTallies(s);
  const pKicks = s.kicks.filter((k) => k.by === 'player').length;
  const aKicks = s.kicks.filter((k) => k.by === 'ai').length;
  if (pKicks >= SHOOTOUT_KICKS && aKicks >= SHOOTOUT_KICKS) {
    if (p !== a) return true;
    return false; // sudden death continues
  }
  if (pKicks >= SHOOTOUT_KICKS && p - a > SHOOTOUT_KICKS - aKicks) return true;
  if (aKicks >= SHOOTOUT_KICKS && a - p > SHOOTOUT_KICKS - pKicks) return true;
  if (pKicks === SHOOTOUT_KICKS && aKicks < SHOOTOUT_KICKS && p - a > SHOOTOUT_KICKS - aKicks) return true;
  return false;
}

function resolveKick(match, zone) {
  const s = match.shootout;
  const gkZone = Math.floor(Math.random() * 6);
  s.gkDive = gkZone;
  const saved = gkZone === zone && Math.random() > 0.15;
  const scored = !saved;
  s.kicks.push({ by: s.turn, scored });
  s.state = 'result';
  s.stateT = 1.6;
  if (scored) {
    s.message = s.turn === 'player' ? 'GOOOL! Penalti masuk!' : 'Gol. Lawan mencetak penalti.';
    match.crowd = 1;
    setCrowd(1);
    playGoalCheer();
  } else {
    s.message = s.turn === 'player' ? 'Terselamatkan! Kiper membaca arahnya.' : 'Gagal! Kiper Pelita menepisnya!';
    playSave();
  }
}

function updateShootout(match, dt) {
  const s = match.shootout;
  s.stateT -= dt;
  if (s.state === 'aim') {
    if (s.turn === 'player') {
      // Aim follows the mouse over the goal; click or Space shoots.
      const mx = match.input.mouse.x;
      const my = match.input.mouse.y;
      s.aim.x = clamp(mx, PITCH.x + PITCH.w * 0.3, PITCH.x + PITCH.w * 0.7);
      s.aim.y = clamp(my, PITCH.y + PITCH.h / 2 - 60, PITCH.y + PITCH.h / 2 + 60);
      if (match.input.mouse.clicked || match.input.pressed(' ') || match.input.pressed('space')) {
        resolveKick(match, shootoutZone(s.aim.x, s.aim.y));
      }
    } else {
      // The AI picks a zone after a short pause.
      if (s.stateT <= 0) {
        const zone = Math.floor(Math.random() * 6);
        resolveKick(match, zone);
      }
    }
    return;
  }
  if (s.state === 'result') {
    if (s.stateT <= 0) {
      if (shootoutOver(s)) {
        const { p, a } = shootoutTallies(s);
        match.shootoutWinner = p > a ? 'player' : 'ai';
        match.phase = 'done';
        if (match.onShootoutEnd) match.onShootoutEnd(match);
        return;
      }
      s.turn = s.turn === 'player' ? 'ai' : 'player';
      s.state = 'aim';
      s.stateT = s.turn === 'ai' ? 0.9 : 0;
      s.gkDive = null;
      s.message = s.turn === 'player'
        ? 'Giliranmu menendang. Arahkan dengan mouse, klik untuk menendang.'
        : 'Lawan bersiap menendang...';
    }
  }
}

export function shootoutScoreText(match) {
  if (!match.shootout) return '';
  const { p, a } = shootoutTallies(match.shootout);
  return `${p} - ${a}`;
}
