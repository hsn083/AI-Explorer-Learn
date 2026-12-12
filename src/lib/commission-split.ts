import { Settings } from "@/models";
import {
  DEFAULT_AFFILIATE_COMMISSION_SPLIT,
  type AffiliateCommissionSplit,
} from "@/lib/commission-share";

export const AFFILIATE_COMMISSION_SPLIT_SETTING_KEY = "affiliateCommissionSplit";

export { DEFAULT_AFFILIATE_COMMISSION_SPLIT };
export type { AffiliateCommissionSplit };

export async function getAffiliateCommissionSplit(): Promise<AffiliateCommissionSplit> {
  const setting = await Settings.findOne({ key: AFFILIATE_COMMISSION_SPLIT_SETTING_KEY })
    .select("value")
    .lean();
  if (!setting) return DEFAULT_AFFILIATE_COMMISSION_SPLIT;

  const value = setting.value as Partial<AffiliateCommissionSplit> | null;
  const affiliatePercent = value?.affiliatePercent;
  const platformPercent = value?.platformPercent;
  const affiliateBasisPoints = typeof affiliatePercent === "number" ? Math.round(affiliatePercent * 100) : NaN;
  const platformBasisPoints = typeof platformPercent === "number" ? Math.round(platformPercent * 100) : NaN;

  if (
    !Number.isFinite(affiliateBasisPoints) ||
    !Number.isFinite(platformBasisPoints) ||
    affiliateBasisPoints < 0 ||
    platformBasisPoints < 0 ||
    affiliateBasisPoints + platformBasisPoints !== 10000
  ) {
    throw new Error("Affiliate commission split settings must be valid percentages totaling 100.");
  }

  return {
    affiliatePercent: affiliateBasisPoints / 100,
    platformPercent: platformBasisPoints / 100,
  };
}
