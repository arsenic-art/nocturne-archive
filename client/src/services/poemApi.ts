import type {
  LikeToggleResult,
  Poem,
  PoemComment,
  PoemSummary,
  UsernameCheckResult,
  VisitorIdentity,
} from '@shared/types';
import {
  normalizeUsername,
  validateUsernameFormat,
} from '@shared/constants/usernames';
import { MOCK_COMMENTS, MOCK_POEMS } from '@/data/mockPoems';

const STORAGE_KEYS = {
  VISITOR_TOKEN: 'nq_visitor_token',
  IDENTITY: 'nq_visitor_identity',
  LIKED_IDS: 'nq_liked_poem_ids',
  USER_COMMENTS: 'nq_user_comments',
  TAKEN_USERNAMES: 'nq_mock_taken_usernames',
} as const;

const SEEDED_TAKEN_USERNAMES = [
  'velvet_moth',
  'nocturne_vii',
  'obsidian_ink',
  'cinder_lark',
  'silver_static',
  'eclipse_watcher',
  'raven_keeper',
  'cipher_muse',
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function ensureVisitorToken(): string {
  try {
    let token = localStorage.getItem(STORAGE_KEYS.VISITOR_TOKEN);
    if (!token) {
      token =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(STORAGE_KEYS.VISITOR_TOKEN, token);
    }
    return token;
  } catch {
    return 'ephemeral-visitor';
  }
}

function getLikedIds(): Set<string> {
  return new Set(safeReadJson<string[]>(STORAGE_KEYS.LIKED_IDS, []));
}

function getUserCommentsMap(): Record<string, PoemComment[]> {
  return safeReadJson<Record<string, PoemComment[]>>(
    STORAGE_KEYS.USER_COMMENTS,
    {},
  );
}

/**
 * Clean async API facade for Phase 1.
 * In Phase 3, swap each method's internals to `fetch('/api/...')` with zero
 * component changes.
 */
export const poemApi = {
  async listFullPoems(): Promise<Poem[]> {
    const likedIds = getLikedIds();
    const userComments = getUserCommentsMap();

    return MOCK_POEMS.filter((p) => p.published).map((poem) => {
      const hasLiked = likedIds.has(poem.id);
      const extraComments = userComments[poem.id]?.length ?? 0;

      return {
        ...poem,
        likesCount: poem.likesCount + (hasLiked ? 1 : 0),
        commentsCount: poem.commentsCount + extraComments,
        viewerHasLiked: hasLiked,
      };
    });
  },

  async listPoems(): Promise<PoemSummary[]> {
    const likedIds = getLikedIds();
    const userComments = getUserCommentsMap();

    return MOCK_POEMS.filter((p) => p.published).map((poem) => {
      const hasLiked = likedIds.has(poem.id);
      const extraComments = userComments[poem.id]?.length ?? 0;
      const firstSlide = poem.slides[0];

      return {
        id: poem.id,
        title: poem.title,
        slug: poem.slug,
        frameVariant: poem.frameVariant,
        coverThumbUrl: firstSlide?.thumbUrl ?? '',
        coverTone: firstSlide?.tone ?? 'dark',
        slideCount: poem.slides.length,
        hasStory: Boolean(poem.story?.text),
        likesCount: poem.likesCount + (hasLiked ? 1 : 0),
        commentsCount: poem.commentsCount + extraComments,
        viewerHasLiked: hasLiked,
        published: poem.published,
        createdAt: poem.createdAt,
      };
    });
  },

  async getPoemBySlug(slug: string): Promise<Poem | null> {
    const poem = MOCK_POEMS.find((p) => p.slug === slug && p.published);
    if (!poem) return null;

    const likedIds = getLikedIds();
    const userComments = getUserCommentsMap();
    const hasLiked = likedIds.has(poem.id);
    const extraComments = userComments[poem.id]?.length ?? 0;

    return {
      ...poem,
      likesCount: poem.likesCount + (hasLiked ? 1 : 0),
      commentsCount: poem.commentsCount + extraComments,
      viewerHasLiked: hasLiked,
    };
  },

  async toggleLike(poemId: string): Promise<LikeToggleResult> {
    ensureVisitorToken();
    const poem = MOCK_POEMS.find((p) => p.id === poemId);
    if (!poem) {
      throw new Error('Poem not found');
    }

    const likedIds = getLikedIds();
    const currentlyLiked = likedIds.has(poemId);
    if (currentlyLiked) {
      likedIds.delete(poemId);
    } else {
      likedIds.add(poemId);
    }
    safeWriteJson(STORAGE_KEYS.LIKED_IDS, Array.from(likedIds));

    const nextLiked = !currentlyLiked;
    return {
      poemId,
      liked: nextLiked,
      likesCount: poem.likesCount + (nextLiked ? 1 : 0),
    };
  },

  async getComments(poemId: string): Promise<PoemComment[]> {
    const base = MOCK_COMMENTS[poemId] ?? [];
    const custom = getUserCommentsMap()[poemId] ?? [];
    return [...custom, ...base].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  },

  async addComment(poemId: string, text: string): Promise<PoemComment> {
    ensureVisitorToken();
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Comment cannot be empty.');
    }
    if (trimmed.length > 500) {
      throw new Error('Comment cannot exceed 500 characters.');
    }

    const identity = await this.getVisitorIdentity();
    const newComment: PoemComment = {
      id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      poemId,
      author: {
        username: identity.username,
        avatarId: identity.avatarId,
      },
      text: trimmed,
      createdAt: new Date().toISOString(),
    };

    const map = getUserCommentsMap();
    map[poemId] = [newComment, ...(map[poemId] ?? [])];
    safeWriteJson(STORAGE_KEYS.USER_COMMENTS, map);

    return newComment;
  },

  async getVisitorIdentity(): Promise<VisitorIdentity> {
    return safeReadJson<VisitorIdentity>(STORAGE_KEYS.IDENTITY, {
      username: null,
      avatarId: 0,
    });
  },

  async checkUsernameAvailability(
    rawUsername: string,
  ): Promise<UsernameCheckResult> {
    const trimmed = rawUsername.trim();
    const formatCheck = validateUsernameFormat(trimmed);

    if (!formatCheck.valid) {
      const isReserved = formatCheck.error?.includes('reserved');
      return {
        username: trimmed,
        available: false,
        reason: isReserved ? 'reserved' : 'invalid_format',
        message: formatCheck.error,
      };
    }

    const current = await this.getVisitorIdentity();
    const normalizedInput = normalizeUsername(trimmed);
    const normalizedCurrent = current.username
      ? normalizeUsername(current.username)
      : null;

    if (normalizedCurrent && normalizedCurrent === normalizedInput) {
      return {
        username: trimmed,
        available: true,
        message: 'Currently bound to this device.',
      };
    }

    const extraTaken = safeReadJson<string[]>(STORAGE_KEYS.TAKEN_USERNAMES, []);
    const allTakenNormalized = new Set(
      [...SEEDED_TAKEN_USERNAMES, ...extraTaken].map(normalizeUsername),
    );

    if (allTakenNormalized.has(normalizedInput)) {
      return {
        username: trimmed,
        available: false,
        reason: 'taken',
        message: 'That name is already claimed by another visitor.',
      };
    }

    return {
      username: trimmed,
      available: true,
      message: 'Available to claim on this device.',
    };
  },

  async saveVisitorIdentity(identity: VisitorIdentity): Promise<VisitorIdentity> {
    ensureVisitorToken();
    const trimmedName = identity.username ? identity.username.trim() : null;

    if (trimmedName) {
      const check = await this.checkUsernameAvailability(trimmedName);
      if (!check.available) {
        throw new Error(check.message ?? 'Invalid username');
      }
    }

    const saved: VisitorIdentity = {
      username: trimmedName,
      avatarId: trimmedName ? Math.min(10, Math.max(1, identity.avatarId || 1)) : 0,
    };

    safeWriteJson(STORAGE_KEYS.IDENTITY, saved);
    return saved;
  },
};
