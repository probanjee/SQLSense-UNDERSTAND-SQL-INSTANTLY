import mongoose, { Document, Model, Schema } from "mongoose";

export const OTP_PURPOSES = [
  "verify_email",
  "sign_in",
  "reset_password",
  "delete_account",
] as const;

export type OtpPurpose = (typeof OTP_PURPOSES)[number];

export interface IOtpToken extends Document {
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

const OtpTokenSchema = new Schema<IOtpToken>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      index: true,
    },
    purpose: {
      type: String,
      enum: OTP_PURPOSES,
      required: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

OtpTokenSchema.index({ email: 1, purpose: 1 });
OtpTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpTokenModel: Model<IOtpToken> =
  (mongoose.models.OtpToken as Model<IOtpToken> | undefined) ||
  mongoose.model<IOtpToken>("OtpToken", OtpTokenSchema);
