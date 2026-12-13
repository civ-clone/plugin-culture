import i18next from 'i18next';
import yieldMark from '@civ-clone/ui-protocol/yieldMark';

i18next.addResources('en', 'addon', {
  'culture.name': 'Culture',
  'culture.description': `Cities produce ${yieldMark(
    'Culture'
  )}culture, which grows their borders a tile at a time. A tile another player holds can’t be worked.`,
});

i18next.addResources('en', 'city', {
  'Improvement.Monument.name': 'Monument',
  'Improvement.MarbleTemple.name': 'Marble Temple',
  'Improvement.GrandGallery.name': 'Grand Gallery',
  'Improvement.GrandMuseum.name': 'Grand Museum',
  'Improvement.HilltopStatue.name': 'Hilltop Statue',
});

i18next.addResources('en', 'wonder', {
  'MarbleTemple.name': 'Marble Temple',
  'GrandGallery.name': 'Grand Gallery',
  'GrandMuseum.name': 'Grand Museum',
  'HilltopStatue.name': 'Hilltop Statue',
});

i18next.addResources('en', 'yield', {
  'Culture.name': 'Culture',
});

i18next.addResources('en', 'default', {
  // What a building gives its city each turn: said in the Civilopedia and the build list, from the rules' own
  //  descriptions. Religion says it the same way.
  'Civilopedia.effect.city_yield': '+{{value, number}} {{yield}} a turn',
  // The beliefs Culture and Religion have together (`@civ-clone/culture-religion`), named as Religion names its own.
  'Belief.name.AncestorTalesBelief': 'Ancestor Tales',
  'Belief.text.AncestorTalesBelief': `Each of your Shrines makes 1 ${yieldMark(
    'Culture'
  )}culture a turn.`,
  'Belief.name.TempleChantsBelief': 'Temple Chants',
  'Belief.text.TempleChantsBelief': `A Temple in a city following the religion makes 2 ${yieldMark(
    'Culture'
  )}culture a turn.`,
  // The tooltip over a square another city's borders take in: "Held by: Caesar (Rome)".
  'SquareTooltip.held-by': 'Held by',
  'SquareTooltip.held-by-city': '{{- leader}} ({{- city}})',
  'City.culture.title': 'Culture',
  'City.culture.tiles_one': 'Holds {{count, number}} tile',
  'City.culture.tiles_other': 'Holds {{count, number}} tiles',
  'City.culture.nextTile': `Next tile: {{stored, number}} of {{cost, number}} ${yieldMark(
    'Culture'
  )}culture`,
  'City.culture.noTile': 'No tile left to grow into',
  'Civilopedia.name.Culture': 'Culture',
  'Civilopedia.text.Culture': `A city holds its own tile and those beside it when it is founded, and its borders grow from there. A hut its borders take in opens for its player. A Monument, a Palace, a Temple, a Cathedral, a Colosseum, a Library, a University or a Courthouse produces ${yieldMark(
    'Culture'
  )}culture in its city each turn, and so does each Wonder. The Wonders of culture produce the most: the Marble Temple, the Grand Gallery, the Grand Museum and the Hilltop Statue, which also makes every tile its player buys with ${yieldMark(
    'Culture'
  )}culture a third cheaper. Once a city has gathered enough, it takes the next tile beside its borders, up to three tiles away: one it can work first, and the more the tile yields, the sooner. The first tile costs 15 ${yieldMark(
    'Culture'
  )}culture, and each after it more. A tile another player holds can’t be worked by your cities, and theirs can’t work yours. A city that is taken takes its tiles with it. With Religion too, a religion’s holy city makes 1 ${yieldMark(
    'Culture'
  )}culture of its own.`,
});

i18next.addResources('en', 'notification', {
  // A hut a city's borders took in, by what it gave: as the renderer's own hut notices, said of the city.
  'Culture.hut-claimed.Advance.body':
    'The borders of {{- city, cityName}} reach a hut: you have discovered scrolls of ancient wisdom...',
  'Culture.hut-claimed.Advance.title': 'Exploration',
  'Culture.hut-claimed.Barbarians.body':
    'The borders of {{- city, cityName}} reach a hut, and unleash a horde of barbarians!',
  'Culture.hut-claimed.Barbarians.title': 'Exploration',
  'Culture.hut-claimed.City.body':
    'The borders of {{- city, cityName}} reach a hut: you have discovered an advanced tribe...',
  'Culture.hut-claimed.City.title': 'Exploration',
  'Culture.hut-claimed.FaithGoodyHut.body': `The borders of {{- city, cityName}} reach an old shrine, its offerings still tended: {{amount, number}} ${yieldMark(
    'Faith'
  )}Faith.`,
  'Culture.hut-claimed.FaithGoodyHut.title': 'Exploration',
  'Culture.hut-claimed.Gold.body': `The borders of {{- city, cityName}} reach a hut: you have discovered valuable treasure worth {{amount, number}} ${yieldMark(
    'Gold'
  )}Gold.`,
  'Culture.hut-claimed.Gold.title': 'Exploration',
  'Culture.hut-claimed.Nomads.body':
    'The borders of {{- city, cityName}} reach a hut: nomads have joined your civilization.',
  'Culture.hut-claimed.Nomads.title': 'Exploration',
  'Culture.hut-claimed.Nothing.body':
    'The borders of {{- city, cityName}} reach a hut, but it is empty.',
  'Culture.hut-claimed.Nothing.title': 'Exploration',
  'Culture.hut-claimed.Other.body':
    'The borders of {{- city, cityName}} reach a hut, and it opens for you.',
  'Culture.hut-claimed.Other.title': 'Exploration',
  'Culture.hut-claimed.ProphetRumoursGoodyHut.body': `The borders of {{- city, cityName}} reach a hut, and rumours of a great prophet stir the faithful: {{amount, number}} ${yieldMark(
    'Faith'
  )}Faith.`,
  'Culture.hut-claimed.ProphetRumoursGoodyHut.title': 'Exploration',
  'Culture.hut-claimed.Unit.body':
    'The borders of {{- city, cityName}} reach a hut: you have discovered a friendly tribe of skilled mercenaries...',
  'Culture.hut-claimed.Unit.title': 'Exploration',
});
