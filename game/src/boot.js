// Senja Liga — boot: the screen state machine, the main loop, and the
// wiring between a match and the season around it. Also the ?shot=
// presets the maker uses to render the entry's screenshots.

import { VIEW_W, VIEW_H, SHOT_PRESETS, PLAYER_TEAM_ID } from './config.js';
import { attachInput, input } from './input.js';
import { ensureAudio, toggleMute, playClick, playWhistle } from './audio.js';
import {
  newSeason, playerFixture, applyResult, simulateOthers,
  coinsFor, buyUpgrade, finishSeason,
} from './season.js';
import { newMatch, updateMatch } from './match.js';
import { lineUp } from './players.js';
import {
  drawBackground, drawPitch, drawGoal, drawPlayer, drawBall,
  drawScoreboard, drawCommentary, drawBanner, drawPause,
  drawHub, drawTitle, drawResult, drawChampion,
  drawShootout,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let season = newSeason();
let screen = 'title'; // title | hub | match | result | champion
let match = null;
let resultCoins = 0;
let lastTime = 0;
let elapsed = 0;

attachInput(canvas);

function startMatch(fixtureOverride) {
  const fx = fixtureOverride || playerFixture(season);
  if (!fx) return;
  match = newMatch(season, fx, input);
  match.onFullTime = (m) => {
    finishPlayedMatch(m);
  };
  match.onShootoutEnd = (m) => {
    finishPlayedMatch(m);
  };
  screen = 'match';
  playWhistle(false);
}

function finishPlayedMatch(m) {
  const fx = playerFixture(season);
  const playerIsHome = fx.home === PLAYER_TEAM_ID;
  const mine = playerIsHome ? m.scoreH : m.scoreA;
  const theirs = playerIsHome ? m.scoreA : m.scoreH;
  let bonus = 0;
  if (m.shootoutWinner === 'player') bonus = 1; // bonus point for winning the shootout
  applyResult(season, fx.home, fx.away, m.scoreH, m.scoreA);
  if (bonus) {
    const row = season.table.find((r) => r.id === PLAYER_TEAM_ID);
    row.pts += 1;
  }
  simulateOthers(season);
  resultCoins = coinsFor(m.scoreH, m.scoreA, playerIsHome);
  season.coins += resultCoins;
  season.lastResult = { hs: m.scoreH, as: m.scoreA, coins: resultCoins };
  season.matchday += 1;
  if (season.matchday > 5) {
    finishSeason(season);
    screen = 'champion';
  } else {
    screen = 'result';
  }
}

function newSeasonFlow() {
  season = newSeason();
  match = null;
  screen = 'hub';
}

function update(dt) {
  elapsed += dt;
  if (screen === 'match' && match) {
    if (input.pressed('p') || input.pressed('escape')) {
      match.paused = !match.paused;
      playClick();
    }
    if (input.pressed('m')) toggleMute();
    if (match.paused && input.pressed('r')) {
      startMatch();
    }
    if (match.phase === 'play' || match.phase === 'kickoff' || match.phase === 'goal' ||
      match.phase === 'halftime' || match.phase === 'fulltime' || match.phase === 'shootout') {
      updateMatch(match, dt);
    }
  }
}

function handleKeys() {
  if (input.pressed('enter')) {
    ensureAudio();
    if (screen === 'title') {
      screen = 'hub';
      playClick();
    } else if (screen === 'hub') {
      startMatch();
    } else if (screen === 'result') {
      screen = 'hub';
      playClick();
    } else if (screen === 'champion') {
      newSeasonFlow();
    }
  }
  if (screen === 'hub') {
    for (let i = 0; i < 4; i++) {
      if (input.pressed(String(i + 1))) {
        const ids = ['pace', 'shot', 'stamina', 'keeper'];
        if (buyUpgrade(season, ids[i])) playClick();
      }
    }
    if (input.mouse.clicked) {
      // Clicking a shop row buys that upgrade; clicking the fixture starts the match.
      const mx = input.mouse.clickX;
      const my = input.mouse.clickY;
      if (mx >= 670 && mx <= 1210) {
        if (my >= 310 && my < 560) {
          const idx = Math.floor((my - 310 - 58 + 46) / 46);
          const ids = ['pace', 'shot', 'stamina', 'keeper'];
          if (idx >= 0 && idx < 4 && buyUpgrade(season, ids[idx])) playClick();
        } else if (my >= 140 && my < 290) {
          startMatch();
        }
      }
    }
  }
  if (screen === 'match' && match && match.phase === 'done' && input.pressed('enter')) {
    screen = 'hub';
  }
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'title') {
    drawTitle(ctx, elapsed);
  } else if (screen === 'hub') {
    drawHub(ctx, season, input.mouse);
  } else if (screen === 'match' && match) {
    drawBackground(ctx, match.crowd, elapsed);
    drawPitch(ctx);
    drawGoal(ctx, true);
    drawGoal(ctx, false);
    const ordered = [...match.players].sort((a, b) => a.y - b.y);
    for (const p of ordered) drawPlayer(ctx, p, elapsed);
    drawBall(ctx, match.ball);
    drawScoreboard(ctx, match);
    if (match.banner) drawBanner(ctx, match.banner, elapsed);
    drawCommentary(ctx, match.commentary);
    if (match.phase === 'shootout') drawShootout(ctx, match, elapsed);
    if (match.paused) drawPause(ctx);
  } else if (screen === 'result' && match) {
    drawResult(ctx, match, resultCoins, elapsed);
  } else if (screen === 'champion') {
    drawChampion(ctx, season, elapsed);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
  lastTime = now;
  handleKeys();
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// --- Screenshot presets: ?shot=play|goal|hub|end ----------------------
// These are real renders of the game's own code, with the match or the
// season put into a mid-game state so the maker can capture it.
function applyShotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!SHOT_PRESETS.includes(shot)) return;
  if (shot === 'hub') {
    // Two matchdays played, table filled, coins to spend.
    season.matchday = 3;
    season.coins = 260;
    applyResult(season, 'PEL', 'GAR', 2, 1);
    applyResult(season, 'OMB', 'RIM', 1, 1);
    applyResult(season, 'SEN', 'PEL2', 0, 2);
    applyResult(season, 'GAR', 'OMB', 3, 0);
    applyResult(season, 'RIM', 'SEN', 2, 2);
    applyResult(season, 'PEL2', 'PEL', 1, 3);
    season.upgrades.pace = 1;
    screen = 'hub';
    return;
  }
  if (shot === 'end') {
    season.matchday = 3;
    startMatch({ home: 'PEL', away: 'GAR' });
    match.scoreH = 3;
    match.scoreA = 2;
    match.clock = 150;
    match.scorers = [
      { name: 'Dimas', team: 'PEL', minute: "23'" },
      { name: 'Fajar', team: 'GAR', minute: "41'" },
      { name: 'Raka', team: 'PEL', minute: "58'" },
      { name: 'Agus', team: 'PEL', minute: "77'" },
      { name: 'Yusuf', team: 'GAR', minute: "84'" },
    ];
    resultCoins = 165;
    screen = 'result';
    return;
  }
  // play and goal: a live match at 67 minutes, Pelita leading 2-1.
  // Second half, so Pelita attacks to the left.
  season.matchday = 3;
  startMatch({ home: 'PEL', away: 'GAR' });
  match.half = 2;
  match.homeTeam.attackRight = false;
  match.awayTeam.attackRight = true;
  lineUp(match.players);
  match.phase = 'play';
  match.clock = 112; // 67 minutes on the clock
  match.scoreH = 2;
  match.scoreA = 1;
  match.scorers = [
    { name: 'Dimas', team: 'PEL', minute: "23'" },
    { name: 'Fajar', team: 'GAR', minute: "41'" },
    { name: 'Raka', team: 'PEL', minute: "58'" },
  ];
  match.commentary = 'Raka menggiring bola ke kotak penalti — Pelita menekan!';
  match.crowd = 0.55;
  const striker = match.players.find((p) => p.team.id === 'PEL' && p.slot === 4);
  striker.x = 880;
  striker.y = 380;
  match.ball.owner = striker;
  match.ball.x = 896;
  match.ball.y = 380;
  match.switchControlTo(striker);
  const mid = match.players.find((p) => p.team.id === 'PEL' && p.slot === 3);
  mid.x = 760;
  mid.y = 300;
  const foe = match.players.find((p) => p.team.id === 'GAR' && p.slot === 3);
  foe.x = 940;
  foe.y = 420;
  if (shot === 'goal') {
    match.scoreH = 3;
    match.commentary = 'GOOOL! Raka menaklukkan kiper!';
    match.crowd = 1;
    match.banner = 'GOOOL!';
    match.bannerT = 60;
  }
}

applyShotPreset();
requestAnimationFrame((now) => {
  lastTime = now;
  requestAnimationFrame(frame);
});
