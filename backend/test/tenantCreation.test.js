import test from "node:test";
import assert from "node:assert/strict";
import { buildTenantCreationPayload, validateTenantCreationInput } from "../src/utils/tenantCreation.js";

test("validates and normalizes tenant creation fields consistently", () => {
  const input = {
    name: "  Pet Care  ",
    slug: "  pet-care  ",
    subdomain: "north-clinic",
    customDomain: "CLINIC.EXAMPLE.COM",
    branding: { logoUrl: " https://example.com/logo.png " },
  };

  assert.equal(validateTenantCreationInput(input), null);
  assert.deepEqual(buildTenantCreationPayload(input), {
    name: "Pet Care",
    slug: "pet-care",
    subdomain: "north-clinic",
    customDomain: "clinic.example.com",
    branding: {
      logoUrl: "https://example.com/logo.png",
      primaryColor: "#0d9488",
      secondaryColor: "#7c3aed",
      supportEmail: "",
    },
  });
});

test("rejects invalid tenant names, slugs, subdomains, and custom domains", () => {
  assert.equal(validateTenantCreationInput({ name: " ", slug: "pet-care" }), "A name and lowercase slug are required");
  assert.equal(validateTenantCreationInput({ name: "Clinic", slug: "Pet Care" }), "A name and lowercase slug are required");
  assert.equal(validateTenantCreationInput({ name: "Clinic", slug: "pet-care", subdomain: "North" }), "Subdomain may contain only lowercase letters, numbers, and hyphens");
  assert.equal(validateTenantCreationInput({ name: "Clinic", slug: "pet-care", customDomain: "invalid" }), "Custom domain is invalid");
});
