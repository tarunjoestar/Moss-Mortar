// Moss & Mortar — Game Content Catalog (items, crops, recipes, conservatory wings, quests)
window.MM = window.MM || {};

window.MM.SEASONS = ['spring', 'summer', 'autumn', 'winter'];
window.MM.DAYS_PER_SEASON = 28;

window.MM.ITEMS = {
  // Tools
  hoe: { id: 'hoe', name: 'Iron Hoe', type: 'tool', tool: 'hoe', color: '#8f9aa3', desc: 'Tills grassy estate soil for planting.' },
  watering_can: { id: 'watering_can', name: 'Brass Can', type: 'tool', tool: 'watering_can', color: '#d49d4d', desc: 'Waters tilled crops. Refill at Pond or Well.' },
  pickaxe: { id: 'pickaxe', name: 'Root Pickaxe', type: 'tool', tool: 'pickaxe', color: '#708496', desc: 'Breaks stones, ore veins & crystal clusters.' },
  axe: { id: 'axe', name: 'Orchard Axe', type: 'tool', tool: 'axe', color: '#9c6a43', desc: 'Clears twigs, weeds & deep roots.' },
  fishing_rod: { id: 'fishing_rod', name: 'Reed Rod', type: 'tool', tool: 'fishing_rod', color: '#a87d4b', desc: 'Fish in the Moss Pond for fish & Ambered Seeds.' },

  // Seeds (Seasonal)
  seed_turnip: { id: 'seed_turnip', name: 'Turnip Seeds', type: 'seed', crop: 'turnip', season: 'spring', buy: 20, color: '#e6dcc3', desc: 'Spring crop · 4 days.' },
  seed_pea_vine: { id: 'seed_pea_vine', name: 'Sweet Pea Seeds', type: 'seed', crop: 'pea_vine', season: 'spring', buy: 35, color: '#77c774', desc: 'Spring crop · 6 days.' },
  seed_clover_tea: { id: 'seed_clover_tea', name: 'Meadow Mint Seeds', type: 'seed', crop: 'clover_tea', season: 'spring', buy: 30, color: '#59b58e', desc: 'Spring herb · 5 days.' },

  seed_sun_berry: { id: 'seed_sun_berry', name: 'Sun Berry Seeds', type: 'seed', crop: 'sun_berry', season: 'summer', buy: 40, color: '#f2b84b', desc: 'Summer crop · 5 days.' },
  seed_ember_melon: { id: 'seed_ember_melon', name: 'Ember Melon Seeds', type: 'seed', crop: 'ember_melon', season: 'summer', buy: 75, color: '#e06c4b', desc: 'Summer crop · 8 days.' },
  seed_sage_leaf: { id: 'seed_sage_leaf', name: 'Silver Sage Seeds', type: 'seed', crop: 'sage_leaf', season: 'summer', buy: 30, color: '#9ec4b8', desc: 'Summer herb · 4 days.' },

  seed_copper_squash: { id: 'seed_copper_squash', name: 'Copper Squash Seeds', type: 'seed', crop: 'copper_squash', season: 'autumn', buy: 55, color: '#d47c3b', desc: 'Autumn crop · 6 days.' },
  seed_heather_fig: { id: 'seed_heather_fig', name: 'Heather Fig Seeds', type: 'seed', crop: 'heather_fig', season: 'autumn', buy: 65, color: '#9c629c', desc: 'Autumn crop · 7 days.' },
  seed_cinder_corn: { id: 'seed_cinder_corn', name: 'Cinder Corn Seeds', type: 'seed', crop: 'cinder_corn', season: 'autumn', buy: 40, color: '#e6c155', desc: 'Autumn crop · 5 days.' },

  seed_frost_radish: { id: 'seed_frost_radish', name: 'Frost Radish Seeds', type: 'seed', crop: 'frost_radish', season: 'winter', buy: 45, color: '#9cd2e8', desc: 'Winter crop · 5 days.' },
  seed_star_tulip: { id: 'seed_star_tulip', name: 'Starlight Tulip Seeds', type: 'seed', crop: 'star_tulip', season: 'winter', buy: 85, color: '#d7c8ff', desc: 'Winter crop · 7 days.' },
  seed_pine_truffle: { id: 'seed_pine_truffle', name: 'Hollow Herb Seeds', type: 'seed', crop: 'pine_truffle', season: 'winter', buy: 60, color: '#5b8c7d', desc: 'Winter herb · 6 days.' },

  // Memory & Hybrid Seeds (Any season!)
  seed_lantern_fig: { id: 'seed_lantern_fig', name: 'Lantern Fig Seed', type: 'seed', crop: 'lantern_fig', season: 'any', color: '#ffae42', desc: 'Memory Crop · Any season · 5 days.' },
  seed_clockwork_pear: { id: 'seed_clockwork_pear', name: 'Clockwork Pear Seed', type: 'seed', crop: 'clockwork_pear', season: 'any', color: '#f5d26a', desc: 'Memory Crop · Any season · 6 days.' },
  seed_glimmer_moss: { id: 'seed_glimmer_moss', name: 'Glimmer Moss Spore', type: 'seed', crop: 'glimmer_moss', season: 'any', color: '#78f5c7', desc: 'Memory Crop · Any season · 4 days.' },
  seed_solstice_rose: { id: 'seed_solstice_rose', name: 'Solstice Rose Seed', type: 'seed', crop: 'solstice_rose', season: 'any', color: '#ff7b9c', desc: 'Memory Crop · Any season · 7 days.' },

  seed_dew_mint: { id: 'seed_dew_mint', name: 'Dew Mint Hybrid', type: 'seed', crop: 'dew_mint', season: 'any', color: '#8af0d2', desc: 'Cross-bred hybrid · Any season · 5 days.' },
  seed_amber_melon: { id: 'seed_amber_melon', name: 'Amber Melon Hybrid', type: 'seed', crop: 'amber_melon', season: 'any', color: '#ff964f', desc: 'Cross-bred hybrid · Any season · 6 days.' },
  seed_autumn_crown: { id: 'seed_autumn_crown', name: 'Autumn Crown Hybrid', type: 'seed', crop: 'autumn_crown', season: 'any', color: '#e8a246', desc: 'Cross-bred hybrid · Any season · 6 days.' },
  seed_aurora_bloom: { id: 'seed_aurora_bloom', name: 'Aurora Bloom Hybrid', type: 'seed', crop: 'aurora_bloom', season: 'any', color: '#b5a8ff', desc: 'Cross-bred hybrid · Any season · 6 days.' },

  // Crops
  turnip: { id: 'turnip', name: 'Turnip', type: 'crop', sell: 45, energy: 14, color: '#efe5d8', desc: 'Crisp valley turnip.' },
  pea_vine: { id: 'pea_vine', name: 'Sweet Pea', type: 'crop', sell: 75, energy: 16, color: '#6fd16b', desc: 'Tender mossy pod.' },
  clover_tea: { id: 'clover_tea', name: 'Meadow Mint', type: 'crop', sell: 65, energy: 18, color: '#4cb891', desc: 'Fragrant heirloom herb.' },
  sun_berry: { id: 'sun_berry', name: 'Sun Berry', type: 'crop', sell: 85, energy: 22, color: '#ffbe3d', desc: 'Warm golden berry.' },
  ember_melon: { id: 'ember_melon', name: 'Ember Melon', type: 'crop', sell: 160, energy: 30, color: '#e86842', desc: 'Sweet roasted-scented melon.' },
  sage_leaf: { id: 'sage_leaf', name: 'Silver Sage', type: 'crop', sell: 70, energy: 18, color: '#9ed1c2', desc: 'Brewing leaf prized by bakers.' },
  copper_squash: { id: 'copper_squash', name: 'Copper Squash', type: 'crop', sell: 115, energy: 24, color: '#d67835', desc: 'Heavy autumn harvest.' },
  heather_fig: { id: 'heather_fig', name: 'Heather Fig', type: 'crop', sell: 140, energy: 26, color: '#9a5d9e', desc: 'Deep twilight fruit.' },
  cinder_corn: { id: 'cinder_corn', name: 'Cinder Corn', type: 'crop', sell: 90, energy: 20, color: '#e6be4c', desc: 'Toasted-gold autumn ear.' },
  frost_radish: { id: 'frost_radish', name: 'Frost Radish', type: 'crop', sell: 100, energy: 20, color: '#99d5ed', desc: 'Crisp winter root.' },
  star_tulip: { id: 'star_tulip', name: 'Starlight Tulip', type: 'crop', sell: 180, energy: 22, color: '#d3bfff', desc: 'Shimmers in twilight.' },
  pine_truffle: { id: 'pine_truffle', name: 'Hollow Herb', type: 'crop', sell: 125, energy: 25, color: '#56947e', desc: 'Earthy winter botanical.' },

  // Memory Crops
  lantern_fig: { id: 'lantern_fig', name: 'Lantern Fig', type: 'crop', memory: true, sell: 220, energy: 35, color: '#ffb547', desc: 'Glowing Memory Crop. Warm to the touch.' },
  clockwork_pear: { id: 'clockwork_pear', name: 'Clockwork Pear', type: 'crop', memory: true, sell: 260, energy: 38, color: '#f7d863', desc: 'Memory Crop with brass-flecked skin.' },
  glimmer_moss: { id: 'glimmer_moss', name: 'Glimmer Moss', type: 'crop', memory: true, sell: 190, energy: 32, color: '#78f5c7', desc: 'Luminescent Memory Crop.' },
  solstice_rose: { id: 'solstice_rose', name: 'Solstice Rose', type: 'crop', memory: true, sell: 340, energy: 45, color: '#ff7b9c', desc: 'Sacred flower of the Sundial Tree.' },

  // Hybrid Crops
  dew_mint: { id: 'dew_mint', name: 'Dew Mint', type: 'crop', sell: 130, energy: 28, color: '#7bf0cf', desc: 'Cool cross-bred mint leaf.' },
  amber_melon: { id: 'amber_melon', name: 'Amber Melon', type: 'crop', sell: 240, energy: 40, color: '#ff964f', desc: 'Radiant cross-bred melon.' },
  autumn_crown: { id: 'autumn_crown', name: 'Autumn Crown', type: 'crop', sell: 250, energy: 40, color: '#eba038', desc: 'Prized festival gourd.' },
  aurora_bloom: { id: 'aurora_bloom', name: 'Aurora Bloom', type: 'crop', sell: 310, energy: 42, color: '#b5a8ff', desc: 'Rare shimmering winter bloom.' },

  // Resources
  wood: { id: 'wood', name: 'Timber', type: 'resource', sell: 8, color: '#8f613b', desc: 'Sturdy Oakhaven wood.' },
  stone: { id: 'stone', name: 'Mortar Stone', type: 'resource', sell: 8, color: '#8d9299', desc: 'Clean masonry stone.' },
  fiber: { id: 'fiber', name: 'Moss Fiber', type: 'resource', sell: 5, color: '#5f9c5e', desc: 'Soft woven moss strands.' },
  sap: { id: 'sap', name: 'Amber Sap', type: 'resource', sell: 15, color: '#e6a037', desc: 'Golden tree resin from roots & caves.' },
  amber_seed: { id: 'amber_seed', name: 'Ambered Seed', type: 'special', sell: 0, color: '#ffbe33', desc: 'Sap-encased memory. Bring to Dr. Mireille Voss to decode!' },
  copper_ore: { id: 'copper_ore', name: 'Copper Ore', type: 'resource', sell: 25, color: '#d47942', desc: 'Warm metal mined in Root Caves.' },
  silver_ore: { id: 'silver_ore', name: 'Silver Ore', type: 'resource', sell: 45, color: '#c8d6e3', desc: 'Deep-strata ore from Floors 4+.' },
  crystal_shard: { id: 'crystal_shard', name: 'Prism Shard', type: 'resource', sell: 80, color: '#8ce3ff', desc: 'Refractive glass crystal from deep roots.' },

  // Fish
  moss_carp: { id: 'moss_carp', name: 'Moss Carp', type: 'fish', sell: 50, energy: 22, color: '#6ea162', desc: 'Plump pond swimmer.' },
  sun_perch: { id: 'sun_perch', name: 'Sun Perch', type: 'fish', sell: 70, energy: 25, color: '#ebb654', desc: 'Darts through sunny ripples.' },
  glass_minnow: { id: 'glass_minnow', name: 'Glass Minnow', type: 'fish', sell: 85, energy: 20, color: '#9ee0eb', desc: 'Nearly translucent.' },
  lantern_eel: { id: 'lantern_eel', name: 'Lantern Eel', type: 'fish', sell: 165, energy: 35, color: '#ffcf61', desc: 'Rare glowing eel seen at dusk or in rain.' },

  // Bakery & Artisan
  hearth_loaf: { id: 'hearth_loaf', name: 'Hearth Loaf', type: 'food', buy: 60, sell: 35, energy: 45, color: '#d99e57', desc: 'Restores +45 stamina.' },
  spiced_tart: { id: 'spiced_tart', name: 'Spiced Tart', type: 'food', buy: 95, sell: 55, energy: 65, color: '#c7614e', desc: 'Restores +65 stamina.' },
  mist_soup: { id: 'mist_soup', name: 'Mist Soup', type: 'food', buy: 130, sell: 75, energy: 85, color: '#8bc49e', desc: 'Restores +85 stamina. Briar likes odd bowls!' },
  oak_syrup: { id: 'oak_syrup', name: 'Oak Syrup', type: 'artisan', sell: 95, energy: 30, color: '#c47b27', desc: 'Aged amber sap from a barrel.' },
  aged_cider: { id: 'aged_cider', name: 'Aged Cider', type: 'artisan', sell: 185, energy: 40, color: '#d98f3b', desc: 'Spiced cellar cider.' },
  herb_tonic: { id: 'herb_tonic', name: 'Herb Tonic', type: 'artisan', sell: 150, energy: 55, color: '#58c793', desc: 'Restorative herbal infusion.' },
  moss_wine: { id: 'moss_wine', name: 'Memory Wine', type: 'artisan', sell: 390, energy: 60, color: '#e678a8', desc: 'Luminous vintage fermented from a Memory Crop.' },
  amber_jam: { id: 'amber_jam', name: 'Amber Jam', type: 'food', sell: 140, energy: 50, color: '#f5a536', desc: 'Sweet Conservatory preserve.' },

  // Machines / Placeables
  sprinkler: { id: 'sprinkler', name: 'Moss Sprinkler', type: 'machine', machine: 'sprinkler', sell: 60, color: '#709e8f', desc: 'Place on farm: waters 3×3 tiles every morning.' },
  adv_sprinkler: { id: 'adv_sprinkler', name: 'Brass Sprinkler', type: 'machine', machine: 'adv_sprinkler', sell: 120, color: '#e0b051', desc: 'Place on farm: waters 5×5 tiles every morning.' },
  aging_barrel: { id: 'aging_barrel', name: 'Aging Barrel', type: 'machine', machine: 'aging_barrel', sell: 80, color: '#9c683d', desc: 'Place on farm: ages sap, herbs & fruit into artisan goods.' },
  sun_lamp: { id: 'sun_lamp', name: 'Sun-Glass Lamp', type: 'machine', machine: 'sun_lamp', sell: 50, color: '#ffe07d', desc: 'Warm glowing lamp for your farm yard.' },

  // Social Favor Keepsakes (Conservatory)
  pruning_key: { id: 'pruning_key', name: 'Pruning Key', type: 'keepsake', sell: 0, color: '#8dd4b0', desc: 'Social Favor from Dr. Mireille Voss (Spring Wing).' },
  copper_bellows: { id: 'copper_bellows', name: 'Copper Bellows', type: 'keepsake', sell: 0, color: '#e38d4f', desc: 'Social Favor from Toma Finch (Summer Wing).' },
  rail_seal: { id: 'rail_seal', name: 'Mercer Rail Seal', type: 'keepsake', sell: 0, color: '#d4b55f', desc: 'Social Favor from Cassian Mercer (Autumn Wing).' },
  prism_dial: { id: 'prism_dial', name: 'Prism Dial', type: 'keepsake', sell: 0, color: '#96e4ff', desc: 'Social Favor from Pip Hale (Winter Wing).' }
};

window.MM.CROPS = {
  turnip: { id: 'turnip', days: 4, season: 'spring', color: '#efe5d8', leaf: '#53a653', yield: 'turnip' },
  pea_vine: { id: 'pea_vine', days: 6, season: 'spring', color: '#78e06c', leaf: '#3d8f4d', yield: 'pea_vine' },
  clover_tea: { id: 'clover_tea', days: 5, season: 'spring', color: '#5be0b2', leaf: '#2f8c6e', yield: 'clover_tea' },
  sun_berry: { id: 'sun_berry', days: 5, season: 'summer', color: '#ffbe3d', leaf: '#4c9e47', yield: 'sun_berry' },
  ember_melon: { id: 'ember_melon', days: 8, season: 'summer', color: '#eb6e44', leaf: '#3f8a4c', yield: 'ember_melon' },
  sage_leaf: { id: 'sage_leaf', days: 4, season: 'summer', color: '#b0e0d1', leaf: '#5c9c8c', yield: 'sage_leaf' },
  copper_squash: { id: 'copper_squash', days: 6, season: 'autumn', color: '#e38036', leaf: '#5b8a42', yield: 'copper_squash' },
  heather_fig: { id: 'heather_fig', days: 7, season: 'autumn', color: '#b06ab5', leaf: '#567a44', yield: 'heather_fig' },
  cinder_corn: { id: 'cinder_corn', days: 5, season: 'autumn', color: '#f2ca50', leaf: '#6d9442', yield: 'cinder_corn' },
  frost_radish: { id: 'frost_radish', days: 5, season: 'winter', color: '#a3e2fa', leaf: '#5b9e9a', yield: 'frost_radish' },
  star_tulip: { id: 'star_tulip', days: 7, season: 'winter', color: '#dec9ff', leaf: '#4e8a8a', yield: 'star_tulip' },
  pine_truffle: { id: 'pine_truffle', days: 6, season: 'winter', color: '#6cb89c', leaf: '#366b5d', yield: 'pine_truffle' },
  // Memory crops
  lantern_fig: { id: 'lantern_fig', days: 5, season: 'any', color: '#ffbe4d', leaf: '#56a66e', yield: 'lantern_fig', glow: true },
  clockwork_pear: { id: 'clockwork_pear', days: 6, season: 'any', color: '#ffe06b', leaf: '#4c9e82', yield: 'clockwork_pear', glow: true },
  glimmer_moss: { id: 'glimmer_moss', days: 4, season: 'any', color: '#78f5c7', leaf: '#2a9c7a', yield: 'glimmer_moss', glow: true },
  solstice_rose: { id: 'solstice_rose', days: 7, season: 'any', color: '#ff7fa3', leaf: '#4ca674', yield: 'solstice_rose', glow: true },
  // Hybrids
  dew_mint: { id: 'dew_mint', days: 5, season: 'any', color: '#8af5d5', leaf: '#3b9c83', yield: 'dew_mint', glow: true },
  amber_melon: { id: 'amber_melon', days: 6, season: 'any', color: '#ff9d52', leaf: '#4d9956', yield: 'amber_melon', glow: true },
  autumn_crown: { id: 'autumn_crown', days: 6, season: 'any', color: '#f5b042', leaf: '#5f8a42', yield: 'autumn_crown', glow: true },
  aurora_bloom: { id: 'aurora_bloom', days: 6, season: 'any', color: '#c4b5ff', leaf: '#4f8c94', yield: 'aurora_bloom', glow: true }
};

window.MM.DECODE_ORDER = [
  { seed: 'seed_lantern_fig', fragmentId: 'frag_1', label: 'Lantern Fig' },
  { seed: 'seed_clockwork_pear', fragmentId: 'frag_2', label: 'Clockwork Pear' },
  { seed: 'seed_glimmer_moss', fragmentId: 'frag_3', label: 'Glimmer Moss' },
  { seed: 'seed_solstice_rose', fragmentId: 'frag_4', label: 'Solstice Rose' }
];

window.MM.CONSERVATORY_WINGS = [
  {
    id: 'spring',
    name: 'Spring Wing · Glass Atelier',
    reward: 'Soil Vitality Tier 1 (+25% growth) & Seed Cross-Breeding Bench',
    color: '#7ed98b',
    favorNpc: 'mireille',
    favorItem: 'pruning_key',
    reqs: [
      { item: 'turnip', qty: 2 },
      { item: 'sap', qty: 2 },
      { item: 'copper_ore', qty: 2 },
      { item: 'pruning_key', qty: 1 }
    ]
  },
  {
    id: 'summer',
    name: 'Summer Wing · Geothermal Vault',
    reward: 'Soil Vitality Tier 2 (+50% growth), Deep Root Caves & Aging Barrels',
    color: '#f5b84b',
    favorNpc: 'toma',
    favorItem: 'copper_bellows',
    reqs: [
      { item: 'sun_berry', alt: 'lantern_fig', qty: 1 },
      { item: 'silver_ore', qty: 2 },
      { item: 'oak_syrup', alt: 'sap', qty: 2 },
      { item: 'copper_bellows', qty: 1 }
    ]
  },
  {
    id: 'autumn',
    name: 'Autumn Wing · Brass Rail Atrium',
    reward: 'Soil Vitality Tier 3 (+75% growth) & Repaired Rail Spur Market',
    color: '#e68443',
    favorNpc: 'cassian',
    favorItem: 'rail_seal',
    reqs: [
      { item: 'copper_squash', alt: 'clockwork_pear', qty: 1 },
      { item: 'crystal_shard', qty: 1 },
      { item: 'moss_carp', qty: 2 },
      { item: 'rail_seal', qty: 1 }
    ]
  },
  {
    id: 'winter',
    name: 'Winter Wing · Sundial Core',
    reward: 'Peak Soil Vitality (2× growth), Sundial Tree & Firefly Rain / Meteors',
    color: '#9ad6f5',
    favorNpc: 'pip',
    favorItem: 'prism_dial',
    reqs: [
      { item: 'solstice_rose', alt: 'frost_radish', qty: 1 },
      { item: 'moss_wine', alt: 'aged_cider', qty: 1 },
      { item: 'lantern_eel', alt: 'glass_minnow', qty: 1 },
      { item: 'prism_dial', qty: 1 }
    ]
  }
];

window.MM.CRAFT_RECIPES = [
  { id: 'r_sprinkler', out: 'sprinkler', qty: 1, req: { copper_ore: 2, stone: 4 }, desc: 'Waters 3×3 tiles each morning.' },
  { id: 'r_adv_sprinkler', out: 'adv_sprinkler', qty: 1, req: { silver_ore: 2, crystal_shard: 1 }, unlock: 'progress_or_briar', desc: 'Waters 5×5 tiles each morning.' },
  { id: 'r_barrel', out: 'aging_barrel', qty: 1, req: { wood: 8, copper_ore: 2, sap: 2 }, unlock: 'summer_wing', desc: 'Ages sap, herbs & fruit into artisan goods.' },
  { id: 'r_lamp', out: 'sun_lamp', qty: 1, req: { wood: 4, sap: 2, stone: 2 }, desc: 'Casts a cozy golden glow at night.' },
  { id: 'r_jam', out: 'amber_jam', qty: 1, req: { sap: 2, fiber: 2 }, desc: 'Sweet preserve loved by Briar.' },
  // Cross-breeding recipes (unlocked by Spring Wing)
  { id: 'x_dew_mint', out: 'seed_dew_mint', qty: 2, req: { turnip: 1, clover_tea: 1 }, crossbreed: true, desc: 'Cross-breed Turnip + Meadow Mint.' },
  { id: 'x_amber_melon', out: 'seed_amber_melon', qty: 2, req: { sun_berry: 1, ember_melon: 1 }, crossbreed: true, desc: 'Cross-breed Sun Berry + Ember Melon.' },
  { id: 'x_autumn_crown', out: 'seed_autumn_crown', qty: 2, req: { copper_squash: 1, heather_fig: 1 }, crossbreed: true, desc: 'Cross-breed Copper Squash + Heather Fig.' },
  { id: 'x_aurora_bloom', out: 'seed_aurora_bloom', qty: 2, req: { frost_radish: 1, star_tulip: 1 }, crossbreed: true, desc: 'Cross-breed Frost Radish + Starlight Tulip.' }
];

window.MM.BRIAR_TRADES = [
  { id: 'bt_sprinkler', out: 'sprinkler', qty: 1, req: { hearth_loaf: 1 }, desc: 'Trade 1 Hearth Loaf for a Moss Sprinkler.' },
  { id: 'bt_lamp', out: 'sun_lamp', qty: 1, req: { amber_jam: 1 }, desc: 'Trade 1 Amber Jam for a Sun-Glass Lamp.' },
  { id: 'bt_amber', out: 'amber_seed', qty: 1, req: { mist_soup: 1 }, desc: 'Trade 1 Mist Soup for a glowing Ambered Seed!' },
  { id: 'bt_adv_sprinkler', out: 'adv_sprinkler', qty: 1, req: { lantern_fig: 1 }, desc: 'Trade 1 Lantern Fig for a Brass Sprinkler.' },
  { id: 'bt_barrel', out: 'aging_barrel', qty: 1, req: { spiced_tart: 1 }, desc: 'Trade 1 Spiced Tart for an Aging Barrel.' }
];

window.MM.BULLETIN_QUESTS = [
  { id: 'q_old_wood', title: 'Carved Timber Signposts', track: 'heritage', rep: 18, gold: 120, req: { wood: 8 }, text: 'Old Guard elders want mossy timber posts along the square.' },
  { id: 'q_new_stone', title: 'Brick Walkway Paving', track: 'progress', rep: 18, gold: 135, req: { stone: 8 }, text: 'New Wave planners are paving a dry brick path to the rail spur.' },
  { id: 'q_old_herbs', title: 'Heirloom Tea Night', track: 'heritage', rep: 20, gold: 150, req: { turnip: 2 }, text: 'Share fresh spring roots for the Hearth folklore supper.' },
  { id: 'q_new_copper', title: 'Glasshouse Brackets', track: 'progress', rep: 22, gold: 190, req: { copper_ore: 3 }, text: 'Reinforce the square lampstands with shiny copper.' },
  { id: 'q_old_sap', title: 'Cedar Lantern Resin', track: 'heritage', rep: 22, gold: 180, req: { sap: 4 }, text: 'Seal the folk-festival lanterns against valley drizzle.' },
  { id: 'q_new_fish', title: 'Market Tasting Platter', track: 'progress', rep: 24, gold: 210, req: { moss_carp: 2 }, text: 'Impress arriving rail travelers with pond-fresh supper.' }
];

window.MM.NPCS = {
  mireille: { id: 'mireille', map: 'town', x: 9, y: 10, color: '#6b4f78', hair: '#382a3d', skin: '#e8c4a6', voicePitch: 360, favorite: ['lantern_fig', 'clover_tea', 'sage_leaf', 'star_tulip'], likes: ['turnip', 'amber_seed', 'crystal_shard'] },
  toma: { id: 'toma', map: 'town', x: 20, y: 10, color: '#c97847', hair: '#593622', skin: '#d9a982', voicePitch: 250, favorite: ['hearth_loaf', 'sun_berry', 'ember_melon', 'copper_squash'], likes: ['turnip', 'pea_vine', 'sap'] },
  cassian: { id: 'cassian', map: 'town', x: 15, y: 17, color: '#456b7a', hair: '#2b241f', skin: '#e6bfa0', voicePitch: 210, favorite: ['heather_fig', 'aged_cider', 'moss_wine', 'copper_ore'], likes: ['sun_berry', 'cinder_corn', 'stone'] },
  pip: { id: 'pip', map: 'ridge', x: 10, y: 8, color: '#588c73', hair: '#b85b3d', skin: '#f0ccb0', voicePitch: 440, favorite: ['glass_minnow', 'clockwork_pear', 'star_tulip', 'crystal_shard'], likes: ['spiced_tart', 'frost_radish', 'sap'] },
  briar: { id: 'briar', map: 'ridge', x: 21, y: 13, color: '#78f5c7', hair: '#327858', skin: '#9cf5d2', voicePitch: 560, favorite: ['amber_jam', 'mist_soup', 'glimmer_moss', 'solstice_rose'], likes: ['spiced_tart', 'hearth_loaf', 'lantern_fig'] }
};
