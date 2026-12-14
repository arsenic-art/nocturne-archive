import mongoose, { Schema, type Document } from 'mongoose';

export interface VisitorDocument extends Document {
  tokenHash: string;
  username: string | null;
  normalizedUsername: string | null;
  avatarId: number;
  createdAt: Date;
  updatedAt: Date;
}

const VisitorSchema = new Schema<VisitorDocument>(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    username: {
      type: String,
      default: null,
      trim: true,
      maxlength: 20,
    },
    normalizedUsername: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      index: true,
    },
    avatarId: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
  },
  { timestamps: true },
);

export const VisitorModel = mongoose.model<VisitorDocument>('Visitor', VisitorSchema);
