import dbConnect from "@/lib/db";
import { Settings } from "@/models";
import { SITE_URL } from "@/lib/site-url";

export const DEFAULT_PUBLIC_SETTINGS = {
  websiteName: "AI Explorer",
  websiteDescription: "Learn practical AI skills.",
  websiteUrl: SITE_URL,
  homepageWelcome: "Welcome to AI Explorer",
  homepageHeroTitle: "Learn skills.",
  homepageHeroAccent: "Build your future.",
  homepageHeroDescription: "Learn practical digital skills from industry practitioners, put them to work, and open up new opportunities—one lesson at a time.",
  homepagePrimaryCtaLabel: "Explore courses",
  homepagePrimaryCtaUrl: "/courses",
  homepageSecondaryCtaLabel: "View learning packages",
  homepageSecondaryCtaUrl: "/packages",
  homepagePackageHeading: "Learning packages",
  homepagePackageDescription: "Find a bundle that fits your goals and start learning with a clear path forward.",
  homepageCourseHeading: "Explore popular courses",
  homepageCourseDescription: "Get hands-on with skills you can start using in the real world.",
  homepageInstructorHeading: "Meet your instructors",
  homepageInstructorDescription: "Learn from practitioners sharing knowledge across our course catalog.",
  homepageCtaHeading: "Ready to learn something new?",
  homepageCtaDescription: "Find a course, build a skill, and take your next step with AI Explorer.",
  contactEmail: "support@aiexplorer.website",
  supportEmail: "support@aiexplorer.website",
  contactPhone: "+92 300 0000000",
  whatsappBusinessNumber: "",
  primaryWhatsappNumber: "",
  supportWhatsappNumber: "",
  salesWhatsappNumber: "",
  whatsappCountryCode: "92",
  defaultCurrency: "PKR",
  currencySymbol: "Rs.",
  facebook: "",
  instagram: "",
  youtube: "",
  tiktok: "",
  linkedin: "",
};

export async function getSettings(keys?: string[]) {
  await dbConnect();
  const query = keys?.length ? { key: { $in: keys } } : {};
  const rows = await Settings.find(query).select("key value isPublic").lean();
  const values: Record<string, unknown> = { ...DEFAULT_PUBLIC_SETTINGS };
  for (const row of rows) values[row.key] = row.value;
  return values;
}

