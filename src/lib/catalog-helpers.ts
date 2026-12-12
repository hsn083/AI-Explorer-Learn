export { COURSES, PACKAGES, CATEGORIES, getCourse, getPackage } from "./catalog";

export function formatPrice(amount: number) {
  return `Rs. ${amount.toLocaleString("en-PK")}`;
}
