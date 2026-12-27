# plugin-culture

Culture and borders as a [civ-clone](https://github.com/civ-clone) plugin, ticked in New Game's Rules section with any
rules (civ-clone/web-renderer#1977). Its numbers are Civilization V's, at the sets' own scale.

- A city holds its own tile and those beside it when it's founded.
- A Monument, a Palace, a Temple, a Cathedral, a Colosseum, a Library, a University or a Courthouse produces culture in
  its city each turn, and so does each Wonder. Four Wonders of culture, one an era, produce the most: the Marble Temple
  (after Philosophy), the Grand Gallery (Banking), the Grand Museum (Democracy) and the Hilltop Statue (Plastics), which
  also makes its player's tiles a third cheaper. Each has its picture in the pixel-art packs.
- Once a city has gathered enough, it takes the next tile beside its borders, up to three tiles away: 15 culture for
  the first, and more for each after it (`15 + (10n)^1.1`). It takes the tile worth most to it, the yield it would get
  from working it, with what its buildings, beliefs and specials add (nothing for a tile past those it could work); of
  tiles worth the same, land before water, then
  the nearer. That isn't Civilization V's plot influence, which weighs distance first: I wanted a city to take the
  ocean tile it would work before plains towards its neighbours. What a tile is worth is the sum of the
  `BorderTileValue` rules (`@civ-clone/culture/Rules/BorderTileValue`, `[City, Tile] => number`): the add-on gives the
  yield, and a rule set can add what else a tile would bring its civilization in the same units, such as a luxury's
  happiness or a strategic resource's units, without changing how the tile is chosen.
- A tile beside a city's borders, up to three tiles away, can be bought with gold from the city screen: choose it on
  the city's map, which shows every tile the city could come to hold and marks each it could buy with its price, and
  say yes. A tile round the city that your borders don't hold says it can't be worked, and why: held by a rival's
  city, or outside the city's borders. It's shaded as the tiles beyond are, or, where it's for sale, as the other
  tiles marked with their price.
  The price is Civilization V's (`CvPlayer::GetBuyPlotCost`, `CvCity::GetBuyPlotCost`): 50, 5 more for each tile the
  player has bought, a third more for each tile further than the nearest the city could buy (less for a resource:
  any feature but a river, unless a rule set's `TileResource` rule says otherwise, as one would for Civ1's grassland
  Shield), rounded down to 5. The Hilltop Statue's third off is culture's alone, as Cristo Redentor's is. Computer
  players buy one now and then: a tile worth 3 or more to the city (as `BorderTileValue` says, so a resource counts
  for what a rule set says it's worth), while their gold is at least twice its price, so they keep at least as much
  again.
- A city works only tiles its player holds, as in Civilization V. A city that's taken takes its tiles with it. A citizen
  made a specialist because the city's borders left it no tile to work (one it worked stopped being its player's, or
  it was born with no tile held free) goes back to work on the next tile the borders take in, with culture or gold. A
  specialist the player chose, or has changed since, stays as it is.
- Workers working of their own accord, the computer players' and a player's own on Automate, only irrigate, mine,
  clear, plant or clean up pollution on tiles their player holds. Roads and railroads they build wherever connections
  need them. A player's own orders are unrestricted.
- No city is founded on a tile another player holds: not by Settlers, nor a hut's tribe, and the computer players don't
  aim for one.
- A treaty partner's land is every tile they hold, its waters too: units and ships at peace keep out, or break the treaty
  as each set says, and so does a unit landing from a ship. One caught inside when peace is made or a border grows can
  leave. At war, or with no treaty, borders don't stop anyone.
- A hut a city's borders take in, as it's founded or as they grow, opens for its player, with whatever the set's huts
  give, and they're told of it. A barbarian city's borders scatter it.
- Every tile a player's cities hold, and the ring of tiles just past its borders, is on its map: from when a city is
  founded or taken, as its borders grow or it buys a tile, and at its turn's start for any still unseen.
- A unit that stands in or beside another player's borders makes first contact with them, as in Civilization V: any
  unit, a ship or an aircraft too, through library-diplomacy's `MakesContact` rule. Civ1's and Civ2's diplomacy ask it
  as they look for contact (on a move, as a unit is made, at the turn's start), for first contact only: once two players
  have met, they meet only as the set has them meet.
- Computer players build Monuments.
- With Religion ticked too, a glue package joins the game (`@civ-clone/culture-religion`, through the plugin loader's
  `when`, so neither add-on needs the other): a pantheon belief, Ancestor Tales, whose Shrines each make 1 culture, as
  Civilization V's Ancestor Worship; a follower belief, Temple Chants, whose Temples make 2 culture in each city following
  the religion, as Choral Music; and each religion's holy city makes 1 culture of its own, whoever holds it, until a Great Prophet extinguishes it. Computer
  players want the two beliefs a little more than most.
- The map draws each player's borders, in 2D and 3D, on every tile you know, before you've found the city that holds it
  (`holder`, core-territory's). The tooltip names its player once you've met.

## Packages

Territory itself, which city and so which player holds each tile, is the engine's
[`@civ-clone/core-territory`](https://github.com/civ-clone/core-territory), so the sets' rules can ask it.

| Package                                     | What it is                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| `@civ-clone/base-yield-culture`             | The Culture yield, and each city's store of it.                                 |
| `@civ-clone/base-city-improvement-monument` | The Monument.                                                                   |
| `@civ-clone/base-wonder-culture`            | The four Wonders of culture.                                                    |
| `@civ-clone/culture`                        | The add-on: what makes culture, how borders grow, and the computer players' AI. |
| `@civ-clone/ui-culture`                     | What the renderer shows of it.                                                  |
| `@civ-clone/culture-religion`               | Culture and Religion together, in any game with both ticked.                    |

## Playing it in web-renderer

```
node integration/run.js <web-renderer checkout>
```

This copies `packages/*` into the checkout's `node_modules/@civ-clone/`, regenerates its plugin list, and plays games
with the add-on ticked and unticked, in every set it's offered for, saving and loading them.
