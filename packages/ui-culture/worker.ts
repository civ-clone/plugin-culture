import Culture from '@civ-clone/base-yield-culture/Culture';
import Monument from '@civ-clone/base-city-improvement-monument/Monument';
import { contribute } from '@civ-clone/ui-worker-client/contributions';
import { territoryOf } from '@civ-clone/core-territory/registerAdditionalData';

// Culture's worker part, loaded in a game that has it:
//  - another player's city shows its territory, as last seen, so its borders are drawn as the player's own are;
//  - what a city has gathered towards its next tile is its player's own: a Diplomat investigating it isn't told;
//  - Culture is a concept in the Civilopedia, linked to the Monument.
contribute('@civ-clone/ui-culture', {
  foreign: {
    City: {
      territory: (city) => territoryOf(city),
    },
  },
  ownerOnly: { City: ['culture'] },
  civilopedia: () => [{ Item: Culture, kind: 'concept', links: [Monument] }],
});
