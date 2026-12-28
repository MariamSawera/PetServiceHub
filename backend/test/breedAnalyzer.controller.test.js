import test from "node:test";
import assert from "node:assert/strict";
import { analyzeBreed } from "../src/controllers/breedAnalyzer.controller.js";

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test("valid image request reports that AI analysis is not configured", async () => {
  const response = createResponse();
  await analyzeBreed({
    file: { mimetype: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0x00]) },
    body: { species: "Dog", lifeStage: "Puppy / kitten" },
    user: { _id: "user-id" },
    tenantId: "tenant-id",
  }, response);

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.code, "BREED_ANALYZER_NOT_CONFIGURED");
});

test("image upload with mismatched content type is rejected", async () => {
  const response = createResponse();
  await analyzeBreed({
    file: { mimetype: "image/jpeg", buffer: Buffer.from("not an image") },
    body: {},
  }, response);

  assert.equal(response.statusCode, 415);
  assert.equal(response.body.message, "Use a valid JPEG, PNG, or WEBP image");
});
