import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import {
  createGoogleOAuthState,
  getGoogleOAuthTenantId,
} from "../src/utils/googleOAuthState.js";

const secret = "test-secret";

test("Google OAuth state binds the callback to its selected tenant", () => {
  const state = createGoogleOAuthState("tenant-id", secret);

  assert.equal(getGoogleOAuthTenantId(state, state, secret), "tenant-id");
});

test("Google OAuth state rejects missing, mismatched, expired, and wrong-purpose state", () => {
  const state = createGoogleOAuthState("tenant-id", secret);
  const expiredState = jwt.sign(
    { purpose: "google_oauth", tenantId: "tenant-id" },
    secret,
    { expiresIn: -1 }
  );
  const wrongPurposeState = jwt.sign(
    { purpose: "other", tenantId: "tenant-id" },
    secret,
    { expiresIn: "10m" }
  );

  assert.equal(getGoogleOAuthTenantId(state, null, secret), null);
  assert.equal(getGoogleOAuthTenantId(state, "different-state", secret), null);
  assert.equal(getGoogleOAuthTenantId(expiredState, expiredState, secret), null);
  assert.equal(getGoogleOAuthTenantId(wrongPurposeState, wrongPurposeState, secret), null);
});
