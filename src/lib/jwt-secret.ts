const DEVELOPMENT_SECRET = "dev-secret-change-in-production";

export function getJwtSecret() {
  const configuredSecret = process.env.JWT_SECRET;
  if (!configuredSecret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET must be configured before running in production.");
    }
    return DEVELOPMENT_SECRET;
  }
  if (process.env.NODE_ENV === "production" && (
    configuredSecret.length < 32 ||
    configuredSecret === "change-me-to-a-long-random-string" ||
    configuredSecret === DEVELOPMENT_SECRET
  )) {
    throw new Error("JWT_SECRET must be a unique, random value of at least 32 characters in production.");
  }
  return configuredSecret;
}
