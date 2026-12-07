// Senja Liga — commentary lines. One line sits under the scoreboard and
// changes on goals, saves, near misses and the big match moments.

const GOAL_LINES = [
  'GOOOL! {scorer} menaklukkan kiper!',
  'GOOOL! Tembakan keras {scorer} tak terbendung!',
  'GOOOL! Stadion Pelita bergemuruh!',
  'GOOOL! {scorer} mencetak gol indah!',
  'GOOOL! Umpan matang diselesaikan {scorer}!',
];

const SAVE_LINES = [
  'Penyelamatan gemilang kiper!',
  'Kiper terbang! Bola ditepis!',
  'Tembakan keras, tapi kiper sigap!',
];

const MISS_LINES = [
  'Tembakan melambung di atas mistar!',
  'Tipis! Bola menyamping dari gawang!',
  'Hampir! Bola membentur tiang!',
];

const KICKOFF_LINES = [
  'Peluit dibunyikan, pertandingan dimulai!',
  'Bola bergulir di Stadion Pelita!',
];

const HALFTIME_LINES = [
  'Babak pertama usai. Istirahat sejenak.',
  'Peluit babak pertama. Skor sementara bertahan.',
];

const FULLTIME_LINES = [
  'Peluit panjang! Pertandingan berakhir.',
  'Laga usai! Terima kasih, penonton setia!',
];

function fill(line, scorer) {
  return line.replace('{scorer}', scorer || 'Penyerang');
}

function pick(list, scorer) {
  return fill(list[Math.floor(Math.random() * list.length)], scorer);
}

export function goalLine(scorer) {
  return pick(GOAL_LINES, scorer);
}

export function saveLine() {
  return pick(SAVE_LINES);
}

export function missLine() {
  return pick(MISS_LINES);
}

export function kickoffLine() {
  return pick(KICKOFF_LINES);
}

export function halftimeLine() {
  return pick(HALFTIME_LINES);
}

export function fulltimeLine() {
  return pick(FULLTIME_LINES);
}

export function shopLine() {
  return 'Belanja peningkatan dengan koin hasil pertandingan.';
}

export function championLine(champion) {
  return champion === 'PEL'
    ? 'JUARA! Pelita FC mengangkat trofi Senja Liga!'
    : 'Musim berakhir. Trofi jatuh ke tangan lawan.';
}
