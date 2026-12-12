import { MONUMENT_FROM_SIZE } from '../numbers';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import Monument from '@civ-clone/base-city-improvement-monument/Monument';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Strategy from '@civ-clone/core-strategy/Strategy';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';

/**
 * A computer player builds a Monument in each city of theirs once it has grown to `MONUMENT_FROM_SIZE`, when it next
 *  chooses what to build, while a unit stands in it: one with none builds its defender first, as the computer players'
 *  own choice has it. The cheap checks come first, and what the city can build, which asks the rules, last.
 */
export class BuildMonument extends Strategy {
  private _cityGrowths: CityGrowthRegistry;
  private _cityImprovements: CityImprovementRegistry;
  private _units: UnitRegistry;

  constructor(
    ruleRegistry: RuleRegistry,
    cityGrowths: CityGrowthRegistry,
    cityImprovements: CityImprovementRegistry,
    units: UnitRegistry
  ) {
    super(ruleRegistry);

    this._cityGrowths = cityGrowths;
    this._cityImprovements = cityImprovements;
    this._units = units;
  }

  handles(action: PlayerAction): boolean {
    if (!(action.value() instanceof CityBuild)) {
      return false;
    }

    const cityBuild = action.value() as CityBuild,
      city = cityBuild.city();

    return (
      this._cityGrowths.getByCity(city).size() >= MONUMENT_FROM_SIZE &&
      this._units.getByTile(city.tile()).length > 0 &&
      !this._cityImprovements
        .getByCity(city)
        .some((improvement): boolean => improvement instanceof Monument) &&
      cityBuild.available().some((item) => item.item() === Monument)
    );
  }

  attempt(action: PlayerAction<CityBuild>): boolean {
    if (!this.handles(action)) {
      return false;
    }

    action.value().build(Monument);

    return true;
  }
}

export default BuildMonument;
