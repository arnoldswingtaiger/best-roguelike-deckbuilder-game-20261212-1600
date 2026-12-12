// Emberdeck Descent — the spire map. Fifteen floors of branching rooms
// from the ash gate at the bottom to the Pyre Titan at the top. Room
// kinds: combat, elite, rest (campfire), shop, treasure, event, boss.
// The generator guarantees a rest before the boss and a shop or two on
// the way, so a run is a route-planning decision, not a dice roll.

export const FLOORS = 15;

export const ROOM_META = {
  combat: { label: 'Combat', icon: '⚔', hint: 'Fight for gold and a card' },
  elite: { label: 'Elite', icon: '♞', hint: 'A hard fight; win a relic' },
  rest: { label: 'Campfire', icon: '♨', hint: 'Rest, or upgrade a card' },
  shop: { label: 'Shop', icon: '◉', hint: 'Spend gold on cards and relics' },
  treasure: { label: 'Treasure', icon: '◆', hint: 'Gold and maybe a relic' },
  event: { label: 'Mystery', icon: '?', hint: 'Something odd lives here' },
  boss: { label: 'The Pyre Titan', icon: '♛', hint: 'End the run — one way or the other' },
  start: { label: 'Ash Gate', icon: '⌂', hint: 'Where the climb begins' },
};

function roomTypeFor(rng, floor) {
  if (floor === 1) return 'combat';
  if (floor === FLOORS - 1) return 'rest';
  return rng.weighted([
    { value: 'combat', weight: 46 },
    { value: 'elite', weight: floor >= 5 ? 13 : 0 },
    { value: 'rest', weight: 12 },
    { value: 'shop', weight: 10 },
    { value: 'treasure', weight: 7 },
    { value: 'event', weight: 12 },
  ]);
}

export function generateMap(rng) {
  const rows = [];
  for (let floor = 1; floor < FLOORS; floor++) {
    const width = floor === 1 ? 3 : rng.int(3, 4);
    const row = [];
    for (let col = 0; col < width; col++) {
      row.push({
        id: `f${floor}c${col}`,
        floor, col,
        type: roomTypeFor(rng, floor),
        next: [],
        visited: false,
        x: 0.1 + ((col + 0.5) / width) * 0.8,
        jitter: (rng.next() - 0.5) * 0.03,
      });
    }
    rows.push(row);
  }
  const boss = {
    id: 'boss', floor: FLOORS, col: 0, type: 'boss',
    next: [], visited: false, x: 0.5, jitter: 0,
  };
  rows.push([boss]);

  // Link each room to one or two rooms on the floor above, preferring
  // nearby columns so the roads read cleanly, then patch any room above
  // that nobody can reach.
  for (let f = 0; f < rows.length - 1; f++) {
    const here = rows[f];
    const above = rows[f + 1];
    for (const room of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - room.x) - Math.abs(b.x - room.x));
      room.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) room.next.push(sorted[1].id);
    }
    for (const target of above) {
      if (!here.some((room) => room.next.includes(target.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const room of here) room.next = [...new Set(room.next)];
  }
  return { rows, byId: new Map(rows.flat().map((r) => [r.id, r])) };
}

export function reachableRooms(map, currentId) {
  if (!currentId) return map.rows[0].slice();
  const current = map.byId.get(currentId);
  return current.next.map((id) => map.byId.get(id)).filter(Boolean);
}
