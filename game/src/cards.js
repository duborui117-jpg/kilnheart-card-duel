// KILNHEART card pool: four glaze suits, a generated 48-card deck of
// porcelain vessels, and inline SVG vessel art (no external images).

export const SUITS = {
  cobalt:  { id: 'cobalt',  label: 'Cobalt',  shape: 'drop', color: '#2e5aa8', deep: '#1d3a6e', pale: '#b9cdea' },
  celadon: { id: 'celadon', label: 'Celadon', shape: 'leaf', color: '#5f8a6b', deep: '#3a5c44', pale: '#c4dcc6' },
  iron:    { id: 'iron',    label: 'Iron',    shape: 'flame', color: '#b05038', deep: '#77321f', pale: '#eec3b2' },
  ash:     { id: 'ash',     label: 'Ash',     shape: 'moon', color: '#6d7280', deep: '#43474f', pale: '#d3d6dd' },
};
export const SUIT_IDS = Object.keys(SUITS);
// Counter wheel: Cobalt > Iron > Ash > Celadon > Cobalt.
export const BEATS = { cobalt: 'iron', iron: 'ash', ash: 'celadon', celadon: 'cobalt' };

const VESSELS = ['Cup', 'Bowl', 'Flask', 'Vase', 'Jar', 'Teapot', 'Urn', 'Ewer', 'Amphora'];
const MOTIFS = {
  cobalt:  ['Heron', 'River', 'Pine', 'Wave', 'Crane', 'Rain', 'Bridge', 'Star', 'Dragon'],
  celadon: ['Lotus', 'Bamboo', 'Frog', 'Fern', 'Moss', 'Pond', 'Sprout', 'Mist', 'Willow'],
  iron:    ['Ember', 'Forge', 'Ox', 'Sun', 'Bellows', 'Spark', 'Anvil', 'Pyre', 'Phoenix'],
  ash:     ['Moon', 'Owl', 'Snow', 'Moth', 'Frost', 'Comet', 'Veil', 'Stone', 'Eclipse'],
};
// Twelve named masterpieces, three per suit, each with a firing effect.
const SPECIALS = [
  { suit: 'cobalt',  value: 7, cost: 3, name: 'Heron of First Rain', effect: 'draw',  text: 'Firing: draw 2.' },
  { suit: 'cobalt',  value: 8, cost: 3, name: 'The Drowned Bell',    effect: 'ward',  text: 'Firing: Ward +5.' },
  { suit: 'cobalt',  value: 6, cost: 2, name: 'Riverbend Ewer',      effect: 'heat',  text: 'Firing: +2 Heat.' },
  { suit: 'celadon', value: 7, cost: 3, name: 'Lotus That Listens',  effect: 'heal',  text: 'Firing: mend 4.' },
  { suit: 'celadon', value: 8, cost: 3, name: 'Grandmother Willow',  effect: 'ward',  text: 'Firing: Ward +5.' },
  { suit: 'celadon', value: 6, cost: 2, name: 'Pond-Mirror Bowl',    effect: 'draw',  text: 'Firing: draw 2.' },
  { suit: 'iron',    value: 9, cost: 3, name: 'Phoenix in the Flue', effect: 'crack', text: 'Firing: crack 3.' },
  { suit: 'iron',    value: 7, cost: 3, name: 'The Ox That Glows',   effect: 'crack', text: 'Firing: crack 3.' },
  { suit: 'iron',    value: 6, cost: 2, name: 'Bellows of Dawn',     effect: 'heat',  text: 'Firing: +2 Heat.' },
  { suit: 'ash',     value: 8, cost: 3, name: 'Eclipse Amphora',     effect: 'crack', text: 'Firing: crack 3.' },
  { suit: 'ash',     value: 7, cost: 2, name: 'Owl of the Cold Kiln', effect: 'draw', text: 'Firing: draw 2.' },
  { suit: 'ash',     value: 6, cost: 2, name: 'Mothwing Veil Jar',   effect: 'heal',  text: 'Firing: mend 4.' },
];

let uid = 0;
function makeCard(suit, value, cost, name, effect, text, special) {
  return { uid: ++uid, suit, value, cost, name, effect: effect || null, text: text || '', special: !!special };
}

// 4 suits x values 1-9 vessel cards + 12 named masterpieces = 48 cards.
export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_IDS) {
    for (let value = 1; value <= 9; value++) {
      const cost = value <= 3 ? 1 : value <= 6 ? 2 : 3;
      deck.push(makeCard(suit, value, cost,
        `${SUITS[suit].label} ${MOTIFS[suit][value - 1]} ${VESSELS[value - 1]}`));
    }
  }
  for (const s of SPECIALS) deck.push(makeCard(s.suit, s.value, s.cost, s.name, s.effect, s.text, true));
  return deck;
}

export function shuffle(deck, rng) {
  const a = deck.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Deterministic RNG so ?seed= screenshots render the same table every time.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Suit glyph: drop / leaf / flame / moon, so suits read by shape and colour.
export function suitIconSVG(suitId, color) {
  const c = color || '#fff8e8';
  const paths = {
    drop:  `<path d="M12 2 C12 2 4 12 4 17 a8 8 0 0 0 16 0 C20 12 12 2 12 2Z" fill="${c}"/>`,
    leaf:  `<path d="M20 3 C10 4 4 10 4 20 C14 20 20 14 20 3Z" fill="${c}"/><path d="M5 19 C9 13 14 8 19 4" stroke="rgba(0,0,0,.35)" stroke-width="1.6" fill="none"/>`,
    flame: `<path d="M12 2 C14 7 19 9 19 15 a7 7 0 0 1 -14 0 C5 10 9 8 10 4 C11 7 12 8 13 9 C12 6 12 4 12 2Z" fill="${c}"/>`,
    moon:  `<path d="M19 15 A9 9 0 1 1 9 3 A7.5 7.5 0 0 0 19 15Z" fill="${c}"/>`,
  };
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">${paths[SUITS[suitId].shape]}</svg>`;
}

// Vessel silhouettes keyed by value tier, glazed in the suit colour with a
// painted motif band. Nine shapes: cup, bowl, flask, vase, jar, teapot,
// urn, ewer, amphora.
const VESSEL_PATHS = [
  'M22 30 h36 l-5 26 a6 6 0 0 1 -6 5 h-14 a6 6 0 0 1 -6 -5 Z',                       // cup
  'M12 34 h56 c0 16 -12 26 -28 26 c-16 0 -28 -10 -28 -26 Z',                        // bowl
  'M34 8 h12 v10 c10 4 14 10 14 20 c0 14 -9 24 -20 24 c-11 0 -20 -10 -20 -24 c0 -10 4 -16 14 -20 Z', // flask
  'M32 6 h16 l-3 12 c9 5 13 12 13 22 c0 13 -8 22 -18 22 c-10 0 -18 -9 -18 -22 c0 -10 4 -17 13 -22 Z', // vase
  'M30 12 h20 l3 8 c8 5 12 12 12 22 c0 13 -11 22 -25 22 c-14 0 -25 -9 -25 -22 c0 -10 4 -17 12 -22 Z M28 12 h24 v-4 h-24 Z', // jar
  'M26 28 h28 c8 3 12 8 12 15 c0 11 -12 19 -26 19 c-14 0 -26 -8 -26 -19 c0 -7 4 -12 12 -15 Z M62 32 l14 -9 l-2 14 l-10 3 Z M16 34 c-7 -3 -12 2 -10 8 c2 7 10 9 14 5 M32 28 a8 6 0 0 1 16 0 Z', // teapot
  'M28 10 h24 l4 8 c7 5 10 11 10 20 c0 13 -11 22 -26 22 c-15 0 -26 -9 -26 -22 c0 -9 3 -15 10 -20 Z M32 60 h16 l3 6 h-22 Z', // urn
  'M36 6 h10 l2 14 c8 4 12 10 12 20 c0 12 -9 21 -20 21 c-11 0 -20 -9 -20 -21 c0 -8 3 -14 9 -18 l-8 -12 l7 -3 l6 9 c1 -4 1 -7 2 -10 Z', // ewer
  'M30 6 h20 l-2 10 c10 6 15 14 15 26 c0 12 -10 20 -23 20 c-13 0 -23 -8 -23 -20 c0 -12 5 -20 15 -26 Z M24 14 c-7 2 -10 8 -8 14 M56 14 c7 2 10 8 8 14', // amphora
];

export function vesselArtSVG(card, w, h) {
  const suit = SUITS[card.suit];
  const tier = Math.min(8, Math.max(0, card.value - 1));
  const gid = `g${card.uid}`;
  const crackle = card.special
    ? `<path d="M30 18 l6 10 l-4 9 M52 16 l-5 11 l6 8" stroke="rgba(122,77,22,.55)" stroke-width="1.3" fill="none"/>` : '';
  return `<svg viewBox="0 0 80 70" width="${w}" height="${h}" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${suit.pale}"/><stop offset=".45" stop-color="${suit.color}"/>
      <stop offset="1" stop-color="${suit.deep}"/></linearGradient></defs>
    <ellipse cx="40" cy="64" rx="24" ry="4" fill="rgba(90,60,30,.25)"/>
    <path d="${VESSEL_PATHS[tier]}" fill="url(#${gid})" stroke="${suit.deep}" stroke-width="1.6"/>
    <path d="M18 40 q11 -7 22 0 q11 7 22 0" stroke="rgba(255,248,232,.85)" stroke-width="2.4" fill="none"/>
    <path d="M20 48 q10 -6 20 0 q10 6 20 0" stroke="rgba(255,248,232,.55)" stroke-width="1.8" fill="none"/>
    <ellipse cx="31" cy="26" rx="5" ry="11" fill="rgba(255,255,255,.28)" transform="rotate(-14 31 26)"/>
    ${crackle}
  </svg>`;
}
