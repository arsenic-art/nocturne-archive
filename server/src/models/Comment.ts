import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface CommentDocument extends Document {
  poemId: Types.ObjectId;
  visitorId: Types.ObjectId;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<CommentDocument>(
  {
    poemId: { type: Schema.Types.ObjectId, ref: 'Poem', required: true, index: true },
    visitorId: { type: Schema.Types.ObjectId, ref: 'Visitor', required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

CommentSchema.index({ poemId: 1, createdAt: -1 });

export const CommentModel = mongoose.model<CommentDocument>('Comment', CommentSchema);
