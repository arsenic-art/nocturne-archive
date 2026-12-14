import mongoose, { Schema, type Document } from 'mongoose';
import type { ShelfKind, ShelfMotif } from '@shared/types';

export interface ShelfItemDocument extends Document {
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
  createdAt: Date;
  updatedAt: Date;
}

const ShelfItemSchema = new Schema<ShelfItemDocument>(
  {
    kind: { type: String, enum: ['book', 'game'], required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    creator: { type: String, required: true, trim: true, maxlength: 120 },
    year: { type: String, default: '', trim: true, maxlength: 16 },
    genreTag: { type: String, default: '', trim: true, maxlength: 80 },
    statusLabel: { type: String, default: '', trim: true, maxlength: 60 },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    accentHex: { type: String, default: '#c8a46b', trim: true, maxlength: 16 },
    quote: { type: String, default: '', trim: true, maxlength: 500 },
    reflection: { type: String, default: '', trim: true, maxlength: 1000 },
    motif: {
      type: String,
      enum: ['labyrinth', 'blade', 'hollow', 'neon', 'cathedral', 'mirror'],
      default: 'cathedral',
    },
    order: { type: Number, default: 0, min: 0 },
    published: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

ShelfItemSchema.index({ published: 1, order: 1, createdAt: -1 });

export const ShelfItemModel = mongoose.model<ShelfItemDocument>(
  'ShelfItem',
  ShelfItemSchema,
);
