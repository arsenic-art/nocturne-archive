import mongoose, { Schema, type Document } from 'mongoose';
import type { FrameVariant, SlideTone, StoryType } from '@shared/types';

export interface SlideSubdoc {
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

export interface PoemDocument extends Document {
  title: string;
  slug: string;
  slides: SlideSubdoc[];
  frameVariant: FrameVariant;
  story?: {
    text?: string;
    type?: StoryType;
    aboutPoem?: string;
    aboutImage?: string;
  };
  likesCount: number;
  commentsCount: number;
  published: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const SlideSchema = new Schema<SlideSubdoc>(
  {
    id: { type: String, required: true },
    order: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, required: true },
    thumbUrl: { type: String, required: true },
    tone: { type: String, enum: ['dark', 'light'], required: true },
    tag: { type: String, default: '' },
    poemText: { type: String, required: true },
    html: { type: String, required: true },
    css: { type: String, required: true },
  },
  { _id: false },
);

const StorySchema = new Schema(
  {
    text: { type: String, trim: true, maxlength: 4000 },
    type: {
      type: String,
      enum: ['about-poem', 'about-image'],
    },
    aboutPoem: { type: String, trim: true, maxlength: 4000 },
    aboutImage: { type: String, trim: true, maxlength: 4000 },
  },
  { _id: false },
);

const PoemSchema = new Schema<PoemDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    slides: {
      type: [SlideSchema],
      required: true,
      validate: {
        validator: (arr: SlideSubdoc[]) => Array.isArray(arr) && arr.length > 0,
        message: 'A poem must contain at least one slide.',
      },
    },
    frameVariant: {
      type: String,
      enum: [
        'obsidian-geo',
        'ink-bloom',
        'gilded-deco',
        'thorn-briar',
        'eclipse-celestial',
      ],
      default: 'obsidian-geo',
    },
    story: { type: StorySchema, required: false },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0, index: true },
  },
  { timestamps: true },
);

PoemSchema.index({ published: 1, order: 1, createdAt: -1 });

export const PoemModel = mongoose.model<PoemDocument>('Poem', PoemSchema);
