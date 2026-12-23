import crypto from "crypto";
import jwt from "jsonwebtoken";

export const createGoogleOAuthState = (tenantId, secret) => jwt.sign(
  {
    purpose: "google_oauth",
    tenantId: String(tenantId),
    nonce: crypto.randomBytes(32).toString("hex"),
  },
  secret,
  { expiresIn: "10m" }
);

export const getGoogleOAuthTenantId = (state, cookieState, secret) => {
  if (typeof state !== "string" || !state || state !== cookieState) return null;

  try {
    const payload = jwt.verify(state, secret);
    if (payload.purpose !== "google_oauth" || typeof payload.tenantId !== "string") {
      return null;
    }
    return payload.tenantId;
  } catch {
    return null;
  }
};
