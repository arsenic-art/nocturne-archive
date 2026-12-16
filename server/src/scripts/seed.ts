import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { ENV } from '../config/env';
import { PoemModel } from '../models/Poem';
import { ShelfItemModel } from '../models/ShelfItem';
import { ingestPoemHtml } from '../services/ingestHtml';

const STARTER_SHELF_ITEMS = [
  {
    kind: 'book' as const,
    title: 'Piranesi',
    creator: 'Susanna Clarke',
    year: '2020',
    genreTag: 'Labyrinthine Speculative',
    statusLabel: 'READ // CHERISHED',
    rating: 5,
    accentHex: '#8ab4e8',
    quote: '“The Beauty of the House is immeasurable; its Kindness infinite.”',
    reflection:
      'A quiet cathedral of flooded marble halls and tides—made me fall in love with solitude that feels sacred rather than lonely.',
    motif: 'labyrinth' as const,
    order: 0,
    published: true,
  },
  {
    kind: 'game' as const,
    title: 'Hollow Knight',
    creator: 'Team Cherry',
    year: '2017',
    genreTag: 'Gothic Metroidvania',
    statusLabel: '112% // HALLOWNEST',
    rating: 5,
    accentHex: '#93b6e6',
    quote: '“No cost too great. No mind to think. No voice to cry suffering.”',
    reflection:
      'City of Tears rain against hand-inked ruins—proof that melancholy atmosphere and razor-sharp combat can feel like poetry.',
    motif: 'hollow' as const,
    order: 1,
    published: true,
  },
  {
    kind: 'book' as const,
    title: 'The Shadow of the Wind',
    creator: 'Carlos Ruiz Zafón',
    year: '2001',
    genreTag: 'Gothic Literary Mystery',
    statusLabel: 'READ // RE-READ',
    rating: 5,
    accentHex: '#c8a46b',
    quote: '“Every book, every volume you see here, has a soul.”',
    reflection:
      'Fog-drenched Barcelona alleys, forgotten manuscripts, and cursed ink—feels like wandering through a nocturnal poem itself.',
    motif: 'cathedral' as const,
    order: 2,
    published: true,
  },
  {
    kind: 'game' as const,
    title: 'Cyberpunk 2077: Phantom Liberty',
    creator: 'CD Projekt Red',
    year: '2023',
    genreTag: 'Noir Cyber-RPG',
    statusLabel: 'COMPLETED // NIGHT CITY',
    rating: 5,
    accentHex: '#6fe0f5',
    quote: '“Quiet life, or blaze of glory?”',
    reflection:
      'Rain-slicked neon monoliths hiding deeply human grief underneath chrome—directly inspired the nocturnal HUD accents here.',
    motif: 'neon' as const,
    order: 3,
    published: true,
  },
  {
    kind: 'book' as const,
    title: 'The Secret History',
    creator: 'Donna Tartt',
    year: '1992',
    genreTag: 'Dark Academia',
    statusLabel: 'READ // LATE AUTUMN',
    rating: 5,
    accentHex: '#c2906e',
    quote: '“Beauty is terror. Whatever we call beautiful, we quiver before it.”',
    reflection:
      'Snow-muted Vermont winters, classical tragedy, and guilt lingering over every gilded sentence.',
    motif: 'mirror' as const,
    order: 4,
    published: true,
  },
  {
    kind: 'game' as const,
    title: 'Bloodborne',
    creator: 'FromSoftware',
    year: '2015',
    genreTag: 'Eldritch Gothic Action',
    statusLabel: 'PLATINUM // YHARNAM',
    rating: 5,
    accentHex: '#d49a6a',
    quote: '“A hunter must hunt.”',
    reflection:
      'Moonlit spires, crimson bells, and relentless dread turning slowly into awe—nothing matches Yharnam at midnight.',
    motif: 'blade' as const,
    order: 5,
    published: true,
  },
];

/**
 * Seeds the database with the real ingested sample poem (`samples/poem.html`)
 * and starter Books Read & Games Enjoyed if those collections are empty.
 */
async function seed() {
  await fs.mkdir(ENV.UPLOADS_DIR, { recursive: true });
  await mongoose.connect(ENV.MONGODB_URI);

  const poemCount = await PoemModel.countDocuments();
  if (poemCount === 0) {
    const samplePath = path.join(ENV.REPO_ROOT, 'samples', 'poem.html');
    const rawSampleHtml = await fs.readFile(samplePath, 'utf8');
    const ingestedSample = await ingestPoemHtml(rawSampleHtml);

    await PoemModel.create({
      title: ingestedSample.suggestedTitle,
      slug: ingestedSample.suggestedSlug,
      slides: ingestedSample.slides,
      frameVariant: 'eclipse-celestial',
      story: {
        aboutPoem:
          'Written at 3 a.m. beneath a pale winter sky, realizing how easily longing becomes its own quiet habit—an altar built for someone whose footsteps you have never heard.',
      },
      published: true,
    });
    console.log(
      `Seeded poem: ${ingestedSample.suggestedTitle} (${ingestedSample.suggestedSlug})`,
    );
  } else {
    console.log(`Database already has ${poemCount} poem(s); skipping poem seed.`);
  }

  const shelfCount = await ShelfItemModel.countDocuments();
  if (shelfCount === 0) {
    await ShelfItemModel.insertMany(STARTER_SHELF_ITEMS);
    console.log(`Seeded ${STARTER_SHELF_ITEMS.length} starter shelf items (books & games).`);
  } else {
    console.log(`Database already has ${shelfCount} shelf item(s); skipping shelf seed.`);
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
