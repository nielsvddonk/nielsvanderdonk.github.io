// Skills to work towards. Each skill is a ladder of steps, from where most people start to the goal:
//
//   [exercise id, sets, 'lo-hi']   reps, or seconds for a hold, or steps for walking on your hands
//
// Your current step is the first exercise of your strength sessions (taking turns when you work on
// more than one skill), when you're still fresh. Two sets at the top of the range in one session
// and you move up a step. Pick your skills and set your step in the app: Exercises → Skills.
//
//   needs   equipment the whole ladder needs
//   wrists  hand balancing: warm up your wrists first

export const skills = {
  handstand: {
    name: 'Handstand walk',
    about: 'From your first time upside down to walking on your hands. Strong shoulders, wrists and core on the way.',
    wrists: true,
    steps: [
      ['pike-hold', 3, '20-40'],
      ['wall-walk', 3, '2-4'],
      ['wall-handstand', 3, '20-45'],
      ['wall-shoulder-tap', 3, '4-8'],
      ['wall-side-walk', 3, '4-8'],
      ['handstand-toe-pull', 4, '5-15'],
      ['freestanding-handstand', 5, '5-20'],
      ['handstand-walk', 5, '3-10'],
    ],
  },
  hspu: {
    name: 'Handstand push-up',
    about: 'Pressing your whole body up, upside down: the strongest shoulder exercise without weights.',
    wrists: true,
    steps: [
      ['pike-push-up', 3, '6-12'],
      ['elevated-pike-push-up', 3, '5-10'],
      ['wall-hspu-negative', 3, '3-5'],
      ['wall-hspu', 3, '1-5'],
    ],
  },
  onearm: {
    name: 'One-arm push-up',
    about: 'A push-up on one hand, feet wide: chest and triceps, and a lot of core to stay square.',
    steps: [
      ['push-up', 3, '10-20'],
      ['decline-push-up', 3, '8-15'],
      ['archer-push-up', 3, '5-10'],
      ['incline-one-arm-push-up', 3, '3-8'],
      ['one-arm-push-up', 3, '1-5'],
    ],
  },
  pistol: {
    name: 'Pistol squat',
    about: 'A full squat on one leg: strong legs and balance, and good for your running too.',
    steps: [
      ['bulgarian-split-squat', 3, '8-12'],
      ['chair-pistol', 3, '5-10'],
      ['assisted-pistol', 3, '3-8'],
      ['pistol-squat', 3, '1-5'],
    ],
  },
  lsit: {
    name: 'L-sit',
    about: 'Holding yourself up on your hands with straight legs out in front: abs, hips and triceps.',
    wrists: true,
    steps: [
      ['hollow-hold', 3, '20-40'],
      ['tuck-sit', 3, '10-20'],
      ['one-leg-l-sit', 3, '10-20'],
      ['l-sit', 3, '10-20'],
      ['floor-l-sit', 3, '5-15'],
    ],
  },
  planche: {
    name: 'Crow to planche',
    about: 'Balancing your whole body on your hands, from a frog stand to a tuck planche.',
    wrists: true,
    steps: [
      ['frog-stand', 3, '10-30'],
      ['crow-pose', 3, '10-30'],
      ['planche-lean', 3, '15-30'],
      ['tuck-planche', 4, '3-10'],
    ],
  },
  pullup: {
    name: 'Pull-up',
    about: 'Your chin over the bar, from a dead hang: the best back exercise there is.',
    needs: 'pullupbar',
    steps: [
      ['dead-hang', 3, '20-45'],
      ['scapula-pull-up', 3, '6-12'],
      ['negative-pull-up', 3, '3-5'],
      ['pull-up', 3, '1-5'],
    ],
  },
};
