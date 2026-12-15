import { PROMO_CODES, PRODUCTS } from '../data/initialState';
import { OrderPricingBreakdown, OrderPricingInput, QualityControlMetrics } from '../types/simBriket';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 1,
  }).format(val);
}

export function calculateOrderPricing(input: OrderPricingInput): OrderPricingBreakdown {
  const product = PRODUCTS.find((p) => p.id === input.productId) ?? PRODUCTS[0];
  const unitPricePerKg = product.pricePerKg;

  // Ensure valid kg aligned cleanly or exact user integer >= packagingSizeKg
  const sanitizedKg = Math.max(input.packagingSizeKg, Math.round(input.totalKg || input.packagingSizeKg));
  const validTotalKg =
    sanitizedKg % input.packagingSizeKg === 0
      ? sanitizedKg
      : Math.ceil(sanitizedKg / input.packagingSizeKg) * input.packagingSizeKg;

  const packageCount = Math.round(validTotalKg / input.packagingSizeKg);
  const subtotal = validTotalKg * unitPricePerKg;

  // Rule 1: Volume discount 5% for orders strictly > 50 kg
  const volumeDiscountEligible = validTotalKg > 50;
  const volumeDiscountAmount = volumeDiscountEligible ? Math.round(subtotal * 0.05) : 0;

  // Rule 2: B2B monthly subscription discount 5%
  const subscriptionDiscountAmount =
    input.segment === 'B2B' && input.isMonthlySubscription ? Math.round(subtotal * 0.05) : 0;

  // Rule 3: Promo / referral code (5% or 10% launch)
  const normalizedCode = input.promoCode.trim().toUpperCase();
  const promoApplied = PROMO_CODES.find((p) => p.code === normalizedCode) ?? null;
  const promoDiscountAmount = promoApplied ? Math.round(subtotal * promoApplied.discountRate) : 0;

  const totalDiscountAmount = Math.min(
    subtotal,
    volumeDiscountAmount + subscriptionDiscountAmount + promoDiscountAmount
  );

  const finalTotal = Math.max(0, subtotal - totalDiscountAmount);
  const effectivePricePerKg = validTotalKg > 0 ? Math.round(finalTotal / validTotalKg) : unitPricePerKg;

  return {
    unitPricePerKg,
    validTotalKg,
    packageCount,
    subtotal,
    volumeDiscountEligible,
    volumeDiscountAmount,
    subscriptionDiscountAmount,
    promoApplied,
    promoDiscountAmount,
    totalDiscountAmount,
    finalTotal,
    effectivePricePerKg,
  };
}

export function evaluateQualityControl(qc: Omit<QualityControlMetrics, 'passed'>): boolean {
  return (
    qc.moisturePct < 8 &&
    qc.unitWeightGrams >= 150 &&
    qc.unitWeightGrams <= 170 &&
    qc.burnTimeMinutes >= 90 &&
    qc.burnTimeMinutes <= 145 &&
    qc.ashPct < 5
  );
}

export const BUSINESS_ECONOMICS = {
  averageSellingPricePerKg: 12000,
  hybridHppPerKg: 5850,
  contributionMarginPerKg: 6150, // 12.000 - 5.850
  monthlyFixedCost: 200000,
  bepUnitsKg: 33, // ceil(200.000 / 6.150) = 33 kg
  bepRevenue: 396000, // 33 * 12.000 = Rp 396.000
};
