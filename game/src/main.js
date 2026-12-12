// Emberdeck Descent — a roguelike deckbuilder in the Ashen Spire.
//
// You are the cinder-keeper. Climb fifteen floors of branching rooms —
// fights, elites, campfires, shops, treasure and stranger things —
// building a deck of ember cards as you go. Enemies telegraph their
// next move as an intent you can plan around; energy, Block, Burn,
// Weak and Vulnerable turn each hand into a small puzzle. Reach the
// top and face the Pyre Titan: win, and the spire goes quiet; fall,
// and the run ends where you stand. Every run is seeded and different.
//
// Controls: mouse clicks everything; 1–9 play cards, ←/→ pick a target
// (or a room), E ends the turn, D shows your deck, H help, M mute.

import { CARDS, RELICS, STARTER_DECK, cardDef, rollRewardCards, shopPrice } from './cards.js';
import { encounterFor, intentFor, spawnEnemy } from './enemies.js';
import { FLOORS, ROOM_META, generateMap, reachableRooms } from './mapgen.js';
import { makeRng, seedFromText } from './rng.js';
import { cardHtml, enemyArt, esc, heroArt, hpBar, iconSvg, intentHtml, statusPips } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

let G = null;

function freshRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title',
    hp: 72, maxHp: 72, gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    map: generateMap(rng),
    currentRoomId: null,
    floor: 0,
    kills: 0, cardsPlayed: 0, turnsTaken: 0, roomsCleared: 0,
    combat: null, reward: null, shop: null, event: null,
    overlay: null, toast: '', focusIndex: 0,
    log: [], floats: [], shakeWho: null, busy: false,
    endReason: '',
  };
}

function hasRelic(id) { return G.relics.includes(id); }

function toast(msg) {
  G.toast = msg;
  render();
  setTimeout(() => { if (G.toast === msg) { G.toast = ''; render(); } }, 2600);
}

function logLine(html) {
  G.log.unshift(html);
  G.log = G.log.slice(0, 5);
}

function addFloat(who, text, cls = '') {
  const id = Math.random().toString(36).slice(2);
  G.floats.push({ id, who, text, cls });
  setTimeout(() => { G.floats = G.floats.filter((f) => f.id !== id); render(); }, 1100);
}

function grantRelic() {
  const owned = new Set(G.relics);
  const choices = Object.keys(RELICS).filter((id) => !owned.has(id));
  if (!choices.length) { G.gold += 60; return null; }
  const id = G.rng.pick(choices);
  G.relics.push(id);
  return id;
}

function heal(amount) {
  const before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  return G.hp - before;
}

/* ---------------- run flow ---------------- */

function startRun(seed) {
  const keepMuted = isMuted();
  G = freshRun(seed);
  setMuted(keepMuted);
  G.screen = 'map';
  logLine('The ash gate sighs shut behind you. <b>Pick a road up.</b>');
  render();
}

function enterRoom(room) {
  G.currentRoomId = room.id;
  G.floor = room.floor;
  room.visited = true;
  G.roomsCleared += 1;
  G.focusIndex = 0;
  if (room.type === 'combat' || room.type === 'elite' || room.type === 'boss') {
    startCombat(room.type);
  } else if (room.type === 'rest') {
    G.screen = 'rest';
    render();
  } else if (room.type === 'shop') {
    openShop();
  } else if (room.type === 'treasure') {
    const gold = G.rng.int(42, 86);
    G.gold += gold;
    const relic = G.rng.chance(0.55) ? grantRelic() : null;
    G.event = { kind: 'treasure', gold, relic };
    G.screen = 'event';
    sfx.coin();
    render();
  } else {
    openEvent();
  }
}

function backToMap() {
  G.combat = null; G.reward = null; G.shop = null; G.event = null;
  G.screen = 'map';
  G.focusIndex = 0;
  render();
}

function endRun(won, reason) {
  G.screen = 'end';
  G.endReason = reason;
  G.won = won;
  if (won) sfx.victory(); else sfx.defeat();
  render();
}

/* ---------------- combat ---------------- */

function startCombat(roomType, forcedIds = null) {
  const ids = forcedIds || encounterFor(G.rng, roomType, G.floor);
  const enemies = ids.map((id) => spawnEnemy(G.rng, id, G.floor));
  for (const e of enemies) {
    if (hasRelic('ember_vial')) e.burn += 3;
    e.intent = intentFor(e);
  }
  G.combat = {
    roomType, enemies,
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ ...c }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3,
    block: hasRelic('tin_shield') ? 6 : 0,
    strength: hasRelic('whetstone') ? 1 : 0,
    plating: 0, weak: 0, vulnerable: 0,
    turn: 0, targetIndex: 0, selectedCard: -1,
    over: false,
  };
  G.screen = 'combat';
  logLine(roomType === 'boss'
    ? 'The <b>Pyre Titan</b> uncoils from the summit ash.'
    : `Floor ${G.floor}: <b>${enemies.map((e) => e.name).join(' + ')}</b> block the stair.`);
  beginPlayerTurn(true);
}

function drawCards(n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discardPile.length) return;
      c.drawPile = G.rng.shuffle(c.discardPile);
      c.discardPile = [];
      logLine('Discard pile shuffled back into the <b>deck</b>.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(first = false) {
  const c = G.combat;
  c.turn += 1;
  G.turnsTaken += 1;
  c.block = 0;
  if (c.plating) c.block += c.plating;
  c.energy = c.maxEnergy + (first && hasRelic('pocket_furnace') ? 1 : 0);
  drawCards(5 + (first && hasRelic('brass_lantern') ? 1 : 0));
  c.selectedCard = -1;
  if (!c.enemies[c.targetIndex] || c.enemies[c.targetIndex].dead) {
    c.targetIndex = Math.max(0, c.enemies.findIndex((e) => !e.dead));
  }
  if (!first) sfx.turn();
  render();
}

function damageEnemy(enemy, raw, { ignoreBlock = false } = {}) {
  if (enemy.dead) return 0;
  let dmg = raw;
  if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dmg);
    enemy.block -= absorbed;
    dealt = dmg - absorbed;
    if (absorbed > 0 && dealt === 0) addFloat(enemy.name, `⛨ blocked`, 'blocked');
  }
  enemy.hp -= dealt;
  if (dealt > 0) addFloat(enemy.name, `-${dealt}`, 'hurt');
  G.shakeWho = enemy.name;
  setTimeout(() => { G.shakeWho = null; }, 340);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    G.kills += 1;
    logLine(`<b>${enemy.name}</b> collapses into cinders.`);
    sfx.bigHit();
  }
  return dealt;
}

function damagePlayer(raw) {
  const c = G.combat;
  let dmg = raw;
  if (c.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const absorbed = Math.min(c.block, dmg);
  c.block -= absorbed;
  dmg -= absorbed;
  if (dmg > 0 && hasRelic('ash_cloak')) dmg = Math.max(0, dmg - 1);
  if (absorbed > 0 && dmg === 0) addFloat('hero', '⛨ blocked', 'blocked');
  if (dmg > 0) {
    G.hp -= dmg;
    addFloat('hero', `-${dmg}`, 'hurt');
    G.shakeWho = 'hero';
    setTimeout(() => { G.shakeWho = null; }, 340);
    sfx.hurt();
  }
  return dmg;
}

function livingEnemies() { return G.combat.enemies.filter((e) => !e.dead); }

function playCard(handIndex) {
  const c = G.combat;
  if (!c || G.busy || c.over) return;
  const card = c.hand[handIndex];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > c.energy) { toast(`Not enough energy — ${def.displayName} costs ${def.cost}.`); return; }
  const target = c.enemies[c.targetIndex] && !c.enemies[c.targetIndex].dead
    ? c.enemies[c.targetIndex] : livingEnemies()[0];
  if (def.target === 'enemy' && !target) return;

  c.energy -= def.cost;
  c.hand.splice(handIndex, 1);
  G.cardsPlayed += 1;
  sfx.card();
  const fx = def.effect;
  const hitDamage = (base) => {
    let dmg = base + c.strength;
    if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
    return Math.max(0, dmg);
  };

  if (fx.damage && target) {
    const hits = fx.hits || 1;
    for (let i = 0; i < hits; i++) {
      let base = hitDamage(fx.damage);
      if (fx.execute && target.vulnerable > 0) base *= 2;
      damageEnemy(target, base);
    }
    sfx.hit();
  }
  if (fx.damageAll) {
    for (const e of livingEnemies()) damageEnemy(e, hitDamage(fx.damageAll));
    sfx.bigHit();
  }
  if (fx.block) { c.block += fx.block; addFloat('hero', `+${fx.block} ⛨`, 'blocked'); sfx.block(); }
  if (fx.strength) { c.strength += fx.strength; addFloat('hero', `+${fx.strength} STR`, 'heal'); sfx.power(); }
  if (fx.plating) { c.plating += fx.plating; addFloat('hero', `+${fx.plating} PLATING`, 'heal'); sfx.power(); }
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) { const got = heal(fx.heal); addFloat('hero', `+${got} HP`, 'heal'); sfx.heal(); }
  if (target && fx.burn) target.burn += fx.burn;
  if (target && fx.weak) target.weak += fx.weak;
  if (target && fx.vulnerable) target.vulnerable += fx.vulnerable;
  if (fx.burnAll) for (const e of livingEnemies()) e.burn += fx.burnAll;
  if (fx.weakAll) for (const e of livingEnemies()) e.weak += fx.weakAll;
  if (fx.draw) drawCards(fx.draw);
  logLine(`You play <b>${def.displayName}</b>${def.target === 'enemy' && target ? ` on ${target.name}` : ''}.`);

  if (def.kind === 'power' || fx.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);
  c.selectedCard = -1;

  if (!livingEnemies().length) { winCombat(); return; }
  render();
}

function winCombat() {
  const c = G.combat;
  c.over = true;
  render();
  const roomType = c.roomType;
  setTimeout(() => {
    if (roomType === 'boss') {
      endRun(true, 'The Pyre Titan folds into the ash, and the spire exhales. Dawn, for the first time in years, reaches the summit.');
      return;
    }
    let gold = roomType === 'elite' ? G.rng.int(38, 58) : G.rng.int(14, 30);
    if (hasRelic('lucky_coin')) gold = Math.round(gold * 1.25);
    G.gold += gold;
    let relic = null;
    if (roomType === 'elite') relic = grantRelic();
    if (hasRelic('coal_heart')) heal(6);
    G.reward = {
      gold, relic, roomType,
      cards: rollRewardCards(G.rng, 3, roomType === 'elite' ? 8 : 0),
    };
    G.combat = null;
    G.screen = 'reward';
    sfx.coin();
    render();
  }, 900);
}

function endTurn() {
  const c = G.combat;
  if (!c || G.busy || c.over) return;
  G.busy = true;
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.selectedCard = -1;
  if (c.weak > 0) c.weak -= 1;
  if (c.vulnerable > 0) c.vulnerable -= 1;
  render();

  let delay = 380;
  for (const enemy of c.enemies) {
    if (enemy.dead) continue;
    setTimeout(() => enemyActs(enemy), delay);
    delay += 620;
  }
  setTimeout(() => {
    G.busy = false;
    if (G.hp <= 0) {
      endRun(false, `The spire keeps another keeper. You fell on floor ${G.floor}, deck still warm.`);
      return;
    }
    if (!livingEnemies().length) { winCombat(); return; }
    for (const e of c.enemies) if (!e.dead) e.intent = intentFor(e);
    beginPlayerTurn();
  }, delay + 260);
}

function enemyActs(enemy) {
  const c = G.combat;
  if (!c || enemy.dead || G.hp <= 0) return;
  if (enemy.burn > 0) {
    const burnDmg = enemy.burn;
    enemy.burn -= 1;
    damageEnemy(enemy, burnDmg, { ignoreBlock: true });
    logLine(`<b>${enemy.name}</b> smoulders for ${burnDmg}.`);
    if (enemy.dead) { render(); return; }
  }
  enemy.block = 0;
  const intent = enemy.intent || intentFor(enemy);
  if (intent.kind === 'attack' || intent.kind === 'multi') {
    const hits = intent.hits || 1;
    for (let i = 0; i < hits; i++) damagePlayer(intent.shownDmg ?? intent.dmg);
    logLine(`<b>${enemy.name}</b> hits you for ${intent.shownDmg}${hits > 1 ? ` ×${hits}` : ''}.`);
    sfx.hit();
  } else if (intent.kind === 'defend') {
    enemy.block += intent.block;
    addFloat(enemy.name, `+${intent.block} ⛨`, 'blocked');
    logLine(`<b>${enemy.name}</b> braces behind slag and ash.`);
    sfx.block();
  } else if (intent.kind === 'buff') {
    enemy.strength += intent.str;
    addFloat(enemy.name, `+${intent.str} STR`, 'heal');
    logLine(`<b>${enemy.name}</b> stokes itself hotter.`);
    sfx.power();
  } else if (intent.kind === 'debuff') {
    if (intent.weak) c.weak += intent.weak;
    if (intent.vulnerable) c.vulnerable += intent.vulnerable;
    addFloat('hero', '☠ cursed', 'hurt');
    logLine(`<b>${enemy.name}</b> curses you with ash and doubt.`);
  }
  if (enemy.weak > 0) enemy.weak -= 1;
  if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
  enemy.moveIndex += 1;
  render();
}

/* ---------------- rooms: shop, event, rest ---------------- */

function openShop() {
  const cards = rollRewardCards(G.rng, 4, 4).map((card) => ({ card, price: shopPrice(G.rng, card), sold: false }));
  const relicChoices = Object.keys(RELICS).filter((id) => !G.relics.includes(id));
  G.shop = {
    cards,
    relic: relicChoices.length ? { id: G.rng.pick(relicChoices), price: 150, sold: false } : null,
    removePrice: 75, removed: false, healed: false,
  };
  G.screen = 'shop';
  render();
}

const EVENTS = [
  {
    title: 'The Wishing Well of Cinders',
    body: 'A well breathes warm air. Something below glitters, and something below that is listening.',
    choices: [
      { label: 'Toss in 30 gold', hint: 'The well may answer kindly.', can: () => G.gold >= 30,
        run: () => { G.gold -= 30; const r = grantRelic(); return r ? `A hand of ash returns holding the ${RELICS[r].name}.` : 'Coins rain back, doubled. (+60 gold)'; } },
      { label: 'Drink the warm water', hint: 'Heal 12 HP. Probably water.', can: () => true,
        run: () => `It tastes of rain and pennies. You heal ${heal(12)} HP.` },
      { label: 'Walk away', hint: 'Some wells are mouths.', can: () => true, run: () => 'The breathing slows as you leave.' },
    ],
  },
  {
    title: 'A Shrine of the First Keeper',
    body: 'Candles burn in a circle of old cards, each one a name somebody carried up the spire.',
    choices: [
      { label: 'Offer a card to the flame', hint: 'Remove a card from your deck.', can: () => G.deck.length > 5, run: () => 'PICK_REMOVE' },
      { label: 'Pray for strength', hint: 'Upgrade a random card.', can: () => G.deck.some((c) => !c.up),
        run: () => {
          const opts = G.deck.filter((c) => !c.up);
          const card = G.rng.pick(opts);
          card.up = true;
          return `Your ${CARDS[card.id].name} comes back brighter: ${CARDS[card.id].name}+.`;
        } },
      { label: 'Take the offering gold', hint: 'Gain 55 gold. The candles lean away.', can: () => true,
        run: () => { G.gold += 55; return 'The shrine says nothing. That is worse, somehow. (+55 gold)'; } },
    ],
  },
  {
    title: 'The Sleeping Furnace',
    body: 'A round iron door, warm to the touch, snoring softly. A slot on its brow reads: FEED ME.',
    choices: [
      { label: 'Feed it 8 HP of warmth', hint: 'Lose 8 HP, gain a relic.', can: () => G.hp > 10,
        run: () => { G.hp -= 8; const r = grantRelic(); return r ? `It purrs and opens: the ${RELICS[r].name} is yours.` : 'It purrs and opens on a pile of gold. (+60)'; } },
      { label: 'Knock politely', hint: 'Maybe it shares.', can: () => true,
        run: () => { const g = G.rng.int(18, 40); G.gold += g; return `A hatch pops open and spills ${g} gold, like a tip.`; } },
      { label: 'Let it sleep', hint: 'Heal 6 HP in its warmth.', can: () => true,
        run: () => `You nap against the warm iron and heal ${heal(6)} HP.` },
    ],
  },
];

function openEvent() {
  const def = G.rng.pick(EVENTS);
  G.event = { kind: 'story', def, outcome: '' };
  G.screen = 'event';
  render();
}

/* ---------------- rendering ---------------- */

function topBar() {
  const relics = G.relics.map((id) =>
    `<span class="relic-chip" title="${RELICS[id].name} — ${RELICS[id].text}">${iconSvg(RELICS[id].icon)}</span>`).join('');
  return `<header class="topbar">
    <div class="brand">EMBERDECK<small>DESCENT · ASHEN SPIRE</small></div>
    <div class="stat"><span class="lbl">KEEPER</span>${hpBar(G.hp, G.maxHp, 'big')}</div>
    <div class="stat"><span class="lbl">GOLD</span>◉ <b>${G.gold}</b></div>
    <div class="stat"><span class="lbl">FLOOR</span><b>${Math.max(G.floor, 0)} / ${FLOORS}</b></div>
    <div class="stat"><span class="lbl">DECK</span><b>${G.deck.length} cards</b></div>
    <div class="relic-row">${relics}</div>
    <div class="spacer"></div>
    <button class="top-btn" data-action="deck">🂠 Deck (D)</button>
    <button class="top-btn" data-action="help">? Help (H)</button>
    <button class="top-btn" data-action="mute">${isMuted() ? '🔇' : '🔊'} (M)</button>
  </header>`;
}

function spireBg() {
  return `<svg class="spire-bg" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 720 L180 420 L300 720Z" fill="#160a28"/>
    <path d="M980 720 L1130 380 L1280 720Z" fill="#160a28"/>
    <path d="M520 720 L640 120 L760 720Z" fill="#1e0f38"/>
    <circle cx="640" cy="96" r="34" fill="#ff8c42" opacity=".8"/>
    <circle cx="640" cy="96" r="58" fill="#ff8c42" opacity=".18"/>
    ${Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 173) % 1280}" cy="${(i * 97) % 430 + 30}" r="${1.6 + (i % 3)}" fill="#ffd166" opacity=".55"/>`).join('')}
  </svg>`;
}

function titleScreen() {
  const showcase = [{ id: 'wildfire', up: false }, { id: 'furnace_heart', up: true }, { id: 'starfall', up: false }];
  return `<section class="screen center-col">${spireBg()}
    <h1 class="title">Emberdeck Descent</h1>
    <p class="tagline">A roguelike deckbuilder in the Ashen Spire. Read the enemy's intent,
    spend your <b style="color:var(--ember-hot)">energy</b>, build a deck room by room across
    ${FLOORS} floors of branching roads — and put out the Pyre Titan, or join the ash.</p>
    <div class="card-row" style="padding:4px 0 10px">${showcase.map((c) => cardHtml(c, { small: true })).join('')}</div>
    <button class="big-btn" data-action="new-run">▶ Begin the climb (Enter)</button>
    <div class="help-box"><b>How to play:</b> click a glowing room on the map to climb.
    In a fight you draw 5 cards a turn with <b>3 energy</b> — click a card (or press
    <kbd>1</kbd>–<kbd>9</kbd>), aim with <kbd>←</kbd><kbd>→</kbd> or a click on the enemy,
    and watch the <b>intent</b> above each foe: it is exactly what they will do next.
    Win cards, relics and gold; rest at campfires; spend at shops. Death ends the run.</div>
    <p class="tagline" style="font-size:14px">Seed ${G.seed} · every run different · no two decks alike</p>
  </section>`;
}

function mapScreen() {
  const open = reachableRooms(G.map, G.currentRoomId);
  const openIds = new Set(open.map((r) => r.id));
  const pos = (room) => ({
    x: (room.x + room.jitter) * 100,
    y: ((room.floor - 0.55) / FLOORS) * 100,
  });
  let lines = '';
  for (const row of G.map.rows) {
    for (const room of row) {
      const a = pos(room);
      for (const nextId of room.next) {
        const b = pos(G.map.byId.get(nextId));
        const hot = room.id === G.currentRoomId || (!G.currentRoomId && room.floor === 1);
        lines += `<line x1="${a.x * 10}" y1="${700 - a.y * 7}" x2="${b.x * 10}" y2="${700 - b.y * 7}"
          stroke="${hot ? '#ff8c42' : 'rgba(201,184,163,.4)'}" stroke-width="${hot ? 4 : 2.5}" stroke-dasharray="7 6"/>`;
      }
    }
  }
  const nodes = G.map.rows.flat().map((room) => {
    const p = pos(room);
    const meta = ROOM_META[room.type];
    const isOpen = openIds.has(room.id);
    const focus = isOpen && open[G.focusIndex % open.length]?.id === room.id;
    const cls = ['map-node',
      room.type === 'boss' ? 'boss-node' : '',
      room.visited ? 'visited' : '',
      room.id === G.currentRoomId ? 'current' : '',
      isOpen ? 'open' : 'locked',
      focus ? 'focused' : '',
    ].join(' ');
    return `<button type="button" class="${cls}" style="left:${p.x}%;bottom:${p.y}%"
      ${isOpen ? `data-action="room" data-id="${room.id}"` : 'disabled'}
      title="Floor ${room.floor} — ${meta.label}: ${meta.hint}">${meta.icon}
      <span class="node-lbl">${room.type === 'boss' ? 'PYRE TITAN' : meta.label}</span></button>`;
  }).join('');
  const floorLabels = [1, 5, 10, 15].map((f) =>
    `<span class="floor-lbl" style="bottom:${((f - 0.55) / FLOORS) * 100}%">FLOOR ${f}</span>`).join('');
  return `<section class="screen">
    <div style="text-align:center;padding:10px 10px 0">
      <h2 class="screen-title" style="font-size:27px">The Ashen Spire — choose your road</h2>
      <p style="color:var(--ink-dim);font-size:15px">Glowing rooms are within reach. The Titan waits at the summit; every road ends there, one way or the other. <kbd>←</kbd><kbd>→</kbd> + <kbd>Enter</kbd> works too.</p>
    </div>
    <div class="map-wrap">
      <svg class="map-svg" viewBox="0 0 1000 700" preserveAspectRatio="none">${lines}</svg>
      ${floorLabels}${nodes}
      <aside class="map-side"><h3>Your climb</h3>
        Floor <b>${G.floor}</b> of ${FLOORS} · ${G.roomsCleared} rooms cleared<br>
        Deck of <b>${G.deck.length}</b> cards · ${G.relics.length} relic${G.relics.length === 1 ? '' : 's'}<br>
        ${G.relics.map((id) => `✦ ${RELICS[id].name}`).join('<br>') || 'No relics yet — elites carry them.'}
        <div class="legend">
          <span>⚔ Combat</span><span>♞ Elite → relic</span>
          <span>♨ Campfire</span><span>◉ Shop</span>
          <span>◆ Treasure</span><span>? Mystery</span>
          <span>♛ Pyre Titan</span><span>⌂ You are here</span>
        </div>
      </aside>
    </div>
  </section>`;
}

function floatsFor(who) {
  return G.floats.filter((f) => f.who === who)
    .map((f) => `<span class="float-num ${f.cls}">${esc(f.text)}</span>`).join('');
}

function combatScreen() {
  const c = G.combat;
  const heroPips = [
    c.block > 0 ? `<span class="pip pip-block">⛨ ${c.block} BLOCK</span>` : '',
    c.strength ? `<span class="pip pip-str">▲ ${c.strength} STR</span>` : '',
    c.plating ? `<span class="pip pip-block">${c.plating} PLATING</span>` : '',
    c.weak > 0 ? `<span class="pip pip-weak">${c.weak} WEAK</span>` : '',
    c.vulnerable > 0 ? `<span class="pip pip-vuln">${c.vulnerable} VULN</span>` : '',
  ].join('');
  const foes = c.enemies.map((enemy, i) => `
    <div class="combatant ${enemy.boss ? 'boss' : ''} ${enemy.dead ? 'dead' : 'targetable'}
      ${i === c.targetIndex && !enemy.dead ? 'targeted' : ''} ${G.shakeWho === enemy.name ? 'shake' : ''}"
      data-action="target" data-index="${i}" title="${enemy.name} — ${enemy.blurb}">
      ${intentHtml(enemy)}
      ${enemyArt(enemy)}
      <div class="combatant-name">${enemy.elite ? '♞ ' : ''}${enemy.name}</div>
      <div class="combatant-sub">${enemy.dead ? 'cinders' : enemy.blurb}</div>
      ${hpBar(enemy.hp, enemy.maxHp)}
      ${statusPips(enemy)}
      ${floatsFor(enemy.name)}
    </div>`).join('');
  const hand = c.hand.map((card, i) => {
    const def = cardDef(card);
    return cardHtml(card, {
      keyLabel: String(i + 1),
      unplayable: def.cost > c.energy,
      selected: i === c.selectedCard,
      attrs: `data-action="card" data-index="${i}"`,
    });
  }).join('');
  return `<section class="screen">${spireBg()}
    <div class="turn-banner">${c.roomType === 'boss' ? '♛ THE PYRE TITAN' : c.roomType === 'elite' ? '♞ ELITE FIGHT' : `FLOOR ${G.floor}`} · TURN ${c.turn}</div>
    <div class="log">${G.log.map((l) => `<div>${l}</div>`).join('')}</div>
    <div class="arena">
      <div class="hero-side">
        <div class="combatant ${G.shakeWho === 'hero' ? 'shake' : ''}" style="width:230px;margin:0 auto">
          ${heroArt()}
          <div class="combatant-name">The Cinder-Keeper</div>
          <div class="combatant-sub">that's you — keep the ember lit</div>
          ${hpBar(G.hp, G.maxHp)}
          <div class="pips">${heroPips}</div>
          ${floatsFor('hero')}
        </div>
      </div>
      <div class="foe-side">${foes}</div>
    </div>
    <div class="handbar">
      <div class="pile"><div class="pile-stack"><span class="pile-count">${c.drawPile.length}</span></div>
        <div class="pile-label">DRAW PILE · DECK</div></div>
      <div class="energy-orb" title="Energy: spend it on cards; it refills each turn">
        <span class="energy-num">${c.energy}/${c.maxEnergy}</span><span class="energy-lbl">ENERGY</span></div>
      <div class="hand">${hand || '<p style="color:var(--ink-dim);font-size:17px;padding-bottom:80px">Your hand is empty — end the turn.</p>'}</div>
      <div class="end-turn">
        <button class="end-turn-btn" data-action="end-turn" ${G.busy ? 'disabled' : ''}>END TURN ▶<br><small>(E)</small></button>
      </div>
      <div class="pile"><div class="pile-stack discard"><span class="pile-count">${c.discardPile.length}</span></div>
        <div class="pile-label">DISCARD${c.exhaustPile.length ? ` · ${c.exhaustPile.length} EXHAUSTED` : ''}</div></div>
    </div>
  </section>`;
}

function rewardScreen() {
  const r = G.reward;
  return `<section class="screen center-col">${spireBg()}
    <div class="panel">
      <h2>${r.roomType === 'elite' ? '♞ Elite defeated!' : 'Victory!'}</h2>
      <p>You gather <b style="color:var(--ember-hot)">◉ ${r.gold} gold</b>${r.relic ? ` and claim the <b style="color:var(--ember-hot)">${RELICS[r.relic].name}</b> — ${RELICS[r.relic].text.replace(/\.$/, '')}` : ''}.
      Now build your deck: take <b>one</b> card, or skip and stay lean.</p>
      <div class="card-row">${r.cards.map((card, i) => cardHtml(card, { keyLabel: String(i + 1), attrs: `data-action="reward-card" data-index="${i}"` })).join('')}</div>
      <button class="ghost-btn" data-action="reward-skip">Skip — keep the deck lean (S)</button>
    </div>
  </section>`;
}

function restScreen() {
  const healAmt = Math.round(G.maxHp * 0.3);
  return `<section class="screen center-col">${spireBg()}
    <div class="panel">
      <h2>♨ Campfire — floor ${G.floor}</h2>
      <p>A pocket of calm in the spire. The ember in your chest steadies. Choose one:</p>
      <div class="choice-row">
        <button class="choice" data-action="rest-heal"><span class="choice-icon">♨</span><b>Rest</b>
          Heal ${healAmt} HP (30% of max).<br>Currently ${G.hp} / ${G.maxHp} HP.</button>
        <button class="choice" data-action="rest-smith"><span class="choice-icon">⚒</span><b>Forge</b>
          Upgrade one card in your deck — it gains its stronger “+” form forever.</button>
      </div>
    </div>
  </section>`;
}

function shopScreen() {
  const s = G.shop;
  const cards = s.cards.map((slot, i) => slot.sold
    ? '<span class="sold-tag">— sold —</span>'
    : cardHtml(slot.card, { price: slot.price, unplayable: G.gold < slot.price, attrs: `data-action="buy-card" data-index="${i}"` })).join('');
  const relicChoice = s.relic && !s.relic.sold
    ? `<button class="choice" data-action="buy-relic" ${G.gold < s.relic.price ? 'disabled' : ''}>
        <span class="choice-icon">✦</span><b>${RELICS[s.relic.id].name}</b>${RELICS[s.relic.id].text}<br><b>◉ ${s.relic.price}</b></button>`
    : '';
  return `<section class="screen center-col">${spireBg()}
    <div class="panel" style="max-width:1080px">
      <h2>◉ The Ash Peddler — floor ${G.floor}</h2>
      <p>“Cards, relics, a little mercy — all priced fair, keeper.” You hold <b style="color:var(--ember-hot)">◉ ${G.gold} gold</b>.</p>
      <div class="shop-shelf">${cards}</div>
      <div class="choice-row" style="margin-top:2px">
        ${relicChoice}
        <button class="choice" data-action="buy-remove" ${s.removed || G.gold < s.removePrice ? 'disabled' : ''}>
          <span class="choice-icon">✂</span><b>Card Removal</b>${s.removed ? 'Already done this visit.' : 'Cut one card from your deck forever.'}<br><b>◉ ${s.removePrice}</b></button>
        <button class="choice" data-action="buy-heal" ${s.healed || G.gold < 30 || G.hp >= G.maxHp ? 'disabled' : ''}>
          <span class="choice-icon">✚</span><b>Ember Tonic</b>${s.healed ? 'Bottle empty.' : 'Heal 15 HP, right now.'}<br><b>◉ 30</b></button>
      </div>
      <p style="margin-top:16px"><button class="big-btn" data-action="leave-shop">Leave the shop ▶</button></p>
    </div>
  </section>`;
}

function eventScreen() {
  const ev = G.event;
  if (ev.kind === 'treasure') {
    return `<section class="screen center-col">${spireBg()}
      <div class="panel"><h2>◆ Treasure — floor ${G.floor}</h2>
      <p>A chest of blackened oak, still warm. Inside: <b style="color:var(--ember-hot)">◉ ${ev.gold} gold</b>${ev.relic ? ` and the <b style="color:var(--ember-hot)">${RELICS[ev.relic].name}</b> — ${RELICS[ev.relic].text}` : ''}.</p>
      <p style="margin-top:18px"><button class="big-btn" data-action="event-done">Take it and climb ▶</button></p></div>
    </section>`;
  }
  const choices = ev.outcome
    ? `<p style="font-size:19px;color:var(--ink);margin:16px 0">${esc(ev.outcome)}</p>
       <button class="big-btn" data-action="event-done">Climb on ▶</button>`
    : `<div class="choice-row">${ev.def.choices.map((choice, i) =>
        `<button class="choice" data-action="event-choice" data-index="${i}" ${choice.can() ? '' : 'disabled'}>
          <b>${choice.label}</b>${choice.hint}</button>`).join('')}</div>`;
  return `<section class="screen center-col">${spireBg()}
    <div class="panel"><h2>? ${ev.def.title}</h2><p>${ev.def.body}</p>${choices}</div>
  </section>`;
}

function endScreen() {
  const won = G.won;
  return `<section class="screen center-col">${spireBg()}
    <h1 class="title" style="font-size:56px">${won ? '♛ The Spire Goes Quiet' : 'The Run Ends in Ash'}</h1>
    <p class="tagline">${esc(G.endReason)}</p>
    <div class="end-stats">
      <div class="end-stat"><div class="num">${G.floor} / ${FLOORS}</div><div class="lbl">FLOOR REACHED</div></div>
      <div class="end-stat"><div class="num">${G.kills}</div><div class="lbl">FOES FELLED</div></div>
      <div class="end-stat"><div class="num">${G.deck.length}</div><div class="lbl">CARDS IN DECK</div></div>
      <div class="end-stat"><div class="num">${G.relics.length}</div><div class="lbl">RELICS</div></div>
      <div class="end-stat"><div class="num">${G.cardsPlayed}</div><div class="lbl">CARDS PLAYED</div></div>
      <div class="end-stat"><div class="num">◉ ${G.gold}</div><div class="lbl">GOLD LEFT</div></div>
    </div>
    <p class="tagline" style="font-size:15px">Final deck: ${G.deck.map((c) => cardDef(c).displayName).join(' · ')}</p>
    <button class="big-btn" data-action="new-run">↻ New run, new seed (Enter)</button>
    <p class="tagline" style="font-size:14px">Seed ${G.seed} — roguelike rules: the deck you built is gone, the lesson stays.</p>
  </section>`;
}

function overlayHtml() {
  if (!G.overlay) return '';
  if (G.overlay === 'help') {
    return `<div class="overlay"><div class="panel"><h2>How to play</h2>
      <div class="help-box" style="max-width:none">
      <p><b>The climb.</b> Fifteen floors of branching rooms. Glowing rooms are reachable;
      every road ends at the Pyre Titan. Elites guard relics, campfires heal or upgrade,
      shops sell cards, and death ends the run for good.</p>
      <p style="margin-top:8px"><b>The fight.</b> Each turn: draw 5 cards, gain <b>3 energy</b>.
      The badge above an enemy is its <b>intent</b> — exactly what it does when you end your turn.
      ⚔ attack (the number is the damage), ⛨ defend, ▲ buff, ☠ curse. Block soaks damage and
      fades at the start of your turn. <b>Burn</b> ticks down each enemy turn, <b>Weak</b> cuts
      attack damage by a quarter, <b>Vulnerable</b> makes hits land half again as hard,
      <b>Strength</b> adds to every hit.</p>
      <p style="margin-top:8px"><b>Keys:</b> <kbd>1</kbd>–<kbd>9</kbd> play a card ·
      <kbd>←</kbd><kbd>→</kbd> choose target / room · <kbd>Enter</kbd> confirm ·
      <kbd>E</kbd> end turn · <kbd>D</kbd> deck · <kbd>H</kbd> help · <kbd>M</kbd> mute ·
      <kbd>Esc</kbd> close. Mouse does everything too.</p></div>
      <p style="margin-top:16px;text-align:center"><button class="big-btn" data-action="close-overlay">Back to the climb</button></p>
      </div></div>`;
  }
  if (G.overlay === 'deck' || G.overlay === 'upgrade' || G.overlay === 'remove') {
    const titles = {
      deck: `🂠 Your deck — ${G.deck.length} cards`,
      upgrade: '⚒ Forge: choose a card to upgrade',
      remove: '✂ Choose a card to remove forever',
    };
    const action = G.overlay === 'deck' ? '' : G.overlay === 'upgrade' ? 'upgrade-card' : 'remove-card';
    const cards = G.deck.map((card, i) => {
      const dis = G.overlay === 'upgrade' && card.up;
      return cardHtml(card, {
        small: true, unplayable: dis,
        attrs: action && !dis ? `data-action="${action}" data-index="${i}"` : 'disabled',
      });
    }).join('');
    return `<div class="overlay"><div class="panel"><h2>${titles[G.overlay]}</h2>
      <p>${G.overlay === 'deck' ? 'This is the whole deck — draw pile, hand and discard are just where its cards are resting.' : 'Click a card. This cannot be undone.'}</p>
      <div class="deck-grid">${cards}</div>
      <p style="text-align:center"><button class="ghost-btn" data-action="close-overlay">${G.overlay === 'deck' ? 'Close (Esc)' : 'Never mind'}</button></p>
      </div></div>`;
  }
  return '';
}

function render() {
  const screens = {
    title: titleScreen, map: mapScreen, combat: combatScreen,
    reward: rewardScreen, rest: restScreen, shop: shopScreen,
    event: eventScreen, end: endScreen,
  };
  app.innerHTML = (G.screen === 'title' ? '' : topBar())
    + screens[G.screen]()
    + (G.toast ? `<div class="toast">${esc(G.toast)}</div>` : '')
    + overlayHtml();
  if (params.has('shot')) window.__shotReady = true;
}

/* ---------------- input ---------------- */

function handleAction(action, el) {
  const index = Number(el?.dataset?.index);
  switch (action) {
    case 'new-run': startRun(Math.floor(Math.random() * 1e9) + 1); break;
    case 'room': {
      const room = G.map.byId.get(el.dataset.id);
      if (room && reachableRooms(G.map, G.currentRoomId).some((r) => r.id === room.id)) {
        sfx.click();
        enterRoom(room);
      }
      break;
    }
    case 'card': {
      const c = G.combat;
      const def = cardDef(c.hand[index]);
      if (def.target === 'enemy' && livingEnemies().length > 1 && c.selectedCard !== index) {
        c.selectedCard = index;
        toast(`${def.displayName} — now click a target (or press ${index + 1} again).`);
        render();
      } else playCard(index);
      break;
    }
    case 'target': {
      const c = G.combat;
      if (!c.enemies[index].dead) {
        c.targetIndex = index;
        if (c.selectedCard >= 0) playCard(c.selectedCard);
        else render();
      }
      break;
    }
    case 'end-turn': endTurn(); break;
    case 'reward-card': {
      const card = G.reward.cards[index];
      G.deck.push({ ...card });
      logLine(`<b>${cardDef(card).displayName}</b> joins your deck (${G.deck.length} cards).`);
      sfx.power();
      backToMap();
      break;
    }
    case 'reward-skip': backToMap(); break;
    case 'rest-heal': {
      const got = heal(Math.round(G.maxHp * 0.3));
      sfx.heal();
      logLine(`You rest by the campfire and heal <b>${got} HP</b>.`);
      backToMap();
      break;
    }
    case 'rest-smith': G.overlay = 'upgrade'; render(); break;
    case 'upgrade-card': {
      G.deck[index].up = true;
      G.overlay = null;
      sfx.power();
      logLine(`Forged: <b>${cardDef(G.deck[index]).displayName}</b>.`);
      if (G.screen === 'rest') backToMap(); else render();
      break;
    }
    case 'buy-card': {
      const slot = G.shop.cards[index];
      if (!slot.sold && G.gold >= slot.price) {
        G.gold -= slot.price;
        slot.sold = true;
        G.deck.push({ ...slot.card });
        sfx.coin();
        toast(`${cardDef(slot.card).displayName} added to your deck.`);
      }
      render();
      break;
    }
    case 'buy-relic': {
      const slot = G.shop.relic;
      if (slot && !slot.sold && G.gold >= slot.price) {
        G.gold -= slot.price;
        slot.sold = true;
        G.relics.push(slot.id);
        sfx.power();
        toast(`${RELICS[slot.id].name} is yours.`);
      }
      render();
      break;
    }
    case 'buy-remove':
      if (!G.shop.removed && G.gold >= G.shop.removePrice) { G.overlay = 'remove'; render(); }
      break;
    case 'remove-card': {
      const [gone] = G.deck.splice(index, 1);
      G.overlay = null;
      if (G.shop && !G.shop.removed) { G.gold -= G.shop.removePrice; G.shop.removed = true; }
      logLine(`<b>${cardDef(gone).displayName}</b> is cut from the deck.`);
      sfx.card();
      if (G.screen === 'event') { G.event.outcome = `The flame takes your ${cardDef(gone).displayName} and bows.`; }
      render();
      break;
    }
    case 'buy-heal':
      if (!G.shop.healed && G.gold >= 30) {
        G.gold -= 30;
        G.shop.healed = true;
        heal(15);
        sfx.heal();
      }
      render();
      break;
    case 'leave-shop': backToMap(); break;
    case 'event-choice': {
      const choice = G.event.def.choices[index];
      const outcome = choice.run();
      if (outcome === 'PICK_REMOVE') { G.overlay = 'remove'; render(); }
      else { G.event.outcome = outcome; sfx.coin(); render(); }
      break;
    }
    case 'event-done': backToMap(); break;
    case 'deck': G.overlay = G.overlay === 'deck' ? null : 'deck'; render(); break;
    case 'help': G.overlay = G.overlay === 'help' ? null : 'help'; render(); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'close-overlay':
      G.overlay = null;
      if (G.screen === 'rest') { /* staying at the fire is fine */ }
      render();
      break;
    default: break;
  }
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) handleAction(el.dataset.action, el);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') { G.overlay = null; render(); return; }
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (key === 'h') { G.overlay = G.overlay === 'help' ? null : 'help'; render(); return; }
  if (key === 'd' && G.screen !== 'title') { G.overlay = G.overlay === 'deck' ? null : 'deck'; render(); return; }
  if (G.overlay) return;

  if ((G.screen === 'title' || G.screen === 'end') && key === 'enter') {
    startRun(Math.floor(Math.random() * 1e9) + 1);
    return;
  }
  if (G.screen === 'map') {
    const open = reachableRooms(G.map, G.currentRoomId);
    if (key === 'arrowright' || key === 'arrowdown') { G.focusIndex = (G.focusIndex + 1) % open.length; render(); }
    if (key === 'arrowleft' || key === 'arrowup') { G.focusIndex = (G.focusIndex - 1 + open.length) % open.length; render(); }
    if (key === 'enter') enterRoom(open[G.focusIndex % open.length]);
    return;
  }
  if (G.screen === 'combat') {
    const c = G.combat;
    if (key === 'e') { endTurn(); return; }
    if (key === 'arrowright' || key === 'arrowleft') {
      const alive = c.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
      const at = alive.indexOf(c.targetIndex);
      const step = key === 'arrowright' ? 1 : -1;
      c.targetIndex = alive[(at + step + alive.length) % alive.length];
      render();
      return;
    }
    const n = Number(key);
    if (n >= 1 && n <= 9 && c.hand[n - 1]) {
      const def = cardDef(c.hand[n - 1]);
      if (def.target === 'enemy' && livingEnemies().length > 1 && c.selectedCard !== n - 1) {
        c.selectedCard = n - 1;
        toast(`${def.displayName} aimed at ${c.enemies[c.targetIndex].name} — ←/→ to retarget, ${n} again to play.`);
        render();
      } else playCard(n - 1);
    }
    return;
  }
  if (G.screen === 'reward') {
    const n = Number(key);
    if (n >= 1 && n <= 3) handleAction('reward-card', { dataset: { index: String(n - 1) } });
    if (key === 's') backToMap();
  }
});

/* ---------------- screenshot poses ----------------
   Deterministic staged states for the entry's screenshots, reached with
   ?shot=combat|map|reward|end&seed=7. Real game states, arranged. */

function stageShot(shot, seed) {
  G = freshRun(seed);
  G.hp = 54; G.gold = 137; G.floor = 6;
  G.deck = [
    'ember_strike', 'ember_strike', 'ash_guard', 'ash_guard', 'kindle',
    'cinder_slash', 'twin_sparks', 'smoulder', 'hook_chain', 'brace',
    'wildfire', 'furnace_heart', 'sweeping_arc', 'second_wind',
  ].map((id, i) => ({ id, up: i === 0 || i === 5 }));
  G.relics = ['brass_lantern', 'whetstone'];
  G.kills = 9; G.cardsPlayed = 41; G.roomsCleared = 6;

  if (shot === 'map') {
    // Walk a plausible road up to floor 6 so visited rooms show.
    let room = G.map.rows[0][1];
    for (let f = 0; f < 6 && room; f++) {
      room.visited = true;
      G.currentRoomId = room.id;
      G.floor = room.floor;
      const next = reachableRooms(G.map, room.id);
      room = next[Math.min(1, next.length - 1)];
    }
    G.screen = 'map';
  } else if (shot === 'reward') {
    G.floor = 8; G.hp = 47; G.gold = 186;
    G.relics = ['brass_lantern', 'whetstone', 'coal_heart'];
    G.reward = {
      gold: 46, relic: 'coal_heart', roomType: 'elite',
      cards: [{ id: 'starfall', up: false }, { id: 'ember_dance', up: false }, { id: 'phoenix_pact', up: false }],
    };
    G.screen = 'reward';
  } else if (shot === 'end') {
    G.floor = FLOORS; G.hp = 23; G.gold = 88; G.kills = 24;
    G.cardsPlayed = 132; G.roomsCleared = 15;
    G.relics = ['brass_lantern', 'whetstone', 'coal_heart', 'ember_vial'];
    G.deck.push({ id: 'starfall', up: true }, { id: 'final_ember', up: false });
    endRun(true, 'The Pyre Titan folds into the ash, and the spire exhales. Dawn, for the first time in years, reaches the summit.');
    return;
  } else {
    // combat (the cover): mid-fight, intents up, a full readable hand.
    startCombat('combat', ['ember_witch', 'coal_serpent']);
    const c = G.combat;
    c.turn = 3;
    c.hand = [
      { id: 'ember_strike', up: true },
      { id: 'hook_chain', up: false },
      { id: 'wildfire', up: false },
      { id: 'ash_guard', up: true },
      { id: 'twin_sparks', up: false },
    ];
    c.drawPile = G.deck.slice(0, 9);
    c.discardPile = G.deck.slice(9, 13);
    c.energy = 3; c.block = 8; c.strength = 1;
    c.enemies[0].hp = 31; c.enemies[0].burn = 3; c.enemies[0].vulnerable = 2;
    c.enemies[0].intent = { kind: 'attack', dmg: 11, shownDmg: 11 };
    c.enemies[1].hp = 38; c.enemies[1].block = 6;
    c.enemies[1].intent = { kind: 'multi', dmg: 5, hits: 2, shownDmg: 5 };
    c.targetIndex = 0;
    c.selectedCard = 2;
    G.log = [
      'You play <b>Smoulder</b> on Ember Witch — she is <b>Burning</b>.',
      '<b>Coal Serpent</b> braces behind slag and ash.',
      'Turn 3 — read the intents, spend 3 energy.',
    ];
  }
  render();
}

/* ---------------- boot ---------------- */

const shot = params.get('shot');
const seedParam = params.get('seed');
const bootSeed = seedParam ? seedFromText(seedParam) : Math.floor(Math.random() * 1e9) + 1;
if (shot) stageShot(shot, bootSeed);
else { G = freshRun(bootSeed); render(); }
