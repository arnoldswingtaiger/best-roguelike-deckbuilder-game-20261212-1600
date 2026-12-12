// Emberdeck Descent — drawing helpers. Cards, enemies and room icons are
// all drawn in code: CSS for the card frames, inline SVG silhouettes for
// the spire's inhabitants. No image files anywhere in the game.

import { cardDef } from './cards.js';
import { intentIcon, intentLabel } from './enemies.js';

const ICON_PATHS = {
  flame: 'M32 4 C38 16 48 22 48 36 a16 16 0 1 1 -32 0 C16 24 26 16 32 4 Z M32 30 c4 5 7 8 7 12 a7 7 0 1 1 -14 0 c0-4 3-7 7-12Z',
  shield: 'M32 4 L54 12 V30 C54 46 44 56 32 62 C20 56 10 46 10 30 V12 Z',
  spark: 'M34 2 L14 36 H28 L24 62 L50 26 H35 Z',
  blade: 'M46 4 L58 16 L28 46 L16 40 L22 28 Z M14 44 L22 52 L12 62 L4 54 Z',
  cloud: 'M18 48 a12 12 0 1 1 4-23 a16 16 0 0 1 24 6 a10 10 0 0 1 -2 17 Z',
  coal: 'M14 44 L24 18 L46 14 L56 36 L44 56 L20 56 Z',
  wind: 'M8 24 H40 a8 8 0 1 0 -8-8 M6 36 H50 a8 8 0 1 1 -8 8 M10 48 H32',
  chain: 'M20 20 a10 10 0 1 1 14 14 L26 42 a10 10 0 1 1 -14-14 Z M38 30 L54 14 M46 12 h10 v10',
  wall: 'M8 18 H56 V52 H8 Z M8 30 H56 M8 42 H56 M24 18 V30 M42 30 V42 M24 42 V52',
  arc: 'M8 52 A30 30 0 0 1 56 52 M18 52 A18 18 0 0 1 46 52',
  heart: 'M32 58 C10 42 8 24 18 14 a10 10 0 0 1 14 4 a10 10 0 0 1 14-4 c10 10 8 28-14 44Z',
  coat: 'M24 6 L10 18 L16 30 L16 58 H48 V30 L54 18 L40 6 a8 8 0 0 1 -16 0Z',
  drop: 'M32 4 C40 18 50 28 50 40 a18 18 0 1 1 -36 0 C14 28 24 18 32 4Z',
  axe: 'M38 4 a24 24 0 0 1 18 20 L38 30 Z M34 18 L16 58 L8 54 L26 14 Z',
  note: 'M24 50 V12 L50 6 V42 M24 50 a8 7 0 1 1 -2-13 a8 7 0 0 1 2 13Z M50 42 a8 7 0 1 1 -2-13 a8 7 0 0 1 2 13Z',
  star: 'M32 4 L40 24 L61 25 L44 38 L50 59 L32 46 L14 59 L20 38 L3 25 L24 24 Z',
  phoenix: 'M32 60 C18 48 12 34 16 18 C22 28 26 30 28 22 C30 12 38 6 48 6 C42 14 42 20 46 26 C52 20 54 14 54 8 C60 24 54 46 32 60Z',
  mountain: 'M4 56 L24 18 L34 34 L42 22 L60 56 Z M24 18 L20 28 H28 Z',
  gear: 'M32 20 a12 12 0 1 0 0 24 a12 12 0 0 0 0-24Z M32 4 v10 M32 50 v10 M4 32 h10 M50 32 h10 M12 12 l7 7 M45 45 l7 7 M52 12 l-7 7 M19 45 l-7 7',
  lantern: 'M24 8 h16 M20 16 h24 l4 34 H16 Z M32 24 c5 6 8 9 8 13 a8 8 0 1 1 -16 0 c0-4 3-7 8-13Z',
  coin: 'M32 8 a24 24 0 1 0 0 48 a24 24 0 0 0 0-48Z M32 20 v24 M24 26 a8 6 0 0 1 16 0 a8 6 0 0 1 -16 8 a8 6 0 0 0 16 0',
};

export function iconSvg(name, cls = 'icon') {
  const path = ICON_PATHS[name] || ICON_PATHS.spark;
  return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><path d="${path}"/></svg>`;
}

// One SVG silhouette per enemy kind, tinted by its hue. Eyes and ember
// cores glow; the shapes are simple on purpose so they read at a glance.
export function enemyArt(enemy) {
  const h = enemy.hue;
  const body = `hsl(${h} 45% 26%)`;
  const dark = `hsl(${h} 50% 15%)`;
  const glow = `hsl(${h} 95% 62%)`;
  const shapes = {
    imp: `<path d="M50 18 L38 4 L44 22 M70 18 L82 4 L76 22" stroke="${dark}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <ellipse cx="60" cy="52" rx="30" ry="34" fill="${body}"/>
      <path d="M34 60 L14 82 M86 60 L106 82" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="48" cy="44" r="5" fill="${glow}"/><circle cx="72" cy="44" r="5" fill="${glow}"/>
      <path d="M46 66 Q60 76 74 66 L68 74 L60 68 L52 74Z" fill="#fff3d6"/>`,
    hound: `<ellipse cx="58" cy="62" rx="38" ry="24" fill="${body}"/>
      <circle cx="96" cy="46" r="18" fill="${body}"/>
      <path d="M84 32 L78 12 L94 26 M104 30 L112 12 L114 30" fill="${dark}"/>
      <circle cx="100" cy="44" r="4" fill="${glow}"/>
      <path d="M108 54 L120 58 L108 64Z" fill="#fff3d6"/>
      <path d="M30 78 L26 100 M52 82 L50 102 M78 82 L82 102" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>
      <path d="M22 52 Q4 40 8 22" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M40 46 Q58 34 76 46" stroke="${glow}" stroke-width="4" fill="none" opacity=".7"/>`,
    acolyte: `<path d="M60 6 L88 104 H32Z" fill="${body}"/>
      <circle cx="60" cy="38" r="17" fill="${dark}"/>
      <circle cx="53" cy="38" r="3.5" fill="${glow}"/><circle cx="67" cy="38" r="3.5" fill="${glow}"/>
      <path d="M38 104 L60 58 L82 104" stroke="${glow}" stroke-width="3" fill="none" opacity=".65"/>
      <path d="M88 104 L96 40" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="97" cy="32" r="9" fill="${glow}"/>`,
    golem: `<rect x="28" y="34" width="64" height="58" rx="14" fill="${body}"/>
      <rect x="42" y="10" width="36" height="30" rx="9" fill="${dark}"/>
      <circle cx="52" cy="25" r="4" fill="${glow}"/><circle cx="68" cy="25" r="4" fill="${glow}"/>
      <path d="M28 44 L8 78 M92 44 L112 78" stroke="${dark}" stroke-width="15" stroke-linecap="round"/>
      <path d="M44 92 L42 108 M76 92 L78 108" stroke="${dark}" stroke-width="14" stroke-linecap="round"/>
      <path d="M40 58 L56 70 L48 84 M78 52 L68 66" stroke="${glow}" stroke-width="3.5" fill="none" opacity=".8"/>`,
    witch: `<path d="M60 30 L92 104 H28Z" fill="${body}"/>
      <circle cx="60" cy="36" r="15" fill="#e8c39a"/>
      <path d="M28 30 Q60 16 92 30 L66 12 Q60 2 70 0 L58 22Z" fill="${dark}"/>
      <circle cx="54" cy="36" r="3" fill="${dark}"/><circle cx="66" cy="36" r="3" fill="${dark}"/>
      <path d="M92 104 L98 48" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="99" cy="40" r="8" fill="${glow}"/>`,
    serpent: `<path d="M20 100 Q20 58 52 58 Q88 58 84 30" stroke="${body}" stroke-width="24" fill="none" stroke-linecap="round"/>
      <circle cx="86" cy="26" r="17" fill="${body}"/>
      <circle cx="91" cy="22" r="4" fill="${glow}"/>
      <path d="M100 30 L116 26 M100 34 L114 38" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/>
      <path d="M28 84 Q44 74 58 84 M36 62 Q52 52 68 60" stroke="${glow}" stroke-width="3.5" fill="none" opacity=".6"/>`,
    knight: `<path d="M36 104 V44 Q36 20 60 16 Q84 20 84 44 V104Z" fill="${body}"/>
      <rect x="44" y="34" width="32" height="7" rx="3" fill="${glow}"/>
      <path d="M60 16 Q60 2 76 0 Q68 10 70 18" fill="#e5484d"/>
      <path d="M36 58 L14 84 M84 58 L104 30" stroke="${dark}" stroke-width="11" stroke-linecap="round"/>
      <path d="M104 30 L116 6" stroke="#cfd8e3" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="72" r="10" fill="${glow}" opacity=".85"/>`,
    wraith: `<path d="M60 8 Q90 8 90 48 V100 L76 86 L64 102 L52 86 L40 100 L30 84 V48 Q30 8 60 8Z" fill="${body}" opacity=".92"/>
      <ellipse cx="47" cy="42" rx="6" ry="10" fill="${glow}"/><ellipse cx="73" cy="42" rx="6" ry="10" fill="${glow}"/>
      <ellipse cx="60" cy="66" rx="8" ry="13" fill="${dark}"/>
      <path d="M90 60 Q108 52 110 36" stroke="${body}" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="111" cy="30" r="9" fill="#e9c46a"/><path d="M104 38 h14" stroke="#b98a2f" stroke-width="4"/>`,
    titan: `<path d="M60 2 L78 26 L104 18 L94 48 L108 104 H12 L26 48 L16 18 L42 26Z" fill="${body}"/>
      <circle cx="46" cy="44" r="6" fill="${glow}"/><circle cx="74" cy="44" r="6" fill="${glow}"/>
      <path d="M40 68 Q60 58 80 68 L72 80 L60 72 L48 80Z" fill="#fff3d6"/>
      <path d="M24 76 L6 104 M96 76 L114 104" stroke="${dark}" stroke-width="15" stroke-linecap="round"/>
      <path d="M38 92 L52 104 M82 92 L68 104" stroke="${glow}" stroke-width="4" opacity=".8"/>`,
  };
  return `<svg class="enemy-art" viewBox="0 0 120 112" aria-hidden="true">${shapes[enemy.kind] || shapes.imp}</svg>`;
}

export function heroArt() {
  return `<svg class="enemy-art hero-art" viewBox="0 0 120 112" aria-hidden="true">
    <path d="M60 14 L88 104 H32Z" fill="#5b3a8e"/>
    <circle cx="60" cy="36" r="16" fill="#e8c39a"/>
    <path d="M42 30 Q60 12 78 30 L74 18 Q60 8 46 18Z" fill="#2e1f4d"/>
    <circle cx="54" cy="36" r="3" fill="#241a12"/><circle cx="66" cy="36" r="3" fill="#241a12"/>
    <path d="M34 62 L16 84" stroke="#2e1f4d" stroke-width="10" stroke-linecap="round"/>
    <path d="M86 58 L102 34" stroke="#2e1f4d" stroke-width="10" stroke-linecap="round"/>
    <path d="M102 34 L112 10" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>
    <circle cx="60" cy="66" r="9" fill="#ff8c42"/>
    <path d="M60 58 c4 5 6 7 6 10 a6 6 0 1 1 -12 0 c0-3 2-5 6-10Z" fill="#ffe8b3"/>
  </svg>`;
}

export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const classes = ['card', `kind-${def.kind}`, `rarity-${def.rarity}`];
  if (opts.unplayable) classes.push('unplayable');
  if (opts.selected) classes.push('selected');
  if (opts.small) classes.push('small');
  const key = opts.keyLabel ? `<span class="card-key">${opts.keyLabel}</span>` : '';
  const price = opts.price != null ? `<span class="card-price">◉ ${opts.price}</span>` : '';
  return `<button type="button" class="${classes.join(' ')}" ${opts.attrs || ''} title="${def.displayName} — ${def.rules}">
    <span class="card-cost" title="Energy cost">${def.cost}</span>${key}
    <span class="card-name">${def.displayName}</span>
    <span class="card-art">${iconSvg(def.icon)}</span>
    <span class="card-kind">${def.kind.toUpperCase()} · ${def.rarity.toUpperCase()}</span>
    <span class="card-text">${def.rules}</span>${price}
  </button>`;
}

export function intentHtml(enemy) {
  const intent = enemy.intent;
  const cls = intent ? `intent intent-${intent.kind}` : 'intent';
  return `<div class="${cls}" title="What ${enemy.name} will do next turn">
    <span class="intent-icon">${intentIcon(intent)}</span>
    <span class="intent-label">${intentLabel(intent)}</span>
  </div>`;
}

export function statusPips(enemy) {
  const pips = [];
  if (enemy.block > 0) pips.push(`<span class="pip pip-block">⛨ ${enemy.block}</span>`);
  if (enemy.strength) pips.push(`<span class="pip pip-str">▲ ${enemy.strength} STR</span>`);
  if (enemy.weak > 0) pips.push(`<span class="pip pip-weak">${enemy.weak} WEAK</span>`);
  if (enemy.vulnerable > 0) pips.push(`<span class="pip pip-vuln">${enemy.vulnerable} VULN</span>`);
  if (enemy.burn > 0) pips.push(`<span class="pip pip-burn">♨ ${enemy.burn} BURN</span>`);
  return pips.length ? `<div class="pips">${pips.join('')}</div>` : '';
}

export function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${Math.max(0, hp)} / ${maxHp} HP</span></div>`;
}

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}
