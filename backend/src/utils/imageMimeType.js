const signatures = [
  { mimeType: "image/jpeg", bytes: Buffer.from([0xff, 0xd8, 0xff]) },
  { mimeType: "image/png", bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
];

export const detectImageMimeType = (buffer) => {
  if (!Buffer.isBuffer(buffer)) return null;

  const signature = signatures.find(({ bytes }) => buffer.subarray(0, bytes.length).equals(bytes));
  if (signature) return signature.mimeType;
  if (
    buffer.length >= 12
    && buffer.toString("ascii", 0, 4) === "RIFF"
    && buffer.toString("ascii", 8, 12) === "WEBP"
  ) return "image/webp";

  return null;
};
