import type {
  CommentAuthor,
  FrameVariant,
  Poem,
  PoemStory,
  ShelfItem,
  ShelfKind,
  ShelfMotif,
  Slide,
} from '@shared/types';
import type { SlideMoodPreset } from '@shared/utils/composeSlide';
import { apiFetch, resolveAssetUrl, setAdminBearerToken } from './http';

export interface UploadedSlideImageResponse {
  imageUrl: string;
  thumbUrl: string;
  suggestedMood: SlideMoodPreset;
  suggestedTone: 'dark' | 'light';
  avgLuminance: number;
  reason: string;
}

export interface IngestPreviewResponse {
  suggestedTitle: string;
  suggestedSlug: string;
  slides: Slide[];
}

export interface SavePoemPayload {
  title: string;
  slug?: string;
  slides: Slide[];
  frameVariant: FrameVariant;
  story?: PoemStory | null;
  published: boolean;
  removedSlideUrls?: string[];
}

export interface AdminCommentItem {
  id: string;
  poemId: string;
  poemTitle: string;
  poemSlug: string;
  author: CommentAuthor;
  text: string;
  createdAt: string;
}

export interface SaveShelfPayload {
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
  order: number;
  published: boolean;
}

function hydrateSlides(slides: Slide[]): Slide[] {
  return slides.map((s) => ({
    ...s,
    imageUrl: resolveAssetUrl(s.imageUrl),
    thumbUrl: resolveAssetUrl(s.thumbUrl),
  }));
}

export const adminApi = {
  async getSession(): Promise<{ authenticated: boolean }> {
    return apiFetch<{ authenticated: boolean }>('/api/admin/session');
  },

  async login(secret: string): Promise<{ authenticated: boolean }> {
    const res = await apiFetch<{ authenticated: boolean; token?: string }>(
      '/api/admin/login',
      {
        method: 'POST',
        body: JSON.stringify({ secret }),
      },
    );
    if (res.token) {
      setAdminBearerToken(res.token);
    }
    return { authenticated: res.authenticated };
  },

  async logout(): Promise<void> {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    setAdminBearerToken(null);
  },

  async listPoems(): Promise<Poem[]> {
    const poems = await apiFetch<Poem[]>('/api/admin/poems');
    return poems.map((p) => ({ ...p, slides: hydrateSlides(p.slides) }));
  },

  async reorderPoems(orderedIds: string[]): Promise<Poem[]> {
    const poems = await apiFetch<Poem[]>('/api/admin/poems/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    });
    return poems.map((p) => ({ ...p, slides: hydrateSlides(p.slides) }));
  },

  async uploadSlideImage(file: File): Promise<UploadedSlideImageResponse> {
    const formData = new FormData();
    formData.append('image', file);
    const res = await apiFetch<UploadedSlideImageResponse>(
      '/api/admin/slides/upload-image',
      {
        method: 'POST',
        body: formData,
      },
    );
    return {
      ...res,
      imageUrl: resolveAssetUrl(res.imageUrl),
      thumbUrl: resolveAssetUrl(res.thumbUrl),
    };
  },

  async ingestPreviewFile(file: File): Promise<IngestPreviewResponse> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiFetch<IngestPreviewResponse>(
      '/api/admin/poems/ingest-preview',
      {
        method: 'POST',
        body: formData,
      },
    );
    return { ...res, slides: hydrateSlides(res.slides) };
  },

  async ingestPreviewHtml(html: string): Promise<IngestPreviewResponse> {
    const res = await apiFetch<IngestPreviewResponse>(
      '/api/admin/poems/ingest-preview',
      {
        method: 'POST',
        body: JSON.stringify({ html }),
      },
    );
    return { ...res, slides: hydrateSlides(res.slides) };
  },

  async createPoem(payload: SavePoemPayload): Promise<Poem> {
    const created = await apiFetch<Poem>('/api/admin/poems', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return { ...created, slides: hydrateSlides(created.slides) };
  },

  async updatePoem(
    poemId: string,
    payload: Partial<SavePoemPayload>,
  ): Promise<Poem> {
    const updated = await apiFetch<Poem>(
      `/api/admin/poems/${encodeURIComponent(poemId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
    return { ...updated, slides: hydrateSlides(updated.slides) };
  },

  async deletePoem(poemId: string): Promise<void> {
    await apiFetch(`/api/admin/poems/${encodeURIComponent(poemId)}`, {
      method: 'DELETE',
    });
  },

  async listComments(): Promise<AdminCommentItem[]> {
    return apiFetch<AdminCommentItem[]>('/api/admin/comments');
  },

  async deleteComment(commentId: string): Promise<void> {
    await apiFetch(`/api/admin/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
    });
  },

  async listShelfItems(): Promise<ShelfItem[]> {
    return apiFetch<ShelfItem[]>('/api/admin/shelf');
  },

  async createShelfItem(payload: SaveShelfPayload): Promise<ShelfItem> {
    return apiFetch<ShelfItem>('/api/admin/shelf', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateShelfItem(
    itemId: string,
    payload: Partial<SaveShelfPayload>,
  ): Promise<ShelfItem> {
    return apiFetch<ShelfItem>(
      `/api/admin/shelf/${encodeURIComponent(itemId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    );
  },

  async deleteShelfItem(itemId: string): Promise<void> {
    await apiFetch(`/api/admin/shelf/${encodeURIComponent(itemId)}`, {
      method: 'DELETE',
    });
  },

  async reorderShelfItems(orderedIds: string[]): Promise<ShelfItem[]> {
    return apiFetch<ShelfItem[]>('/api/admin/shelf/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    });
  },
};
