import assert from "node:assert/strict";
import test from "node:test";
import { buildContactMessageScope } from "./contactMessage.service.js";

test("tenant message scope cannot be overridden by request filters", () => {
  const filter = buildContactMessageScope({
    isPlatformAdmin: false,
    tenantId: "tenant-a",
    filters: {
      tenantId: "tenant-b",
      status: "new",
      search: "alex@example.com",
    },
  });

  assert.equal(filter.tenantId, "tenant-a");
  assert.equal(filter.status, "new");
  assert.equal(filter.$or[1].email.test("alex@example.com"), true);
});

test("platform admins can filter platform messages or a selected tenant", () => {
  const platformMessages = buildContactMessageScope({
    isPlatformAdmin: true,
    tenantId: "ignored",
    filters: { tenantId: "platform" },
  });
  const tenantMessages = buildContactMessageScope({
    isPlatformAdmin: true,
    tenantId: "ignored",
    filters: { tenantId: "tenant-a" },
  });

  assert.deepEqual(platformMessages, { tenantId: null });
  assert.deepEqual(tenantMessages, { tenantId: "tenant-a" });
});

test("sender search treats regex characters as literal text", () => {
  const filter = buildContactMessageScope({
    isPlatformAdmin: true,
    filters: { search: "alex+support@example.com" },
  });

  assert.equal(filter.$or[1].email.test("alex+support@example.com"), true);
  assert.equal(filter.$or[1].email.test("alexsupport@example.com"), false);
});

test("provider message scope is limited to owned clinics within the tenant", () => {
  const filter = buildContactMessageScope({
    isPlatformAdmin: false,
    tenantId: "tenant-a",
    clinicIds: ["clinic-1"],
    filters: {
      tenantId: "tenant-b",
      clinicId: "clinic-2",
    },
  });

  assert.deepEqual(filter, {
    tenantId: "tenant-a",
    clinicId: { $in: ["clinic-1"] },
  });
});
