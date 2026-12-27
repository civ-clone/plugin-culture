// One game, as a worker plays it, for `run.js`: a set with Culture installed, through the worker's own receivers as
//  the page drives them. Each scenario is a process of its own, as each game is a worker: plugins can't be unloaded.
//
//   plain <file>         the add-on installed and not ticked: play, save
//   ticked <file>        ticked: play, save
//   load <file>          load <file>, play on, report
//   load-missing <file>  load <file> in a worker that doesn't have the add-on
//
// CULTURE_SET names the set (the default's otherwise), CULTURE_TURNS how long to play, CULTURE_ADD_ONS any other
//  add-ons to tick with it, by id, separated by commas, CULTURE_SEED the seed both random sources start from, so a
//  game with Culture and one without start on the same world.
import { readFileSync, writeFileSync } from 'fs';
import Game from '@civ-clone/ui-worker-client/Game';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { instance as engine } from '@civ-clone/core-engine/Engine';
import { extensionNamed } from '@civ-clone/core-game/Extension';
import SimpleAIClient from '@civ-clone/simple-ai-client/SimpleAIClient';
import Unit from '@civ-clone/core-unit/Unit';
import pluginSets from 'web-renderer/src/js/pluginSets';
import { pluginsFrom } from '@civ-clone/ui-worker-client/Plugins';
import { typeNameOf } from '@civ-clone/core-data-object/DataObject';
import { instance as rng } from '@civ-clone/core-random';
import { MAXIMUM_DISTANCE } from '@civ-clone/culture/numbers';
import purchaseLog, { logPurchases } from '@civ-clone/culture/lib/purchaseLog';
import IncrementalReconstituter from 'web-renderer/packages/client/lib/IncrementalReconstituter';
import applyDataPatches from 'web-renderer/packages/client/lib/applyDataPatches';

const [scenario, file] = process.argv.slice(2) as [string, string],
  TURNS = Number(process.env.CULTURE_TURNS ?? 100),
  SET = process.env.CULTURE_SET ?? pluginSets.default,
  ALSO = (process.env.CULTURE_ADD_ONS ?? '').split(',').filter(Boolean),
  SEED = Number(process.env.CULTURE_SEED ?? 1);

// The tiles bought with gold, kept for the checks: the add-on keeps them only where asked.
logPurchases(defaultGame);

// Both random sources from the seed: the engine's, and `Math.random`, which some rules still read (mulberry32).
rng.restore(SEED, 0);
Math.random = (() => {
  let state = SEED >>> 0;

  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;

    let t = state;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();

let turns = 0;

engine.on('turn:start', (): void => {
  turns++;
});

// The huts cities' borders took in, by what each gave (plugin-culture#10).
const hutsClaimed: Record<string, number> = {};

engine.on(
  'culture:hut-claimed',
  (goodyHut: unknown, city: unknown, action: object | null): void => {
    const name = action?.constructor.name ?? 'Nothing';

    hutsClaimed[name] = (hutsClaimed[name] ?? 0) + 1;
  }
);

const SEATS = [
  { kind: 'human' },
  { kind: 'computer' },
  { kind: 'computer' },
  { kind: 'computer' },
];

// The computer players' units that couldn't act, or turns that ran out of actions, by the unit's class: the set's AI
//  logs them and carries on, so they would otherwise go unseen.
const aiFailures: string[] = [];

for (const [method, what] of [
  ['actionFailed', 'failed'],
  ['actionLimitReached', 'ran out of actions at'],
] as const) {
  const original = (SimpleAIClient.prototype as any)[method];

  (SimpleAIClient.prototype as any)[method] = function (
    this: unknown,
    action: any,
    ...rest: unknown[]
  ) {
    const item = action?.value?.();

    aiFailures.push(
      `${what} ${item ? typeNameOf(item.constructor as never) : action?.id?.()}`
    );

    return original.call(this, action, ...rest);
  };
}

// Terrain work the computer players' workers set about (every unit is a computer player's, or on Automate, here), by
//  whether its player held the tile (plugin-culture#26): roads and railroads apart, which may go anywhere.
const ROUTE_ACTIONS = ['BuildRailroad', 'BuildRoad'],
  automatedWork = { outside: 0, routesOutside: 0, inside: 0 },
  holderOf = (tile: unknown): unknown => {
    const handle = extensionNamed('core-territory:owners');

    return handle === null
      ? undefined
      : (defaultGame.extension(handle) as any).ownerOf(tile);
  };

{
  const original = (Unit.prototype as any).action;

  (Unit.prototype as any).action = function (
    this: any,
    action: any,
    ...rest: unknown[]
  ) {
    const name = typeNameOf(action?.constructor as never) ?? '';

    // Terrain work: building an improvement, or clearing, planting, cleaning up or transforming a tile.
    if (
      /^(Build|Clean|Clear|Plant|Transform)/.test(name) &&
      name !== 'BuildCity'
    ) {
      const tile = action.to?.() ?? this.tile(),
        holder = holderOf(tile);

      // Only in a game with territory.
      if (holder !== undefined) {
        if (holder === this.player()) {
          automatedWork.inside++;
        } else if (ROUTE_ACTIONS.includes(name)) {
          automatedWork.routesOutside++;
        } else {
          automatedWork.outside++;
        }
      }
    }

    return original.call(this, action, ...rest);
  };
}

const registry = (name: string): any[] => {
  const handle = extensionNamed(name);

  return handle === null
    ? []
    : (defaultGame.extension(handle) as any).entries();
};

let onLoaded: (() => void) | null = null;

// The tiles of territory the page was sent, in any city, that the player it's for hadn't seen when it was sent
//  (plugin-culture#4): a rival's territory goes only on the tiles the player has seen, and their own are all on their
//  map. Noted as each payload is sent, as what the player has seen grows.
const unseenTerritory = new Set<string>(),
  noteUnseenTerritory = (data: unknown): void => {
    const text = JSON.stringify(data);

    if (!text.includes('"territory":[{')) {
      return;
    }

    const human = defaultGame.players.entries()[0],
      playerWorld = defaultGame.playerWorlds
        .entries()
        .find((candidate: any) => candidate.player() === human),
      map = defaultGame.cities.entries()[0]?.tile().map();

    if (playerWorld === undefined || map === undefined) {
      return;
    }

    [...text.matchAll(/"territory":(\[[^\]]*\])/g)]
      .flatMap(([, list]) => JSON.parse(list) as { x: number; y: number }[])
      .filter(({ x, y }) => !playerWorld.includes(map.get(x, y)))
      .forEach(({ x, y }) => unseenTerritory.add(`${x},${y}`));
  };

const receivers = new Map<string, (data: any, meta?: any) => void>(),
  sent: { channel: string; data: any }[] = [],
  replies: { channel: string; data: any; id: number }[] = [],
  transport: any = {
    receive: (channel: string, handler: (data: any) => void) => {
      receivers.set(channel, handler);

      return () => {};
    },
    receiveOnce: () => () => {},
    reply: (channel: string, data: any, id: number) => {
      replies.push({ channel, data, id });
    },
    request: () => new Promise(() => {}),
    send: (channel: string, data: any) => {
      // Only what is read: the rest would hold every turn's data in memory.
      if (
        channel === 'gameData' ||
        channel === 'gameDataPatch' ||
        channel === 'saveGame' ||
        channel === 'loadFailed' ||
        channel === 'workerError' ||
        channel === 'requestFailed' ||
        channel === 'notification'
      ) {
        sent.push({ channel, data });
      }

      if (channel === 'gameData' || channel === 'gameDataPatch') {
        noteUnseenTerritory(data);
      }

      if (
        channel === 'notification' &&
        typeof data === 'string' &&
        data.startsWith('loaded')
      ) {
        onLoaded?.();
      }
    },
  },
  until = async (done: () => boolean, tries = 60000): Promise<boolean> => {
    for (let i = 0; i < tries; i++) {
      if (done()) {
        return true;
      }

      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    return false;
  },
  ask = async (channel: string, data: unknown): Promise<any> => {
    const id = 1000 + replies.length + sent.length;

    receivers.get(channel)!(data, { id });

    let answered: { data: any } | undefined, refused: any;

    await until(() => {
      answered = replies.find((candidate) => candidate.id === id);
      refused = sent.find(
        (candidate) =>
          candidate.channel === 'requestFailed' && candidate.data?.id === id
      );

      return answered !== undefined || refused !== undefined;
    });

    if (answered === undefined) {
      throw new Error(refused?.data?.message ?? `${channel} wasn't answered`);
    }

    return answered.data;
  },
  saved = (): any => {
    receivers.get('save')!({ name: 'culture' });

    const message = [...sent]
      .reverse()
      .find(({ channel }) => channel === 'saveGame');

    return message ? JSON.parse(message.data.data) : null;
  },
  loadFinished = (): boolean =>
    sent.some(
      ({ channel, data }) =>
        channel === 'loadFailed' ||
        (channel === 'notification' &&
          typeof data === 'string' &&
          data.startsWith('loaded'))
    ),
  loadFailure = (): string | null =>
    sent.find(({ channel }) => channel === 'loadFailed')?.data?.message ?? null,
  // What of the plugin is in this game.
  present = () => ({
    monument: defaultGame.availableCityBuildItems
      .entries()
      .some((Item) => typeNameOf(Item) === 'Monument'),
    rules: defaultGame.rules
      .entries()
      .filter((rule) => /^(culture|base-yield-culture):/.test(rule.id() ?? ''))
      .length,
  }),
  cityName = (city: any): string => `${city.name()}#${String(city.id())}`,
  where = (tile: any): string => `${tile.x()},${tile.y()}`,
  // The game's territory and culture, as plain data: what a load must bring back as it was.
  culture = () => {
    const owners = registry('core-territory:owners'),
      stores = registry('base-yield-culture:stores'),
      cities = defaultGame.cities.entries().filter((city) => !city.destroyed());

    return {
      cities: cities.length,
      territory: Object.fromEntries(
        cities.map((city) => [
          cityName(city),
          owners
            .filter((owner) => owner.city() === city)
            .map((owner) => where(owner.tile()))
            .sort(),
        ])
      ),
      stores: Object.fromEntries(
        stores.map((store) => [
          cityName(store.city()),
          [store.value(), store.spentOn()],
        ])
      ),
      // Held by a city that is gone.
      heldByGone: owners.filter((owner) => owner.city().destroyed()).length,
      // Cities that don't hold their own tile.
      homeless: cities.filter(
        (city) =>
          !owners.some(
            (owner) => owner.city() === city && owner.tile() === city.tile()
          )
      ).length,
      // Tiles worked by a city of a player other than the one holding them, other than a city's own.
      workedAcross: defaultGame.workedTiles.entries().filter((workedTile) => {
        const owner = owners.find(
          (candidate) => candidate.tile() === workedTile.tile()
        );

        return (
          owner !== undefined &&
          workedTile.tile() !== workedTile.city().tile() &&
          owner.player() !== workedTile.city().player()
        );
      }).length,
      // Tiles worked by a city whose player doesn't hold them, other than a city's own: a city works only its
      //  player's territory.
      workedUnheld: defaultGame.workedTiles.entries().filter((workedTile) => {
        const owner = owners.find(
          (candidate) => candidate.tile() === workedTile.tile()
        );

        return (
          workedTile.tile() !== workedTile.city().tile() &&
          (owner === undefined || owner.player() !== workedTile.city().player())
        );
      }).length,
      // The huts cities' borders took in, by outcome, and those still standing on a tile someone holds.
      hutsClaimed: { ...hutsClaimed },
      // Terrain work automated workers set about, inside their player's borders and outside it (plugin-culture#26).
      automatedWork: { ...automatedWork },
      contactsByTerritory: contacts.territory,
      // Tiles held by a player who has never seen them: a square its borders take in is on its map (plugin-culture#14).
      unseenHeld: owners.filter((owner: any) => {
        const playerWorld = defaultGame.playerWorlds
          .getBy('player', owner.player())
          .find((candidate: any) => candidate.player() === owner.player());

        return playerWorld !== undefined && !playerWorld.includes(owner.tile());
      }).length,
      hutsInBorders: defaultGame.goodyHuts
        .entries()
        .filter((goodyHut) =>
          owners.some((owner) => owner.tile() === goodyHut.tile())
        ).length,
      monuments: defaultGame.cityImprovements
        .entries()
        .filter(
          (improvement) =>
            typeNameOf(improvement.constructor as never) === 'Monument'
        ).length,
      // The sets' own buildings that now make culture, and the Wonders of culture built (plugin-culture#11).
      cultureBuildings: defaultGame.cityImprovements
        .entries()
        .filter((improvement) =>
          ['Colosseum', 'Library', 'University', 'Courthouse'].includes(
            typeNameOf(improvement.constructor as never)
          )
        ).length,
      libraryCulture: libraryCulture(),
      cultureReligion: cultureReligion(),
      cultureWonders: defaultGame.wonders
        .entries()
        .map((wonder) => typeNameOf(wonder.constructor as never))
        .filter((name) =>
          [
            'MarbleTemple',
            'GrandGallery',
            'GrandMuseum',
            'HilltopStatue',
          ].includes(name)
        ),
      // Cities offered the Marble Temple, while it stands nowhere, whose player doesn't know Philosophy: none.
      marbleTempleMisoffered: defaultGame.cities
        .entries()
        .filter((city: any) => !city.destroyed())
        .filter((city: any) => {
          const knows = defaultGame.playerResearch
              .getByPlayer(city.player())
              .complete()
              .some(
                (advance: any) =>
                  typeNameOf(advance.constructor as never) === 'Philosophy'
              ),
            built = defaultGame.wonders
              .entries()
              .some(
                (wonder) =>
                  typeNameOf(wonder.constructor as never) === 'MarbleTemple'
              ),
            offered = defaultGame.cityBuilds
              .getByCity(city)
              .available()
              .some((Item: any) => typeNameOf(Item) === 'MarbleTemple');

          // One-sided: a set may refuse Wonders to a player for reasons of its own (Civ1's computer players while a
          //  person plays), so a player who knows it isn't always offered it.
          return !built && offered && !knows;
        }).length,
      // Cities whose player knows Philosophy: how far the check above was put to the test.
      philosophyCities: defaultGame.cities.entries().filter(
        (city: any) =>
          !city.destroyed() &&
          defaultGame.playerResearch
            .getByPlayer(city.player())
            .complete()
            .some(
              (advance: any) =>
                typeNameOf(advance.constructor as never) === 'Philosophy'
            )
      ).length,
      // Cities that have bought a tile with culture.
      grown: stores.filter((store) => store.spentOn() > 0).length,
      tilesBought: stores.reduce((sum, store) => sum + store.spentOn(), 0),
      // Tiles bought with gold (civ-clone/web-renderer#1976): how many, how many further from their city than a tile
      //  can be held, how many whose gold spent wasn't their price, and the gold spent in all.
      goldPurchases: (() => {
        const log = purchaseLog(defaultGame),
          // What the page is sent of every city's culture, its tiles to buy and their prices included, as at the end of
          //  the game: how long one round of it takes, the fastest of five.
          //  Read only here, in a game with the add-on: loading it registers its data, which a game without it hasn't.
          // A game with the add-on, by its culture stores, which a game without it has none of.
          { cityCulture } =
            stores.length === 0
              ? { cityCulture: () => null }
              : (require('@civ-clone/culture/registerAdditionalData') as typeof import('@civ-clone/culture/registerAdditionalData')),
          cities = defaultGame.cities.entries(),
          rounds =
            stores.length === 0
              ? [0]
              : [0, 1, 2, 3, 4].map(() => {
                  const start = performance.now();

                  cities.forEach((city) => cityCulture(city, defaultGame));

                  return performance.now() - start;
                });

        return {
          cityDataMs: Math.round(Math.min(...rounds) * 10) / 10,
          cities: cities.length,
          bought: log.length,
          beyond: log.filter(
            ({ city, tile }) =>
              city.tile().distanceFrom(tile) > MAXIMUM_DISTANCE
          ).length,
          mispriced: log.filter(({ cost, spent }) => cost !== spent).length,
          spent: log.reduce((sum, { spent }) => sum + spent, 0),
        };
      })(),
      // The tiles round each of the player's cities the page says it can't work (civ-clone/web-renderer#1976), from
      //  what the page was sent, rebuilt as the page rebuilds it (rivals' borders as the player last saw them), against
      //  Culture's own rule for which tiles a city works: how many it says, how many of those a rival's city holds now,
      //  and each it gets wrong either way.
      unworkable: (() => {
        if (stores.length === 0) {
          return { cities: 0, listed: 0, rivals: 0, wrong: [] as string[] };
        }

        const { unusableTiles } =
            require('@civ-clone/ui-culture/unusable') as typeof import('@civ-clone/ui-culture/unusable'),
          territoryRule = defaultGame.rules
            .entries()
            .find(
              (rule: any) =>
                rule.id() === 'culture:city/can-be-worked/territory'
            ) as any,
          last = sent.map(({ channel }) => channel).lastIndexOf('gameData'),
          objectMap = last === -1 ? null : structuredClone(sent[last]!.data),
          wrong: string[] = [];
        let listed = 0,
          rivals = 0;

        if (objectMap === null) {
          return { cities: 0, listed, rivals, wrong: ['no game data sent'] };
        }

        sent
          .slice(last + 1)
          .filter(({ channel }) => channel === 'gameDataPatch')
          .forEach(({ data }) =>
            applyDataPatches(objectMap, data, { changed: () => {} })
          );

        const page = new IncrementalReconstituter().rebuild(
            objectMap,
            null
          ) as any,
          pageCities: any[] = page.player?.cities ?? [];

        pageCities.forEach((pageCity) => {
          const city = defaultGame.cities
              .entries()
              .find((candidate: any) => String(candidate.id()) === pageCity.id),
            said = unusableTiles(pageCity),
            saidKeys = new Set(said.map(({ x, y }) => `${x},${y}`));

          if (city === undefined) {
            wrong.push(`${pageCity.name} not in the game`);

            return;
          }

          listed += said.length;
          // Those a rival's city holds now, from the game's own record.
          rivals += said.filter(({ x, y }) =>
            owners.some(
              (owner) =>
                where(owner.tile()) === `${x},${y}` &&
                owner.city().player() !== city.player()
            )
          ).length;

          city
            .tiles()
            .entries()
            .forEach((tile: any) => {
              const key = where(tile),
                cannot = territoryRule.process(tile, city) === false;

              if (cannot !== saidKeys.has(key)) {
                wrong.push(
                  `${cityName(city)} ${key} ${cannot ? 'not said' : 'said'}`
                );
              }
            });
        });

        return { cities: pageCities.length, listed, rivals, wrong };
      })(),
      // Whether each registry's lookups agree with its entries: after a load, the lookups are rebuilt as each is
      //  registered again.
      lookupsAgree: (() => {
        const ownerHandle = extensionNamed('core-territory:owners'),
          storeHandle = extensionNamed('base-yield-culture:stores');

        if (ownerHandle === null || storeHandle === null) {
          return true;
        }

        const ownerRegistry = defaultGame.extension(ownerHandle) as any,
          storeRegistry = defaultGame.extension(storeHandle) as any;

        return (
          owners.every(
            (owner) =>
              ownerRegistry.cityOf(owner.tile()) === owner.city() &&
              ownerRegistry.ownerOf(owner.tile()) === owner.city().player()
          ) &&
          cities.every(
            (city) =>
              JSON.stringify(ownerRegistry.tilesOf(city).map(where).sort()) ===
              JSON.stringify(
                owners
                  .filter((owner) => owner.city() === city)
                  .map((owner) => where(owner.tile()))
                  .sort()
              )
          ) &&
          stores.every(
            (store) => storeRegistry.getByCity(store.city()) === store
          )
        );
      })(),
    };
  },
  // How the players are doing together, whatever is ticked: cities, their sizes, and the Settlers still standing, so a
  //  game with Culture can be set beside one without on the same world.
  standing = () => {
    const cities = defaultGame.cities
        .entries()
        .filter((city) => !city.destroyed()),
      settlers = defaultGame.units
        .entries()
        .filter(
          (unit) =>
            !unit.destroyed() &&
            /^Settlers$/.test(typeNameOf(unit.constructor as never))
        );

    return {
      cities: cities.length,
      size: cities.reduce(
        (sum, city) => sum + defaultGame.cityGrowth.getByCity(city).size(),
        0
      ),
      largest: Math.max(
        0,
        ...cities.map((city) => defaultGame.cityGrowth.getByCity(city).size())
      ),
      settlers: settlers.length,
    };
  },
  // Whether the page was sent a city's territory: in any hand-over, any city's.
  territorySent = (): boolean =>
    sent.some(
      ({ channel, data }) =>
        (channel === 'gameData' || channel === 'gameDataPatch') &&
        JSON.stringify(data).includes('"territory":[{')
    ),
  territorySentUnseen = (): string[] => [...unseenTerritory],
  // The first player's page as it is now, from what it was sent, rebuilt as the page rebuilds it.
  pageNow = () => {
    const human = defaultGame.players.entries()[0],
      playerWorld = defaultGame.playerWorlds
        .entries()
        .find((candidate: any) => candidate.player() === human),
      last = sent.map(({ channel }) => channel).lastIndexOf('gameData');

    if (playerWorld === undefined || last === -1) {
      return null;
    }

    const objectMap = structuredClone(sent[last]!.data),
      standIns =
        require('web-renderer/packages/worker-client/Client/standIns') as typeof import('web-renderer/packages/worker-client/Client/standIns');

    sent
      .slice(last + 1)
      .filter(({ channel }) => channel === 'gameDataPatch')
      .forEach(({ data }) =>
        applyDataPatches(objectMap, data, { changed: () => {} })
      );

    return {
      human,
      playerWorld,
      objects: (objectMap.objects ?? {}) as { [id: string]: any },
      standIns,
    };
  },
  // Who the page has holding each tile the player knows, against who does: the tiles it has wrong, and how many a rival
  //  holds through a city the page doesn't have, whose borders it draws before the city's found. A tile seen this moment
  //  isn't on the page until the next patch: those it doesn't have yet are `unsent`, for `sentSince`. `among`: only the
  //  player's tiles with these ids.
  holders = (
    among: Set<string> | null = null
  ): {
    wrong: string[];
    unsent: string[];
    beforeTheCity: number;
  } => {
    const page = pageNow(),
      { holderOf } =
        require('@civ-clone/core-territory/TileOwner') as typeof import('@civ-clone/core-territory/TileOwner'),
      owners = defaultGame.extension(
        extensionNamed('core-territory:owners')!
      ) as any,
      wrong: string[] = [],
      unsent: string[] = [];
    let beforeTheCity = 0;

    if (page === null) {
      return { wrong, unsent, beforeTheCity };
    }

    page.playerWorld.entries().forEach((playerTile: any) => {
      if (among !== null && !among.has(playerTile.id())) {
        return;
      }

      if (page.objects[playerTile.id()] === undefined) {
        unsent.push(playerTile.id());

        return;
      }

      const tile = playerTile.tile(),
        holder = holderOf(tile),
        expected =
          holder === null
            ? null
            : holder === page.human
            ? holder.id()
            : page.standIns.unknownPlayerOf(holder).id(),
        has = page.objects[playerTile.id()]?.holder,
        shown = has?.['#ref'] ?? has;

      if (shown !== expected) {
        wrong.push(`${where(tile)}: ${shown}, not ${expected}`);
      }

      // Named only once met, which the page goes by.
      const met =
          holder !== null &&
          (holder === page.human ||
            defaultGame.interactions
              .getByPlayers(page.human, holder)
              .some((found) => typeNameOf(found.constructor) === 'Contact')),
        saysMet = page.objects[playerTile.id()]?.holderMet;

      if (saysMet !== met) {
        wrong.push(`${where(tile)}: met ${saysMet}, not ${met}`);
      }

      if (
        holder !== null &&
        holder !== page.human &&
        !page.playerWorld.includes(owners.cityOf(tile).tile())
      ) {
        beforeTheCity++;
      }
    });

    return { wrong, unsent, beforeTheCity };
  },
  // `held`, as `holders` found it, once the tiles the page didn't have have reached it, each with who holds it: any that
  //  hasn't two turns on is wrong.
  sentSince = async (
    held: ReturnType<typeof holders>
  ): Promise<ReturnType<typeof holders>> => {
    const from = turns,
      waiting = new Set(held.unsent);
    let late: string[] = [];

    await until(() => {
      const { unsent, wrong } = holders(waiting);

      late = wrong.concat(unsent.map((id) => `${id}: never sent`));

      return late.length === 0 || turns >= from + 2;
    });

    return { ...held, wrong: held.wrong.concat(late) };
  },
  // The tiles of each rival city's territory, as the player last saw the city, that they have seen but the page doesn't
  //  have by the end (plugin-culture#4): what they come to see of it is sent as they see it, not once the city is next
  //  sent. From what the page was sent, rebuilt as the page rebuilds it.
  territoryUnsent = (): string[] => {
    const page = pageNow();

    if (page === null) {
      return [];
    }

    const { human, playerWorld, objects, standIns } = page,
      { knownUnknownCity } = standIns;

    return defaultGame.cities
      .entries()
      .filter((city) => city.player() !== human)
      .flatMap((city) => {
        const standIn = knownUnknownCity(city) as any,
          onPage = objects[standIn?.id()];

        if (standIn === undefined || onPage === undefined) {
          return [];
        }

        const map = city.tile().map(),
          had = new Set(
            ((onPage.territory ?? []) as { x: number; y: number }[]).map(
              ({ x, y }) => `${x},${y}`
            )
          );

        return ((standIn.territory?.() ?? []) as { x: number; y: number }[])
          .filter(
            ({ x, y }) =>
              playerWorld.includes(map.get(x, y)) && !had.has(`${x},${y}`)
          )
          .map(({ x, y }) => `${cityName(city)} ${x},${y}`);
      });
  },
  report = (what: object): void => {
    process.stdout.write(`\n${JSON.stringify(what)}\n`);
    process.exit(0);
  },
  workerErrors = () =>
    sent
      .filter(({ channel }) => channel === 'workerError')
      .map(({ data }) => data);

// What the game logs as an error, kept rather than printed: one from the add-on's own data or rules is a failure.
const logged: string[] = [];

console.error = (...args: unknown[]) => {
  logged.push(
    args.map((arg) => String((arg as Error)?.stack ?? arg)).join(' ')
  );
};
console.warn = () => {};

// Cities that changed hands or were lost, once the add-on is in the game: without any, the checks that territory
//  follows a city weren't put to the test.
const changes = { captured: 0, destroyed: 0, transferred: 0 },
  // Contact first made by a unit's move with a player none of whose units stand on or beside it, but who holds the
  //  land it stands on or beside: contact made by borders (plugin-culture#13).
  contacts = { territory: 0 },
  // Moves by a land unit or a ship that fights onto a tile a treaty partner holds, from somewhere that partner doesn't hold, with
  //  the treaty still in force afterwards: each one a unit walking into a partner's borders without breaking the
  //  treaty, which the rules should never allow (civ-clone/web-renderer#1972). A move that breaks the treaty ends it,
  //  and isn't one. And the moves out of a partner's land by a unit that was inside it.
  borders = { trespasses: [] as string[], walkedOut: 0 },
  // At peace and no more: allies (an `Alliance` is a `Peace`) may walk in each other's land in Civ2.
  atPeace = async () => {
    const { TreatyLevel, treatyLevel } = await import(
      '@civ-clone/base-diplomacy/lib/treatyLevel'
    );

    return (player: unknown, other: unknown): boolean =>
      treatyLevel(
        { interactionRegistry: defaultGame.interactions } as never,
        player as never,
        other as never
      ) === TreatyLevel.Peace;
  },
  // Whether a unit is one the treaty rules keep out: a land unit or a ship that fights, as base-unit-lifecycle's
  //  `treatyPartner` asks.
  keptOut = async () => {
    const { isA } = await import('@civ-clone/core-unit/traits'),
      { default: Land } = await import('@civ-clone/base-unit-type-land/Land'),
      { default: Naval } = await import(
        '@civ-clone/base-unit-type-naval/Naval'
      ),
      { default: NonCombatant } = await import(
        '@civ-clone/base-unit-trait-non-combatant/NonCombatant'
      );

    return (unit: any): boolean =>
      (isA(unit, Land) || isA(unit, Naval)) && !unit.hasTrait(NonCombatant);
  },
  // Contact made by a unit's step into the borders of a player its own has never met, none of whose units are near: a
  //  land unit's, and a ship's (civ-clone/web-renderer, Dom's rule: entering borders makes contact, by land or sea).
  //  Made here, in the game as it ended, between two players who still haven't met: Civ1 remembers who has, so a pair
  //  can't be made strangers again. `null` where none are left, or the map has no such place.
  meetings = async (): Promise<{
    land: boolean | null;
    sea: boolean | null;
  }> => {
    const { holderOf } = await import('@civ-clone/core-territory/TileOwner'),
      { Move } = await import('@civ-clone/library-unit/Actions'),
      { default: Contact } = await import(
        '@civ-clone/base-diplomacy-interaction-contact/Contact'
      ),
      { Sail, Warrior } = await import('@civ-clone/library-unit/Units'),
      between = (one: any, other: any): any[] =>
        defaultGame.interactions.getByPlayers(one, other) as any[],
      met = (one: any, other: any): boolean =>
        between(one, other).some((found) => found instanceof Contact),
      step = (UnitType: any, water: boolean): boolean | null => {
        const map = defaultGame.cities.entries()[0]!.tile().map() as any;

        for (const to of map.entries()) {
          const holder = holderOf(to);

          if (
            holder === null ||
            to.isWater() !== water ||
            defaultGame.cities.getByTile(to) !== null
          ) {
            continue;
          }

          const from = to
              .getNeighbours()
              .find(
                (tile: any) =>
                  tile.isWater() === water &&
                  holderOf(tile) === null &&
                  defaultGame.units.getByTile(tile).length === 0
              ),
            player = defaultGame.players
              .entries()
              .find(
                (candidate: any) =>
                  candidate !== holder &&
                  !met(candidate, holder) &&
                  defaultGame.cities.getByPlayer(candidate).length > 0
              ) as any,
            near = [to, ...to.getNeighbours()];

          if (
            from === undefined ||
            player === undefined ||
            near.some((tile: any) =>
              defaultGame.units
                .getByTile(tile)
                .some((unit: any) => unit.player() === holder)
            )
          ) {
            continue;
          }

          const unit = new UnitType(
            null,
            player,
            from,
            defaultGame.rules,
            defaultGame.transports
          );

          unit.moves().set(unit.movement().value());

          const move = unit
            .actions(to)
            .find((action: any) => action instanceof Move);

          if (move === undefined) {
            unit.destroy();

            continue;
          }

          move.perform();

          return unit.tile() === to && met(player, holder);
        }

        return null;
      };

    return { land: step(Warrior, false), sea: step(Sail, true) };
  },
  // What the page still has wrong of who holds what once the game has sent what it had waiting, as it plays on: it
  //  sends nothing while a turn's end is being handled.
  stillWrong = async (): Promise<string[]> => {
    let wrong: string[] = [];

    await until(() => {
      const held = holders();

      wrong = held.wrong.concat(held.unsent);

      return wrong.length === 0;
    }, 300);

    return wrong;
  },
  // Cities changing hands, after everything else is measured: one rival's city on tiles the first player knows passed to
  //  another rival, the next destroyed, and one of the player's own lost. How many were, and what the page then has
  //  wrong of who holds what.
  takings = async (): Promise<{ changed: number; wrong: string[] }> => {
    const owners = defaultGame.extension(
        extensionNamed('core-territory:owners')!
      ) as any,
      [human, ...others] = defaultGame.players.entries() as any[],
      known = defaultGame.playerWorlds
        .entries()
        .find((candidate: any) => candidate.player() === human) as any,
      inSight = (city: any): boolean =>
        !city.destroyed() &&
        owners.tilesOf(city).some((tile: any) => known.includes(tile)),
      taker = (player: any): any =>
        others.find(
          (other) =>
            other !== player && defaultGame.cities.getByPlayer(other).length > 0
        ),
      rivals = others
        .flatMap((player) => defaultGame.cities.getByPlayer(player))
        .filter(inSight),
      own = defaultGame.cities.getByPlayer(human).filter(inSight);
    let changed = 0;

    for (const [city, done] of [
      [own[0], (city: any) => city.transfer(taker(human))],
      [rivals[0], (city: any) => city.transfer(taker(city.player()))],
      [own[1] ?? rivals[1], (city: any) => city.destroy()],
    ] as [any, (city: any) => void][]) {
      if (city !== undefined && taker(city.player()) !== undefined) {
        done(city);
        changed++;
      }
    }

    return { changed, wrong: await stillWrong() };
  },
  // Units of a fighting kind standing on a treaty partner's held land: there when peace was made, or a border grew
  //  over them, as the rules allow. Said, not checked.
  inPartnersLand = async (): Promise<number> => {
    const { holderOf } = await import('@civ-clone/core-territory/TileOwner'),
      fights = await keptOut(),
      peace = await atPeace();

    return defaultGame.units.entries().filter((unit: any) => {
      const holder = unit.destroyed() ? null : holderOf(unit.tile());

      return (
        holder !== null &&
        holder !== unit.player() &&
        fights(unit) &&
        peace(unit.player(), holder)
      );
    }).length;
  },
  // What `culture()` measures a Library's culture with (plugin-culture#11), loaded as the game starts.
  probe: { Library?: any; CityYield?: any; Culture?: any } = {},
  // The culture a Library would add to a standing city without one: put in, measured, taken out again.
  libraryCulture = (): number | null => {
    const { Library, CityYield, Culture } = probe;

    if (Library === undefined) {
      return null;
    }

    const city = defaultGame.cities
      .entries()
      .find(
        (candidate: any) =>
          !candidate.destroyed() &&
          !defaultGame.cityImprovements
            .getByCity(candidate)
            .some((improvement) => improvement instanceof Library)
      );

    if (city === undefined) {
      return null;
    }

    const cultureOf = (): number =>
        defaultGame.rules
          .process(CityYield, city, [])
          .flat()
          .filter((value: any) => value instanceof Culture)
          .reduce((sum: number, value: any) => sum + value.value(), 0),
      before = cultureOf(),
      library = new Library(city, defaultGame.rules);

    defaultGame.cityImprovements.register(library);

    try {
      return cultureOf() - before;
    } finally {
      defaultGame.cityImprovements.unregister(library);
    }
  },
  // What `cultureReligion()` reads Religion's state with (plugin-culture#12), loaded as a game with Religion starts.
  religionProbe: {
    stateOf?: any;
    FoundedReligion?: any;
    Pantheon?: any;
    HeldBelief?: any;
    Shrine?: any;
    Temple?: any;
  } = {},
  // The culture each of the glue's beliefs makes, read through Religion's own state (plugin-culture#24), as the holy
  //  city's is: a city of a player with no pantheon is given an Ancestor Tales pantheon and a Shrine, and a religion
  //  holding Temple Chants that it follows and a Temple, each measured by what its rule adds and then taken away again.
  //  `null` where no city can be measured.
  beliefCulture = (
    state: any
  ): {
    ancestorTales: { without: number; with: number } | null;
    templeChants: { without: number; with: number } | null;
  } | null => {
    const { FoundedReligion, Pantheon, HeldBelief, Shrine, Temple } =
        religionProbe,
      ancestorTales = defaultGame.classes.get('AncestorTalesBelief'),
      templeChants = defaultGame.classes.get('TempleChantsBelief');

    if (state === null || ancestorTales === null || templeChants === null) {
      return null;
    }

    const cultureFrom = (city: any, provider: string): number =>
        defaultGame.rules
          .process(probe.CityYield, city, [])
          .flat()
          .flatMap((value: any) => value.values())
          .filter(([, from]: [number, string]) => from === provider)
          .reduce((sum: number, [value]: [number, string]) => sum + value, 0),
      // `Building` stood in `city` while `measure` runs, where it has none.
      withBuilding = <T>(city: any, Building: any, measure: () => T): T => {
        const built = defaultGame.cityImprovements
          .getByCity(city)
          .some((improvement: any) => improvement instanceof Building)
          ? null
          : new Building(city, defaultGame.rules);

        if (built !== null) {
          defaultGame.cityImprovements.register(built);
        }

        try {
          return measure();
        } finally {
          if (built !== null) {
            defaultGame.cityImprovements.unregister(built);
          }
        }
      },
      cities = defaultGame.cities
        .entries()
        .filter((city: any) => !city.destroyed()),
      // A player whose pantheon isn't on Ancestor Tales, none if any has none; a city not following a religion that
      //  holds Temple Chants. Each measured without the belief and with it, so neither reads as already given.
      lacking =
        cities.find((city: any) => state.belief(city.player()) === null) ??
        cities.find(
          (city: any) => state.belief(city.player()) !== ancestorTales
        ),
      [Religion] = registry('core-religion:religions'),
      unfollowed = cities.find(
        (city: any) => !state.holds(state.majority(city), templeChants)
      );

    return {
      ancestorTales:
        lacking === undefined
          ? null
          : withBuilding(lacking, Shrine, () => {
              const pantheons = state.pantheons(),
                own = pantheons.byPlayer(lacking.player()),
                made = new Pantheon(
                  lacking.player(),
                  ancestorTales,
                  0,
                  pantheons
                );

              // Its own pantheon set aside while it's measured on Ancestor Tales.
              if (own !== null) {
                pantheons.unregister(own);
              }

              try {
                const without = cultureFrom(
                  lacking,
                  'culture-religion:ancestor-tales'
                );

                pantheons.register(made);

                try {
                  return {
                    without,
                    with: cultureFrom(
                      lacking,
                      'culture-religion:ancestor-tales'
                    ),
                  };
                } finally {
                  pantheons.unregister(made);
                }
              } finally {
                if (own !== null) {
                  pantheons.register(own);
                }
              }
            }),
      templeChants:
        unfollowed === undefined || Religion === undefined
          ? null
          : withBuilding(unfollowed, Temple, () => {
              const founded = state.founded(),
                held = state.heldBeliefs(),
                made = new FoundedReligion(
                  Religion,
                  unfollowed.player(),
                  unfollowed,
                  0,
                  founded
                ),
                belief = new HeldBelief(made, templeChants, held),
                without = cultureFrom(
                  unfollowed,
                  'culture-religion:temple-chants'
                );

              founded.register(made);
              held.register(belief);

              // Outweighing every other religion there, so the city follows it.
              const pressure = state
                .pressures()
                .add(unfollowed, made, 1_000_000);

              try {
                return {
                  without,
                  with: cultureFrom(
                    unfollowed,
                    'culture-religion:temple-chants'
                  ),
                };
              } finally {
                state.pressures().unregister(pressure);
                held.unregister(belief);
                founded.unregister(made);
              }
            }),
    };
  },
  // The glue's beliefs held in the game, for a save to be checked against once loaded (plugin-culture#24): each
  //  pantheon on Ancestor Tales and each religion holding Temple Chants, by its player's place among the players.
  glueBeliefsHeld = (): string[] => {
    const players = defaultGame.players.entries(),
      at = (player: any): number => players.indexOf(player);

    return [
      ...registry('core-religion:pantheons')
        .filter(
          (pantheon: any) =>
            typeNameOf(pantheon.belief()) === 'AncestorTalesBelief'
        )
        .map((pantheon: any) => `AncestorTales:${at(pantheon.player())}`),
      ...registry('core-religion:held-beliefs')
        .filter(
          (held: any) => typeNameOf(held.belief()) === 'TempleChantsBelief'
        )
        .map(
          (held: any) =>
            `TempleChants:${at(held.religion().founder())}:${typeNameOf(
              held.religion().religion()
            )}`
        ),
    ].sort();
  },
  // Before a game with Religion too is saved (plugin-culture#24): a player with no pantheon is given one on Ancestor
  //  Tales, and, where no religion holds it, a religion founded in their city is given Temple Chants, so the save has
  //  both to be loaded, whatever the computer players chose.
  holdGlueBeliefs = (): void => {
    const { FoundedReligion, Pantheon, HeldBelief, stateOf } = religionProbe,
      state = stateOf?.(defaultGame) ?? null,
      ancestorTales = defaultGame.classes.get('AncestorTalesBelief'),
      templeChants = defaultGame.classes.get('TempleChantsBelief');

    if (state === null || ancestorTales === null || templeChants === null) {
      return;
    }

    const cities = defaultGame.cities
      .entries()
      .filter((city: any) => !city.destroyed());

    if (state.pantheons().byBelief(ancestorTales).length === 0) {
      const city = cities.find(
        (candidate: any) => state.belief(candidate.player()) === null
      );

      if (city !== undefined) {
        state
          .pantheons()
          .register(
            new Pantheon(city.player(), ancestorTales, turns, state.pantheons())
          );
      }
    }

    if (!state.heldBeliefs().isHeld(templeChants)) {
      const founded = state.founded(),
        [religion] = founded.entries(),
        [Religion] = registry('core-religion:religions'),
        city = cities[0],
        holding =
          religion ??
          (city === undefined || Religion === undefined
            ? null
            : new FoundedReligion(
                Religion,
                city.player(),
                city,
                turns,
                founded
              ));

      if (holding !== null) {
        if (religion === undefined) {
          founded.register(holding);
        }

        state
          .heldBeliefs()
          .register(new HeldBelief(holding, templeChants, state.heldBeliefs()));
      }
    }
  },
  // Culture and Religion together: whether the glue package's rules and beliefs are in the game, whether computer
  //  players weigh its beliefs, and the culture a holy city makes of its own. A city is made a holy city for the
  //  measure, as few religions are founded in a short game, and then each holy city founded in play is measured too.
  cultureReligion = () => {
    const { stateOf, FoundedReligion } = religionProbe,
      state = stateOf?.(defaultGame) ?? null,
      names = (extension: string): string[] =>
        registry(extension).map((belief: any) => typeNameOf(belief)),
      player = defaultGame.players.entries()[0],
      ancestorTales = defaultGame.classes.get('AncestorTalesBelief'),
      templeChants = defaultGame.classes.get('TempleChantsBelief'),
      holyCulture = (city: any): number =>
        defaultGame.rules
          .process(probe.CityYield, city, [])
          .flat()
          .flatMap((value: any) => value.values())
          .filter(
            ([, provider]: [number, string]) =>
              provider === 'culture-religion:holy-city'
          )
          .reduce((sum: number, [value]: [number, string]) => sum + value, 0),
      measured = (): number | null => {
        if (state === null) {
          return null;
        }

        const founded = state.founded(),
          city = defaultGame.cities
            .entries()
            .find(
              (candidate: any) =>
                !candidate.destroyed() &&
                !founded
                  .entries()
                  .some((other: any) => other.holyCity() === candidate)
            ),
          [Religion] = registry('core-religion:religions');

        if (city === undefined || Religion === undefined) {
          return null;
        }

        const made = new FoundedReligion(
            Religion,
            city.player(),
            city,
            0,
            founded
          ),
          before = holyCulture(city);

        founded.register(made);

        try {
          return holyCulture(city) - before;
        } finally {
          founded.unregister(made);
        }
      };

    return {
      rules: defaultGame.rules
        .entries()
        .filter((rule) => /^culture-religion:/.test(rule.id() ?? '')).length,
      offered:
        names('core-religion:pantheon-beliefs').includes(
          'AncestorTalesBelief'
        ) &&
        names('core-religion:religion-beliefs').includes('TempleChantsBelief'),
      weights:
        state === null || ancestorTales === null || templeChants === null
          ? null
          : [
              state.beliefWeight(ancestorTales, player) ===
                (defaultGame.cityImprovements
                  .entries()
                  .some(
                    (improvement: any) =>
                      !improvement.city().destroyed() &&
                      improvement.city().player() === player &&
                      typeNameOf(improvement.constructor as never) === 'Shrine'
                  )
                  ? 1.25
                  : 0.75),
              state.beliefWeight(templeChants, player),
            ],
      holyCityCulture: measured(),
      beliefCulture: beliefCulture(state),
      holyCitiesFounded:
        state === null
          ? []
          : state
              .founded()
              .entries()
              // Not a city destroyed, nor one a Great Prophet has extinguished.
              .filter((founded: any) => state.holyCityOf(founded) !== null)
              .map((founded: any) => holyCulture(founded.holyCity())),
    };
  },
  countChanges = async (): Promise<void> => {
    probe.Library = (
      await import('@civ-clone/base-city-improvement-library/Library')
    ).default;
    probe.CityYield = (
      await import('@civ-clone/core-city/Rules/Yield')
    ).default;
    probe.Culture = (
      await import('@civ-clone/base-yield-culture/Culture')
    ).default;

    if (ALSO.includes('religion')) {
      religionProbe.stateOf = (
        await import('@civ-clone/religion/lib/state')
      ).stateOf;
      religionProbe.FoundedReligion = (
        await import('@civ-clone/core-religion/FoundedReligion')
      ).default;
      // For the glue's beliefs, forced as a holy city is (plugin-culture#24).
      religionProbe.Pantheon = (
        await import('@civ-clone/core-religion/Pantheon')
      ).default;
      religionProbe.HeldBelief = (
        await import('@civ-clone/core-religion/HeldBelief')
      ).default;
      religionProbe.Shrine = (
        await import('@civ-clone/religion/Shrine')
      ).default;
      religionProbe.Temple = (
        await import('@civ-clone/base-city-improvement-temple/Temple')
      ).default;
    }

    const { default: Effect } = await import('@civ-clone/core-rule/Effect'),
      { default: Captured } = await import(
        '@civ-clone/core-city/Rules/Captured'
      ),
      { default: Destroyed } = await import(
        '@civ-clone/core-city/Rules/Destroyed'
      ),
      { default: Transferred } = await import(
        '@civ-clone/core-city/Rules/Transferred'
      );

    const { default: Moved } = await import('@civ-clone/core-unit/Rules/Moved'),
      { holderOf } = await import('@civ-clone/core-territory/TileOwner'),
      fights = await keptOut(),
      peace = await atPeace();

    const { default: Priority } = await import('@civ-clone/core-rule/Priority'),
      { default: Contact } = await import(
        '@civ-clone/base-diplomacy-interaction-contact/Contact'
      ),
      met = (player: unknown): Set<unknown> =>
        new Set(
          defaultGame.players
            .entries()
            .filter(
              (other: unknown) =>
                other !== player &&
                defaultGame.interactions
                  .getByPlayers(player as never, other as never)
                  .some(
                    (interaction: unknown) => interaction instanceof Contact
                  )
            )
        ),
      before = new WeakMap<object, Set<unknown>>();

    defaultGame.rules.register(
      // Before any rule that makes contact, and after them all.
      new Moved(
        'culture-integration:unit/moved/contact-before',
        new Priority(0),
        new Effect((unit: any): void => {
          before.set(unit, met(unit.player()));
        })
      ),
      new Moved(
        'culture-integration:unit/moved/contact-after',
        new Priority(100000),
        new Effect((unit: any): void => {
          const known = before.get(unit);

          before.delete(unit);

          if (known === undefined || unit.destroyed()) {
            return;
          }

          const around = [unit.tile(), ...unit.tile().getNeighbours()];

          met(unit.player()).forEach((other: unknown) => {
            if (
              !known.has(other) &&
              around.some(
                (tile: unknown) => holderOf(tile as never) === other
              ) &&
              !around.some((tile: unknown) =>
                defaultGame.units
                  .getByTile(tile as never)
                  .some((found: any) => found.player() === other)
              )
            ) {
              contacts.territory++;
            }
          });
        })
      )
    );

    defaultGame.rules.register(
      new Moved(
        'culture-integration:unit/moved/borders',
        new Effect((unit: any, action: any): void => {
          const from = action.from?.(),
            to = action.to?.();

          if (!from || !to || from === to || !fights(unit)) {
            return;
          }

          const [left, entered] = [holderOf(from), holderOf(to)],
            partnerOf = (holder: unknown) =>
              holder !== null &&
              holder !== unit.player() &&
              peace(unit.player(), holder);

          if (partnerOf(entered) && left !== entered && to === unit.tile()) {
            borders.trespasses.push(
              `${typeNameOf(unit.constructor as never)} ${where(from)}->${where(
                to
              )}`
            );
          }

          if (partnerOf(left) && entered !== left) {
            borders.walkedOut++;
          }
        })
      ),
      new Captured(
        'culture-integration:city/captured/count',
        new Effect(() => void changes.captured++)
      ),
      new Destroyed(
        'culture-integration:city/destroyed/count',
        new Effect(() => void changes.destroyed++)
      ),
      new Transferred(
        'culture-integration:city/transferred/count',
        new Effect(() => void changes.transferred++)
      )
    );
  },
  addOnErrors = (): string[] =>
    logged.filter((line) => /culture|territor|TileOwner/i.test(line));

const withoutCulture = {
  ...pluginSets,
  addOns: pluginSets.addOns.filter(({ id }) => id !== 'culture'),
};

new Game(
  transport,
  pluginsFrom(
    (scenario === 'load-missing' ? withoutCulture : pluginSets) as never
  )
);

(async (): Promise<void> => {
  receivers.get('setOption')!({ name: 'automateLocalPlayer', value: true });

  if (scenario === 'plain' || scenario === 'ticked') {
    const offered = await ask('pluginSets', []);

    await ask('choosePluginSet', {
      id: SET,
      addOns: scenario === 'ticked' ? ['culture', ...ALSO] : ALSO,
    });
    await countChanges();

    Object.entries({
      width: 40,
      // Even, as a staggered isometric world (the Civ2 sets') must be to wrap north to south.
      height: 26,
      difficulty: 'Chieftain',
      seats: SEATS,
    }).forEach(([option, value]) =>
      receivers.get('setOption')!({ name: option, value })
    );

    receivers.get('start')!(null);

    if (!(await until(() => turns >= TURNS))) {
      throw new Error(
        `the game never reached turn ${TURNS}: ${JSON.stringify({
          turn: turns,
          aiFailures,
          workerErrors: workerErrors(),
        })}`
      );
    }

    // Measured before the glue's beliefs are made sure of for the save, which could give the only player without a
    //  pantheon one, or every city Temple Chants (plugin-culture#24).
    const played = culture();

    if (scenario === 'ticked' && ALSO.includes('religion')) {
      holdGlueBeliefs();
    }

    const written = saved();

    writeFileSync(file, JSON.stringify(written));

    const held = scenario === 'ticked' ? holders() : null;

    const result = {
      set: SET,
      offered: (offered.addOns ?? []).map(({ id }: { id: string }) => id),
      offeredFor:
        pluginSets.addOns.find(({ id }) => id === 'culture')?.sets ?? [],
      present: present(),
      culture: played,
      territorySent: territorySent(),
      territorySentUnseen: territorySentUnseen(),
      territoryUnsent: territoryUnsent(),
      holders: held,
      meetings: scenario === 'ticked' ? await meetings() : null,
      turnsPlayed: turns,
      players: defaultGame.players
        .entries()
        .filter((player) => defaultGame.cities.getByPlayer(player).length > 0)
        .length,
      addOns: written.addOns ?? null,
      also: written.also ?? [],
      glueBeliefs: glueBeliefsHeld(),
      inManifest: written.engine.plugins['@civ-clone/culture'] ?? null,
      saved: Object.keys(written.registries).filter((name) =>
        /^(core-territory|base-yield-culture|culture):/.test(name)
      ),
      uiPackages: (() => {
        const data = sent.find(({ channel }) => channel === 'gameData')?.data;

        return data?.objects?.[data.hierarchy?.['#ref']]?.uiPackages ?? null;
      })(),
      workerErrors: workerErrors(),
      addOnErrors: addOnErrors(),
      changes,
      borders: { ...borders, inPartnersLand: await inPartnersLand() },
      aiFailures,
      standing: standing(),
    };

    // Last, and of the game as it was, as it plays on meanwhile.
    const then = structuredClone(result);

    report(held === null ? then : { ...then, holders: await sentSince(held) });

    return;
  }

  const read = JSON.parse(readFileSync(file, 'utf8'));

  let loadedAs: ReturnType<typeof culture> | null = null;

  // And the glue's beliefs held as it loads (plugin-culture#24), before anyone can choose another.
  let glueLoaded: string[] | null = null;

  onLoaded = () => {
    loadedAs ??= culture();
    glueLoaded ??= glueBeliefsHeld();
  };

  receivers.get('load')!({ data: JSON.stringify(read) });

  await until(loadFinished);

  const failure = loadFailure();

  if (failure !== null) {
    report({ failure, present: present() });

    return;
  }

  const glueBeliefsAtLoad = glueLoaded ?? glueBeliefsHeld(),
    atLoad = loadedAs ?? culture(),
    turnsAtLoad = turns,
    playedOn = await until(() => turns >= turnsAtLoad + 5);

  report({
    failure,
    playedOn,
    present: present(),
    glueBeliefsAtLoad,
    atLoad,
    later: culture(),
    stillWrong: present().monument ? await stillWrong() : null,
    workerErrors: workerErrors(),
    addOnErrors: addOnErrors(),
    aiFailures,
    takings: present().monument ? await takings() : null,
  });
})().catch((error: Error) => {
  process.stdout.write(
    `\n${JSON.stringify({ error: error.message, stack: error.stack })}\n`
  );
  process.exit(1);
});
