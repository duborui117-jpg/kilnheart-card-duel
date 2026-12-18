// The three kiln rivals: portraits, intent lines and shelf-picking logic.
// A rival lays one face-up card on each shelf and says what it means to do,
// so every round can be read and answered.
import { SUITS, BEATS } from './cards.js';

export const RIVALS = [
  { id: 'apprentice', name: 'Pell the Apprentice', title: 'First firing · eager, readable',
    standing: 24, skill: 0.35, hue: '#8a6a44',
    lines: ['Pell grins over the shelves', 'Pell is still learning the glaze', 'Pell fires fast and hopes'] },
  { id: 'master', name: 'Master Wen', title: 'Second firing · counters your glaze',
    standing: 30, skill: 0.7, hue: '#4a5a74',
    lines: ['Master Wen reads your last glaze', 'Master Wen never wastes a shelf', 'Master Wen fires slow and certain'] },
  { id: 'kilnheart', name: 'The Kilnheart', title: 'Final firing · the kiln itself',
    standing: 36, skill: 1, hue: '#77321f',
    lines: ['The Kilnheart breathes through the flue', 'The Kilnheart remembers every crack', 'The Kilnheart wants your best work'] },
];

export const SHELVES = [
  { id: 'low',  name: 'LOW SHELF',  key: 'Q', bonus: 'Ash glaze +1 here', suitBonus: 'ash' },
  { id: 'mid',  name: 'MID SHELF',  key: 'W', bonus: 'Celadon glaze +1 here', suitBonus: 'celadon' },
  { id: 'high', name: 'HIGH SHELF', key: 'E', bonus: 'Iron glaze +1 here', suitBonus: 'iron' },
];

// Pick the rival's three face-up cards. Stronger rivals counter the suit the
// player leaned on last round and save their heaviest vessel for the middle.
export function chooseRivalCards(rival, rivalHand, lastPlayerSuit, rng) {
  const pool = rivalHand.slice();
  const take = (pred) => {
    const i = pool.findIndex(pred);
    return i >= 0 ? pool.splice(i, 1)[0] : pool.splice(Math.floor(rng() * pool.length), 1)[0];
  };
  const counterSuit = lastPlayerSuit
    ? Object.keys(BEATS).find((s) => BEATS[s] === lastPlayerSuit) : null;
  const sorted = pool.slice().sort((a, b) => b.value - a.value);
  const mid = rng() < rival.skill ? take((c) => c.uid === sorted[0].uid) : take(() => true);
  const low = counterSuit && rng() < rival.skill
    ? take((c) => c.suit === counterSuit) : take(() => true);
  const high = take(() => true);
  return [low, mid, high];
}

export function intentLine(rival, rivalCards, round) {
  const powers = rivalCards.map((c) => c.value);
  const strongest = powers.indexOf(Math.max(...powers));
  const shelfName = ['low', 'middle', 'high'][strongest];
  const total = powers.reduce((a, b) => a + b, 0);
  const opener = rival.lines[round % rival.lines.length];
  return `${opener}: “I will hold the ${shelfName} shelf at ${powers[strongest]} — beat it or brace.” ` +
    `Shelf total ${total}. ${SUITS[rivalCards[strongest].suit].label} leads.`;
}

// Simple SVG busts: apprentice with a headscarf, master with a beard, and
// the Kilnheart as a glowing kiln mouth with eyes of ember.
export function rivalPortraitSVG(rival, size) {
  if (rival.id === 'kilnheart') {
    return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <path d="M14 92 V52 a36 36 0 0 1 72 0 V92 Z" fill="#4a2c1a" stroke="#c9a45c" stroke-width="2"/>
      <path d="M26 92 V56 a24 24 0 0 1 48 0 V92 Z" fill="#1c0f08"/>
      <ellipse cx="50" cy="74" rx="17" ry="13" fill="#d97b35" opacity=".85"/>
      <ellipse cx="50" cy="78" rx="10" ry="8" fill="#f2b25c"/>
      <circle cx="40" cy="50" r="4" fill="#f6c177"/><circle cx="60" cy="50" r="4" fill="#f6c177"/>
      <path d="M22 34 h56 M18 48 h64" stroke="rgba(201,164,92,.5)" stroke-width="2"/></svg>`;
  }
  const beard = rival.id === 'master'
    ? `<path d="M34 58 q16 30 32 0 q-4 26 -16 30 q-12 -4 -16 -30Z" fill="#d8d2c4"/>` : '';
  const scarf = rival.id === 'apprentice'
    ? `<path d="M28 34 a22 20 0 0 1 44 0 l-4 6 h-36 Z" fill="#b05038"/><circle cx="72" cy="36" r="6" fill="#b05038"/>`
    : `<path d="M30 30 a20 18 0 0 1 40 0 l-3 5 h-34 Z" fill="#3a3f4a"/>`;
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="#2b1d13" stroke="#c9a45c" stroke-width="2"/>
    <path d="M22 94 q6 -26 28 -26 q22 0 28 26 Z" fill="${rival.hue}"/>
    <circle cx="50" cy="46" r="21" fill="#e8c39a"/>
    ${scarf}${beard}
    <circle cx="42" cy="46" r="2.6" fill="#2c1c0c"/><circle cx="58" cy="46" r="2.6" fill="#2c1c0c"/>
    <path d="M43 58 q7 5 14 0" stroke="#8a5a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M36 38 q6 -3 11 0 M53 38 q6 -3 11 0" stroke="#5d4630" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export function playerPortraitSVG(size) {
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="#23301f" stroke="#8fb573" stroke-width="2"/>
    <path d="M22 94 q6 -26 28 -26 q22 0 28 26 Z" fill="#5f8a6b"/>
    <circle cx="50" cy="46" r="21" fill="#f0cda6"/>
    <path d="M29 40 a21 19 0 0 1 42 0 l-5 4 a17 15 0 0 0 -32 0 Z" fill="#33261a"/>
    <circle cx="42" cy="47" r="2.6" fill="#2c1c0c"/><circle cx="58" cy="47" r="2.6" fill="#2c1c0c"/>
    <path d="M43 59 q7 5 14 0" stroke="#8a5a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  </svg>`;
}
