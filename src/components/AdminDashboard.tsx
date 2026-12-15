import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Factory,
  MessageSquareWarning,
  Minus,
  PackageCheck,
  Plus,
  Search,
  Send,
  Truck,
} from 'lucide-react';
import {
  ComplaintStatus,
  FormulaType,
  OrderRecord,
  OrderStatus,
  PackagingSize,
  ProductionBatch,
  ProductId,
  SimBriketState,
} from '../types/simBriket';
import { BUSINESS_ECONOMICS, evaluateQualityControl, formatNumber, formatRupiah } from '../utils/pricing';

export type AdminTab = 'semua' | 'kpi' | 'persediaan' | 'produksi' | 'pesanan';

interface AdminDashboardProps {
  state: SimBriketState;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  onAdjustRawMaterial: (id: 'kelapa' | 'jagung' | 'tapioka', deltaKg: number) => void;
  onAdjustFinishedGood: (id: string, deltaKg: number) => void;
  onRecordBatch: (batch: Omit<ProductionBatch, 'id'>) => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus, trackingNumber?: string, estimatedArrival?: string) => void;
  onAddComplaint: (payload: {
    orderId: string;
    customerName: string;
    category: string;
    message: string;
  }) => void;
  onUpdateComplaint: (complaintId: string, status: ComplaintStatus, adminReply?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  state,
  activeTab,
  onTabChange,
  onAdjustRawMaterial,
  onAdjustFinishedGood,
  onRecordBatch,
  onUpdateOrderStatus,
  onAddComplaint,
  onUpdateComplaint,
}) => {
  const [hoveredChartIdx, setHoveredChartIdx] = useState<number | null>(null);

  // Production Batch Form state
  const cornMaterial = state.rawMaterials.find((m) => m.id === 'jagung');
  const isCornLow = (cornMaterial?.stockKg ?? 0) < (cornMaterial?.minStockKg ?? 60);

  const [batchDate, setBatchDate] = useState<string>('2026-12-15');
  const [batchFormula, setBatchFormula] = useState<FormulaType>(isCornLow ? '100:0 Premium' : '70:30 Hybrid');
  const [batchProduct, setBatchProduct] = useState<ProductId>(isCornLow ? 'premium' : 'hybrid');
  const [batchPackaging, setBatchPackaging] = useState<PackagingSize>(5);
  const [batchOutputKg, setBatchOutputKg] = useState<number>(50);
  const [batchOperator, setBatchOperator] = useState<string>('Mas Wahyu (Produksi Rungkut)');
  const [qcMoisture, setQcMoisture] = useState<number>(6.5);
  const [qcWeight, setQcWeight] = useState<number>(160);
  const [qcBurnTime, setQcBurnTime] = useState<number>(105);
  const [qcAsh, setQcAsh] = useState<number>(4.2);
  const [qcNotes, setQcNotes] = useState<string>('Hasil press padat, kadar air memenuhi standar.');
  const [batchSuccessToast, setBatchSuccessToast] = useState<string | null>(null);

  // Order management state
  const [orderSearch, setOrderSearch] = useState<string>('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [shippingEditId, setShippingEditId] = useState<string | null>(null);
  const [resiInput, setResiInput] = useState<string>('');
  const [etaInput, setEtaInput] = useState<string>('Hari ini, 16:00 WIB (Kurir Eco Surabaya)');

  // Complaint management state
  const [newComplaintOpen, setNewComplaintOpen] = useState<boolean>(false);
  const [newCompOrderId, setNewCompOrderId] = useState<string>(state.orders[0]?.id ?? '');
  const [newCompCustomer, setNewCompCustomer] = useState<string>('Warung Sate Cak Rudi');
  const [newCompCategory, setNewCompCategory] = useState<string>('Jadwal Pengiriman');
  const [newCompMsg, setNewCompMsg] = useState<string>('');
  const [replyingComplaintId, setReplyingComplaintId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  // Dynamic KPIs
  const kpiMetrics = useMemo(() => {
    const historicalRevenue = state.historicalMonths.reduce((sum, m) => sum + m.revenue, 0);
    const historicalVolume = state.historicalMonths.reduce((sum, m) => sum + m.volumeKg, 0);

    const sessionRevenue = state.orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const sessionVolume = state.orders.reduce((sum, o) => sum + o.totalKg, 0);

    const totalRevenue = historicalRevenue + sessionRevenue;
    const totalVolumeKg = historicalVolume + sessionVolume;

    const hybridSessionKg = state.orders
      .filter((o) => o.productId === 'hybrid')
      .reduce((sum, o) => sum + o.totalKg, 0);
    const premiumSessionKg = state.orders
      .filter((o) => o.productId === 'premium')
      .reduce((sum, o) => sum + o.totalKg, 0);

    // Historical months are predominantly Hybrid
    const hybridTotalKg = historicalVolume + hybridSessionKg;
    const premiumTotalKg = premiumSessionKg;
    const hybridSharePct = totalVolumeKg > 0 ? Math.round((hybridTotalKg / totalVolumeKg) * 100) : 0;

    // Repeat order rate across customers
    const ordersByCustomer = new Map<string, number>();
    state.orders.forEach((o) => {
      ordersByCustomer.set(o.businessName, (ordersByCustomer.get(o.businessName) ?? 0) + 1);
    });
    const totalCustomers = ordersByCustomer.size;
    const repeatCustomers = Array.from(ordersByCustomer.values()).filter((count) => count > 1).length;
    const repeatOrderRate = totalCustomers > 0 ? Math.round((repeatCustomers / totalCustomers) * 100) : 0;

    // Current month profit check against BEP
    const sessionHpp = state.orders.reduce(
      (sum, o) => sum + o.totalKg * (o.productId === 'hybrid' ? 5850 : 8400),
      0
    );
    const sessionNetProfit = sessionRevenue - sessionHpp - BUSINESS_ECONOMICS.monthlyFixedCost;

    return {
      totalRevenue,
      totalVolumeKg,
      sessionRevenue,
      sessionVolume,
      hybridTotalKg,
      premiumTotalKg,
      hybridSharePct,
      repeatOrderRate,
      repeatCustomers,
      totalCustomers,
      sessionHpp,
      sessionNetProfit,
    };
  }, [state.historicalMonths, state.orders]);

  const chartSeries = useMemo(() => {
    const currentMonthVolume = state.orders.reduce((sum, o) => sum + o.totalKg, 0);
    const currentMonthRevenue = state.orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const currentMonthHpp = state.orders.reduce(
      (sum, o) => sum + o.totalKg * (o.productId === 'hybrid' ? 5850 : 8400),
      0
    );

    return [
      ...state.historicalMonths,
      {
        monthLabel: 'Berjalan (Live)',
        volumeKg: currentMonthVolume,
        revenue: currentMonthRevenue,
        hppTotal: currentMonthHpp,
        fixedCost: BUSINESS_ECONOMICS.monthlyFixedCost,
      },
    ];
  }, [state.historicalMonths, state.orders]);

  const maxChartKg = Math.max(100, ...chartSeries.map((c) => c.volumeKg + 20));

  const qcPassedPreview = evaluateQualityControl({
    moisturePct: qcMoisture,
    unitWeightGrams: qcWeight,
    burnTimeMinutes: qcBurnTime,
    ashPct: qcAsh,
    notes: qcNotes,
  });

  const estimatedRawNeed = useMemo(() => {
    const kg = Math.max(1, batchOutputKg);
    if (batchFormula === '70:30 Hybrid') {
      return {
        kelapa: Math.round(kg * 0.7),
        jagung: Math.round(kg * 0.3),
        tapioka: Math.max(1, Math.round(kg * 0.05)),
      };
    }
    return {
      kelapa: kg,
      jagung: 0,
      tapioka: Math.max(1, Math.round(kg * 0.05)),
    };
  }, [batchFormula, batchOutputKg]);

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (batchOutputKg <= 0) return;

    onRecordBatch({
      date: batchDate,
      formula: batchFormula,
      targetProductId: batchProduct,
      targetPackagingKg: batchPackaging,
      outputKg: batchOutputKg,
      rawUsedKelapaKg: estimatedRawNeed.kelapa,
      rawUsedJagungKg: estimatedRawNeed.jagung,
      rawUsedTapiokaKg: estimatedRawNeed.tapioka,
      qc: {
        moisturePct: qcMoisture,
        unitWeightGrams: qcWeight,
        burnTimeMinutes: qcBurnTime,
        ashPct: qcAsh,
        passed: qcPassedPreview,
        notes: qcNotes.trim() || 'Pemeriksaan standar produksi.',
      },
      operator: batchOperator.trim() || 'Tim Produksi Rungkut',
    });

    setBatchSuccessToast(
      `Batch ${batchFormula} (${batchOutputKg} kg, kemasan ${batchPackaging} kg) berhasil dicatat. Stok produk jadi & bahan baku otomatis diperbarui.`
    );
  };

  const handleOpenShipForm = (order: OrderRecord) => {
    setShippingEditId(order.id);
    setResiInput(
      order.trackingNumber && order.trackingNumber !== 'Menunggu serah kurir'
        ? order.trackingNumber
        : `ECO-SBY-${Math.floor(775000 + Math.random() * 9000)}`
    );
    setEtaInput('Hari ini, 16:30 WIB (Kurir Eco Surabaya)');
  };

  const handleConfirmShip = (orderId: string) => {
    onUpdateOrderStatus(orderId, 'Dikirim', resiInput.trim() || 'ECO-SBY-REG', etaInput.trim());
    setShippingEditId(null);
  };

  const handleCreateComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompMsg.trim()) return;
    onAddComplaint({
      orderId: newCompOrderId,
      customerName: newCompCustomer.trim() || 'Pelanggan Umum',
      category: newCompCategory,
      message: newCompMsg.trim(),
    });
    setNewCompMsg('');
    setNewComplaintOpen(false);
  };

  const handleSubmitReply = (complaintId: string, nextStatus: ComplaintStatus) => {
    onUpdateComplaint(complaintId, nextStatus, replyText.trim() || undefined);
    setReplyingComplaintId(null);
    setReplyText('');
  };

  const filteredOrders = useMemo(() => {
    return state.orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'Semua' || o.status === orderStatusFilter;
      const q = orderSearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.businessName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [state.orders, orderStatusFilter, orderSearch]);

  const lowStockCount =
    state.rawMaterials.filter((m) => m.stockKg < m.minStockKg).length +
    state.finishedGoods.filter((f) => f.stockKg < f.minStockKg).length;

  const showSection = (tab: Exclude<AdminTab, 'semua'>) => activeTab === 'semua' || activeTab === tab;

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar Navigation (SaaS Dashboard contract) */}
        <aside className="w-full shrink-0 lg:w-60">
          <div className="rounded-xl border border-[#E5E1D8] bg-white p-4 lg:sticky lg:top-20">
            <div className="border-b border-[#ECE8DF] pb-3">
              <p className="text-xs font-semibold text-[#1B4332]">SIM-Briket Operasional</p>
              <h1 className="mt-0.5 font-display text-lg font-bold text-[#132A1E]">Panel Admin Surabaya</h1>
            </div>

            <nav aria-label="Modul Admin" className="mt-3 flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {[
                { id: 'semua' as AdminTab, label: 'Semua Modul', icon: BarChart3 },
                { id: 'kpi' as AdminTab, label: 'KPI & Analisis BEP', icon: BarChart3 },
                { id: 'persediaan' as AdminTab, label: `Persediaan (${lowStockCount} menipis)`, icon: Boxes },
                { id: 'produksi' as AdminTab, label: 'Produksi Batch & QC', icon: Factory },
                { id: 'pesanan' as AdminTab, label: 'Pesanan & Keluhan', icon: PackageCheck },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1B4332] text-[#FAF8F3]'
                        : 'text-[#445249] hover:bg-[#F2EFE6] hover:text-[#132A1E]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 hidden border-t border-[#ECE8DF] pt-4 text-xs text-[#55635A] lg:block">
              <p className="font-semibold text-[#132A1E]">Acuan Ekonomi Bisnis</p>
              <dl className="mt-2 space-y-1.5 font-mono text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <dt>Harga Rata-rata</dt>
                  <dd className="font-semibold text-[#132A1E]">Rp 12.000/kg</dd>
                </div>
                <div className="flex justify-between">
                  <dt>HPP Hybrid</dt>
                  <dd className="font-semibold text-[#132A1E]">Rp 5.850/kg</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Biaya Tetap/bln</dt>
                  <dd className="font-semibold text-[#132A1E]">Rp 200.000</dd>
                </div>
                <div className="flex justify-between text-[#B45309]">
                  <dt>BEP Bulanan</dt>
                  <dd className="font-semibold">33 kg / Rp 396rb</dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>

        {/* Main Operational Viewport */}
        <div className="min-w-0 flex-1 space-y-8">
          {/* Dynamic Formula Notice */}
          {isCornLow && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#F59E0B]/60 bg-[#FEF3C7]/80 px-5 py-4 text-[#78350F] sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
                <div>
                  <p className="text-sm font-semibold">
                    Peringatan Bahan Baku: Bonggol Jagung Menipis ({cornMaterial?.stockKg ?? 0} kg)
                  </p>
                  <p className="text-xs text-[#92400E]">
                    Di bawah batas aman {cornMaterial?.minStockKg ?? 60} kg. Sistem produksi disarankan beralih ke
                    formulasi dinamis 100% kelapa hingga pasokan dari Lamongan/Madura tiba.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBatchFormula('100:0 Premium');
                  setBatchProduct('premium');
                  onTabChange('produksi');
                }}
                className="rounded-lg bg-[#B45309] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#92400E]"
              >
                Gunakan Formula 100% Kelapa
              </button>
            </div>
          )}

          {/* 1. RINGKASAN KPI & ANALITIK BEP */}
          {showSection('kpi') && (
            <section id="admin-kpi" className="scroll-mt-20 space-y-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-medium text-[#55635A]">Ringkasan Performa Usaha</p>
                  <h2 className="font-display text-2xl font-bold text-[#132A1E]">
                    KPI Penjualan, Margin &amp; Proyeksi BEP
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#55635A] tabular-nums">
                  Akumulasi 3 bulan awal + transaksi sesi berjalan
                </span>
              </div>

              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
                  <p className="text-xs font-medium text-[#55635A]">Total Omzet Kumulatif</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#132A1E] tabular-nums">
                    {formatRupiah(kpiMetrics.totalRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-[#15803D] font-mono tabular-nums">
                    Bulan berjalan: {formatRupiah(kpiMetrics.sessionRevenue)}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
                  <p className="text-xs font-medium text-[#55635A]">Volume Penjualan Total</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#132A1E] tabular-nums">
                    {formatNumber(kpiMetrics.totalVolumeKg)} kg
                  </p>
                  <p className="mt-1 text-xs text-[#55635A] font-mono tabular-nums">
                    Bulan berjalan: {formatNumber(kpiMetrics.sessionVolume)} kg (BEP: 33 kg)
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
                  <p className="text-xs font-medium text-[#55635A]">Produk Terlaris</p>
                  <p className="mt-1.5 font-display text-xl font-bold text-[#1B4332]">
                    {kpiMetrics.hybridTotalKg >= kpiMetrics.premiumTotalKg
                      ? 'Eco Briket Hybrid'
                      : 'Eco Briket Premium'}
                  </p>
                  <p className="mt-1 text-xs text-[#55635A] font-mono tabular-nums">
                    Hybrid {kpiMetrics.hybridSharePct}% ({kpiMetrics.hybridTotalKg} kg) · Premium{' '}
                    {100 - kpiMetrics.hybridSharePct}% ({kpiMetrics.premiumTotalKg} kg)
                  </p>
                </div>

                <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
                  <p className="text-xs font-medium text-[#55635A]">Repeat Order Rate</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold text-[#132A1E] tabular-nums">
                    {kpiMetrics.repeatOrderRate}%
                  </p>
                  <p className="mt-1 text-xs text-[#55635A] tabular-nums">
                    {kpiMetrics.repeatCustomers} dari {kpiMetrics.totalCustomers} pelanggan memesan ulang
                  </p>
                </div>
              </div>

              {/* Charts Row: Sales Projection vs BEP & Stock Health */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Sales & BEP Chart */}
                <div className="rounded-xl border border-[#E5E1D8] bg-white p-6 xl:col-span-7">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#132A1E]">
                        Grafik Volume Penjualan Bulanan vs Titik Impas (BEP)
                      </h3>
                      <p className="mt-0.5 text-xs text-[#55635A]">
                        Proyeksi 3 bulan awal (30 kg, 50 kg, 70 kg) + bulan berjalan terhadap BEP 33 kg/bulan
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-[#445249]">
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[#1B4332]" />
                        Volume (kg)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#B45309]" />
                        BEP 33 kg
                      </span>
                    </div>
                  </div>

                  {/* Responsive SVG Bar Chart with BEP Dashed Threshold */}
                  <div className="mt-5">
                    <div className="relative h-56 w-full">
                      <svg viewBox="0 0 520 200" className="h-full w-full overflow-visible" role="img" aria-label="Grafik volume penjualan dan garis BEP 33 kg">
                        {/* Grid lines */}
                        {[0, 33, 60, 90, 120].map((val) => {
                          if (val > maxChartKg) return null;
                          const y = 170 - (val / maxChartKg) * 150;
                          const isBep = val === 33;
                          return (
                            <g key={val}>
                              <line
                                x1={42}
                                y1={y}
                                x2={505}
                                y2={y}
                                stroke={isBep ? '#B45309' : '#ECE8DF'}
                                strokeWidth={isBep ? 1.5 : 1}
                                strokeDasharray={isBep ? '5 4' : undefined}
                              />
                              <text
                                x={36}
                                y={y + 4}
                                textAnchor="end"
                                className={`font-mono text-[10px] ${isBep ? 'fill-[#B45309] font-semibold' : 'fill-[#66746B]'}`}
                              >
                                {val}
                              </text>
                            </g>
                          );
                        })}

                        {/* Bars */}
                        {chartSeries.map((pt, idx) => {
                          const barWidth = 54;
                          const slotWidth = (505 - 55) / chartSeries.length;
                          const x = 60 + idx * slotWidth + (slotWidth - barWidth) / 2;
                          const height = Math.max(4, (pt.volumeKg / maxChartKg) * 150);
                          const y = 170 - height;
                          const aboveBep = pt.volumeKg >= BUSINESS_ECONOMICS.bepUnitsKg;
                          const isHovered = hoveredChartIdx === idx;

                          return (
                            <g
                              key={pt.monthLabel}
                              onMouseEnter={() => setHoveredChartIdx(idx)}
                              onMouseLeave={() => setHoveredChartIdx(null)}
                              className="cursor-pointer"
                            >
                              <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={height}
                                rx={6}
                                fill={
                                  idx === chartSeries.length - 1
                                    ? '#D97706'
                                    : aboveBep
                                    ? '#1B4332'
                                    : '#6B7F73'
                                }
                                opacity={isHovered ? 0.88 : 1}
                              />
                              <text
                                x={x + barWidth / 2}
                                y={y - 6}
                                textAnchor="middle"
                                className="font-mono text-[11px] font-semibold fill-[#132A1E]"
                              >
                                {pt.volumeKg} kg
                              </text>
                              <text
                                x={x + barWidth / 2}
                                y={188}
                                textAnchor="middle"
                                className="text-[11px] font-medium fill-[#445249]"
                              >
                                {pt.monthLabel}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Interactive Tooltip / Financial Breakdown Bar */}
                    <div className="mt-3 rounded-lg border border-[#ECE8DF] bg-[#FAF8F3] px-4 py-3 text-xs">
                      {(() => {
                        const activePt = chartSeries[hoveredChartIdx ?? chartSeries.length - 1];
                        const netProfit = activePt.revenue - activePt.hppTotal - activePt.fixedCost;
                        const bepReached = activePt.volumeKg >= BUSINESS_ECONOMICS.bepUnitsKg;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-semibold text-[#132A1E]">{activePt.monthLabel}:</span>{' '}
                              <span className="font-mono tabular-nums">{activePt.volumeKg} kg</span> · Omzet{' '}
                              <span className="font-mono font-semibold tabular-nums">
                                {formatRupiah(activePt.revenue)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                              <span>HPP: {formatRupiah(activePt.hppTotal)}</span>
                              <span>Tetap: {formatRupiah(activePt.fixedCost)}</span>
                              <span className={netProfit >= 0 ? 'font-bold text-[#15803D]' : 'font-bold text-[#B45309]'}>
                                Laba Bersih: {formatRupiah(netProfit)} ({bepReached ? 'Melampaui BEP' : 'Di bawah BEP'})
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Stock Overview Visual Bars */}
                <div className="rounded-xl border border-[#E5E1D8] bg-white p-6 xl:col-span-5">
                  <h3 className="font-display text-base font-bold text-[#132A1E]">
                    Posisi Stok Bahan Baku &amp; Produk Jadi
                  </h3>
                  <p className="mt-0.5 text-xs text-[#55635A]">
                    Perbandingan volume gudang saat ini terhadap batas aman operasional
                  </p>

                  <div className="mt-5 space-y-3.5">
                    {[
                      ...state.rawMaterials.map((m) => ({
                        label: m.name,
                        stock: m.stockKg,
                        min: m.minStockKg,
                        kind: 'Bahan Baku',
                      })),
                      ...state.finishedGoods.map((f) => ({
                        label: f.name,
                        stock: f.stockKg,
                        min: f.minStockKg,
                        kind: 'Produk Jadi',
                      })),
                    ].map((row) => {
                      const pct = Math.min(100, Math.round((row.stock / (row.min * 2.5)) * 100));
                      const low = row.stock < row.min;
                      return (
                        <div key={row.label}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-medium text-[#132A1E] pr-2">{row.label}</span>
                            <span
                              className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                                low ? 'text-[#B91C1C]' : 'text-[#1B4332]'
                              }`}
                            >
                              {row.stock} kg {low ? `(Menipis < ${row.min})` : `(Aman ≥ ${row.min})`}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#ECE8DF]">
                            <div
                              className={`h-full rounded-full transition-all duration-200 ${
                                low ? 'bg-[#DC2626]' : 'bg-[#1B4332]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. MANAJEMEN PERSEDIAAN (INVENTORY) */}
          {showSection('persediaan') && (
            <section id="admin-inventory" className="scroll-mt-20 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#55635A]">Pengendalian Gudang Surabaya</p>
                <h2 className="font-display text-2xl font-bold text-[#132A1E]">
                  Manajemen Persediaan Bahan Baku &amp; Produk Jadi
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                {/* Raw Materials */}
                <div className="overflow-hidden rounded-xl border border-[#E5E1D8] bg-white">
                  <div className="flex items-center justify-between border-b border-[#ECE8DF] px-5 py-4">
                    <h3 className="font-display text-base font-bold text-[#132A1E]">Stok Bahan Baku</h3>
                    <span className="text-xs text-[#55635A]">Ubah stok untuk simulasi Formulasi Dinamis</span>
                  </div>
                  <div className="divide-y divide-[#ECE8DF]">
                    {state.rawMaterials.map((item) => {
                      const isLow = item.stockKg < item.minStockKg;
                      return (
                        <div key={item.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[#132A1E]">{item.name}</p>
                              {isLow && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                  <AlertTriangle className="h-3 w-3" />
                                  Stok Menipis
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#55635A]">
                              Pemasok: {item.supplier} · Batas aman:{' '}
                              <span className="font-mono tabular-nums">{item.minStockKg} kg</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="mr-2 font-mono text-base font-bold text-[#132A1E] tabular-nums">
                              {item.stockKg} kg
                            </span>
                            <button
                              type="button"
                              onClick={() => onAdjustRawMaterial(item.id, -25)}
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DCD6C8] bg-[#FAF8F3] px-2.5 font-mono text-xs font-semibold text-[#132A1E] cursor-pointer hover:border-[#B91C1C] hover:text-[#B91C1C]"
                            >
                              -25
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustRawMaterial(item.id, -10)}
                              aria-label={`Kurangi 10 kg ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCD6C8] bg-white text-[#132A1E] cursor-pointer hover:border-[#1B4332]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustRawMaterial(item.id, 25)}
                              className="inline-flex h-8 items-center gap-1 rounded-md bg-[#1B4332] px-2.5 font-mono text-xs font-semibold text-white cursor-pointer hover:bg-[#132A1E]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              25
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Finished Goods */}
                <div className="overflow-hidden rounded-xl border border-[#E5E1D8] bg-white">
                  <div className="flex items-center justify-between border-b border-[#ECE8DF] px-5 py-4">
                    <h3 className="font-display text-base font-bold text-[#132A1E]">Stok Produk Jadi Siap Kirim</h3>
                    <span className="text-xs text-[#55635A]">Kemasan 1 kg B2C &amp; 5 kg B2B</span>
                  </div>
                  <div className="divide-y divide-[#ECE8DF]">
                    {state.finishedGoods.map((item) => {
                      const isLow = item.stockKg < item.minStockKg;
                      const packagesCount = Math.floor(item.stockKg / item.packagingSizeKg);
                      return (
                        <div key={item.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-[#132A1E]">{item.name}</p>
                              {isLow && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#FEE2E2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                  <AlertTriangle className="h-3 w-3" />
                                  Stok Menipis
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-[#55635A] font-mono tabular-nums">
                              Setara {packagesCount} kemasan ({item.packagingSizeKg} kg) · Batas aman {item.minStockKg} kg
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="mr-2 font-mono text-base font-bold text-[#132A1E] tabular-nums">
                              {item.stockKg} kg
                            </span>
                            <button
                              type="button"
                              onClick={() => onAdjustFinishedGood(item.id, -10)}
                              className="inline-flex h-8 items-center rounded-md border border-[#DCD6C8] bg-[#FAF8F3] px-2.5 font-mono text-xs font-semibold text-[#132A1E] cursor-pointer hover:border-[#1B4332]"
                            >
                              -10
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustFinishedGood(item.id, 10)}
                              className="inline-flex h-8 items-center rounded-md bg-[#1B4332] px-2.5 font-mono text-xs font-semibold text-white cursor-pointer hover:bg-[#132A1E]"
                            >
                              +10
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. MANAJEMEN PRODUKSI (BATCH) & QC */}
          {showSection('produksi') && (
            <section id="admin-produksi" className="scroll-mt-20 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#55635A]">Pencatatan Lantai Produksi &amp; Uji Mutu</p>
                <h2 className="font-display text-2xl font-bold text-[#132A1E]">
                  Manajemen Batch Produksi &amp; Kontrol Kualitas
                </h2>
              </div>

              {batchSuccessToast && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-4 rounded-xl border border-[#15803D]/40 bg-[#DCFCE7] px-5 py-3 text-xs font-medium text-[#14532D]"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
                    <span>{batchSuccessToast}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatchSuccessToast(null)}
                    className="font-semibold underline cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* Form Catat Batch */}
                <form
                  onSubmit={handleBatchSubmit}
                  className="rounded-xl border border-[#E5E1D8] bg-white p-6 xl:col-span-5"
                >
                  <h3 className="font-display text-base font-bold text-[#132A1E]">Catat Batch Produksi Baru</h3>
                  <p className="mt-1 text-xs text-[#55635A]">
                    Menyimpan batch otomatis mengurangi bahan baku dan menambah stok produk jadi.
                  </p>

                  <div className="mt-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="batch-date" className="block text-xs font-semibold text-[#34423A]">
                          Tanggal Produksi
                        </label>
                        <input
                          id="batch-date"
                          type="date"
                          value={batchDate}
                          onChange={(e) => setBatchDate(e.target.value)}
                          className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] px-3 font-mono text-xs text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="batch-output" className="block text-xs font-semibold text-[#34423A]">
                          Output Jadi (kg)
                        </label>
                        <input
                          id="batch-output"
                          type="number"
                          min={5}
                          step={5}
                          value={batchOutputKg}
                          onChange={(e) => setBatchOutputKg(Math.max(5, Number(e.target.value) || 0))}
                          className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] px-3 font-mono text-xs font-semibold text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#34423A]">Formula Aktif</label>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        {(['70:30 Hybrid', '100:0 Premium'] as FormulaType[]).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => {
                              setBatchFormula(f);
                              setBatchProduct(f === '70:30 Hybrid' ? 'hybrid' : 'premium');
                            }}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                              batchFormula === f
                                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                                : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#34423A]'
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#34423A]">Produk Target</label>
                        <select
                          value={batchProduct}
                          onChange={(e) => setBatchProduct(e.target.value as ProductId)}
                          className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-2.5 text-xs font-semibold text-[#132A1E]"
                        >
                          <option value="hybrid">Eco Briket Hybrid</option>
                          <option value="premium">Eco Briket Premium</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#34423A]">Kemasan Output</label>
                        <select
                          value={batchPackaging}
                          onChange={(e) => setBatchPackaging(Number(e.target.value) as PackagingSize)}
                          className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-2.5 text-xs font-semibold text-[#132A1E]"
                        >
                          <option value={1}>1 kg (B2C)</option>
                          <option value={5}>5 kg (B2B)</option>
                        </select>
                      </div>
                    </div>

                    <div className="rounded-lg bg-[#FAF8F3] p-3 text-xs text-[#445249]">
                      <p className="font-semibold text-[#132A1E]">Kebutuhan Bahan Baku Otomatis:</p>
                      <p className="mt-1 font-mono tabular-nums">
                        Kelapa: {estimatedRawNeed.kelapa} kg · Jagung: {estimatedRawNeed.jagung} kg · Tapioka:{' '}
                        {estimatedRawNeed.tapioka} kg
                      </p>
                    </div>

                    {/* QC Fields */}
                    <div className="border-t border-[#ECE8DF] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#132A1E]">Uji Kualitas (Quality Control)</span>
                        <span
                          className={`text-xs font-semibold ${
                            qcPassedPreview ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {qcPassedPreview ? 'Lolos Standar Mutu' : 'Di Luar Standar QC'}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[#55635A]">Kadar Air (&lt; 8%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qcMoisture}
                            onChange={(e) => setQcMoisture(Number(e.target.value))}
                            className="mt-1 h-8 w-full rounded border border-[#DCD6C8] px-2 font-mono text-xs text-[#132A1E]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#55635A]">Berat Briket (150–170 g)</label>
                          <input
                            type="number"
                            value={qcWeight}
                            onChange={(e) => setQcWeight(Number(e.target.value))}
                            className="mt-1 h-8 w-full rounded border border-[#DCD6C8] px-2 font-mono text-xs text-[#132A1E]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#55635A]">Waktu Bakar (90–120 mnt)</label>
                          <input
                            type="number"
                            value={qcBurnTime}
                            onChange={(e) => setQcBurnTime(Number(e.target.value))}
                            className="mt-1 h-8 w-full rounded border border-[#DCD6C8] px-2 font-mono text-xs text-[#132A1E]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#55635A]">Residu Abu (&lt; 5%)</label>
                          <input
                            type="number"
                            step="0.1"
                            value={qcAsh}
                            onChange={(e) => setQcAsh(Number(e.target.value))}
                            className="mt-1 h-8 w-full rounded border border-[#DCD6C8] px-2 font-mono text-xs text-[#132A1E]"
                          />
                        </div>
                      </div>

                      <div className="mt-3">
                        <label className="block text-[11px] text-[#55635A]">Operator &amp; Catatan QC</label>
                        <input
                          type="text"
                          value={qcNotes}
                          onChange={(e) => setQcNotes(e.target.value)}
                          className="mt-1 h-8 w-full rounded border border-[#DCD6C8] px-2.5 text-xs text-[#132A1E]"
                        />
                        <input
                          type="text"
                          value={batchOperator}
                          onChange={(e) => setBatchOperator(e.target.value)}
                          className="mt-2 h-8 w-full rounded border border-[#DCD6C8] px-2.5 text-xs text-[#132A1E]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3] cursor-pointer hover:bg-[#132A1E]"
                    >
                      <ClipboardCheck className="h-4 w-4" />
                      Simpan Batch &amp; Perbarui Stok Gudang
                    </button>
                  </div>
                </form>

                {/* Batch History Table */}
                <div className="overflow-hidden rounded-xl border border-[#E5E1D8] bg-white xl:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#ECE8DF] px-5 py-4">
                    <h3 className="font-display text-base font-bold text-[#132A1E]">Riwayat Batch Produksi</h3>
                    <span className="font-mono text-xs text-[#55635A] tabular-nums">
                      {state.batches.length} batch tercatat
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#ECE8DF] bg-[#FAF8F3] text-[#55635A]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Batch &amp; Tanggal</th>
                          <th className="px-4 py-3 font-semibold">Formula &amp; Kemasan</th>
                          <th className="px-4 py-3 font-semibold text-right">Output</th>
                          <th className="px-4 py-3 font-semibold">Hasil Uji Kualitas (QC)</th>
                          <th className="px-4 py-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE8DF]">
                        {state.batches.map((b) => (
                          <tr key={b.id} className="hover:bg-[#FAF8F3]/70">
                            <td className="px-4 py-3.5 align-top">
                              <p className="font-mono font-semibold text-[#132A1E]">{b.id}</p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#55635A]">{b.date}</p>
                              <p className="mt-0.5 text-[11px] text-[#55635A]">{b.operator}</p>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <p className="font-semibold text-[#132A1E]">{b.formula}</p>
                              <p className="mt-0.5 text-[11px] text-[#55635A]">
                                {b.targetProductId === 'hybrid' ? 'Hybrid' : 'Premium'} · Kemasan {b.targetPackagingKg} kg
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#66746B] tabular-nums">
                                Kelapa {b.rawUsedKelapaKg}kg · Jagung {b.rawUsedJagungKg}kg
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right align-top font-mono font-bold text-[#132A1E] tabular-nums">
                              {b.outputKg} kg
                            </td>
                            <td className="px-4 py-3.5 align-top font-mono text-[11px] text-[#34423A] tabular-nums">
                              <div>Air: {b.qc.moisturePct}% · Abu: {b.qc.ashPct}%</div>
                              <div>Berat: {b.qc.unitWeightGrams}g · Bakar: {b.qc.burnTimeMinutes} mnt</div>
                              <p className="mt-1 font-sans text-[11px] text-[#55635A]">{b.qc.notes}</p>
                            </td>
                            <td className="px-4 py-3.5 align-top">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                                  b.qc.passed ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {b.qc.passed ? 'Lolos QC' : 'Perlu Cek'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4. KELOLA PESANAN & KELUHAN PELANGGAN */}
          {showSection('pesanan') && (
            <section id="admin-pesanan" className="scroll-mt-20 space-y-6">
              <div>
                <p className="text-xs font-medium text-[#55635A]">Fulfillment &amp; Layanan Pelanggan</p>
                <h2 className="font-display text-2xl font-bold text-[#132A1E]">
                  Kelola Pesanan Pelanggan &amp; Penanganan Keluhan
                </h2>
              </div>

              {/* Orders Management Table */}
              <div className="overflow-hidden rounded-xl border border-[#E5E1D8] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#ECE8DF] px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['Semua', 'Diproses', 'Dikirim', 'Selesai'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          orderStatusFilter === status
                            ? 'bg-[#1B4332] text-white'
                            : 'bg-[#FAF8F3] text-[#445249] hover:text-[#132A1E]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#66746B]" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Cari ID atau nama pelanggan..."
                      className="h-9 w-full rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] pl-9 pr-3 text-xs text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="divide-y divide-[#ECE8DF]">
                  {filteredOrders.length === 0 ? (
                    <div className="px-6 py-10 text-center text-sm text-[#55635A]">
                      Tidak ada pesanan yang sesuai dengan filter pencarian.
                    </div>
                  ) : (
                    filteredOrders.map((order) => (
                      <div key={order.id} className="px-5 py-4">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#55635A]">
                              <span className="font-mono font-bold text-[#132A1E]">{order.id}</span>
                              <span aria-hidden="true">·</span>
                              <span>{order.segment}</span>
                              <span aria-hidden="true">·</span>
                              <span>{order.createdAt}</span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`font-semibold ${
                                  order.status === 'Selesai'
                                    ? 'text-[#15803D]'
                                    : order.status === 'Dikirim'
                                    ? 'text-[#B45309]'
                                    : 'text-[#1B4332]'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>

                            <p className="mt-1 text-sm font-semibold text-[#132A1E]">
                              {order.businessName} ({order.customerName}) — {order.productName} {order.totalKg} kg (
                              {order.packagingSizeKg} kg)
                            </p>
                            <p className="mt-0.5 text-xs text-[#55635A]">
                              {order.address} · Resi: <span className="font-mono">{order.trackingNumber}</span> (
                              {order.estimatedArrival})
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <span className="mr-2 font-mono text-sm font-bold text-[#132A1E] tabular-nums">
                              {formatRupiah(order.totalAmount)}
                            </span>

                            {order.status === 'Diproses' && (
                              <button
                                type="button"
                                onClick={() => handleOpenShipForm(order)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-3 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#92400E]"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                Kirim &amp; Input Resi
                              </button>
                            )}

                            {order.status === 'Dikirim' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenShipForm(order)}
                                  className="rounded-lg border border-[#DCD6C8] bg-white px-3 py-2 text-xs font-semibold text-[#34423A] cursor-pointer hover:border-[#1B4332]"
                                >
                                  Ubah Resi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateOrderStatus(order.id, 'Selesai')}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#166534]"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Tandai Selesai
                                </button>
                              </>
                            )}

                            {order.status === 'Selesai' && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                                <CheckCircle2 className="h-4 w-4" />
                                Pesanan Selesai
                              </span>
                            )}
                          </div>
                        </div>

                        {shippingEditId === order.id && (
                          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#E5D5B5] bg-[#FEF9EC] p-3 sm:flex-row sm:items-end">
                            <div className="flex-1">
                              <label className="block text-[11px] font-semibold text-[#78350F]">Nomor Resi</label>
                              <input
                                type="text"
                                value={resiInput}
                                onChange={(e) => setResiInput(e.target.value)}
                                className="mt-1 h-8 w-full rounded border border-[#DCD6C8] bg-white px-2.5 font-mono text-xs text-[#132A1E]"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="block text-[11px] font-semibold text-[#78350F]">Estimasi Tiba</label>
                              <input
                                type="text"
                                value={etaInput}
                                onChange={(e) => setEtaInput(e.target.value)}
                                className="mt-1 h-8 w-full rounded border border-[#DCD6C8] bg-white px-2.5 text-xs text-[#132A1E]"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleConfirmShip(order.id)}
                                className="h-8 rounded bg-[#1B4332] px-3 text-xs font-semibold text-white cursor-pointer hover:bg-[#132A1E]"
                              >
                                Simpan &amp; Kirim
                              </button>
                              <button
                                type="button"
                                onClick={() => setShippingEditId(null)}
                                className="h-8 rounded border border-[#DCD6C8] bg-white px-3 text-xs font-medium text-[#445249] cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Customer Complaints Management */}
              <div className="overflow-hidden rounded-xl border border-[#E5E1D8] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE8DF] px-5 py-4">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#132A1E]">
                      Keluhan &amp; Tindak Lanjut Pelanggan (Target Respon &lt; 24 Jam)
                    </h3>
                    <p className="text-xs text-[#55635A]">
                      Catat laporan kendala pelanggan atau selesaikan tiket yang masuk dari Portal Pelanggan.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewComplaintOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B4332] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1B4332] cursor-pointer hover:bg-[#1B4332] hover:text-white"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5" />
                    {newComplaintOpen ? 'Tutup Form' : 'Catat Keluhan Baru'}
                  </button>
                </div>

                {newComplaintOpen && (
                  <form
                    onSubmit={handleCreateComplaint}
                    className="border-b border-[#ECE8DF] bg-[#FAF8F3] p-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-[#34423A]">ID Pesanan</label>
                      <select
                        value={newCompOrderId}
                        onChange={(e) => setNewCompOrderId(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-2.5 font-mono text-xs text-[#132A1E]"
                      >
                        {state.orders.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.id}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#34423A]">Nama Pelanggan</label>
                      <input
                        type="text"
                        value={newCompCustomer}
                        onChange={(e) => setNewCompCustomer(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-2.5 text-xs text-[#132A1E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#34423A]">Kategori</label>
                      <select
                        value={newCompCategory}
                        onChange={(e) => setNewCompCategory(e.target.value)}
                        className="mt-1 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-2.5 text-xs text-[#132A1E]"
                      >
                        <option value="Jadwal Pengiriman">Jadwal Pengiriman</option>
                        <option value="Kemasan Penyok">Kemasan Penyok</option>
                        <option value="Kualitas Pembakaran">Kualitas Pembakaran</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        className="h-9 w-full rounded-lg bg-[#1B4332] px-3 text-xs font-semibold text-white cursor-pointer hover:bg-[#132A1E]"
                      >
                        Simpan Keluhan
                      </button>
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        required
                        value={newCompMsg}
                        onChange={(e) => setNewCompMsg(e.target.value)}
                        placeholder="Tuliskan detail keluhan pelanggan (mis. via WhatsApp / telepon)..."
                        className="h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-xs text-[#132A1E]"
                      />
                    </div>
                  </form>
                )}

                <div className="divide-y divide-[#ECE8DF]">
                  {state.complaints.map((c) => (
                    <div key={c.id} className="px-5 py-4">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#55635A]">
                            <span className="font-mono font-bold text-[#132A1E]">{c.id}</span>
                            <span aria-hidden="true">·</span>
                            <span>Order {c.orderId}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-medium text-[#1B4332]">
                              <Clock className="h-3 w-3" />
                              SLA {c.responseTarget}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                c.status === 'Selesai'
                                  ? 'text-[#15803D]'
                                  : c.status === 'Ditindaklanjuti'
                                  ? 'text-[#B45309]'
                                  : 'text-[#B91C1C]'
                              }`}
                            >
                              {c.status}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#132A1E]">
                            {c.customerName} — {c.category}
                          </p>
                          <p className="text-xs text-[#445249]">{c.message}</p>
                          {c.adminReply && (
                            <p className="mt-2 rounded-lg bg-[#F2EFE6] px-3 py-2 text-xs text-[#132A1E]">
                              <strong>Tindak lanjut ({c.repliedAt}):</strong> {c.adminReply}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {c.status !== 'Selesai' && (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingComplaintId(c.id);
                                setReplyText(
                                  c.adminReply ??
                                    'Tim kurir Surabaya sudah dijadwalkan ulang untuk pengiriman prioritas pagi.'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#132A1E]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Tindak Lanjuti
                            </button>
                          )}
                        </div>
                      </div>

                      {replyingComplaintId === c.id && (
                        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#D4CEC0] bg-[#FAF8F3] p-3 sm:flex-row">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Catat respon & solusi yang diberikan kepada pelanggan..."
                            className="h-9 flex-1 rounded border border-[#DCD6C8] bg-white px-3 text-xs text-[#132A1E]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSubmitReply(c.id, 'Ditindaklanjuti')}
                              className="h-9 rounded bg-[#B45309] px-3 text-xs font-semibold text-white cursor-pointer"
                            >
                              Tandai Proses
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSubmitReply(c.id, 'Selesai')}
                              className="h-9 rounded bg-[#15803D] px-3 text-xs font-semibold text-white cursor-pointer"
                            >
                              Selesaikan
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
