export const SITE_URL = "https://www.aiexploreracademy.online";
export const GOOGLE_SITE_VERIFICATION_CODE =
  process.env.GOOGLE_SITE_VERIFICATION || "IDQrSidZ7hsBGMAObZmWH6iHBBfATXzulD9Fx50r8Lk";

export function getApplicationOrigin() {
  return new URL(process.env.NEXT_PUBLIC_APP_URL || SITE_URL).origin;
}
