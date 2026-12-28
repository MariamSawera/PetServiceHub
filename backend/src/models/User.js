import mongoose from "mongoose";

const pushTokenSchema = new mongoose.Schema({
  token: { type: String, required: true },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true },
}, { _id: false });

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
      index: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      index: true,
    },

    password: {
      type: String,
      minlength: 6,
      // Not required because Google users won't have a password
      required: false,
    },

    role: {
      type: String,
      enum: ["user", "provider", "admin", "tenant_admin", "platform_admin"],
      default: "user",
    },

    // Deprecated after TenantMembership migration. Keep temporarily for compatibility.
    suspended: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Email verification
    isVerified: {
      type: Boolean,
      default: false,
    },

    verificationToken: {
      type: String,
    },

    verificationTokenExpires: {
      type: Date,
    },

    // Google OAuth
    googleId: {
      type: String,
    },

    authProvider: {
      type: String,
      enum: ["local", "google"],
      default: "local",
    },

    pushTokens: {
      type: [pushTokenSchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ tenantId: 1, email: 1 }, { unique: true });

const User = mongoose.model("User", userSchema);

export default User;