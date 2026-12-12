import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPaymentMethod extends Document {
  name: string;
  slug: string;
  accountHolder: string;
  accountNumber: string;
  bankName?: string;
  instructions: string;
  qrCode?: string;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const paymentMethodSchema = new Schema<IPaymentMethod>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true, unique: true },
    accountHolder: {
      type: String,
      required: function (this: IPaymentMethod) { return this.enabled; },
      default: "",
      trim: true,
    },
    accountNumber: {
      type: String,
      required: function (this: IPaymentMethod) { return this.enabled; },
      default: "",
      trim: true,
    },
    bankName: { type: String, trim: true },
    instructions: { type: String, default: "", trim: true },
    qrCode: { type: String, trim: true },
    enabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

paymentMethodSchema.index({ enabled: 1 });

export const PaymentMethod: Model<IPaymentMethod> =
  (mongoose.models.PaymentMethod as Model<IPaymentMethod>) ||
  mongoose.model<IPaymentMethod>("PaymentMethod", paymentMethodSchema);
