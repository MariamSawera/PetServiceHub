import User from "../models/User.js";
import { getFirebaseAdminMessaging } from "../config/firebase.js";

const INVALID_TOKEN_CODES = new Set([
  "messaging/invalid-registration-token",
  "messaging/registration-token-not-registered",
]);

export const sendPushNotification = async ({ userId, tenantId, title, message, link, notificationId }) => {
  const user = await User.findById(userId).select("+pushTokens");
  const tokens = (user?.pushTokens || [])
    .filter((entry) => String(entry.tenantId) === String(tenantId))
    .map((entry) => entry.token);
  if (tokens.length === 0) return 0;

  const messaging = getFirebaseAdminMessaging();
  if (!messaging) {
    console.warn("FCM push delivery skipped: Firebase Admin credentials are not configured");
    return 0;
  }

  let successCount = 0;
  const invalidTokens = [];
  for (let index = 0; index < tokens.length; index += 500) {
    const batch = tokens.slice(index, index + 500);
    const response = await messaging.sendEachForMulticast({
      tokens: batch,
      data: {
        title,
        body: message,
        link: link || "/",
        notificationId: String(notificationId),
      },
    });

    successCount += response.successCount;
    response.responses.forEach((result, resultIndex) => {
      if (!result.success && INVALID_TOKEN_CODES.has(result.error?.code)) {
        invalidTokens.push(batch[resultIndex]);
      } else if (!result.success) {
        console.error("FCM push delivery failed", { code: result.error?.code || "unknown" });
      }
    });
  }

  if (invalidTokens.length > 0) {
    await User.updateOne(
      { _id: userId },
      { $pull: { pushTokens: { token: { $in: invalidTokens }, tenantId } } }
    );
  }

  return successCount;
};
