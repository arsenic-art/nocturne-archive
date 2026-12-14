import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface LikeDocument extends Document {
  poemId: Types.ObjectId;
  visitorId: Types.ObjectId;
  createdAt: Date;
}

const LikeSchema = new Schema<LikeDocument>(
  {
    poemId: { type: Schema.Types.ObjectId, ref: 'Poem', required: true, index: true },
    visitorId: { type: Schema.Types.ObjectId, ref: 'Visitor', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Enforces one like per visitor per poem atomically
LikeSchema.index({ poemId: 1, visitorId: 1 }, { unique: true });

export const LikeModel = mongoose.model<LikeDocument>('Like', LikeSchema);
