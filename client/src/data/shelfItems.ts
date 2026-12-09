export type ShelfKind = 'book' | 'game';

export interface ShelfItem {
  id: string;
  kind: ShelfKind;
  title: string;
  creator: string; // Author or Studio
  year: string;
  genreTag: string;
  statusLabel: string; // e.g. "COMPLETED · 100%" or "READ · FAVORITE"
  rating: number; // 1..5
  accentHex: string;
  quote: string;
  reflection: string;
  motif: 'labyrinth' | 'blade' | 'hollow' | 'neon' | 'cathedral' | 'mirror';
}

/**
 * Editable shelf of Books Read & Games Enjoyed.
 * Replace or extend these entries anytime with your personal favorites.
 */
export const SHELF_ITEMS: ShelfItem[] = [
  {
    id: 'book-1',
    kind: 'book',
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
    motif: 'labyrinth',
  },
  {
    id: 'game-1',
    kind: 'game',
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
    motif: 'hollow',
  },
  {
    id: 'book-2',
    kind: 'book',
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
    motif: 'cathedral',
  },
  {
    id: 'game-2',
    kind: 'game',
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
    motif: 'neon',
  },
  {
    id: 'book-3',
    kind: 'book',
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
    motif: 'mirror',
  },
  {
    id: 'game-3',
    kind: 'game',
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
    motif: 'blade',
  },
];
