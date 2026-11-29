import mongoose, { Document, Model, Schema, Types } from "mongoose";

export type DatabaseComplexity = "Simple" | "Intermediate" | "Advanced";

export interface ISavedQuery extends Document {
  userId: Types.ObjectId;
  queryText: string;
  explanation: string;
  complexity: DatabaseComplexity;
  optimizationTips: string[];
  createdAt: Date;
}

const SavedQuerySchema = new Schema<ISavedQuery>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    queryText: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    explanation: {
      type: String,
      required: true,
      maxlength: 20000,
    },
    complexity: {
      type: String,
      enum: ["Simple", "Intermediate", "Advanced"],
      required: true,
    },
    optimizationTips: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

SavedQuerySchema.index({ userId: 1, createdAt: -1 });

export const SavedQueryModel: Model<ISavedQuery> =
  (mongoose.models.SavedQuery as Model<ISavedQuery> | undefined) ||
  mongoose.model<ISavedQuery>("SavedQuery", SavedQuerySchema);
