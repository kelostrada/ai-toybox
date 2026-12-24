/* Quiet Hours: who lives here.

   `up` is what the caption says once you have woken them, `down` is all you
   can tell from the street. `drape` is what hangs in the window:
   [kind, colour, second colour, pattern]. */
(function (root) {
  'use strict';
  const QH = root.QH || (root.QH = {});

  QH.CAST = {
    clock: {
      name: 'O. Halvorsen',
      up: 'Has been awake since they repaired the clock.',
      down: 'Asleep. There is a sock in the clock.',
      drape: ['drape', '#c8503a', '#e6b35a', 'plain']
    },
    astronomer: {
      name: 'Ida Quist',
      up: 'Has found one more star than last night. Is counting again.',
      down: 'Dark. A red lamp, just gone out.',
      drape: ['blind', '#3a3f7a', '#c9a05a', 'stars']
    },
    novelist: {
      name: 'P. Lovelock',
      up: 'Page 412. The detective is still in the bath.',
      down: 'Asleep. The detective is still in the bath.',
      drape: ['slats', '#d9c39a', '#8f6a42', 'plain']
    },
    leak: {
      name: 'Mrs. Adeyemi',
      up: 'The roof leaks in E flat. She has asked them not to fix it.',
      down: 'Dark. Something is dripping.',
      drape: ['drape', '#f2c14a', '#c8603a', 'dots']
    },
    ghost: {
      name: 'Vacant',
      up: 'Vacant since 1974. Plays the one instrument you don’t have to touch.',
      down: 'To let. Nobody lives here.',
      drape: ['rags', '#b9c4b4', '#8a9a8e', 'plain']
    },
    trumpet: {
      name: 'Concha Reyes',
      up: 'Practises into the wardrobe, out of consideration.',
      down: 'Asleep. The coats have heard everything.',
      drape: ['drape', '#2f7f86', '#f2c14a', 'stripe']
    },
    piano: {
      name: 'Teodor Blum',
      up: 'Knows one nocturne. Knows it extremely well.',
      down: 'Asleep with the lid down.',
      drape: ['drape', '#6a2a3a', '#c9a05a', 'plain']
    },
    cello: {
      name: 'Wren Castellanos',
      up: 'Tunes to the fridge.',
      down: 'Asleep. The fridge is holding the note.',
      drape: ['drape', '#f3dfc6', '#d98a6a', 'check']
    },
    tap: {
      name: 'Lou Marchetti',
      up: 'Believes the flat below is empty.',
      down: 'Asleep with both shoes on.',
      drape: ['blind', '#f6ead0', '#c8402f', 'stripe']
    },
    broom: {
      name: 'Mr. Osgood',
      up: 'Is complaining about the tap dancing. Unfortunately, in time.',
      down: 'Asleep, broom within reach.',
      drape: ['drape', '#8a7a4a', '#5f6a3a', 'plain']
    },
    knitter: {
      name: 'Nonna Pia',
      up: 'Started a scarf in November. Nobody has told her when to stop.',
      down: 'Asleep in the middle of a row.',
      drape: ['lace', '#fff3e6', '#f0b8ae', 'lace']
    },
    pingpong: {
      name: 'The Sørensen twins',
      up: 'First to eleven, two clear points. They started in October.',
      down: 'Asleep at deuce.',
      drape: ['blind', '#e8efe6', '#2f7f86', 'plain']
    },
    shower: {
      name: 'Big Anselm',
      up: 'Hot water since two o’clock. Nobody else has had any.',
      down: 'Dark. The pipes are still warm.',
      drape: ['drape', '#bfe6df', '#5fb0a8', 'fish']
    },
    fish: {
      name: 'The Pikes',
      up: 'Flooded in March. They decided to stay.',
      down: 'Dark. A fin went past.',
      drape: ['drape', '#2a8fa6', '#1f6f8a', 'waves']
    },
    glasses: {
      name: 'Oriane Duval',
      up: 'Dinner for eight. Nobody came, so there were glasses.',
      down: 'Asleep at the head of the table.',
      drape: ['drape', '#7a2f66', '#e6b35a', 'plain']
    },
    cradle: {
      name: 'Sam, Noor and June',
      up: 'June is asleep. Nobody dares stop.',
      down: 'All three asleep. Think about what you’re doing.',
      drape: ['drape', '#cfc0ee', '#f7efe0', 'stars']
    },
    snorer: {
      name: 'Uncle Bela',
      up: 'You turned his light on. He did not notice.',
      down: 'Asleep. Very.',
      drape: ['drape', '#7f9a52', '#e2d49a', 'stripe']
    },
    dog: {
      name: 'Biscuit',
      up: 'Home alone. Has opinions about the trumpet.',
      down: 'Dark. Somebody is watching you from the sofa.',
      drape: ['slats', '#b9c6de', '#5f7296', 'chewed']
    },
    morse: {
      name: 'Commander Yates (ret.)',
      up: 'Says good night to a man in Reykjavík. They have never met.',
      down: 'Asleep at the set. One valve still warm.',
      drape: ['blind', '#33466b', '#f3e9da', 'flag']
    },
    gramophone: {
      name: 'The Okonkwos',
      up: 'Married in 1961. The record skips, and they have learned where.',
      down: 'Asleep. The needle is still up.',
      drape: ['drape', '#e0a24a', '#b5402f', 'floral']
    },
    plants: {
      name: 'Miss Achterberg',
      up: 'Talks to them. Lately it’s more of a conversation.',
      down: 'Dark. Something is growing.',
      drape: ['leaves', '#3f7a4a', '#7fb86a', 'plain']
    },
    tent: {
      name: 'Milo, aged six',
      up: 'Should be asleep. Has a torch, a blanket and a toy piano.',
      down: 'Pretending to be asleep.',
      drape: ['drape', '#3f7fc0', '#f2c14a', 'rockets']
    },
    bass: {
      name: 'Stretch Johansson',
      up: 'The bass got the flat. He sleeps around it.',
      down: 'Asleep around the bass.',
      drape: ['sheet', '#dfe6ee', '#8fa6c4', 'plain']
    },
    accordion: {
      name: 'Yusuf Demir',
      up: 'Only plays when the kettle’s on. The kettle is always on.',
      down: 'Asleep. The kettle isn’t.',
      drape: ['cafe', '#f7efe0', '#c8402f', 'check']
    }
  };

  QH.SAY = {
    start: ['You forgot your keys.', 'Throw a snowball at a window. Somebody might let you in.'],
    touch: ['You forgot your keys.', 'Tap a window to throw a snowball. Somebody might let you in.'],
    hush: ['Fair enough.', 'You can always wake them again.'],
    half: ['Twelve people up, and nobody has come to the door.', 'Keep going.'],
    all: ['That’s everyone.', 'Listen.'],
    late: ['They’re all awake now.', 'Save your arm. Something is happening in the east.'],
    buzz: ['Bzzzt.', 'Mr. Osgood, in slippers. “Do you know what time it is?”'],
    in: ['In you go.', 'Mind the stairs. Everyone is trying to sleep.'],
    morning: ['Good morning.', 'The nights get shorter from here.'],
    let: ['Let them sleep.', 'It’s Sunday somewhere.'],
    door: ['Locked.', 'Your keys are on the hook. You can see them from here.'],
    home: ['Ground floor, right.', 'Yours. The keys are on the hook.'],
    cat: ['Nobody’s cat.', 'Eats in five different flats.'],
    snowman: ['Not a resident.', 'Been out here since Tuesday. Hasn’t complained once.'],
    bed: ['Ground floor, right.', 'That’s you, asleep. Finally.'],
    bakery: ['Opens at six.', 'You can already smell it.'],
    open: ['Open.', 'The first loaf is still too hot to hold.'],
    moon: ['Also up.', ''],
    other: ['Somebody else forgot their keys.', 'You are not the only one out here.'],
    alone: ['They got in somehow.', 'You have the street to yourself again.'],
    hit: ['Hey.', 'That was not a window.'],
    got: ['Got them.', 'They are also locked out. Be nice.']
  };
})(typeof window !== 'undefined' ? window : globalThis);
