import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcryptjs";

export type UserRole = "student" | "instructor" | "affiliate" | "admin" | "super_admin";

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  referralCode?: string;
  referredBy?: string; // referral code of the person who referred this user
  isActive: boolean;
  isSuspended: boolean;
  isDeleted: boolean;
  profileImage?: string;
  biography?: string;
  expertise?: string[];
  certificates?: string[];
  certificateImages?: string[];
  qualifications?: string[];
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ["student", "instructor", "affiliate", "admin", "super_admin"],
      default: "student",
    },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    emailVerificationExpires: { type: Date },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    referralCode: { type: String, unique: true, sparse: true, uppercase: true },
    referredBy: { type: String, uppercase: true }, // stores the referral code used during registration
    isActive: { type: Boolean, default: true },
    isSuspended: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    profileImage: { type: String },
    biography: { type: String, trim: true },
    expertise: [{ type: String, trim: true }],
    certificates: [{ type: String, trim: true }],
    certificateImages: [{ type: String, trim: true }],
    qualifications: [{ type: String, trim: true }],
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate unique referral code before saving
userSchema.pre("save", async function (next) {
  if (this.referralCode || !this.isNew) return next();
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let attempt = 0; attempt < 10; attempt++) {
    let code = "";
    for (let i = 0; i < 8; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    const existing = await mongoose.model("User").exists({ referralCode: code });
    if (!existing) {
      this.referralCode = code;
      break;
    }
  }
  next();
});

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>("User", userSchema);