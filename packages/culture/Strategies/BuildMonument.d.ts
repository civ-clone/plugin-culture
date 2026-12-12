import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Strategy from '@civ-clone/core-strategy/Strategy';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
/**
 * A computer player builds a Monument in each city of theirs once it has grown to `MONUMENT_FROM_SIZE`, when it next
 *  chooses what to build, while a unit stands in it: one with none builds its defender first, as the computer players'
 *  own choice has it. The cheap checks come first, and what the city can build, which asks the rules, last.
 */
export declare class BuildMonument extends Strategy {
  private _cityGrowths;
  private _cityImprovements;
  private _units;
  constructor(
    ruleRegistry: RuleRegistry,
    cityGrowths: CityGrowthRegistry,
    cityImprovements: CityImprovementRegistry,
    units: UnitRegistry
  );
  handles(action: PlayerAction): boolean;
  attempt(action: PlayerAction<CityBuild>): boolean;
}
export default BuildMonument;
