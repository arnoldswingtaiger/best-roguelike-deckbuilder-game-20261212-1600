// Emberdeck Descent — the card pool. Every card is an original design:
// a cost, a kind (attack / skill / power), a rarity, a short rules line,
// and an effect written as data the combat engine interprets. A card in a
// deck is { id, up } where up marks the upgraded ("+") version.

export const CARDS = {
  // --- starter deck ---
  ember_strike: { name: 'Ember Strike', cost: 1, kind: 'attack', rarity: 'starter', target: 'enemy', icon: 'flame',
    text: 'Deal 6 damage.', upText: 'Deal 9 damage.', fx: { damage: 6 }, upFx: { damage: 9 } },
  ash_guard: { name: 'Ash Guard', cost: 1, kind: 'skill', rarity: 'starter', target: 'self', icon: 'shield',
    text: 'Gain 5 Block.', upText: 'Gain 8 Block.', fx: { block: 5 }, upFx: { block: 8 } },
  kindle: { name: 'Kindle', cost: 0, kind: 'skill', rarity: 'starter', target: 'self', icon: 'spark',
    text: 'Draw 1 card.', upText: 'Draw 2 cards.', fx: { draw: 1 }, upFx: { draw: 2 } },

  // --- common ---
  cinder_slash: { name: 'Cinder Slash', cost: 1, kind: 'attack', rarity: 'common', target: 'enemy', icon: 'blade',
    text: 'Deal 8 damage.', upText: 'Deal 11 damage.', fx: { damage: 8 }, upFx: { damage: 11 } },
  twin_sparks: { name: 'Twin Sparks', cost: 1, kind: 'attack', rarity: 'common', target: 'enemy', icon: 'spark',
    text: 'Deal 4 damage twice.', upText: 'Deal 5 damage twice.', fx: { damage: 4, hits: 2 }, upFx: { damage: 5, hits: 2 } },
  soot_screen: { name: 'Soot Screen', cost: 1, kind: 'skill', rarity: 'common', target: 'self', icon: 'cloud',
    text: 'Gain 7 Block. Apply 1 Weak to ALL enemies.', upText: 'Gain 10 Block. Apply 1 Weak to ALL enemies.',
    fx: { block: 7, weakAll: 1 }, upFx: { block: 10, weakAll: 1 } },
  coal_toss: { name: 'Coal Toss', cost: 0, kind: 'attack', rarity: 'common', target: 'enemy', icon: 'coal',
    text: 'Deal 3 damage. Draw 1 card.', upText: 'Deal 5 damage. Draw 1 card.',
    fx: { damage: 3, draw: 1 }, upFx: { damage: 5, draw: 1 } },
  brace: { name: 'Brace', cost: 1, kind: 'skill', rarity: 'common', target: 'self', icon: 'shield',
    text: 'Gain 9 Block.', upText: 'Gain 13 Block.', fx: { block: 9 }, upFx: { block: 13 } },
  smoulder: { name: 'Smoulder', cost: 1, kind: 'attack', rarity: 'common', target: 'enemy', icon: 'flame',
    text: 'Deal 5 damage. Apply 3 Burn.', upText: 'Deal 7 damage. Apply 4 Burn.',
    fx: { damage: 5, burn: 3 }, upFx: { damage: 7, burn: 4 } },
  fan_the_flames: { name: 'Fan the Flames', cost: 1, kind: 'skill', rarity: 'common', target: 'self', icon: 'wind',
    text: 'Gain 1 Energy. Draw 1 card. Exhaust.', upText: 'Gain 2 Energy. Draw 1 card. Exhaust.',
    fx: { energy: 1, draw: 1, exhaust: true }, upFx: { energy: 2, draw: 1, exhaust: true } },
  hook_chain: { name: 'Hook & Chain', cost: 1, kind: 'attack', rarity: 'common', target: 'enemy', icon: 'chain',
    text: 'Deal 6 damage. Apply 2 Vulnerable.', upText: 'Deal 8 damage. Apply 3 Vulnerable.',
    fx: { damage: 6, vulnerable: 2 }, upFx: { damage: 8, vulnerable: 3 } },
  second_wind: { name: 'Second Wind', cost: 1, kind: 'skill', rarity: 'common', target: 'self', icon: 'wind',
    text: 'Draw 2 cards.', upText: 'Draw 3 cards.', fx: { draw: 2 }, upFx: { draw: 3 } },
  slag_wall: { name: 'Slag Wall', cost: 2, kind: 'skill', rarity: 'common', target: 'self', icon: 'wall',
    text: 'Gain 14 Block.', upText: 'Gain 19 Block.', fx: { block: 14 }, upFx: { block: 19 } },
  sweeping_arc: { name: 'Sweeping Arc', cost: 1, kind: 'attack', rarity: 'common', target: 'all', icon: 'arc',
    text: 'Deal 5 damage to ALL enemies.', upText: 'Deal 7 damage to ALL enemies.',
    fx: { damageAll: 5 }, upFx: { damageAll: 7 } },

  // --- uncommon ---
  furnace_heart: { name: 'Furnace Heart', cost: 1, kind: 'power', rarity: 'uncommon', target: 'self', icon: 'heart',
    text: 'Gain 2 Strength.', upText: 'Gain 3 Strength.', fx: { strength: 2 }, upFx: { strength: 3 } },
  ironbark_coat: { name: 'Ironbark Coat', cost: 1, kind: 'power', rarity: 'uncommon', target: 'self', icon: 'coat',
    text: 'At the start of your turn, gain 3 Block.', upText: 'At the start of your turn, gain 5 Block.',
    fx: { plating: 3 }, upFx: { plating: 5 } },
  wildfire: { name: 'Wildfire', cost: 2, kind: 'attack', rarity: 'uncommon', target: 'all', icon: 'flame',
    text: 'Deal 9 damage to ALL enemies. Apply 2 Burn to ALL.', upText: 'Deal 12 damage to ALL enemies. Apply 3 Burn to ALL.',
    fx: { damageAll: 9, burnAll: 2 }, upFx: { damageAll: 12, burnAll: 3 } },
  quench: { name: 'Quench', cost: 1, kind: 'skill', rarity: 'uncommon', target: 'self', icon: 'drop',
    text: 'Gain 8 Block. Heal 3 HP. Exhaust.', upText: 'Gain 11 Block. Heal 5 HP. Exhaust.',
    fx: { block: 8, heal: 3, exhaust: true }, upFx: { block: 11, heal: 5, exhaust: true } },
  executioner: { name: 'Executioner', cost: 2, kind: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'axe',
    text: 'Deal 14 damage. Double against Vulnerable enemies.', upText: 'Deal 18 damage. Double against Vulnerable enemies.',
    fx: { damage: 14, execute: true }, upFx: { damage: 18, execute: true } },
  ember_dance: { name: 'Ember Dance', cost: 1, kind: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'spark',
    text: 'Deal 3 damage 3 times.', upText: 'Deal 4 damage 3 times.',
    fx: { damage: 3, hits: 3 }, upFx: { damage: 4, hits: 3 } },
  battle_rhythm: { name: 'Battle Rhythm', cost: 0, kind: 'skill', rarity: 'uncommon', target: 'self', icon: 'note',
    text: 'Draw 1 card. Gain 1 Energy. Exhaust.', upText: 'Draw 2 cards. Gain 1 Energy. Exhaust.',
    fx: { draw: 1, energy: 1, exhaust: true }, upFx: { draw: 2, energy: 1, exhaust: true } },
  glass_dagger: { name: 'Glass Dagger', cost: 0, kind: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'blade',
    text: 'Deal 7 damage. Exhaust.', upText: 'Deal 10 damage. Exhaust.',
    fx: { damage: 7, exhaust: true }, upFx: { damage: 10, exhaust: true } },
  smoke_step: { name: 'Smoke Step', cost: 1, kind: 'skill', rarity: 'uncommon', target: 'self', icon: 'cloud',
    text: 'Gain 6 Block. Draw 2 cards.', upText: 'Gain 9 Block. Draw 2 cards.',
    fx: { block: 6, draw: 2 }, upFx: { block: 9, draw: 2 } },
  crippling_ash: { name: 'Crippling Ash', cost: 1, kind: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'cloud',
    text: 'Apply 3 Weak and 3 Vulnerable.', upText: 'Apply 4 Weak and 4 Vulnerable.',
    fx: { weak: 3, vulnerable: 3 }, upFx: { weak: 4, vulnerable: 4 } },

  // --- rare ---
  starfall: { name: 'Starfall', cost: 3, kind: 'attack', rarity: 'rare', target: 'all', icon: 'star',
    text: 'Deal 16 damage to ALL enemies.', upText: 'Deal 22 damage to ALL enemies.',
    fx: { damageAll: 16 }, upFx: { damageAll: 22 } },
  phoenix_pact: { name: 'Phoenix Pact', cost: 2, kind: 'power', rarity: 'rare', target: 'self', icon: 'phoenix',
    text: 'Gain 3 Strength and 2 Plating.', upText: 'Gain 4 Strength and 3 Plating.',
    fx: { strength: 3, plating: 2 }, upFx: { strength: 4, plating: 3 } },
  heart_of_the_mountain: { name: 'Heart of the Mountain', cost: 2, kind: 'skill', rarity: 'rare', target: 'self', icon: 'mountain',
    text: 'Gain 20 Block. Draw 1 card.', upText: 'Gain 28 Block. Draw 1 card.',
    fx: { block: 20, draw: 1 }, upFx: { block: 28, draw: 1 } },
  overclock: { name: 'Overclock', cost: 0, kind: 'skill', rarity: 'rare', target: 'self', icon: 'gear',
    text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', upText: 'Gain 3 Energy. Draw 2 cards. Exhaust.',
    fx: { energy: 2, draw: 2, exhaust: true }, upFx: { energy: 3, draw: 2, exhaust: true } },
  final_ember: { name: 'Final Ember', cost: 2, kind: 'attack', rarity: 'rare', target: 'enemy', icon: 'flame',
    text: 'Deal 12 damage. Apply 6 Burn.', upText: 'Deal 16 damage. Apply 8 Burn.',
    fx: { damage: 12, burn: 6 }, upFx: { damage: 16, burn: 8 } },
};

export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'kindle', 'cinder_slash',
];

export const RELICS = {
  brass_lantern: { name: 'Brass Lantern', icon: 'lantern', text: 'Draw 1 extra card on turn 1 of each fight.' },
  coal_heart: { name: 'Coal Heart', icon: 'heart', text: 'Heal 6 HP after every fight.' },
  whetstone: { name: 'Whetstone', icon: 'blade', text: 'Start each fight with 1 Strength.' },
  tin_shield: { name: 'Tin Shield', icon: 'shield', text: 'Start each fight with 6 Block.' },
  lucky_coin: { name: 'Lucky Coin', icon: 'coin', text: 'Gain 25% more gold from fights.' },
  ember_vial: { name: 'Ember Vial', icon: 'flame', text: 'Enemies start each fight with 3 Burn.' },
  pocket_furnace: { name: 'Pocket Furnace', icon: 'gear', text: 'Gain 1 extra Energy on turn 1 of each fight.' },
  ash_cloak: { name: 'Ash Cloak', icon: 'coat', text: 'Take 1 less damage from every hit.' },
};

export function cardDef(card) {
  const base = CARDS[card.id];
  return {
    ...base,
    id: card.id,
    up: !!card.up,
    displayName: base.name + (card.up ? '+' : ''),
    rules: card.up ? base.upText : base.text,
    effect: card.up ? base.upFx : base.fx,
  };
}

export function rollRewardCards(rng, count, luckBonus = 0) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const out = [];
  while (out.length < count) {
    const rarity = rng.weighted([
      { value: 'common', weight: 62 },
      { value: 'uncommon', weight: 30 + luckBonus },
      { value: 'rare', weight: 8 + luckBonus },
    ]);
    const choices = pool.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (choices.length) out.push(rng.pick(choices));
  }
  return out.map((id) => ({ id, up: false }));
}

export function shopPrice(rng, card) {
  const base = { common: 48, uncommon: 78, rare: 145 }[CARDS[card.id].rarity] || 50;
  return Math.round(base * (0.9 + rng.next() * 0.25));
}
