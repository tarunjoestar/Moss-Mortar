// Moss & Mortar — Externalized Localization String Table (en)
// Decoupled from engine code so additional languages can be swapped cleanly.
window.MM = window.MM || {};

window.MM.STRINGS = {
  lang: 'en',
  gameTitle: 'Moss & Mortar',
  gameSubtitle: 'The Blighted Orchard',
  tagline: 'Restore the Clocktower Conservatory. Mend a quiet valley. Keep what matters.',

  ui: {
    newGame: 'New Valley',
    continueGame: 'Continue Save',
    loadBackup: 'Load Backup Day',
    settings: 'Settings',
    play: 'Begin Spring',
    saveAndSleep: 'Sleep & Save',
    cancel: 'Cancel',
    close: 'Close',
    confirm: 'Confirm',
    donate: 'Offer to Wing',
    decode: 'Decode Amber Seed',
    trade: 'Trade',
    buy: 'Buy',
    sell: 'Sell',
    craft: 'Craft',
    talk: 'Talk',
    gift: 'Give Gift',
    claim: 'Accept Favor',
    complete: 'Deliver',
    exportSave: 'Export JSON',
    importSave: 'Import JSON',
    dayLabel: 'Day',
    goldLabel: 'g',
    energyLabel: 'Stamina',
    soilVitality: 'Soil Vitality',
    oldGuard: 'Old Guard',
    newWave: 'New Wave',
    heritageDesc: 'Preserved Folklore — mossy timber, carved lanterns, heirloom recipes.',
    progressDesc: 'Modern Ecotourism — brass glassworks, brick paths, rail buyers.',
    blendedDesc: 'Blended Oakhaven — heritage timber lit by warm brass glass.',
    paused: 'Paused',
    controls: 'WASD/Arrows Move · Space/Click Use Tool · E Interact · 1–8 Hotbar · I Bag · M Map · J Journal · C Craft · Esc Menu',
    fishingPrompt: 'HOLD Space / Mouse to keep the float inside the mossy bar!',
    sleepTitle: 'End of Day Summary',
    sleepShipped: 'Shipped Today',
    sleepTotal: 'Total Earned',
    sleepSaved: 'Saved automatically (previous day backed up).',
    sleepRescue: 'You grew too drowsy past 1:00 AM. Toma Finch carried you home with a warm loaf on the table.',
    wingRestored: 'Conservatory Wing Restored!',
    solsticeTitle: 'The Sundial Tree Awakens — Solstice Festival',
    solsticeBody: 'As the fourth brass gear clicks home, warm glasslight spills over Oakhaven Valley. The Amber Freeze breaks forever. Old Guard elders hang cedar lanterns beside New Wave glass lamps. You can keep tending Brackenroot Estate for as long as you wish.',
    keepPlaying: 'Continue Cozy Life',
    daySpeedLabel: 'Day Length',
    reducedMotionLabel: 'Reduced Flash & Shake',
    soundLabel: 'Audio & Text Bleeps',
    gamepadLabel: 'Gamepad Support',
    rebindTitle: 'Controls (Click to Remap)',
    noSave: 'No save found yet.',
    noBackup: 'No backup day available yet.',
    needTool: 'Select the right tool on your hotbar (1–8).',
    emptyCan: 'Watering can is empty! Refill at the Moss Pond or Well.',
    noEnergy: 'Too tired! Eat bakery food or sleep in your cottage.',
    outOfStock: 'Sold out or not enough gold.',
    crossBreedLocked: 'Restore the Spring Wing (Glass Atelier) to unlock seed cross-breeding.',
    barrelLocked: 'Restore the Summer Wing (Geothermal Vault) to unlock Aging Barrels.',
    railLocked: 'Restore the Autumn Wing to repair the Rail Spur & Traveling Market.',
    caveDeepLocked: 'The deeper root strata are sealed by chilled sap. Restore the Summer Wing to unseal Floors 4–8.',
    blightNote: 'Soil vitality is weak until the Conservatory wings awaken.'
  },

  seasons: {
    spring: 'Spring',
    summer: 'Summer',
    autumn: 'Autumn',
    winter: 'Winter'
  },

  weather: {
    sunny: 'Clear Sun',
    breeze: 'Pollen Breeze',
    rain: 'Soft Rain',
    storm: 'Amber Squall',
    firefly_rain: 'Firefly Rain',
    meteor_shower: 'Meteor Shower'
  },

  maps: {
    farm: 'Brackenroot Estate',
    town: 'Oakhaven Square',
    conservatory: 'Clocktower Conservatory',
    mine: 'Conservatory Root Caves',
    ridge: 'Ridge Tower & Forest Well'
  },

  introSlides: [
    {
      speaker: 'Brackenroot Deed',
      body: 'No inheritance. No dying wish from a distant grandfather. Just a burnt-out city botanist buying a crooked orchard at the edge of Oakhaven Valley with everything left in savings.'
    },
    {
      speaker: 'Pip Hale (Radio Static)',
      body: '...kzzzt—welcome to Oakhaven. Mind the chill in the soil. Ever since the Clocktower Conservatory cracked during the Amber Freeze, the seasons forgot how to take turns.'
    },
    {
      speaker: 'The Quiet Feud',
      body: 'Half the valley clings to Old Guard folklore so nothing gets forgotten. The other half chases New Wave glass-and-rail so the town survives. No villains here—just neighbors afraid of losing home.'
    }
  ],

  journalFragments: [
    {
      id: 'frag_1',
      title: 'I. The Architect\'s Letter',
      text: 'I did not seal the Conservatory out of malice. When the city syndicate offered to buy the glasshouse and turn our orchard into a gated resort, half the council begged me to open the rails. The other half begged me to lock the doors.'
    },
    {
      id: 'frag_2',
      title: 'II. Why the Pendulum Stopped',
      text: 'During the worst frost in memory, we rerouted every ounce of steam from the Sundial Tree to keep the town bakery and seed vault from freezing. The gears held Oakhaven warm—at the cost of cracking the four wings.'
    },
    {
      id: 'frag_3',
      title: 'III. The Pact Under the Roots',
      text: 'The Moss-Sprite Briar gathered our last living heirloom seeds and wrapped them in golden Conservatory sap. "Hide them where miners and anglers listen," Briar whispered. "Wait for someone stubborn enough to dig."'
    },
    {
      id: 'frag_4',
      title: 'IV. The Final Chord',
      text: 'Remembering is not the opposite of changing. Mortar holds old stone together; moss softens new edges. When both sides light the Sundial together, Oakhaven will finally keep its own time.'
    }
  ],

  npcs: {
    mireille: {
      name: 'Dr. Mireille Voss',
      role: 'Botanist · Voss Herbarium',
      bio: 'Sharp-tongued archivist who refuses to let Oakhaven\'s heirloom flora disappear. Decodes Ambered Seeds.',
      greetings: [
        'Hmph. Wipe the cave mud off before you track spores onto my herbarium table.',
        'The soil still feels sluggish, doesn\'t it? Bring me Ambered Seeds if you dig any up.',
        'Everyone treats the old Conservatory like a monument. It\'s a machine, botanist. It wants work.'
      ],
      heartLines: [
        'You actually listen to what the roots are telling you. Here—take my spare Pruning Key for the Spring Wing.',
        'I wrote the last margin notes in the Conservatory ledger before the Freeze. Maybe I was too afraid to let anyone help.',
        'Funny... I used to think saving a seed meant locking it in glass. Watching you plant it taught me better.'
      ],
      choices: [
        {
          prompt: 'How should we catalog the recovered Conservatory seeds?',
          options: [
            { label: 'Keep them in Oakhaven\'s folklore ledger (Old Guard)', track: 'heritage', amount: 12, reply: 'Good. Names matter. A Turnip called "Grandma\'s Frostbulb" survives longer than a serial number.' },
            { label: 'Publish open cross-breeding charts for travelers (New Wave)', track: 'progress', amount: 12, reply: 'Bold. I suppose sharing the blueprint stops a single frost from erasing it all.' }
          ]
        }
      ]
    },
    toma: {
      name: 'Toma Finch',
      role: 'Baker · Hearth & Crumb',
      bio: 'Runs the town café at dawn, naps on flour sacks at dusk, and drags sleepy farmers home after 1:00 AM.',
      greetings: [
        'Morning! Oven\'s hot and my eyelids are held up by espresso fumes.',
        'Don\'t skip dinner out in those caves. If you collapse, I\'m charging you a cinnamon bun lecture.',
        'Smell that? Sourdough starter from before the Amber Freeze. Still kicking.'
      ],
      heartLines: [
        'You\'ve been hauling half the valley on your back. Borrow the Copper Bellows—they\'ll warm the Summer Wing right up.',
        'When the pipes froze, we baked loaves day and night so nobody sat cold. Folks forget we\'re on the same side.',
        'When the Sundial turns again, first batch of Solstice tarts is on the house.'
      ],
      choices: [
        {
          prompt: 'Should the café expand its menu for the weekend market?',
          options: [
            { label: 'Stick to heritage hearth loaves & folklore recipes (Old Guard)', track: 'heritage', amount: 12, reply: 'My arms thank you. Nothing beats a crust baked the way Oakhaven remembers.' },
            { label: 'Add glasshouse berry tarts to draw rail visitors (New Wave)', track: 'progress', amount: 12, reply: 'Ooh, that would actually pay off the chimney mortar before winter!' }
          ]
        }
      ]
    },
    pip: {
      name: 'Pip Hale',
      role: 'Radio Operator · Ridge Tower',
      bio: 'Broadcasts forecasts, soil readings, and secret storm signals from a creaky ridge mast.',
      greetings: [
        'Loud and clear! Static says wind\'s turning gentle toward the estate.',
        'Check your cottage radio each morning—sometimes the glass picks up old Conservatory chimes!',
        'The Forest Well behind my tower hums whenever a meteor shower is due.'
      ],
      heartLines: [
        'I tuned this Prism Dial off the old beacon mast. Take it for the Winter Wing whenever you\'re ready.',
        'Everyone thinks I just love wires. Truth is, radio is how I make sure nobody in the valley feels stranded.',
        'Wait till you hear Firefly Rain on shortwave. Sounds like glass wind-chimes.'
      ],
      choices: [
        {
          prompt: 'What should I broadcast on the evening valley frequency?',
          options: [
            { label: 'Old folklore stories & twilight chimes (Old Guard)', track: 'heritage', amount: 12, reply: 'Copy that! The elders always leave their porch radios humming for those.' },
            { label: 'Weather alerts & tourist market train times (New Wave)', track: 'progress', amount: 12, reply: 'Smart! Travelers will know exactly when the valley blooms.' }
          ]
        }
      ]
    },
    cassian: {
      name: 'Cassian Mercer',
      role: 'Reluctant Heir · Mercer Vineyard',
      bio: 'Inherited a failing hillside vineyard and argues loudly with anyone—mostly because he hates watching the town shrink.',
      greetings: [
        'If you\'re here to tell me how to prune vines, save it. I\'m drowning in ledgers.',
        'Look around. Half the benches need paint. Wanting a working rail spur doesn\'t make me a villain.',
        'Alright, I admit it—your Brackenroot crops actually look healthy. How are you doing that?'
      ],
      heartLines: [
        'Fine. You win. Here\'s the Mercer Rail Seal—the Autumn Wing needs it more than my desk drawer does.',
        'I never wanted to tear down Oakhaven. I just didn\'t want to be the last person turning out the lights.',
        'Old timber, new glass... maybe the valley doesn\'t have to pick one after all.'
      ],
      choices: [
        {
          prompt: 'The vineyard fence collapsed. How should we rebuild it?',
          options: [
            { label: 'Hand-carved mossy cedar posts (Old Guard)', track: 'heritage', amount: 12, reply: '...Yeah. It does look warm against the vines. I forgot how quiet timber feels.' },
            { label: 'Brick pillars & sleek brass trellises (New Wave)', track: 'progress', amount: 12, reply: 'Built to last fifty winters. Now we\'re talking.' }
          ]
        }
      ]
    },
    briar: {
      name: 'Briar',
      role: 'Moss-Sprite · Forest Well',
      bio: 'A lantern-small spirit woven from sap and memory. Trades ancient blueprints for odd dishes and glowing crops.',
      greetings: [
        '~bloop!~ Soil smells less sleepy today, dig-friend!',
        'Bring Briar strange warm food or glowing jam. Briar shares brass secrets!',
        'Old Stone and New Glass argue like two robins over one berry. Silly giants.'
      ],
      heartLines: [
        'Briar hid the Ambered Seeds so nobody would break them in anger. Thank you for waking them gently.',
        'Moss holds water. Mortar holds walls. You hold both!'
      ],
      choices: []
    }
  }
};
