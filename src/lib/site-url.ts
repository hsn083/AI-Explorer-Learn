export const SITE_URL = "https://www.aiexploreracademy.online";

export function getApplicationOrigin() {
  return new URL(process.env.NEXT_PUBLIC_APP_URL || SITE_URL).origin;
}
