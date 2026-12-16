import type { ShelfItem } from '@shared/types';
import { apiFetch } from './http';

export const shelfApi = {
  async listShelfItems(): Promise<ShelfItem[]> {
    return apiFetch<ShelfItem[]>('/api/shelf');
  },
};
