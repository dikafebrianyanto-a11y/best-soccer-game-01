// Senja Liga — the season: league table, fixtures, simulated results for
// the matches the player does not play, coins, and the upgrade shop.
// Five matchdays, six clubs, one champion at the end of matchday five.

import { TEAMS, COINS, UPGRADES, PLAYER_TEAM_ID } from './config.js';
import { makeRng } from './random.js';

export function teamById(id) {
  return TEAMS.find((t) => t.id === id);
}

export function newSeason() {
  const table = TEAMS.map((t) => ({
    id: t.id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0,
  }));
  return {
    matchday: 1,
    table,
    coins: 60, // starting purse: enough for a first look at the shop
    upgrades: { pace: 0, shot: 0, stamina: 0, keeper: 0 },
    fixtures: buildFixtures(),
    results: [], // { matchday, home, away, hs, as }
    form: {}, // team id -> last results, newest last ('M' win, 'S' draw, 'K' loss)
    champion: null,
    lastResult: null,
  };
}

// Round-robin by rotation: each matchday every club plays once.
function buildFixtures() {
  const ids = TEAMS.map((t) => t.id);
  const rounds = [];
  const ring = ids.slice(1);
  for (let r = 0; r < 5; r++) {
    const left = [ids[0], ...ring];
    const games = [];
    for (let i = 0; i < 3; i++) {
      const home = left[i];
      const away = left[5 - i];
      // Alternate home/away so no club is always at home.
      games.push(r % 2 === 0 ? { home, away } : { home: away, away: home });
    }
    rounds.push(games);
    ring.push(ring.shift());
  }
  return rounds;
}

export function playerFixture(season) {
  const round = season.fixtures[season.matchday - 1] || [];
  return round.find((g) => g.home === PLAYER_TEAM_ID || g.away === PLAYER_TEAM_ID) || null;
}

export function otherFixtures(season) {
  const round = season.fixtures[season.matchday - 1] || [];
  return round.filter((g) => g.home !== PLAYER_TEAM_ID && g.away !== PLAYER_TEAM_ID);
}

export function applyResult(season, home, away, hs, as) {
  const ht = season.table.find((r) => r.id === home);
  const at = season.table.find((r) => r.id === away);
  ht.p += 1;
  at.p += 1;
  ht.gf += hs;
  ht.ga += as;
  at.gf += as;
  at.ga += hs;
  let outcome = 'D';
  if (hs > as) {
    ht.w += 1;
    at.l += 1;
    ht.pts += 3;
    outcome = 'H';
  } else if (as > hs) {
    at.w += 1;
    ht.l += 1;
    at.pts += 3;
    outcome = 'A';
  } else {
    ht.d += 1;
    at.d += 1;
    ht.pts += 1;
    at.pts += 1;
  }
  pushForm(season, home, outcome === 'H' ? 'M' : outcome === 'A' ? 'K' : 'S');
  pushForm(season, away, outcome === 'A' ? 'M' : outcome === 'H' ? 'K' : 'S');
  season.results.push({ matchday: season.matchday, home, away, hs, as });
}

function pushForm(season, id, letter) {
  if (!season.form[id]) season.form[id] = [];
  season.form[id].push(letter);
  if (season.form[id].length > 5) season.form[id].shift();
}

// Simulate the two matches the player does not play, from team strength.
export function simulateOthers(season) {
  const rng = makeRng(1000 + season.matchday * 77);
  for (const g of otherFixtures(season)) {
    const hs = Math.max(0, Math.round(rng() * 3 * teamById(g.home).strength - 0.4));
    const as = Math.max(0, Math.round(rng() * 3 * teamById(g.away).strength - 0.4));
    applyResult(season, g.home, g.away, hs, as);
  }
}

// Coins for the player's match: result, goals, clean sheet.
export function coinsFor(hs, as, playerIsHome) {
  const mine = playerIsHome ? hs : as;
  const theirs = playerIsHome ? as : hs;
  let coins = mine > theirs ? COINS.win : mine === theirs ? COINS.draw : COINS.loss;
  coins += mine * COINS.perGoal;
  if (theirs === 0) coins += COINS.cleanSheet;
  return coins;
}

export function sortedTable(season) {
  return [...season.table].sort((a, b) =>
    b.pts - a.pts ||
    (b.gf - b.ga) - (a.gf - a.ga) ||
    b.gf - a.gf ||
    a.id.localeCompare(b.id));
}

export function buyUpgrade(season, id) {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return false;
  const level = season.upgrades[id] || 0;
  if (level >= def.max) return false;
  const cost = def.costs[level];
  if (season.coins < cost) return false;
  season.coins -= cost;
  season.upgrades[id] = level + 1;
  return true;
}

export function upgradeLevel(season, id) {
  return season.upgrades[id] || 0;
}

// After matchday five: champion is the table leader, ties broken by goal difference.
export function finishSeason(season) {
  const top = sortedTable(season)[0];
  season.champion = top.id;
  return top.id;
}

export function seasonGrade(season) {
  const row = season.table.find((r) => r.id === PLAYER_TEAM_ID);
  const rank = sortedTable(season).findIndex((r) => r.id === PLAYER_TEAM_ID) + 1;
  if (season.champion === PLAYER_TEAM_ID) return 'S';
  if (rank === 2) return 'A';
  if (rank === 3) return 'B';
  if (row.pts >= 7) return 'C';
  return 'D';
}
