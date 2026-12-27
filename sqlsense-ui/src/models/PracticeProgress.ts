import mongoose, { Document, Model, Schema, Types } from "mongoose";

export interface IPracticeProgress extends Document {
  userId: Types.ObjectId;
  solvedIds: number[];
  updatedAt: Date;
}

const PracticeProgressSchema = new Schema<IPracticeProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    solvedIds: {
      type: [Number],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

export const PracticeProgressModel: Model<IPracticeProgress> =
  (mongoose.models.PracticeProgress as Model<IPracticeProgress> | undefined) ||
  mongoose.model<IPracticeProgress>("PracticeProgress", PracticeProgressSchema);
