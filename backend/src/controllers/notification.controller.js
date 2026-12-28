import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const invalidId = (id) => !mongoose.isValidObjectId(id);

export const listNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ tenantId: req.tenantId, recipient: req.user._id }).sort({ createdAt: -1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ tenantId: req.tenantId, recipient: req.user._id, readAt: null });
    return res.json({ notifications, unreadCount });
  } catch (error) {
    console.error("listNotifications error", error);
    return res.status(500).json({ message: "Server Error" });
  }
};

export const markNotificationRead = async (req, res) => {
  if (invalidId(req.params.notificationId)) return res.status(404).json({ message: "Notification not found" });
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.notificationId, tenantId: req.tenantId, recipient: req.user._id },
      { readAt: new Date() },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    return res.json(notification);
  } catch (error) {
    console.error("markNotificationRead error", error);
    return res.status(500).json({ message: "Server Error" });
  }
};

export const markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ tenantId: req.tenantId, recipient: req.user._id, readAt: null }, { readAt: new Date() });
    return res.json({ message: "Notifications marked as read" });
  } catch (error) {
    console.error("markAllNotificationsRead error", error);
    return res.status(500).json({ message: "Server Error" });
  }
};

export const registerPushToken = async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
  if (!token || token.length > 4096) return res.status(400).json({ message: "A valid push token is required" });

  try {
    await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { pushTokens: { token, tenantId: req.tenantId } } }
    );
    return res.json({ message: "Push token registered" });
  } catch (error) {
    console.error("registerPushToken error", error);
    return res.status(500).json({ message: "Could not register push token" });
  }
};

export const removePushToken = async (req, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
  if (!token || token.length > 4096) return res.status(400).json({ message: "A valid push token is required" });

  try {
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { pushTokens: { token, tenantId: req.tenantId } } }
    );
    return res.json({ message: "Push token removed" });
  } catch (error) {
    console.error("removePushToken error", error);
    return res.status(500).json({ message: "Could not remove push token" });
  }
};
