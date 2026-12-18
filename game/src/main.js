// KILNHEART entry point: input (click, drag, keyboard), screen flow and
// the fire-the-kiln reveal. Title is interactive from the first second.
import { seededRng } from './cards.js';
import { createCampaign, startMatch, startRound, resolveRound, matchOutcome,
         hintSearch, applyBoon, BOONS, roundHeat, heatSpent } from './state.js';
import { tableHTML, titleHTML, boonHTML, winHTML, lossHTML } from './render.js';
import { setupTableShot, setupWinShot, setupLossShot, sampleFanCards } from './shots.js';
import * as audio from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
let campaign = createCampaign(seededRng(seed));
let boonChoices = [];
const stage = document.getElementById('stage');

function render() {
  if (campaign.screen === 'title') {
    stage.innerHTML = titleHTML(sampleFanCards());
  } else if (campaign.screen === 'boon') {
    stage.innerHTML = tableHTML(campaign, audio.isMuted()) + boonHTML(campaign, boonChoices);
  } else if (campaign.screen === 'win') {
    stage.innerHTML = winHTML(campaign, sampleFanCards());
  } else if (campaign.screen === 'loss') {
    stage.innerHTML = tableHTML(campaign, audio.isMuted()) + lossHTML(campaign);
  } else {
    stage.innerHTML = tableHTML(campaign, audio.isMuted());
  }
  bind();
}

function newCampaign() {
  campaign = createCampaign(seededRng(seed + campaign.stats.rounds + 7));
  campaign.screen = 'table';
  startMatch(campaign);
  render();
}

function selectHand(index) {
  const m = campaign.match;
  if (!m || m.phase !== 'plan' || !m.hand[index]) return;
  m.selected = m.selected === index ? null : index;
  audio.playSelect();
  render();
}

function placeOnShelf(lane) {
  const m = campaign.match;
  if (!m || m.phase !== 'plan' || m.selected == null) return;
  const card = m.hand[m.selected];
  const existingLane = m.committed.findIndex((c) => c && c.uid === card.uid);
  const replaced = m.committed[lane];
  const spentAfter = heatSpent(m) - (existingLane >= 0 ? card.cost : 0)
    - (replaced && replaced.uid !== card.uid ? replaced.cost : 0) + card.cost;
  if (spentAfter > roundHeat(campaign)) {
    campaign.log.push(`Not enough Heat for ${card.name} (cost ${card.cost}).`);
    audio.playCrack(); render(); return;
  }
  if (existingLane >= 0) m.committed[existingLane] = null;
  m.committed[lane] = card;
  m.selected = null; m.hinted = [];
  audio.playPlace();
  render();
}

function unplace(lane) {
  const m = campaign.match;
  if (!m || m.phase !== 'plan' || !m.committed[lane]) return;
  m.committed[lane] = null; m.hinted = [];
  audio.playUndo();
  render();
}

function undoAll() {
  const m = campaign.match;
  if (!m || m.phase !== 'plan') return;
  m.committed = [null, null, null]; m.selected = null; m.hinted = [];
  audio.playUndo();
  render();
}

function applyHint() {
  const m = campaign.match;
  if (!m || m.phase !== 'plan') return;
  const best = hintSearch(campaign);
  if (!best) return;
  m.committed = best.assign.slice();
  m.hinted = best.assign.filter(Boolean).map((c) => c.uid);
  m.selected = null;
  const names = best.assign.map((c, i) => c ? `${['Low', 'Mid', 'High'][i]}: ${c.name}` : null)
    .filter(Boolean).join(' · ');
  campaign.log.push(`✦ Hint search (every assignment scored): ${names || 'brace — commit nothing'}.`);
  audio.playPlace();
  render();
}

function fireKiln() {
  const m = campaign.match;
  if (!m || m.phase !== 'plan' || !m.committed.some(Boolean)) return;
  audio.playFire();
  const result = resolveRound(campaign);
  if (result.taken > result.dealt) setTimeout(() => audio.playCrack(), 350);
  render();
  setTimeout(() => {
    const outcome = matchOutcome(campaign);
    if (outcome === 'lost') {
      campaign.screen = 'loss'; audio.playLoss(); render(); return;
    }
    if (outcome === 'won') {
      if (campaign.matchIndex >= 2) {
        campaign.screen = 'win'; audio.playWin(); render(); return;
      }
      const pool = BOONS.filter((b) => !campaign.boons.includes(b.id));
      boonChoices = pool.sort(() => campaign.rng() - 0.5).slice(0, 3);
      campaign.screen = 'boon'; audio.playWin(); render(); return;
    }
    startRound(campaign);
    render();
  }, 1700);
}

function chooseBoon(id) {
  applyBoon(campaign, id);
  const boon = BOONS.find((b) => b.id === id);
  campaign.matchIndex += 1;
  campaign.screen = 'table';
  startMatch(campaign);
  campaign.log.push(`Relic carried in: ${boon.icon} ${boon.name} — ${boon.text}`);
  audio.playWin();
  render();
}

function bind() {
  stage.querySelectorAll('[data-act]').forEach((el) => {
    el.addEventListener('click', () => {
      const act = el.dataset.act;
      if (act === 'start' || act === 'restart') newCampaign();
      else if (act === 'fire') fireKiln();
      else if (act === 'hint') applyHint();
      else if (act === 'undo') undoAll();
      else if (act === 'mute') { audio.setMuted(!audio.isMuted()); render(); }
    });
  });
  stage.querySelectorAll('[data-hand]').forEach((el) => {
    el.addEventListener('click', () => selectHand(Number(el.dataset.hand)));
    el.addEventListener('dragstart', (e) => {
      campaign.match.selected = Number(el.dataset.hand);
      e.dataTransfer.setData('text/plain', el.dataset.hand);
    });
  });
  stage.querySelectorAll('[data-shelf]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-unplace]')) return;
      placeOnShelf(Number(el.dataset.shelf));
    });
    el.addEventListener('dragover', (e) => e.preventDefault());
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      placeOnShelf(Number(el.dataset.shelf));
    });
  });
  stage.querySelectorAll('[data-unplace]').forEach((el) => {
    el.addEventListener('click', (e) => { e.stopPropagation(); unplace(Number(el.dataset.unplace)); });
  });
  stage.querySelectorAll('[data-boon]').forEach((el) => {
    el.addEventListener('click', () => chooseBoon(el.dataset.boon));
  });
}

document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (campaign.screen === 'title' && (key === 'enter' || key === ' ')) { newCampaign(); return; }
  if ((campaign.screen === 'win' || campaign.screen === 'loss') && key === 'enter') { newCampaign(); return; }
  if (campaign.screen !== 'table') return;
  if (key >= '1' && key <= '7') selectHand(Number(key) - 1);
  else if (key === 'q') placeOnShelf(0);
  else if (key === 'w') placeOnShelf(1);
  else if (key === 'e') placeOnShelf(2);
  else if (key === 'enter' || key === ' ') { e.preventDefault(); fireKiln(); }
  else if (key === 'h') applyHint();
  else if (key === 'u') undoAll();
  else if (key === 'm') { audio.setMuted(!audio.isMuted()); render(); }
});

// Screenshot modes render real states; otherwise the title screen.
const shot = params.get('shot');
if (shot === 'table') setupTableShot(campaign);
else if (shot === 'win') setupWinShot(campaign);
else if (shot === 'loss') setupLossShot(campaign);
else if (shot === 'title') campaign.screen = 'title';
render();
