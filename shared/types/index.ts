export type FrameVariant =
  | 'obsidian-geo'
  | 'ink-bloom'
  | 'gilded-deco'
  | 'thorn-briar'
  | 'eclipse-celestial';

export type SlideTone = 'dark' | 'light';

export type StoryType = 'about-poem' | 'about-image';

export interface PoemStory {
  /** Legacy single-note fields kept for backward compatibility */
  text?: string;
  type?: StoryType;
  /** Independent optional notes — write about the poem, the image, or both */
  aboutPoem?: string;
  aboutImage?: string;
}

export function resolveStoryNotes(story?: PoemStory | null): {
  aboutPoem: string;
  aboutImage: string;
  hasAny: boolean;
} {
  if (!story) return { aboutPoem: '', aboutImage: '', hasAny: false };
  const aboutPoem =
    story.aboutPoem?.trim() ||
    (story.type !== 'about-image' ? story.text?.trim() : '') ||
    '';
  const aboutImage =
    story.aboutImage?.trim() ||
    (story.type === 'about-image' ? story.text?.trim() : '') ||
    '';
  return {
    aboutPoem,
    aboutImage,
    hasAny: Boolean(aboutPoem || aboutImage),
  };
}

export interface Slide {
  id: string;
  order: number;
  imageUrl: string;
  thumbUrl: string;
  tone: SlideTone;
  tag: string;
  poemText: string;
  html: string;
  css: string;
}

export interface Poem {
  id: string;
  title: string;
  slug: string;
  slides: Slide[];
  frameVariant: FrameVariant;
  story?: PoemStory;
  likesCount: number;
  commentsCount: number;
  viewerHasLiked?: boolean;
  published: boolean;
  order?: number;
  createdAt: string;
}

/**
 * Lightweight poem summary returned in gallery list endpoints
 * (no heavy slide HTML/CSS payloads, uses thumbnail only).
 */
export interface PoemSummary {
  id: string;
  title: string;
  slug: string;
  frameVariant: FrameVariant;
  coverThumbUrl: string;
  coverTone: SlideTone;
  slideCount: number;
  hasStory: boolean;
  likesCount: number;
  commentsCount: number;
  viewerHasLiked?: boolean;
  published: boolean;
  order?: number;
  createdAt: string;
}

export interface VisitorIdentity {
  username: string | null;
  avatarId: number; // 0 = default anonymous silhouette, 1..10 = custom SVG avatars
}

export interface CommentAuthor {
  username: string | null;
  avatarId: number;
}

export interface PoemComment {
  id: string;
  poemId: string;
  author: CommentAuthor;
  text: string;
  createdAt: string;
}

export interface LikeToggleResult {
  poemId: string;
  likesCount: number;
  liked: boolean;
}

export interface UsernameCheckResult {
  username: string;
  available: boolean;
  reason?: 'invalid_format' | 'reserved' | 'taken';
  message?: string;
}

export type ShelfKind = 'book' | 'game';

export type ShelfMotif =
  | 'labyrinth'
  | 'blade'
  | 'hollow'
  | 'neon'
  | 'cathedral'
  | 'mirror';

export interface ShelfItem {
  id: string;
  kind: ShelfKind;
  title: string;
  creator: string;
  year: string;
  genreTag: string;
  statusLabel: string;
  rating: number; // 1..5
  accentHex: string;
  quote: string;
  reflection: string;
  motif: ShelfMotif;
  order: number;
  published: boolean;
  createdAt?: string;
}
