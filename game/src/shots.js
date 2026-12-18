// Screenshot setups: ?shot=table|title|win|loss&seed=N renders a real,
// mid-campaign game state (same code paths as play) for the entry photos.
import { buildDeck } from './cards.js';
import { BOONS, startMatch, applyBoon } from './state.js';
import { RIVALS } from './ai.js';

function pick(deck, suit, value, special) {
  const i = deck.findIndex((c) => c.suit === suit && c.value === value && !!c.special === !!special);
  return deck.splice(i, 1)[0];
}

// A dense round-4 table against Master Wen: two vessels committed with a
// live preview, a full hand, a kiln log with history, one relic held.
export function setupTableShot(campaign) {
  campaign.matchIndex = 1;
  applyBoon(campaign, 'counter');
  campaign.playerStanding = 22;
  startMatch(campaign);
  const m = campaign.match;
  const deck = buildDeck();
  m.round = 4;
  m.rivalStanding = 18;
  m.ward = 3;
  m.rivalCards = [pick(deck, 'ash', 5), pick(deck, 'iron', 7), pick(deck, 'celadon', 2)];
  const committedLow = pick(deck, 'iron', 6);      // Iron counters Ash
  const committedMid = pick(deck, 'cobalt', 7, true); // Heron of First Rain, counters Iron
  m.hand = [committedLow, committedMid,
    pick(deck, 'celadon', 3), pick(deck, 'ash', 8), pick(deck, 'cobalt', 5),
    pick(deck, 'iron', 9, true), pick(deck, 'celadon', 9)];
  m.committed = [committedLow, committedMid, null];
  m.selected = 2;
  m.deck = deck.slice(0, 24);
  m.discard = deck.slice(24, 32);
  m.rivalDeck = deck.slice(32);
  m.rivalHand = deck.slice(32, 36);
  m.intent = 'Master Wen reads your last glaze: “I will hold the middle shelf at 7 — beat it or brace.” Shelf total 14. Iron leads.';
  campaign.stats = { rounds: 9, shelvesWon: 14, bestCombo: 'Flush', damageDealt: 57 };
  campaign.log = [
    'Firing 2 of 3 — Master Wen takes the far shelves.',
    'Round 3 — kiln at 1000°, Celadon glaze is in mood (+2).',
    'LOW SHELF: your Cobalt Rain Jar (8) cracks Ash Frost Jar (6) — rival −2.',
    'MID SHELF: Iron Pyre Urn (10) holds over Celadon Mist Urn (7) — you −3.',
    'HIGH SHELF: your Celadon Willow Amphora (11) cracks Ash Stone Amphora (8) — rival −3.',
    '✦ Prismatic combo — +4 shared across your shelves.',
    'Round 4 — kiln at 1050°, Celadon glaze is in mood (+2).',
    'Hint search: Iron 6 low + Heron mid deals 8; Celadon 3 high would brace.',
  ];
  campaign.screen = 'table';
}

export function setupWinShot(campaign) {
  setupTableShot(campaign);
  campaign.matchIndex = 2;
  campaign.match.rival = RIVALS[2];
  campaign.boons = ['counter', 'heat'];
  campaign.playerStanding = 19;
  campaign.stats = { rounds: 17, shelvesWon: 29, bestCombo: 'Trio', damageDealt: 96 };
  campaign.screen = 'win';
}

export function setupLossShot(campaign) {
  setupTableShot(campaign);
  campaign.matchIndex = 2;
  campaign.match.rival = RIVALS[2];
  campaign.playerStanding = 0;
  campaign.match.round = 7;
  campaign.match.rivalStanding = 11;
  campaign.log.push(
    'Round 7 — kiln at 1200°, Cobalt glaze is in mood (+2).',
    '⚠ At 1250° the lowest committed vessel cracks −2.',
    'HIGH SHELF: Iron Phoenix in the Flue (12) holds over Ash Veil Urn (7) — you −5.',
    'Your Standing shatters. The Kilnheart keeps the shelves.',
  );
  campaign.screen = 'loss';
}

export function sampleFanCards() {
  const deck = buildDeck();
  return [pick(deck, 'cobalt', 9), pick(deck, 'celadon', 8, true), pick(deck, 'iron', 9, true),
          pick(deck, 'ash', 8, true), pick(deck, 'cobalt', 7, true)];
}

export { BOONS };
