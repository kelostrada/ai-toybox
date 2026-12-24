/* The author. FG.profile(n) returns everything the guide says about a bird:
   names, measurements, range, egg, and the field notes. Names and notes are
   derived from the same genome the illustrator uses, so a bird called
   "Saffron-crowned" really has a saffron crown. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const FG = root.FG;

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const an = (s) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + s;
  const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

  const FAMILIES = {
    songbird: { en: 'Quibblers and allies', la: 'Cavillidae', one: 'quibbler' },
    puff: { en: 'Dumplings', la: 'Globulidae', one: 'dumpling' },
    wader: { en: 'Ponderers', la: 'Cogitatoridae', one: 'ponderer' },
    longtail: { en: 'Ribbontails', la: 'Taeniuridae', one: 'ribbontail' },
    duck: { en: 'Bobbers', la: 'Fluitantidae', one: 'bobber' },
    hummer: { en: 'Glints', la: 'Scintillidae', one: 'glint' },
    raptor: { en: 'Glowerers', la: 'Torvidae', one: 'glowerer' },
    bigbill: { en: 'Grandbills', la: 'Magnirostridae', one: 'grandbill' },
    runner: { en: 'Scurriers', la: 'Festinantidae', one: 'scurrier' },
  };

  const NOUNS = {
    songbird: ['Quibbler', 'Mumblewing', 'Thornwhistle', 'Fretlark', 'Nettlewren', 'Dawdlefinch', 'Murmurchat', 'Brambletit', 'Fussbudget', 'Natterer', 'Mutterer', 'Pipsqueak', 'Thimblefinch', 'Crumbcatcher', 'Whatnot', 'Gadabout', 'Fidget', 'Worrywart', 'Afterthought', 'Passerby', 'Bystander', 'Hedgeclerk'],
    puff: ['Dumpling', 'Pompom', 'Pudding', 'Crumpet', 'Dollop', 'Thimble', 'Bumblequail', 'Pebblewren', 'Tufflet', 'Button', 'Bobbin'],
    wader: ['Ponderer', 'Dawdler', 'Lingerer', 'Muser', 'Reedpacer', 'Stiltwalker', 'Puddleheron', 'Procrastinator', 'Mudlark', 'Ditherer'],
    longtail: ['Ribbontail', 'Kitetail', 'Pennant', 'Bannerbird', 'Tasselback', 'Whiptail', 'Streamerwren', 'Trainfinch'],
    duck: ['Bobber', 'Dinghy', 'Flotsam', 'Pondskiff', 'Paddlewit', 'Driftwigeon', 'Coracle', 'Bathtoy'],
    hummer: ['Glint', 'Sunmote', 'Dewdart', 'Nectarwisp', 'Thistlespark', 'Whirligig', 'Zephyrette', 'Glimmerwing'],
    raptor: ['Glowerer', 'Harrumph', 'Scowl', 'Grimhawk', 'Frownfalcon', 'Sternkite', 'Disapprover'],
    bigbill: ['Grandbill', 'Lanternbill', 'Ladlebeak', 'Trumpetbill', 'Shoehorn', 'Gondolabill', 'Scoopface'],
    runner: ['Scurrier', 'Dustrunner', 'Latecomer', 'Commuter', 'Scamperquail', 'Trotter', 'Hurrier', 'Pathwalker'],
  };

  /* Genus = a doubtful Latin or Greek root + a real ornithological ending. */
  const ROOTS = ['Dubi', 'Nugi', 'Garruli', 'Susurri', 'Cuncti', 'Haesiti', 'Somni', 'Tintinno', 'Osciti', 'Titubo', 'Murmuri', 'Crepito', 'Sibilo', 'Pigro', 'Nebulo', 'Umbro', 'Lucerno', 'Fabulo', 'Ficto', 'Vagulo', 'Blatero', 'Balbuti', 'Queruli', 'Mendaci', 'Nulli', 'Chimaero', 'Phantasmo', 'Pseudo', 'Oniro', 'Mytho', 'Crypto', 'Hypno', 'Nephelo'];
  const ENDINGS = {
    songbird: [['ornis', 'm'], ['cichla', 'f'], ['spiza', 'f'], ['thraupis', 'f'], ['myias', 'm'], ['pipra', 'f'], ['sylvia', 'f']],
    puff: [['ornis', 'm'], ['pipra', 'f'], ['parus', 'm'], ['regulus', 'm'], ['cichla', 'f']],
    wader: [['ibis', 'f'], ['pelargus', 'm'], ['dytes', 'm'], ['scopus', 'm'], ['tringa', 'f'], ['herodias', 'f']],
    longtail: [['ura', 'f'], ['cercus', 'm'], ['pteryx', 'f'], ['ornis', 'm']],
    duck: [['netta', 'f'], ['anas', 'f'], ['nessa', 'f'], ['dytes', 'm']],
    hummer: [['trochilus', 'm'], ['lampis', 'f'], ['ornis', 'm']],
    raptor: [['aetus', 'm'], ['hierax', 'm'], ['falco', 'm'], ['buteo', 'm'], ['circus', 'm']],
    bigbill: [['rhynchus', 'm'], ['ramphus', 'm'], ['ceros', 'm']],
    runner: [['dromus', 'm'], ['perdix', 'f'], ['coturnix', 'f'], ['gallus', 'm']],
  };
  const AUTHORS = ['Pennywhistle', 'Quillfeather', 'von Zwitscher', 'de la Plume', 'Birdwhistle', 'Brambling', 'Featherstonehaugh', 'Okafor-Wren', 'Tanaka & Finch', 'Marchetti', 'Lindqvist', 'Abernathy', 'Nakamura-Hale', 'Dunnock', 'Oyelaran', 'Vogelsang', 'ibn Tayr', "L'Oiseau", 'Castellanos', 'Thistlewood'];

  /* [English modifier, Latin epithet, optional habitat it requires] */
  const MODIFIERS = [
    ['Lesser', 'minor'], ['Greater', 'major'], ['Least', 'minimus'], ['Great', 'magnus'], ['Little', 'pusillus'],
    ['Pygmy', 'pygmaeus'], ['Common', 'vulgaris'], ['Dusky', 'obscurus'], ['Pale', 'pallidus'], ['Elegant', 'elegans'],
    ['Splendid', 'splendidus'], ['Magnificent', 'magnificus'], ['Superb', 'superbus'], ['Modest', 'modestus'],
    ['Plain', 'inornatus'], ['Drab', 'sordidus'], ['Solitary', 'solitarius'], ['Sociable', 'gregarius'],
    ['Melancholy', 'melancholicus'], ['Hesitant', 'haesitans'], ['Reluctant', 'invitus'], ['Sleepy', 'somniculosus'],
    ['Apologetic', 'paenitens'], ['Indignant', 'indignatus'], ['Bewildered', 'perplexus'], ['Tentative', 'incertus'],
    ['Unexpected', 'inexpectatus'], ['Overdue', 'tardus'], ['Probable', 'probabilis'], ['Alleged', 'dubius'],
    ['Disputed', 'ambiguus'], ['Punctual', 'punctualis'], ['Wandering', 'vagans'], ['Unremarkable', 'inconspicuus'],
    ['Suspicious', 'suspiciosus'], ['Distracted', 'distractus'], ['Forgetful', 'immemor'], ['Nervous', 'trepidus'],
    ['Secretive', 'occultus'], ['Garrulous', 'garrulus'], ['Mourning', 'lugubris'], ['Whispering', 'susurrans'],
    ['Imaginary', 'imaginarius'], ['Earnest', 'serius'],
    ['Mountain', 'montanus', 'montane'], ['Cloud-forest', 'nubicola', 'montane'], ['Marsh', 'palustris', 'marsh'],
    ['Reed', 'arundinaceus', 'marsh'], ['Forest', 'sylvaticus', 'forest'], ['Woodland', 'nemoralis', 'forest'],
    ['Shore', 'littoralis', 'coast'], ['Island', 'insularis', 'second'], ['Island', 'insularis', 'after'],
    ['Islet', 'insularis', 'last'], ['Sea', 'marinus', 'offshore'], ['Meadow', 'pratensis', 'lowland'],
    ['Garden', 'hortensis', 'lowland'], ['Northern', 'borealis', 'north'], ['Southern', 'australis', 'south'],
  ];

  const BACK_NAMES = {
    olive: ['Olive', 'olivaceus'], moss: ['Mossy', 'muscosus'], slate: ['Slaty', 'schistaceus'], ash: ['Ashy', 'cinereus'],
    umber: ['Umber', 'umbrinus'], chestnut: ['Chestnut', 'castaneus'], tawny: ['Tawny', 'fulvus'], soot: ['Sooty', 'fuliginosus'],
    indigo: ['Indigo', 'indigoticus'], teal: ['Sea-green', 'thalassinus'], cobalt: ['Cobalt', 'caeruleus'],
    leaf: ['Verdant', 'prasinus'], brick: ['Russet', 'lateritius'], plum: ['Vinaceous', 'vinaceus'], snow: ['Snowy', 'niveus'],
    mustard: ['Mustard', 'luteus'], rosewood: ['Rosy', 'roseus'], sky: ['Powder-blue', 'caerulescens'],
  };
  const BELLY_NAMES = {
    white: ['White', 'albi', 'leuco'], cream: ['Cream', 'ochracei', 'ochro'], buff: ['Buff', 'fulvi', 'xantho'],
    lemon: ['Lemon', 'flavi', 'xantho'], apricot: ['Apricot', 'aurantii', 'pyrrho'], rufous: ['Rufous', 'rufi', 'pyrrho'],
    pearl: ['Pearl', 'cinerei', 'polio'], blush: ['Rosy', 'rosei', 'rhodo'], black: ['Black', 'nigri', 'melano'],
  };

  /* ---------- where it lives ---------- */

  const HABITATS = {
    montane: { w: 2, zone: 'cloud forest', place: 'on the upper slopes of Mt. Perhaps', morphs: 'songbird puff longtail hummer raptor bigbill' },
    forest: { w: 4, zone: 'broadleaf forest', place: 'across the interior of Conjecture', morphs: 'songbird puff longtail hummer raptor bigbill runner' },
    north: { w: 2, zone: 'forest and forest edge', place: 'in the north of Conjecture, from Cape Maybe to the foothills', morphs: 'songbird puff longtail hummer raptor bigbill runner' },
    south: { w: 2, zone: 'open woodland', place: 'in the south of Conjecture, below the Tentative Hills', morphs: 'songbird puff longtail raptor bigbill runner' },
    lowland: { w: 3, zone: 'scrub, gardens and field margins', place: 'in the lowlands of all the larger islands', morphs: 'songbird puff runner raptor longtail hummer' },
    marsh: { w: 3, zone: 'reedbeds and wet meadows', place: 'in the Dithering Marshes', morphs: 'wader duck songbird puff runner' },
    coast: { w: 3, zone: 'sheltered coasts and estuaries', place: 'throughout the Conjecture Isles', morphs: 'wader duck raptor runner' },
    offshore: { w: 2, zone: 'inshore waters', place: 'around all the islands, coming ashore only to breed, and then reluctantly', morphs: 'duck wader' },
    second: { w: 1.6, zone: 'all habitats', place: 'on the Isle of Second Thoughts, to which it is endemic', morphs: 'songbird puff longtail hummer raptor bigbill runner wader duck' },
    after: { w: 1, zone: 'windswept turf', place: 'on The Afterthoughts, three islets with a combined area smaller than its scientific name', morphs: 'songbird puff runner wader' },
    last: { w: 0.7, zone: 'bare rock', place: 'on Last Resort and nowhere else', morphs: 'puff runner wader raptor duck' },
    everywhere: { w: 2, zone: 'almost any habitat', place: 'on every island in the group', morphs: 'songbird puff raptor runner duck' },
  };

  const RANGE_NOTES = [
    'Absent from the rest of the archipelago, and from everywhere else.',
    'Sedentary. Individuals have been known to move several metres.',
    'Vagrants have reached Last Resort, presumably by mistake.',
    'Numbers rise in winter, when nobody is counting.',
    'Local and patchy; where one is found, another is usually just leaving.',
    'Best looked for at dawn along the Cape Maybe road, while facing the other way.',
    'Reported twice from the mainland, which does not exist either.',
    'Its range has not changed since records began, or before.',
    'Common where it occurs, which is nowhere.',
    'Mapped in 1911 from a single sighting by a man who had lost his glasses.',
    'Wanders after storms, and has twice been found indoors.',
    'Present all year, although it denies this.',
    'The edge of its range follows no feature anyone has been able to identify.',
  ];

  const STATUS_NOTES = [
    'Population stable at zero.',
    'Not declining. Not anything.',
    'No recent records, and no old ones.',
    'Considered secure, in the sense that nothing further can happen to it.',
    'Last assessed never. Trend presumed flat.',
    'Of no conservation concern whatsoever.',
    'Protected throughout its range by not being there.',
    'No threats identified. No bird identified either.',
    'Numbers have neither risen nor fallen, there being none.',
    'Immune to habitat loss, having no habitat to lose.',
    'Census pending. It has been pending for some time.',
  ];

  /* ---------- habits ---------- */

  const HABITS = {
    songbird: [
      'Forages in the lower canopy for small insects, working each branch twice in case it missed something.',
      'Gleans aphids, lint and the occasional loose thread.',
      'Takes seeds and berries, and anything left unattended on a windowsill.',
      'Feeds in loose, argumentative flocks that agree on nothing but the time.',
      'Follows gardeners at a polite distance, then eats what they planted.',
      'Hawks insects from a favourite perch, returning to it long after the tree has gone.',
      'Spends much of the day rearranging the same six twigs.',
    ],
    puff: [
      'Hops rather than walks, and rolls rather than hops when the slope allows.',
      'Feeds on seeds, crumbs and small berries, swallowed whole with visible effort.',
      'Fluffs to nearly twice its size in cold weather and does not fully deflate until May.',
      'Roosts in tight rows along a branch; the bird on the end is replaced hourly.',
      'Bathes with enthusiasm in puddles too shallow for the purpose.',
      'Too round to turn quickly, it waits for threats to walk round to the front.',
    ],
    wader: [
      'Stands motionless in shallow water for hours, apparently thinking.',
      'Feeds on small fish and tadpoles, each inspected at length before swallowing.',
      'Walks with slow, deliberate steps, as though the mud might be listening.',
      'Probes soft mud for worms, withdrawing the bill now and then to check it is still there.',
      'Usually seen standing on one leg; which leg is the subject of a long-running study.',
      'Arrives at the water early and leaves late, having caught very little.',
    ],
    longtail: [
      'Flies in shallow, looping arcs, the tail arriving a moment after the bird.',
      'Takes insects on the wing, then spends some minutes putting its tail back in order.',
      'Perches high and in the open, turning often so the tail may be admired from all sides.',
      'Feeds on fruit and large insects. Cannot reverse.',
      'In high wind it is steered largely by its tail and ends up wherever that is going.',
      'Males display by trailing the tail slowly past a female, who is generally looking elsewhere.',
    ],
    duck: [
      'Dabbles at the surface for weed and small snails, upending only when sure nobody is watching.',
      'Floats in loose rafts that drift downwind together and seem surprised on arrival.',
      'Dives briefly and surfaces exactly where it started, looking pleased.',
      'Feeds by night and sleeps on the water by day, turning slowly like a compass needle.',
      'Paddles in wide circles when undecided, which is often.',
      'Takes bread when offered and remembers who offered it.',
    ],
    hummer: [
      'Hovers at tubular flowers, visiting each in strict rotation and resenting interruptions.',
      'Feeds on nectar and very small insects, resting for four seconds at a time.',
      'Defends a single flowering shrub against all comers, including bees, butterflies and the wind.',
      'Its wingbeats are too fast to count, though several observers claim to have finished.',
      'Enters a nightly torpor and is hard to rouse before its first flower.',
      'Weighs less than its reputation and behaves accordingly.',
    ],
    raptor: [
      'Hunts from a high perch, watching the ground with an expression of settled disappointment.',
      'Soars on midday thermals, descending only to disapprove of something more closely.',
      'Takes voles, large beetles and the occasional unattended sandwich.',
      'Mobbed constantly by smaller birds, which it endures with visible restraint.',
      'Prey is carried to a favourite post, where it is plucked, examined and usually found wanting.',
      'Pairs hold the same territory for decades and are not known to have enjoyed it.',
    ],
    bigbill: [
      'Plucks fruit with the bill tip, tosses it up, and catches it roughly one time in three.',
      'The bill is hollow and very light, which the bird tends to forget on windy days.',
      'Feeds on figs, palm fruit and anything that resembles them from a distance.',
      'Sleeps with the bill laid along its back, there being nowhere else to put it.',
      'Moves through the canopy in noisy family parties, bill first.',
      'Turns its whole body to look at things; the alternative has been tried.',
    ],
    runner: [
      'Runs in short, urgent bursts, stopping suddenly as though it has remembered something.',
      'Prefers running to flying, and will run to the far end of a field in order to walk back.',
      'Feeds on seeds, ants and small lizards, taken at a trot.',
      'Family parties cross open ground in single file, the last bird always some way behind.',
      'Dust-bathes daily in the same hollow, which it guards between baths.',
      'Flies only when pressed, and lands as soon as honour is satisfied.',
    ],
  };

  const NESTS = {
    default: [
      'Nest a neat cup of moss and spider silk in a low fork.',
      'Nests in a tree cavity, which it enlarges every year and never finishes.',
      'Builds a domed nest of grass with a side entrance and, now and then, a second entrance it never uses.',
      'Nest a loose platform of sticks that looks abandoned even when occupied.',
    ],
    ground: [
      'Nest a shallow scrape, lined with a single feather for the look of the thing.',
      'Nests on the ground under whatever happens to be leaning.',
    ],
    water: [
      'Nests on the ground near water, under whatever happens to be leaning.',
      'Nest a floating heap of weed, moored to a reed stem and prone to drift.',
      'Nests in reedbeds, in a deep woven cup slung between four stems.',
    ],
    hummer: ['Nest a thimble of plant down and cobweb, saddled on a twig.'],
    raptor: ['Nest a huge platform of sticks, added to yearly and never once tidied.', 'Nests on a cliff ledge chosen chiefly for the view.'],
  };

  const ID_CLOSERS = [
    'Sexes alike.',
    'Sexes alike, which causes no end of confusion at the nest.',
    'Female similar but more sceptical.',
    'Juveniles are duller and know it.',
    'Juvenile resembles the adult, only more surprised.',
    'Unmistakable, though often mistaken.',
    'Not easily confused with anything, including itself.',
    'In poor light it resembles a leaf. In good light, a better leaf.',
    'Males moult into this plumage in spring and regret it by autumn.',
    'Female similar; immatures browner and less sure of themselves.',
    'Appears larger in flight and smaller in the hand, where it is never found.',
    'Winter plumage similar, but worn with less conviction.',
    'Usually seen from behind, which is its better side.',
    'Rarely holds still long enough for any of this to be checked.',
    'Looks different in every book, this one included.',
    'Immatures lack the adult’s markings and most of its confidence.',
  ];

  const VOICE_NOTES = [
    'Sings from an exposed perch at first light, and again whenever it believes it is alone.',
    'Delivered from deep cover, with evident reluctance.',
    'Both sexes sing; neither listens.',
    'Most vocal just before rain, or just after being ignored.',
    'The song carries a surprising distance, most of it in the wrong direction.',
    'Often the first bird to sing at dawn and the first to stop.',
    'Pairs duet, slightly out of time.',
    'Sings year-round but only means it in spring.',
    'Falls silent when approached, and resumes once you have given up.',
    'Calls constantly in flight, mostly directions.',
    'Heard far more often than seen, and seen never.',
    'Neighbouring males answer with the same song, pitched slightly higher out of spite.',
    'The alarm call is identical, only faster.',
    'Young birds practise quietly in autumn and are visibly embarrassed.',
    'Stops abruptly, as if it has lost its place.',
  ];

  /* what the song is said to say, by number of beats */
  const MNEMONICS = {
    1: ['no', 'well', 'hmm', 'oh', 'what', 'tsk'],
    2: ['oh dear', 'not now', 'who, me?', "tea's up", 'ah well', 'again?', 'really?', 'too late'],
    3: ['oh, go on', "where's my hat", 'more tea, please', 'not today', 'after you', 'is that so', 'mind the step', 'who said that'],
    4: ['any biscuits?', 'mind the puddle', 'did you lock it?', 'not my problem', 'who moved my twig', 'well I never', "mustn't grumble", 'never mind then'],
    5: ['where did I put it', 'I had it right here', 'five more minutes, please', 'surely not Tuesday', 'pass me the butter', 'I beg your pardon', 'put the kettle on', 'is this seat taken'],
    6: ['where did I leave my keys', 'nobody told me that', 'that is not what I said', 'it was like that when I came', 'I was here before you', 'please stop moving the hedge'],
    7: ['I think I left the stove on', 'has anyone seen my hat', 'I only came in for tea', 'somebody has moved my branch', 'I am not a morning bird', 'did you remember the keys'],
    8: ['I told you it would rain today', 'who put the kettle on the roof', 'nobody tells me anything', "I'm sure it was here yesterday", 'we should have left an hour ago', 'that is not where the teapot goes', 'has anybody fed the cat', 'it was never going to work'],
    9: ['please do not ask me about the eggs', 'I would have brought a coat if I had known', 'there was a perfectly good twig right here', 'I have been meaning to return your ladder', 'do you happen to know when the bus leaves'],
    10: ['the minutes of the last meeting', 'the shipping forecast, read at speed', 'a full apology, with footnotes', 'the terms and conditions, unabridged'],
  };

  const WEIGHTS = [
    [4, 'sugar cube', 'sugar cubes'], [7, 'pencil', 'pencils'], [23, 'AA battery', 'AA batteries'],
    [58, 'tennis ball', 'tennis balls'], [95, 'deck of cards', 'decks of cards'], [200, 'paperback novel', 'paperback novels'],
    [450, 'loaf of bread', 'loaves of bread'], [1000, 'bag of sugar', 'bags of sugar'], [2300, 'house brick', 'house bricks'],
  ];
  const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six'];

  /* ---------- eggs ---------- */

  const EGG_GROUNDS = [
    { prose: 'white', L: 0.96, C: 0.012, h: 95, w: 3 },
    { prose: 'cream', L: 0.93, C: 0.04, h: 90, w: 3 },
    { prose: 'pale blue', L: 0.88, C: 0.05, h: 205, w: 3 },
    { prose: 'blue-green', L: 0.82, C: 0.07, h: 182, w: 2.5 },
    { prose: 'olive-buff', L: 0.77, C: 0.06, h: 105, w: 2 },
    { prose: 'pinkish buff', L: 0.86, C: 0.05, h: 45, w: 2 },
    { prose: 'brick-red', L: 0.6, C: 0.11, h: 42, w: 1 },
    { prose: 'deep green', L: 0.42, C: 0.06, h: 168, w: 0.8 },
  ];
  const EGG_MARKS = [
    { k: 'plain', prose: 'unmarked', w: 3 },
    { k: 'speckled', prose: 'finely speckled with {ink}', w: 4 },
    { k: 'blotched', prose: 'boldly blotched with {ink}', w: 3 },
    { k: 'wreathed', prose: 'with a wreath of {ink} spots at the larger end', w: 2.5 },
    { k: 'scrawled', prose: 'scrawled with {ink}, as if signed', w: 2 },
    { k: 'plaid', prose: 'faintly plaid, for reasons not understood', w: 0.5 },
  ];
  const EGG_INKS = [
    { prose: 'chestnut', L: 0.42, C: 0.09, h: 45 }, { prose: 'umber', L: 0.36, C: 0.05, h: 60 },
    { prose: 'purplish grey', L: 0.5, C: 0.04, h: 320 }, { prose: 'black', L: 0.25, C: 0.01, h: 280 },
    { prose: 'rust', L: 0.52, C: 0.13, h: 40 },
  ];
  const CLUTCH = {
    songbird: [3, 5], puff: [4, 7], wader: [2, 4], longtail: [2, 3], duck: [6, 11],
    hummer: [2, 2], raptor: [1, 3], bigbill: [2, 4], runner: [5, 12],
  };

  /* ---------- naming ---------- */

  /* Everything about the plumage worth naming a bird after, with the Latin
     or Greek epithets that say the same thing. */
  function features(g) {
    const c = g.col, k = g.marks, a = c.accent, out = [];
    const W = FG.PIGMENTS.WHITE, K = FG.PIGMENTS.BLACK;
    const pig = (key) => (key === 'accent' ? a : key === 'dark' ? K : W);
    const add = (w, adj, eps) => out.push({ w, adj, eps });
    if (k.cap) {
      const p = pig(k.cap);
      add(5, `${p.name}-${g.crest ? 'crested' : FG.rng('fx:' + g.n)() < 0.5 ? 'crowned' : 'capped'}`,
        g.crest ? [p.gr + 'lophus'] : [p.la + 'ceps', p.la + 'capillus', p.gr + 'cephalus']);
    }
    if (k.hood) {
      const p = pig(k.hood);
      add(5, k.hood === 'dark' ? 'Hooded' : `${p.name}-headed`, k.hood === 'dark' ? ['cucullatus', 'melanocephalus'] : [p.gr + 'cephalus', p.la + 'ceps']);
    }
    if (k.throat) {
      const p = pig(k.throat);
      add(5, k.throat === 'dark' ? 'Bearded' : `${p.name}-throated`, k.throat === 'dark' ? ['barbatus', 'nigrigularis'] : [p.la + 'gularis', p.gr + 'laemus']);
    }
    if (k.cheek) { const p = pig(k.cheek); add(4, `${p.name}-cheeked`, [p.gr + 'genys', p.gr + 'tis']); }
    if (k.collar) { const p = pig(k.collar); add(4, k.collar === 'white' ? 'Ring-necked' : `${p.name}-collared`, ['torquatus', p.la + 'collis']); }
    if (k.mask) add(3, 'Masked', ['personatus', 'larvatus']);
    if (k.brow) add(3, c.back.L > 0.8 ? 'Black-browed' : 'White-browed', c.back.L > 0.8 ? ['melanophrys'] : ['leucophrys', 'superciliosus']);
    if (k.eyeRing) add(3, 'Spectacled', ['conspicillatus', 'ophthalmicus']);
    if (k.panel) add(4, `${a.name}-winged`, [a.la + 'pennis', a.gr + 'pterus']);
    if (k.wingBars) add(1.5, 'Bar-winged', ['bifasciatus']);
    if (k.bellyMarks) {
      const m = { spots: ['Spotted', ['maculatus', 'guttatus']], streaks: ['Streaked', ['striatus', 'lineatus']], bars: ['Barred', ['fasciatus', 'undulatus']], scallops: ['Scaly', ['squamatus']] }[k.bellyMarks];
      add(3, m[0], m[1]);
    }
    if (k.tailBands) add(2, 'Band-tailed', ['fasciatus']);
    if (k.tailTips === 'white') add(1.5, 'White-tipped', ['apicalis']);
    if (g.crest && !k.cap) add(3.5, g.crest === 'plume' ? 'Plumed' : g.crest === 'pins' ? 'Crowned' : g.crest === 'tuft' ? 'Tufted' : 'Crested', g.crest === 'plume' ? ['plumifer'] : g.crest === 'pins' ? ['coronatus'] : ['cristatus']);
    const tails = { streamers: ['Ribbon-tailed', ['taeniurus', 'longicauda']], racket: ['Racket-tailed', ['discurus']], lyre: ['Lyre-tailed', ['lyra']], longwedge: ['Long-tailed', ['longicauda', 'macrourus']], forked: ['Fork-tailed', ['furcatus', 'forficatus']], fan: ['Fan-tailed', ['flabelliformis']] };
    if (tails[g.tail.type]) add(g.morphName === 'longtail' ? 3 : 2, tails[g.tail.type][0], tails[g.tail.type][1]);
    const bills = { sickle: ['Sickle-billed', ['falcirostris', 'falcinellus']], spatula: ['Spoon-billed', ['cochlearius', 'platyrhynchus']], dagger: ['Spear-billed', ['longirostris']], hook: ['Hook-billed', ['uncinatus']] };
    if (bills[g.beak.type]) add(g.beak.type === 'hook' ? 1 : 3.5, bills[g.beak.type][0], bills[g.beak.type][1]);
    if (g.morphName === 'bigbill' || (c.bill.C > 0.12 && c.bill.k !== 'yellow')) {
      const roots = { yellow: ['flavi', 'xantho'], orange: ['aurantii', 'pyrrho'], red: ['rubri', 'erythro'], pink: ['rosei', 'rhodo'] }[c.bill.k];
      if (roots) add(3, `${cap(c.bill.prose)}-billed`, [roots[0] + 'rostris', roots[1] + 'rhynchus']);
    }
    if (!c.selfColoured && c.belly.k !== 'white' && c.belly.k !== 'cream') {
      const b = BELLY_NAMES[c.belly.k];
      if (b) add(2.5, `${b[0]}-${FG.rng('fb:' + g.n)() < 0.5 ? 'bellied' : 'breasted'}`, [b[1] + 'ventris', b[2] + 'gaster']);
    }
    const bn = BACK_NAMES[c.back.k];
    add(c.selfColoured ? 5 : 2, bn[0], [bn[1]]);
    return out;
  }

  function feminine(ep) {
    return /us$/.test(ep) ? ep.replace(/us$/, 'a') : ep;
  }

  function joinGenus(rootWord, ending) {
    let r = rootWord;
    if (/^[aeiou]/.test(ending)) {
      if (/o$/.test(r)) r = r.slice(0, -1);
      else if (/i$/.test(r) && /^i/.test(ending)) r = r.slice(0, -1);
    }
    return r + ending;
  }

  function weightPhrase(grams) {
    let best = null;
    for (const [w, one, many] of WEIGHTS) {
      const k = grams / w;
      if (k >= 0.8 && k < 6.5) best = [Math.max(1, Math.round(k)), one, many];
    }
    if (!best) return grams < 4 ? 'less than a sugar cube' : 'more than is convenient';
    return `about ${COUNT[best[0]]} ${best[0] === 1 ? best[1] : best[2]}`;
  }

  const cache = new Map();

  FG.profile = function (n) {
    if (cache.has(n)) return cache.get(n);
    const g = FG.genome(n);
    const r = FG.rng('name:' + n);
    const rt = FG.rng('text:' + n);
    const c = g.col, k = g.marks, fam = FAMILIES[g.morphName];

    /* habitat first: some names depend on it */
    const habKey = r.weighted(Object.fromEntries(Object.entries(HABITATS).filter(([, v]) => v.morphs.includes(g.morphName)).map(([key, v]) => [key, v.w])));
    const hab = HABITATS[habKey];

    /* common name */
    const feats = features(g);
    const feat = r.weighted(feats.map((f) => ({ ...f })));
    const mods = MODIFIERS.filter((m) => !m[2] || m[2] === habKey);
    let mod = r.chance(0.42) ? r.pick(mods) : null;
    if (!mod && r.chance(0.5)) {
      const local = mods.filter((m) => m[2]);
      if (local.length && r.chance(0.5)) mod = r.pick(local);
    }
    const useFeat = !mod || r.chance(0.72);
    const noun = r.pick(NOUNS[g.morphName]);
    const common = [mod && mod[0], useFeat && feat.adj, noun].filter(Boolean).join(' ');

    /* scientific name */
    const [ending, gender] = r.pick(ENDINGS[g.morphName]);
    const genus = joinGenus(r.pick(ROOTS), ending);
    let species = useFeat && (!mod || r.chance(0.65)) ? r.pick(feat.eps) : mod[1];
    if (gender === 'f') species = feminine(species);
    const year = r.int(1771, 1934);
    const authority = r.chance(0.45) ? `(${r.pick(AUTHORS)}, ${year})` : `${r.pick(AUTHORS)}, ${year}`;

    /* measurements */
    const spanK = { songbird: 1.55, puff: 1.5, wader: 1.6, longtail: 1.0, duck: 1.55, hummer: 1.3, raptor: 2.25, bigbill: 1.3, runner: 1.25 }[g.morphName];
    const massK = { wader: 0.45, longtail: 0.35, hummer: 1, raptor: 0.8, bigbill: 0.7 }[g.morphName] || 1;
    const grams = Math.max(2, 0.012 * Math.pow(g.lengthCm, 2.75) * massK * r.range(0.85, 1.15));
    const massText = grams < 1000 ? `${grams < 20 ? grams.toFixed(1) : Math.round(grams)} g` : `${(grams / 1000).toFixed(1)} kg`;
    const clutchR = CLUTCH[g.morphName];
    const cl0 = r.int(clutchR[0], Math.max(clutchR[0], clutchR[1] - 2));
    const cl1 = Math.min(clutchR[1], cl0 + r.int(0, 2));
    const clutch = cl0 === cl1 ? String(cl0) : `${cl0}–${cl1}`;

    /* egg */
    const eggGround = r.weighted(EGG_GROUNDS), eggMark = r.weighted(EGG_MARKS);
    let eggInk = r.pick(EGG_INKS);
    if (eggGround.L < 0.65) eggInk = EGG_INKS[3];
    const egg = {
      ground: eggGround, mark: eggMark.k, ink: eggInk, seed: n,
      prose: eggMark.k === 'plain' ? `${eggGround.prose}, unmarked` : `${eggGround.prose}, ${eggMark.prose.replace('{ink}', eggInk.prose)}`,
    };

    /* ---- identification ---- */
    const M = FG.MORPHS[g.morphName];
    const sizeT = (g.lengthCm - M.cm[0]) / (M.cm[1] - M.cm[0]);
    const sizeWord = sizeT < 0.3 ? 'small' : sizeT > 0.7 ? 'large' : 'medium-sized';
    const build = rt.pick({
      songbird: ['neat', 'slim', 'upright', 'restless'], puff: ['spherical', 'rotund', 'almost perfectly round'],
      wader: ['long-legged', 'stately', 'gangling'], longtail: ['slender', 'elegant', 'attenuated'],
      duck: ['buoyant', 'low-slung', 'broad-beamed'], hummer: ['darting', 'restless', 'jewel-like'],
      raptor: ['upright, broad-shouldered', 'stern', 'heavy-browed'], bigbill: ['top-heavy', 'front-loaded', 'ungainly'],
      runner: ['long-legged', 'brisk', 'ground-loving'],
    }[g.morphName]);
    const billShape = {
      cone: 'a short conical', needle: 'a fine, pointed', dagger: 'a long, dagger-like', sickle: 'a long, down-curved',
      hook: 'a hooked', spoon: 'a broad, flat', spatula: 'a long, spoon-tipped', big: 'an enormous',
    }[g.beak.type];
    const billText = `${billShape} bill`;

    const id = [];
    id.push(`${cap(an(sizeWord === 'medium-sized' ? build : `${sizeWord}, ${build}`))} ${fam.one} with ${billText}.`);
    const markText = { spots: 'spotted', streaks: 'finely streaked', bars: 'closely barred', scallops: 'scaled' }[k.bellyMarks];
    if (c.selfColoured) id.push(`Entirely ${c.back.prose}${c.wingStyle === 'dark' ? ' with blackish wings' : ''}.`);
    else {
      let s = `${cap(c.back.prose)} above and ${c.belly.prose} below`;
      if (markText) s += `, the underparts ${markText}`;
      else if (c.wingStyle === 'dark') s += ', with blackish wings';
      id.push(s + '.');
    }
    const colourOf = (key) => (key === 'accent' ? c.accent.name.toLowerCase() : key === 'dark' ? 'black' : key === 'yellow' ? 'yellow' : 'white');
    const head = [];
    if (k.hood) head.push(`Head ${k.hood === 'dark' ? 'black' : colourOf(k.hood)}`);
    if (k.cap) head.push(`${head.length ? 'crown' : 'Crown'} ${colourOf(k.cap)}`);
    const extras = [];
    if (k.mask) extras.push('a black mask');
    if (k.brow) extras.push(`${c.back.L > 0.8 ? 'a black' : 'a white'} brow`);
    if (k.cheek) extras.push(`${an(colourOf(k.cheek))} cheek-patch`);
    if (k.throat) extras.push(`${an(k.throat === 'dark' ? 'black' : colourOf(k.throat))} throat`);
    if (k.collar) extras.push(`${an(colourOf(k.collar))} collar`);
    if (k.eyeRing) extras.push(`${an(colourOf(k.eyeRing))} eye-ring`);
    if (head.length || extras.length) {
      let s = head.join(', ');
      if (extras.length) s += (s ? ', with ' : 'Shows ') + list(extras);
      id.push(s + '.');
    }
    if (c.iris.k !== 'dark') id.push(`Eye ${c.iris.prose}.`);
    const crestText = { tuft: 'A short, pointed crest', fan: 'A fan-shaped crest', plume: 'A forward-curling topknot', pins: 'A spray of wire-like crown plumes' }[g.crest];
    if (crestText) id.push(`${crestText} is raised in alarm, or when asked a direct question.`);
    const wingBits = [];
    if (k.wingBars) wingBits.push(k.wingBars === 2 ? 'two pale wing-bars' : 'a single pale wing-bar');
    if (k.panel) wingBits.push(`${an(c.accent.name.toLowerCase())} wing-panel`);
    if (wingBits.length) id.push(`Wing shows ${list(wingBits)}.`);
    const tailText = {
      forked: 'Tail deeply forked', streamers: 'Two tail-streamers, each longer than the bird', racket: 'Tail-wires end in small rackets',
      lyre: 'Outer tail feathers curve apart like a lyre', longwedge: 'Tail long and graduated', cocked: 'Tail habitually cocked',
      fan: 'Tail often fanned', curl: 'Tail ends in a tight curl',
    }[g.tail.type];
    if (tailText) id.push(`${tailText}${k.tailTips ? `, tipped ${colourOf(k.tailTips)}` : ''}.`);
    else if (k.tailBands) id.push('Tail barred dark.');
    else if (k.tailTips) id.push(`Tail tipped ${colourOf(k.tailTips)}.`);
    id.push(g.beak.type === 'hook' ? 'Bill black with a yellow cere.' : `Bill ${c.bill.prose}${c.billTip ? `, tipped ${c.billTip.prose}` : ''}.`);
    id.push(g.stance === 'swim' ? 'Legs not visible; presumed.' : `Legs ${c.legs.prose}.`);
    id.push(rt.pick(ID_CLOSERS));

    /* ---- voice ---- */
    const song = FG.song(g);
    const beats = song.beats > 11 ? 10 : song.beats > 8 ? 9 : Math.max(1, song.beats);
    const mnemonic = rt.pick(MNEMONICS[beats]);
    const voice = {
      lead: `${song.desc}:`,
      phon: song.phon,
      rest: `${rt.pick(['Remembered locally as', 'Usually rendered as', 'Birdwatchers hear', 'Said to resemble'])} “${mnemonic}”. ${rt.pick(VOICE_NOTES)}`,
    };

    /* ---- habits ---- */
    const nestPool = g.morphName === 'hummer' ? NESTS.hummer : g.morphName === 'raptor' ? NESTS.raptor
      : g.stance === 'swim' || g.stance === 'wade' ? NESTS.water : g.stance === 'stand' ? NESTS.ground : NESTS.default;
    const habitLines = rt.shuffle(HABITS[g.morphName]).slice(0, 2);
    const habits = `${habitLines.join(' ')} ${rt.pick(nestPool)} Clutch ${clutch}; eggs ${egg.prose}.`;

    /* ---- range ---- */
    const residency = rt.pick(['Resident', 'Resident', 'Fairly common', 'Uncommon', 'Scarce', 'Locally common']);
    const rangeText = `${residency} in ${hab.zone} ${hab.place}. ${rt.pick(RANGE_NOTES)}`;

    /* ---- a similar species, on a nearby plate ---- */
    let similar = null;
    for (let m = n + 1; m < n + 60 && !similar; m++) {
      if (FG.genome(m).morphName === g.morphName) similar = m;
    }

    const profile = {
      n, g, common, genus, species, authority,
      family: fam, habitat: habKey,
      stats: {
        length: `${g.lengthCm} cm`,
        wingspan: `${Math.round(g.lengthCm * spanK * r.range(0.92, 1.08))} cm`,
        mass: massText, massLike: weightPhrase(grams), clutch,
      },
      egg, song,
      text: {
        id: id.join(' '), voice, habits, range: rangeText, status: rt.pick(STATUS_NOTES),
        similarQuip: rt.pick([
          'from which it differs chiefly in attitude',
          'which is told apart by voice, range, plumage and shape',
          'which has the decency to look different',
          'which sings less convincingly',
          'with which it has never been seen',
        ]),
      },
      similar,
    };
    cache.set(n, profile);
    return profile;
  };

  /* name only, without building the whole profile's neighbours recursively */
  FG.nameOf = (n) => FG.profile(n).common;

  FG.HABITATS = HABITATS;
})();
