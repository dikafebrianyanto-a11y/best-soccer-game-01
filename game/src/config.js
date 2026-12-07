// Senja Liga — configuration: pitch, teams, league, upgrades, tuning.
// Every number the rest of the game reads lives here, so balance is one file.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// HUD strip at the top; the pitch sits below it, stands above and below.
export const HUD_H = 64;
export const PITCH = { x: 64, y: 116, w: 1152, h: 540 };
export const GOAL_MOUTH = 150; // goal opening height, centred on the pitch
export const GOAL_DEPTH = 30;
export const PLAYER_R = 13;
export const BALL_R = 8;

// A full match is 150 real seconds; the clock shows it as a 90-minute game.
export const MATCH_SECONDS = 150;
export const HALF_SECONDS = MATCH_SECONDS / 2;
export const CLOCK_MINUTES = 90;

// Base movement (px per second) before upgrades and form.
export const WALK_SPEED = 168;
export const SPRINT_SPEED = 252;
export const GK_SPEED = 235;
export const PASS_SPEED = 430;
export const SHOT_SPEED = 560;
export const MAX_SHOT_SPEED = 720;

// Stamina: 100 drains while sprinting, recovers while jogging.
export const STAMINA_MAX = 100;
export const SPRINT_DRAIN = 24;
export const STAMINA_REGEN = 13;
export const TIRED_BELOW = 30;

// Six clubs, one league table, five matchdays. Pelita FC is the player's club.
export const TEAMS = [
  { id: 'PEL', name: 'Pelita FC', short: 'PEL', color: '#f59e0b', dark: '#92400e', strength: 0.92, home: 'Stadion Pelita' },
  { id: 'GAR', name: 'Garuda Muda', short: 'GAR', color: '#dc2626', dark: '#7f1d1d', strength: 1.02, home: 'Stadion Garuda' },
  { id: 'OMB', name: 'Ombak FC', short: 'OMB', color: '#0284c7', dark: '#0c4a6e', strength: 0.95, home: 'Stadion Ombak' },
  { id: 'RIM', name: 'Rimba United', short: 'RIM', color: '#16a34a', dark: '#14532d', strength: 1.08, home: 'Stadion Rimba' },
  { id: 'SEN', name: 'Senja Rovers', short: 'SEN', color: '#7c3aed', dark: '#4c1d95', strength: 0.88, home: 'Stadion Senja' },
  { id: 'PEL2', name: 'Pelabuhan FC', short: 'PLB', color: '#0d9488', dark: '#134e4a', strength: 0.98, home: 'Stadion Pelabuhan' },
];

export const PLAYER_TEAM_ID = 'PEL';

// 5-a-side formation, given as fractions of the pitch (attacking left to right).
// [goalkeeper, left back, right back, midfielder, striker]
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'Kiper', num: 1 },
  { x: 0.28, y: 0.24, role: 'Bek', num: 2 },
  { x: 0.28, y: 0.76, role: 'Bek', num: 3 },
  { x: 0.55, y: 0.5, role: 'Gelandang', num: 8 },
  { x: 0.78, y: 0.5, role: 'Penyerang', num: 9 },
];

export const SQUAD_NAMES = {
  PEL: ['Bima', 'Raka', 'Sinta', 'Dimas', 'Agus'],
  GAR: ['Fajar', 'Ilham', 'Tono', 'Yusuf', 'Budi'],
  OMB: ['Arka', 'Dewa', 'Made', 'Putu', 'Kadek'],
  RIM: ['Hutan', 'Rimba', 'Jaka', 'Eko', 'Slamet'],
  SEN: ['Senja', 'Langit', 'Mega', 'Kirana', 'Bayu'],
  PEL2: ['Joko', 'Wawan', 'Asep', 'Dedi', 'Rudi'],
};

// Coins and the upgrade shop between matchdays.
export const COINS = { win: 120, draw: 50, loss: 20, perGoal: 15, cleanSheet: 40 };
export const UPGRADES = [
  { id: 'pace', name: 'Kecepatan', desc: 'Lari +8% per level', costs: [80, 140, 220, 320], max: 4 },
  { id: 'shot', name: 'Tembakan', desc: 'Tembakan +10% per level', costs: [80, 140, 220, 320], max: 4 },
  { id: 'stamina', name: 'Stamina', desc: 'Stamina +25 per level', costs: [70, 120, 190, 280], max: 4 },
  { id: 'keeper', name: 'Kiper', desc: 'Refleks kiper +12% per level', costs: [90, 150, 240, 350], max: 4 },
];

// Crowd mood: 0 calm, 1 roaring. Goals spike it, it decays back.
export const CROWD_DECAY = 0.12;

// Penalty shootout: five kicks each, then sudden death.
export const SHOOTOUT_KICKS = 5;

// Shot-mode presets (used only for the maker's screenshots): ?shot=play|goal|hub|end
export const SHOT_PRESETS = ['play', 'goal', 'hub', 'end'];
