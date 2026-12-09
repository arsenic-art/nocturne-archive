import type { Poem, PoemComment } from '@shared/types';
import { buildSlideMarkup, SAMPLE_SLIDE_CSS } from '@/utils/slideSrcdoc';

export const MOCK_POEMS: Poem[] = [
  {
    id: 'poem-1',
    title: 'In Love With Missing Someone',
    slug: 'in-love-with-missing-someone',
    frameVariant: 'eclipse-celestial',
    likesCount: 48,
    commentsCount: 3,
    published: true,
    createdAt: '2026-11-18T21:10:00Z',
    story: {
      type: 'about-poem',
      text: 'Written at 3 a.m. beneath a pale winter sky, realizing how easily longing becomes its own quiet habit—an altar built for someone whose footsteps you have never heard.',
    },
    slides: [
      {
        id: 'poem-1-s1',
        order: 0,
        imageUrl: '/assets/poems/sky-tree.svg',
        thumbUrl: '/assets/poems/sky-tree.svg',
        tone: 'light',
        tag: 'in love with missing someone',
        poemText:
          "i crave to hold hands\ni crave to spend\njust a little time with you\n\nthough we haven't met\n\nsomewhere in the waiting\nthe craving started feeding on itself\n\ni stopped craving you\nand started to crave\nthe feeling of craving you\n\nmaybe that's what stopping me\nfrom finding you\n\nmaybe i'm just lost in the wanting\nmistaking the ache for something real\n\nin love\nwith missing someone\ni haven't met yet",
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-missing',
          tone: 'light',
          imageUrl: '/assets/poems/sky-tree.svg',
          imageAlt: 'sky tree',
          tag: 'in love with missing someone',
          linesHtml: `i crave to hold hands<br>
i crave to spend<br>
just a little time with you<br><br>
though we haven't met<br><br>
somewhere in the waiting<br>
the craving started feeding on itself<br><br>
i stopped craving you<br>
and started to crave<br>
the feeling of craving you<br><br>
maybe that's what stopping me<br>
from finding you<br><br>
maybe i'm just lost in the wanting<br>
mistaking the ache for something real<br><br>
in love <br>
with missing someone<br>
i haven't met yet`,
        }),
      },
    ],
  },
  {
    id: 'poem-2',
    title: 'Letters From a Drowned Cathedral',
    slug: 'letters-from-a-drowned-cathedral',
    frameVariant: 'obsidian-geo',
    likesCount: 73,
    commentsCount: 2,
    published: true,
    createdAt: '2026-11-22T19:40:00Z',
    story: {
      type: 'about-image',
      text: 'The three nocturnal plates follow a single bell tower as tidewater swallows its nave—painted to mirror how old memories remain audible long after they go underwater.',
    },
    slides: [
      {
        id: 'poem-2-s1',
        order: 0,
        imageUrl: '/assets/poems/moon-cathedral.svg',
        thumbUrl: '/assets/poems/moon-cathedral.svg',
        tone: 'dark',
        tag: 'letters from a drowned cathedral · i',
        poemText:
          'when the harbor rose above the choir,\nnone of the saints climbed out;\nthey held their stone breath in the dark\nand taught the silver fish to shout.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-cathedral-1',
          tone: 'dark',
          imageUrl: '/assets/poems/moon-cathedral.svg',
          imageAlt: 'moonlit cathedral ridge',
          tag: 'letters from a drowned cathedral · i',
          linesHtml: `when the harbor rose above the choir,<br>
none of the saints climbed out;<br>
they held their stone breath in the dark<br>
and taught the silver fish to shout.<br><br>
the candles turned to phosphor glass,<br>
the hymns dissolved in salt and rust—<br>
yet every midnight, bells still ring<br>
beneath a ceiling made of dusk.`,
        }),
      },
      {
        id: 'poem-2-s2',
        order: 1,
        imageUrl: '/assets/poems/obsidian-tide.svg',
        thumbUrl: '/assets/poems/obsidian-tide.svg',
        tone: 'dark',
        tag: 'letters from a drowned cathedral · ii',
        poemText:
          'i folded every vow in lead\nand dropped them through the frozen swell;\nwhat sinks is never truly dead,\nit only learns another bell.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-cathedral-2',
          tone: 'dark',
          imageUrl: '/assets/poems/obsidian-tide.svg',
          imageAlt: 'crescent moon over obsidian tide',
          tag: 'letters from a drowned cathedral · ii',
          linesHtml: `i folded every vow in lead<br>
and dropped them through the frozen swell;<br>
what sinks is never truly dead,<br>
it only learns another bell.<br><br>
the current keeps my handwriting,<br>
each letter blurred to indigo,<br>
still addressed to shorebound ghosts<br>
who forgot the way below.`,
        }),
      },
      {
        id: 'poem-2-s3',
        order: 2,
        imageUrl: '/assets/poems/ashen-pines.svg',
        thumbUrl: '/assets/poems/ashen-pines.svg',
        tone: 'dark',
        tag: 'letters from a drowned cathedral · iii',
        poemText:
          'wait by the misted pines at dawn;\nif salt has dried along the stone,\nknow that a raven brought this page\nfrom a kingdom all its own.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-cathedral-3',
          tone: 'dark',
          imageUrl: '/assets/poems/ashen-pines.svg',
          imageAlt: 'misty pines at dawn',
          tag: 'letters from a drowned cathedral · iii',
          linesHtml: `wait by the misted pines at dawn;<br>
if salt has dried along the stone,<br>
know that a raven brought this page<br>
from a kingdom all its own.<br><br>
we do not heal by forgetting depth,<br>
we learn to breathe the violet cold—<br>
and read the sunken archways clear<br>
by embers of antique gold.`,
        }),
      },
    ],
  },
  {
    id: 'poem-3',
    title: 'The Lantern Keeper',
    slug: 'the-lantern-keeper',
    frameVariant: 'gilded-deco',
    likesCount: 64,
    commentsCount: 2,
    published: true,
    createdAt: '2026-11-26T22:15:00Z',
    story: {
      type: 'about-poem',
      text: 'Inspired by late-night walks past shuttered railway bridges where a single sodium lamp still refuses to go out.',
    },
    slides: [
      {
        id: 'poem-3-s1',
        order: 0,
        imageUrl: '/assets/poems/amber-lantern.svg',
        thumbUrl: '/assets/poems/amber-lantern.svg',
        tone: 'dark',
        tag: 'the lantern keeper',
        poemText:
          'someone must tend the final wick\nwhen the midnight train leaves town,\nwhen shadows climb the iron stairs\nand pull the velvet curtain down.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-lantern',
          tone: 'dark',
          imageUrl: '/assets/poems/amber-lantern.svg',
          imageAlt: 'amber lantern glowing in darkness',
          tag: 'the lantern keeper',
          linesHtml: `someone must tend the final wick<br>
when the midnight train leaves town,<br>
when shadows climb the iron stairs<br>
and pull the velvet curtain down.<br><br>
i oil the brass with quiet hands<br>
and listen to the wires hum—<br>
a moth-light kept for wanderers<br>
who haven't yet decided where to come.`,
        }),
      },
    ],
  },
  {
    id: 'poem-4',
    title: 'Salt and Static',
    slug: 'salt-and-static',
    frameVariant: 'ink-bloom',
    likesCount: 39,
    commentsCount: 1,
    published: true,
    createdAt: '2026-11-29T18:05:00Z',
    slides: [
      {
        id: 'poem-4-s1',
        order: 0,
        imageUrl: '/assets/poems/obsidian-tide.svg',
        thumbUrl: '/assets/poems/obsidian-tide.svg',
        tone: 'dark',
        tag: 'salt and static',
        poemText:
          'between two stations on the dial\nthe ocean speaks in broken code;\ni tune the brass until the dark\nhums softly down the coastal road.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-static',
          tone: 'dark',
          imageUrl: '/assets/poems/obsidian-tide.svg',
          imageAlt: 'moonlit night tide',
          tag: 'salt and static',
          linesHtml: `between two stations on the dial<br>
the ocean speaks in broken code;<br>
i tune the brass until the dark<br>
hums softly down the coastal road.<br><br>
half memory, half frequency,<br>
your voice is salt upon the wire—<br>
too faint to summon back the shore,<br>
too bright to ever extinguish fire.`,
        }),
      },
    ],
  },
  {
    id: 'poem-5',
    title: 'Velvet Thorn',
    slug: 'velvet-thorn',
    frameVariant: 'thorn-briar',
    likesCount: 55,
    commentsCount: 1,
    published: true,
    createdAt: '2026-12-01T23:50:00Z',
    story: {
      type: 'about-poem',
      text: 'A short meditation on tender defenses—how the gentlest words often grow beside the sharpest silence.',
    },
    slides: [
      {
        id: 'poem-5-s1',
        order: 0,
        imageUrl: '/assets/poems/velvet-thorn.svg',
        thumbUrl: '/assets/poems/velvet-thorn.svg',
        tone: 'dark',
        tag: 'velvet thorn',
        poemText:
          'do not mistake the briar wall\nfor hatred of the passing light;\nit only keeps the frost outside\nso one red bloom survives the night.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-thorn',
          tone: 'dark',
          imageUrl: '/assets/poems/velvet-thorn.svg',
          imageAlt: 'velvet crimson briar night',
          tag: 'velvet thorn',
          linesHtml: `do not mistake the briar wall<br>
for hatred of the passing light;<br>
it only keeps the frost outside<br>
so one red bloom survives the night.<br><br>
touch gently if you reach inside—<br>
the velvet remembers every scar,<br>
yet opens quietly in bloom<br>
for anyone who travels far.`,
        }),
      },
    ],
  },
  {
    id: 'poem-6',
    title: 'Before the Eclipse Spoke',
    slug: 'before-the-eclipse-spoke',
    frameVariant: 'eclipse-celestial',
    likesCount: 82,
    commentsCount: 2,
    published: true,
    createdAt: '2026-12-04T20:30:00Z',
    slides: [
      {
        id: 'poem-6-s1',
        order: 0,
        imageUrl: '/assets/poems/golden-eclipse.svg',
        thumbUrl: '/assets/poems/golden-eclipse.svg',
        tone: 'dark',
        tag: 'before the eclipse spoke · i',
        poemText:
          'three minutes when the birds forgot\nthe difference between dusk and noon,\nand every rooftop wore a ring\nof copper borrowed from the moon.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-eclipse-1',
          tone: 'dark',
          imageUrl: '/assets/poems/golden-eclipse.svg',
          imageAlt: 'golden solar eclipse corona',
          tag: 'before the eclipse spoke · i',
          linesHtml: `three minutes when the birds forgot<br>
the difference between dusk and noon,<br>
and every rooftop wore a ring<br>
of copper borrowed from the moon.<br><br>
we stood inside the sudden hush<br>
where sentences grew light as ash—<br>
two silhouettes inside a coin<br>
struck from a momentary flash.`,
        }),
      },
      {
        id: 'poem-6-s2',
        order: 1,
        imageUrl: '/assets/poems/moon-cathedral.svg',
        thumbUrl: '/assets/poems/moon-cathedral.svg',
        tone: 'dark',
        tag: 'before the eclipse spoke · ii',
        poemText:
          'when daylight hurried back to claim\nthe ordinary street again,\nwe kept the shadow in our palms\nlike silver gathered from the rain.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-eclipse-2',
          tone: 'dark',
          imageUrl: '/assets/poems/moon-cathedral.svg',
          imageAlt: 'moonlit ridge after eclipse',
          tag: 'before the eclipse spoke · ii',
          linesHtml: `when daylight hurried back to claim<br>
the ordinary street again,<br>
we kept the shadow in our palms<br>
like silver gathered from the rain.<br><br>
some truths are only legible<br>
when sun and certainty collide—<br>
you only see the gilded edge<br>
when darkness steps into the light.`,
        }),
      },
    ],
  },
  {
    id: 'poem-7',
    title: 'Neon Rain on Slate',
    slug: 'neon-rain-on-slate',
    frameVariant: 'obsidian-geo',
    likesCount: 41,
    commentsCount: 1,
    published: true,
    createdAt: '2026-12-07T01:15:00Z',
    story: {
      type: 'about-image',
      text: 'Arched glass panes streaming with midnight rain while city reflections fracture into gold and slate below.',
    },
    slides: [
      {
        id: 'poem-7-s1',
        order: 0,
        imageUrl: '/assets/poems/velvet-rain.svg',
        thumbUrl: '/assets/poems/velvet-rain.svg',
        tone: 'dark',
        tag: 'neon rain on slate',
        poemText:
          'rain writes its crooked telemetry\nacross the arched cathedral glass;\ndown on the wet obsidian street\nneon and ghosts together pass.',
        css: SAMPLE_SLIDE_CSS,
        html: buildSlideMarkup({
          id: 'slide-rain',
          tone: 'dark',
          imageUrl: '/assets/poems/velvet-rain.svg',
          imageAlt: 'arched rainy night window',
          tag: 'neon rain on slate',
          linesHtml: `rain writes its crooked telemetry<br>
across the arched cathedral glass;<br>
down on the wet obsidian street<br>
neon and ghosts together pass.<br><br>
no signal finds the attic room<br>
save thunder humming in the eaves—<br>
a quiet pulse of antique gold<br>
among the rain-soaked raven leaves.`,
        }),
      },
    ],
  },
];

export const MOCK_COMMENTS: Record<string, PoemComment[]> = {
  'poem-1': [
    {
      id: 'c-101',
      poemId: 'poem-1',
      author: { username: 'velvet_moth', avatarId: 3 },
      text: '"mistaking the ache for something real" — this stayed with me all evening.',
      createdAt: '2026-11-19T11:20:00Z',
    },
    {
      id: 'c-102',
      poemId: 'poem-1',
      author: { username: null, avatarId: 0 },
      text: 'The pale sky against the dark navy ink feels like dawn after sleeplessness.',
      createdAt: '2026-11-20T04:15:00Z',
    },
    {
      id: 'c-103',
      poemId: 'poem-1',
      author: { username: 'nocturne_vii', avatarId: 7 },
      text: 'Quietly devastating. Thank you for sharing the story behind it too.',
      createdAt: '2026-11-25T21:00:00Z',
    },
  ],
  'poem-2': [
    {
      id: 'c-201',
      poemId: 'poem-2',
      author: { username: 'obsidian_ink', avatarId: 1 },
      text: 'Swiping through the three plates feels like descending deeper underwater.',
      createdAt: '2026-11-23T15:10:00Z',
    },
    {
      id: 'c-202',
      poemId: 'poem-2',
      author: { username: null, avatarId: 0 },
      text: '"what sinks is never truly dead, it only learns another bell."',
      createdAt: '2026-11-24T22:45:00Z',
    },
  ],
  'poem-3': [
    {
      id: 'c-301',
      poemId: 'poem-3',
      author: { username: 'cinder_lark', avatarId: 5 },
      text: 'The gilded frame around the amber lantern is perfection.',
      createdAt: '2026-11-27T19:00:00Z',
    },
    {
      id: 'c-302',
      poemId: 'poem-3',
      author: { username: null, avatarId: 0 },
      text: 'Feels like standing on a quiet train platform at 2 a.m.',
      createdAt: '2026-11-28T02:10:00Z',
    },
  ],
  'poem-4': [
    {
      id: 'c-401',
      poemId: 'poem-4',
      author: { username: 'silver_static', avatarId: 9 },
      text: 'Love the radio-frequency imagery bleeding into the sea.',
      createdAt: '2026-11-30T14:30:00Z',
    },
  ],
  'poem-5': [
    {
      id: 'c-501',
      poemId: 'poem-5',
      author: { username: null, avatarId: 0 },
      text: 'Short, sharp, and oddly comforting.',
      createdAt: '2026-12-02T10:12:00Z',
    },
  ],
  'poem-6': [
    {
      id: 'c-601',
      poemId: 'poem-6',
      author: { username: 'eclipse_watcher', avatarId: 4 },
      text: 'Two silhouettes inside a coin — gorgeous metaphor.',
      createdAt: '2026-12-05T17:40:00Z',
    },
    {
      id: 'c-602',
      poemId: 'poem-6',
      author: { username: 'raven_keeper', avatarId: 2 },
      text: 'That second plate hits even harder after the golden corona.',
      createdAt: '2026-12-06T09:18:00Z',
    },
  ],
  'poem-7': [
    {
      id: 'c-701',
      poemId: 'poem-7',
      author: { username: 'cipher_muse', avatarId: 8 },
      text: 'Gothic rain meets midnight neon telemetry. What a mood.',
      createdAt: '2026-12-07T16:50:00Z',
    },
  ],
};
