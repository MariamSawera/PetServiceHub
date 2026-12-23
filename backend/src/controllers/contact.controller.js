import mongoose from "mongoose";
import Clinic from "../models/Clinic.js";
import ContactMessage from "../models/ContactMessage.js";
import { createAuditLog } from "../services/audit.service.js";
import { buildContactMessageScope } from "../services/contactMessage.service.js";
import { sendContactReplyEmail } from "../utils/sendEmail.js";

const messageScope = (req, filters = {}) => buildContactMessageScope({
  isPlatformAdmin: Boolean(req.isPlatformAdmin),
  tenantId: req.tenantId,
  clinicIds: req.providerClinicIds,
  filters,
});

export const createContactMessage = async (req, res) => {
  try {
    if (
      Object.prototype.hasOwnProperty.call(req.body, "userId")
      || Object.prototype.hasOwnProperty.call(req.body, "tenantId")
    ) {
      return res.status(400).json({ message: "User and tenant associations are assigned by the server" });
    }

    const scope = req.body.scope || "platform";
    let tenantId = null;
    let clinicId = null;

    if (scope === "tenant") {
      if (!req.tenant?._id || !req.tenant.active) {
        return res.status(400).json({ message: "An active tenant context is required" });
      }
      tenantId = req.tenant._id;
      if (req.body.clinicId) {
        const clinic = await Clinic.findOne({ _id: req.body.clinicId, tenantId }).select("_id");
        if (!clinic) return res.status(400).json({ message: "Clinic does not belong to the current tenant" });
        clinicId = clinic._id;
      }
    } else if (req.body.clinicId) {
      return res.status(400).json({ message: "Clinic inquiries must be submitted to a tenant" });
    }

    const verifiedUser = req.user?.isVerified ? req.user : null;
    const contactMessage = await ContactMessage.create({
      name: verifiedUser?.name || req.body.name,
      email: verifiedUser?.email || req.body.email,
      phone: req.body.phone || "",
      subject: req.body.subject,
      category: req.body.category || "general",
      message: req.body.message,
      userId: verifiedUser?._id || null,
      tenantId,
      clinicId,
    });

    return res.status(201).json({
      message: "Contact message submitted successfully",
      contactMessageId: contactMessage._id,
    });
  } catch (error) {
    console.error("createContactMessage error", error);
    return res.status(500).json({ message: "Could not submit contact message" });
  }
};

export const listContactMessages = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 20;
    const skip = (page - 1) * limit;
    const filter = messageScope(req, req.query);
    const scopeFilter = messageScope(req);
    const [messages, total, newCount, repliedCount, closedCount, scopedTotal] = await Promise.all([
      ContactMessage.find(filter)
        .populate("tenantId", "name slug")
        .populate("clinicId", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
      ContactMessage.countDocuments({ ...scopeFilter, status: "new" }),
      ContactMessage.countDocuments({ ...scopeFilter, status: "replied" }),
      ContactMessage.countDocuments({ ...scopeFilter, status: "closed" }),
      ContactMessage.countDocuments(scopeFilter),
    ]);

    return res.json({
      messages,
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
      stats: {
        total: scopedTotal,
        new: newCount,
        replied: repliedCount,
        closed: closedCount,
      },
    });
  } catch (error) {
    console.error("listContactMessages error", error);
    return res.status(500).json({ message: "Could not load contact messages" });
  }
};

export const getContactMessage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.messageId)) {
      return res.status(404).json({ message: "Contact message not found" });
    }
    const contactMessage = await ContactMessage.findOne({
      _id: req.params.messageId,
      ...messageScope(req),
    })
      .populate("tenantId", "name slug")
      .populate("clinicId", "name")
      .populate("repliedBy", "name email");
    if (!contactMessage) return res.status(404).json({ message: "Contact message not found" });
    return res.json(contactMessage);
  } catch (error) {
    console.error("getContactMessage error", error);
    return res.status(500).json({ message: "Could not load contact message" });
  }
};

export const updateContactMessageStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.messageId)) {
      return res.status(404).json({ message: "Contact message not found" });
    }
    const contactMessage = await ContactMessage.findOneAndUpdate(
      { _id: req.params.messageId, ...messageScope(req) },
      { $set: { status: req.body.status } },
      { new: true, runValidators: true }
    );
    if (!contactMessage) return res.status(404).json({ message: "Contact message not found" });
    await createAuditLog(req, {
      action: `contact-message.${req.body.status}`,
      targetType: "contact_message",
      targetId: contactMessage._id,
      tenantId: contactMessage.tenantId,
      details: { status: req.body.status },
    });
    return res.json(contactMessage);
  } catch (error) {
    console.error("updateContactMessageStatus error", error);
    return res.status(500).json({ message: "Could not update contact message status" });
  }
};

export const replyToContactMessage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.messageId)) {
      return res.status(404).json({ message: "Contact message not found" });
    }
    const reply = {
      message: req.body.message,
      senderId: req.user._id,
      senderName: req.user.name,
      senderEmail: req.user.email,
      sentAt: new Date(),
    };
    const contactMessage = await ContactMessage.findOneAndUpdate(
      { _id: req.params.messageId, ...messageScope(req) },
      {
        $push: { replies: reply },
        $set: { status: "replied", repliedBy: req.user._id, repliedAt: reply.sentAt },
      },
      { new: true, runValidators: true }
    )
      .populate("tenantId", "name slug")
      .populate("clinicId", "name")
      .populate("repliedBy", "name email");
    if (!contactMessage) return res.status(404).json({ message: "Contact message not found" });

    await createAuditLog(req, {
      action: "contact-message.replied",
      targetType: "contact_message",
      targetId: contactMessage._id,
      tenantId: contactMessage.tenantId?._id || contactMessage.tenantId,
      details: { replyId: contactMessage.replies.at(-1)?._id },
    });

    try {
      await sendContactReplyEmail({
        email: contactMessage.email,
        name: contactMessage.name,
        subject: contactMessage.subject,
        reply: req.body.message,
        senderName: req.user.name,
      });
      return res.json({ contactMessage, emailSent: true });
    } catch (emailError) {
      console.error("Contact message reply email failed", emailError);
      return res.json({
        contactMessage,
        emailSent: false,
        warning: "The reply was saved, but the email could not be delivered.",
      });
    }
  } catch (error) {
    console.error("replyToContactMessage error", error);
    return res.status(500).json({ message: "Could not save contact message reply" });
  }
};

export const deleteContactMessage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.messageId)) {
      return res.status(404).json({ message: "Contact message not found" });
    }
    const contactMessage = await ContactMessage.findOneAndDelete({
      _id: req.params.messageId,
      ...messageScope(req),
    });
    if (!contactMessage) return res.status(404).json({ message: "Contact message not found" });

    await createAuditLog(req, {
      action: "contact-message.deleted",
      targetType: "contact_message",
      targetId: contactMessage._id,
      tenantId: contactMessage.tenantId,
      details: { category: contactMessage.category, status: contactMessage.status },
    });
    return res.json({ message: "Contact message deleted" });
  } catch (error) {
    console.error("deleteContactMessage error", error);
    return res.status(500).json({ message: "Could not delete contact message" });
  }
};
