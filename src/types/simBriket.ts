export type AppRole = 'customer' | 'admin';

export type ProductId = 'hybrid' | 'premium';
export type PackagingSize = 1 | 5;
export type CustomerSegment = 'B2C' | 'B2B';
export type OrderStatus = 'Diproses' | 'Dikirim' | 'Selesai';
export type FormulaType = '70:30 Hybrid' | '100:0 Premium';
export type ComplaintStatus = 'Menunggu Respon' | 'Ditindaklanjuti' | 'Selesai';

export interface ProductSpec {
  id: ProductId;
  name: string;
  tagline: string;
  composition: string;
  pricePerKg: number;
  hppPerKg: number;
  calorificValue: string;
  burnDuration: string;
  ashResidue: string;
  targetMarket: string;
  image: string;
  packagingOptions: {
    sizeKg: PackagingSize;
    label: string;
    audience: string;
  }[];
}

export interface PromoCode {
  code: string;
  label: string;
  discountRate: number; // e.g., 0.1 for 10%
  description: string;
}

export interface OrderPricingInput {
  productId: ProductId;
  packagingSizeKg: PackagingSize;
  totalKg: number;
  segment: CustomerSegment;
  isMonthlySubscription: boolean;
  promoCode: string;
}

export interface OrderPricingBreakdown {
  unitPricePerKg: number;
  validTotalKg: number;
  packageCount: number;
  subtotal: number;
  volumeDiscountEligible: boolean;
  volumeDiscountAmount: number;
  subscriptionDiscountAmount: number;
  promoApplied: PromoCode | null;
  promoDiscountAmount: number;
  totalDiscountAmount: number;
  finalTotal: number;
  effectivePricePerKg: number;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  businessName: string;
  segment: CustomerSegment;
  address: string;
  phone: string;
  productId: ProductId;
  productName: string;
  packagingSizeKg: PackagingSize;
  totalKg: number;
  isMonthlySubscription: boolean;
  promoCodeUsed: string | null;
  subtotal: number;
  totalDiscount: number;
  totalAmount: number;
  status: OrderStatus;
  trackingNumber: string;
  estimatedArrival: string;
  notes?: string;
}

export interface RawMaterialItem {
  id: 'kelapa' | 'jagung' | 'tapioka';
  name: string;
  unit: 'kg';
  stockKg: number;
  minStockKg: number;
  supplier: string;
  costPerKg: number;
}

export interface FinishedGoodItem {
  id: string;
  productId: ProductId;
  packagingSizeKg: PackagingSize;
  name: string;
  stockKg: number;
  minStockKg: number;
}

export interface QualityControlMetrics {
  moisturePct: number; // < 8%
  unitWeightGrams: number; // 150 - 170g
  burnTimeMinutes: number; // 90 - 120 menit
  ashPct: number; // < 5%
  passed: boolean;
  notes: string;
}

export interface ProductionBatch {
  id: string;
  date: string;
  formula: FormulaType;
  targetProductId: ProductId;
  targetPackagingKg: PackagingSize;
  outputKg: number;
  rawUsedKelapaKg: number;
  rawUsedJagungKg: number;
  rawUsedTapiokaKg: number;
  qc: QualityControlMetrics;
  operator: string;
}

export interface CustomerComplaint {
  id: string;
  orderId: string;
  customerName: string;
  category: string;
  message: string;
  createdAt: string;
  responseTarget: string; // e.g. '< 24 jam'
  status: ComplaintStatus;
  adminReply?: string;
  repliedAt?: string;
}

export interface HistoricalMonthPoint {
  monthLabel: string;
  volumeKg: number;
  revenue: number;
  hppTotal: number;
  fixedCost: number;
}

export type AccountType = 'B2C' | 'B2B' | 'admin';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  accountType: AccountType;
  businessName: string;
  address: string;
  phone: string;
}

export interface SimBriketState {
  orders: OrderRecord[];
  rawMaterials: RawMaterialItem[];
  finishedGoods: FinishedGoodItem[];
  batches: ProductionBatch[];
  complaints: CustomerComplaint[];
  historicalMonths: HistoricalMonthPoint[];
  activeCustomerName: string;
  users: UserAccount[];
  currentUserId: string | null;
}
