import i18next from 'i18next';

i18next.addResources('en', 'addon', {
  'culture.name': 'Culture',
  'culture.description':
    'Cities produce culture, which grows their borders a tile at a time. A tile another player holds can’t be worked.',
});

i18next.addResources('en', 'city', {
  'Improvement.Monument.name': 'Monument',
});

i18next.addResources('en', 'yield', {
  'Culture.name': 'Culture',
});

i18next.addResources('en', 'default', {
  // What a building gives its city each turn: said in the Civilopedia and the build list, from the rules' own
  //  descriptions. Religion says it the same way.
  'Civilopedia.effect.city_yield': '+{{value, number}} {{yield}} a turn',
  'City.culture.title': 'Culture',
  'City.culture.tiles_one': 'Holds {{count, number}} tile',
  'City.culture.tiles_other': 'Holds {{count, number}} tiles',
  'City.culture.nextTile':
    'Next tile: {{stored, number}} of {{cost, number}} culture',
  'City.culture.noTile': 'No tile left to grow into',
  'Civilopedia.name.Culture': 'Culture',
  'Civilopedia.text.Culture':
    'A city holds its own tile and those beside it when it is founded, and its borders grow from there. A Monument, a Palace, a Temple or a Cathedral produces culture in its city each turn, and so does each Wonder. Once a city has gathered enough, it takes the next tile beside its borders, up to three tiles away: one it can work first, and the more the tile yields, the sooner. The first tile costs 15 culture, and each after it more. A tile another player holds can’t be worked by your cities, and theirs can’t work yours. A city that is taken takes its tiles with it.',
});
