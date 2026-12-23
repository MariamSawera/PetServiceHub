import mongoose from "mongoose";

const REPLY_MAX_LENGTH = 5000;

const contactReplySchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: REPLY_MAX_LENGTH },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    senderName: { type: String, required: true, trim: true },
    senderEmail: { type: String, required: true, trim: true, lowercase: true },
    sentAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 32, default: "" },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    category: {
      type: String,
      enum: ["general", "technical_support", "account", "partnership", "complaint", "other"],
      default: "general",
      index: true,
    },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", default: null, index: true },
    clinicId: { type: mongoose.Schema.Types.ObjectId, ref: "Clinic", default: null },
    status: {
      type: String,
      enum: ["new", "read", "replied", "closed"],
      default: "new",
      index: true,
    },
    replies: { type: [contactReplySchema], default: [] },
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

contactMessageSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
contactMessageSchema.index({ createdAt: -1 });

const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);

export default ContactMessage;
