import path from "path";

const LEGACY_PROOF_FILE_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/i;

function getProofDirectory() {
  const configuredDirectory = process.env.PAYMENT_PROOF_DIR;
  return configuredDirectory
    ? path.resolve(configuredDirectory)
    : path.join(process.cwd(), "storage", "payment-proofs");
}

export function getPaymentProofPath(fileName: string) {
  if (!LEGACY_PROOF_FILE_PATTERN.test(fileName) || path.basename(fileName) !== fileName) {
    throw new Error("Invalid payment proof reference.");
  }
  return path.join(getProofDirectory(), fileName);
}
