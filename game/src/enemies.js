// Emberdeck Descent — the Ashen Spire's inhabitants. Each enemy has a
// body (hit points, a silhouette kind the renderer draws in SVG), and a
// move pattern: a repeating list of intents the player can read a turn
// ahead. Intent kinds: attack, multi, defend, buff, debuff, summon-free
// heavy blows. Numbers scale a little with the floor they are met on.

export const ENEMIES = {
  soot_imp: { name: 'Soot Imp', hp: [24, 30], kind: 'imp', hue: 18,
    blurb: 'A giggling spark with teeth.',
    moves: [{ kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 5 }, { kind: 'buff', str: 2 }] },
  cinder_hound: { name: 'Cinder Hound', hp: [30, 38], kind: 'hound', hue: 8,
    blurb: 'It fetches bones. Yours, ideally.',
    moves: [{ kind: 'multi', dmg: 3, hits: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'multi', dmg: 3, hits: 2 }] },
  ash_acolyte: { name: 'Ash Acolyte', hp: [34, 42], kind: 'acolyte', hue: 265,
    blurb: 'Chants the old fire back awake.',
    moves: [{ kind: 'debuff', weak: 1 }, { kind: 'attack', dmg: 8 }, { kind: 'defend', block: 10 }, { kind: 'attack', dmg: 10 }] },
  slag_golem: { name: 'Slag Golem', hp: [52, 64], kind: 'golem', hue: 32,
    blurb: 'Slow, patient, mostly cliff.',
    moves: [{ kind: 'defend', block: 12 }, { kind: 'attack', dmg: 13 }, { kind: 'attack', dmg: 10 }, { kind: 'buff', str: 3 }] },
  ember_witch: { name: 'Ember Witch', hp: [40, 48], kind: 'witch', hue: 330,
    blurb: 'She collects warm hearts.',
    moves: [{ kind: 'debuff', vulnerable: 2 }, { kind: 'attack', dmg: 11 }, { kind: 'multi', dmg: 4, hits: 3 }, { kind: 'defend', block: 9 }] },
  coal_serpent: { name: 'Coal Serpent', hp: [44, 54], kind: 'serpent', hue: 140,
    blurb: 'Scales like cooling lava.',
    moves: [{ kind: 'attack', dmg: 10 }, { kind: 'debuff', weak: 2 }, { kind: 'multi', dmg: 5, hits: 2 }] },
  furnace_knight: { name: 'Furnace Knight', hp: [68, 80], kind: 'knight', hue: 210, elite: true,
    blurb: 'Its visor glows from inside.',
    moves: [{ kind: 'attack', dmg: 14 }, { kind: 'defend', block: 16 }, { kind: 'multi', dmg: 6, hits: 2 }, { kind: 'buff', str: 2 }] },
  bell_wraith: { name: 'Bell Wraith', hp: [58, 70], kind: 'wraith', hue: 190, elite: true,
    blurb: 'You hear it a floor before you see it.',
    moves: [{ kind: 'debuff', vulnerable: 2, weak: 1 }, { kind: 'attack', dmg: 15 }, { kind: 'attack', dmg: 11 }, { kind: 'defend', block: 14 }] },
  pyre_titan: { name: 'The Pyre Titan', hp: [150, 150], kind: 'titan', hue: 14, boss: true,
    blurb: 'The spire was built around it. Or by it.',
    moves: [
      { kind: 'attack', dmg: 16 },
      { kind: 'multi', dmg: 5, hits: 3 },
      { kind: 'buff', str: 3 },
      { kind: 'attack', dmg: 22 },
      { kind: 'defend', block: 20 },
      { kind: 'debuff', weak: 2, vulnerable: 1 },
    ] },
};

const EARLY = [['soot_imp'], ['soot_imp', 'soot_imp'], ['cinder_hound'], ['soot_imp', 'cinder_hound']];
const MID = [['ash_acolyte', 'soot_imp'], ['coal_serpent'], ['ember_witch'], ['slag_golem'], ['cinder_hound', 'cinder_hound'], ['ash_acolyte', 'cinder_hound']];
const LATE = [['ember_witch', 'coal_serpent'], ['slag_golem', 'soot_imp'], ['ember_witch', 'ash_acolyte'], ['coal_serpent', 'coal_serpent'], ['slag_golem', 'ember_witch']];
const ELITES = [['furnace_knight'], ['bell_wraith'], ['furnace_knight', 'soot_imp']];

export function encounterFor(rng, roomType, floor) {
  if (roomType === 'boss') return ['pyre_titan'];
  if (roomType === 'elite') return rng.pick(ELITES).slice();
  const table = floor <= 4 ? EARLY : floor <= 9 ? MID : LATE;
  return rng.pick(table).slice();
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const hp = rng.int(def.hp[0], def.hp[1]) + (def.boss ? 0 : Math.floor(floor / 3) * 2);
  return {
    id, name: def.name, kind: def.kind, hue: def.hue, blurb: def.blurb,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0, weak: 0, vulnerable: 0, burn: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null,
    flash: 0, dead: false,
  };
}

export function intentFor(enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  const out = { ...move };
  if (out.dmg) {
    let dmg = out.dmg + enemy.strength;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    out.shownDmg = Math.max(0, dmg);
  }
  return out;
}

export function intentLabel(intent) {
  if (!intent) return '…';
  switch (intent.kind) {
    case 'attack': return `ATTACK ${intent.shownDmg}`;
    case 'multi': return `ATTACK ${intent.shownDmg}×${intent.hits}`;
    case 'defend': return `DEFEND +${intent.block}`;
    case 'buff': return `BUFF +${intent.str} STR`;
    case 'debuff': {
      const bits = [];
      if (intent.weak) bits.push(`${intent.weak} WEAK`);
      if (intent.vulnerable) bits.push(`${intent.vulnerable} VULN`);
      return `CURSE ${bits.join(' · ')}`;
    }
    default: return intent.kind.toUpperCase();
  }
}

export function intentIcon(intent) {
  if (!intent) return '?';
  return { attack: '⚔', multi: '⚔⚔', defend: '⛨', buff: '▲', debuff: '☠' }[intent.kind] || '?';
}
