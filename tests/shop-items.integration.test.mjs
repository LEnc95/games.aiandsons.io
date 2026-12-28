import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAMES } from '../src/meta/games.js';

const ROOT = process.cwd();
const SHOP_PATH = path.join(ROOT, 'shop.html');
const COSMETICS_PATH = path.join(ROOT, 'src/prog/cosmetics.js');
const ACHIEVEMENTS_PATH = path.join(ROOT, 'src/prog/achievements.js');

const GAME_FILE_BY_PREFIX = {
  tictactoe: 'tictactoe/index.html',
  rps: 'rps/index.html',
  memory: 'memory/index.html',
  breakout: 'breakout/index.html',
  connect4: 'connect4/index.html',
  minesweeper: 'minesweeper/index.html',
  flappy: 'flappy/index.html',
  dino: 'dino/index.html',
  spaceinvaders: 'spaceinvaders/index.html',
  frogger: 'frogger/index.html',
  ski: 'ski/index.html',
  '2048': '2048/index.html',
  tetris: 'tetris/index.html',
  aquariumlogic: 'aquariumlogic/index.html',
  auroraaccord: 'auroraaccord/index.html',
  lanternloom: 'lanternloom/index.html',
  turbotilt: 'turbotilt/index.html',
  harborharmony: 'harborharmony/index.html',
  pollenpatrol: 'pollenpatrol/index.html',
  firebreakcommand: 'firebreakcommand/index.html',
  dapplegrove: 'dapplegrove/index.html',
  geargrove: 'geargrove/index.html',
  glassgarden: 'glassgarden/index.html',
  meteorminer: 'meteorminer/index.html',
  prismpulse: 'prismpulse/index.html',
  acornascent: 'acornascent/index.html',
  asteroids: 'asteroids/index.html',
  bomberman: 'bomberman/index.html',
  colorcatch: 'colorcatch/index.html',
  neststack: 'neststack/index.html',
  baseballradio: 'baseballradio/index.html',
  bottlecapcurl: 'bottlecapcurl/index.html',
  ribbonreversal: 'ribbonreversal/index.html',
  sticktilt: 'sticktilt/index.html',
  lanternwake: 'lanternwake/index.html',
  kitecircuit: 'kitecircuit/index.html',
  magnetmeadow: 'magnetmeadow/index.html',
  pollenpassage: 'pollenpassage/index.html',
  quiltquest: 'quiltquest/index.html',
  kiteparade: 'kiteparade/index.html',
  nectarmeasure: 'nectarmeasure/index.html',
  rippleshepherd: 'rippleshepherd/index.html',
  echoferry: 'echoferry/index.html',
  paperbridge: 'paperbridge/index.html',
  flockfold: 'flockfold/index.html',
  rainkeeper: 'rainkeeper/index.html',
  numberfoundry: 'numberfoundry/index.html',
  acornalibis: 'acornalibis/index.html',
  signalgarden: 'signalgarden/index.html',
  reedrelay: 'reedrelay/index.html',
  festivalflags: 'festivalflags/index.html',
  mushroommorse: 'mushroommorse/index.html',
  postpath: 'postpath/index.html',
  shadowbloom: 'shadowbloom/index.html',
  sumshade: 'sumshade/index.html',
};

function extractItems(shopHtml) {
  const itemsBlockMatch = shopHtml.match(/const items = \[(.*?)\n\s*\];/s);
  assert.ok(itemsBlockMatch, 'Could not find `const items = [...]` block in shop.html');

  const block = itemsBlockMatch[1];
  const objectMatches = block.matchAll(/\{\s*id:\s*"(?<id>[^"]+)"(?<rest>[\s\S]*?)\},/g);

  const items = [];
  for (const match of objectMatches) {
    const rest = match.groups.rest;
    const type = rest.match(/type:\s*"(?<type>[^"]+)"/)?.groups?.type;
    const category = rest.match(/category:\s*"(?<category>[^"]+)"/)?.groups?.category;
    const value = rest.match(/value:\s*"(?<value>[^"]+)"/)?.groups?.value;

    items.push({
      id: match.groups.id,
      type,
      category,
      value,
    });
  }

  return items;
}

function gatherTextFiles(dir) {
  const out = [];
  const stack = [dir];

  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
        continue;
      }

      if (/\.(html|js|json|md)$/i.test(entry.name)) {
        out.push(full);
      }
    }
  }

  return out;
}

const shopHtml = fs.readFileSync(SHOP_PATH, 'utf8');
const cosmeticsSource = fs.readFileSync(COSMETICS_PATH, 'utf8');
const achievementsSource = fs.readFileSync(ACHIEVEMENTS_PATH, 'utf8');
const allProjectTexts = new Map(
  gatherTextFiles(ROOT)
    .filter((file) => !file.endsWith('shop.html'))
    .map((file) => [file, fs.readFileSync(file, 'utf8')]),
);
const items = extractItems(shopHtml);


test('shop item IDs are unique', () => {
  const ids = items.map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length, 'Duplicate shop item id(s) found.');
});

test('2026-W41 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['kitecircuit-aerial-aurora', 48],
    ['magnetmeadow-polar-orchard', 57],
    ['pollenpassage-marigold-drift', 71],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W42 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['aquariumlogic-tidepool-twilight', 46],
    ['quiltquest-cobalt-keepsake', 61],
    ['kiteparade-saffron-skylark', 78],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W43 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['nectarmeasure-iris-honeycomb', 43],
    ['rippleshepherd-glasswater-gleam', 59],
    ['lanternloom-starfall-gilding', 77],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W45 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['geargrove-cobalt-canopy', 49],
    ['echoferry-saffron-sounding', 64],
    ['paperbridge-rosefold-radiance', 82],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W46 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['flockfold-twilight-tern', 45],
    ['rainkeeper-citrine-cloudburst', 62],
    ['signalgarden-verdant-voltage', 79],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W47 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['reedrelay-moonlit-mangrove', 47],
    ['echoferry-harbor-hush', 63],
    ['baseballradio-velvet-broadcast', 81],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W49 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['festivalflags-crimson-bunting', 46],
    ['mushroommorse-opal-mycelium', 63],
    ['baseballradio-cedar-airwave', 80],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W50 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['rainkeeper-midnight-monsoon', 48],
    ['numberfoundry-verdigris-workshop', 64],
    ['acornalibis-lunar-ledger', 81],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W52 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['postpath-harbor-aurora', 46],
    ['shadowbloom-eclipse-orchid', 63],
    ['sumshade-cobalt-ledger', 80],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('2026-W53 weekly cosmetic inventory is unique and within the generated price policy', () => {
  const expected = new Map([
    ['quiltquest-winter-weave', 46],
    ['harborharmony-cedar-signal', 63],
    ['flockfold-frostwing-flight', 80],
  ]);
  const sourceById = new Map(items.map((item) => [item.id, item]));
  assert.equal(expected.size, 3);
  for (const [id, price] of expected) {
    assert.equal(sourceById.get(id)?.type, 'inventory', `Expected ${id} to be a shop inventory item.`);
    assert.equal(Number(shopHtml.match(new RegExp(`id: "${id}"[\\s\\S]*?price: (\\d+)`))?.[1]), price);
    assert.ok(price >= 20 && price <= 90, `Expected ${id} price to stay within the weekly policy.`);
  }
});

test('every cosmetic item has a style handler in cosmetics logic', () => {
  const unsupported = items
    .filter((item) => item.type === 'cosmetic')
    .filter((item) => !cosmeticsSource.includes(`case '${item.value}':`));

  assert.deepEqual(
    unsupported,
    [],
    `Cosmetic items missing style mappings in src/prog/cosmetics.js: ${unsupported.map((x) => x.id).join(', ')}`,
  );
});

test('every inventory item has a known game-prefix mapping', () => {
  const unknown = [];

  for (const item of items.filter((x) => x.type === 'inventory')) {
    const [prefix] = item.id.split('-');
    const gameFile = GAME_FILE_BY_PREFIX[prefix];

    if (!gameFile) {
      unknown.push(item.id);
      continue;
    }

    const gamePath = path.join(ROOT, gameFile);
    const gameSource = allProjectTexts.get(gamePath);
    assert.ok(gameSource, `Expected game file does not exist or is unreadable: ${gameFile}`);
  }

  assert.deepEqual(
    unknown,
    [],
    `Inventory shop items with unknown game prefixes: ${unknown.join(', ')}`,
  );
});

test('every inventory item is implemented outside shop and entitlement metadata', () => {
  const implementedSource = [...allProjectTexts.entries()]
    .filter(([file]) => !file.endsWith(path.join('src', 'core', 'entitlements.js')))
    .map(([, source]) => source)
    .join('\n');

  const missing = items
    .filter((item) => item.type === 'inventory')
    .filter((item) => !implementedSource.includes(item.id))
    .map((item) => item.id);

  assert.deepEqual(
    missing,
    [],
    `Inventory shop items missing game implementation references: ${missing.join(', ')}`,
  );
});

test('game metadata includes real emoji values (no placeholder question marks)', () => {
  const invalid = GAMES
    .filter((game) => typeof game.emoji !== 'string' || game.emoji.trim().length === 0)
    .map((game) => game.slug);

  assert.deepEqual(
    invalid,
    [],
    `Games with missing emoji values: ${invalid.join(', ')}`,
  );

  const placeholders = GAMES
    .filter((game) => game.emoji.includes('?') || game.emoji.includes('\uFFFD'))
    .map((game) => game.slug);

  assert.deepEqual(
    placeholders,
    [],
    `Games with placeholder/corrupt emoji values: ${placeholders.join(', ')}`,
  );
});

test('badge definitions include real icon values (no placeholder question marks)', () => {
  const iconMatches = [...achievementsSource.matchAll(/icon:\s*'([^']*)'/g)].map((match) => match[1]);
  assert.ok(iconMatches.length > 0, 'Could not find badge icon definitions in achievements metadata.');

  const emptyIcons = iconMatches.filter((icon) => !icon.trim());
  assert.deepEqual(
    emptyIcons,
    [],
    'Badge definitions include empty icon values.',
  );

  const placeholders = iconMatches.filter((icon) => icon.includes('?') || icon.includes('\uFFFD'));
  assert.deepEqual(
    placeholders,
    [],
    `Badge definitions include placeholder/corrupt icon values: ${placeholders.join(', ')}`,
  );
});

test('badge definitions have unique IDs and a broad earnable catalog', () => {
  const badgeIds = [...achievementsSource.matchAll(/id:'([^']+)'/g)].map((match) => match[1]);
  assert.ok(badgeIds.length >= 150, `Expected at least 150 badge definitions, found ${badgeIds.length}.`);

  const duplicates = badgeIds.filter((id, index) => badgeIds.indexOf(id) !== index);
  assert.deepEqual(
    [...new Set(duplicates)],
    [],
    `Duplicate badge definition IDs found: ${[...new Set(duplicates)].join(', ')}`,
  );
});
