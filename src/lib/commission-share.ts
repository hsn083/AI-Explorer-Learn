export interface AffiliateCommissionSplit {
  affiliatePercent: number;
  platformPercent: number;
}

export interface CommissionShares {
  affiliateShareAmount: number;
  platformShareAmount: number;
}

export const DEFAULT_AFFILIATE_COMMISSION_SPLIT: AffiliateCommissionSplit = {
  affiliatePercent: 60,
  platformPercent: 40,
};

export function splitCommissionAmount(
  generatedCommissionAmount: number,
  split: AffiliateCommissionSplit = DEFAULT_AFFILIATE_COMMISSION_SPLIT
): CommissionShares {
  const totalMinorUnits = Math.round(generatedCommissionAmount * 100);
  const affiliateBasisPoints = Math.round(split.affiliatePercent * 100);
  const platformBasisPoints = Math.round(split.platformPercent * 100);
  if (
    !Number.isFinite(generatedCommissionAmount) ||
    generatedCommissionAmount < 0 ||
    !Number.isSafeInteger(totalMinorUnits) ||
    totalMinorUnits > Number.MAX_SAFE_INTEGER / 10000 ||
    affiliateBasisPoints < 0 ||
    platformBasisPoints < 0 ||
    affiliateBasisPoints + platformBasisPoints !== 10000
  ) {
    throw new Error("Cannot split an invalid affiliate commission amount or percentage.");
  }

  const affiliateMinorUnits = Math.round((totalMinorUnits * affiliateBasisPoints) / 10000);
  const platformMinorUnits = totalMinorUnits - affiliateMinorUnits;
  return {
    affiliateShareAmount: affiliateMinorUnits / 100,
    platformShareAmount: platformMinorUnits / 100,
  };
}

export function getAffiliateShareAmount(commission: {
  commissionAmount: number;
  affiliateShareAmount?: number | null;
}): number {
  return commission.affiliateShareAmount ?? commission.commissionAmount;
}
