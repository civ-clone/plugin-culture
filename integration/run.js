#!/usr/bin/env node
// Plays Culture in a checkout of civ-clone/web-renderer, as a player who installs it would (#1977):
//
//   node integration/run.js <web-renderer checkout>
//
// It copies each of `packages/*` into the checkout's `node_modules/@civ-clone/`, regenerates the checkout's plugin list, so the add-on is found as any installed one is, and plays each scenario of
// `play.ts` as a process of its own. The checkout must be installed (`pnpm install`); nothing of it is committed.

const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const webRenderer = path.resolve(process.argv[2] ?? '');

if (!fs.existsSync(path.join(webRenderer, 'buildPluginList.js'))) {
  process.stderr.write(
    'usage: node integration/run.js <web-renderer checkout>\n'
  );
  process.exit(2);
}

const here = path.resolve(__dirname, '..'),
  PACKAGES = fs
    .readdirSync(path.join(here, 'packages'))
    .filter((name) =>
      fs.existsSync(path.join(here, 'packages', name, 'package.json'))
    ),
  installedIn = (name) =>
    path.join(webRenderer, 'node_modules', '@civ-clone', name),
  installed = installedIn('culture');

// Real directories, not links: their imports must resolve from the checkout's `node_modules`, so the game has one
//  copy of each engine and UI package.
// Each run's copy is the packages as they are now: a file an earlier run copied that they no longer have (a compiled
//  `page.js` since dropped) is taken out, file by file, or the build would take it.
const filesIn = (directory) =>
  fs.existsSync(directory)
    ? fs
        .readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) =>
          path.relative(directory, path.join(entry.parentPath, entry.name))
        )
    : [];

PACKAGES.forEach((name) => {
  // A link (the release web-renderer installs) would be written through, into whatever it points at. The link alone
  //  is taken out, never what it points at, and the packages as they are here go in its place.
  const link = (() => {
    try {
      return fs.lstatSync(installedIn(name)).isSymbolicLink();
    } catch {
      return false;
    }
  })();

  if (link) {
    fs.unlinkSync(installedIn(name));
  }

  const source = path.join(here, 'packages', name),
    target = installedIn(name),
    copied = (file) => !file.split(path.sep).includes('tests'),
    wanted = new Set(filesIn(source).filter(copied));

  filesIn(target)
    .filter((file) => !wanted.has(file))
    .forEach((file) => fs.unlinkSync(path.join(target, file)));

  wanted.forEach((file) => {
    fs.mkdirSync(path.dirname(path.join(target, file)), { recursive: true });
    fs.copyFileSync(path.join(source, file), path.join(target, file));
  });
});

// A web-renderer from before it offered Culture leaves core-territory out (`excludes`): installed as the sets' rules'
//  import, and loaded by no set. The add-on needs it loaded, so a checkout it is copied into has that one line taken out of its
//  `package.json`, and nothing else changed. It stays out, for a build made after this: restore that line to undo it.
{
  const manifest = path.join(webRenderer, 'package.json'),
    text = fs.readFileSync(manifest, 'utf8'),
    line = /\n\s*"core-territory",(?=\n)/;

  if (!line.test(text) && text.includes('"core-territory"')) {
    process.stderr.write(
      "core-territory is in the checkout's `excludes` in a form this can't take out: the add-on won't load\n"
    );
    process.exit(2);
  }

  if (line.test(text)) {
    fs.writeFileSync(manifest, text.replace(line, ''));
    process.stdout.write(
      "core-territory taken off the checkout's `excludes`, so the add-on can load it\n"
    );
  }
}

['buildPluginList.js', 'buildTranslationList.js'].forEach((script) =>
  execFileSync(process.execPath, [script], {
    cwd: webRenderer,
    stdio: 'ignore',
  })
);

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'culture-')),
  bundle = path.join(directory, 'play.js');

const driver = path.join(installed, '.integration', 'play.ts');

fs.mkdirSync(path.dirname(driver), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'play.ts'), driver);

require(path.join(webRenderer, 'node_modules', 'esbuild')).buildSync({
  entryPoints: [driver],
  bundle: true,
  keepNames: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: bundle,
  logLevel: 'error',
  alias: { 'web-renderer': webRenderer },
});

const play = (scenario, file, env = {}) => {
  const output = execFileSync(process.execPath, [bundle, scenario, file], {
    cwd: webRenderer,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...env },
  });

  return JSON.parse(output.trim().split('\n').slice(-1)[0]);
};

const plainFile = path.join(directory, 'plain.json'),
  tickedFile = path.join(directory, 'ticked.json'),
  plain = play('plain', plainFile),
  ticked = play('ticked', tickedFile),
  loaded = play('load', tickedFile),
  loadedPlain = play('load', plainFile),
  missing = play('load-missing', tickedFile),
  missingPlain = play('load-missing', plainFile);

const NOTHING = { monument: false, rules: 0 },
  { culture } = ticked;

// Every other set the add-on is offered for, ticked, as the default's is: and with the other add-ons installed beside
//  it, each ticked too.
const others = plain.offeredFor
  .filter((set) => set !== ticked.set)
  .map((set) => [
    set,
    play('ticked', path.join(directory, `${set}.json`), {
      CULTURE_SET: set,
      CULTURE_TURNS: '60',
    }),
  ]);

const withOthers = plain.offered.filter((id) => id !== 'culture'),
  togetherFile = path.join(directory, 'together.json'),
  together =
    withOthers.length === 0
      ? null
      : play('ticked', togetherFile, {
          CULTURE_ADD_ONS: withOthers.join(','),
          CULTURE_TURNS: '60',
        }),
  // And loaded (plugin-culture#24): the save names what it has because it has both, and holds the glue's beliefs.
  loadedTogether = together === null ? null : play('load', togetherFile);

// What is wrong with a game played with it ticked, by name: nothing, for one whose borders held.
const unsound = (result) =>
  Object.fromEntries(
    Object.entries({
      error: result.error === undefined ? null : result.error,
      workerErrors: result.workerErrors.length,
      addOnErrors: result.addOnErrors.length === 0 ? 0 : result.addOnErrors,
      lookupsAgree: result.culture?.lookupsAgree === true ? null : false,
      homeless: result.culture?.homeless,
      heldByGone: result.culture?.heldByGone,
      workedAcross: result.culture?.workedAcross,
      workedUnheld: result.culture?.workedUnheld,
      hutsInBorders: result.culture?.hutsInBorders,
      trespasses: result.borders?.trespasses.length,
      notGrown: result.culture?.grown > 0 ? 0 : 1,
    }).filter(([, value]) => value !== 0 && value !== null)
  );

const checks = [
  ['the add-on is offered', plain.offered.includes('culture'), true],
  ['unticked, a game has nothing of it', plain.present, NOTHING],
  [
    'and saves nothing of it',
    [plain.addOns, plain.inManifest, plain.saved],
    [null, null, []],
  ],
  [
    'ticked, its building and rules are in the game, and its UI package is loaded',
    [
      ticked.present.monument,
      ticked.present.rules > 0,
      (ticked.uiPackages ?? []).includes('@civ-clone/ui-culture'),
    ],
    [true, true, true],
  ],
  [
    'every city holds its own tile, and no tile is held by a city that is gone',
    [culture.homeless, culture.heldByGone],
    [0, 0],
  ],
  [
    "no city works a tile another player holds, other than a city's own",
    culture.workedAcross,
    0,
  ],
  [
    "no city works a tile its player doesn't hold, other than its own, after playing or after a load",
    [culture.workedUnheld, loaded.later.workedUnheld],
    [0, 0],
  ],
  [
    'cities buy tiles with culture, and Monuments are built',
    [culture.grown > 0, culture.monuments > 0],
    [true, true],
  ],
  ['the page is sent cities’ territory', ticked.territorySent, true],
  [
    "the page is sent no territory on a tile the player hasn't seen, in every game played with it (plugin-culture#4)",
    [ticked, ...others.map(([, result]) => result)]
      .concat(together === null ? [] : [together])
      .flatMap((result) => result.territorySentUnseen),
    [],
  ],
  [
    "the page is sent each rival city's territory on every tile the player has seen of it, in every game played with it (plugin-culture#4)",
    [ticked, ...others.map(([, result]) => result)]
      .concat(together === null ? [] : [together])
      .flatMap((result) => result.territoryUnsent),
    [],
  ],
  [
    'the page has who holds each tile the player knows, whether or not they know the city, in every game played with it',
    [ticked, ...others.map(([, result]) => result)]
      .concat(together === null ? [] : [together])
      .flatMap((result) => result.holders.wrong),
    [],
  ],
  [
    'and once loaded, and after cities change hands and are destroyed',
    [...loaded.stillWrong, ...loaded.takings.wrong],
    [],
  ],
  [
    'with cities of the player’s and of rivals changed hands and destroyed for that',
    loaded.takings.changed,
    3,
  ],
  [
    "a rival's borders reach the page before their city is found, somewhere",
    [ticked, ...others.map(([, result]) => result)].some(
      (result) => result.holders.beforeTheCity > 0
    ),
    true,
  ],
  [
    "a land unit, and a ship, that enters a stranger's borders makes contact, where the map has a place to try it",
    [ticked, ...others.map(([, result]) => result)]
      .concat(together === null ? [] : [together])
      .flatMap(({ set, meetings: { land, sea } }) => [
        ...(land === false ? [`${set} by land`] : []),
        ...(sea === false ? [`${set} by sea`] : []),
      ]),
    [],
  ],
  [
    'and each was put to the test, somewhere',
    ['land', 'sea'].map((by) =>
      [ticked, ...others.map(([, result]) => result)].some(
        ({ meetings }) => meetings[by] === true
      )
    ),
    [true, true],
  ],
  [
    'its territory, culture and tiles bought with gold are saved',
    ticked.saved.sort(),
    [
      'base-yield-culture:stores',
      'core-territory:owners',
      'culture:tiles-bought',
    ],
  ],
  [
    'a save loads with its territory and culture as they were, and plays on',
    [
      loaded.failure,
      loaded.playedOn,
      JSON.stringify(loaded.atLoad.territory) ===
        JSON.stringify(culture.territory),
      JSON.stringify(loaded.atLoad.stores) === JSON.stringify(culture.stores),
      loaded.workerErrors.length,
      loaded.later.homeless +
        loaded.later.heldByGone +
        loaded.later.workedAcross,
      loaded.atLoad.lookupsAgree && loaded.later.lookupsAgree,
    ],
    [null, true, true, true, 0, 0, true],
  ],
  [
    'a save made with it is refused by a game without it, and one made without it is unaffected',
    [
      typeof missing.failure === 'string' &&
        (/"culture" add-on/.test(missing.failure) ||
          /not loaded: .*@civ-clone\/culture\b/.test(missing.failure)),
      loadedPlain.failure,
      loadedPlain.present,
      missingPlain.failure,
    ],
    [true, null, NOTHING, null],
  ],
  [
    'the worker reported no errors, and logged none from the add-on',
    [
      plain.workerErrors.length,
      ticked.workerErrors.length,
      ticked.addOnErrors,
      loaded.addOnErrors,
    ],
    [0, 0, [], []],
  ],
  [
    'no Monument fails to be built, or uses up a computer player’s turn',
    [...ticked.aiFailures, ...loaded.aiFailures].filter((failure) =>
      /Monument/.test(failure)
    ),
    [],
  ],
  ...others.map(([set, result]) => [
    `${set}: played with it ticked, its borders hold`,
    unsound(result),
    {},
  ]),
  ...(together === null
    ? []
    : [
        [
          `played with ${withOthers.join(', ')} ticked too, its borders hold`,
          unsound(together),
          {},
        ],
      ]),
];

// Huts opened by borders, in any of the games played with it (plugin-culture#10): not every world has a hut where a
//  border grows.
const hutsClaimed = [culture, ...others.map(([, result]) => result.culture)]
  .concat(together === null ? [] : [together.culture])
  .reduce(
    (sum, result) =>
      sum + Object.values(result.hutsClaimed ?? {}).reduce((a, b) => a + b, 0),
    0
  );

checks.push([
  "a hut a city's borders take in opens for its player, somewhere, and none is left standing in anyone's borders",
  [hutsClaimed > 0, culture.hutsInBorders, loaded.later.hutsInBorders],
  [true, 0, 0],
]);

// Contact made by a unit reaching another player's borders, with none of their units near (plugin-culture#13).
const contactsByTerritory = [
  culture,
  ...others.map(([, result]) => result.culture),
]
  .concat(together === null ? [] : [together.culture])
  .reduce((sum, result) => sum + (result.contactsByTerritory ?? 0), 0);

checks.push([
  "a unit that reaches another player's borders makes contact with them, somewhere, with none of their units near",
  contactsByTerritory > 0,
  true,
]);

// Automated workers' terrain work outside their player's borders, roads and railroads apart (plugin-culture#26), in
//  every game played with it ticked, and the work they did inside, so that the check can't pass by their doing none.
const automated = [
  culture,
  loaded.later,
  ...others.map(([, result]) => result.culture),
]
  .concat(together === null ? [] : [together.culture])
  .map((result) => result.automatedWork ?? { outside: 0, inside: 0 });

checks.push([
  "automated workers do no work but roads and railroads outside their player's borders, and some inside",
  [
    automated.reduce((sum, work) => sum + work.outside, 0),
    automated.reduce((sum, work) => sum + work.inside, 0) > 0,
  ],
  [0, true],
]);

// Tiles bought with gold (civ-clone/web-renderer#1976), in every game played with it ticked: the computer players buy
//  some, none further than a tile can be held, each for its price, and no computer player's purchase fails.
const goldPurchases = [
  culture,
  loaded.later,
  ...others.map(([, result]) => result.culture),
]
  .concat(together === null ? [] : [together.culture])
  .map(
    (result) =>
      result.goldPurchases ?? { bought: 0, beyond: 0, mispriced: 0, spent: 0 }
  );

checks.push([
  'computer players buy tiles with gold, none beyond reach, each for its price, and none fails',
  [
    goldPurchases.some(({ bought }) => bought > 0),
    goldPurchases.reduce((sum, { beyond }) => sum + beyond, 0),
    goldPurchases.reduce((sum, { mispriced }) => sum + mispriced, 0),
    [...ticked.aiFailures, ...loaded.aiFailures].filter((failure) =>
      /BuyTile|BeforeTurn/.test(failure)
    ),
  ],
  [true, 0, 0, []],
]);

checks.push([
  'every square a player holds is on its map, after playing and after a load',
  [
    culture.unseenHeld,
    loaded.later.unseenHeld,
    ...others.map(([, result]) => result.culture.unseenHeld),
  ],
  [0, 0, ...others.map(() => 0)],
]);

// Culture from more of the sets' buildings, and the Wonders of culture offered as their advances are known
//  (plugin-culture#11).
const games = [culture, ...others.map(([, result]) => result.culture)].concat(
  together === null ? [] : [together.culture]
);

checks.push([
  'a Library adds 1 culture to a city in every set, and the Marble Temple is offered to a city exactly when its player knows Philosophy',
  [
    games.map((result) => result.libraryCulture),
    games.map((result) => result.marbleTempleMisoffered),
  ],
  [games.map(() => 1), games.map(() => 0)],
]);

// Culture and Religion together (plugin-culture#12): the glue package is in a game with both ticked, and in no other.
//  A holy city is measured as one made for the measure, and as any founded in play.
if (together !== null && withOthers.includes('religion')) {
  const glue = together.culture.cultureReligion;

  checks.push([
    'with Religion ticked too, its culture beliefs are offered and weighed, and a holy city makes 1 more culture; with Culture alone, none of that is in the game',
    [
      glue.rules,
      glue.offered,
      glue.weights,
      glue.holyCityCulture,
      glue.holyCitiesFounded.filter((value) => value !== 1).length,
      culture.cultureReligion.rules,
      culture.cultureReligion.offered,
    ],
    [3, true, [true, 1.5], 1, 0, 0, false],
  ]);

  // Each belief through Religion's own state, as the holy city is (plugin-culture#24), and the game with both ticked
  //  saved and loaded: the save names the glue package, and the glue's beliefs it holds are there once it's loaded.
  checks.push([
    "with Religion ticked too, Ancestor Tales' Shrine makes 1 culture and Temple Chants' Temple 2, read through Religion's own state, none without them",
    glue.beliefCulture,
    {
      ancestorTales: { without: 0, with: 1 },
      templeChants: { without: 0, with: 2 },
    },
  ]);
  checks.push([
    'with Religion ticked too, the save names the glue package, and loads with the glue’s beliefs held as they were, and plays on',
    [
      together.also.includes('@civ-clone/culture-religion'),
      together.glueBeliefs.some((held) => held.startsWith('AncestorTales:')),
      together.glueBeliefs.some((held) => held.startsWith('TempleChants:')),
      loadedTogether.failure,
      loadedTogether.playedOn,
      JSON.stringify(loadedTogether.glueBeliefsAtLoad) ===
        JSON.stringify(together.glueBeliefs),
      loadedTogether.workerErrors.length,
      loadedTogether.addOnErrors,
    ],
    [true, true, true, null, true, true, 0, []],
  ]);
}

// The tiles round each of the player's cities the page says it can't work (civ-clone/web-renderer#1976), from what the
//  page was sent, against Culture's rule, in every game with Culture.
const unworkable = games.map(
  (result) =>
    result.unworkable ?? { cities: 0, listed: 0, rivals: 0, wrong: [] }
);

checks.push([
  "the city screen says a tile round a city can't be worked exactly where Culture's rule says so and it isn't for sale, in every game",
  [
    unworkable.flatMap(({ wrong }) => wrong),
    unworkable.some(({ listed }) => listed > 0),
  ],
  [[], true],
]);

checks.push([
  "no unit that fights walks into a treaty partner's borders and keeps the treaty",
  ticked.borders.trespasses,
  [],
]);

// Culture against the same world without it (both games start from one seed): how far the players spread and grew.
//  Reported, not checked: a fall is for tuning, unless it's large.
const spread = {
  without: plain.standing,
  with: ticked.standing,
};

checks.push([
  'with Culture the players found at least two thirds as many cities, and grow them at least two thirds as large, as without it',
  [
    ticked.standing.cities >= (plain.standing.cities * 2) / 3,
    ticked.standing.size >= (plain.standing.size * 2) / 3,
  ],
  [true, true],
]);

let failed = 0;

checks.forEach(([label, actual, expected]) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);

  failed += ok ? 0 : 1;

  process.stdout.write(
    `${ok ? '  ok  ' : '  FAIL'} ${label}${
      ok
        ? ''
        : `: ${JSON.stringify(actual)} (expected ${JSON.stringify(expected)})`
    }\n`
  );
});

const tilesHeld = Object.values(culture.territory).reduce(
  (sum, tiles) => sum + tiles.length,
  0
);

process.stdout.write(
  `\nAutomated terrain work (inside, outside, roads and railroads outside), by game: ${automated
    .map((work) => `${work.inside}/${work.outside}/${work.routesOutside ?? 0}`)
    .join(', ')}\n`
);
process.stdout.write(
  `\nHuts opened by borders: ${hutsClaimed} (${JSON.stringify(
    culture.hutsClaimed
  )} in the first game)\n`
);
process.stdout.write(
  `\nCulture buildings standing (Colosseum, Library, University, Courthouse): ${games
    .map((result) => result.cultureBuildings)
    .join(', ')}; cities whose player knows Philosophy: ${games
    .map((result) => result.philosophyCities)
    .join(', ')}; Wonders of culture built: ${JSON.stringify(
    games.map((result) => result.cultureWonders)
  )}\n`
);
if (together !== null) {
  process.stdout.write(
    `\nWith ${withOthers.join(', ')} too: holy cities founded ${
      together.culture.cultureReligion.holyCitiesFounded.length
    }, their culture of their own ${JSON.stringify(
      together.culture.cultureReligion.holyCitiesFounded
    )}\n`
  );
}
process.stdout.write(
  `\nContacts made by borders: ${contactsByTerritory} (${culture.contactsByTerritory} in the first game)\n`
);
process.stdout.write(
  `\nHolders and meetings: ${JSON.stringify(
    [ticked, ...others.map(([, result]) => result)].map(
      ({ set, holders, meetings }) => ({
        set,
        beforeTheCity: holders.beforeTheCity,
        ...meetings,
      })
    )
  )}\n`
);
process.stdout.write(
  `\nBorders: ${ticked.borders.walkedOut} moves out of a partner's land; ${ticked.borders.inPartnersLand} fighting units left standing in one at the end\n`
);
process.stdout.write(
  `\nTiles bought with gold, by game: ${goldPurchases
    .map(({ bought, spent }) => `${bought} for ${spent} gold`)
    .join(', ')}; computer players' failures: ${
    ticked.aiFailures.length + loaded.aiFailures.length
  }\n`
);
process.stdout.write(
  `\nTiles round a city it can't work, by game: ${unworkable
    .map(
      ({ cities, listed, rivals }) =>
        `${listed} round ${cities} cities (${rivals} a rival's)`
    )
    .join(', ')}\n`
);
process.stdout.write(
  `\nEvery city's culture as the page is sent it, at the end of the first game: ${culture.goldPurchases.cityDataMs} ms for ${culture.goldPurchases.cities} cities\n`
);
process.stdout.write(
  `\nWithout Culture: ${spread.without.cities} cities, total size ${spread.without.size}, largest ${spread.without.largest}, ${spread.without.settlers} Settlers left; with it: ${spread.with.cities} cities, total size ${spread.with.size}, largest ${spread.with.largest}, ${spread.with.settlers} Settlers left\n`
);
process.stdout.write(
  `\n${failed === 0 ? 'PASS' : 'FAIL'} culture in web-renderer (${
    checks.length - failed
  }/${checks.length}; ${culture.cities} cities hold ${tilesHeld} tiles, ${
    culture.tilesBought
  } bought with culture by ${culture.grown} cities; ${
    culture.monuments
  } Monuments; cities captured ${ticked.changes.captured}, destroyed ${
    ticked.changes.destroyed
  }, transferred ${ticked.changes.transferred}; ${
    plain.players
  } players with cities unticked, ${ticked.players} ticked; ${others
    .map(
      ([set, result]) =>
        `${set}: ${result.culture.tilesBought} tiles bought, ${result.culture.monuments} Monuments`
    )
    .join('; ')})\n`
);
process.exit(failed === 0 ? 0 : 1);
