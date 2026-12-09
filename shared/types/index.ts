export type FrameVariant =
  | 'obsidian-geo'
  | 'ink-bloom'
  | 'gilded-deco'
  | 'thorn-briar'
  | 'eclipse-celestial';

export type SlideTone = 'dark' | 'light';

export type StoryType = 'about-poem' | 'about-image';

export interface PoemStory {
  text: string;
  type: StoryType;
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
