import {
  CATHEDRAL_CULTURE,
  COLOSSEUM_CULTURE,
  COURTHOUSE_CULTURE,
  GRAND_GALLERY_COST,
  GRAND_GALLERY_CULTURE,
  GRAND_MUSEUM_COST,
  GRAND_MUSEUM_CULTURE,
  HILLTOP_STATUE_COST,
  HILLTOP_STATUE_CULTURE,
  LIBRARY_CULTURE,
  MARBLE_TEMPLE_COST,
  MARBLE_TEMPLE_CULTURE,
  MONUMENT_COST,
  MONUMENT_CULTURE,
  MONUMENT_FROM_SIZE,
  MONUMENT_PRIORITY,
  PALACE_CULTURE,
  TEMPLE_CULTURE,
  UNIVERSITY_CULTURE,
  WONDER_CULTURE,
} from './numbers';
import { found, frontier, reveal, nextTile, yieldValue } from './lib/borders';
import BorderTileValue from './Rules/BorderTileValue';
import { opening, openHuts, outcomes } from './lib/huts';
import ActionPerformed from '@civ-clone/core-goody-hut/Rules/ActionPerformed';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import GoodyHutAction from '@civ-clone/core-goody-hut/Action';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import {
  GrandGallery,
  GrandMuseum,
  HilltopStatue,
  MarbleTemple,
} from '@civ-clone/base-wonder-culture/Wonders';
import Advance from '@civ-clone/core-science/Advance';
import Banking from '@civ-clone/base-science-advance-banking/Banking';
import {
  Requirement,
  Target,
  met,
  table,
} from '@civ-clone/core-requirement/Requirement';
import Build from '@civ-clone/core-city-build/Rules/Build';
import BuildMonument from './Strategies/BuildMonument';
import Colosseum from '@civ-clone/base-city-improvement-colosseum/Colosseum';
import Courthouse from '@civ-clone/base-city-improvement-courthouse/Courthouse';
import Democracy from '@civ-clone/base-science-advance-democracy/Democracy';
import Library from '@civ-clone/base-city-improvement-library/Library';
import Philosophy from '@civ-clone/base-science-advance-philosophy/Philosophy';
import Plastics from '@civ-clone/base-science-advance-plastics/Plastics';
import University from '@civ-clone/base-city-improvement-university/University';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { nextTileCost } from './lib/cost';
import BuildPriority from '@civ-clone/core-city-build/Rules/BuildPriority';
import CanBeWorked from '@civ-clone/core-city/Rules/CanBeWorked';
import CanFoundCity from '@civ-clone/core-city/Rules/CanFoundCity';
import TerrainWorkSite, {
  isRouteJob,
} from '@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite';
import Captured from '@civ-clone/core-city/Rules/Captured';
import Cathedral from '@civ-clone/base-city-improvement-cathedral/Cathedral';
import City from '@civ-clone/core-city/City';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import CityCreated from '@civ-clone/core-city/Rules/Created';
import CityDestroyed from '@civ-clone/core-city/Rules/Destroyed';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Culture from '@civ-clone/base-yield-culture/Culture';
import Description from '@civ-clone/core-rule/Description';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import { High, Low } from '@civ-clone/core-rule/Priorities';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import InteractionCreated from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
import Interaction from '@civ-clone/core-diplomacy/Interaction';
import MakesContact from '@civ-clone/library-diplomacy/Rules/Unit/MakesContact';
import Monument from '@civ-clone/base-city-improvement-monument/Monument';
import Palace from '@civ-clone/base-city-improvement-palace/Palace';
import Player from '@civ-clone/core-player/Player';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import Tile from '@civ-clone/core-world/Tile';
import TileReassigned from '@civ-clone/core-city/Rules/TileReassigned';
import Transferred from '@civ-clone/core-city/Rules/Transferred';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-yield/Yield';
import { buildCost } from '@civ-clone/core-city-build/Rules/BuildCost';
import { cultureStores } from '@civ-clone/base-yield-culture/CultureStore';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { tileOwners } from '@civ-clone/core-territory/TileOwner';
import { TilesBought, buyTile, goldTreasury } from './lib/purchases';
import BuyTile from './PlayerActions/BuyTile';
import {
  ForcedSpecialists,
  forcing,
  forgetForced,
  recordForced,
  wantsTile,
  workClaimed,
} from './lib/specialists';
import Grow from '@civ-clone/core-city-growth/Rules/Grow';
import CityGrowth from '@civ-clone/core-city-growth/CityGrowth';
import Specialist from '@civ-clone/core-city/Specialist';
import { recordPurchase } from './lib/purchaseLog';
import BuyTileStrategy from './Strategies/BuyTileStrategy';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import PlayerActionRule from '@civ-clone/core-player/Rules/Action';

type ImprovementType = typeof CityImprovement;

/** The Wonders of culture (plugin-culture#11): each with its cost, its culture, and the advance it needs. */
const wonders: [typeof Wonder, number, number, typeof Advance][] = [
  [MarbleTemple, MARBLE_TEMPLE_COST, MARBLE_TEMPLE_CULTURE, Philosophy],
  [GrandGallery, GRAND_GALLERY_COST, GRAND_GALLERY_CULTURE, Banking],
  [GrandMuseum, GRAND_MUSEUM_COST, GRAND_MUSEUM_CULTURE, Democracy],
  [HilltopStatue, HILLTOP_STATUE_COST, HILLTOP_STATUE_CULTURE, Plastics],
];
export const cultureWonders: (typeof Wonder)[] = wonders.map(
  ([WonderType]) => WonderType
);

/** The advance each Wonder of culture needs, as `game.requirements` entries. */
export const requiresAdvance: Requirement[] = table(
  'culture:city/build/requires-advance',
  'requires',
  wonders.map(([WonderType, , , AdvanceType]) => [WonderType, AdvanceType])
);

// Each game's cities' room to grow, by the game, for what reads it outside the rules: the data the client is sent.
const growthOf = new WeakMap<Game, Map<City, boolean>>();

/**
 * Whether `city` has a tile it could grow into, as of the start of its player's turn, without searching for one: the
 *  search is done once a turn, not each time the city is sent. `null` before its first turn.
 */
export const canGrow = (city: City, game: Game = defaultGame): boolean | null =>
  growthOf.get(game)?.get(city) ?? null;

/** The culture rules of the tickable Culture add-on, and its computer players' strategy, in `game`. */
export const register = (game: Game): void => {
  const owners = game.extension(tileOwners),
    // The Wonders of culture in `city`'s, not counted among its other Wonders.
    otherWonders = (city: City): number =>
      game.wonders
        .getByCity(city)
        .filter(
          (wonder): boolean =>
            !cultureWonders.some((WonderType) => wonder instanceof WonderType)
        ).length,
    has = (city: City, Improvement: ImprovementType): boolean =>
      game.cityImprovements
        .getByCity(city)
        .some((improvement): boolean => improvement instanceof Improvement),
    // A building's culture, with its line in the Civilopedia.
    buildingCulture = (
      Improvement: ImprovementType,
      value: number,
      name: string
    ): CityYield =>
      new CityYield(
        `culture:city/yield/${name}`,
        new Criterion((city: City): boolean => has(city, Improvement)),
        new Effect((): Yield => new Culture(value, `culture:${name}`)),
        new Description({
          type: 'city_yield',
          subject: Improvement,
          yield: Culture,
          value,
        })
      ),
    // Every tile worked by a city whose player doesn't hold it, other than a city's own, stops being worked, and its
    //  city chooses another, as one a rival's unit stands on does: a city works only its player's territory, as in
    //  Civilization V. A citizen its rules make a specialist instead, for want of a tile, is Culture's doing, to be put
    //  back to work when its borders take in a tile (`workClaimed`).
    releaseHeldTiles = (): void =>
      game.workedTiles
        .entries()
        .filter(
          (workedTile): boolean =>
            workedTile.tile() !== workedTile.city().tile() &&
            owners.ownerOf(workedTile.tile()) !== workedTile.city().player()
        )
        .forEach((workedTile): void => {
          game.workedTiles.unregister(workedTile);

          forcing(game, workedTile.city(), (): void => {
            game.rules.process(
              TileReassigned,
              workedTile.city(),
              workedTile.tile()
            );
          });
        }),
    // Has a city's tiles sent again: one taken takes its tiles, which stay its own, so nothing else says they're another
    //  player's now.
    changedHands = (city: City): void =>
      owners
        .tilesOf(city)
        .forEach((tile) => game.engine.emit('territory:changed', tile)),
    // A city that holds no tile holds its first: one founded before the game had territory, as one loaded from a save
    //  made before Culture was ticked would be, if a set could add it.
    ensureFounded = (city: City): void => {
      if (owners.tilesOf(city).length === 0) {
        foundCity(city);
      }
    },
    // The city buys the next tile it would hold, if its culture covers it: one a turn, as in Civilization V.
    grow = (city: City): void => {
      const store = game.extension(cultureStores).forCity(city),
        cost = nextTileCost(game, city);

      if (store.value() < cost) {
        return;
      }

      const tile = nextTile(game, city);

      if (tile === null) {
        return;
      }

      store.spend(cost);
      owners.claim(tile, city);
      reveal(game, city.player(), [tile]);
      workClaimed(game, city, tile);
    },
    // A city holds its first tiles, and opens any hut on them.
    foundCity = (city: City): void => {
      found(game, city);
      reveal(game, city.player(), owners.tilesOf(city));
      openHuts(game, city, owners.tilesOf(city), isBarbarian);
    },
    // Whether each city has a tile it could grow into, as of the start of its player's turn: what the page is told.
    canGrow = new Map<City, boolean>(),
    // Each growing city's specialists before its rules place its new citizen.
    growing = new Map<City, Specialist[]>(),
    // A city buys a tile with gold: its player sees it, and a hut on it opens for them. One it can't buy (its price
    //  has changed since the player was shown it, or their gold has gone) is told (`culture:tile-not-bought`).
    buy = (city: City, tile: Tile, cost: number | null): boolean => {
      const before = goldTreasury(game, city.player())?.value() ?? 0;
      // What the purchase took, before a hut on the tile gives any gold back.
      let spent = 0;

      const paid = buyTile(game, city, tile, cost, (city, tile) => {
        spent = before - (goldTreasury(game, city.player())?.value() ?? 0);
        reveal(game, city.player(), [tile]);
        workClaimed(game, city, tile);
        openHuts(game, city, [tile], isBarbarian);
      });

      if (paid === null) {
        game.engine.emit('culture:tile-not-bought', city, tile);

        return false;
      }

      recordPurchase(game, { city, tile, cost: paid, spent });

      return true;
    };

  game.availableCityBuildItems.register(Monument, ...cultureWonders);
  // Each Wonder of culture needs its advance: a rule each, and the Civilopedia says so.
  game.requirements.add(
    (entry: Requirement): Build[] =>
      entry.relation !== 'requires'
        ? []
        : [
            new Build(
              entry.id,
              entry.subject,
              new Criterion(
                (city: City, BuildItem: unknown): boolean =>
                  BuildItem === entry.subject
              ),
              new Effect(
                (city: City) =>
                  new Criterion((): boolean =>
                    met(entry, (target: Target): boolean =>
                      game.playerResearch
                        .getBy('player', city.player())
                        .some((research) =>
                          research.completed(target as typeof Advance)
                        )
                    )
                  )
              )
            ),
          ],
    ...requiresAdvance
  );
  game.classes.register(
    Monument,
    TilesBought,
    ForcedSpecialists,
    ...cultureWonders
  );

  game.rules.register(
    // What a tile is worth to a city, as it chooses which to hold or buy: the yield it would get from working it.
    new BorderTileValue(
      'culture:border/value/yield',
      new Effect((city: City, tile: Tile): number => yieldValue(city, tile))
    ),
    // Buying a tile with gold (as in Civilization V): offered in each of a player's cities, whatever it could buy, so a
    //  purchase the page asks for always reaches `buy`, which says why one it refuses wasn't made.
    new PlayerActionRule(
      'culture:player/action/buy-tile',
      new Effect((player: Player): PlayerAction[] =>
        game.cities
          .getByPlayer(player)
          .map((city) => new BuyTile(player, city, buy))
      )
    ),
    // A city holds its own tile and those beside it as it is founded: first, before a set's rules give its citizen a
    //  tile to work, which it may only take from the city's territory.
    new CityCreated(
      'culture:city/created/territory',
      new High(),
      new Effect((city: City): void => {
        found(game, city);
        releaseHeldTiles();
      })
    ),
    // And opens any hut on them: last, once the city is whole, as what tells its player of the hut sends the city.
    new CityCreated(
      'culture:city/created/huts',
      new Low(),
      new Effect((city: City): void => {
        reveal(game, city.player(), owners.tilesOf(city));
        openHuts(game, city, owners.tilesOf(city), isBarbarian);
      })
    ),
    // A city that grows while tiles round it are kept from it by Culture alone, and whose rules make its new citizen a
    //  specialist, has had one forced on it by Culture too: first, what it had before the set's rules place the
    //  citizen, and last, what they made.
    new Grow(
      'culture:city/grow/before',
      new High(),
      new Effect((cityGrowth: CityGrowth): void => {
        growing.set(
          cityGrowth.city(),
          game.specialists.getByCity(cityGrowth.city())
        );
      })
    ),
    new Grow(
      'culture:city/grow/forced-specialists',
      new Low(),
      new Effect((cityGrowth: CityGrowth): void => {
        const city = cityGrowth.city(),
          before = growing.get(city);

        growing.delete(city);

        if (before !== undefined && wantsTile(game, city)) {
          recordForced(game, city, before);
        }
      })
    ),
    // A city gone holds nothing.
    new CityDestroyed(
      'culture:city/destroyed/territory',
      new Effect((city: City): void => {
        owners.releaseCity(city);
        canGrow.delete(city);
        forgetForced(game, city);
      })
    ),
    // A city taken takes its tiles to its new player: the old player's cities stop working them, and it stops working
    //  any of theirs. First, before a set's rules give its citizens tiles to work, so they can take the ones freed.
    new Captured(
      'culture:city/captured/territory',
      new High(),
      new Effect((city: City): void => {
        releaseHeldTiles();
        changedHands(city);
        // Its tiles are its new player's, on their map at once with those beside them: before the set's rules give its citizens tiles.
        if (!city.destroyed()) {
          reveal(game, city.player(), owners.tilesOf(city));
        }
      })
    ),
    // And so does one that changes hands otherwise, in a civil war.
    new Transferred(
      'culture:city/transferred/territory',
      new High(),
      new Effect((city: City): void => {
        releaseHeldTiles();
        changedHands(city);
        // Its tiles are its new player's, on their map at once with those beside them: before the set's rules give its citizens tiles.
        if (!city.destroyed()) {
          reveal(game, city.player(), owners.tilesOf(city));
        }
      })
    ),
    // At the start of each of their turns, each of a player's cities buys a tile with its culture, if it has enough.
    new TurnStart(
      'culture:player/turn-start/borders',
      new Effect((player: Player): void => {
        const cities = game.cities.getByPlayer(player);

        // Every player's standing cities, not only this player's (the registry keeps those destroyed): a city of a
        //  save made before Culture was ticked holds nothing yet, and its tiles would otherwise be released below,
        //  as no one's.
        game.cities
          .entries()
          .filter((city) => !city.destroyed())
          .forEach((city) => ensureFounded(city));
        cities.forEach((city) => grow(city));
        // Every tile their cities hold, and those beside them, are on their map: any still unseen are seen now.
        cities.forEach((city) => reveal(game, player, owners.tilesOf(city)));
        // A hut still standing in this player's borders opens for them: one taken in before huts opened, in a save
        //  from then.
        game.goodyHuts.entries().forEach((goodyHut): void => {
          const city = owners.cityOf(goodyHut.tile());

          if (city !== null && city.player() === player) {
            openHuts(game, city, [goodyHut.tile()], isBarbarian);
          }
        });
        // However a tile came to be held by another player, none of theirs stays worked by these cities.
        releaseHeldTiles();
        cities.forEach((city) =>
          canGrow.set(city, frontier(game, city).length > 0)
        );
      })
    ),
    // A hut a city's borders take in opens for its player (plugin-culture#10): what it gave is kept, to be told.
    new ActionPerformed(
      'culture:goody-hut/action-performed/claimed',
      new Criterion((goodyHut: GoodyHut): boolean => opening.has(goodyHut)),
      new Effect((goodyHut: GoodyHut, action: GoodyHutAction): void => {
        outcomes.set(goodyHut, action);
      })
    ),
    // A unit that stands in or beside another player's borders makes contact with them, as one beside their units
    //  does (plugin-culture#13, as in Civilization V): the set's own contact rules make it, whoever asks.
    new MakesContact(
      'culture:unit/makes-contact/territory',
      new Effect((unit: Unit): Player[] =>
        Array.from(
          new Set(
            [unit.tile(), ...unit.tile().getNeighbours()]
              .map((tile: Tile): Player | null => owners.ownerOf(tile))
              .filter(
                (holder: Player | null): holder is Player =>
                  holder !== null && holder !== unit.player()
              )
          )
        )
      )
    ),
    // Two who meet can name each other on the tiles they hold (`holderMet`), so those are sent again.
    new InteractionCreated(
      'culture:interaction/created/met',
      new Criterion(
        (interaction: Interaction): boolean => interaction instanceof Contact
      ),
      new Effect((interaction: Interaction): void =>
        interaction
          .players()
          .flatMap((player) => game.cities.getByPlayer(player))
          .forEach(changedHands)
      )
    ),
    // A city works only tiles its player holds, any of its cities' (Civilization V), and its own.
    new CanBeWorked(
      'culture:city/can-be-worked/territory',
      new Effect(
        (tile: Tile, city: City): boolean =>
          tile === city.tile() || owners.ownerOf(tile) === city.player()
      )
    ),

    // No city is founded on a tile another player holds (civ-clone/web-renderer#1973): Settlers, a hut's tribe, and the
    //  computer players' choice of site all ask.
    new CanFoundCity(
      'culture:city/can-found-city/territory',
      new Effect((tile: Tile, player: Player): boolean => {
        const holder = owners.ownerOf(tile);

        return holder === null || holder === player;
      })
    ),

    // A worker working of its own accord (a computer player's, or a player's on Automate) works only tiles its player
    //  holds (civ-clone/plugin-culture#26), apart from roads and railroads, which it builds wherever connections need
    //  them. A player's own orders are unrestricted.
    new TerrainWorkSite(
      'culture:unit/terrain-work-site/territory',
      new Effect(
        (tile: Tile, player: Player, job: string): boolean =>
          isRouteJob(job) || owners.ownerOf(tile) === player
      )
    ),

    // The Monument: any city can build it.
    ...buildCost(Monument, MONUMENT_COST, 'culture:city/build-cost'),
    // The Wonders of culture: what each costs. Each is offered once its player knows its advance (`requiresAdvance`),
    //  and built once in the world, as the sets' Wonders are, by the sets' own rules for any Wonder.
    ...wonders.flatMap(([WonderType, cost]) =>
      buildCost(WonderType, cost, 'culture:city/build-cost')
    ),
    new BuildPriority(
      'culture:city/build-priority/monument',
      new Criterion(
        (cityBuild: CityBuild, BuildItem: unknown): boolean =>
          BuildItem === Monument &&
          game.cityGrowth.getByCity(cityBuild.city()).size() >=
            MONUMENT_FROM_SIZE
      ),
      new Effect((): number => MONUMENT_PRIORITY)
    ),

    // What makes culture: the Monument, and the sets' own Palace, Temple and Cathedral.
    buildingCulture(Monument, MONUMENT_CULTURE, 'monument'),
    buildingCulture(Palace, PALACE_CULTURE, 'palace'),
    buildingCulture(Temple, TEMPLE_CULTURE, 'temple'),
    buildingCulture(Cathedral, CATHEDRAL_CULTURE, 'cathedral'),
    // And more of the sets' own (plugin-culture#11).
    buildingCulture(Colosseum, COLOSSEUM_CULTURE, 'colosseum'),
    buildingCulture(Library, LIBRARY_CULTURE, 'library'),
    buildingCulture(University, UNIVERSITY_CULTURE, 'university'),
    buildingCulture(Courthouse, COURTHOUSE_CULTURE, 'courthouse'),
    // The Wonders of culture, each its own.
    ...wonders.map(
      ([WonderType, , culture]) =>
        new CityYield(
          `culture:city/yield/${WonderType.name}`,
          new Criterion((city: City): boolean =>
            game.wonders
              .getByCity(city)
              .some((wonder): boolean => wonder instanceof WonderType)
          ),
          new Effect(
            (): Yield => new Culture(culture, `culture:${WonderType.name}`)
          ),
          new Description({
            type: 'city_yield',
            subject: WonderType,
            yield: Culture,
            value: culture,
          })
        )
    ),
    // And each other Wonder in the city: said on every Wonder's page but those of culture, which say their own.
    new CityYield(
      'culture:city/yield/wonders',
      new Criterion((city: City): boolean => otherWonders(city) > 0),
      new Effect(
        (city: City): Yield =>
          new Culture(otherWonders(city) * WONDER_CULTURE, 'culture:wonders')
      ),
      new Description({
        type: 'city_yield',
        subject: Wonder,
        yield: Culture,
        value: WONDER_CULTURE,
        notOn: cultureWonders,
      })
    )
  );

  growthOf.set(game, canGrow);

  // A game loaded from a save (the engine's `game:loaded`, after its state is back and before anyone moves) is put
  //  right at once, not at its next turn's start, as a load doesn't start one: a save from before Culture had a rule
  //  has its cities' territory, its players' maps of what they hold, and no city working a tile its player doesn't
  //  hold (plugin-culture#9, #20). One from before the ring round its borders was seen has it seen now (web-renderer
  //  #2333). A save made with all of these does nothing here. A hut its cities' new territory takes in opens at its
  //  player's next turn start, as one in a save from before huts opened does, not during the load.
  game.engine.on('game:loaded', (): void => {
    const cities = game.cities.entries().filter((city) => !city.destroyed());

    cities
      .filter((city) => owners.tilesOf(city).length === 0)
      .forEach((city) => found(game, city));
    cities.forEach((city) => reveal(game, city.player(), owners.tilesOf(city)));
    releaseHeldTiles();
  });

  game.strategies.register(
    new BuyTileStrategy(game, buy),
    new BuildMonument(
      game.rules,
      game.cityGrowth,
      game.cityImprovements,
      game.units
    )
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
