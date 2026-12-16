import type {
  LikeToggleResult,
  Poem,
  PoemComment,
  PoemSummary,
  UsernameCheckResult,
  VisitorIdentity,
} from '@shared/types';
import { apiFetch, resolveAssetUrl } from './http';

function hydratePoemAssets(poem: Poem): Poem {
  return {
    ...poem,
    slides: poem.slides.map((s) => ({
      ...s,
      imageUrl: resolveAssetUrl(s.imageUrl),
      thumbUrl: resolveAssetUrl(s.thumbUrl),
    })),
  };
}

/**
 * Live REST API adapter connected to the Express + MongoDB backend.
 */
export const poemApi = {
  async listFullPoems(): Promise<Poem[]> {
    const poems = await apiFetch<Poem[]>('/api/poems/full');
    return poems.map(hydratePoemAssets);
  },

  async listPoems(): Promise<PoemSummary[]> {
    const items = await apiFetch<PoemSummary[]>('/api/poems');
    return items.map((item) => ({
      ...item,
      coverThumbUrl: resolveAssetUrl(item.coverThumbUrl),
    }));
  },

  async getPoemBySlug(slug: string): Promise<Poem | null> {
    try {
      const poem = await apiFetch<Poem>(
        `/api/poems/${encodeURIComponent(slug)}`,
      );
      return hydratePoemAssets(poem);
    } catch (err) {
      if (err instanceof Error && err.message.includes('404')) {
        return null;
      }
      throw err;
    }
  },

  async toggleLike(poemId: string): Promise<LikeToggleResult> {
    return apiFetch<LikeToggleResult>(
      `/api/poems/${encodeURIComponent(poemId)}/like`,
      { method: 'POST' },
    );
  },

  async getComments(poemId: string): Promise<PoemComment[]> {
    return apiFetch<PoemComment[]>(
      `/api/poems/${encodeURIComponent(poemId)}/comments`,
    );
  },

  async addComment(poemId: string, text: string): Promise<PoemComment> {
    return apiFetch<PoemComment>(
      `/api/poems/${encodeURIComponent(poemId)}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ text }),
      },
    );
  },

  async getVisitorIdentity(): Promise<VisitorIdentity> {
    return apiFetch<VisitorIdentity>('/api/visitor/me');
  },

  async checkUsernameAvailability(
    username: string,
  ): Promise<UsernameCheckResult> {
    const q = encodeURIComponent(username.trim());
    return apiFetch<UsernameCheckResult>(
      `/api/visitor/username-available?username=${q}`,
    );
  },

  async saveVisitorIdentity(
    identity: VisitorIdentity,
  ): Promise<VisitorIdentity> {
    return apiFetch<VisitorIdentity>('/api/visitor/identity', {
      method: 'PUT',
      body: JSON.stringify(identity),
    });
  },
};
