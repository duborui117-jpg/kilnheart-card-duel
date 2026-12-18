// KILNHEART match state: campaign, rounds, lane power, combos, the kiln
// temperature track, firing resolution and the brute-force hint search.
import { SUITS, SUIT_IDS, BEATS, buildDeck, shuffle } from './cards.js';
import { RIVALS, SHELVES, chooseRivalCards, intentLine } from './ai.js';

export const COMBOS = [
  { id: 'pair',      name: 'Pair',      desc: 'two equal values',        bonus: 3 },
  { id: 'run',       name: 'Run',       desc: 'three in sequence',       bonus: 4 },
  { id: 'prismatic', name: 'Prismatic', desc: '3 suits, counter chain',  bonus: 4 },
  { id: 'flush',     name: 'Flush',     desc: 'three of one glaze',      bonus: 5 },
  { id: 'trio',      name: 'Trio',      desc: 'three equal values',      bonus: 7 },
];

export const BOONS = [
  { id: 'standing', icon: '♥', name: 'Thick-Walled Heart', text: '+8 max Standing, and mend 8 now.' },
  { id: 'heat',     icon: '♨', name: 'Second Bellows',     text: '+1 Heat every round, forever.' },
  { id: 'counter',  icon: '⟳', name: 'True Glaze',         text: 'Countering a glaze gives +4 instead of +3.' },
  { id: 'ward',     icon: '◈', name: 'Kiln-Wash Coat',     text: 'Begin every match with Ward 6.' },
  { id: 'draw',     icon: '✦', name: 'Wide Hands',         text: 'Draw 1 extra card each round.' },
  { id: 'mend',     icon: '✿', name: 'Celadon Mend',       text: 'Restore 3 Standing after every round you win a shelf.' },
];

export function createCampaign(rng) {
  return {
    rng, screen: 'title', matchIndex: 0, boons: [], log: [],
    playerMax: 30, playerStanding: 30, stats: { rounds: 0, shelvesWon: 0, bestCombo: '—', damageDealt: 0 },
    match: null,
  };
}

export function hasBoon(campaign, id) { return campaign.boons.includes(id); }

export function startMatch(campaign) {
  const rival = RIVALS[campaign.matchIndex];
  const rng = campaign.rng;
  campaign.match = {
    rival, round: 0, rivalStanding: rival.standing, rivalMax: rival.standing,
    deck: shuffle(buildDeck(), rng), discard: [],
    rivalDeck: shuffle(buildDeck(), rng), rivalDiscard: [],
    hand: [], rivalHand: [], rivalCards: [], committed: [null, null, null],
    selected: null, hinted: [], ward: hasBoon(campaign, 'ward') ? 6 : 0,
    heatBonusNext: 0, lastPlayerSuit: null, phase: 'plan', floats: [], banner: '',
  };
  campaign.log = [`Firing ${campaign.matchIndex + 1} of 3 — ${rival.name} takes the far shelves.` + (campaign.matchIndex ? ` Rival glaze hardened +${campaign.matchIndex} a shelf.` : ''),
    `First to crack the other's Standing wins the firing.`];
  startRound(campaign);
}

export function kilnTemp(match) { return Math.min(1300, 900 + (match.round - 1) * 50); }
export function moodSuit(match) { return SUIT_IDS[(match.round + 1) % 4]; }
export function roundHeat(campaign) {
  return 6 + (hasBoon(campaign, 'heat') ? 1 : 0) + campaign.match.heatBonusNext;
}
export function heatSpent(match) {
  return match.committed.reduce((sum, c) => sum + (c ? c.cost : 0), 0);
}

function drawCards(campaign, n) {
  const m = campaign.match;
  for (let i = 0; i < n; i++) {
    if (!m.deck.length) { m.deck = shuffle(m.discard, campaign.rng); m.discard = []; }
    if (m.deck.length && m.hand.length < 9) m.hand.push(m.deck.pop());
  }
}

export function startRound(campaign) {
  const m = campaign.match;
  m.round += 1; m.phase = 'plan'; m.committed = [null, null, null];
  m.selected = null; m.hinted = []; m.floats = []; m.banner = '';
  drawCards(campaign, Math.max(0, 7 - m.hand.length) + (hasBoon(campaign, 'draw') ? 1 : 0));
  while (m.rivalHand.length < 7) {
    if (!m.rivalDeck.length) { m.rivalDeck = shuffle(m.rivalDiscard, campaign.rng); m.rivalDiscard = []; }
    m.rivalHand.push(m.rivalDeck.pop());
  }
  m.rivalCards = chooseRivalCards(m.rival, m.rivalHand, m.lastPlayerSuit, campaign.rng);
  m.rivalHand = m.rivalHand.filter((c) => !m.rivalCards.includes(c));
  m.intent = intentLine(m.rival, m.rivalCards, m.round);
  const temp = kilnTemp(m);
  campaign.log.push(`Round ${m.round} — kiln at ${temp}°, ${SUITS[moodSuit(m)].label} glaze is in mood (+2).`);
  if (temp >= 1200) campaign.log.push(`⚠ At 1250° the lowest committed vessel cracks −2.`);
  m.heatBonusNext = 0;
}

// Which combo the committed vessels form (best single combo counts).
export function comboOf(cards) {
  const cs = cards.filter(Boolean);
  if (cs.length < 2) return null;
  const values = cs.map((c) => c.value).sort((a, b) => a - b);
  const suits = cs.map((c) => c.suit);
  const found = [];
  if (cs.length === 3 && values[0] === values[2]) found.push('trio');
  else if (new Set(values).size < values.length) found.push('pair');
  if (cs.length === 3 && values[1] === values[0] + 1 && values[2] === values[1] + 1) found.push('run');
  if (cs.length === 3 && new Set(suits).size === 1) found.push('flush');
  if (cs.length === 3 && new Set(suits).size === 3 &&
      suits.some((s) => suits.includes(BEATS[s]))) found.push('prismatic');
  if (!found.length) return null;
  return COMBOS.filter((c) => found.includes(c.id)).sort((a, b) => b.bonus - a.bonus)[0];
}

// Power of one shelf for each side, with every modifier named for the log.
export function shelfPowers(campaign, committed) {
  const m = campaign.match;
  const combo = comboOf(committed);
  const placed = committed.filter(Boolean).length;
  const comboShare = combo && placed ? Math.round(combo.bonus / placed) : 0;
  const counterBonus = hasBoon(campaign, 'counter') ? 4 : 3;
  const lowest = placed ? Math.min(...committed.filter(Boolean).map((c) => c.value)) : null;
  return SHELVES.map((shelf, i) => {
    const mine = committed[i], theirs = m.rivalCards[i];
    let myPower = 0, theirPower = theirs.value + campaign.matchIndex; // later firings harden rival glaze
    const notes = [];
    if (theirs.suit === moodSuit(m)) theirPower += 2;
    if (theirs.suit === shelf.suitBonus) theirPower += 1;
    if (mine) {
      myPower = mine.value;
      if (BEATS[mine.suit] === theirs.suit) { myPower += counterBonus; notes.push(`counter +${counterBonus}`); }
      if (mine.suit === moodSuit(m)) { myPower += 2; notes.push('mood +2'); }
      if (mine.suit === shelf.suitBonus) { myPower += 1; notes.push('shelf +1'); }
      if (comboShare) { myPower += comboShare; notes.push(`${combo.name} +${comboShare}`); }
      if (kilnTemp(m) >= 1250 && mine.value === lowest) { myPower -= 2; notes.push('cracked −2'); }
      if (BEATS[theirs.suit] === mine.suit) { theirPower += 3; notes.push('rival counters +3'); }
    }
    const diff = myPower - theirPower;
    return { shelf, mine, theirs, myPower, theirPower, diff, notes,
             damage: Math.min(9, Math.abs(diff)) };
  });
}

export function previewSummary(campaign) {
  const rows = shelfPowers(campaign, campaign.match.committed);
  const dealt = rows.filter((r) => r.diff > 0).reduce((s, r) => s + r.damage, 0);
  const taken = rows.filter((r) => r.diff < 0).reduce((s, r) => s + r.damage, 0);
  return { rows, dealt, taken, combo: comboOf(campaign.match.committed) };
}

// Brute-force every legal assignment of hand cards to shelves (or bench)
// and return the one with the best net Standing swing.
export function hintSearch(campaign) {
  const m = campaign.match, heat = roundHeat(campaign);
  let best = null;
  const assign = [null, null, null];
  const used = new Set();
  const score = () => {
    const rows = shelfPowers(campaign, assign);
    let s = 0;
    for (const r of rows) s += r.diff > 0 ? r.damage * 2 : r.diff < 0 ? -r.damage * 2 : 0;
    const combo = comboOf(assign);
    if (combo) s += combo.bonus;
    s += assign.filter(Boolean).reduce((sum, c) => sum + (c.effect ? 2 : 0), 0);
    return s;
  };
  const walk = (lane, spent) => {
    if (lane === 3) {
      const s = score();
      if (!best || s > best.score) best = { score: s, assign: assign.slice() };
      return;
    }
    assign[lane] = null; walk(lane + 1, spent);
    for (const card of m.hand) {
      if (used.has(card.uid) || spent + card.cost > heat) continue;
      used.add(card.uid); assign[lane] = card;
      walk(lane + 1, spent + card.cost);
      used.delete(card.uid); assign[lane] = null;
    }
  };
  walk(0, 0);
  return best;
}

// Fire the kiln: settle all three shelves, apply vessel effects, log it all.
export function resolveRound(campaign) {
  const m = campaign.match;
  const { rows, combo } = previewSummary(campaign);
  m.phase = 'reveal'; m.floats = [];
  campaign.stats.rounds += 1;
  let dealt = 0, taken = 0, shelvesWon = 0;
  rows.forEach((r, i) => {
    if (r.diff > 0) {
      dealt += r.damage; shelvesWon += 1;
      m.floats.push({ lane: i, side: 'rival', text: `−${r.damage}`, color: '#f2a65c' });
      campaign.log.push(`${r.shelf.name}: your ${r.mine.name} (${r.myPower}) cracks ${r.theirs.name} (${r.theirPower}) — rival −${r.damage}.`);
    } else if (r.diff < 0) {
      taken += r.damage;
      m.floats.push({ lane: i, side: 'player', text: `−${r.damage}`, color: '#e87a5c' });
      campaign.log.push(`${r.shelf.name}: ${r.theirs.name} (${r.theirPower}) holds over ${r.mine ? r.mine.name : 'an empty shelf'} (${r.myPower}) — you −${r.damage}.`);
    } else {
      campaign.log.push(`${r.shelf.name}: ${r.myPower} against ${r.theirPower} — both vessels ring, neither cracks.`);
    }
    if (r.notes.length) campaign.log.push(`↳ ${r.notes.join(' · ')}`);
  });
  if (combo) {
    campaign.log.push(`✦ ${combo.name} combo — +${combo.bonus} shared across your shelves.`);
    if (combo.bonus >= 5) campaign.stats.bestCombo = combo.name;
  }
  // Named-vessel effects fire with the kiln.
  for (const card of m.committed.filter(Boolean)) {
    if (!card.effect) continue;
    if (card.effect === 'draw') { drawCards(campaign, 2); campaign.log.push(`${card.name}: you draw 2.`); }
    if (card.effect === 'ward') { m.ward += 5; campaign.log.push(`${card.name}: Ward +5 (now ${m.ward}).`); }
    if (card.effect === 'heal') { campaign.playerStanding = Math.min(campaign.playerMax, campaign.playerStanding + 4); campaign.log.push(`${card.name}: Standing +4.`); }
    if (card.effect === 'crack') { dealt += 3; campaign.log.push(`${card.name}: a hairline crack runs through the rival — 3 more.`); }
    if (card.effect === 'heat') { m.heatBonusNext += 2; campaign.log.push(`${card.name}: +2 Heat next round.`); }
  }
  const warded = Math.min(m.ward, taken);
  m.ward -= warded;
  if (warded) campaign.log.push(`Ward absorbs ${warded} of the crack damage.`);
  m.rivalStanding -= dealt;
  campaign.playerStanding -= (taken - warded);
  campaign.stats.damageDealt += dealt;
  campaign.stats.shelvesWon += shelvesWon;
  if (shelvesWon && hasBoon(campaign, 'mend')) {
    campaign.playerStanding = Math.min(campaign.playerMax, campaign.playerStanding + 3);
    campaign.log.push('Celadon Mend restores 3 Standing.');
  }
  m.banner = dealt >= taken ? `THE KILN RINGS ${dealt}–${taken}` : `CRACKS RUN ${taken}–${dealt}`;
  const suitsPlayed = m.committed.filter(Boolean).map((c) => c.suit);
  m.lastPlayerSuit = suitsPlayed.sort((a, b) =>
    suitsPlayed.filter((s) => s === b).length - suitsPlayed.filter((s) => s === a).length)[0] || null;
  // Committed and rival vessels go to their discards.
  for (const c of m.committed.filter(Boolean)) { m.discard.push(c); m.hand = m.hand.filter((h) => h.uid !== c.uid); }
  m.rivalDiscard.push(...m.rivalCards);
  return { dealt, taken, shelvesWon };
}

export function matchOutcome(campaign) {
  const m = campaign.match;
  if (m.rivalStanding <= 0 && campaign.playerStanding > 0) return 'won';
  if (campaign.playerStanding <= 0) return 'lost';
  return null;
}

export function applyBoon(campaign, boonId) {
  campaign.boons.push(boonId);
  if (boonId === 'standing') {
    campaign.playerMax += 8;
    campaign.playerStanding = Math.min(campaign.playerMax, campaign.playerStanding + 8);
  }
}
