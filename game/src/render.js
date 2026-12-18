// KILNHEART rendering: dense kiln-room HUD — rival panel, three shelves,
// kiln log, combo table, counter wheel and the player's hand, all one screen.
import { SUITS, SUIT_IDS, BEATS, suitIconSVG, vesselArtSVG } from './cards.js';
import { RIVALS, SHELVES, rivalPortraitSVG, playerPortraitSVG } from './ai.js';
import { COMBOS, BOONS, kilnTemp, moodSuit, roundHeat, heatSpent, previewSummary, comboOf } from './state.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function cardHTML(card, opts = {}) {
  const suit = SUITS[card.suit];
  const cls = ['card', opts.mini ? 'mini' : '', card.special ? 'special' : '',
    opts.committed ? 'committed' : '', opts.hinted ? 'hinted' : '',
    opts.cracked ? 'cracked' : '', opts.anim || ''].join(' ');
  const artW = opts.mini ? 74 : 86, artH = opts.mini ? 56 : 66;
  return `<div class="${cls}" ${opts.attrs || ''} title="${esc(card.name)} — ${suit.label} ${card.value}, cost ${card.cost}">
    <div class="band" style="background:linear-gradient(90deg,${suit.deep},${suit.color})"></div>
    <div class="val">${card.value}</div>
    <div class="suitic">${suitIconSVG(card.suit)}</div>
    <div class="cost" title="Heat cost">${card.cost}</div>
    <div class="art">${vesselArtSVG(card, artW, artH)}</div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctext">${card.special ? esc(card.text) : `counters ${SUITS[BEATS[card.suit]].label}`}</div>
    ${opts.extra || ''}
  </div>`;
}

// The counter wheel: Cobalt > Iron > Ash > Celadon > Cobalt, drawn as a ring.
export function counterWheelSVG(size) {
  const order = ['cobalt', 'iron', 'ash', 'celadon'];
  const pos = { cobalt: [50, 14], iron: [86, 50], ash: [50, 86], celadon: [14, 50] };
  const nodes = order.map((id) => {
    const [x, y] = pos[id];
    return `<circle cx="${x}" cy="${y}" r="13" fill="${SUITS[id].color}" stroke="#e8d9b5" stroke-width="1.6"/>
      <g transform="translate(${x - 8},${y - 8}) scale(.67)">${suitIconSVG(id).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>`;
  }).join('');
  const arrows = order.map((id, i) => {
    const [x1, y1] = pos[id], [x2, y2] = pos[order[(i + 1) % 4]];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const dx = mx - 50, dy = my - 50, len = Math.hypot(dx, dy) || 1;
    const cx = 50 + (dx / len) * 44, cy = 50 + (dy / len) * 44;
    return `<path d="M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}" stroke="#c9a45c" stroke-width="1.8" fill="none" marker-end="url(#arr)"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-label="Counter wheel">
    <defs><marker id="arr" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
      <path d="M0 0 L7 3.5 L0 7Z" fill="#c9a45c"/></marker></defs>
    <circle cx="50" cy="50" r="35" fill="rgba(0,0,0,.3)" stroke="rgba(201,164,92,.4)"/>
    ${arrows}${nodes}
    <text x="50" y="54" text-anchor="middle" font-size="10" fill="#e8d9b5" font-family="Georgia">+3</text>
  </svg>`;
}

function topbarHTML(campaign, muted) {
  const m = campaign.match;
  const temp = m ? kilnTemp(m) : 900;
  const mood = m ? SUITS[moodSuit(m)] : SUITS.cobalt;
  const heat = m ? roundHeat(campaign) : 6, spent = m ? heatSpent(m) : 0;
  const pips = Array.from({ length: heat }, (_, i) =>
    `<span class="${i < heat - spent ? '' : 'off'}">●</span>`).join('');
  const markLeft = ((temp - 900) / 400) * 100;
  return `<div id="topbar">
    <div class="brand">KILNHEART<small>A PORCELAIN CARD DUEL</small></div>
    <div class="chip"><span class="lab">FIRING</span><b>${campaign.matchIndex + 1} / 3</b> ${m ? esc(m.rival.name) : ''}</div>
    <div class="chip"><span class="lab">ROUND</span><b>${m ? m.round : 1}</b></div>
    <div class="chip"><span class="lab">KILN ${temp}°C · 900–1300°</span>
      <div id="tempbar"><div id="tempmark" style="left:${markLeft}%"></div></div></div>
    <div class="chip"><span class="lab">MOOD GLAZE +2</span><b style="color:${mood.pale}">● ${mood.label}</b></div>
    <div class="chip"><span class="lab">HEAT ${heat - spent}/${heat}</span><span class="heatpips">${pips}</span></div>
    <div style="flex:1"></div>
    <button class="tbtn" data-act="hint" title="Brute-force search of every shelf assignment (H)">✦ Hint search</button>
    <button class="tbtn" data-act="undo" title="Clear committed vessels (U)">↩ Undo</button>
    <button class="tbtn" data-act="mute" title="Toggle ceramic sound">${muted ? '♪̸ Muted' : '♪ Sound'}</button>
  </div>`;
}

function rivalPanelHTML(campaign) {
  const m = campaign.match, rival = m.rival;
  const pct = Math.max(0, (m.rivalStanding / m.rivalMax) * 100);
  const steps = RIVALS.map((r, i) => {
    const cls = i < campaign.matchIndex ? 'done' : i === campaign.matchIndex ? 'now' : '';
    const mark = i < campaign.matchIndex ? '✓ ' : '';
    return `<div class="campstep ${cls}">${mark}${['I · Pell', 'II · Wen', 'III · Kilnheart'][i]}<br>${r.standing} Standing</div>`;
  }).join('');
  const boons = campaign.boons.length
    ? campaign.boons.map((id) => {
        const b = BOONS.find((x) => x.id === id);
        return `<div>${b.icon} <b>${b.name}</b></div>`;
      }).join('')
    : '<div style="color:#a68f63">Win a firing to choose a relic boon.</div>';
  return `<div class="panel">
    <h3>THE FAR SHELVES</h3>
    <div style="display:flex;gap:10px;align-items:center">
      ${rivalPortraitSVG(rival, 74)}
      <div><div id="rival-name">${esc(rival.name)}</div><div id="rival-title">${esc(rival.title)}</div></div>
    </div>
    <div class="lifebox"><div class="lifenum">${Math.max(0, m.rivalStanding)}</div>
      <div style="flex:1"><div style="font-size:9px;letter-spacing:2px;color:#c8a76a">RIVAL STANDING / ${m.rivalMax}</div>
      <div class="lifebar"><div class="lifefill" style="width:${pct}%"></div></div></div></div>
    <div id="intent"><span class="lab">RIVAL INTENT — FACE-UP</span>${esc(m.intent || '')}</div>
    <h3>CAMPAIGN OF THREE FIRINGS</h3>
    <div class="campaign">${steps}</div>
    <h3>YOUR RELIC BOONS</h3>
    <div class="boonlist">${boons}</div>
    <div class="counts">
      <div class="countbox"><b>${m.deck.length}</b>YOUR DECK</div>
      <div class="countbox"><b>${m.discard.length}</b>DISCARD</div>
      <div class="countbox"><b>${m.rivalDeck.length}</b>RIVAL DECK</div>
      <div class="countbox"><b>${m.ward}</b>YOUR WARD</div>
    </div>
    <h3 style="margin-top:10px">RIVAL HAND — FACE DOWN</h3>
    <div style="display:flex;gap:5px">${Array.from({ length: Math.min(7, m.rivalHand.length + 3) }, () =>
      `<div style="width:24px;height:36px;border-radius:5px;border:1.5px solid #a8843f;
        background:repeating-linear-gradient(45deg,#4a3420 0 5px,#3a2817 5px 10px);
        display:flex;align-items:center;justify-content:center;color:#d9b26a;font-size:13px">◆</div>`).join('')}</div>
    <div style="font-size:11px;color:#cdb287;line-height:1.5;margin-top:8px">
      Win a shelf to deal its margin (cap 9); lose it and Ward soaks the crack first.</div>
  </div>`;
}

function shelvesHTML(campaign) {
  const m = campaign.match;
  const { rows } = previewSummary(campaign);
  const temp = kilnTemp(m);
  const placed = m.committed.filter(Boolean);
  const lowest = placed.length ? Math.min(...placed.map((c) => c.value)) : null;
  return `<div id="shelves">${rows.map((r, i) => {
    const cracked = temp >= 1250 && r.mine && r.mine.value === lowest;
    const badge = !r.mine
      ? `<span class="pw" style="color:#e8a45c">${r.theirPower}</span> vs <span class="pw">0</span> · empty shelf −${r.damage}`
      : r.diff > 0 ? `<span class="pw" style="color:#a8cc92">${r.myPower}</span> vs <span class="pw">${r.theirPower}</span> · you deal ${r.damage}`
      : r.diff < 0 ? `<span class="pw" style="color:#e87a5c">${r.myPower}</span> vs <span class="pw">${r.theirPower}</span> · you take ${r.damage}`
      : `<span class="pw">${r.myPower}</span> vs <span class="pw">${r.theirPower}</span> · rings, no crack`;
    const floats = m.floats.filter((f) => f.lane === i).map((f) =>
      `<div class="floatdmg" style="color:${f.color};${f.side === 'rival' ? 'top:120px' : 'top:330px'};left:44%">${f.text}</div>`).join('');
    return `<div class="shelf ${m.selected != null ? 'hot' : ''}" data-shelf="${i}">
      <div class="shelf-head"><span class="sname">${r.shelf.name}</span><span class="key">${r.shelf.key}</span>
        <div class="sbonus">${r.shelf.bonus}</div></div>
      ${cardHTML(r.theirs, { anim: m.phase === 'reveal' ? 'anim-flip' : '' })}
      <div class="plank"></div>
      <div class="vsbadge ${!r.mine ? 'lose' : r.diff > 0 ? 'win' : r.diff < 0 ? 'lose' : 'tie'}">${badge}</div>
      ${r.mine
        ? cardHTML(r.mine, { committed: true, cracked, anim: m.phase === 'reveal' ? 'anim-in' : '',
            attrs: `data-unplace="${i}" title="Click to take back"` })
        : `<div class="slot-empty" data-shelf="${i}"><span style="font-size:26px">◇</span>
             ${m.selected != null ? 'Place the chosen vessel here' : 'Your vessel<br>click a hand card,<br>then this shelf'}</div>`}
      <div class="plank"></div>
      <div style="font-size:11px;color:#cdb287;margin-top:6px;text-align:center;line-height:1.4">
        ${SUITS[Object.keys(BEATS).find((s) => BEATS[s] === r.theirs.suit)].label} counters
        ${SUITS[r.theirs.suit].label} here · ${r.notes.length ? esc(r.notes.join(' · ')) : 'no modifiers yet'}</div>
      ${floats}
    </div>`;
  }).join('')}</div>`;
}

function rightPanelHTML(campaign) {
  const m = campaign.match;
  const active = comboOf(m.committed);
  const comboRows = COMBOS.map((c) =>
    `<div class="comborow ${active && active.id === c.id ? 'on' : ''}">
       <span><b>${c.name}</b> · ${c.desc}</span><b>+${c.bonus}</b></div>`).join('');
  const logLines = campaign.log.slice(-8).map((line) => {
    const cls = line.startsWith('✦') || line.includes('cracks') && line.includes('rival −') ? 'g'
      : line.includes('you −') ? 'r' : line.startsWith('Round') ? 'b' : '';
    return `<div class="${cls}">${esc(line)}</div>`;
  }).join('');
  return `<div class="panel">
    <h3>KILN LOG</h3>
    <div id="log">${logLines}</div>
    <h3 style="margin-top:8px">VESSEL COMBOS — SHARED POWER</h3>
    ${comboRows}
    <h3 style="margin-top:9px">COUNTER WHEEL · BEATS = +3</h3>
    <div id="wheelwrap">${counterWheelSVG(84)}
      <div class="wnote"><b style="color:#b9cdea">Cobalt</b> &gt; <b style="color:#eec3b2">Iron</b> &gt;
        <b style="color:#d3d6dd">Ash</b> &gt; <b style="color:#c4dcc6">Celadon</b> &gt; Cobalt.<br>
        Mood glaze +2 · shelf glaze +1.<br>Damage caps at 9 per shelf.</div></div>
    <h3 style="margin-top:10px">KILN CLIMB — +50° A ROUND</h3>
    <div style="display:flex;gap:4px">${[900, 1000, 1100, 1200, 1250, 1300].map((t) =>
      `<div style="flex:1;text-align:center;font-size:10px;padding:5px 1px;border-radius:6px;
        border:1px solid ${kilnTemp(m) >= t ? '#e8b45c' : 'rgba(201,164,92,.35)'};
        color:${kilnTemp(m) >= t ? '#ffe9bb' : '#a68f63'};
        background:${t >= 1250 ? 'rgba(176,80,56,.25)' : 'rgba(0,0,0,.25)'}">${t}°${t === 1250 ? '<br>cracks!' : ''}</div>`).join('')}</div>
    <div style="font-size:11px;color:#cdb287;margin-top:6px;line-height:1.45">
      At <b style="color:#f2a65c">1250°</b> the lowest committed vessel cracks −2.
      Named vessels fire their effect when the kiln opens.</div>
  </div>`;
}

function bottomHTML(campaign) {
  const m = campaign.match;
  const heatLeft = roundHeat(campaign) - heatSpent(m);
  const { dealt, taken, combo } = previewSummary(campaign);
  const placedCount = m.committed.filter(Boolean).length;
  const pct = Math.max(0, (campaign.playerStanding / campaign.playerMax) * 100);
  const hand = m.hand.map((card, i) => {
    const lane = m.committed.findIndex((c) => c && c.uid === card.uid);
    const unaffordable = lane < 0 && card.cost > heatLeft;
    return cardHTML(card, {
      attrs: `data-hand="${i}" draggable="true"`,
      extra: `<span class="keytag">${i + 1}</span>${lane >= 0 ? `<span class="placedtag">ON ${SHELVES[lane].name}</span>` : ''}`,
    }).replace('class="card', `class="card handcard ${m.selected === i ? 'sel' : ''} ${unaffordable ? 'dim' : ''} ${lane >= 0 ? 'committed' : ''} ${m.hinted.includes(card.uid) ? 'hinted' : ''}`);
  }).join('');
  const preview = placedCount
    ? `Preview: <b style="color:#a8cc92">deal ${dealt}</b> · <b style="color:#e87a5c">take ${taken}</b>` +
      (combo ? ` · <b>${combo.name} +${combo.bonus}</b>` : ' · no combo yet') +
      ` · Heat left ${heatLeft}.`
    : `Choose up to 3 vessels (Heat ${roundHeat(campaign)}), one per shelf. ` +
      `Keys <b>1–7</b> pick · <b>Q/W/E</b> place · <b>Enter</b> fire · <b>H</b> hint · <b>U</b> undo.`;
  return `<div id="bottom">
    <div class="panel" style="padding:8px 11px">
      <div style="display:flex;gap:9px;align-items:center">${playerPortraitSVG(56)}
        <div><div style="font-size:16px;color:#ffe9bb">You, the Kilnkeeper</div>
        <div style="font-size:11px;color:#cdb287">Ward ${m.ward} · shelves won ${campaign.stats.shelvesWon}</div></div></div>
      <div class="lifebox"><div class="lifenum" style="font-size:38px">${Math.max(0, campaign.playerStanding)}</div>
        <div style="flex:1"><div style="font-size:9px;letter-spacing:2px;color:#c8a76a">YOUR STANDING / ${campaign.playerMax}</div>
        <div class="lifebar"><div class="lifefill me" style="width:${pct}%"></div></div></div></div>
    </div>
    <div id="hand">${hand}</div>
    <div class="panel" style="padding:9px 12px">
      <div id="previewline">${preview}</div>
      <button id="firebtn" data-act="fire" ${placedCount && m.phase === 'plan' ? '' : 'disabled'}>🔥 FIRE THE KILN ⏎</button>
      <div class="ctlrow">
        <button class="tbtn" data-act="hint">✦ Hint (H)</button>
        <button class="tbtn" data-act="undo">↩ Undo (U)</button>
      </div>
    </div>
  </div>`;
}

export function tableHTML(campaign, muted) {
  const m = campaign.match;
  const banner = m && m.banner && m.phase === 'reveal'
    ? `<div id="banner"><span class="btext">${esc(m.banner)}</span></div>` : '';
  return `${topbarHTML(campaign, muted)}
    <div id="mid">${rivalPanelHTML(campaign)}${shelvesHTML(campaign)}${rightPanelHTML(campaign)}</div>
    ${bottomHTML(campaign)}${banner}`;
}

// ---------- full-screen sheets: title, boon choice, win, loss ----------
export function titleHTML(sampleCards) {
  const fan = sampleCards.map((c, i) =>
    `<div style="transform:rotate(${(i - 2) * 5}deg) translateY(${Math.abs(i - 2) * 7}px)">${cardHTML(c, { mini: true })}</div>`).join('');
  return `<div class="overlay"><div class="sheet">
    <h1>KILNHEART</h1>
    <div class="sub">A PORCELAIN CARD DUEL · 48 VESSELS · 3 RIVALS · ONE KILN</div>
    <div class="fanrow">${fan}</div>
    <div class="howgrid">
      <div class="howbox"><h4>READ THE SHELVES</h4>
        <p>Each round your rival lays one face-up vessel on the <b>low, mid and high shelves</b> and declares intent. Answer shelf by shelf.</p></div>
      <div class="howbox"><h4>GLAZE &amp; COMBOS</h4>
        <p>Four glazes counter in a wheel (<b>Cobalt&gt;Iron&gt;Ash&gt;Celadon</b>, +3). Pair, Run, Flush, Trio and Prismatic combos share bonus power.</p></div>
      <div class="howbox"><h4>FIRE THE KILN</h4>
        <p>Spend <b>Heat</b> to commit up to 3 vessels, preview every shelf, then fire. The kiln climbs 900°→1300° — at 1250° the lowest vessel cracks.</p></div>
    </div>
    <p>Beat <b>Pell the Apprentice</b>, <b>Master Wen</b> and <b>The Kilnheart</b> in three firings.
       Choose a relic boon after each win. Keys 1–7 · Q/W/E · Enter · H hint search.</p>
    <div style="margin-top:16px"><button class="bigbtn" data-act="start">▶ BEGIN THE FIRST FIRING</button></div>
  </div></div>`;
}

export function boonHTML(campaign, choices) {
  const next = RIVALS[campaign.matchIndex + 1];
  const cards = choices.map((b) => `<div class="booncard" data-boon="${b.id}">
      <div style="font-size:40px">${b.icon}</div><h4>${b.name}</h4><p>${b.text}</p></div>`).join('');
  return `<div class="overlay"><div class="sheet">
    <h2>✦ FIRING WON ✦</h2>
    <div class="sub">${esc(campaign.match.rival.name).toUpperCase()} BOWS TO YOUR GLAZE</div>
    <p>Your Standing holds at <b>${Math.max(0, campaign.playerStanding)} / ${campaign.playerMax}</b>.
       Choose one relic boon before ${esc(next.name)} takes the far shelves (${next.standing} Standing).</p>
    <div class="boonrow">${cards}</div>
    <p style="font-size:13px;color:#cdb287">Click a relic to carry it into firing ${campaign.matchIndex + 2} of 3.</p>
  </div></div>`;
}

function statsHTML(campaign) {
  const s = campaign.stats;
  return `<div class="statgrid">
    <div class="statbox"><b>${s.rounds}</b><span>ROUNDS FIRED</span></div>
    <div class="statbox"><b>${s.shelvesWon}</b><span>SHELVES WON</span></div>
    <div class="statbox"><b>${s.damageDealt}</b><span>CRACK DAMAGE</span></div>
    <div class="statbox"><b>${s.bestCombo}</b><span>BEST COMBO</span></div>
    <div class="statbox"><b>${campaign.boons.length}</b><span>RELICS HELD</span></div>
  </div>`;
}

export function winHTML(campaign, sampleCards) {
  const fan = sampleCards.map((c, i) =>
    `<div style="transform:rotate(${(i - 2) * 5}deg) translateY(${Math.abs(i - 2) * 7}px)">${cardHTML(c, { mini: true })}</div>`).join('');
  return `<div class="overlay"><div class="sheet">
    <h2>🏆 THE KILNHEART IS YOURS</h2>
    <div class="sub">ALL THREE FIRINGS WON · STANDING ${Math.max(0, campaign.playerStanding)} / ${campaign.playerMax}</div>
    <div class="fanrow">${fan}</div>
    <p>Pell, Master Wen and the Kiln itself have bowed to your glaze. The shelves cool,
       the vessels ring clear, and every crack tells the story of a duel well fired.</p>
    ${statsHTML(campaign)}
    <button class="bigbtn" data-act="restart">↻ FIRE A NEW CAMPAIGN</button>
  </div></div>`;
}

export function lossHTML(campaign) {
  const m = campaign.match;
  const logTail = campaign.log.slice(-5).map((l) => `<div>${esc(l)}</div>`).join('');
  return `<div class="overlay"><div class="sheet">
    <h2>💔 CRACKED IN THE FIRING</h2>
    <div class="sub">${esc(m.rival.name).toUpperCase()} HOLDS THE SHELVES · FIRING ${campaign.matchIndex + 1} OF 3</div>
    <p>Your Standing shattered at round ${m.round} with the kiln at ${kilnTemp(m)}°.
       ${esc(m.rival.name)} still stands at <b>${Math.max(0, m.rivalStanding)}</b>. Clay remembers — glaze again, counter earlier, brace the shelf you cannot win.</p>
    ${statsHTML(campaign)}
    <div style="text-align:left;font-size:13px;color:#cdb287;background:rgba(0,0,0,.3);border:1px solid rgba(201,164,92,.4);
      border-radius:10px;padding:10px 14px;margin-bottom:16px;line-height:1.55">
      <div style="letter-spacing:2px;font-size:10px;color:#e8b45c;margin-bottom:4px">LAST ENTRIES IN THE KILN LOG</div>${logTail}</div>
    <button class="bigbtn" data-act="restart">↻ REGLAZE &amp; TRY AGAIN</button>
  </div></div>`;
}
