import mongoose from 'mongoose';
import type { ShelfKind, ShelfMotif } from '@shared/types';
import { ENV } from '../config/env';
import { ShelfItemModel } from '../models/ShelfItem';

interface ArchiveSeedEntry {
  kind: ShelfKind;
  title: string;
  creator: string;
  year: string;
  genreTag: string;
  statusLabel: string;
  rating: number;
  accentHex: string;
  quote: string;
  reflection: string;
  motif: ShelfMotif;
  published: boolean;
}

const OLD_STARTER_TITLES = [
  'Piranesi',
  'Hollow Knight',
  'Cyberpunk 2077: Phantom Liberty',
  'The Shadow of the Wind',
  'The Secret History',
  'Bloodborne',
];

const ARCHIVE_ITEMS: ArchiveSeedEntry[] = [
  // ── 25 Books Read ──────────────────────────────────────────────────────────
  {
    kind: 'book',
    title: "Harry Potter and the Philosopher's Stone",
    creator: 'J.K. Rowling',
    year: '1997',
    genreTag: 'Fantasy',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c8a46b',
    quote: '“It does not do to dwell on dreams and forget to live.”',
    reflection:
      'A doorway into wonder that turns ordinary loneliness into candlelight, castles, and chosen family.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'book',
    title: 'Harry Potter and the Chamber of Secrets',
    creator: 'J.K. Rowling',
    year: '1998',
    genreTag: 'Fantasy Mystery',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#6ea88f',
    quote:
      '“It is our choices, Harry, that show what we truly are, far more than our abilities.”',
    reflection:
      'Darker corridors beneath Hogwarts where whispers echo through stone and identity is tested early.',
    motif: 'labyrinth',
    published: true,
  },
  {
    kind: 'book',
    title: 'A Brief History of Time',
    creator: 'Stephen Hawking',
    year: '1988',
    genreTag: 'Popular Science',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#7da8e0',
    quote: '“Look up at the stars and not down at your feet.”',
    reflection:
      'Stretches the imagination across black holes and entropy until silence itself feels cosmic.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'The Alchemist',
    creator: 'Paulo Coelho',
    year: '1988',
    genreTag: 'Philosophical Fiction',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#d4a65a',
    quote:
      '“When you want something, all the universe conspires in helping you to achieve it.”',
    reflection:
      'A quiet desert fable about omens, patience, and circling back to what was waiting inside all along.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'A Thousand Splendid Suns',
    creator: 'Khaled Hosseini',
    year: '2007',
    genreTag: 'Historical Fiction',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c98a6b',
    quote:
      '“One could not count the moons that shimmer on her roofs, or the thousand splendid suns.”',
    reflection:
      'Heartbreakingly tender portrait of endurance, sisterhood, and quiet defiance beneath heavy skies.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'book',
    title: 'Why I Am an Atheist',
    creator: 'Bhagat Singh',
    year: '1930',
    genreTag: 'Essay / Philosophy',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#d17b6f',
    quote:
      'Reason over blind fear—unflinching conviction written in the shadow of the gallows.',
    reflection:
      'Lucid, fearless conviction written in the shadow of the gallows—sharp inquiry over comforting dogma.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'book',
    title: 'Ashtavakra Gita',
    creator: 'Sage Ashtavakra',
    year: 'c. 500 BCE',
    genreTag: 'Advaita Philosophy',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#e0c084',
    quote:
      'Unbound awareness watching the world pass like a dream across still water.',
    reflection:
      'Radical stillness stripped of ornament—a dialogue that dissolves the boundary between seeker and peace.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'Can We Be Strangers Again?',
    creator: 'Shrijeet Shandilya',
    year: '2025',
    genreTag: 'Contemporary Fiction',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#8da8d4',
    quote:
      'The strange ache of trying to un-know someone whose memory still lingers in every quiet room.',
    reflection:
      'Captures modern heartbreak, unfinished conversations, and the bittersweet hope of starting over.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: "I Don't Love You Anymore",
    creator: 'Rithvik Singh',
    year: '2024',
    genreTag: 'Modern Prose & Verse',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#b88ca8',
    quote:
      'Letting go gently—learning to keep your softness even after a chapter closes.',
    reflection:
      'Short, tender reflections on outgrowing someone and returning slowly back to yourself.',
    motif: 'hollow',
    published: true,
  },
  {
    kind: 'book',
    title: 'Gunahon Ka Devta',
    creator: 'Dharamvir Bharati',
    year: '1949',
    genreTag: 'Hindi Classic',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c8a46b',
    quote:
      'A devotion so restrained it aches in the silence between Chander and Sudha’s unspoken words.',
    reflection:
      'One of Hindi literature’s most haunting studies of longing, guilt, and tender self-denial.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'book',
    title: 'The Metamorphosis',
    creator: 'Franz Kafka',
    year: '1915',
    genreTag: 'Absurdist Fiction',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#8a99a8',
    quote:
      '“As Gregor Samsa awoke one morning from uneasy dreams he found himself transformed.”',
    reflection:
      'Unflinching allegory of alienation—when your worth is measured only by how useful you remain.',
    motif: 'hollow',
    published: true,
  },
  {
    kind: 'book',
    title: 'White Nights',
    creator: 'Fyodor Dostoevsky',
    year: '1848',
    genreTag: 'Russian Classic',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#95b2d9',
    quote:
      '“My God, a whole moment of happiness! Is that too little for the whole of a man’s life?”',
    reflection:
      'Four sleepless St. Petersburg nights soaked in yearning, gentleness, and devastating hope.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'Deewar Mein Ek Khidki Rehti Thi',
    creator: 'Vinod Kumar Shukla',
    year: '1997',
    genreTag: 'Hindi Literary Fiction',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#a3b88f',
    quote:
      'A quiet window cut into an ordinary wall, where an elephant walks gently through everyday wonder.',
    reflection:
      'Poetry disguised as prose—turns humble rooms, bicycle rides, and small silences into magic.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'book',
    title: "A Good Girl's Guide to Murder",
    creator: 'Holly Jackson',
    year: '2019',
    genreTag: 'Mystery Thriller',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#c97b84',
    quote:
      'Behind every quiet town rumor sits a timeline someone hoped nobody would double-check.',
    reflection:
      'Propulsive small-town investigation full of late-night voice memos, suspects, and sharp twists.',
    motif: 'labyrinth',
    published: true,
  },
  {
    kind: 'book',
    title: 'Project Hail Mary',
    creator: 'Andy Weir',
    year: '2021',
    genreTag: 'Sci-Fi',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#6fe0f5',
    quote: '“Fist my bump!” — friendship improvised light-years from home.',
    reflection:
      'Clever problem-solving wrapped in huge heart; proves kindness can cross even interstellar silence.',
    motif: 'neon',
    published: true,
  },
  {
    kind: 'book',
    title: 'Good Girl, Bad Blood',
    creator: 'Holly Jackson',
    year: '2020',
    genreTag: 'Mystery Thriller',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#b86e7d',
    quote:
      'When justice goes silent, the recorder starts rolling again—and the cost climbs higher.',
    reflection:
      'Raises the stakes from clever sleuthing into something heavier, darker, and morally tangled.',
    motif: 'labyrinth',
    published: true,
  },
  {
    kind: 'book',
    title: 'Suraj Ka Satvan Ghoda',
    creator: 'Dharamvir Bharati',
    year: '1952',
    genreTag: 'Hindi Classic',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#d49a6a',
    quote:
      'Seven horses pull the chariot of the sun, yet one lingers behind—carrying the stories we never finish.',
    reflection:
      'Clever, bittersweet metafiction weaving love, class, and disillusionment across layered tales.',
    motif: 'labyrinth',
    published: true,
  },
  {
    kind: 'book',
    title: 'And Then There Were None',
    creator: 'Agatha Christie',
    year: '1939',
    genreTag: 'Classic Mystery',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#8d96ad',
    quote:
      'Ten strangers stranded on a jagged rock, counting down beside a nursery rhyme that keeps coming true.',
    reflection:
      'Clockwork perfection—claustrophobic, paranoid, and still the blueprint for every locked-room thriller.',
    motif: 'hollow',
    published: true,
  },
  {
    kind: 'book',
    title: 'Flowers for Algernon',
    creator: 'Daniel Keyes',
    year: '1966',
    genreTag: 'Sci-Fi Drama',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c4b8d9',
    quote:
      '“Please if you get a chanse put some flowrs on Algernons grave in the bak yard.”',
    reflection:
      'Unbearably moving meditation on intelligence, loneliness, and the dignity of simply being loved.',
    motif: 'hollow',
    published: true,
  },
  {
    kind: 'book',
    title: 'As Good as Dead',
    creator: 'Holly Jackson',
    year: '2021',
    genreTag: 'Psychological Thriller',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#9e5d6b',
    quote:
      'The final mystery closes in until the hunter realizes she has become the next clue.',
    reflection:
      'A bleak, gripping finale that trades cozy puzzle-solving for pure survival and fractured morals.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'book',
    title: 'The Kite Runner',
    creator: 'Khaled Hosseini',
    year: '2003',
    genreTag: 'Literary Fiction',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#cfa166',
    quote: '“For you, a thousand times over.”',
    reflection:
      'Loyalty, guilt, and redemption stitched across Kabul skies—one line that stays with you forever.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'book',
    title: 'The Murder of Roger Ackroyd',
    creator: 'Agatha Christie',
    year: '1926',
    genreTag: 'Classic Mystery',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c2906e',
    quote:
      'Hercule Poirot warns that every narrator keeps something tucked behind the truth.',
    reflection:
      'Audacious, razor-sharp detective craft with one of the most unforgettable twists ever written.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'The Silent Patient',
    creator: 'Alex Michaelides',
    year: '2019',
    genreTag: 'Psychological Thriller',
    statusLabel: 'READ',
    rating: 4,
    accentHex: '#8fa3bd',
    quote:
      'A single canvas signed “Alcestis” holds the secret behind years of unbroken silence.',
    reflection:
      'Sleek, haunting psychological puzzle that reframes every early page once the mirror flips.',
    motif: 'mirror',
    published: true,
  },
  {
    kind: 'book',
    title: 'Animal Farm',
    creator: 'George Orwell',
    year: '1945',
    genreTag: 'Political Satire',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#c9785b',
    quote:
      '“All animals are equal, but some animals are more equal than others.”',
    reflection:
      'A razor-thin fable whose warning about power, memory, and rewritten truth never grows old.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'book',
    title: 'As Long as the Lemon Trees Grow',
    creator: 'Zoulfa Katouh',
    year: '2022',
    genreTag: 'Historical Fiction',
    statusLabel: 'READ',
    rating: 5,
    accentHex: '#d9c25f',
    quote:
      'Even amidst shattered streets in Homs, hope refuses to leave as long as lemon trees still bloom.',
    reflection:
      'Grief, survival, and fierce love painted with lyrical softness against the weight of war.',
    motif: 'cathedral',
    published: true,
  },

  // ── 11 Games Featured ──────────────────────────────────────────────────────
  {
    kind: 'game',
    title: 'Grand Theft Auto: Vice City',
    creator: 'Rockstar North',
    year: '2002',
    genreTag: 'Open World Action',
    statusLabel: 'CLASSIC',
    rating: 5,
    accentHex: '#f07eb5',
    quote:
      'Pastel sunsets, neon strip lights, and synth-wave drifting down Ocean Beach at midnight.',
    reflection:
      'Pure eighties daydream—where every stolen sports car felt like stepping inside a cassette tape.',
    motif: 'neon',
    published: true,
  },
  {
    kind: 'game',
    title: 'Grand Theft Auto: San Andreas',
    creator: 'Rockstar North',
    year: '2004',
    genreTag: 'Open World Action',
    statusLabel: 'ICONIC',
    rating: 5,
    accentHex: '#d6a45c',
    quote: '“Ah shit, here we go again.”',
    reflection:
      'Grove Street, deserts, fog-wrapped bridges—an impossibly huge childhood universe on one disc.',
    motif: 'neon',
    published: true,
  },
  {
    kind: 'game',
    title: 'Grand Theft Auto V',
    creator: 'Rockstar North',
    year: '2013',
    genreTag: 'Open World Action',
    statusLabel: 'COMPLETED',
    rating: 5,
    accentHex: '#6fe0f5',
    quote:
      'Three lives crashing together beneath the blinding glare and satire of Los Santos.',
    reflection:
      'Still unmatched sandbox freedom—sunsets over Mount Chiliad paired with effortless heist chaos.',
    motif: 'neon',
    published: true,
  },
  {
    kind: 'game',
    title: 'Red Dead Redemption 2',
    creator: 'Rockstar Games',
    year: '2018',
    genreTag: 'Western Open World',
    statusLabel: 'MASTERPIECE',
    rating: 5,
    accentHex: '#cf6f54',
    quote: '“We’re thieves in a world that don’t want us no more.”',
    reflection:
      'Not just a game—a slow, devastating elegy about fading eras, loyalty, and dying daylight.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'game',
    title: 'Ghost of Tsushima',
    creator: 'Sucker Punch Productions',
    year: '2020',
    genreTag: 'Action Adventure',
    statusLabel: 'COMPLETED',
    rating: 5,
    accentHex: '#d96e62',
    quote:
      'Guiding wind through golden leaves—where honor bends so the island can survive.',
    reflection:
      'Every duel reads like ink brushed on silk; arguably the most poetic open world ever crafted.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'game',
    title: 'Sekiro: Shadows Die Twice',
    creator: 'FromSoftware',
    year: '2019',
    genreTag: 'Action Soulslike',
    statusLabel: 'CONQUERED',
    rating: 5,
    accentHex: '#d49a6a',
    quote: '“Hesitation is defeat.”',
    reflection:
      'Pure steel rhythm—the sharpest clang-and-parry dance ever forged, demanding calm under terror.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'game',
    title: 'Phantom Blade Zero',
    creator: 'S-Game',
    year: '2026',
    genreTag: 'Wuxia Action RPG',
    statusLabel: 'FEATURED',
    rating: 5,
    accentHex: '#c97676',
    quote:
      'Kung-fu steel and clockwork rain—a lone swordsman counting down sixty-six final days.',
    reflection:
      'Bleak martial-arts theatre with razor choreography that feels tailor-made for gothic dusk.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'game',
    title: 'God of War',
    creator: 'Santa Monica Studio',
    year: '2018',
    genreTag: 'Action Adventure',
    statusLabel: 'COMPLETED',
    rating: 5,
    accentHex: '#8ab4e8',
    quote: '“Do not be sorry. Be better.”',
    reflection:
      'A titan learning restraint beside his son—mythic frost, Leviathan steel, and heavy tenderness.',
    motif: 'blade',
    published: true,
  },
  {
    kind: 'game',
    title: "Assassin's Creed",
    creator: 'Ubisoft Montreal',
    year: '2007',
    genreTag: 'Stealth Action',
    statusLabel: 'CLASSIC',
    rating: 4,
    accentHex: '#c8a46b',
    quote: '“Nothing is true, everything is permitted.”',
    reflection:
      'Leaps of faith from sunlit spires and hooded silence across ancient stone rooftops.',
    motif: 'cathedral',
    published: true,
  },
  {
    kind: 'game',
    title: 'Prince of Persia',
    creator: 'Ubisoft Montreal',
    year: '2003',
    genreTag: 'Action Platformer',
    statusLabel: 'NOSTALGIA',
    rating: 5,
    accentHex: '#e0b36c',
    quote:
      'Most people think time is like a river that flows swift and sure in one direction.',
    reflection:
      'Acrobatic palace courtyards, rewinding sand, and timeless Arabian-nights atmosphere.',
    motif: 'labyrinth',
    published: true,
  },
  {
    kind: 'game',
    title: 'Detroit: Become Human',
    creator: 'Quantic Dream',
    year: '2018',
    genreTag: 'Interactive Drama',
    statusLabel: 'COMPLETED',
    rating: 5,
    accentHex: '#6fe0f5',
    quote:
      'Snow drifting over cold glass while machines ask the oldest human question: who am I?',
    reflection:
      'Branching conscience where every hesitant button press reshapes fate, empathy, and revolution.',
    motif: 'neon',
    published: true,
  },
];

async function main() {
  await mongoose.connect(ENV.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log('Connected to MongoDB.');

  // Replace the 6 initial placeholder entries with the user's actual library
  const removed = await ShelfItemModel.deleteMany({
    title: { $in: OLD_STARTER_TITLES },
  });
  if (removed.deletedCount) {
    console.log(`Removed ${removed.deletedCount} starter placeholder shelf items.`);
  }

  let upserted = 0;
  let updated = 0;

  for (let i = 0; i < ARCHIVE_ITEMS.length; i++) {
    const item = ARCHIVE_ITEMS[i];
    const res = await ShelfItemModel.findOneAndUpdate(
      { kind: item.kind, title: item.title },
      { $set: { ...item, order: i } },
      { upsert: true, new: true, runValidators: true, includeResultMetadata: true },
    );
    if (res.lastErrorObject?.updatedExisting) {
      updated += 1;
    } else {
      upserted += 1;
    }
  }

  const totalBooks = await ShelfItemModel.countDocuments({ kind: 'book' });
  const totalGames = await ShelfItemModel.countDocuments({ kind: 'game' });
  console.log(
    `Shelf archive synced: ${upserted} inserted, ${updated} updated. Totals -> ${totalBooks} books, ${totalGames} games (${totalBooks + totalGames} total).`,
  );

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Failed to seed shelf archive:', err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
