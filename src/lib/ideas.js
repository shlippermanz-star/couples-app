// Built-in date ideas for the Date ideas page: [title, kind, budget, time, season]
// season: '' any time, 'w' winter, 's' warm months
export const KINDS = ['Food', 'Outdoors', 'Cozy', 'Culture', 'Active', 'Trips']
export const BUDGETS = ['$', '$$', '$$$']
export const TIMES = ['Evening', 'Half day', 'Full day']
export const IDEAS = [
  ['Ramen crawl: three shops, one bowl each', 'Food', '$$', 'Evening', ''],
  ['Cook a dish from a country neither of you has visited', 'Food', '$', 'Evening', ''],
  ['Omakase, counter seats', 'Food', '$$$', 'Evening', ''],
  ['Farmers market breakfast, then cook lunch with what you bought', 'Food', '$', 'Half day', 's'],
  ['Dessert-only dinner at two bakeries', 'Food', '$', 'Evening', ''],
  ['Homemade pasta night from scratch', 'Food', '$', 'Evening', ''],
  ['Brunch somewhere neither of you has been', 'Food', '$$', 'Half day', ''],
  ['Blind taste test: chips, chocolate or hot sauce', 'Food', '$', 'Evening', ''],
  ['Sunrise hike with coffee in a thermos', 'Outdoors', '$', 'Half day', 's'],
  ['Picnic by the water', 'Outdoors', '$', 'Half day', 's'],
  ['Skate the canal, then Beavertails', 'Outdoors', '$', 'Evening', 'w'],
  ['Snowshoe a trail you have never done', 'Outdoors', '$', 'Half day', 'w'],
  ['Stargazing drive away from the city lights', 'Outdoors', '$', 'Evening', ''],
  ['Bike to a far-off ice cream shop', 'Outdoors', '$', 'Half day', 's'],
  ['Canoe or paddleboard rental', 'Outdoors', '$$', 'Half day', 's'],
  ['Walk a neighbourhood you never go to and rate its coffee', 'Outdoors', '$', 'Half day', ''],
  ['Blanket fort and a movie marathon', 'Cozy', '$', 'Evening', ''],
  ['Board game night with snacks you both love', 'Cozy', '$', 'Evening', ''],
  ['A 1000-piece puzzle and a playlist', 'Cozy', '$', 'Evening', 'w'],
  ['Write each other a letter, read them out loud', 'Cozy', '$', 'Evening', ''],
  ['Spa night at home: face masks and candles', 'Cozy', '$', 'Evening', ''],
  ['Bake something ambitious together', 'Cozy', '$', 'Evening', ''],
  ['Make a scrapbook page of this year', 'Cozy', '$', 'Evening', ''],
  ['Pottery class for two', 'Culture', '$$', 'Evening', ''],
  ['Gallery or museum, then dessert', 'Culture', '$$', 'Half day', ''],
  ['Live music somewhere small', 'Culture', '$$', 'Evening', ''],
  ['Comedy show', 'Culture', '$$', 'Evening', ''],
  ['Used bookstore: pick a book for each other', 'Culture', '$', 'Half day', ''],
  ['Paint and sip night', 'Culture', '$$', 'Evening', ''],
  ['Learn a dance from a video, then go dancing', 'Culture', '$', 'Evening', ''],
  ['Rock climbing gym', 'Active', '$$', 'Evening', ''],
  ['Bowling and arcade games', 'Active', '$$', 'Evening', ''],
  ['Thrift store outfit challenge on a budget', 'Active', '$', 'Half day', ''],
  ['Try a drop-in class: yoga, boxing or spin', 'Active', '$$', 'Evening', ''],
  ['Mini golf, loser buys dinner', 'Active', '$$', 'Evening', 's'],
  ['Tobogganing, then hot chocolate', 'Active', '$', 'Half day', 'w'],
  ['Escape room', 'Active', '$$', 'Evening', ''],
  ['Day trip to a small town you have never visited', 'Trips', '$$', 'Full day', ''],
  ['Nordic spa day', 'Trips', '$$$', 'Full day', ''],
  ['Weekend in Quebec City', 'Trips', '$$$', 'Full day', ''],
  ['Apple or berry picking', 'Trips', '$', 'Half day', 's'],
  ['Cabin or cottage for one night', 'Trips', '$$$', 'Full day', ''],
  ['Road trip with only back roads', 'Trips', '$$', 'Full day', 's'],
  ['Wine or cider tasting tour', 'Trips', '$$', 'Full day', ''],
]
// To do list categories, matched to idea kinds so your own list can join the spin.
export const TODO_KIND = { Travel: 'Trips', Food: 'Food', Adventure: 'Active', Cozy: 'Cozy', Learn: 'Culture' }
export const season = (d = new Date()) => [11, 0, 1, 2].includes(d.getMonth()) ? 'w' : [4, 5, 6, 7, 8].includes(d.getMonth()) ? 's' : ''
