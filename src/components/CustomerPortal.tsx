import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Leaf,
  MessageSquareWarning,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { HERO_IMAGE, PRODUCTS, PROMO_CODES, STORY_IMAGE } from '../data/initialState';
import {
  CustomerSegment,
  OrderPricingInput,
  OrderRecord,
  PackagingSize,
  ProductId,
  SimBriketState,
  UserAccount,
} from '../types/simBriket';
import { calculateOrderPricing, formatNumber, formatRupiah } from '../utils/pricing';
import { ImageWithFallback } from './ImageWithFallback';

interface CustomerPortalProps {
  state: SimBriketState;
  currentUser: UserAccount | null;
  onPlaceOrder: (order: Omit<OrderRecord, 'id' | 'createdAt' | 'status' | 'trackingNumber' | 'estimatedArrival'>) => OrderRecord;
  onQuickReorder: (sourceOrder: OrderRecord) => OrderRecord;
  onSubmitComplaint: (payload: {
    orderId: string;
    customerName: string;
    category: string;
    message: string;
  }) => void;
  onSelectCustomerFilter: (name: string) => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({
  state,
  currentUser,
  onPlaceOrder,
  onQuickReorder,
  onSubmitComplaint,
  onSelectCustomerFilter,
}) => {
  const defaultIsB2C = currentUser?.accountType === 'B2C';
  const [segment, setSegment] = useState<CustomerSegment>(defaultIsB2C ? 'B2C' : 'B2B');
  const [productId, setProductId] = useState<ProductId>('hybrid');
  const [packagingSizeKg, setPackagingSizeKg] = useState<PackagingSize>(defaultIsB2C ? 1 : 5);
  const [totalKg, setTotalKg] = useState<number>(defaultIsB2C ? 5 : 55);
  const [isMonthlySubscription, setIsMonthlySubscription] = useState<boolean>(!defaultIsB2C);
  const [promoCode, setPromoCode] = useState<string>('LAUNCH10');

  const [customerName, setCustomerName] = useState<string>(currentUser?.name || 'Cak Rudi Hartono');
  const [businessName, setBusinessName] = useState<string>(
    currentUser?.accountType === 'B2B' ? currentUser.businessName : 'Warung Sate Cak Rudi'
  );
  const [address, setAddress] = useState<string>(
    currentUser?.address || 'Jl. Dharmawangsa No. 48, Gubeng, Surabaya'
  );
  const [phone, setPhone] = useState<string>(currentUser?.phone || '0812-3401-8890');
  const [notes, setNotes] = useState<string>('');

  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(state.orders[0]?.id ?? '');
  const [trackingQuery, setTrackingQuery] = useState<string>(state.orders[0]?.id ?? '');
  const [trackingFeedback, setTrackingFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [trackerPulse, setTrackerPulse] = useState<boolean>(false);
  const [complaintOrder, setComplaintOrder] = useState<OrderRecord | null>(null);
  const [complaintCategory, setComplaintCategory] = useState<string>('Jadwal Pengiriman');
  const [complaintMessage, setComplaintMessage] = useState<string>('');
  const [complaintToast, setComplaintToast] = useState<string | null>(null);

  const cornMaterial = state.rawMaterials.find((m) => m.id === 'jagung');
  const isCornLow = (cornMaterial?.stockKg ?? 0) < (cornMaterial?.minStockKg ?? 60);

  const pricingInput: OrderPricingInput = {
    productId,
    packagingSizeKg,
    totalKg,
    segment,
    isMonthlySubscription,
    promoCode,
  };

  const pricing = useMemo(() => calculateOrderPricing(pricingInput), [pricingInput]);
  const selectedProduct = PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0];

  const handleSelectProductCard = (id: ProductId, defaultPack: PackagingSize) => {
    setProductId(id);
    setPackagingSizeKg(defaultPack);
    if (defaultPack === 1 && totalKg > 15) {
      setTotalKg(5);
      setSegment('B2C');
      setIsMonthlySubscription(false);
    } else if (defaultPack === 5) {
      setSegment('B2B');
      if (totalKg < 10) setTotalKg(25);
    }
    const el = document.getElementById('kalkulator-form');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !address.trim()) return;

    const created = onPlaceOrder({
      customerName: customerName.trim(),
      businessName: segment === 'B2B' ? businessName.trim() || customerName.trim() : 'Rumah Tangga (B2C)',
      segment,
      address: address.trim(),
      phone: phone.trim() || '0812-0000-0000',
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      packagingSizeKg,
      totalKg: pricing.validTotalKg,
      isMonthlySubscription: segment === 'B2B' && isMonthlySubscription,
      promoCodeUsed: pricing.promoApplied?.code ?? null,
      subtotal: pricing.subtotal,
      totalDiscount: pricing.totalDiscountAmount,
      totalAmount: pricing.finalTotal,
      notes: notes.trim() || undefined,
    });

    setSelectedOrderId(created.id);
    setTrackingQuery(created.id);
    setTrackingFeedback({
      type: 'ok',
      text: `Menampilkan pelacakan pesanan baru ${created.id} (Status: ${created.status}).`,
    });
    setOrderNotice(
      `Pesanan ${created.id} (${created.totalKg} kg ${created.productName}) berhasil dibuat dengan total ${formatRupiah(
        created.totalAmount
      )}.`
    );
    setNotes('');
    const trackEl = document.getElementById('pelacakan');
    trackEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleInstantReorder = (order: OrderRecord) => {
    const reordered = onQuickReorder(order);
    setSelectedOrderId(reordered.id);
    setTrackingQuery(reordered.id);
    setTrackingFeedback({
      type: 'ok',
      text: `Menampilkan pelacakan pesanan ulang ${reordered.id} (Status: ${reordered.status}).`,
    });
    setOrderNotice(
      `Re-order 1-klik berhasil! Pesanan baru ${reordered.id} (${reordered.totalKg} kg ${reordered.productName}) langsung masuk antrean Diproses.`
    );
    const trackEl = document.getElementById('pelacakan');
    trackEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintOrder || !complaintMessage.trim()) return;
    onSubmitComplaint({
      orderId: complaintOrder.id,
      customerName: complaintOrder.businessName || complaintOrder.customerName,
      category: complaintCategory,
      message: complaintMessage.trim(),
    });
    setComplaintToast(
      `Keluhan untuk pesanan ${complaintOrder.id} tercatat. Tim Eco Briket Surabaya merespon < 24 jam.`
    );
    setComplaintOrder(null);
    setComplaintMessage('');
  };

  const uniqueCustomers = useMemo(() => {
    const names = Array.from(new Set(state.orders.map((o) => o.businessName)));
    return ['Semua Pelanggan', ...names];
  }, [state.orders]);

  const filteredOrders = useMemo(() => {
    if (state.activeCustomerName === 'Semua Pelanggan') return state.orders;
    return state.orders.filter((o) => o.businessName === state.activeCustomerName);
  }, [state.orders, state.activeCustomerName]);

  const activeTrackedOrder =
    state.orders.find((o) => o.id === selectedOrderId) ?? filteredOrders[0] ?? state.orders[0];

  const customerSummary = useMemo(() => {
    const totalSpent = filteredOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const totalKgBought = filteredOrders.reduce((acc, o) => acc + o.totalKg, 0);
    const totalSaved = filteredOrders.reduce((acc, o) => acc + o.totalDiscount, 0);
    return { totalSpent, totalKgBought, totalSaved };
  }, [filteredOrders]);

  const statusStepIndex = (status: OrderRecord['status']) => {
    if (status === 'Diproses') return 0;
    if (status === 'Dikirim') return 1;
    return 2;
  };

  const focusOrderInTracker = (order: OrderRecord, customMsg?: string) => {
    setSelectedOrderId(order.id);
    setTrackingQuery(order.id);
    setTrackingFeedback({
      type: 'ok',
      text: customMsg ?? `Menampilkan pelacakan untuk ${order.id} (${order.status} · Resi: ${order.trackingNumber}).`,
    });
    setTrackerPulse(true);
    setTimeout(() => setTrackerPulse(false), 900);
    const panel = document.getElementById('panel-pelacakan');
    panel?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleTrackingSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = trackingQuery.trim().toLowerCase();
    if (!q) {
      setTrackingFeedback({ type: 'error', text: 'Masukkan ID Pesanan (mis. ORD-SBY-2604) atau Nomor Resi.' });
      return;
    }

    const found = state.orders.find(
      (o) =>
        o.id.toLowerCase() === q ||
        o.trackingNumber.toLowerCase() === q ||
        o.id.toLowerCase().includes(q) ||
        (o.trackingNumber !== 'Menunggu serah kurir' && o.trackingNumber.toLowerCase().includes(q))
    );

    if (!found) {
      setTrackingFeedback({
        type: 'error',
        text: `Pesanan atau resi "${trackingQuery.trim()}" tidak ditemukan. Coba ORD-SBY-2604 atau ECO-SBY-774921.`,
      });
      return;
    }

    focusOrderInTracker(found);
  };

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Dynamic Formula Alert Banner if corn stock is low */}
      {isCornLow && (
        <div className="mb-8 flex flex-col justify-between gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#FEF3C7]/70 px-5 py-4 text-[#78350F] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
            <div>
              <p className="text-sm font-semibold">
                Mode Formulasi Dinamis Aktif: 100% Serabut &amp; Tempurung Kelapa
              </p>
              <p className="text-xs text-[#92400E]">
                Stok bahan baku bonggol jagung di gudang Surabaya saat ini {cornMaterial?.stockKg ?? 0} kg (di bawah
                batas aman {cornMaterial?.minStockKg ?? 60} kg). Produksi briket otomatis beralih ke formulasi 100%
                kelapa tanpa mengganggu jadwal pengiriman pelanggan.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold whitespace-nowrap shrink-0 text-[#92400E]">
            Nilai Kalor Stabil ≥ 6.400 kal/g
          </span>
        </div>
      )}

      {/* 1. HERO SECTION */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#E5E1D8] bg-white p-7 sm:p-10 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526056]">
              <span>Eco Briket Surabaya, Jawa Timur</span>
              <span aria-hidden="true">·</span>
              <span>B2B UMKM Kuliner &amp; B2C Rumah Tangga</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#132A1E] sm:text-5xl [text-wrap:balance]">
              Green Energy for Culinary
            </h1>
            <p className="mt-3 text-base font-semibold text-[#1B4332] sm:text-lg">
              Bahan Bakar Hijau untuk Kuliner — Bersih, Tahan Lama, dan Hemat Biaya.
            </p>
            <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-[#445249] sm:text-base">
              Eco Briket mengolah limbah pertanian Jawa Timur menjadi briket arang padat berkalori tinggi untuk
              warung sate, ayam bakar, restoran BBQ, hingga kebutuhan memasak rumah tangga. Minim asap, residu abu
              di bawah 5%, dan pasokan terjaga sepanjang tahun.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#katalog-kalkulator"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-3 text-sm font-semibold text-[#FAF8F3] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132A1E]"
            >
              Hitung Harga &amp; Pesan
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#pelacakan"
              className="inline-flex items-center gap-2 rounded-lg border border-[#D4CEC0] bg-[#FAF8F3] px-5 py-3 text-sm font-semibold text-[#132A1E] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#1B4332]"
            >
              Lacak Pesanan Aktif
            </a>
          </div>
        </div>

        <div className="relative min-h-[280px] overflow-hidden rounded-2xl border border-[#E5E1D8] bg-[#132A1E] lg:col-span-6">
          <ImageWithFallback
            src={HERO_IMAGE}
            alt="Bara briket Eco Briket menyala bersih di panggangan sate kuliner Surabaya"
            className="h-full w-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D1E15]/85 via-[#0D1E15]/25 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-[#FAF8F3]">
            <p className="text-xs font-medium text-[#FBBF24]">
              Uji Bakar Kuliner Nusantara · Surabaya
            </p>
            <p className="mt-1 font-display text-lg font-semibold sm:text-xl">
              Bara stabil tanpa percikan api dan bau menyengat, menjaga cita rasa asli bakaran.
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column Quantitative Proof Strip directly below Hero Split */}
      <section
        aria-label="Spesifikasi Teknis Utama"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
          <p className="text-xs font-medium text-[#55635A]">Nilai Kalor Pembakaran</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#132A1E] tabular-nums">
            6.200–6.500 kal/g
          </p>
          <p className="mt-1 text-xs text-[#55635A]">Panas merata untuk panggangan cepat matang</p>
        </div>

        <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
          <p className="text-xs font-medium text-[#55635A]">Durasi Bara Menyala</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#132A1E] tabular-nums">
            90–120 menit
          </p>
          <p className="mt-1 text-xs text-[#55635A]">Lebih awet hingga 2× dibanding arang kayu biasa</p>
        </div>

        <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
          <p className="text-xs font-medium text-[#55635A]">Residu Abu Sisa</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#15803D] tabular-nums">
            &lt; 5% abu halus
          </p>
          <p className="mt-1 text-xs text-[#55635A]">Dapur dan gerobak kuliner tetap bersih</p>
        </div>

        <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
          <p className="text-xs font-medium text-[#55635A]">Formulasi Hibrida Adaptif</p>
          <p className="mt-1.5 font-mono text-xl font-semibold text-[#B45309] tabular-nums">
            {isCornLow ? '100% Kelapa' : '70% Kelapa + 30% Jagung'}
          </p>
          <p className="mt-1 text-xs text-[#55635A]">
            Beralih otomatis ke 100% kelapa saat pasokan jagung menipis
          </p>
        </div>
      </section>

      {/* 2. KEUNGGULAN & FORMULASI DINAMIS */}
      <section id="keunggulan" className="mt-14 scroll-mt-20">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#E5E1D8] bg-white lg:col-span-5">
            <ImageWithFallback
              src={STORY_IMAGE}
              alt="Sortir bahan baku serabut tempurung kelapa dan bonggol jagung kering di workshop Surabaya"
              className="h-64 w-full object-cover lg:h-full"
            />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E1D8] bg-white p-7 sm:p-9 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-[#1B4332]">Keunggulan Bahan Baku &amp; Mutu</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#132A1E] sm:text-3xl">
                Mengubah Limbah Pertanian Jawa Timur Menjadi Energi Bersih Andal
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#445249]">
                Eco Briket memadukan kepadatan karbon tempurung serta serabut kelapa dengan kemudahan nyala dari
                bonggol jagung kering menggunakan perekat alami tepung tapioka. Setiap batch produksi di Surabaya
                melewati kontrol kualitas ketat (kadar air &lt; 8%, berat presisi 150–170 g/briket).
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#ECE8DF] pt-6 sm:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#132A1E]">
                    <Leaf className="h-4 w-4 text-[#1B4332]" />
                    Briket Hibrida 70:30
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526056]">
                    Kombinasi 70% serabut/tempurung kelapa dan 30% bonggol jagung menghasilkan nyala awal lebih cepat
                    dengan harga ekonomis Rp 12.000/kg untuk UMKM kuliner.
                  </p>
                </div>

                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#132A1E]">
                    <RefreshCw className="h-4 w-4 text-[#B45309]" />
                    Formulasi Dinamis 100% Kelapa
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526056]">
                    Saat musim panen jagung surut dan stok bonggol jagung di bawah {cornMaterial?.minStockKg ?? 60} kg
                    (saat ini:{' '}
                    <span className="font-mono font-semibold text-[#132A1E] tabular-nums">
                      {cornMaterial?.stockKg ?? 0} kg
                    </span>
                    ), sistem produksi otomatis beralih ke 100% kelapa agar suplai pelanggan tidak pernah putus.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F2EFE6] px-4 py-3 text-xs text-[#34423A]">
              <span>
                Status Pasokan Bahan Baku Gudang Surabaya:{' '}
                <strong className={isCornLow ? 'text-[#B45309]' : 'text-[#15803D]'}>
                  {isCornLow ? 'Bonggol Jagung Menipis — Formula 100% Kelapa Siaga' : 'Semua Bahan Baku Aman (Mode 70:30 Hybrid)'}
                </strong>
              </span>
              <span className="font-mono font-medium tabular-nums">
                Kelapa: {state.rawMaterials.find((m) => m.id === 'kelapa')?.stockKg ?? 0} kg · Jagung:{' '}
                {cornMaterial?.stockKg ?? 0} kg
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. KATALOG PRODUK & KALKULATOR PEMESANAN */}
      <section id="katalog-kalkulator" className="mt-14 scroll-mt-20">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">Katalog &amp; Pemesanan Langsung</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#132A1E] sm:text-3xl">
              Pilihan Produk Eco Briket
            </h2>
          </div>
          <p className="text-xs text-[#55635A]">
            Diskon volume 5% otomatis untuk pembelian di atas 50 kg · Tersedia paket langganan bulanan B2B
          </p>
        </div>

        {/* Product Cards Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {PRODUCTS.map((product) => {
            const isSelected = productId === product.id;
            const stockKg = state.finishedGoods
              .filter((fg) => fg.productId === product.id)
              .reduce((sum, fg) => sum + fg.stockKg, 0);

            return (
              <article
                key={product.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-white transition-all duration-150 ${
                  isSelected ? 'border-[#1B4332] ring-1 ring-[#1B4332]' : 'border-[#E5E1D8] hover:border-[#C9C2B2]'
                }`}
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2EFE6]">
                    <ImageWithFallback
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#55635A]">
                      <span>{product.id === 'hybrid' ? 'UMKM Kuliner & Rumah Tangga' : 'Kuliner Premium & Ekspor'}</span>
                      <span className="font-mono tabular-nums">Stok siap kirim: {stockKg} kg</span>
                    </div>

                    <div className="mt-2 flex items-baseline justify-between gap-4">
                      <h3 className="font-display text-xl font-bold text-[#132A1E]">{product.name}</h3>
                      <p className="font-mono text-lg font-bold text-[#1B4332] tabular-nums whitespace-nowrap">
                        {formatRupiah(product.pricePerKg)}/kg
                      </p>
                    </div>

                    <p className="mt-2 text-sm text-[#445249]">{product.composition}</p>

                    <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-[#ECE8DF] py-3 text-xs">
                      <div>
                        <dt className="text-[#66746B]">Nilai Kalor</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#132A1E] tabular-nums">
                          {product.calorificValue}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#66746B]">Waktu Bakar</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#132A1E] tabular-nums">
                          {product.burnDuration}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#66746B]">Residu Abu</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-[#132A1E] tabular-nums">
                          {product.ashResidue}
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-xs text-[#526056]">
                      <strong className="font-semibold text-[#17231C]">Target penggunaan:</strong> {product.targetMarket}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE8DF] bg-[#FAF8F3] px-6 py-4">
                  {product.packagingOptions.map((opt) => (
                    <button
                      key={opt.sizeKg}
                      type="button"
                      onClick={() => handleSelectProductCard(product.id, opt.sizeKg)}
                      className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                        isSelected && packagingSizeKg === opt.sizeKg
                          ? 'bg-[#1B4332] text-[#FAF8F3]'
                          : 'border border-[#D4CEC0] bg-white text-[#132A1E] hover:border-[#1B4332]'
                      }`}
                    >
                      Pesan {opt.label}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* Interactive Calculator + Order Form */}
        <div
          id="kalkulator-form"
          className="mt-8 grid grid-cols-1 gap-8 rounded-2xl border border-[#E5E1D8] bg-white p-6 sm:p-8 lg:grid-cols-12"
        >
          {/* Left: Configuration Controls */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-4 border-b border-[#ECE8DF] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#132A1E]">
                  Kalkulator Harga &amp; Pemesanan Otomatis
                </h3>
                <p className="mt-1 text-xs text-[#55635A]">
                  Hitung estimasi biaya dengan diskon volume &gt; 50 kg, langganan B2B, dan kode promo.
                </p>
              </div>
            </div>

            <form id="order-checkout-form" onSubmit={handleSubmitOrder} className="mt-6 space-y-5">
              {/* Segment & Product */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#34423A]">Tipe Pelanggan</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] p-1">
                    {(['B2B', 'B2C'] as CustomerSegment[]).map((seg) => (
                      <button
                        key={seg}
                        type="button"
                        onClick={() => {
                          setSegment(seg);
                          if (seg === 'B2C') {
                            setIsMonthlySubscription(false);
                            setPackagingSizeKg(1);
                          } else {
                            setPackagingSizeKg(5);
                          }
                        }}
                        className={`rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                          segment === seg
                            ? 'bg-[#1B4332] text-[#FAF8F3]'
                            : 'text-[#445249] hover:text-[#132A1E]'
                        }`}
                      >
                        {seg === 'B2B' ? 'B2B (UMKM / Resto)' : 'B2C (Rumah Tangga)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#34423A]">Varian Produk</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] p-1">
                    {PRODUCTS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProductId(p.id)}
                        className={`rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                          productId === p.id
                            ? 'bg-[#1B4332] text-[#FAF8F3]'
                            : 'text-[#445249] hover:text-[#132A1E]'
                        }`}
                      >
                        {p.id === 'hybrid' ? 'Hybrid · Rp 12rb' : 'Premium · Rp 18rb'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Packaging & Weight */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#34423A]">Ukuran Kemasan</label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {([1, 5] as PackagingSize[]).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setPackagingSizeKg(size);
                          if (totalKg < size) setTotalKg(size);
                        }}
                        className={`rounded-lg border px-3 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                          packagingSizeKg === size
                            ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#132A1E]'
                            : 'border-[#DCD6C8] bg-white text-[#445249] hover:border-[#1B4332]'
                        }`}
                      >
                        {size === 1 ? '1 kg (Eceran B2C)' : '5 kg (Sak B2B)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="total-kg-input" className="block text-xs font-semibold text-[#34423A]">
                    Total Berat Pesanan (kg)
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTotalKg((prev) => Math.max(packagingSizeKg, prev - packagingSizeKg))}
                      className="h-10 w-10 rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] font-mono text-sm font-bold text-[#132A1E] cursor-pointer hover:border-[#1B4332]"
                    >
                      -
                    </button>
                    <input
                      id="total-kg-input"
                      type="number"
                      min={packagingSizeKg}
                      step={packagingSizeKg}
                      value={totalKg}
                      onChange={(e) => setTotalKg(Math.max(1, Number(e.target.value) || 0))}
                      className="h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-center font-mono text-sm font-semibold text-[#132A1E] tabular-nums focus:border-[#1B4332] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setTotalKg((prev) => prev + packagingSizeKg)}
                      className="h-10 w-10 rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] font-mono text-sm font-bold text-[#132A1E] cursor-pointer hover:border-[#1B4332]"
                    >
                      +
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[5, 25, 55, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setTotalKg(preset)}
                        className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium cursor-pointer transition-colors ${
                          totalKg === preset
                            ? 'border-[#1B4332] bg-[#1B4332] text-white'
                            : 'border-[#E0DACD] bg-[#FAF8F3] text-[#445249] hover:border-[#1B4332]'
                        }`}
                      >
                        {preset} kg {preset > 50 ? '(Diskon 5%)' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Subscription & Promo */}
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#ECE8DF] bg-[#FAF8F3] p-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={segment === 'B2B' && isMonthlySubscription}
                      disabled={segment !== 'B2B'}
                      onChange={(e) => setIsMonthlySubscription(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#1B4332] accent-[#1B4332]"
                    />
                    <div>
                      <span className="block text-xs font-semibold text-[#132A1E]">
                        Paket Langganan Bulanan B2B (Diskon 5%)
                      </span>
                      <span className="block text-[11px] text-[#55635A]">
                        {segment === 'B2B'
                          ? 'Pengiriman terjadwal otomatis setiap bulan dengan prioritas stok.'
                          : 'Khusus pelanggan B2B (ubah tipe pelanggan ke B2B untuk mengaktifkan).'}
                      </span>
                    </div>
                  </label>
                </div>

                <div>
                  <label htmlFor="promo-code-input" className="block text-xs font-semibold text-[#132A1E]">
                    Kode Promo / Referal
                  </label>
                  <input
                    id="promo-code-input"
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Contoh: LAUNCH10 atau REFERAL5"
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 font-mono text-xs uppercase text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {PROMO_CODES.map((p) => (
                      <button
                        key={p.code}
                        type="button"
                        onClick={() => setPromoCode(promoCode.toUpperCase() === p.code ? '' : p.code)}
                        className={`rounded border px-2 py-0.5 font-mono text-[11px] cursor-pointer transition-colors ${
                          promoCode.trim().toUpperCase() === p.code
                            ? 'border-[#B45309] bg-[#FEF3C7] font-semibold text-[#92400E]'
                            : 'border-[#DCD6C8] bg-white text-[#445249] hover:border-[#B45309]'
                        }`}
                      >
                        {p.code} ({Math.round(p.discountRate * 100)}%)
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-semibold text-[#34423A]">
                    Nama Pemesan
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                {segment === 'B2B' ? (
                  <div>
                    <label htmlFor="cust-biz" className="block text-xs font-semibold text-[#34423A]">
                      Nama Usaha / Warung / Resto
                    </label>
                    <input
                      id="cust-biz"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="cust-phone" className="block text-xs font-semibold text-[#34423A]">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="cust-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cust-addr" className="block text-xs font-semibold text-[#34423A]">
                    Alamat Pengiriman (Surabaya &amp; Sekitarnya)
                  </label>
                  <input
                    id="cust-addr"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cust-notes" className="block text-xs font-semibold text-[#34423A]">
                    Catatan Pengiriman (Opsional)
                  </label>
                  <input
                    id="cust-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Mis. kirim pagi sebelum jam 10:00 WIB"
                    className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>
            </form>
          </div>

          {/* Right: Live Price Summary */}
          <div className="flex flex-col justify-between rounded-xl border border-[#1B4332]/20 bg-[#132A1E] p-6 text-[#FAF8F3] lg:col-span-5">
            <div>
              <p className="text-xs font-medium text-[#FBBF24]">Ringkasan Kalkulator Pesanan</p>
              <h4 className="mt-1 font-display text-lg font-bold">
                {selectedProduct.name} · {pricing.validTotalKg} kg
              </h4>
              <p className="mt-1 text-xs text-[#C7D3CB]">
                {pricing.packageCount} kemasan × {packagingSizeKg} kg · Segmen {segment}
              </p>

              <dl className="mt-6 space-y-3 border-t border-white/15 pt-5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-[#C7D3CB]">
                    Harga dasar ({pricing.validTotalKg} kg × {formatRupiah(pricing.unitPricePerKg)})
                  </dt>
                  <dd className="font-mono font-medium tabular-nums">{formatRupiah(pricing.subtotal)}</dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-[#C7D3CB]">
                    Diskon Volume &gt; 50 kg (5%)
                    {!pricing.volumeDiscountEligible && (
                      <span className="block text-[11px] text-[#9EB0A4]">
                        Tambah {Math.max(1, 51 - pricing.validTotalKg)} kg lagi untuk aktifkan
                      </span>
                    )}
                  </dt>
                  <dd
                    className={`font-mono tabular-nums ${
                      pricing.volumeDiscountEligible ? 'font-semibold text-[#FBBF24]' : 'text-[#7F9487]'
                    }`}
                  >
                    {pricing.volumeDiscountEligible ? `-${formatRupiah(pricing.volumeDiscountAmount)}` : 'Rp 0'}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-[#C7D3CB]">Paket Langganan Bulanan B2B (5%)</dt>
                  <dd
                    className={`font-mono tabular-nums ${
                      pricing.subscriptionDiscountAmount > 0 ? 'font-semibold text-[#FBBF24]' : 'text-[#7F9487]'
                    }`}
                  >
                    {pricing.subscriptionDiscountAmount > 0
                      ? `-${formatRupiah(pricing.subscriptionDiscountAmount)}`
                      : 'Rp 0'}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-[#C7D3CB]">
                    Kode Promo{' '}
                    {pricing.promoApplied ? `(${pricing.promoApplied.code} · ${Math.round(pricing.promoApplied.discountRate * 100)}%)` : ''}
                  </dt>
                  <dd
                    className={`font-mono tabular-nums ${
                      pricing.promoDiscountAmount > 0 ? 'font-semibold text-[#FBBF24]' : 'text-[#7F9487]'
                    }`}
                  >
                    {pricing.promoDiscountAmount > 0 ? `-${formatRupiah(pricing.promoDiscountAmount)}` : 'Rp 0'}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-white/15 pt-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-[#C7D3CB]">Total Pembayaran</span>
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {formatRupiah(pricing.finalTotal)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-[#FBBF24]">
                  <span>Harga efektif per kg</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatRupiah(pricing.effectivePricePerKg)}/kg
                    {pricing.totalDiscountAmount > 0 && ` (Hemat ${formatRupiah(pricing.totalDiscountAmount)})`}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="submit"
                form="order-checkout-form"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D97706] px-5 py-3 text-sm font-bold text-[#132A1E] cursor-pointer transition-colors duration-150 hover:bg-[#F59E0B]"
              >
                <ShoppingBag className="h-4 w-4" />
                Buat Pesanan Sekarang
              </button>
              <p className="mt-2.5 text-center text-[11px] text-[#B8C7BE]">
                Pengiriman area Surabaya 1 hari tiba · Pembayaran transfer atau bayar di tempat (COD)
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Notifications */}
      {orderNotice && (
        <div
          role="status"
          className="mt-8 flex items-center justify-between gap-4 rounded-xl border border-[#15803D]/40 bg-[#DCFCE7] px-5 py-3.5 text-sm text-[#14532D]"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
            <span className="font-medium">{orderNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setOrderNotice(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {complaintToast && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-[#B45309]/40 bg-[#FEF3C7] px-5 py-3.5 text-sm text-[#78350F]"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 shrink-0 text-[#B45309]" />
            <span className="font-medium">{complaintToast}</span>
          </div>
          <button
            type="button"
            onClick={() => setComplaintToast(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 4. PELACAKAN PESANAN REAL-TIME */}
      <section id="pelacakan" className="mt-14 scroll-mt-20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">Pelacakan Real-Time &amp; Akun Pelanggan</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#132A1E] sm:text-3xl">
              Status Pengiriman &amp; Riwayat Transaksi
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="customer-filter" className="text-xs font-medium text-[#55635A] whitespace-nowrap">
              Tampilkan akun:
            </label>
            <select
              id="customer-filter"
              value={state.activeCustomerName}
              onChange={(e) => onSelectCustomerFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#DCD6C8] bg-white px-3 text-xs font-semibold text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
            >
              {uniqueCustomers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dedicated Order / Resi Tracking Search Bar */}
        <div className="mt-6 rounded-2xl border border-[#E5E1D8] bg-white p-5 sm:p-6">
          <form onSubmit={handleTrackingSearch} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="track-order-input" className="block text-xs font-semibold text-[#132A1E]">
                Lacak dengan ID Pesanan atau Nomor Resi
              </label>
              <div className="relative mt-1.5">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#66746B]" />
                <input
                  id="track-order-input"
                  type="text"
                  value={trackingQuery}
                  onChange={(e) => setTrackingQuery(e.target.value)}
                  placeholder="Contoh: ORD-SBY-2604 atau ECO-SBY-774921"
                  className="h-10 w-full rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] pl-9 pr-3 font-mono text-sm text-[#132A1E] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-5 text-xs font-semibold text-[#FAF8F3] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#132A1E]"
            >
              <Truck className="h-4 w-4" />
              Lacak Pesanan
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-[#55635A]">Pilih cepat pesanan:</span>
            {state.orders.slice(0, 4).map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => focusOrderInTracker(o)}
                className={`rounded border px-2 py-1 font-mono text-[11px] cursor-pointer transition-colors ${
                  activeTrackedOrder?.id === o.id
                    ? 'border-[#1B4332] bg-[#1B4332] font-semibold text-white'
                    : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#34423A] hover:border-[#1B4332]'
                }`}
              >
                {o.id} ({o.status})
              </button>
            ))}
          </div>

          {trackingFeedback && (
            <p
              role="status"
              className={`mt-3 text-xs font-medium ${
                trackingFeedback.type === 'error' ? 'text-[#B91C1C]' : 'text-[#15803D]'
              }`}
            >
              {trackingFeedback.text}
            </p>
          )}
        </div>

        {/* Customer Spending Recap */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
            <p className="text-xs font-medium text-[#55635A]">Rekap Pengeluaran ({state.activeCustomerName})</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#132A1E] tabular-nums">
              {formatRupiah(customerSummary.totalSpent)}
            </p>
            <p className="mt-1 text-xs text-[#15803D] font-mono tabular-nums">
              Total hemat promo &amp; volume: {formatRupiah(customerSummary.totalSaved)}
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
            <p className="text-xs font-medium text-[#55635A]">Total Briket Dibeli</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#132A1E] tabular-nums">
              {formatNumber(customerSummary.totalKgBought)} kg
            </p>
            <p className="mt-1 text-xs text-[#55635A] tabular-nums">
              Dari {filteredOrders.length} transaksi tercatat
            </p>
          </div>
          <div className="rounded-xl border border-[#E5E1D8] bg-white p-5">
            <p className="text-xs font-medium text-[#55635A]">Kontribusi Limbah Pertanian Terolah</p>
            <p className="mt-1.5 font-mono text-2xl font-bold text-[#1B4332] tabular-nums">
              {formatNumber(customerSummary.totalKgBought * 2.4)} kg
            </p>
            <p className="mt-1 text-xs text-[#55635A]">Estimasi limbah kelapa &amp; jagung termanfaatkan</p>
          </div>
        </div>

        {/* Real-time Stepper Panel */}
        {activeTrackedOrder && (
          <div
            id="panel-pelacakan"
            className={`mt-6 scroll-mt-24 rounded-2xl border bg-white p-6 sm:p-8 transition-all duration-300 ${
              trackerPulse ? 'border-[#D97706] ring-2 ring-[#D97706]/40' : 'border-[#E5E1D8]'
            }`}
          >
            <div className="flex flex-col justify-between gap-4 border-b border-[#ECE8DF] pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#55635A]">
                  <span className="font-mono font-semibold text-[#132A1E]">{activeTrackedOrder.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTrackedOrder.businessName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeTrackedOrder.createdAt}</span>
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-[#132A1E]">
                  {activeTrackedOrder.productName} ({activeTrackedOrder.totalKg} kg · Kemasan{' '}
                  {activeTrackedOrder.packagingSizeKg} kg)
                </h3>
                <p className="mt-1 text-xs text-[#55635A]">Tujuan: {activeTrackedOrder.address}</p>
              </div>

              <div className="text-left sm:text-right">
                <p className="text-xs text-[#55635A]">Nomor Resi &amp; Estimasi Tiba</p>
                <p className="font-mono text-sm font-semibold text-[#1B4332] tabular-nums">
                  {activeTrackedOrder.trackingNumber}
                </p>
                <p className="text-xs text-[#445249]">{activeTrackedOrder.estimatedArrival}</p>
              </div>
            </div>

            {/* 3-Step Order Progress */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: 'Diproses',
                  desc: 'Pengemasan & verifikasi kualitas di gudang Surabaya',
                  icon: Package,
                },
                {
                  label: 'Dikirim',
                  desc: `Kurir dalam perjalanan (${activeTrackedOrder.trackingNumber})`,
                  icon: Truck,
                },
                {
                  label: 'Selesai',
                  desc: 'Pesanan diterima di lokasi pelanggan',
                  icon: CheckCircle2,
                },
              ].map((step, idx) => {
                const currentIdx = statusStepIndex(activeTrackedOrder.status);
                const isReached = idx <= currentIdx;
                const isCurrent = idx === currentIdx;
                const Icon = step.icon;

                return (
                  <div
                    key={step.label}
                    className={`rounded-xl border p-4 transition-colors ${
                      isCurrent
                        ? 'border-[#1B4332] bg-[#1B4332]/5'
                        : isReached
                        ? 'border-[#D1DDD5] bg-[#FAF8F3]'
                        : 'border-[#ECE8DF] bg-white opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#55635A]">Tahap 0{idx + 1}</span>
                      <Icon className={`h-4 w-4 ${isReached ? 'text-[#1B4332]' : 'text-[#8C9890]'}`} />
                    </div>
                    <p className="mt-2 font-display text-base font-bold text-[#132A1E]">{step.label}</p>
                    <p className="mt-1 text-xs text-[#526056]">{step.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Transaction History & 1-Click Re-Order */}
        <div id="riwayat" className="mt-6 overflow-hidden rounded-2xl border border-[#E5E1D8] bg-white scroll-mt-20">
          <div className="flex items-center justify-between border-b border-[#ECE8DF] px-6 py-4">
            <h3 className="font-display text-base font-bold text-[#132A1E]">
              Riwayat Transaksi &amp; Pesan Ulang Cepat (1-Klik)
            </h3>
            <span className="text-xs text-[#55635A] tabular-nums">{filteredOrders.length} transaksi</span>
          </div>

          <div className="divide-y divide-[#ECE8DF]">
            {filteredOrders.map((order) => {
              const isTrackingSelected = activeTrackedOrder?.id === order.id;
              return (
                <div
                  key={order.id}
                  className={`flex flex-col justify-between gap-4 px-6 py-4 transition-colors sm:flex-row sm:items-center ${
                    isTrackingSelected ? 'bg-[#FAF8F3]' : 'hover:bg-[#FAF8F3]/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#55635A]">
                      <span className="font-mono font-semibold text-[#132A1E]">{order.id}</span>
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
                        Status: {order.status}
                      </span>
                      {order.isMonthlySubscription && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#1B4332]">Langganan Bulanan B2B</span>
                        </>
                      )}
                    </div>

                    <p className="mt-1 text-sm font-semibold text-[#132A1E]">
                      {order.businessName} — {order.productName} ({order.totalKg} kg, kemasan {order.packagingSizeKg}{' '}
                      kg)
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#55635A]">
                      {order.address} · Resi: <span className="font-mono">{order.trackingNumber}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end shrink-0">
                    <div className="mr-2 text-left sm:text-right">
                      <p className="font-mono text-sm font-bold text-[#132A1E] tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </p>
                      {order.totalDiscount > 0 && (
                        <p className="font-mono text-[11px] text-[#15803D] tabular-nums">
                          Hemat {formatRupiah(order.totalDiscount)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => focusOrderInTracker(order)}
                      className="rounded-lg border border-[#D4CEC0] bg-white px-3 py-2 text-xs font-semibold text-[#132A1E] whitespace-nowrap cursor-pointer hover:border-[#1B4332]"
                    >
                      Lacak
                    </button>

                    <button
                      type="button"
                      onClick={() => handleInstantReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-2 text-xs font-semibold text-[#FAF8F3] whitespace-nowrap cursor-pointer hover:bg-[#132A1E]"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Pesan Ulang 1-Klik
                    </button>

                    <button
                      type="button"
                      onClick={() => setComplaintOrder(order)}
                      title="Ajukan keluhan atau catatan pengiriman"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5D5B5] bg-[#FEF9EC] px-2.5 py-2 text-xs font-medium text-[#92400E] whitespace-nowrap cursor-pointer hover:border-[#B45309]"
                    >
                      <MessageSquareWarning className="h-3.5 w-3.5" />
                      Keluhan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Complaint Modal */}
      {complaintOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="complaint-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E1D8] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#55635A]">{complaintOrder.id}</p>
                <h3 id="complaint-modal-title" className="mt-1 font-display text-lg font-bold text-[#132A1E]">
                  Layanan Pelanggan &amp; Keluhan
                </h3>
                <p className="mt-0.5 text-xs text-[#55635A]">Target respon tim Eco Briket Surabaya &lt; 24 jam.</p>
              </div>
              <button
                type="button"
                onClick={() => setComplaintOrder(null)}
                className="rounded-lg p-1.5 text-[#55635A] hover:bg-[#F2EFE6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleComplaintSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="complaint-cat" className="block text-xs font-semibold text-[#34423A]">
                  Kategori Keluhan
                </label>
                <select
                  id="complaint-cat"
                  value={complaintCategory}
                  onChange={(e) => setComplaintCategory(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#DCD6C8] bg-white px-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                >
                  <option value="Jadwal Pengiriman">Jadwal Pengiriman</option>
                  <option value="Kemasan Penyok">Kemasan Penyok / Lembap</option>
                  <option value="Kualitas Pembakaran">Kualitas Pembakaran Briket</option>
                  <option value="Selisih Berat">Selisih Berat / Jumlah Paket</option>
                </select>
              </div>

              <div>
                <label htmlFor="complaint-msg" className="block text-xs font-semibold text-[#34423A]">
                  Detail Kendala
                </label>
                <textarea
                  id="complaint-msg"
                  required
                  rows={3}
                  value={complaintMessage}
                  onChange={(e) => setComplaintMessage(e.target.value)}
                  placeholder="Jelaskan kendala pengiriman atau kualitas produk yang dialami..."
                  className="mt-1 w-full rounded-lg border border-[#DCD6C8] bg-white p-3 text-sm text-[#132A1E] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setComplaintOrder(null)}
                  className="rounded-lg border border-[#D4CEC0] bg-white px-4 py-2 text-xs font-semibold text-[#34423A] cursor-pointer hover:bg-[#FAF8F3]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#FAF8F3] cursor-pointer hover:bg-[#132A1E]"
                >
                  <Flame className="h-3.5 w-3.5" />
                  Kirim Keluhan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
