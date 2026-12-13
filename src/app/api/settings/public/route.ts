import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const values = await getSettings();
    const publicKeys = new Set([
      "websiteName","websiteDescription","websiteUrl","contactEmail","supportEmail","contactPhone",
      "whatsappBusinessNumber","primaryWhatsappNumber","supportWhatsappNumber","salesWhatsappNumber",
      "whatsappCountryCode","defaultCurrency","currencySymbol","facebook","instagram","youtube","tiktok","linkedin",
      "homepageWelcome","homepageHeroTitle","homepageHeroAccent","homepageHeroDescription",
      "homepagePrimaryCtaLabel","homepagePrimaryCtaUrl","homepageSecondaryCtaLabel","homepageSecondaryCtaUrl",
      "homepagePackageHeading","homepagePackageDescription","homepageCourseHeading","homepageCourseDescription",
      "homepageInstructorHeading","homepageInstructorDescription","homepageCtaHeading","homepageCtaDescription",
    ]);
    const publicValues = Object.fromEntries(Object.entries(values).filter(([key]) => publicKeys.has(key)));
    return NextResponse.json({ success: true, settings: publicValues });
  } catch (error) {
    console.error("Public settings error:", error);
    return NextResponse.json({ error: "Could not load website settings." }, { status: 500 });
  }
}

