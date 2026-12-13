import {
  ANCESTOR_TALES_CULTURE,
  ANCESTOR_TALES_WEIGHT,
  ANCESTOR_TALES_WEIGHT_WITHOUT_SHRINE,
  HOLY_CITY_CULTURE,
  TEMPLE_CHANTS_CULTURE,
  TEMPLE_CHANTS_WEIGHT,
} from './numbers';
import { AncestorTalesBelief, TempleChantsBelief } from './Beliefs';
import {
  pantheonBeliefs,
  religionBeliefs,
} from '@civ-clone/core-religion/BeliefRegistry';
import { BeliefType } from '@civ-clone/core-religion/Belief';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Criterion from '@civ-clone/core-rule/Criterion';
import Culture from '@civ-clone/base-yield-culture/Culture';
import Effect from '@civ-clone/core-rule/Effect';
import Game from '@civ-clone/core-game/Game';
import Player from '@civ-clone/core-player/Player';
import Shrine from '@civ-clone/religion/Shrine';
import Temple from '@civ-clone/base-city-improvement-temple/Temple';
import Yield from '@civ-clone/core-yield/Yield';
import { defaultGame } from '@civ-clone/core-game/defaultGame';
import { stateOf } from '@civ-clone/religion/lib/state';

/** What these rules read of a game's religions: Religion's state of the game, or a stand-in for it in a test. */
export type Religions = {
  /** The belief `player`'s pantheon holds, if they have one. */
  pantheonBelief(player: Player): BeliefType | null;
  /** Whether `city` follows a religion that holds `belief`. */
  follows(city: City, belief: BeliefType): boolean;
  /** Whether `city` is a religion's holy city. */
  holyCity(city: City): boolean;
};

/** What `game`'s religions are, as Religion's state of the game has them: none, until Religion's rules are in it. */
export const religionsOf = (game: Game): Religions => ({
  pantheonBelief: (player) => stateOf(game)?.belief(player) ?? null,
  follows: (city, belief) => {
    const state = stateOf(game);

    // Whether the belief is held at all is quicker to ask than which religion the city follows.
    return (
      state !== null &&
      state.heldBeliefs().isHeld(belief) &&
      state.holds(state.majority(city), belief)
    );
  },
  holyCity: (city) =>
    stateOf(game)
      ?.founded()
      .entries()
      .some((founded) => founded.holyCity() === city) ?? false,
});

/**
 * Culture and Religion together in `game`:
 *  - the Ancestor Tales pantheon belief: each of the player's Shrines makes 1 culture;
 *  - the Temple Chants follower belief: a Temple in a city following the religion makes 2 culture;
 *  - a religion's holy city makes 1 culture, whoever holds it.
 * The beliefs are offered after Religion's own, and a computer player wants them a little more than most (Ancestor
 *  Tales once it has a Shrine).
 */
export const register = (
  game: Game,
  religions: Religions = religionsOf(game)
): void => {
  game.classes.register(AncestorTalesBelief, TempleChantsBelief);
  game.extension(pantheonBeliefs).register(AncestorTalesBelief);
  game.extension(religionBeliefs).register(TempleChantsBelief);

  const has = (city: City, Building: typeof CityImprovement): boolean =>
      game.cityImprovements
        .getByCity(city)
        .some((improvement): boolean => improvement instanceof Building),
    culture = (
      name: string,
      gives: (city: City) => boolean,
      value: number
    ): CityYield =>
      new CityYield(
        `culture-religion:city/yield/${name}`,
        new Criterion((city: City): boolean => gives(city)),
        new Effect((): Yield => new Culture(value, `culture-religion:${name}`))
      );

  const state = stateOf(game);

  state?.weigh(AncestorTalesBelief, (player: Player): number =>
    game.cities.getByPlayer(player).some((city) => has(city, Shrine))
      ? ANCESTOR_TALES_WEIGHT
      : ANCESTOR_TALES_WEIGHT_WITHOUT_SHRINE
  );
  state?.weigh(TempleChantsBelief, TEMPLE_CHANTS_WEIGHT);

  game.rules.register(
    culture(
      'ancestor-tales',
      (city) =>
        religions.pantheonBelief(city.player()) === AncestorTalesBelief &&
        has(city, Shrine),
      ANCESTOR_TALES_CULTURE
    ),
    culture(
      'temple-chants',
      (city) =>
        has(city, Temple) && religions.follows(city, TempleChantsBelief),
      TEMPLE_CHANTS_CULTURE
    ),
    culture('holy-city', (city) => religions.holyCity(city), HOLY_CITY_CULTURE)
  );
};

// The plugin loader imports each package for this side effect.
register(defaultGame);

export default register;
